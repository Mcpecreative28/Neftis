'use client';

import { useState } from 'react';
import { hostOf, normalizeBaseUrl } from '../../lib/ai/meta';
import { Icon, Spinner } from './icons';
import { Dropdown, IconBtn, Panel, Switch, field, ghost, primary, type Opt } from './ui';
import type { Key, T } from './i18n';
import type { Conn, McpServer, McpTool, ModelInfo, Prefs, Skill } from './types';

async function post<R>(url: string, body: unknown): Promise<R> {
  const res = await fetch(url, { method: 'POST', credentials: 'same-origin', cache: 'no-store', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  return { ...(await res.json()) as R, _status: res.status } as R & { _status: number };
}

type VerifyRes = { ok: boolean; error?: string; models?: ModelInfo[]; balance?: string; empty?: boolean; _status?: number };
const pick = (models: ModelInfo[], want: string) =>
  (models.find((m) => m.ok && m.id === want) ?? models.find((m) => m.ok) ?? models.find((m) => m.id === want) ?? models[0])?.id ?? want;

export function ModelsPanel({ t, conns, setConns, prefs, setPrefs, toast }: {
  t: T; conns: Conn[]; setConns: (c: Conn[]) => void; prefs: Prefs; setPrefs: (p: Prefs) => void; toast: (s: string) => void;
}) {
  const [form, setForm] = useState({ base: '', key: '', model: '' });
  const [busy, setBusy] = useState('');
  const [authRequired, setAuthRequired] = useState(false);
  const patch = (id: string, p: Partial<Conn>) => setConns(conns.map((c) => (c.id === id ? { ...c, ...p } : c)));
  const move = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= conns.length) return;
    const a = [...conns];
    [a[i], a[j]] = [a[j], a[i]];
    setConns(a);
  };

  const add = async () => {
    if (!form.base.trim() || !form.key.trim()) return;
    setBusy('add');
    try {
      const baseUrl = normalizeBaseUrl(form.base);
      const d = await post<VerifyRes>('/api/verify', { baseUrl, key: form.key.trim(), model: form.model.trim() });
      if (d._status === 401) { setAuthRequired(true); return; }
      if (!d.ok) { toast(d.error || t('mBad')); return; }
      const models = d.models ?? [];
      if (models.length === 0) { toast(t('mNoUnlocked')); return; }
      const base = hostOf(baseUrl);
      const n = conns.filter((c) => c.label.startsWith(base)).length;
      setConns([...conns, {
        id: crypto.randomUUID(), label: n ? base + ' ' + (n + 1) : base, baseUrl, key: form.key.trim(),
        model: pick(models, ''), models, on: true, state: models.some((m) => m.ok === true) ? 'ok' : 'new',
        note: models.some((m) => m.ok === true) ? '' : t('mNoUnlocked'),
        balance: d.balance ?? '', empty: Boolean(d.empty), limits: '', skipUntil: 0,
      }]);
      setForm({ ...form, key: '', model: '' });
      toast(t('mOk'));
    } catch {
      toast(t('mBad'));
    } finally {
      setBusy('');
    }
  };

  const retest = async (c: Conn) => {
    setBusy(c.id);
    try {
      const untested = c.models.filter((m) => m.ok === null).map((m) => m.id);
      const ids = (untested.length ? untested : c.models.map((m) => m.id)).slice(0, 12);
      const d = await post<VerifyRes>('/api/verify', { baseUrl: c.baseUrl, key: c.key, test: ids });
      if (d._status === 401) { setAuthRequired(true); return; }
      if (!d.ok) { patch(c.id, { state: 'bad', note: d.error ?? '' }); toast(d.error || t('mBad')); return; }
      const prev = new Map(c.models.map((m) => [m.id, m]));
      const merged = (d.models ?? []).map((m) => {
        const old = prev.get(m.id);
        return m.ok === null && old && old.ok !== null ? old : m;
      });
      const unlocked = merged.filter((m) => m.ok === true);
      patch(c.id, {
        models: merged,
        model: unlocked.some((m) => m.id === c.model) ? c.model : pick(merged, ''),
        state: unlocked.length ? 'ok' : 'new',
        note: unlocked.length ? '' : t('mNoUnlocked'),
        balance: d.balance ?? '',
        empty: Boolean(d.empty),
        skipUntil: 0,
      });
    } catch {
      toast(t('mBad'));
    } finally {
      setBusy('');
    }
  };

  const opts = (c: Conn): Opt[] => {
    const list: Opt[] = c.models.filter((m) => m.ok === true).slice(0, 300).map((m) => ({
      value: m.id, label: m.id, mark: 'ok',
    }));
    return list;
  };

  return (
    <Panel title={t('models')} sub={t('mOrder')}>
      {authRequired && <div role='alert' className='rounded-2xl border border-[var(--acc3)]/35 bg-[var(--acc3)]/8 p-4'><div className='text-sm font-semibold text-[var(--fg)]'>Masuk diperlukan</div><p className='mt-1 text-sm text-[var(--mute)]'>Sesi akun belum terdeteksi. Masuk kembali untuk menyimpan dan memverifikasi koneksi API.</p><a href='/login?next=%2Fai' className={primary + ' mt-3'}>Masuk ke Neftis</a></div>}
      {conns.map((c, i) => (
        <div key={c.id} className='nf-rise rounded-2xl border border-[var(--line)] bg-[var(--panel)]/70 p-3.5'>
          <div className='flex items-center gap-1.5'>
            <span className={'mr-1 size-2.5 shrink-0 rounded-full ' + (c.state === 'bad' || c.empty ? 'bg-[var(--acc3)]' : 'bg-[var(--acc2)]')} />
            <input value={c.label} aria-label={t('mName')} onChange={(e) => patch(c.id, { label: e.target.value })} className='min-w-0 flex-1 bg-transparent text-sm font-medium text-[var(--fg)]' />
            <IconBtn label={t('mUp')} onClick={() => move(i, -1)}><Icon name='chevron' className='size-4 rotate-180' /></IconBtn>
            <IconBtn label={t('mDown')} onClick={() => move(i, 1)}><Icon name='chevron' className='size-4' /></IconBtn>
            <Switch on={c.on} label={t('mEnabled')} onChange={() => patch(c.id, { on: !c.on })} />
            <IconBtn label={t('remove')} onClick={() => setConns(conns.filter((x) => x.id !== c.id))}><Icon name='trash' className='size-4' /></IconBtn>
          </div>
          <p className='mt-1 truncate text-xs text-[var(--mute)]'>
            {hostOf(c.baseUrl)} / {t('mModels', { n: c.models.filter((m) => m.ok === true).length })}
            {c.balance ? ' / ' + t('mBalance') + ' ' + c.balance : ''}
            {c.limits ? ' / ' + c.limits : ''}
          </p>
          {(c.empty || c.note) && <p className='mt-1 text-xs text-[var(--acc3)] [overflow-wrap:anywhere]'>{c.empty ? t('mEmpty') : c.note}</p>}
          <div className='mt-3 grid grid-cols-1 items-center gap-2 sm:grid-cols-[minmax(0,1fr)_auto]'>
            <div className='min-w-0'>
              <Dropdown value={c.model} options={opts(c)} onChange={(v) => patch(c.id, { model: v })} label={t('mModel')} icon='spark' fullWidth />
            </div>
            <button className={ghost + ' justify-center py-2!'} disabled={busy === c.id} onClick={() => void retest(c)}>
              {busy === c.id ? <Spinner /> : <Icon name='refresh' className='size-4' />}
              {t('mTest')}
            </button>
          </div>
        </div>
      ))}

      <div className='flex flex-col gap-2.5 rounded-2xl border border-dashed border-[var(--line)] p-3.5'>
        <div className='text-sm font-medium'>{t('mAdd')}</div>
        <input className={field} value={form.base} placeholder={t('mBase')} inputMode='url' spellCheck={false} onChange={(e) => setForm({ ...form, base: e.target.value })} />
        <input className={field} type='password' value={form.key} placeholder={t('mKey')} autoComplete='off' onChange={(e) => setForm({ ...form, key: e.target.value })} />
        <input className={field} value={form.model} placeholder={t('mModelOpt')} autoComplete='off' spellCheck={false} onChange={(e) => setForm({ ...form, model: e.target.value })} />
        <div>
          <button className={primary} disabled={busy === 'add' || !form.base.trim() || !form.key.trim()} onClick={() => void add()}>
            {busy === 'add' ? <><Spinner />{t('mVerifying')}</> : <><Icon name='check' className='size-4' />{t('mVerify')}</>}
          </button>
        </div>
      </div>

      <label className='flex flex-col gap-1.5'>
        <span className='text-xs text-[var(--mute)]'>{t('mMaxOut')}</span>
        <input className={field} inputMode='numeric' value={prefs.maxOut} placeholder={t('mMaxHint')} onChange={(e) => setPrefs({ ...prefs, maxOut: e.target.value.replace(/\D/g, '') })} />
      </label>
    </Panel>
  );
}

export function McpPanel({ t, mcps, setMcps, toast }: { t: T; mcps: McpServer[]; setMcps: (m: McpServer[]) => void; toast: (s: string) => void }) {
  const [form, setForm] = useState({ name: '', url: '', token: '' });
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState('');

  const connect = async () => {
    setBusy(true);
    try {
      const d = await post<{ ok: boolean; error?: string; name?: string; tools?: McpTool[] }>('/api/mcp', { url: form.url, token: form.token });
      if (!d.ok) { toast(d.error || t('mBad')); return; }
      setMcps([...mcps, { id: crypto.randomUUID(), name: form.name.trim() || d.name || hostOf(form.url), url: form.url.trim(), token: form.token.trim(), on: true, tools: d.tools ?? [] }]);
      setForm({ name: '', url: '', token: '' });
      toast(t('cOk'));
    } catch {
      toast(t('mBad'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Panel title={t('connectors')}>
      {mcps.length === 0 && <p className='text-sm text-[var(--mute)]'>{t('cEmpty')}</p>}
      {mcps.map((m) => (
        <div key={m.id} className='nf-rise rounded-2xl border border-[var(--line)] bg-[var(--panel)]/70 p-3.5'>
          <div className='flex items-center gap-2'>
            <span className='grid size-9 shrink-0 place-items-center rounded-xl bg-[var(--acc)]/15 text-[var(--acc)]'><Icon name='server' className='size-[18px]' /></span>
            <div className='min-w-0 flex-1'>
              <div className='truncate text-sm font-medium'>{m.name}</div>
              <div className='truncate text-xs text-[var(--mute)]'>{hostOf(m.url)} / {t('cTools', { n: m.tools.length })}</div>
            </div>
            <IconBtn label={t('cTools', { n: m.tools.length })} onClick={() => setOpen(open === m.id ? '' : m.id)}><Icon name='chevron' className={'size-4 transition ' + (open === m.id ? 'rotate-180' : '')} /></IconBtn>
            <Switch on={m.on} label={t('mEnabled')} onChange={() => setMcps(mcps.map((x) => (x.id === m.id ? { ...x, on: !x.on } : x)))} />
            <IconBtn label={t('remove')} onClick={() => setMcps(mcps.filter((x) => x.id !== m.id))}><Icon name='trash' className='size-4' /></IconBtn>
          </div>
          {open === m.id && (
            <ul className='nf-pop mt-3 flex max-h-60 flex-col gap-1.5 overflow-auto'>
              {m.tools.map((x) => (
                <li key={x.name} className='rounded-xl bg-[var(--panel2)] px-3 py-2 text-xs'>
                  <span className='font-medium text-[var(--fg)]'>{x.name}</span>
                  {x.description && <span className='mt-0.5 block text-[var(--mute)] [overflow-wrap:anywhere]'>{x.description.slice(0, 200)}</span>}
                </li>
              ))}
            </ul>
          )}
        </div>
      ))}
      <div className='flex flex-col gap-2.5 rounded-2xl border border-dashed border-[var(--line)] p-3.5'>
        <input className={field} value={form.url} placeholder={t('cUrl')} inputMode='url' spellCheck={false} onChange={(e) => setForm({ ...form, url: e.target.value })} />
        <input className={field} value={form.name} placeholder={t('cName')} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <input className={field} type='password' value={form.token} placeholder={t('cToken')} autoComplete='off' onChange={(e) => setForm({ ...form, token: e.target.value })} />
        <div>
          <button className={primary} disabled={busy || !form.url.trim()} onClick={() => void connect()}>
            {busy ? <><Spinner />{t('cConnecting')}</> : <><Icon name='plug' className='size-4' />{t('cConnect')}</>}
          </button>
        </div>
      </div>
    </Panel>
  );
}

const SHARPEN = 'You improve instructions written for an AI assistant. Rewrite the instruction so it is specific, unambiguous and well structured. Keep the author intent and the original language. Return only the rewritten instruction, with no preface.';

export function SkillsPanel({ t, skills, setSkills, ask, toast }: {
  t: T; skills: Skill[]; setSkills: (s: Skill[]) => void; ask: (system: string, user: string) => Promise<string>; toast: (s: string) => void;
}) {
  const [draft, setDraft] = useState({ name: '', text: '' });
  const [sug, setSug] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState('');
  const upd = (id: string, p: Partial<Skill>) => setSkills(skills.map((s) => (s.id === id ? { ...s, ...p } : s)));
  const sharpen = async (s: Skill) => {
    setBusy(s.id);
    try {
      setSug({ ...sug, [s.id]: await ask(SHARPEN, s.text) });
    } catch (e) {
      toast(e instanceof Error ? e.message : t('failed'));
    } finally {
      setBusy('');
    }
  };
  const add = () => {
    const name = draft.name.trim();
    const text = draft.text.trim();
    if (!name || !text) return;
    setSkills([...skills, { id: crypto.randomUUID(), name, text, on: true }]);
    setDraft({ name: '', text: '' });
  };

  return (
    <Panel title={t('skills')} sub={t('kHint')}>
      {skills.length === 0 && <p className='text-sm text-[var(--mute)]'>{t('kEmpty')}</p>}
      {skills.map((s) => (
        <div key={s.id} className='nf-rise flex flex-col gap-2.5 rounded-2xl border border-[var(--line)] bg-[var(--panel)]/70 p-3.5'>
          <div className='flex items-center gap-2'>
            <input value={s.name} aria-label={t('kName')} onChange={(e) => upd(s.id, { name: e.target.value })} className='min-w-0 flex-1 bg-transparent text-sm font-medium text-[var(--fg)]' />
            <Switch on={s.on} label={t('mEnabled')} onChange={() => upd(s.id, { on: !s.on })} />
            <IconBtn label={t('remove')} onClick={() => setSkills(skills.filter((x) => x.id !== s.id))}><Icon name='trash' className='size-4' /></IconBtn>
          </div>
          <textarea value={s.text} aria-label={t('kText')} onChange={(e) => upd(s.id, { text: e.target.value })} className={field + ' min-h-24 resize-y text-sm'} />
          {sug[s.id] ? (
            <div className='nf-pop flex flex-col gap-2 rounded-xl border border-[var(--acc)]/40 bg-[var(--acc)]/10 p-3'>
              <p className='whitespace-pre-wrap text-sm [overflow-wrap:anywhere]'>{sug[s.id]}</p>
              <div className='flex gap-2'>
                <button className={primary + ' py-1.5! text-sm'} onClick={() => { upd(s.id, { text: sug[s.id] }); setSug({ ...sug, [s.id]: '' }); }}>{t('kApply')}</button>
                <button className={ghost + ' py-1.5! text-sm'} onClick={() => setSug({ ...sug, [s.id]: '' })}>{t('kDiscard')}</button>
              </div>
            </div>
          ) : (
            <div>
              <button className={ghost + ' py-1.5! text-sm'} disabled={busy === s.id} onClick={() => void sharpen(s)}>
                {busy === s.id ? <><Spinner />{t('kSharpening')}</> : <><Icon name='spark' className='size-4' />{t('kSharpen')}</>}
              </button>
            </div>
          )}
        </div>
      ))}
      <div className='flex flex-col gap-2.5 rounded-2xl border border-dashed border-[var(--line)] p-3.5'>
        <input className={field} value={draft.name} placeholder={t('kNamePh')} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
        <textarea className={field + ' min-h-24 resize-y'} value={draft.text} placeholder={t('kTextPh')} onChange={(e) => setDraft({ ...draft, text: e.target.value })} />
        <div><button className={primary} onClick={add}><Icon name='plus' className='size-4' />{t('kAdd')}</button></div>
      </div>
    </Panel>
  );
}

const STYLE_KEYS: [string, Key][] = [
  ['default', 'pDefault'], ['friendly', 'pFriendly'], ['concise', 'pConcise'], ['formal', 'pFormal'],
  ['playful', 'pPlayful'], ['teacher', 'pTeacher'], ['coder', 'pCoder'],
];

export function PersonalityPanel({ t, prefs, setPrefs }: { t: T; prefs: Prefs; setPrefs: (p: Prefs) => void }) {
  return (
    <Panel title={t('personality')}>
      <div className='flex flex-col gap-2'>
        <span className='text-xs text-[var(--mute)]'>{t('pStyle')}</span>
        <div className='flex flex-wrap gap-2'>
          {STYLE_KEYS.map(([id, key]) => (
            <button key={id} onClick={() => setPrefs({ ...prefs, preset: id })} className={'rounded-full border px-3.5 py-1.5 text-sm transition ' + (prefs.preset === id ? 'nf-grad border-transparent text-[var(--accfg)]!' : 'border-[var(--line)] bg-[var(--panel2)] text-[var(--fg)]! hover:border-[var(--acc)]')}>{t(key)}</button>
          ))}
        </div>
      </div>
      <label className='flex flex-col gap-1.5'>
        <span className='text-xs text-[var(--mute)]'>{t('pAbout')}</span>
        <textarea className={field + ' min-h-24 resize-y'} value={prefs.about} placeholder={t('pAboutPh')} onChange={(e) => setPrefs({ ...prefs, about: e.target.value })} />
      </label>
      <label className='flex flex-col gap-1.5'>
        <span className='text-xs text-[var(--mute)]'>{t('pCustom')}</span>
        <textarea className={field + ' min-h-32 resize-y'} value={prefs.custom} placeholder={t('pCustomPh')} onChange={(e) => setPrefs({ ...prefs, custom: e.target.value })} />
      </label>
    </Panel>
  );
}

export function PluginsPanel({ t, prefs, setPrefs }: { t: T; prefs: Prefs; setPrefs: (p: Prefs) => void }) {
  const rows: { id: 'time' | 'lang' | 'brief'; name: Key; desc: Key; icon: string }[] = [
    { id: 'time', name: 'plTime', desc: 'plTimeD', icon: 'refresh' },
    { id: 'lang', name: 'plLang', desc: 'plLangD', icon: 'speaker' },
    { id: 'brief', name: 'plBrief', desc: 'plBriefD', icon: 'format' },
  ];
  return (
    <Panel title={t('plugins')}>
      {rows.map((r) => (
        <div key={r.id} className='nf-rise flex items-center gap-3 rounded-2xl border border-[var(--line)] bg-[var(--panel)]/70 p-3.5'>
          <span className='grid size-10 shrink-0 place-items-center rounded-xl bg-[var(--acc)]/15 text-[var(--acc)]'><Icon name={r.icon} /></span>
          <div className='min-w-0 flex-1'>
            <div className='text-sm font-medium'>{t(r.name)}</div>
            <div className='text-xs text-[var(--mute)]'>{t(r.desc)}</div>
          </div>
          <Switch on={prefs.plugins[r.id]} label={t(r.name)} onChange={() => setPrefs({ ...prefs, plugins: { ...prefs.plugins, [r.id]: !prefs.plugins[r.id] } })} />
        </div>
      ))}
    </Panel>
  );
}
