"use client";

import { ChangeEvent, FormEvent, useEffect, useMemo, useState } from "react";
import { clearAIConnections, loadAIConnections, saveAIConnections } from "@/lib/ai/vault";
import { NeftisMascot } from "@/components/neftis-mascot";
import NeftisSelect from "@/components/ui/neftis-select";
import DocumentStudio from "@/components/ai/document-studio";

type Provider = { id: string; name: string; kind?: "openai" | "anthropic" | "google"; keyHeader?: string };
type Model = { id: string; name: string; reasoningEfforts: string[]; defaultReasoning: string | null };
type Attachment = { kind: "image" | "document" | "video-frame"; name: string; mimeType: string; data?: string; text?: string };
type Message = { role: "user" | "assistant"; content: string; attachments?: Attachment[]; imageUrl?: string; connection?: { name: string; model: string } };
type ChatSession = { id: string; title: string; updatedAt: number; messages: Message[] };
type UsageAnalytics = {
  range: string;
  series: { bucket: string; inputTokens: number; outputTokens: number; requests: number; estimatedRequests: number }[];
  lifetime: { inputTokens: number; outputTokens: number; requests: number; estimatedRequests: number };
  byConnection: { connectionId: string | null; connectionName: string; connectionHost: string | null; provider: string; inputTokens: number; outputTokens: number; requests: number; estimatedRequests: number }[];
};
type Connection = {
  id: string; provider: Provider; apiKey: string; baseUrl: string; models: Model[];
  modelId: string; reasoning: string; healthy: boolean;
  protocol: "openai" | "anthropic" | "google";
  authMode?: "bearer" | "x-api-key" | "google-key" | "none";
  userAgent?: string; customHeaderName?: string; customHeaderValue?: string;
};

function RichMessage({ content }: { content: string }) {
  const blocks = content.split(/(```[\s\S]*?```)/g).filter(Boolean);
  return <div className="ai-message-content">{blocks.map((block, index) => {
    if (block.startsWith("```") && block.endsWith("```")) {
      const body = block.slice(3, -3).replace(/^([a-zA-Z0-9_+#.-]+)\n/, (match) => "");
      const language = block.slice(3, -3).match(/^([a-zA-Z0-9_+#.-]+)\n/)?.[1] || "code";
      return <div className="ai-code-card" key={index}><div className="ai-code-toolbar"><span>{language}</span><button type="button" onClick={() => void navigator.clipboard?.writeText(body)}>Salin kode</button></div><pre><code>{body}</code></pre></div>;
    }
    const parts = block.split(/(\*\*[^*]+\*\*|\*[^*\n]+\*|_[^_\n]+_|~~[^~]+~~|`[^`]+`)/g).filter(Boolean);
    return <p key={index}>{parts.map((part, partIndex) => {
      if (part.startsWith("**") && part.endsWith("**")) return <strong key={partIndex}>{part.slice(2, -2)}</strong>;
      if (part.startsWith("*") && part.endsWith("*")) return <strong key={partIndex}>{part.slice(1, -1)}</strong>;
      if (part.startsWith("_") && part.endsWith("_")) return <em key={partIndex}>{part.slice(1, -1)}</em>;
      if (part.startsWith("~~") && part.endsWith("~~")) return <del key={partIndex}>{part.slice(2, -2)}</del>;
      if (part.startsWith("`") && part.endsWith("`")) return <code className="ai-inline-code" key={partIndex}>{part.slice(1, -1)}</code>;
      return part;
    })}</p>;
  })}</div>;
}

export default function AIWorkspace() {
  const [apiKey, setApiKey] = useState("");
  const [baseUrl, setBaseUrl] = useState("");
  const [customProtocol, setCustomProtocol] = useState<"openai" | "anthropic" | "google">("openai");
  const [customAuthMode, setCustomAuthMode] = useState<"bearer" | "x-api-key" | "google-key" | "none">("bearer");
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [needsBaseUrl, setNeedsBaseUrl] = useState(false);
  const [userAgent, setUserAgent] = useState("");
  const [customHeaderName, setCustomHeaderName] = useState("");
  const [customHeaderValue, setCustomHeaderValue] = useState("");
  const [connections, setConnections] = useState<Connection[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [composerMode, setComposerMode] = useState<"chat" | "image">("chat");
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState({ done: 0, total: 0, name: "" });
  const [connecting, setConnecting] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [lastUsage, setLastUsage] = useState<{input:number;output:number}|null>(null);
  const [lastUsageSource, setLastUsageSource] = useState<"reported" | "estimated" | null>(null);
  const [activeConnectionId, setActiveConnectionId] = useState("");
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState("");
  const [sessionReady, setSessionReady] = useState(false);
  const [rememberConnections, setRememberConnections] = useState(false);
  const [activeView, setActiveView] = useState<"chat" | "history" | "connections" | "usage" | "studio">("chat");
  const [documentTitle, setDocumentTitle] = useState("Dokumen baru");
  const [documentContent, setDocumentContent] = useState("");
  const [usageRange, setUsageRange] = useState("14d");
  const [usageAnalytics, setUsageAnalytics] = useState<UsageAnalytics | null>(null);
  const [usageLoading, setUsageLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void loadAIConnections<Connection[]>().then((saved) => {
      if (!cancelled && Array.isArray(saved)) { setConnections(saved); setActiveConnectionId(saved[0]?.id ?? ""); setRememberConnections(true); }
    }).catch(() => { if (!cancelled) setError("Penyimpanan token di perangkat tidak dapat dibuka."); });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (!sessionReady || !rememberConnections) return;
    void saveAIConnections(connections).catch(() => setError("Token belum bisa disimpan terenkripsi di perangkat ini."));
  }, [connections, rememberConnections, sessionReady]);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("neftis-ai-sessions-v1") || "[]") as ChatSession[];
      if (Array.isArray(saved) && saved.length) {
        const valid = saved.filter((item) => item && typeof item.id === "string" && Array.isArray(item.messages));
        const active = [...valid].sort((a, b) => b.updatedAt - a.updatedAt)[0];
        if (active) { setSessions(valid); setActiveSessionId(active.id); setMessages(active.messages); }
      } else {
        const first: ChatSession = { id: crypto.randomUUID(), title: "Percakapan baru", updatedAt: Date.now(), messages: [] };
        setSessions([first]); setActiveSessionId(first.id);
      }
    } catch {
      const first: ChatSession = { id: crypto.randomUUID(), title: "Percakapan baru", updatedAt: Date.now(), messages: [] };
      setSessions([first]); setActiveSessionId(first.id);
    }
    setSessionReady(true);
  }, []);

  useEffect(() => {
    if (activeView !== "usage") return;
    const controller = new AbortController();
    setUsageLoading(true);
    fetch(`/api/ai/usage?range=${encodeURIComponent(usageRange)}`, { cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error ?? "Statistik belum tersedia.");
        setUsageAnalytics(result as UsageAnalytics);
      })
      .catch((cause) => {
        if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "Statistik belum tersedia.");
      })
      .finally(() => { if (!controller.signal.aborted) setUsageLoading(false); });
    return () => controller.abort();
  }, [activeView, usageRange]);

  useEffect(() => {
    if (!sessionReady || !activeSessionId) return;
    setSessions((current) => {
      const firstUser = messages.find((item) => item.role === "user")?.content.trim();
      const title = firstUser ? firstUser.slice(0, 34) + (firstUser.length > 34 ? "…" : "") : "Percakapan baru";
      const storedMessages = messages.map((message) => ({ ...message, imageUrl: message.imageUrl?.startsWith("data:") ? undefined : message.imageUrl, attachments: message.attachments?.map(({ data, ...file }) => file) }));
      const next = current.some((item) => item.id === activeSessionId)
        ? current.map((item) => item.id === activeSessionId ? { ...item, title, messages: storedMessages, updatedAt: Date.now() } : item)
        : [...current, { id: activeSessionId, title, messages: storedMessages, updatedAt: Date.now() }];
      localStorage.setItem("neftis-ai-sessions-v1", JSON.stringify(next.slice(-30)));
      return next.slice(-30);
    });
  }, [messages, activeSessionId, sessionReady]);

  function startNewSession() {
    const next: ChatSession = { id: crypto.randomUUID(), title: "Percakapan baru", updatedAt: Date.now(), messages: [] };
    setSessions((current) => { const updated = [...current, next].slice(-30); localStorage.setItem("neftis-ai-sessions-v1", JSON.stringify(updated)); return updated; });
    setActiveSessionId(next.id); setMessages([]); setLastUsage(null); setLastUsageSource(null); setError(""); setNotice("");
  }

  function switchSession(id: string) {
    const selected = sessions.find((item) => item.id === id);
    if (!selected) return;
    setActiveSessionId(id); setMessages(selected.messages); setLastUsage(null); setLastUsageSource(null); setError(""); setNotice("");
  }

  const activeConnection = useMemo(
    () => connections.find((item) => item.id === activeConnectionId) ?? connections[0] ?? null,
    [connections, activeConnectionId],
  );

  function updateConnection(id: string, patch: Partial<Connection>) {
    setConnections((items) => items.map((item) => item.id === id ? { ...item, ...patch } : item));
  }

  async function connect(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!apiKey.trim() || connecting || connections.length >= 8) return;
    setConnecting(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/ai/connect", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          apiKey: apiKey.trim(),
          ...(baseUrl.trim() ? { provider: "custom-openai" } : {}),
          ...(baseUrl.trim() ? {
            baseUrl: baseUrl.trim(),
            displayName: new URL(baseUrl.trim()).hostname,
            ...(showAdvanced ? { protocol: customProtocol, authMode: customAuthMode } : {}),
          } : {}),
          ...(userAgent.trim() ? { userAgent: userAgent.trim() } : {}),
          ...(customHeaderName.trim() && customHeaderValue.trim() ? { customHeaderName: customHeaderName.trim(), customHeaderValue: customHeaderValue.trim() } : {}),
        }),
      });
      const result = await response.json();
      if (result.needsBaseUrl) {
        setNeedsBaseUrl(true);
        setError(result.message ?? "Token belum dikenali. Masukkan Base URL untuk pemeriksaan lanjutan.");
        return;
      }
      if (!response.ok) throw new Error(result.error ?? "Provider tidak dapat dihubungkan.");
      const entry: Connection = {
        id: crypto.randomUUID(), provider: result.provider, apiKey: apiKey.trim(),
        baseUrl: result.provider.baseUrl ?? "", models: result.models ?? [],
        modelId: result.models?.[0]?.id ?? "", reasoning: "", healthy: true,
        protocol: result.provider.kind ?? "openai",
        authMode: result.provider.id === "custom-openai" ? (result.provider.keyHeader === "google" ? "google-key" : result.provider.keyHeader) : undefined,
        userAgent: userAgent.trim(), customHeaderName: customHeaderName.trim(), customHeaderValue: customHeaderValue.trim(),
      };
      setConnections((items) => [...items, entry]);
      setActiveConnectionId(entry.id);
      setApiKey(""); setBaseUrl(""); setNeedsBaseUrl(false); setUserAgent(""); setCustomHeaderName(""); setCustomHeaderValue("");
      setCustomProtocol("openai"); setCustomAuthMode("bearer"); setShowAdvanced(false);
      setNotice(entry.models.length
        ? `${entry.provider.name} terhubung · ${entry.models.length} model ditemukan.`
        : `${entry.provider.name} merespons. Masukkan ID model secara manual untuk mulai chat.`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Koneksi provider gagal.");
    } finally { setConnecting(false); }
  }

  function removeConnection(id: string) {
    setConnections((items) => {
      const next = items.filter((item) => item.id !== id);
      if (activeConnectionId === id) setActiveConnectionId(next[0]?.id ?? "");
      return next;
    });
  }

  function moveConnection(id: string, direction: -1 | 1) {
    setConnections((items) => {
      const index = items.findIndex((item) => item.id === id);
      const target = index + direction;
      if (index < 0 || target < 0 || target >= items.length) return items;
      const next = [...items];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  async function handleFiles(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (!files.length) return;
    setUploading(true); setError(""); setUploadProgress({ done: 0, total: files.length, name: files[0]?.name ?? "" });
    const added: Attachment[] = [];
    try {
      for (const [fileIndex, file] of files.entries()) {
        setUploadProgress({ done: fileIndex, total: files.length, name: file.name });
        if (file.size > 12 * 1024 * 1024) throw new Error(file.name + " terlalu besar. Batas tiap file 12 MB.");
        const ext = file.name.split(".").pop()?.toLowerCase() || "";
        if (file.type.startsWith("image/")) {
          const bitmap = await createImageBitmap(file);
          const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
          const canvas = document.createElement("canvas"); canvas.width = Math.max(1, Math.round(bitmap.width * scale)); canvas.height = Math.max(1, Math.round(bitmap.height * scale));
          const context = canvas.getContext("2d"); if (!context) throw new Error("Gambar tidak dapat diproses.");
          context.drawImage(bitmap, 0, 0, canvas.width, canvas.height); bitmap.close();
          const data = canvas.toDataURL("image/jpeg", 0.78);
          added.push({ kind: "image", name: file.name, mimeType: "image/jpeg", data });
        } else if (file.type.startsWith("video/") || ["mp4","webm","mov","m4v"].includes(ext)) {
          const url = URL.createObjectURL(file);
          try {
            const video = document.createElement("video"); video.preload = "metadata"; video.muted = true; video.src = url;
            await new Promise<void>((resolve, reject) => { video.onloadedmetadata = () => resolve(); video.onerror = () => reject(new Error("Video tidak dapat dibaca.")); });
            await new Promise<void>((resolve) => { if (video.readyState >= 2) resolve(); else video.onloadeddata = () => resolve(); });
            const duration = Number.isFinite(video.duration) ? video.duration : 0;
            for (const time of [...new Set([0, Math.max(0, duration * 0.5), Math.max(0, duration - 0.2)])]) {
              await new Promise<void>((resolve, reject) => { video.onerror = () => reject(new Error("Gagal mengambil cuplikan video.")); if (Math.abs(video.currentTime - time) < 0.02 && video.readyState >= 2) resolve(); else { video.onseeked = () => resolve(); video.currentTime = time; } });
              const scale = Math.min(1, 960 / Math.max(video.videoWidth, video.videoHeight));
              const canvas = document.createElement("canvas"); canvas.width = Math.max(1, Math.round(video.videoWidth * scale)); canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
              const context = canvas.getContext("2d"); if (!context) continue;
              context.drawImage(video, 0, 0, canvas.width, canvas.height);
              added.push({ kind: "video-frame", name: file.name + " · " + Math.round(time) + "s", mimeType: "image/jpeg", data: canvas.toDataURL("image/jpeg", 0.72) });
            }
          } finally { URL.revokeObjectURL(url); }
        } else if (file.type === "application/pdf" || ext === "pdf") {
          if (file.size > 2 * 1024 * 1024) throw new Error("PDF dibatasi 2 MB per file agar dapat dikirim dengan stabil.");
          const data = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader(); reader.onload = () => resolve(String(reader.result)); reader.onerror = () => reject(new Error("Gagal membaca PDF."));
            reader.readAsDataURL(file);
          });
          added.push({ kind: "document", name: file.name, mimeType: "application/pdf", data });
        } else if (["txt","md","json","csv","xml","html","htm","css","js","jsx","ts","tsx","py","java","c","cpp","h","go","rs","php","sql","sh","yaml","yml","toml","ini","log"].includes(ext) || file.type.startsWith("text/")) {
          const text = await file.text();
          if (text.length > 160000) throw new Error(file.name + " terlalu panjang untuk satu pesan.");
          added.push({ kind: "document", name: file.name, mimeType: "text/plain", text });
        } else {
          throw new Error("Format " + file.name + " belum didukung. Coba gambar, PDF, video, atau file teks/kode.");
        }
      }
      const combined = [...attachments, ...added];
      if (combined.length > 8) throw new Error("Maksimal 8 lampiran per pesan.");
      const encodedSize = combined.reduce((sum, item) => sum + (item.data?.length ?? 0), 0);
      if (encodedSize > 4_000_000) throw new Error("Ukuran lampiran gabungan terlalu besar. Kurangi jumlah file atau kompres terlebih dahulu.");
      setAttachments(combined);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "File gagal diproses.");
    } finally { setUploading(false); setUploadProgress({ done: 0, total: 0, name: "" }); }
  }

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!connections.length || !activeConnection?.modelId || (!draft.trim() && !attachments.length) || sending || uploading) return;
    const nextMessages = [...messages, { role: "user" as const, content: draft.trim(), ...(attachments.length ? { attachments } : {}) }];
    setMessages(nextMessages); setDraft(""); setAttachments([]); setSending(true); setError(""); setNotice("");
    const ordered = connections.filter((item) => item.modelId).map((item) => ({
      id: item.id, provider: item.provider.id, apiKey: item.apiKey, baseUrl: item.baseUrl,
      protocol: item.protocol, ...(item.authMode ? { authMode: item.authMode } : {}),
      ...(item.userAgent ? { userAgent: item.userAgent } : {}),
      ...(item.customHeaderName && item.customHeaderValue ? { customHeaderName: item.customHeaderName, customHeaderValue: item.customHeaderValue } : {}),
      model: item.modelId, ...(item.reasoning ? { reasoning: item.reasoning } : {}),
    }));
    try {
      if (composerMode === "image") {
        const response = await fetch("/api/ai/images", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ prompt: draft.trim(), connection: ordered.find((item) => item.id === activeConnection.id), size: "1024x1024" }),
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error ?? "Gambar tidak dapat dibuat.");
        if (typeof result.imageUrl !== "string") throw new Error("Gateway tidak mengembalikan gambar.");
        setMessages([...nextMessages, { role: "assistant", content: "Gambar berhasil dibuat.", imageUrl: result.imageUrl, connection: { name: activeConnection.provider.name, model: activeConnection.modelId } }]);
        return;
      }
      const response = await fetch("/api/ai/chat", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ connections: ordered, messages: nextMessages }),
      });
      const result = await response.json();
      if (!response.ok) {
        const detail = Array.isArray(result.attempts) && result.attempts.length ? " (" + result.attempts.join(" · ") + ")" : "";
        throw new Error((result.error ?? "Permintaan AI gagal.") + detail);
      }
      const usedConnection = connections.find((item) => item.id === result.connectionId) ?? activeConnection;
      setMessages([...nextMessages, { role: "assistant", content: result.content, ...(usedConnection ? { connection: { name: usedConnection.provider.name, model: usedConnection.modelId } } : {}) }]);
      setLastUsage(result.usage ?? null);
      setLastUsageSource(result.usageSource === "estimated" ? "estimated" : "reported");
      if (result.usageRecorded === false && result.usageWarning) setNotice(result.usageWarning);
      if (result.connectionId) {
        setActiveConnectionId(result.connectionId);
        setConnections((items) => items.map((item) => ({ ...item, healthy: item.id === result.connectionId ? true : item.healthy })));
      }
      if (result.failover) setNotice(`Koneksi utama gagal. Neftis otomatis beralih setelah ${result.failedBeforeSuccess} percobaan.`);
    } catch (cause) {
      setMessages(messages);
      setError(cause instanceof Error ? cause.message : "Permintaan AI gagal.");
    } finally { setSending(false); }
  }

  function disconnectAll() {
    setConnections([]); setActiveConnectionId(""); setMessages([]); setLastUsage(null); setLastUsageSource(null); setRememberConnections(false); void clearAIConnections();
    setError(""); setNotice("Semua token koneksi telah dilepas dari memori halaman.");
  }


  return (
    <section className="ai-product-workspace ai-gateway-v2" data-ai-view={activeView}>
      <nav className="ai-app-nav" aria-label="Navigasi Neftis AI">
        <a className="ai-app-brand" href="/" aria-label="Kembali ke beranda Neftis"><span className="ai-brand-symbol">N</span><span>neftis<small>AI STUDIO</small></span></a>
        <div className="ai-app-nav-links">
          <button type="button" className={activeView === "chat" ? "active" : ""} onClick={() => setActiveView("chat")}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v9a2.5 2.5 0 0 1-2.5 2.5H9l-5 4v-15.5Z"/></svg>Chat</button>
          <button type="button" className={activeView === "history" ? "active" : ""} onClick={() => setActiveView("history")}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12a9 9 0 1 0 2.6-6.4L3 8m0-5v5h5M12 7v5l3 2"/></svg>Riwayat</button>
          <button type="button" className={activeView === "connections" ? "active" : ""} onClick={() => setActiveView("connections")}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 7h8m-8 10h8M7 4H5a2 2 0 0 0-2 2v2m14-4h2a2 2 0 0 1 2 2v2M7 20H5a2 2 0 0 1-2-2v-2m14 4h2a2 2 0 0 0 2-2v-2M9 12h6"/></svg>Koneksi</button>
          <button type="button" className={activeView === "usage" ? "active" : ""} onClick={() => setActiveView("usage")}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 19V5m0 14h17M8 15l3-4 3 2 5-7"/></svg>Penggunaan</button>
           <button type="button" className={activeView === "studio" ? "active" : ""} onClick={() => setActiveView("studio")}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3h10l4 4v14H5zM14 3v5h5M8 13h8M8 17h8"/></svg>Dokumen</button>
        </div>
        <div className="ai-app-nav-meta"><span className={activeConnection ? "is-connected" : ""}></span>{activeConnection ? activeConnection.provider.name : "Belum ada koneksi"}</div>
      </nav>
      <div className="ai-gateway-layout">
        {activeView === "connections" && <aside className="ai-gateway-rail">
          <div className="ai-rail-heading"><span className="ai-eyebrow">KONEKSI</span><strong>Layanan tersambung</strong><p>Atur koneksi utama dan cadanganmu di sini.</p></div>
          <div className="ai-connection-list">
            {connections.length === 0 ? <div className="ai-connection-empty"><span>＋</span><strong>Belum ada koneksi</strong><small>Tambahkan token pertama untuk mulai.</small></div> : connections.map((item, index) => (
              <article className={`ai-connection-item ${activeConnection?.id === item.id ? "is-active" : ""}`} key={item.id}>
                <button type="button" className="ai-connection-select" onClick={() => setActiveConnectionId(item.id)}>
                  <span className="ai-connection-index">{String(index + 1).padStart(2, "0")}</span>
                  <span className="ai-connection-meta"><strong>{item.provider.name}</strong><small>{item.modelId || "Pilih model"}</small></span>
                  <span className="ai-connection-health" aria-label="Connected" />
                </button>
                <div className="ai-connection-actions">
                  <button type="button" onClick={() => moveConnection(item.id, -1)} disabled={index === 0} aria-label="Naikkan prioritas">↑</button>
                  <button type="button" onClick={() => moveConnection(item.id, 1)} disabled={index === connections.length - 1} aria-label="Turunkan prioritas">↓</button>
                  <button type="button" onClick={() => removeConnection(item.id)} aria-label="Hapus koneksi">×</button>
                </div>
              </article>
            ))}
          </div>
          <div className="ai-fallback-note"><span>↳</span><p><strong>Auto fallback aktif</strong>Jika provider kehabisan kuota, menolak token, atau mengalami gangguan, Neftis mencoba koneksi berikutnya.</p></div>
          {connections.length > 0 && <button type="button" className="ai-disconnect-all" onClick={disconnectAll}>Lepas semua koneksi</button>}
        </aside>}

        <div className="ai-gateway-main">
          {activeView === "connections" && <>
          <div className="ai-gateway-heading">
            <div><span className="ai-eyebrow">NEFTIS AI</span><h2>Ruang AI</h2><p>Sambungkan API pilihanmu. Model yang tersedia akan muncul otomatis.</p></div>
            <div className="ai-gateway-count"><strong>{connections.length}<small>/ 8</small></strong><span>KONEKSI AKTIF</span></div>
          </div>

          <form className="ai-connect-form ai-add-connection" onSubmit={connect}>
            <div className="ai-form-title"><span>KONEKSI BARU</span><strong>Tempel token. Neftis yang mencari tahu.</strong></div>
<div className="ai-form-grid">
  <label className="ai-field ai-field-wide"><span>API KEY</span><input type="password" autoComplete="off" value={apiKey} onChange={(event) => { setApiKey(event.target.value); setError(""); setNeedsBaseUrl(false); }} placeholder="Tempel API key di sini" /></label>
  <label className="ai-field ai-field-wide"><span>BASE URL</span><input type="url" value={baseUrl} onChange={(event) => setBaseUrl(event.target.value)} placeholder="https://api.example.com/v1" /><small>Opsional jika token dikenali otomatis. Jika belum, isi alamat API dari penyedia token atau gateway.</small>{needsBaseUrl && <small className="ai-detection-hint">Token belum dikenali. Base URL dibutuhkan untuk pemeriksaan lebih dalam.</small>}</label>
  <button type="button" className="ai-advanced-toggle" aria-expanded={showAdvanced} onClick={() => setShowAdvanced((value) => !value)}>{showAdvanced ? "Sembunyikan pengaturan tambahan" : "Pengaturan tambahan"} <span>{showAdvanced ? "−" : "+"}</span></button>
  {showAdvanced && <>
    <div className="ai-field"><span>FORMAT API</span><NeftisSelect ariaLabel="Format API" value={customProtocol} onChange={(value) => setCustomProtocol(value as "openai" | "anthropic" | "google")} options={[{value:"openai",label:"OpenAI-compatible"},{value:"anthropic",label:"Anthropic Messages"},{value:"google",label:"Gemini generateContent"}]} /></div>
    <div className="ai-field"><span>HEADER API KEY</span><NeftisSelect ariaLabel="Header API key" value={customAuthMode} onChange={(value) => setCustomAuthMode(value as "bearer" | "x-api-key" | "google-key" | "none")} options={[{value:"bearer",label:"Authorization: Bearer"},{value:"x-api-key",label:"x-api-key"},{value:"google-key",label:"x-goog-api-key"},{value:"none",label:"Tanpa header"}]} /></div>
    <label className="ai-field ai-field-wide"><span>USER AGENT (OPSIONAL)</span><input value={userAgent} onChange={(event) => setUserAgent(event.target.value)} placeholder="Contoh: Neftis-Mobile/1.0" /></label>
    <label className="ai-field"><span>HEADER TAMBAHAN</span><input value={customHeaderName} onChange={(event) => setCustomHeaderName(event.target.value)} placeholder="x-client-name" /></label>
    <label className="ai-field"><span>NILAI HEADER</span><input value={customHeaderValue} onChange={(event) => setCustomHeaderValue(event.target.value)} placeholder="Neftis" /></label>
  </>}
</div>
            {error && <p className="ai-inline-error" role="alert">{error}</p>}
            {notice && <p className="ai-inline-notice" role="status">{notice}</p>}
            <div className="ai-connect-actions"><button className="ai-connect-button" type="submit" disabled={connecting || apiKey.trim().length < 8 || connections.length >= 8}>{connecting ? "Memeriksa token…" : "Periksa & hubungkan"} <span>↗</span></button><span>Neftis mencoba mengenali layanan dan daftar modelnya.</span></div><label className="ai-remember-token"><input type="checkbox" checked={rememberConnections} onChange={(event) => { setRememberConnections(event.target.checked); if (!event.target.checked) void clearAIConnections(); }} /><span><strong>Ingat token di perangkat ini</strong><small>Disimpan terenkripsi di browser ini. Jangan aktifkan di perangkat bersama.</small></span></label>
          </form>

          {activeConnection ? (
            <div className="ai-selected-provider">
              <div className="ai-selected-heading"><div><span className="ai-eyebrow">MODEL</span><h3>Pilih model</h3><p>Pilihan diambil dari daftar model API yang kamu sambungkan.</p></div><span className="ai-model-total">{connections.reduce((sum, item) => sum + item.models.length, 0)} MODEL DITEMUKAN</span></div>
              <div className="ai-provider-model-grid">
                {connections.map((item, index) => {
                  const selected = item.models.find((model) => model.id === item.modelId);
                  return <article className={`ai-provider-model-card ${activeConnection.id === item.id ? "is-selected" : ""}`} key={item.id}>
                    <div className="ai-provider-model-top"><span>PRIORITAS {String(index + 1).padStart(2, "0")}</span><strong>{item.provider.name}</strong></div>
                    {item.models.length ? (
                      <div className="ai-field"><span>MODEL</span><NeftisSelect ariaLabel={"Model " + item.provider.name} value={item.modelId} onChange={(value) => updateConnection(item.id, { modelId: value, reasoning: "" })} options={item.models.map((model) => ({value:model.id,label:model.name}))} /></div>
                    ) : (
                      <label className="ai-field"><span>ID MODEL MANUAL</span><input value={item.modelId} onChange={(event) => updateConnection(item.id, { modelId: event.target.value.trim(), reasoning: "" })} placeholder="Contoh: gpt-4o-mini atau gemini-2.5-flash" /></label>
                    )}
                    {selected?.reasoningEfforts.length ? <div className="ai-field"><span>TINGKAT PENALARAN</span><NeftisSelect ariaLabel="Tingkat penalaran" value={item.reasoning || selected.defaultReasoning || selected.reasoningEfforts[0]} onChange={(value) => updateConnection(item.id, { reasoning: value })} options={selected.reasoningEfforts.map((effort) => ({value:effort,label:effort}))} /></div> : <p className="ai-reasoning-note">Tingkat penalaran mengikuti kemampuan model/provider.</p>}
                    <button type="button" className="ai-use-connection" onClick={() => setActiveConnectionId(item.id)}>{activeConnection.id === item.id ? "Koneksi aktif" : "Pilih koneksi"} <span>↗</span></button>
                  </article>;
                })}
              </div>
            </div>
          ) : <div className="ai-first-run"><span className="ai-first-run-icon">✳</span><div><strong>Mulai dengan satu token.</strong><p>Setelah koneksi pertama berhasil, kamu bisa menambahkan provider lain sebagai cadangan.</p></div></div>}
          </>}

          {activeView === "chat" && <div className="ai-chat-panel ai-chat-panel-v2">
            <div className="ai-chat-heading"><div className="ai-chat-title-row"><NeftisMascot pose="work" className="ai-chat-mascot" /><div><span className="ai-eyebrow">CHAT</span><h3>Percakapan</h3></div></div><div className="ai-session-tools"><NeftisSelect ariaLabel="Pilih percakapan" value={activeSessionId} onChange={switchSession} options={sessions.map((session) => ({value:session.id,label:session.title}))} /><button type="button" onClick={startNewSession}>＋ Percakapan baru</button><span>{activeConnection ? activeConnection.provider.name + " · " + activeConnection.modelId : "Belum terhubung"}</span></div></div>
            <div className="ai-chat-history" aria-live="polite">
              {messages.length === 0 ? <div className="ai-chat-empty"><div className="ai-empty-glyph">✳</div><strong>{connections.length ? "Mulai dari sebuah ide." : "Sambungkan model terlebih dahulu."}</strong><p>{connections.length ? "Pesan akan dikirim melalui koneksi prioritas. Fallback berjalan otomatis bila diperlukan." : "Tambahkan API key di ruang Koneksi. Neftis akan memeriksa akses dan model yang tersedia."}</p>{!connections.length && <button type="button" className="ai-first-connect" onClick={() => setActiveView("connections")}>Hubungkan AI <span>↗</span></button>}</div> : messages.map((message, index) => <article className={message.role === "user" ? "ai-message user" : "ai-message assistant"} key={message.role + "-" + index}><span>{message.role === "user" ? "KAMU" : "NEFTIS AI"}</span><RichMessage content={message.content} />{message.imageUrl && <figure className="ai-generated-image"><img src={message.imageUrl} alt="Gambar hasil generasi AI" /><figcaption><a href={message.imageUrl} target="_blank" rel="noreferrer">Buka gambar ↗</a></figcaption></figure>}{message.connection && <small className="ai-message-connection">{message.connection.name} · {message.connection.model}</small>}{message.role === "assistant" && !message.imageUrl && <button type="button" className="ai-message-to-document" onClick={() => { setDocumentTitle(message.content.split("\n")[0].replace(/^#+\s*/, "").slice(0, 100) || "Dokumen baru"); setDocumentContent(message.content); setActiveView("studio"); }}>Buka di ruang dokumen ↗</button>}{message.attachments?.length ? <div className="ai-message-attachments">{message.attachments.map((file, fileIndex) => file.data && file.mimeType.startsWith("image/") ? <img key={fileIndex} src={file.data} alt={file.name} /> : <span key={fileIndex}>▤ {file.name}</span>)}</div> : null}</article>)}
              {sending && <div className="ai-message assistant"><span>NEFTIS AI</span><p className="ai-thinking"><NeftisMascot pose="think" className="ai-thinking-mascot" /><span className="thinking-dots"><i /><i /><i /></span> Neftis sedang menyusun jawaban…</p></div>}
            </div>
            <form className="ai-chat-input" onSubmit={send}>
              {attachments.length > 0 && <div className="ai-composer-attachments" aria-label="Lampiran siap dikirim">
                {attachments.map((file, index) => {
                  const extension = file.name.split(".").pop()?.split(" · ")[0]?.toUpperCase() || (file.kind === "image" ? "IMG" : file.kind === "video-frame" ? "VIDEO" : "FILE");
                  return <article className={`ai-pending-file ai-pending-${file.kind}`} key={index}>
                    {file.kind === "image" && file.data ? <img src={file.data} alt={file.name} /> :
                      file.kind === "video-frame" && file.data ? <div className="ai-pending-video"><img src={file.data} alt="" /><span>VIDEO</span></div> :
                      <div className="ai-pending-document"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 2.75h8l4.5 4.5v14H6z"/><path d="M14 2.75v5h4.5M9 13h6M9 16h6"/></svg><b>{extension}</b></div>}
                    <div className="ai-pending-file-meta"><strong>{file.name.replace(/ · \d+s$/, "")}</strong><small>{file.kind === "video-frame" ? "Cuplikan video" : file.kind === "image" ? "Gambar" : extension + " · Dokumen"}</small></div>
                    <button type="button" aria-label={`Hapus ${file.name}`} onClick={() => setAttachments((current) => current.filter((_, itemIndex) => itemIndex !== index))}>×</button>
                  </article>;
                })}
              </div>}
              {uploading && <div className="ai-upload-progress" role="status"><span className="ai-upload-spinner" /><span>Menyiapkan {uploadProgress.name || "lampiran"} · {uploadProgress.done + 1}/{uploadProgress.total}</span><span className="ai-upload-track"><i style={{ width: `${uploadProgress.total ? (uploadProgress.done / uploadProgress.total) * 100 : 0}%` }} /></span></div>}
              <div className="ai-composer-row">
                <div className="ai-composer-tools">
                  <button type="button" className="ai-mode-button" aria-pressed={composerMode === "image"} onClick={() => { setComposerMode((mode) => mode === "chat" ? "image" : "chat"); setAttachments([]); setError(""); }} title="Ganti mode chat atau pembuatan gambar">
                    <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9" r="1.5"/><path d="m21 15-5-5L5 20"/></svg>
                    {composerMode === "image" ? "Mode gambar" : "Buat gambar"}
                  </button>
                  <label className="ai-attach-button" title="Lampirkan foto, video, dokumen, atau kode" aria-label="Lampirkan file">
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>
                    <input type="file" multiple accept="image/*,video/*,.pdf,.txt,.md,.json,.csv,.xml,.html,.css,.js,.jsx,.ts,.tsx,.py,.java,.c,.cpp,.h,.go,.rs,.php,.sql,.sh,.yaml,.yml,.toml,.ini,.log" onChange={handleFiles} disabled={uploading} />
                  </label>
                  <label className="ai-camera-button" title="Ambil foto dengan kamera" aria-label="Buka kamera">
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h3l1.5-2h7L17 7h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1Z"/><circle cx="12" cy="13" r="3.5"/></svg>
                    <input type="file" accept="image/*" capture="environment" onChange={handleFiles} disabled={uploading} />
                  </label>
                </div>
                <div className="ai-composer-field">
                  <textarea value={draft} onChange={(event) => setDraft(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); event.currentTarget.form?.requestSubmit(); } }} rows={2} placeholder={connections.length ? (composerMode === "image" ? "Deskripsikan gambar yang ingin dibuat…" : "Tulis pesan untuk Neftis…") : "Hubungkan token terlebih dahulu…"} aria-label={composerMode === "image" ? "Deskripsi gambar" : "Pesan untuk AI"} disabled={!connections.length} />
                  {uploading && <small className="ai-upload-hint">Menyiapkan lampiran…</small>}
                </div>
                <button className="ai-send-button" type="submit" disabled={sending || uploading || (!draft.trim() && !attachments.length) || !connections.length} aria-label="Kirim pesan">
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3 3 3 9-3 9 19-9L3 3Z"/><path d="M6 12h16"/></svg>
                </button>
              </div>
            </form>
            {error && !connecting && <p className="ai-inline-error" role="alert">{error}</p>}
            {lastUsage && <div className="ai-usage-line">Token permintaan terakhir ({lastUsageSource === "estimated" ? "estimasi teks" : "laporan provider"}): {lastUsage.input.toLocaleString("id-ID")} masuk · {lastUsage.output.toLocaleString("id-ID")} keluar</div>}
          </div>}
          {activeView === "studio" && <DocumentStudio initialTitle={documentTitle} initialContent={documentContent} onBack={() => setActiveView("chat")} />}
          {activeView === "history" && <section className="ai-history-view">
            <div className="ai-view-heading"><span className="ai-eyebrow">ARSIP PRIBADI</span><h2>Riwayat percakapan</h2><p>{sessions.length} percakapan tersimpan di perangkat ini.</p></div>
            <div className="ai-history-list">{sessions.slice().sort((a,b) => b.updatedAt-a.updatedAt).map((session) => <button type="button" className={session.id === activeSessionId ? "active" : ""} key={session.id} onClick={() => { switchSession(session.id); setActiveView("chat"); }}><span className="ai-history-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v9a2.5 2.5 0 0 1-2.5 2.5H9l-5 4v-15.5Z"/></svg></span><span><strong>{session.title}</strong><small>{session.messages.length} pesan · {new Date(session.updatedAt).toLocaleString("id-ID")}</small></span><b>↗</b></button>)}</div>
            <button type="button" className="ai-new-session" onClick={() => { startNewSession(); setActiveView("chat"); }}>＋ Percakapan baru</button>
          </section>}
          {activeView === "usage" && <section className="ai-usage-view">
            <div className="ai-usage-heading-row">
              <div className="ai-view-heading"><span className="ai-eyebrow">STATISTIK AI / LIFETIME</span><h2>Penggunaan token</h2><p>Akumulasi akun tidak direset saat halaman dimuat ulang.</p></div>
              <div className="ai-usage-range"><span>PERIODE GRAFIK</span><NeftisSelect ariaLabel="Periode statistik" value={usageRange} onChange={setUsageRange} options={[{value:"1d",label:"24 jam"},{value:"7d",label:"7 hari"},{value:"14d",label:"14 hari"},{value:"30d",label:"30 hari"},{value:"1y",label:"1 tahun"}]} /></div>
            </div>
            <div className="ai-usage-cards">
              <article><span>TOTAL SEPANJANG WAKTU</span><strong>{usageAnalytics ? (usageAnalytics.lifetime.inputTokens + usageAnalytics.lifetime.outputTokens).toLocaleString("id-ID") : "—"}</strong><small>Token kumulatif</small></article>
              <article><span>TOKEN MASUK</span><strong>{usageAnalytics ? usageAnalytics.lifetime.inputTokens.toLocaleString("id-ID") : "—"}</strong><small>Input tersimpan</small></article>
              <article><span>TOKEN KELUAR</span><strong>{usageAnalytics ? usageAnalytics.lifetime.outputTokens.toLocaleString("id-ID") : "—"}</strong><small>Output tersimpan</small></article>
              <article><span>PERMINTAAN AI</span><strong>{usageAnalytics ? usageAnalytics.lifetime.requests.toLocaleString("id-ID") : "—"}</strong><small>Permintaan berhasil</small></article>
            </div>
            <div className="ai-usage-chart-panel">
              <div><strong>Aktivitas penggunaan</strong><span>{usageLoading ? "Memuat…" : usageAnalytics ? usageAnalytics.series.length + " titik data" : "Belum ada data"}</span></div>
              {usageAnalytics?.series.length ? (
                <svg viewBox="0 0 720 190" role="img" aria-label="Grafik pemakaian token pada periode terpilih">
                  { [35, 75, 115, 155].map((y) => <line key={y} x1="20" x2="700" y1={y} y2={y} stroke="currentColor" opacity=".12" strokeDasharray="3 7" />) }
                  <polyline points={usageAnalytics.series.map((point, index) => {
                    const total = point.inputTokens + point.outputTokens;
                    const x = usageAnalytics!.series.length === 1 ? 360 : 20 + index * (680 / (usageAnalytics!.series.length - 1));
                    const max = Math.max(1, ...usageAnalytics!.series.map((item) => item.inputTokens + item.outputTokens));
                    return `${x},${155 - (total / max) * 120}`;
                  }).join(" ")} fill="none" stroke="#c4d0ff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                  {usageAnalytics.series.map((point, index) => {
                    const total = point.inputTokens + point.outputTokens;
                    const max = Math.max(1, ...usageAnalytics!.series.map((item) => item.inputTokens + item.outputTokens));
                    const x = usageAnalytics!.series.length === 1 ? 360 : 20 + index * (680 / (usageAnalytics!.series.length - 1));
                    const y = 155 - (total / max) * 120;
                    return <circle key={point.bucket} cx={x} cy={y} r="4" fill="#e8edff"><title>{new Date(point.bucket).toLocaleString("id-ID")}: {total.toLocaleString("id-ID")} token</title></circle>;
                  })}
                </svg>
              ) : <p className="ai-usage-empty">{usageLoading ? "Mengambil data penggunaan…" : "Belum ada permintaan AI yang tercatat pada periode ini."}</p>}
            </div>
            {usageAnalytics?.lifetime.estimatedRequests ? <p className="ai-usage-footnote">{usageAnalytics.lifetime.estimatedRequests.toLocaleString("id-ID")} permintaan menggunakan estimasi token karena gateway tidak mengirim rincian penggunaan.</p> : null}
            <section className="ai-connector-usage" aria-labelledby="ai-connector-usage-title">
              <div className="ai-connector-usage-heading"><strong id="ai-connector-usage-title">Penggunaan per konektor</strong><span>{usageAnalytics?.byConnection.length ?? 0} konektor tercatat</span></div>
              {usageAnalytics?.byConnection.length ? <div className="ai-connector-usage-list">{usageAnalytics.byConnection.map((item) => {
                const total = item.inputTokens + item.outputTokens;
                const share = Math.round(total / Math.max(1, usageAnalytics.lifetime.inputTokens + usageAnalytics.lifetime.outputTokens) * 100);
                return <article className="ai-connector-usage-item" key={item.connectionId ?? `legacy-${item.provider}`}>
                  <div className="ai-connector-usage-main"><span className="ai-connector-usage-mark" aria-hidden="true">✦</span><div><strong>{item.connectionName}</strong><small>{item.connectionHost ? `${item.provider} · ${item.connectionHost}` : item.provider}</small></div><b>{total.toLocaleString("id-ID")} <small>token</small></b></div>
                  <div className="ai-connector-usage-track"><span style={{ width: `${share}%` }} /></div>
                  <div className="ai-connector-usage-meta"><span>Masuk {item.inputTokens.toLocaleString("id-ID")} · Keluar {item.outputTokens.toLocaleString("id-ID")}</span><span>{item.requests.toLocaleString("id-ID")} permintaan</span></div>
                </article>;
              })}</div> : <p className="ai-usage-empty">{usageLoading ? "Memuat data konektor…" : "Penggunaan per konektor akan muncul setelah permintaan AI berikutnya."}</p>}
            </section>
            <a className="ai-usage-dashboard-link" href="/dashboard">Buka dashboard akun <span>↗</span></a>
          </section>}
        </div>
      </div>
    </section>
  );
}
