import { NextResponse } from "next/server";
import { providerHeaders, resolveProvider, type ProviderId } from "@/lib/ai/providers";

export const dynamic = "force-dynamic";

type ImageConnection = {
  provider: ProviderId;
  apiKey: string;
  baseUrl?: string;
  protocol?: "openai" | "anthropic" | "google";
  authMode?: "bearer" | "x-api-key" | "google-key" | "none";
  model: string;
  userAgent?: string;
  customHeaderName?: string;
  customHeaderValue?: string;
};

export async function POST(request: Request) {
  const { auth } = await import("@/lib/auth/server");
  const { data: session } = await auth.getSession();
  if (!session?.user) return NextResponse.json({ error: "Masuk terlebih dahulu untuk membuat gambar." }, { status: 401 });

  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (origin && host) {
    try {
      if (new URL(origin).host !== host) return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
    } catch {
      return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
    }
  }

  let body: { connection?: ImageConnection; prompt?: string; size?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Permintaan tidak valid." }, { status: 400 });
  }

  const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
  const connection = body.connection;
  if (prompt.length < 3 || prompt.length > 4000) {
    return NextResponse.json({ error: "Deskripsi gambar harus berisi 3–4.000 karakter." }, { status: 400 });
  }
  if (!connection || typeof connection !== "object" ||
      !["openai", "anthropic", "google", "custom-openai", "groq", "together", "deepseek", "mistral", "cerebras", "fireworks", "siliconflow", "novita", "perplexity", "xai", "nvidia", "openrouter", "9router", "tokenharbor", "mecutinai"].includes(connection.provider) ||
      typeof connection.apiKey !== "string" || connection.apiKey.length < 8 || connection.apiKey.length > 512 ||
      typeof connection.model !== "string" || !connection.model.trim() || connection.model.length > 180) {
    return NextResponse.json({ error: "Koneksi atau model gambar tidak valid." }, { status: 400 });
  }

  let provider;
  try {
    provider = resolveProvider(connection.provider, connection.baseUrl, connection.protocol, connection.authMode);
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Base URL tidak valid." }, { status: 400 });
  }
  if (provider.kind !== "openai") {
    return NextResponse.json({
      error: "Pembuatan gambar langsung saat ini memerlukan gateway berformat OpenAI-compatible yang menyediakan endpoint /images/generations. Model chat biasa tidak otomatis memiliki kemampuan ini.",
      unsupportedImageProtocol: true,
    }, { status: 422 });
  }

  const headers = new Headers({ ...providerHeaders(provider, connection.apiKey), "Content-Type": "application/json" });
  if (typeof connection.userAgent === "string" && connection.userAgent.length <= 180 && !/[\r\n]/.test(connection.userAgent)) {
    headers.set("User-Agent", connection.userAgent);
  }
  if (typeof connection.customHeaderName === "string" && typeof connection.customHeaderValue === "string" &&
      /^[A-Za-z0-9-]{1,64}$/.test(connection.customHeaderName) && connection.customHeaderValue.length <= 512 &&
      !/[\r\n]/.test(connection.customHeaderValue) &&
      !["host","content-length","connection","cookie","origin","referer","authorization","x-api-key","x-goog-api-key","x-forwarded-for"].includes(connection.customHeaderName.toLowerCase()) &&
      !connection.customHeaderName.toLowerCase().startsWith("sec-")) {
    headers.set(connection.customHeaderName, connection.customHeaderValue);
  }

  try {
    const response = await fetch(`${provider.baseUrl}/images/generations`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        model: connection.model,
        prompt,
        n: 1,
        size: body.size && ["1024x1024", "1536x1024", "1024x1536"].includes(body.size) ? body.size : "1024x1024",
      }),
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(90000),
    });
    const payload = await response.json().catch(() => ({})) as {
      data?: Array<{ url?: unknown; b64_json?: unknown; revised_prompt?: unknown }>;
      error?: { message?: unknown } | string;
    };
    if (!response.ok) {
      const detail = typeof payload.error === "string" ? payload.error : typeof payload.error?.message === "string" ? payload.error.message : `Gateway mengembalikan HTTP ${response.status}.`;
      return NextResponse.json({ error: detail.slice(0, 320), unsupportedImageProtocol: [404, 405, 415, 501].includes(response.status) }, { status: response.status === 429 ? 429 : 502 });
    }
    const image = payload.data?.[0];
    if (typeof image?.url === "string" && /^https:\/\//i.test(image.url)) {
      return NextResponse.json({ imageUrl: image.url, revisedPrompt: typeof image.revised_prompt === "string" ? image.revised_prompt : null });
    }
    if (typeof image?.b64_json === "string" && image.b64_json.length <= 12_000_000) {
      return NextResponse.json({ imageUrl: `data:image/png;base64,${image.b64_json}`, revisedPrompt: typeof image.revised_prompt === "string" ? image.revised_prompt : null });
    }
    return NextResponse.json({ error: "Gateway merespons, tetapi tidak mengirim URL atau data gambar yang dikenali." }, { status: 502 });
  } catch (error) {
    const message = error instanceof Error && error.name === "TimeoutError"
      ? "Pembuatan gambar melewati batas waktu 90 detik."
      : "Gateway gambar tidak dapat dijangkau. Periksa Base URL dan dukungan endpoint /images/generations.";
    console.error("[neftis-ai] Image generation failed", error);
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
