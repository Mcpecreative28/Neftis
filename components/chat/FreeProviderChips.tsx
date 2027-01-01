'use client';

import { FREE_PROVIDER_PRESETS } from '@/lib/ai/free-providers';

type Props = {
  onPick: (preset: { baseUrl: string; model: string; name: string; format?: 'openai' | 'anthropic' | 'gemini' }) => void;
  locale?: 'id' | 'en';
};

export function FreeProviderChips({ onPick, locale = 'id' }: Props) {
  const quick = FREE_PROVIDER_PRESETS.filter((preset) => preset.group !== 'provider');
  const providers = FREE_PROVIDER_PRESETS.filter((preset) => preset.group === 'provider');
  const title = locale === 'id' ? 'Preset gratis & lokal' : 'Free & local presets';
  const other = locale === 'id' ? 'Provider lain: Anthropic, OpenAI, Gemini, DeepSeek…' : 'More providers: Anthropic, OpenAI, Gemini, DeepSeek…';
  return (
    <div className="nf-free-presets">
      <div className="nf-free-presets-title">{title}</div>
      <div className="nf-free-presets-row">
        {quick.map((preset) => (
          <button
            key={preset.id}
            type="button"
            title={preset.note}
            className={"nf-free-preset" + (preset.id === 'free-claude-code' ? ' is-featured' : '')}
            onClick={() => onPick({ baseUrl: preset.baseUrl, model: preset.model, name: preset.name, format: preset.format })}
          >
            {preset.name}
            {preset.group === 'free' && <span aria-hidden="true">· free</span>}
          </button>
        ))}
      </div>
      <select
        className="nf-free-provider-select"
        aria-label={other}
        value=""
        onChange={(event) => {
          const preset = providers.find((item) => item.id === event.target.value);
          if (preset) onPick({ baseUrl: preset.baseUrl, model: preset.model, name: preset.name, format: preset.format });
        }}
      >
        <option value="">{other}</option>
        {providers.map((preset) => <option key={preset.id} value={preset.id}>{preset.name}</option>)}
      </select>
    </div>
  );
}
