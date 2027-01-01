import { describe, expect, it } from 'vitest';
import { extOf, makeFile } from '@/components/chat/artifacts';

const SAMPLE = `# Quarterly Review

Opening paragraph with **bold** and \`code\`.

## Highlights
- Revenue grew
- Retention held
1. First step
2. Second step

| Metric | Value |
| --- | --- |
| Users | 120 |

\`\`\`ts
const x = 1;
\`\`\`
`;

const text = async (blob: Blob) => Buffer.from(await blob.arrayBuffer()).toString('latin1');

describe('makeFile new document builders', () => {
  it('builds a valid Open XML pptx package', async () => {
    const blob = await makeFile('review.pptx', SAMPLE);
    expect(blob.type).toBe('application/vnd.openxmlformats-officedocument.presentationml.presentation');
    const raw = await text(blob);
    expect(raw.startsWith('PK')).toBe(true);
    expect(raw).toContain('[Content_Types].xml');
    expect(raw).toContain('ppt/presentation.xml');
    expect(raw).toContain('ppt/slides/slide1.xml');
    expect(raw).toContain('ppt/slides/slide2.xml');
    expect(raw).toContain('ppt/theme/theme1.xml');
    expect(raw).toContain('Quarterly Review');
    expect(raw).not.toMatch(/lvl='0'<a:/);
    expect(raw).toContain("lvl='0'><a:lnSpc>");
  });

  it('builds an ODT package with uncompressed mimetype first', async () => {
    const blob = await makeFile('review.odt', SAMPLE);
    expect(blob.type).toBe('application/vnd.oasis.opendocument.text');
    const raw = await text(blob);
    expect(raw.startsWith('PK')).toBe(true);
    expect(raw).toContain('META-INF/manifest.xml');
    expect(raw).toContain('content.xml');
    expect(raw).toContain('styles.xml');
    expect(raw).toContain('office:document-content');
    expect(raw).toContain('Highlights');
    // mimetype entry must be stored first with no extra field and no compression
    const sig = Buffer.from([0x50, 0x4b, 0x03, 0x04]);
    const at = Buffer.from(raw, 'latin1').indexOf(sig);
    expect(at).toBe(0);
    const view = Buffer.from(raw, 'latin1');
    expect(view.readUInt16LE(8)).toBe(0);
    expect(view.readUInt16LE(26)).toBe(8);
    expect(view.readUInt16LE(28)).toBe(0);
    expect(raw.slice(30, 38)).toBe('mimetype');
  });

  it('builds an RTF document with Unicode-safe escaping', async () => {
    const blob = await makeFile('review.rtf', '# Judul — ✨\n\nHalo **dunia**');
    expect(blob.type).toBe('application/rtf');
    const raw = await text(blob);
    expect(raw.startsWith('{\\rtf1')).toBe(true);
    expect(raw.trimEnd().endsWith('}')).toBe(true);
    expect(raw).toContain('Judul');
    expect(raw).toContain('\\u');
    expect(raw).toContain('\\b dunia');
  });

  it('keeps existing docx and xlsx builders working', async () => {
    const docx = await makeFile('review.docx', SAMPLE);
    expect(docx.type).toBe('application/vnd.openxmlformats-officedocument.wordprocessingml.document');
    expect(await text(docx)).toContain('word/document.xml');
    const xlsx = await makeFile('data.xlsx', 'name,value\nA,12\nB,7');
    expect(xlsx.type).toBe('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    expect(await text(xlsx)).toContain('xl/worksheets/sheet1.xml');
  });

  it('serves plain text formats with matching MIME types', async () => {
    for (const [name, type] of [['a.md', 'text/markdown'], ['a.txt', 'text/plain'], ['a.html', 'text/html'], ['a.csv', 'text/csv'], ['a.tsv', 'text/tab-separated-values'], ['a.json', 'application/json'], ['a.xml', 'application/xml'], ['a.yaml', 'text/yaml'], ['a.svg', 'image/svg+xml']] as const) {
      const blob = await makeFile(name, 'hello');
      expect(blob.type).toBe(type + ';charset=utf-8');
      expect(await blob.text()).toBe('hello');
    }
  });

  it('synthesizes WAV music from a Studio score and rejects invalid scores', async () => {
    const score = JSON.stringify({ tempo: 120, waveform: 'sine', volume: 0.2, notes: [{ pitch: 'C4', beats: 1, velocity: 0.8 }] });
    const blob = await makeFile('jingle.wav', score);
    expect(blob.type).toBe('audio/wav');
    const buf = Buffer.from(await blob.arrayBuffer());
    expect(buf.subarray(0, 4).toString('ascii')).toBe('RIFF');
    expect(buf.subarray(8, 12).toString('ascii')).toBe('WAVE');
    expect(buf.length).toBeGreaterThan(44);
    await expect(makeFile('bad.wav', JSON.stringify({ notes: [] }))).rejects.toThrow();
    await expect(makeFile('bad.wav', JSON.stringify({ notes: [{ pitch: 'H9' }] }))).rejects.toThrow();
  });

  it('extracts extensions from names safely', () => {
    expect(extOf('Report.FINAL.PDF')).toBe('pdf');
    expect(extOf('noext')).toBe('noext');
  });
});
