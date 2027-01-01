'use client';

import { useEffect, useRef, useState } from 'react';
import { Icon, Spinner } from './icons';
import { makeFile } from './artifacts';
import type { GenerationResult, GenMedia } from './generation';
import type { GenerationKind } from './generation-intent';

type Props = {
  generation: GenerationResult;
  index: number;
  live: boolean;
  busy: boolean;
  elapsed: number;
  lang: string;
  onRegenerate: (index: number) => void;
  onOpenModels: () => void;
  onCopy: (text: string) => void;
};

const COPY = {
  id: {
    kinds: { document: 'Dokumen', image: 'Gambar', video: 'Video', speech: 'Suara', music: 'Musik' } as Record<GenerationKind, string>,
    working: 'Sedang dibuat',
    done: 'Selesai',
    canceled: 'Dibatalkan',
    failed: 'Gagal',
    preparing: 'Menyiapkan model yang cocok',
    documentThinking: 'Menyusun isi dan struktur dokumen',
    musicThinking: 'Menyusun komposisi dan nada',
    imageRendering: 'Merender gambar',
    speechRendering: 'Mengubah teks menjadi suara',
    videoStarting: 'Memulai render video',
    videoWaiting: 'Menunggu hasil render video',
    videoStatus: { queued: 'dalam antrean', running: 'sedang dirender', processing: 'sedang diproses', pending: 'menunggu' } as Record<string, string>,
    request: 'Permintaan',
    download: 'Unduh',
    copy: 'Salin',
    saveArtifact: 'Simpan ke Pustaka',
    saving: 'Menyimpan',
    saved: 'Tersimpan',
    saveFailed: 'Gagal menyimpan ke Pustaka. Ruang penyimpanan browser mungkin penuh.',
    fileFailed: 'File gagal dibuat. Coba lagi.',
    noModel: 'Belum ada model untuk membuat {kind}. Tambahkan koneksi atau model yang mendukung {kind} di API dan model.',
    catalogFailed: 'Daftar model tidak bisa dimuat. Periksa koneksi lalu coba lagi.',
    networkFailed: 'Tidak bisa menjangkau server generasi. Periksa koneksi internet lalu coba lagi.',
    authFailed: 'Sesi atau koneksi model tidak diizinkan. Periksa API key lalu coba lagi.',
    timeoutFailed: 'Render video melewati batas waktu 10 menit. Coba lagi atau pakai durasi lebih pendek.',
    genericFailed: 'Generasi tidak berhasil. Coba lagi.',
    interrupted: 'Halaman dimuat ulang saat proses berjalan. Coba ulangi permintaan ini.',
    mediaExpired: 'Media tidak disimpan setelah halaman dimuat ulang. Buat ulang untuk mendapatkan file baru.',
    documentExpired: 'Isi dokumen tetap tersedia meskipun file belum diunduh.',
    openModels: 'Atur model',
    retry: 'Coba lagi',
    regenerate: 'Buat ulang',
    savedNote: 'Dokumen dan musik bisa disimpan ke Pustaka. Gambar, video, dan suara hanya ada di memori sampai halaman dimuat ulang.',
    noPreview: 'Pratinjau tidak tersedia untuk format ini. Unduh file untuk membukanya.',
    audioUnsupported: 'Browser tidak bisa memutar audio ini. Unduh file untuk membukanya.',
    musicPreparing: 'Menyiapkan pemutar audio',
    tokens: 'token',
    sec: 'dtk',
    model: 'Model',
  },
  en: {
    kinds: { document: 'Document', image: 'Image', video: 'Video', speech: 'Speech', music: 'Music' } as Record<GenerationKind, string>,
    working: 'Generating',
    done: 'Done',
    canceled: 'Canceled',
    failed: 'Failed',
    preparing: 'Choosing a compatible model',
    documentThinking: 'Writing and structuring the document',
    musicThinking: 'Composing melody and rhythm',
    imageRendering: 'Rendering the image',
    speechRendering: 'Converting text to speech',
    videoStarting: 'Starting video render',
    videoWaiting: 'Waiting for the video render',
    videoStatus: { queued: 'queued', running: 'rendering', processing: 'processing', pending: 'pending' } as Record<string, string>,
    request: 'Prompt',
    download: 'Download',
    copy: 'Copy',
    saveArtifact: 'Save to Library',
    saving: 'Saving',
    saved: 'Saved',
    saveFailed: 'Could not save to Library. Browser storage may be full.',
    fileFailed: 'Could not build the file. Try again.',
    noModel: 'No model is available for {kind} yet. Add a connection or model that supports {kind} in API and models.',
    catalogFailed: 'The model catalog could not be loaded. Check your connection and try again.',
    networkFailed: 'The generation server could not be reached. Check your connection and try again.',
    authFailed: 'Your session or model connection was not authorized. Check the API key and try again.',
    timeoutFailed: 'The video render exceeded the 10 minute limit. Try again or use a shorter clip.',
    genericFailed: 'Generation did not complete. Try again.',
    interrupted: 'The page reloaded while this was running. Retry this request.',
    mediaExpired: 'The media was not kept after the page reloaded. Regenerate to get a fresh file.',
    documentExpired: 'The document content is still available even though the file has not been downloaded.',
    openModels: 'Configure models',
    retry: 'Retry',
    regenerate: 'Regenerate',
    savedNote: 'Documents and music can be saved to Library. Images, video, and speech live in memory only until the page reloads.',
    noPreview: 'No preview is available for this format. Download the file to open it.',
    audioUnsupported: 'This browser could not play the audio. Download the file to open it.',
    musicPreparing: 'Preparing audio player',
    tokens: 'tokens',
    sec: 's',
    model: 'Model',
  },
};

const KIND_ICON: Record<GenerationKind, string> = {
  document: 'doc', image: 'image', video: 'video', speech: 'speaker', music: 'speaker',
};

function fmtSeconds(ms: number, lang: string) {
  if (!Number.isFinite(ms) || ms <= 0) return '0';
  return new Intl.NumberFormat(lang, { maximumFractionDigits: 1 }).format(ms / 1000);
}

function fmtTokens(tokens: GenerationResult['tokens'], lang: string) {
  if (!tokens) return '';
  const total = (tokens.in ?? 0) + (tokens.out ?? 0);
  if (total <= 0) return '';
  return `${new Intl.NumberFormat(lang).format(total)} token`;
}

function splitRoute(generation: GenerationResult) {
  if (generation.provider || generation.model) {
    return { provider: generation.provider || '', model: generation.model || '' };
  }
  const via = (generation.via || '').trim();
  const at = via.indexOf(' / ');
  if (at === -1) return { provider: '', model: via || 'AI' };
  return { provider: via.slice(0, at).trim(), model: via.slice(at + 3).trim() };
}

function docExcerpt(content: string) {
  const lines = content.replace(/\r/g, '').split('\n').map((line) => line.trim()).filter(Boolean);
  const selected = lines.filter((line) => !/^```/.test(line)).slice(0, 10);
  return selected.join('\n').slice(0, 560);
}

function stageText(gen: GenerationResult, L: typeof COPY.en) {
  if (gen.stage === 'preparing') return L.preparing;
  if (gen.stage === 'thinking') return gen.kind === 'music' ? L.musicThinking : L.documentThinking;
  if (gen.stage === 'rendering') return gen.kind === 'speech' ? L.speechRendering : L.imageRendering;
  if (gen.stage === 'starting') return L.videoStarting;
  if (gen.stage === 'waiting') {
    const status = gen.job?.status ? (L.videoStatus[gen.job.status] || gen.job.status) : L.videoStatus.pending;
    return `${L.videoWaiting} · ${status}`;
  }
  if (gen.stage === 'finalizing') return L.done;
  return L.working;
}

function RunningVisual({ kind }: { kind: GenerationKind }) {
  if (kind === 'image') {
    return (
      <div className='nf-gen-visual nf-gen-visual-image' aria-hidden='true'>
        <div className='nf-gen-canvas'><span className='nf-gen-scan' /><Icon name='image' className='nf-gen-visual-icon' /></div>
      </div>
    );
  }
  if (kind === 'video') {
    return (
      <div className='nf-gen-visual nf-gen-visual-video' aria-hidden='true'>
        <div className='nf-gen-reel'>
          <span className='nf-gen-reel-track'>{Array.from({ length: 6 }).map((_, i) => <i key={i} />)}</span>
          <span className='nf-gen-reel-frame'><Icon name='video' /></span>
          <span className='nf-gen-reel-track'>{Array.from({ length: 6 }).map((_, i) => <i key={i} />)}</span>
        </div>
      </div>
    );
  }
  if (kind === 'document') {
    return (
      <div className='nf-gen-visual nf-gen-visual-document' aria-hidden='true'>
        <div className='nf-gen-paper'>
          <span className='nf-gen-paper-title' />
          {Array.from({ length: 5 }).map((_, i) => <span key={i} className='nf-gen-paper-line' style={{ width: `${92 - i * 9}%`, animationDelay: `${i * 120}ms` }} />)}
        </div>
      </div>
    );
  }
  if (kind === 'speech') {
    return (
      <div className='nf-gen-visual nf-gen-visual-speech' aria-hidden='true'>
        <div className='nf-gen-wave'>{Array.from({ length: 18 }).map((_, i) => <i key={i} style={{ animationDelay: `${(i % 7) * 90}ms` }} />)}</div>
      </div>
    );
  }
  return (
    <div className='nf-gen-visual nf-gen-visual-music' aria-hidden='true'>
      <div className='nf-gen-eq'>{Array.from({ length: 12 }).map((_, i) => <i key={i} style={{ animationDelay: `${(i % 6) * 110}ms` }} />)}</div>
    </div>
  );
}

function MediaExpired({ gen, L, index, onRegenerate, busy }: {
  gen: GenerationResult; L: typeof COPY.en; index: number; onRegenerate: (index: number) => void; busy: boolean;
}) {
  return (
    <div className='nf-gen-expired'>
      <span className='nf-gen-expired-icon'><Icon name={KIND_ICON[gen.kind]} className='size-5' /></span>
      <div>
        <p>{L.mediaExpired}</p>
        {!busy && <button type='button' className='nf-gen-btn is-primary' onClick={() => onRegenerate(index)}><Icon name='refresh' className='size-4' />{L.regenerate}</button>}
      </div>
    </div>
  );
}

export default function GenerationCard({
  generation: gen, index, live, busy, elapsed, lang, onRegenerate, onOpenModels, onCopy,
}: Props) {
  const langId = lang.toLowerCase().startsWith('id');
  const L = langId ? COPY.id : COPY.en;
  const kindLabel = L.kinds[gen.kind];
  const route = splitRoute(gen);
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [fileError, setFileError] = useState('');
  const [audioUrl, setAudioUrl] = useState('');
  const [blobUrl, setBlobUrl] = useState('');
  const [playing, setPlaying] = useState(false);
  const urlRef = useRef('');

  const buildBlob = async () => {
    if (!gen.filename || typeof gen.content !== 'string') throw new Error('missing content');
    return makeFile(gen.filename, gen.content);
  };

  useEffect(() => {
    if (gen.kind !== 'music' || gen.state !== 'done' || typeof gen.content !== 'string' || !gen.filename) return;
    let cancelled = false;
    void buildBlob().then((blob) => {
      if (cancelled) return;
      const url = URL.createObjectURL(blob);
      urlRef.current = url;
      setAudioUrl(url);
    }).catch(() => { if (!cancelled) setFileError(L.fileFailed); });
    return () => {
      cancelled = true;
      if (urlRef.current) { URL.revokeObjectURL(urlRef.current); urlRef.current = ''; }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gen.kind, gen.state, gen.content, gen.filename, L.fileFailed]);

  useEffect(() => () => { if (blobUrl) URL.revokeObjectURL(blobUrl); }, [blobUrl]);

  const download = async () => {
    setFileError('');
    try {
      let url = gen.kind === 'music' && audioUrl ? audioUrl : blobUrl;
      if (!url) {
        const blob = await buildBlob();
        url = URL.createObjectURL(blob);
        setBlobUrl(url);
      }
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = gen.filename || `${gen.kind}`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
    } catch {
      setFileError(L.fileFailed);
    }
  };

  const saveArtifact = () => {
    if (typeof gen.content !== 'string' || !gen.filename) return;
    setSaveState('saving');
    try {
      const raw = window.localStorage.getItem('nf-artifacts') || '[]';
      const current = JSON.parse(raw) as Array<{ id: string; name: string; content: string; createdAt: number }>;
      const next = [
        { id: crypto.randomUUID(), name: gen.filename, content: gen.content, createdAt: Date.now() },
        ...current.filter((item) => item.name !== gen.filename),
      ].slice(0, 100);
      window.localStorage.setItem('nf-artifacts', JSON.stringify(next));
      setSaveState('saved');
    } catch {
      setSaveState('error');
    }
  };

  const showMedia = (media: GenMedia) => {
    if (gen.kind === 'image') {
      return (
        <a className='nf-gen-image-frame' href={media.dataUrl} target='_blank' rel='noreferrer' title={gen.filename}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={media.dataUrl} alt={gen.title || gen.prompt.slice(0, 140)} className='nf-gen-image' />
          <span className='nf-gen-shine' aria-hidden='true' />
        </a>
      );
    }
    if (gen.kind === 'video') {
      return (
        <div className='nf-gen-video-frame'>
          <video controls playsInline preload='metadata' src={media.dataUrl} aria-label={gen.title || gen.prompt.slice(0, 100)} />
          <span className='nf-gen-curtain' aria-hidden='true' />
        </div>
      );
    }
    return (
      <div className={'nf-gen-audio' + (playing ? ' is-playing' : '')}>
        {gen.kind === 'speech' && (
          <div className='nf-gen-wave is-static' aria-hidden='true'>
            {Array.from({ length: 24 }).map((_, i) => <i key={i} style={{ height: `${20 + ((i * 37) % 70)}%` }} />)}
          </div>
        )}
        <audio
          controls
          src={media.dataUrl}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onEnded={() => setPlaying(false)}
        />
        {gen.kind === 'music' && (
          <div className='nf-gen-eq is-static' aria-hidden='true'>
            {Array.from({ length: 12 }).map((_, i) => <i key={i} style={{ height: `${24 + ((i * 29) % 66)}%` }} />)}
          </div>
        )}
      </div>
    );
  };

  const doneMeta = gen.state === 'done';
  const durationMs = gen.ms ?? ((gen.finishedAt ?? gen.startedAt) - gen.startedAt);
  const tokensLabel = fmtTokens(gen.tokens, lang);
  const modelLine = route.model || gen.model || '';
  const mediaMissing = (gen.kind === 'image' || gen.kind === 'video' || gen.kind === 'speech') && gen.state === 'done' && !gen.media;

  const errorText = () => {
    if (gen.errorCode === 'no-model') return L.noModel.replace('{kind}', kindLabel.toLowerCase());
    if (gen.errorCode === 'catalog') return L.catalogFailed;
    if (gen.errorCode === 'network') return L.networkFailed;
    if (gen.errorCode === 'auth') return L.authFailed;
    if (gen.errorCode === 'video-timeout') return L.timeoutFailed;
    if (gen.errorCode === 'interrupted') return L.interrupted;
    if (gen.errorCode === 'canceled') return L.canceled;
    return gen.error || L.genericFailed;
  };

  if (gen.state === 'error' || gen.state === 'canceled') {
    const needsModels = gen.errorCode === 'no-model' || gen.errorCode === 'auth' || gen.errorCode === 'catalog';
    return (
      <div className={`nf-gen-card nf-gen-${gen.kind} is-${gen.state} nf-pop`}>
        <div className='nf-gen-head'>
          <span className='nf-gen-badge'><Icon name={KIND_ICON[gen.kind]} className='size-4' />{kindLabel}</span>
          <span className='nf-gen-state is-error'><Icon name={gen.state === 'canceled' ? 'x' : 'x'} className='size-3.5' />{gen.state === 'canceled' ? L.canceled : L.failed}</span>
        </div>
        <p className='nf-gen-prompt'>“{gen.prompt.slice(0, 180)}”</p>
        <div className='nf-gen-error' role='alert'>
          <Icon name='x' className='size-4 shrink-0' />
          <span>{errorText()}</span>
        </div>
        <div className='nf-gen-actions'>
          <button type='button' className='nf-gen-btn is-primary' onClick={() => onRegenerate(index)} disabled={busy}>
            <Icon name='refresh' className='size-4' />{L.retry}
          </button>
          {needsModels && (
            <button type='button' className='nf-gen-btn' onClick={onOpenModels}>
              <Icon name='key' className='size-4' />{L.openModels}
            </button>
          )}
        </div>
      </div>
    );
  }

  if (!doneMeta) {
    const runningMs = live ? Math.max(0, elapsed || 0) : Math.max(0, (gen.finishedAt ?? gen.startedAt) - gen.startedAt);
    return (
      <div className={`nf-gen-card nf-gen-${gen.kind} is-running`} role='status' aria-live='polite'>
        <div className='nf-gen-head'>
          <span className='nf-gen-badge'><Icon name={KIND_ICON[gen.kind]} className='size-4' />{kindLabel}</span>
          <span className='nf-gen-state'><Spinner className='size-3.5' />{L.working}</span>
          <span className='nf-gen-time'>{fmtSeconds(runningMs, lang)} {L.sec}</span>
        </div>
        <RunningVisual kind={gen.kind} />
        <div className='nf-gen-progress' aria-hidden='true'><span /></div>
        <div className='nf-gen-running-row'>
          <span className='nf-gen-stage'>{stageText(gen, L)}</span>
          {gen.kind === 'video' && <span className='nf-gen-dots' aria-hidden='true'><i /><i /><i /></span>}
        </div>
        <p className='nf-gen-prompt'>“{gen.prompt.slice(0, 180)}”</p>
        {modelLine && <div className='nf-gen-running-model'><Icon name='spark' className='size-3.5' />{modelLine}</div>}
      </div>
    );
  }

  return (
    <div className={`nf-gen-card nf-gen-${gen.kind} is-done nf-gen-complete`}>
      <div className='nf-gen-head'>
        <span className='nf-gen-badge'><Icon name={KIND_ICON[gen.kind]} className='size-4' />{kindLabel}</span>
        <span className='nf-gen-state is-done'><Icon name='check' className='size-3.5' />{L.done}</span>
        <span className='nf-gen-time'>{fmtSeconds(durationMs, lang)} {L.sec}</span>
      </div>

      {gen.kind === 'document' && typeof gen.content === 'string' && (
        <div className='nf-gen-document'>
          <div className='nf-gen-doc-sheet'>
            <div className='nf-gen-doc-top'>
              <span className='nf-gen-file-icon'><Icon name='doc' className='size-5' /></span>
              <div className='min-w-0'>
                <strong title={gen.filename}>{gen.filename}</strong>
                <small>{(gen.format || gen.filename?.split('.').pop() || '').toUpperCase()}{gen.title ? ` · ${gen.title}` : ''}</small>
              </div>
            </div>
            <pre className='nf-gen-doc-preview'>{docExcerpt(gen.content) || L.noPreview}</pre>
            <span className='nf-gen-doc-unfold' aria-hidden='true' />
          </div>
        </div>
      )}

      {gen.kind === 'image' && gen.media && showMedia(gen.media)}
      {gen.kind === 'video' && gen.media && showMedia(gen.media)}
      {(gen.kind === 'speech') && gen.media && showMedia(gen.media)}
      {gen.kind === 'music' && (
        <div className='nf-gen-music'>
          {audioUrl ? (
            <div className={`nf-gen-audio${playing ? ' is-playing' : ''}`}>
              <div className='nf-gen-eq is-static' aria-hidden='true'>
                {Array.from({ length: 12 }).map((_, i) => <i key={i} style={{ height: `${24 + ((i * 29) % 66)}%` }} />)}
              </div>
              <audio
                controls
                src={audioUrl}
                onPlay={() => setPlaying(true)}
                onPause={() => setPlaying(false)}
                onEnded={() => setPlaying(false)}
              />
            </div>
          ) : (
            <div className='nf-gen-music-loading'><Spinner className='size-4' />{L.musicPreparing}</div>
          )}
          {fileError && <div className='nf-gen-inline-error' role='alert'>{fileError}</div>}
        </div>
      )}

      {mediaMissing && <MediaExpired gen={gen} L={L} index={index} onRegenerate={onRegenerate} busy={busy} />}

      <p className='nf-gen-prompt'>“{gen.prompt.slice(0, 180)}”</p>

      <div className='nf-gen-actions'>
        {(gen.kind === 'document' || gen.kind === 'music') && (
          <>
            <button type='button' className='nf-gen-btn is-primary' onClick={() => void download()}>
              <Icon name='download' className='size-4' />{L.download}
            </button>
            {gen.kind === 'document' && typeof gen.content === 'string' && (
              <button type='button' className='nf-gen-btn' onClick={() => onCopy(gen.content || '')}>
                <Icon name='copy' className='size-4' />{L.copy}
              </button>
            )}
            <button type='button' className='nf-gen-btn' onClick={saveArtifact} disabled={saveState === 'saving' || saveState === 'saved'}>
              <Icon name={saveState === 'saved' ? 'check' : 'bookmark'} className='size-4' />
              {saveState === 'saved' ? L.saved : saveState === 'saving' ? L.saving : L.saveArtifact}
            </button>
          </>
        )}
        {(gen.kind === 'image' || gen.kind === 'video' || gen.kind === 'speech') && gen.media && (
          <a className='nf-gen-btn is-primary' href={gen.media.dataUrl} download={gen.filename}>
            <Icon name='download' className='size-4' />{L.download}
          </a>
        )}
        {!busy && (
          <button type='button' className='nf-gen-btn' onClick={() => onRegenerate(index)}>
            <Icon name='refresh' className='size-4' />{L.regenerate}
          </button>
        )}
      </div>

      {fileError && gen.kind !== 'music' && <div className='nf-gen-inline-error' role='alert'>{fileError}</div>}
      {saveState === 'error' && <div className='nf-gen-inline-error' role='alert'>{L.saveFailed}</div>}
      {doneMeta && (gen.kind === 'image' || gen.kind === 'video' || gen.kind === 'speech') && !mediaMissing && (
        <p className='nf-gen-note'>{L.savedNote}</p>
      )}

      {(modelLine || tokensLabel) && (
        <div className='nf-gen-meta'>
          {modelLine && (
            <span className='nf-gen-meta-model' title={route.provider ? `${route.provider} / ${modelLine}` : modelLine}>
              <Icon name='spark' className='size-3.5' />
              <strong>{modelLine}</strong>
              {route.provider && <small>{route.provider}</small>}
            </span>
          )}
          {route.model && (
            <button type='button' className='nf-gen-meta-more' onClick={onOpenModels} aria-label={L.openModels} title={L.openModels}>
              <Icon name='key' className='size-3.5' />
            </button>
          )}
          {tokensLabel && <><span className='nf-response-meta-sep' aria-hidden='true' /><span>{tokensLabel}</span></>}
        </div>
      )}
    </div>
  );
}
