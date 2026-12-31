/** Client-side workspace entities (localStorage until DB tables exist). */

export type MemoryItem = {
  id: string;
  title: string;
  content: string;
  /** When false, memory is kept but not injected into chat context. */
  enabled: boolean;
  tags: string[];
  createdAt: number;
  updatedAt: number;
};

export type ProjectItem = {
  id: string;
  name: string;
  description: string;
  /** System-style instructions applied when chatting in this project. */
  instructions: string;
  chatIds: string[];
  /** File metadata only — blobs stay in chat attachments. */
  files: { id: string; name: string; mime: string; size: number }[];
  createdAt: number;
  updatedAt: number;
};

export type SkillItem = {
  id: string;
  name: string;
  text: string;
  on: boolean;
  source?: string;
  file?: string;
  createdAt?: number;
  updatedAt?: number;
};

export const STORAGE_KEYS = {
  memory: 'nf-memory',
  projects: 'nf-projects',
  skills: 'nf-skills',
  chats: 'nf-chats',
} as const;
