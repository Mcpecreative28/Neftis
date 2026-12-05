import { safeFetch } from "../security/safe-fetch";
import { hostKind, type Kind } from "./meta";

export type Level = "off" | "low" | "medium" | "high" | "max";
export type F = { kind: "image" | "pdf" | "text"; name: string; mime: string; data: string };
export type Msg = { role: "user" | "assistant"; content: string; files: F[] };
export type Tool = { name: string; description: string; schema: Record<string, unknown> };
export type Call = { id: string; name: string; args: string };
export type Round = { text: string; calls: Call[]; blocks: Record<string, unknown>[]; inTok: number; outTok: number };
export type Emit = (e: Record<string, unknown>) => void;
export type Route = { id: string; label: string; baseUrl: string; key: string; model: string };
export type ToolResult = { id: string; name: string; text: string; error: boolean };

export class RouteError extends Error {
  status: number;
  started: boolean;
  constructor(message: string, status: number, started: boolean) {
    super(message);
    this.status = status;
    this.started = started;
  }
}

const hostOf = (u: string) => {
  try {
    return new URL(u).hostname;
  } catch {
    return "";
  }
};
const trim = (s: string) => s.replace(/\/+$/, "");

const ANTH: Record<Level, number> = { off: 0, low: 1024, medium: 4096, high: 10000, max: 24000 };
const GEM: Record<Level, number> = { off: 0, low: 1024, medium: 4096, high: 12288, max: 24576 };
const NUDGE: Record<Level, string> = {
  off: "",
  low: "",
  medium: "Think the problem through step by step before you answer.",
  high: "Reason carefully, check your work and consider edge cases before you answer.",
  max: "Reason as deeply as you can: explore alternatives, verify each step and double-check the final answer before you reply.",
};
const SKIP = /embed|whisper|tts|dall-e|moderation|image|audio|realtime|transcribe|davinci|babbage|guard|rerank/i;

export function authHeaders(kind: Kind, key: string): Record<string, string> {
  if (kind === "anthropic") return { "x-api-key": key, "anthropic-version": "2023-06-01" };
  if (kind === "gemini") return { "x-goog-api-key": key };
  return { Authorization: "Bearer " + key };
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

export function buildHistory(kind: Kind, msgs: Msg[]): unknown[] {
  if (kind === "anthropic") return msgs.map((m) => ({ role: m.role, content: anthropicContent(m) }));
  if (kind === "gemini") return msgs.map((m) => ({ role: m.role === "assistant" ? "model" : "user", parts: geminiParts(m) }));
  return msgs.map(openaiMessage);
}

export function appendTurn(kind: Kind, history: unknown[], round: Round, results: ToolResult[]) {
  if (kind === "anthropic") {
    history.push({ role: "assistant", content: round.blocks });
    history.push({
      role: "user",
      content: results.map((r) => ({ type: "tool_result", tool_use_id: r.id, content: r.text, ...(r.error ? { is_error: true } : {}) })),
    });
    return;
  }
  history.push({
    role: "assistant",
    content: round.text || null,
    tool_calls: round.calls.map((c) => ({ id: c.id, type: "function", function: { name: c.name, arguments: c.args || "{}" } })),
  });
  for (const r of results) history.push({ role: "tool", tool_call_id: r.id, content: r.text });
}

export function buildRequest(kind: Kind, r: Route, o: { system: string; history: unknown[]; tools: Tool[]; level: Level; maxOut: number }) {
  const base = trim(r.baseUrl);
  const headers = authHeaders(kind, r.key);
  if (kind === "anthropic") {
    const budget = ANTH[o.level];
    return {
      url: base + "/messages",
      headers,
      body: JSON.stringify({
        model: r.model,
        max_tokens: Math.max(o.maxOut || 16000, budget ? budget + 1024 : 0),
        stream: true,
        ...(budget ? { thinking: { type: "enabled", budget_tokens: budget } } : {}),
        ...(o.system ? { system: o.system } : {}),
        ...(o.tools.length ? { tools: o.tools.map((t) => ({ name: t.name, description: t.description, input_schema: t.schema })) } : {}),
        messages: o.history,
      }),
    };
  }
  if (kind === "gemini") {
    const gb = o.level === "off" ? (/flash/i.test(r.model) ? 0 : -1) : GEM[o.level];
    const gen = {
      ...(o.maxOut ? { maxOutputTokens: o.maxOut } : {}),
      ...(gb >= 0 ? { thinkingConfig: { thinkingBudget: gb, ...(gb > 0 ? { includeThoughts: true } : {}) } } : {}),
    };
    return {
      url: base + "/models/" + encodeURIComponent(r.model) + ":streamGenerateContent?alt=sse",
      headers,
      body: JSON.stringify({
        ...(o.system ? { systemInstruction: { parts: [{ text: o.system }] } } : {}),
        ...(Object.keys(gen).length ? { generationConfig: gen } : {}),
        contents: o.history,
      }),
    };
  }
  const host = hostOf(r.baseUrl);
  const official = host === "api.openai.com";
  const native = official && /^(o\d|gpt-5)/.test(r.model);
  const known = /(openai\.com|deepseek\.com|groq\.com|openrouter\.ai)$/.test(host);
  const sys = [o.system, native ? "" : NUDGE[o.level]].filter(Boolean).join("\n\n");
  return {
    url: base + "/chat/completions",
    headers,
    body: JSON.stringify({
      model: r.model,
      stream: true,
      ...(known ? { stream_options: { include_usage: true } } : {}),
      ...(o.maxOut ? (official ? { max_completion_tokens: o.maxOut } : { max_tokens: o.maxOut }) : {}),
      ...(native && o.level !== "off" ? { reasoning_effort: o.level === "max" ? "high" : o.level } : {}),
      ...(o.tools.length ? { tools: o.tools.map((t) => ({ type: "function", function: { name: t.name, description: t.description, parameters: t.schema } })) } : {}),
      messages: [...(sys ? [{ role: "system", content: sys }] : []), ...o.history],
    }),
  };
}

/** Reads a provider event stream. Every event it emits comes straight from what the provider sent. */
export async function readRound(kind: Kind, body: ReadableStream<Uint8Array>, emit: Emit): Promise<Round> {
  const dec = new TextDecoder();
  const reader = body.getReader();
  const r: Round = { text: "", calls: [], blocks: [], inTok: 0, outTok: 0 };
  const blocks: Record<number, Record<string, unknown>> = {};
  const oa: Record<number, Call> = {};
  const text = (d: string) => { if (d) { r.text += d; emit({ t: "text", d }); } };
  const think = (d: string) => { if (d) emit({ t: "think", d }); };

  const handle = (j: Record<string, unknown>) => {
    if (kind === "anthropic") {
      const type = j.type;
      if (type === "message_start") {
        const u = (j.message as { usage?: { input_tokens?: number } } | undefined)?.usage;
        if (u?.input_tokens) r.inTok = u.input_tokens;
      } else if (type === "content_block_start") {
        const cb = j.content_block as Record<string, unknown>;
        blocks[j.index as number] = { ...cb, _json: "" };
        if (cb.type === "tool_use") emit({ t: "toolprep" });
      } else if (type === "content_block_delta") {
        const b = blocks[j.index as number];
        const d = j.delta as { type: string; text?: string; thinking?: string; signature?: string; partial_json?: string };
        if (!b) return;
        if (d.type === "text_delta") { b.text = String(b.text ?? "") + (d.text ?? ""); text(d.text ?? ""); }
        else if (d.type === "thinking_delta") { b.thinking = String(b.thinking ?? "") + (d.thinking ?? ""); think(d.thinking ?? ""); }
        else if (d.type === "signature_delta") b.signature = d.signature;
        else if (d.type === "input_json_delta") b._json = String(b._json) + (d.partial_json ?? "");
      } else if (type === "message_delta") {
        const u = j.usage as { output_tokens?: number } | undefined;
        if (u?.output_tokens) r.outTok = u.output_tokens;
      } else if (type === "error") {
        const e = j.error as { message?: string } | undefined;
        throw new Error(e?.message || "The provider reported an error");
      }
      return;
    }
    if (kind === "gemini") {
      const cand = (j.candidates as { content?: { parts?: { text?: string; thought?: boolean }[] } }[] | undefined)?.[0];
      for (const p of cand?.content?.parts ?? []) {
        if (!p.text) continue;
        if (p.thought) think(p.text);
        else text(p.text);
      }
      const um = j.usageMetadata as { promptTokenCount?: number; candidatesTokenCount?: number; thoughtsTokenCount?: number } | undefined;
      if (um) {
        r.inTok = um.promptTokenCount ?? r.inTok;
        r.outTok = (um.candidatesTokenCount ?? 0) + (um.thoughtsTokenCount ?? 0);
      }
      return;
    }
    const er = j.error as { message?: string } | undefined;
    if (er) throw new Error(er.message || "The provider reported an error");
    const u = j.usage as { prompt_tokens?: number; completion_tokens?: number } | null | undefined;
    if (u) { r.inTok = u.prompt_tokens ?? r.inTok; r.outTok = u.completion_tokens ?? r.outTok; }
    const d = (j.choices as { delta?: Record<string, unknown> }[] | undefined)?.[0]?.delta;
    if (!d) return;
    const rs = d.reasoning_content ?? d.reasoning;
    if (typeof rs === "string") think(rs);
    if (typeof d.content === "string") text(d.content);
    const tcs = d.tool_calls as { index?: number; id?: string; function?: { name?: string; arguments?: string } }[] | undefined;
    for (const tc of tcs ?? []) {
      const i = tc.index ?? 0;
      const c = oa[i] ?? (oa[i] = { id: "", name: "", args: "" });
      if (tc.id) c.id = tc.id;
      if (tc.function?.name) c.name += tc.function.name;
      if (tc.function?.arguments) c.args += tc.function.arguments;
      if (c.name && !c.args) emit({ t: "toolprep" });
    }
  };

  let buf = "";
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
      let j: Record<string, unknown> | null = null;
      try {
        j = JSON.parse(data) as Record<string, unknown>;
      } catch {
        /* keep-alive or partial line */
      }
      if (j) handle(j);
    }
  }

  if (kind === "anthropic") {
    for (const i of Object.keys(blocks).map(Number).sort((a, b) => a - b)) {
      const b = { ...blocks[i] };
      const js = String(b._json ?? "");
      delete b._json;
      if (b.type === "tool_use") {
        let input: Record<string, unknown> = {};
        try { input = js ? (JSON.parse(js) as Record<string, unknown>) : {}; } catch { /* keep empty */ }
        b.input = input;
        r.calls.push({ id: String(b.id), name: String(b.name), args: JSON.stringify(input) });
        r.blocks.push(b);
      } else if (b.type === "text") {
        if (b.text) r.blocks.push(b);
      } else {
        r.blocks.push(b);
      }
    }
  } else if (kind === "openai") {
    for (const k of Object.keys(oa).map(Number).sort((a, b) => a - b)) {
      const c = oa[k];
      if (c.name) r.calls.push({ ...c, id: c.id || "call_" + k });
    }
  }
  return r;
}

export async function errorOf(resp: Response): Promise<string> {
  const txt = await resp.text().catch(() => "");
  try {
    const j = JSON.parse(txt) as { error?: { message?: string } | string; message?: string };
    const e = j.error;
    const m = typeof e === "string" ? e : e?.message ?? j.message;
    if (m) return String(m).slice(0, 400);
  } catch {
    /* not json */
  }
  return txt.slice(0, 200) || "HTTP " + resp.status;
}

/** Remaining quota exactly as the provider reports it in its response headers. */
export function limitInfo(h: Headers): string {
  const pick = (...ks: string[]) => {
    for (const k of ks) {
      const v = h.get(k);
      if (v) return v;
    }
    return "";
  };
  const tok = pick("anthropic-ratelimit-tokens-remaining", "x-ratelimit-remaining-tokens");
  const req = pick("anthropic-ratelimit-requests-remaining", "x-ratelimit-remaining-requests");
  return [tok && tok + " tokens", req && req + " requests"].filter(Boolean).join(" / ");
}

export async function listModels(kind: Kind, base: string, key: string): Promise<string[]> {
  const b = trim(base);
  const url = kind === "gemini" ? b + "/models?pageSize=1000" : kind === "anthropic" ? b + "/models?limit=1000" : b + "/models";
  const res = await safeFetch(url, { method: "GET", headers: authHeaders(kind, key), timeoutMs: 20000 });
  if (!res.ok) throw new RouteError(await errorOf(res), res.status, false);
  const j = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  const arr = (Array.isArray(j) ? j : ((j.data ?? j.models ?? []) as unknown[])) as { id?: string; name?: string; supportedGenerationMethods?: string[] }[];
  const ids = arr
    .filter((m) => kind !== "gemini" || (m.supportedGenerationMethods ?? []).includes("generateContent"))
    .map((m) => m.id ?? (m.name ?? "").replace(/^models\//, ""))
    .filter(Boolean);
  return kind === "openai" ? ids.filter((id) => !SKIP.test(id)) : ids;
}

/** Sends a tiny real request, so a model counts as unlocked only if the provider actually accepts it. */
export async function probe(kind: Kind, base: string, key: string, model: string): Promise<{ ok: boolean | null; note: string }> {
  try {
    const r: Route = { id: "", label: "", baseUrl: base, key, model };
    const history = buildHistory(kind, [{ role: "user", content: "hi", files: [] }]);
    const req = buildRequest(kind, r, { system: "", history, tools: [], level: "off", maxOut: 16 });
    const res = await safeFetch(req.url, { headers: req.headers, body: req.body, timeoutMs: 20000 });
    if (res.ok) {
      await res.body?.cancel().catch(() => {});
      return { ok: true, note: "" };
    }
    const msg = await errorOf(res);
    if (res.status === 401) return { ok: false, note: "Key rejected" };
    if (res.status === 402) return { ok: false, note: "No credit" };
    if (res.status === 403 || res.status === 404) return { ok: false, note: msg.slice(0, 120) };
    if (res.status === 429) return { ok: null, note: "Rate limited" };
    return { ok: null, note: msg.slice(0, 120) };
  } catch (e) {
    return { ok: null, note: e instanceof Error ? e.message.slice(0, 120) : "Test failed" };
  }
}

/** Only some providers expose a balance. Others return null and the app relies on response headers instead. */
export async function balanceOf(base: string, key: string): Promise<{ text: string; empty: boolean } | null> {
  const h = hostOf(base);
  try {
    if (h.endsWith("deepseek.com")) {
      const res = await safeFetch(trim(base) + "/user/balance", { method: "GET", headers: authHeaders("openai", key), timeoutMs: 10000 });
      if (!res.ok) return null;
      const j = (await res.json()) as { is_available?: boolean; balance_infos?: { currency: string; total_balance: string }[] };
      const b = j.balance_infos?.[0];
      return { text: b ? b.total_balance + " " + b.currency : "", empty: j.is_available === false };
    }
    if (h.endsWith("openrouter.ai")) {
      const res = await safeFetch(trim(base) + "/key", { method: "GET", headers: authHeaders("openai", key), timeoutMs: 10000 });
      if (!res.ok) return null;
      const j = (await res.json()) as { data?: { limit_remaining?: number | null } };
      const rem = j.data?.limit_remaining;
      if (rem === undefined) return null;
      return { text: rem === null ? "no limit" : "$" + rem.toFixed(2), empty: rem !== null && rem <= 0 };
    }
  } catch {
    /* balance is optional */
  }
  return null;
}
