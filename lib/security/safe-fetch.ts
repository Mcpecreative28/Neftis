import dns from "node:dns";
import https from "node:https";
import net from "node:net";
import { Readable } from "node:stream";

/** True only for publicly routable addresses. Everything private, loopback, link-local or reserved is rejected. */
export function isPublicIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split(".").map(Number);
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
    if (v === "::" || v === "::1") return false;
    if (v.startsWith("::ffff:")) {
      const mapped = v.slice(7);
      return mapped.includes(".") ? isPublicIp(mapped) : false;
    }
    if (/^f[cd]/.test(v) || /^fe[89ab]/.test(v) || v.startsWith("ff")) return false;
    if (v.startsWith("64:ff9b") || v.startsWith("2002:") || v.startsWith("2001:db8")) return false;
    return true;
  }
  return false;
}

/** Validates a user-supplied base URL. Throws an Error with a readable message. */
export function assertSafeUrl(raw: string): URL {
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    throw new Error("Base URL is not a valid URL");
  }
  if (u.protocol !== "https:") throw new Error("Base URL must start with https://");
  if (u.username || u.password) throw new Error("Base URL must not contain credentials");
  if (u.port && u.port !== "443") throw new Error("Only the default https port is allowed");
  const host = u.hostname.replace(/^\[|\]$/g, "").replace(/\.$/, "").toLowerCase();
  const isIp = net.isIP(host) !== 0;
  if (isIp) {
    if (!isPublicIp(host)) throw new Error("Base URL must point to a public address");
  } else if (!host.includes(".") || host === "localhost" || /\.(localhost|local|internal|lan|home)$/.test(host)) {
    throw new Error("Base URL must point to a public domain");
  }
  return u;
}

// Runs on every connection, so a hostname that later resolves to a private address is still blocked.
const guardedLookup: net.LookupFunction = (hostname, options, cb) => {
  dns.lookup(hostname, { ...options, all: true }, (err, addrs) => {
    if (err) return cb(err, "", 0);
    const list = addrs as dns.LookupAddress[];
    if (list.length === 0 || !list.every((a) => isPublicIp(a.address))) {
      return cb(new Error("Base URL resolves to a blocked address"), "", 0);
    }
    if (options.all) return cb(null, list);
    return cb(null, list[0].address, list[0].family);
  });
};

/** POST to a user-supplied https URL. No redirects are followed and private addresses are refused. */
export function safeFetch(rawUrl: string, init: { headers: Record<string, string>; body: string; timeoutMs?: number }): Promise<Response> {
  return new Promise((resolve, reject) => {
    let url: URL;
    try {
      url = assertSafeUrl(rawUrl);
    } catch (e) {
      reject(e);
      return;
    }
    const req = https.request(
      url,
      {
        method: "POST",
        headers: { ...init.headers, "Content-Type": "application/json", "Content-Length": String(Buffer.byteLength(init.body)) },
        lookup: guardedLookup,
        timeout: init.timeoutMs ?? 120000,
      },
      (res) => {
        resolve(new Response(Readable.toWeb(res) as unknown as ReadableStream<Uint8Array>, { status: res.statusCode ?? 502 }));
      },
    );
    req.on("timeout", () => req.destroy(new Error("The provider took too long to respond")));
    req.on("error", reject);
    req.end(init.body);
  });
}
