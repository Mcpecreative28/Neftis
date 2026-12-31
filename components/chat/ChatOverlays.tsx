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
            {detailMessage.stats.source === 'estimated' && <p className='rounded-lg border border-[var(--line)] bg-[var(--surface-2)] px-3 py-2 text-xs text-[var(--muted)]'>{lang.toLowerCase().startsWith('id') ? 'Perkiraan token berbasis teks; provider tidak mengirim metadata penggunaan.' : 'Token estimate based on text because the provider did not return usage metadata.'}</p>}
            {detailMessage.stats.source === 'estimated' && <p className='rounded-lg border border-[var(--line)] bg-[var(--surface-2)] px-3 py-2 text-xs text-[var(--muted)]'>{lang.toLowerCase().startsWith('id') ? 'Perkiraan token berbasis teks; provider tidak mengirim metadata penggunaan.' : 'Token estimate based on text because the provider did not return usage metadata.'}</p>}
            <div className='grid grid-cols-2 gap-2 sm:grid-cols-4'>
              <div className='rounded-xl border border-[var(--line)] bg-[var(--surface-2)] p-3'><span className='block text-xs text-[var(--muted)]'>{t('latency')}</span><strong className='mt-1 block text-base tabular-nums'>{new Intl.NumberFormat(lang, { maximumFractionDigits: 2 }).format(detailMessage.stats.ms / 1000)} {t('secondsShort')}</strong></div>
              <div className='rounded-xl border border-[var(--line)] bg-[var(--surface-2)] p-3'><span className='block text-xs text-[var(--muted)]'>{t('route')}</span><strong className='mt-1 block break-words text-sm'>{detailMessage.stats.via}</strong></div>
              <div className='rounded-xl border border-[var(--line)] bg-[var(--surface-2)] p-3'><span className='block text-xs text-[var(--muted)]'>{t('inputTokens')}</span><strong className='mt-1 block text-base tabular-nums'>{new Intl.NumberFormat(lang).format(detailMessage.stats.inTok)}</strong></div>
              <div className='rounded-xl border border-[var(--line)] bg-[var(--surface-2)] p-3'><span className='block text-xs text-[var(--muted)]'>{t('outputTokens')}</span><strong className='mt-1 block text-base tabular-nums'>{new Intl.NumberFormat(lang).format(detailMessage.stats.outTok)}</strong></div>
            </div>
            {detailMessage.steps?.length ? <div className='grid gap-2'><h3 className='text-sm font-semibold'>{t('steps')}</h3>{detailMessage.steps.map((step) => <div key={step.id} className='flex min-w-0 items-start justify-between gap-3 rounded-lg border border-[var(--line)] p-3'><div className='min-w-0'><strong className='block text-xs'>{step.text}</strong>{step.detail && <p className='mt-1 break-words text-xs text-[var(--muted)]'>{step.detail}</p>}</div><span className='shrink-0 text-xs tabular-nums text-[var(--muted)]'>{step.ms === undefined ? '—' : new Intl.NumberFormat(lang, { maximumFractionDigits: 1 }).format(step.ms / 1000) + ' ' + t('secondsShort')}</span></div>)}</div> : null}
          </div>
        )}
      </Sheet>
      <Sheet open={quickSettingsOpen} onClose={onCloseQuickSettings} side='bottom' title={t('quickSettings')} className='max-h-[85dvh] rounded-t-2xl'>
        <div className='grid gap-4'>
          <section className='grid gap-2'>
            <h3 className='text-sm font-semibold'>{t('mModel')}</h3>
            {hasPrimaryConnection ? <Dropdown value={modelValue} options={modelOptions} onChange={onModelChange} label={t('mModel')} icon='spark' align='left' up /> : <button type='button' onClick={onConnect} className={primary + ' nf-model-connect'}><Icon name='key' className='size-4' /><span>{t('connect')}</span></button>}
          </section>
          <section className='grid gap-2'>
            <h3 className='text-sm font-semibold'>{t('thinkLevel')}</h3>
            <Dropdown value={level} options={thinkOptions} onChange={onLevelChange} label={t('thinkLevel')} icon='bulb' align='left' up variant='reasoning' />
          </section>
          <section className='grid gap-2'>
            <h3 className='text-sm font-semibold'>{t('theme')}</h3>
            <div className='flex flex-wrap gap-2'>
              <button type='button' onClick={() => onThemeChange('light')} className='min-h-10 rounded-lg border border-[var(--line)] px-3 text-sm'>{t('light')}</button>
              <button type='button' onClick={() => onThemeChange('dark')} className='min-h-10 rounded-lg border border-[var(--line)] px-3 text-sm'>{t('dark')}</button>
              <button type='button' onClick={() => onThemeChange('system')} className='min-h-10 rounded-lg border border-[var(--line)] px-3 text-sm'>{t('system')}</button>
            </div>
          </section>
          <section className='grid gap-2'>
            <h3 className='text-sm font-semibold'>{t('language')}</h3>
            <div className='flex flex-wrap gap-2'>
              <button type='button' onClick={() => onLocaleChange('system')} aria-pressed={localePreference === 'system'} className='min-h-10 rounded-lg border border-[var(--line)] px-3 text-sm'>{t('system')}</button>
              <button type='button' onClick={() => onLocaleChange('id')} aria-pressed={localePreference === 'id'} className='min-h-10 rounded-lg border border-[var(--line)] px-3 text-sm'>Indonesia</button>
              <button type='button' onClick={() => onLocaleChange('en')} aria-pressed={localePreference === 'en'} className='min-h-10 rounded-lg border border-[var(--line)] px-3 text-sm'>English</button>
            </div>
          </section>
          {!authPending && <a href={signedIn ? '/settings' : '/login?next=%2Fdashboard'} className='flex min-h-11 items-center justify-center gap-2 rounded-lg border border-[var(--line)] px-3 text-sm font-medium'><Icon name='settings' className='size-4' />{signedIn ? 'Settings' : 'Sign in'}</a>}
        </div>
      </Sheet>
    </>
  );
}
