import type { Att } from "./files";

export type Level = "off" | "low" | "medium" | "high" | "max";

export type Step = {
  id: string;
  key?: string;
  kind: string;
  text: string;
  state: "run" | "done" | "err";
  at: number;
  ms?: number;
  detail?: string;
};
export type Stats = { ms: number; via: string; inTok: number; outTok: number };
export type Msg = { role: "user" | "assistant"; content: string; files?: Att[]; think?: string; steps?: Step[]; stats?: Stats };
export type Chat = { id: string; title: string; messages: Msg[]; err?: string };

export type ModelInfo = { id: string; ok: boolean | null; note: string };
export type Conn = {
  id: string;
  label: string;
  baseUrl: string;
  key: string;
  model: string;
  models: ModelInfo[];
  on: boolean;
  state: "new" | "ok" | "bad";
  note: string;
  balance: string;
  empty: boolean;
  limits: string;
  skipUntil: number;
};

export type McpTool = { name: string; description: string; schema: Record<string, unknown> };
export type Mcp = { id: string; name: string; url: string; token: string; on: boolean; tools: McpTool[] };
export type Skill = { id: string; name: string; text: string; on: boolean };
export type Prefs = {
  preset: string;
  about: string;
  custom: string;
  plugins: { time: boolean; lang: boolean; brief: boolean };
  maxOut: string;
};
export const DEFAULT_PREFS: Prefs = { preset: "default", about: "", custom: "", plugins: { time: true, lang: true, brief: false }, maxOut: "" };
