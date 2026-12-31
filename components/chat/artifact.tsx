'use client';

import { useEffect, useState } from 'react';
import { Icon, Spinner } from './icons';
import { extOf, makeFile } from './artifacts';
import { useLocale } from '@/components/i18n/LocaleProvider';

const TXT = {
  en: { writing: 'Writing file', download: 'Download', save: 'Save to artifacts', saved: 'Saved', preview: 'Preview', hide: 'Hide', record: 'Render video', rendering: 'Rendering', failed: 'Could not create the file', retry: 'Retry' },
  id: { writing: 'Menulis file', download: 'Unduh', save: 'Simpan ke artefak', saved: 'Tersimpan', preview: 'Pratinjau', hide: 'Tutup', record: 'Render video', rendering: 'Merender', failed: 'File gagal dibuat', retry: 'Coba lagi' },
};
const TEXTUAL = new Set(['txt', 'md', 'csv', 'tsv', 'json', 'xml', 'yaml', 'yml', 'html', 'css', 'js', 'ts', 'py', 'sql', 'sh', 'ics']);
const iconFor = (e: string) => (e === 'svg' || e === 'png' ? 'image' : e === 'webm' ? 'video' : e === 'wav' ? 'speaker' : 'doc');
const btn = 'inline-flex h-9 items-center gap-1.5 rounded-xl border border-[var(--line)] bg-[var(--panel2)] px-3 text-[13px] text-[var(--fg)]! transition hover:border-[var(--acc)]';

/** Download card for a file block written by the model. */
export default function FileCard({ name, content, closed }: { name: string; content: string; closed: boolean }) {
  const ext = extOf(name);
  const { locale } = useLocale();
  const L = TXT[locale];
  const [url, setUrl] = useState('');
  const [size, setSize] = useState(0);
  const [busy, setBusy] = useState(false);
  const [pct, setPct] = useState(0);
  const [err, setErr] = useState('');
  const [open, setOpen] = useState(false);
  const [saved, setSaved] = useState(false);

  const build = async () => {
    setBusy(true);
    setErr('');
    setPct(0);
    try {
      const b = await makeFile(name, content, setPct);
      setUrl(URL.createObjectURL(b));
      setSize(b.size);
      if (ext === 'webm') setOpen(true);
    } catch (e) {
      setErr(e instanceof Error ? e.message : L.failed);
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    if (!closed || ext === 'webm') return;
    const t = setTimeout(() => void build(), 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [closed, name, content]);

  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);

  const saveArtifact = () => {
    try {
      const current = JSON.parse(localStorage.getItem('nf-artifacts') || '[]') as Array<{ id: string; name: string; content: string; createdAt: number }>;
      if (!current.some((item) => item.name === name && item.content === content)) {
        localStorage.setItem('nf-artifacts', JSON.stringify([{ id: crypto.randomUUID(), name, content, createdAt: Date.now() }, ...current].slice(0, 100)));
      }
      setSaved(true);
    } catch {
      setErr(L.failed);
    }
  };

  const canPreview = !!url && (ext === 'svg' || ext === 'png' || ext === 'webm' || ext === 'wav' || ext === 'html' || TEXTUAL.has(ext));
  const status = !closed ? L.writing : busy ? (ext === 'webm' ? L.rendering + ' ' + Math.round(pct * 100) + '%' : '') : err ? err : size ? (size / 1024).toFixed(1) + ' KB' : '';

  return (
    <div className='my-3 overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--panel)]'>
      <div className='flex flex-wrap items-center gap-3 px-3.5 py-3'>
        <span className='grid size-10 shrink-0 place-items-center rounded-xl bg-[var(--acc)]/15 text-[var(--acc)]'><Icon name={iconFor(ext)} /></span>
        <div className='min-w-0 flex-1'>
          <div className='truncate text-sm font-medium'>{name}</div>
          <div className={'text-xs ' + (err ? 'text-[var(--acc3)]' : 'text-[var(--mute)]')}>{status}</div>
        </div>
        {(!closed || busy) && <Spinner className='size-4 text-[var(--acc)]' />}
        {closed && !busy && !url && (ext === 'webm' || err) && (
          <button type='button' className={btn} onClick={() => void build()}><Icon name={err ? 'refresh' : 'video'} className='size-4' />{err ? L.retry : L.record}</button>
        )}
        {canPreview && <button type='button' className={btn} onClick={() => setOpen((o) => !o)}><Icon name='eye' className='size-4' />{open ? L.hide : L.preview}</button>}
        {url && <><button type='button' className={btn} onClick={saveArtifact} disabled={saved}><Icon name={saved ? 'check' : 'bookmark'} className='size-4' />{saved ? L.saved : L.save}</button><a href={url} download={name} className={btn}><Icon name='download' className='size-4' />{L.download}</a></>}
      </div>
      {open && url && (
        <div className='nf-pop border-t border-[var(--line)]'>
          {(ext === 'svg' || ext === 'png') && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={url} alt={name} className='mx-auto max-h-96 w-full bg-white object-contain' />
          )}
          {ext === 'webm' && <video src={url} controls className='w-full bg-black' />}\n          {ext === 'wav' && <audio src={url} controls className='w-full p-3' />}
          {ext === 'html' && <iframe sandbox='' srcDoc={content} title={name} className='h-80 w-full bg-white' />}
          {TEXTUAL.has(ext) && ext !== 'html' && <pre className='max-h-72 overflow-auto p-3.5 text-xs leading-relaxed'>{content.slice(0, 6000)}</pre>}
        </div>
      )}
    </div>
  );
}
