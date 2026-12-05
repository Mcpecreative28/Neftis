"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Markdown from "./Markdown";
import { Dropdown, Switch, type Opt } from "./ui";
import { HeroArt, Icon, Logo, Spinner } from "./icons";
import { MAX_TOTAL, fromDoc, fromImage, fromVideo, type Att } from "./files";
import "./chat.css";
import "./extras.css";

type Level = "off" | "low" | "medium" | "high" | "max";
type Msg = { role: "user" | "assistant"; content: string; files?: Att[] };
type Chat = { id: string; title: string; messages: Msg[] };
type Skill = { id: string; name: string; text: string; on: boolean };
type View = "chat" | "memory" | "connectors" | "skills" | "plugins" | "settings";
type Phase = "idle" | "sending" | "streaming" | "done" | "error";

const PROVIDERS = {
  anthropic: { label: "Anthropic", model: "claude-sonnet-5-5" },
  gemini: { label: "Google Gemini", model: "gemini-2.5-flash" },
  openai: { label: "OpenAI", model: "gpt-4o-mini" },
  deepseek: { label: "DeepSeek", model: "deepseek-chat" },
  groq: { label: "Groq", model: "llama-3.3-70b-versatile" },
  openrouter: { label: "OpenRouter", model: "openai/gpt-4o-mini" },
  custom: { label: "Custom (OpenAI-compatible)", model: "" },
} as const;
type ProviderId = keyof typeof PROVIDERS;
type Cfg = { provider: ProviderId; model: string; key: string; baseUrl: string };
const DEFAULT_CFG: Cfg = { provider: "anthropic", model: PROVIDERS.anthropic.model, key: "", baseUrl: "" };
const PROVIDER_OPTS: Opt[] = (Object.keys(PROVIDERS) as ProviderId[]).map((p) => ({ value: p, label: PROVIDERS[p].label }));

const THINK: Opt[] = [
  { value: "off", label: "Thinking off", hint: "Fastest, no extra reasoning" },
  { value: "low", label: "Low", hint: "Brief reasoning" },
  { value: "medium", label: "Medium", hint: "Balanced" },
  { value: "high", label: "High", hint: "Thorough" },
  { value: "max", label: "Max", hint: "Deepest and slowest" },
];

const NAV: { id: View; label: string; icon: string }[] = [
  { id: "memory", label: "Memory", icon: "stack" },
  { id: "connectors", label: "Connectors", icon: "plug" },
  { id: "skills", label: "Skills", icon: "spark" },
  { id: "plugins", label: "Plugins", icon: "puzzle" },
  { id: "settings", label: "API and models", icon: "sliders" },
];

const IDEAS = [
  { icon: "code", title: "Debug my code", text: "Help me find and fix the bug in this code:\n\n" },
  { icon: "pen", title: "Write something", text: "Write a clear, friendly announcement about " },
  { icon: "search", title: "Explain a topic", text: "Explain this to me like I am new to it, with examples: " },
  { icon: "spark", title: "Brainstorm ideas", text: "Give me 10 creative ideas for " },
];

const SOON: Record<string, string> = {
  connectors: "Link external apps and data so the assistant can read from them and act on them.",
  plugins: "Extra tools such as web search, code execution, and image, video and document generation.",
};

const field = "w-full rounded-xl border border-[var(--line)] bg-[var(--panel2)] px-3.5 py-2.5 text-[var(--fg)] placeholder:text-[var(--mute)]/70 transition focus:border-[var(--acc)] focus:ring-4 focus:ring-[var(--acc)]/15";
const primary = "nf-grad inline-flex items-center gap-2 rounded-xl px-4 py-2.5 font-semibold text-[var(--accfg)]! shadow-lg shadow-[var(--acc)]/25 transition hover:brightness-110 active:scale-[.98] disabled:opacity-40";
const ghost = "inline-flex items-center gap-2 rounded-xl border border-[var(--line)] bg-[var(--panel2)] px-4 py-2.5 text-[var(--fg)]! transition hover:border-[var(--acc)]";

function read<T>(area: "local" | "session", key: string, fallback: T): T {
  try {
    const store = area === "local" ? window.localStorage : window.sessionStorage;
    const raw = store.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(area: "local" | "session", key: string, value: unknown) {
  try {
    const store = area === "local" ? window.localStorage : window.sessionStorage;
    store.setItem(key, JSON.stringify(value));
  } catch {
    /* storage unavailable */
  }
}

function Panel({ title, sub, children }: { title: string; sub: string; children: ReactNode }) {
  return (
    <div className="nf-rise mx-auto flex w-full max-w-xl flex-col gap-4 overflow-y-auto px-4 py-8">
      <div>
        <h2 className="nf-gradtext text-2xl font-semibold tracking-tight">{title}</h2>
        <p className="mt-1 text-sm text-[var(--mute)]">{sub}</p>
      </div>
      {children}
    </div>
  );
}

function Chip({ a, onRemove }: { a: Att; onRemove?: () => void }) {
  return (
    <div className="flex max-w-full items-center gap-2 rounded-xl border border-[var(--line)] bg-[var(--panel2)] p-1.5 pr-2.5">
      {a.kind === "image" && a.preview ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={a.preview} alt="" className="size-9 shrink-0 rounded-lg object-cover" />
      ) : (
        <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-[var(--acc)]/15 text-[var(--acc)]"><Icon name={a.kind === "image" ? "image" : "doc"} className="size-4" /></span>
      )}
      <span className="max-w-36 truncate text-xs">{a.name}</span>
      {onRemove && (
        <button type="button" aria-label={"Remove " + a.name} onClick={onRemove} className="text-[var(--mute)]! transition hover:text-[var(--fg)]!"><Icon name="x" className="size-4" /></button>
      )}
    </div>
  );
}

export default function ChatApp() {
  const [ready, setReady] = useState(false);
  const [view, setView] = useState<View>("chat");
  const [menu, setMenu] = useState(false);
  const [cfg, setCfg] = useState<Cfg>(DEFAULT_CFG);
  const [level, setLevel] = useState<Level>("off");
  const [memory, setMemory] = useState("");
  const [skills, setSkills] = useState<Skill[]>([]);
  const [draft, setDraft] = useState({ name: "", text: "" });
  const [chats, setChats] = useState<Chat[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [atts, setAtts] = useState<Att[]>([]);
  const [attErr, setAttErr] = useState("");
  const [reading, setReading] = useState(false);
  const [attachOpen, setAttachOpen] = useState(false);
  const [drag, setDrag] = useState(false);
  const [showKey, setShowKey] = useState(false);
  const [phase, setPhase] = useState<Phase>("idle");
  const [error, setError] = useState("");
  const endRef = useRef<HTMLDivElement>(null);
  const taRef = useRef<HTMLTextAreaElement>(null);
  const attachRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const imgRef = useRef<HTMLInputElement>(null);
  const vidRef = useRef<HTMLInputElement>(null);
  const docRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setCfg({ ...DEFAULT_CFG, ...read<Partial<Cfg>>("session", "nf-cfg", {}) });
      setLevel(read<Level>("local", "nf-think", "off"));
      setMemory(read("local", "nf-memory", ""));
      setSkills(read("local", "nf-skills", []));
      setChats(read("local", "nf-chats", []));
      setReady(true);
    }, 0);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => { if (ready) write("session", "nf-cfg", cfg); }, [cfg, ready]);
  useEffect(() => { if (ready) write("local", "nf-think", level); }, [level, ready]);
  useEffect(() => { if (ready) write("local", "nf-memory", memory); }, [memory, ready]);
  useEffect(() => { if (ready) write("local", "nf-skills", skills); }, [skills, ready]);
  useEffect(() => {
    if (!ready) return;
    // attachment data is never saved, only names, so storage stays small
    const slim = chats.slice(0, 50).map((c) => ({
      ...c,
      messages: c.messages.map((m) => (m.files ? { ...m, files: m.files.map(({ id, kind, name, mime, size }) => ({ id, kind, name, mime, size })) } : m)),
    }));
    write("local", "nf-chats", slim);
  }, [chats, ready]);

  const messages = chats.find((c) => c.id === activeId)?.messages ?? [];
  const busy = phase === "sending" || phase === "streaming";
  const label = PROVIDERS[cfg.provider].label;
  const last = messages[messages.length - 1];
  const connected = Boolean(cfg.key);

  useEffect(() => { endRef.current?.scrollIntoView({ block: "end", behavior: "smooth" }); }, [messages.length, last?.content.length, phase]);
  useEffect(() => {
    const el = taRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight, 200) + "px";
  }, [input]);
  useEffect(() => {
    if (!attachOpen) return;
    const onDown = (e: MouseEvent) => { if (!attachRef.current?.contains(e.target as Node)) setAttachOpen(false); };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [attachOpen]);

  const newChat = () => { setActiveId(null); setPhase("idle"); setView("chat"); setMenu(false); };
  const openView = (v: View) => { setView(v); setMenu(false); };
  const deleteChat = (id: string) => { setChats((cs) => cs.filter((c) => c.id !== id)); if (id === activeId) newChat(); };

  const addFiles = async (files: File[]) => {
    if (files.length === 0) return;
    setAttErr("");
    setReading(true);
    try {
      const out: Att[] = [];
      for (const f of files.slice(0, 8)) {
        if (f.type.startsWith("image/")) out.push(await fromImage(f));
        else if (f.type.startsWith("video/")) out.push(...(await fromVideo(f)));
        else out.push(await fromDoc(f));
      }
      const all = [...atts, ...out];
      if (all.reduce((n, a) => n + a.size, 0) > MAX_TOTAL) setAttErr("Attachments are over 3 MB in total. Remove some or use smaller files.");
      else setAtts(all);
    } catch (e) {
      setAttErr(e instanceof Error ? e.message : "Could not read that file");
    } finally {
      setReading(false);
    }
  };

  const send = async () => {
    const text = input.trim();
    if ((!text && atts.length === 0) || busy || reading) return;
    if (!cfg.key || (cfg.provider === "custom" && (!cfg.baseUrl || !cfg.model))) { setView("settings"); return; }
    const id = activeId ?? crypto.randomUUID();
    const prior = chats.find((c) => c.id === id)?.messages ?? [];
    const userMsg: Msg = { role: "user", content: text || "Please look at the attached file(s).", ...(atts.length ? { files: atts } : {}) };
    const next: Msg[] = [...prior, userMsg];
    const reply = (content: string): Msg => ({ role: "assistant", content });
    const system = [memory.trim(), ...skills.filter((s) => s.on).map((s) => "Skill \"" + s.name + "\":\n" + s.text)].filter(Boolean).join("\n\n");
    const payload = next.map((m, i) => {
      const names = (m.files ?? []).map((f) => f.name);
      if (i === next.length - 1) {
        return { role: m.role, content: m.content, files: (m.files ?? []).filter((f) => f.data).map(({ kind, name, mime, data }) => ({ kind, name, mime, data })) };
      }
      return { role: m.role, content: names.length ? m.content + "\n\n[attached earlier: " + names.join(", ") + "]" : m.content };
    });
    setChats((cs) =>
      cs.some((c) => c.id === id)
        ? cs.map((c) => (c.id === id ? { ...c, messages: next } : c))
        : [{ id, title: (text || "Attachment").slice(0, 40), messages: next }, ...cs],
    );
    setActiveId(id);
    setInput("");
    setAtts([]);
    setAttErr("");
    setView("chat");
    setError("");
    setPhase("sending");
    const ctl = new AbortController();
    abortRef.current = ctl;
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: ctl.signal,
        body: JSON.stringify({ provider: cfg.provider, model: cfg.model, apiKey: cfg.key, baseUrl: cfg.baseUrl, thinking: level, system, messages: payload }),
      });
      if (!res.ok || !res.body) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(data.error || "Request failed (" + res.status + ")");
      }
      setPhase("streaming");
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let acc = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        acc += dec.decode(value, { stream: true });
        const snapshot = acc;
        setChats((cs) => cs.map((c) => (c.id === id ? { ...c, messages: [...next, reply(snapshot)] } : c)));
      }
      if (!acc) throw new Error("The provider returned an empty reply");
      setPhase("done");
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") { setPhase("done"); return; }
      setError(e instanceof Error ? e.message : "Something went wrong");
      setPhase("error");
    }
  };

  const copy = (t: string) => { navigator.clipboard?.writeText(t)?.catch(() => {}); };
  const saveMd = (t: string) => {
    const url = URL.createObjectURL(new Blob([t], { type: "text/markdown" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "neftis-reply.md";
    a.click();
    URL.revokeObjectURL(url);
  };
  const addSkill = () => {
    const name = draft.name.trim();
    const text = draft.text.trim();
    if (!name || !text) return;
    setSkills((s) => [...s, { id: crypto.randomUUID(), name, text, on: true }]);
    setDraft({ name: "", text: "" });
  };

  const thinkLabel = level === "off" ? "Waiting for " + label : "Thinking \u00b7 " + level;
  const title = chats.find((c) => c.id === activeId)?.title ?? "New chat";

  return (
    <div className="nf">
      <div className="nf-aurora"><i /><i /><i /></div>

      <aside className={"nf-glass relative z-20 flex w-[280px] shrink-0 flex-col gap-3 border-r border-[var(--line)] p-3 max-md:absolute max-md:inset-y-0 max-md:left-0 max-md:w-[84vw] max-md:max-w-[320px] max-md:transition-transform max-md:duration-300 " + (menu ? "max-md:translate-x-0" : "max-md:-translate-x-full")}>
        <div className="flex items-center gap-2.5 px-2 pt-1">
          <Logo className="size-9" />
          <div className="leading-tight">
            <div className="nf-gradtext text-lg font-semibold tracking-tight">Neftis</div>
            <div className="text-[11px] uppercase tracking-[.18em] text-[var(--mute)]">AI workspace</div>
          </div>
        </div>

        <button onClick={newChat} className="nf-grad flex items-center justify-center gap-2 rounded-xl py-2.5 font-semibold text-[var(--accfg)]! shadow-lg shadow-[var(--acc)]/25 transition hover:brightness-110 active:scale-[.98]">
          <Icon name="plus" className="size-5" /> New chat
        </button>

        <nav className="flex flex-col gap-0.5">
          {NAV.map((n) => (
            <button key={n.id} onClick={() => openView(n.id)} className={"flex items-center gap-3 rounded-xl px-3 py-2 text-left text-sm transition " + (view === n.id ? "bg-[var(--panel2)] text-[var(--fg)]!" : "text-[var(--mute)]! hover:bg-[var(--panel2)]/70 hover:text-[var(--fg)]!")}>
              <Icon name={n.icon} className={"size-[18px] " + (view === n.id ? "text-[var(--acc)]" : "")} />
              {n.label}
            </button>
          ))}
        </nav>

        <div className="px-3 pt-2 text-[11px] uppercase tracking-[.16em] text-[var(--mute)]">Recent</div>
        <div className="-mx-1 flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto px-1">
          {chats.map((c, i) => (
            <div key={c.id} style={{ animationDelay: Math.min(i, 8) * 40 + "ms" }} className={"nf-rise group flex items-center rounded-xl transition " + (c.id === activeId && view === "chat" ? "bg-[var(--panel2)]" : "hover:bg-[var(--panel2)]/70")}>
              <button onClick={() => { setActiveId(c.id); setView("chat"); setPhase("idle"); setMenu(false); }} className="flex min-w-0 flex-1 items-center gap-2.5 px-3 py-2 text-left text-sm text-[var(--fg)]!">
                <Icon name="chat" className="size-4 shrink-0 text-[var(--mute)]" />
                <span className="truncate">{c.title}</span>
              </button>
              <button aria-label="Delete chat" data-tip="Delete" onClick={() => deleteChat(c.id)} className="mr-1.5 rounded-lg p-1.5 text-[var(--mute)]! opacity-0 transition hover:text-[var(--acc3)]! focus-visible:opacity-100 group-hover:opacity-100 max-md:opacity-100">
                <Icon name="trash" className="size-4" />
              </button>
            </div>
          ))}
          {ready && chats.length === 0 && <p className="px-3 text-sm text-[var(--mute)]">No chats yet</p>}
        </div>

        <button onClick={() => openView("settings")} className="flex items-center gap-3 rounded-xl border border-[var(--line)] bg-[var(--panel2)]/60 px-3 py-2.5 text-left text-[var(--fg)]! transition hover:border-[var(--acc)]">
          <span className="relative flex size-2.5">
            {connected && <span className="absolute inline-flex size-full animate-ping rounded-full bg-[var(--acc2)] opacity-60" />}
            <span className={"relative inline-flex size-2.5 rounded-full " + (connected ? "bg-[var(--acc2)]" : "bg-[var(--acc3)]")} />
          </span>
          <span className="min-w-0 text-xs leading-tight">
            <span className="block font-medium">{connected ? "Connected" : "Not connected"}</span>
            <span className="block truncate text-[var(--mute)]">{connected ? label : "Add an API key"}</span>
          </span>
        </button>
      </aside>
      {menu && <div className="absolute inset-0 z-10 bg-black/50 backdrop-blur-sm md:hidden" onClick={() => setMenu(false)} />}

      <main className="relative z-10 flex min-w-0 flex-1 flex-col">
        <header className="flex items-center gap-3 px-3 py-2.5 md:px-5">
          <button aria-label="Open menu" onClick={() => setMenu(true)} className="grid size-10 place-items-center rounded-xl border border-[var(--line)] bg-[var(--panel2)]/70 md:hidden"><Icon name="menu" /></button>
          <h1 className="min-w-0 flex-1 truncate text-sm font-medium text-[var(--mute)]">{view === "chat" ? title : NAV.find((n) => n.id === view)?.label}</h1>
          <button onClick={() => openView("settings")} className="flex max-w-[55%] items-center gap-2 rounded-full border border-[var(--line)] bg-[var(--panel2)]/70 px-3 py-1.5 text-xs text-[var(--mute)]! transition hover:border-[var(--acc)]">
            <Icon name="key" className="size-3.5 shrink-0 text-[var(--acc)]" />
            <span className="truncate">{connected ? label + " / " + (cfg.model || "no model") : "Connect API key"}</span>
          </button>
        </header>

        {view === "chat" && (
          <>
            <div className="flex-1 overflow-y-auto px-4 py-4">
              {messages.length === 0 ? (
                <div className="mx-auto flex max-w-2xl flex-col items-center gap-5 pt-[6vh] text-center">
                  <div className="nf-rise"><HeroArt /></div>
                  <div className="nf-rise" style={{ animationDelay: "80ms" }}>
                    <h2 className="nf-gradtext text-3xl font-semibold tracking-tight md:text-4xl">What shall we build today?</h2>
                    <p className="mt-2 text-[var(--mute)]">Chat, attach photos, videos and documents, and let the model think as hard as you need.</p>
                  </div>
                  {!connected && <button onClick={() => openView("settings")} className={primary + " nf-rise"} style={{ animationDelay: "140ms" }}><Icon name="key" className="size-4" /> Connect an API key to start</button>}
                  <div className="grid w-full grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {IDEAS.map((x, i) => (
                      <button key={x.title} onClick={() => { setInput(x.text); taRef.current?.focus(); }} style={{ animationDelay: 180 + i * 70 + "ms" }} className="nf-rise group flex items-center gap-3 rounded-2xl border border-[var(--line)] bg-[var(--panel)]/60 p-3.5 text-left text-[var(--fg)]! transition hover:-translate-y-0.5 hover:border-[var(--acc)] hover:shadow-lg hover:shadow-[var(--acc)]/10">
                        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[var(--acc)]/15 text-[var(--acc)] transition group-hover:scale-110"><Icon name={x.icon} /></span>
                        <span className="text-sm font-medium">{x.title}</span>
                      </button>
                    ))}
                  </div>
                  <div className="flex flex-wrap justify-center gap-2 text-xs text-[var(--mute)]">
                    {["image", "video"].map((k) => (
                      <span key={k} className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-[var(--line)] px-3 py-1.5"><Icon name={k} className="size-3.5" /> Generate {k} <em className="not-italic opacity-60">soon</em></span>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="mx-auto flex max-w-3xl flex-col gap-5">
                  {messages.map((m, i) => (
                    <div key={i} className={"nf-msg nf-rise " + m.role}>
                      {m.role === "user" ? (
                        <div className="ml-auto flex max-w-[88%] flex-col items-end gap-2">
                          {m.files && m.files.length > 0 && <div className="flex flex-wrap justify-end gap-1.5">{m.files.map((f) => <Chip key={f.id} a={f} />)}</div>}
                          <div className="rounded-2xl rounded-br-md border border-[var(--acc)]/30 bg-[var(--acc)]/12 px-4 py-2.5 whitespace-pre-wrap [overflow-wrap:anywhere]">{m.content}</div>
                        </div>
                      ) : (
                        <div className="flex gap-3">
                          <Logo className="mt-1 size-7 shrink-0" spin={false} />
                          <div className="nf-bubble min-w-0 flex-1">
                            <Markdown text={m.content} />
                            {!(busy && i === messages.length - 1) && (
                              <div className="nf-actions">
                                <button onClick={() => copy(m.content)} data-tip="Copy"><Icon name="copy" className="mr-1 inline size-3.5" />Copy</button>
                                <button onClick={() => saveMd(m.content)} data-tip="Download"><Icon name="download" className="mr-1 inline size-3.5" />Save .md</button>
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                  {phase !== "idle" && (
                    <div className="nf-rise flex items-center gap-2.5 pl-10 text-sm" aria-live="polite">
                      {phase === "sending" && (<><Spinner className="size-4 text-[var(--acc)]" /><span className="nf-shine">{thinkLabel}</span></>)}
                      {phase === "streaming" && (<span className="inline-flex items-center gap-1.5 text-[var(--mute)]"><span className="nf-dot" /><span className="nf-dot" /><span className="nf-dot" /><span className="ml-1">Writing</span></span>)}
                      {phase === "done" && <span className="inline-flex items-center gap-1.5 text-[var(--acc2)]"><Icon name="check" className="size-4" /> Done</span>}
                      {phase === "error" && <span className="inline-flex items-center gap-1.5 text-[var(--acc3)]"><Icon name="x" className="size-4" /> {error}</span>}
                    </div>
                  )}
                  <div ref={endRef} />
                </div>
              )}
            </div>

            <div className="nf-safe-b mx-auto w-full max-w-3xl px-3">
              <div
                onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
                onDragLeave={() => setDrag(false)}
                onDrop={(e) => { e.preventDefault(); setDrag(false); void addFiles(Array.from(e.dataTransfer.files)); }}
                className={"nf-glass rounded-3xl border p-3 shadow-2xl shadow-black/30 transition focus-within:border-[var(--acc)]/70 focus-within:ring-4 focus-within:ring-[var(--acc)]/15 " + (drag ? "border-[var(--acc)]" : "border-[var(--line)]")}
              >
                {(atts.length > 0 || reading || attErr) && (
                  <div className="nf-pop mb-2.5 flex flex-wrap items-center gap-2">
                    {atts.map((a) => <Chip key={a.id} a={a} onRemove={() => setAtts((cur) => cur.filter((x) => x.id !== a.id))} />)}
                    {reading && <span className="inline-flex items-center gap-2 text-xs text-[var(--mute)]"><Spinner /> Reading files</span>}
                    {attErr && <span className="text-xs text-[var(--acc3)]">{attErr}</span>}
                  </div>
                )}
                <textarea
                  ref={taRef} value={input} rows={1} placeholder="Message Neftis"
                  onChange={(e) => setInput(e.target.value)}
                  onPaste={(e) => { const f = Array.from(e.clipboardData.files); if (f.length) { e.preventDefault(); void addFiles(f); } }}
                  onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && window.matchMedia("(pointer: fine)").matches) { e.preventDefault(); void send(); } }}
                  className="block max-h-[200px] w-full resize-none bg-transparent px-2 py-1.5 text-[var(--fg)] placeholder:text-[var(--mute)]"
                />
                <div className="mt-2 flex items-center gap-2">
                  <div ref={attachRef} className="relative">
                    <button type="button" aria-label="Attach files" data-tip="Attach" onClick={() => setAttachOpen((o) => !o)} className="grid size-10 place-items-center rounded-xl border border-[var(--line)] bg-[var(--panel2)] text-[var(--fg)]! transition hover:border-[var(--acc)] hover:text-[var(--acc)]!"><Icon name="clip" /></button>
                    {attachOpen && (
                      <div className="nf-pop absolute bottom-full left-0 z-50 mb-2 w-52 rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-1.5 shadow-2xl shadow-black/40">
                        {[
                          { icon: "image", name: "Photo", sub: "JPG, PNG, WebP", ref: imgRef },
                          { icon: "video", name: "Video", sub: "Read as 6 frames", ref: vidRef },
                          { icon: "doc", name: "Document", sub: "PDF, TXT, MD, CSV, code", ref: docRef },
                        ].map((o) => (
                          <button key={o.name} type="button" onClick={() => { setAttachOpen(false); o.ref.current?.click(); }} className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-[var(--fg)]! transition hover:bg-[var(--panel2)]">
                            <span className="grid size-8 place-items-center rounded-lg bg-[var(--acc)]/15 text-[var(--acc)]"><Icon name={o.icon} className="size-4" /></span>
                            <span className="text-sm">{o.name}<span className="block text-[11px] text-[var(--mute)]">{o.sub}</span></span>
                          </button>
                        ))}
                      </div>
                    )}
                    <input ref={imgRef} type="file" accept="image/*" multiple onChange={(e) => { void addFiles(Array.from(e.target.files ?? [])); e.target.value = ""; }} />
                    <input ref={vidRef} type="file" accept="video/*" onChange={(e) => { void addFiles(Array.from(e.target.files ?? [])); e.target.value = ""; }} />
                    <input ref={docRef} type="file" accept=".pdf,.txt,.md,.csv,.json,.xml,.yaml,.yml,.log,.html,.css,.js,.ts,.tsx,.jsx,.py,.java,.c,.cpp,.go,.rs,.sql,.sh" multiple onChange={(e) => { void addFiles(Array.from(e.target.files ?? [])); e.target.value = ""; }} />
                  </div>

                  <Dropdown value={level} options={THINK} onChange={(v) => setLevel(v as Level)} label="Thinking level" icon="bulb" up />

                  <div className="flex-1" />
                  {busy ? (
                    <button type="button" aria-label="Stop" data-tip="Stop" onClick={() => abortRef.current?.abort()} className="grid size-10 place-items-center rounded-full border border-[var(--acc)] bg-[var(--panel2)] text-[var(--acc)]! transition hover:bg-[var(--acc)]/15"><Icon name="stop" className="size-5 fill-current" /></button>
                  ) : (
                    <button type="button" aria-label="Send" data-tip="Send" onClick={() => void send()} disabled={(!input.trim() && atts.length === 0) || reading} className="nf-grad grid size-10 place-items-center rounded-full text-[var(--accfg)]! shadow-lg shadow-[var(--acc)]/30 transition hover:scale-105 active:scale-95 disabled:scale-100 disabled:opacity-40"><Icon name="send" className="size-5" stroke={2.2} /></button>
                  )}
                </div>
              </div>
              <p className="mt-2 text-center text-[11px] text-[var(--mute)]">Your key stays in this tab. Neftis can make mistakes, so check important answers.</p>
            </div>
          </>
        )}

        {view === "settings" && (
          <Panel title="API and models" sub="Neftis works with your own API key. It stays in this browser tab and is sent to the provider with each message. It is not stored on Neftis servers.">
            <div className="flex flex-col gap-1.5"><span className="text-xs text-[var(--mute)]">Provider</span><div><Dropdown value={cfg.provider} options={PROVIDER_OPTS} onChange={(v) => setCfg({ ...cfg, provider: v as ProviderId, model: PROVIDERS[v as ProviderId].model })} label="Provider" icon="plug" /></div></div>
            {cfg.provider === "custom" && (
              <label className="flex flex-col gap-1.5"><span className="text-xs text-[var(--mute)]">Base URL</span>
                <input className={field} value={cfg.baseUrl} placeholder="https://api.example.com/v1" inputMode="url" spellCheck={false} onChange={(e) => setCfg({ ...cfg, baseUrl: e.target.value })} />
                <span className="text-xs text-[var(--mute)]">Must be a public https address. Requests go to the base URL followed by /chat/completions.</span>
              </label>
            )}
            <label className="flex flex-col gap-1.5"><span className="text-xs text-[var(--mute)]">Model</span>
              <input className={field} value={cfg.model} placeholder={cfg.provider === "custom" ? "model name from your provider" : ""} spellCheck={false} onChange={(e) => setCfg({ ...cfg, model: e.target.value })} />
            </label>
            <label className="flex flex-col gap-1.5"><span className="text-xs text-[var(--mute)]">API key</span>
              <span className="relative block">
                <input className={field + " pr-11"} type={showKey ? "text" : "password"} value={cfg.key} autoComplete="off" spellCheck={false} onChange={(e) => setCfg({ ...cfg, key: e.target.value.trim() })} />
                <button type="button" aria-label={showKey ? "Hide key" : "Show key"} onClick={() => setShowKey((s) => !s)} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-[var(--mute)]! transition hover:text-[var(--fg)]!"><Icon name={showKey ? "eyeoff" : "eye"} className="size-4" /></button>
              </span>
            </label>
            <p className="rounded-xl border border-[var(--line)] bg-[var(--panel)]/60 p-3 text-xs leading-relaxed text-[var(--mute)]">Thinking levels use each provider native setting on Anthropic and Gemini, and on newer OpenAI reasoning models. On other providers they are sent as an instruction. If a model does not support thinking, set it to Off.</p>
            <div className="flex gap-2.5">
              <button className={primary} onClick={() => openView("chat")}><Icon name="check" className="size-4" /> Done</button>
              <button className={ghost} onClick={() => setCfg({ ...cfg, key: "" })}>Remove key</button>
            </div>
          </Panel>
        )}

        {view === "memory" && (
          <Panel title="Memory" sub="Notes the assistant should always know about you or your work. Saved on this device and sent as context with every message.">
            <textarea className={field + " min-h-56 resize-y"} value={memory} placeholder="Example: I write in Indonesian and prefer short answers." onChange={(e) => setMemory(e.target.value)} />
          </Panel>
        )}

        {view === "skills" && (
          <Panel title="Skills" sub="Reusable instructions. Skills that are switched on are added to every message as context. Saved on this device.">
            {skills.map((s) => (
              <div key={s.id} className="nf-rise flex items-start gap-3 rounded-2xl border border-[var(--line)] bg-[var(--panel)]/70 p-3.5">
                <div className="min-w-0 flex-1"><b className="block text-sm">{s.name}</b><p className="mt-0.5 text-xs whitespace-pre-wrap text-[var(--mute)] [overflow-wrap:anywhere]">{s.text}</p></div>
                <Switch on={s.on} label={"Enable " + s.name} onChange={() => setSkills((all) => all.map((x) => (x.id === s.id ? { ...x, on: !x.on } : x)))} />
                <button aria-label={"Delete " + s.name} onClick={() => setSkills((all) => all.filter((x) => x.id !== s.id))} className="text-[var(--mute)]! transition hover:text-[var(--acc3)]!"><Icon name="trash" className="size-4" /></button>
              </div>
            ))}
            <input className={field} value={draft.name} placeholder="Skill name, for example Code reviewer" onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
            <textarea className={field + " min-h-28 resize-y"} value={draft.text} placeholder="When I paste code, review it for bugs and security problems first." onChange={(e) => setDraft({ ...draft, text: e.target.value })} />
            <div><button className={primary} onClick={addSkill}><Icon name="plus" className="size-4" /> Add skill</button></div>
          </Panel>
        )}

        {(view === "connectors" || view === "plugins") && (
          <Panel title={NAV.find((n) => n.id === view)?.label ?? ""} sub={SOON[view]}>
            <div className="flex flex-col items-center gap-3 rounded-3xl border border-dashed border-[var(--line)] bg-[var(--panel)]/50 px-6 py-10 text-center">
              <span className="nf-float grid size-14 place-items-center rounded-2xl bg-[var(--acc)]/15 text-[var(--acc)]"><Icon name={view === "plugins" ? "puzzle" : "plug"} className="size-7" /></span>
              <p className="text-sm text-[var(--mute)]">Not built yet. Planned for a later phase.</p>
            </div>
          </Panel>
        )}
      </main>
    </div>
  );
}
