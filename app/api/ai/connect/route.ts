import { NextResponse } from "next/server";
import { detectProvider, detectProviderFromBaseUrl, normalizeModels, providerHeaders, providers, resolveProvider, type ProviderId } from "@/lib/ai/providers";

export const dynamic = "force-dynamic";

type Protocol = "openai" | "anthropic" | "google";
type AuthMode = "bearer" | "x-api-key" | "google-key" | "none";

function inferProtocol(baseUrl: string): Protocol {
  const host = new URL(baseUrl).hostname.toLowerCase();
  if (host.includes("anthropic")) return "anthropic";
  if (host.includes("generativelanguage.googleapis.com") || host.includes("googleapis.com")) return "google";
  return "openai";
}

function authCandidates(preferred: AuthMode | undefined, kind: "openai" | "anthropic" | "google"): AuthMode[] {
  const defaultMode: AuthMode = kind === "google" ? "google-key" : kind === "anthropic" ? "x-api-key" : "bearer";
  const first = preferred ?? defaultMode;
  return [first, ...(["bearer", "x-api-key", "google-key", "none"] as AuthMode[]).filter((mode) => mode !== first)];
}

function modelEndpointCandidates(baseUrl: string, kind: Protocol): string[] {
  const base = baseUrl.replace(/\\/+$/, "");
  const origin = new URL(base).origin;
  const versionless = base.replace(/\\/(?:v\\d+(?:beta\\d*)?|api\\/v\\d+)$/i, "");
  const candidates = kind === "google"
    ? [
      `${base}/models`,
      `${versionless}/v1beta/models`,
      `${versionless}/v1/models`,
      `${origin}/v1beta/models`,
      `${origin}/v1/models`,
    ]
    : [
      `${base}/models`,
      `${base}/model`,
      `${versionless}/v1/models`,
      `${versionless}/models`,
      `${versionless}/model`,
      `${versionless}/api/v1/models`,
      `${versionless}/api/models`,
      `${versionless}/api/model`,
    ];
  // A #models fragment is a browser anchor, not an HTTP API endpoint.
  return [...new Set(candidates.map((value) => value.replace(/#.*$/, "").replace(/\\/+$/, "")))];
}

export async function POST(request: Request) {
  const { auth } = await import("@/lib/auth/server");
  const { data: session } = await auth.getSession();
  if (!session?.user) return NextResponse.json({ error: "Masuk terlebih dahulu untuk menggunakan Neftis AI." }, { status: 401 });

  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (origin && host) {
    try { if (new URL(origin).host !== host) return NextResponse.json({ error: "Invalid request origin." }, { status: 403 }); }
    catch { return NextResponse.json({ error: "Invalid request origin." }, { status: 403 }); }
  }

  let body: { apiKey?: string; provider?: ProviderId; baseUrl?: string; protocol?: Protocol; authMode?: AuthMode; displayName?: string; userAgent?: string; customHeaderName?: string; customHeaderValue?: string };
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request." }, { status: 400 }); }
  if (body.protocol !== undefined && !["openai", "anthropic", "google"].includes(body.protocol)) return NextResponse.json({ error: "Protokol API tidak didukung." }, { status: 400 });
  if (body.authMode !== undefined && !["bearer", "x-api-key", "google-key", "none"].includes(body.authMode)) return NextResponse.json({ error: "Metode autentikasi tidak didukung." }, { status: 400 });

  const apiKey = typeof body.apiKey === "string" ? body.apiKey.trim() : "";
  if (apiKey.length < 8 || apiKey.length > 512 || /[\r\n]/.test(apiKey)) return NextResponse.json({ error: "Format API key tidak valid." }, { status: 400 });

  const hasBaseUrl = typeof body.baseUrl === "string" && body.baseUrl.trim().length > 0;
  const baseDetected = hasBaseUrl ? detectProviderFromBaseUrl(body.baseUrl!) : null;
  const detected = baseDetected ?? detectProvider(apiKey);
  const providerId = hasBaseUrl ? "custom-openai" : body.provider ?? detected;
  if (!providerId || !Object.hasOwn(providers, providerId)) {
    return NextResponse.json({ needsBaseUrl: true, detected: null, message: "Token belum bisa dikenali dari polanya. Tambahkan Base URL dari layanan API agar Neftis bisa memeriksa endpoint dan modelnya." }, { status: 200 });
  }

  let provider;
  try {
    const protocol = body.protocol ?? (hasBaseUrl ? inferProtocol(body.baseUrl!) : providerId === "google" ? "google" : providerId === "anthropic" ? "anthropic" : "openai");
    provider = resolveProvider(providerId, body.baseUrl, protocol, body.authMode ?? "bearer");
    if (providerId === "custom-openai") provider.name = baseDetected ? providers[baseDetected].name : body.displayName?.trim().slice(0, 48) || new URL(provider.baseUrl).hostname;
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Base URL tidak valid." }, { status: 400 });
  }

  const userAgent = typeof body.userAgent === "string" ? body.userAgent.trim().slice(0, 180) : "";
  const headerName = typeof body.customHeaderName === "string" ? body.customHeaderName.trim() : "";
  const headerValue = typeof body.customHeaderValue === "string" ? body.customHeaderValue.trim() : "";
  const forbiddenHeaders = new Set(["host", "content-length", "connection", "cookie", "origin", "referer", "authorization", "x-api-key", "x-goog-api-key", "x-forwarded-for"]);
  if ((headerName && (!/^[A-Za-z0-9-]{1,64}$/.test(headerName) || forbiddenHeaders.has(headerName.toLowerCase()) || headerName.toLowerCase().startsWith("sec-"))) || headerValue.length > 512 || /[\r\n]/.test(headerValue) || /[\r\n]/.test(userAgent)) {
    return NextResponse.json({ error: "Header tambahan tidak valid atau termasuk header yang dilindungi." }, { status: 400 });
  }
  const candidates = authCandidates(body.authMode, provider.kind);
  const endpoints = modelEndpointCandidates(provider.baseUrl, provider.kind);
  const diagnostics: string[] = [];
  let acceptedAuthMode: AuthMode | null = null;
  let authRejected = 0;

  for (const authMode of candidates) {
    const candidate = { ...provider, keyHeader: authMode === "google-key" ? "google" as const : authMode };
    for (const endpoint of endpoints) {
      try {
        const headers = new Headers(providerHeaders(candidate, apiKey));
        if (userAgent) headers.set("User-Agent", userAgent);
        if (headerName && headerValue) headers.set(headerName, headerValue);
        const response = await fetch(endpoint, {
          headers,
          cache: "no-store",
          redirect: "error",
          signal: AbortSignal.timeout(9000),
        });
        if ([401, 403].includes(response.status)) {
          authRejected += 1;
          diagnostics.push(`${new URL(endpoint).pathname}: HTTP ${response.status} (${authMode})`);
          break;
        }
        if ([400, 404, 405, 410, 415, 422, 501].includes(response.status)) {
          diagnostics.push(`${new URL(endpoint).pathname}: HTTP ${response.status}`);
          continue;
        }
        if (!response.ok) {
          const detail = (await response.text()).slice(0, 180);
          diagnostics.push(`${new URL(endpoint).pathname}: HTTP ${response.status} ${detail}`);
          continue;
        }
        acceptedAuthMode = authMode;
        const payload: unknown = await response.json();
        const models = normalizeModels(providerId, payload, provider.kind);
        if (models.length) {
          return NextResponse.json({
            provider: { id: provider.id, name: provider.name, baseUrl: provider.baseUrl, kind: provider.kind, keyHeader: authMode },
            models,
            detection: { protocol: provider.kind, authMode, method: hasBaseUrl ? "base-url" : "key-pattern", recognizedProvider: detected },
            requestOptions: { userAgent, customHeaderName: headerName },
            modelEndpoint: endpoint,
          });
        }
        diagnostics.push(`${new URL(endpoint).pathname}: respons berhasil, format daftar model tidak dikenali`);
      } catch (error) {
        diagnostics.push(`${new URL(endpoint).pathname}: ${error instanceof Error ? error.name : "network error"}`);
      }
    }
    if (acceptedAuthMode) break;
  }

  if (acceptedAuthMode) {
    return NextResponse.json({
      provider: { id: provider.id, name: provider.name, baseUrl: provider.baseUrl, kind: provider.kind, keyHeader: acceptedAuthMode },
      models: [],
      modelsUnavailable: true,
      detection: { protocol: provider.kind, authMode: acceptedAuthMode, method: hasBaseUrl ? "base-url" : "key-pattern", recognizedProvider: detected },
      requestOptions: { userAgent, customHeaderName: headerName },
      endpointCandidates: endpoints,
      diagnostics,
      message: "Koneksi merespons, tetapi daftar model tidak tersedia. Kamu tetap bisa memakai koneksi ini dengan memasukkan ID model secara manual.",
    });
  }

  const message = authRejected
    ? "Endpoint API ditemukan, tetapi autentikasi ditolak. Periksa API key dan metode autentikasi."
    : "Belum ada endpoint daftar model yang cocok. Koneksi tetap bisa dipakai dengan ID model manual jika API chat-nya kompatibel.";
  if (!authRejected) {
    return NextResponse.json({
      provider: { id: provider.id, name: provider.name, baseUrl: provider.baseUrl, kind: provider.kind, keyHeader: body.authMode ?? provider.keyHeader },
      models: [],
      modelsUnavailable: true,
      detection: { protocol: provider.kind, authMode: body.authMode ?? provider.keyHeader, method: hasBaseUrl ? "base-url" : "key-pattern", recognizedProvider: detected },
      requestOptions: { userAgent, customHeaderName: headerName },
      endpointCandidates: endpoints,
      diagnostics,
      message,
    });
  }
  return NextResponse.json({ error: message, endpointCandidates: endpoints, diagnostics }, { status: 502 });
}
