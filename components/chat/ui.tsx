'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from './icons';
import { BentoGrid, WorkspacePageHeader } from '@/components/workspace/WorkspaceShell';

export type Opt = { value: string; label: string; hint?: string; disabled?: boolean; mark?: 'ok' | 'lock' };
export type Toast = { id: string; text: string; action?: { label: string; run: () => void } };

export const field = 'w-full rounded-[14px] border border-[color-mix(in_srgb,var(--line)_70%,transparent)] bg-[color-mix(in_srgb,var(--panel2)_70%,transparent)] px-3.5 py-2.5 text-[13px] leading-6 text-[var(--fg)] placeholder:text-[color-mix(in_srgb,var(--mute)_80%,transparent)] transition focus:border-[var(--acc)] focus:bg-[var(--panel)] focus:ring-[3px] focus:ring-[color-mix(in_srgb,var(--acc)_15%,transparent)] focus:outline-none';
export const primary = 'nf-grad inline-flex min-h-[42px] items-center justify-center gap-2 rounded-full px-5 text-[13px] font-semibold text-[var(--accfg)]! shadow-none transition hover:brightness-105 active:scale-[.99] disabled:opacity-40';
export const ghost = 'inline-flex min-h-[42px] items-center justify-center gap-2 rounded-full border border-[color-mix(in_srgb,var(--line)_70%,transparent)] bg-transparent px-4 text-[13px] font-medium text-[var(--fg)]! transition hover:border-[var(--acc-border)] hover:bg-[color-mix(in_srgb,var(--panel2)_75%,transparent)] disabled:opacity-50';

/** Custom select. Replaces the browser select so the list matches the app. */
export function Dropdown({
  value, options, onChange, label, icon, up = false, align = 'left', searchLabel = 'Search', variant = 'default', fullWidth = false,
}: {
  value: string; options: Opt[]; onChange: (v: string) => void; label: string; icon?: string; up?: boolean; align?: 'left' | 'right'; searchLabel?: string; variant?: 'default' | 'reasoning'; fullWidth?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const [query, setQuery] = useState('');
  const searchRef = useRef<HTMLInputElement>(null);
  const ref = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [pos, setPos] = useState<{ left: number; top: number; width: number; up: boolean; maxHeight: number } | null>(null);
  const [themeVars, setThemeVars] = useState<CSSProperties>({});
  const closeTimer = useRef<number | null>(null);
  const close = useCallback(() => {
    if (closing) return;
    setClosing(true);
    if (closeTimer.current !== null) window.clearTimeout(closeTimer.current);
    closeTimer.current = window.setTimeout(() => {
      setOpen(false);
      setClosing(false);
      setQuery('');
      closeTimer.current = null;
    }, 150);
  }, [closing]);

  useEffect(() => () => {
    if (closeTimer.current !== null) window.clearTimeout(closeTimer.current);
  }, []);

  useEffect(() => {
    if (!open) return;
    const sync = () => {
      const r = triggerRef.current?.getBoundingClientRect();
      if (!r) return;
      const viewportHeight = window.visualViewport?.height ?? window.innerHeight;
      const width = Math.min(fullWidth ? r.width : 320, window.innerWidth - 24);
      const left = Math.max(12, Math.min(window.innerWidth - width - 12, align === 'right' ? r.right - width : r.left));
      const above = Math.max(0, r.top - 12);
      const below = Math.max(0, viewportHeight - r.bottom - 12);
      const placeUp = up ? above >= 120 || above > below : below < 220 && above > below;
      const available = placeUp ? above : below;
      const maxHeight = Math.max(80, Math.min(320, viewportHeight * 0.38, available));
      setPos({ left, top: placeUp ? r.top - 8 : r.bottom + 8, width, up: placeUp, maxHeight });
    };
    const onDown = (e: PointerEvent) => {
      const n = e.target as Node;
      if (!menuRef.current?.contains(n) && !triggerRef.current?.contains(n)) close();
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    const onScroll = (e: Event) => {
      const target = e.target;
      if (target instanceof Node && menuRef.current?.contains(target)) return;
      sync();
    };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    window.addEventListener('resize', sync);
    window.addEventListener('scroll', onScroll, true);
    window.visualViewport?.addEventListener('resize', sync);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', sync);
      window.removeEventListener('scroll', onScroll, true);
      window.visualViewport?.removeEventListener('resize', sync);
    };
  }, [open, fullWidth, align, up, close]);

  const cur = options.find((o) => o.value === value);
  const searchable = options.length >= 8;
  const shownOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!searchable || !q) return options;
    return options.filter((o) => `${o.label} ${o.hint ?? ''} ${o.value}`.toLowerCase().includes(q));
  }, [options, query, searchable]);

  useEffect(() => {
    if (!open || !searchable) return;
    const id = requestAnimationFrame(() => searchRef.current?.focus());
    return () => cancelAnimationFrame(id);
  }, [open, searchable]);
  // Portal to the viewport and copy the active workspace theme tokens onto the menu.
  const host = typeof document !== 'undefined' ? document.body : null;
  return (
    <div ref={ref} className='relative min-w-0'>
      <button
        type='button' aria-haspopup='listbox' aria-expanded={open && !closing} aria-label={label}
        ref={triggerRef}
        onClick={() => {
          if (open) { if (!closing) close(); return; }
          const r = triggerRef.current?.getBoundingClientRect();
          if (!r) return;
          const themeRoot = triggerRef.current?.closest('.nf');
          const vars = themeRoot ? Object.fromEntries(['--bg','--panel','--panel2','--line','--fg','--mute','--acc','--acc2','--acc3','--accfg'].map((key) => [key, getComputedStyle(themeRoot).getPropertyValue(key).trim()])) : {};
          setThemeVars(vars as CSSProperties);
          setClosing(false);
          const viewportHeight = window.visualViewport?.height ?? window.innerHeight;
          const width = Math.min(fullWidth ? r.width : 320, window.innerWidth - 24);
          const left = Math.max(12, Math.min(window.innerWidth - width - 12, align === 'right' ? r.right - width : r.left));
          const above = Math.max(0, r.top - 12);
          const below = Math.max(0, viewportHeight - r.bottom - 12);
          const placeUp = up ? above >= 120 || above > below : below < 220 && above > below;
          const available = placeUp ? above : below;
          const maxHeight = Math.max(80, Math.min(320, viewportHeight * 0.38, available));
          setPos({ left, top: placeUp ? r.top - 8 : r.bottom + 8, width, up: placeUp, maxHeight });
          setOpen(true);
        }}
        className={'nf-select-trigger ' + (open && !closing ? 'is-open ' : '') + 'flex max-w-full items-center gap-2.5 rounded-full border border-[color-mix(in_srgb,var(--line)_65%,transparent)] bg-[color-mix(in_srgb,var(--panel2)_55%,transparent)] px-3.5 text-left text-[13px] text-[var(--fg)]! transition hover:border-[var(--acc-border)] hover:bg-[color-mix(in_srgb,var(--panel2)_80%,transparent)] ' + (variant === 'reasoning' ? 'h-10 min-w-[128px] sm:min-w-[150px]' : 'h-10') + (fullWidth ? ' w-full' : '')}
      >
        {icon && <Icon name={icon} className='size-4 shrink-0 text-[var(--acc)]' />}
        <span className='min-w-0 flex-1 truncate'>{cur?.label ?? '-'}</span>
        {variant === 'reasoning' && <span className='nf-select-indicator' aria-hidden='true' />}
        <Icon name='chevron' className={'nf-select-chevron size-4 shrink-0 opacity-60 ' + (open && !closing ? 'rotate-180' : '')} />
      </button>
      {open && pos && host && createPortal(
        <div ref={menuRef} style={{ ...themeVars, position: 'fixed', left: pos.left, top: pos.top, width: pos.width, maxHeight: pos.maxHeight, transform: pos.up ? 'translateY(-100%)' : undefined, zIndex: 99999 } as CSSProperties} className={'nf-select-menu ' + (pos.up ? 'is-up ' : '') + (align === 'right' ? 'is-align-right ' : '') + (closing ? 'is-closing' : '') + ' rounded-[20px] border border-[color-mix(in_srgb,var(--line)_70%,transparent)] bg-[var(--panel)] p-1.5 text-[var(--fg)] shadow-[0_24px_60px_-24px_rgba(8,6,20,0.5)]'}
          data-state={closing ? 'closing' : 'open'}
        >
          {variant === 'reasoning' && <div className='px-3 pb-2 pt-2'><div className='text-[10px] font-semibold uppercase tracking-[.13em] text-[var(--mute)]'>{label}</div><div className='mt-1 text-xs leading-relaxed text-[var(--mute)]'>{cur?.hint ?? ''}</div></div>}
          {searchable && (
            <div className='mx-1 mb-1.5 flex items-center gap-2 rounded-full border border-[color-mix(in_srgb,var(--line)_60%,transparent)] bg-[color-mix(in_srgb,var(--panel2)_70%,transparent)] px-3'>
              <Icon name='search' className='size-3.5 shrink-0 text-[var(--mute)]' />
              <input
                ref={searchRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && shownOptions[0] && !shownOptions[0].disabled) { e.preventDefault(); onChange(shownOptions[0].value); close(); }
                }}
                placeholder={searchLabel}
                aria-label={searchLabel}
                className='h-9 w-full min-w-0 bg-transparent text-[12.5px] text-[var(--fg)] outline-none placeholder:text-[var(--mute)]'
              />
              {query && <button type='button' aria-label='Clear search' onClick={() => { setQuery(''); searchRef.current?.focus(); }} className='grid size-6 shrink-0 place-items-center rounded-full text-[var(--mute)] hover:bg-[var(--panel2)] hover:text-[var(--fg)]'><Icon name='x' className='size-3.5' /></button>}
            </div>
          )}
          <div role='listbox' style={{ maxHeight: Math.max(56, pos.maxHeight - (variant === 'reasoning' ? 58 : 16) - (searchable ? 46 : 0)), overflowY: 'auto', overscrollBehavior: 'contain', touchAction: 'pan-y' }}>
            {shownOptions.length === 0 && <div className='px-3 py-4 text-center text-[12px] text-[var(--mute)]'>Tidak ada hasil</div>}
            {shownOptions.map((o, index) => <button key={o.value} type='button' role='option' aria-selected={o.value === value} disabled={o.disabled} style={{ '--nf-opt': Math.min(index, 12) } as CSSProperties} onClick={() => { onChange(o.value); close(); }} className={'nf-select-option flex w-full items-center justify-between gap-3 rounded-[13px] px-3 py-2.5 text-left text-[13px] text-[var(--fg)]! transition hover:bg-[color-mix(in_srgb,var(--panel2)_80%,transparent)] disabled:opacity-45 disabled:hover:bg-transparent ' + (o.value === value ? 'bg-[color-mix(in_srgb,var(--acc)_10%,transparent)]' : '')}><span className='min-w-0'><span className='block truncate'>{o.label}</span>{o.hint && <span className='block truncate pt-0.5 text-[11px] text-[var(--mute)]'>{o.hint}</span>}</span>{o.mark === 'lock' ? <Icon name='lock' className='size-4 shrink-0 text-[var(--mute)]' /> : o.value === value || o.mark === 'ok' ? <Icon name='check' className='size-4 shrink-0 text-[var(--acc2)]' /> : null}</button>)}
          </div>
        </div>, host
      )}
    </div>
  );
}

/** Custom on/off switch. Replaces the browser checkbox. */
export function Switch({ on, onChange, label }: { on: boolean; onChange: () => void; label: string }) {
  return (
    <button
      type='button' role='switch' aria-checked={on} aria-label={label} onClick={onChange}
      className={'nf-switch relative h-[22px] w-10 shrink-0 rounded-full border transition ' + (on ? 'is-on border-transparent' : 'border-[color-mix(in_srgb,var(--line)_70%,transparent)] bg-[color-mix(in_srgb,var(--panel2)_80%,transparent)]')}
    >
      <span className={'nf-switch-thumb absolute top-[2px] size-[16px] rounded-full transition-all ' + (on ? 'left-[20px]' : 'left-[3px]')} />
    </button>
  );
}

export function IconBtn({ label, onClick, children, active = false }: { label: string; onClick: () => void; children: ReactNode; active?: boolean }) {
  return (
    <button type='button' aria-label={label} data-tip={label} onClick={onClick} className={'grid size-9 shrink-0 place-items-center rounded-full transition hover:bg-[color-mix(in_srgb,var(--panel2)_80%,transparent)] active:scale-95 ' + (active ? 'text-[var(--acc)]!' : 'text-[var(--mute)]! hover:text-[var(--fg)]!')}>
      {children}
    </button>
  );
}

/** In-app notifications. Replaces browser alerts. */
export function ToastStack({ items, onClose }: { items: Toast[]; onClose: (id: string) => void }) {
  return (
    <div className='pointer-events-none absolute inset-x-0 bottom-28 z-[80] flex flex-col items-center gap-2 px-3' aria-live='polite'>
      {items.map((x) => (
        <div key={x.id} className='nf-pop pointer-events-auto flex max-w-md items-center gap-3 rounded-full border border-[var(--line-soft)] bg-[color-mix(in_srgb,var(--panel)_92%,transparent)] py-2.5 pl-4 pr-3 text-[13px] shadow-[0_18px_40px_-20px_rgba(8,6,20,0.45)] backdrop-blur-[12px]'>
          <span className='[overflow-wrap:anywhere]'>{x.text}</span>
          {x.action && (
            <button onClick={() => { x.action?.run(); onClose(x.id); }} className='shrink-0 rounded-full px-3 py-1 text-[12px] font-semibold text-[var(--acc)]! transition hover:bg-[color-mix(in_srgb,var(--acc)_10%,transparent)]'>{x.action.label}</button>
          )}
        </div>
      ))}
    </div>
  );
}

type SetupStage = 'personality' | 'connectors' | 'skills' | 'plugins' | 'models';
export function Panel({ title, sub, children }: { title: string; sub?: string; children: ReactNode; active?: SetupStage }) {
  return (
    <div className='nf-rise nf-settings-page'>
      <WorkspacePageHeader eyebrow='NEFTIS / CONFIGURATION' title={title} description={sub} />
      <div className='nf-settings-content'><BentoGrid className='nf-settings-bento'>{children}</BentoGrid></div>
    </div>
  );
}
