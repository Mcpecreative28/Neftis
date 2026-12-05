"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "./icons";

export type Opt = { value: string; label: string; hint?: string };

/** Custom select. Replaces the browser select so the list matches the app. */
export function Dropdown({
  value, options, onChange, label, icon, up = false, align = "left",
}: {
  value: string; options: Opt[]; onChange: (v: string) => void; label: string; icon?: string; up?: boolean; align?: "left" | "right";
}) {
  const [open, setOpen] = useState(false);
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
  return (
    <div ref={ref} className="relative">
      <button
        type="button" aria-haspopup="listbox" aria-expanded={open} aria-label={label} onClick={() => setOpen((o) => !o)}
        className="flex h-10 items-center gap-2 rounded-xl border border-[var(--line)] bg-[var(--panel2)] px-3 text-[13px] text-[var(--fg)]! transition hover:border-[var(--acc)]"
      >
        {icon && <Icon name={icon} className="size-4 text-[var(--acc)]" />}
        <span className="truncate">{cur?.label ?? "Select"}</span>
        <Icon name="chevron" className={"size-4 opacity-60 transition " + (open ? "rotate-180" : "")} />
      </button>
      {open && (
        <div role="listbox" className={"nf-pop absolute z-50 max-h-72 min-w-56 overflow-auto rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-1.5 shadow-2xl shadow-black/40 " + (up ? "bottom-full mb-2 " : "top-full mt-2 ") + (align === "right" ? "right-0" : "left-0")}>
          {options.map((o) => (
            <button
              key={o.value} type="button" role="option" aria-selected={o.value === value}
              onClick={() => { onChange(o.value); setOpen(false); }}
              className={"flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left text-[13px] text-[var(--fg)]! transition hover:bg-[var(--panel2)] " + (o.value === value ? "bg-[var(--panel2)]" : "")}
            >
              <span className="min-w-0">
                <span className="block truncate">{o.label}</span>
                {o.hint && <span className="block text-[11px] text-[var(--mute)]">{o.hint}</span>}
              </span>
              {o.value === value && <Icon name="check" className="size-4 shrink-0 text-[var(--acc2)]" />}
            </button>
          ))}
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
