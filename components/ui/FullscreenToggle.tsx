'use client';

import { useEffect, useState } from 'react';
import { Icon } from '@/components/chat/icons';

type Props = { lang?: string; className?: string };

export default function FullscreenToggle({ lang = 'id', className = '' }: Props) {
  const [supported, setSupported] = useState(true);
  const [active, setActive] = useState(false);

  useEffect(() => {
    const doc = document as Document & { webkitFullscreenEnabled?: boolean; webkitFullscreenElement?: Element | null };
    const root = document.documentElement as HTMLElement & { webkitRequestFullscreen?: () => Promise<void> | void };
    const sync = () => setActive(Boolean(document.fullscreenElement ?? doc.webkitFullscreenElement));
    const timer = window.setTimeout(() => {
      setSupported(Boolean(doc.fullscreenEnabled ?? doc.webkitFullscreenEnabled ?? root.requestFullscreen ?? root.webkitRequestFullscreen));
      sync();
    }, 0);
    document.addEventListener('fullscreenchange', sync);
    document.addEventListener('webkitfullscreenchange', sync);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('fullscreenchange', sync);
      document.removeEventListener('webkitfullscreenchange', sync);
    };
  }, []);

  if (!supported) return null;

  const toggle = async () => {
    const doc = document as Document & { webkitFullscreenElement?: Element | null; webkitExitFullscreen?: () => Promise<void> | void };
    const root = document.documentElement as HTMLElement & { webkitRequestFullscreen?: () => Promise<void> | void };
    try {
      if (document.fullscreenElement ?? doc.webkitFullscreenElement) {
        if (document.exitFullscreen) await document.exitFullscreen();
        else await doc.webkitExitFullscreen?.();
      } else if (root.requestFullscreen) {
        await root.requestFullscreen({ navigationUI: 'hide' });
      } else {
        await root.webkitRequestFullscreen?.();
      }
    } catch {
      setActive(Boolean(document.fullscreenElement ?? doc.webkitFullscreenElement));
    }
  };

  const id = lang.toLowerCase().startsWith('en');
  const label = active
    ? (id ? 'Exit full screen' : 'Keluar layar penuh')
    : (id ? 'Full screen' : 'Layar penuh');

  return (
    <button type='button' className={className} aria-label={label} title={label} aria-pressed={active} onClick={toggle}>
      <Icon name={active ? 'minimize' : 'maximize'} />
    </button>
  );
}
