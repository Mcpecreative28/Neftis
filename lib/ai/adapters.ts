/**
 * Provider adapter layer.
 *
 * Neftis is BYOK: the user supplies a Base URL and an API key. The API style is
 * detected from the host (Anthropic, Gemini) and everything else - including
 * custom base URLs - is treated as OpenAI-compatible. This module exposes one
 * uniform adapter interface so UI code and future features (image/video
 * generation, model capability detection) never branch on the provider again.
 * The implementation lives in engine.ts; this file only binds it per kind.
 */
import {
  appendTurn, authHeaders, buildHistory, buildRequest, listModels, probe, readRound,
  type Emit, type Level, type Msg, type Round, type Route, type Tool,
} from './engine';
import { hostKind, type Kind } from './meta';

export type ProviderAdapter = {
  kind: Kind;
  /** Auth headers for the provider's API style. */
  headers: (key: string) => Record<string, string>;
  /** Discover model IDs; throws RouteError with a readable message on failure. */
  listModels: (baseUrl: string, key: string) => Promise<string[]>;
  /** Cheap real request to verify the key may use the model. */
  probe: (baseUrl: string, key: string, model: string) => Promise<{ ok: boolean | null; note: string }>;
  /** Build one streaming chat request. */
  request: (route: Route, o: { system: string; history: unknown[]; tools: Tool[]; level: Level; maxOut: number }) => { url: string; headers: Record<string, string>; body: string };
  /** Convert internal messages into the provider's wire format. */
  history: (msgs: Msg[]) => unknown[];
  /** Parse one streaming round from the provider response body. */
  round: (body: ReadableStream<Uint8Array>, emit: Emit) => Promise<Round>;
  /** Append an assistant round plus tool results to the wire history. */
  append: (history: unknown[], round: Round, results: { id: string; name: string; text: string; error: boolean }[]) => void;
};

function make(kind: Kind): ProviderAdapter {
  return {
    kind,
    headers: (key) => authHeaders(kind, key),
    listModels: (baseUrl, key) => listModels(kind, baseUrl, key),
    probe: (baseUrl, key, model) => probe(kind, baseUrl, key, model),
    request: (route, o) => buildRequest(kind, route, o),
    history: (msgs) => buildHistory(kind, msgs),
    round: (body, emit) => readRound(kind, body, emit),
    append: (history, round, results) => appendTurn(kind, history, round, results),
  };
}

export const OPENAI_COMPATIBLE: ProviderAdapter = make('openai');
export const ANTHROPIC: ProviderAdapter = make('anthropic');
export const GEMINI: ProviderAdapter = make('gemini');

const BY_KIND: Record<Kind, ProviderAdapter> = {
  openai: OPENAI_COMPATIBLE,
  anthropic: ANTHROPIC,
  gemini: GEMINI,
};

/** Custom base URLs default to the OpenAI-compatible adapter. */
export function adapterFor(baseUrl: string): ProviderAdapter {
  return BY_KIND[hostKind(baseUrl)];
}
