'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ToastStack, type Opt, type Toast } from './ui';
import { Icon } from './icons';
import { makeT } from './i18n';
import { NAV, IDEAS } from './chat-config';
import { AI_PREFIXES } from './ai-prefixes';
import { ModelsPanel, PersonalityPanel, PluginsPanel, SkillsPanel } from './panels';
import ConnectorHub from '@/components/connectors/ConnectorHub';
import ChatHeader from './ChatHeader';
import AnnouncementStrip from '@/components/announcements/AnnouncementStrip';
import ChatSidebar, { type View } from './ChatSidebar';
import ChatComposer from './ChatComposer';
import EmptyState from './EmptyState';
import ConversationMessages from './ConversationMessages';
import ChatOverlays from './ChatOverlays';
import { CommandPalette, useCommandPaletteHotkey, type CommandItem } from '@/components/shell/command-palette';
import { authClient } from '@/lib/auth/client';
import { localMemorySystemBlock } from '@/lib/workspace/chat-system';
import { syncCloudMemory } from '@/lib/workspace/memory-sync';
import { sortConnectionsByOrder } from '@/lib/ai/provider-order';
import { runChat } from './chat-runner';
import { useChatPersistence } from './useChatPersistence';
import { buildSystemContext } from './chat-system-context';
import { buildRequestBody, getRoutes, taskForPrefix, type RouterMode } from './chat-request';
import { useChatUiState } from './useChatUiState';
import { useChatVoice } from './useChatVoice';
import { useChatAttachments } from './useChatAttachments';
import { useChatConversationActions } from './useChatConversationActions';
import { syncChatUrl, useChatNavigationActions } from './useChatNavigationActions';
import { useChatStopAction } from './useChatStopAction';
import { useChatMessageActions } from './useChatMessageActions';
import { importSkillRepo as importSkillRepository } from './chat-skill-import';
import type { Att } from './files';
import { readEvents } from './stream';
import { detectGenerationIntent } from './generation-intent';
import { runChatGeneration, type GenCatalog } from './generation';
import { useSmartScroll } from './useSmartScroll';
import { useLocale } from '@/components/i18n/LocaleProvider';
import { useTheme } from '@/components/theme/ThemeProvider';
import type { Conn, Level, McpServer, Msg } from './types';
import './chat.css';
import './extras.css';
import './chat-layout.css';
import './prism.css';
import './generation.css';

const currentTime = () => Date.now();
const shortModelName = (id: string) => {
  const name = id.split('/').filter(Boolean).pop() || id;
  return name.length > 30 ? name.slice(0, 27) + '…' : name;
};
export default function ChatApp({ embedded = false, locale = 'auto', initialView = 'chat', initialConnector }: { embedded?: boolean; locale?: string; initialView?: View; initialConnector?: string }) {
  const router = useRouter();
  const { locale: deviceLocale, preference: localePreference, setPreference: setLocalePreference } = useLocale();
  const { theme, setTheme } = useTheme();
  const isLightTheme = theme === 'light' || (theme === 'system' && typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: light)').matches);
  const { data: authSession, isPending: authPending } = authClient.useSession();
  const signedIn = Boolean(authSession?.user);
  const [lang, setLang] = useState('en');
  const t = makeT(lang);
  const [conns, setConns] = useState<Conn[]>([]);
  const [connLoadError, setConnLoadError] = useState('');
  const [connLoading, setConnLoading] = useState(true);
  const [routerMode, setRouterMode] = useState<RouterMode>('auto');
  const [mcps, setMcps] = useState<McpServer[]>([]);
  const [mcpLoadError, setMcpLoadError] = useState('');
  const [mcpLoading, setMcpLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const { view, setView, menu, setMenu, commandOpen, setCommandOpen, quickSettingsOpen, setQuickSettingsOpen, composerFocused, setComposerFocused, online, detailMessage, setDetailMessage, input, setInput, selectedPrefix, setSelectedPrefix, pausedJobId, setPausedJobId, now, setNow, search, setSearch, toasts, setToasts, editing, setEditing, runStartedAt, setRunStartedAt, taRef, abortRef } = useChatUiState(initialView, busy);
  const { ready, skills, setSkills, prefs, setPrefs, level, setLevel, chats, setChats, projects, setProjects, activeProjectId, setActiveProjectId, activeId, setActiveId } = useChatPersistence(busy);
  const { attachments: atts, setAttachments: setAtts, attachmentError: attErr, reading, addFiles, removeAttachment, clearAttachments } = useChatAttachments(t);

  useEffect(() => {
    const viewport = window.visualViewport;
    const syncViewport = () => {
      document.documentElement.style.setProperty('--nf-visual-height', `${Math.round(viewport?.height ?? window.innerHeight)}px`);
    };
    syncViewport();
    viewport?.addEventListener('resize', syncViewport);
    viewport?.addEventListener('scroll', syncViewport);
    window.addEventListener('resize', syncViewport);
    return () => {
      viewport?.removeEventListener('resize', syncViewport);
      viewport?.removeEventListener('scroll', syncViewport);
      window.removeEventListener('resize', syncViewport);
      document.documentElement.style.removeProperty('--nf-visual-height');
    };
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const savedMode = localStorage.getItem('nf-router-mode');
        if (savedMode === 'manual' || savedMode === 'auto') setRouterMode(savedMode);
      } catch { /* storage may be unavailable */ }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => setLang(locale === 'auto' ? deviceLocale : locale), 0);
    return () => window.clearTimeout(timer);
  }, [locale, deviceLocale]);

  const loadMcps = useCallback(async (signal?: AbortSignal) => {
    if (!signedIn) return;
    setMcpLoading(true);
    setMcpLoadError('');
    try {
      const response = await fetch('/api/mcp', { credentials: 'same-origin', cache: 'no-store', signal });
      if (!response.ok) throw new Error('Could not load saved connectors.');
      const data = await response.json() as { connections?: McpServer[] };
      setMcps(Array.isArray(data.connections) ? data.connections : []);
    } catch {
      if (signal?.aborted) return;
      setMcpLoadError('Saved connectors could not be loaded.');
    } finally {
      if (!signal?.aborted) setMcpLoading(false);
    }
  }, [signedIn]);

  const loadConns = useCallback(async (signal?: AbortSignal) => {
    if (!signedIn) return;
    setConnLoading(true);
    setConnLoadError('');
    try {
      const response = await fetch('/api/verify', { credentials: 'same-origin', cache: 'no-store', signal });
      if (!response.ok) throw new Error('Could not load saved AI connections.');
      const data = await response.json() as { connections?: Conn[] };
      setConns(Array.isArray(data.connections) ? sortConnectionsByOrder(data.connections) : []);
    } catch {
      if (signal?.aborted) return;
      setConnLoadError('Saved API keys could not be loaded. Existing browser data has been left untouched.');
    } finally {
      if (!signal?.aborted) setConnLoading(false);
    }
  }, [signedIn]);

  useEffect(() => {
    if (!ready || authPending) return;
    if (!signedIn) return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      void loadMcps(controller.signal);
      void loadConns(controller.signal);
    }, 0);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [ready, signedIn, authPending, loadMcps, loadConns]);

  useEffect(() => {
    if (!ready || authPending || !signedIn) return;
    // Pull the cloud memory list into local storage before the next chat turn
    // so memories saved on another device are injected into the system prompt.
    void syncCloudMemory().catch(() => { /* offline: keep last synced local copy */ });
  }, [ready, signedIn, authPending]);



  const chat = chats.find((c) => c.id === activeId);
  const messages = chat?.messages ?? [];
  const last = messages[messages.length - 1];
  const lastGeneration = last?.generation;
  const generationSignature = lastGeneration
    ? `${lastGeneration.state}:${lastGeneration.stage ?? ''}:${lastGeneration.job?.status ?? ''}:${lastGeneration.ms ?? ''}:${lastGeneration.finishedAt ?? ''}`
    : '';
  const { scrollRef, away: scrollAway, onScroll, scrollToBottom } = useSmartScroll({
    activeId,
    view,
    messageCount: messages.length,
    lastRole: last?.role,
    lastContentLength: last?.content.length ?? 0,
    lastStepsLength: last?.steps?.length ?? 0,
    generationSignature,
    busy,
  });
  const generationCatalogRef = useRef<{ at: number; data: GenCatalog } | null>(null);
  const ensureGenerationCatalog = async (): Promise<GenCatalog> => {
    const cached = generationCatalogRef.current;
    if (cached && Date.now() - cached.at < 30000) return cached.data;
    const response = await fetch('/api/generate', { credentials: 'same-origin', cache: 'no-store' });
    if (!response.ok) throw new Error('HTTP ' + response.status);
    const data = await response.json() as Partial<GenCatalog>;
    const catalog: GenCatalog = {
      connections: Array.isArray(data.connections) ? data.connections : [],
      models: Array.isArray(data.models) ? data.models : [],
    };
    generationCatalogRef.current = { at: Date.now(), data: catalog };
    return catalog;
  };
  useEffect(() => {
    const el = taRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = Math.min(el.scrollHeight, 200) + 'px';
  }, [input, taRef]);
  const toast = (text: string, action?: Toast['action']) => {
    const id = crypto.randomUUID();
    setToasts((ts) => [...ts.slice(-2), { id, text, action }]);
    setTimeout(() => setToasts((ts) => ts.filter((x) => x.id !== id)), action ? 6000 : 3500);
  };
  const { listening, speaking, toggleMic, speak } = useChatVoice({ lang, input, setInput, t, toast });

  const patchConn = (id: string, p: Partial<Conn>) => setConns((cs) => cs.map((c) => (c.id === id ? { ...c, ...p } : c)));
  const markConn = (id: string, status: number, msg: string) => {
    const hard = status === 401 || status === 402;
    const soft = status === 429 || status >= 500 || status === 0;
    setConns((cs) => cs.map((c) => (c.id !== id ? c : {
      ...c,
      ...(status === 401 ? { state: 'bad' as const } : {}),
      note: msg.slice(0, 200),
      empty: c.empty || status === 402,
      skipUntil: hard ? Date.now() + 600000 : soft ? Date.now() + 120000 : c.skipUntil,
    })));
  };

  const routesForTask = (task: string) => {
    let preference: string | null = null;
    try { preference = localStorage.getItem('nf-model-routing'); } catch { preference = null; }
    return getRoutes(task, signedIn, conns, preference, routerMode);
  };

  const buildSystem = (prefix?: string) => buildSystemContext({
    prefix,
    prefs,
    projects,
    activeProjectId,
    mcps,
    skills,
    currentDate: new Date().toString(),
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    navigatorLanguage: navigator.language,
    localMemory: localMemorySystemBlock(),
  });

  const body = (hist: Msg[], system: string, thinking: Level) => buildRequestBody(
    hist,
    system,
    thinking,
    routesForTask(taskForPrefix(hist[hist.length - 1]?.prefix)),
    prefs,
    mcps,
  );

  const ask = async (system: string, user: string, files: Att[] = []) => {
    const res = await fetch('/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: body([{ role: 'user', content: user, ...(files.length ? { files } : {}) }], system, 'off') });
    if (!res.ok || !res.body) throw new Error('HTTP ' + res.status);
    let text = '';
    let err = '';
    await readEvents(res.body, (e) => {
      if (e.t === 'text') text += String(e.d);
      if (e.t === 'error') err = String(e.m);
    });
    if (!text) throw new Error(err || t('failed'));
    return text.trim();
  };

  const run = async (id: string, history: Msg[], existingJobId?: string) => {
    const lastMessage = history[history.length - 1];
    const hasAttachments = (lastMessage?.files?.length ?? 0) > 0;
    if (!existingJobId && lastMessage?.role === 'user' && !hasAttachments) {
      const request = detectGenerationIntent(lastMessage.content, lastMessage.prefix);
      if (request) {
        await runChatGeneration(id, history, request, {
          signedIn, router, setChats, setActiveId, setView, setBusy, setEditing,
          setRunStartedAt, setNow, abortRef, currentTime,
          ensureCatalog: ensureGenerationCatalog, lang,
        });
        return;
      }
    }
    await runChat(id, history, existingJobId, {
      signedIn, router, setChats, patchConn, markConn, setActiveId, setView, setBusy, setEditing,
      setRunStartedAt, setNow, setInput, setAtts, abortRef, currentTime,
      buildSystem, body, level, t, toast,
    });
  };

  useEffect(() => {
    if (!ready || busy || !chat?.jobId || (chat.jobStatus !== 'queued' && chat.jobStatus !== 'running') || pausedJobId === chat.jobId) return;
    const timer = window.setTimeout(() => { void run(chat.id, chat.messages, chat.jobId); }, 0);
    return () => window.clearTimeout(timer);
    // `run` is intentionally omitted: this effect is keyed by the active job identity and status.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, activeId, chat?.id, chat?.messages, chat?.jobId, chat?.jobStatus, busy, pausedJobId]);

  const importSkillRepo = (url: string) => importSkillRepository(url, setSkills, toast);

  const { submit, retry, regen, saveEdit, addSkill } = useChatConversationActions({
    input,
    attachments: atts,
    reading,
    busy,
    selectedPrefix,
    activeId,
    activeProjectId,
    projects,
    chats,
    chat,
    editing,
    setInput,
    setSelectedPrefix,
    setProjects,
    setSkills,
    setChats,
    setEditing,
    clearAttachments,
    run,
    importSkillRepo,
    toast,
    t,
  });

  const { newChat, openView, deleteChat } = useChatNavigationActions({
    chats,
    activeId,
    setActiveId,
    setChats,
    setView,
    setMenu,
    setEditing,
    setPausedJobId,
    toast,
    t,
  });

  useCommandPaletteHotkey(() => setCommandOpen(true));

  const { copy, saveMarkdown: saveMd } = useChatMessageActions(toast, t);

  const thinkOpts: Opt[] = [
    { value: 'auto', label: t('tAuto'), hint: t('hAuto') },
    { value: 'off', label: t('tOff'), hint: t('hOff') },
    { value: 'low', label: t('tLow'), hint: t('hLow') },
    { value: 'medium', label: t('tMed'), hint: t('hMed') },
    { value: 'high', label: t('tHigh'), hint: t('hHigh') },
    { value: 'max', label: t('tMax'), hint: t('hMax') },
    { value: 'extended', label: t('tExtended'), hint: t('hExtended') },
  ];

  const primaryConn = conns.find((c) => c.on && !c.empty && c.models.some((m) => m.id === c.model && m.ok === true));
  const providerOpts: Opt[] = conns.filter((c) => c.on && !c.empty).flatMap((c) => c.models.filter((m) => m.ok === true).slice(0, 120).map((m) => ({ value: c.id + '::' + m.id, label: shortModelName(m.id), hint: c.label + ' · ' + m.id })));
  const modelOpts: Opt[] = signedIn
    ? [{ value: '__auto__', label: t('autoRouter'), hint: t('autoRouterHint') }, ...providerOpts]
    : providerOpts;
  const curVal = routerMode === 'auto' && signedIn ? '__auto__' : (primaryConn ? primaryConn.id + '::' + primaryConn.model : '');
  if (!modelOpts.some((o) => o.value === curVal) && curVal) modelOpts.unshift({ value: curVal, label: shortModelName(primaryConn?.model || '-'), hint: (primaryConn?.label || '') + ' · ' + (primaryConn?.model || '-') });
  const switchModel = (v: string) => {
    if (v === '__auto__') {
      setRouterMode('auto');
      try { localStorage.setItem('nf-router-mode', 'auto'); } catch { /* storage may be unavailable */ }
      return;
    }
    const [cid, ...rest] = v.split('::');
    const model = rest.join('::');
    setRouterMode('manual');
    try { localStorage.setItem('nf-router-mode', 'manual'); } catch { /* storage may be unavailable */ }
    setConns((cs) => {
      const c = cs.find((x) => x.id === cid);
      return c ? [{ ...c, model }, ...cs.filter((x) => x.id !== cid)] : cs;
    });
  };

  const stopGeneration = useChatStopAction({
    chat: chat ? { id: chat.id, jobId: chat.jobId } : null,
    abortRef,
    setPausedJobId,
    setChats,
    setBusy,
    toast,
  });

  const projectOpts: Opt[] = [{ value: '', label: 'All conversations' }, ...projects.map((project) => ({ value: project.id, label: project.name, hint: project.description || 'Project workspace' }))];
  const activeProject = projects.find((project) => project.id === activeProjectId);
  const shown = chats.filter((c) => c.title.toLowerCase().includes(search.toLowerCase()));
  const commandItems: CommandItem[] = [
    { id: 'new-chat', label: lang.toLowerCase().startsWith('id') ? 'Chat baru' : 'New chat', hint: 'N', group: lang.toLowerCase().startsWith('id') ? 'Aksi' : 'Actions', keywords: 'new chat obrolan', action: newChat },
    { id: 'toggle-theme', label: lang.toLowerCase().startsWith('id') ? (isLightTheme ? 'Ganti ke tema gelap' : 'Ganti ke tema terang') : (isLightTheme ? 'Switch to dark theme' : 'Switch to light theme'), hint: isLightTheme ? '◐' : '◑', group: lang.toLowerCase().startsWith('id') ? 'Aksi' : 'Actions', keywords: 'theme tema terang gelap', action: () => setTheme(isLightTheme ? 'dark' : 'light') },
    ...Object.entries(AI_PREFIXES).map(([id, item]) => ({ id: 'mode-' + id, label: item.label, hint: '/' + id, group: lang.toLowerCase().startsWith('id') ? 'Mode' : 'Modes', keywords: 'mode prefix ' + id, action: () => { openView('chat'); setSelectedPrefix(id); } })),
    ...([
      ['models', lang.toLowerCase().startsWith('id') ? 'API key & model' : 'API keys & models', 'key model byok'],
      ['skills', 'Skills', 'skill'],
      ['plugins', 'Plugins', 'plugin alat'],
      ['personality', 'Personality', 'persona gaya suara'],
      ['connectors', 'Connectors', 'mcp konektor'],
    ] as const).map(([id, label, keywords]) => ({ id: 'view-' + id, label, hint: 'NEFTIS', group: lang.toLowerCase().startsWith('id') ? 'Ruang kerja AI' : 'AI workspace', keywords, action: () => openView(id as View) })),
    ...([
      ['/dashboard', 'Dashboard', 'beranda overview'],
      ['/projects', 'Projects', lang.toLowerCase().startsWith('id') ? 'proyek' : 'projects'],
      ['/artifacts', 'Library', 'artifacts pustaka'],
      ['/memory', 'Memory', 'memori'],
      ['/profile', lang.toLowerCase().startsWith('id') ? 'Profil' : 'Profile', 'profil akun account'],
      ['/settings', 'Settings', 'pengaturan'],
    ] as const).map(([href, label, keywords]) => ({ id: 'page-' + href.slice(1), label, hint: href, group: lang.toLowerCase().startsWith('id') ? 'Halaman' : 'Pages', keywords, action: () => router.push(href) })),
  ];
  const elapsed = now - runStartedAt;

  return (
    <div className={'nf nf-app-shell ' + (embedded ? 'nf-embedded' : '')}>
      <ChatSidebar
        menu={menu}
        lang={lang}
        t={t}
        view={view}
        selectedPrefix={selectedPrefix}
        nav={NAV}
        projects={projects}
        activeProjectId={activeProjectId}
        projectOptions={projectOpts}
        search={search}
        chats={chats}
        shown={shown}
        activeId={activeId}
        ready={ready}
        onNewChat={newChat}
        onCloseMenu={() => setMenu(false)}
        onOpenView={openView}
        onSelectPrefix={setSelectedPrefix}
        onProjectChange={setActiveProjectId}
        onSearch={setSearch}
        onSelectChat={(id) => {
          setPausedJobId(null);
          setActiveId(id);
          setView('chat');
          setMenu(false);
          setEditing(null);
          syncChatUrl(id);
        }}
        onDeleteChat={deleteChat}
      />

      <main className='nf-main relative z-10 flex min-w-0 flex-1 flex-col'>
        <ChatHeader
          title={view === 'chat' ? (activeProject ? activeProject.name + ' · ' : '') + (chat?.title ?? '') : view === 'models' ? 'API keys' : t(NAV.find((n) => n.id === view)?.key ?? 'models')}
          menuLabel={t('menu')}
          moreLabel={t('more')}
          modelLabel={t('mModel')}
          connectLabel={t('connect')}
          reasoningLabel={t('thinkLevel')}
          menuOpen={() => setMenu(true)}
          moreOpen={() => setQuickSettingsOpen(true)}
          onConnect={() => openView('models')}
          hasConnection={modelOpts.length > 0}
          modelValue={curVal}
          modelOptions={modelOpts}
          onModelChange={switchModel}
          level={level}
          thinkOptions={thinkOpts}
          onLevelChange={(value) => setLevel(value as Level)}
          authPending={authPending}
          signedIn={signedIn}
          lang={lang}
          isLightTheme={isLightTheme}
          onThemeToggle={() => setTheme(isLightTheme ? 'dark' : 'light')}
          onOpenCommand={() => setCommandOpen(true)}
        />
        <AnnouncementStrip variant='chat' />

        {view === 'chat' && (
          <>
            <div className='nf-conversation-wrap relative flex min-h-0 flex-1 flex-col'>
              <div ref={scrollRef} onScroll={onScroll} className='nf-conversation-scroll min-h-0 flex-1 overflow-y-auto px-4 py-4'>
                {messages.length === 0 ? (
                  <EmptyState
                    t={t}
                    ideas={IDEAS}
                    onChoose={(prompt) => { setInput(prompt); taRef.current?.focus(); }}
                  />
                ) : (
                  <ConversationMessages
                    messages={messages}
                    busy={busy}
                    err={chat?.err}
                    elapsed={elapsed}
                    editing={editing}
                    speaking={speaking}
                    lang={lang}
                    t={t}
                    prefixes={AI_PREFIXES}
                    onEditingChange={setEditing}
                    onCancelEdit={() => setEditing(null)}
                    onSaveEdit={saveEdit}
                    onCopy={copy}
                    onSaveSkill={addSkill}
                    onRetry={retry}
                    onSaveMd={saveMd}
                    onSpeak={speak}
                    onRegenerate={regen}
                    onShowDetails={setDetailMessage}
                    onOpenModels={() => openView('models')}
                  />
                )}
              </div>
              {scrollAway && (
                <button type='button' className='nf-jump-latest' onClick={scrollToBottom} aria-label={lang.toLowerCase().startsWith('id') ? 'Ke pesan terbaru' : 'Jump to latest message'}>
                  <Icon name='chevron' className='size-4' />
                  <span>{lang.toLowerCase().startsWith('id') ? 'Pesan terbaru' : 'Latest'}</span>
                </button>
              )}
            </div>
            {!online && <div className='nf-offline-banner mx-auto mb-2 flex w-full max-w-3xl items-center gap-2 px-3 text-xs' role='status' aria-live='polite'><Icon name='network' className='size-4 shrink-0' />{t('offlineHint')}</div>}
            {primaryConn && primaryConn.skipUntil > now && conns.some((connection) => connection.id !== primaryConn.id && connection.on && !connection.empty && connection.skipUntil <= now && connection.models.some((model) => model.ok === true)) && <div className='nf-fallback-banner mx-auto mb-2 w-full max-w-3xl px-3 text-xs text-[var(--muted)]' role='status'>{t('modelFallback')}</div>}
            <ChatComposer
              t={t}
              lang={lang}
              attachments={atts}
              reading={reading}
              attachmentError={attErr}
              onRemoveAttachment={removeAttachment}
              input={input}
              onInputChange={setInput}
              busy={busy}
              listening={listening}
              composerFocused={composerFocused}
              selectedPrefix={selectedPrefix}
              textareaRef={taRef}
              onFocus={() => setComposerFocused(true)}
              onBlur={() => setComposerFocused(false)}
              onPasteFiles={addFiles}
              onDropFiles={addFiles}
              onSelectPrefix={setSelectedPrefix}
              onOpenCommand={() => setCommandOpen(true)}
              onSubmit={submit}
              onStop={stopGeneration}
              onToggleMic={toggleMic}
            />
          </>
        )}

        {view === 'models' && <ModelsPanel t={t} conns={conns} setConns={setConns} prefs={prefs} setPrefs={setPrefs} toast={toast} loadError={connLoadError} loading={connLoading && signedIn && !authPending} onRetry={() => void loadConns()} />}
        {view === 'connectors' && <ConnectorHub selectedId={initialConnector} servers={mcps} setServers={setMcps} loading={mcpLoading && signedIn && !authPending} loadError={mcpLoadError} onRetry={() => void loadMcps()} />}
        {view === 'skills' && <SkillsPanel t={t} skills={skills} setSkills={setSkills} ask={ask} toast={toast} onImportRepo={importSkillRepo} />}
        {view === 'personality' && <PersonalityPanel t={t} prefs={prefs} setPrefs={setPrefs} />}
        {view === 'plugins' && <PluginsPanel mcps={mcps} setMcps={setMcps} prefs={prefs} setPrefs={setPrefs} toast={toast} />}

        <CommandPalette open={commandOpen} onClose={() => setCommandOpen(false)} items={commandItems} placeholder={lang.toLowerCase().startsWith('id') ? 'Cari perintah, chat, halaman…' : 'Search commands, chats, pages…'} />
        <ChatOverlays
          detailMessage={detailMessage}
          quickSettingsOpen={quickSettingsOpen}
          onCloseDetails={() => setDetailMessage(null)}
          onCloseQuickSettings={() => setQuickSettingsOpen(false)}
          lang={lang}
          t={t}
          hasPrimaryConnection={modelOpts.length > 0}
          modelValue={curVal}
          modelOptions={modelOpts}
          onModelChange={switchModel}
          onConnect={() => { setQuickSettingsOpen(false); openView('models'); }}
          level={level}
          thinkOptions={thinkOpts}
          onLevelChange={(value) => setLevel(value as Level)}
          onThemeChange={setTheme}
          localePreference={localePreference}
          onLocaleChange={setLocalePreference}
          authPending={authPending}
          signedIn={signedIn}
        />
        <ToastStack items={toasts} onClose={(id) => setToasts((ts) => ts.filter((x) => x.id !== id))} />
      </main>
    </div>
  );
}
