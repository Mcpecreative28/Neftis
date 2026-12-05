import { NextResponse } from "next/server";

type Msg = { role: "user" | "assistant"; content: string };

const OPENAI_STYLE: Record<string, string> = {
  openai: "https://api.openai.com/v1",
  deepseek: "https://api.deepseek.com",
  groq: "https://api.groq.com/openai/v1",
  openrouter: "https://openrouter.ai/api/v1",
};

function fail(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

async function post(url: string, headers: Record<string, string>, payload: unknown) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(60000),
    redirect: "error",
  });
  const data = (await res.json().catch(() => ({}))) as { error?: { message?: string } | string };
  if (!res.ok) {
    const e = data.error;
    throw new Error((typeof e === "string" ? e : e?.message) || "Provider returned " + res.status);
  }
  return data;
}

export async function POST(req: Request) {
  const b = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!b) return fail("Invalid request");

  const provider = String(b.provider ?? "");
  const model = String(b.model ?? "");
  const apiKey = String(b.apiKey ?? "");
  const system = typeof b.system === "string" ? b.system.slice(0, 4000) : "";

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

  try {
    let text = "";
    if (provider === "anthropic") {
      const d = (await post(
        "https://api.anthropic.com/v1/messages",
        { "x-api-key": apiKey, "anthropic-version": "2023-06-01" },
        { model, max_tokens: 2048, ...(system ? { system } : {}), messages },
      )) as { content?: { type: string; text?: string }[] };
      text = (d.content ?? []).filter((p) => p.type === "text").map((p) => p.text ?? "").join("");
    } else if (provider === "gemini") {
      const d = (await post(
        "https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(model) + ":generateContent",
        { "x-goog-api-key": apiKey },
        {
          ...(system ? { systemInstruction: { parts: [{ text: system }] } } : {}),
          contents: messages.map((m) => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content }] })),
        },
      )) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
      text = (d.candidates?.[0]?.content?.parts ?? []).map((p) => p.text ?? "").join("");
    } else if (OPENAI_STYLE[provider]) {
      const d = (await post(
        OPENAI_STYLE[provider] + "/chat/completions",
        { Authorization: "Bearer " + apiKey },
        { model, messages: system ? [{ role: "system", content: system }, ...messages] : messages },
      )) as { choices?: { message?: { content?: string } }[] };
      text = d.choices?.[0]?.message?.content ?? "";
    } else {
      return fail("Unknown provider");
    }
    if (!text) return fail("The provider returned an empty reply", 502);
    return NextResponse.json({ text });
  } catch (e) {
    return fail(e instanceof Error ? e.message : "Request failed", 502);
  }
}
