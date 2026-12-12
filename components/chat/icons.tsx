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
  personality: <><circle cx='12' cy='8' r='3.2' /><path d='M5.5 20a6.5 6.5 0 0 1 13 0M19 4v4m-2-2h4' /></>,
  dashboard: <><rect x='3.5' y='3.5' width='7.5' height='7.5' rx='1.5' /><rect x='13' y='3.5' width='7.5' height='4.5' rx='1.5' /><rect x='13' y='10.5' width='7.5' height='10' rx='1.5' /><rect x='3.5' y='13' width='7.5' height='7.5' rx='1.5' /></>,
  'log-in': <><path d='M10 17l5-5-5-5M15 12H3' /><path d='M12 4h6a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-6' /></>,
  settings: <><circle cx='12' cy='12' r='3.2' /><path d='M19.15 10.08 L21.48 10.50 L21.48 13.50 L19.15 13.92 L18.41 15.70 L19.77 17.64 L17.64 19.77 L15.70 18.41 L13.92 19.15 L13.50 21.48 L10.50 21.48 L10.08 19.15 L8.30 18.41 L6.36 19.77 L4.23 17.64 L5.59 15.70 L4.85 13.92 L2.52 13.50 L2.52 10.50 L4.85 10.08 L5.59 8.30 L4.23 6.36 L6.36 4.23 L8.30 5.59 L10.08 4.85 L10.50 2.52 L13.50 2.52 L13.92 4.85 L15.70 5.59 L17.64 4.23 L19.77 6.36 L18.41 8.30Z' strokeLinejoin='round' /></>,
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
  calculator: <><rect x='4' y='3' width='16' height='18' rx='2' /><path d='M8 7h8M8 11h.01M12 11h.01M16 11h.01M8 15h.01M12 15h.01M16 15h.01M8 18h.01M12 18h.01M16 18h.01' /></>,
  clock: <><circle cx='12' cy='12' r='9' /><path d='M12 7v5l3 2' /></>,
  braces: <><path d='M8 4H6a2 2 0 0 0-2 2v3a3 3 0 0 1-2 3 3 3 0 0 1 2 3v3a2 2 0 0 0 2 2h2M16 4h2a2 2 0 0 1 2 2v3a3 3 0 0 0 2 3 3 3 0 0 0-2 3v3a2 2 0 0 1-2 2h-2' /></>,
  network: <><circle cx='5' cy='12' r='2' /><circle cx='19' cy='5' r='2' /><circle cx='19' cy='19' r='2' /><path d='m7 11 10-5M7 13l10 5' /></>,
  list: <><path d='M9 6h11M9 12h11M9 18h11' /><path d='M4 6h.01M4 12h.01M4 18h.01' /></>,
  'arrow-right': <path d='M4 12h15m-6-6 6 6-6 6' />,
  'external-link': <><path d='M13 5h6v6M19 5l-9 9' /><path d='M18 13v5a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5' /></>,
  'file-up': <><path d='M12 16V4m0 0-4 4m4-4 4 4' /><path d='M5 14v5a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-5' /></>,
  github: <><path d='M9 19c-4.5 1.4-4.5-2.5-6.3-3m12.6 6v-3.9a3.4 3.4 0 0 0-.9-2.6c3-.3 6.1-1.5 6.1-6.8a5.3 5.3 0 0 0-1.4-3.7 4.9 4.9 0 0 0-.1-3.7s-1.2-.4-4 1.4a13.7 13.7 0 0 0-7.2 0C5.9 1 4.7 1.4 4.7 1.4a4.9 4.9 0 0 0-.1 3.7 5.3 5.3 0 0 0-1.4 3.7c0 5.3 3.1 6.5 6.1 6.8a3.4 3.4 0 0 0-.9 2.6V22' /></>,
  layers: <><path d='m12 3 9 5-9 5-9-5 9-5Z' /><path d='m3 12 9 5 9-5M3 16l9 5 9-5' /></>,
  terminal: <><path d='m4 7 5 5-5 5M12 17h8' /></>,
  wand: <><path d='m5 19 12-12 3 3L8 22H5v-3Z' /><path d='m4 4 1 3 3 1-3 1-1 3-1-3-3-1 3-1 1-3Z' /></>,
  heart: <path d='M20.8 8.8c0 5.2-8.8 11-8.8 11s-8.8-5.8-8.8-11a4.7 4.7 0 0 1 8.8-2.3 4.7 4.7 0 0 1 8.8 2.3Z' />,
  briefcase: <><rect x='3' y='7' width='18' height='14' rx='2' /><path d='M8 7V4h8v3M3 12h18M10 12v2h4v-2' /></>,
  smile: <><circle cx='12' cy='12' r='9' /><path d='M8 14s1.5 2 4 2 4-2 4-2M9 9h.01M15 9h.01' /></>,
  'graduation-cap': <><path d='m2 10 10-5 10 5-10 5-10-5Z' /><path d='M6 12v5c3.5 3 8.5 3 12 0v-5M22 10v6' /></>,
  chart: <><path d='M4 20V4M4 20h17' /><path d='m7 15 4-4 3 2 6-7' /></>,
  palette: <><path d='M12 3a9 9 0 1 0 0 18h1.2a2 2 0 0 0 1.5-3.3 1.5 1.5 0 0 1 1.1-2.5H18a3 3 0 0 0 3-3c0-5.1-4-9.2-9-9.2Z' /><path d='M7.5 11h.01M10 7.5h.01M15 7.5h.01M17 11h.01' /></>,
  compass: <><circle cx='12' cy='12' r='9' /><path d='m15.5 8.5-2 5-5 2 2-5 5-2Z' /></>,
  book: <><path d='M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 0 4 22V5.5Z' /><path d='M4 18a2.5 2.5 0 0 1 2.5-2.5H20' /></>,
  'align-left': <path d='M4 6h16M4 10h11M4 14h16M4 18h11' />,

};

export function Icon({ name, className = 'size-5', stroke = 1.7 }: { name: string; className?: string; stroke?: number }) {
  return (
    <svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth={stroke} strokeLinecap='round' strokeLinejoin='round' className={className} aria-hidden='true'>
      {P[name] ?? <circle cx='12' cy='12' r='8' />}
    </svg>
  );
}

export function Spinner({ className = 'size-4' }: { className?: string }) {
  return (
    <svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' className={className + ' nf-spin'} aria-hidden='true'>
      <circle cx='12' cy='12' r='9' stroke='currentColor' strokeOpacity='.25' strokeWidth='3' />
      <path d='M21 12a9 9 0 0 0-9-9' stroke='currentColor' strokeWidth='3' strokeLinecap='round' />
    </svg>
  );
}

const stop = (c: string) => ({ stopColor: c });

export function Logo({ className = 'size-8' }: { className?: string; spin?: boolean }) {
  return (
    <svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 48 48' className={className} aria-hidden='true'>
      <path d='M8 38V10h7.2l17.6 20V10H40v28h-7.1L15.2 18V38H8Z' fill='var(--fg)' />
      <path d='M29.5 10H40v10.5L29.5 10Z' fill='var(--acc)' />
      <path d='M8 38h7.2v-7.1L8 38Z' fill='var(--acc2)' />
    </svg>
  );
}

/** Small orbiting dots shown while the model is working. */
export function ThinkOrb({ className = 'size-5' }: { className?: string }) {
  return (
    <svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' className={className} aria-hidden='true'>
      <g className='nf-orbit' style={{ transformOrigin: '12px 12px', animationDuration: '2.2s' }}>
        <circle cx='12' cy='4' r='2.2' className='fill-[var(--acc)]' />
        <circle cx='19' cy='15' r='2' className='fill-[var(--acc2)]' />
        <circle cx='5' cy='15' r='1.8' className='fill-[var(--acc3)]' />
      </g>
      <circle cx='12' cy='12' r='2.2' className='nf-float fill-[var(--fg)] opacity-70' />
    </svg>
  );
}

export function AssistantOrb({ active = false, className = 'size-7' }: { active?: boolean; className?: string }) {
  return (
    <svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40' className={'nf-ai-orb ' + (active ? 'is-active ' : '') + className} aria-hidden='true'>
      <circle cx='20' cy='20' r='18' fill='var(--panel2)' />
      <ellipse className='nf-ai-orb-a' cx='15' cy='16' rx='8' ry='10' fill='var(--acc)' />
      <ellipse className='nf-ai-orb-b' cx='25' cy='23' rx='8' ry='7' fill='var(--acc2)' />
      <circle className='nf-ai-orb-c' cx='19' cy='27' r='4.5' fill='var(--acc3)' />
      <circle cx='20' cy='20' r='18' fill='none' stroke='var(--line)' strokeWidth='1' />
      <path d='M12 10c4-3 11-4 16 0' fill='none' stroke='white' strokeOpacity='.5' strokeWidth='1.4' strokeLinecap='round' />
    </svg>
  );
}
