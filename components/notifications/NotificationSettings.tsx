'use client';

import { useEffect, useState } from 'react';
import { Icon } from '@/components/chat/icons';
import { useLocale } from '@/components/i18n/LocaleProvider';
import { notificationPermission, requestNotificationPermission, showLocalNotification, type NotificationPermissionState } from './notify';

const copy = {
  en: {
    unsupported: 'This browser does not support notifications.',
    grantedTitle: 'Browser notifications are on',
    grantedBody: 'New announcements appear as notifications while Neftis is open in a tab or installed app. There is no background push when Neftis is closed.',
    defaultTitle: 'Get announcement notifications',
    defaultBody: 'Allow Neftis to show announcements as browser notifications. Permission is only requested when you press the button.',
    deniedTitle: 'Notifications are blocked',
    deniedBody: 'Open the site permissions in your browser settings and allow notifications for Neftis, then refresh this page.',
    enable: 'Allow notifications', sending: 'Sending…', test: 'Send test notification',
    testSent: 'Test notification sent. Check your system notification area.', testFailed: 'Could not send the test notification.',
    open: 'Open', close: 'Close',
  },
  id: {
    unsupported: 'Browser ini tidak mendukung notifikasi.',
    grantedTitle: 'Notifikasi browser aktif',
    grantedBody: 'Pengumuman baru tampil sebagai notifikasi selama Neftis terbuka di tab atau aplikasi terpasang. Tidak ada push latar saat Neftis ditutup.',
    defaultTitle: 'Dapatkan notifikasi pengumuman',
    defaultBody: 'Izinkan Neftis menampilkan pengumuman sebagai notifikasi browser. Izin hanya diminta saat kamu menekan tombol.',
    deniedTitle: 'Notifikasi diblokir',
    deniedBody: 'Buka izin situs di pengaturan browser, izinkan notifikasi untuk Neftis, lalu muat ulang halaman ini.',
    enable: 'Izinkan notifikasi', sending: 'Mengirim…', test: 'Kirim notifikasi uji',
    testSent: 'Notifikasi uji terkirim. Cek area notifikasi perangkatmu.', testFailed: 'Notifikasi uji gagal dikirim.',
    open: 'Buka', close: 'Tutup',
  },
} as const;

export default function NotificationSettings() {
  const { locale } = useLocale();
  const t = copy[locale === 'id' ? 'id' : 'en'];
  const [permission, setPermission] = useState<NotificationPermissionState>('default');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    const sync = () => setPermission(notificationPermission());
    const timer = window.setTimeout(sync, 0);
    window.addEventListener('neftis:notifications-changed', sync);
    window.addEventListener('focus', sync);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('neftis:notifications-changed', sync);
      window.removeEventListener('focus', sync);
    };
  }, []);

  const enable = async () => {
    setBusy(true);
    const result = await requestNotificationPermission();
    setPermission(result);
    setBusy(false);
  };

  const sendTest = async () => {
    setBusy(true);
    setFeedback(null);
    const ok = await showLocalNotification('Neftis', {
      body: locale === 'id' ? 'Notifikasi uji berhasil. Pengumuman baru akan muncul seperti ini.' : 'Test notification works. New announcements will appear like this.',
      tag: 'neftis-test',
      url: '/ai',
    });
    setFeedback({ ok, text: ok ? t.testSent : t.testFailed });
    setBusy(false);
  };

  return (
    <div className='ns-notif'>
      <span className='ns-notif-icon' aria-hidden='true'><Icon name='bell' /></span>
      <div className='ns-notif-copy'>
        <strong>{permission === 'unsupported' ? t.unsupported : permission === 'granted' ? t.grantedTitle : permission === 'denied' ? t.deniedTitle : t.defaultTitle}</strong>
        {permission !== 'unsupported' && <p>{permission === 'granted' ? t.grantedBody : permission === 'denied' ? t.deniedBody : t.defaultBody}</p>}
        {feedback && <p className={'ns-notif-feedback ' + (feedback.ok ? 'is-ok' : 'is-err')} role='status'>{feedback.text}</p>}
      </div>
      {permission === 'default' && (
        <button type='button' className='ns-notif-btn' disabled={busy} onClick={enable}>
          <Icon name='bell' />{t.enable}
        </button>
      )}
      {permission === 'granted' && (
        <button type='button' className='ns-notif-btn is-quiet' disabled={busy} onClick={sendTest}>
          <Icon name='bell-ringing' />{busy ? t.sending : t.test}
        </button>
      )}
    </div>
  );
}
