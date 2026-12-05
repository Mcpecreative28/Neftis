"use client";

import { useState, type ReactNode } from "react";
import { Icon } from "./icons";

const SRC = "(`[^`\\n]+`)|(\\*\\*[^*\\n]+\\*\\*)|(~~[^~\\n]+~~)|(\\*[^*\\n]+\\*)|(\\[[^\\]\\n]+\\]\\(https?:\\/\\/[^\\s)]+\\))";

function inline(text: string, k: string): ReactNode[] {
  const re = new RegExp(SRC, "g");
  const out: ReactNode[] = [];
  let last = 0;
  let n = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const key = k + "-" + n++;
    const s = m[0];
    if (m[1]) out.push(<code key={key}>{s.slice(1, -1)}</code>);
    else if (m[2]) out.push(<strong key={key}>{inline(s.slice(2, -2), key)}</strong>);
    else if (m[3]) out.push(<del key={key}>{s.slice(2, -2)}</del>);
    else if (m[4]) out.push(<em key={key}>{inline(s.slice(1, -1), key)}</em>);
    else {
      const close = s.indexOf("](");
      out.push(<a key={key} href={s.slice(close + 2, -1)} target="_blank" rel="noopener noreferrer">{s.slice(1, close)}</a>);
    }
    last = m.index + s.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

function CodeBlock({ lang, code, copy, copied }: { lang: string; code: string; copy: string; copied: string }) {
  const [ok, setOk] = useState(false);
  const run = () => {
    navigator.clipboard?.writeText(code)?.then(() => { setOk(true); setTimeout(() => setOk(false), 1500); }).catch(() => {});
  };
  return (
    <div className="nf-code">
      <div className="nf-code-head">
        <span>{lang || "text"}</span>
        <button type="button" onClick={run}><Icon name={ok ? "check" : "copy"} className="size-3.5" />{ok ? copied : copy}</button>
      </div>
      <pre><code>{code}</code></pre>
    </div>
  );
}

const isSep = (l?: string) => !!l && /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(l);
const cells = (l: string) => l.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
const LI = /^\s*[-*]\s+/;
const OL = /^\s*\d+\.\s+/;

/** Small markdown renderer. It builds React elements only, never raw HTML. */
export default function Markdown({ text, copy = "Copy", copied = "Copied" }: { text: string; copy?: string; copied?: string }) {
  const lines = text.split("\n");
  const out: ReactNode[] = [];
  const special = (j: number) =>
    lines[j].startsWith("```") || /^#{1,3}\s/.test(lines[j]) || LI.test(lines[j]) || OL.test(lines[j]) || lines[j].startsWith(">") || (lines[j].includes("|") && isSep(lines[j + 1]));
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    const key = "b" + out.length;
    const fence = /^```(\S*)/.exec(line);
    if (fence) {
      const code: string[] = [];
      i++;
      while (i < lines.length && !lines[i].startsWith("```")) code.push(lines[i++]);
      i++;
      out.push(<CodeBlock key={key} lang={fence[1]} code={code.join("\n")} copy={copy} copied={copied} />);
      continue;
    }
    const h = /^(#{1,3})\s+(.*)/.exec(line);
    if (h) {
      const Tag = (["h1", "h2", "h3"] as const)[h[1].length - 1];
      out.push(<Tag key={key}>{inline(h[2], key)}</Tag>);
      i++;
      continue;
    }
    if (/^\s*(---|\*\*\*|___)\s*$/.test(line)) { out.push(<hr key={key} />); i++; continue; }
    if (line.startsWith(">")) {
      const q: string[] = [];
      while (i < lines.length && lines[i].startsWith(">")) q.push(lines[i++].replace(/^>\s?/, ""));
      out.push(<blockquote key={key}><p>{inline(q.join(" "), key)}</p></blockquote>);
      continue;
    }
    if (line.includes("|") && isSep(lines[i + 1])) {
      const head = cells(line);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim() && lines[i].includes("|")) rows.push(cells(lines[i++]));
      out.push(
        <div key={key} className="nf-table">
          <table>
            <thead><tr>{head.map((c, j) => <th key={j}>{inline(c, key + "h" + j)}</th>)}</tr></thead>
            <tbody>{rows.map((r, a) => <tr key={a}>{r.map((c, j) => <td key={j}>{inline(c, key + a + "-" + j)}</td>)}</tr>)}</tbody>
          </table>
        </div>,
      );
      continue;
    }
    if (LI.test(line)) {
      const items: string[] = [];
      while (i < lines.length && LI.test(lines[i])) items.push(lines[i++].replace(LI, ""));
      out.push(<ul key={key}>{items.map((x, j) => <li key={j}>{inline(x, key + j)}</li>)}</ul>);
      continue;
    }
    if (OL.test(line)) {
      const items: string[] = [];
      while (i < lines.length && OL.test(lines[i])) items.push(lines[i++].replace(OL, ""));
      out.push(<ol key={key}>{items.map((x, j) => <li key={j}>{inline(x, key + j)}</li>)}</ol>);
      continue;
    }
    if (!line.trim()) { i++; continue; }
    const para: string[] = [];
    while (i < lines.length && lines[i].trim() && (para.length === 0 || !special(i))) para.push(lines[i++]);
    out.push(<p key={key}>{inline(para.join(" "), key)}</p>);
  }
  return <>{out}</>;
}
