'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { authClient } from '@/lib/auth/client';
import { Icon, Logo } from '@/components/chat/icons';
import type { Conn } from '@/components/chat/types';
import { useLocale } from '@/components/i18n/LocaleProvider';


const modelId: Record<string, string> = {
  'General chat':'Chat umum','Code & engineering':'Kode & engineering','Research & analysis':'Riset & analisis','Image':'Gambar','Video':'Video','Music':'Musik','Documents':'Dokumen',
  'AI SYSTEM / MODEL REGISTRY':'SISTEM AI / DAFTAR MODEL','Model Library':'Pustaka model','Model yang ditemukan dan berhasil diverifikasi dari koneksi API-mu.':'Models discovered and verified from your API connections.','Tambah provider':'Add provider','{modelText(locale, 'API key tersimpan tidak dapat dimuat. Data lama di browser tidak diubah.')}':'Saved API keys could not be loaded. Existing browser data was not changed.','Verified models':'Model terverifikasi','Other discovered':'Lainnya ditemukan','Providers':'Provider','Cari model atau provider…':'Search models or providers…','ACTIVE CHAT MODEL':'MODEL CHAT AKTIF','Open workspace':'Buka ruang kerja','Verified model tree':'Daftar model terverifikasi','Model yang lolos probe dan dapat dipilih untuk chat.':'Models that passed the probe and can be selected for chat.','verified':'terverifikasi','Enabled':'Aktif','Paused':'Dijeda','{modelText(locale, 'Chat completion · probe passed')}':'Chat completion · probe berhasil','{modelText(locale, 'task defaults')}':'pengaturan tugas','Active':'Aktif','Use model':'Gunakan model','Assign task':'Atur tugas','Default':'Bawaan','Belum ada model terverifikasi':'No verified models yet','Hubungkan provider dan jalankan verifikasi model terlebih dahulu.':'Connect a provider and verify its models first.','API keys':'API key','Discovered but not verified':'Ditemukan tetapi belum diverifikasi','Probe failed':'Probe gagal','Not tested':'Belum dites','Pemilihan model disimpan pada browser ini. Status probe hanya membuktikan kompatibilitas endpoint chat, bukan kemampuan image, video, audio, atau tool lainnya.':'Model selection is saved in this browser. A successful probe only confirms chat endpoint compatibility, not image, video, audio or other tool capabilities.','Settings':'Pengaturan','Overview':'Ringkasan','Activity':'Aktivitas','Projects':'Proyek','Artifacts':'Artefak','AI workspace':'Ruang kerja AI','Personality':'Kepribadian','Connectors':'Konektor','Skills':'Skills','Plugins':'Plugin','Memory network':'Jaringan memori',
};
function modelText(locale: 'id' | 'en', value: string) {
  if (locale === 'id') return modelId[value] ?? value;
  return Object.entries(modelId).find(([english, indonesian]) => indonesian === value)?.[0] ?? value;
}

function hostOf(value: string) { try { return new URL(value).hostname; } catch { return value; } }

export default function ModelLibraryPage() {
  const { locale } = useLocale();
  const { data: session, isPending } = authClient.useSession();
  const [connections, setConnections] = useState<Conn[]>([]);
  const [connectionLoadError, setConnectionLoadError] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<{ connection: string; model: string } | null>(null);
  const [routing, setRouting] = useState<Record<string, { connectionId: string; modelId: string }>>({});
  const tasks = [{ id: 'chat', label: modelText(locale, 'General chat') }, { id: 'code', label: modelText(locale, 'Code & engineering') }, { id: 'research', label: modelText(locale, 'Research & analysis') }, { id: 'image', label: modelText(locale, 'Image') }, { id: 'video', label: modelText(locale, 'Video') }, { id: 'music', label: modelText(locale, 'Music') }, { id: 'document', label: modelText(locale, 'Documents') }];

  useEffect(() => {
    const routingTimer = window.setTimeout(() => {
      try { setRouting(JSON.parse(localStorage.getItem('nf-model-routing') || '{}')); } catch { setRouting({}); }
    }, 0);
    // Legacy credentials remain untouched until the server confirms migration.
    let active = true;
    void fetch('/api/verify', { credentials: 'same-origin', cache: 'no-store' })
      .then(async (response) => {
        if (!response.ok) throw new Error('Could not load provider connections.');
        return response.json() as Promise<{ connections?: Conn[] }>;
      })
      .then((data) => {
        if (!active) return;
        const saved = Array.isArray(data.connections) ? data.connections : [];
        setConnections(saved);
        setConnectionLoadError(false);
        const current = saved.find((item) => item.on && item.models.some((model) => model.id === item.model && model.ok === true));
        if (current) setSelected({ connection: current.id, model: current.model });
      })
      .catch(() => { if (active) setConnectionLoadError(true); });
    return () => { active = false; window.clearTimeout(routingTimer); };
  }, []);

  useEffect(() => {
    if (!isPending && !session?.user) window.location.replace('/login?next=%2Fmodels');
  }, [isPending, session]);

  const models = useMemo(() => connections.flatMap((connection) => connection.models.map((model) => ({
    ...model, connectionId: connection.id, connection: connection.label, baseUrl: connection.baseUrl,
    active: connection.on && connection.model === model.id,
  }))).filter((model) => model.id.toLowerCase().includes(query.toLowerCase()) || model.connection.toLowerCase().includes(query.toLowerCase())), [connections, query]);

  const verified = models.filter((model) => model.ok === true);
  const pending = models.filter((model) => model.ok !== true);

  const assignTask = (task: string, connectionId: string, modelId: string) => {
    const next = { ...routing, [task]: { connectionId, modelId } };
    setRouting(next);
    try { localStorage.setItem('nf-model-routing', JSON.stringify(next)); } catch { /* storage may be unavailable */ }
  };

  const choose = async (connectionId: string, modelId: string) => {
    const response = await fetch('/api/verify/' + encodeURIComponent(connectionId), {
      method: 'PATCH', credentials: 'same-origin', cache: 'no-store',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: modelId, enabled: true }),
    });
    if (!response.ok) return;
    const data = await response.json() as { connection: Conn };
    setConnections((current) => current.map((item) => item.id === connectionId ? data.connection : item));
    setSelected({ connection: connectionId, model: modelId });
  };

  if (isPending || !session?.user) return <main className='nw-loading'><span className='nw-loader' />Neftis</main>;

  return (
    <main className='nw-shell'>
      <header className='nw-topbar'><Link href='/dashboard' className='nw-brand'><Logo className='nw-logo' /><span>Neftis</span></Link><div className='nw-top-actions'><span className='nw-user'>{session.user.name || session.user.email}</span><Link href='/settings' className='nw-icon-link' aria-label={modelText(locale, 'Settings')}><Icon name='personality' /></Link><button type='button' className='nw-icon-link nw-menu-trigger' aria-label='Open workspace navigation' aria-expanded={mobileMenuOpen} onClick={() => setMobileMenuOpen((open) => !open)}><Icon name='menu' /></button></div>{mobileMenuOpen && <nav className='nw-mobile-menu' aria-label='Workspace navigation'>{[['/dashboard','Overview'],['/activity','Activity'],['/projects','Projects'],['/artifacts','Artifacts'],['/ai','AI workspace'],['/providers','API keys'],['/models','Model Library'],['/personality','Personality'],['/connectors','Connectors'],['/skills','Skills'],['/plugins','Plugins'],['/memory','Memory network'],['/settings','Settings']].map(([href,label]) => <Link key={href} href={href}>{modelText(locale, label)}</Link>)}</nav>}</header>
      <div className='nw-layout'>
        <aside className='nw-sidebar'><div className='nw-side-label'>{modelText(locale, 'WORKSPACE').toUpperCase()}</div><nav>
          <Link href='/dashboard'><Icon name='dashboard' />{modelText(locale, 'Overview')}</Link><Link href='/activity'><Icon name='chat' />{modelText(locale, 'Activity')}</Link><Link href='/projects'><Icon name='doc' />{modelText(locale, 'Projects')}</Link><Link href='/ai'><Icon name='spark' />{modelText(locale, 'AI workspace')}</Link><Link href='/models' className='active'><Icon name='network' />{modelText(locale, 'Model Library')}</Link><Link href='/providers'><Icon name='key' />{modelText(locale, 'API keys')}</Link><Link href='/memory'><Icon name='network' />{modelText(locale, 'Memory network')}</Link><Link href='/settings'><Icon name='personality' />{modelText(locale, 'Settings')}</Link>
        </nav><div className='nw-side-foot'><span />{session.user.email}</div></aside>
        <section className='nw-content'>
          <div className='nw-heading'><div><p>{modelText(locale, 'AI SYSTEM / MODEL REGISTRY')}</p><h1>{modelText(locale, 'Model Library')}</h1><span>{modelText(locale, 'Model yang ditemukan dan berhasil diverifikasi dari koneksi API-mu.')}</span></div><Link className='nw-primary' href='/providers'><Icon name='plus' />{modelText(locale, 'Tambah provider')}</Link></div>
          {connectionLoadError && <div className='nm-load-error' role='alert'>API key tersimpan tidak dapat dimuat. Data lama di browser tidak diubah.</div>}
          <div className='nm-overview'><article><span>{modelText(locale, 'Verified models')}</span><strong>{verified.length}</strong></article><article><span>{modelText(locale, 'Other discovered')}</span><strong>{pending.length}</strong></article><article><span>{modelText(locale, 'Providers')}</span><strong>{connections.length}</strong></article></div>
          <label className='nm-search'><Icon name='search' /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={modelText(locale, 'Cari model atau provider…')} /></label>
          {selected && <section className='nm-selected'><span className='nm-selected-mark'><Icon name='check' /></span><div><small>{modelText(locale, 'ACTIVE CHAT MODEL')}</small><strong>{connections.find((item) => item.id === selected.connection)?.label} / {selected.model}</strong></div><Link href='/ai' >{modelText(locale, 'Open workspace')} <Icon name='chevron' /></Link></section>}
          <section className='nw-panel nm-panel'>
            <div className='nw-panel-head'><div><h2>{modelText(locale, 'Verified model tree')}</h2><p>{modelText(locale, 'Model yang lolos probe dan dapat dipilih untuk chat.')}</p></div><span className='nw-count'>{verified.length}</span></div>
            {connections.filter((connection) => connection.models.some((model) => model.ok === true && (model.id.toLowerCase().includes(query.toLowerCase()) || connection.label.toLowerCase().includes(query.toLowerCase())))).map((connection) => (
              <section className='nm-provider' key={connection.id}>
                <div className='nm-provider-head'><span className='nm-provider-icon'><Icon name='server' /></span><div><strong>{connection.label}</strong><small>{hostOf(connection.baseUrl)} · {connection.models.filter((model) => model.ok === true).length} {modelText(locale, 'verified')}</small></div><span className={connection.on ? 'nm-state is-on' : 'nm-state'}>{modelText(locale, connection.on ? 'Enabled' : 'Paused')}</span></div>
                <div className='nm-model-list'>{connection.models.filter((model) => model.ok === true && model.id.toLowerCase().includes(query.toLowerCase())).map((model) => {
                  const active = connection.id === selected?.connection && model.id === selected.model;
                  const assigned = tasks.filter((task) => routing[task.id]?.connectionId === connection.id && routing[task.id]?.modelId === model.id);
                  return <div className='nm-model-entry' key={model.id}>
                    <button type='button' aria-pressed={active} className={'nm-model-row' + (active ? ' is-selected' : '')} onClick={() => choose(connection.id, model.id)}><span className='nm-model-dot' /><span><strong>{model.id}</strong><small>Chat completion · probe passed{assigned.length ? ' · ' + assigned.length + ' task defaults' : ''}</small></span>{active ? <span className='nm-active-label'>{modelText(locale, 'Active')}</span> : <span className='nm-use-label'>{modelText(locale, 'Use model')}</span>}</button>
                    <details className='nm-route-menu'><summary>{modelText(locale, 'Assign task')}</summary><div>{tasks.map((task) => <button type='button' key={task.id} onClick={() => assignTask(task.id, connection.id, model.id)}>{task.label}{routing[task.id]?.connectionId === connection.id && routing[task.id]?.modelId === model.id ? ' · Default' : ''}</button>)}</div></details>
                  </div>;
                })}</div>
              </section>
            ))}
            {verified.length === 0 && <div className='nw-empty'><Icon name='network' /><strong>{modelText(locale, 'Belum ada model terverifikasi')}</strong><p>{modelText(locale, 'Hubungkan provider dan jalankan verifikasi model terlebih dahulu.')}</p><Link href='/providers'>{modelText(locale, 'API keys')} <Icon name='chevron' /></Link></div>}
          </section>
          {pending.length > 0 && <details className='nw-panel nm-pending'><summary><span>{modelText(locale, 'Discovered but not verified')}</span><strong>{pending.length}</strong></summary><div>{pending.map((model) => <div key={model.connectionId + model.id}><span>{model.id}</span><small>{model.connection} · {modelText(locale, model.ok === false ? 'Probe failed' : 'Not tested')}</small></div>)}</div></details>}
          <p className='nw-footnote'>{modelText(locale, 'Pemilihan model disimpan pada browser ini. Status probe hanya membuktikan kompatibilitas endpoint chat, bukan kemampuan image, video, audio, atau tool lainnya.')}</p>
        </section>
      </div>
    </main>
  );
}
