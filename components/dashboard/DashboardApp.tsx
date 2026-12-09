'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { authClient } from '@/lib/auth/client';
import { Icon, Logo } from '@/components/chat/icons';
import UsageAnalytics from './UsageAnalytics';
import { useLocale } from '@/components/i18n/LocaleProvider';
import './dashboard.css';

type LocalMessage = { role?: string; content?: string; stats?: { inTok?: number; outTok?: number } };
type LocalChat = { id: string; title: string; messages?: LocalMessage[]; createdAt?: number | string; updatedAt?: number | string };
type LocalConnection = { on?: boolean; model?: string; models?: Array<{ id?: string; ok?: boolean | null }> };
type LocalMcp = { on?: boolean; tools?: Array<{ enabled?: boolean }> };
type LocalSkill = { on?: boolean };
type LocalPrefs = { preset?: string; builtinPlugins?: string[] };

function readLocal<T>(key: string, fallback: T): T {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) as T : fallback;
  } catch {
    return fallback;
  }
}


const dashboardId: Record<string, string> = {
  'Personality':'Kepribadian',
  'Voice, instructions and AI response style':'Gaya bicara, instruksi, dan respons AI',
  'Skills':'Skills',
  'Reusable knowledge and task workflows':'Pengetahuan dan alur kerja yang bisa digunakan ulang',
  'Connectors':'Konektor',
  'External services and MCP servers':'Layanan eksternal dan server MCP',
  'Plugins':'Plugin',
  'Tools available to your assistant':'Alat yang tersedia untuk asisten',
  'API keys':'API key',
  'Kelola kunci provider AI yang tersimpan':'Kelola API key provider AI',
  'Model Library':'Pustaka model',
  'Verified models and active selection':'Model terverifikasi dan pilihan aktif',
  'Memory network':'Jaringan memori',
  'Connections across saved work':'Relasi antarpekerjaan tersimpan',
  'Overview':'Ringkasan',
  'Activity':'Aktivitas',
  'Projects':'Proyek',
  'Artifacts':'Artefak',
  'AI workspace':'Ruang kerja AI',
  'Settings':'Pengaturan',
  'ASSISTANT':'ASISTEN',
  'Personal workspace':'Ruang kerja pribadi',
  'New chat':'Chat baru',
  'Active skills':'Skills aktif',
  'Thinking':'Penalaran',
  'Manage skills':'Kelola skills',
  'Manage plugins':'Kelola plugin',
  'Configure personality':'Atur kepribadian',
  'Welcome back,':'Selamat datang kembali,',
  'Your AI setup, recent work and connected tools.':'Pengaturan AI, pekerjaan terbaru, dan alat yang terhubung.',
  'Start a conversation':'Mulai percakapan',
  'API keys unavailable':'API key tidak tersedia',
  'AI provider ready':'Provider AI siap',
  'Connect an AI provider':'Hubungkan provider AI',
  'The account vault could not be loaded. Browser data was left untouched.':'Penyimpanan akun tidak dapat dimuat. Data browser tetap aman.',
  'A verified model is available in your workspace.':'Model terverifikasi tersedia di ruang kerjamu.',
  'Add an API key to start using your preferred models.':'Tambahkan API key untuk mulai memakai model pilihanmu.',
  'Check API keys':'Periksa API key',
  'Manage providers':'Kelola provider',
  'Connect provider':'Hubungkan provider',
  'Conversations':'Percakapan',
  'Messages':'Pesan',
  'Tokens recorded':'Token tercatat',
  'Verified providers':'Provider terverifikasi',
  'Stored in this browser':'Tersimpan di perangkat ini',
  'Across saved conversations':'Dari semua percakapan tersimpan',
  'Provider-reported usage':'Penggunaan dari laporan provider',
  'With an available selected model':'Dengan model pilihan yang tersedia',
  'Recent conversations':'Percakapan terbaru',
  'Pick up where you left off.':'Lanjutkan dari aktivitas terakhir.',
  'All activity':'Semua aktivitas',
  'Untitled conversation':'Percakapan tanpa judul',
  'No messages yet':'Belum ada pesan',
  'No conversations yet':'Belum ada percakapan',
  'Your recent chats will appear here.':'Percakapan terbaru akan muncul di sini.',
  'Open AI workspace':'Buka ruang kerja AI',
  'Assistant setup':'Pengaturan asisten',
  'Your current configuration.':'Konfigurasi saat ini.',
  'Balanced':'Seimbang',
  'response style':'gaya respons',
  'reasoning mode':'mode penalaran',
  'enabled':'aktif',
  'Available tools':'Alat tersedia',
  'Configure your workspace':'Atur ruang kerjamu',
  'Connect services and shape how Neftis works.':'Hubungkan layanan dan atur cara kerja Neftis.',
  'Conversation history, skills and connection settings shown here are stored in this browser. Token totals include only usage reported by providers.':'Riwayat percakapan dan sebagian preferensi tersimpan di browser ini. Data provider dibaca dari akun; token hanya dihitung jika provider melaporkannya.',

};
function dashboardText(locale: 'id' | 'en', value: string) { return locale === 'id' ? (dashboardId[value] ?? value) : value; }

const sections = [
  { href: '/personality', icon: 'personality', title: 'Personality', detail: 'Voice, instructions and AI response style' },
  { href: '/skills', icon: 'spark', title: 'Skills', detail: 'Reusable knowledge and task workflows' },
  { href: '/connectors', icon: 'server', title: 'Connectors', detail: 'External services and MCP servers' },
  { href: '/plugins', icon: 'puzzle', title: 'Plugins', detail: 'Tools available to your assistant' },
  { href: '/providers', icon: 'key', title: 'API keys', detail: 'Kelola kunci provider AI yang tersimpan' },
  { href: '/models', icon: 'network', title: 'Model Library', detail: 'Verified models and active selection' },
  { href: '/memory', icon: 'network', title: 'Memory network', detail: 'Connections across saved work' },
] as const;

export default function DashboardApp() {
  const { locale } = useLocale();
  const { data: session, isPending } = authClient.useSession();
  const [chats, setChats] = useState<LocalChat[]>([]);
  const [connections, setConnections] = useState<LocalConnection[]>([]);
  const [connectionLoadError, setConnectionLoadError] = useState(false);
  const [mcps, setMcps] = useState<LocalMcp[]>([]);
  const [skills, setSkills] = useState<LocalSkill[]>([]);
  const [prefs, setPrefs] = useState<LocalPrefs>({});
  const [thinking, setThinking] = useState('auto');
  const [loaded, setLoaded] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setChats(readLocal<LocalChat[]>('nf-chats', []));
      // Keep legacy credentials until a verified server-side migration completes.
      setSkills(readLocal<LocalSkill[]>('nf-skills', []));
      setPrefs(readLocal<LocalPrefs>('nf-prefs', {}));
      setThinking(readLocal<string>('nf-think', 'auto'));
      setLoaded(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!isPending && !session?.user) window.location.replace('/login?next=%2Fdashboard');
  }, [isPending, session?.user]);

  const userId = session?.user?.id;
  useEffect(() => {
    if (isPending || !userId) return;
    let active = true;
    void Promise.all([
      fetch('/api/verify', { credentials: 'same-origin', cache: 'no-store' }).then(async (response) => {
        if (!response.ok) throw new Error('AI connections unavailable');
        return response.json() as Promise<{ connections?: LocalConnection[] }>;
      }),
      fetch('/api/mcp', { credentials: 'same-origin', cache: 'no-store' }).then(async (response) => {
        if (!response.ok) throw new Error('MCP connections unavailable');
        return response.json() as Promise<{ connections?: LocalMcp[] }>;
      }),
    ]).then(([ai, mcp]) => {
      if (!active) return;
      setConnections(Array.isArray(ai.connections) ? ai.connections : []);
      setMcps(Array.isArray(mcp.connections) ? mcp.connections : []);
      setConnectionLoadError(false);
    }).catch(() => {
      if (active) setConnectionLoadError(true);
    });
    return () => { active = false; };
  }, [isPending, userId]);

  const metrics = useMemo(() => {
    const messages = chats.flatMap((chat) => chat.messages ?? []);
    const models = connections.filter((connection) => connection.on && connection.model && connection.models?.some((model) => model.id === connection.model && model.ok === true)).length;
    const tools = mcps.reduce((total, server) => total + (server.on ? (server.tools ?? []).filter((tool) => tool.enabled !== false).length : 0), 0);
    return {
      conversations: chats.length,
      messages: messages.length,
      
      models,
      skills: skills.filter((skill) => skill.on).length,
      tools: tools + (prefs.builtinPlugins?.length ?? 0),
    };
  }, [chats, connections, mcps, skills, prefs]);

  if (isPending || !session?.user) {
    return <main className='nd-loading'><span className='nd-loader' />Neftis</main>;
  }

  const name = session.user.name || session.user.email?.split('@')[0] || 'Workspace';
  const recent = [...chats].sort((a, b) => {
    const dateA = new Date(a.updatedAt ?? a.createdAt ?? 0).getTime();
    const dateB = new Date(b.updatedAt ?? b.createdAt ?? 0).getTime();
    return (Number.isFinite(dateB) ? dateB : 0) - (Number.isFinite(dateA) ? dateA : 0);
  }).slice(0, 5);
  const connected = connections.find((connection) => connection.on && connection.model && connection.models?.some((model) => model.id === connection.model && model.ok === true));
  const thinkingLabel = thinking === 'auto' ? 'Adaptive' : thinking.charAt(0).toUpperCase() + thinking.slice(1);

  return (
    <main className='nd-shell'>
      <header className='nd-topbar'>
        <Link href='/ai' className='nd-brand'><Logo className='nd-logo' /><span>Neftis</span></Link>
        <div className='nd-top-actions'>
          <Link href='/ai' className='nd-top-link'><Icon name='plus' />{dashboardText(locale, 'New chat')}</Link>
          <Link href='/settings' className='nd-icon-link' aria-label={dashboardText(locale, 'Settings')}><Icon name='settings' /></Link>
          <button type='button' className='nd-icon-link nd-menu-trigger' aria-label='Open workspace navigation' aria-expanded={mobileMenuOpen} onClick={() => setMobileMenuOpen((open) => !open)}><Icon name='menu' /></button>
          <span className='nd-avatar' title={name}>{name.trim().slice(0, 1).toUpperCase()}</span>
        </div>
      </header>
      {mobileMenuOpen && <nav className='nd-mobile-menu' aria-label='Workspace navigation'>
        {[['/dashboard','Overview'],['/activity','Activity'],['/projects','Projects'],['/artifacts','Artifacts'],['/ai','AI workspace'],['/providers','API keys'],['/models','Model Library'],['/personality','Personality'],['/connectors','Connectors'],['/skills','Skills'],['/plugins','Plugins'],['/memory','Memory network'],['/settings','Settings']].map(([href,label]) => <Link key={href} href={href}>{dashboardText(locale, label)}</Link>)}
      </nav>}

      <div className='nd-layout'>
        <aside className='nd-sidebar'>
          <div className='nd-user-card'>
            <span className='nd-avatar nd-avatar-large'>{name.trim().slice(0, 1).toUpperCase()}</span>
            <div className='nd-user-meta'><strong>{name}</strong><span>{session.user.email}</span></div>
          </div>
          <nav className='nd-nav' aria-label='Main navigation'>
            <Link className='is-active' href='/dashboard'><Icon name='dashboard' />{dashboardText(locale, 'Overview')}</Link>
            <Link href='/activity'><Icon name='chat' />{dashboardText(locale, 'Activity')}</Link>
            <Link href='/projects'><Icon name='doc' />{dashboardText(locale, 'Projects')}</Link>
            <Link href='/models'><Icon name='network' />{dashboardText(locale, 'Model Library')}</Link>
            <Link href='/memory'><Icon name='network' />{dashboardText(locale, 'Memory network')}</Link>
            <Link href='/ai'><Icon name='spark' />{dashboardText(locale, 'AI workspace')}</Link>
          </nav>
          <div className='nd-nav-divider' />
          <p className='nd-nav-label'>{dashboardText(locale, 'ASSISTANT')}</p>
          <nav className='nd-nav'>
            {sections.map((section) => <Link key={section.href} href={section.href}><Icon name={section.icon} />{dashboardText(locale, section.title)}</Link>)}
          </nav>
          <div className='nd-sidebar-foot'><span className='nd-status-dot' />{dashboardText(locale, 'Personal workspace')}</div>
        </aside>

        <section className='nd-content'>
          <div className='nd-heading'>
            <div><p className='nd-eyebrow'>WORKSPACE / {dashboardText(locale, 'Overview').toUpperCase()}</p><h1>{dashboardText(locale, 'Welcome back,')} {name.split(' ')[0]}.</h1><p>{dashboardText(locale, 'Your AI setup, recent work and connected tools.')}</p></div>
            <Link href='/ai' className='nd-primary'><Icon name='plus' />{dashboardText(locale, 'Start a conversation')}</Link>
          </div>


          <section className='nd-status-card'>
            <div className='nd-status-main'><span className={'nd-status-icon ' + (connected ? 'is-ready' : '')}><Icon name={connected ? 'check' : 'plug'} /></span><div><strong>{connectionLoadError ? dashboardText(locale, 'API keys unavailable') : connected ? dashboardText(locale, 'AI provider ready') : dashboardText(locale, 'Connect an AI provider')}</strong><small>{connectionLoadError ? dashboardText(locale, 'The account vault could not be loaded. Browser data was left untouched.') : connected ? dashboardText(locale, 'A verified model is available in your workspace.') : dashboardText(locale, 'Add an API key to start using your preferred models.')}</small></div></div>
            <Link href='/providers'>{connectionLoadError ? dashboardText(locale, 'Check API keys') : connected ? dashboardText(locale, 'Manage providers') : dashboardText(locale, 'Connect provider')} <Icon name='chevron' /></Link>
          </section>

          <div className='nd-metrics'>
            <article className='nd-metric'><span>{dashboardText(locale, 'Conversations')}</span><strong>{loaded ? metrics.conversations : '—'}</strong><small>{dashboardText(locale, 'Saved on this device')}</small></article>
            <article className='nd-metric'><span>{dashboardText(locale, 'Messages')}</span><strong>{loaded ? metrics.messages : '—'}</strong><small>{dashboardText(locale, 'Across saved conversations')}</small></article>
            <article className='nd-metric'><span>{dashboardText(locale, 'Active skills')}</span><strong>{loaded ? metrics.skills : '—'}</strong><small>{dashboardText(locale, 'Enabled in this workspace')}</small></article>
            <article className='nd-metric'><span>{dashboardText(locale, 'Verified providers')}</span><strong>{loaded && !connectionLoadError ? metrics.models : '—'}</strong><small>{dashboardText(locale, 'With an available selected model')}</small></article>
          </div>

          <UsageAnalytics />

          <div className='nd-columns'>
            <section className='nd-panel nd-recent'>
              <div className='nd-panel-head'><div><h2>{dashboardText(locale, 'Recent conversations')}</h2><p>{dashboardText(locale, 'Pick up where you left off.')}</p></div><Link href='/activity'>{dashboardText(locale, 'All activity')} <Icon name='chevron' /></Link></div>
              {recent.length ? <div className='nd-chat-list'>{recent.map((chat) => {
                const last = chat.messages?.[chat.messages.length - 1];
                return <Link href={'/ai?chat=' + encodeURIComponent(chat.id)} key={chat.id} className='nd-chat-row'><span className='nd-chat-mark'><Icon name='chat' /></span><span className='nd-chat-copy'><strong>{chat.title || dashboardText(locale, 'Untitled conversation')}</strong><small>{(last?.content || dashboardText(locale, 'No messages yet')).slice(0, 100)}</small></span><Icon name='chevron' /></Link>;
              })}</div> : <div className='nd-empty'><span className='nd-empty-mark'><Icon name='chat' /></span><strong>{dashboardText(locale, 'No conversations yet')}</strong><p>{dashboardText(locale, 'Your recent chats will appear here.')}</p><Link href='/ai'>{dashboardText(locale, 'Open AI workspace')} <Icon name='chevron' /></Link></div>}
            </section>

            <section className='nd-panel nd-assistant-panel'>
              <div className='nd-panel-head'><div><h2>{dashboardText(locale, 'Assistant setup')}</h2><p>{dashboardText(locale, 'Your current configuration.')}</p></div><Link href='/settings'>Settings <Icon name='chevron' /></Link></div>
              <div className='nd-setup-summary'>
                <div><span className='nd-setup-icon'><Icon name='personality' /></span><span><strong>{dashboardText(locale, 'Personality')}</strong><small>{prefs.preset || 'Balanced'} response style</small></span><Link href='/personality' aria-label={dashboardText(locale, 'Configure personality')}><Icon name='chevron' /></Link></div>
                <div><span className='nd-setup-icon'><Icon name='personality' /></span><span><strong>{dashboardText(locale, 'Thinking')}</strong><small>{thinkingLabel} reasoning mode</small></span><Link href='/ai' aria-label='Change thinking level'><Icon name='chevron' /></Link></div>
                <div><span className='nd-setup-icon'><Icon name='spark' /></span><span><strong>{dashboardText(locale, 'Active skills')}</strong><small>{loaded ? metrics.skills : '—'} enabled</small></span><Link href='/skills' aria-label={dashboardText(locale, 'Manage skills')}><Icon name='chevron' /></Link></div>
                <div><span className='nd-setup-icon'><Icon name='puzzle' /></span><span><strong>{dashboardText(locale, 'Available tools')}</strong><small>{loaded && !connectionLoadError ? metrics.tools : '—'} enabled</small></span><Link href='/plugins' aria-label={dashboardText(locale, 'Manage plugins')}><Icon name='chevron' /></Link></div>
              </div>
            </section>
          </div>

          <section className='nd-tools-section'>
            <div className='nd-panel-head'><div><h2>{dashboardText(locale, 'Configure your workspace')}</h2><p>{dashboardText(locale, 'Connect services and shape how Neftis works.')}</p></div></div>
            <div className='nd-section-grid'>{sections.map((section) => <Link href={section.href} key={section.href} className='nd-section-card'><span><Icon name={section.icon} /></span><div><strong >{dashboardText(locale, section.title)}</strong><small>{dashboardText(locale, section.detail)}</small></div><Icon name='chevron' /></Link>)}</div>
          </section>
          <p className='nd-footnote'>{dashboardText(locale, 'Conversation history, skills and connection settings shown here are stored in this browser. Token totals include only usage reported by providers.')}</p>
        </section>
      </div>
    </main>
  );
}
