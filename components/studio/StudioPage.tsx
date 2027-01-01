'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { authClient } from '@/lib/auth/client';
import { Icon } from '@/components/chat/icons';
import { makeFile } from '@/components/chat/artifacts';
import { useLocale } from '@/components/i18n/LocaleProvider';
import WorkspaceShell, { WorkspacePageHeader } from '@/components/workspace/WorkspaceShell';
import { SPEECH_FORMATS, STUDIO_DOCUMENT_FORMATS, documentFormat, type SpeechFormat } from '@/lib/studio/formats';
import './studio.css';

type Connection = { id: string; label: string; baseUrl: string };
type StudioModel = { id: string; connectionId: string; provider: string; baseUrl: string; kind: string; capabilities: string[]; verified: boolean };
type Catalog = { connections: Connection[]; models: StudioModel[] };
type Mode = 'document' | 'image' | 'video' | 'audio';
type AudioTab = 'speech' | 'music';
type PromptKey = 'document' | 'image' | 'video' | 'speech' | 'music';
type Selection = { connectionId: string; modelId: string; manual?: boolean };
type Meta = { via?: string; model?: string; provider?: string; ms?: number; tokens?: { in?: number; out?: number } };
type StudioMedia = { dataUrl: string; mime: string; ext: string; bytes: number };
type DocResult = { kind: 'document'; filename: string; content: string; ext: string; meta: Meta };
type MusicResult = { kind: 'music'; filename: string; content: string; audioUrl: string; meta: Meta };
type MediaResult = { kind: 'image' | 'speech' | 'video'; filename: string; media: StudioMedia; meta: Meta };
type Result = DocResult | MusicResult | MediaResult;
type PollJob = { id: string; jobId: string; engine: 'openai' | 'gemini'; connectionId: string; modelId: string; status: string; startedAt: number };
type ApiJson = {
  ok?: boolean; error?: string; mode?: string; content?: string; format?: string; media?: StudioMedia;
  pending?: boolean; jobId?: string; engine?: string; status?: string;
  via?: string; model?: string; provider?: string; ms?: number; tokens?: { in?: number; out?: number };
  connections?: Connection[]; models?: StudioModel[];
};

const MODES: Mode[] = ['document', 'image', 'video', 'audio'];
const IMAGE_ASPECTS = ['', '1:1', '16:9', '9:16', '4:3', '3:2'];
const VIDEO_ASPECTS = ['', '16:9', '9:16', '1:1'];
const VIDEO_DURATIONS = ['', '4', '6', '8', '10'];
const SAVE_MODEL = /^(?!.*\.\.)[A-Za-z0-9._:\/@+-]{1,120}$/;
const POLL_MS = 5000;
const MAX_POLL_MS = 10 * 60 * 1000;
const PREVIEW_CHARS = 9000;
const MAX_ARTIFACTS = 120;

const FORMAT_SUMMARY_EN: Record<string, string> = {
  pdf: 'Print-ready document', docx: 'Microsoft Word (.docx)', xlsx: 'Spreadsheet (.xlsx)',
  pptx: 'Presentation slides (.pptx)', odt: 'LibreOffice Writer (.odt)', rtf: 'Rich Text (.rtf)',
  md: 'Markdown notes', txt: 'Plain text', html: 'Standalone HTML5 page', csv: 'Table data (.csv)',
  tsv: 'Table data (.tsv)', json: 'Structured data', xml: 'XML data', yaml: 'YAML configuration',
  svg: 'Standard vector graphic',
};

const EN = {
  loading: 'Loading Studio…', eyebrow: 'WORKSPACE / STUDIO', title: 'Studio',
  desc: 'Create documents, images, video, and audio from your saved API connections. Formats, models, and supported endpoints follow your provider.',
  manageKeys: 'Manage API keys', refresh: 'Reload model catalog', refreshShort: 'Reload',
  sourceNote: 'Studio uses your own connections and API keys. No free keys are bundled; image, video, and speech support depends on the endpoints your provider offers.',
  modelsFound: (n: number) => `${n} saved models`,
  catalogFetchError: 'Could not reach the Neftis server. Check your connection and try again.',
  catalogAuthError: 'Your session has expired. Sign in again to load Studio.',
  catalogLoading: 'Loading connections and models…', catalogErrorTitle: 'The model catalog could not be loaded.', retry: 'Try again',
  catalogNotReady: 'The model catalog is still loading. Try again in a moment.',
  noConnections: 'No active API key connections yet.',
  noConnectionsBody: 'Add your own provider and API key first, then come back to Studio to create documents, images, video, or audio.',
  addProvider: 'Add a connection in API keys', openModels: 'Open Model Library',
  onboardDocs: 'Documents in 15 formats', onboardImages: 'Images', onboardVideo: 'Video jobs', onboardAudio: 'Speech and WAV music',
  modeLabel: 'Mode', modelLabel: 'Model & connection',
  modelHint: 'Only models compatible with this mode are listed from your saved connections. You can enter a manual Model ID when a model has not been detected yet.',
  chooseModel: 'Choose a model', unknownProvider: 'Unknown connection', manualBadge: 'manual',
  noCompatible: 'No matching model for this mode in your saved connections. Enter a manual Model ID or add a model on the API keys page.',
  connectionMissing: 'The selected connection is no longer active. Reload the catalog and choose again.',
  manualSummary: 'Model not in the list? Enter it manually',
  manualConnection: 'Connection', manualModel: 'Model ID', manualPlaceholder: 'e.g. gpt-image-1 or veo-3.0-generate-preview',
  manualApply: 'Use this model',
  manualInvalid: 'Model ID may only contain letters, numbers, dots, underscores, colons, slashes, @, +, or - (max 120 characters).',
  manualNoConnection: 'There is no active connection for a manual model.',
  manualHint: 'Manual models are not verified automatically. Make sure the provider supports the selected mode.',
  manualNotice: (id: string) => `Using manual Model ID: ${id}`,
  needModel: 'Choose a model first.', needPrompt: 'Write a request of at least 2 characters.',
  speechTooLong: 'TTS text is limited to 4000 characters per request.',
  rateLimited: 'Too many Studio requests. Try again later.',
  audioKind: 'Audio type',
  speech: 'Speech', music: 'WAV music',
  docTitle: 'Document title (optional)', docTitlePh: 'e.g. Partnership proposal',
  formatLabel: 'File format', formatHint: '15 formats supported. The model writes the content; Neftis turns it into a downloadable file.',
  aspectLabel: 'Aspect ratio', aspectAuto: 'Automatic (provider)', aspectNote: 'Aspect ratio and size depend on model/provider support.',
  durationLabel: 'Duration (optional)', durationAuto: 'Automatic', seconds: (n: number) => `${n} seconds`,
  videoNote: 'Requires a supported video endpoint. Results are returned inline to the browser with a 3 MB cap; larger videos are rejected.',
  voiceLabel: 'Voice (optional)', voicePh: 'Leave empty for the provider default (e.g. alloy or Kore)',
  voiceHint: 'Voice names differ by provider; enter one manually if needed.',
  speechFormat: 'Audio format',
  speechNote: 'Requires an OpenAI-compatible /audio/speech endpoint or Gemini TTS. Audio results are capped at 3 MB.',
  musicNote: 'A chat model writes the note score, then Neftis synthesizes a 16-bit WAV in your browser. Quality depends on the model; this is not a dedicated music service.',
  musicTitle: 'Music title (optional)', musicTitlePh: 'e.g. Warm lo-fi sketch',
  speechPromptLabel: 'Text to speak', speechPromptPh: 'Type or paste the text that should be spoken…',
  musicPromptLabel: 'Describe the music', musicPromptPh: 'e.g. Warm lo-fi at 80 BPM with soft piano and light rain…',
  working: 'Working…', generating: (name: string) => `Creating ${name.toLowerCase()}…`,
  generatingSub: 'The request is running. You can cancel at any time.',
  cancel: 'Cancel', cancelled: 'Request cancelled.',
  videoPending: 'Video is being processed', stopPolling: 'Stop monitoring',
  pollSub: (id: string, time: string) => `Job ${id} · ${time} · checks every 5 seconds (max 10 minutes)`,
  pollStopped: 'Video monitoring stopped on this device. The job may still be running at the provider.',
  videoTimeout: 'The video did not finish after 10 minutes. Monitoring stopped; try again later or use another model.',
  videoDoneNoFile: 'The provider finished the job without returning a video file.',
  videoMissing: 'The provider did not return a video job ID.',
  errorGeneric: 'Something went wrong. Try again.', errorNetwork: 'Could not reach the Neftis server. Check your connection and try again.',
  emptyResult: 'The provider response did not contain a usable result.', errorMusicSynth: 'Could not turn the music score into a WAV file.',
  resultTitle: 'Result', resultEmptyTitle: 'Your result will appear here',
  resultEmptyBody: 'Pick a mode, check the model, then write a request. Documents and music can be saved straight to Artifacts.',
  resultEmptyPoints: [
    'Documents: 15 formats including PDF, Word, Excel, PowerPoint, ODT, RTF, HTML, data, and SVG.',
    'Images, speech, and video: preview and download, up to 3 MB per result.',
    'Every run uses your own API key and provider quota.',
  ],
  resultBusyTitle: 'Preparing the result…', resultBusyBody: 'It will appear here automatically when ready.',
  mediaNote: 'Media results are not saved to Artifacts to stay within browser storage limits.',
  docNote: (ext: string) => `The .${ext} file is built on your device from the model text. Review it before use.`,
  musicResultNote: '16-bit WAV synthesized on your device from the model score.',
  previewTruncated: 'Preview truncated. Download the file for the full content.',
  downloadFile: 'Download file', downloading: 'Preparing…', downloadError: 'Could not build or download the file.',
  copyText: 'Copy text', copied: 'Copied', copyError: 'Could not copy the text. Select it manually.',
  saveArtifact: 'Save to Artifacts', savedArtifact: 'Saved', openArtifacts: 'Open Artifacts',
  artifactError: 'Could not save to Artifacts. Browser storage may be full.',
  defaultDocName: 'document', defaultMusicName: 'music', defaultImageName: 'image', defaultSpeechName: 'speech', defaultVideoName: 'video',
  badges: { document: 'Document', music: 'WAV music', image: 'Image', speech: 'Speech', video: 'Video' } as Record<Result['kind'], string>,
  formatSummaries: FORMAT_SUMMARY_EN,
  statusLabels: { queued: 'queued', starting: 'starting', pending: 'waiting', running: 'rendering', processing: 'rendering', in_progress: 'rendering', completed: 'finishing' } as Record<string, string>,
  keyPrivate: 'API keys never reach the browser.',
  docPromptLabel: 'What should it contain?', docPromptPh: 'Explain the topic, audience, structure, length, and key points…',
  imageHeading: 'Create an image from a description', imageDesc: 'Needs a supported image endpoint, such as OpenAI-compatible /images/generations or Gemini image/Imagen.',
  imagePromptLabel: 'Image prompt', imagePromptPh: 'Describe the subject, style, lighting, composition, and details to avoid…', imageAction: 'Create image',
  videoHeading: 'Start a video job and track it', videoDesc: 'Needs an OpenAI-compatible video endpoint (/videos) or Gemini Veo.',
  videoPromptLabel: 'Video prompt', videoPromptPh: 'Describe the shot, subject, motion, camera, lighting, and mood…', videoAction: 'Create video',
  docHeading: 'Documents ready to download', docDesc: 'A chat model writes the content, then Neftis turns it into a file you can download right away.',
  docAction: 'Create document',
  audioHeading: 'Speech from text or WAV music', audioDesc: 'Speech uses a TTS endpoint; music is composed as a note score by a chat model and synthesized locally to WAV.',
  speechAction: 'Generate speech', musicAction: 'Compose WAV music',
  modeMeta: {
    document: { name: 'Document', hint: '15 file formats', icon: 'doc' },
    image: { name: 'Image', hint: 'Prompt to picture', icon: 'image' },
    video: { name: 'Video', hint: 'Async video job', icon: 'video' },
    audio: { name: 'Audio', hint: 'TTS & WAV music', icon: 'speaker' },
  },
};

const ID: typeof EN = {
  loading: 'Memuat Studio…', eyebrow: 'RUANG KERJA / STUDIO', title: 'Studio',
  desc: 'Buat dokumen, gambar, video, dan audio dari koneksi API yang tersimpan. Format, model, dan endpoint yang didukung mengikuti provider-mu.',
  manageKeys: 'Kelola API key', refresh: 'Muat ulang katalog model', refreshShort: 'Muat ulang',
  sourceNote: 'Studio memakai koneksi dan API key milikmu sendiri. Tidak ada kunci gratis bawaan; dukungan gambar, video, dan suara bergantung pada endpoint yang disediakan provider.',
  modelsFound: (n) => `${n} model tersimpan`,
  catalogFetchError: 'Tidak bisa menghubungi server Neftis. Periksa koneksi lalu coba lagi.',
  catalogAuthError: 'Sesi kamu sudah berakhir. Masuk lagi untuk memuat Studio.',
  catalogLoading: 'Memuat koneksi dan model…', catalogErrorTitle: 'Katalog model belum bisa dimuat.', retry: 'Coba lagi',
  catalogNotReady: 'Katalog model masih dimuat. Coba lagi sebentar.',
  noConnections: 'Belum ada koneksi API key yang aktif.',
  noConnectionsBody: 'Tambahkan provider dan API key milikmu dulu, lalu kembali ke Studio untuk mulai membuat dokumen, gambar, video, atau audio.',
  addProvider: 'Tambah koneksi di API key', openModels: 'Buka Pustaka model',
  onboardDocs: 'Dokumen 15 format', onboardImages: 'Gambar', onboardVideo: 'Job video', onboardAudio: 'Suara dan musik WAV',
  modeLabel: 'Mode', modelLabel: 'Model & koneksi',
  modelHint: 'Hanya model yang kompatibel dengan mode ini yang tampil dari koneksi tersimpan. Kamu bisa memakai Model ID manual bila model belum terdeteksi.',
  chooseModel: 'Pilih model', unknownProvider: 'Koneksi tidak dikenal', manualBadge: 'manual',
  noCompatible: 'Belum ada model yang cocok untuk mode ini di koneksi tersimpan. Isi Model ID manual atau tambahkan model di halaman API key.',
  connectionMissing: 'Koneksi yang dipilih sudah tidak aktif. Muat ulang katalog lalu pilih lagi.',
  manualSummary: 'Model tidak ada di daftar? Isi manual',
  manualConnection: 'Koneksi', manualModel: 'Model ID', manualPlaceholder: 'contoh: gpt-image-1 atau veo-3.0-generate-preview',
  manualApply: 'Pakai model ini',
  manualInvalid: 'Model ID hanya boleh berisi huruf, angka, titik, garis bawah, titik dua, garis miring, @, +, atau - (maksimal 120 karakter).',
  manualNoConnection: 'Belum ada koneksi aktif untuk model manual.',
  manualHint: 'Model manual tidak diverifikasi otomatis. Pastikan provider mendukung mode yang dipilih.',
  manualNotice: (id) => `Memakai Model ID manual: ${id}`,
  needModel: 'Pilih model terlebih dahulu.', needPrompt: 'Tulis permintaan minimal 2 karakter.',
  speechTooLong: 'Teks TTS maksimal 4000 karakter per permintaan.',
  rateLimited: 'Terlalu banyak permintaan Studio. Coba lagi nanti.',
  audioKind: 'Jenis audio',
  speech: 'Suara', music: 'Musik WAV',
  docTitle: 'Judul dokumen (opsional)', docTitlePh: 'mis. Proposal kerja sama',
  formatLabel: 'Format berkas', formatHint: '15 format didukung. Model menulis isi; Neftis merapikannya menjadi berkas yang bisa diunduh.',
  aspectLabel: 'Rasio', aspectAuto: 'Otomatis (provider)', aspectNote: 'Rasio dan ukuran bergantung dukungan model/provider.',
  durationLabel: 'Durasi (opsional)', durationAuto: 'Otomatis', seconds: (n) => `${n} detik`,
  videoNote: 'Butuh endpoint video yang didukung. Hasil dikirim inline ke browser dengan batas 3 MB; video lebih besar akan ditolak.',
  voiceLabel: 'Suara (opsional)', voicePh: 'Kosongkan untuk default provider (mis. alloy atau Kore)',
  voiceHint: 'Nama suara berbeda per provider; isi manual bila perlu.',
  speechFormat: 'Format audio',
  speechNote: 'Butuh endpoint /audio/speech (OpenAI-compatible) atau Gemini TTS. Hasil audio dibatasi 3 MB.',
  musicNote: 'Model chat menulis skor nada, lalu Neftis mensintesis WAV 16-bit di browser. Kualitas bergantung model; ini bukan layanan musik khusus.',
  musicTitle: 'Judul musik (opsional)', musicTitlePh: 'mis. Sketsa lo-fi hangat',
  speechPromptLabel: 'Teks yang diucapkan', speechPromptPh: 'Tulis atau tempel teks yang ingin diubah menjadi suara…',
  musicPromptLabel: 'Deskripsi musik', musicPromptPh: 'mis. Lo-fi hangat 80 BPM dengan piano lembut dan hujan tipis…',
  working: 'Memproses…', generating: (name) => `Sedang membuat ${name.toLowerCase()}…`,
  generatingSub: 'Permintaan sedang berjalan. Kamu bisa membatalkan kapan saja.',
  cancel: 'Batalkan', cancelled: 'Permintaan dibatalkan.',
  videoPending: 'Video sedang diproses', stopPolling: 'Hentikan pantauan',
  pollSub: (id, time) => `Job ${id} · ${time} · cek tiap 5 detik (maks. 10 menit)`,
  pollStopped: 'Pantauan video dihentikan di perangkat ini. Job mungkin masih berjalan di provider.',
  videoTimeout: 'Video belum selesai setelah 10 menit. Pantauan dihentikan; coba lagi nanti atau gunakan model lain.',
  videoDoneNoFile: 'Provider menyelesaikan job tanpa mengirim file video.',
  videoMissing: 'Provider tidak mengembalikan ID job video.',
  errorGeneric: 'Terjadi kesalahan. Coba lagi.', errorNetwork: 'Tidak bisa menghubungi server Neftis. Periksa koneksi lalu coba lagi.',
  emptyResult: 'Respons provider tidak berisi hasil yang bisa dipakai.', errorMusicSynth: 'Gagal mengubah skor musik menjadi WAV.',
  resultTitle: 'Hasil', resultEmptyTitle: 'Hasil akan muncul di sini',
  resultEmptyBody: 'Pilih mode, periksa model, lalu tulis permintaan. Dokumen dan musik bisa langsung disimpan ke Artefak.',
  resultEmptyPoints: [
    'Dokumen: 15 format termasuk PDF, Word, Excel, PowerPoint, ODT, RTF, HTML, data, dan SVG.',
    'Gambar, suara, dan video: pratinjau plus unduh, maksimal 3 MB per hasil.',
    'Semua proses memakai API key dan kuota provider milikmu.',
  ],
  resultBusyTitle: 'Menyiapkan hasil…', resultBusyBody: 'Hasil akan tampil otomatis setelah selesai.',
  mediaNote: 'Hasil media tidak disimpan ke Artefak untuk menjaga batas penyimpanan browser.',
  docNote: (ext) => `Berkas .${ext} dibuat di perangkat dari teks model. Periksa ulang sebelum dipakai.`,
  musicResultNote: 'WAV 16-bit disintesis di perangkat dari skor model.',
  previewTruncated: 'Pratinjau dipotong. Unduh berkas untuk isi lengkap.',
  downloadFile: 'Unduh berkas', downloading: 'Menyiapkan…', downloadError: 'Gagal membuat atau mengunduh berkas.',
  copyText: 'Salin teks', copied: 'Tersalin', copyError: 'Gagal menyalin teks. Pilih teks secara manual.',
  saveArtifact: 'Simpan ke Artefak', savedArtifact: 'Tersimpan', openArtifacts: 'Buka Artefak',
  artifactError: 'Gagal menyimpan ke Artefak. Penyimpanan browser mungkin penuh.',
  defaultDocName: 'dokumen', defaultMusicName: 'musik', defaultImageName: 'gambar', defaultSpeechName: 'suara', defaultVideoName: 'video',
  badges: { document: 'Dokumen', music: 'Musik WAV', image: 'Gambar', speech: 'Suara', video: 'Video' },
  formatSummaries: Object.fromEntries(STUDIO_DOCUMENT_FORMATS.map((format) => [format.id, format.summary])),
  statusLabels: { queued: 'dalam antrean', starting: 'menyiapkan', pending: 'menunggu', running: 'sedang dirender', processing: 'sedang dirender', in_progress: 'sedang dirender', completed: 'menyelesaikan' },
  keyPrivate: 'API key tidak pernah dikirim ke browser.',
  docPromptLabel: 'Isi yang ingin dibuat', docPromptPh: 'Jelaskan topik, audiens, struktur, panjang, dan poin penting…',
  imageHeading: 'Buat gambar dari deskripsi', imageDesc: 'Butuh endpoint gambar yang didukung, misalnya OpenAI-compatible /images/generations atau Gemini image/Imagen.',
  imagePromptLabel: 'Prompt gambar', imagePromptPh: 'Jelaskan subjek, gaya, cahaya, komposisi, dan detail yang ingin dihindari…', imageAction: 'Buat gambar',
  videoHeading: 'Mulai job video, pantau sampai selesai', videoDesc: 'Butuh endpoint video OpenAI-compatible (/videos) atau Gemini Veo.',
  videoPromptLabel: 'Prompt video', videoPromptPh: 'Jelaskan adegan, subjek, gerakan, kamera, cahaya, dan suasana…', videoAction: 'Buat video',
  docHeading: 'Dokumen siap unduh', docDesc: 'Model chat menyusun isi, lalu Neftis merapikannya menjadi berkas yang bisa langsung diunduh.',
  docAction: 'Buat dokumen',
  audioHeading: 'Suara dari teks atau musik WAV', audioDesc: 'Suara memakai endpoint TTS; musik disusun model chat sebagai skor nada lalu disintesis lokal menjadi WAV.',
  speechAction: 'Buat suara', musicAction: 'Susun musik WAV',
  modeMeta: {
    document: { name: 'Dokumen', hint: '15 format berkas', icon: 'doc' },
    image: { name: 'Gambar', hint: 'Prompt jadi gambar', icon: 'image' },
    video: { name: 'Video', hint: 'Job video asinkron', icon: 'video' },
    audio: { name: 'Audio', hint: 'TTS & musik WAV', icon: 'speaker' },
  },
};

const COPY: Record<'id' | 'en', typeof EN> = { id: ID, en: EN };

function makeId() {
  try { return crypto.randomUUID(); } catch { return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`; }
}

function safeName(value: string, fallback: string) {
  const cleaned = value.trim().replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').slice(0, 70).trim();
  return cleaned || fallback;
}

function connectionKey(connectionId: string, modelId: string) {
  return `${connectionId}|${modelId}`;
}

function parseSelection(value: string): Selection | null {
  const at = value.indexOf('|');
  if (at <= 0) return null;
  const connectionId = value.slice(0, at);
  const modelId = value.slice(at + 1);
  return connectionId && modelId ? { connectionId, modelId } : null;
}

function dataUrlToBlob(dataUrl: string) {
  const comma = dataUrl.indexOf(',');
  if (comma < 0) throw new Error('Invalid data URL');
  const head = dataUrl.slice(0, comma);
  const body = dataUrl.slice(comma + 1);
  const mime = /^data:([^;,]+)/i.exec(head)?.[1] || 'application/octet-stream';
  const binary = /;base64/i.test(head) ? atob(body) : decodeURIComponent(body);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type: mime });
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 2500);
}

function metaFromApi(json: ApiJson): Meta {
  return { via: typeof json.via === 'string' ? json.via : undefined, model: typeof json.model === 'string' ? json.model : undefined, provider: typeof json.provider === 'string' ? json.provider : undefined, ms: typeof json.ms === 'number' ? json.ms : undefined, tokens: json.tokens };
}

function formatDuration(ms: number) {
  if (!Number.isFinite(ms) || ms < 0) return '';
  return ms < 1000 ? `${Math.round(ms)} ms` : `${(ms / 1000).toFixed(1)} s`;
}

function formatElapsed(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(total / 60).toString().padStart(2, '0');
  const seconds = (total % 60).toString().padStart(2, '0');
  return `${minutes}:${seconds}`;
}

function resultIcon(kind: Result['kind']) {
  if (kind === 'image') return 'image';
  if (kind === 'video') return 'video';
  if (kind === 'speech' || kind === 'music') return 'speaker';
  return 'doc';
}

export default function StudioPage() {
  const { locale } = useLocale();
  const { data: session, isPending } = authClient.useSession();

  useEffect(() => {
    if (!isPending && !session?.user) window.location.replace('/login?next=%2Fstudio');
  }, [isPending, session]);

  if (isPending || !session?.user) {
    return <main className="studio-loading"><span className="studio-spinner" aria-hidden="true" />{COPY[locale].loading}</main>;
  }

  const name = session.user.name || session.user.email?.split('@')[0] || 'Workspace';
  return <StudioWorkspace user={{ name, email: session.user.email }} />;
}

function StudioWorkspace({ user }: { user: { name: string; email?: string | null } }) {
  const { locale } = useLocale();
  const L = COPY[locale];
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState('');
  const [mode, setMode] = useState<Mode>('document');
  const [audioTab, setAudioTab] = useState<AudioTab>('speech');
  const [selection, setSelection] = useState<Selection | null>(null);
  const [drafts, setDrafts] = useState<Record<PromptKey, string>>({ document: '', image: '', video: '', speech: '', music: '' });
  const [docTitle, setDocTitle] = useState('');
  const [musicTitle, setMusicTitle] = useState('');
  const [formatId, setFormatId] = useState('pdf');
  const [imageAspect, setImageAspect] = useState('');
  const [videoAspect, setVideoAspect] = useState('16:9');
  const [videoSeconds, setVideoSeconds] = useState('');
  const [voice, setVoice] = useState('');
  const [speechFormat, setSpeechFormat] = useState<SpeechFormat>('mp3');
  const [manualConnectionId, setManualConnectionId] = useState('');
  const [manualModelId, setManualModelId] = useState('');
  const [busy, setBusy] = useState(false);
  const [pollJob, setPollJob] = useState<PollJob | null>(null);
  const [now, setNow] = useState(0);
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [actionError, setActionError] = useState('');
  const [downloading, setDownloading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [saved, setSaved] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const audioUrlRef = useRef<string | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  const promptKey: PromptKey = mode === 'audio' ? audioTab : mode;
  const prompt = drafts[promptKey];
  const maxPrompt = promptKey === 'speech' ? 4000 : 8000;
  const meta = L.modeMeta[mode];

  const loadCatalog = useCallback(async () => {
    setCatalogLoading(true);
    setCatalogError('');
    try {
      const res = await fetch('/api/generate', { cache: 'no-store' });
      const json = await res.json().catch(() => ({})) as ApiJson;
      if (!res.ok || !json.ok) {
        setCatalogError(res.status === 401 ? COPY[locale].catalogAuthError : json.error || COPY[locale].catalogFetchError);
        return;
      }
      setCatalog({
        connections: Array.isArray(json.connections) ? json.connections : [],
        models: Array.isArray(json.models) ? json.models : [],
      });
    } catch {
      setCatalogError(COPY[locale].catalogFetchError);
    } finally {
      setCatalogLoading(false);
    }
  }, [locale]);

  useEffect(() => {
    const timer = window.setTimeout(() => { void loadCatalog(); }, 0);
    return () => window.clearTimeout(timer);
  }, [loadCatalog]);

  const compatible = useMemo(() => {
    const all = catalog?.models ?? [];
    if (mode === 'document') return all.filter((model) => model.kind === 'chat' || model.capabilities.includes('text'));
    if (mode === 'image') return all.filter((model) => model.kind === 'image-generation' || model.capabilities.includes('image-generation'));
    if (mode === 'video') return all.filter((model) => model.kind === 'video-generation' || model.capabilities.includes('video-generation'));
    if (audioTab === 'speech') return all.filter((model) => model.capabilities.includes('audio-output'));
    return all.filter((model) => model.kind === 'chat' || model.capabilities.includes('text'));
  }, [catalog, mode, audioTab]);

  const activeSelection = useMemo<Selection | null>(() => {
    if (selection) {
      const listed = catalog?.models.some((model) => model.connectionId === selection.connectionId && model.id === selection.modelId) ?? false;
      if (selection.manual || !listed) return selection;
      if (compatible.some((model) => model.connectionId === selection.connectionId && model.id === selection.modelId)) return selection;
    }
    const first = compatible[0];
    return first ? { connectionId: first.connectionId, modelId: first.id } : null;
  }, [selection, compatible, catalog]);

  const activeManualConnectionId = manualConnectionId && catalog?.connections.some((item) => item.id === manualConnectionId)
    ? manualConnectionId
    : catalog?.connections[0]?.id || '';

  useEffect(() => {
    if (!pollJob) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [pollJob]);

  const revokeAudio = useCallback(() => {
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = null;
    }
  }, []);

  const commitResult = useCallback((next: Result) => {
    revokeAudio();
    setActionError('');
    setCopied(false);
    setSaved(false);
    setResult(next);
  }, [revokeAudio]);

  useEffect(() => () => {
    abortRef.current?.abort();
    revokeAudio();
    if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
  }, [revokeAudio]);

  const grouped = useMemo(() => {
    const groups = new Map<string, StudioModel[]>();
    for (const model of compatible) {
      const existing = groups.get(model.provider) ?? [];
      existing.push(model);
      groups.set(model.provider, existing);
    }
    return Array.from(groups.entries());
  }, [compatible]);

  const selectedConnection = activeSelection ? catalog?.connections.find((connection) => connection.id === activeSelection.connectionId) ?? null : null;
  const selectionInOptions = Boolean(activeSelection && compatible.some((model) => model.connectionId === activeSelection.connectionId && model.id === activeSelection.modelId));
  const selectionKey = activeSelection ? connectionKey(activeSelection.connectionId, activeSelection.modelId) : '';

  const switchMode = (next: Mode) => {
    if (busy || next === mode) return;
    setMode(next);
    setError('');
    setNotice('');
  };

  const switchAudioTab = (next: AudioTab) => {
    if (busy || next === audioTab) return;
    setAudioTab(next);
    setError('');
    setNotice('');
  };

  const updatePrompt = (value: string) => setDrafts((previous) => ({ ...previous, [promptKey]: value }));

  const cancelRequest = () => {
    abortRef.current?.abort();
  };

  const stopPolling = () => {
    setPollJob(null);
    setBusy(false);
    setError('');
    setNotice(L.pollStopped);
  };

  // Video job polling. Re-runs only when a new job starts.
  const activeJobId = pollJob?.id ?? null;
  useEffect(() => {
    const job = pollJob;
    if (!job) return;
    let stopped = false;
    let timer = 0;
    const controller = new AbortController();
    const tick = async () => {
      if (Date.now() - job.startedAt > MAX_POLL_MS) {
        if (stopped) return;
        setPollJob(null);
        setBusy(false);
        setError(COPY[locale].videoTimeout);
        return;
      }
      try {
        const res = await fetch('/api/generate', {
          method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: controller.signal,
          body: JSON.stringify({ mode: 'video-status', connectionId: job.connectionId, model: job.modelId, engine: job.engine, jobId: job.jobId }),
        });
        const json = await res.json().catch(() => ({})) as ApiJson;
        if (stopped) return;
        if (!res.ok || !json.ok) throw new Error(json.error || COPY[locale].errorGeneric);
        if (json.media) {
          commitResult({
            kind: 'video', filename: `${COPY[locale].defaultVideoName}.${json.media.ext}`, media: json.media,
            meta: { via: typeof json.via === 'string' ? json.via : undefined, model: typeof json.model === 'string' ? json.model : undefined, ms: typeof json.ms === 'number' ? json.ms : undefined },
          });
          setPollJob(null);
          setBusy(false);
          setError('');
          setNotice('');
          return;
        }
        if (json.pending === false) throw new Error(COPY[locale].videoDoneNoFile);
        const nextStatus = typeof json.status === 'string' && json.status ? json.status : job.status;
        setPollJob((previous) => previous && previous.id === job.id ? (previous.status === nextStatus ? previous : { ...previous, status: nextStatus }) : previous);
        timer = window.setTimeout(() => { void tick(); }, POLL_MS);
      } catch (caught) {
        if (stopped || controller.signal.aborted) return;
        setError(caught instanceof TypeError ? COPY[locale].errorNetwork : caught instanceof Error && caught.message ? caught.message : COPY[locale].errorGeneric);
        setPollJob(null);
        setBusy(false);
      }
    };
    timer = window.setTimeout(() => { void tick(); }, POLL_MS);
    return () => { stopped = true; window.clearTimeout(timer); controller.abort(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeJobId]);

  const applyManual = () => {
    if (busy) return;
    const connection = catalog?.connections.find((item) => item.id === activeManualConnectionId) ?? catalog?.connections[0];
    const modelId = manualModelId.trim();
    if (!connection) { setError(L.manualNoConnection); return; }
    if (!SAVE_MODEL.test(modelId)) { setError(L.manualInvalid); return; }
    setSelection({ connectionId: connection.id, modelId, manual: true });
    setError('');
    setNotice(L.manualNotice(modelId));
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    setError('');
    setNotice('');
    setActionError('');
    if (!catalog) { setError(L.catalogNotReady); return; }
    if (!activeSelection) { setError(L.needModel); return; }
    const connection = catalog.connections.find((item) => item.id === activeSelection.connectionId);
    if (!connection) { setError(L.connectionMissing); return; }
    const text = drafts[promptKey].trim();
    if (text.length < 2) { setError(L.needPrompt); return; }
    if (mode === 'audio' && audioTab === 'speech' && text.length > 4000) { setError(L.speechTooLong); return; }
    const selectedFormat = documentFormat(formatId) ?? STUDIO_DOCUMENT_FORMATS[0];

    setBusy(true);
    const controller = new AbortController();
    abortRef.current = controller;
    let handoff = false;
    try {
      let payload: Record<string, unknown>;
      if (mode === 'document') payload = { mode: 'document', connectionId: activeSelection.connectionId, model: activeSelection.modelId, prompt: text, title: docTitle.trim(), format: selectedFormat.id };
      else if (mode === 'image') payload = { mode: 'image', connectionId: activeSelection.connectionId, model: activeSelection.modelId, prompt: text, aspect: imageAspect || undefined };
      else if (mode === 'video') payload = { mode: 'video-create', connectionId: activeSelection.connectionId, model: activeSelection.modelId, prompt: text, aspect: videoAspect || undefined, seconds: videoSeconds ? Number(videoSeconds) : undefined };
      else if (audioTab === 'speech') payload = { mode: 'speech', connectionId: activeSelection.connectionId, model: activeSelection.modelId, prompt: text, voice: voice.trim() || undefined, format: speechFormat };
      else payload = { mode: 'music', connectionId: activeSelection.connectionId, model: activeSelection.modelId, prompt: text, title: musicTitle.trim() };

      const res = await fetch('/api/generate', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload), signal: controller.signal,
      });
      const json = await res.json().catch(() => ({})) as ApiJson;
      if (!res.ok || !json.ok) throw new Error(json.error || (res.status === 429 ? L.rateLimited : `HTTP ${res.status}`));
      const resultMeta = metaFromApi(json);

      if (mode === 'document') {
        if (typeof json.content !== 'string' || !json.content.trim()) throw new Error(L.emptyResult);
        const ext = documentFormat(json.format || selectedFormat.id)?.ext || selectedFormat.ext;
        commitResult({ kind: 'document', filename: `${safeName(docTitle, L.defaultDocName)}.${ext}`, content: json.content, ext, meta: resultMeta });
      } else if (mode === 'image') {
        if (!json.media) throw new Error(L.emptyResult);
        commitResult({ kind: 'image', filename: `${L.defaultImageName}.${json.media.ext}`, media: json.media, meta: resultMeta });
      } else if (mode === 'audio' && audioTab === 'speech') {
        if (!json.media) throw new Error(L.emptyResult);
        commitResult({ kind: 'speech', filename: `${L.defaultSpeechName}.${json.media.ext}`, media: json.media, meta: resultMeta });
      } else if (mode === 'audio' && audioTab === 'music') {
        if (typeof json.content !== 'string' || !json.content.trim()) throw new Error(L.emptyResult);
        const filename = `${safeName(musicTitle, L.defaultMusicName)}.wav`;
        let blob: Blob;
        try { blob = await makeFile(filename, json.content); }
        catch { throw new Error(L.errorMusicSynth); }
        revokeAudio();
        const url = URL.createObjectURL(blob);
        audioUrlRef.current = url;
        setActionError('');
        setActionError('');
        setCopied(false);
        setSaved(false);
        setResult({ kind: 'music', filename, content: json.content, audioUrl: url, meta: resultMeta });
      } else {
        if (json.media) {
          commitResult({ kind: 'video', filename: `${L.defaultVideoName}.${json.media.ext}`, media: json.media, meta: resultMeta });
        } else if (json.pending && typeof json.jobId === 'string' && (json.engine === 'openai' || json.engine === 'gemini')) {
          handoff = true;
          setNotice('');
          setPollJob({
            id: makeId(), jobId: json.jobId, engine: json.engine, connectionId: activeSelection.connectionId, modelId: activeSelection.modelId,
            status: typeof json.status === 'string' && json.status ? json.status : 'queued', startedAt: Date.now(),
          });
          setNow(Date.now());
        } else {
          throw new Error(L.videoMissing);
        }
      }
    } catch (caught) {
      if (controller.signal.aborted) setNotice(L.cancelled);
      else if (caught instanceof TypeError) setError(L.errorNetwork);
      else setError(caught instanceof Error && caught.message ? caught.message : L.errorGeneric);
    } finally {
      if (abortRef.current === controller) abortRef.current = null;
      if (!handoff) setBusy(false);
    }
  };

  const copyResult = async () => {
    if (!result || (result.kind !== 'document' && result.kind !== 'music')) return;
    try {
      await navigator.clipboard.writeText(result.content);
      setCopied(true);
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setActionError(L.copyError);
    }
  };

  const downloadDocument = async () => {
    if (!result || result.kind !== 'document') return;
    setDownloading(true);
    setActionError('');
    try {
      const blob = await makeFile(result.filename, result.content);
      downloadBlob(blob, result.filename);
    } catch {
      setActionError(L.downloadError);
    } finally {
      setDownloading(false);
    }
  };

  const downloadMedia = (media: StudioMedia, filename: string) => {
    try {
      downloadBlob(dataUrlToBlob(media.dataUrl), filename);
    } catch {
      setActionError(L.downloadError);
    }
  };

  const saveResult = () => {
    if (!result || (result.kind !== 'document' && result.kind !== 'music')) return;
    try {
      const raw = window.localStorage.getItem('nf-artifacts');
      const parsed = raw ? JSON.parse(raw) as unknown : [];
      const existing = Array.isArray(parsed) ? parsed.filter((item) => item && typeof item === 'object' && typeof (item as { name?: unknown }).name === 'string') : [];
      const entry = { id: makeId(), name: result.filename, content: result.content, createdAt: Date.now() };
      window.localStorage.setItem('nf-artifacts', JSON.stringify([entry, ...existing].slice(0, MAX_ARTIFACTS)));
      setSaved(true);
      setActionError('');
    } catch {
      setActionError(L.artifactError);
    }
  };

  const promptCopy = mode === 'audio'
    ? (audioTab === 'speech' ? { label: L.speechPromptLabel, placeholder: L.speechPromptPh } : { label: L.musicPromptLabel, placeholder: L.musicPromptPh })
    : { label: mode === 'document' ? L.docPromptLabel : mode === 'image' ? L.imagePromptLabel : L.videoPromptLabel, placeholder: mode === 'document' ? L.docPromptPh : mode === 'image' ? L.imagePromptPh : L.videoPromptPh };
  const heading = mode === 'document' ? L.docHeading : mode === 'image' ? L.imageHeading : mode === 'video' ? L.videoHeading : L.audioHeading;
  const description = mode === 'document' ? L.docDesc : mode === 'image' ? L.imageDesc : mode === 'video' ? L.videoDesc : L.audioDesc;
  const actionLabel = mode === 'document' ? L.docAction : mode === 'image' ? L.imageAction : mode === 'video' ? L.videoAction : audioTab === 'speech' ? L.speechAction : L.musicAction;
  const elapsed = pollJob ? Math.max(0, now - pollJob.startedAt) : 0;
  const shortJob = pollJob ? pollJob.jobId.slice(-12) : '';
  const jobStatusText = pollJob ? (L.statusLabels[pollJob.status.toLowerCase()] || pollJob.status.slice(0, 28)) : '';
  const disabled = busy || catalogLoading;

  return (
    <WorkspaceShell active="/studio" user={user} hideHeader>
      <div className="studio-content">
        <WorkspacePageHeader
          eyebrow={L.eyebrow}
          title={L.title}
          description={L.desc}
          actions={<>
            <button type="button" className="studio-btn is-soft" onClick={() => { void loadCatalog(); }} disabled={catalogLoading || busy} title={L.refresh}>
              <Icon name="refresh" className={'studio-icon' + (catalogLoading ? ' is-spinning' : '')} />
              <span>{L.refreshShort}</span>
            </button>
            <Link href="/providers" className="studio-btn is-soft"><Icon name="key" className="studio-icon" /><span>{L.manageKeys}</span></Link>
          </>}
        />

        <div className="studio-strip">
          <p><Icon name="lock" className="studio-icon" /><span>{L.sourceNote}</span></p>
          {catalog && <span className="studio-chip">{L.modelsFound(catalog.models.length)}</span>}
        </div>

        {catalogError && catalog && (
          <div className="studio-alert is-error studio-inline-alert" role="alert">
            <Icon name="x" className="studio-icon" /><span>{catalogError}</span>
            <button type="button" className="studio-link" onClick={() => { void loadCatalog(); }} disabled={catalogLoading}>{L.retry}</button>
          </div>
        )}

        {!catalog && (
          catalogLoading ? (
            <div className="studio-card studio-state-card" role="status">
              <span className="studio-spinner" aria-hidden="true" /><p>{L.catalogLoading}</p>
            </div>
          ) : (
            <div className="studio-card studio-state-card">
              <span className="studio-state-icon"><Icon name="server" className="studio-icon" /></span>
              <h2>{L.catalogErrorTitle}</h2>
              <p>{catalogError || L.catalogFetchError}</p>
              <button type="button" className="studio-btn is-primary" onClick={() => { void loadCatalog(); }} disabled={catalogLoading}>
                <Icon name="refresh" className="studio-icon" /><span>{L.retry}</span>
              </button>
            </div>
          )
        )}

        {catalog && catalog.connections.length === 0 && (
          <div className="studio-card studio-state-card studio-onboard">
            <span className="studio-state-icon"><Icon name="key" className="studio-icon" /></span>
            <h2>{L.noConnections}</h2>
            <p>{L.noConnectionsBody}</p>
            <ul className="studio-onboard-list">
              <li><Icon name="doc" className="studio-icon" />{L.onboardDocs}</li>
              <li><Icon name="image" className="studio-icon" />{L.onboardImages}</li>
              <li><Icon name="video" className="studio-icon" />{L.onboardVideo}</li>
              <li><Icon name="speaker" className="studio-icon" />{L.onboardAudio}</li>
            </ul>
            <div className="studio-state-actions">
              <Link href="/providers" className="studio-btn is-primary"><Icon name="key" className="studio-icon" /><span>{L.addProvider}</span></Link>
              <Link href="/models" className="studio-btn is-soft"><Icon name="globe" className="studio-icon" /><span>{L.openModels}</span></Link>
            </div>
          </div>
        )}

        {catalog && catalog.connections.length > 0 && (
          <>
            <div className="studio-modes" role="tablist" aria-label={L.modeLabel}>
              {MODES.map((item) => {
                const modeMeta = L.modeMeta[item];
                return (
                  <button
                    key={item}
                    type="button"
                    role="tab"
                    aria-selected={mode === item}
                    className={'studio-mode' + (mode === item ? ' is-active' : '')}
                    onClick={() => switchMode(item)}
                    disabled={busy}
                  >
                    <span className="studio-mode-icon"><Icon name={modeMeta.icon} className="studio-icon" /></span>
                    <span className="studio-mode-copy"><strong>{modeMeta.name}</strong><small>{modeMeta.hint}</small></span>
                  </button>
                );
              })}
            </div>

            {busy && (
              <div className="studio-live" role="status" aria-live="polite">
                <span className="studio-live-pulse" aria-hidden="true" />
                <div className="studio-live-copy">
                  <strong>{pollJob ? `${L.videoPending} · ${jobStatusText}` : L.generating(meta.name)}</strong>
                  <small>{pollJob ? L.pollSub(shortJob, formatElapsed(elapsed)) : L.generatingSub}</small>
                </div>
                <button type="button" className="studio-btn is-soft is-small" onClick={pollJob ? stopPolling : cancelRequest}>
                  {pollJob ? L.stopPolling : L.cancel}
                </button>
              </div>
            )}

            <div className="studio-grid">
              <section className="studio-card studio-form-card" aria-labelledby="studio-form-title">
                <header className="studio-card-head">
                  <h2 id="studio-form-title">{heading}</h2>
                  <p>{description}</p>
                </header>

                {mode === 'audio' && (
                  <div className="studio-subtabs" role="tablist" aria-label={L.audioKind}>
                    <button type="button" role="tab" aria-selected={audioTab === 'speech'} className={'studio-subtab' + (audioTab === 'speech' ? ' is-active' : '')} onClick={() => switchAudioTab('speech')} disabled={busy}>
                      <Icon name="mic" className="studio-icon" />{L.speech}
                    </button>
                    <button type="button" role="tab" aria-selected={audioTab === 'music'} className={'studio-subtab' + (audioTab === 'music' ? ' is-active' : '')} onClick={() => switchAudioTab('music')} disabled={busy}>
                      <Icon name="speaker" className="studio-icon" />{L.music}
                    </button>
                  </div>
                )}

                <form className="studio-form" onSubmit={(event) => { void submit(event); }} noValidate>
                  <div className="studio-field">
                    <label htmlFor="studio-model">{L.modelLabel}</label>
                    <div className="studio-select-wrap">
                      <select
                        id="studio-model"
                        value={selectionKey}
                        disabled={disabled}
                        onChange={(event) => {
                          const next = parseSelection(event.target.value);
                          if (!next) return;
                          setSelection(next);
                          setError('');
                          setNotice('');
                        }}
                      >
                        {!activeSelection && <option value="">{catalogLoading ? L.catalogLoading : L.chooseModel}</option>}
                        {activeSelection && !selectionInOptions && (
                          <option value={selectionKey}>{activeSelection.modelId} · {selectedConnection?.label || L.unknownProvider} ({L.manualBadge})</option>
                        )}
                        {grouped.map(([provider, models]) => (
                          <optgroup key={provider} label={provider}>
                            {models.map((model) => <option key={model.id} value={connectionKey(model.connectionId, model.id)}>{model.id}</option>)}
                          </optgroup>
                        ))}
                      </select>
                      <Icon name="chevron" className="studio-select-chevron" />
                    </div>
                    {activeSelection && (
                      <p className="studio-model-meta">
                        <span>{selectedConnection?.label || L.unknownProvider}</span>
                        <span className="studio-dot" aria-hidden="true" />
                        <code>{activeSelection.modelId}</code>
                        {!selectionInOptions && <span className="studio-badge">{L.manualBadge}</span>}
                      </p>
                    )}
                    {compatible.length === 0 && !activeSelection && <p className="studio-hint">{L.noCompatible}</p>}
                    <p className="studio-hint">{L.modelHint}</p>
                  </div>

                  {mode === 'document' && (
                    <>
                      <div className="studio-field">
                        <label htmlFor="studio-doc-title">{L.docTitle}</label>
                        <input id="studio-doc-title" type="text" value={docTitle} maxLength={80} placeholder={L.docTitlePh} onChange={(event) => setDocTitle(event.target.value)} disabled={disabled} autoComplete="off" />
                      </div>
                      <fieldset className="studio-field studio-fieldset">
                        <legend>{L.formatLabel}</legend>
                        <div className="studio-formats">
                          {STUDIO_DOCUMENT_FORMATS.map((format) => (
                            <button
                              key={format.id}
                              type="button"
                              className={'studio-format' + (formatId === format.id ? ' is-active' : '')}
                              aria-pressed={formatId === format.id}
                              onClick={() => setFormatId(format.id)}
                              disabled={disabled}
                            >
                              <span className="studio-format-head"><strong>{format.label}</strong><em>.{format.ext}</em></span>
                              <small>{L.formatSummaries[format.id] || format.summary}</small>
                            </button>
                          ))}
                        </div>
                        <p className="studio-hint">{L.formatHint}</p>
                      </fieldset>
                    </>
                  )}

                  {mode === 'image' && (
                    <div className="studio-field">
                      <label htmlFor="studio-image-aspect">{L.aspectLabel}</label>
                      <div className="studio-select-wrap">
                        <select id="studio-image-aspect" value={imageAspect} onChange={(event) => setImageAspect(event.target.value)} disabled={disabled}>
                          {IMAGE_ASPECTS.map((value) => <option key={value || 'auto'} value={value}>{value || L.aspectAuto}</option>)}
                        </select>
                        <Icon name="chevron" className="studio-select-chevron" />
                      </div>
                      <p className="studio-hint">{L.aspectNote}</p>
                    </div>
                  )}

                  {mode === 'video' && (
                    <>
                      <div className="studio-field-row">
                        <div className="studio-field">
                          <label htmlFor="studio-video-aspect">{L.aspectLabel}</label>
                          <div className="studio-select-wrap">
                            <select id="studio-video-aspect" value={videoAspect} onChange={(event) => setVideoAspect(event.target.value)} disabled={disabled}>
                              {VIDEO_ASPECTS.map((value) => <option key={value || 'auto'} value={value}>{value || L.aspectAuto}</option>)}
                            </select>
                            <Icon name="chevron" className="studio-select-chevron" />
                          </div>
                        </div>
                        <div className="studio-field">
                          <label htmlFor="studio-video-duration">{L.durationLabel}</label>
                          <div className="studio-select-wrap">
                            <select id="studio-video-duration" value={videoSeconds} onChange={(event) => setVideoSeconds(event.target.value)} disabled={disabled}>
                              {VIDEO_DURATIONS.map((value) => <option key={value || 'auto'} value={value}>{value ? L.seconds(Number(value)) : L.durationAuto}</option>)}
                            </select>
                            <Icon name="chevron" className="studio-select-chevron" />
                          </div>
                        </div>
                      </div>
                      <p className="studio-hint is-note"><Icon name="video" className="studio-icon" /><span>{L.videoNote}</span></p>
                    </>
                  )}

                  {mode === 'audio' && audioTab === 'speech' && (
                    <>
                      <div className="studio-field-row">
                        <div className="studio-field">
                          <label htmlFor="studio-voice">{L.voiceLabel}</label>
                          <input id="studio-voice" type="text" value={voice} maxLength={60} list="studio-voice-options" placeholder={L.voicePh} onChange={(event) => setVoice(event.target.value)} disabled={disabled} autoComplete="off" spellCheck={false} />
                          <datalist id="studio-voice-options">
                            {['alloy', 'nova', 'shimmer', 'echo', 'fable', 'onyx', 'Kore', 'Puck', 'Charon'].map((name) => <option key={name} value={name} />)}
                          </datalist>
                        </div>
                        <div className="studio-field">
                          <label htmlFor="studio-speech-format">{L.speechFormat}</label>
                          <div className="studio-select-wrap">
                            <select id="studio-speech-format" value={speechFormat} onChange={(event) => setSpeechFormat(event.target.value as SpeechFormat)} disabled={disabled}>
                              {SPEECH_FORMATS.map((format) => <option key={format.id} value={format.id}>{format.label}</option>)}
                            </select>
                            <Icon name="chevron" className="studio-select-chevron" />
                          </div>
                        </div>
                      </div>
                      <p className="studio-hint">{L.voiceHint}</p>
                      <p className="studio-hint is-note"><Icon name="speaker" className="studio-icon" /><span>{L.speechNote}</span></p>
                    </>
                  )}

                  {mode === 'audio' && audioTab === 'music' && (
                    <>
                      <div className="studio-field">
                        <label htmlFor="studio-music-title">{L.musicTitle}</label>
                        <input id="studio-music-title" type="text" value={musicTitle} maxLength={80} placeholder={L.musicTitlePh} onChange={(event) => setMusicTitle(event.target.value)} disabled={disabled} autoComplete="off" />
                      </div>
                      <p className="studio-hint is-note"><Icon name="spark" className="studio-icon" /><span>{L.musicNote}</span></p>
                    </>
                  )}

                  <div className="studio-field">
                    <div className="studio-label-row">
                      <label htmlFor="studio-prompt">{promptCopy.label}</label>
                      <span className={'studio-counter' + (mode === 'audio' && audioTab === 'speech' && prompt.length > 3800 ? ' is-near' : '')}>{prompt.length}/{maxPrompt}</span>
                    </div>
                    <textarea
                      id="studio-prompt"
                      value={prompt}
                      rows={mode === 'document' ? 6 : 4}
                      maxLength={maxPrompt}
                      placeholder={promptCopy.placeholder}
                      onChange={(event) => updatePrompt(event.target.value)}
                      disabled={disabled}
                    />
                  </div>

                  {catalog && (
                    <details className="studio-manual">
                      <summary><Icon name="sliders" className="studio-icon" /><span>{L.manualSummary}</span></summary>
                      <div className="studio-manual-body">
                        <div className="studio-field-row">
                          <div className="studio-field">
                            <label htmlFor="studio-manual-connection">{L.manualConnection}</label>
                            <div className="studio-select-wrap">
                              <select id="studio-manual-connection" value={activeManualConnectionId} onChange={(event) => setManualConnectionId(event.target.value)} disabled={disabled}>
                                {catalog.connections.map((connection) => <option key={connection.id} value={connection.id}>{connection.label}</option>)}
                              </select>
                              <Icon name="chevron" className="studio-select-chevron" />
                            </div>
                          </div>
                          <div className="studio-field">
                            <label htmlFor="studio-manual-model">{L.manualModel}</label>
                            <input id="studio-manual-model" type="text" value={manualModelId} maxLength={120} placeholder={L.manualPlaceholder} onChange={(event) => setManualModelId(event.target.value)} disabled={disabled} autoComplete="off" spellCheck={false} />
                          </div>
                        </div>
                        <div className="studio-manual-actions">
                          <button type="button" className="studio-btn is-soft is-small" onClick={applyManual} disabled={disabled}><Icon name="check" className="studio-icon" /><span>{L.manualApply}</span></button>
                          <p className="studio-hint">{L.manualHint}</p>
                        </div>
                      </div>
                    </details>
                  )}

                  {error && <p className="studio-alert is-error" role="alert"><Icon name="x" className="studio-icon" /><span>{error}</span></p>}
                  {notice && <p className="studio-alert is-info" role="status"><Icon name="check" className="studio-icon" /><span>{notice}</span></p>}

                  <div className="studio-actions">
                    <button type="submit" className="studio-btn is-primary studio-generate" disabled={disabled || busy || !catalog}>
                      {busy ? <span className="studio-spinner is-small" aria-hidden="true" /> : <Icon name={meta.icon} className="studio-icon" />}
                      <span>{busy ? L.working : actionLabel}</span>
                    </button>
                    {busy && (
                      <button type="button" className="studio-btn is-ghost" onClick={pollJob ? stopPolling : cancelRequest}>
                        {pollJob ? L.stopPolling : L.cancel}
                      </button>
                    )}
                    <span className="studio-private"><Icon name="lock" className="studio-icon" />{L.keyPrivate}</span>
                  </div>
                </form>
              </section>

              <section className="studio-card studio-result-card" aria-labelledby="studio-result-title" aria-live="polite">
                {result ? (
                  <>
                    <header className="studio-result-head">
                      <span className="studio-result-icon"><Icon name={resultIcon(result.kind)} className="studio-icon" /></span>
                      <div className="studio-result-title">
                        <span className="studio-kicker">{L.resultTitle}</span>
                        <h2 id="studio-result-title">{result.filename}</h2>
                      </div>
                      <span className="studio-badge is-type">{L.badges[result.kind]}</span>
                    </header>

                    <div className="studio-result-meta">
                      {result.meta.via && <span>{result.meta.via}</span>}
                      {typeof result.meta.ms === 'number' && <span>{formatDuration(result.meta.ms)}</span>}
                      {result.meta.tokens && <span>{result.meta.tokens.in ?? 0} → {result.meta.tokens.out ?? 0} token</span>}
                    </div>

                    <div className="studio-result-body">
                      {result.kind === 'document' && (
                        <>
                          <pre className="studio-doc-preview" tabIndex={0}>{result.content.length > PREVIEW_CHARS ? result.content.slice(0, PREVIEW_CHARS) : result.content}</pre>
                          {result.content.length > PREVIEW_CHARS && <p className="studio-hint">{L.previewTruncated}</p>}
                        </>
                      )}
                      {result.kind === 'music' && (
                        <div className="studio-audio-box">
                          <Icon name="speaker" className="studio-icon" />
                          <audio controls preload="metadata" src={result.audioUrl} className="studio-audio" />
                        </div>
                      )}
                      {result.kind === 'speech' && (
                        <div className="studio-audio-box">
                          <Icon name="speaker" className="studio-icon" />
                          <audio controls preload="metadata" src={result.media.dataUrl} className="studio-audio" />
                        </div>
                      )}
                      {result.kind === 'image' && (
                        <div className="studio-media-frame">
                          <img src={result.media.dataUrl} alt={L.badges.image} loading="lazy" decoding="async" />
                        </div>
                      )}
                      {result.kind === 'video' && (
                        <div className="studio-media-frame is-video">
                          <video src={result.media.dataUrl} controls playsInline preload="metadata" />
                        </div>
                      )}
                    </div>

                    <div className="studio-result-actions">
                      {result.kind === 'document' && (
                        <>
                          <button type="button" className="studio-btn is-primary is-small" onClick={() => { void downloadDocument(); }} disabled={downloading}>
                            {downloading ? <span className="studio-spinner is-small" aria-hidden="true" /> : <Icon name="download" className="studio-icon" />}
                            <span>{downloading ? L.downloading : `${L.downloadFile} .${result.ext}`}</span>
                          </button>
                          <button type="button" className="studio-btn is-soft is-small" onClick={() => { void copyResult(); }}>
                            <Icon name={copied ? 'check' : 'copy'} className="studio-icon" /><span>{copied ? L.copied : L.copyText}</span>
                          </button>
                          <button type="button" className="studio-btn is-soft is-small" onClick={saveResult} disabled={saved}>
                            <Icon name={saved ? 'check' : 'bookmark'} className="studio-icon" /><span>{saved ? L.savedArtifact : L.saveArtifact}</span>
                          </button>
                        </>
                      )}
                      {result.kind === 'music' && (
                        <>
                          <a href={result.audioUrl} download={result.filename} className="studio-btn is-primary is-small">
                            <Icon name="download" className="studio-icon" /><span>{L.downloadFile} .wav</span>
                          </a>
                          <button type="button" className="studio-btn is-soft is-small" onClick={saveResult} disabled={saved}>
                            <Icon name={saved ? 'check' : 'bookmark'} className="studio-icon" /><span>{saved ? L.savedArtifact : L.saveArtifact}</span>
                          </button>
                        </>
                      )}
                      {(result.kind === 'image' || result.kind === 'speech' || result.kind === 'video') && (
                        <button type="button" className="studio-btn is-primary is-small" onClick={() => downloadMedia(result.media, result.filename)}>
                          <Icon name="download" className="studio-icon" /><span>{L.downloadFile} .{result.media.ext}</span>
                        </button>
                      )}
                      {saved && <Link href="/artifacts" className="studio-link is-small"><span>{L.openArtifacts}</span><Icon name="arrow-right" className="studio-icon" /></Link>}
                    </div>

                    {actionError && <p className="studio-alert is-error" role="alert"><Icon name="x" className="studio-icon" /><span>{actionError}</span></p>}

                    <p className="studio-result-note">
                      {result.kind === 'document' ? L.docNote(result.ext) : result.kind === 'music' ? L.musicResultNote : L.mediaNote}
                    </p>
                  </>
                ) : busy ? (
                  <div className="studio-result-empty is-busy">
                    <span className="studio-empty-icon"><span className="studio-spinner" aria-hidden="true" /></span>
                    <h2 id="studio-result-title">{L.resultBusyTitle}</h2>
                    <p>{L.resultBusyBody}</p>
                  </div>
                ) : (
                  <div className="studio-result-empty">
                    <span className="studio-empty-icon"><Icon name="wand" className="studio-icon" /></span>
                    <h2 id="studio-result-title">{L.resultEmptyTitle}</h2>
                    <p>{L.resultEmptyBody}</p>
                    <ul className="studio-result-points">
                      {L.resultEmptyPoints.map((point) => <li key={point}>{point}</li>)}
                    </ul>
                  </div>
                )}
              </section>
            </div>
          </>
        )}
      </div>
    </WorkspaceShell>
  );
}
