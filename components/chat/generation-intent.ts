export type GenerationKind = 'document' | 'image' | 'video' | 'speech' | 'music';

export type GenerationRequest = {
  kind: GenerationKind;
  prompt: string;
  format?: string;
  title?: string;
  aspect?: string;
  seconds?: number;
};

type PrefixSpec = { kind: GenerationKind; format?: string };

const PREFIX_SPECS: Record<string, PrefixSpec> = {
  document: { kind: 'document', format: 'docx' },
  pdf: { kind: 'document', format: 'pdf' },
  spreadsheet: { kind: 'document', format: 'xlsx' },
  presentation: { kind: 'document', format: 'pptx' },
  'image-prompt': { kind: 'image' },
  video: { kind: 'video' },
  music: { kind: 'music' },
  speech: { kind: 'speech', format: 'mp3' },
  tts: { kind: 'speech', format: 'mp3' },
};

const FORMATS: [RegExp, string][] = [
  [/\b(pdf|portable document)\b/i, 'pdf'],
  [/\b(docx|microsoft word|ms word|word)\b/i, 'docx'],
  [/\b(xlsx|excel|spreadsheet|spread sheet)\b/i, 'xlsx'],
  [/\b(pptx|powerpoint|power point|slide|slides|presentasi|presentation|deck)\b/i, 'pptx'],
  [/\b(odt|openoffice|open office|libreoffice writer)\b/i, 'odt'],
  [/\brtf\b/i, 'rtf'],
  [/\b(markdown|md file|\.md)\b/i, 'md'],
  [/\b(html5?|web page|halaman web)\b/i, 'html'],
  [/\bcsv\b/i, 'csv'],
  [/\btsv\b/i, 'tsv'],
  [/\bjson\b/i, 'json'],
  [/\bxml\b/i, 'xml'],
  [/\b(yaml|yml)\b/i, 'yaml'],
  [/\b(svg|vektor|vector graphic)\b/i, 'svg'],
  [/\b(txt|plain text|teks biasa)\b/i, 'txt'],
];

const CREATE_VERB = /\b(buat|buatkan|bikin|bikinin|bikinkan|generate|create|make|produce|compose|write|tulis|tuliskan|susun|susunkan|rancang|rancangkan|hasilkan|render|draw|lukis|lukiskan|gambar|gambarkan|desain|desainkan|design|convert|ubah|ubahkan|jadikan|karang|karangkan|compose)\b/i;

const IMAGE_NOUN = /\b(gambar|foto|ilustrasi|poster|logo|ikon|icon|image|picture|photo|illustration|artwork|wallpaper|avatar|thumbnail|banner|stiker|sticker)\b/i;
const IMAGE_EXCLUDE = /\b(analisis|analisa|jelaskan|terangkan|rangkum|ringkas|baca|deskripsi|deskripsikan|ocr|ekstrak|terjemah|terjemahkan|bandingkan|review|edit|perbaiki|hapus|upscale|caption|alt text|prompt)\b/i;

const VIDEO_NOUN = /\b(video|klip|clip|film|animasi|animation|reel|reels|shorts|cuplikan gerak)\b/i;
const VIDEO_EXCLUDE = /\b(script|skrip|naskah|storyboard|ide|konsep|rencana|tips|caption|deskripsi|analisis|edit|upload|download|ringkasan|rangkum|ringkas|jelaskan|prompt|css|html|javascript|react|kode|code|aplikasi|website)\b/i;

const MUSIC_NOUN = /\b(musik|music|lagu|song|instrumental|melodi|melody|beat|jingle|soundtrack|aransemen|komposisi musik|lo-?fi)\b/i;
const MUSIC_EXCLUDE = /\b(analisis|analisa|rekomendasi|playlist|lirik|lyrics|review|sejarah|jelaskan|rangkum|ringkas|apa itu|fakta|daftar)\b/i;

const SPEECH_NOUN = /\b(tts|text[- ]to[- ]speech|suara|voiceover|voice over|narasi|dubbing|bacakan|ucapkan|spoken|speech|read aloud|audio)\b/i;
const SPEECH_DIRECT = /\b(bacakan|ucapkan|dubbing|tts|text[- ]to[- ]speech|read aloud|speak this|say this)\b/i;
const SPEECH_EXCLUDE = /\b(naskah|script|skrip|ide|gaya|karakter|musik|lagu|instrumental|melodi|transkrip|analisis|analisa|rangkum|ringkas|jelaskan|fakta|teks asli)\b/i;

const DOCUMENT_NOUN = /\b(dokumen|document|file|berkas|makalah|proposal|surat resmi|cv|resume|spreadsheet|presentasi|presentation|slide|slides|ppt|excel|word|pdf|docx|xlsx|pptx|odt|rtf|csv|tsv|json|xml|yaml|yml|html|svg|markdown)\b/i;
const DOCUMENT_EXCLUDE = /\b(rangkum|ringkas|ringkasan|jelaskan|analisis|analisa|review|perbaiki|edit|terjemah|terjemahkan|baca|bahas|poin|ide|outline|kerangka|storyboard|naskah|script|skrip)\b/i;

const FILLER_START = /^(?:(?:tolong|please|bisa|can you|could you|mau|ingin|aku mau|saya mau)\s+)*(?:(?:buatkan|buat|bikin|bikinin|bikinkan|generate|create|make|produce|compose|write|tuliskan|tulis|susunkan|susun|rancangkan|rancang|hasilkan|render|draw|lukiskan|lukis|gambarkan|gambar|desainkan|desain|convert|ubah|ubahkan|jadikan|karangkan|karang)\s+)/i;

function cleanPrompt(text: string) {
  return text.replace(/\s+/g, ' ').trim();
}

function formatIn(text: string): string | undefined {
  for (const [pattern, format] of FORMATS) {
    if (pattern.test(text)) return format;
  }
  return undefined;
}

export function aspectIn(text: string, video = false): string | undefined {
  if (/\b(9\s*:\s*16|portrait|potrait|vertikal|vertical)\b/i.test(text)) return '9:16';
  if (/\b(16\s*:\s*9|lanskap|landscape|widescreen|horizontal|lebar)\b/i.test(text)) return '16:9';
  if (/\b(1\s*:\s*1|persegi|square)\b/i.test(text)) return '1:1';
  if (!video && /\b4\s*:\s*3\b/.test(text)) return '4:3';
  if (!video && /\b3\s*:\s*2\b/.test(text)) return '3:2';
  return undefined;
}

export function secondsIn(text: string): number | undefined {
  const match = /\b(\d{1,2})\s*(?:detik|seconds?|secs?)\b/i.exec(text);
  if (!match) return undefined;
  const seconds = Number(match[1]);
  if (!Number.isFinite(seconds) || seconds < 2 || seconds > 30) return undefined;
  return Math.floor(seconds);
}

function titleIn(text: string, fallback = ''): string {
  const labeled = /\b(?:berjudul|judul(?:nya)?|titled|title(?:d)?)\s*[:\-]?\s*["“”'‘’]?([^"“”'‘’\n]{3,70})/i.exec(text);
  const quoted = /["“”'‘’]([^"“”'‘’\n]{3,70})["“”'‘’]/.exec(text);
  let value = (labeled?.[1] || quoted?.[1] || '').trim();
  if (!value) {
    value = text
      .replace(FILLER_START, '')
      .replace(/\b(?:dalam|dengan|dalam bentuk|dalam format|format|sebagai|menjadi|jadi|as|in|to)\s+(?:format\s+|file\s+)?(?:pdf|docx|word|excel|xlsx|pptx|powerpoint|presentasi|presentation|slide|slides|odt|rtf|markdown|md|html|html5|csv|tsv|json|xml|yaml|yml|svg|txt)\b/gi, '')
      .replace(/\b(?:berformat|format)\s+(?:pdf|docx|word|excel|xlsx|pptx|powerpoint|presentasi|presentation|slide|slides|odt|rtf|markdown|md|html|html5|csv|tsv|json|xml|yaml|yml|svg|txt)\b/gi, '')
      .trim();
    value = value.split(/[.!?\n]/)[0].replace(/[^\p{L}\p{N}\s-]/gu, ' ').replace(/\s+/g, ' ').trim();
    const words = value.split(' ').filter(Boolean).slice(0, 7).join(' ');
    value = words.length >= 3 ? words : '';
  }
  value = value.replace(/\s+/g, ' ').replace(/^[-–—\s]+|[-–—\s]+$/g, '').slice(0, 64).trim();
  if (!value) return fallback;
  return value;
}

/**
 * Detects when a chat message should run a real generation pipeline instead of
 * a plain text completion. Explicit mode prefixes always win; natural-language
 * detection stays conservative so ordinary writing and analysis stay in chat.
 */
export function detectGenerationIntent(input: string, prefix = ''): GenerationRequest | null {
  const text = cleanPrompt(input);
  if (text.length < 2) return null;

  const normalizedPrefix = prefix.trim().toLowerCase();
  if (normalizedPrefix) {
    const spec = PREFIX_SPECS[normalizedPrefix];
    if (!spec) return null;
    return buildRequest(spec.kind, text, spec.format);
  }

  const creating = CREATE_VERB.test(text);
  const speechDirect = SPEECH_DIRECT.test(text);
  if (!creating && !speechDirect) return null;

  const music = MUSIC_NOUN.test(text) && !MUSIC_EXCLUDE.test(text);
  const videoMusic = /\b(video musik|music video)\b/i.test(text);
  if (videoMusic) return buildRequest('video', text);
  if (music) return buildRequest('music', text);

  if (VIDEO_NOUN.test(text) && !VIDEO_EXCLUDE.test(text)) return buildRequest('video', text);
  if (creating && /\bsvg\b/i.test(text) && !DOCUMENT_EXCLUDE.test(text)) return buildRequest('document', text, 'svg');
  if (IMAGE_NOUN.test(text) && !IMAGE_EXCLUDE.test(text)) return buildRequest('image', text);

  const speechNoun = SPEECH_NOUN.test(text);
  if ((speechNoun || speechDirect) && (speechDirect || creating) && !SPEECH_EXCLUDE.test(text)) {
    return buildRequest('speech', text);
  }

  const docFormat = formatIn(text);
  const documentNoun = DOCUMENT_NOUN.test(text);
  if ((docFormat || documentNoun) && !DOCUMENT_EXCLUDE.test(text) && !/\b(gambar|foto|ilustrasi|poster|logo|image|picture|photo)\b/i.test(text)) {
    return buildRequest('document', text, docFormat);
  }

  return null;
}

function buildRequest(kind: GenerationKind, text: string, format?: string): GenerationRequest {
  if (kind === 'document') {
    const resolvedFormat = format || 'pdf';
    return { kind, prompt: text, format: resolvedFormat, title: titleIn(text) || undefined };
  }
  if (kind === 'speech') {
    const hinted = /\b(wav)\b/i.test(text) ? 'wav' : /\b(opus|ogg)\b/i.test(text) ? 'opus' : /\b(mp3)\b/i.test(text) ? 'mp3' : '';
    return { kind, prompt: text, format: hinted || format || 'mp3' };
  }
  if (kind === 'music') {
    return { kind, prompt: text, title: titleIn(text) || undefined };
  }
  if (kind === 'video') {
    return { kind, prompt: text, aspect: aspectIn(text, true), seconds: secondsIn(text) };
  }
  return { kind, prompt: text, aspect: aspectIn(text) };
}

export function generationKindFromPrefix(prefix?: string): GenerationKind | undefined {
  return prefix ? PREFIX_SPECS[prefix.trim().toLowerCase()]?.kind : undefined;
}
