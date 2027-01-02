'use client';

import Link from 'next/link';
import { useEffect, useState, type Dispatch, type FormEvent, type KeyboardEvent as ReactKeyboardEvent, type ReactNode, type SetStateAction } from 'react';
import { CONNECTOR_CATALOG, getConnector, type ConnectorEntry } from '@/lib/connectors/catalog';
import { useLocale } from '@/components/i18n/LocaleProvider';
import type { McpServer } from '@/components/chat/types';
import { Icon, Spinner } from '@/components/chat/icons';
import { WorkspacePageHeader } from '@/components/workspace/WorkspaceShell';
import { SkeletonBlock } from '@/components/workspace/WorkspaceLoading';
import './connectors.css';

type SavedServer = McpServer;
type Props = { selectedId?: string; servers: SavedServer[]; setServers: Dispatch<SetStateAction<SavedServer[]>>; loading?: boolean; loadError?: string; onRetry?: () => void };
type SheetState = { item?: ConnectorEntry; custom?: boolean } | null;
type Notice = { text: string; tone: 'ok' | 'error' };

const host = (url: string) => { try { return new URL(url).host; } catch { return url; } };
const monogram = (name: string) => name.replace(/[^A-Za-z0-9]/g, '').slice(0, 2).toUpperCase() || 'AI';
const normalizeUrl = (raw: string) => {
  try {
    const url = new URL(raw.trim());
    url.hash = '';
    url.protocol = url.protocol.toLowerCase();
    url.hostname = url.hostname.toLowerCase();
    if ((url.protocol === 'https:' && url.port === '443') || (url.protocol === 'http:' && url.port === '80')) url.port = '';
    url.pathname = url.pathname.replace(/\/+$/, '') || '/';
    return url.toString();
  } catch {
    return raw.trim().replace(/\/+$/, '').toLowerCase();
  }
};

const CATEGORY_ID: Record<string, string> = {
  Design: 'Desain',
  Infrastructure: 'Infrastruktur',
  Observability: 'Observabilitas',
  'Project management': 'Manajemen proyek',
  'Knowledge & productivity': 'Pengetahuan & produktivitas',
  Communication: 'Komunikasi',
  Productivity: 'Produktivitas',
  'Data & analytics': 'Data & analitik',
  Database: 'Database',
  'Database & infrastructure': 'Database & infrastruktur',
  'AI & vector data': 'AI & data vektor',
  'AI platforms': 'Platform AI',
  'AI research': 'Riset AI',
  'Web research': 'Riset web',
  'Browser automation': 'Otomasi browser',
  Automation: 'Otomasi',
  'CRM & sales': 'CRM & penjualan',
  'Customer support': 'Dukungan pelanggan',
  Payments: 'Pembayaran',
  Commerce: 'Perdagangan',
  Finance: 'Keuangan',
  Analytics: 'Analitik',
  'Content management': 'Manajemen konten',
  Documentation: 'Dokumentasi',
  'Developer tools': 'Alat developer',
  'Maps & places': 'Peta & tempat',
  'Memory & knowledge': 'Memori & pengetahuan',
};

const AUTH_LABEL: Record<SavedServer['auth'], string> = {
  bearer: 'Bearer token',
  'x-api-key': 'X-API-Key',
  'x-goog-api-key': 'Google API key',
  none: 'Tanpa autentikasi',
};

const READY_ITEMS = CONNECTOR_CATALOG.filter((item) => item.status === 'ready');
const DIRECTORY_ITEMS = CONNECTOR_CATALOG.filter((item) => item.status === 'directory');
const DIRECTORY_CATEGORIES = ['All', ...Array.from(new Set(DIRECTORY_ITEMS.map((item) => item.category))).sort()];

export default function ConnectorHub({ selectedId, servers, setServers, loading = false, loadError = '', onRetry }: Props) {
  const { locale } = useLocale();
  const isId = locale === 'id';
  const L = (idText: string, enText: string) => (isId ? idText : enText);
  const categoryLabel = (category: string) => (isId ? CATEGORY_ID[category] ?? category : category);
  const accessLabel = (access?: ConnectorEntry['access']) => {
    if (access === 'read') return L('Baca saja', 'Read only');
    if (access === 'read-write') return L('Baca & tulis', 'Read & write');
    return L('Sesuai izin akun', 'Account permissions');
  };
  const accessIcon = (access?: ConnectorEntry['access']) => (access === 'read' ? 'eye' : access === 'read-write' ? 'edit' : 'user');

  const [tab, setTab] = useState<'ready' | 'directory'>('ready');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [sheet, setSheet] = useState<SheetState>(null);
  const [form, setForm] = useState({ name: '', url: '', token: '', auth: 'bearer' as SavedServer['auth'] });
  const [formCatalogId, setFormCatalogId] = useState<string | undefined>(undefined);
  const [busy, setBusy] = useState('');
  const [connectTarget, setConnectTarget] = useState('');
  const [notice, setNotice] = useState<Notice | null>(null);
  const [confirmRemove, setConfirmRemove] = useState('');

  const selected = selectedId ? getConnector(selectedId) : undefined;

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const params = new URLSearchParams(window.location.search);
      if (params.get('connected') === '1') {
        setNotice({ text: L('Akun sudah diotorisasi. Konektor dan alatnya siap dipakai.', 'The account was authorized. The connector and its tools are ready.'), tone: 'ok' });
      }
      const oauth = params.get('oauth');
      if (oauth) {
        const unsupported = oauth === 'unsupported';
        setNotice({
          text: unsupported
            ? L('Layanan ini tidak menyediakan OAuth otomatis. Gunakan token manual atau endpoint sendiri.', 'This service does not advertise automatic OAuth. Use a manual token or your own endpoint.')
            : oauth === 'denied'
              ? L('Otorisasi dibatalkan oleh provider.', 'Authorization was cancelled by the provider.')
              : oauth === 'rate-limited'
                ? L('Terlalu banyak percobaan otorisasi. Coba lagi nanti.', 'Too many authorization attempts. Try again later.')
                : L('Otorisasi belum selesai. Periksa pengaturan provider atau gunakan token manual.', 'Authorization could not be completed. Check the provider setup or use a manual token.'),
          tone: unsupported || oauth === 'denied' ? 'error' : 'error',
        });
        if (unsupported) {
          setTab('ready');
        }
      }
      if (params.has('connected') || params.has('oauth')) window.history.replaceState({}, '', window.location.pathname);
    }, 0);
    return () => window.clearTimeout(timer);
    // Query parameters are read once on mount; locale changes only affect the wording.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 7000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    if (!sheet) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !busy) setSheet(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [sheet, busy]);

  const readyItems = READY_ITEMS;
  const directoryItems = DIRECTORY_ITEMS;
  const directoryCategories = DIRECTORY_CATEGORIES;
  const needle = query.trim().toLowerCase();
  const matchesQuery = (item: ConnectorEntry) => !needle
    || item.name.toLowerCase().includes(needle)
    || item.description.toLowerCase().includes(needle)
    || item.category.toLowerCase().includes(needle)
    || categoryLabel(item.category).toLowerCase().includes(needle);
  const filteredReady = readyItems.filter(matchesQuery);
  const filteredDirectory = directoryItems.filter((item) => (category === 'All' || item.category === category) && matchesQuery(item));

  const linked = (id: string) => {
    const entry = getConnector(id);
    const expected = entry?.url ? normalizeUrl(entry.url) : '';
    return servers.filter((server) => server.catalogId === id || (expected && normalizeUrl(server.url) === expected));
  };

  const beginOAuth = (item: ConnectorEntry) => {
    const url = '/api/mcp/oauth/start?url=' + encodeURIComponent(item.url ?? '') + '&catalogId=' + encodeURIComponent(item.id);
    // OAuth must leave the SPA so the provider's redirect and callback can complete in the browser.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign(url);
  };

  const openPresetSheet = (item: ConnectorEntry) => {
    setForm({ name: item.name, url: item.url ?? '', token: '', auth: item.auth });
    setFormCatalogId(item.id);
    setSheet({ item });
    setNotice(null);
  };

  const openCustomSheet = (item?: ConnectorEntry) => {
    setForm({ name: item?.name ?? '', url: '', token: '', auth: 'bearer' });
    setFormCatalogId(undefined);
    setSheet({ custom: true, ...(item ? { item } : {}) });
    setNotice(null);
  };

  const startConnect = (item: ConnectorEntry) => {
    if (busy) return;
    if (item.status !== 'ready') {
      openCustomSheet(item);
      return;
    }
    if (item.oauth) {
      beginOAuth(item);
      return;
    }
    if (item.auth === 'none') {
      if (linked(item.id).length > 0) {
        setNotice({ text: L('Konektor ini sudah terhubung ke akunmu. Kelola koneksi yang ada di daftar bawah.', 'This connector is already linked to your account. Manage the existing connection in the list below.'), tone: 'ok' });
        return;
      }
      void connect({ name: item.name, url: item.url ?? '', token: '', auth: 'none' }, item.id);
      return;
    }
    openPresetSheet(item);
  };

  const connect = async (override?: typeof form, catalogId?: string) => {
    const current = override ?? form;
    const targetCatalog = catalogId ?? formCatalogId;
    const targetEntry = targetCatalog ? getConnector(targetCatalog) : undefined;
    if (targetEntry?.auth === 'none' && linked(targetEntry.id).length > 0) {
      setSheet(null);
      setNotice({ text: L('Konektor ini sudah terhubung ke akunmu.', 'This connector is already linked to your account.'), tone: 'ok' });
      return;
    }
    if (!current.url.trim()) {
      setNotice({ text: L('URL server MCP belum diisi.', 'The MCP server URL is missing.'), tone: 'error' });
      return;
    }
    if (current.auth !== 'none' && !current.token.trim()) {
      setNotice({ text: L('Token atau API key belum diisi.', 'The token or API key is missing.'), tone: 'error' });
      return;
    }
    setBusy('connect');
    setConnectTarget(targetCatalog ?? current.url.trim());
    setNotice(null);
    try {
      const response = await fetch('/api/mcp', {
        method: 'POST', credentials: 'same-origin', cache: 'no-store',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: current.name.trim() || targetCatalog || 'MCP server',
          url: current.url.trim(), token: current.token.trim(), auth: current.auth,
          ...(targetCatalog ? { catalogId: targetCatalog } : {}),
        }),
      });
      if (response.status === 401) throw new Error(L('Masuk ke Neftis dulu sebelum menghubungkan layanan.', 'Sign in to Neftis before connecting a service.'));
      const result = await response.json().catch(() => ({})) as { ok?: boolean; error?: string; connection?: SavedServer };
      if (!response.ok || !result.ok) throw new Error(result.error || L('Koneksi gagal.', 'Connection failed.'));
      const server = result.connection;
      if (!server) throw new Error(L('Server tidak mengembalikan data koneksi.', 'The server did not return a saved connection.'));
      setServers((currentServers) => [...currentServers, server]);
      setForm({ name: '', url: '', token: '', auth: 'bearer' });
      setFormCatalogId(undefined);
      setSheet(null);
      setNotice({
        text: server.tools.length
          ? L(`${server.tools.length} alat ditemukan dan koneksi tersimpan.`, `${server.tools.length} tools discovered and connected.`)
          : L('Koneksi tersimpan. Server belum mengembalikan alat.', 'Connection saved. The server did not return any tools yet.'),
        tone: 'ok',
      });
    } catch (error) {
      setNotice({ text: error instanceof Error ? error.message : L('Koneksi gagal.', 'Connection failed.'), tone: 'error' });
    } finally {
      setBusy('');
      setConnectTarget('');
    }
  };

  const refresh = async (server: SavedServer) => {
    if (busy) return;
    setBusy(server.id);
    setNotice(null);
    try {
      const response = await fetch('/api/mcp/' + encodeURIComponent(server.id) + '/refresh', {
        method: 'POST', credentials: 'same-origin', cache: 'no-store',
      });
      if (response.status === 401) throw new Error(L('Masuk ke Neftis dulu sebelum memperbarui koneksi.', 'Sign in to Neftis before refreshing a connection.'));
      const result = await response.json().catch(() => ({})) as { ok?: boolean; error?: string; connection?: SavedServer };
      if (!response.ok || !result.ok) throw new Error(result.error || L('Gagal membaca ulang alat.', 'Tool discovery failed.'));
      if (!result.connection) throw new Error(L('Server tidak mengembalikan data koneksi.', 'The server did not return refreshed connection data.'));
      setServers((current) => current.map((entry) => entry.id === server.id ? result.connection! : entry));
      setNotice({ text: L('Daftar alat sudah diperbarui.', 'Tool discovery refreshed.'), tone: 'ok' });
    } catch (error) {
      setNotice({ text: error instanceof Error ? error.message : L('Gagal memperbarui alat.', 'Refresh failed.'), tone: 'error' });
    } finally {
      setBusy('');
    }
  };

  const toggleEnabled = async (server: SavedServer) => {
    if (busy) return;
    setBusy('toggle:' + server.id);
    try {
      const response = await fetch('/api/mcp/' + encodeURIComponent(server.id), {
        method: 'PATCH', credentials: 'same-origin', cache: 'no-store',
        headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ enabled: !server.on }),
      });
      if (!response.ok) {
        setNotice({ text: L('Status koneksi tidak dapat diubah.', 'Could not update connection status.'), tone: 'error' });
        return;
      }
      const data = await response.json() as { connection?: SavedServer };
      if (data.connection) setServers((current) => current.map((entry) => entry.id === server.id ? data.connection! : entry));
    } catch {
      setNotice({ text: L('Status koneksi tidak dapat diubah.', 'Could not update connection status.'), tone: 'error' });
    } finally {
      setBusy('');
    }
  };

  const remove = async (id: string) => {
    if (busy) return;
    setBusy('remove:' + id);
    try {
      const response = await fetch('/api/mcp/' + encodeURIComponent(id), { method: 'DELETE', credentials: 'same-origin', cache: 'no-store' });
      if (!response.ok) {
        setNotice({ text: L('Konektor tidak dapat diputus.', 'Could not disconnect this connector.'), tone: 'error' });
        return;
      }
      setServers((current) => current.filter((server) => server.id !== id));
      setConfirmRemove('');
      setNotice({ text: L('Koneksi sudah diputus.', 'Connector disconnected.'), tone: 'ok' });
    } catch {
      setNotice({ text: L('Konektor tidak dapat diputus.', 'Could not disconnect this connector.'), tone: 'error' });
    } finally {
      setBusy('');
    }
  };

  const toggleTool = async (serverId: string, toolName: string) => {
    if (busy) return;
    setBusy('tool:' + serverId + ':' + toolName);
    try {
      const server = servers.find((item) => item.id === serverId);
      if (!server) return;
      const enabledTools = server.tools
        .filter((tool) => (tool.name !== toolName ? tool.enabled !== false : tool.enabled === false))
        .map((tool) => tool.name);
      const response = await fetch('/api/mcp/' + encodeURIComponent(serverId), {
        method: 'PATCH', credentials: 'same-origin', cache: 'no-store',
        headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ enabledTools }),
      });
      if (!response.ok) {
        setNotice({ text: L('Status alat tidak dapat diubah.', 'Could not update enabled tools.'), tone: 'error' });
        return;
      }
      const data = await response.json() as { connection?: SavedServer };
      if (data.connection) setServers((current) => current.map((item) => item.id === serverId ? data.connection! : item));
    } catch {
      setNotice({ text: L('Status alat tidak dapat diubah.', 'Could not update enabled tools.'), tone: 'error' });
    } finally {
      setBusy('');
    }
  };

  const primaryLabel = (item: ConnectorEntry) => {
    if (item.oauth) return L('Hubungkan dengan ' + item.name, 'Connect with ' + item.name);
    if (item.auth === 'none') return L('Hubungkan sekarang', 'Connect now');
    return L('Masukkan token', 'Enter token');
  };

  const primaryIcon = (item: ConnectorEntry) => (item.oauth ? 'external-link' : item.auth === 'none' ? 'plug' : 'key');

  const renderServer = (server: SavedServer) => {
    const catalogEntry = server.catalogId ? getConnector(server.catalogId) : undefined;
    const enabledTools = server.tools.filter((tool) => tool.enabled !== false).length;
    const removing = confirmRemove === server.id;
    return (
      <article className='ch-server' key={server.id}>
        <div className='ch-server-head'>
          <span className='ch-server-mark'><Icon name={catalogEntry?.id === 'cognee' ? 'brain' : 'plug'} className='size-4' /></span>
          <div className='ch-server-copy'>
            <strong>{server.name}</strong>
            <small>{host(server.url)} · {server.tools.length} {L('alat', 'tools')} · {enabledTools} {L('aktif', 'enabled')}</small>
          </div>
          <span className={'ch-status' + (server.on ? ' ready' : '')}>
            {server.on ? L('Aktif', 'Enabled') : L('Dijeda', 'Paused')}
          </span>
        </div>
        <div className='ch-server-actions'>
          <button type='button' className='ch-btn' disabled={Boolean(busy)} onClick={() => void toggleEnabled(server)}>
            {busy === 'toggle:' + server.id ? L('Menyimpan…', 'Saving…') : server.on ? L('Jeda', 'Pause') : L('Aktifkan', 'Enable')}
          </button>
          <button type='button' className='ch-btn' disabled={Boolean(busy)} onClick={() => void refresh(server)}>
            {busy === server.id ? <><Spinner className='size-4' />{L('Memperbarui…', 'Refreshing…')}</> : L('Perbarui alat', 'Refresh tools')}
          </button>
          {removing ? (
            <>
              <button type='button' className='ch-btn is-danger' disabled={Boolean(busy)} onClick={() => void remove(server.id)}>
                {busy === 'remove:' + server.id ? L('Memutus…', 'Disconnecting…') : L('Yakin putuskan?', 'Confirm disconnect')}
              </button>
              <button type='button' className='ch-btn' disabled={Boolean(busy)} onClick={() => setConfirmRemove('')}>
                {L('Batal', 'Cancel')}
              </button>
            </>
          ) : (
            <button type='button' className='ch-btn is-danger' disabled={Boolean(busy)} onClick={() => setConfirmRemove(server.id)}>
              {L('Putuskan', 'Disconnect')}
            </button>
          )}
        </div>
        {server.tools.length > 0 ? (
          <details className='ch-tools-details'>
            <summary>{L(`Kelola ${server.tools.length} alat`, `Manage ${server.tools.length} tools`)}</summary>
            <div className='ch-tool-list'>
              {server.tools.map((tool) => (
                <div className='ch-tool' key={tool.name}>
                  <div>
                    <strong>{tool.name}</strong>
                    <small>{tool.description || L('Tidak ada deskripsi dari server.', 'No description supplied by the server.')}</small>
                  </div>
                  <button
                    type='button'
                    className={'ch-tool-toggle' + (tool.enabled === false ? '' : ' is-on')}
                    disabled={Boolean(busy)}
                    aria-pressed={tool.enabled !== false}
                    onClick={() => void toggleTool(server.id, tool.name)}
                  >
                    {busy === 'tool:' + server.id + ':' + tool.name
                      ? L('Menyimpan…', 'Saving…')
                      : tool.enabled === false ? L('Nonaktif', 'Disabled') : L('Aktif', 'Enabled')}
                  </button>
                </div>
              ))}
            </div>
          </details>
        ) : (
          <p className='ch-server-empty'>{L('Server belum mengembalikan alat. Coba perbarui alat.', 'The server did not return any tools yet. Try refreshing tools.')}</p>
        )}
      </article>
    );
  };

  const selectedServers = selected ? linked(selected.id) : [];
  const selectedLinked = selectedServers.length;
  const keylessConnected = selected?.auth === 'none' && !selected.oauth && selectedLinked > 0;
  const onTabKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const next = event.key === 'Home' ? 'ready' : event.key === 'End' ? 'directory' : tab === 'ready' ? 'directory' : 'ready';
    setTab(next);
    requestAnimationFrame(() => document.querySelector<HTMLButtonElement>(`.ch-tabs [role="tab"][data-tab="${next}"]`)?.focus());
  };
  const detailConnectLabel = selected
    ? (selectedLinked > 0
      ? (selected.oauth ? L('Hubungkan akun lain', 'Connect another account') : L('Tambah token lain', 'Add another token'))
      : primaryLabel(selected))
    : '';
  const formItem = sheet?.item;
  const connecting = busy === 'connect';

  const renderSavedServers = (list: SavedServer[], empty: ReactNode) => {
    if (loading && servers.length === 0) {
      return (
        <div className='ch-server-skeleton-list' aria-busy='true'>
          {[0, 1].map((index) => (
            <div className='ch-server ch-server-skeleton' key={'server-skeleton-' + index}>
              <div className='ch-server-head'>
                <SkeletonBlock className='ch-skel-mark' />
                <div className='ch-server-copy'>
                  <SkeletonBlock className='ch-skel-title' />
                  <SkeletonBlock className='ch-skel-line' />
                </div>
                <SkeletonBlock className='ch-skel-pill' />
              </div>
              <SkeletonBlock className='ch-skel-actions' />
            </div>
          ))}
          <span className='sr-only' role='status'>{L('Memuat koneksi akun…', 'Loading account connections…')}</span>
        </div>
      );
    }
    if (loadError && servers.length === 0) {
      return (
        <div className='ch-empty ch-empty-error' role='status'>
          <Icon name='x' className='size-5' />
          <span>{L('Koneksi akun belum dapat dimuat. Coba lagi dari tombol di atas.', 'Account connections could not be loaded. Try again using the button above.')}</span>
        </div>
      );
    }
    if (list.length === 0) return empty;
    return list.map(renderServer);
  };

  return (
    <section className='ch-page'>
      <WorkspacePageHeader
        eyebrow={L('NEFTIS / INTEGRASI', 'NEFTIS / INTEGRATIONS')}
        title={selected ? selected.name : L('Konektor & aplikasi', 'Connectors & apps')}
        description={selected
          ? selected.description
          : L('Pilih aplikasi siap pakai, izinkan akses, lalu alatnya langsung bisa dipakai di chat. Tanpa preset resmi tetap bisa memakai endpoint sendiri.', 'Pick a ready app, grant access, and its tools become available in chat. Services without an official preset can still use your own endpoint.')}
        actions={selected ? <Link href='/connectors' className='ch-back'><Icon name='chevron-left' className='size-4' />{L('Semua konektor', 'All connectors')}</Link> : undefined}
      />

      {loadError && (
        <div className='ch-load-error' role='alert'>
          <Icon name='x' className='size-4' />
          <div>
            <strong>{L('Koneksi akun gagal dimuat', 'Account connections failed to load')}</strong>
            <span>{loadError}</span>
          </div>
          {onRetry && (
            <button type='button' className='ch-btn' disabled={loading} onClick={onRetry}>
              {loading ? <><Spinner className='size-4' />{L('Memuat…', 'Loading…')}</> : <><Icon name='refresh' className='size-4' />{L('Coba lagi', 'Retry')}</>}
            </button>
          )}
        </div>
      )}

      {selected ? (
        <div className='ch-detail-layout'>
          <div className='ch-detail-card'>
            <div className='ch-detail-brand'>
              <span className='ch-app-mark'>{monogram(selected.name)}</span>
              <div>
                <small>{categoryLabel(selected.category)}</small>
                <h2>{selected.name}</h2>
              </div>
              <span className={'ch-status' + (selected.status === 'ready' ? ' ready' : '')}>
                {selected.status === 'ready' ? L('Siap dipakai', 'Ready') : L('Belum ada preset', 'No preset yet')}
              </span>
            </div>
            <p className='ch-detail-desc'>{selected.description}</p>
            <div className='ch-access-row'>
              <span className='ch-access' data-access={selected.access ?? 'account'}>
                <Icon name={accessIcon(selected.access)} className='size-4' />{accessLabel(selected.access)}
              </span>
              {selected.status === 'ready' && selected.auth !== 'none' && (
                <span className='ch-pill'><Icon name='lock' className='size-3.5' />{selected.oauth ? 'OAuth' : AUTH_LABEL[selected.auth]}</span>
              )}
            </div>

            {selected.status === 'ready' ? (
              <div className='ch-detail-connect'>
                <div className='ch-endpoint-box'>
                  <small>{L('Endpoint MCP resmi', 'Official MCP endpoint')}</small>
                  <code>{selected.url}</code>
                  {selected.note && <p>{selected.note}</p>}
                </div>
                <div className='ch-detail-actions'>
                  {keylessConnected ? (
                    <span className='ch-btn is-connected' role='status'><Icon name='check' className='size-4' />{L('Sudah terhubung', 'Connected')}</span>
                  ) : (
                    <button type='button' className='ch-btn is-primary' disabled={Boolean(busy) || loading} onClick={() => startConnect(selected)}>
                      {busy === 'connect'
                        ? <><Spinner className='size-4' />{L('Menghubungkan…', 'Connecting…')}</>
                        : <><Icon name={primaryIcon(selected)} className='size-4' />{detailConnectLabel}</>}
                    </button>
                  )}
                  {selected.docs && <a className='ch-btn' href={selected.docs} target='_blank' rel='noreferrer'><Icon name='book' className='size-4' />{L('Panduan', 'Setup guide')}</a>}
                  {selected.website && <a className='ch-btn' href={selected.website} target='_blank' rel='noreferrer'><Icon name='globe' className='size-4' />{L('Situs resmi', 'Website')}</a>}
                </div>
              </div>
            ) : (
              <div className='ch-unavailable'>
                <strong>{L('Endpoint sendiri diperlukan', 'Custom endpoint required')}</strong>
                {selected.id === 'cognee' ? (
                  <div className='ch-cognee-setup'>
                    <p>{L('Cognee Cloud memerlukan API key Cognee milikmu dan server MCP yang berjalan. Neftis terhubung ke server itu; Neftis tidak menghosting layanan Cognee.', 'Cognee Cloud requires your own Cognee API key and a running MCP server. Neftis connects to that server; it does not host the Cognee service.')}</p>
                    <ol>
                      <li>{L('Jalankan server Cognee MCP', 'Deploy the Cognee MCP server')} <code>--transport http --path /mcp</code></li>
                      <li>{L('Atur service URL dan API key di server Cognee.', 'Configure the service URL and API key on the Cognee host.')}</li>
                      <li>{L('Tambahkan endpoint HTTPS publik /mcp di bawah.', 'Add the public HTTPS /mcp endpoint below.')}</li>
                    </ol>
                    <p className='ch-security-note'>{L('Lindungi endpoint dengan autentikasi. Jangan menaruh API key di URL atau membuka server MCP tanpa autentikasi.', 'Keep the endpoint behind authentication. Never place the API key in the URL or expose an unauthenticated MCP server.')}</p>
                  </div>
                ) : (
                  <p>{L('Layanan ini ada di direktori, tetapi Neftis belum memiliki endpoint MCP resmi dan preset autentikasi yang terverifikasi untuknya. Cek dokumentasi resmi provider sebelum menambahkan URL server.', 'This service is listed for discovery, but Neftis does not have a verified official MCP endpoint and authentication preset for it yet. Check the provider’s official documentation before adding a server URL.')}</p>
                )}
                <div className='ch-detail-actions'>
                  <button type='button' className='ch-btn is-primary' onClick={() => openCustomSheet(selected)}>
                    <Icon name='plus' className='size-4' />{L('Tambahkan endpoint sendiri', 'Add a custom endpoint')}
                  </button>
                  {selected.docs && <a className='ch-btn' href={selected.docs} target='_blank' rel='noreferrer'><Icon name='book' className='size-4' />{L('Dokumentasi', 'Documentation')}</a>}
                  {selected.website && <a className='ch-btn' href={selected.website} target='_blank' rel='noreferrer'><Icon name='globe' className='size-4' />{L('Situs resmi', 'Website')}</a>}
                </div>
              </div>
            )}
          </div>

          <div className='ch-connected-section'>
            <div className='ch-section-head'>
              <div>
                <small>{L('KONEKSI AKUN', 'ACCOUNT CONNECTIONS')}</small>
                <h3>{L('Koneksi aktif', 'Connected instances')}</h3>
              </div>
              <span>{loadError && selectedServers.length === 0 ? L('Tidak diketahui', 'Unavailable') : `${selectedServers.length} ${L('tersimpan', 'saved')}`}</span>
            </div>
            {renderSavedServers(
              selectedServers,
              <div className='ch-empty'>{L('Belum ada koneksi aktif untuk ', 'No account connection exists for ')}{selected.name}{L(' saat ini.', ' yet.')}</div>,
            )}
          </div>
        </div>
      ) : (
        <>
          <div className='ch-hero-row'>
            <div className='ch-tabs' role='tablist' aria-label={L('Kategori konektor', 'Connector sections')}>
              <button type='button' role='tab' data-tab='ready' tabIndex={tab === 'ready' ? 0 : -1} aria-selected={tab === 'ready'} className={'ch-tab' + (tab === 'ready' ? ' is-active' : '')} onClick={() => setTab('ready')} onKeyDown={onTabKeyDown}>
                <Icon name='spark' className='size-4' />
                {L('Siap dipakai', 'Ready to use')}
                <b>{readyItems.length}</b>
              </button>
              <button type='button' role='tab' data-tab='directory' tabIndex={tab === 'directory' ? 0 : -1} aria-selected={tab === 'directory'} className={'ch-tab' + (tab === 'directory' ? ' is-active' : '')} onClick={() => setTab('directory')} onKeyDown={onTabKeyDown}>
                <Icon name='compass' className='size-4' />
                {L('Direktori layanan', 'Service directory')}
                <b>{directoryItems.length}</b>
              </button>
            </div>
            <div className={'ch-connected-summary' + (loading && servers.length === 0 ? ' is-loading' : loadError && servers.length === 0 ? ' is-error' : '')}>
              <span className='ch-connected-dot' aria-hidden='true' />
              {loading && servers.length === 0
                ? L('Memuat koneksi…', 'Loading connections…')
                : loadError && servers.length === 0
                  ? L('Koneksi gagal dimuat', 'Connections failed to load')
                  : servers.length > 0
                    ? L(`${servers.length} koneksi aktif · ${servers.reduce((total, server) => total + server.tools.length, 0)} alat`, `${servers.length} connected · ${servers.reduce((total, server) => total + server.tools.length, 0)} tools`)
                    : L('Belum ada koneksi', 'Nothing connected yet')}
            </div>
          </div>

          <div className='ch-toolbar'>
            <div className='ch-search'>
              <Icon name='search' className='size-4' />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={tab === 'ready' ? L('Cari aplikasi siap pakai…', 'Search ready apps…') : L('Cari layanan atau kategori…', 'Search services or categories…')}
                aria-label={L('Cari konektor', 'Search connectors')}
              />
            </div>
            {tab === 'directory' && (
              <select value={category} onChange={(event) => setCategory(event.target.value)} aria-label={L('Filter kategori', 'Filter category')}>
                {directoryCategories.map((item) => <option key={item} value={item}>{item === 'All' ? L('Semua kategori', 'All categories') : categoryLabel(item)}</option>)}
              </select>
            )}
            <button type='button' className='ch-btn ch-custom-trigger' onClick={() => openCustomSheet()}>
              <Icon name='plus' className='size-4' />{L('Endpoint sendiri', 'Custom endpoint')}
            </button>
          </div>

          <p className='ch-capability-note'>
            <Icon name='lock' className='size-3.5' />
            {L('Akses baca atau tulis mengikuti izin token atau akun yang kamu berikan. Token disimpan di koneksi akun Neftis, bukan di browser.', 'Read or write access follows the token or account permissions you grant. Credentials are stored with your Neftis account connection, not in the browser.')}
          </p>

          {tab === 'ready' ? (
            filteredReady.length === 0 ? (
              <div className='ch-empty'>{L('Tidak ada aplikasi yang cocok dengan pencarian.', 'No ready apps match your search.')}</div>
            ) : (
              <div className='ch-app-grid'>
                {filteredReady.map((item) => {
                  const count = linked(item.id).length;
                  const isConnecting = busy === 'connect' && connectTarget === item.id;
                  return (
                    <article className='ch-app-card' key={item.id}>
                      <div className='ch-app-head'>
                        <span className='ch-app-mark'>{monogram(item.name)}</span>
                        <div className='ch-app-title'>
                          <strong>{item.name}</strong>
                          <small>{categoryLabel(item.category)}</small>
                        </div>
                        {count > 0 && <span className='ch-status ready'>{count} {L('terhubung', 'connected')}</span>}
                      </div>
                      <p className='ch-app-desc'>{item.description}</p>
                      <div className='ch-app-chips'>
                        <span className='ch-access' data-access={item.access ?? 'account'}>
                          <Icon name={accessIcon(item.access)} className='size-3.5' />{accessLabel(item.access)}
                        </span>
                        <span className='ch-pill'>{item.oauth ? 'OAuth' : item.auth === 'none' ? L('Tanpa kunci', 'No key') : L('Token', 'Token')}</span>
                      </div>
                      <div className='ch-app-actions'>
                        {count > 0 ? (
                          <Link href={'/connectors/' + item.id} className='ch-btn is-connected'>
                            <Icon name='check' className='size-4' />{L('Kelola koneksi', 'Manage connection')}
                          </Link>
                        ) : (
                          <button type='button' className='ch-btn is-primary' disabled={Boolean(busy) || (loading && servers.length === 0)} onClick={() => startConnect(item)}>
                            {isConnecting ? <><Spinner className='size-4' />{L('Menghubungkan…', 'Connecting…')}</> : <><Icon name={primaryIcon(item)} className='size-4' />{primaryLabel(item)}</>}
                          </button>
                        )}
                        <Link href={'/connectors/' + item.id} className='ch-icon-link' aria-label={L('Detail ' + item.name, item.name + ' details')} title={L('Lihat detail', 'View details')}>
                          <Icon name='chevron-right' className='size-4' />
                        </Link>
                      </div>
                    </article>
                  );
                })}
              </div>
            )
          ) : (
            filteredDirectory.length === 0 ? (
              <div className='ch-empty'>{L('Tidak ada layanan yang cocok dengan filter ini.', 'No services match this filter.')}</div>
            ) : (
              <div className='ch-dir-grid'>
                {filteredDirectory.map((item) => (
                  <article className='ch-dir-card' key={item.id}>
                    <div className='ch-app-head'>
                      <span className='ch-app-mark is-muted'>{monogram(item.name)}</span>
                      <div className='ch-app-title'>
                        <strong>{item.name}</strong>
                        <small>{categoryLabel(item.category)}</small>
                      </div>
                    </div>
                    <p className='ch-app-desc'>{item.description}</p>
                    <span className='ch-dir-note'>{L('Belum ada preset resmi', 'No official preset yet')}</span>
                    <div className='ch-app-actions'>
                      <a className='ch-btn' href={item.website} target='_blank' rel='noreferrer'>
                        <Icon name='external-link' className='size-4' />{L('Buka situs', 'Open website')}
                      </a>
                      <button type='button' className='ch-btn' onClick={() => openCustomSheet(item)}>
                        <Icon name='plug' className='size-4' />{L('Endpoint sendiri', 'Custom endpoint')}
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )
          )}

          <div className='ch-connected-section ch-global-connected'>
            <div className='ch-section-head'>
              <div>
                <small>{L('RUANG KERJAMU', 'YOUR WORKSPACE')}</small>
                <h3>{L('Koneksi aktif', 'Connected instances')}</h3>
              </div>
              <span>{loadError && servers.length === 0 ? L('Tidak diketahui', 'Unavailable') : `${servers.length} ${L('tersimpan di akun', 'saved to your account')}`}</span>
            </div>
            {renderSavedServers(
              servers,
              <div className='ch-empty'>
                <Icon name='plug' className='size-5' />
                <span>{L('Belum ada server MCP yang terhubung. Pilih aplikasi di atas untuk mulai.', 'No connected MCP servers yet. Pick an app above to get started.')}</span>
              </div>,
            )}
          </div>
        </>
      )}

      {sheet && (
        <div className='ch-sheet-backdrop' onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) setSheet(null); }}>
          <section className='ch-sheet' role='dialog' aria-modal='true' aria-labelledby='ch-sheet-title'>
            <div className='ch-sheet-head'>
              <div>
                <small>{sheet.custom ? L('ENDPOINT MCP', 'MCP ENDPOINT') : L('HUBUNGKAN APLIKASI', 'CONNECT APP')}</small>
                <h3 id='ch-sheet-title'>{sheet.custom ? L('Endpoint MCP sendiri', 'Your own MCP endpoint') : L('Hubungkan ' + (formItem?.name ?? ''), 'Connect ' + (formItem?.name ?? ''))}</h3>
              </div>
              <button type='button' className='ch-sheet-close' aria-label={L('Tutup', 'Close')} disabled={connecting} onClick={() => setSheet(null)}>
                <Icon name='x' className='size-4' />
              </button>
            </div>

            {!sheet.custom && formItem?.url ? (
              <div className='ch-sheet-preset'>
                <div className='ch-sheet-app'>
                  <span className='ch-app-mark'>{monogram(formItem.name)}</span>
                  <div>
                    <strong>{formItem.name}</strong>
                    <small>{formItem.description}</small>
                  </div>
                </div>
                <div className='ch-endpoint-box'>
                  <small>{L('Endpoint', 'Endpoint')}</small>
                  <code>{formItem.url}</code>
                </div>
                {formItem.note && <p className='ch-sheet-note'>{formItem.note}</p>}
              </div>
            ) : null}

            <form
              className='ch-form'
              onSubmit={(event: FormEvent) => {
                event.preventDefault();
                void connect(sheet.custom ? undefined : { name: formItem?.name ?? form.name, url: formItem?.url ?? form.url, token: form.token, auth: formItem?.auth ?? form.auth }, sheet.custom ? undefined : formItem?.id);
              }}
            >
              {sheet.custom && (
                <>
                  <label>
                    {L('Nama koneksi', 'Connection name')}
                    <input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder='MCP server' />
                  </label>
                  <label>
                    {L('URL server MCP', 'MCP server URL')}
                    <input type='url' required value={form.url} onChange={(event) => setForm({ ...form, url: event.target.value })} placeholder='https://service.example.com/mcp' autoComplete='off' inputMode='url' />
                  </label>
                  <label>
                    {L('Autentikasi', 'Authentication')}
                    <select value={form.auth} onChange={(event) => setForm({ ...form, auth: event.target.value as SavedServer['auth'] })}>
                      <option value='bearer'>Authorization: Bearer</option>
                      <option value='x-api-key'>X-API-Key</option>
                      <option value='x-goog-api-key'>X-Goog-Api-Key</option>
                      <option value='none'>{L('Tanpa autentikasi', 'No authentication')}</option>
                    </select>
                  </label>
                </>
              )}

              {(sheet.custom ? form.auth !== 'none' : formItem?.auth !== 'none') && (
                <label>
                  {sheet.custom ? L('Token atau API key', 'Token or API key') : (formItem?.credential || L('Token atau API key', 'Token or API key'))}
                  <input
                    type='password'
                    autoComplete='off'
                    autoFocus
                    value={form.token}
                    onChange={(event) => setForm({ ...form, token: event.target.value })}
                    placeholder={L('Tempel token atau API key', 'Paste token or API key')}
                  />
                </label>
              )}

              <div className='ch-form-links'>
                {formItem?.docs && <a href={formItem.docs} target='_blank' rel='noreferrer'>{L('Cara mendapatkan kredensial', 'How to get the credential')} <Icon name='external-link' className='size-3.5' /></a>}
                {!sheet.custom && formItem?.docs && <span className='ch-form-hint'>{L('Panduan membuka situs resmi di tab baru.', 'Guide opens the official site in a new tab.')}</span>}
              </div>

              <div className='ch-sheet-actions'>
                <button type='button' className='ch-btn' disabled={connecting} onClick={() => setSheet(null)}>{L('Batal', 'Cancel')}</button>
                <button type='submit' className='ch-btn is-primary' disabled={connecting || (sheet.custom ? !form.url.trim() : false) || ((sheet.custom ? form.auth !== 'none' : formItem?.auth !== 'none') && !form.token.trim())}>
                  {connecting ? <><Spinner className='size-4' />{L('Menghubungkan…', 'Connecting…')}</> : <><Icon name='plug' className='size-4' />{L('Hubungkan & temukan alat', 'Connect & discover tools')}</>}
                </button>
              </div>
              <p className='ch-sheet-foot'>{L('Neftis akan membaca daftar alat dari server. Kamu bisa menjeda atau memutus koneksi kapan saja.', 'Neftis reads the tool list from the server. You can pause or disconnect this connection at any time.')}</p>
            </form>
          </section>
        </div>
      )}

      {notice && (
        <div className={'ch-notice' + (notice.tone === 'error' ? ' is-error' : ' is-ok')} role='status' aria-live='polite'>
          <Icon name={notice.tone === 'error' ? 'x' : 'check'} className='size-4' />
          <span>{notice.text}</span>
          <button type='button' aria-label={L('Tutup', 'Close')} onClick={() => setNotice(null)}><Icon name='x' className='size-3.5' /></button>
        </div>
      )}
    </section>
  );
}
