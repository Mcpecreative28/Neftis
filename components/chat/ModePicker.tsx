'use client';

import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { AI_PREFIXES } from './ai-prefixes';
import { CHAT_MODE_GROUPS, modeGroupFor, modeIcon, modeLabel } from './chat-modes';
import { Icon } from './icons';

type ModeOption = { id: string; groupId: string; label: string; hint: string };

function hintOf(id: string): string {
  const instruction = AI_PREFIXES[id]?.instruction ?? '';
  const first = instruction.split(/(?<=[.!?])\s+/)[0] ?? instruction;
  return first.length > 96 ? first.slice(0, 93).trimEnd() + '…' : first;
}

export function ModePicker({ lang, selectedPrefix, onSelect, onOpenCommand }: {
  lang: string;
  selectedPrefix: string;
  onSelect: (id: string) => void;
  onOpenCommand: () => void;
}) {
  const langId = lang.toLowerCase().startsWith('id');
  const L = (idText: string, enText: string) => (langId ? idText : enText);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [groupId, setGroupId] = useState('essentials');
  const [pos, setPos] = useState<{ left: number; top: number; width: number; up: boolean; maxHeight: number } | null>(null);
  const [themeVars, setThemeVars] = useState<CSSProperties>({});
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const tabsRef = useRef<HTMLDivElement>(null);

  const sync = () => {
    const r = triggerRef.current?.getBoundingClientRect();
    if (!r) return;
    const viewportHeight = window.visualViewport?.height ?? window.innerHeight;
    const viewportWidth = window.innerWidth;
    const width = Math.min(560, viewportWidth - 16);
    const left = Math.max(8, Math.min(viewportWidth - width - 8, r.left));
    const above = Math.max(0, r.top - 8);
    const below = Math.max(0, viewportHeight - r.bottom - 8);
    const up = above >= 220 || above >= below;
    const available = up ? above : below;
    const maxHeight = Math.max(180, Math.min(500, viewportHeight - 16, available));
    setPos({ left, top: up ? r.top - 8 : r.bottom + 8, width, up, maxHeight });
  };

  const close = () => { setOpen(false); setQuery(''); };

  const toggle = () => {
    if (open) { close(); return; }
    const group = selectedPrefix ? modeGroupFor(selectedPrefix)?.id ?? 'essentials' : 'essentials';
    setGroupId(group);
    setQuery('');
    sync();
    const themeRoot = triggerRef.current?.closest('.nf');
    const vars = themeRoot ? Object.fromEntries(
      ['--bg', '--panel', '--panel2', '--line', '--fg', '--mute', '--acc', '--acc2', '--acc3', '--accfg', '--font-sans', '--font-mono']
        .map((key) => [key, getComputedStyle(themeRoot).getPropertyValue(key).trim()]),
    ) : {};
    setThemeVars(vars as CSSProperties);
    setOpen(true);
  };

  useEffect(() => {
    if (!open) return;
    sync();
    const id = requestAnimationFrame(() => searchRef.current?.focus());
    const onDown = (event: PointerEvent) => {
      const node = event.target as Node;
      if (!menuRef.current?.contains(node) && !triggerRef.current?.contains(node)) close();
    };
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') { close(); triggerRef.current?.focus(); } };
    const onScroll = (event: Event) => {
      const target = event.target;
      if (target instanceof Node && menuRef.current?.contains(target)) return;
      sync();
    };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    window.addEventListener('resize', sync);
    window.addEventListener('scroll', onScroll, true);
    window.visualViewport?.addEventListener('resize', sync);
    return () => {
      cancelAnimationFrame(id);
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', sync);
      window.removeEventListener('scroll', onScroll, true);
      window.visualViewport?.removeEventListener('resize', sync);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const box = tabsRef.current;
    const active = box?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]');
    if (!box || !active) return;
    const left = active.offsetLeft - box.offsetLeft;
    if (left < box.scrollLeft || left + active.offsetWidth > box.scrollLeft + box.clientWidth) {
      box.scrollLeft = Math.max(0, left - 12);
    }
  }, [open, groupId]);

  const needle = query.trim().toLowerCase();
  const searching = Boolean(needle);
  const groups = useMemo(() => {
    return (searching ? CHAT_MODE_GROUPS : CHAT_MODE_GROUPS.filter((group) => group.id === groupId)).map((group) => {
      const options: ModeOption[] = group.ids
        .filter((id) => {
          if (!searching) return true;
          const label = modeLabel(id);
          return `${label} ${id} ${group.label} ${group.en} ${AI_PREFIXES[id]?.instruction ?? ''}`.toLowerCase().includes(needle);
        })
        .map((id) => ({ id, groupId: group.id, label: modeLabel(id), hint: hintOf(id) }));
      return { group, options };
    }).filter((entry) => entry.options.length > 0);
  }, [needle, searching, groupId]);

  const flatOptions = groups.flatMap((entry) => entry.options);
  const generalVisible = !searching || ['general', 'umum', 'biasa', 'tanpa mode', 'default'].some((word) => word.includes(needle) || needle.includes(word));

  const choose = (id: string) => {
    onSelect(id);
    close();
    requestAnimationFrame(() => document.querySelector<HTMLTextAreaElement>('.nf-composer-input')?.focus({ preventScroll: true }));
  };

  const host = typeof document !== 'undefined' ? document.body : null;
  const activeLabel = selectedPrefix ? modeLabel(selectedPrefix) : L('Mode', 'Mode');
  const activeGroup = selectedPrefix ? modeGroupFor(selectedPrefix) : undefined;

  return (
    <>
      <button
        ref={triggerRef}
        type='button'
        className={'nf-mode-trigger' + (selectedPrefix ? ' is-active' : '')}
        aria-haspopup='dialog'
        aria-expanded={open}
        aria-label={L('Pilih mode percakapan', 'Choose conversation mode')}
        data-tip={L('Pilih mode percakapan', 'Choose conversation mode')}
        onClick={toggle}
      >
        <Icon name={selectedPrefix ? modeIcon(selectedPrefix) : 'spark'} className='nf-mode-trigger-icon size-4' />
        <span>{activeLabel}</span>
        <Icon name='chevron' className={'size-3.5 shrink-0 opacity-60 transition ' + (open ? 'rotate-180' : '')} />
      </button>

      {open && pos && host && createPortal(
        <div
          ref={menuRef}
          role='dialog'
          aria-label={L('Pilih mode percakapan', 'Choose conversation mode')}
          className='nf-mode-menu'
          style={{ ...themeVars, position: 'fixed', left: pos.left, top: pos.top, width: pos.width, maxHeight: pos.maxHeight, transform: pos.up ? 'translateY(-100%)' : undefined, zIndex: 99999 } as CSSProperties}
        >
          <div className='nf-mode-menu-head'>
            <div>
              <strong>{L('Pilih mode', 'Choose a mode')}</strong>
              <small>{selectedPrefix ? activeGroup?.[langId ? 'label' : 'en'] + ' · ' + modeLabel(selectedPrefix) : L('Chat umum tanpa instruksi khusus', 'General chat with no special instructions')}</small>
            </div>
            <button type='button' className='nf-mode-icon-btn' aria-label={L('Tutup', 'Close')} onClick={() => { close(); triggerRef.current?.focus(); }}>
              <Icon name='x' className='size-4' />
            </button>
          </div>

          <div className='nf-mode-search'>
            <Icon name='search' className='size-4 shrink-0' />
            <input
              ref={searchRef}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && flatOptions[0] && query.trim()) {
                  event.preventDefault();
                  choose(flatOptions[0].id);
                }
              }}
              placeholder={L('Cari mode, misalnya debug atau presentasi…', 'Search modes, for example debug or slides…')}
              aria-label={L('Cari mode', 'Search modes')}
            />
            {query && (
              <button type='button' className='nf-mode-icon-btn' aria-label={L('Hapus pencarian', 'Clear search')} onClick={() => { setQuery(''); searchRef.current?.focus(); }}>
                <Icon name='x' className='size-3.5' />
              </button>
            )}
          </div>

          {!searching && (
            <div className='nf-mode-tabs' ref={tabsRef} role='tablist' aria-label={L('Kelompok mode', 'Mode groups')}>
              {CHAT_MODE_GROUPS.map((group) => (
                <button
                  key={group.id}
                  type='button'
                  role='tab'
                  aria-selected={groupId === group.id}
                  className={'nf-mode-tab' + (groupId === group.id ? ' is-active' : '')}
                  onClick={() => setGroupId(group.id)}
                >
                  <Icon name={group.icon} className='size-3.5' />
                  <span>{langId ? group.label : group.en}</span>
                </button>
              ))}
            </div>
          )}

          <div className='nf-mode-menu-body'>
            {generalVisible && (
              <button type='button' className={'nf-mode-general' + (selectedPrefix === '' ? ' is-active' : '')} aria-pressed={selectedPrefix === ''} onClick={() => choose('')}>
                <span className='nf-mode-option-icon'><Icon name='chat' className='size-4' /></span>
                <span className='nf-mode-option-copy'>
                  <strong>{L('Chat umum', 'General chat')}</strong>
                  <small>{L('Tanpa mode khusus; jawaban mengikuti permintaan apa adanya.', 'No special mode; answer the request directly.')}</small>
                </span>
                {selectedPrefix === '' && <Icon name='check' className='size-4 shrink-0 text-[var(--acc)]' />}
              </button>
            )}

            {groups.length === 0 && !generalVisible && (
              <div className='nf-mode-empty'>{L('Tidak ada mode yang cocok dengan pencarian.', 'No modes match your search.')}</div>
            )}

            {groups.map(({ group, options }) => (
              <section className='nf-mode-group' key={group.id}>
                {searching && (
                  <div className='nf-mode-group-head'>
                    <Icon name={group.icon} className='size-3.5' />
                    <span>{langId ? group.label : group.en}</span>
                    <b>{options.length}</b>
                  </div>
                )}
                <div className='nf-mode-options'>
                  {options.map((option) => (
                    <button
                      key={option.id}
                      type='button'
                      className={'nf-mode-option' + (selectedPrefix === option.id ? ' is-active' : '')}
                      aria-pressed={selectedPrefix === option.id}
                      onClick={() => choose(option.id)}
                    >
                      <span className='nf-mode-option-icon'><Icon name={modeIcon(option.id)} className='size-4' /></span>
                      <span className='nf-mode-option-copy'>
                        <strong>{option.label}</strong>
                        <small>{option.hint}</small>
                      </span>
                      {selectedPrefix === option.id && <Icon name='check' className='size-4 shrink-0 text-[var(--acc)]' />}
                    </button>
                  ))}
                </div>
              </section>
            ))}
          </div>

          <div className='nf-mode-menu-foot'>
            <span>{L(`${CHAT_MODE_GROUPS.reduce((total, group) => total + group.ids.length, 0)} mode dalam ${CHAT_MODE_GROUPS.length} kelompok`, `${CHAT_MODE_GROUPS.reduce((total, group) => total + group.ids.length, 0)} modes in ${CHAT_MODE_GROUPS.length} groups`)}</span>
            <button type='button' className='nf-mode-command' onClick={() => { close(); onOpenCommand(); }}>
              <Icon name='command' className='size-3.5' />
              {L('Semua perintah', 'All commands')}
            </button>
          </div>
        </div>,
        host,
      )}
    </>
  );
}
