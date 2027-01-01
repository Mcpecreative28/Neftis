import { describe, expect, it } from 'vitest';
import { extractInlineMedia, pcmToWav, SAFE_MODEL, stripFence } from '@/lib/ai/generate';
import { documentFormat, SPEECH_FORMATS, STUDIO_DOCUMENT_FORMATS } from '@/lib/studio/formats';

describe('Studio document formats', () => {
  it('exposes unique ids and extensions for every format', () => {
    const ids = new Set(STUDIO_DOCUMENT_FORMATS.map((f) => f.id));
    const exts = new Set(STUDIO_DOCUMENT_FORMATS.map((f) => f.ext));
    expect(STUDIO_DOCUMENT_FORMATS.length).toBe(15);
    expect(ids.size).toBe(15);
    expect(exts.size).toBe(15);
    for (const format of STUDIO_DOCUMENT_FORMATS) {
      expect(format.label.length).toBeGreaterThan(1);
      expect(format.instruction.length).toBeGreaterThan(10);
      expect(documentFormat(format.id)?.ext).toBe(format.ext);
    }
  });

  it('falls back to markdown for unknown document formats', () => {
    expect(documentFormat('md')?.ext).toBe('md');
    expect(documentFormat('unknown')).toBeUndefined();
  });

  it('offers mp3, wav and opus speech outputs', () => {
    expect(SPEECH_FORMATS.map((f) => f.id)).toEqual(['mp3', 'wav', 'opus']);
    for (const format of SPEECH_FORMATS) expect(format.mime.startsWith('audio/')).toBe(true);
  });
});

describe('stripFence', () => {
  it('removes one outer markdown fence while keeping inner code blocks', () => {
    const raw = '```json\n{"a":1}\n```';
    expect(stripFence(raw)).toBe('{"a":1}');
    const nested = '```markdown\n# Title\n```js\nconst a = 1;\n```\n```';
    expect(stripFence(nested)).toBe('# Title\n```js\nconst a = 1;\n```');
  });

  it('leaves plain content and stray fences untouched', () => {
    expect(stripFence('  # Hello\n\ntext')).toBe('# Hello\n\ntext');
    expect(stripFence('```')).toBe('```');
  });
});

describe('extractInlineMedia', () => {
  it('finds OpenAI image responses', () => {
    const b64 = 'A'.repeat(32);
    expect(extractInlineMedia({ data: [{ b64_json: b64 }] })).toEqual({ b64 });
  });

  it('finds Gemini inlineData audio and media urls', () => {
    expect(extractInlineMedia({ candidates: [{ content: { parts: [{ inlineData: { mimeType: 'audio/L16;rate=24000', data: 'B'.repeat(32) } }] } }] }))
      .toEqual({ b64: 'B'.repeat(32), mimeHint: 'audio/L16;rate=24000' });
    expect(extractInlineMedia({ output: { video_url: 'https://cdn.example.com/out.mp4' } })).toEqual({ url: 'https://cdn.example.com/out.mp4' });
    expect(extractInlineMedia({ data: [{ url: 'https://cdn.example.com/image.png' }] })).toEqual({ url: 'https://cdn.example.com/image.png' });
  });

  it('ignores text-only payloads and non-media urls', () => {
    expect(extractInlineMedia({ choices: [{ message: { content: 'hello' } }] })).toBeNull();
    expect(extractInlineMedia({ data: [{ url: 'data:image/png;base64,abc' }] })).toBeNull();
    expect(extractInlineMedia(null)).toBeNull();
  });
});

describe('pcmToWav', () => {
  it('wraps raw PCM in a 44-byte RIFF/WAVE header', () => {
    const pcm = Buffer.from([1, 0, 2, 0, 3, 0, 4, 0]);
    const wav = pcmToWav(pcm, 24000, 1, 16);
    expect(wav.length).toBe(44 + pcm.length);
    expect(wav.subarray(0, 4).toString('ascii')).toBe('RIFF');
    expect(wav.readUInt32LE(4)).toBe(36 + pcm.length);
    expect(wav.subarray(8, 12).toString('ascii')).toBe('WAVE');
    expect(wav.subarray(12, 16).toString('ascii')).toBe('fmt ');
    expect(wav.readUInt16LE(20)).toBe(1);
    expect(wav.readUInt16LE(22)).toBe(1);
    expect(wav.readUInt32LE(24)).toBe(24000);
    expect(wav.readUInt16LE(34)).toBe(16);
    expect(wav.subarray(36, 40).toString('ascii')).toBe('data');
    expect(wav.readUInt32LE(40)).toBe(pcm.length);
    expect(wav.subarray(44).equals(pcm)).toBe(true);
  });
});

describe('SAFE_MODEL', () => {
  it('accepts provider/model ids and rejects paths or markup', () => {
    expect(SAFE_MODEL.test('openai/gpt-image-1')).toBe(true);
    expect(SAFE_MODEL.test('models/veo-3.0-generate-preview')).toBe(true);
    expect(SAFE_MODEL.test('meta-llama/Llama-4:free')).toBe(true);
    expect(SAFE_MODEL.test('bad model')).toBe(false);
    expect(SAFE_MODEL.test('../secret')).toBe(false);
    expect(SAFE_MODEL.test('a'.repeat(121))).toBe(false);
  });
});
