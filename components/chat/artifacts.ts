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
  rtf: 'application/rtf', odt: 'application/vnd.oasis.opendocument.text', pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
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
    const match = /^([A-G])([#b]?)(-?\d)$/.exec(String(note.pitch ?? ''));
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


/* ---------- pptx (minimal Open XML deck) ---------- */
const A = `xmlns:a='http://schemas.openxmlformats.org/drawingml/2006/main'`;
const P = `xmlns:p='http://schemas.openxmlformats.org/presentationml/2006/main'`;
const R = `xmlns:r='http://schemas.openxmlformats.org/officeDocument/2006/relationships'`;
const plain = (s: string) => s.replace(/\*\*|__|`/g, '').replace(/\s+/g, ' ').trim();

type Slide = { title: string; lines: string[] };

function slidesFromMarkdown(md: string): { deckTitle: string; coverLines: string[]; slides: Slide[] } {
  const parsed = blocks(md);
  let deckTitle = 'Presentation';
  let seenTitle = false;
  let coverOpen = false;
  const coverLines: string[] = [];
  const slides: Slide[] = [];
  const pushLine = (line: string) => {
    if (!line.trim()) return;
    if (slides.length) slides[slides.length - 1].lines.push(line);
    else if (coverOpen) coverLines.push(line);
    else { slides.push({ title: deckTitle === 'Presentation' ? 'Overview' : deckTitle, lines: [line] }); coverOpen = false; }
  };
  for (const b of parsed) {
    if (b.t === 'h') {
      if (b.n === 1) {
        if (!seenTitle) { deckTitle = plain(b.text) || deckTitle; seenTitle = true; coverOpen = true; coverLines.length = 0; }
        else { slides.push({ title: plain(b.text), lines: [] }); coverOpen = false; }
      } else if (b.n === 2) {
        slides.push({ title: plain(b.text), lines: [] });
        coverOpen = false;
      } else if (slides.length) {
        slides[slides.length - 1].lines.push(plain(b.text));
      }
    } else if (b.t === 'li') {
      pushLine((b.n ? b.n + '. ' : '\u2022 ') + plain(b.text));
    } else if (b.t === 'p') {
      pushLine(plain(b.text));
    } else if (b.t === 'table') {
      for (const row of b.rows) pushLine(plain(row.join('  |  ')));
    } else if (b.t === 'code') {
      for (const line of b.text.split('\n').slice(0, 12)) pushLine(plain(line));
    }
  }
  return { deckTitle, coverLines, slides: slides.slice(0, 40) };
}

function pptxShape(id: number, name: string, x: number, y: number, cx: number, cy: number, paragraphs: string[], opts: { title?: boolean; code?: boolean } = {}): string {
  const size = opts.title ? 3000 : opts.code ? 1200 : 1600;
  const color = opts.title ? '14251B' : '2B3330';
  const rendered = paragraphs.length ? paragraphs : [''];
  const paras = rendered.map((line, i) => `<a:p><a:pPr marL='0' lvl='0'><a:lnSpc><a:spcPct val='110000'/></a:lnSpc><a:spcAft><a:spcPts val='600'/></a:spcAft>${opts.title || !(line.startsWith('\u2022 ') || /^\d+\.\s/.test(line)) ? '<a:buNone/>' : ''}</a:pPr><a:r><a:rPr lang='id-ID' sz='${size}' b='${opts.title || i === 0 ? '1' : '0'}' dirty='0'><a:solidFill><a:srgbClr val='${color}'/></a:solidFill><a:latin typeface='${opts.code ? 'Consolas' : 'Aptos'}'/></a:rPr><a:t>${xml(line.slice(0, 240))}</a:t></a:r></a:p>`).join('');
  return `<p:sp><p:nvSpPr><p:cNvPr id='${id}' name='${xml(name)}'/><p:cNvSpPr${opts.title ? ' txBox=\'1\'' : ''}/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm><a:off x='${x}' y='${y}'/><a:ext cx='${cx}' cy='${cy}'/></a:xfrm><a:prstGeom prst='rect'><a:avLst/></a:prstGeom><a:noFill/><a:ln><a:noFill/></a:ln></p:spPr><p:txBody><a:bodyPr wrap='square' lIns='0' tIns='0' rIns='0' bIns='0' anchor='t'><a:normAutofit/></a:bodyPr><a:lstStyle/>${paras}</p:txBody></p:sp>`;
}

function pptxSlideXml(slide: Slide, index: number, total: number): string {
  const treeHead = `<p:nvGrpSpPr><p:cNvPr id='1' name=''/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x='0' y='0'/><a:ext cx='0' cy='0'/><a:chOff x='0' y='0'/><a:chExt cx='0' cy='0'/></a:xfrm></p:grpSpPr>`;
  const title = pptxShape(2, 'Title', 685800, 457200, 10820400, 914400, [slide.title.slice(0, 100)], { title: true });
  const body = pptxShape(3, 'Content', 685800, 1600200, 10820400, 4350000, slide.lines.slice(0, 9), { code: false });
  const footer = pptxShape(4, 'Footer', 10058400, 6217920, 1371600, 320000, [`${index + 1} / ${total}`], { code: false });
  return `${HEAD}<p:sld ${A} ${R} ${P}><p:cSld><p:bg><p:bgPr><a:solidFill><a:srgbClr val='FAF9F5'/></a:solidFill><a:effectLst/></p:bgPr></p:bg><p:spTree>${treeHead}${title}${body}${footer}</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sld>`;
}

function pptx(md: string): Blob {
  const { deckTitle, coverLines, slides: bodySlides } = slidesFromMarkdown(md);
  const slides: Slide[] = [{ title: deckTitle, lines: coverLines }, ...bodySlides].slice(0, 40);
  const emptyTree = `<p:nvGrpSpPr><p:cNvPr id='1' name=''/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x='0' y='0'/><a:ext cx='0' cy='0'/><a:chOff x='0' y='0'/><a:chExt cx='0' cy='0'/></a:xfrm></p:grpSpPr>`;
  const files: { name: string; text: string }[] = [
    { name: '[Content_Types].xml', text: `${HEAD}<Types xmlns='http://schemas.openxmlformats.org/package/2006/content-types'><Default Extension='rels' ContentType='application/vnd.openxmlformats-package.relationships+xml'/><Default Extension='xml' ContentType='application/xml'/><Override PartName='/ppt/presentation.xml' ContentType='application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml'/><Override PartName='/ppt/slideMasters/slideMaster1.xml' ContentType='application/vnd.openxmlformats-officedocument.presentationml.slideMaster+xml'/><Override PartName='/ppt/slideLayouts/slideLayout1.xml' ContentType='application/vnd.openxmlformats-officedocument.presentationml.slideLayout+xml'/><Override PartName='/ppt/theme/theme1.xml' ContentType='application/vnd.openxmlformats-officedocument.theme+xml'/>${slides.map((_, i) => `<Override PartName='/ppt/slides/slide${i + 1}.xml' ContentType='application/vnd.openxmlformats-officedocument.presentationml.slide+xml'/>`).join('')}</Types>` },
    { name: '_rels/.rels', text: `${HEAD}<Relationships xmlns='http://schemas.openxmlformats.org/package/2006/relationships'><Relationship Id='rId1' Type='http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument' Target='ppt/presentation.xml'/></Relationships>` },
    { name: 'ppt/presentation.xml', text: `${HEAD}<p:presentation ${A} ${R} ${P}><p:sldMasterIdLst><p:sldMasterId id='2147483648' r:id='rId1'/></p:sldMasterIdLst><p:sldIdLst>${slides.map((_, i) => `<p:sldId id='${256 + i}' r:id='rId${i + 2}'/>`).join('')}</p:sldIdLst><p:sldSz cx='12192000' cy='6858000'/><p:notesSz cx='6858000' cy='9144000'/></p:presentation>` },
    { name: 'ppt/_rels/presentation.xml.rels', text: `${HEAD}<Relationships xmlns='http://schemas.openxmlformats.org/package/2006/relationships'><Relationship Id='rId1' Type='http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster' Target='slideMasters/slideMaster1.xml'/>${slides.map((_, i) => `<Relationship Id='rId${i + 2}' Type='http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide' Target='slides/slide${i + 1}.xml'/>`).join('')}</Relationships>` },
    { name: 'ppt/slideMasters/slideMaster1.xml', text: `${HEAD}<p:sldMaster ${A} ${R} ${P}><p:cSld><p:spTree>${emptyTree}</p:spTree></p:cSld><p:clrMap bg1='lt1' tx1='dk1' bg2='lt2' tx2='dk2' accent1='accent1' accent2='accent2' accent3='accent3' accent4='accent4' accent5='accent5' accent6='accent6' hlink='hlink' folHlink='folHlink'/><p:sldLayoutIdLst><p:sldLayoutId id='2147483649' r:id='rId1'/></p:sldLayoutIdLst></p:sldMaster>` },
    { name: 'ppt/slideMasters/_rels/slideMaster1.xml.rels', text: `${HEAD}<Relationships xmlns='http://schemas.openxmlformats.org/package/2006/relationships'><Relationship Id='rId1' Type='http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout' Target='../slideLayouts/slideLayout1.xml'/><Relationship Id='rId2' Type='http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme' Target='../theme/theme1.xml'/></Relationships>` },
    { name: 'ppt/slideLayouts/slideLayout1.xml', text: `${HEAD}<p:sldLayout ${A} ${R} ${P} type='blank' preserve='1'><p:cSld name='Blank'><p:spTree>${emptyTree}</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sldLayout>` },
    { name: 'ppt/slideLayouts/_rels/slideLayout1.xml.rels', text: `${HEAD}<Relationships xmlns='http://schemas.openxmlformats.org/package/2006/relationships'><Relationship Id='rId1' Type='http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster' Target='../slideMasters/slideMaster1.xml'/></Relationships>` },
    { name: 'ppt/theme/theme1.xml', text: `${HEAD}<a:theme xmlns:a='http://schemas.openxmlformats.org/drawingml/2006/main' name='Neftis'><a:themeElements><a:clrScheme name='Neftis'><a:dk1><a:sysClr val='windowText' lastClr='0B0A14'/></a:dk1><a:lt1><a:sysClr val='window' lastClr='FFFFFF'/></a:lt1><a:dk2><a:srgbClr val='1F2937'/></a:dk2><a:lt2><a:srgbClr val='F4F1EA'/></a:lt2><a:accent1><a:srgbClr val='47624B'/></a:accent1><a:accent2><a:srgbClr val='B86B3D'/></a:accent2><a:accent3><a:srgbClr val='4C6C8A'/></a:accent3><a:accent4><a:srgbClr val='8B6A9E'/></a:accent4><a:accent5><a:srgbClr val='C29B3B'/></a:accent5><a:accent6><a:srgbClr val='5C7C6B'/></a:accent6><a:hlink><a:srgbClr val='31578A'/></a:hlink><a:folHlink><a:srgbClr val='6A4C86'/></a:folHlink></a:clrScheme><a:fontScheme name='Neftis'><a:majorFont><a:latin typeface='Aptos Display'/><a:ea typeface=''/><a:cs typeface=''/></a:majorFont><a:minorFont><a:latin typeface='Aptos'/><a:ea typeface=''/><a:cs typeface=''/></a:minorFont></a:fontScheme><a:fmtScheme name='Neftis'><a:fillStyleLst><a:solidFill><a:schemeClr val='phClr'/></a:solidFill><a:solidFill><a:schemeClr val='phClr'/></a:solidFill><a:solidFill><a:schemeClr val='phClr'/></a:solidFill></a:fillStyleLst><a:lnStyleLst><a:ln w='9525' cap='flat' cmpd='sng' algn='ctr'><a:solidFill><a:schemeClr val='phClr'/></a:solidFill><a:prstDash val='solid'/></a:ln><a:ln w='19050' cap='flat' cmpd='sng' algn='ctr'><a:solidFill><a:schemeClr val='phClr'/></a:solidFill><a:prstDash val='solid'/></a:ln><a:ln w='28575' cap='flat' cmpd='sng' algn='ctr'><a:solidFill><a:schemeClr val='phClr'/></a:solidFill><a:prstDash val='solid'/></a:ln></a:lnStyleLst><a:effectStyleLst><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst/></a:effectStyle></a:effectStyleLst><a:bgFillStyleLst><a:solidFill><a:schemeClr val='phClr'/></a:solidFill><a:solidFill><a:schemeClr val='phClr'/></a:solidFill><a:solidFill><a:schemeClr val='phClr'/></a:solidFill></a:bgFillStyleLst></a:fmtScheme></a:themeElements></a:theme>` },
  ];
  slides.forEach((slide, i) => {
    files.push({ name: `ppt/slides/slide${i + 1}.xml`, text: pptxSlideXml(slide, i, slides.length) });
    files.push({ name: `ppt/slides/_rels/slide${i + 1}.xml.rels`, text: `${HEAD}<Relationships xmlns='http://schemas.openxmlformats.org/package/2006/relationships'><Relationship Id='rId1' Type='http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout' Target='../slideLayouts/slideLayout1.xml'/></Relationships>` });
  });
  return zip(files, 'application/vnd.openxmlformats-officedocument.presentationml.presentation');
}

/* ---------- odt (OpenDocument text) ---------- */
function odfInline(text: string): string {
  return text.split(/(\*\*[^*]+\*\*|`[^`]+`)/).filter(Boolean).map((part) => {
    if (part.startsWith('**') && part.endsWith('**')) return `<text:span text:style-name="Strong">${xml(part.slice(2, -2))}</text:span>`;
    if (part.startsWith('`') && part.endsWith('`')) return `<text:span text:style-name="CodeSpan">${xml(part.slice(1, -1))}</text:span>`;
    return xml(part);
  }).join('');
}

function odt(md: string): Blob {
  const out: string[] = [];
  const b = blocks(md);
  for (let i = 0; i < b.length; i++) {
    const item = b[i];
    if (item.t === 'h') out.push(`<text:h text:style-name="Heading_20_${Math.min(3, item.n)}" text:outline-level="${item.n}">${odfInline(item.text)}</text:h>`);
    else if (item.t === 'p') out.push(`<text:p text:style-name="Body">${odfInline(item.text)}</text:p>`);
    else if (item.t === 'li') {
      const items: string[] = [];
      let j = i;
      while (j < b.length && b[j].t === 'li') {
        const li = b[j] as Extract<Block, { t: 'li' }>;
        items.push(`<text:list-item><text:p text:style-name="Body">${li.n ? li.n + '. ' : ''}${odfInline(li.text)}</text:p></text:list-item>`);
        j++;
      }
      out.push(`<text:list text:style-name="List1">${items.join('')}</text:list>`);
      i = j - 1;
    } else if (item.t === 'code') out.push(item.text.split('\n').map((line) => `<text:p text:style-name="Code">${xml(line || ' ')}</text:p>`).join(''));
    else if (item.t === 'table') {
      const width = Math.max(1, ...item.rows.map((row) => row.length));
      const rows = item.rows.map((row) => `<table:table-row>${Array.from({ length: width }, (_, ci) => `<table:table-cell office:value-type="string"><text:p>${odfInline(row[ci] ?? '')}</text:p></table:table-cell>`).join('')}</table:table-row>`).join('');
      out.push(`<table:table table:name="Table${i + 1}"><table:table-column table:number-columns-repeated="${width}"/>${rows}</table:table><text:p/>`);
    } else out.push('<text:p/>');
  }
  const ns = `xmlns:office='urn:oasis:names:tc:opendocument:xmlns:office:1.0' xmlns:style='urn:oasis:names:tc:opendocument:xmlns:style:1.0' xmlns:text='urn:oasis:names:tc:opendocument:xmlns:text:1.0' xmlns:table='urn:oasis:names:tc:opendocument:xmlns:table:1.0' xmlns:fo='urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0'`;
  const content = `${HEAD}<office:document-content ${ns} office:version='1.2'><office:body><office:text>${out.join('')}</office:text></office:body></office:document-content>`;
  const styles = `${HEAD}<office:document-styles ${ns} office:version='1.2'><office:styles><style:style style:name="Body" style:family="paragraph"><style:paragraph-properties fo:margin-bottom="0.16cm" fo:line-height="135%"/><style:text-properties fo:font-family="Liberation Sans" fo:font-size="11pt"/></style:style><style:style style:name="Heading_20_1" style:display-name="Heading 1" style:family="paragraph" style:default-outline-level="1"><style:paragraph-properties fo:margin-top="0.5cm" fo:margin-bottom="0.22cm"/><style:text-properties fo:font-family="Liberation Sans" fo:font-size="20pt" fo:font-weight="bold"/></style:style><style:style style:name="Heading_20_2" style:display-name="Heading 2" style:family="paragraph" style:default-outline-level="2"><style:paragraph-properties fo:margin-top="0.42cm" fo:margin-bottom="0.18cm"/><style:text-properties fo:font-size="15pt" fo:font-weight="bold"/></style:style><style:style style:name="Heading_20_3" style:display-name="Heading 3" style:family="paragraph" style:default-outline-level="3"><style:paragraph-properties fo:margin-top="0.32cm" fo:margin-bottom="0.14cm"/><style:text-properties fo:font-size="12.5pt" fo:font-weight="bold"/></style:style><style:style style:name="Code" style:family="paragraph"><style:paragraph-properties fo:margin-left="0.4cm" fo:background-color="#F2F2F2"/><style:text-properties fo:font-family="Liberation Mono" fo:font-size="9pt"/></style:style><style:style style:name="Strong" style:family="text"><style:text-properties fo:font-weight="bold"/></style:style><style:style style:name="CodeSpan" style:family="text"><style:text-properties fo:font-family="Liberation Mono"/></style:style><text:list-style style:name="List1"><text:list-level-style-bullet text:level="1" text:bullet-char="•"><style:list-level-properties text:space-before="0.5cm" text:min-label-width="0.35cm"/></text:list-level-style-bullet></text:list-style></office:styles><office:automatic-styles><style:page-layout style:name="pm1"><style:page-layout-properties fo:page-width="21cm" fo:page-height="29.7cm" style:print-orientation="portrait" fo:margin-top="2cm" fo:margin-bottom="2cm" fo:margin-left="2cm" fo:margin-right="2cm"/></style:page-layout></office:automatic-styles><office:master-styles><style:master-page style:name="Standard" style:page-layout-name="pm1"/></office:master-styles></office:document-styles>`;
  const manifest = `${HEAD}<manifest:manifest xmlns:manifest="urn:oasis:names:tc:opendocument:xmlns:manifest:1.0" manifest:version="1.2"><manifest:file-entry manifest:full-path="/" manifest:version="1.2" manifest:media-type="application/vnd.oasis.opendocument.text"/><manifest:file-entry manifest:full-path="content.xml" manifest:media-type="text/xml"/><manifest:file-entry manifest:full-path="styles.xml" manifest:media-type="text/xml"/></manifest:manifest>`;
  return zip([
    { name: 'mimetype', text: 'application/vnd.oasis.opendocument.text' },
    { name: 'META-INF/manifest.xml', text: manifest },
    { name: 'content.xml', text: content },
    { name: 'styles.xml', text: styles },
  ], 'application/vnd.oasis.opendocument.text');
}

/* ---------- rtf ---------- */
function rtfInline(text: string): string {
  return text.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/).filter(Boolean).map((part) => {
    if (part.startsWith('**') && part.endsWith('**')) return '{\\b ' + rtfEsc(part.slice(2, -2)) + '}';
    if (part.startsWith('`') && part.endsWith('`')) return '{\\f1 ' + rtfEsc(part.slice(1, -1)) + '}';
    if (part.startsWith('*') && part.endsWith('*')) return '{\\i ' + rtfEsc(part.slice(1, -1)) + '}';
    return rtfEsc(part);
  }).join('');
}

function rtfEsc(text: string): string {
  let out = '';
  for (const ch of text) {
    const code = ch.charCodeAt(0);
    if (ch === '\\' || ch === '{' || ch === '}') out += '\\' + ch;
    else if (ch === '\n') out += '\\line ';
    else if (code > 127) out += '\\u' + (code > 32767 ? code - 65536 : code) + '?';
    else out += ch;
  }
  return out;
}

function rtf(md: string): Blob {
  const out: string[] = ['{\\rtf1\\ansi\\ansicpg1252\\deff0{\\fonttbl{\\f0\\fswiss Liberation Sans;}{\\f1\\fmodern Liberation Mono;}}{\\colortbl;\\red20\\green30\\blue40;\\red90\\green95\\blue105;}\\viewkind4\\uc1\\pard\\f0\\fs21 '];
  for (const b of blocks(md)) {
    if (b.t === 'h') {
      const size = b.n === 1 ? 40 : b.n === 2 ? 32 : 28;
      out.push(`\\pard\\keepn\\sb240\\sa120\\b\\fs${size} ${rtfInline(b.text)}\\b0\\fs21\\par\n`);
    } else if (b.t === 'p') out.push(`\\pard\\sa90\\sl276\\slmult1 ${rtfInline(b.text)}\\par\n`);
    else if (b.t === 'li') out.push(`\\pard\\li360\\fi-220\\sa50 ${b.n ? b.n + '. ' : '\\u8226? '}${rtfInline(b.text)}\\par\n`);
    else if (b.t === 'code') out.push(`\\pard\\li240\\sa120\\f1\\fs18 ${b.text.split('\n').map((line) => rtfEsc(line)).join('\\line ')}\\f0\\fs21\\par\n`);
    else if (b.t === 'table') {
      b.rows.forEach((row, ri) => out.push(`\\pard\\sa30\\f1\\fs18 ${ri === 0 ? '\\b ' : ''}${rtfEsc(row.join('  |  '))}${ri === 0 ? '\\b0' : ''}\\par\n`));
      out.push('\\pard\\f0\\fs21\\sa90\\par\n');
    } else out.push('\\pard\\brdrb\\brdrs\\brdrw10\\brsp20\\par\n');
  }
  out.push('}');
  return blob([out.join('')], 'application/rtf');
}

export async function makeFile(name: string, content: string, onProgress?: (p: number) => void): Promise<Blob> {
  const ext = extOf(name);
  if (ext === 'docx') return docx(content);
  if (ext === 'xlsx') return xlsx(content);
  if (ext === 'pdf') return pdf(content);
  if (ext === 'pptx') return pptx(content);
  if (ext === 'odt') return odt(content);
  if (ext === 'rtf') return rtf(content);
  if (ext === 'png') return svgToPng(content);
  if (ext === 'webm') return svgToWebm(content, onProgress);
  if (ext === 'wav') return wav(content);
  return blob([content], (MIME[ext] ?? 'text/plain') + ';charset=utf-8');
}
