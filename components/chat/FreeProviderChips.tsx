'use client';

import { useMemo, useState } from 'react';
import { Icon } from '@/components/chat/icons';
import { FREE_PROVIDER_PRESETS, type FreeProviderPreset } from '@/lib/ai/free-providers';

type Props = {
  onPick: (preset: { baseUrl: string; model: string; name: string; format?: 'openai' | 'anthropic' | 'gemini' }) => void;
  locale?: 'id' | 'en';
};

type Filter = 'all' | 'free' | 'local' | 'provider';

const COPY = {
  id: {
    title: 'Preset cepat: gratis & lokal',
    catalog: 'Jelajahi katalog provider',
    catalogHint: 'Endpoint & contoh model dari katalog Free Claude Code, ditambah preset Neftis. API key tetap milikmu; Neftis tidak membundel kunci gratis.',
    search: 'Cari provider, host, atau model…',
    empty: 'Tidak ada provider yang cocok.',
    docs: 'API key / docs',
    all: 'Semua',
    free: 'Gratis',
    local: 'Lokal',
    provider: 'Cloud',
    noModel: 'Isi model manual / deteksi',
    pickedCloud: 'Preset terisi. Tempel API key milikmu, lalu verifikasi.',
    pickedLocal: 'Preset lokal terisi. Pastikan server di perangkatmu berjalan.',
    open: 'Buka katalog provider',
    close: 'Tutup katalog provider',
    count: (n: number) => `${n} preset`,
  },
  en: {
    title: 'Quick presets: free & local',
    catalog: 'Browse provider catalog',
    catalogHint: 'Endpoints and example models from the Free Claude Code catalog, plus Neftis presets. Keys stay yours; Neftis does not bundle free credentials.',
    search: 'Search providers, hosts, or models…',
    empty: 'No matching provider.',
    docs: 'API key / docs',
    all: 'All',
    free: 'Free',
    local: 'Local',
    provider: 'Cloud',
    noModel: 'Enter model manually / detect',
    pickedCloud: 'Preset filled. Paste your own API key, then verify.',
    pickedLocal: 'Local preset filled. Make sure the server on your device is running.',
    open: 'Open provider catalog',
    close: 'Close provider catalog',
    count: (n: number) => `${n} presets`,
  },
} as const;

function shortBase(url: string) {
  return url.replace(/^https?:\/\//, '').replace(/\/$/, '');
}

export function FreeProviderChips({ onPick, locale = 'id' }: Props) {
  const L = COPY[locale];
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const [picked, setPicked] = useState<FreeProviderPreset | null>(null);
  const quick = FREE_PROVIDER_PRESETS.filter((preset) => preset.group !== 'provider');
  const providerCount = FREE_PROVIDER_PRESETS.filter((preset) => preset.group === 'provider').length;

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const list = FREE_PROVIDER_PRESETS.filter((preset) => filter === 'all' || preset.group === filter);
    if (!needle) return list;
    return list.filter((preset) => `${preset.name} ${preset.baseUrl} ${preset.model} ${preset.note}`.toLowerCase().includes(needle));
  }, [filter, query]);

  const choose = (preset: FreeProviderPreset) => {
    onPick({ baseUrl: preset.baseUrl, model: preset.model, name: preset.name, format: preset.format });
    setPicked(preset);
    setOpen(false);
  };

  return (
    <div className="nf-free-presets">
      <div className="nf-free-presets-title">{L.title}</div>
      <div className="nf-free-presets-row">
        {quick.map((preset) => (
          <button
            key={preset.id}
            type="button"
            title={preset.note}
            className={'nf-free-preset' + (preset.id === 'free-claude-code' ? ' is-featured' : '')}
            onClick={() => choose(preset)}
          >
            {preset.name}
            {preset.group === 'free' && <span aria-hidden="true">· free</span>}
          </button>
        ))}
      </div>

      <button
        type="button"
        className={'nf-free-catalog-toggle' + (open ? ' is-open' : '')}
        aria-expanded={open}
        aria-controls="nf-provider-catalog"
        onClick={() => setOpen((value) => !value)}
      >
        <span className="nf-free-catalog-toggle-copy">
          <Icon name="globe" className="size-4" />
          <span>{open ? L.close : L.catalog}</span>
          <em>{L.count(FREE_PROVIDER_PRESETS.length)}</em>
        </span>
        <Icon name={open ? 'chevron-up' : 'chevron-down'} className="size-4" />
      </button>

      {picked && !open && (
        <p className="nf-free-picked" role="status">
          <Icon name="check" className="size-3.5" />
          <span><strong>{picked.name}</strong> · {picked.local ? L.pickedLocal : L.pickedCloud}</span>
        </p>
      )}

      {open && (
        <div
          id="nf-provider-catalog"
          className="nf-provider-catalog"
          role="region"
          aria-label={L.catalog}
          onKeyDown={(event) => { if (event.key === 'Escape') setOpen(false); }}
        >
          <p className="nf-provider-catalog-note">
            <Icon name="lock" className="size-3.5" />
            <span>{L.catalogHint}</span>
          </p>
          <div className="nf-provider-catalog-tools">
            <label className="nf-provider-catalog-search">
              <Icon name="search" className="size-4" />
              <input
                autoFocus
                type="search"
                value={query}
                placeholder={L.search}
                aria-label={L.search}
                spellCheck={false}
                autoComplete="off"
                onChange={(event) => setQuery(event.target.value)}
              />
              {query && (
                <button type="button" aria-label="Clear search" onClick={() => setQuery('')}><Icon name="x" className="size-3.5" /></button>
              )}
            </label>
            <div className="nf-provider-catalog-tabs" role="tablist" aria-label={L.catalog}>
              {([
                ['all', L.all, FREE_PROVIDER_PRESETS.length],
                ['free', L.free, FREE_PROVIDER_PRESETS.filter((p) => p.group === 'free').length],
                ['local', L.local, FREE_PROVIDER_PRESETS.filter((p) => p.group === 'local').length],
                ['provider', L.provider, providerCount],
              ] as Array<[Filter, string, number]>).map(([id, name, count]) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={filter === id}
                  className={'nf-provider-catalog-tab' + (filter === id ? ' is-active' : '')}
                  onClick={() => setFilter(id)}
                >
                  {name}<span>{count}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="nf-provider-catalog-list">
            {visible.length === 0 && <p className="nf-provider-catalog-empty">{L.empty}</p>}
            {visible.map((preset) => (
              <div className="nf-provider-catalog-item" key={preset.id}>
                <button type="button" className="nf-provider-catalog-pick" onClick={() => choose(preset)} title={preset.note}>
                  <span className="nf-provider-catalog-item-head">
                    <strong>{preset.name}</strong>
                    <span className={'nf-provider-badge is-' + preset.group}>{preset.group === 'provider' ? L.provider : preset.group === 'local' ? L.local : L.free}</span>
                  </span>
                  <code className="nf-provider-catalog-model">{preset.model || L.noModel}</code>
                  <span className="nf-provider-catalog-base">{shortBase(preset.baseUrl)}</span>
                </button>
                {preset.docs && (
                  <a
                    className="nf-provider-catalog-docs"
                    href={preset.docs}
                    target="_blank"
                    rel="noreferrer noopener"
                    aria-label={`${L.docs}: ${preset.name}`}
                  >
                    {L.docs}<Icon name="external-link" className="size-3" />
                  </a>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
