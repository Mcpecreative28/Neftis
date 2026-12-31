'use client';

import { FREE_PROVIDER_PRESETS } from '@/lib/ai/free-providers';

type Props = {
  onPick: (preset: { baseUrl: string; model: string; name: string }) => void;
  locale?: 'id' | 'en';
};

export function FreeProviderChips({ onPick, locale = 'id' }: Props) {
  const title = locale === 'id' ? 'Preset gratis / lokal' : 'Free / local presets';
  return (
    <div className="nf-free-presets" style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 12 }}>
      <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.08em', color: 'var(--muted)', textTransform: 'uppercase' }}>
        {title}
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        {FREE_PROVIDER_PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            title={p.note}
            onClick={() => onPick({ baseUrl: p.baseUrl, model: p.model, name: p.name })}
            style={{
              borderRadius: 'var(--radius-pill)',
              border: '1px solid var(--line)',
              background: 'var(--surface)',
              padding: '8px 12px',
              fontSize: 12,
              fontWeight: 600,
              color: 'var(--text)',
              cursor: 'pointer',
            }}
          >
            {p.name}
          </button>
        ))}
      </div>
    </div>
  );
}
