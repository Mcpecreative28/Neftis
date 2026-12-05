import type { ReactNode } from "react";

function inline(text: string, k: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /(`[^`]+`)|(\*\*[^*]+\*\*)|(\[[^\]]+\]\((https?:\/\/[^\s)]+)\))/g;
  let last = 0;
  let n = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const key = k + "-" + n++;
    if (m[1]) out.push(<code key={key}>{m[1].slice(1, -1)}</code>);
    else if (m[2]) out.push(<strong key={key}>{m[2].slice(2, -2)}</strong>);
    else out.push(<a key={key} href={m[4]} target="_blank" rel="noopener noreferrer">{m[3].slice(1, m[3].indexOf("]"))}</a>);
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

const isSpecial = (l: string) => l.startsWith("```") || /^#{1,3}\s/.test(l) || /^\s*([-*]|\d+\.)\s+/.test(l);

/** Small markdown renderer. It builds React elements only, never raw HTML. */
export default function Markdown({ text }: { text: string }) {
  const lines = text.split("\n");
  const out: ReactNode[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    const key = "b" + out.length;
    if (line.startsWith("```")) {
      const code: string[] = [];
      i++;
      while (i < lines.length && !lines[i].startsWith("```")) code.push(lines[i++]);
      i++;
      out.push(<pre key={key}><code>{code.join("\n")}</code></pre>);
      continue;
    }
    const h = /^#{1,3}\s+(.*)/.exec(line);
    if (h) {
      out.push(<p key={key} className="nf-h">{inline(h[1], key)}</p>);
      i++;
      continue;
    }
    if (/^\s*[-*]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) items.push(lines[i++].replace(/^\s*[-*]\s+/, ""));
      out.push(<ul key={key}>{items.map((t, j) => <li key={j}>{inline(t, key + j)}</li>)}</ul>);
      continue;
    }
    if (/^\s*\d+\.\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) items.push(lines[i++].replace(/^\s*\d+\.\s+/, ""));
      out.push(<ol key={key}>{items.map((t, j) => <li key={j}>{inline(t, key + j)}</li>)}</ol>);
      continue;
    }
    if (!line.trim()) {
      i++;
      continue;
    }
    const para: string[] = [];
    while (i < lines.length && lines[i].trim() && !isSpecial(lines[i])) para.push(lines[i++]);
    out.push(<p key={key}>{inline(para.join(" "), key)}</p>);
  }
  return <>{out}</>;
}
