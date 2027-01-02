import { classifyModel, discoverModels, probe, type ModelDetection } from '../ai/engine';
import { hostKind } from '../ai/meta';
import { sanitizeApiKey } from '../ai/api-key';
import { resolveBaseUrl } from '../ai/meta';
import { assertSafeUrl } from '../security/safe-fetch';
import type { StoredModel } from '../ai/credential-vault';

const MODEL = /^[A-Za-z0-9._:\\/@+-]{1,120}$/;

export type VerifiedGift = {
  baseUrl: string;
  model: string;
  models: StoredModel[];
  balance: string;
  empty: boolean;
};

export async function verifyGiftKey(input: { baseUrl?: string; key: string; model?: string }): Promise<VerifiedGift> {
  const key = sanitizeApiKey(input.key);
  if (key.length < 8) throw new Error('API key minimal 8 karakter.');
  const rawBaseUrl = typeof input.baseUrl === 'string' ? input.baseUrl.trim().slice(0, 300) : '';
  const manual = typeof input.model === 'string' ? input.model.trim().slice(0, 120) : '';
  if (manual && !MODEL.test(manual)) throw new Error('Model ID mengandung karakter yang tidak didukung.');
  const baseUrl = resolveBaseUrl(rawBaseUrl, key);
  assertSafeUrl(baseUrl);
  const kind = hostKind(baseUrl);

  let discovered: { id: string; kind?: string; capabilities?: string[]; confidence?: string }[] = [];
  let listError = '';
  try {
    const found = await discoverModels(kind, baseUrl, key);
    discovered = found.map((model) => ({
      id: model.id,
      kind: model.kind,
      capabilities: model.capabilities,
      confidence: model.confidence,
    }));
  } catch (error) {
    listError = error instanceof Error ? error.message : 'Tidak bisa mengambil daftar model.';
  }

  const detectedFor = (id: string): ModelDetection => {
    const found = discovered.find((model) => model.id === id);
    if (found) {
      return {
        kind: (found.kind ?? classifyModel(id).kind) as ModelDetection['kind'],
        capabilities: (found.capabilities ?? classifyModel(id).capabilities) as ModelDetection['capabilities'],
        confidence: (found.confidence ?? classifyModel(id).confidence) as ModelDetection['confidence'],
      };
    }
    return classifyModel(id);
  };

  const target = manual || discovered.find((model) => detectedFor(model.id).kind === 'chat')?.id || '';
  if (!target) {
    throw new Error(listError || 'Model tidak ditemukan. Isi Model ID secara manual agar API key bisa diverifikasi.');
  }
  const result = await probe(kind, baseUrl, key, target);
  if (result.ok !== true) {
    throw new Error('API key gagal diverifikasi untuk model ' + target + (result.note ? ': ' + result.note : '.'));
  }
  const targetDetection = detectedFor(target);
  const models: StoredModel[] = [
    {
      id: target,
      ok: true,
      note: result.note || 'Terverifikasi saat pengumuman dibuat.',
      kind: targetDetection.kind,
      capabilities: targetDetection.capabilities,
      confidence: targetDetection.confidence,
    },
    ...discovered
      .filter((model) => model.id !== target)
      .slice(0, 120)
      .map((model) => {
        const detected = detectedFor(model.id);
        return {
          id: model.id,
          ok: null,
          note: 'Belum diuji. Klik uji ulang di halaman API key setelah mengambil.',
          kind: detected.kind,
          capabilities: detected.capabilities,
          confidence: detected.confidence,
        };
      }),
  ];
  return { baseUrl, model: target, models, balance: '', empty: false };
}
