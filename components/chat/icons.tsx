import type { ReactNode } from "react";

const P: Record<string, ReactNode> = {
  menu: <path d="M4 7h16M4 12h16M4 17h10" />,
  plus: <path d="M12 5v14M5 12h14" />,
  send: <path d="M12 19V5m0 0-6 6m6-6 6 6" />,
  stop: <rect x="7" y="7" width="10" height="10" rx="2.5" />,
  clip: <path d="M20 11.5 12.2 19.3a5 5 0 0 1-7.1-7.1l8-8a3.3 3.3 0 0 1 4.7 4.7l-8 8a1.7 1.7 0 0 1-2.4-2.4l7.3-7.3" />,
  image: <><rect x="3.5" y="4.5" width="17" height="15" rx="3" /><circle cx="9" cy="10" r="1.6" /><path d="m4 17 5-4.5 3.5 3 3-2.5 4.5 4" /></>,
  video: <><rect x="3.5" y="6" width="12.5" height="12" rx="3" /><path d="m16 11 4.5-2.5v7L16 13" /></>,
  doc: <><path d="M7 3.5h7l4.5 4.5v11a1.5 1.5 0 0 1-1.5 1.5H7A1.5 1.5 0 0 1 5.5 19V5A1.5 1.5 0 0 1 7 3.5Z" /><path d="M14 3.5V8h4.5M8.5 13h7M8.5 16.5h5" /></>,
  bulb: <><path d="M9 18h6M10 21h4" /><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2v.1h5v-.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3Z" /></>,
  stack: <><ellipse cx="12" cy="6" rx="7" ry="3" /><path d="M5 6v6c0 1.7 3.1 3 7 3s7-1.3 7-3V6M5 12v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6" /></>,
  plug: <path d="M9 3v5M15 3v5M6 8h12v3a6 6 0 0 1-12 0V8ZM12 17v4" />,
  spark: <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3ZM18.5 16l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2Z" />,
  puzzle: <path d="M10 4a2 2 0 1 1 4 0v2h4v4h-2a2 2 0 1 0 0 4h2v4h-4v-2a2 2 0 1 0-4 0v2H6v-4h2a2 2 0 1 0 0-4H6V6h4V4Z" />,
  sliders: <><path d="M4 7h9M17 7h3M4 17h3M11 17h9" /><circle cx="15" cy="7" r="2" /><circle cx="9" cy="17" r="2" /></>,
  chevron: <path d="m6 9 6 6 6-6" />,
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  x: <path d="M6 6l12 12M18 6 6 18" />,
  copy: <><rect x="8.5" y="8.5" width="11" height="11" rx="2.5" /><path d="M15.5 8.5v-2a2 2 0 0 0-2-2h-7a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h2" /></>,
  download: <path d="M12 4v11m0 0-4-4m4 4 4-4M5 19h14" />,
  trash: <path d="M5 7h14M10 11v6M14 11v6M7 7l1 12h8l1-12M9.5 7V4.5h5V7" />,
  key: <><circle cx="8" cy="15" r="4" /><path d="m11 12 8-8m-3 3 2 2m-5 1 2 2" /></>,
  chat: <path d="M5 6.5A2.5 2.5 0 0 1 7.5 4h9A2.5 2.5 0 0 1 19 6.5v6a2.5 2.5 0 0 1-2.5 2.5H11l-4 4v-4h-.5A2.5 2.5 0 0 1 5 12.5v-6Z" />,
  code: <path d="m9 8-4 4 4 4m6-8 4 4-4 4M13.5 5.5l-3 13" />,
  pen: <path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4Z" />,
  search: <><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4 4" /></>,
  eye: <><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" /><circle cx="12" cy="12" r="2.8" /></>,
  eyeoff: <><path d="M9.9 5.7c.7-.1 1.4-.2 2.1-.2 6 0 9.5 6.5 9.5 6.5a16 16 0 0 1-2.6 3.4M6.2 7.7A16 16 0 0 0 2.5 12S6 18.5 12 18.5c1.4 0 2.7-.3 3.8-.8" /><path d="M4 4l16 16" /></>,
};

export function Icon({ name, className = "size-5", stroke = 1.7 }: { name: string; className?: string; stroke?: number }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      {P[name]}
    </svg>
  );
}

export function Spinner({ className = "size-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className + " nf-spin"} aria-hidden="true">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity=".25" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

const stop = (c: string) => ({ stopColor: c });

export function Logo({ className = "size-8", spin = true }: { className?: string; spin?: boolean }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="nf-lg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" style={stop("var(--acc)")} />
          <stop offset="1" style={stop("var(--acc2)")} />
        </linearGradient>
      </defs>
      <g className={spin ? "nf-orbit" : ""} style={{ transformOrigin: "24px 24px" }}>
        <ellipse cx="24" cy="24" rx="20" ry="8" transform="rotate(-30 24 24)" fill="none" stroke="url(#nf-lg)" strokeWidth="1.6" opacity=".7" />
        <circle cx="41" cy="14.5" r="2.6" className="fill-[var(--acc3)]" />
      </g>
      <path d="M15 33V15l18 18V15" fill="none" stroke="url(#nf-lg)" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function HeroArt() {
  return (
    <svg viewBox="0 0 240 200" className="w-60 max-w-full" aria-hidden="true">
      <defs>
        <radialGradient id="nf-hg" cx="50%" cy="50%" r="50%">
          <stop offset="0" style={{ stopColor: "var(--acc)", stopOpacity: 0.5 }} />
          <stop offset="1" style={{ stopColor: "var(--acc)", stopOpacity: 0 }} />
        </radialGradient>
        <linearGradient id="nf-hl" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" style={stop("var(--acc)")} />
          <stop offset="1" style={stop("var(--acc2)")} />
        </linearGradient>
      </defs>
      <circle cx="120" cy="100" r="90" fill="url(#nf-hg)" />
      <g className="nf-orbit" style={{ transformOrigin: "120px 100px" }} fill="none" strokeWidth="1.2">
        <ellipse cx="120" cy="100" rx="92" ry="34" transform="rotate(-24 120 100)" className="stroke-[var(--acc)]" opacity=".55" />
        <circle cx="120" cy="100" r="68" className="stroke-[var(--acc2)]" opacity=".35" strokeDasharray="3 7" />
        <circle cx="205" cy="72" r="4.5" stroke="none" className="fill-[var(--acc3)]" />
        <circle cx="46" cy="130" r="3.4" stroke="none" className="fill-[var(--acc2)]" />
        <circle cx="150" cy="166" r="2.6" stroke="none" className="fill-[var(--acc)]" />
      </g>
      <g className="nf-float">
        <circle cx="120" cy="100" r="31" fill="url(#nf-hl)" />
        <path d="M108 113V87l24 26V87" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </svg>
  );
}
