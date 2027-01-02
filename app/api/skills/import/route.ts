import { NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/auth/require-user';
import { consumeRateLimit } from '@/lib/security/rate-limit';
import { isSameOriginMutation } from '@/lib/security/request-origin';

export const runtime = 'nodejs';
export const maxDuration = 60;

type TreeEntry = { path?: string; type?: string; size?: number; sha?: string };
type ImportedSkill = { id: string; name: string; text: string; on: boolean; source: string; file: string };

const json = (error: string, status = 400) => NextResponse.json({ ok: false, error }, { status });

function parseRepo(input: unknown) {
  if (typeof input !== 'string') throw new Error('Masukkan URL repository GitHub.');
  const url = new URL(input.trim());
  if (url.hostname !== 'github.com' || url.protocol !== 'https:' || url.port || url.username || url.password || url.search || url.hash) throw new Error('Hanya repository publik github.com yang didukung.');
  const parts = url.pathname.split('/').filter(Boolean);
  if (parts.length < 2 || !/^[A-Za-z0-9_.-]+$/.test(parts[0]) || !/^[A-Za-z0-9_.-]+$/.test(parts[1])) throw new Error('URL repository tidak valid.');
  const owner = parts[0];
  const repo = parts[1].replace(/\.git$/i, '');
  let ref = '';
  let prefix = '';
  if (parts[2] === 'tree' && parts[3]) {
    ref = parts[3];
    prefix = parts.slice(4).join('/');
  }
  return { owner, repo, ref, prefix, source: 'https://github.com/' + owner + '/' + repo };
}

export async function POST(request: Request) {
  const user = await getAuthenticatedUser();
  if (!user) return json('Authentication required', 401);
  if (!isSameOriginMutation(request)) return json('Permintaan lintas origin ditolak.', 403);

  const raw = await request.text();
  if (new TextEncoder().encode(raw).byteLength > 8_000) return json('Permintaan terlalu besar.', 413);
  let body: { url?: unknown } | null = null;
  try { body = JSON.parse(raw) as { url?: unknown }; } catch { return json('Permintaan tidak valid.'); }

  const rate = await consumeRateLimit(user.id, 'skills-import', 6, 3600);
  if (!rate.allowed) {
    return NextResponse.json({ ok: false, error: 'Terlalu banyak impor skill. Coba lagi nanti.' }, {
      status: 429, headers: { 'Retry-After': String(rate.retryAfter), 'Cache-Control': 'no-store' },
    });
  }
  let parsed: ReturnType<typeof parseRepo>;
  try { parsed = parseRepo(body?.url); } catch (error) {
    return json(error instanceof Error ? error.message : 'URL tidak valid.');
  }

  const headers = { Accept: 'application/vnd.github+json', 'User-Agent': 'Neftis-Skill-Importer' };
  try {
    const metaRes = await fetch('https://api.github.com/repos/' + parsed.owner + '/' + parsed.repo, { headers, cache: 'no-store', signal: AbortSignal.timeout(10000) });
    if (!metaRes.ok) return json(metaRes.status === 404 ? 'Repository tidak ditemukan atau tidak publik.' : 'GitHub menolak permintaan repository (' + metaRes.status + ').', metaRes.status === 404 ? 404 : 502);
    const meta = await metaRes.json() as { default_branch?: string };
    const ref = parsed.ref || meta.default_branch || 'main';
    const treeUrl = 'https://api.github.com/repos/' + parsed.owner + '/' + parsed.repo + '/git/trees/' + encodeURIComponent(ref) + '?recursive=1';
    const treeRes = await fetch(treeUrl, { headers, cache: 'no-store', signal: AbortSignal.timeout(15000) });
    if (!treeRes.ok) return json('Daftar file repository tidak dapat dibaca (' + treeRes.status + ').', 502);
    const tree = await treeRes.json() as { tree?: TreeEntry[]; truncated?: boolean };
    if (tree.truncated) return json('Repository terlalu besar untuk dipindai sekaligus. Gunakan URL folder skills yang lebih spesifik.');
    const entries = (tree.tree ?? []).filter((entry) => {
      const path = entry.path ?? '';
      const inSkills = path.startsWith('skills/') || path.startsWith('.agents/skills/') || path.startsWith('.claude/skills/');
      const inPlaybooks = path.startsWith('PLAYBOOKS/') && path.endsWith('.md') && !path.endsWith('/README.md');
      const isMaster = path === 'MASTER/SKILL.md';
      const supported = (inSkills && /(^|\/)SKILL\.md$/i.test(path)) || inPlaybooks || isMaster;
      return entry.type === 'blob' && supported && (!parsed.prefix || path.startsWith(parsed.prefix + '/')) && (entry.size ?? 0) > 0 && (entry.size ?? 0) <= 24000;
    });
    const seen = new Set<string>();
    const selected = entries.filter((entry) => {
      if (!entry.sha || seen.has(entry.sha)) return false;
      seen.add(entry.sha);
      return true;
    }).slice(0, 48);
    if (!selected.length) return json('Tidak menemukan SKILL.md atau domain playbook Markdown yang didukung.');

    const imported: ImportedSkill[] = [];
    let total = 0;
    for (let offset = 0; offset < selected.length; offset += 6) {
      const batch = selected.slice(offset, offset + 6);
      const results = await Promise.all(batch.map(async (entry) => {
        const path = entry.path ?? '';
        const rawUrl = 'https://raw.githubusercontent.com/' + parsed.owner + '/' + parsed.repo + '/' + encodeURIComponent(ref) + '/' + path.split('/').map(encodeURIComponent).join('/');
        const fileRes = await fetch(rawUrl, { cache: 'no-store', signal: AbortSignal.timeout(10000) });
        if (!fileRes.ok) return null;
        const text = (await fileRes.text()).slice(0, 24000).trim();
        if (!text || text.includes('\u0000')) return null;
        const parts = path.split('/');
        const filename = parts[parts.length - 1].replace(/\.md$/i, '');
        const folder = parts.length > 2 ? parts[parts.length - 2] : parsed.repo;
        const label = path.startsWith('PLAYBOOKS/') ? filename : path === 'MASTER/SKILL.md' ? 'KAVETH Master Orchestrator' : folder;
        const name = label.replace(/[-_]/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
        return { id: crypto.randomUUID(), name, text, on: true, source: parsed.source + '/blob/' + ref + '/' + path, file: path };
      }));
      for (const item of results) {
        if (!item) continue;
        if (total + item.text.length > 360000) break;
        total += item.text.length;
        imported.push(item);
      }
      if (total >= 360000) break;
    }
    if (!imported.length) return json('File skill ditemukan, tetapi tidak ada yang dapat diunduh.');
    return NextResponse.json({ ok: true, repository: parsed.source, ref, count: imported.length, skills: imported });
  } catch (error) {
    console.error('[Neftis skill import]', error);
    return json(error instanceof Error && error.name === 'TimeoutError' ? 'GitHub terlalu lama merespons. Coba lagi.' : 'Gagal mengimpor skill dari GitHub.', 502);
  }
}
