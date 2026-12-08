export function isSameOriginMutation(request: Request): boolean {
  if (request.headers.get('sec-fetch-site') === 'cross-site') return false;
  const origin = request.headers.get('origin');
  if (!origin) return true;
  try {
    const originUrl = new URL(origin);
    const forwardedHost = request.headers.get('x-forwarded-host')?.split(',')[0]?.trim();
    const expectedHost = forwardedHost || new URL(request.url).host;
    return originUrl.host.toLowerCase() === expectedHost.toLowerCase();
  } catch {
    return false;
  }
}
