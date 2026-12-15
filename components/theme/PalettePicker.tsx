'use client';

import type { CSSProperties } from 'react';
import { useLocale } from '@/components/i18n/LocaleProvider';
import { PALETTE_OPTIONS, useTheme } from './ThemeProvider';

export default function PalettePicker() {
  const { locale } = useLocale();
  const { palette, setPalette } = useTheme();
  const title = locale === 'id' ? 'Gaya tema' : 'Theme style';
  const current = PALETTE_OPTIONS.find((item) => item.id === palette);

  return (
    <div className='ns-palette'>
      <div className='ns-accent-heading'><strong>{title}</strong><span>{current?.label}</span></div>
      <div className='ns-palette-grid' role='group' aria-label={title}>
        {PALETTE_OPTIONS.map((item) => (
          <button
            key={item.id}
            type='button'
            className={palette === item.id ? 'is-active' : ''}
            aria-pressed={palette === item.id}
            onClick={() => setPalette(item.id)}
            style={{ '--pl-light': item.light, '--pl-dark': item.dark, '--pl-accent': item.accent } as CSSProperties}
          >
            <span className='ns-palette-swatch' aria-hidden='true'><i /></span>
            <strong>{item.label}</strong>
            <small>{item.hint[locale]}</small>
          </button>
        ))}
      </div>
    </div>
  );
}
