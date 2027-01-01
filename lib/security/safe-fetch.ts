import dns from 'node:dns';
import http from 'node:http';
import https from 'node:https';
import net from 'node:net';
import { Readable } from 'node:stream';

/** True only for publicly routable addresses. */
export function isPublicIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split('.').map(Number);
    if (a === 0 || a === 10 || a === 127 || a >= 224) return false;
    if (a === 100 && b >= 64 && b <= 127) return false;
    if (a === 169 && b === 254) return false;
    if (a === 172 && b >= 16 && b <= 31) return false;
    if (a === 192 && (b === 168 || b === 0)) return false;
    if (a === 198 && (b === 18 || b === 19)) return false;
    return true;
  }
  if (net.isIPv6(ip)) {
    const v = ip.toLowerCase();
    if (v === '::' || v === '::1') return false;
    if (v.startsWith('::ffff:')) {
      const m = v.slice(7);
      return m.includes('.') ? isPublicIp(m) : false;
    }
    if (/^f[cd]/.test(v) || /^fe[89ab]/.test(v) || v.startsWith('ff')) return false;
    if (v.startsWith('64:ff9b') || v.startsWith('2002:') || v.startsWith('2001:db8')) return false;
    return true;
  }
  return false;
}

/**
 * Local model servers (Ollama, LM Studio, llama.cpp, Free Claude Code) are
 * allowed only during development or when the operator explicitly opts in on
 * a self-hosted deployment. Production defaults keep blocking loopback/LAN.
 */
export function localProvidersAllowed(): boolean {
  return process.env.NODE_ENV === 'development' || process.env.NEFTIS_ALLOW_LOCAL_PROVIDERS === '1';
}

function normalizedHost(u: URL): string {
  return u.hostname.replace(/^\[|\]$/g, '').replace(/\.$/, '').toLowerCase();
}

export function isLoopbackHost(hostname: string): boolean {
  const host = hostname.replace(/^\[|\]$/g, '').replace(/\.$/, '').toLowerCase();
  if (host === 'localhost' || host === '::1') return true;
  if (net.isIPv4(host)) return host.startsWith('127.');
  if (net.isIPv6(host)) {
    if (host === '::ffff:127.0.0.1') return true;
    return false;
  }
  return false;
}

/** Validates a user-supplied URL. Throws an Error with a readable message. */
export function assertSafeUrl(raw: string): URL {
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    throw new Error('The URL is not valid');
  }
  if (u.username || u.password) throw new Error('The URL must not contain credentials');
  const host = normalizedHost(u);
  const loopback = isLoopbackHost(host) && localProvidersAllowed();
  if (loopback) {
    if (u.protocol !== 'http:' && u.protocol !== 'https:') throw new Error('The URL must use http:// or https://');
    return u;
  }
  if (u.protocol !== 'https:') throw new Error('The URL must start with https://');
  if (u.port && u.port !== '443') throw new Error('Only the default https port is allowed');
  if (net.isIP(host) !== 0) {
    if (!isPublicIp(host)) throw new Error('The URL must point to a public address');
  } else if (!host.includes('.') || host === 'localhost' || /\.(localhost|local|internal|lan|home)$/.test(host)) {
    throw new Error('The URL must point to a public domain');
  }
  return u;
}

// Runs on every connection, so a hostname that later resolves to a private address is still blocked.
const guardedLookup: net.LookupFunction = (hostname, options, cb) => {
  dns.lookup(hostname, { ...options, all: true }, (err, addrs) => {
    if (err) return cb(err, '', 0);
    const list = addrs as dns.LookupAddress[];
    if (list.length === 0 || !list.every((a) => isPublicIp(a.address))) {
      return cb(new Error('The address resolves to a blocked network'), '', 0);
    }
    if (options.all) return cb(null, list);
    return cb(null, list[0].address, list[0].family);
  });
};

/** HTTPS request to a user-supplied URL. No redirects are followed and private addresses are refused. */
export function safeFetch(
  rawUrl: string,
  init: { method?: 'GET' | 'POST'; headers?: Record<string, string>; body?: string; timeoutMs?: number; maxResponseBytes?: number; signal?: AbortSignal },
): Promise<Response> {
  return new Promise((resolve, reject) => {
    let url: URL;
    try {
      url = assertSafeUrl(rawUrl);
    } catch (e) {
      reject(e);
      return;
    }
    const headers: Record<string, string> = { ...(init.headers ?? {}) };
    if (init.body !== undefined) {
      headers['Content-Type'] = headers['Content-Type'] ?? 'application/json';
      headers['Content-Length'] = String(Buffer.byteLength(init.body));
    }
    const localLoopback = isLoopbackHost(normalizedHost(url)) && localProvidersAllowed();
    const transport = url.protocol === 'http:' ? http : https;
    const options = {
      method: init.method ?? (init.body !== undefined ? 'POST' : 'GET'), headers,
      ...(localLoopback ? {} : { lookup: guardedLookup }),
      timeout: init.timeoutMs ?? 120000,
    };
    const req = transport.request(
      url,
      options,
      (res) => {
        const h = new Headers();
        for (const [k, v] of Object.entries(res.headers)) {
          if (Array.isArray(v)) h.set(k, v.join(', '));
          else if (v !== undefined) h.set(k, v);
        }
        const status = res.statusCode ?? 502;
        const empty = status === 204 || status === 205 || status === 304;
        const source = Readable.toWeb(res) as unknown as ReadableStream<Uint8Array>;
        let body = source;
        if (init.maxResponseBytes && init.maxResponseBytes > 0) {
          const reader = source.getReader();
          let received = 0;
          body = new ReadableStream<Uint8Array>({
            async pull(controller) {
              try {
                const chunk = await reader.read();
                if (chunk.done) { controller.close(); return; }
                received += chunk.value.byteLength;
                if (received > init.maxResponseBytes!) {
                  await reader.cancel();
                  controller.error(new Error('Remote response exceeded the allowed size.'));
                  return;
                }
                controller.enqueue(chunk.value);
              } catch (error) { controller.error(error); }
            },
            cancel(reason) { return reader.cancel(reason); },
          });
        }
        resolve(new Response(empty ? null : body, { status, headers: h }));
      },
    );
    req.on('timeout', () => req.destroy(new Error('The server took too long to respond')));
    req.on('error', reject);
    if (init.signal) {
      if (init.signal.aborted) req.destroy(new Error('Cancelled'));
      else init.signal.addEventListener('abort', () => req.destroy(new Error('Cancelled')), { once: true });
    }
    req.end(init.body);
  });
}
