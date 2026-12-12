'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { authClient } from '@/lib/auth/client';
import { Icon, Logo } from '@/components/chat/icons';
import { useLocale } from '@/components/i18n/LocaleProvider';
import './workspace-pages.css';

type MemoryNode = { id: string; label: string; kind: 'chat' | 'project' | 'skill' | 'model'; detail: string; source: string; terms: string[]; links?: string[] };
type Edge = { from: string; to: string; weight: number };
type Point = MemoryNode & { x: number; y: number };


const memoryId: Record<string, string> = {
  'Conversation':'Percakapan','Conversation history':'Riwayat percakapan','No project description':'Belum ada deskripsi proyek','Project workspace':'Ruang kerja proyek','Enabled skill':'Skill aktif','Selected verified chat model':'Model chat terverifikasi yang dipilih','Model':'Model',
  'Settings':'Pengaturan','WORKSPACE':'RUANG KERJA','Overview':'Ringkasan','Activity':'Aktivitas','Projects':'Proyek','Artifacts':'Artefak','API keys':'API key','AI Workspace':'Ruang kerja AI','Model Library':'Pustaka model','Memory network':'Jaringan memori','Personality':'Kepribadian','Connectors':'Konektor','Plugins':'Plugin',
  'AI SYSTEM / CONTEXT GRAPH':'SISTEM AI / GRAFIK KONTEKS','Relasi yang dibangun dari percakapan, proyek, skills, dan model tersimpan.':'Relationships built from conversations, projects, skills and saved models.','SEMANTIC MEMORY':'MEMORI SEMANTIK','Cognee Cloud is connected and its enabled memory tools are available to Neftis.':'Cognee Cloud terhubung dan alat memorinya yang aktif tersedia untuk Neftis.','Cognee is linked but paused. Enable its connector to let Neftis use semantic recall.':'Cognee sudah terhubung tetapi dijeda. Aktifkan konektornya agar Neftis dapat memakai pencarian memori semantik.','Connect Cognee Cloud to add persistent knowledge-graph memory and semantic recall.':'Hubungkan Cognee Cloud untuk menambahkan memori knowledge graph dan pencarian semantik yang persisten.','enabled tools':'alat aktif','Manage connection':'Kelola koneksi','Connect Cognee':'Hubungkan Cognee',
  'Conversations':'Percakapan','Skills':'Skills','Models':'Model','Workspace graph':'Grafik ruang kerja','Garis menunjukkan percakapan yang ditautkan ke proyek/model atau berbagi istilah relevan.':'Lines show conversations linked to projects/models or sharing relevant terms.','Memory network graph':'Grafik jaringan memori','Memory graph is empty':'Grafik memori masih kosong','Mulai percakapan, buat proyek, atau aktifkan skill untuk membangun jaringan konteks.':'Start a conversation, create a project or enable a skill to build your context network.','Open AI workspace':'Buka ruang kerja AI','No additional detail stored.':'Tidak ada detail tambahan.','Grafik ini merangkum percakapan, proyek, skill, dan model lokal. Memori semantik lintas sesi tersedia melalui Cognee setelah akun Cognee diotorisasi dan konektornya aktif.':'This graph summarizes local conversations, projects, skills and models. Cross-session semantic memory is available through Cognee after its MCP server is configured and enabled.',
};
function memoryText(locale: 'id' | 'en', value: string) {
  if (locale === 'id') return memoryId[value] ?? value;
  return Object.entries(memoryId).find(([, indonesian]) => indonesian === value)?.[0] ?? value;
}

const words = (value: string) => new Set(value.toLowerCase().replace(/[^\p{L}\p{N} ]/gu, ' ').split(/\s+/).filter((word) => word.length > 3).slice(0, 80));

export default function MemoryNetworkPage() {
  const { locale } = useLocale();
  const { data: session, isPending } = authClient.useSession();
  const [nodes, setNodes] = useState<MemoryNode[]>([]);
  const [selected, setSelected] = useState<string>('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [cognee, setCognee] = useState<{ connected: boolean; enabled: boolean; tools: number }>({ connected: false, enabled: false, tools: 0 });

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      void (async () => {
        try {
          const [aiResponse, mcpResponse] = await Promise.all([
            fetch('/api/verify', { credentials: 'same-origin', cache: 'no-store' }),
            fetch('/api/mcp', { credentials: 'same-origin', cache: 'no-store' }),
          ]);
          const ai = aiResponse.ok ? await aiResponse.json() as { connections?: Array<{ id: string; label: string; on?: boolean; model?: string; models?: Array<{ id: string; ok?: boolean }> }> } : { connections: [] };
          const mcp = mcpResponse.ok ? await mcpResponse.json() as { connections?: Array<{ catalogId?: string; on?: boolean; tools?: Array<{ enabled?: boolean }> }> } : { connections: [] };
          const memory = (mcp.connections ?? []).find((connection) => connection.catalogId === 'cognee');
          if (active) setCognee({ connected: Boolean(memory), enabled: Boolean(memory?.on), tools: memory?.tools?.filter((tool) => tool.enabled !== false).length ?? 0 });
          const chats = JSON.parse(localStorage.getItem('nf-chats') || '[]') as Array<{ id: string; title?: string; messages?: Array<{ role?: string; content?: string; stats?: { via?: string } }> }>;
          const projects = JSON.parse(localStorage.getItem('nf-projects') || '[]') as Array<{ id: string; name: string; description?: string; chatIds?: string[] }>;
          const skills = JSON.parse(localStorage.getItem('nf-skills') || '[]') as Array<{ id: string; name: string; text?: string; on?: boolean }>;
          const connections = ai.connections ?? [];
          const next: MemoryNode[] = [
            ...chats.slice(0, 18).map((chat) => ({ id: 'chat:' + chat.id, label: chat.title || 'Conversation', kind: 'chat' as const, detail: (chat.messages ?? []).filter((message) => message.role === 'user').map((message) => message.content ?? '').join(' ').slice(0, 700), source: 'Conversation history', terms: [...words([chat.title, ...(chat.messages ?? []).map((message) => message.content ?? '')].join(' '))], links: connections.filter((connection) => (chat.messages ?? []).some((message) => message.stats?.via && (message.stats.via.includes(connection.model ?? '') || message.stats.via.includes(connection.label)))).map((connection) => 'model:' + connection.id) })),
            ...projects.slice(0, 12).map((project) => ({ id: 'project:' + project.id, label: project.name, kind: 'project' as const, detail: project.description || 'No project description', source: 'Project workspace', terms: [...words(project.name + ' ' + project.description)], links: (project.chatIds ?? []).map((id) => 'chat:' + id) })),
            ...skills.filter((skill) => skill.on).slice(0, 12).map((skill) => ({ id: 'skill:' + skill.id, label: skill.name, kind: 'skill' as const, detail: (skill.text || '').slice(0, 700), source: 'Enabled skill', terms: [...words(skill.name + ' ' + skill.text)] })),
            ...connections.filter((connection) => connection.on && connection.model).slice(0, 10).map((connection) => ({ id: 'model:' + connection.id, label: connection.model || 'Model', kind: 'model' as const, detail: connection.label, source: 'Selected verified chat model', terms: [...words(connection.model + ' ' + connection.label)] })),
          ];
          if (active) { setNodes(next); setSelected(next[0]?.id ?? ''); }
        } catch {
          if (active) setNodes([]);
        }
      })();
    }, 0);
    return () => { active = false; window.clearTimeout(timer); };
  }, []);

  useEffect(() => {
    if (!isPending && !session?.user) window.location.replace('/login?next=%2Fmemory');
  }, [isPending, session]);

  const graph = useMemo(() => {
    const cx = 420, cy = 265, rx = 350, ry = 205;
    const points: Point[] = nodes.map((node, index) => {
      const angle = (Math.PI * 2 * index) / Math.max(nodes.length, 1) - Math.PI / 2;
      return { ...node, x: cx + Math.cos(angle) * rx, y: cy + Math.sin(angle) * ry };
    });
    const edges: Edge[] = [];
    for (const point of points) {
      if (point.kind !== 'chat') continue;
      for (const other of points) {
        if (other.id === point.id || other.kind === 'chat') continue;
        const shared = point.terms.filter((term) => other.terms.includes(term));
        const linked = point.links?.includes(other.id) || other.links?.includes(point.id);
        if (linked || shared.length >= 2) edges.push({ from: point.id, to: other.id, weight: linked ? Math.max(2, shared.length) : shared.length });
      }
    }
    return { points, edges };
  }, [nodes]);

  const active = graph.points.find((point) => point.id === selected);
  const counts = { chat: nodes.filter((node) => node.kind === 'chat').length, project: nodes.filter((node) => node.kind === 'project').length, skill: nodes.filter((node) => node.kind === 'skill').length, model: nodes.filter((node) => node.kind === 'model').length };
  const navItems = [['/dashboard','Overview','dashboard'],['/ai','AI Workspace','spark'],['/activity','Activity','chat'],['/projects','Projects','doc'],['/artifacts','Artifacts','layers'],['/providers','API keys','key'],['/models','Model Library','network'],['/memory','Memory network','network'],['/personality','Personality','personality'],['/connectors','Connectors','server'],['/skills','Skills','spark'],['/plugins','Plugins','puzzle'],['/settings','Settings','settings']] as const;

  if (isPending || !session?.user) return <main className='nw-loading'><span className='nw-loader' />Neftis</main>;

  return (
    <main className='nw-shell'>
      <header className='nw-topbar'><Link href='/dashboard' className='nw-brand'><Logo className='nw-logo' /><span>Neftis</span></Link><div className='nw-top-actions'><span className='nw-user'>{session.user.name || session.user.email}</span><Link href='/settings' className='nw-icon-link' aria-label={memoryText(locale, 'Settings')} title={memoryText(locale, 'Settings')}><Icon name='settings' /></Link><button type='button' className='nw-icon-link nw-menu-trigger' aria-label={locale === 'id' ? 'Buka navigasi' : 'Open navigation'} aria-expanded={mobileMenuOpen} onClick={() => setMobileMenuOpen((open) => !open)}><Icon name={mobileMenuOpen ? 'x' : 'menu'} /></button></div>{mobileMenuOpen && <nav className='nw-mobile-menu' aria-label='Workspace navigation'>{navItems.map(([href,label,icon]) => <Link key={href} href={href} aria-current={href === '/memory' ? 'page' : undefined}>{memoryText(locale, label)}<Icon name={icon} /></Link>)}</nav>}</header>
      <div className='nw-layout'>
        <aside className='nw-sidebar'><div className='nw-side-label'>{memoryText(locale, 'WORKSPACE')}</div><nav>{navItems.map(([href,label,icon]) => <Link key={href} href={href} className={href === '/memory' ? 'active' : ''} aria-current={href === '/memory' ? 'page' : undefined}><Icon name={icon} />{memoryText(locale, label)}</Link>)}</nav><div className='nw-side-foot'><span />{session.user.email}</div></aside>
        <section className='nw-content'>
          <div className='nw-heading'><div><p>{memoryText(locale, 'AI SYSTEM / CONTEXT GRAPH')}</p><h1>{memoryText(locale, 'Memory network')}</h1><span>{memoryText(locale, 'Relasi yang dibangun dari percakapan, proyek, skills, dan model tersimpan.')}</span></div></div>
          <section className='nw-panel nm-cognee-card nmem-cognee-hero'>
            <div className='nm-cognee-mark'><Icon name='network' /></div>
            <div className='nm-cognee-copy'><span>{memoryText(locale, 'SEMANTIC MEMORY')}</span><h2>Cognee</h2><p>{cognee.connected ? cognee.enabled ? memoryText(locale, 'Cognee Cloud is connected and its enabled memory tools are available to Neftis.') : memoryText(locale, 'Cognee is linked but paused. Enable its connector to let Neftis use semantic recall.') : memoryText(locale, 'Connect Cognee Cloud to add persistent knowledge-graph memory and semantic recall.')}</p>{cognee.connected && <small>{cognee.tools} {memoryText(locale, 'enabled tools')}</small>}</div>
            <Link href='/connectors/cognee' className='nw-primary'><Icon name='external-link' />{memoryText(locale, cognee.connected ? 'Manage connection' : 'Connect Cognee')}</Link>
          </section>
          <div className='nm-overview nmem-stats'><article><span>{memoryText(locale, 'Conversations')}</span><strong>{counts.chat}</strong></article><article><span>{memoryText(locale, 'Projects')}</span><strong>{counts.project}</strong></article><article><span>{memoryText(locale, 'Skills')}</span><strong>{counts.skill}</strong></article><article><span>{memoryText(locale, 'Models')}</span><strong>{counts.model}</strong></article></div>
          <section className='nw-panel nmem-panel'>
            <div className='nw-panel-head'><div><h2>{memoryText(locale, 'Workspace graph')}</h2><p>{memoryText(locale, 'Garis menunjukkan percakapan yang ditautkan ke proyek/model atau berbagi istilah relevan.')}</p></div><span className='nw-count'>{graph.edges.length}</span></div>
            {nodes.length ? <div className='nmem-canvas'><svg viewBox='0 0 840 530' role='img' aria-label={memoryText(locale, 'Memory network graph')}>{graph.edges.map((edge) => { const a = graph.points.find((point) => point.id === edge.from); const b = graph.points.find((point) => point.id === edge.to); return a && b ? <line key={edge.from + edge.to} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke='var(--line)' strokeWidth={Math.min(1 + edge.weight * .25, 3)} /> : null; })}{graph.points.map((point) => <g key={point.id}><circle cx={point.x} cy={point.y} r={point.kind === 'chat' ? 7 : 9} fill={point.kind === 'chat' ? 'var(--acc)' : point.kind === 'project' ? 'var(--acc2)' : point.kind === 'skill' ? 'var(--fg)' : 'var(--acc3)'} opacity={selected === point.id ? 1 : .72} /><text x={point.x} y={point.y + 23} textAnchor='middle' fill='var(--fg)' fontSize='10'>{point.label.slice(0, 17)}</text></g>)}</svg>
              <div className='nmem-node-list'>{graph.points.map((point) => <button type='button' key={point.id} onClick={() => setSelected(point.id)} aria-pressed={selected === point.id} className={'nmem-node nmem-' + point.kind + (selected === point.id ? ' is-selected' : '')}><span />{point.label}</button>)}</div>
            </div> : <div className='nw-empty'><Icon name='network' /><strong>{memoryText(locale, 'Memory graph is empty')}</strong><p>{memoryText(locale, 'Mulai percakapan, buat proyek, atau aktifkan skill untuk membangun jaringan konteks.')}</p><Link href='/ai'>{memoryText(locale, 'Open AI workspace')} <Icon name='chevron' /></Link></div>}
          </section>
          {active && <section className='nw-panel nmem-detail'><div><small>{active.source}</small><h2>{active.label}</h2><p>{active.detail || memoryText(locale, 'No additional detail stored.')}</p></div><span className={'nmem-kind nmem-' + active.kind}>{active.kind}</span></section>}
          <p className='nw-footnote'>{memoryText(locale, 'Grafik ini merangkum percakapan, proyek, skill, dan model lokal. Memori semantik lintas sesi tersedia melalui Cognee setelah akun Cognee diotorisasi dan konektornya aktif.')}</p>
        </section>
      </div>
    </main>
  );
}
