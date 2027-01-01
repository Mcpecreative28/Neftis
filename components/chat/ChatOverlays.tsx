'use client';

import { Dropdown, primary, type Opt } from './ui';
import { Icon } from './icons';
import { Sheet } from '@/components/ui/sheet';
import type { T } from './i18n';
import type { Level, Msg } from './types';

export default function ChatOverlays({
  detailMessage, quickSettingsOpen, onCloseDetails, onCloseQuickSettings,
  lang, t, hasPrimaryConnection, modelValue, modelOptions, onModelChange,
  onConnect, level, thinkOptions, onLevelChange, onThemeChange,
  localePreference, onLocaleChange, authPending, signedIn,
}: {
  detailMessage: Msg | null;
  quickSettingsOpen: boolean;
  onCloseDetails: () => void;
  onCloseQuickSettings: () => void;
  lang: string;
  t: T;
  hasPrimaryConnection: boolean;
  modelValue: string;
  modelOptions: Opt[];
  onModelChange: (value: string) => void;
  onConnect: () => void;
  level: Level;
  thinkOptions: Opt[];
  onLevelChange: (value: string) => void;
  onThemeChange: (theme: 'light' | 'dark' | 'system') => void;
  localePreference: string;
  onLocaleChange: (locale: 'system' | 'id' | 'en') => void;
  authPending: boolean;
  signedIn: boolean;
}) {
  return (
    <>
      <Sheet open={Boolean(detailMessage)} onClose={onCloseDetails} side='bottom' title={t('responseDetails')} className='max-h-[85dvh] rounded-t-2xl'>
        {detailMessage?.stats && (
          <div className='grid gap-4'>
            {detailMessage.stats.source === 'estimated' && <p className='rounded-[14px] border border-[var(--line)] bg-[var(--surface-2)] px-3 py-2 text-xs text-[var(--muted)]'>{lang.toLowerCase().startsWith('id') ? 'Perkiraan token berbasis teks; provider tidak mengirim metadata penggunaan.' : 'Token estimate based on text because the provider did not return usage metadata.'}</p>}
            <div className='grid grid-cols-2 gap-2 sm:grid-cols-4'>
              <div className='rounded-[16px] border border-[var(--line-soft)] bg-[color-mix(in_srgb,var(--surface-2)_72%,transparent)] p-3'><span className='block text-xs text-[var(--muted)]'>{t('latency')}</span><strong className='mt-1 block text-base tabular-nums'>{new Intl.NumberFormat(lang, { maximumFractionDigits: 2 }).format(detailMessage.stats.ms / 1000)} {t('secondsShort')}</strong></div>
              <div className='rounded-[16px] border border-[var(--line-soft)] bg-[color-mix(in_srgb,var(--surface-2)_72%,transparent)] p-3'><span className='block text-xs text-[var(--muted)]'>{t('route')}</span><strong className='mt-1 block break-words text-sm'>{detailMessage.stats.via}</strong></div>
              <div className='rounded-[16px] border border-[var(--line-soft)] bg-[color-mix(in_srgb,var(--surface-2)_72%,transparent)] p-3'><span className='block text-xs text-[var(--muted)]'>{t('inputTokens')}</span><strong className='mt-1 block text-base tabular-nums'>{new Intl.NumberFormat(lang).format(detailMessage.stats.inTok)}</strong></div>
              <div className='rounded-[16px] border border-[var(--line-soft)] bg-[color-mix(in_srgb,var(--surface-2)_72%,transparent)] p-3'><span className='block text-xs text-[var(--muted)]'>{t('outputTokens')}</span><strong className='mt-1 block text-base tabular-nums'>{new Intl.NumberFormat(lang).format(detailMessage.stats.outTok)}</strong></div>
            </div>
            {detailMessage.steps?.length ? <div className='grid gap-2'><h3 className='font-mono text-[10px] font-medium uppercase tracking-[.13em] text-[var(--muted)]'>{t('steps')}</h3>{detailMessage.steps.map((step) => <div key={step.id} className='flex min-w-0 items-start justify-between gap-3 rounded-[14px] border border-[var(--line-soft)] p-3'><div className='min-w-0'><strong className='block text-xs'>{step.text}</strong>{step.detail && <p className='mt-1 break-words text-xs text-[var(--muted)]'>{step.detail}</p>}</div><span className='shrink-0 text-xs tabular-nums text-[var(--muted)]'>{step.ms === undefined ? '—' : new Intl.NumberFormat(lang, { maximumFractionDigits: 1 }).format(step.ms / 1000) + ' ' + t('secondsShort')}</span></div>)}</div> : null}
          </div>
        )}
      </Sheet>
      <Sheet open={quickSettingsOpen} onClose={onCloseQuickSettings} side='bottom' title={t('quickSettings')} className='max-h-[85dvh] rounded-t-2xl'>
        <div className='grid gap-4'>
          <section className='grid gap-2'>
            <h3 className='font-mono text-[10px] font-medium uppercase tracking-[.13em] text-[var(--muted)]'>{t('mModel')}</h3>
            {hasPrimaryConnection ? <Dropdown value={modelValue} options={modelOptions} onChange={onModelChange} label={t('mModel')} icon='spark' align='left' up /> : <button type='button' onClick={onConnect} className={primary + ' nf-model-connect'}><Icon name='key' className='size-4' /><span>{t('connect')}</span></button>}
            {signedIn && hasPrimaryConnection && <button type='button' onClick={onConnect} className='nf-quick-connect inline-flex min-h-10 items-center justify-center gap-2 rounded-full border border-[var(--line-soft)] px-4 text-[12px] font-medium text-[var(--muted)] transition hover:border-[var(--accent-border)] hover:text-[var(--text)]'><Icon name='key' className='size-4' /><span>{t('models')}</span><Icon name='chevron-right' className='size-3.5' /></button>}
          </section>
          <section className='grid gap-2'>
            <h3 className='font-mono text-[10px] font-medium uppercase tracking-[.13em] text-[var(--muted)]'>{t('thinkLevel')}</h3>
            <Dropdown value={level} options={thinkOptions} onChange={onLevelChange} label={t('thinkLevel')} icon='bulb' align='left' up variant='reasoning' />
          </section>
          <section className='grid gap-2'>
            <h3 className='font-mono text-[10px] font-medium uppercase tracking-[.13em] text-[var(--muted)]'>{t('theme')}</h3>
            <div className='flex flex-wrap gap-2'>
              <button type='button' onClick={() => onThemeChange('light')} className='inline-flex min-h-10 items-center gap-2 rounded-full border border-[var(--line-soft)] bg-[color-mix(in_srgb,var(--surface-2)_55%,transparent)] px-4 text-[12.5px] font-medium transition hover:border-[var(--accent)]'><Icon name='sun' className='size-4' />{t('light')}</button>
              <button type='button' onClick={() => onThemeChange('dark')} className='inline-flex min-h-10 items-center gap-2 rounded-full border border-[var(--line-soft)] bg-[color-mix(in_srgb,var(--surface-2)_55%,transparent)] px-4 text-[12.5px] font-medium transition hover:border-[var(--accent)]'><Icon name='moon' className='size-4' />{t('dark')}</button>
              <button type='button' onClick={() => onThemeChange('system')} className='inline-flex min-h-10 items-center gap-2 rounded-full border border-[var(--line-soft)] bg-[color-mix(in_srgb,var(--surface-2)_55%,transparent)] px-4 text-[12.5px] font-medium transition hover:border-[var(--accent)]'><Icon name='monitor' className='size-4' />{t('system')}</button>
            </div>
          </section>
          <section className='grid gap-2'>
            <h3 className='font-mono text-[10px] font-medium uppercase tracking-[.13em] text-[var(--muted)]'>{t('language')}</h3>
            <div className='flex flex-wrap gap-2'>
              {([['system', t('system')], ['id', 'Indonesia'], ['en', 'English']] as const).map(([value, label]) => (
                <button key={value} type='button' onClick={() => onLocaleChange(value)} aria-pressed={localePreference === value} className={'min-h-10 rounded-full border px-4 text-[12.5px] font-medium transition ' + (localePreference === value ? 'border-transparent bg-[color-mix(in_srgb,var(--accent)_14%,var(--surface))] text-[var(--text)]' : 'border-[var(--line-soft)] bg-[color-mix(in_srgb,var(--surface-2)_55%,transparent)] text-[var(--muted)] hover:text-[var(--text)]')}>{label}</button>
              ))}
            </div>
          </section>
          {!authPending && !signedIn && <a href='/login?next=%2Fdashboard' className={primary + ' mt-1 no-underline'}><Icon name='log-in' className='size-4' />Sign in</a>}
        </div>
      </Sheet>
    </>
  );
}
