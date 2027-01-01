'use client';

import { useState, useSyncExternalStore, type Dispatch, type SetStateAction } from 'react';
import Link from 'next/link';
import { hostKind, hostOf, withApiFormat, type ApiFormat } from '@/lib/ai/meta';
import { saveProviderOrder } from '@/lib/ai/provider-order';
import { SkeletonBlock } from '@/components/workspace/WorkspaceLoading';
import { Icon, Spinner } from '../icons';
import { IconBtn, Panel, Switch, field, ghost, primary } from '../ui';
import type { T } from '../i18n';
import type { Conn, Prefs } from '../types';
import { FreeProviderChips } from '../FreeProviderChips';
import { useLocale } from '@/components/i18n/LocaleProvider';
import { CAPABILITY_LABEL, capabilityText, confidenceText, modelCapabilities, type CapabilityKey } from '../model-capabilities';
import { getLegacyConnectionCount, post, subscribeLegacyConnections, type LegacyAiConnection, type VerifyRes } from './shared';

export function ModelsPanel({ t, conns, setConns, prefs, setPrefs, toast, loadError, loading = false, onRetry }: {
  t: T; conns: Conn[]; setConns: Dispatch<SetStateAction<Conn[]>>; prefs: Prefs; setPrefs: (p: Prefs) => void; toast: (s: string) => void; loadError?: string; loading?: boolean; onRetry?: () => void;
}) {
  const { locale } = useLocale();
  const langId = locale === 'id';
  const L = (idText: string, enText: string) => (langId ? idText : enText);
  const [form, setForm] = useState<{ base: string; key: string; model: string; format: ApiFormat }>({ base: '', key: '', model: '', format: 'auto' });
  const [manualModels, setManualModels] = useState<Record<string, string>>({});
  const [labelDrafts, setLabelDrafts] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState('');
  const [pendingIds, setPendingIds] = useState<Set<string>>(() => new Set());
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [authRequired, setAuthRequired] = useState(false);
  const [showKey, setShowKey] = useState(false);
  const legacyCount = useSyncExternalStore(subscribeLegacyConnections, getLegacyConnectionCount, () => 0);
  const [legacyBusy, setLegacyBusy] = useState(false);

  const markPending = (id: string, on: boolean) => {
    setPendingIds((prev) => {
      const next = new Set(prev);
      if (on) next.add(id); else next.delete(id);
      return next;
    });
  };

  const recoverLegacy = async () => {
    if (legacyBusy || !legacyCount) return;
    setLegacyBusy(true);
    try {
      const raw = localStorage.getItem('nf-conns');
      const saved = raw ? JSON.parse(raw) as LegacyAiConnection[] : [];
      if (!Array.isArray(saved) || saved.length > 8 || saved.some((item) => typeof item?.baseUrl !== 'string' || typeof item?.key !== 'string' || item.key.length < 8)) {
        throw new Error(L('Format API key lama tidak lengkap. Data browser tetap dipertahankan.', 'The old API key data is incomplete. Browser data has been kept.'));
      }
      let completed: string[] = [];
      try {
        const progress: unknown = JSON.parse(localStorage.getItem('nf-conns-migration-v1') || '[]');
        completed = Array.isArray(progress) ? progress.filter((value): value is string => typeof value === 'string') : [];
      } catch { completed = []; }
      const imported: Conn[] = [];
      for (let index = 0; index < saved.length; index += 1) {
        const item = saved[index];
        const legacyId = typeof item.id === 'string' ? item.id : 'legacy-' + index;
        if (completed.includes(legacyId)) continue;
        const result = await post<VerifyRes>('/api/verify', {
          baseUrl: item.baseUrl,
          key: item.key,
          model: typeof item.model === 'string' ? item.model : '',
        });
        if (result._status === 401) { setAuthRequired(true); throw new Error(L('Masuk kembali untuk memindahkan API key ke akunmu.', 'Sign in again to move the API key to your account.')); }
        if (!result.ok || !result.connection) throw new Error(result.error || L('Satu API key gagal diverifikasi. Data lama tetap disimpan.', 'One API key could not be verified. The old data has been kept.'));
        imported.push(result.connection);
        completed = [...completed, legacyId];
        localStorage.setItem('nf-conns-migration-v1', JSON.stringify(completed));
      }
      const latest = await fetch('/api/verify', { credentials: 'same-origin', cache: 'no-store' });
      if (!latest.ok) throw new Error(L('API key sudah dipindahkan sebagian, tetapi daftar akun belum dapat dimuat. Data browser tetap disimpan.', 'Some API keys were moved, but the account list could not be loaded. Browser data has been kept.'));
      const accountData = await latest.json() as { connections?: Conn[] };
      if (Array.isArray(accountData.connections)) setConns(accountData.connections);
      else setConns((current) => [...current, ...imported]);
      localStorage.removeItem('nf-conns');
      localStorage.removeItem('nf-conns-migration-v1');
      window.dispatchEvent(new StorageEvent('storage', { key: 'nf-conns' }));
      toast(imported.length ? L(`${imported.length} API key berhasil dipindahkan ke akun.`, `${imported.length} API keys were moved to your account.`) : L('API key lama sudah pernah dipindahkan.', 'Legacy API keys were already moved.'));
    } catch (error) {
      toast(error instanceof Error ? error.message : L('Pemindahan API key gagal. Data browser tetap disimpan.', 'Moving API keys failed. Browser data has been kept.'));
      try {
        window.dispatchEvent(new StorageEvent('storage', { key: 'nf-conns' }));
      } catch { /* The original browser record remains available for another attempt. */ }
    } finally { setLegacyBusy(false); }
  };

  const patch = (id: string, p: Partial<Conn>) => setConns((prev) => prev.map((c) => (c.id === id ? { ...c, ...p } : c)));

  const persist = async (id: string, value: { label?: string; model?: string; enabled?: boolean }): Promise<boolean> => {
    if (pendingIds.has(id)) return false;
    markPending(id, true);
    try {
      const response = await fetch('/api/verify/' + encodeURIComponent(id), { method: 'PATCH', credentials: 'same-origin', cache: 'no-store', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(value) });
      if (!response.ok) {
        const detail = await response.json().catch(() => null) as { error?: string } | null;
        toast(detail?.error || L('Gagal menyimpan koneksi AI.', 'Could not save the AI connection.'));
        return false;
      }
      const data = await response.json() as { connection: Conn };
      setConns((prev) => prev.map((item) => item.id === id ? data.connection : item));
      return true;
    } catch {
      toast(L('Gagal menyimpan koneksi AI.', 'Could not save the AI connection.'));
      return false;
    } finally {
      markPending(id, false);
    }
  };

  const remove = async (id: string) => {
    if (pendingIds.has(id)) return;
    markPending(id, true);
    try {
      const response = await fetch('/api/verify/' + encodeURIComponent(id), { method: 'DELETE', credentials: 'same-origin', cache: 'no-store' });
      if (!response.ok) {
        const detail = await response.json().catch(() => null) as { error?: string } | null;
        toast(detail?.error || L('Gagal menghapus koneksi AI.', 'Could not delete the AI connection.'));
        return;
      }
      const next = conns.filter((item) => item.id !== id);
      setConns(next);
      saveProviderOrder(next.map((item) => item.id));
      setConfirmDeleteId(null);
    } catch {
      toast(L('Gagal menghapus koneksi AI.', 'Could not delete the AI connection.'));
    } finally {
      markPending(id, false);
    }
  };

  const move = (index: number, delta: number) => {
    const target = index + delta;
    if (target < 0 || target >= conns.length) return;
    const next = [...conns];
    [next[index], next[target]] = [next[target], next[index]];
    setConns(next);
    saveProviderOrder(next.map((item) => item.id));
    toast(L('Urutan prioritas disimpan di browser ini.', 'Priority order saved in this browser.'));
  };

  const isLocalBase = (raw: string) => {
    try {
      const url = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(raw.trim()) ? raw.trim() : 'https://' + raw.trim());
      const host = url.hostname.replace(/^\[|\]$/g, '').toLowerCase();
      return host === 'localhost' || host === '::1' || host.startsWith('127.');
    } catch { return false; }
  };
  const localBase = isLocalBase(form.base);

  const add = async () => {
    if (!form.key.trim() && !localBase) return;
    setBusy('add');
    try {
      let baseUrl = '';
      try { baseUrl = form.base.trim() ? withApiFormat(form.base, form.format) : ''; }
      catch (error) { toast(error instanceof Error ? error.message : t('mBad')); return; }
      const d = await post<VerifyRes>('/api/verify', { baseUrl, key: form.key.trim() || (localBase ? 'local-no-key' : ''), model: form.model.trim() });
      if (d._status === 401) { setAuthRequired(true); return; }
      if (!d.ok || !d.connection) { toast(d.error || t('mBad')); return; }
      const next = [...conns, d.connection];
      setConns(next);
      saveProviderOrder(next.map((item) => item.id));
      setForm({ ...form, key: '', model: '' });
      toast(t('mOk') + (d.kind ? ' · ' + d.kind : ''));
    } catch (error) {
      toast(error instanceof Error ? error.message : t('mBad'));
    } finally {
      setBusy('');
    }
  };

  const retest = async (c: Conn) => {
    setBusy(c.id);
    try {
      const untested = c.models.filter((m) => m.ok === null).map((m) => m.id);
      const ids = (untested.length ? untested : c.models.map((m) => m.id)).slice(0, 4);
      const d = await post<VerifyRes>('/api/verify', { id: c.id, test: ids });
      if (d._status === 401) { setAuthRequired(true); return; }
      if (!d.ok || !d.connection) { patch(c.id, { state: 'bad', note: d.error ?? '' }); toast(d.error || t('mBad')); return; }
      patch(c.id, { ...d.connection, skipUntil: 0 });
    } catch (error) {
      toast(error instanceof Error ? error.message : t('mBad'));
    } finally {
      setBusy('');
    }
  };

  const testManualModel = async (connection: Conn) => {
    const model = (manualModels[connection.id] ?? '').trim();
    if (!model || busy) return;
    setBusy(connection.id + ':manual');
    try {
      const result = await post<VerifyRes>('/api/verify', { id: connection.id, test: [model] });
      if (result._status === 401) { setAuthRequired(true); return; }
      if (!result.ok || !result.connection) { toast(result.error || L('Model belum dapat diverifikasi.', 'Model could not be verified.')); return; }
      patch(connection.id, { ...result.connection, skipUntil: 0 });
      setManualModels((current) => ({ ...current, [connection.id]: '' }));
      const verified = result.connection.models.find((item) => item.id === model)?.ok === true;
      toast(verified ? L('Model terverifikasi dan ditambahkan ke koneksi ini.', 'Model verified and added to this connection.') : L('Model sudah dicek tetapi tidak tersedia untuk chat.', 'Model was checked but is not available for chat.'));
    } catch (error) {
      toast(error instanceof Error ? error.message : L('Verifikasi model gagal.', 'Model verification failed.'));
    } finally {
      setBusy('');
    }
  };

  const commitLabel = async (connection: Conn) => {
    const raw = labelDrafts[connection.id];
    if (raw === undefined) return;
    const next = raw.trim().replace(/\s+/g, ' ').slice(0, 80);
    if (!next) {
      setLabelDrafts((current) => { const copy = { ...current }; delete copy[connection.id]; return copy; });
      toast(L('Nama koneksi tidak boleh kosong.', 'Connection name cannot be empty.'));
      return;
    }
    if (next === connection.label) {
      setLabelDrafts((current) => { const copy = { ...current }; delete copy[connection.id]; return copy; });
      return;
    }
    const saved = await persist(connection.id, { label: next });
    if (saved) {
      setLabelDrafts((current) => { const copy = { ...current }; delete copy[connection.id]; return copy; });
    }
  };

  const skeletonCard = (index: number) => (
    <div key={'conn-skeleton-' + index} className='nf-api-connection nf-bento-panel nf-api-connection-skeleton' data-span={6} aria-hidden='true'>
      <div className='nf-api-skeleton-row'>
        <SkeletonBlock className='nf-api-skel-dot' />
        <SkeletonBlock className='nf-api-skel-name' />
        <SkeletonBlock className='nf-api-skel-switch' />
      </div>
      <SkeletonBlock className='nf-api-skel-line is-wide' />
      <SkeletonBlock className='nf-api-skel-line' />
      <div className='nf-api-skeleton-row'>
        <SkeletonBlock className='nf-api-skel-pill' />
        <SkeletonBlock className='nf-api-skel-pill is-short' />
      </div>
    </div>
  );

  return (
    <Panel title={L('API key', 'API keys')} sub={L('Kelola koneksi provider AI dan kunci API yang tersimpan di akunmu.', 'Manage AI provider connections and the API keys stored in your account.')} active='models'>
      {loadError && (
        <div className='nf-api-load-error nf-bento-panel' data-span={12} role='alert'>
          <span>{loadError}</span>
          {onRetry && (
            <button type='button' className='nf-api-retry' onClick={onRetry} disabled={loading}>
              {loading ? <Spinner className='size-3.5' /> : <Icon name='refresh' className='size-3.5' />}
              {loading ? t('mVerifying') : L('Coba lagi', 'Retry')}
            </button>
          )}
        </div>
      )}

      <section className='nf-api-hero nf-bento-panel' data-span={12}>
        <div className='nf-api-hero-mark'><Icon name='key' /></div>
        <div>
          <span className='nf-section-eyebrow'>BRING YOUR OWN KEY</span>
          <h3>{L('Hubungkan provider AI', 'Connect an AI provider')}</h3>
          <p>{L(
            'Hubungkan provider apa pun: OpenAI-compatible, Anthropic, Gemini, gateway kustom, maupun server lokal. Neftis memeriksa beberapa pola endpoint, mendeteksi format API, menemukan model, dan menguji Model ID manual. Router otomatis memilih kandidat terverifikasi terbaik dan beralih ke cadangan bila model gagal.',
            'Connect any provider: OpenAI-compatible, Anthropic, Gemini, custom gateways, or local servers. Neftis checks several endpoint patterns, detects the API format, discovers models, and tests a manual model ID. The auto router prefers verified candidates and falls back when a model fails.',
          )}</p>
        </div>
        <span className='nf-api-auto'>AUTO</span>
      </section>

      {authRequired && <div role='alert' className='nf-bento-panel rounded-2xl border border-[var(--acc3)]/35 bg-[var(--acc3)]/8 p-4' data-span={12}><div className='text-sm font-semibold text-[var(--fg)]'>{L('Masuk diperlukan', 'Sign in required')}</div><p className='mt-1 text-sm text-[var(--mute)]'>{L('Sesi akun belum terdeteksi. Masuk kembali untuk menyimpan dan memverifikasi koneksi API.', 'Your account session was not detected. Sign in again to save and verify API connections.')}</p><a href='/login?next=%2Fproviders' className={primary + ' mt-3'}>{L('Masuk ke Neftis', 'Sign in to Neftis')}</a></div>}

      {legacyCount > 0 && <section className='nf-api-recovery nf-bento-panel' data-span={12} role='status'><div><strong>{L(`${legacyCount} API key lama ditemukan di browser ini`, `${legacyCount} legacy API keys found in this browser`)}</strong><p>{L('Pindahkan ke akun Neftis agar tersimpan aman dan bisa dipakai lintas perangkat. Data browser baru dihapus setelah semua key berhasil disimpan.', 'Move them to your Neftis account so they are stored securely and available across devices. Browser data is removed only after every key is saved.')}</p></div><button type='button' className={primary} disabled={legacyBusy} onClick={() => void recoverLegacy()}>{legacyBusy ? <><Spinner className='size-4' />{L('Memindahkan…', 'Moving…')}</> : L('Pulihkan API keys', 'Recover API keys')}</button></section>}

      {conns.length > 1 && (
        <p className='nf-api-order-note' data-span={12}>
          <Icon name='list' className='size-4' />
          <span>{t('mOrder')} {L('Urutan ini disimpan di browser ini.', 'This order is saved in this browser.')}</span>
        </p>
      )}

      {loading && conns.length === 0 && (
        <>
          {skeletonCard(0)}
          {skeletonCard(1)}
          <span className='sr-only' role='status'>{L('Memuat koneksi AI…', 'Loading AI connections…')}</span>
        </>
      )}

      {loading && conns.length > 0 && (
        <div className='nf-api-refreshing' data-span={12} role='status'><Spinner className='size-3.5' />{L('Menyegarkan koneksi…', 'Refreshing connections…')}</div>
      )}

      {conns.map((c, i) => {
        const pending = pendingIds.has(c.id);
        const confirming = confirmDeleteId === c.id;
        const labelValue = labelDrafts[c.id] ?? c.label;
        return (
          <div key={c.id} className={'nf-rise nf-api-connection nf-bento-panel' + (pending ? ' is-busy' : '')} data-span={6} aria-busy={pending || undefined}>
            <div className='nf-api-connection-head'>
              <span className={'mr-1 size-2.5 shrink-0 rounded-full ' + (c.state === 'bad' || c.empty ? 'bg-[var(--acc3)]' : 'bg-[var(--acc2)]')} />
              <input
                value={labelValue}
                aria-label={t('mName')}
                maxLength={80}
                disabled={pending}
                onChange={(e) => setLabelDrafts((current) => ({ ...current, [c.id]: e.target.value }))}
                onBlur={() => void commitLabel(c)}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur(); } }}
                className='min-w-0 flex-1 bg-transparent text-sm font-medium text-[var(--fg)]'
              />
              <IconBtn label={t('mUp')} onClick={() => { if (i > 0) move(i, -1); }}><Icon name='chevron' className='size-4 rotate-180' /></IconBtn>
              <IconBtn label={t('mDown')} onClick={() => { if (i < conns.length - 1) move(i, 1); }}><Icon name='chevron' className='size-4' /></IconBtn>
              <Switch on={c.on} label={t('mEnabled')} onChange={() => { if (!pending) void persist(c.id, { enabled: !c.on }); }} />
              <IconBtn label={t('remove')} onClick={() => { if (!pending) setConfirmDeleteId(confirming ? null : c.id); }}><Icon name='trash' className='size-4' /></IconBtn>
              {pending && <Spinner className='size-3.5 shrink-0 text-[var(--mute)]' />}
            </div>

            {confirming && (
              <div className='nf-api-confirm' role='group' aria-label={L('Konfirmasi hapus koneksi', 'Confirm connection deletion')}>
                <div>
                  <strong>{L('Hapus koneksi ini?', 'Delete this connection?')}</strong>
                  <span>{L('API key terenkripsi untuk provider ini akan dihapus dari akunmu.', 'The encrypted API key for this provider will be removed from your account.')}</span>
                </div>
                <div className='nf-api-confirm-actions'>
                  <button type='button' className='nf-api-mini-btn' disabled={pending} onClick={() => setConfirmDeleteId(null)}>{L('Batal', 'Cancel')}</button>
                  <button type='button' className='nf-api-mini-btn is-danger' disabled={pending} onClick={() => void remove(c.id)}>{pending ? <Spinner className='size-3.5' /> : <Icon name='trash' className='size-3.5' />}{L('Hapus', 'Delete')}</button>
                </div>
              </div>
            )}

            <div className='nf-model-capability-summary'>
              {c.models.length > 0 && <span>{L('Chat siap', 'Chat ready')} <b>{c.models.filter((model) => (model.kind ?? 'chat') === 'chat' && model.ok === true).length}</b></span>}
              {(Object.keys(CAPABILITY_LABEL) as CapabilityKey[]).map((cap) => {
                const count = c.models.filter((model) => modelCapabilities(model).includes(cap)).length;
                return count ? <span key={cap}><Icon name={CAPABILITY_LABEL[cap].icon} className='inline size-3.5' /> {capabilityText(cap, langId)} <b>{count}</b></span> : null;
              })}
            </div>

            <details className='nf-model-catalog'>
              <summary>{L(`${c.models.length} model terdeteksi · Lihat kapabilitas`, `${c.models.length} discovered models · View capabilities`)}</summary>
              <div className='nf-model-catalog-list'>
                {c.models.slice(0, 60).map((model) => <div key={model.id}>
                  <strong>{model.id}</strong>
                  <div className='nf-model-catalog-badges'>
                    {modelCapabilities(model).map((cap) => <span key={cap} data-cap={cap}>{capabilityText(cap, langId)}</span>)}
                  </div>
                  <small>{confidenceText(model.confidence, langId)}{model.ok === true ? L(' · Chat terverifikasi', ' · Chat verified') : model.ok === false && model.note ? ' · ' + model.note : ''}</small>
                </div>)}
                {c.models.length > 60 && <small>{L(`${c.models.length - 60} model lainnya ada di Pustaka Model.`, `${c.models.length - 60} more models are in Model Library.`)}</small>}
              </div>
            </details>

            <div className='mt-2 flex min-w-0 flex-wrap items-center gap-2'>
              <input
                className={field + ' min-w-[180px] flex-1'}
                value={manualModels[c.id] ?? ''}
                onChange={(event) => setManualModels((current) => ({ ...current, [c.id]: event.target.value }))}
                onKeyDown={(event) => { if (event.key === 'Enter') void testManualModel(c); }}
                placeholder={L('Uji Model ID lain', 'Test another model ID')}
                aria-label={L('Uji Model ID lain untuk ', 'Test another model ID for ') + c.label}
                spellCheck={false}
                autoComplete='off'
                disabled={busy === c.id + ':manual'}
              />
              <button type='button' className={ghost + ' justify-center py-2!'} disabled={!manualModels[c.id]?.trim() || busy !== ''} onClick={() => void testManualModel(c)}>
                {busy === c.id + ':manual' ? <Spinner className='size-4' /> : <Icon name='check' className='size-4' />}
                {L('Verifikasi model', 'Verify model')}
              </button>
            </div>

            <p className='mt-1 truncate text-xs text-[var(--mute)]' title={c.baseUrl}>
              {hostOf(c.baseUrl)}{(() => { try { const u = new URL(c.baseUrl); return u.pathname !== '/' ? u.pathname.replace(/\/$/, '') : ''; } catch { return ''; } })()} / {hostKind(c.baseUrl) === 'anthropic' ? 'Anthropic' : hostKind(c.baseUrl) === 'gemini' ? 'Gemini' : 'OpenAI-compatible'} / {t('mModels', { n: c.models.filter((m) => m.ok === true).length })}
              {c.balance ? ' / ' + t('mBalance') + ' ' + c.balance : ''}
              {c.limits ? ' / ' + c.limits : ''}
            </p>
            {(c.empty || c.note) && <p className='mt-1 text-xs text-[var(--acc3)] [overflow-wrap:anywhere]'>{c.empty ? t('mEmpty') : c.note}</p>}

            <div className='mt-3 flex flex-wrap items-center justify-between gap-2'>
              <span className='text-xs text-[var(--mute)]'>{L(`${c.models.filter((model) => model.ok === true).length} model terverifikasi`, `${c.models.filter((model) => model.ok === true).length} verified models`)}</span>
              <div className='flex items-center gap-2'>
                <Link href='/models' className={ghost + ' py-2!'}><Icon name='network' className='size-4' />Model Library</Link>
                <button type='button' className={ghost + ' justify-center py-2!'} disabled={busy === c.id || pending} onClick={() => void retest(c)}>
                  {busy === c.id ? <Spinner className='size-4' /> : <Icon name='refresh' className='size-4' />}
                  {t('mTest')}
                </button>
              </div>
            </div>
          </div>
        );
      })}

      <div className='nf-api-add-form nf-bento-panel' data-span={6}>
        <FreeProviderChips locale={langId ? 'id' : 'en'} onPick={(preset) => setForm((f) => ({ ...f, base: preset.baseUrl, model: preset.model === 'auto' ? '' : preset.model, format: preset.format ?? 'auto' }))} />
        <div className='nf-api-form-heading'>
          <div>
            <strong>{t('mAdd')}</strong>
            <small>{L(
              'Tempel Base URL apa pun: OpenAI-compatible, Anthropic Messages, Gemini native, gateway kustom, atau server lokal. Format dideteksi otomatis; jika ragu, pilih format manual. Base URL bisa root, /v1, atau endpoint lengkap.',
              'Paste any Base URL: OpenAI-compatible, Anthropic Messages, native Gemini, custom gateway, or local server. The format is detected automatically; pick one manually if unsure. Base URL can be root, /v1, or a full endpoint.',
            )}</small>
            <small>{t('freeNote')}</small>
          </div>
        </div>
        <label className='nf-api-field'><span>Base URL <small>{L('Root, /v1, atau endpoint lengkap', 'Root, /v1, or a full endpoint')}</small></span><input className={field} value={form.base} placeholder='https://api.example.com/v1' inputMode='url' spellCheck={false} onChange={(e) => setForm({ ...form, base: e.target.value })} /></label>
        <label className='nf-api-field'><span>{L('Format API', 'API format')} <small>{L('Otomatis mendeteksi dari host, key, dan path', 'Automatically detected from host, key, and path')}</small></span><select className={field} value={form.format} onChange={(e) => setForm({ ...form, format: e.target.value as ApiFormat })}><option value='auto'>{L('Otomatis', 'Automatic')}</option><option value='openai'>OpenAI-compatible (chat/completions)</option><option value='anthropic'>Anthropic Messages</option><option value='gemini'>Gemini generateContent</option></select></label>
        <label className='nf-api-field'><span>{t('mKey')} <small>{localBase ? L('Opsional untuk server lokal tanpa auth', 'Optional for a local server without auth') : L('Wajib untuk provider cloud', 'Required for cloud providers')}</small></span><div className='nf-api-key-input'><input className={field} type={showKey ? 'text' : 'password'} value={form.key} placeholder={localBase ? L('Opsional untuk server lokal', 'Optional for a local server') : L('Tempel API key milikmu', 'Paste your own API key')} autoComplete='off' spellCheck={false} onChange={(e) => setForm({ ...form, key: e.target.value })} /><IconBtn label={showKey ? L('Sembunyikan API key', 'Hide API key') : L('Tampilkan API key', 'Show API key')} onClick={() => setShowKey(!showKey)}><Icon name={showKey ? 'eyeoff' : 'eye'} /></IconBtn></div></label>
        <label className='nf-api-field'><span>Model ID <small>{L('Opsional · isi manual jika katalog tidak tersedia', 'Optional · enter manually if the catalog is unavailable')}</small></span><input className={field} value={form.model} placeholder='provider/model-id' autoComplete='off' spellCheck={false} onChange={(e) => setForm({ ...form, model: e.target.value })} /></label>
        <div>
          <button type='button' className={primary} disabled={busy === 'add' || (!form.key.trim() && !localBase)} onClick={() => void add()}>
            {busy === 'add' ? <><Spinner className='size-4' />{t('mVerifying')}</> : <><Icon name='check' className='size-4' />{t('mVerify')}</>}
          </button>
        </div>
      </div>

      <section className='nf-api-maxout nf-bento-panel' data-span={6}>
        <div className='nf-section-eyebrow'>OUTPUT LIMIT</div>
        <label className='flex flex-col gap-1.5'>
          <span>{t('mMaxOut')}</span>
          <input className={field} inputMode='numeric' value={prefs.maxOut} placeholder={t('mMaxHint')} aria-label={t('mMaxOut')} onChange={(e) => setPrefs({ ...prefs, maxOut: e.target.value.replace(/\D/g, '') })} />
          <small>{t('mMaxHint')}</small>
        </label>
      </section>
    </Panel>
  );
}
