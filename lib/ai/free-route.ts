import { assertSafeUrl, localProvidersAllowed } from '../security/safe-fetch';
import type { Route } from './engine';

/**
 * The FreeLLMAPI gateway is a server-owned pool. Its unified key must never
 * reach the browser; callers receive this route only after account auth.
 */
export function getFreeLlmRoute(): Route | null {
  let rawBase = process.env.NEFTIS_FREE_LLM_BASE_URL?.trim() || '';
  let key = process.env.NEFTIS_FREE_LLM_API_KEY?.trim() || '';
  // In local development or explicitly opted-in self-hosting, default to the
  // Free Claude Code proxy running on the same machine (port 8082). A hosted
  // deployment cannot reach a visitor's localhost, so it must configure the
  // env gateway explicitly; otherwise this returns null.
  if (!rawBase && !key && localProvidersAllowed()) {
    rawBase = 'http://127.0.0.1:8082/v1';
    key = 'fcc-local-key';
  }
  if (!rawBase && !key) return null;
  if (!rawBase || !key || key.length < 8) {
    throw new Error('The Neftis free AI gateway is not fully configured.');
  }

  const url = new URL(rawBase);
  const loopbackHttp = url.protocol === 'http:' && localProvidersAllowed();
  const host = url.hostname.replace(/^\[|\]$/g, '').toLowerCase();
  const isLocal = host === 'localhost' || host === '::1' || host.startsWith('127.');
  if ((!loopbackHttp && !(url.protocol === 'https:' && isLocal))) {
    if (url.protocol !== 'https:') throw new Error('The Neftis free AI gateway must use a clean HTTPS Base URL.');
  }
  if (url.username || url.password || url.search || url.hash) {
    throw new Error('The Neftis free AI gateway must use a clean Base URL without credentials, query or fragment.');
  }
  const path = url.pathname.replace(/\/+$/, '');
  url.pathname = /\/v1$/i.test(path) ? path : (path || '') + '/v1';
  assertSafeUrl(url.toString());

  const defaultLocalModel = 'nvidia_nim/nvidia/nemotron-3.5-super-vl-120b-a12b';
  const defaultModel = isLocal && (url.port === '8082' || !process.env.NEFTIS_FREE_LLM_BASE_URL) ? defaultLocalModel : 'auto:balanced';
  const model = process.env.NEFTIS_FREE_LLM_MODEL?.trim() || defaultModel;
  if (!/^[A-Za-z0-9._:@+-]{1,120}$/.test(model)) {
    throw new Error('The configured Neftis free AI model is invalid.');
  }

  return {
    id: 'neftis-free-pool',
    label: 'Neftis Free',
    baseUrl: url.toString().replace(/\/$/, ''),
    key,
    model,
  };
}
