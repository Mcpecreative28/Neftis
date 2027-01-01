import { AI_PREFIXES } from './ai-prefixes';

export type ChatModeGroup = {
  id: string;
  label: string;
  en: string;
  hint: string;
  hintEn: string;
  icon: string;
  ids: string[];
};

export const CHAT_MODE_GROUPS: ChatModeGroup[] = [
  {
    id: 'essentials', label: 'Sering dipakai', en: 'Everyday', icon: 'spark',
    hint: 'Mode cepat untuk tugas harian.', hintEn: 'Quick modes for everyday work.',
    ids: ['work', 'explain', 'research', 'writing', 'summarize', 'translate', 'plan', 'creative', 'brainstorm', 'compare', 'prompt', 'email'],
  },
  {
    id: 'code', label: 'Kode & teknis', en: 'Code & engineering', icon: 'code',
    hint: 'Membangun, meninjau, dan memperbaiki sistem.', hintEn: 'Build, review, and fix systems.',
    ids: ['code', 'debug', 'review', 'architect', 'test', 'refactor', 'performance', 'api', 'database', 'sql', 'frontend', 'backend', 'devops', 'security', 'threat-model', 'incident', 'git', 'shell', 'regex', 'migration', 'qa', 'commit'],
  },
  {
    id: 'docs', label: 'Dokumen & kerja', en: 'Docs & work', icon: 'doc',
    hint: 'Menulis, merangkum, dan menyiapkan keluaran kerja.', hintEn: 'Write, organize, and produce work deliverables.',
    ids: ['document', 'pdf', 'spreadsheet', 'report', 'specification', 'presentation', 'meeting', 'notes', 'decision', 'data', 'extract', 'classify', 'customer-support', 'localization', 'product', 'seo', 'marketing', 'product-copy', 'blog'],
  },
  {
    id: 'learning', label: 'Belajar & latihan', en: 'Learning & practice', icon: 'graduation-cap',
    hint: 'Memahami topik dan berlatih dengan umpan balik.', hintEn: 'Understand topics and practice with feedback.',
    ids: ['tutor', 'lesson', 'quiz', 'flashcards', 'interview', 'math'],
  },
  {
    id: 'visual', label: 'Visual & desain', en: 'Visual & design', icon: 'image',
    hint: 'Gambar, video, diagram, dan pengalaman pengguna.', hintEn: 'Images, video, diagrams, and user experience.',
    ids: ['image-prompt', 'video', 'storyboard', 'diagram', 'ux', 'accessibility'],
  },
  {
    id: 'audio', label: 'Audio & musik', en: 'Audio & music', icon: 'speaker',
    hint: 'Suara, naskah voiceover, dan komposisi musik.', hintEn: 'Speech, voice scripts, and music composition.',
    ids: ['speech', 'music', 'audio', 'voiceover'],
  },
  {
    id: 'automation', label: 'Agen & otomasi', en: 'Agents & automation', icon: 'network',
    hint: 'Alur kerja, alat MCP, dan integrasi agen.', hintEn: 'Workflows, MCP tools, and agent integrations.',
    ids: ['workflow', 'agent', 'mcp'],
  },
];

export function modeLabel(id: string): string {
  return id ? (AI_PREFIXES[id]?.label ?? id) : 'General chat';
}

export function modeGroupFor(id: string): ChatModeGroup | undefined {
  return CHAT_MODE_GROUPS.find((group) => group.ids.includes(id));
}

export function modeIcon(id: string): string {
  if (!id) return 'chat';
  return modeGroupFor(id)?.icon ?? 'spark';
}

export function groupedModeCount(): number {
  return CHAT_MODE_GROUPS.reduce((total, group) => total + group.ids.length, 0);
}
