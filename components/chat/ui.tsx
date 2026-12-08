'use client';

import { useEffect, useRef, useState, type ReactNode, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from './icons';

export type Opt = { value: string; label: string; hint?: string; disabled?: boolean; mark?: 'ok' | 'lock' };
export type Toast = { id: string; text: string; action?: { label: string; run: () => void } };

export const field = 'w-full rounded-xl border border-[var(--line)] bg-[var(--panel2)] px-3.5 py-2.5 text-[var(--fg)] placeholder:text-[var(--mute)]/70 transition focus:border-[var(--acc)] focus:ring-4 focus:ring-[var(--acc)]/15';
export const primary = 'nf-grad inline-flex items-center gap-2 rounded-xl px-4 py-2.5 font-semibold text-[var(--accfg)]! shadow-lg shadow-[var(--acc)]/25 transition hover:brightness-110 active:scale-[.98] disabled:opacity-40';
export const ghost = 'inline-flex items-center gap-2 rounded-xl border border-[var(--line)] bg-[var(--panel2)] px-4 py-2.5 text-[var(--fg)]! transition hover:border-[var(--acc)] disabled:opacity-50';

/** Custom select. Replaces the browser select so the list matches the app. */
export function Dropdown({
  value, options, onChange, label, icon, up = false, align = 'left', searchLabel = 'Search', variant = 'default', fullWidth = false,
}: {
  value: string; options: Opt[]; onChange: (v: string) => void; label: string; icon?: string; up?: boolean; align?: 'left' | 'right'; searchLabel?: string; variant?: 'default' | 'reasoning'; fullWidth?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [pos, setPos] = useState<{ left: number; top: number; width: number; up: boolean; maxHeight: number } | null>(null);
  const [themeVars, setThemeVars] = useState<CSSProperties>({});

  useEffect(() => {
    if (!open) return;
    const sync = () => {
      const r = triggerRef.current?.getBoundingClientRect();
      if (!r) return;
      const width = Math.min(fullWidth ? r.width : 360, window.innerWidth - 24);
      const left = Math.max(12, Math.min(window.innerWidth - width - 12, align === 'right' ? r.right - width : r.left));
      const above = Math.max(0, r.top - 12);
      const below = Math.max(0, window.innerHeight - r.bottom - 12);
      const placeUp = up ? above >= Math.min(below, 240) : below < 240 && above > below;
      const available = placeUp ? above : below;
      setPos({ left, top: placeUp ? r.top - 8 : r.bottom + 8, width, up: placeUp, maxHeight: Math.max(120, Math.min(window.innerHeight * 0.72, available)) });
    };
    const onDown = (e: PointerEvent) => {
      const n = e.target as Node;
      if (!menuRef.current?.contains(n) && !triggerRef.current?.contains(n)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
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
  }, [open, fullWidth, align, up]);

  const cur = options.find((o) => o.value === value);
  // Portal to the viewport and copy the active workspace theme tokens onto the menu.
  const host = typeof document !== 'undefined' ? document.body : null;
  return (
    <div ref={ref} className='relative min-w-0'>
      <button
        type='button' aria-haspopup='listbox' aria-expanded={open} aria-label={label}
        ref={triggerRef}
        onClick={() => {
          if (open) { setOpen(false); return; }
          const r = triggerRef.current?.getBoundingClientRect();
          if (!r) return;
          const themeRoot = triggerRef.current?.closest('.nf');
          const vars = themeRoot ? Object.fromEntries(['--bg','--panel','--panel2','--line','--fg','--mute','--acc','--acc2','--acc3','--accfg'].map((key) => [key, getComputedStyle(themeRoot).getPropertyValue(key).trim()])) : {};
          setThemeVars(vars as CSSProperties);
          const width = Math.min(fullWidth ? r.width : 360, window.innerWidth - 24);
          const left = Math.max(12, Math.min(window.innerWidth - width - 12, align === 'right' ? r.right - width : r.left));
          const above = Math.max(0, r.top - 12);
          const below = Math.max(0, window.innerHeight - r.bottom - 12);
          const placeUp = up ? above >= Math.min(below, 240) : below < 240 && above > below;
          const available = placeUp ? above : below;
          setPos({ left, top: placeUp ? r.top - 8 : r.bottom + 8, width, up: placeUp, maxHeight: Math.max(120, Math.min(window.innerHeight * 0.72, available)) });
          setOpen(true);
        }}
        className={'nf-select-trigger flex max-w-full items-center gap-2.5 rounded-xl border border-[var(--line)] bg-[var(--panel2)] px-3 text-left text-[13px] text-[var(--fg)]! transition hover:border-[var(--acc)] ' + (variant === 'reasoning' ? 'h-11 min-w-[142px] sm:min-w-[164px]' : 'h-10') + (fullWidth ? ' w-full' : '')}
      >
        {icon && <Icon name={icon} className='size-4 shrink-0 text-[var(--acc)]' />}
        <span className='min-w-0 flex-1 truncate'>{cur?.label ?? '-'}</span>
        {variant === 'reasoning' && <span className='nf-select-indicator' aria-hidden='true' />}
        <Icon name='chevron' className={'size-4 shrink-0 opacity-60 transition ' + (open ? 'rotate-180' : '')} />
      </button>
      {open && pos && host && createPortal(
        <div ref={menuRef} style={{ ...themeVars, position: 'fixed', left: pos.left, top: pos.top, width: pos.width, maxHeight: pos.maxHeight, transform: pos.up ? 'translateY(-100%)' : undefined, zIndex: 99999 } as CSSProperties} className='nf-pop nf-select-menu rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-1.5 text-[var(--fg)] shadow-2xl shadow-black/20'>
          {variant === 'reasoning' && <div className='px-3 pb-2 pt-2'><div className='text-[11px] font-semibold uppercase tracking-[.12em] text-[var(--mute)]'>{label}</div><div className='mt-1 text-xs text-[var(--mute)]'>{cur?.hint ?? ''}</div></div>}
          <div role='listbox' style={{ maxHeight: Math.max(72, pos.maxHeight - (variant === 'reasoning' ? 58 : 8)), overflowY: 'auto', overscrollBehavior: 'contain', touchAction: 'pan-y' }}>
            {options.map((o) => <button key={o.value} type='button' role='option' aria-selected={o.value === value} disabled={o.disabled} onClick={() => { onChange(o.value); setOpen(false); }} className={'nf-select-option flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left text-[13px] text-[var(--fg)]! transition hover:bg-[var(--panel2)] disabled:opacity-45 disabled:hover:bg-transparent ' + (o.value === value ? 'bg-[var(--panel2)]' : '')}><span className='min-w-0'><span className='block truncate'>{o.label}</span>{o.hint && <span className='block truncate text-[11px] text-[var(--mute)]'>{o.hint}</span>}</span>{o.mark === 'lock' ? <Icon name='lock' className='size-4 shrink-0 text-[var(--mute)]' /> : o.value === value || o.mark === 'ok' ? <Icon name='check' className='size-4 shrink-0 text-[var(--acc2)]' /> : null}</button>)}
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
      className={'nf-switch relative h-6 w-11 shrink-0 rounded-full border transition ' + (on ? 'is-on border-transparent' : 'border-[var(--line)] bg-[var(--panel2)]')}
    >
      <span className={'nf-switch-thumb absolute top-0.5 size-5 rounded-full transition-all ' + (on ? 'left-[22px]' : 'left-0.5')} />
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

type SetupStage = 'personality' | 'connectors' | 'skills' | 'plugins' | 'models';
const SETUP_STAGES: { id: SetupStage; label: string; href: string; icon: string }[] = [
  { id: 'personality', label: 'Personality', href: '/personality', icon: 'personality' },
  { id: 'connectors', label: 'Connectors', href: '/connectors', icon: 'server' },
  { id: 'skills', label: 'Skills', href: '/skills', icon: 'layers' },
  { id: 'plugins', label: 'Plugins', href: '/plugins', icon: 'puzzle' },
  { id: 'models', label: 'API & Models', href: '/models', icon: 'plug' },
];

export function Panel({ title, sub, children, active }: { title: string; sub?: string; children: ReactNode; active?: SetupStage }) {
  return (
    <div className='nf-rise nf-settings-page'>
      <nav className='nf-settings-nav' aria-label='Assistant settings'>
        {SETUP_STAGES.map((stage) => <a key={stage.id} href={stage.href} aria-current={active === stage.id ? 'page' : undefined} className={active === stage.id ? 'active' : ''}><Icon name={stage.icon} /><span>{stage.label}</span></a>)}
      </nav>
      <header className='nf-settings-heading'><div><span className='nf-section-eyebrow'>NEFTIS / CONFIGURATION</span><h2>{title}</h2>{sub && <p>{sub}</p>}</div></header>
      <div className='nf-settings-content'>{children}</div>
    </div>
  );
}
