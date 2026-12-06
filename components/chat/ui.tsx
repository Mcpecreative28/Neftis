'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Icon } from './icons';

export type Opt = { value: string; label: string; hint?: string; disabled?: boolean; mark?: 'ok' | 'lock' };
export type Toast = { id: string; text: string; action?: { label: string; run: () => void } };

export const field = 'w-full rounded-xl border border-[var(--line)] bg-[var(--panel2)] px-3.5 py-2.5 text-[var(--fg)] placeholder:text-[var(--mute)]/70 transition focus:border-[var(--acc)] focus:ring-4 focus:ring-[var(--acc)]/15';
export const primary = 'nf-grad inline-flex items-center gap-2 rounded-xl px-4 py-2.5 font-semibold text-[var(--accfg)]! shadow-lg shadow-[var(--acc)]/25 transition hover:brightness-110 active:scale-[.98] disabled:opacity-40';
export const ghost = 'inline-flex items-center gap-2 rounded-xl border border-[var(--line)] bg-[var(--panel2)] px-4 py-2.5 text-[var(--fg)]! transition hover:border-[var(--acc)] disabled:opacity-50';

/** Custom select. Replaces the browser select so the list matches the app. */
export function Dropdown({
  value, options, onChange, label, icon, up = false, align = 'left', searchLabel = 'Search', variant = 'default',
}: {
  value: string; options: Opt[]; onChange: (v: string) => void; label: string; icon?: string; up?: boolean; align?: 'left' | 'right'; searchLabel?: string; variant?: 'default' | 'reasoning';
}) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); };
  }, [open]);

  const cur = options.find((o) => o.value === value);
  const shown = q ? options.filter((o) => (o.label + ' ' + (o.hint ?? '')).toLowerCase().includes(q.toLowerCase())) : options;
  return (
    <div ref={ref} className='relative min-w-0'>
      <button
        type='button' aria-haspopup='listbox' aria-expanded={open} aria-label={label}
        onClick={() => { setOpen((o) => !o); setQ(''); }}
        className={'nf-select-trigger flex max-w-full items-center gap-2.5 rounded-xl border border-[var(--line)] bg-[var(--panel2)] px-3 text-left text-[13px] text-[var(--fg)]! transition hover:border-[var(--acc)] ' + (variant === 'reasoning' ? 'h-11 min-w-[142px] sm:min-w-[164px]' : 'h-10')}
      >
        {icon && <Icon name={icon} className='size-4 shrink-0 text-[var(--acc)]' />}
        <span className='min-w-0 flex-1 truncate'>{cur?.label ?? '-'}</span>
        {variant === 'reasoning' && <span className='nf-select-indicator' aria-hidden='true' />}
        <Icon name='chevron' className={'size-4 shrink-0 opacity-60 transition ' + (open ? 'rotate-180' : '')} />
      </button>
      {open && (
        <div className={'nf-pop nf-select-menu absolute z-50 ' + (variant === 'reasoning' ? 'w-[min(20rem,calc(100vw-24px))] max-w-[calc(100vw-24px)] ' : 'w-72 max-w-[calc(100vw-24px)] ') + 'rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-1.5 shadow-2xl shadow-black/20 ' + (up ? 'bottom-full mb-2 ' : 'top-full mt-2 ') + (align === 'right' ? 'right-0' : 'left-0')}>
          {variant === 'reasoning' && <div className='px-3 pb-2 pt-2'><div className='text-[11px] font-semibold uppercase tracking-[.12em] text-[var(--mute)]'>{label}</div><div className='mt-1 text-xs text-[var(--mute)]'> {cur?.hint ?? ''}</div></div>}
          {options.length > 10 && (
            <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder={searchLabel} className='mb-1 w-full rounded-xl border border-[var(--line)] bg-[var(--panel2)] px-3 py-2 text-sm text-[var(--fg)]' />
          )}
          <div role='listbox' className='max-h-64 overflow-auto'>
            {shown.map((o) => (
              <button
                key={o.value} type='button' role='option' aria-selected={o.value === value} disabled={o.disabled}
                onClick={() => { onChange(o.value); setOpen(false); }}
                className={'nf-select-option flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left text-[13px] text-[var(--fg)]! transition hover:bg-[var(--panel2)] disabled:opacity-45 disabled:hover:bg-transparent ' + (o.value === value ? 'bg-[var(--panel2)]' : '')}
              >
                <span className='min-w-0'>
                  <span className='block truncate'>{o.label}</span>
                  {o.hint && <span className='block truncate text-[11px] text-[var(--mute)]'>{o.hint}</span>}
                </span>
                {o.mark === 'lock' ? <Icon name='lock' className='size-4 shrink-0 text-[var(--mute)]' /> : o.value === value || o.mark === 'ok' ? <Icon name='check' className='size-4 shrink-0 text-[var(--acc2)]' /> : null}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/** Custom on/off switch. Replaces the browser checkbox. */
export function Switch({ on, onChange, label }: { on: boolean; onChange: () => void; label: string }) {
  return (
    <button
      type='button' role='switch' aria-checked={on} aria-label={label} onClick={onChange}
      className={'relative h-6 w-11 shrink-0 rounded-full border transition ' + (on ? 'nf-grad border-transparent' : 'border-[var(--line)] bg-[var(--panel2)]')}
    >
      <span className={'absolute top-0.5 size-5 rounded-full bg-white shadow transition-all ' + (on ? 'left-[22px]' : 'left-0.5')} />
    </button>
  );
}

export function IconBtn({ label, onClick, children, active = false }: { label: string; onClick: () => void; children: ReactNode; active?: boolean }) {
  return (
    <button type='button' aria-label={label} data-tip={label} onClick={onClick} className={'grid size-8 shrink-0 place-items-center rounded-lg transition hover:bg-[var(--panel2)] ' + (active ? 'text-[var(--acc)]!' : 'text-[var(--mute)]! hover:text-[var(--fg)]!')}>
      {children}
    </button>
  );
}

/** In-app notifications. Replaces browser alerts. */
export function ToastStack({ items, onClose }: { items: Toast[]; onClose: (id: string) => void }) {
  return (
    <div className='pointer-events-none absolute inset-x-0 bottom-28 z-[80] flex flex-col items-center gap-2 px-3' aria-live='polite'>
      {items.map((x) => (
        <div key={x.id} className='nf-pop pointer-events-auto flex max-w-md items-center gap-3 rounded-2xl border border-[var(--line)] bg-[var(--panel)] px-4 py-2.5 text-sm shadow-2xl shadow-black/40'>
          <span className='[overflow-wrap:anywhere]'>{x.text}</span>
          {x.action && (
            <button onClick={() => { x.action?.run(); onClose(x.id); }} className='shrink-0 font-semibold text-[var(--acc)]!'>{x.action.label}</button>
          )}
        </div>
      ))}
    </div>
  );
}

export function Panel({ title, sub, children }: { title: string; sub?: string; children: ReactNode }) {
  return (
    <div className='nf-rise mx-auto flex w-full max-w-xl flex-col gap-4 overflow-y-auto px-4 py-6'>
      <div>
        <h2 className='nf-gradtext text-2xl font-semibold tracking-tight'>{title}</h2>
        {sub && <p className='mt-1 text-sm text-[var(--mute)]'>{sub}</p>}
      </div>
      {children}
    </div>
  );
}
