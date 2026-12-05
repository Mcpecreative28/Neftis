import { NextResponse } from "next/server";
import { assertSafeUrl, safeFetch } from "../../../lib/security/safe-fetch";

export const runtime = "nodejs";
export const maxDuration = 60;

type Msg = { role: "user" | "assistant"; content: string };
type Kind = "openai" | "anthropic" | "gemini";

const OPENAI_STYLE: Record<string, string> = {
  openai: "https://api.openai.com/v1",
  deepseek: "https://api.deepseek.com",
  groq: "https://api.groq.com/openai/v1",
  openrouter: "https://openrouter.ai/api/v1",
};

function fail(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

function delta(kind: Kind, j: Record<string, unknown>): string {
  if (kind === "openai") return (j as { choices?: { delta?: { content?: string } }[] }).choices?.[0]?.delta?.content ?? "";
  if (kind === "anthropic") return (j as { delta?: { text?: string } }).delta?.text ?? "";
  const parts = (j as { candidates?: { content?: { parts?: { text?: string }[] } }[] }).candidates?.[0]?.content?.parts ?? [];
  return parts.map((p) => p.text ?? "").join("");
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

export async function POST(req: Request) {
  const b = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!b) return fail("Invalid request");

  const provider = String(b.provider ?? "");
  const model = String(b.model ?? "");
  const apiKey = String(b.apiKey ?? "");
  const baseUrl = typeof b.baseUrl === "string" ? b.baseUrl.trim().slice(0, 300) : "";
  const system = typeof b.system === "string" ? b.system.slice(0, 12000) : "";

  if (apiKey.length < 8 || apiKey.length > 400) return fail("Missing or invalid API key");
  if (!/^[A-Za-z0-9._:\/-]{1,100}$/.test(model)) return fail("Invalid model name");

  const messages: Msg[] = [];
  for (const m of Array.isArray(b.messages) ? b.messages.slice(-40) : []) {
    const role = (m as { role?: unknown }).role;
    const content = (m as { content?: unknown }).content;
    if ((role === "user" || role === "assistant") && typeof content === "string" && content) {
      messages.push({ role, content: content.slice(0, 20000) });
    }
  }
  if (messages.length === 0 || messages[messages.length - 1].role !== "user") return fail("No message to send");

  const withSystem = system ? [{ role: "system", content: system }, ...messages] : messages;
  let kind: Kind = "openai";
  let custom = false;
  let url = "";
  let headers: Record<string, string> = {};
  let payload: unknown;

  if (provider === "anthropic") {
    kind = "anthropic";
    url = "https://api.anthropic.com/v1/messages";
    headers = { "x-api-key": apiKey, "anthropic-version": "2023-06-01" };
    payload = { model, max_tokens: 4096, stream: true, ...(system ? { system } : {}), messages };
  } else if (provider === "gemini") {
    kind = "gemini";
    url = "https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(model) + ":streamGenerateContent?alt=sse";
    headers = { "x-goog-api-key": apiKey };
    payload = {
      ...(system ? { systemInstruction: { parts: [{ text: system }] } } : {}),
      contents: messages.map((m) => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content }] })),
    };
  } else if (provider === "custom") {
    try {
      assertSafeUrl(baseUrl);
    } catch (e) {
      return fail(e instanceof Error ? e.message : "Invalid base URL");
    }
    custom = true;
    url = baseUrl.replace(/\/+$/, "") + "/chat/completions";
    headers = { Authorization: "Bearer " + apiKey };
    payload = { model, stream: true, messages: withSystem };
  } else if (OPENAI_STYLE[provider]) {
    url = OPENAI_STYLE[provider] + "/chat/completions";
    headers = { Authorization: "Bearer " + apiKey };
    payload = { model, stream: true, messages: withSystem };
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
