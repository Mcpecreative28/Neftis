'use client';

import { useRef, useState, type ClipboardEvent, type DragEvent, type Ref } from 'react';
import { Icon, Spinner } from './icons';
import { ModePicker } from './ModePicker';
import { modeGroupFor, modeIcon, modeLabel } from './chat-modes';
import type { Att } from './files';
import type { T } from './i18n';

function AttachmentChip({ attachment, onRemove }: { attachment: Att; onRemove?: () => void }) {
  return (
    <div className='flex max-w-full items-center gap-2 rounded-xl border border-[var(--line)] bg-[var(--panel2)] p-1.5 pr-2.5'>
      {attachment.kind === 'image' && attachment.preview ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={attachment.preview} alt='' className='size-9 shrink-0 rounded-lg object-cover' />
      ) : (
        <span className='grid size-9 shrink-0 place-items-center rounded-lg bg-[var(--acc)]/15 text-[var(--acc)]'><Icon name={attachment.kind === 'image' ? 'image' : 'doc'} className='size-4' /></span>
      )}
      <span className='max-w-36 truncate text-xs'>{attachment.name}</span>
      {onRemove && <button type='button' aria-label='Remove' onClick={onRemove} className='text-[var(--mute)]! transition hover:text-[var(--fg)]!'><Icon name='x' className='size-4' /></button>}
    </div>
  );
}

export default function ChatComposer({
  t, lang, attachments, reading, attachmentError, onRemoveAttachment, input, onInputChange,
  busy, listening, composerFocused, selectedPrefix, textareaRef, onFocus, onBlur, onPasteFiles,
  onDropFiles, onSelectPrefix, onOpenCommand, onSubmit, onStop, onToggleMic,
}: {
  t: T;
  lang: string;
  attachments: Att[];
  reading: boolean;
  attachmentError: string;
  onRemoveAttachment: (id: string) => void;
  input: string;
  onInputChange: (value: string) => void;
  busy: boolean;
  listening: boolean;
  composerFocused: boolean;
  selectedPrefix: string;
  textareaRef: Ref<HTMLTextAreaElement>;
  onFocus: () => void;
  onBlur: () => void;
  onPasteFiles: (files: File[]) => void;
  onDropFiles: (files: File[]) => void;
  onSelectPrefix: (prefix: string) => void;
  onOpenCommand: () => void;
  onSubmit: () => void;
  onStop: () => void;
  onToggleMic: () => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [drag, setDrag] = useState(false);
  const langId = lang.toLowerCase().startsWith('id');
  const activeGroup = selectedPrefix ? modeGroupFor(selectedPrefix) : undefined;

  const handlePaste = (event: ClipboardEvent<HTMLTextAreaElement>) => {
    const files = Array.from(event.clipboardData.files);
    if (!files.length) return;
    event.preventDefault();
    onPasteFiles(files);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDrag(false);
    onDropFiles(Array.from(event.dataTransfer.files));
  };

  return (
    <div className='nf-composer-dock relative mx-auto w-full max-w-3xl px-3'>
      <div
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) onBlur();
        }}
        onDragOver={(event) => { event.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={handleDrop}
        className={'nf-composer nf-composer-shell nf-glass fx-specular-edge fx-conic-beam rounded-3xl border p-3 transition ' + (composerFocused ? 'is-focused ' : '') + (drag ? 'border-[var(--acc)]' : 'border-[var(--line)]')}
      >
        {selectedPrefix && (
          <div className='nf-active-mode'>
            <span className='nf-active-mode-icon'><Icon name={modeIcon(selectedPrefix)} className='size-4' /></span>
            <span className='nf-active-mode-copy'>
              <strong>{modeLabel(selectedPrefix)}</strong>
              <small>{activeGroup ? (langId ? activeGroup.label : activeGroup.en) + ' · ' : ''}{langId ? (activeGroup?.hint ?? 'Mode aktif untuk pesan berikutnya.') : (activeGroup?.hintEn ?? 'Active mode for the next message.')}</small>
            </span>
            <button type='button' className='nf-active-mode-clear' aria-label={langId ? 'Hapus mode' : 'Clear mode'} title={langId ? 'Kembali ke chat umum' : 'Back to general chat'} onClick={() => onSelectPrefix('')}>
              <Icon name='x' className='size-3.5' />
            </button>
          </div>
        )}
        {(attachments.length > 0 || reading || attachmentError) && (
          <div className='nf-pop mb-2.5 flex flex-wrap items-center gap-2'>
            {attachments.map((attachment) => <AttachmentChip key={attachment.id} attachment={attachment} onRemove={() => onRemoveAttachment(attachment.id)} />)}
            {reading && <span className='inline-flex items-center gap-2 text-xs text-[var(--mute)]'><Spinner />{t('reading')}</span>}
            {attachmentError && <span className='text-xs text-[var(--acc3)]'>{attachmentError}</span>}
          </div>
        )}
        <textarea
          ref={textareaRef}
          onPointerDown={(event) => {
            if (document.activeElement !== event.currentTarget) event.currentTarget.focus({ preventScroll: true });
          }}
          value={input}
          inputMode='text'
          enterKeyHint='enter'
          autoCapitalize='sentences'
          autoCorrect='on'
          spellCheck={true}
          rows={1}
          placeholder={t('placeholder')}
          aria-label={t('placeholder')}
          onFocus={onFocus}
          onChange={(event) => onInputChange(event.target.value)}
          onPaste={handlePaste}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey && window.matchMedia('(pointer: fine)').matches) {
              event.preventDefault();
              onSubmit();
            }
          }}
          className='nf-composer-input block max-h-[200px] w-full resize-none bg-transparent px-2 py-1.5 text-[var(--fg)] placeholder:text-[var(--mute)]'
        />
        <div className='nf-composer-controls mt-2 flex items-center gap-2'>
          <button type='button' aria-label={t('attach')} data-tip={t('attach')} onClick={() => fileRef.current?.click()} className='nf-attach-trigger grid size-10 shrink-0 place-items-center rounded-full border border-[var(--line)] bg-[var(--panel2)] text-[var(--fg)]! transition hover:border-[var(--acc)] hover:text-[var(--acc)]!'><Icon name='plus' className='size-5' /></button>
          <ModePicker lang={lang} selectedPrefix={selectedPrefix} onSelect={onSelectPrefix} onOpenCommand={onOpenCommand} />
          <input ref={fileRef} type='file' accept='image/*,video/*,.pdf,.txt,.md,.csv,.json,.xml,.yaml,.yml,.log,.html,.css,.js,.ts,.tsx,.jsx,.py,.java,.c,.cpp,.go,.rs,.sql,.sh' multiple onChange={(event) => { onDropFiles(Array.from(event.target.files ?? [])); event.target.value = ''; }} />
          <span className='nf-composer-hint hidden flex-1 select-none items-center gap-1.5 pl-1 text-[11px] text-[var(--mute)] sm:inline-flex'>
            <kbd className='rounded-md border border-[var(--line-soft)] px-1.5 py-0.5 font-mono text-[10px]'>Enter</kbd>
            {lang.toLowerCase().startsWith('id') ? 'kirim' : 'send'}
            <kbd className='ml-2 rounded-md border border-[var(--line-soft)] px-1.5 py-0.5 font-mono text-[10px]'>Shift + Enter</kbd>
            {lang.toLowerCase().startsWith('id') ? 'baris baru' : 'new line'}
          </span>
          <div className='flex-1 sm:hidden' />
          {busy ? (
            <button type='button' aria-label={t('stop')} data-tip={t('stop')} onClick={onStop} className='nf-composer-action grid size-11 place-items-center rounded-full border border-[var(--acc)] bg-[var(--panel2)] text-[var(--acc)]! transition hover:bg-[var(--acc)]/15'><Icon name='stop' className='size-5 fill-current' /></button>
          ) : (() => {
            const showSend = !listening && (Boolean(input.trim()) || attachments.length > 0);
            const micLabel = listening
              ? (lang.toLowerCase().startsWith('id') ? 'Hentikan input suara' : 'Stop voice input')
              : t('dictate');
            const actionLabel = showSend ? t('send') : micLabel;
            return (
              <button
                type='button'
                aria-label={actionLabel}
                data-tip={actionLabel}
                onClick={showSend ? onSubmit : onToggleMic}
                disabled={showSend && reading}
                aria-pressed={showSend ? undefined : listening}
                className={'nf-composer-action nf-mic-button nf-morph-action grid size-11 place-items-center rounded-full border ' + (showSend ? 'is-send ' : '') + (listening ? 'is-listening border-[var(--acc3)] text-[var(--acc3)]!' : 'border-[var(--line)] text-[var(--fg)]!')}
              >
                <span className='nf-morph-liquid' aria-hidden='true'><i /><i /></span>
                <span className='nf-morph-icons' aria-hidden='true'>
                  <span className='nf-morph-icon nf-morph-mic'><Icon name='mic' className='size-5' /></span>
                  <span className='nf-morph-icon nf-morph-send'><Icon name='send' className='size-5' stroke={2.2} /></span>
                </span>
              </button>
            );
          })()}
        </div>
      </div>
    </div>
  );
}
