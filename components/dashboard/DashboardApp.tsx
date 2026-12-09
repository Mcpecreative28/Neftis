'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { authClient } from '@/lib/auth/client';
import { Icon, Logo } from '@/components/chat/icons';
import UsageAnalytics from './UsageAnalytics';
import './dashboard.css';

type LocalMessage = { role?: string; content?: string; stats?: { inTok?: number; outTok?: number } };
type LocalChat = { id: string; title: string; messages?: LocalMessage[]; updatedAt?: number | string };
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
    const tokens = messages.reduce((total, message) => total + (message.stats?.inTok ?? 0) + (message.stats?.outTok ?? 0), 0);
    const models = connections.filter((connection) => connection.on && connection.model && connection.models?.some((model) => model.id === connection.model && model.ok === true)).length;
    const tools = mcps.reduce((total, server) => total + (server.on ? (server.tools ?? []).filter((tool) => tool.enabled !== false).length : 0), 0);
    return {
      conversations: chats.length,
      messages: messages.length,
      tokens,
      models,
      skills: skills.filter((skill) => skill.on).length,
      tools: tools + (prefs.builtinPlugins?.length ?? 0),
    };
  }, [chats, connections, mcps, skills, prefs]);

  if (isPending || !session?.user) {
    return <main className='nd-loading'><span className='nd-loader' />Neftis</main>;
  }

  const name = session.user.name || session.user.email?.split('@')[0] || 'Workspace';
  const recent = chats.slice(0, 5);
  const connected = connections.find((connection) => connection.on && connection.model && connection.models?.some((model) => model.id === connection.model && model.ok === true));
  const thinkingLabel = thinking === 'auto' ? 'Adaptive' : thinking.charAt(0).toUpperCase() + thinking.slice(1);

  return (
    <main className='nd-shell'>
      <header className='nd-topbar'>
        <Link href='/ai' className='nd-brand'><Logo className='nd-logo' /><span>Neftis</span></Link>
        <div className='nd-top-actions'>
          <Link href='/ai' className='nd-top-link'><Icon name='plus' />New chat</Link>
          <Link href='/settings' className='nd-icon-link' aria-label='Settings'><Icon name='personality' /></Link>
          <button type='button' className='nd-icon-link nd-menu-trigger' aria-label='Open workspace navigation' aria-expanded={mobileMenuOpen} onClick={() => setMobileMenuOpen((open) => !open)}><Icon name='menu' /></button>
          <span className='nd-avatar' title={name}>{name.trim().slice(0, 1).toUpperCase()}</span>
        </div>
      </header>
      {mobileMenuOpen && <nav className='nd-mobile-menu' aria-label='Workspace navigation'>
        <Link href='/dashboard'>Overview</Link><Link href='/activity'>Activity</Link><Link href='/projects'>Projects</Link><Link href='/artifacts'>Artifacts</Link><Link href='/ai'>AI workspace</Link><Link href='/providers'>API keys</Link><Link href='/models'>Model Library</Link><Link href='/personality'>Personality</Link><Link href='/connectors'>Connectors</Link><Link href='/skills'>Skills</Link><Link href='/plugins'>Plugins</Link><Link href='/memory'>Memory network</Link><Link href='/settings'>Settings</Link>
      </nav>}

      <div className='nd-layout'>
        <aside className='nd-sidebar'>
          <div className='nd-user-card'>
            <span className='nd-avatar nd-avatar-large'>{name.trim().slice(0, 1).toUpperCase()}</span>
            <div className='nd-user-meta'><strong>{name}</strong><span>{session.user.email}</span></div>
          </div>
          <nav className='nd-nav' aria-label='Main navigation'>
            <Link className='is-active' href='/dashboard'><Icon name='dashboard' />Overview</Link>
            <Link href='/activity'><Icon name='chat' />Activity</Link>
            <Link href='/projects'><Icon name='doc' />Projects</Link>
            <Link href='/models'><Icon name='network' />Model Library</Link>
            <Link href='/memory'><Icon name='network' />Memory network</Link>
            <Link href='/ai'><Icon name='spark' />AI workspace</Link>
          </nav>
          <div className='nd-nav-divider' />
          <p className='nd-nav-label'>ASSISTANT</p>
          <nav className='nd-nav'>
            {sections.map((section) => <Link key={section.href} href={section.href}><Icon name={section.icon} />{section.title}</Link>)}
          </nav>
          <div className='nd-sidebar-foot'><span className='nd-status-dot' />Personal workspace</div>
        </aside>

        <section className='nd-content'>
          <div className='nd-heading'>
            <div><p className='nd-eyebrow'>WORKSPACE / OVERVIEW</p><h1>Welcome back, {name.split(' ')[0]}.</h1><p>Your AI setup, recent work and connected tools.</p></div>
            <Link href='/ai' className='nd-primary'><Icon name='plus' />Start a conversation</Link>
          </div>


          <section className='nd-status-card'>
            <div className='nd-status-main'><span className={'nd-status-icon ' + (connected ? 'is-ready' : '')}><Icon name={connected ? 'check' : 'plug'} /></span><div><strong>{connectionLoadError ? 'API keys unavailable' : connected ? 'AI provider ready' : 'Connect an AI provider'}</strong><small>{connectionLoadError ? 'The account vault could not be loaded. Browser data was left untouched.' : connected ? 'A verified model is available in your workspace.' : 'Add an API key to start using your preferred models.'}</small></div></div>
            <Link href='/providers'>{connectionLoadError ? 'Check API keys' : connected ? 'Manage providers' : 'Connect provider'} <Icon name='chevron' /></Link>
          </section>

          <div className='nd-metrics'>
            <article className='nd-metric'><span>Conversations</span><strong>{loaded ? metrics.conversations : '—'}</strong><small>Saved on this device</small></article>
            <article className='nd-metric'><span>Messages</span><strong>{loaded ? metrics.messages : '—'}</strong><small>Across saved conversations</small></article>
            <article className='nd-metric'><span>Tokens recorded</span><strong>{loaded ? metrics.tokens.toLocaleString() : '—'}</strong><small>Provider-reported usage</small></article>
            <article className='nd-metric'><span>Verified providers</span><strong>{loaded && !connectionLoadError ? metrics.models : '—'}</strong><small>With an available selected model</small></article>
          </div>

          <UsageAnalytics />

          <div className='nd-columns'>
            <section className='nd-panel nd-recent'>
              <div className='nd-panel-head'><div><h2>Recent conversations</h2><p>Pick up where you left off.</p></div><Link href='/activity'>All activity <Icon name='chevron' /></Link></div>
              {recent.length ? <div className='nd-chat-list'>{recent.map((chat) => {
                const last = chat.messages?.[chat.messages.length - 1];
                return <Link href={'/ai?chat=' + encodeURIComponent(chat.id)} key={chat.id} className='nd-chat-row'><span className='nd-chat-mark'><Icon name='chat' /></span><span className='nd-chat-copy'><strong>{chat.title || 'Untitled conversation'}</strong><small>{(last?.content || 'No messages yet').slice(0, 100)}</small></span><Icon name='chevron' /></Link>;
              })}</div> : <div className='nd-empty'><span className='nd-empty-mark'><Icon name='chat' /></span><strong>No conversations yet</strong><p>Your recent chats will appear here.</p><Link href='/ai'>Open AI workspace <Icon name='chevron' /></Link></div>}
            </section>

            <section className='nd-panel nd-assistant-panel'>
              <div className='nd-panel-head'><div><h2>Assistant setup</h2><p>Your current configuration.</p></div><Link href='/settings'>Settings <Icon name='chevron' /></Link></div>
              <div className='nd-setup-summary'>
                <div><span className='nd-setup-icon'><Icon name='personality' /></span><span><strong>Personality</strong><small>{prefs.preset || 'Balanced'} response style</small></span><Link href='/personality' aria-label='Configure personality'><Icon name='chevron' /></Link></div>
                <div><span className='nd-setup-icon'><Icon name='personality' /></span><span><strong>Thinking</strong><small>{thinkingLabel} reasoning mode</small></span><Link href='/ai' aria-label='Change thinking level'><Icon name='chevron' /></Link></div>
                <div><span className='nd-setup-icon'><Icon name='spark' /></span><span><strong>Active skills</strong><small>{loaded ? metrics.skills : '—'} enabled</small></span><Link href='/skills' aria-label='Manage skills'><Icon name='chevron' /></Link></div>
                <div><span className='nd-setup-icon'><Icon name='puzzle' /></span><span><strong>Available tools</strong><small>{loaded && !connectionLoadError ? metrics.tools : '—'} enabled</small></span><Link href='/plugins' aria-label='Manage plugins'><Icon name='chevron' /></Link></div>
              </div>
            </section>
          </div>

          <section className='nd-tools-section'>
            <div className='nd-panel-head'><div><h2>Configure your workspace</h2><p>Connect services and shape how Neftis works.</p></div></div>
            <div className='nd-section-grid'>{sections.map((section) => <Link href={section.href} key={section.href} className='nd-section-card'><span><Icon name={section.icon} /></span><div><strong>{section.title}</strong><small>{section.detail}</small></div><Icon name='chevron' /></Link>)}</div>
          </section>
          <p className='nd-footnote'>Conversation history, skills and connection settings shown here are stored in this browser. Token totals include only usage reported by providers.</p>
        </section>
      </div>
    </main>
  );
}
