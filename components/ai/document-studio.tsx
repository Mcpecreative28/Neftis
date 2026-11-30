"use client";

import { useEffect, useMemo, useState } from "react";

type Props = { initialTitle: string; initialContent: string; onBack: () => void };

function safeFilename(value: string) {
  return value.trim().replace(/[^a-z0-9-_]+/gi, "-").replace(/^-+|-+$/g, "").slice(0, 72) || "dokumen-neftis";
}

function downloadFile(name: string, content: BlobPart, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  URL.revokeObjectURL(url);
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char] ?? char);
}

export default function DocumentStudio({ initialTitle, initialContent, onBack }: Props) {
  const [title, setTitle] = useState(initialTitle);
  const [content, setContent] = useState(initialContent);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState("");
  const [draftReady, setDraftReady] = useState(false);

  useEffect(() => {
    setTitle(initialTitle);
    setContent(initialContent);
  }, [initialTitle, initialContent]);

  useEffect(() => {
    if (initialContent.trim()) {
      setDraftReady(true);
      return;
    }
    try {
      const saved = JSON.parse(localStorage.getItem("neftis-document-draft-v1") || "null") as { title?: unknown; content?: unknown } | null;
      if (saved && typeof saved.title === "string" && typeof saved.content === "string") {
        setTitle(saved.title);
        setContent(saved.content);
      }
    } catch {
      setError("Draft tersimpan tidak dapat dibaca.");
    }
    setDraftReady(true);
  }, [initialContent]);

  useEffect(() => {
    if (!draftReady) return;
    try {
      localStorage.setItem("neftis-document-draft-v1", JSON.stringify({ title, content, updatedAt: Date.now() }));
    } catch {
      setError("Penyimpanan draft browser tidak tersedia.");
    }
  }, [title, content, draftReady]);

  const wordCount = useMemo(() => content.trim() ? content.trim().split(/\s+/).length : 0, [content]);
  const paragraphs = useMemo(() => content.split(/\n{2,}/).map((part) => part.trim()).filter(Boolean), [content]);

  function exportMarkdown() {
    downloadFile(safeFilename(title) + ".md", "# " + title.trim() + "\n\n" + content, "text/markdown;charset=utf-8");
  }

  function exportHtml() {
    const body = paragraphs.map((part) => {
      const heading = part.match(/^(#{1,3})\s+(.+)$/);
      if (heading) return "<h" + heading[1].length + ">" + escapeHtml(heading[2]) + "</h" + heading[1].length + ">";
      if (part.startsWith("```") && part.endsWith("```")) return "<pre><code>" + escapeHtml(part.slice(3, -3).replace(/^[a-zA-Z0-9_-]+\n/, "")) + "</code></pre>";
      return "<p>" + escapeHtml(part).replace(/\n/g, "<br>") + "</p>";
    }).join("\n");
    const html = "<!doctype html><html lang=\"id\"><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>" + escapeHtml(title) + "</title><style>body{max-width:780px;margin:48px auto;padding:0 24px;font:16px/1.75 system-ui;color:#202638}h1,h2,h3{line-height:1.25}pre{padding:16px;background:#f1f3f8;border-radius:10px;overflow:auto;white-space:pre-wrap}</style><main><h1>" + escapeHtml(title) + "</h1>" + body + "</main></html>";
    downloadFile(safeFilename(title) + ".html", html, "text/html;charset=utf-8");
  }

  async function exportDocx() {
    if (!content.trim() || exporting) return;
    setExporting(true);
    setError("");
    try {
      const { Document, HeadingLevel, Packer, Paragraph, TextRun } = await import("docx");
      const children = [
        new Paragraph({ text: title.trim() || "Dokumen Neftis", heading: HeadingLevel.TITLE, spacing: { after: 360 } }),
        ...paragraphs.map((part) => {
          const heading = part.match(/^(#{1,3})\s+(.+)$/);
          if (heading) return new Paragraph({ text: heading[2], heading: heading[1].length === 1 ? HeadingLevel.HEADING_1 : heading[1].length === 2 ? HeadingLevel.HEADING_2 : HeadingLevel.HEADING_3, spacing: { before: 220, after: 120 } });
          if (part.startsWith("```") && part.endsWith("```")) {
            return new Paragraph({ children: [new TextRun({ text: part.slice(3, -3).replace(/^[a-zA-Z0-9_-]+\n/, ""), font: "Consolas", size: 19 })], spacing: { after: 180 } });
          }
          return new Paragraph({ children: [new TextRun(part)], spacing: { after: 180 } });
        }),
      ];
      const doc = new Document({ sections: [{ properties: {}, children }] });
      const blob = await Packer.toBlob(doc);
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = safeFilename(title) + ".docx";
      anchor.click();
      URL.revokeObjectURL(url);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Dokumen Word gagal dibuat.");
    } finally {
      setExporting(false);
    }
  }

  return (
    <section className="ai-document-studio">
      <header className="ai-document-heading">
        <div><span className="ai-eyebrow">NEFTIS STUDIO / DOCUMENTS</span><h2>Ruang dokumen</h2><p>{wordCount.toLocaleString("id-ID")} kata · Draft tersimpan di perangkat</p></div>
        <button type="button" className="ai-document-back" onClick={onBack}>← Kembali ke chat</button>
      </header>
      <div className="ai-document-layout">
        <section className="ai-document-editor">
          <label className="ai-field"><span>JUDUL DOKUMEN</span><input value={title} maxLength={140} onChange={(event) => setTitle(event.target.value)} placeholder="Judul dokumen" /></label>
          <label className="ai-field"><span>ISI DOKUMEN · MARKDOWN DIDUKUNG</span><textarea value={content} onChange={(event) => setContent(event.target.value)} rows={18} placeholder="Mulai menulis atau kirim jawaban AI ke ruang dokumen…" /></label>
          <div className="ai-document-actions">
            <button type="button" onClick={exportDocx} disabled={!content.trim() || exporting}>{exporting ? "Menyusun DOCX…" : "Unduh Word (.docx)"}</button>
            <button type="button" onClick={exportMarkdown} disabled={!content.trim()}>Markdown</button>
            <button type="button" onClick={exportHtml} disabled={!content.trim()}>HTML</button>
            <button type="button" onClick={() => window.print()} disabled={!content.trim()}>Cetak / PDF</button>
          </div>
          {error && <p className="ai-inline-error" role="alert">{error}</p>}
        </section>
        <article className="ai-document-paper ai-document-print-sheet">
          <span className="ai-document-paper-label">NEFTIS DOCUMENT</span>
          <h1>{title || "Dokumen tanpa judul"}</h1>
          {paragraphs.map((part, index) => {
            const heading = part.match(/^(#{1,3})\s+(.+)$/);
            if (heading) return heading[1].length === 1 ? <h2 key={index}>{heading[2]}</h2> : heading[1].length === 2 ? <h3 key={index}>{heading[2]}</h3> : <h4 key={index}>{heading[2]}</h4>;
            if (part.startsWith("```") && part.endsWith("```")) return <pre key={index}>{part.slice(3, -3).replace(/^[a-zA-Z0-9_-]+\n/, "")}</pre>;
            return <p key={index}>{part}</p>;
          })}
          {!content.trim() && <p className="ai-document-placeholder">Pratinjau dokumen akan muncul di sini.</p>}
        </article>
      </div>
    </section>
  );
}
