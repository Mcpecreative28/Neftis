import { NextResponse } from 'next/server';
import { requireUser } from '@/lib/auth/require-user';

export const runtime = 'nodejs';
export const maxDuration = 30;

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
  const unauthorized = await requireUser();
  if (unauthorized) return unauthorized;

  const body = await request.json().catch(() => null) as { url?: unknown } | null;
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
      return entry.type === 'blob' && inSkills && /(^|\/)SKILL\.md$/i.test(path) && (!parsed.prefix || path.startsWith(parsed.prefix + '/')) && (entry.size ?? 0) > 0 && (entry.size ?? 0) <= 24000;
    });
    const seen = new Set<string>();
    const selected = entries.filter((entry) => {
      if (!entry.sha || seen.has(entry.sha)) return false;
      seen.add(entry.sha);
      return true;
    }).slice(0, 30);
    if (!selected.length) return json('Tidak menemukan file SKILL.md pada folder skills repository ini.');

    const imported: ImportedSkill[] = [];
    let total = 0;
    for (const entry of selected) {
      const path = entry.path ?? '';
      const rawUrl = 'https://raw.githubusercontent.com/' + parsed.owner + '/' + parsed.repo + '/' + encodeURIComponent(ref) + '/' + path.split('/').map(encodeURIComponent).join('/');
      const fileRes = await fetch(rawUrl, { cache: 'no-store', signal: AbortSignal.timeout(10000) });
      if (!fileRes.ok) continue;
      const text = (await fileRes.text()).slice(0, 24000).trim();
      if (!text || text.includes('\u0000')) continue;
      total += text.length;
      if (total > 360000) break;
      const parts = path.split('/');
      const folder = parts.length > 2 ? parts[parts.length - 2] : parsed.repo;
      const name = folder.replace(/[-_]/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
      imported.push({ id: crypto.randomUUID(), name, text, on: true, source: parsed.source + '/blob/' + ref + '/' + path, file: path });
    }
    if (!imported.length) return json('File skill ditemukan, tetapi tidak ada yang dapat diunduh.');
    return NextResponse.json({ ok: true, repository: parsed.source, ref, count: imported.length, skills: imported });
  } catch (error) {
    console.error('[Neftis skill import]', error);
    return json(error instanceof Error && error.name === 'TimeoutError' ? 'GitHub terlalu lama merespons. Coba lagi.' : 'Gagal mengimpor skill dari GitHub.', 502);
  }
}
