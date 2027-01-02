'use client';

import Markdown from './Markdown';
import GenerationCard from './GenerationCard';
import { Think } from './think';
import { AssistantOrb, Icon } from './icons';
import { IconBtn, field, primary } from './ui';
import type { T } from './i18n';
import type { Msg } from './types';
import type { Att } from './files';

type Editing = { i: number; text: string } | null;

function splitRoute(via: string) {
  const trimmed = via.trim();
  const at = trimmed.indexOf(' / ');
  if (at === -1) return { model: trimmed || 'AI', provider: '' };
  return { provider: trimmed.slice(0, at).trim(), model: trimmed.slice(at + 3).trim() || trimmed };
}


function MessageFileChip({ attachment }: { attachment: Att }) {
  return (
    <div className='flex max-w-full items-center gap-2 rounded-xl border border-[var(--line)] bg-[var(--panel2)] p-1.5 pr-2.5'>
      {attachment.kind === 'image' && attachment.preview ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={attachment.preview} alt='' className='size-9 shrink-0 rounded-lg object-cover' />
      ) : (
        <span className='grid size-9 shrink-0 place-items-center rounded-lg bg-[var(--acc)]/15 text-[var(--acc)]'><Icon name={attachment.kind === 'image' ? 'image' : 'doc'} className='size-4' /></span>
      )}
      <span className='max-w-36 truncate text-xs'>{attachment.name}</span>
    </div>
  );
}

export default function ConversationMessages({
  messages, busy, err, elapsed, editing, speaking, lang, t, prefixes,
  onEditingChange, onCancelEdit, onSaveEdit, onCopy, onSaveSkill,
  onRetry, onSaveMd, onSpeak, onRegenerate, onShowDetails, onOpenModels,
}: {
  messages: Msg[];
  busy: boolean;
  err?: string;
  elapsed: number;
  editing: Editing;
  speaking: boolean;
  lang: string;
  t: T;
  prefixes: Record<string, { label: string }>;
  onEditingChange: (value: Editing) => void;
  onCancelEdit: () => void;
  onSaveEdit: () => void;
  onCopy: (text: string) => void;
  onSaveSkill: (name: string, text: string) => void;
  onRetry: () => void;
  onSaveMd: (text: string) => void;
  onSpeak: (text: string) => void;
  onRegenerate: (index: number) => void;
  onShowDetails: (message: Msg) => void;
  onOpenModels: () => void;
}) {
  const last = messages[messages.length - 1];

  return (
    <div className='nf-message-stream mx-auto flex max-w-3xl flex-col gap-6'>
      {messages.map((message, index) => {
        const isLast = index === messages.length - 1;
        const live = busy && isLast && message.role === 'assistant';
        if (message.role === 'user') {
          return (
            <div key={index} className='nf-message-row nf-message-row-user nf-rise ml-auto flex max-w-[88%] flex-col items-end gap-1.5'>
              {message.files && message.files.length > 0 && <div className='flex flex-wrap justify-end gap-1.5'>{message.files.map((file) => <MessageFileChip key={file.id} attachment={file} />)}</div>}
              {editing?.i === index ? (
                <div className='flex w-full min-w-[min(80vw,28rem)] flex-col gap-2'>
                  <textarea autoFocus value={editing.text} onChange={(event) => onEditingChange({ i: index, text: event.target.value })} className={field + ' min-h-24 resize-y'} />
                  <div className='flex justify-end gap-2'>
                    <button onClick={onCancelEdit} className='rounded-xl border border-[var(--line)] px-3.5 py-1.5 text-sm text-[var(--fg)]!'>{t('cancel')}</button>
                    <button onClick={onSaveEdit} className={primary + ' py-1.5! text-sm'}>{t('save')}</button>
                  </div>
                </div>
              ) : (
                <>
                  {message.prefix && prefixes[message.prefix] && <span className='nf-ai-prefix-tag'><Icon name='spark' />{prefixes[message.prefix].label}</span>}
                  <div className='nf-user-bubble rounded-2xl rounded-br-md border border-[var(--acc)]/30 bg-[var(--acc)]/12 px-4 py-2.5 whitespace-pre-wrap [overflow-wrap:anywhere]'>{message.content}</div>
                  <div className='nf-message-actions flex'>
                    {!busy && <IconBtn label={t('edit')} onClick={() => onEditingChange({ i: index, text: message.content })}><Icon name='pen' className='size-4' /></IconBtn>}
                    <IconBtn label={t('copy')} onClick={() => onCopy(message.content)}><Icon name='copy' className='size-4' /></IconBtn>
                    <IconBtn label={t('saveSkill')} onClick={() => onSaveSkill(message.content.slice(0, 30), message.content)}><Icon name='spark' className='size-4' /></IconBtn>
                  </div>
                </>
              )}
            </div>
          );
        }
        return (
          <div key={index} className='nf-message-row nf-message-row-assistant nf-rise flex gap-3'>
            <AssistantOrb active={live} className='mt-1 size-7 shrink-0' />
            <div className='min-w-0 flex-1'>
              {(message.steps?.length ?? 0) > 0 && <Think steps={message.steps ?? []} think={message.think ?? ''} live={live} elapsed={elapsed} t={t} />}
              {message.generation && (
                <GenerationCard
                  generation={message.generation}
                  index={index}
                  live={live}
                  busy={busy}
                  elapsed={elapsed}
                  lang={lang}
                  onRegenerate={onRegenerate}
                  onOpenModels={onOpenModels}
                  onCopy={onCopy}
                />
              )}
              {message.content && <div className={'nf-bubble ' + (live ? 'nf-bubble-live' : 'nf-bubble-done')}><Markdown text={message.content} copyLabel={t('copy')} copiedLabel={t('copied')} /></div>}
              {isLast && err && !busy && (
                <div className='nf-pop mt-2 flex items-center gap-3 rounded-2xl border border-[var(--acc3)]/40 bg-[var(--acc3)]/10 px-3.5 py-2.5 text-sm'>
                  <Icon name='x' className='size-4 shrink-0 text-[var(--acc3)]' />
                  <span className='min-w-0 flex-1 [overflow-wrap:anywhere]'>{err}</span>
                  <button onClick={onRetry} className='inline-flex shrink-0 items-center gap-1.5 font-semibold text-[var(--acc)]!'><Icon name='refresh' className='size-4' />{t('retry')}</button>
                </div>
              )}
              {!live && message.content && message.stats && (() => {
                const route = splitRoute(message.stats.via);
                const estimated = message.stats.source === 'estimated';
                return (
                  <button type='button' onClick={() => onShowDetails(message)} className={'nf-response-meta' + (!live ? ' is-revealed' : '')} title={t('responseDetails')} aria-label={t('responseDetails')}>
                    <span className='nf-response-meta-model'><Icon name='spark' className='size-3.5' /><strong>{route.model}</strong>{route.provider && <small>{route.provider}</small>}</span>
                    <span className='nf-response-meta-sep' aria-hidden='true' />
                    <span>{new Intl.NumberFormat(lang, { maximumFractionDigits: 1 }).format(message.stats.ms / 1000)} {t('secondsShort')}</span>
                    <span className='nf-response-meta-sep' aria-hidden='true' />
                    <span>{estimated ? '≈ ' : ''}{new Intl.NumberFormat(lang).format(message.stats.inTok + message.stats.outTok)} {t('tokens')}</span>
                    <Icon name='chevron' className='nf-response-meta-arrow size-3.5' />
                  </button>
                );
              })()}
              {!live && message.content && (
                <div className='nf-message-actions mt-1 flex flex-wrap items-center'>
                  <IconBtn label={t('copy')} onClick={() => onCopy(message.content)}><Icon name='copy' className='size-4' /></IconBtn>
                  <IconBtn label={t('saveMd')} onClick={() => onSaveMd(message.content)}><Icon name='download' className='size-4' /></IconBtn>
                  <IconBtn label={t('listen')} active={speaking} onClick={() => onSpeak(message.content)}><Icon name='speaker' className='size-4' /></IconBtn>
                  {isLast && !busy && <IconBtn label={t('regenerate')} onClick={() => onRegenerate(index)}><Icon name='refresh' className='size-4' /></IconBtn>}
                </div>
              )}
            </div>
          </div>
        );
      })}
      {busy && last?.role === 'user' && (
        <div className='nf-working-status nf-working-card' role='status' aria-live='polite'><span className='nf-working-indicator' aria-hidden='true'><i /><i /><i /></span><span>{t('working')}</span><span className='nf-working-elapsed' aria-hidden='true'>{new Intl.NumberFormat(lang, { maximumFractionDigits: 1 }).format(Math.max(0, elapsed) / 1000)} {t('secondsShort')}</span></div>
      )}
    </div>
  );
}
