import type { Conn } from '../types';

export const panelId: Record<string, string> = {
  'Skills library':'Pustaka skills','Kumpulan kemampuan yang dapat dipakai ulang oleh asisten.':'Reusable capabilities that the assistant can apply.','Import dari GitHub':'Impor dari GitHub','Ambil skill, Master Skill, dan domain playbook Markdown dari repository publik.':'Import skills, Master Skills and domain playbooks from public repositories.','Install OMNI pack':'Pasang paket OMNI','Import dokumen':'Impor dokumen','Markdown, TXT, PDF, JSON, YAML, CSV, dan teks':'Markdown, TXT, PDF, JSON, YAML, CSV and text','Starter templates':'Template awal','Ready-to-use workflows for common tasks':'Alur kerja siap pakai untuk tugas umum','templates':'template','Add skill':'Tambah skill','Your skills':'Skills kamu','installed':'terpasang','active':'aktif','Belum ada skill':'Belum ada skill','Import repository, tambahkan dokumen, atau buat skill sendiri.':'Import repository, add a document, or create your own skill.','Nama skill':'Nama skill','Aktifkan ':'Aktifkan ','Enable ':'Aktifkan ','Hapus skill':'Hapus skill','Tutup editor':'Tutup editor','Edit instruksi':'Edit instruksi','Improve with AI':'Perbaiki dengan AI','Source':'Sumber','Apply':'Terapkan','Discard':'Buang','Create a skill':'Buat skill','Skill name':'Nama skill','Describe the workflow, rules, and expected output…':'Jelaskan alur kerja, aturan, dan hasil yang diharapkan…','Save skill':'Simpan skill','Via chat:':'Lewat chat:','Plugins':'Plugin','Tools available to the assistant during a conversation.':'Alat yang tersedia bagi asisten selama percakapan.','TOOL WORKSPACE':'RUANG KERJA ALAT','Extend what Neftis can do':'Perluas kemampuan Neftis','Enable built-ins or connect services to expose their tools.':'Aktifkan alat bawaan atau hubungkan layanan untuk menambahkan alatnya.','Connect':'Hubungkan','Available':'Tersedia','Enabled':'Aktif','Connected':'Terhubung','Filter plugins':'Filter plugin','All':'Semua','Utility':'Utilitas','Developer':'Developer','Neftis tools':'Alat Neftis','tools':'alat','Run in the Neftis runtime':'Berjalan di Neftis','BUILT-IN':'BAWAAN','Paused':'Dijeda','Manage':'Kelola','No description provided by the server.':'Server tidak memberikan deskripsi.','No matching tools':'Tidak ada alat yang cocok','Try another search or category.':'Coba kata kunci atau kategori lain.','No connected tools yet':'Belum ada alat terhubung','Add a service from the connector directory.':'Tambahkan layanan dari direktori konektor.','Browse connectors':'Jelajahi konektor','No connectors yet':'Belum ada konektor','Add an MCP server endpoint to discover its available tools.':'Tambahkan endpoint server MCP untuk menemukan alat yang tersedia.','Your connected MCP servers will appear here with their discovered tools and connection controls.':'Server MCP yang terhubung akan tampil bersama alat dan kontrolnya.','Use endpoint':'Gunakan endpoint','Connected servers':'Server terhubung','Search tools and plugins':'Cari alat dan plugin',
};

export function panelText(locale: 'id' | 'en', value: string) {
  if (locale === 'id') return panelId[value] ?? value;
  return Object.entries(panelId).find(([, indonesian]) => indonesian === value)?.[0] ?? value;
}

export async function post<R>(url: string, body: unknown): Promise<R> {
  const res = await fetch(url, { method: 'POST', credentials: 'same-origin', cache: 'no-store', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const text = await res.text();
  let payload: R;
  try { payload = JSON.parse(text) as R; }
  catch { throw new Error(`Server returned an invalid response (${res.status}).`); }
  return { ...payload, _status: res.status } as R & { _status: number };
}

export type VerifyRes = { ok: boolean; error?: string; kind?: string; connection?: Conn; _status?: number };
export type LegacyAiConnection = { id?: unknown; baseUrl?: unknown; key?: unknown; model?: unknown };

export function getLegacyConnectionCount(): number {
  try {
    const raw = localStorage.getItem('nf-conns');
    const saved = raw ? JSON.parse(raw) as LegacyAiConnection[] : [];
    return Array.isArray(saved) ? saved.filter((item) => typeof item?.baseUrl === 'string' && typeof item?.key === 'string' && item.key.length >= 8).length : 0;
  } catch { return 0; }
}

export function subscribeLegacyConnections(callback: () => void) {
  window.addEventListener('storage', callback);
  return () => window.removeEventListener('storage', callback);
}
