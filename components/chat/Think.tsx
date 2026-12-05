"use client";

import { useState } from "react";
import { Icon, Logo, Spinner } from "./icons";
import type { T } from "./i18n";
import type { Step } from "./types";

/** Shows what the assistant is really doing. Every line comes from an event the server received. */
export default function Think({ steps, think, live, elapsed, t }: { steps: Step[]; think: string; live: boolean; elapsed: number; t: T }) {
  const [open, setOpen] = useState<boolean | null>(null);
  const isOpen = open ?? live;
  const running = [...steps].reverse().find((s) => s.state === "run");
  const failed = steps.some((s) => s.state === "err") && !live && !steps.some((s) => s.kind === "write");
  const total = steps.reduce((n, s) => Math.max(n, s.at + (s.ms ?? 0)), 0);
  const head = live ? running?.text ?? t("working") : failed ? t("sFail") : t("thoughtFor", { s: (total / 1000).toFixed(1) });
  return (
    <div className="mb-3">
      <button type="button" onClick={() => setOpen(!isOpen)} className="flex max-w-full items-center gap-2.5 rounded-xl border border-[var(--line)] bg-[var(--panel)]/60 py-1.5 pl-2 pr-3 text-sm transition hover:border-[var(--acc)]">
        {live ? <Logo className="size-5 shrink-0" /> : <Icon name="bulb" className="size-5 shrink-0 text-[var(--acc)]" />}
        <span className={"truncate " + (live ? "nf-shine" : "text-[var(--mute)]")}>{head}</span>
        {live && <span className="shrink-0 tabular-nums text-xs text-[var(--mute)]">{(elapsed / 1000).toFixed(1)} s</span>}
        <Icon name="chevron" className={"size-4 shrink-0 text-[var(--mute)] transition " + (isOpen ? "rotate-180" : "")} />
      </button>
      {isOpen && (
        <div className="nf-pop mt-2 flex flex-col gap-2.5 rounded-2xl border border-[var(--line)] bg-[var(--panel)]/50 p-3.5">
          {steps.map((s) => (
            <div key={s.id} className="flex items-start gap-2.5 text-[13px]">
              <span className="mt-0.5 shrink-0">
                {s.state === "run" ? <Spinner className="size-4 text-[var(--acc)]" /> : s.state === "err" ? <Icon name="x" className="size-4 text-[var(--acc3)]" /> : <Icon name="check" className="size-4 text-[var(--acc2)]" />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block">{s.text}</span>
                {s.detail && <span className="block max-h-24 overflow-auto text-xs whitespace-pre-wrap text-[var(--mute)] [overflow-wrap:anywhere]">{s.detail}</span>}
              </span>
              <span className="shrink-0 text-xs tabular-nums text-[var(--mute)]">
                {s.state === "run" ? ((Math.max(0, elapsed - s.at)) / 1000).toFixed(1) + " s" : s.ms ? (s.ms / 1000).toFixed(1) + " s" : ""}
              </span>
            </div>
          ))}
          {think && <div className="max-h-64 overflow-auto rounded-xl bg-[var(--panel2)] p-3 text-[13px] leading-relaxed whitespace-pre-wrap text-[var(--mute)] [overflow-wrap:anywhere]">{think}</div>}
        </div>
      )}
    </div>
  );
}
