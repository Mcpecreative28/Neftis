'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { authClient } from '@/lib/auth/client';
import { Icon } from '@/components/chat/icons';
import WorkspaceShell, { BentoGrid, BentoPanel, WorkspacePageHeader } from '@/components/workspace/WorkspaceShell';
import WorkspaceLoading from '@/components/workspace/WorkspaceLoading';
import type { Conn, ModelInfo } from '@/components/chat/types';
import {
  CAPABILITY_LABEL, MODEL_FILTERS, MODEL_GROUPS, capabilityText, confidenceText,
  matchesFilter, modelCapabilities, modelGroup, modelKind, type CapabilityKey, type ModelGroupId,
} from '@/components/chat/model-capabilities';
import { useLocale } from '@/components/i18n/LocaleProvider';
import { useRememberedState } from '@/lib/use-remembered-state';
import './workspace-pages.css';

type LibraryModel = ModelInfo & {
  connectionId: string;
  connection: string;
  baseUrl: string;
  on: boolean;
  active: boolean;
};

const EXAMPLE_LIMIT = 12;

function hostOf(value: string) { try { return new URL(value).hostname; } catch { return value; } }

function modelSort(a: LibraryModel, b: LibraryModel): number {
  if (a.active !== b.active) return a.active ? -1 : 1;
  if ((a.ok === true) !== (b.ok === true)) return a.ok === true ? -1 : 1;
  return a.id.localeCompare(b.id);
}

export default function ModelLibraryPage() {
  const { locale } = useLocale();
  const langId = locale === 'id';
  const L = (idText: string, enText: string) => (langId ? idText : enText);
  const { data: session, isPending } = authClient.useSession();
  const [connections, setConnections] = useState<Conn[]>([]);
  const [connectionLoadError, setConnectionLoadError] = useState(false);
  const [query, setQuery] = useRememberedState('models:search-query', '');
  const [filter, setFilter] = useState('all');
  const [selected, setSelected] = useState<{ connection: string; model: string } | null>(null);
  const [routing, setRouting] = useState<Record<string, { connectionId: string; modelId: string }>>({});
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const tasks = [
    { id: 'chat', label: L('Chat umum', 'General chat') },
    { id: 'code', label: L('Kode & engineering', 'Code & engineering') },
    { id: 'research', label: L('Riset & analisis', 'Research & analysis') },
    { id: 'image', label: L('Gambar', 'Image') },
    { id: 'video', label: L('Video', 'Video') },
    { id: 'music', label: L('Musik', 'Music') },
    { id: 'document', label: L('Dokumen', 'Documents') },
  ];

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

  const allModels = useMemo<LibraryModel[]>(() => connections.flatMap((connection) => connection.models.map((model) => ({
    ...model,
    connectionId: connection.id,
    connection: connection.label,
    baseUrl: connection.baseUrl,
    on: connection.on,
    active: connection.on && connection.model === model.id,
  }))), [connections]);

  const searched = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return allModels;
    return allModels.filter((model) => `${model.id} ${model.connection} ${hostOf(model.baseUrl)} ${modelCapabilities(model).map((cap) => `${cap} ${CAPABILITY_LABEL[cap]?.id ?? ''} ${CAPABILITY_LABEL[cap]?.en ?? ''}`).join(' ')}`.toLowerCase().includes(needle));
  }, [allModels, query]);

  const filtered = useMemo(() => searched.filter((model) => matchesFilter(model, filter)), [searched, filter]);
  const grouped = useMemo(() => {
    const map = new Map<ModelGroupId, LibraryModel[]>();
    for (const model of filtered) {
      const group = modelGroup(model);
      map.set(group, [...(map.get(group) ?? []), model]);
    }
    for (const [group, items] of map) map.set(group, items.sort(modelSort));
    return map;
  }, [filtered]);

  const verifiedChat = allModels.filter((model) => modelKind(model) === 'chat' && model.ok === true).length;
  const visionCount = allModels.filter((model) => modelCapabilities(model).includes('vision')).length;
  const imageCount = allModels.filter((model) => modelKind(model) === 'image-generation').length;
  const videoCount = allModels.filter((model) => modelKind(model) === 'video-generation').length;
  const audioCount = allModels.filter((model) => modelKind(model) === 'audio').length;
  const filterCounts = useMemo<Record<string, number>>(() => Object.fromEntries(MODEL_FILTERS.map((item) => [item.id, searched.filter((model) => matchesFilter(model, item.id)).length])), [searched]);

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

  if (isPending || !session?.user) return <WorkspaceLoading />;

  const searching = Boolean(query.trim()) || filter !== 'all';

  return (
    <WorkspaceShell className='nw-shell' active='/models' user={{ name: session.user.name || session.user.email || 'Workspace', email: session.user.email }} hideHeader>
      <section className='nw-content nw-page-content nw-model-page'>
        <WorkspacePageHeader
          eyebrow={L('SISTEM AI / DAFTAR MODEL', 'AI SYSTEM / MODEL REGISTRY')}
          title={L('Pustaka model', 'Model Library')}
          description={L('Model dari koneksi API-mu, dideteksi kapabilitasnya lalu dikelompokkan berdasarkan dukungan: chat, foto, gambar, video, audio, dan embedding.', 'Models from your API connections, with detected capabilities grouped by support: chat, image input, image generation, video, audio, and embeddings.')}
          actions={<Link className='nw-primary' href='/providers'><Icon name='plus' />{L('Tambah provider', 'Add provider')}</Link>}
        />
        {connectionLoadError && <div className='nm-load-error' role='alert'>{L('API key tersimpan tidak dapat dimuat. Data lama di browser tidak diubah.', 'Saved API keys could not be loaded. Existing browser data was not changed.')}</div>}

        <BentoGrid className='nm-overview nm-overview-models'>
          <BentoPanel span={3} className='nm-model-stat'><span>{L('Model terdeteksi', 'Detected models')}</span><strong>{allModels.length}</strong></BentoPanel>
          <BentoPanel span={3} className='nm-model-stat'><span>{L('Chat siap dipakai', 'Chat ready')}</span><strong>{verifiedChat}</strong></BentoPanel>
          <BentoPanel span={3} className='nm-model-stat'><span>Vision / {L('foto', 'image')}</span><strong>{visionCount}</strong></BentoPanel>
          <BentoPanel span={3} className='nm-model-stat'><span>{L('Media generatif', 'Generative media')}</span><strong>{imageCount + videoCount + audioCount}</strong><small>{imageCount} {L('gambar', 'image')} · {videoCount} video · {audioCount} audio</small></BentoPanel>
        </BentoGrid>

        <BentoGrid className='nm-search-layout'>
          <label className='nm-search ws-bento-card' data-span={8}>
            <Icon name='search' />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={L('Cari model, provider, atau kapabilitas…', 'Search models, providers, or capabilities…')} />
          </label>
          {selected && (
            <BentoPanel span={4} className='nm-selected'>
              <span className='nm-selected-mark'><Icon name='check' /></span>
              <div><small>{L('MODEL CHAT AKTIF', 'ACTIVE CHAT MODEL')}</small><strong>{connections.find((item) => item.id === selected.connection)?.label} / {selected.model}</strong></div>
              <Link href='/ai'>{L('Buka ruang kerja', 'Open workspace')} <Icon name='chevron' /></Link>
            </BentoPanel>
          )}
        </BentoGrid>

        <div className='nm-cap-filters' role='tablist' aria-label={L('Filter kapabilitas model', 'Filter models by capability')}>
          {MODEL_FILTERS.map((item) => (
            <button
              key={item.id}
              type='button'
              role='tab'
              aria-selected={filter === item.id}
              className={'nm-cap-filter' + (filter === item.id ? ' is-active' : '')}
              onClick={() => setFilter(item.id)}
            >
              <Icon name={item.icon} className='size-3.5' />
              <span>{langId ? item.labelId : item.labelEn}</span>
              <strong>{filterCounts[item.id] ?? 0}</strong>
            </button>
          ))}
        </div>

        <section className='nw-panel nm-panel nm-cap-panel ws-bento-panel'>
          <div className='nw-panel-head'>
            <div>
              <h2>{L('Katalog model per kapabilitas', 'Models by capability')}</h2>
              <p>{L('Dikelompokkan dari metadata provider bila tersedia, lalu dari pola nama model. Model chat hanya bisa dipilih setelah lolos probe.', 'Grouped from provider metadata when available, then from model name patterns. Chat models can be selected only after passing the probe.')}</p>
            </div>
            <span className='nw-count'>{filtered.length}</span>
          </div>

          {filtered.length === 0 && (
            <div className='nw-empty'>
              <Icon name='network' />
              <strong>{allModels.length === 0 ? L('Belum ada model terdeteksi', 'No models detected yet') : L('Tidak ada model yang cocok', 'No matching models')}</strong>
              <p>{allModels.length === 0 ? L('Hubungkan provider dan jalankan verifikasi model terlebih dahulu.', 'Connect a provider and verify its models first.') : L('Ubah kata kunci atau pilih filter kapabilitas lain.', 'Change the search query or choose another capability filter.')}</p>
              {allModels.length === 0 && <Link href='/providers'>{L('API dan model', 'API and models')} <Icon name='chevron' /></Link>}
            </div>
          )}

          {MODEL_GROUPS.map((group) => {
            const items = grouped.get(group.id);
            if (!items?.length) return null;
            const shown = searching || expanded[group.id] ? items : items.slice(0, EXAMPLE_LIMIT);
            const hidden = items.length - shown.length;
            return (
              <section className='nm-cap-group' key={group.id} aria-labelledby={'nm-cap-group-' + group.id}>
                <header className='nm-cap-group-head'>
                  <span className='nm-provider-icon'><Icon name={group.icon} /></span>
                  <div><h3 id={'nm-cap-group-' + group.id}>{langId ? group.label : group.en}</h3><p>{langId ? group.hintId : group.hintEn}</p></div>
                  <span className='nw-count'>{items.length}</span>
                </header>
                <div className='nm-cap-grid'>
                  {shown.map((model) => {
                    const caps = modelCapabilities(model);
                    const kind = modelKind(model);
                    const chat = kind === 'chat';
                    const ready = chat && model.ok === true;
                    const active = model.connectionId === selected?.connection && model.id === selected.model;
                    const assigned = tasks.filter((task) => routing[task.id]?.connectionId === model.connectionId && routing[task.id]?.modelId === model.id);
                    return (
                      <article className={'nm-cap-card' + (active ? ' is-selected' : '')} key={model.connectionId + '::' + model.id}>
                        <div className='nm-cap-card-head'>
                          <span className='nm-cap-icon'><Icon name={group.icon} /></span>
                          <div className='nm-cap-title'>
                            <strong>{model.id}</strong>
                            <small>{model.connection} · {hostOf(model.baseUrl)}{model.on ? '' : ' · ' + L('dijeda', 'paused')}</small>
                          </div>
                          {chat ? (
                            <span className={'nm-cap-state ' + (active ? 'is-active' : ready ? 'is-ready' : model.ok === false ? 'is-failed' : 'is-idle')}>
                              {active ? L('Aktif', 'Active') : ready ? L('Siap chat', 'Chat ready') : model.ok === false ? L('Probe gagal', 'Probe failed') : L('Belum dites', 'Not tested')}
                            </span>
                          ) : (
                            <span className='nm-cap-state is-passive'>{L('Non-chat', 'Non-chat')}</span>
                          )}
                        </div>
                        <div className='nm-cap-badges'>
                          {caps.map((cap: CapabilityKey) => (
                            <span className='nm-cap-badge' data-cap={cap} key={cap}>
                              <Icon name={CAPABILITY_LABEL[cap].icon} className='size-3' />
                              {capabilityText(cap, langId)}
                            </span>
                          ))}
                          <span className='nm-cap-confidence'>{confidenceText(model.confidence, langId)}</span>
                        </div>
                        {chat && !ready && model.note && (
                          <p className='nm-cap-note'>{model.ok === false ? model.note : L('Probe chat belum dijalankan untuk model ini.', 'The chat probe has not run for this model yet.')}</p>
                        )}
                        {chat && ready && (
                          <div className='nm-cap-actions'>
                            <button type='button' aria-pressed={active} className={'nm-cap-use' + (active ? ' is-active' : '')} onClick={() => choose(model.connectionId, model.id)}>
                              <Icon name={active ? 'check' : 'spark'} className='size-3.5' />
                              {active ? L('Model aktif', 'Active model') : L('Gunakan model', 'Use model')}
                            </button>
                            <details className='nm-route-menu'>
                              <summary>{L('Atur tugas', 'Assign task')}{assigned.length ? ' · ' + assigned.length : ''}</summary>
                              <div>
                                {tasks.map((task) => {
                                  const isDefault = routing[task.id]?.connectionId === model.connectionId && routing[task.id]?.modelId === model.id;
                                  return <button type='button' key={task.id} className={isDefault ? 'is-default' : ''} aria-pressed={isDefault} onClick={() => assignTask(task.id, model.connectionId, model.id)}>{task.label}{isDefault ? ' · ' + L('Bawaan', 'Default') : ''}</button>;
                                })}
                              </div>
                            </details>
                          </div>
                        )}
                        {!chat && (
                          <p className='nm-cap-note'>{L('Tidak bisa dipilih lewat chat; terdaftar untuk inventaris kapabilitas.', 'Not selectable as chat; listed for capability inventory.')}</p>
                        )}
                      </article>
                    );
                  })}
                </div>
                {hidden > 0 && (
                  <button type='button' className='nm-cap-more' onClick={() => setExpanded((state) => ({ ...state, [group.id]: true }))}>
                    {L(`Tampilkan ${hidden} model lainnya`, `Show ${hidden} more models`)}
                    <Icon name='chevron' className='size-3.5' />
                  </button>
                )}
              </section>
            );
          })}
        </section>

        <p className='nw-footnote'>
          {L(
            'Pemilihan model disimpan di browser ini. Deteksi memakai metadata provider bila tersedia atau pola nama model, jadi belum tentu terbukti sampai dipakai. Probe hanya menguji endpoint chat; kapabilitas gambar, video, audio, dan embedding tidak diuji langsung di sini.',
            'Model selection is stored in this browser. Detection uses provider metadata when available or model name patterns, so it is not proof until used. The probe only tests the chat endpoint; image, video, audio, and embedding capabilities are not directly tested here.',
          )}
        </p>
      </section>
    </WorkspaceShell>
  );
}
