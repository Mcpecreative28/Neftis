export type ModelLike = {
  id: string;
  ok?: boolean | null;
  note?: string;
  kind?: string;
  capabilities?: string[];
  confidence?: 'provider' | 'name-based' | 'inferred' | string;
};

export type CapabilityKey = 'text' | 'vision' | 'image-generation' | 'video-generation' | 'audio-input' | 'audio-output' | 'embeddings' | 'reranking' | 'moderation';
export type ModelGroupId = 'chat' | 'image-generation' | 'video-generation' | 'audio' | 'embedding' | 'other';

export const CAPABILITY_LABEL: Record<CapabilityKey, { id: string; en: string; icon: string }> = {
  text: { id: 'Teks', en: 'Text', icon: 'chat' },
  vision: { id: 'Vision / foto', en: 'Vision / image', icon: 'image' },
  'image-generation': { id: 'Pembuat gambar', en: 'Image generation', icon: 'palette' },
  'video-generation': { id: 'Pembuat video', en: 'Video generation', icon: 'video' },
  'audio-input': { id: 'Input audio', en: 'Audio input', icon: 'mic' },
  'audio-output': { id: 'Output audio', en: 'Audio output', icon: 'speaker' },
  embeddings: { id: 'Embedding', en: 'Embedding', icon: 'layers' },
  reranking: { id: 'Reranking', en: 'Reranking', icon: 'list' },
  moderation: { id: 'Moderasi', en: 'Moderation', icon: 'eye' },
};

export const MODEL_GROUPS: Array<{ id: ModelGroupId; label: string; en: string; icon: string; hintId: string; hintEn: string }> = [
  { id: 'chat', label: 'Chat & penalaran', en: 'Chat & reasoning', icon: 'chat', hintId: 'Bisa dipakai untuk percakapan; label Vision menandai input gambar.', hintEn: 'Usable for conversation; a Vision badge marks image input.' },
  { id: 'image-generation', label: 'Pembuat gambar', en: 'Image generation', icon: 'palette', hintId: 'Model teks-ke-gambar atau editing gambar.', hintEn: 'Text-to-image or image editing models.' },
  { id: 'video-generation', label: 'Pembuat video', en: 'Video generation', icon: 'video', hintId: 'Model teks/gambar-ke-video.', hintEn: 'Text- or image-to-video models.' },
  { id: 'audio', label: 'Audio & suara', en: 'Audio & speech', icon: 'speaker', hintId: 'Transkripsi, TTS, atau model suara.', hintEn: 'Transcription, TTS, or voice models.' },
  { id: 'embedding', label: 'Embedding & utilitas', en: 'Embedding & utilities', icon: 'layers', hintId: 'Embedding, reranking, dan moderasi.', hintEn: 'Embedding, reranking, and moderation.' },
  { id: 'other', label: 'Lainnya', en: 'Other', icon: 'puzzle', hintId: 'Model yang belum bisa dikelompokkan dengan yakin.', hintEn: 'Models that could not be grouped confidently.' },
];

export const MODEL_FILTERS: Array<{ id: string; labelId: string; labelEn: string; icon: string }> = [
  { id: 'all', labelId: 'Semua', labelEn: 'All', icon: 'list' },
  { id: 'chat', labelId: 'Chat', labelEn: 'Chat', icon: 'chat' },
  { id: 'vision', labelId: 'Vision / foto', labelEn: 'Vision / image', icon: 'image' },
  { id: 'image', labelId: 'Gambar', labelEn: 'Image', icon: 'palette' },
  { id: 'video', labelId: 'Video', labelEn: 'Video', icon: 'video' },
  { id: 'audio', labelId: 'Audio', labelEn: 'Audio', icon: 'speaker' },
  { id: 'embedding', labelId: 'Embedding & utilitas', labelEn: 'Embedding & utilities', icon: 'layers' },
  { id: 'other', labelId: 'Lainnya', labelEn: 'Other', icon: 'puzzle' },
];

export function modelKind(model: ModelLike): string {
  return model.kind && model.kind !== 'unknown' ? model.kind : 'chat';
}

export function modelCapabilities(model: ModelLike): CapabilityKey[] {
  const raw = model.capabilities?.length ? model.capabilities : [modelKind(model) === 'chat' ? 'text' : modelKind(model)];
  return raw.filter((cap): cap is CapabilityKey => cap in CAPABILITY_LABEL);
}

export function modelGroup(model: ModelLike): ModelGroupId {
  const kind = modelKind(model);
  if (kind === 'chat') return 'chat';
  if (kind === 'image-generation') return 'image-generation';
  if (kind === 'video-generation') return 'video-generation';
  if (kind === 'audio') return 'audio';
  if (kind === 'embedding' || kind === 'reranking' || kind === 'moderation') return 'embedding';
  return 'other';
}

export function capabilityText(cap: CapabilityKey, langId: boolean): string {
  return CAPABILITY_LABEL[cap]?.[langId ? 'id' : 'en'] ?? cap;
}

export function confidenceText(confidence: string | undefined, langId: boolean): string {
  if (confidence === 'provider') return langId ? 'Dari metadata provider' : 'From provider metadata';
  if (confidence === 'name-based') return langId ? 'Dari nama model' : 'From model name';
  return langId ? 'Perkiraan nama model' : 'Inferred from model name';
}

export function matchesFilter(model: ModelLike, filter: string): boolean {
  if (!filter || filter === 'all') return true;
  const caps = modelCapabilities(model);
  if (filter === 'chat') return modelKind(model) === 'chat';
  if (filter === 'vision') return caps.includes('vision');
  if (filter === 'image') return modelKind(model) === 'image-generation';
  if (filter === 'video') return modelKind(model) === 'video-generation';
  if (filter === 'audio') return modelKind(model) === 'audio';
  if (filter === 'embedding') return modelGroup(model) === 'embedding';
  return modelGroup(model) === 'other';
}
