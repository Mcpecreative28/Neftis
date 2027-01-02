/** Returns a safe same-origin path for post-login redirects, or the fallback. */
export function safeNextPath(raw: string | null | undefined, fallback = "/dashboard"): string {
  if (!raw) return fallback;
  let path = raw;
  try { path = decodeURIComponent(raw); } catch { return fallback; }
  if (/[\u0000-\u001f\u007f]/.test(path)) return fallback;
  if (!path.startsWith("/") || path.startsWith("//") || path.includes("\\")) return fallback;
  try {
    const parsed = new URL(path, "https://neftis.local");
    if (parsed.origin !== "https://neftis.local") return fallback;
  } catch { return fallback; }
  if (/^\/(login|register|api)(\/|\?|#|$)/.test(path)) return fallback;
  return path;
}

/** Reads ?next= from the current browser URL (client only). */
export function nextFromLocation(fallback = "/dashboard"): string {
  if (typeof window === "undefined") return fallback;
  return safeNextPath(new URLSearchParams(window.location.search).get("next"), fallback);
}
