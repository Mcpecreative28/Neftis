import { NextResponse } from "next/server";
import { providerHeaders, providers, resolveProvider, type ProviderId } from "@/lib/ai/providers";

export const dynamic = "force-dynamic";
type ChatAttachment = { kind: "image" | "document" | "video-frame"; name: string; mimeType: string; data?: string; text?: string };
type ChatMessage = { role: "user" | "assistant"; content: string; attachments?: ChatAttachment[] };
type Connection = {
  id: string;
  provider: ProviderId;
  apiKey: string;
  baseUrl?: string;
  protocol?: "openai" | "anthropic" | "google";
  authMode?: "bearer" | "x-api-key" | "google-key" | "none";
  model: string;
  models?: string[];
  reasoning?: string;
  userAgent?: string;
  customHeaderName?: string;
  customHeaderValue?: string;
};

function isValidMessage(value: unknown): value is ChatMessage {
  if (!value || typeof value !== "object") return false;
  const message = value as ChatMessage;
  if (!["user", "assistant"].includes(message.role) || typeof message.content !== "string" || message.content.length > 24000) return false;
  if (message.attachments === undefined) return true;
  if (!Array.isArray(message.attachments) || message.attachments.length > 8) return false;
  return message.attachments.every((entry) => {
    if (!entry || typeof entry !== "object") return false;
    const item = entry as ChatAttachment;
    const allowed = ["image/jpeg", "image/png", "image/webp", "image/gif", "application/pdf", "text/plain", "audio/mpeg", "audio/wav", "audio/x-wav", "audio/mp4", "audio/ogg", "audio/webm", "audio/aac", "audio/flac"];
    return typeof item.name === "string" && item.name.length <= 180 &&
      typeof item.mimeType === "string" && allowed.includes(item.mimeType) &&
      (item.data === undefined || (typeof item.data === "string" && item.data.length <= 9_000_000)) &&
      (item.text === undefined || (typeof item.text === "string" && item.text.length <= 160000));
  });
}

function attachmentBase64(value: string) {
  const comma = value.indexOf(",");
  return comma >= 0 ? value.slice(comma + 1) : value;
}
function messageText(message: ChatMessage) {
  const documents = (message.attachments ?? []).filter((item) => item.text).map((item) => "\n\n[File: " + item.name + "]\n" + item.text).join("");
  return message.content + documents;
}

function toAnthropicMessages(messages: ChatMessage[]) {
  return messages.map((message) => {
    const content: Array<Record<string, unknown>> = [{ type: "text", text: messageText(message) }];
    for (const item of message.attachments ?? []) {
      if (!item.data) continue;
      if (item.mimeType.startsWith("image/")) {
        content.push({ type: "image", source: { type: "base64", media_type: item.mimeType, data: attachmentBase64(item.data) } });
      } else if (item.mimeType === "application/pdf") {
        content.push({ type: "document", source: { type: "base64", media_type: "application/pdf", data: attachmentBase64(item.data) } });
      }
    }
    return { role: message.role, content };
  });
}

function toGoogleContents(messages: ChatMessage[]) {
  return messages.map((message) => {
    const parts: Array<Record<string, unknown>> = [{ text: messageText(message) }];
    for (const item of message.attachments ?? []) {
      if (item.data) parts.push({ inlineData: { mimeType: item.mimeType, data: attachmentBase64(item.data) } });
    }
    return { role: message.role === "assistant" ? "model" : "user", parts };
  });
}

function toOpenAIMessages(messages: ChatMessage[]) {
  return messages.map((message) => {
    const images = (message.attachments ?? []).filter((item) => item.data && item.mimeType.startsWith("image/"));
    const audio = (message.attachments ?? []).filter((item) => item.data && item.mimeType.startsWith("audio/"));
    const content = images.length || audio.length
      ? [
          { type: "text", text: messageText(message) },
          ...images.map((item) => ({ type: "image_url", image_url: { url: item.data } })),
          ...audio.map((item) => ({ type: "input_audio", input_audio: { data: attachmentBase64(item.data!), format: item.mimeType === "audio/mpeg" ? "mp3" : "wav" } })),
        ]
      : messageText(message);
    return { role: message.role, content };
  });
}

function tokenCount(...values: unknown[]): number | null {
  for (const value of values) {
    const parsed = typeof value === "number" ? value : typeof value === "string" && value.trim() ? Number(value) : NaN;
    if (Number.isFinite(parsed) && parsed >= 0) return Math.trunc(parsed);
  }
  return null;
}

function extractUsage(payload: Record<string, any>) {
  const candidates = [payload.usage, payload.usageMetadata, payload.tokenUsage, payload.meta?.usage, payload.response?.usage]
    .filter((item) => item && typeof item === "object");
  let input: number | null = null;
  let output: number | null = null;
  let total: number | null = null;
  for (const usage of candidates) {
    input ??= tokenCount(usage.prompt_tokens, usage.input_tokens, usage.inputTokens, usage.promptTokenCount, usage.inputTokenCount, usage.prompt_tokens);
    output ??= tokenCount(usage.completion_tokens, usage.output_tokens, usage.outputTokens, usage.candidatesTokenCount, usage.outputTokenCount, usage.completionTokenCount);
    total ??= tokenCount(usage.total_tokens, usage.totalTokens, usage.totalTokenCount);
  }
  if (input === null && output === null && total === null) return null;
  if (input === null) input = total === null ? 0 : Math.max(0, total - (output ?? 0));
  if (output === null) output = total === null ? 0 : Math.max(0, total - input);
  return { input, output, source: "reported" as const };
}

function estimateTokens(value: string) {
  return value.trim() ? Math.max(1, Math.ceil(value.length / 4)) : 0;
}

async function requestProvider(connection: Connection, messages: ChatMessage[]) {
  const provider = resolveProvider(connection.provider, connection.baseUrl, connection.protocol, connection.authMode);
  if (provider.kind === "openai" && messages.some((message) => message.attachments?.some((item) => item.mimeType === "application/pdf"))) {
    const error = new Error("Koneksi ini belum mendukung PDF. Coba koneksi Anthropic atau Gemini, atau salin teks PDF ke pesan.") as Error & { status: number };
    error.status = 415;
    throw error;
  }
  if (provider.kind === "anthropic" && messages.some((message) => message.attachments?.some((item) => item.mimeType.startsWith("audio/")))) {
    const error = new Error("Koneksi Anthropic ini belum mendukung lampiran audio langsung. Gunakan koneksi Gemini atau OpenAI-compatible dengan audio WAV/MP3.") as Error & { status: number };
    error.status = 415;
    throw error;
  }
  if (provider.kind === "openai" && messages.some((message) => message.attachments?.some((item) => item.mimeType.startsWith("audio/") && !["audio/mpeg", "audio/wav", "audio/x-wav"].includes(item.mimeType)))) {
    const error = new Error("Koneksi OpenAI-compatible menerima audio MP3 atau WAV. Untuk format audio lain, gunakan koneksi Gemini.") as Error & { status: number };
    error.status = 415;
    throw error;
  }
  const headers = new Headers({ ...providerHeaders(provider, connection.apiKey), "Content-Type": "application/json" });
  if (connection.userAgent) headers.set("User-Agent", connection.userAgent);
  if (connection.customHeaderName && connection.customHeaderValue) headers.set(connection.customHeaderName, connection.customHeaderValue);
  let response: Response;
  if (provider.kind === "anthropic") {
    response = await fetch(`${provider.baseUrl}/messages`, {
      method: "POST", headers,
      body: JSON.stringify({ model: connection.model, max_tokens: 2048, messages: toAnthropicMessages(messages) }),
      cache: "no-store", redirect: "error", signal: AbortSignal.timeout(35000),
    });
  } else if (provider.kind === "google") {
    response = await fetch(`${provider.baseUrl}/models/${encodeURIComponent(connection.model)}:generateContent`, {
      method: "POST", headers,
      body: JSON.stringify({ contents: toGoogleContents(messages), generationConfig: { maxOutputTokens: 2048 } }),
      cache: "no-store", redirect: "error", signal: AbortSignal.timeout(35000),
    });
  } else {
    response = await fetch(`${provider.baseUrl}/chat/completions`, {
      method: "POST", headers,
      body: JSON.stringify({ model: connection.model, messages: toOpenAIMessages(messages), ...(connection.reasoning ? { reasoning_effort: connection.reasoning } : {}) }),
      cache: "no-store", redirect: "error", signal: AbortSignal.timeout(35000),
    });
  }

  const payload = await response.json().catch(() => ({})) as Record<string, any>;
  if (!response.ok) {
    const error = new Error(typeof payload.error?.message === "string" ? payload.error.message.slice(0, 240) : `Provider returned HTTP ${response.status}.`) as Error & { status: number };
    error.status = response.status;
    throw error;
  }
  const content = provider.kind === "anthropic"
    ? (payload.content ?? []).filter((part: any) => part.type === "text").map((part: any) => part.text).join("")
    : provider.kind === "google"
      ? (payload.candidates?.[0]?.content?.parts ?? []).map((part: any) => part.text ?? "").join("")
      : payload.choices?.[0]?.message?.content;
  if (typeof content !== "string") throw new Error("Provider returned an unsupported response format.");
  const usage = extractUsage(payload) ?? {
    input: estimateTokens(messages.map(messageText).join("\\n")),
    output: estimateTokens(content),
    source: "estimated" as const,
  };
  return { content, usage: { input: usage.input, output: usage.output }, usageSource: usage.source, providerName: provider.name, connectionHost: new URL(provider.baseUrl).host };
}

function shouldFallback(error: unknown) {
  if (!(error instanceof Error)) return true;
  const status = (error as Error & { status?: number }).status;
  if (!status) return true;
  return [401, 402, 403, 404, 408, 409, 415, 425, 429, 500, 502, 503, 504].includes(status);
}

function imageIntent(prompt: string) {
  const text = prompt.toLowerCase();
  if (/\b(jelaskan|deskripsikan|analisis|lihat|baca|apa isi|what is in|describe|analyze)\b/.test(text)) return false;
  const action = /\b(buatkan|buat|bikin|ciptakan|hasilkan|generate|create|draw|illustrate|paint|render|design|lukis|gambarkan)\b/.test(text);
  const subject = /\b(gambar|image|picture|ilustrasi|illustration|foto|photo|poster|wallpaper|logo|ikon|icon|artwork)\b/.test(text);
  return action && subject;
}

function imageModelCandidates(connection: Connection) {
  const all = [...new Set([...(connection.models ?? []), connection.model].filter((item): item is string => typeof item === "string" && item.length > 0))];
  const imageModel = /(image|dall[-_ ]?e|imagen|flux|stable[-_ ]?diffusion|ideogram|recraft|kolors|playground|hunyuan|seedream|midjourney)/i;
  const preferred = all.filter((id) => imageModel.test(id));
  const candidates = [...new Set([...preferred, connection.model, ...all.filter((id) => !preferred.includes(id))])];
  return candidates.slice(0, 8);
}

async function requestImageProvider(connection: Connection, prompt: string) {
  const provider = resolveProvider(connection.provider, connection.baseUrl, connection.protocol, connection.authMode);
  if (provider.kind === "anthropic") throw new Error(provider.name + " belum menyediakan endpoint pembuatan gambar.");
  const candidates = imageModelCandidates(connection);
  if (!candidates.length) throw new Error("Tidak ada model yang dapat diuji pada koneksi " + provider.name + ".");
  const headers = new Headers({ ...providerHeaders(provider, connection.apiKey), "Content-Type": "application/json" });
  if (connection.userAgent) headers.set("User-Agent", connection.userAgent);
  if (connection.customHeaderName && connection.customHeaderValue) headers.set(connection.customHeaderName, connection.customHeaderValue);
  const failures: string[] = [];
  for (const model of candidates) {
    try {
      const isImagen = provider.kind === "google" && /^imagen/i.test(model);
      const endpoint = provider.kind === "google"
        ? provider.baseUrl + "/models/" + encodeURIComponent(model) + (isImagen ? ":predict" : ":generateContent")
        : provider.baseUrl + "/images/generations";
      const requestBody = provider.kind === "google"
        ? isImagen
          ? { instances: [{ prompt }], parameters: { sampleCount: 1 } }
          : { contents: [{ role: "user", parts: [{ text: prompt }] }], generationConfig: { responseModalities: ["TEXT", "IMAGE"] } }
        : { model, prompt, n: 1, size: "1024x1024" };
      const response = await fetch(endpoint, {
        method: "POST",
        headers,
        body: JSON.stringify(requestBody),
        cache: "no-store",
        redirect: "error",
        signal: AbortSignal.timeout(90000),
      });
      const payload = await response.json().catch(() => ({})) as {
        data?: Array<{ url?: unknown; b64_json?: unknown }>;
        candidates?: Array<{ content?: { parts?: Array<{ inlineData?: { mimeType?: string; data?: string } }> } }>;
        predictions?: Array<{ bytesBase64Encoded?: string; mimeType?: string }>;
        error?: { message?: unknown } | string;
      };
      if (!response.ok) {
        const detail = typeof payload.error === "string" ? payload.error : typeof payload.error?.message === "string" ? payload.error.message : "HTTP " + response.status;
        failures.push(model + ": " + detail.slice(0, 100));
        if ([401, 403, 429].includes(response.status)) break;
        continue;
      }
      const googleImage = payload.candidates?.[0]?.content?.parts?.find((part) => part.inlineData?.data)?.inlineData;
      const imagenImage = payload.predictions?.[0];
      const image = payload.data?.[0];
      const imageUrl = typeof image?.url === "string" && /^https:\/\//i.test(image.url)
        ? image.url
        : typeof image?.b64_json === "string" && image.b64_json.length <= 12_000_000
          ? "data:image/png;base64," + image.b64_json
          : googleImage?.data
            ? "data:" + (googleImage.mimeType || "image/png") + ";base64," + googleImage.data
            : imagenImage?.bytesBase64Encoded
              ? "data:" + (imagenImage.mimeType || "image/png") + ";base64," + imagenImage.bytesBase64Encoded
              : null;
      if (imageUrl) return { imageUrl, model, providerName: provider.name, connectionHost: new URL(provider.baseUrl).host };
      failures.push(model + ": respons tidak memuat gambar.");
    } catch (error) {
      failures.push(model + ": " + (error instanceof Error ? error.message : "network error"));
    }
  }
  throw new Error("Neftis belum menemukan model gambar yang cocok. Model yang diuji: " + failures.join(" · ").slice(0, 500));
}

export async function POST(request: Request) {
  const { auth } = await import("@/lib/auth/server");
  const { data: session } = await auth.getSession();
  if (!session?.user) return NextResponse.json({ error: "Sign in to use Neftis AI." }, { status: 401 });

  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (origin && host) {
    try { if (new URL(origin).host !== host) return NextResponse.json({ error: "Invalid request origin." }, { status: 403 }); }
    catch { return NextResponse.json({ error: "Invalid request origin." }, { status: 403 }); }
  }

  let body: { connections?: Connection[]; messages?: ChatMessage[] };
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request." }, { status: 400 }); }
  const { connections, messages } = body;
  if (!Array.isArray(connections) || connections.length < 1 || connections.length > 8) {
    return NextResponse.json({ error: "Tambahkan minimal satu dan maksimal delapan koneksi AI." }, { status: 400 });
  }
  if (!Array.isArray(messages) || messages.length < 1 || messages.length > 40 || messages.some((message) => !isValidMessage(message))) {
    return NextResponse.json({ error: "Message content is invalid or too large." }, { status: 400 });
  }

  const attachmentBytes = messages.reduce((total, message) => total + (message.attachments ?? []).reduce((sum, item) => sum + (item.data?.length ?? 0) + (item.text?.length ?? 0), 0), 0);
  if (attachmentBytes > 4_500_000) return NextResponse.json({ error: "Ukuran lampiran terlalu besar. Kurangi file yang dikirim dalam satu pesan." }, { status: 413 });

  const latestUserMessage = [...messages].reverse().find((message) => message.role === "user");
  const prompt = latestUserMessage?.content.trim() ?? "";
  if (imageIntent(prompt)) {
    const imageFailures: string[] = [];
    for (const connection of connections) {
      if (!connection || typeof connection !== "object" || typeof connection.id !== "string" ||
          !Object.hasOwn(providers, connection.provider) || typeof connection.apiKey !== "string" ||
          connection.apiKey.length < 8 || typeof connection.model !== "string" || !connection.model) continue;
      try {
        const image = await requestImageProvider(connection, prompt);
        return NextResponse.json({
          content: "Ini gambar yang kamu minta.",
          imageUrl: image.imageUrl,
          connectionId: connection.id,
          imageModel: image.model,
          providerName: image.providerName,
        });
      } catch (error) {
        imageFailures.push(error instanceof Error ? error.message : "Pembuatan gambar gagal.");
      }
    }
    return NextResponse.json({
      error: imageFailures.length
        ? imageFailures.join(" · ").slice(0, 900)
        : "Tidak ada koneksi yang dapat diuji untuk membuat gambar.",
      imageGeneration: true,
    }, { status: 502 });
  }

  const failures: string[] = [];
  for (const connection of connections) {
    if (!connection || typeof connection !== "object" || typeof connection.id !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(connection.id) ||
      !Object.hasOwn(providers, connection.provider) ||
      (connection.protocol !== undefined && !["openai", "anthropic", "google"].includes(connection.protocol)) ||
      (connection.authMode !== undefined && !["bearer", "x-api-key", "google-key", "none"].includes(connection.authMode)) ||
      typeof connection.apiKey !== "string" ||
      connection.apiKey.length < 8 || connection.apiKey.length > 512 ||
      typeof connection.model !== "string" || !connection.model || connection.model.length > 180 ||
      (connection.models !== undefined && (!Array.isArray(connection.models) || connection.models.length > 500 || connection.models.some((model) => typeof model !== "string" || model.length > 180))) ||
      (connection.userAgent !== undefined && (typeof connection.userAgent !== "string" || connection.userAgent.length > 180 || /[\\r\n]/.test(connection.userAgent))) ||
      (connection.customHeaderName !== undefined && (typeof connection.customHeaderName !== "string" || !/^[A-Za-z0-9-]{1,64}$/.test(connection.customHeaderName) || ["host","content-length","connection","cookie","origin","referer","authorization","x-api-key","x-goog-api-key","x-forwarded-for"].includes(connection.customHeaderName.toLowerCase()) || connection.customHeaderName.toLowerCase().startsWith("sec-"))) ||
      (connection.customHeaderValue !== undefined && (typeof connection.customHeaderValue !== "string" || connection.customHeaderValue.length > 512 || /[\\r\n]/.test(connection.customHeaderValue)))) {
      failures.push("Satu koneksi memiliki konfigurasi yang tidak valid.");
      continue;
    }
    try {
      const result = await requestProvider(connection, messages);
      let usageRecorded = false;
      try {
        const [{ db }, { usageEvents }] = await Promise.all([
          import("@/lib/database"),
          import("@/lib/database/schema"),
        ]);
        await db.insert(usageEvents).values({
          userId: session.user.id,
          requestId: crypto.randomUUID(),
          provider: result.providerName,
          model: connection.model,
          inputTokens: Math.max(0, Math.trunc(result.usage.input)),
          outputTokens: Math.max(0, Math.trunc(result.usage.output)),
          usageSource: result.usageSource,
          connectionId: connection.id,
          connectionName: result.providerName,
          connectionHost: result.connectionHost,
        });
        usageRecorded = true;
      } catch (usageError) {
        console.error("[neftis-ai] Usage event could not be recorded", usageError);
      }
      return NextResponse.json({
        ...result,
        usageRecorded,
        ...(usageRecorded ? {} : { usageWarning: "Jawaban berhasil dibuat, tetapi catatan pemakaian belum tersimpan." }),
        connectionId: connection.id,
        failover: failures.length > 0,
        failedBeforeSuccess: failures.length,
      });
    } catch (error) {
      const status = (error as Error & { status?: number }).status;
      failures.push(`${connection.id}: ${status ? `HTTP ${status}` : "network/timeout"}`);
      if (!shouldFallback(error)) {
        return NextResponse.json({ error: error instanceof Error ? error.message : "Permintaan provider gagal.", fallbackStopped: true }, { status: 502 });
      }
    }
  }
  return NextResponse.json({ error: failures.length ? `Tidak ada koneksi yang berhasil. Detail: ${failures.join(" · ")}` : "Tidak ada koneksi AI yang dapat digunakan.", attempts: failures }, { status: 502 });
}
