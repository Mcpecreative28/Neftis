import type { ReactNode } from 'react';

/** Keeps content visible at all times; scroll reveals must never hide text in screenshots or without JS. */
export default function Reveal({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={'nf-reveal ' + className}>{children}</div>;
}
