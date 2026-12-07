// Builds downloadable files in the browser. No network and no extra dependency.
const enc = new TextEncoder();
const DQ = String.fromCharCode(34);
export const extOf = (n: string) => (n.split('.').pop() ?? '').toLowerCase();
const xml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const blob = (parts: unknown[], type: string) => new Blob(parts as BlobPart[], { type });

const MIME: Record<string, string> = {
  txt: 'text/plain', md: 'text/markdown', csv: 'text/csv', tsv: 'text/tab-separated-values', json: 'application/json',
  xml: 'application/xml', yaml: 'text/yaml', yml: 'text/yaml', html: 'text/html', css: 'text/css', js: 'text/javascript',
  ts: 'text/plain', py: 'text/x-python', sql: 'text/plain', sh: 'text/x-shellscript', ics: 'text/calendar', svg: 'image/svg+xml',
};

/* ---------- zip (stored, no compression) ---------- */
const CRC = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(d: Uint8Array) {
  let c = 0xffffffff;
  for (let i = 0; i < d.length; i++) c = CRC[(c ^ d[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
const u16 = (v: number) => [v & 255, (v >>> 8) & 255];
const u32 = (v: number) => [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255];

function zip(files: { name: string; text: string }[], mime: string): Blob {
  const parts: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;
  for (const f of files) {
    const name = enc.encode(f.name);
    const data = enc.encode(f.text);
    const crc = crc32(data);
    const head = new Uint8Array([0x50, 0x4b, 3, 4, ...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0x21), ...u32(crc), ...u32(data.length), ...u32(data.length), ...u16(name.length), ...u16(0)]);
    parts.push(head, name, data);
    central.push(new Uint8Array([0x50, 0x4b, 1, 2, ...u16(20), ...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0x21), ...u32(crc), ...u32(data.length), ...u32(data.length), ...u16(name.length), ...u16(0), ...u16(0), ...u16(0), ...u16(0), ...u32(0), ...u32(offset), ...name]));
    offset += head.length + name.length + data.length;
  }
  const size = central.reduce((n, c) => n + c.length, 0);
  const end = new Uint8Array([0x50, 0x4b, 5, 6, ...u16(0), ...u16(0), ...u16(files.length), ...u16(files.length), ...u32(size), ...u32(offset), ...u16(0)]);
  return blob([...parts, ...central, end], mime);
}

/* ---------- markdown blocks shared by docx and pdf ---------- */
type Block =
  | { t: 'h'; n: number; text: string }
  | { t: 'p'; text: string }
  | { t: 'li'; text: string; n: number }
  | { t: 'code'; text: string }
  | { t: 'table'; rows: string[][] }
  | { t: 'hr' };

const isSep = (l?: string) => !!l && /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(l);
const cells = (l: string) => l.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());

function blocks(md: string): Block[] {
  const lines = md.replace(/\r/g, '').split('\n');
  const out: Block[] = [];
  let i = 0;
  while (i < lines.length) {
    const l = lines[i];
    if (l.startsWith('```')) {
      const c: string[] = [];
      i++;
      while (i < lines.length && !lines[i].startsWith('```')) c.push(lines[i++]);
      i++;
      out.push({ t: 'code', text: c.join('\n') });
      continue;
    }
    const h = /^(#{1,3})\s+(.*)/.exec(l);
    if (h) { out.push({ t: 'h', n: h[1].length, text: h[2] }); i++; continue; }
    if (/^\s*([-*_])\1{2,}\s*$/.test(l)) { out.push({ t: 'hr' }); i++; continue; }
    if (l.includes('|') && isSep(lines[i + 1])) {
      const rows = [cells(l)];
      i += 2;
      while (i < lines.length && lines[i].includes('|') && lines[i].trim()) rows.push(cells(lines[i++]));
      out.push({ t: 'table', rows });
      continue;
    }
    const b = /^\s*[-*]\s+(.*)/.exec(l);
    if (b) { out.push({ t: 'li', text: b[1], n: 0 }); i++; continue; }
    const o = /^\s*(\d+)\.\s+(.*)/.exec(l);
    if (o) { out.push({ t: 'li', text: o[2], n: Number(o[1]) }); i++; continue; }
    if (!l.trim()) { i++; continue; }
    const p: string[] = [l];
    i++;
    while (i < lines.length && lines[i].trim() && !/^(```|#{1,3}\s|\s*[-*]\s|\s*\d+\.\s)/.test(lines[i])) p.push(lines[i++]);
    out.push({ t: 'p', text: p.join(' ') });
  }
  return out;
}

/* ---------- docx ---------- */
const HEAD = `<?xml version='1.0' encoding='UTF-8' standalone='yes'?>`;
const W = `xmlns:w='http://schemas.openxmlformats.org/wordprocessingml/2006/main'`;
const MONO = `<w:rFonts w:ascii='Consolas' w:hAnsi='Consolas'/>`;

function runs(text: string, mono = false): string {
  return text.split(/(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/).filter(Boolean).map((p) => {
    let t = p;
    let rpr = mono ? MONO : '';
    if (p.length > 4 && p.startsWith('**') && p.endsWith('**')) { t = p.slice(2, -2); rpr += '<w:b/>'; }
    else if (p.length > 2 && p.startsWith('`') && p.endsWith('`')) { t = p.slice(1, -1); rpr = MONO; }
    else if (p.length > 2 && p.startsWith('*') && p.endsWith('*')) { t = p.slice(1, -1); rpr += '<w:i/>'; }
    return `<w:r>${rpr ? `<w:rPr>${rpr}</w:rPr>` : ''}<w:t xml:space='preserve'>${xml(t)}</w:t></w:r>`;
  }).join('');
}

const para = (inner: string, style?: string, extra = '') =>
  `<w:p>${style || extra ? `<w:pPr>${style ? `<w:pStyle w:val='${style}'/>` : ''}${extra}</w:pPr>` : ''}${inner}</w:p>`;

function table(rows: string[][]): string {
  const borders = ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map((s) => `<w:${s} w:val='single' w:sz='4' w:space='0' w:color='999999'/>`).join('');
  const body = rows.map((r, ri) => `<w:tr>${r.map((c) => `<w:tc><w:tcPr><w:tcW w:w='0' w:type='auto'/></w:tcPr>${para(c ? runs(ri === 0 ? '**' + c.replace(/\*/g, '') + '**' : c) : '')}</w:tc>`).join('')}</w:tr>`).join('');
  return `<w:tbl><w:tblPr><w:tblW w:w='0' w:type='auto'/><w:tblBorders>${borders}</w:tblBorders></w:tblPr>${body}</w:tbl><w:p/>`;
}

function docx(md: string): Blob {
  const body = blocks(md).map((b) => {
    if (b.t === 'h') return para(runs(b.text), 'Heading' + b.n);
    if (b.t === 'p') return para(runs(b.text));
    if (b.t === 'li') return para(runs((b.n ? b.n + '. ' : '\u2022 ') + b.text), undefined, `<w:ind w:left='360' w:hanging='260'/>`);
    if (b.t === 'code') return b.text.split('\n').map((l) => para(runs(l || ' ', true), undefined, `<w:shd w:val='clear' w:color='auto' w:fill='F2F2F2'/>`)).join('');
    if (b.t === 'table') return table(b.rows);
    return para('', undefined, `<w:pBdr><w:bottom w:val='single' w:sz='6' w:space='1' w:color='999999'/></w:pBdr>`);
  }).join('');
  const style = (id: string, name: string, size: number) =>
    `<w:style w:type='paragraph' w:styleId='${id}'><w:name w:val='${name}'/><w:basedOn w:val='Normal'/><w:next w:val='Normal'/><w:pPr><w:keepNext/><w:spacing w:before='320' w:after='120'/></w:pPr><w:rPr><w:b/><w:sz w:val='${size}'/></w:rPr></w:style>`;
  return zip([
    { name: '[Content_Types].xml', text: `${HEAD}<Types xmlns='http://schemas.openxmlformats.org/package/2006/content-types'><Default Extension='rels' ContentType='application/vnd.openxmlformats-package.relationships+xml'/><Default Extension='xml' ContentType='application/xml'/><Override PartName='/word/document.xml' ContentType='application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml'/><Override PartName='/word/styles.xml' ContentType='application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml'/></Types>` },
    { name: '_rels/.rels', text: `${HEAD}<Relationships xmlns='http://schemas.openxmlformats.org/package/2006/relationships'><Relationship Id='rId1' Type='http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument' Target='word/document.xml'/></Relationships>` },
    { name: 'word/_rels/document.xml.rels', text: `${HEAD}<Relationships xmlns='http://schemas.openxmlformats.org/package/2006/relationships'><Relationship Id='rId1' Type='http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles' Target='styles.xml'/></Relationships>` },
    { name: 'word/styles.xml', text: `${HEAD}<w:styles ${W}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii='Calibri' w:hAnsi='Calibri'/><w:sz w:val='22'/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after='120' w:line='276' w:lineRule='auto'/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type='paragraph' w:default='1' w:styleId='Normal'><w:name w:val='Normal'/></w:style>${style('Heading1', 'heading 1', 36)}${style('Heading2', 'heading 2', 30)}${style('Heading3', 'heading 3', 26)}</w:styles>` },
    { name: 'word/document.xml', text: `${HEAD}<w:document ${W}><w:body>${body}<w:sectPr><w:pgSz w:w='11906' w:h='16838'/><w:pgMar w:top='1440' w:right='1440' w:bottom='1440' w:left='1440' w:header='720' w:footer='720' w:gutter='0'/></w:sectPr></w:body></w:document>` },
  ], 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
}

/* ---------- xlsx ---------- */
function csvRows(text: string): string[][] {
  const delim = text.includes('\t') && !text.includes(',') ? '\t' : ',';
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) {
      if (ch === DQ) { if (text[i + 1] === DQ) { cell += DQ; i++; } else q = false; }
      else cell += ch;
    } else if (ch === DQ) q = true;
    else if (ch === delim) { row.push(cell); cell = ''; }
    else if (ch === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else if (ch !== '\r') cell += ch;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows;
}

const colName = (i: number) => {
  let s = '';
  for (let n = i + 1; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s;
  return s;
};

function xlsx(content: string): Blob {
  const tb = blocks(content).find((b) => b.t === 'table');
  const rows = tb && tb.t === 'table' ? tb.rows : csvRows(content.trim());
  const data = rows.map((r, ri) => `<row r='${ri + 1}'>${r.map((c, ci) => {
    const ref = colName(ci) + (ri + 1);
    const v = c.trim();
    return v !== '' && /^-?\d+(\.\d+)?$/.test(v) ? `<c r='${ref}'><v>${v}</v></c>` : `<c r='${ref}' t='inlineStr'><is><t xml:space='preserve'>${xml(c)}</t></is></c>`;
  }).join('')}</row>`).join('');
  return zip([
    { name: '[Content_Types].xml', text: `${HEAD}<Types xmlns='http://schemas.openxmlformats.org/package/2006/content-types'><Default Extension='rels' ContentType='application/vnd.openxmlformats-package.relationships+xml'/><Default Extension='xml' ContentType='application/xml'/><Override PartName='/xl/workbook.xml' ContentType='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml'/><Override PartName='/xl/worksheets/sheet1.xml' ContentType='application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml'/></Types>` },
    { name: '_rels/.rels', text: `${HEAD}<Relationships xmlns='http://schemas.openxmlformats.org/package/2006/relationships'><Relationship Id='rId1' Type='http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument' Target='xl/workbook.xml'/></Relationships>` },
    { name: 'xl/workbook.xml', text: `${HEAD}<workbook xmlns='http://schemas.openxmlformats.org/spreadsheetml/2006/main' xmlns:r='http://schemas.openxmlformats.org/officeDocument/2006/relationships'><sheets><sheet name='Sheet1' sheetId='1' r:id='rId1'/></sheets></workbook>` },
    { name: 'xl/_rels/workbook.xml.rels', text: `${HEAD}<Relationships xmlns='http://schemas.openxmlformats.org/package/2006/relationships'><Relationship Id='rId1' Type='http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet' Target='worksheets/sheet1.xml'/></Relationships>` },
    { name: 'xl/worksheets/sheet1.xml', text: `${HEAD}<worksheet xmlns='http://schemas.openxmlformats.org/spreadsheetml/2006/main'><sheetData>${data}</sheetData></worksheet>` },
  ], 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
}

/* ---------- pdf (text only, Latin-1) ---------- */
function pdf(md: string): Blob {
  const PW = 595;
  const PH = 842;
  const M = 56;
  type Ln = { t: string; size: number; font: 1 | 2 | 3; indent: number };
  const clean = (s: string) => s.replace(/\*\*|`/g, '').replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, DQ).replace(/[\u2013\u2014]/g, '-').replace(/\u2022/g, '-').replace(/\t/g, '    ').replace(/[^\x20-\xff]/g, '?');
  const wrap = (s: string, max: number) => {
    const out: string[] = [];
    let line = '';
    for (const w of s.split(/\s+/)) {
      if (!w) continue;
      if ((line + ' ' + w).trim().length > max) {
        if (line) out.push(line);
        line = w;
        while (line.length > max) { out.push(line.slice(0, max)); line = line.slice(max); }
      } else line = (line + ' ' + w).trim();
    }
    if (line) out.push(line);
    return out.length ? out : [''];
  };
  const lines: Ln[] = [];
  const add = (text: string, size: number, font: 1 | 2 | 3, indent = 0, hard = false) => {
    const max = Math.max(10, Math.floor((PW - 2 * M - indent) / (size * (font === 3 ? 0.6 : 0.52))));
    const parts = hard ? text.match(new RegExp('.{1,' + max + '}', 'g')) ?? [''] : wrap(text, max);
    for (const p of parts) lines.push({ t: clean(p), size, font, indent });
  };
  for (const b of blocks(md)) {
    if (b.t === 'h') { add('', 8, 1); add(b.text, b.n === 1 ? 20 : b.n === 2 ? 16 : 13, 2); }
    else if (b.t === 'p') { add(b.text, 11, 1); add('', 5, 1); }
    else if (b.t === 'li') add((b.n ? b.n + '. ' : '- ') + b.text, 11, 1, 14);
    else if (b.t === 'code') { for (const l of b.text.split('\n')) add(l, 9, 3, 8, true); add('', 5, 1); }
    else if (b.t === 'table') { for (const r of b.rows) add(r.join('  |  '), 10, 1); add('', 5, 1); }
    else add('', 10, 1);
  }
  const esc = (s: string) => s.replace(/[\\()]/g, '\\$&');
  const pages: string[] = [];
  let cur = '';
  let y = PH - M;
  for (const l of lines) {
    const lh = l.size * 1.4;
    if (y - lh < M) { pages.push(cur); cur = ''; y = PH - M; }
    y -= lh;
    if (l.t) cur += `BT /F${l.font} ${l.size} Tf ${M + l.indent} ${y.toFixed(1)} Td (${esc(l.t)}) Tj ET\n`;
  }
  pages.push(cur);
  const objs: string[] = [];
  objs[1] = '<< /Type /Catalog /Pages 2 0 R >>';
  objs[2] = `<< /Type /Pages /Kids [${pages.map((_, i) => `${6 + 2 * i} 0 R`).join(' ')}] /Count ${pages.length} >>`;
  objs[3] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>';
  objs[4] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>';
  objs[5] = '<< /Type /Font /Subtype /Type1 /BaseFont /Courier /Encoding /WinAnsiEncoding >>';
  pages.forEach((c, i) => {
    objs[6 + 2 * i] = `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PW} ${PH}] /Resources << /Font << /F1 3 0 R /F2 4 0 R /F3 5 0 R >> >> /Contents ${7 + 2 * i} 0 R >>`;
    objs[7 + 2 * i] = `<< /Length ${c.length} >>\nstream\n${c}endstream`;
  });
  let out = '%PDF-1.4\n';
  const offs: number[] = [];
  for (let i = 1; i < objs.length; i++) { offs[i] = out.length; out += `${i} 0 obj\n${objs[i]}\nendobj\n`; }
  const xref = out.length;
  out += `xref\n0 ${objs.length}\n0000000000 65535 f \n` + offs.slice(1).map((o) => String(o).padStart(10, '0') + ' 00000 n \n').join('') + `trailer\n<< /Size ${objs.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  const bytes = new Uint8Array(out.length);
  for (let i = 0; i < out.length; i++) bytes[i] = out.charCodeAt(i) & 255;
  return blob([bytes], 'application/pdf');
}

/* ---------- svg to png and webm ---------- */
function svgSize(svg: string) {
  const root = /<svg\b[^>]*>/.exec(svg)?.[0] ?? '';
  const num = (re: RegExp) => { const m = re.exec(root); return m ? parseFloat(m[1]) : 0; };
  let w = num(/\swidth=[\u0022']([\d.]+)/);
  let h = num(/\sheight=[\u0022']([\d.]+)/);
  const vb = /viewBox=[\u0022']\s*-?[\d.]+[\s,]+-?[\d.]+[\s,]+([\d.]+)[\s,]+([\d.]+)/.exec(root);
  if (vb) { if (!w) w = parseFloat(vb[1]); if (!h) h = parseFloat(vb[2]); }
  return { w: w || 800, h: h || 600 };
}

const withNs = (svg: string) => (svg.includes('xmlns=') ? svg : svg.replace(/<svg\b/, '<svg xmlns=' + DQ + 'http://www.w3.org/2000/svg' + DQ));
const svgUrl = (svg: string) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(withNs(svg));
const loadImg = (src: string) => new Promise<HTMLImageElement>((res, rej) => {
  const i = new Image();
  i.onload = () => res(i);
  i.onerror = () => rej(new Error('The SVG could not be rendered'));
  i.src = src;
});

async function svgToPng(svg: string): Promise<Blob> {
  const { w, h } = svgSize(svg);
  const img = await loadImg(svgUrl(svg));
  const c = document.createElement('canvas');
  c.width = Math.round(w * 2);
  c.height = Math.round(h * 2);
  const ctx = c.getContext('2d');
  if (!ctx) throw new Error('Canvas is not available');
  ctx.drawImage(img, 0, 0, c.width, c.height);
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('PNG export failed'))), 'image/png'));
}

async function svgToWebm(svg: string, onProgress?: (p: number) => void): Promise<Blob> {
  const m = /data-seconds=[\u0022']?([\d.]+)/.exec(svg);
  const seconds = Math.min(30, Math.max(2, m ? parseFloat(m[1]) : 6));
  const size = svgSize(svg);
  const scale = Math.min(1, 1280 / size.w);
  const w = Math.max(2, Math.round((size.w * scale) / 2) * 2);
  const h = Math.max(2, Math.round((size.h * scale) / 2) * 2);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx || typeof MediaRecorder === 'undefined' || !c.captureStream) throw new Error('This browser cannot record video');
  const mime = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'].find((t) => MediaRecorder.isTypeSupported(t));
  if (!mime) throw new Error('This browser cannot record WebM video');
  const rec = new MediaRecorder(c.captureStream(30), { mimeType: mime, videoBitsPerSecond: 2_500_000 });
  const chunks: Blob[] = [];
  rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
  const done = new Promise<Blob>((res) => { rec.onstop = () => res(new Blob(chunks, { type: 'video/webm' })); });
  // The animation only runs inside a live element, so the image is kept in the page while recording.
  const img = new Image();
  img.style.cssText = 'position:fixed;left:-99999px;top:0;width:' + w + 'px;height:' + h + 'px';
  img.src = svgUrl(svg);
  document.body.appendChild(img);
  try {
    await img.decode();
    rec.start();
    const t0 = performance.now();
    await new Promise<void>((res) => {
      const tick = () => {
        const el = performance.now() - t0;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        onProgress?.(Math.min(1, el / (seconds * 1000)));
        if (el >= seconds * 1000) res();
        else requestAnimationFrame(tick);
      };
      tick();
    });
    rec.stop();
  } finally {
    img.remove();
  }
  return done;
}

function wav(content: string): Blob {
  const score = JSON.parse(content) as { tempo?: number; waveform?: string; volume?: number; notes?: Array<{ pitch?: string; beats?: number; velocity?: number }> };
  const tempo = Math.min(200, Math.max(40, Number(score.tempo) || 100));
  const waveform = ['sine', 'triangle', 'square', 'sawtooth'].includes(score.waveform ?? '') ? score.waveform! : 'sine';
  const volume = Math.min(.7, Math.max(.02, Number(score.volume) || .24));
  const notes = Array.isArray(score.notes) ? score.notes.slice(0, 512) : [];
  if (!notes.length) throw new Error('Music score needs at least one note.');
  const semitones: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const events = notes.map((note) => {
    const match = /^([A-G])([#b]?)(-?\\d)$/.exec(String(note.pitch ?? ''));
    if (!match) throw new Error('Use note names such as C4, F#3, or Bb4.');
    const accidental = match[2] === '#' ? 1 : match[2] === 'b' ? -1 : 0;
    const midi = (Number(match[3]) + 1) * 12 + semitones[match[1]] + accidental;
    const beats = Math.min(8, Math.max(.125, Number(note.beats) || 1));
    return { frequency: 440 * Math.pow(2, (midi - 69) / 12), seconds: beats * 60 / tempo, velocity: Math.min(1, Math.max(.05, Number(note.velocity) || .8)) };
  });
  const duration = events.reduce((total, event) => total + event.seconds, 0);
  if (duration > 120) throw new Error('Generated music is limited to two minutes.');
  const rate = 22050;
  const count = Math.ceil(duration * rate);
  const samples = new Int16Array(count);
  let offset = 0;
  for (const event of events) {
    const length = Math.ceil(event.seconds * rate);
    for (let i = 0; i < length; i++) {
      const t = i / rate;
      const attack = Math.min(1, t / .018);
      const release = Math.min(1, (event.seconds - t) / .075);
      const phase = 2 * Math.PI * event.frequency * t;
      let wave = Math.sin(phase);
      if (waveform === 'square') wave = Math.sign(wave);
      if (waveform === 'sawtooth') wave = 2 * ((event.frequency * t) % 1) - 1;
      if (waveform === 'triangle') wave = 2 * Math.abs(2 * ((event.frequency * t) % 1) - 1) - 1;
      const sample = Math.max(-1, Math.min(1, wave * volume * event.velocity * attack * release));
      samples[offset + i] = Math.round(sample * 32767);
    }
    offset += length;
  }
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);
  const write = (at: number, value: string) => { for (let i = 0; i < value.length; i++) view.setUint8(at + i, value.charCodeAt(i)); };
  write(0, 'RIFF'); view.setUint32(4, 36 + samples.length * 2, true); write(8, 'WAVE'); write(12, 'fmt ');
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
  view.setUint32(24, rate, true); view.setUint32(28, rate * 2, true); view.setUint16(32, 2, true); view.setUint16(34, 16, true);
  write(36, 'data'); view.setUint32(40, samples.length * 2, true);
  for (let i = 0; i < samples.length; i++) view.setInt16(44 + i * 2, samples[i], true);
  return new Blob([buffer], { type: 'audio/wav' });
}

export async function makeFile(name: string, content: string, onProgress?: (p: number) => void): Promise<Blob> {
  const ext = extOf(name);
  if (ext === 'docx') return docx(content);
  if (ext === 'xlsx') return xlsx(content);
  if (ext === 'pdf') return pdf(content);
  if (ext === 'png') return svgToPng(content);
  if (ext === 'webm') return svgToWebm(content, onProgress);\n  if (ext === 'wav') return wav(content);
  return blob([content], (MIME[ext] ?? 'text/plain') + ';charset=utf-8');
}
