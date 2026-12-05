"use client";

import { useEffect, useRef, useState } from "react";
import Markdown from "./Markdown";
import "./chat.css";
import "./extras.css";

type Msg = { role: "user" | "assistant"; content: string };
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

const NAV: { id: View; label: string }[] = [
  { id: "memory", label: "Memory" },
  { id: "connectors", label: "Connectors" },
  { id: "skills", label: "Skills" },
  { id: "plugins", label: "Plugins" },
  { id: "settings", label: "API and models" },
];

const PLANNED: Record<string, string> = {
  connectors: "Link external apps and data sources so the assistant can read from them and act on them.",
  plugins: "Extra tools such as web search, code execution, and image, video and document generation.",
};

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

export default function ChatApp() {
  const [ready, setReady] = useState(false);
  const [view, setView] = useState<View>("chat");
  const [menu, setMenu] = useState(false);
  const [cfg, setCfg] = useState<Cfg>(DEFAULT_CFG);
  const [memory, setMemory] = useState("");
  const [skills, setSkills] = useState<Skill[]>([]);
  const [draft, setDraft] = useState({ name: "", text: "" });
  const [chats, setChats] = useState<Chat[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [phase, setPhase] = useState<Phase>("idle");
  const [error, setError] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setCfg({ ...DEFAULT_CFG, ...read<Partial<Cfg>>("session", "nf-cfg", {}) });
      setMemory(read("local", "nf-memory", ""));
      setSkills(read("local", "nf-skills", []));
      setChats(read("local", "nf-chats", []));
      setReady(true);
    }, 0);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => { if (ready) write("session", "nf-cfg", cfg); }, [cfg, ready]);
  useEffect(() => { if (ready) write("local", "nf-memory", memory); }, [memory, ready]);
  useEffect(() => { if (ready) write("local", "nf-skills", skills); }, [skills, ready]);
  useEffect(() => { if (ready) write("local", "nf-chats", chats.slice(0, 50)); }, [chats, ready]);

  const messages = chats.find((c) => c.id === activeId)?.messages ?? [];
  const busy = phase === "sending" || phase === "streaming";
  const label = PROVIDERS[cfg.provider].label;
  const last = messages[messages.length - 1];

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages.length, last?.content.length, phase]);

  const newChat = () => {
    setActiveId(null);
    setPhase("idle");
    setView("chat");
    setMenu(false);
  };

  const send = async () => {
    const text = input.trim();
    if (!text || busy) return;
    if (!cfg.key || (cfg.provider === "custom" && (!cfg.baseUrl || !cfg.model))) { setView("settings"); return; }
    const id = activeId ?? crypto.randomUUID();
    const prior = chats.find((c) => c.id === id)?.messages ?? [];
    const next: Msg[] = [...prior, { role: "user", content: text }];
    const reply = (content: string): Msg => ({ role: "assistant", content });
    const system = [memory.trim(), ...skills.filter((s) => s.on).map((s) => "Skill \"" + s.name + "\":\n" + s.text)].filter(Boolean).join("\n\n");
    setChats((cs) =>
      cs.some((c) => c.id === id)
        ? cs.map((c) => (c.id === id ? { ...c, messages: next } : c))
        : [{ id, title: text.slice(0, 40), messages: next }, ...cs],
    );
    setActiveId(id);
    setInput("");
    setView("chat");
    setError("");
    setPhase("sending");
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider: cfg.provider, model: cfg.model, apiKey: cfg.key, baseUrl: cfg.baseUrl, system, messages: next }),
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
      setError(e instanceof Error ? e.message : "Something went wrong");
      setPhase("error");
    }
  };

  const pickProvider = (p: ProviderId) => setCfg({ ...cfg, provider: p, model: PROVIDERS[p].model });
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

  return (
    <div className="nf">
      <aside className={"nf-side" + (menu ? " open" : "")}>
        <div className="nf-brand">Neftis</div>
        <button className="nf-new" onClick={newChat}>+ New chat</button>
        <nav className="nf-nav">
          {NAV.map((n) => (
            <button key={n.id} className={view === n.id ? "on" : ""} onClick={() => { setView(n.id); setMenu(false); }}>{n.label}</button>
          ))}
        </nav>
        <div className="nf-label">Recent</div>
        <div className="nf-hist">
          {chats.map((c) => (
            <button key={c.id} className={c.id === activeId && view === "chat" ? "on" : ""} onClick={() => { setActiveId(c.id); setView("chat"); setPhase("idle"); setMenu(false); }}>{c.title}</button>
          ))}
          {ready && chats.length === 0 && <p className="nf-mute">No chats yet</p>}
        </div>
      </aside>
      {menu && <div className="nf-scrim" onClick={() => setMenu(false)} />}

      <main className="nf-main">
        <header className="nf-top">
          <button className="nf-burger" aria-label="Menu" onClick={() => setMenu(true)}>&#9776;</button>
          <span className="nf-title">Neftis</span>
          <button className="nf-pill" onClick={() => setView("settings")}>
            {cfg.key ? (cfg.provider === "custom" ? "Custom" : label) + " / " + (cfg.model || "no model") : "Connect API key"}
          </button>
        </header>

        {view === "chat" && (
          <>
            <div className="nf-scroll">
              {messages.length === 0 ? (
                <div className="nf-empty">
                  <h1>What can I help with?</h1>
                  {!cfg.key && <button className="nf-cta" onClick={() => setView("settings")}>Connect an API key to start</button>}
                  <div className="nf-chips">
                    {["Generate image", "Generate video"].map((t) => (
                      <span key={t} className="nf-chip">{t}<em>soon</em></span>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="nf-thread">
                  {messages.map((m, i) => (
                    <div key={i} className={"nf-msg " + m.role}>
                      <div className="nf-bubble">
                        {m.role === "assistant" ? <Markdown text={m.content} /> : m.content}
                        {m.role === "assistant" && !(busy && i === messages.length - 1) && (
                          <div className="nf-actions">
                            <button onClick={() => copy(m.content)}>Copy</button>
                            <button onClick={() => saveMd(m.content)}>Save as .md</button>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                  {phase !== "idle" && (
                    <ol className="nf-steps" aria-live="polite">
                      <li className="done">Request prepared</li>
                      <li className={phase === "sending" ? "run" : phase === "error" ? "err" : "done"}>
                        {phase === "error" ? "Failed: " + error : phase === "sending" ? "Waiting for " + label : "Connected to " + label}
                      </li>
                      {phase === "streaming" && <li className="run">Receiving reply</li>}
                      {phase === "done" && <li className="done">Reply complete</li>}
                    </ol>
                  )}
                  <div ref={endRef} />
                </div>
              )}
            </div>
            <form className="nf-composer" onSubmit={(e) => { e.preventDefault(); void send(); }}>
              <textarea
                value={input}
                rows={1}
                placeholder="Message Neftis"
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey && window.matchMedia("(pointer: fine)").matches) {
                    e.preventDefault();
                    void send();
                  }
                }}
              />
              <button type="submit" disabled={busy || !input.trim()}>Send</button>
            </form>
          </>
        )}

        {view === "settings" && (
          <div className="nf-panel">
            <h2>API and models</h2>
            <p className="nf-mute">Neftis works with your own API key. The key stays in this browser tab and is sent to the provider with each message. It is not stored on Neftis servers.</p>
            <label>Provider
              <select value={cfg.provider} onChange={(e) => pickProvider(e.target.value as ProviderId)}>
                {(Object.keys(PROVIDERS) as ProviderId[]).map((p) => <option key={p} value={p}>{PROVIDERS[p].label}</option>)}
              </select>
            </label>
            {cfg.provider === "custom" && (
              <label>Base URL
                <input value={cfg.baseUrl} placeholder="https://api.example.com/v1" inputMode="url" spellCheck={false} onChange={(e) => setCfg({ ...cfg, baseUrl: e.target.value })} />
                <span className="nf-hint">Must be a public https address. Requests go to the base URL followed by /chat/completions.</span>
              </label>
            )}
            <label>Model
              <input value={cfg.model} placeholder={cfg.provider === "custom" ? "model name from your provider" : ""} onChange={(e) => setCfg({ ...cfg, model: e.target.value })} spellCheck={false} />
            </label>
            <label>API key
              <input type="password" value={cfg.key} autoComplete="off" onChange={(e) => setCfg({ ...cfg, key: e.target.value.trim() })} />
            </label>
            <div className="nf-row">
              <button className="nf-cta" onClick={() => setView("chat")}>Done</button>
              <button className="nf-ghost" onClick={() => setCfg({ ...cfg, key: "" })}>Remove key</button>
            </div>
          </div>
        )}

        {view === "memory" && (
          <div className="nf-panel">
            <h2>Memory</h2>
            <p className="nf-mute">Notes the assistant should always know about you or your work. Saved on this device and sent as context with every message.</p>
            <textarea className="nf-notes" value={memory} placeholder="Example: I write in Indonesian and prefer short answers." onChange={(e) => setMemory(e.target.value)} />
          </div>
        )}

        {view === "skills" && (
          <div className="nf-panel">
            <h2>Skills</h2>
            <p className="nf-mute">Reusable instructions. Switched-on skills are added to every message as context. Saved on this device.</p>
            {skills.map((s) => (
              <div key={s.id} className="nf-skill">
                <input type="checkbox" checked={s.on} aria-label={"Enable " + s.name} onChange={() => setSkills((all) => all.map((x) => (x.id === s.id ? { ...x, on: !x.on } : x)))} />
                <div className="grow"><b>{s.name}</b><p>{s.text}</p></div>
                <button className="nf-ghost" onClick={() => setSkills((all) => all.filter((x) => x.id !== s.id))}>Delete</button>
              </div>
            ))}
            <label>Name
              <input value={draft.name} placeholder="Code reviewer" onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
            </label>
            <label>Instructions
              <textarea className="nf-notes" style={{ minHeight: 110 }} value={draft.text} placeholder="When I paste code, review it for bugs and security problems first." onChange={(e) => setDraft({ ...draft, text: e.target.value })} />
            </label>
            <div className="nf-row"><button className="nf-cta" onClick={addSkill}>Add skill</button></div>
          </div>
        )}

        {(view === "connectors" || view === "plugins") && (
          <div className="nf-panel">
            <h2>{NAV.find((n) => n.id === view)?.label}</h2>
            <p className="nf-mute">{PLANNED[view]}</p>
            <p className="nf-soon">Not built yet. Planned for a later phase.</p>
          </div>
        )}
      </main>
    </div>
  );
}
