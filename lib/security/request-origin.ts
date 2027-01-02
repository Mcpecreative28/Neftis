/** Rejects cross-origin browser mutations while keeping server-to-server calls usable. */
export function isSameOriginMutation(request: Request): boolean {
  const site = request.headers.get('sec-fetch-site')?.toLowerCase();
  if (site === 'cross-site') return false;

  const origin = request.headers.get('origin');
  const referer = request.headers.get('referer');
  const source = origin || referer;

  // Modern browsers send Origin on POST/PATCH/DELETE. Requests without either
  // header are server-side clients (no ambient browser cookies), so they can
  // pass; explicit Sec-Fetch-Site values still have to be same-origin.
  if (!source) return !site || site === 'same-origin' || site === 'none';
  if (site && site !== 'same-origin' && site !== 'none') return false;

  try {
    const sourceUrl = new URL(source);
    const requestUrl = new URL(request.url);
    const forwardedHost = request.headers.get('x-forwarded-host')?.split(',')[0]?.trim();
    const forwardedProto = request.headers.get('x-forwarded-proto')?.split(',')[0]?.trim();
    const expectedHost = (forwardedHost || requestUrl.host).toLowerCase();
    const expectedProtocol = (forwardedProto ? forwardedProto + ':' : requestUrl.protocol).toLowerCase();
    return sourceUrl.host.toLowerCase() === expectedHost && sourceUrl.protocol.toLowerCase() === expectedProtocol;
  } catch {
    return false;
  }
}

/** Stricter same-origin check for GET routes that perform side effects (for example OAuth start). */
export function isSameOriginNavigation(request: Request): boolean {
  const site = request.headers.get('sec-fetch-site')?.toLowerCase();
  if (site) return site === 'same-origin';
  const source = request.headers.get('origin') || request.headers.get('referer');
  if (!source) return false;
  try {
    const sourceUrl = new URL(source);
    const requestUrl = new URL(request.url);
    const forwardedHost = request.headers.get('x-forwarded-host')?.split(',')[0]?.trim();
    const forwardedProto = request.headers.get('x-forwarded-proto')?.split(',')[0]?.trim();
    const expectedHost = (forwardedHost || requestUrl.host).toLowerCase();
    const expectedProtocol = (forwardedProto ? forwardedProto + ':' : requestUrl.protocol).toLowerCase();
    return sourceUrl.host.toLowerCase() === expectedHost && sourceUrl.protocol.toLowerCase() === expectedProtocol;
  } catch {
    return false;
  }
}
