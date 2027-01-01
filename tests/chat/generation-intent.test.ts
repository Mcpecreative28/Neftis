import { describe, expect, it } from 'vitest';
import { detectGenerationIntent } from '../../components/chat/generation-intent';
import { defaultFileName, pickGenerationModel, modelSupportsKind, type GenCatalog } from '../../components/chat/generation';

describe('chat-native generation intent', () => {
  it('routes explicit generation prefixes to the right kind and format', () => {
    expect(detectGenerationIntent('Laporan Q1', 'pdf')).toMatchObject({ kind: 'document', format: 'pdf' });
    expect(detectGenerationIntent('Laporan Q1', 'document')).toMatchObject({ kind: 'document', format: 'docx' });
    expect(detectGenerationIntent('Anggaran bulanan', 'spreadsheet')).toMatchObject({ kind: 'document', format: 'xlsx' });
    expect(detectGenerationIntent('Pitch deck', 'presentation')).toMatchObject({ kind: 'document', format: 'pptx' });
    expect(detectGenerationIntent('Kucing oranye', 'image-prompt')).toMatchObject({ kind: 'image' });
    expect(detectGenerationIntent('Hujan di jendela 6 detik 16:9', 'video')).toMatchObject({ kind: 'video', seconds: 6, aspect: '16:9' });
    expect(detectGenerationIntent('Lo-fi hujan', 'music')).toMatchObject({ kind: 'music' });
    expect(detectGenerationIntent('Halo dunia', 'speech')).toMatchObject({ kind: 'speech', format: 'mp3' });
    expect(detectGenerationIntent('Halo dunia wav', 'tts')).toMatchObject({ kind: 'speech', format: 'wav' });
  });

  it('respects non-generation prefixes even when the text mentions media', () => {
    expect(detectGenerationIntent('Buatkan gambar kucing lucu', 'code')).toBeNull();
    expect(detectGenerationIntent('Buatkan video profil', 'writing')).toBeNull();
    expect(detectGenerationIntent('Buatkan musik latar', 'research')).toBeNull();
  });

  it('detects natural Indonesian and English requests', () => {
    expect(detectGenerationIntent('Buatkan gambar kucing oranye lucu')).toMatchObject({ kind: 'image' });
    expect(detectGenerationIntent('Create a poster of a rainy city at night')).toMatchObject({ kind: 'image' });
    expect(detectGenerationIntent('Buatkan video hujan di jendela 6 detik vertikal')).toMatchObject({
      kind: 'video', seconds: 6, aspect: '9:16',
    });
    expect(detectGenerationIntent('Generate a 10 second landscape video of ocean waves')).toMatchObject({
      kind: 'video', seconds: 10, aspect: '16:9',
    });
    expect(detectGenerationIntent('Buatkan musik lo-fi santai untuk belajar')).toMatchObject({ kind: 'music' });
    expect(detectGenerationIntent('Compose a short jingle')).toMatchObject({ kind: 'music' });
    expect(detectGenerationIntent('Bacakan teks ini dengan tenang')).toMatchObject({ kind: 'speech' });
    expect(detectGenerationIntent('Ubah teks ini jadi suara')).toMatchObject({ kind: 'speech' });
    expect(detectGenerationIntent('Buatkan laporan penjualan dalam format PDF')).toMatchObject({
      kind: 'document', format: 'pdf',
    });
    expect(detectGenerationIntent('Buatkan presentasi tentang AI dalam bentuk pptx')).toMatchObject({
      kind: 'document', format: 'pptx',
    });
  });

  it('extracts a clean document title and aspect ratio hints', () => {
    expect(detectGenerationIntent('Buatkan proposal kerja sama dalam format PDF')?.title).toBe('proposal kerja sama');
    expect(detectGenerationIntent('Buatkan dokumen berjudul "Panduan Cepat" format docx')?.title).toBe('Panduan Cepat');
    expect(detectGenerationIntent('Buatkan gambar persegi kucing')?.aspect).toBe('1:1');
    expect(detectGenerationIntent('Buatkan video 60 detik tentang laut')?.seconds).toBeUndefined();
  });

  it('keeps analysis, planning, and ordinary writing in chat', () => {
    expect(detectGenerationIntent('Jelaskan cara membuat video yang bagus')).toBeNull();
    expect(detectGenerationIntent('Buatkan script video tentang kopi')).toBeNull();
    expect(detectGenerationIntent('Buatkan storyboard iklan')).toBeNull();
    expect(detectGenerationIntent('Buatkan caption untuk gambar ini')).toBeNull();
    expect(detectGenerationIntent('Buatkan ringkasan PDF ini')).toBeNull();
    expect(detectGenerationIntent('Tulis lirik lagu tentang hujan')).toBeNull();
    expect(detectGenerationIntent('Buatkan laporan singkat tentang penjualan')).toBeNull();
    expect(detectGenerationIntent('Buatkan gambar SVG logo')).toMatchObject({ kind: 'document', format: 'svg' });
  });

  it('prefers music when a song is requested for a video, and video for a music video', () => {
    expect(detectGenerationIntent('Buatkan musik untuk video profil')).toMatchObject({ kind: 'music' });
    expect(detectGenerationIntent('Buatkan video musik singkat')).toMatchObject({ kind: 'video' });
  });
});

describe('generation model selection and naming', () => {
  const catalog: GenCatalog = {
    connections: [
      { id: 'c1', label: 'One', baseUrl: 'https://one.test' },
      { id: 'off', label: 'Off', baseUrl: 'https://off.test' },
    ],
    models: [
      { id: 'text-embed', connectionId: 'c1', provider: 'One', baseUrl: 'https://one.test', kind: 'chat', capabilities: ['text'], verified: true },
      { id: 'chat-pro', connectionId: 'c1', provider: 'One', baseUrl: 'https://one.test', kind: 'chat', capabilities: ['text', 'audio-output'], verified: true },
      { id: 'img-unverified', connectionId: 'c1', provider: 'One', baseUrl: 'https://one.test', kind: 'image-generation', capabilities: ['image-generation'], verified: false },
      { id: 'gpt-image-1', connectionId: 'c1', provider: 'One', baseUrl: 'https://one.test', kind: 'image-generation', capabilities: ['image-generation'], verified: true },
      { id: 'veo-3', connectionId: 'c1', provider: 'One', baseUrl: 'https://one.test', kind: 'video-generation', capabilities: ['video-generation'], verified: true },
      { id: 'gpt-image-off', connectionId: 'off', provider: 'Off', baseUrl: 'https://off.test', kind: 'image-generation', capabilities: ['image-generation'], verified: true },
    ],
  };

  it('picks compatible active models and ignores inactive connections', () => {
    expect(pickGenerationModel(catalog, 'image')?.id).toBe('gpt-image-1');
    expect(pickGenerationModel(catalog, 'video')?.id).toBe('veo-3');
    expect(pickGenerationModel(catalog, 'speech')?.id).toBe('chat-pro');
    expect(pickGenerationModel(catalog, 'document')?.id).toBe('chat-pro');
    expect(pickGenerationModel(catalog, 'music')?.id).toBe('chat-pro');
  });

  it('reports missing capabilities honestly', () => {
    const onlyChat: GenCatalog = {
      connections: [{ id: 'c1', label: 'One', baseUrl: 'https://one.test' }],
      models: [{ id: 'chat-mini', connectionId: 'c1', provider: 'One', baseUrl: 'https://one.test', kind: 'chat', capabilities: ['text'], verified: true }],
    };
    expect(pickGenerationModel(onlyChat, 'image')).toBeNull();
    expect(pickGenerationModel(onlyChat, 'video')).toBeNull();
    expect(pickGenerationModel(onlyChat, 'speech')).toBeNull();
    expect(modelSupportsKind(onlyChat.models[0], 'document')).toBe(true);
    expect(pickGenerationModel(null, 'document')).toBeNull();
  });

  it('sanitizes file names and builds kind-aware defaults', () => {
    expect(defaultFileName('document', 'pdf', 'id', 'Laporan: Q1/2027')).toBe('Laporan Q1 2027.pdf');
    expect(defaultFileName('image', 'png', 'id')).toBe('gambar.png');
    expect(defaultFileName('speech', 'mp3', 'en')).toBe('speech.mp3');
    expect(defaultFileName('music', 'wav', 'en', '   ')).toBe('music.wav');
  });
});
