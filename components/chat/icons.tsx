import type { ReactNode } from 'react';

const P: Record<string, ReactNode> = {
  menu: <path d='M4 7h16M4 12h16M4 17h10' />,
  plus: <path d='M12 5v14M5 12h14' />,
  send: <path d='M12 19V5m0 0-6 6m6-6 6 6' />,
  stop: <rect x='7' y='7' width='10' height='10' rx='2.5' />,
  clip: <path d='M20 11.5 12.2 19.3a5 5 0 0 1-7.1-7.1l8-8a3.3 3.3 0 0 1 4.7 4.7l-8 8a1.7 1.7 0 0 1-2.4-2.4l7.3-7.3' />,
  image: <><rect x='3.5' y='4.5' width='17' height='15' rx='3' /><circle cx='9' cy='10' r='1.6' /><path d='m4 17 5-4.5 3.5 3 3-2.5 4.5 4' /></>,
  video: <><rect x='3.5' y='6' width='12.5' height='12' rx='3' /><path d='m16 11 4.5-2.5v7L16 13' /></>,
  doc: <><path d='M7 3.5h7l4.5 4.5v11a1.5 1.5 0 0 1-1.5 1.5H7A1.5 1.5 0 0 1 5.5 19V5A1.5 1.5 0 0 1 7 3.5Z' /><path d='M14 3.5V8h4.5M8.5 13h7M8.5 16.5h5' /></>,
  bulb: <><path d='M9 18h6M10 21h4' /><path d='M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2v.1h5v-.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3Z' /></>,
  plug: <path d='M9 3v5M15 3v5M6 8h12v3a6 6 0 0 1-12 0V8ZM12 17v4' />,
  spark: <path d='M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3ZM18.5 16l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2Z' />,
  puzzle: <path d='M10 4a2 2 0 1 1 4 0v2h4v4h-2a2 2 0 1 0 0 4h2v4h-4v-2a2 2 0 1 0-4 0v2H6v-4h2a2 2 0 1 0 0-4H6V6h4V4Z' />,
  server: <><rect x='4' y='4' width='16' height='6.5' rx='2' /><rect x='4' y='13.5' width='16' height='6.5' rx='2' /><path d='M8 7.2h.01M8 16.8h.01' /></>,
  user: <><circle cx='12' cy='8' r='3.5' /><path d='M5 20a7 7 0 0 1 14 0' /></>,
  chevron: <path d='m6 9 6 6 6-6' />,
  check: <path d='m5 12.5 4.5 4.5L19 7.5' />,
  x: <path d='M6 6l12 12M18 6 6 18' />,
  copy: <><rect x='8.5' y='8.5' width='11' height='11' rx='2.5' /><path d='M15.5 8.5v-2a2 2 0 0 0-2-2h-7a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h2' /></>,
  download: <path d='M12 4v11m0 0-4-4m4 4 4-4M5 19h14' />,
  trash: <path d='M5 7h14M10 11v6M14 11v6M7 7l1 12h8l1-12M9.5 7V4.5h5V7' />,
  key: <><circle cx='8' cy='15' r='4' /><path d='m11 12 8-8m-3 3 2 2m-5 1 2 2' /></>,
  chat: <path d='M5 6.5A2.5 2.5 0 0 1 7.5 4h9A2.5 2.5 0 0 1 19 6.5v6a2.5 2.5 0 0 1-2.5 2.5H11l-4 4v-4h-.5A2.5 2.5 0 0 1 5 12.5v-6Z' />,
  code: <path d='m9 8-4 4 4 4m6-8 4 4-4 4M13.5 5.5l-3 13' />,
  pen: <path d='M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4Z' />,
  search: <><circle cx='11' cy='11' r='6.5' /><path d='m16 16 4 4' /></>,
  eye: <><path d='M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z' /><circle cx='12' cy='12' r='2.8' /></>,
  eyeoff: <><path d='M9.9 5.7c.7-.1 1.4-.2 2.1-.2 6 0 9.5 6.5 9.5 6.5a16 16 0 0 1-2.6 3.4M6.2 7.7A16 16 0 0 0 2.5 12S6 18.5 12 18.5c1.4 0 2.7-.3 3.8-.8' /><path d='M4 4l16 16' /></>,
  lock: <><rect x='5' y='10.5' width='14' height='9' rx='2.5' /><path d='M8 10.5V8a4 4 0 0 1 8 0v2.5' /></>,
  mic: <><rect x='9' y='3.5' width='6' height='11' rx='3' /><path d='M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3' /></>,
  speaker: <><path d='M4 9.5h3.5L12 5.5v13l-4.5-4H4z' /><path d='M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11' /></>,
  refresh: <path d='M20 11a8 8 0 1 0-2.3 5.7M20 5v6h-6' />,
  format: <path d='M5 19 10.5 5h1L17 19M7.5 14h8M19.5 9.5V19' />,
};

export function Icon({ name, className = 'size-5', stroke = 1.7 }: { name: string; className?: string; stroke?: number }) {
  return (
    <svg viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth={stroke} strokeLinecap='round' strokeLinejoin='round' className={className} aria-hidden='true'>
      {P[name]}
    </svg>
  );
}

export function Spinner({ className = 'size-4' }: { className?: string }) {
  return (
    <svg viewBox='0 0 24 24' fill='none' className={className + ' nf-spin'} aria-hidden='true'>
      <circle cx='12' cy='12' r='9' stroke='currentColor' strokeOpacity='.25' strokeWidth='3' />
      <path d='M21 12a9 9 0 0 0-9-9' stroke='currentColor' strokeWidth='3' strokeLinecap='round' />
    </svg>
  );
}

const stop = (c: string) => ({ stopColor: c });

export function Logo({ className = 'size-8', spin = true }: { className?: string; spin?: boolean }) {
  return (
    <svg viewBox='0 0 48 48' className={className} aria-hidden='true'>
      <defs>
        <linearGradient id='nf-lg' x1='0' y1='0' x2='1' y2='1'>
          <stop offset='0' style={stop('var(--acc)')} />
          <stop offset='1' style={stop('var(--acc2)')} />
        </linearGradient>
      </defs>
      <g className={spin ? 'nf-orbit' : ''} style={{ transformOrigin: '24px 24px' }}>
        <ellipse cx='24' cy='24' rx='20' ry='8' transform='rotate(-30 24 24)' fill='none' stroke='url(#nf-lg)' strokeWidth='1.6' opacity='.7' />
        <circle cx='41' cy='14.5' r='2.6' className='fill-[var(--acc3)]' />
      </g>
      <path d='M15 33V15l18 18V15' fill='none' stroke='url(#nf-lg)' strokeWidth='3.4' strokeLinecap='round' strokeLinejoin='round' />
    </svg>
  );
}

/** Small orbiting dots shown while the model is working. */
export function ThinkOrb({ className = 'size-5' }: { className?: string }) {
  return (
    <svg viewBox='0 0 24 24' className={className} aria-hidden='true'>
      <g className='nf-orbit' style={{ transformOrigin: '12px 12px', animationDuration: '2.2s' }}>
        <circle cx='12' cy='4' r='2.2' className='fill-[var(--acc)]' />
        <circle cx='19' cy='15' r='2' className='fill-[var(--acc2)]' />
        <circle cx='5' cy='15' r='1.8' className='fill-[var(--acc3)]' />
      </g>
      <circle cx='12' cy='12' r='2.2' className='nf-float fill-[var(--fg)] opacity-70' />
    </svg>
  );
}
