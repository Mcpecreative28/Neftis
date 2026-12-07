import { NextResponse } from 'next/server';
import { requireUser } from '../../../lib/auth/require-user';
import { assertSafeUrl } from '../../../lib/security/safe-fetch';
import { balanceOf, listModels, probe } from '../../../lib/ai/engine';
import { hostKind, normalizeBaseUrl } from '../../../lib/ai/meta';

export const runtime = 'nodejs';
export const maxDuration = 60;

const bad = (error: string) => NextResponse.json({ ok: false, error });
const MODEL = /^[A-Za-z0-9._:\/@+-]{1,120}$/;

export async function POST(req: Request) {
  const unauthorized = await requireUser();
  if (unauthorized) return unauthorized;

  const b = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const rawBaseUrl = typeof b?.baseUrl === 'string' ? b.baseUrl.trim().slice(0, 300) : '';
  let baseUrl = rawBaseUrl;
  try {
    baseUrl = normalizeBaseUrl(rawBaseUrl);
  } catch {
    return bad('Enter a valid HTTPS API URL');
  }
  const key = typeof b?.key === 'string' ? b.key.trim().slice(0, 500) : '';
  const manual = typeof b?.model === 'string' ? b.model.trim() : '';
  const test = b?.test;
  if (key.length < 8) return bad('Missing API key');
  try {
    assertSafeUrl(baseUrl);
  } catch (e) {
    return bad(e instanceof Error ? e.message : 'Invalid base URL');
  }
  const kind = hostKind(baseUrl);

  let ids: string[] = [];
  let listErr = '';
  try {
    ids = await listModels(kind, baseUrl, key);
  } catch (e) {
    listErr = e instanceof Error ? e.message : 'Could not list models';
    if (!manual) return bad(listErr);
  }

  const asked = Array.isArray(test) ? test.filter((x): x is string => typeof x === 'string') : ids.slice(0, 8);
  const want = [...(manual ? [manual] : []), ...asked].filter((m, i, a) => MODEL.test(m) && a.indexOf(m) === i).slice(0, 12);
  const res = new Map<string, { ok: boolean | null; note: string }>();
  for (let i = 0; i < want.length; i += 4) {
    await Promise.all(want.slice(i, i + 4).map(async (m) => { res.set(m, await probe(kind, baseUrl, key, m)); }));
  }
  if (listErr && manual && res.get(manual)?.ok !== true) return bad(res.get(manual)?.note || listErr);
  if (manual && !ids.includes(manual)) ids = [manual, ...ids];

  const bal = await balanceOf(baseUrl, key);
  return NextResponse.json({
    ok: true,
    kind,
    models: ids.map((id) => ({ id, ok: res.get(id)?.ok ?? null, note: res.get(id)?.note ?? '' })),
    balance: bal?.text ?? '',
    empty: bal?.empty ?? false,
  });
}
