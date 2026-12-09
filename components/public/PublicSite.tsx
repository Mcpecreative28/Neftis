'use client';

import { useEffect, useMemo, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Icon, Logo } from '@/components/chat/icons';
import { useLocale } from '@/components/i18n/LocaleProvider';
import './public-site.css';

type Locale = 'id' | 'en';
const nav = [
  { href: '/', label: 'Home', icon: 'home' },
  { href: '/ai', label: 'Neftis AI', icon: 'spark' },
  { href: '/tools', label: 'Tools', icon: 'wrench' },
  { href: '/community', label: 'Community', icon: 'users' },
  { href: '/learn', label: 'Learn', icon: 'book' },
  { href: '/games', label: 'Arcade', icon: 'gamepad' },
  { href: '/achievements', label: 'Achievements', icon: 'award' },
  { href: '/services', label: 'Services', icon: 'grid' },
];
function unlock(key: string) {
  try {
    const current = JSON.parse(localStorage.getItem('nf-achievements') || '["visit"]') as string[];
    if (!current.includes(key)) localStorage.setItem('nf-achievements', JSON.stringify([...current, key]));
  } catch { localStorage.setItem('nf-achievements', JSON.stringify(['visit', key])); }
}


const idText: Record<string, string> = {
  'Home':'Beranda',
  'Tools':'Alat',
  'Community':'Komunitas',
  'Learn':'Belajar',
  'Arcade':'Arkade',
  'Achievements':'Pencapaian',
  'Services':'Layanan',
  'Explore':'Jelajahi',
  'Neftis is open':'Neftis terbuka',
  'Access your workspace':'Akses ruang kerja',
  'Open menu':'Buka menu',
  'Neftis digital ecosystem illustration':'Ilustrasi ekosistem digital Neftis',
  'OPEN TO EVERYONE · BUILT TO BE USEFUL':'TERBUKA UNTUK SEMUA · DIBUAT AGAR BERMANFAAT',
  'NEFTIS / SYSTEM MAP':'NEFTIS / PETA SISTEM',
  'OPEN DIGITAL ECOSYSTEM':'EKOSISTEM DIGITAL TERBUKA',
  'THINK · MAKE · SHARE':'PIKIR · BUAT · BAGIKAN',
  'MADE FOR':'DIBUAT UNTUK',
  'CURIOUS MINDS':'PIKIRAN YANG INGIN TAHU',
  'Find your next starting point.':'Temukan langkah berikutnya.',
  'KEEP EXPLORING':'TERUS JELAJAHI',
  'More to discover':'Masih banyak untuk dijelajahi',
  'All services ↗':'Semua layanan ↗',
  'Games, achievements and services':'Game, pencapaian, dan layanan',
  'Explore the rest of the Neftis ecosystem.':'Jelajahi bagian lain dari ekosistem Neftis.',
  'COMMUNITY SIGNAL':'KABAR KOMUNITAS',
  'Visit ↗':'Kunjungi ↗',
  'OPEN DISCUSSION':'DISKUSI TERBUKA',
  'What are you building this week?':'Apa yang sedang kamu buat minggu ini?',
  'Share a small win, a question, or something you learned.':'Bagikan pencapaian kecil, pertanyaan, atau hal yang baru kamu pelajari.',
  'NEFTIS COMMUNITY':'KOMUNITAS NEFTIS',
  'JOIN THE CONVERSATION ↗':'IKUT BERBINCANG ↗',
  'Tools for the small things.':'Alat untuk pekerjaan kecil.',
  'A growing set of focused utilities. Your input stays in this browser unless a tool clearly needs a network request.':'Kumpulan utilitas praktis yang terus bertambah. Input tetap di browser ini kecuali alat memang memerlukan koneksi jaringan.',
  'Text statistics':'Statistik teks',
  'JSON formatter':'Pemformat JSON',
  'URL inspector':'Pemeriksa URL',
  'Word counter':'Penghitung kata',
  'LOCAL TOOL':'ALAT LOKAL',
  'RUNS IN YOUR BROWSER':'BERJALAN DI BROWSER',
  'Count words, characters and lines in a text.':'Hitung kata, karakter, dan baris dalam teks.',
  'Validate and format JSON with readable indentation.':'Validasi dan rapikan JSON dengan indentasi yang mudah dibaca.',
  'Inspect URL parts and query parameters.':'Periksa bagian URL dan parameter kueri.',
  'Get a quick word and line count for drafts.':'Hitung kata dan baris pada draf.',
  'Paste or type text here…':'Tempel atau ketik teks di sini…',
  'Run tool':'Jalankan alat',
  'Open utility ↗':'Buka utilitas ↗',
  'words':'kata',
  'characters':'karakter',
  'lines':'baris',
  'Input is not valid.':'Input tidak valid.',
  'Build in the open.':'Berkarya secara terbuka.',
  'A shared space for questions, experiments and practical knowledge. Start with a topic, then bring your work into the conversation.':'Ruang untuk bertanya, bereksperimen, dan berbagi pengetahuan praktis. Pilih topik, lalu bawa hasil karyamu ke dalam diskusi.',
  'Have something to share?':'Ada yang ingin dibagikan?',
  'Open a discussion in the Neftis project and share your idea with the maintainers.':'Mulai diskusi di proyek Neftis dan bagikan idemu kepada pengelola.',
  'Visit GitHub':'Kunjungi GitHub',
  'Explore learning materials ↗':'Jelajahi materi belajar ↗',
  'Ask Neftis AI ↗':'Tanya Neftis AI ↗',
  'Learn by making.':'Belajar sambil membuat.',
  'Short, practical starting points for the tools and technologies behind modern digital work.':'Panduan singkat dan praktis untuk alat serta teknologi yang digunakan dalam pekerjaan digital.',
  'GUIDE':'PANDUAN',
  'LEARNING PATH':'JALUR BELAJAR',
  'From first steps to shipping':'Dari langkah pertama hingga rilis',
  'SELF-PACED':'BELAJAR MANDIRI',
  'Choose a topic, build a small project, and use Neftis AI when you need help understanding the next step.':'Pilih topik, buat proyek kecil, dan gunakan Neftis AI saat butuh bantuan memahami langkah berikutnya.',
  'Web development':'Pengembangan web',
  'Artificial intelligence':'Kecerdasan buatan',
  'Open source':'Sumber terbuka',
  'Cloud & infrastructure':'Cloud & infrastruktur',
  'HTML, CSS, JavaScript, accessibility and modern application patterns.':'HTML, CSS, JavaScript, aksesibilitas, dan pola aplikasi modern.',
  'Models, prompts, inference, agents and responsible AI workflows.':'Model, prompt, inferensi, agent, dan alur kerja AI yang bertanggung jawab.',
  'Git, GitHub, licenses, collaboration and maintainable projects.':'Git, GitHub, lisensi, kolaborasi, dan proyek yang mudah dirawat.',
  'Domains, DNS, databases, deployment and production operations.':'Domain, DNS, database, deployment, dan operasional produksi.',
  'Learn with Neftis AI ↗':'Belajar dengan Neftis AI ↗',
  'Take a short break.':'Istirahat sebentar.',
  'A few small games for a reset between tasks. No sign-up, no downloads.':'Beberapa game ringan untuk jeda di antara pekerjaan. Tanpa akun atau unduhan.',
  'Memory match':'Cocokkan pasangan',
  'Pattern recall':'Ingat pola',
  'Quick focus':'Fokus cepat',
  'Find all four matching pairs.':'Temukan keempat pasangan.',
  'MOVES':'LANGKAH',
  'Ready when you are.':'Siap saat kamu siap.',
  'All pairs found. Nice work.':'Semua pasangan ditemukan. Bagus!',
  'Find two matching symbols.':'Temukan dua simbol yang sama.',
  'Play again':'Main lagi',
  'Start game':'Mulai game',
  'PAIRS':'PASANGAN',
  'MORE ARCADE':'GAME LAINNYA',
  'Coming to the arcade':'Segera hadir',
  'IN DEVELOPMENT':'DALAM PENGEMBANGAN',
  'Another quick challenge for your next break.':'Tantangan singkat lain untuk waktu istirahatmu.',
  'Progress worth keeping.':'Progres yang layak disimpan.',
  'A small record of the things you explore and complete across Neftis.':'Catatan kecil tentang hal yang kamu jelajahi dan selesaikan di Neftis.',
  'First steps':'Langkah pertama',
  'Curious mind':'Rasa ingin tahu',
  'Tool user':'Pengguna alat',
  'Game on':'Pemain aktif',
  'Visit the Neftis workspace.':'Kunjungi ruang kerja Neftis.',
  'Explore the learning library.':'Jelajahi pustaka belajar.',
  'Run a utility from the toolbox.':'Jalankan utilitas dari kotak alat.',
  'Complete a memory match game.':'Selesaikan game mencocokkan pasangan.',
  'UNLOCKED':'TERBUKA',
  'LOCKED':'TERKUNCI',
  'Achievements are currently stored in this browser. Account-wide progress will be available when activity sync is enabled.':'Pencapaian saat ini tersimpan di browser ini. Sinkronisasi lintas perangkat tersedia setelah fitur sinkronisasi aktivitas diaktifkan.',
  'One ecosystem. Useful connections.':'Satu ekosistem. Koneksi yang berguna.',
  'Move between AI, utilities, learning and integrations without leaving your workspace.':'Gunakan AI, utilitas, pembelajaran, dan integrasi dari satu ruang kerja.',
  'Chat, research, reason and work with connected tools.':'Chat, riset, bernalar, dan gunakan alat yang terhubung.',
  'Focused utilities for text, JSON and URL inspection.':'Utilitas praktis untuk teks, JSON, dan pemeriksaan URL.',
  'Guides and learning paths for practical technology.':'Panduan dan jalur belajar teknologi praktis.',
  'Share questions and follow the open project.':'Bagikan pertanyaan dan ikuti proyek terbuka.',
  'Small games and challenges between tasks.':'Game ringan dan tantangan di sela pekerjaan.',
  'Connect MCP-compatible services to your AI workspace.':'Hubungkan layanan yang kompatibel dengan MCP ke ruang kerja AI.',
  'Open service':'Buka layanan',
  'BUILD':'BANGUN',
  'COMMUNITY':'KOMUNITAS',
  'DEPLOY':'RILIS',
  'UTILITIES':'UTILITAS',
  'Memory':'Memori',
  'AI STUDIO':'STUDIO AI',
  'KNOWLEDGE':'PENGETAHUAN',
  'Card ':'Kartu ',
  'NEFTIS FIELD NOTES':'CATATAN NEFTIS',
  'NEFTIS / TOOLBOX':'NEFTIS / KOTAK ALAT',
  'NEFTIS / COMMUNITY':'NEFTIS / KOMUNITAS',
  'NEFTIS / KNOWLEDGE':'NEFTIS / PENGETAHUAN',
  'NEFTIS / ARCADE':'NEFTIS / ARKADE',
  'NEFTIS / MILESTONES':'NEFTIS / PENCAPAIAN',
  'NEFTIS / SERVICES':'NEFTIS / LAYANAN',
  'System language':'Bahasa sistem',
  'Indonesia':'Indonesia',
  'English':'Inggris',
  'Language':'Bahasa',
  'Search Neftis':'Cari di Neftis',
  'Sign in':'Masuk',
  'Get started':'Mulai',
  'Open':'Buka',

};
function tx(locale: Locale, value: string) { return locale === 'id' ? (idText[value] ?? value) : value; }

const copy = {
  en: {
    homeEyebrow: 'A DIGITAL COMMONS FOR CURIOUS MINDS',
    homeTitle: 'Make room for\nwhat comes next.',
    homeBody: 'A shared space for useful AI, practical tools, knowledge and people building things together.',
    openAi: 'Open Neftis AI', explore: 'Explore the ecosystem', features: 'YOUR WORKSPACE, WITHOUT THE NOISE',
    latest: 'From the community', latestBody: 'Ideas, experiments and useful things from people using Neftis.',
    toolsTitle: 'Tools that get out of your way', toolsBody: 'Small utilities for everyday work. Fast, private and ready when you need them.',
    communityTitle: 'Build in the open', communityBody: 'A place to share work, ask questions and learn from other makers.',
    learnTitle: 'Learn by making', learnBody: 'Practical guides and clear explanations for the technologies behind your work.',
    gamesTitle: 'Take a short break', gamesBody: 'Small games, quick rounds and a little friendly competition.',
    achievementsTitle: 'Progress worth keeping', achievementsBody: 'Milestones earned while exploring and building with Neftis.',
    servicesTitle: 'One ecosystem, useful connections', servicesBody: 'AI, tools, learning and integrations in one place.',
    open: 'Open', start: 'Get started', search: 'Search Neftis', language: 'Language', signIn: 'Sign in',
  },
  id: {
    homeEyebrow: 'RUANG DIGITAL UNTUK IDE DAN KARYA',
    homeTitle: 'Buka ruang untuk\nhal berikutnya.',
    homeBody: 'Tempat bersama untuk AI, alat praktis, pengetahuan, dan orang-orang yang suka membangun sesuatu.',
    openAi: 'Buka Neftis AI', explore: 'Jelajahi Neftis', features: 'RUANG KERJA TANPA RAMAI',
    latest: 'Dari komunitas', latestBody: 'Ide, eksperimen, dan hal berguna dari pengguna Neftis.',
    toolsTitle: 'Alat yang langsung membantu', toolsBody: 'Utilitas kecil untuk pekerjaan sehari-hari. Cepat dan siap digunakan.',
    communityTitle: 'Berkarya secara terbuka', communityBody: 'Tempat berbagi karya, bertanya, dan belajar bersama.',
    learnTitle: 'Belajar sambil praktik', learnBody: 'Panduan praktis dan penjelasan teknologi dengan bahasa yang jelas.',
    gamesTitle: 'Istirahat sebentar', gamesBody: 'Game ringan, ronde singkat, dan sedikit kompetisi.',
    achievementsTitle: 'Setiap progres berarti', achievementsBody: 'Pencapaian yang didapat saat menjelajahi dan menggunakan Neftis.',
    servicesTitle: 'Satu ekosistem, banyak manfaat', servicesBody: 'AI, tools, pembelajaran, dan integrasi dalam satu tempat.',
    open: 'Buka', start: 'Mulai', search: 'Cari di Neftis', language: 'Bahasa', signIn: 'Masuk',
  },
} as const;

export function PublicSiteShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { locale, preference, setPreference } = useLocale();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [query, setQuery] = useState('');
  const t = copy[locale];

  useEffect(() => { const timer = window.setTimeout(() => unlock('visit'), 0); return () => window.clearTimeout(timer); }, []);

  if (pathname === '/' || pathname === '/ai') return children;


  return (
    <div className='app-shell'>
      <aside className='sidebar'>
        <Link href='/' className='brand'><Logo /><span className='brand-name'>NEFTIS<small>DIGITAL COMMONS</small></span></Link>
        <div className='workspace-label'>EXPLORE <span>V2</span></div>
        <nav className='primary-nav' aria-label='Main navigation'>
          {nav.map((item) => (
            <Link key={item.href} href={item.href} onClick={() => setMobileOpen(false)} className={'nav-link' + (pathname === item.href ? ' active' : '')}>
              <span className='nav-icon'><Icon name={item.icon} /></span>
              {tx(locale, item.label)}
            </Link>
          ))}
        </nav>
        <div className='sidebar-divider' />
        <div className='sidebar-bottom'>
          <div className='status-card'><span className='status-dot' /><div><strong>{tx(locale, 'Neftis is open')}</strong><small>AI · {tx(locale, 'Tools')} · {tx(locale, 'Knowledge')}</small></div></div>
          <Link href='/login' className='profile-button'><span className='avatar'><Icon name='user' /></span><span><strong>{t.signIn}</strong><small>{tx(locale, 'Access your workspace')}</small></span><span className='more'>↗</span></Link>
        </div>
      </aside>
      <main className='main-area'>
        <header className='topbar'>
          <div className='breadcrumbs'><span>NEFTIS</span><i>/</i><strong>{tx(locale, nav.find((item) => item.href === pathname)?.label ?? 'Explore')}</strong></div>
          <div className='topbar-actions'>
            <form className='search-trigger' onSubmit={(event) => { event.preventDefault(); if (query.trim()) router.push('/tools?q=' + encodeURIComponent(query.trim())); }}><Icon name='search' /><input aria-label={t.search} value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t.search} /></form>
            <label className='icon-button' title={t.language}><Icon name='globe' /><select aria-label={t.language} value={preference} onChange={(event) => setPreference(event.target.value as 'system' | Locale)}><option value='system'>{tx(locale, 'System language')}</option><option value='id'>ID</option><option value='en'>EN</option></select></label>
            <Link href='/login' className='sign-in-button'>{t.signIn}</Link>
            <button className='icon-button mobile-menu' type='button' aria-label={tx(locale, 'Open menu')} aria-expanded={mobileOpen} onClick={() => setMobileOpen((open) => !open)}><Icon name='menu' /></button>
          </div>
        </header>
        {mobileOpen && <nav className='mobile-public-nav'>{nav.map((item) => <Link key={item.href} href={item.href} onClick={() => setMobileOpen(false)} >{tx(locale, item.label)}</Link>)}</nav>}
        <div className='content-wrap'>{children}</div>
      </main>
    </div>
  );
}

function PageIntro({ eyebrow, title, body }: { eyebrow: string; title: string; body: string }) {
  const { locale } = useLocale();
  return <header className='page-intro'><div><div className='eyebrow'><span className='eyebrow-line' />{tx(locale, eyebrow)}</div><h1>{tx(locale, title)}</h1><p>{tx(locale, body)}</p></div><div className='intro-side-label'>NEFTIS / V2<br />{tx(locale, 'OPEN DIGITAL ECOSYSTEM')}</div></header>;
}

const features = [
  { href: '/ai', icon: 'spark', title: 'Neftis AI', detail: 'A flexible AI workspace for ideas, research and building.', cls: 'feature-ai', tag: '01 / THINK' },
  { href: '/tools', icon: 'wrench', title: 'Tools', detail: 'Useful utilities for text, data, links and everyday tasks.', cls: 'feature-tools', tag: '02 / MAKE' },
  { href: '/community', icon: 'users', title: 'Community', detail: 'Share experiments, ask questions and find collaborators.', cls: 'feature-community', tag: '03 / SHARE' },
  { href: '/learn', icon: 'book', title: 'Learn', detail: 'Practical knowledge, guides and technology explainers.', cls: 'feature-learn', tag: '04 / GROW' },
];

export function HomePage() {
  const { locale } = useLocale();
  const t = copy[locale];
  return <>
    <section className='hero-grid'>
      <div className='hero-copy'>
        <div className='eyebrow'><span className='eyebrow-line' />{t.homeEyebrow}<span className='eyebrow-index'>001 — 008</span></div>
        <h1>{t.homeTitle.split('\n').map((line, index) => <span key={line}>{index === 1 ? <em>{line}</em> : line}<br /></span>)}</h1>
        <p>{t.homeBody}</p>
        <div className='hero-actions'><Link href='/ai' className='button button-primary'>{t.openAi}<Icon name='arrow-up-right' /></Link><Link href='/tools' className='button button-quiet'>{t.explore}<Icon name='arrow-right' /></Link></div>
        <div className='hero-footnote'><span className='pulse-dot' />{tx(locale, 'OPEN TO EVERYONE · BUILT TO BE USEFUL')}</div>
      </div>
      <div className='hero-art' aria-label={tx(locale, 'Neftis digital ecosystem illustration')}><div className='art-topline'><span>{tx(locale, 'NEFTIS / SYSTEM MAP')}</span><span>V2.0</span></div><div className='orbit orbit-one' /><div className='orbit orbit-two' /><div className='orbit orbit-three' /><div className='orbit-core'>N<i /></div><span className='orbit-label label-a'>{tx(locale, 'AI STUDIO')}</span><span className='orbit-label label-b'>{tx(locale, 'COMMUNITY')}</span><span className='orbit-label label-c'>{tx(locale, 'KNOWLEDGE')}</span><div className='art-coordinates'>{tx(locale, 'OPEN DIGITAL ECOSYSTEM')}<br />01 / 08 / 26</div><div className='art-bottomline'><span>{tx(locale, 'THINK · MAKE · SHARE')}</span><span>EST. 2026</span></div></div>
    </section>
    <div className='section-heading'><div><div className='section-kicker'>{t.features}</div><h2>{tx(locale, 'Find your next starting point.')}</h2></div><span className='section-count'>01 — 04 / CORE AREAS</span></div>
    <div className='feature-grid'>{features.map((item) => <Link href={item.href} className={'feature-card ' + item.cls} key={item.href}><div className='card-meta'><span>{tx(locale, item.tag)}</span><Icon name='arrow-up-right' /></div><div className='feature-symbol'><Icon name={item.icon} /></div><h3>{tx(locale, item.title)}</h3><p>{tx(locale, item.detail)}</p><span className='card-arrow'>↗</span></Link>)}</div>
    <div className='lower-grid'><section className='panel activity-panel'><div className='panel-heading'><div><div className='section-kicker'>{tx(locale, 'KEEP EXPLORING')}</div><h3>{tx(locale, 'More to discover')}</h3></div><Link href='/services' className='text-link'>{tx(locale, 'All services ↗')}</Link></div><div className='activity-list'><div className='empty-state'><span>◈</span><div><strong>{tx(locale, 'Games, achievements and services')}</strong><br />{tx(locale, 'Explore the rest of the Neftis ecosystem.')}</div></div></div></section><section className='panel signal-panel'><div className='panel-heading'><div><div className='section-kicker'>{tx(locale, 'COMMUNITY SIGNAL')}</div><h3>{t.latest}</h3></div><Link href='/community' className='text-link'>{tx(locale, 'Visit ↗')}</Link></div><div className='signal-post'><span className='signal-tag'>{tx(locale, 'OPEN DISCUSSION')}</span><h4>{tx(locale, 'What are you building this week?')}</h4><p>{tx(locale, 'Share a small win, a question, or something you learned.')}</p><div className='signal-foot'><span>{tx(locale, 'NEFTIS COMMUNITY')}</span><span>{tx(locale, 'JOIN THE CONVERSATION ↗')}</span></div></div></section></div>
    <footer className='page-footer'><span>NEFTIS © 2026 · DIGITAL COMMONS</span><span>{tx(locale, 'MADE FOR')} <i>{tx(locale, 'CURIOUS MINDS')}</i></span></footer>
  </>;
}

const toolNames = ['Text statistics', 'JSON formatter', 'URL inspector', 'Word counter'] as const;
type ToolName = typeof toolNames[number];
export function ToolsPage() {
  const { locale } = useLocale();
  const [tool, setTool] = useState<ToolName>('Text statistics');
  const [value, setValue] = useState('');
  const [result, setResult] = useState('');
  const stats = useMemo(() => ({ chars: value.length, words: value.trim() ? value.trim().split(/\s+/).length : 0, lines: value ? value.split(/\r?\n/).length : 0 }), [value]);
  const run = () => {
    unlock('tool');
    try {
      if (tool === 'Text statistics' || tool === 'Word counter') setResult(JSON.stringify(stats, null, 2));
      else if (tool === 'JSON formatter') setResult(JSON.stringify(JSON.parse(value), null, 2));
      else { const url = new URL(value); setResult(JSON.stringify({ protocol: url.protocol, host: url.host, pathname: url.pathname, query: Object.fromEntries(url.searchParams) }, null, 2)); }
    } catch (error) { setResult(error instanceof Error ? error.message : 'Input is not valid.'); }
  };
  return <><PageIntro eyebrow='NEFTIS / TOOLBOX' title='Tools for the small things.' body='A growing set of focused utilities. Your input stays in this browser unless a tool clearly needs a network request.' /><div className='filter-row'><div className='filter-tabs'>{toolNames.map((name) => <button key={name} className={'filter-tab' + (tool === name ? ' active' : '')} onClick={() => { setTool(name); setResult(''); }}>{tx(locale, name)}</button>)}</div><span className='result-count'>04 {tx(locale, 'UTILITIES')}</span></div><section className='panel game-panel'><div className='panel-heading'><div><div className='section-kicker'>{tx(locale, 'LOCAL TOOL')}</div><h3>{tx(locale, tool)}</h3></div><span className='section-count'>{tx(locale, 'RUNS IN YOUR BROWSER')}</span></div><textarea className='nw-tool-input' value={value} onChange={(event) => setValue(event.target.value)} rows={8} placeholder={tool === 'JSON formatter' ? '{ "name": "Neftis" }' : tool === 'URL inspector' ? 'https://example.com/path?source=neftis'  : tx(locale, 'Paste or type text here…')} /><div className='nw-tool-meta'><span>{stats.words} {tx(locale, 'words')} · {stats.chars} {tx(locale, 'characters')} · {stats.lines} {tx(locale, 'lines')}</span><button className='button button-primary' onClick={run}>{tx(locale, 'Run tool')} <Icon name='arrow-right' /></button></div>{result && <pre className='nw-tool-result'>{result}</pre>}</section><div className='tools-grid'>{toolNames.map((name, index) => <article className='tool-card' key={name}><div className='tool-card-top'><span>UTILITY / 0{index + 1}</span><Icon name='arrow-up-right' /></div><div className='tool-icon'><Icon name={['chart', 'braces', 'link', 'type'][index]} /></div><h3>{tx(locale, name)}</h3><p>{tx(locale, ['Count words, characters and lines in a text.','Validate and format JSON with readable indentation.','Inspect URL parts and query parameters.','Get a quick word and line count for drafts.'][index])}</p><button onClick={() => { setTool(name); setResult(''); }}>{tx(locale, 'Open utility ↗')}</button></article>)}</div></>;
}

const topics = [
  { title: 'Web development', category: 'BUILD', detail: 'HTML, CSS, JavaScript, accessibility and modern application patterns.' },
  { title: 'Artificial intelligence', category: 'AI', detail: 'Models, prompts, inference, agents and responsible AI workflows.' },
  { title: 'Open source', category: 'COMMUNITY', detail: 'Git, GitHub, licenses, collaboration and maintainable projects.' },
  { title: 'Cloud & infrastructure', category: 'DEPLOY', detail: 'Domains, DNS, databases, deployment and production operations.' },
];
export function CommunityPage() {
  const { locale } = useLocale();
  return <><PageIntro eyebrow='NEFTIS / COMMUNITY' title='Build in the open.' body='A shared space for questions, experiments and practical knowledge. Start with a topic, then bring your work into the conversation.' /><section className='community-compose panel'><span className='compose-mark'><Icon name='message-circle' /></span><div className='compose-body'><strong>{tx(locale, 'Have something to share?')}</strong><p>{tx(locale, 'Open a discussion in the Neftis project and share your idea with the maintainers.')}</p></div><a className='button button-primary' href='https://github.com/Mcpecreative28/Neftis' target='_blank' rel='noreferrer'>{tx(locale, 'Visit GitHub')} <Icon name='arrow-up-right' /></a></section><div className='community-list'>{topics.map((topic, index) => <article className='community-post' key={topic.title}><div className='post-meta'><span>TOPIC / 0{index + 1}</span><strong>{topic.category}</strong></div><h3>{tx(locale, topic.title)}</h3><p>{tx(locale, topic.detail)}</p><div className='post-actions'><Link href='/learn'>Explore learning materials ↗</Link><Link href='/ai'>Ask Neftis AI ↗</Link></div></article>)}</div></>;
}

export function LearnPage() {
  const { locale } = useLocale();
  useEffect(() => { const timer = window.setTimeout(() => unlock('learn'), 0); return () => window.clearTimeout(timer); }, []);
  return <><PageIntro eyebrow='NEFTIS / KNOWLEDGE' title='Learn by making.' body='Short, practical starting points for the tools and technologies behind modern digital work.' /><div className='learn-grid'>{topics.map((topic, index) => <article className={'learn-card' + (index === 0 ? ' learn-featured' : '')} key={topic.title}><div className='learn-art'><span>{topic.category}</span><div className='learn-art-shape'><Icon name={['code', 'spark', 'git-branch', 'cloud'][index]} /></div><small>{tx(locale, 'NEFTIS FIELD NOTES')} / 0{index + 1}</small></div><div className='learn-card-body'><span className='section-kicker'>{tx(locale, 'GUIDE')} / 0{index + 1}</span><h3>{tx(locale, topic.title)}</h3><p>{tx(locale, topic.detail)}</p><Link href='/ai'>{tx(locale, 'Learn with Neftis AI ↗')}</Link></div>{index > 0 && <span className='learn-number'>0{index + 1}</span>}</article>)}</div><section className='panel activity-panel' style={{ marginTop: 14 }}><div className='panel-heading'><div><div className='section-kicker'>{tx(locale, 'LEARNING PATH')}</div><h3>{tx(locale, 'From first steps to shipping')}</h3></div><span className='section-count'>{tx(locale, 'SELF-PACED')}</span></div><p className='nw-muted'>{tx(locale, 'Choose a topic, build a small project, and use Neftis AI when you need help understanding the next step.')}</p></section></>;
}

const games = ['Memory match', 'Pattern recall', 'Quick focus'];
export function GamesPage() {
  const { locale } = useLocale();
  const [cards, setCards] = useState<string[]>([]);
  const [picked, setPicked] = useState<number[]>([]);
  const [matched, setMatched] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [started, setStarted] = useState(false);
  const deck = ['✦', '◈', '⌘', '◉', '✦', '◈', '⌘', '◉'];
  const start = () => { setCards([...deck].sort(() => Math.random() - .5)); setPicked([]); setMatched([]); setMoves(0); setStarted(true); };
  const flip = (index: number) => {
    if (!started || picked.length === 2 || picked.includes(index) || matched.includes(index)) return;
    const next = [...picked, index]; setPicked(next);
    if (next.length === 2) {
      setMoves((n) => n + 1);
      if (cards[next[0]] === cards[next[1]]) { setMatched((current) => [...current, ...next]); setPicked([]); }
      else window.setTimeout(() => setPicked([]), 650);
    }
  };
  const done = matched.length === cards.length && cards.length > 0;
  useEffect(() => { if (done) { const current = Number(localStorage.getItem('nf-games-won') || 0); localStorage.setItem('nf-games-won', String(current + 1)); unlock('game'); } }, [done]);
  return <><PageIntro eyebrow='NEFTIS / ARCADE' title='Take a short break.' body='A few small games for a reset between tasks. No sign-up, no downloads.' /><section className='panel game-panel'><div className='game-heading'><div><div className='section-kicker'>01 / MEMORY</div><h2>{tx(locale, 'Memory match')}</h2><p>{tx(locale, 'Find all four matching pairs.')}</p></div><div className='game-score'><small>{tx(locale, 'MOVES')}</small><strong>{moves}</strong></div></div><div className='game-status'>{!started ? tx(locale, 'Ready when you are.') : done ? tx(locale, 'All pairs found. Nice work.') : tx(locale, 'Find two matching symbols.')}</div><div className='signal-grid'>{Array.from({ length: 8 }, (_, index) => <button key={index} className={picked.includes(index) || matched.includes(index) ? 'lit' : ''} onClick={() => flip(index)} aria-label={tx(locale, 'Card ') + (index + 1)}>{picked.includes(index) || matched.includes(index) ? cards[index] : '?'}</button>)}</div><div className='game-actions'><button className='button button-primary' onClick={start}>{started ? tx(locale, 'Play again') : tx(locale, 'Start game')} <Icon name='play' /></button><span>{matched.length / 2} / 4 {tx(locale, 'PAIRS')}</span></div></section><div className='section-heading'><div><div className='section-kicker'>{tx(locale, 'MORE ARCADE')}</div><h2>{tx(locale, 'Coming to the arcade')}</h2></div></div><div className='feature-grid'>{games.slice(1).map((name, index) => <article className='feature-card' key={name}><div className='card-meta'><span>ARCADE / 0{index + 2}</span><span>{tx(locale, 'IN DEVELOPMENT')}</span></div><div className='feature-symbol'><Icon name={index ? 'zap' : 'brain'} /></div><h3>{tx(locale, name)}</h3><p>{tx(locale, 'Another quick challenge for your next break.')}</p></article>)}</div></>;
}

const badges = [
  { title: 'First steps', detail: 'Visit the Neftis workspace.', icon: 'footprints', key: 'visit' },
  { title: 'Curious mind', detail: 'Explore the learning library.', icon: 'book-open', key: 'learn' },
  { title: 'Tool user', detail: 'Run a utility from the toolbox.', icon: 'wrench', key: 'tool' },
  { title: 'Game on', detail: 'Complete a memory match game.', icon: 'gamepad', key: 'game' },
];
export function AchievementsPage() {
  const { locale } = useLocale();
  const [unlocked, setUnlocked] = useState<string[]>([]);
  useEffect(() => { const timer = window.setTimeout(() => { const saved = localStorage.getItem('nf-achievements'); setUnlocked(saved ? JSON.parse(saved) as string[] : ['visit']); }, 0); return () => window.clearTimeout(timer); }, []);
  const count = unlocked.length;
  return <><PageIntro eyebrow='NEFTIS / MILESTONES' title='Progress worth keeping.' body='A small record of the things you explore and complete across Neftis.' /><section className='achievement-summary panel'><div><div className='section-kicker'>{tx(locale, 'UNLOCKED')}</div><strong>{count} / {badges.length}</strong></div><div className='achievement-progress'><div style={{ width: (count / badges.length * 100) + '%' }} /></div><span className='achievement-percent'>{Math.round(count / badges.length * 100)}%</span></section><div className='achievement-grid'>{badges.map((badge) => <article className={'achievement-card' + (unlocked.includes(badge.key) ? ' unlocked' : '')} key={badge.key}><div className='achievement-icon'><Icon name={badge.icon} /></div><h3>{tx(locale, badge.title)}</h3><p>{tx(locale, badge.detail)}</p><span className='achievement-state'>{unlocked.includes(badge.key) ? tx(locale, 'UNLOCKED') : tx(locale, 'LOCKED')}</span></article>)}</div><p className='nw-muted'>{tx(locale, 'Achievements are currently stored in this browser. Account-wide progress will be available when activity sync is enabled.')}</p></>;
}

const services = [
  { title: 'Neftis AI Studio', detail: 'Chat, research, reason and work with connected tools.', href: '/ai', icon: 'spark', tag: 'AI' },
  { title: 'Toolbox', detail: 'Focused utilities for text, JSON and URL inspection.', href: '/tools', icon: 'wrench', tag: 'UTILITIES' },
  { title: 'Knowledge library', detail: 'Guides and learning paths for practical technology.', href: '/learn', icon: 'book', tag: 'LEARNING' },
  { title: 'Community', detail: 'Share questions and follow the open project.', href: '/community', icon: 'users', tag: 'PEOPLE' },
  { title: 'Arcade', detail: 'Small games and challenges between tasks.', href: '/games', icon: 'gamepad', tag: 'PLAY' },
  { title: 'Connectors', detail: 'Connect MCP-compatible services to your AI workspace.', href: '/connectors', icon: 'plug', tag: 'INTEGRATIONS' },
];
export function ServicesPage() {
  const { locale } = useLocale();
  return <><PageIntro eyebrow='NEFTIS / SERVICES' title='One ecosystem. Useful connections.' body='Move between AI, utilities, learning and integrations without leaving your workspace.' /><div className='service-grid'>{services.map((service, index) => <article className='service-card' key={service.href}><div className='service-card-top'><span>{service.tag}</span><span>0{index + 1}</span></div><div className='service-icon'><Icon name={service.icon} /></div><h3>{tx(locale, service.title)}</h3><p>{tx(locale, service.detail)}</p><Link href={service.href}>{tx(locale, 'Open service')} <Icon name='arrow-up-right' /></Link></article>)}</div></>;
}
