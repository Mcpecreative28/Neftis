import { assertSafeUrl } from '../security/safe-fetch';
import type { Route } from './engine';

/**
 * The FreeLLMAPI gateway is a server-owned pool. Its unified key must never
 * reach the browser; callers receive this route only after account auth.
 */
export function getFreeLlmRoute(): Route | null {
  const rawBase = process.env.NEFTIS_FREE_LLM_BASE_URL?.trim();
  const key = process.env.NEFTIS_FREE_LLM_API_KEY?.trim();
  if (!rawBase && !key) return null;
  if (!rawBase || !key || key.length < 8) {
    throw new Error('The Neftis free AI gateway is not fully configured.');
  }

  const url = new URL(rawBase);
  if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash) {
    throw new Error('The Neftis free AI gateway must use a clean HTTPS Base URL.');
  }
  const path = url.pathname.replace(/\\/+$/, '');
  url.pathname = /\\/v1$/i.test(path) ? path : (path || '') + '/v1';
  assertSafeUrl(url.toString());

  const model = process.env.NEFTIS_FREE_LLM_MODEL?.trim() || 'auto:balanced';
  if (!/^[A-Za-z0-9._:@+-]{1,120}$/.test(model)) {
    throw new Error('The configured Neftis free AI model is invalid.');
  }

  return {
    id: 'neftis-free-pool',
    label: 'Neftis Free',
    baseUrl: url.toString().replace(/\\/$/, ''),
    key,
    model,
  };
}
