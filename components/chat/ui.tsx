"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "./icons";

export type Opt = { value: string; label: string; hint?: string; disabled?: boolean; mark?: "ok" | "lock" };
export type Toast = { id: string; text: string; action?: { label: string; run: () => void } };

/** Custom select with optional search. Replaces the browser select so the list matches the app. */
export function Dropdown({
  value, options, onChange, label, icon, up = false, align = "left", search,
}: {
  value: string; options: Opt[]; onChange: (v: string) => void; label: string; icon?: string; up?: boolean; align?: "left" | "right"; search?: string;
}) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("keydown", onKey); };
  }, [open]);

  const cur = options.find((o) => o.value === value);
  const list = q ? options.filter((o) => (o.label + " " + (o.hint ?? "")).toLowerCase().includes(q.toLowerCase())) : options;
  return (
    <div ref={ref} className="relative min-w-0">
      <button
        type="button" aria-haspopup="listbox" aria-expanded={open} aria-label={label} onClick={() => { setOpen((o) => !o); setQ(""); }}
        className="flex h-10 max-w-full items-center gap-2 rounded-xl border border-[var(--line)] bg-[var(--panel2)] px-3 text-[13px] text-[var(--fg)]! transition hover:border-[var(--acc)]"
      >
        {icon && <Icon name={icon} className="size-4 shrink-0 text-[var(--acc)]" />}
        <span className="truncate">{cur?.label ?? value ?? ""}</span>
        <Icon name="chevron" className={"size-4 shrink-0 opacity-60 transition " + (open ? "rotate-180" : "")} />
      </button>
      {open && (
        <div className={"nf-pop absolute z-50 w-72 max-w-[85vw] overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--panel)] shadow-2xl shadow-black/40 " + (up ? "bottom-full mb-2 " : "top-full mt-2 ") + (align === "right" ? "right-0" : "left-0")}>
          {search && options.length > 8 && (
            <div className="border-b border-[var(--line)] p-2">
              <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder={search} className="w-full rounded-lg bg-[var(--panel2)] px-3 py-2 text-sm text-[var(--fg)] placeholder:text-[var(--mute)]" />
            </div>
          )}
          <div role="listbox" className="max-h-72 overflow-auto p-1.5">
            {list.map((o) => (
              <button
                key={o.value} type="button" role="option" aria-selected={o.value === value} disabled={o.disabled}
                onClick={() => { onChange(o.value); setOpen(false); }}
                className={"flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left text-[13px] text-[var(--fg)]! transition hover:bg-[var(--panel2)] disabled:opacity-45 disabled:hover:bg-transparent " + (o.value === value ? "bg-[var(--panel2)]" : "")}
              >
                <span className="min-w-0">
                  <span className="block truncate">{o.label}</span>
                  {o.hint && <span className="block truncate text-[11px] text-[var(--mute)]">{o.hint}</span>}
                </span>
                {o.value === value ? <Icon name="check" className="size-4 shrink-0 text-[var(--acc2)]" /> : o.mark === "ok" ? <span className="size-1.5 shrink-0 rounded-full bg-[var(--acc2)]" /> : o.mark === "lock" ? <Icon name="lock" className="size-3.5 shrink-0 text-[var(--mute)]" /> : null}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/** Custom on/off switch. Replaces the browser checkbox. */
export function Switch({ on, onChange, label }: { on: boolean; onChange: () => void; label: string }) {
  return (
    <button
      type="button" role="switch" aria-checked={on} aria-label={label} onClick={onChange}
      className={"relative h-6 w-11 shrink-0 rounded-full border transition " + (on ? "nf-grad border-transparent" : "border-[var(--line)] bg-[var(--panel2)]")}
    >
      <span className={"absolute top-0.5 size-5 rounded-full bg-white shadow transition-all " + (on ? "left-[22px]" : "left-0.5")} />
    </button>
  );
}

/** In-app notifications. Replaces alert and confirm dialogs. */
export function ToastStack({ items, onClose }: { items: Toast[]; onClose: (id: string) => void }) {
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-28 z-[80] flex flex-col items-center gap-2 px-4" aria-live="polite">
      {items.map((x) => (
        <div key={x.id} className="nf-pop pointer-events-auto flex max-w-md items-center gap-3 rounded-2xl border border-[var(--line)] bg-[var(--panel)] px-4 py-2.5 text-sm shadow-2xl shadow-black/40">
          <span className="min-w-0 [overflow-wrap:anywhere]">{x.text}</span>
          {x.action && (
            <button type="button" onClick={() => { x.action?.run(); onClose(x.id); }} className="shrink-0 font-semibold text-[var(--acc)]!">{x.action.label}</button>
          )}
          <button type="button" aria-label="Close" onClick={() => onClose(x.id)} className="shrink-0 text-[var(--mute)]!"><Icon name="x" className="size-4" /></button>
        </div>
      ))}
    </div>
  );
}
