'use client';

import { useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { hostKind, hostOf, withApiFormat, type ApiFormat } from '@/lib/ai/meta';
import { Icon, Spinner } from '../icons';
import { IconBtn, Panel, Switch, field, ghost, primary } from '../ui';
import type { T } from '../i18n';
import type { Conn, Prefs } from '../types';
import { FreeProviderChips } from '../FreeProviderChips';
import { useLocale } from '@/components/i18n/LocaleProvider';
import { CAPABILITY_LABEL, capabilityText, confidenceText, modelCapabilities, type CapabilityKey } from '../model-capabilities';
import { getLegacyConnectionCount, post, subscribeLegacyConnections, type LegacyAiConnection, type VerifyRes } from './shared';

export function ModelsPanel({ t, conns, setConns, prefs, setPrefs, toast, loadError }: {
  t: T; conns: Conn[]; setConns: (c: Conn[]) => void; prefs: Prefs; setPrefs: (p: Prefs) => void; toast: (s: string) => void; loadError?: string;
}) {
  const { locale } = useLocale();
  const langId = locale === 'id';
  const L = (idText: string, enText: string) => (langId ? idText : enText);
  const [form, setForm] = useState<{ base: string; key: string; model: string; format: ApiFormat }>({ base: '', key: '', model: '', format: 'auto' });
  const [manualModels, setManualModels] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState('');
  const [authRequired, setAuthRequired] = useState(false);
  const [showKey, setShowKey] = useState(false);
  const legacyCount = useSyncExternalStore(subscribeLegacyConnections, getLegacyConnectionCount, () => 0);
  const [legacyBusy, setLegacyBusy] = useState(false);
  const recoverLegacy = async () => {
    if (legacyBusy || !legacyCount) return;
    setLegacyBusy(true);
    try {
      const raw = localStorage.getItem('nf-conns');
      const saved = raw ? JSON.parse(raw) as LegacyAiConnection[] : [];
      if (!Array.isArray(saved) || saved.length > 8 || saved.some((item) => typeof item?.baseUrl !== 'string' || typeof item?.key !== 'string' || item.key.length < 8)) {
        throw new Error('Format API key lama tidak lengkap. Data browser tetap dipertahankan.');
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
        if (result._status === 401) { setAuthRequired(true); throw new Error('Masuk kembali untuk memindahkan API key ke akunmu.'); }
        if (!result.ok || !result.connection) throw new Error(result.error || 'Satu API key gagal diverifikasi. Data lama tetap disimpan.');
        imported.push(result.connection);
        completed = [...completed, legacyId];
        localStorage.setItem('nf-conns-migration-v1', JSON.stringify(completed));
      }
      const latest = await fetch('/api/verify', { credentials: 'same-origin', cache: 'no-store' });
      if (!latest.ok) throw new Error('API key sudah dipindahkan sebagian, tetapi daftar akun belum dapat dimuat. Data browser tetap disimpan.');
      const accountData = await latest.json() as { connections?: Conn[] };
      setConns(Array.isArray(accountData.connections) ? accountData.connections : [...conns, ...imported]);
      localStorage.removeItem('nf-conns');
      localStorage.removeItem('nf-conns-migration-v1');
      window.dispatchEvent(new StorageEvent('storage', { key: 'nf-conns' }));
      toast(imported.length ? imported.length + ' API key berhasil dipindahkan ke akun.' : 'API key lama sudah pernah dipindahkan.');
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Pemindahan API key gagal. Data browser tetap disimpan.');
      try {
        window.dispatchEvent(new StorageEvent('storage', { key: 'nf-conns' }));
      } catch { /* The original browser record remains available for another attempt. */ }
    } finally { setLegacyBusy(false); }
  };
  const patch = (id: string, p: Partial<Conn>) => setConns(conns.map((c) => (c.id === id ? { ...c, ...p } : c)));
  const persist = async (id: string, value: { label?: string; model?: string; enabled?: boolean }) => {
    const response = await fetch('/api/verify/' + encodeURIComponent(id), { method: 'PATCH', credentials: 'same-origin', cache: 'no-store', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(value) });
    if (!response.ok) { toast('Gagal menyimpan koneksi AI.'); return; }
    const data = await response.json() as { connection: Conn };
    setConns(conns.map((item) => item.id === id ? data.connection : item));
  };
  const remove = async (id: string) => {
    const response = await fetch('/api/verify/' + encodeURIComponent(id), { method: 'DELETE', credentials: 'same-origin', cache: 'no-store' });
    if (!response.ok) { toast('Gagal menghapus koneksi AI.'); return; }
    setConns(conns.filter((item) => item.id !== id));
  };
  const move = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= conns.length) return;
    const a = [...conns];
    [a[i], a[j]] = [a[j], a[i]];
    setConns(a);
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
      setConns([...conns, d.connection]);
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
      if (!result.ok || !result.connection) { toast(result.error || 'Model could not be verified.'); return; }
      patch(connection.id, { ...result.connection, skipUntil: 0 });
      setManualModels((current) => ({ ...current, [connection.id]: '' }));
      const verified = result.connection.models.find((item) => item.id === model)?.ok === true;
      toast(verified ? 'Model verified and added to this connection.' : 'Model was checked but is not available for chat.');
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Model verification failed.');
    } finally {
      setBusy('');
    }
  };


  return (
    <Panel title='API keys' sub='Kelola koneksi provider AI dan kunci API yang tersimpan di akunmu.' active='models'>
      {loadError && <div className='nf-api-load-error nf-bento-panel' data-span={12} role='alert'>{loadError}</div>}
      <section className='nf-api-hero nf-bento-panel' data-span={12}><div className='nf-api-hero-mark'><Icon name='key' /></div><div><span className='nf-section-eyebrow'>BRING YOUR OWN KEY</span><h3>Connect an AI provider</h3><p>Hubungkan provider apa pun: OpenAI-compatible, Anthropic, Gemini, gateway kustom, maupun server lokal. Neftis memeriksa beberapa pola endpoint, mendeteksi format API, menemukan model, dan menguji Model ID manual. Router otomatis memilih kandidat terverifikasi terbaik dan beralih ke cadangan bila model gagal.</p></div><span className='nf-api-auto'>AUTO</span></section>
      {authRequired && <div role='alert' className='nf-bento-panel rounded-2xl border border-[var(--acc3)]/35 bg-[var(--acc3)]/8 p-4' data-span={12}><div className='text-sm font-semibold text-[var(--fg)]'>Masuk diperlukan</div><p className='mt-1 text-sm text-[var(--mute)]'>Sesi akun belum terdeteksi. Masuk kembali untuk menyimpan dan memverifikasi koneksi API.</p><a href='/login?next=%2Fai' className={primary + ' mt-3'}>Masuk ke Neftis</a></div>}
      {legacyCount > 0 && <section className='nf-api-recovery nf-bento-panel' data-span={12} role='status'><div><strong>{legacyCount} API key lama ditemukan di browser ini</strong><p>Pindahkan ke akun Neftis agar tersimpan aman dan bisa dipakai lintas perangkat. Data browser baru dihapus setelah semua key berhasil disimpan.</p></div><button type='button' className={primary} disabled={legacyBusy} onClick={() => void recoverLegacy()}>{legacyBusy ? <><Spinner />Memindahkan…</> : 'Pulihkan API keys'}</button></section>}
      {conns.map((c, i) => (
        <div key={c.id} className='nf-rise nf-api-connection nf-bento-panel' data-span={6}>
          <div className='flex items-center gap-1.5'>
            <span className={'mr-1 size-2.5 shrink-0 rounded-full ' + (c.state === 'bad' || c.empty ? 'bg-[var(--acc3)]' : 'bg-[var(--acc2)]')} />
            <input value={c.label} aria-label={t('mName')} onChange={(e) => patch(c.id, { label: e.target.value })} onBlur={(e) => void persist(c.id, { label: e.target.value })} className='min-w-0 flex-1 bg-transparent text-sm font-medium text-[var(--fg)]' />
            <IconBtn label={t('mUp')} onClick={() => move(i, -1)}><Icon name='chevron' className='size-4 rotate-180' /></IconBtn>
            <IconBtn label={t('mDown')} onClick={() => move(i, 1)}><Icon name='chevron' className='size-4' /></IconBtn>
            <Switch on={c.on} label={t('mEnabled')} onChange={() => void persist(c.id, { enabled: !c.on })} />
            <IconBtn label={t('remove')} onClick={() => void remove(c.id)}><Icon name='trash' className='size-4' /></IconBtn>
          </div>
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
              placeholder='Test another model ID'
              aria-label={'Test another model ID for ' + c.label}
              spellCheck={false}
              autoComplete='off'
            />
            <button type='button' className={ghost + ' justify-center py-2!'} disabled={!manualModels[c.id]?.trim() || busy !== ''} onClick={() => void testManualModel(c)}>
              {busy === c.id + ':manual' ? <Spinner /> : <Icon name='check' className='size-4' />}
              Verify model
            </button>
          </div>
          <p className='mt-1 truncate text-xs text-[var(--mute)]' title={c.baseUrl}>
            {hostOf(c.baseUrl)}{(() => { try { const u = new URL(c.baseUrl); return u.pathname !== '/' ? u.pathname.replace(/\/$/, '') : ''; } catch { return ''; } })()} / {hostKind(c.baseUrl) === 'anthropic' ? 'Anthropic' : hostKind(c.baseUrl) === 'gemini' ? 'Gemini' : 'OpenAI-compatible'} / {t('mModels', { n: c.models.filter((m) => m.ok === true).length })}
            {c.balance ? ' / ' + t('mBalance') + ' ' + c.balance : ''}
            {c.limits ? ' / ' + c.limits : ''}
          </p>
          {(c.empty || c.note) && <p className='mt-1 text-xs text-[var(--acc3)] [overflow-wrap:anywhere]'>{c.empty ? t('mEmpty') : c.note}</p>}
          <div className='mt-3 flex flex-wrap items-center justify-between gap-2'>
            <span className='text-xs text-[var(--mute)]'>{c.models.filter((model) => model.ok === true).length} verified models</span>
            <div className='flex items-center gap-2'>
              <Link href='/models' className={ghost + ' py-2!'}><Icon name='network' className='size-4' />Model Library</Link>
              <button className={ghost + ' justify-center py-2!'} disabled={busy === c.id} onClick={() => void retest(c)}>
                {busy === c.id ? <Spinner /> : <Icon name='refresh' className='size-4' />}
                {t('mTest')}
              </button>
            </div>
          </div>
        </div>
      ))}

      <div className='nf-api-add-form nf-bento-panel' data-span={6}>
        <FreeProviderChips locale='id' onPick={(preset) => setForm((f) => ({ ...f, base: preset.baseUrl, model: preset.model === 'auto' ? '' : preset.model, format: preset.format ?? 'auto' }))} />
        <div className='nf-api-form-heading'><div><strong>{t('mAdd')}</strong><small>Tempel Base URL apa pun: OpenAI-compatible, Anthropic Messages, Gemini native, gateway kustom, atau server lokal. Format dideteksi otomatis; jika ragu, pilih format manual. Base URL bisa root, /v1, atau endpoint lengkap.</small><small>{t('freeNote')}</small></div></div>
        <label className='nf-api-field'><span>Base URL <small>Root, /v1, atau endpoint lengkap</small></span><input className={field} value={form.base} placeholder='https://api.example.com/v1' inputMode='url' spellCheck={false} onChange={(e) => setForm({ ...form, base: e.target.value })} /></label>
        <label className='nf-api-field'><span>Format API <small>Otomatis mendeteksi dari host, key, dan path</small></span><select className={field} value={form.format} onChange={(e) => setForm({ ...form, format: e.target.value as ApiFormat })}><option value='auto'>Otomatis</option><option value='openai'>OpenAI-compatible (chat/completions)</option><option value='anthropic'>Anthropic Messages</option><option value='gemini'>Gemini generateContent</option></select></label>
        <label className='nf-api-field'><span>API key <small>{localBase ? 'Opsional untuk server lokal tanpa auth' : 'Wajib untuk provider cloud'}</small></span><div className='nf-api-key-input'><input className={field} type={showKey ? 'text' : 'password'} value={form.key} placeholder={localBase ? 'Opsional untuk server lokal' : 'Paste your API key'} autoComplete='off' onChange={(e) => setForm({ ...form, key: e.target.value })} /><IconBtn label={showKey ? 'Hide API key' : 'Show API key'} onClick={() => setShowKey(!showKey)}><Icon name={showKey ? 'eyeoff' : 'eye'} /></IconBtn></div></label>
        <label className='nf-api-field'><span>Model ID <small>Opsional · isi manual jika katalog tidak tersedia</small></span><input className={field} value={form.model} placeholder='provider/model-id' autoComplete='off' spellCheck={false} onChange={(e) => setForm({ ...form, model: e.target.value })} /></label>
        <div>
          <button className={primary} disabled={busy === 'add' || (!form.key.trim() && !localBase)} onClick={() => void add()}>
            {busy === 'add' ? <><Spinner />{t('mVerifying')}</> : <><Icon name='check' className='size-4' />{t('mVerify')}</>}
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

