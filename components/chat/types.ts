import type { Att } from './files';
import type { GenerationResult } from './generation';

export type Level = 'auto' | 'off' | 'low' | 'medium' | 'high' | 'max' | 'extended';

export type Step = {
  id: string;
  key?: string;
  kind: string;
  text: string;
  state: 'run' | 'done' | 'err';
  at: number;
  ms?: number;
  detail?: string;
};

export type Stats = { ms: number; via: string; inTok: number; outTok: number; source?: 'provider' | 'estimated' };

export type Msg = { role: 'user' | 'assistant'; content: string; prefix?: string; files?: Att[]; think?: string; steps?: Step[]; stats?: Stats; generation?: GenerationResult };

export type Chat = { id: string; title: string; messages: Msg[]; updatedAt?: number; err?: string; jobId?: string; jobStatus?: 'queued' | 'running' | 'completed' | 'failed' | 'canceled' };

export type ModelInfo = { id: string; ok: boolean | null; note: string; kind?: string; capabilities?: string[]; confidence?: 'provider' | 'name-based' | 'inferred' };

export type Conn = {
  id: string;
  label: string;
  baseUrl: string;
  model: string;
  models: ModelInfo[];
  on: boolean;
  state: 'new' | 'ok' | 'bad';
  note: string;
  balance: string;
  empty: boolean;
  limits: string;
  skipUntil: number;
};

export type McpTool = { name: string; description: string; schema: Record<string, unknown>; enabled?: boolean };
export type McpServer = { id: string; name: string; url: string; auth: 'bearer' | 'x-api-key' | 'x-goog-api-key' | 'none'; on: boolean; tools: McpTool[]; catalogId?: string };
export type Skill = { id: string; name: string; text: string; on: boolean; source?: string; file?: string };
export type Prefs = { preset: string; about: string; custom: string; plugins: { time: boolean; lang: boolean; brief: boolean }; builtinPlugins: string[]; maxOut: string };
