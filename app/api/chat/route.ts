import { NextResponse } from "next/server";
import { assertSafeUrl, safeFetch } from "../../../lib/security/safe-fetch";

export const runtime = "nodejs";
export const maxDuration = 60;

type Kind = "openai" | "anthropic" | "gemini";
type Level = "off" | "low" | "medium" | "high" | "max";
type F = { kind: "image" | "pdf" | "text"; name: string; mime: string; data: string };
type Msg = { role: "user" | "assistant"; content: string; files: F[] };

const OPENAI_STYLE: Record<string, string> = {
  openai: "https://api.openai.com/v1",
  deepseek: "https://api.deepseek.com",
  groq: "https://api.groq.com/openai/v1",
  openrouter: "https://openrouter.ai/api/v1",
};

const LEVELS: readonly string[] = ["off", "low", "medium", "high", "max"];
const ANTH: Record<Level, number> = { off: 0, low: 1024, medium: 4096, high: 10000, max: 24000 };
const GEM: Record<Level, number> = { off: 0, low: 1024, medium: 4096, high: 12288, max: 24576 };
const NUDGE: Record<Level, string> = {
  off: "",
  low: "",
  medium: "Think the problem through step by step before you answer.",
  high: "Reason carefully, check your work and consider edge cases before you answer.",
  max: "Reason as deeply as you can: explore alternatives, verify each step and double-check the final answer before you reply.",
};

function fail(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

function parseFile(f: unknown): F | null {
  const o = f as { kind?: unknown; name?: unknown; mime?: unknown; data?: unknown } | null;
  if (!o || typeof o.data !== "string" || !o.data) return null;
  const name = String(o.name ?? "file").slice(0, 120);
  if (o.kind === "text") return { kind: "text", name, mime: "text/plain", data: o.data.slice(0, 150000) };
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(o.data)) return null;
  if (o.kind === "image" && /^image\/(jpeg|png|webp|gif)$/.test(String(o.mime))) return { kind: "image", name, mime: String(o.mime), data: o.data };
  if (o.kind === "pdf") return { kind: "pdf", name, mime: "application/pdf", data: o.data };
  return null;
}

function delta(kind: Kind, j: Record<string, unknown>): string {
  if (kind === "openai") return (j as { choices?: { delta?: { content?: string } }[] }).choices?.[0]?.delta?.content ?? "";
  if (kind === "anthropic") return (j as { delta?: { text?: string } }).delta?.text ?? "";
  const parts = (j as { candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] } }[] }).candidates?.[0]?.content?.parts ?? [];
  return parts.filter((p) => !p.thought).map((p) => p.text ?? "").join("");
}

// Turns a provider server-sent-events stream into a plain text stream of the reply.
function toTextStream(body: ReadableStream<Uint8Array>, kind: Kind): ReadableStream<Uint8Array> {
  const dec = new TextDecoder();
  const enc = new TextEncoder();
  return new ReadableStream({
    async start(controller) {
      const reader = body.getReader();
      let buf = "";
      try {
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          buf += dec.decode(value, { stream: true });
          const lines = buf.split("\n");
          buf = lines.pop() ?? "";
          for (const line of lines) {
            if (!line.startsWith("data:")) continue;
            const data = line.slice(5).trim();
            if (!data || data === "[DONE]") continue;
            try {
              const t = delta(kind, JSON.parse(data) as Record<string, unknown>);
              if (t) controller.enqueue(enc.encode(t));
            } catch {
              /* ignore keep-alive or partial lines */
            }
          }
        }
        controller.close();
      } catch (e) {
        controller.error(e);
      }
    },
  });
}

const fileText = (f: F) => "File " + f.name + ":\n" + f.data;

function anthropicContent(m: Msg) {
  if (!m.files.length) return m.content;
  const blocks = m.files.map((f) =>
    f.kind === "image" ? { type: "image", source: { type: "base64", media_type: f.mime, data: f.data } }
    : f.kind === "pdf" ? { type: "document", source: { type: "base64", media_type: "application/pdf", data: f.data } }
    : { type: "text", text: fileText(f) });
  return [...blocks, { type: "text", text: m.content }];
}

function geminiParts(m: Msg) {
  const parts = m.files.map((f) => (f.kind === "text" ? { text: fileText(f) } : { inlineData: { mimeType: f.mime, data: f.data } }));
  return [...parts, { text: m.content }];
}

function openaiMessage(m: Msg) {
  if (!m.files.length) return { role: m.role, content: m.content };
  const text = [...m.files.filter((f) => f.kind === "text").map(fileText), m.content].join("\n\n");
  const images = m.files.filter((f) => f.kind === "image").map((f) => ({ type: "image_url", image_url: { url: "data:" + f.mime + ";base64," + f.data } }));
  return { role: m.role, content: images.length ? [{ type: "text", text }, ...images] : text };
}

export async function POST(req: Request) {
  const b = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!b) return fail("Invalid request");

  const provider = String(b.provider ?? "");
  const model = String(b.model ?? "");
  const apiKey = String(b.apiKey ?? "");
  const baseUrl = typeof b.baseUrl === "string" ? b.baseUrl.trim().slice(0, 300) : "";
  const system = typeof b.system === "string" ? b.system.slice(0, 12000) : "";
  const level: Level = LEVELS.includes(String(b.thinking)) ? (b.thinking as Level) : "off";

  if (apiKey.length < 8 || apiKey.length > 400) return fail("Missing or invalid API key");
  if (!/^[A-Za-z0-9._:\/-]{1,100}$/.test(model)) return fail("Invalid model name");

  const messages: Msg[] = [];
  let fileChars = 0;
  for (const m of Array.isArray(b.messages) ? b.messages.slice(-40) : []) {
    const o = m as { role?: unknown; content?: unknown; files?: unknown };
    const files: F[] = [];
    for (const f of Array.isArray(o.files) ? o.files.slice(0, 12) : []) {
      const p = parseFile(f);
      if (p) { fileChars += p.data.length; files.push(p); }
    }
    if ((o.role === "user" || o.role === "assistant") && typeof o.content === "string" && o.content) {
      messages.push({ role: o.role, content: o.content.slice(0, 20000), files });
    }
  }
  if (messages.length === 0 || messages[messages.length - 1].role !== "user") return fail("No message to send");
  if (fileChars > 4_400_000) return fail("Attachments are too large for one request", 413);

  let kind: Kind = "openai";
  let custom = false;
  let url = "";
  let headers: Record<string, string> = {};
  let payload: unknown;

  if (provider === "anthropic") {
    kind = "anthropic";
    const budget = ANTH[level];
    url = "https://api.anthropic.com/v1/messages";
    headers = { "x-api-key": apiKey, "anthropic-version": "2023-06-01" };
    payload = {
      model,
      max_tokens: budget ? budget + 4096 : 4096,
      stream: true,
      ...(budget ? { thinking: { type: "enabled", budget_tokens: budget } } : {}),
      ...(system ? { system } : {}),
      messages: messages.map((m) => ({ role: m.role, content: anthropicContent(m) })),
    };
  } else if (provider === "gemini") {
    kind = "gemini";
    const gb = level === "off" ? (/flash/i.test(model) ? 0 : -1) : GEM[level];
    url = "https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(model) + ":streamGenerateContent?alt=sse";
    headers = { "x-goog-api-key": apiKey };
    payload = {
      ...(system ? { systemInstruction: { parts: [{ text: system }] } } : {}),
      ...(gb >= 0 ? { generationConfig: { thinkingConfig: { thinkingBudget: gb } } } : {}),
      contents: messages.map((m) => ({ role: m.role === "assistant" ? "model" : "user", parts: geminiParts(m) })),
    };
  } else if (provider === "custom" || OPENAI_STYLE[provider]) {
    if (messages.some((m) => m.files.some((f) => f.kind === "pdf"))) {
      return fail("PDF files are supported with Anthropic and Gemini. Send the text instead, or switch provider.");
    }
    if (provider === "custom") {
      try {
        assertSafeUrl(baseUrl);
      } catch (e) {
        return fail(e instanceof Error ? e.message : "Invalid base URL");
      }
      custom = true;
      url = baseUrl.replace(/\/+$/, "") + "/chat/completions";
    } else {
      url = OPENAI_STYLE[provider] + "/chat/completions";
    }
    headers = { Authorization: "Bearer " + apiKey };
    const native = provider === "openai" && /^(o\d|gpt-5)/.test(model);
    const sys = [system, native ? "" : NUDGE[level]].filter(Boolean).join("\n\n");
    payload = {
      model,
      stream: true,
      ...(native && level !== "off" ? { reasoning_effort: level === "max" ? "high" : level } : {}),
      messages: [...(sys ? [{ role: "system", content: sys }] : []), ...messages.map(openaiMessage)],
    };
  } else {
    return fail("Unknown provider");
  }

  try {
    const body = JSON.stringify(payload);
    const up = custom
      ? await safeFetch(url, { headers, body })
      : await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json", ...headers },
          body,
          signal: AbortSignal.timeout(120000),
          redirect: "error",
        });
    if (!up.ok || !up.body) {
      const d = (await up.json().catch(() => ({}))) as { error?: { message?: string } | string };
      const e = d.error;
      return fail((typeof e === "string" ? e : e?.message) || "Provider returned " + up.status, 502);
    }
    return new Response(toTextStream(up.body, kind), {
      headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store", "X-Accel-Buffering": "no" },
    });
  } catch (e) {
    return fail(e instanceof Error ? e.message : "Request failed", 502);
  }
}
