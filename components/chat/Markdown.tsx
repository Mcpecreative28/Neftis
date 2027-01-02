'use client';

import { useState, type ReactNode } from 'react';
import { Icon } from './icons';
import FileCard from './artifact';

const INLINE = /(`[^`\n]+`)|(\*\*[^*\n]+\*\*)|(~~[^~\n]+~~)|(\*[^*\n]+\*)|(\[[^\]\n]+\]\(https?:\/\/[^\s)]+\))/g;

function safeExternalHref(raw: string): string | null {
  try {
    const url = new URL(raw);
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.toString() : null;
  } catch {
    return null;
  }
}

function inline(text: string, k: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = new RegExp(INLINE.source, 'g');
  let last = 0;
  let n = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const key = k + '-' + n++;
    if (m[1]) out.push(<code key={key}>{m[1].slice(1, -1)}</code>);
    else if (m[2]) out.push(<strong key={key}>{m[2].slice(2, -2)}</strong>);
    else if (m[3]) out.push(<del key={key}>{m[3].slice(2, -2)}</del>);
    else if (m[4]) out.push(<em key={key}>{m[4].slice(1, -1)}</em>);
    else {
      const label = m[5].slice(1, m[5].indexOf(']('));
      const href = safeExternalHref(m[5].slice(m[5].indexOf('](') + 2, -1));
      out.push(href ? <a key={key} href={href} target='_blank' rel='noopener noreferrer'>{label}</a> : <span key={key}>{label}</span>);
    }
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

function CodeBlock({ lang, code, copyLabel, copiedLabel }: { lang: string; code: string; copyLabel: string; copiedLabel: string }) {
  const [ok, setOk] = useState(false);
  const copy = () => {
    navigator.clipboard?.writeText(code)?.then(() => { setOk(true); setTimeout(() => setOk(false), 1500); }).catch(() => {});
  };
  return (
    <div className='nf-code'>
      <div className='nf-code-head'>
        <span>{lang || 'text'}</span>
        <button type='button' onClick={copy}><Icon name={ok ? 'check' : 'copy'} className='size-3.5' />{ok ? copiedLabel : copyLabel}</button>
      </div>
      <pre><code>{code}</code></pre>
    </div>
  );
}

const isSep = (l?: string) => !!l && /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(l);
const cells = (l: string) => l.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
const isSpecial = (l: string) => l.startsWith('```') || /^#{1,3}\s/.test(l) || /^\s*([-*]|\d+\.)\s+/.test(l) || l.startsWith('>');

/** Markdown renderer. It builds React elements only, never raw HTML. Blocks named file:NAME.EXT become download cards. */
export default function Markdown({ text, copyLabel = 'Copy', copiedLabel = 'Copied' }: { text: string; copyLabel?: string; copiedLabel?: string }) {
  const lines = text.split('\n');
  const out: ReactNode[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    const key = 'b' + out.length;
    const fence = /^```(\S*)/.exec(line);
    if (fence) {
      const code: string[] = [];
      i++;
      while (i < lines.length && !lines[i].startsWith('```')) code.push(lines[i++]);
      const closed = i < lines.length;
      i++;
      if (/^file:.+/i.test(fence[1])) out.push(<FileCard key={key} name={fence[1].slice(5)} content={code.join('\n')} closed={closed} />);
      else out.push(<CodeBlock key={key} lang={fence[1]} code={code.join('\n')} copyLabel={copyLabel} copiedLabel={copiedLabel} />);
      continue;
    }
    if (/^\s*([-*_])\1{2,}\s*$/.test(line)) {
      out.push(<hr key={key} />);
      i++;
      continue;
    }
    const h = /^(#{1,3})\s+(.*)/.exec(line);
    if (h) {
      const Tag = ('h' + h[1].length) as 'h1' | 'h2' | 'h3';
      out.push(<Tag key={key}>{inline(h[2], key)}</Tag>);
      i++;
      continue;
    }
    if (line.startsWith('>')) {
      const q: string[] = [];
      while (i < lines.length && lines[i].startsWith('>')) q.push(lines[i++].replace(/^>\s?/, ''));
      out.push(<blockquote key={key}>{inline(q.join(' '), key)}</blockquote>);
      continue;
    }
    if (line.includes('|') && isSep(lines[i + 1])) {
      const head = cells(line);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].includes('|') && lines[i].trim()) rows.push(cells(lines[i++]));
      out.push(
        <div key={key} className='nf-table'>
          <table>
            <thead><tr>{head.map((c, j) => <th key={j}>{inline(c, key + 'h' + j)}</th>)}</tr></thead>
            <tbody>{rows.map((r, a) => <tr key={a}>{r.map((c, j) => <td key={j}>{inline(c, key + a + '-' + j)}</td>)}</tr>)}</tbody>
          </table>
        </div>,
      );
      continue;
    }
    if (/^\s*[-*]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) items.push(lines[i++].replace(/^\s*[-*]\s+/, ''));
      out.push(<ul key={key}>{items.map((t, j) => <li key={j}>{inline(t, key + j)}</li>)}</ul>);
      continue;
    }
    if (/^\s*\d+\.\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) items.push(lines[i++].replace(/^\s*\d+\.\s+/, ''));
      out.push(<ol key={key}>{items.map((t, j) => <li key={j}>{inline(t, key + j)}</li>)}</ol>);
      continue;
    }
    if (!line.trim()) {
      i++;
      continue;
    }
    const para: string[] = [];
    while (i < lines.length && lines[i].trim() && !isSpecial(lines[i])) para.push(lines[i++]);
    out.push(<p key={key}>{inline(para.join(' '), key)}</p>);
  }
  return <>{out}</>;
}
