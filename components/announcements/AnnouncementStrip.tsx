'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { Icon } from '@/components/chat/icons';
import { useLocale } from '@/components/i18n/LocaleProvider';
import { notificationPermission, requestNotificationPermission, showLocalNotification, type NotificationPermissionState } from '@/components/notifications/notify';
import './announcements.css';

type Announcement = {
  id: string; slug: string; title: string; excerpt: string; body: string; pinned: boolean;
  publishedAt: string | null; expiresAt: string | null; hasGift: boolean; giftLabel: string;
  giftModel: string; giftHost: string; giftClaimLimit: number | null; claimed: boolean;
};
type ApiResponse = { announcements?: Announcement[]; ready?: boolean };

const DISMISS_KEY = 'neftis:announcement-dismissed:v1';
const NOTIFIED_KEY = 'neftis:announcement-notified:v1';

function readIds(key: string): string[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(key) || '[]');
    return Array.isArray(parsed) ? parsed.filter((value): value is string => typeof value === 'string').slice(-200) : [];
  } catch { return []; }
}
function writeIds(key: string, values: string[]) {
  try { localStorage.setItem(key, JSON.stringify(Array.from(new Set(values)).slice(-200))); } catch { /* storage may be unavailable */ }
}

const copy = {
  en: {
    label: 'Announcement', close: 'Dismiss this announcement', prev: 'Previous announcement', next: 'Next announcement',
    details: 'Details', hide: 'Hide details', gift: 'API key gift', claim: 'Claim API key', claiming: 'Claiming…',
    claimed: 'Already claimed', claimedLink: 'Open API keys', limit: 'Quota {n}', unlimited: 'No quota limit',
    notifyOn: 'Enable notifications', notifyHint: 'Show announcements as browser notifications while Neftis is open.',
    pinned: 'Pinned',
  },
  id: {
    label: 'Pengumuman', close: 'Tutup pengumuman ini', prev: 'Pengumuman sebelumnya', next: 'Pengumuman berikutnya',
    details: 'Lihat detail', hide: 'Sembunyikan detail', gift: 'Hadiah API key', claim: 'Ambil API key', claiming: 'Mengambil…',
    claimed: 'Sudah diambil', claimedLink: 'Buka API key', limit: 'Kuota {n}', unlimited: 'Tanpa batas kuota',
    notifyOn: 'Aktifkan notifikasi', notifyHint: 'Tampilkan pengumuman sebagai notifikasi browser selama Neftis terbuka.',
    pinned: 'Disematkan',
  },
} as const;

export default function AnnouncementStrip({ variant = 'workspace' }: { variant?: 'workspace' | 'chat' }) {
  const { locale } = useLocale();
  const t = copy[locale === 'id' ? 'id' : 'en'];
  const [items, setItems] = useState<Announcement[]>([]);
  const [index, setIndex] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const [dismissed, setDismissed] = useState<string[]>([]);
  const [permission, setPermission] = useState<NotificationPermissionState>('default');
  const [claiming, setClaiming] = useState(false);
  const [claimMessages, setClaimMessages] = useState<Record<string, { ok: boolean; text: string }>>({});
  const notifiedRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    notifiedRef.current = new Set(readIds(NOTIFIED_KEY));
    const hydrate = () => {
      setDismissed(readIds(DISMISS_KEY));
      setPermission(notificationPermission());
    };
    const timer = window.setTimeout(hydrate, 0);
    const onPermission = () => setPermission(notificationPermission());
    window.addEventListener('neftis:notifications-changed', onPermission);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('neftis:notifications-changed', onPermission);
    };
  }, []);

  const load = useCallback(async () => {
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
    try {
      const response = await fetch('/api/announcements', { credentials: 'same-origin', cache: 'no-store' });
      if (!response.ok) { setItems([]); return; }
      const data = (await response.json()) as ApiResponse;
      const list = data.ready === false || !Array.isArray(data.announcements) ? [] : data.announcements;
      setItems(list);
      if (notificationPermission() === 'granted') {
        const fresh = list.filter((item) => !notifiedRef.current.has(item.id)).slice(0, 3);
        for (const item of fresh) {
          const shown = await showLocalNotification('Neftis · ' + item.title, {
            body: item.excerpt || item.body.slice(0, 160),
            tag: 'neftis-announcement-' + item.id,
            url: item.hasGift ? '/ai#pengumuman' : '/ai',
          });
          if (shown) {
            notifiedRef.current.add(item.id);
            writeIds(NOTIFIED_KEY, Array.from(notifiedRef.current));
          }
        }
      }
    } catch { /* keep the latest list; the strip stays out of the way */ }
  }, []);

  useEffect(() => {
    const first = window.setTimeout(() => { void load(); }, 0);
    const timer = window.setInterval(() => { void load(); }, 60000);
    const onFocus = () => { void load(); };
    const onVisible = () => { if (document.visibilityState === 'visible') void load(); };
    const onPermissionChanged = () => { setPermission(notificationPermission()); void load(); };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('neftis:notifications-changed', onPermissionChanged);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(timer);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('neftis:notifications-changed', onPermissionChanged);
    };
  }, [load]);

  const visible = useMemo(() => items.filter((item) => !dismissed.includes(item.id)), [items, dismissed]);
  const activeIndex = visible.length ? Math.min(index, visible.length - 1) : 0;
  const current = visible[activeIndex];

  if (!current) return null;

  const close = () => {
    const next = Array.from(new Set([...readIds(DISMISS_KEY), current.id]));
    writeIds(DISMISS_KEY, next);
    setDismissed(next);
    setExpanded(false);
    setIndex((value) => Math.min(value, Math.max(0, visible.length - 2)));
  };

  const claim = async () => {
    if (claiming || current.claimed) return;
    setClaiming(true);
    try {
      const response = await fetch('/api/announcements/' + encodeURIComponent(current.id) + '/claim', {
        method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: '{}',
      });
      const data = (await response.json().catch(() => ({}))) as { ok?: boolean; alreadyClaimed?: boolean; message?: string; error?: string };
      if (!response.ok || !data.ok) {
        setClaimMessages((prev) => ({ ...prev, [current.id]: { ok: false, text: data.error || (locale === 'id' ? 'API key gagal diambil. Coba lagi.' : 'Could not claim the API key. Try again.') } }));
        return;
      }
      const text = data.message || (locale === 'id' ? 'API key tersimpan ke koneksi AI kamu.' : 'API key saved to your AI connections.');
      setClaimMessages((prev) => ({ ...prev, [current.id]: { ok: true, text } }));
      setItems((prev) => prev.map((item) => item.id === current.id ? { ...item, claimed: true } : item));
    } catch {
      setClaimMessages((prev) => ({ ...prev, [current.id]: { ok: false, text: locale === 'id' ? 'Tidak dapat terhubung ke server.' : 'Could not reach the server.' } }));
    } finally { setClaiming(false); }
  };

  const enableNotifications = async () => {
    const result = await requestNotificationPermission();
    setPermission(result);
  };

  const message = claimMessages[current.id];
  const claimLimitText = current.giftClaimLimit && current.giftClaimLimit > 0 ? t.limit.replace('{n}', String(current.giftClaimLimit)) : t.unlimited;

  return (
    <section className={'announce-strip announce-' + variant + (expanded ? ' is-open' : '')} aria-label={t.label}>
      <div className='announce-bar'>
        <span className='announce-icon' aria-hidden='true'><Icon name='speakerphone' /></span>
        <div className='announce-copy'>
          <div className='announce-title-row'>
            <strong>{current.title}</strong>
            {current.pinned && <span className='announce-pin'>{t.pinned}</span>}
            {current.hasGift && <span className='announce-gift-tag'><Icon name='gift' />{current.giftLabel || current.giftModel || t.gift}</span>}
          </div>
          <p>{current.excerpt}</p>
        </div>
        <div className='announce-actions'>
          {visible.length > 1 && (
            <span className='announce-pager'>
              <button type='button' aria-label={t.prev} title={t.prev} onClick={() => { setIndex((activeIndex - 1 + visible.length) % visible.length); setExpanded(false); }}><Icon name='chevron-left' /></button>
              <small>{activeIndex + 1}/{visible.length}</small>
              <button type='button' aria-label={t.next} title={t.next} onClick={() => { setIndex((activeIndex + 1) % visible.length); setExpanded(false); }}><Icon name='chevron-right' /></button>
            </span>
          )}
          {permission === 'default' && (
            <button type='button' className='announce-icon-btn announce-bell' aria-label={t.notifyOn} title={t.notifyHint} onClick={enableNotifications}><Icon name='bell' /></button>
          )}
          <button type='button' className='announce-detail-btn' aria-expanded={expanded} onClick={() => setExpanded((value) => !value)}>
            {expanded ? t.hide : t.details}
          </button>
          <button type='button' className='announce-icon-btn' aria-label={t.close} title={t.close} onClick={close}><Icon name='x' /></button>
        </div>
      </div>
      {expanded && (
        <div className='announce-body'>
          <p>{current.body}</p>
          {current.hasGift && (
            <div className='announce-gift'>
              <div className='announce-gift-head'>
                <span className='announce-gift-icon'><Icon name='key' /></span>
                <div>
                  <strong>{current.giftLabel || t.gift}</strong>
                  <small>{[current.giftModel, current.giftHost, claimLimitText].filter(Boolean).join(' · ')}</small>
                </div>
              </div>
              <div className='announce-gift-actions'>
                {current.claimed ? (
                  <Link href='/providers' className='announce-claim-link'>{t.claimedLink} <Icon name='chevron-right' /></Link>
                ) : (
                  <button type='button' className='announce-claim-btn' disabled={claiming} onClick={claim}>
                    <Icon name='gift' />{claiming ? t.claiming : t.claim}
                  </button>
                )}
              </div>
            </div>
          )}
          {message && <p className={'announce-message ' + (message.ok ? 'is-ok' : 'is-err')} role='status'>{message.text}</p>}
        </div>
      )}
    </section>
  );
}
