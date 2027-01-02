'use client';

export type NotificationPermissionState = 'unsupported' | NotificationPermission;

export function notificationPermission(): NotificationPermissionState {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  return Notification.permission;
}

export async function requestNotificationPermission(): Promise<NotificationPermissionState> {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  try {
    const result = await Notification.requestPermission();
    window.dispatchEvent(new CustomEvent('neftis:notifications-changed'));
    return result;
  } catch {
    return Notification.permission;
  }
}

export async function showLocalNotification(title: string, options: { body?: string; tag?: string; url?: string } = {}): Promise<boolean> {
  if (notificationPermission() !== 'granted') return false;
  const payload: NotificationOptions = {
    body: options.body || '',
    icon: '/icons/icon-192.png',
    badge: '/icons/icon-192.png',
    tag: options.tag || 'neftis-announcement',
    data: { url: options.url || '/ai' },
  };
  try {
    if ('serviceWorker' in navigator) {
      const registration = await Promise.race([
        navigator.serviceWorker.ready,
        new Promise<null>((resolve) => window.setTimeout(() => resolve(null), 2500)),
      ]);
      if (registration) {
        await registration.showNotification(title, payload);
        return true;
      }
    }
    new Notification(title, payload);
    return true;
  } catch {
    try {
      new Notification(title, payload);
      return true;
    } catch {
      return false;
    }
  }
}
