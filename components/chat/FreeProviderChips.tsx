'use client';

import { FREE_PROVIDER_PRESETS } from '@/lib/ai/free-providers';

type Props = {
  onPick: (preset: { baseUrl: string; model: string; name: string }) => void;
  locale?: 'id' | 'en';
};

export function FreeProviderChips({ onPick, locale = 'id' }: Props) {
  const title = locale === 'id' ? 'Preset gratis / lokal' : 'Free / local presets';
  return (
    <div className="nf-free-presets">
      <div className="nf-free-presets-title">{title}</div>
      <div className="nf-free-presets-row">
        {FREE_PROVIDER_PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            title={p.note}
            className="nf-free-preset"
            onClick={() => onPick({ baseUrl: p.baseUrl, model: p.model, name: p.name })}
          >
            {p.name}
          </button>
        ))}
      </div>
    </div>
  );
}
