'use client';

import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { authClient } from '@/lib/auth/client';
import { Icon, Spinner } from '@/components/chat/icons';
import { Button } from '@/components/ui';
import WorkspaceShell, { BentoGrid, BentoPanel, WorkspacePageHeader } from '@/components/workspace/WorkspaceShell';
import WorkspaceLoading, { SkeletonBlock } from '@/components/workspace/WorkspaceLoading';
import { useLocale } from '@/components/i18n/LocaleProvider';
import { listMemory, listProjects, listSkills } from '@/lib/workspace/storage';
import './profile.css';

type AccountUser = {
  name?: string | null;
  email?: string | null;
  createdAt?: string | Date;
  emailVerified?: boolean;
};
type UsagePayload = { usage?: Array<{ inTok?: number; outTok?: number }> };
type Stats = {
  chats: number;
  projects: number;
  memories: number;
  activeMemories: number;
  skills: number;
  providers: number | null;
  connectors: number | null;
  tools: number | null;
  tokens30: number | null;
};

const copy = {
  en: {
    eyebrow: 'ACCOUNT', title: 'Profile', subtitle: 'Your Neftis account, workspace activity, and quick access to the settings that matter.',
    displayName: 'Display name', nameHint: 'Shown across Neftis, including chat and workspace pages.', namePlaceholder: 'Your name',
    save: 'Save name', saving: 'Saving…', saved: 'Name updated', nameRequired: 'Name cannot be empty.', nameTooLong: 'Keep the name under 80 characters.',
    saveError: 'Your name could not be updated. Check your connection and try again.',
    activeAccount: 'Signed in', memberSince: 'Member since', email: 'Email', verified: 'Verified', unverified: 'Not verified yet',
    security: 'Account & session', securityBody: 'Sign-in methods and active sessions are managed securely by Neon Auth. Neftis never stores your account password.',
    signOut: 'Sign out', confirmSignOut: 'Sign out of Neftis?', cancel: 'Cancel', signingOut: 'Signing out…', signOutError: 'Could not sign out. Try again.',
    statsTitle: 'Your workspace', statsSubtitle: 'Local workspace data stays on this device; provider and usage totals come from your Neftis account.',
    conversations: 'Conversations', projects: 'Projects', activeMemories: 'Active memories', skills: 'Enabled skills',
    providers: 'Ready providers', connectors: 'Active connectors', tokens: 'Tokens · 30 days', tools: 'Enabled tools', memories: 'Memories', memoriesOne: 'Memory',
    statsLoading: 'Loading account totals…', statsPartial: 'Some account totals could not be loaded.', retry: 'Retry',
    localNote: 'Saved in this browser', accountNote: 'From your Neftis account',
    quickTitle: 'Quick access', quickSubtitle: 'Jump straight to the area you need.',
    providersLink: 'API keys', providersDetail: 'Providers, keys, and verified models',
    connectorsLink: 'Connectors', connectorsDetail: 'Connected apps and MCP tools',
    memoryLink: 'Memory', memoryDetail: 'Facts and preferences used in chat',
    settingsLink: 'Settings', settingsDetail: 'Appearance, language, and preferences',
    startChat: 'Start a chat', openSettings: 'Open settings',
  },
  id: {
    eyebrow: 'AKUN', title: 'Profil', subtitle: 'Akun Neftis, aktivitas ruang kerjamu, dan akses cepat ke pengaturan penting.',
    displayName: 'Nama tampilan', nameHint: 'Ditampilkan di Neftis, termasuk halaman chat dan ruang kerja.', namePlaceholder: 'Nama kamu',
    save: 'Simpan nama', saving: 'Menyimpan…', saved: 'Nama diperbarui', nameRequired: 'Nama tidak boleh kosong.', nameTooLong: 'Gunakan nama di bawah 80 karakter.',
    saveError: 'Nama belum dapat diperbarui. Periksa koneksi lalu coba lagi.',
    activeAccount: 'Sudah masuk', memberSince: 'Bergabung sejak', email: 'Email', verified: 'Terverifikasi', unverified: 'Belum terverifikasi',
    security: 'Akun & sesi', securityBody: 'Metode masuk dan sesi aktif dikelola dengan aman oleh Neon Auth. Neftis tidak menyimpan password akunmu.',
    signOut: 'Keluar', confirmSignOut: 'Keluar dari Neftis?', cancel: 'Batal', signingOut: 'Keluar…', signOutError: 'Belum dapat keluar. Coba lagi.',
    statsTitle: 'Ruang kerjamu', statsSubtitle: 'Data ruang kerja lokal tetap di perangkat ini; total provider dan penggunaan dibaca dari akun Neftis.',
    conversations: 'Percakapan', projects: 'Proyek', activeMemories: 'Memori aktif', skills: 'Skills aktif',
    providers: 'Provider siap', connectors: 'Konektor aktif', tokens: 'Token · 30 hari', tools: 'Alat aktif', memories: 'Memori', memoriesOne: 'Memori',
    statsLoading: 'Memuat total akun…', statsPartial: 'Sebagian total akun belum dapat dimuat.', retry: 'Coba lagi',
    localNote: 'Tersimpan di browser ini', accountNote: 'Dari akun Neftis',
    quickTitle: 'Akses cepat', quickSubtitle: 'Langsung menuju bagian yang kamu butuhkan.',
    providersLink: 'API key', providersDetail: 'Provider, key, dan model terverifikasi',
    connectorsLink: 'Konektor', connectorsDetail: 'Aplikasi terhubung dan alat MCP',
    memoryLink: 'Memori', memoryDetail: 'Fakta dan preferensi yang dipakai di chat',
    settingsLink: 'Pengaturan', settingsDetail: 'Tampilan, bahasa, dan preferensi',
    startChat: 'Mulai chat', openSettings: 'Buka pengaturan',
  },
} as const;

function readLocalStats() {
  let chats = 0;
  try {
    const parsed = JSON.parse(localStorage.getItem('nf-chats') || '[]') as unknown;
    chats = Array.isArray(parsed) ? parsed.length : 0;
  } catch { chats = 0; }
  const memories = listMemory();
  return {
    chats,
    projects: listProjects().length,
    memories: memories.length,
    activeMemories: memories.filter((item) => item.enabled).length,
    skills: listSkills().filter((item) => item.on).length,
  };
}

function formatJoined(value: string | Date | undefined, locale: 'id' | 'en') {
  if (!value) return '';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat(locale === 'id' ? 'id-ID' : 'en-US', { dateStyle: 'long' }).format(date);
}

export default function ProfilePage() {
  const router = useRouter();
  const { locale } = useLocale();
  const t = copy[locale === 'id' ? 'id' : 'en'];
  const sessionState = authClient.useSession();
  const { data: session, isPending, refetch } = sessionState;
  const user = (session?.user ?? null) as AccountUser | null;
  const originalName = user?.name || user?.email?.split('@')[0] || 'User';
  const [savedName, setSavedName] = useState(originalName);
  const [name, setName] = useState(originalName);
  const [nameState, setNameState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [nameError, setNameError] = useState('');
  const [confirmSignOut, setConfirmSignOut] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState('');
  const [localStats, setLocalStats] = useState({ chats: 0, projects: 0, memories: 0, activeMemories: 0, skills: 0 });
  const [cloud, setCloud] = useState<Stats>({ chats: 0, projects: 0, memories: 0, activeMemories: 0, skills: 0, providers: null, connectors: null, tools: null, tokens30: null });
  const [statsState, setStatsState] = useState<'loading' | 'ready' | 'partial'>('loading');
  const userId = user ? session?.user?.id : undefined;

  useEffect(() => {
    if (!isPending && !user) window.location.replace('/login?next=%2Fprofile');
  }, [isPending, user]);

  useEffect(() => {
    if (!userId) return;
    const frame = window.requestAnimationFrame(() => {
      setSavedName(originalName);
      setName(originalName);
      setLocalStats(readLocalStats());
    });
    return () => window.cancelAnimationFrame(frame);
  }, [userId, originalName]);

  const loadStats = useCallback(async () => {
    if (!userId) return;
    setStatsState('loading');
    const [providersResult, connectorsResult, usageResult] = await Promise.allSettled([
      fetch('/api/verify', { credentials: 'same-origin', cache: 'no-store' }).then(async (response) => {
        if (!response.ok) throw new Error('providers');
        return response.json() as Promise<{ connections?: Array<{ on?: boolean; model?: string; models?: Array<{ id?: string; ok?: boolean | null }> }> }>;
      }),
      fetch('/api/mcp', { credentials: 'same-origin', cache: 'no-store' }).then(async (response) => {
        if (!response.ok) throw new Error('connectors');
        return response.json() as Promise<{ connections?: Array<{ on?: boolean; tools?: Array<{ enabled?: boolean }> }> }>;
      }),
      fetch('/api/usage?days=30', { credentials: 'same-origin', cache: 'no-store' }).then(async (response) => {
        if (!response.ok) throw new Error('usage');
        return response.json() as Promise<UsagePayload>;
      }),
    ]);
    const providers = providersResult.status === 'fulfilled' && Array.isArray(providersResult.value.connections)
      ? providersResult.value.connections.filter((connection) => connection.on && connection.models?.some((model) => model.id === connection.model && model.ok === true)).length
      : null;
    const connectorRows = connectorsResult.status === 'fulfilled' && Array.isArray(connectorsResult.value.connections)
      ? connectorsResult.value.connections
      : null;
    const tokens30 = usageResult.status === 'fulfilled' && Array.isArray(usageResult.value.usage)
      ? usageResult.value.usage.reduce((total, item) => total + (Number(item.inTok) || 0) + (Number(item.outTok) || 0), 0)
      : null;
    setCloud((current) => ({
      ...current,
      providers,
      connectors: connectorRows ? connectorRows.filter((server) => server.on).length : null,
      tools: connectorRows ? connectorRows.filter((server) => server.on).reduce((total, server) => total + (server.tools ?? []).filter((tool) => tool.enabled !== false).length, 0) : null,
      tokens30,
    }));
    setLocalStats(readLocalStats());
    setStatsState(providers === null || connectorRows === null || tokens30 === null ? 'partial' : 'ready');
  }, [userId]);

  useEffect(() => {
    if (!userId) return;
    let active = true;
    void (async () => { if (active) await loadStats(); })();
    return () => { active = false; };
  }, [userId, loadStats]);

  const joined = useMemo(() => formatJoined(user?.createdAt, locale === 'id' ? 'id' : 'en'), [user?.createdAt, locale]);

  if (isPending || !user) return <WorkspaceLoading label={t.statsLoading} />;

  const dirty = name.trim() !== savedName.trim();
  const submitName = async (event: FormEvent) => {
    event.preventDefault();
    if (nameState === 'saving') return;
    const next = name.trim().replace(/\s+/g, ' ');
    if (!next) { setNameState('error'); setNameError(t.nameRequired); return; }
    if (next.length > 80) { setNameState('error'); setNameError(t.nameTooLong); return; }
    setNameState('saving');
    setNameError('');
    try {
      const result = await authClient.updateUser({ name: next }) as { error?: { message?: string } | null };
      if (result?.error) throw new Error(result.error.message || t.saveError);
      setSavedName(next);
      setName(next);
      setNameState('saved');
      if (typeof refetch === 'function') await refetch();
    } catch (error) {
      setNameState('error');
      setNameError(error instanceof Error && error.message ? error.message : t.saveError);
    }
  };

  const signOut = async () => {
    if (signingOut) return;
    setSigningOut(true);
    setSignOutError('');
    try {
      const result = await authClient.signOut() as { error?: { message?: string } | null };
      if (result?.error) throw new Error(result.error.message || t.signOutError);
      router.push('/login');
      router.refresh();
    } catch {
      setSignOutError(t.signOutError);
      setSigningOut(false);
    }
  };

  const initial = savedName.trim().slice(0, 1).toUpperCase() || 'N';
  const number = new Intl.NumberFormat(locale === 'id' ? 'id-ID' : 'en-US', { notation: 'compact', maximumFractionDigits: 1 });
  const statValue = (value: number | null, local: boolean) => {
    if (statsState === 'loading' && !local) return <SkeletonBlock className="profile-stat-skeleton" />;
    if (value === null) return <span className="profile-stat-na">—</span>;
    return number.format(value);
  };

  return (
    <WorkspaceShell active="/profile" user={{ name: savedName, email: user.email }} hideHeader>
      <section className="profile-content">
        <WorkspacePageHeader
          eyebrow={t.eyebrow}
          title={t.title}
          description={t.subtitle}
          actions={<Link href="/ai" className="profile-action-link"><Icon name="spark" className="size-4" />{t.startChat}</Link>}
        />

        <section className="profile-hero ws-bento-panel">
          <div className="profile-hero-ambient" aria-hidden="true" />
          <div className="profile-avatar" aria-hidden="true">{initial}</div>
          <div className="profile-hero-copy">
            <span className="profile-kicker"><span className="profile-online-dot" />{t.activeAccount}</span>
            <h2>{savedName}</h2>
            <p>{user.email || '—'}</p>
            <div className="profile-hero-chips">
              {joined && <span><Icon name="clock" className="size-3.5" />{t.memberSince} {joined}</span>}
              <span><Icon name="lock" className="size-3.5" />{user.emailVerified ? t.verified : t.unverified}</span>
            </div>
          </div>
          <div className="profile-hero-orbit" aria-hidden="true"><Icon name="user" /></div>
        </section>

        <BentoGrid className="profile-grid">
          <BentoPanel span={7} className="profile-panel">
            <div className="profile-panel-head">
              <div><h2>{t.displayName}</h2><p>{t.nameHint}</p></div>
              <span className={'profile-edit-state' + (nameState === 'saved' ? ' is-saved' : '')}>
                {nameState === 'saved' ? <><Icon name="check" className="size-3.5" />{t.saved}</> : dirty ? <Icon name="edit" className="size-3.5" /> : null}
              </span>
            </div>
            <form className="profile-form" onSubmit={(event) => void submitName(event)}>
              <label className="profile-field">
                <span>{t.displayName}</span>
                <input
                  value={name}
                  onChange={(event) => { setName(event.target.value); if (nameState !== 'saving') { setNameState('idle'); setNameError(''); } }}
                  placeholder={t.namePlaceholder}
                  maxLength={120}
                  autoComplete="name"
                  aria-invalid={nameState === 'error'}
                  aria-describedby={nameError ? 'profile-name-error' : undefined}
                />
              </label>
              {nameError && <p id="profile-name-error" className="profile-error" role="alert">{nameError}</p>}
              <div className="profile-form-actions">
                <Button type="submit" loading={nameState === 'saving'} disabled={!dirty || nameState === 'saving'}>
                  {nameState === 'saving' ? t.saving : t.save}
                </Button>
                {dirty && nameState !== 'saving' && (
                  <button type="button" className="profile-text-btn" onClick={() => { setName(savedName); setNameState('idle'); setNameError(''); }}>{t.cancel}</button>
                )}
              </div>
            </form>
            <div className="profile-account-note">
              <span><Icon name="lock" className="size-4" /></span>
              <div><strong>{t.email}</strong><p>{user.email || '—'}</p></div>
            </div>
          </BentoPanel>

          <BentoPanel span={5} className="profile-panel">
            <div className="profile-panel-head"><div><h2>{t.security}</h2></div></div>
            <p className="profile-body-copy">{t.securityBody}</p>
            <div className="profile-session-state">
              <span className="profile-session-icon"><Icon name="check" className="size-4" /></span>
              <div><strong>{t.activeAccount}</strong><small>{savedName} · {user.email || 'Neftis'}</small></div>
            </div>
            {!confirmSignOut ? (
              <button type="button" className="profile-signout" onClick={() => setConfirmSignOut(true)}>
                <Icon name="external-link" className="size-4" />{t.signOut}
              </button>
            ) : (
              <div className="profile-confirm" role="group" aria-label={t.confirmSignOut}>
                <p>{t.confirmSignOut}</p>
                <div>
                  <button type="button" className="profile-signout" disabled={signingOut} onClick={() => void signOut()}>
                    {signingOut ? <><Spinner className="size-4" />{t.signingOut}</> : t.signOut}
                  </button>
                  <button type="button" className="profile-text-btn" disabled={signingOut} onClick={() => { setConfirmSignOut(false); setSignOutError(''); }}>{t.cancel}</button>
                </div>
                {signOutError && <p className="profile-error" role="alert">{signOutError}</p>}
              </div>
            )}
          </BentoPanel>

          <BentoPanel span={12} className="profile-panel profile-stats-panel">
            <div className="profile-panel-head">
              <div><h2>{t.statsTitle}</h2><p>{t.statsSubtitle}</p></div>
              {statsState === 'partial' && (
                <button type="button" className="profile-retry" onClick={() => void loadStats()}><Icon name="refresh" className="size-3.5" />{t.retry}</button>
              )}
            </div>
            {statsState === 'partial' && <div className="profile-inline-alert" role="status"><Icon name="x" className="size-4" />{t.statsPartial}</div>}
            <div className="profile-stat-grid">
              <div className="profile-stat"><span><Icon name="chat" className="size-4" />{t.conversations}</span><strong>{number.format(localStats.chats)}</strong><small>{t.localNote}</small></div>
              <div className="profile-stat"><span><Icon name="folder" className="size-4" />{t.projects}</span><strong>{number.format(localStats.projects)}</strong><small>{t.localNote}</small></div>
              <div className="profile-stat"><span><Icon name="brain" className="size-4" />{t.activeMemories}</span><strong>{number.format(localStats.activeMemories)}</strong><small>{localStats.memories} {localStats.memories === 1 ? t.memoriesOne : t.memories}</small></div>
              <div className="profile-stat"><span><Icon name="spark" className="size-4" />{t.skills}</span><strong>{number.format(localStats.skills)}</strong><small>{t.localNote}</small></div>
              <div className="profile-stat"><span><Icon name="key" className="size-4" />{t.providers}</span><strong>{statValue(cloud.providers, false)}</strong><small>{t.accountNote}</small></div>
              <div className="profile-stat"><span><Icon name="plug" className="size-4" />{t.connectors}</span><strong>{statValue(cloud.connectors, false)}</strong><small>{cloud.tools === null ? t.accountNote : `${cloud.tools} ${t.tools.toLowerCase()}`}</small></div>
              <div className="profile-stat"><span><Icon name="chart" className="size-4" />{t.tokens}</span><strong>{statValue(cloud.tokens30, false)}</strong><small>{t.accountNote}</small></div>
            </div>
          </BentoPanel>

          <BentoPanel span={12} className="profile-panel">
            <div className="profile-panel-head"><div><h2>{t.quickTitle}</h2><p>{t.quickSubtitle}</p></div></div>
            <div className="profile-quick-grid">
              {[
                { href: '/providers', icon: 'key', title: t.providersLink, detail: t.providersDetail },
                { href: '/connectors', icon: 'plug', title: t.connectorsLink, detail: t.connectorsDetail },
                { href: '/memory', icon: 'brain', title: t.memoryLink, detail: t.memoryDetail },
                { href: '/settings', icon: 'settings', title: t.settingsLink, detail: t.settingsDetail },
              ].map((item) => (
                <Link key={item.href} href={item.href} className="profile-quick-link">
                  <span className="profile-quick-icon"><Icon name={item.icon} className="size-[18px]" /></span>
                  <span><strong>{item.title}</strong><small>{item.detail}</small></span>
                  <Icon name="chevron-right" className="size-4" />
                </Link>
              ))}
            </div>
          </BentoPanel>
        </BentoGrid>
      </section>
    </WorkspaceShell>
  );
}
