'use client';

import { useEffect, useMemo, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Icon, Logo } from '@/components/chat/icons';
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
  const pathname = usePathname();
  const [locale, setLocale] = useState<Locale>('id');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [query, setQuery] = useState('');
  const t = copy[locale];

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const saved = localStorage.getItem('nf-public-language');
      if (saved === 'id' || saved === 'en') setLocale(saved);
      unlock('visit');
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  if (pathname === '/ai') return children;

  const changeLocale = (value: Locale) => {
    setLocale(value);
    localStorage.setItem('nf-public-language', value);
  };

  return (
    <div className='app-shell'>
      <aside className='sidebar'>
        <Link href='/' className='brand'><Logo /><span className='brand-name'>NEFTIS<small>DIGITAL COMMONS</small></span></Link>
        <div className='workspace-label'>EXPLORE <span>V2</span></div>
        <nav className='primary-nav' aria-label='Main navigation'>
          {nav.map((item) => <Link key={item.href} href={item.href} onClick={() => setMobileOpen(false)} className={'nav-link' + (pathname === item.href ? ' active' : '')}><span className='nav-icon'><Icon name={item.icon} /></span>{item.label}</Link>)}
        </nav>
        <div className='sidebar-divider' />
        <div className='sidebar-bottom'>
          <div className='status-card'><span className='status-dot' /><div><strong>Neftis is open</strong><small>AI · Tools · Knowledge</small></div></div>
          <Link href='/login' className='profile-button'><span className='avatar'><Icon name='user' /></span><span><strong>{t.signIn}</strong><small>Access your workspace</small></span><span className='more'>↗</span></Link>
        </div>
      </aside>
      <main className='main-area'>
        <header className='topbar'>
          <div className='breadcrumbs'><span>NEFTIS</span><i>/</i><strong>{nav.find((item) => item.href === pathname)?.label ?? 'Explore'}</strong></div>
          <div className='topbar-actions'>
            <form className='search-trigger' onSubmit={(event) => { event.preventDefault(); if (query.trim()) window.location.href = '/tools?q=' + encodeURIComponent(query.trim()); }}><Icon name='search' /><input aria-label={t.search} value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t.search} /></form>
            <label className='icon-button' title={t.language}><Icon name='globe' /><select aria-label={t.language} value={locale} onChange={(event) => changeLocale(event.target.value as Locale)}><option value='id'>ID</option><option value='en'>EN</option></select></label>
            <Link href='/login' className='sign-in-button'>{t.signIn}</Link>
            <button className='icon-button mobile-menu' type='button' aria-label='Open menu' aria-expanded={mobileOpen} onClick={() => setMobileOpen((open) => !open)}><Icon name='menu' /></button>
          </div>
        </header>
        {mobileOpen && <nav className='mobile-public-nav'>{nav.map((item) => <Link key={item.href} href={item.href} onClick={() => setMobileOpen(false)}>{item.label}</Link>)}</nav>}
        <div className='content-wrap'>{children}</div>
      </main>
    </div>
  );
}

function PageIntro({ eyebrow, title, body }: { eyebrow: string; title: string; body: string }) {
  return <header className='page-intro'><div><div className='eyebrow'><span className='eyebrow-line' />{eyebrow}</div><h1>{title}</h1><p>{body}</p></div><div className='intro-side-label'>NEFTIS / V2<br />OPEN DIGITAL ECOSYSTEM</div></header>;
}

const features = [
  { href: '/ai', icon: 'spark', title: 'Neftis AI', detail: 'A flexible AI workspace for ideas, research and building.', cls: 'feature-ai', tag: '01 / THINK' },
  { href: '/tools', icon: 'wrench', title: 'Tools', detail: 'Useful utilities for text, data, links and everyday tasks.', cls: 'feature-tools', tag: '02 / MAKE' },
  { href: '/community', icon: 'users', title: 'Community', detail: 'Share experiments, ask questions and find collaborators.', cls: 'feature-community', tag: '03 / SHARE' },
  { href: '/learn', icon: 'book', title: 'Learn', detail: 'Practical knowledge, guides and technology explainers.', cls: 'feature-learn', tag: '04 / GROW' },
];

export function HomePage() {
  const [locale, setLocale] = useState<Locale>('id');
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const saved = localStorage.getItem('nf-public-language');
      if (saved === 'id' || saved === 'en') setLocale(saved);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);
  const t = copy[locale];
  return <>
    <section className='hero-grid'>
      <div className='hero-copy'>
        <div className='eyebrow'><span className='eyebrow-line' />{t.homeEyebrow}<span className='eyebrow-index'>001 — 008</span></div>
        <h1>{t.homeTitle.split('\n').map((line, index) => <span key={line}>{index === 1 ? <em>{line}</em> : line}<br /></span>)}</h1>
        <p>{t.homeBody}</p>
        <div className='hero-actions'><Link href='/ai' className='button button-primary'>{t.openAi}<Icon name='arrow-up-right' /></Link><Link href='/tools' className='button button-quiet'>{t.explore}<Icon name='arrow-right' /></Link></div>
        <div className='hero-footnote'><span className='pulse-dot' />OPEN TO EVERYONE · BUILT TO BE USEFUL</div>
      </div>
      <div className='hero-art' aria-label='Neftis digital ecosystem illustration'><div className='art-topline'><span>NEFTIS / SYSTEM MAP</span><span>V2.0</span></div><div className='orbit orbit-one' /><div className='orbit orbit-two' /><div className='orbit orbit-three' /><div className='orbit-core'>N<i /></div><span className='orbit-label label-a'>AI STUDIO</span><span className='orbit-label label-b'>COMMUNITY</span><span className='orbit-label label-c'>KNOWLEDGE</span><div className='art-coordinates'>OPEN DIGITAL ECOSYSTEM<br />01 / 08 / 26</div><div className='art-bottomline'><span>THINK · MAKE · SHARE</span><span>EST. 2026</span></div></div>
    </section>
    <div className='section-heading'><div><div className='section-kicker'>{t.features}</div><h2>Find your next starting point.</h2></div><span className='section-count'>01 — 04 / CORE AREAS</span></div>
    <div className='feature-grid'>{features.map((item) => <Link href={item.href} className={'feature-card ' + item.cls} key={item.href}><div className='card-meta'><span>{item.tag}</span><Icon name='arrow-up-right' /></div><div className='feature-symbol'><Icon name={item.icon} /></div><h3>{item.title}</h3><p>{item.detail}</p><span className='card-arrow'>↗</span></Link>)}</div>
    <div className='lower-grid'><section className='panel activity-panel'><div className='panel-heading'><div><div className='section-kicker'>KEEP EXPLORING</div><h3>More to discover</h3></div><Link href='/services' className='text-link'>All services ↗</Link></div><div className='activity-list'><div className='empty-state'><span>◈</span><div><strong>Games, achievements and services</strong><br />Explore the rest of the Neftis ecosystem.</div></div></div></section><section className='panel signal-panel'><div className='panel-heading'><div><div className='section-kicker'>COMMUNITY SIGNAL</div><h3>{t.latest}</h3></div><Link href='/community' className='text-link'>Visit ↗</Link></div><div className='signal-post'><span className='signal-tag'>OPEN DISCUSSION</span><h4>What are you building this week?</h4><p>Share a small win, a question, or something you learned.</p><div className='signal-foot'><span>NEFTIS COMMUNITY</span><span>JOIN THE CONVERSATION ↗</span></div></div></section></div>
    <footer className='page-footer'><span>NEFTIS © 2026 · DIGITAL COMMONS</span><span>MADE FOR <i>CURIOUS MINDS</i></span></footer>
  </>;
}

const toolNames = ['Text statistics', 'JSON formatter', 'URL inspector', 'Word counter'] as const;
type ToolName = typeof toolNames[number];
export function ToolsPage() {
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
  return <><PageIntro eyebrow='NEFTIS / TOOLBOX' title='Tools for the small things.' body='A growing set of focused utilities. Your input stays in this browser unless a tool clearly needs a network request.' /><div className='filter-row'><div className='filter-tabs'>{toolNames.map((name) => <button key={name} className={'filter-tab' + (tool === name ? ' active' : '')} onClick={() => { setTool(name); setResult(''); }}>{name}</button>)}</div><span className='result-count'>04 UTILITIES</span></div><section className='panel game-panel'><div className='panel-heading'><div><div className='section-kicker'>LOCAL TOOL</div><h3>{tool}</h3></div><span className='section-count'>RUNS IN YOUR BROWSER</span></div><textarea className='nw-tool-input' value={value} onChange={(event) => setValue(event.target.value)} rows={8} placeholder={tool === 'JSON formatter' ? '{ "name": "Neftis" }' : tool === 'URL inspector' ? 'https://example.com/path?source=neftis' : 'Paste or type text here…'} /><div className='nw-tool-meta'><span>{stats.words} words · {stats.chars} characters · {stats.lines} lines</span><button className='button button-primary' onClick={run}>Run tool <Icon name='arrow-right' /></button></div>{result && <pre className='nw-tool-result'>{result}</pre>}</section><div className='tools-grid'>{toolNames.map((name, index) => <article className='tool-card' key={name}><div className='tool-card-top'><span>UTILITY / 0{index + 1}</span><Icon name='arrow-up-right' /></div><div className='tool-icon'><Icon name={['chart', 'braces', 'link', 'type'][index]} /></div><h3>{name}</h3><p>{['Count words, characters and lines in a text.','Validate and format JSON with readable indentation.','Inspect URL parts and query parameters.','Get a quick word and line count for drafts.'][index]}</p><button onClick={() => { setTool(name); setResult(''); }}>Open utility ↗</button></article>)}</div></>;
}

const topics = [
  { title: 'Web development', category: 'BUILD', detail: 'HTML, CSS, JavaScript, accessibility and modern application patterns.' },
  { title: 'Artificial intelligence', category: 'AI', detail: 'Models, prompts, inference, agents and responsible AI workflows.' },
  { title: 'Open source', category: 'COMMUNITY', detail: 'Git, GitHub, licenses, collaboration and maintainable projects.' },
  { title: 'Cloud & infrastructure', category: 'DEPLOY', detail: 'Domains, DNS, databases, deployment and production operations.' },
];
export function CommunityPage() {
  return <><PageIntro eyebrow='NEFTIS / COMMUNITY' title='Build in the open.' body='A shared space for questions, experiments and practical knowledge. Start with a topic, then bring your work into the conversation.' /><section className='community-compose panel'><span className='compose-mark'><Icon name='message-circle' /></span><div className='compose-body'><strong>Have something to share?</strong><p>Open a discussion in the Neftis project and share your idea with the maintainers.</p></div><a className='button button-primary' href='https://github.com/Mcpecreative28/Neftis' target='_blank' rel='noreferrer'>Visit GitHub <Icon name='arrow-up-right' /></a></section><div className='community-list'>{topics.map((topic, index) => <article className='community-post' key={topic.title}><div className='post-meta'><span>TOPIC / 0{index + 1}</span><strong>{topic.category}</strong></div><h3>{topic.title}</h3><p>{topic.detail}</p><div className='post-actions'><Link href='/learn'>Explore learning materials ↗</Link><Link href='/ai'>Ask Neftis AI ↗</Link></div></article>)}</div></>;
}

export function LearnPage() {
  useEffect(() => { const timer = window.setTimeout(() => unlock('learn'), 0); return () => window.clearTimeout(timer); }, []);
  return <><PageIntro eyebrow='NEFTIS / KNOWLEDGE' title='Learn by making.' body='Short, practical starting points for the tools and technologies behind modern digital work.' /><div className='learn-grid'>{topics.map((topic, index) => <article className={'learn-card' + (index === 0 ? ' learn-featured' : '')} key={topic.title}><div className='learn-art'><span>{topic.category}</span><div className='learn-art-shape'><Icon name={['code', 'spark', 'git-branch', 'cloud'][index]} /></div><small>NEFTIS FIELD NOTES / 0{index + 1}</small></div><div className='learn-card-body'><span className='section-kicker'>GUIDE / 0{index + 1}</span><h3>{topic.title}</h3><p>{topic.detail}</p><Link href='/ai'>Learn with Neftis AI ↗</Link></div>{index > 0 && <span className='learn-number'>0{index + 1}</span>}</article>)}</div><section className='panel activity-panel' style={{ marginTop: 14 }}><div className='panel-heading'><div><div className='section-kicker'>LEARNING PATH</div><h3>From first steps to shipping</h3></div><span className='section-count'>SELF-PACED</span></div><p className='nw-muted'>Choose a topic, build a small project, and use Neftis AI when you need help understanding the next step.</p></section></>;
}

const games = ['Memory match', 'Pattern recall', 'Quick focus'];
export function GamesPage() {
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
  return <><PageIntro eyebrow='NEFTIS / ARCADE' title='Take a short break.' body='A few small games for a reset between tasks. No sign-up, no downloads.' /><section className='panel game-panel'><div className='game-heading'><div><div className='section-kicker'>01 / MEMORY</div><h2>Memory match</h2><p>Find all four matching pairs.</p></div><div className='game-score'><small>MOVES</small><strong>{moves}</strong></div></div><div className='game-status'>{!started ? 'Ready when you are.' : done ? 'All pairs found. Nice work.' : 'Find two matching symbols.'}</div><div className='signal-grid'>{Array.from({ length: 8 }, (_, index) => <button key={index} className={picked.includes(index) || matched.includes(index) ? 'lit' : ''} onClick={() => flip(index)} aria-label={'Card ' + (index + 1)}>{picked.includes(index) || matched.includes(index) ? cards[index] : '?'}</button>)}</div><div className='game-actions'><button className='button button-primary' onClick={start}>{started ? 'Play again' : 'Start game'} <Icon name='play' /></button><span>{matched.length / 2} / 4 PAIRS</span></div></section><div className='section-heading'><div><div className='section-kicker'>MORE ARCADE</div><h2>Coming to the arcade</h2></div></div><div className='feature-grid'>{games.slice(1).map((name, index) => <article className='feature-card' key={name}><div className='card-meta'><span>ARCADE / 0{index + 2}</span><span>IN DEVELOPMENT</span></div><div className='feature-symbol'><Icon name={index ? 'zap' : 'brain'} /></div><h3>{name}</h3><p>Another quick challenge for your next break.</p></article>)}</div></>;
}

const badges = [
  { title: 'First steps', detail: 'Visit the Neftis workspace.', icon: 'footprints', key: 'visit' },
  { title: 'Curious mind', detail: 'Explore the learning library.', icon: 'book-open', key: 'learn' },
  { title: 'Tool user', detail: 'Run a utility from the toolbox.', icon: 'wrench', key: 'tool' },
  { title: 'Game on', detail: 'Complete a memory match game.', icon: 'gamepad', key: 'game' },
];
export function AchievementsPage() {
  const [unlocked, setUnlocked] = useState<string[]>([]);
  useEffect(() => { const timer = window.setTimeout(() => { const saved = localStorage.getItem('nf-achievements'); setUnlocked(saved ? JSON.parse(saved) as string[] : ['visit']); }, 0); return () => window.clearTimeout(timer); }, []);
  const count = unlocked.length;
  return <><PageIntro eyebrow='NEFTIS / MILESTONES' title='Progress worth keeping.' body='A small record of the things you explore and complete across Neftis.' /><section className='achievement-summary panel'><div><div className='section-kicker'>UNLOCKED</div><strong>{count} / {badges.length}</strong></div><div className='achievement-progress'><div style={{ width: (count / badges.length * 100) + '%' }} /></div><span className='achievement-percent'>{Math.round(count / badges.length * 100)}%</span></section><div className='achievement-grid'>{badges.map((badge) => <article className={'achievement-card' + (unlocked.includes(badge.key) ? ' unlocked' : '')} key={badge.key}><div className='achievement-icon'><Icon name={badge.icon} /></div><h3>{badge.title}</h3><p>{badge.detail}</p><span className='achievement-state'>{unlocked.includes(badge.key) ? 'UNLOCKED' : 'LOCKED'}</span></article>)}</div><p className='nw-muted'>Achievements are currently stored in this browser. Account-wide progress will be available when activity sync is enabled.</p></>;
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
  return <><PageIntro eyebrow='NEFTIS / SERVICES' title='One ecosystem. Useful connections.' body='Move between AI, utilities, learning and integrations without leaving your workspace.' /><div className='service-grid'>{services.map((service, index) => <article className='service-card' key={service.href}><div className='service-card-top'><span>{service.tag}</span><span>0{index + 1}</span></div><div className='service-icon'><Icon name={service.icon} /></div><h3>{service.title}</h3><p>{service.detail}</p><Link href={service.href}>Open service <Icon name='arrow-up-right' /></Link></article>)}</div></>;
}
