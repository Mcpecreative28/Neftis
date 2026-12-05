import { NextResponse } from "next/server";
import { assertSafeUrl } from "../../../lib/security/safe-fetch";
import { balanceOf, listModels, probe, RouteError } from "../../../lib/ai/engine";
import { hostKind } from "../../../lib/ai/meta";

export const runtime = "nodejs";
export const maxDuration = 60;

// Lists the models a key can see, then really tries a few of them so "unlocked" means accepted by the provider.
export async function POST(req: Request) {
  const b = (await req.json().catch(() => null)) as { baseUrl?: unknown; key?: unknown; test?: unknown } | null;
  const baseUrl = typeof b?.baseUrl === "string" ? b.baseUrl.trim().slice(0, 300) : "";
  const key = typeof b?.key === "string" ? b.key.trim().slice(0, 500) : "";
  if (key.length < 8) return NextResponse.json({ ok: false, error: "Enter an API key" });
  try {
    assertSafeUrl(baseUrl);
    const kind = hostKind(baseUrl);
    const ids = await listModels(kind, baseUrl, key);
    const want = Array.isArray(b?.test) ? (b.test as unknown[]).filter((x): x is string => typeof x === "string").slice(0, 12) : ids.slice(0, 8);
    const out = new Map<string, { ok: boolean | null; note: string }>();
    for (let i = 0; i < want.length; i += 4) {
      await Promise.all(want.slice(i, i + 4).map(async (m) => { out.set(m, await probe(kind, baseUrl, key, m)); }));
    }
    const bal = await balanceOf(baseUrl, key);
    return NextResponse.json({
      ok: true,
      kind,
      models: ids.map((id) => ({ id, ok: out.get(id)?.ok ?? null, note: out.get(id)?.note ?? "" })),
      balance: bal?.text ?? "",
      empty: bal?.empty ?? false,
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Verification failed";
    const status = e instanceof RouteError ? e.status : 0;
    return NextResponse.json({ ok: false, error: status === 401 ? "The key was rejected (401)" : msg });
  }
}
