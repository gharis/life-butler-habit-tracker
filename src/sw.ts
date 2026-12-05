import { clientsClaim } from 'workbox-core';
import { cleanupOutdatedCaches, createHandlerBoundToURL, precacheAndRoute } from 'workbox-precaching';
import { NavigationRoute, registerRoute } from 'workbox-routing';

const sw = self as unknown as {
  __WB_MANIFEST: Array<{ url: string; revision: string | null }>;
  skipWaiting: () => Promise<void>;
  registration: ServiceWorkerRegistration;
  clients: {
    matchAll: (opts?: { type?: string; includeUncontrolled?: boolean }) => Promise<Array<{ focus?: () => Promise<any> }>>;
    openWindow: (url: string) => Promise<any>;
  };
  addEventListener: (type: string, listener: (event: any) => void) => void;
};

sw.skipWaiting();
clientsClaim();

cleanupOutdatedCaches();
precacheAndRoute((self as any).__WB_MANIFEST);

const navHandler = createHandlerBoundToURL('/index.html');
registerRoute(new NavigationRoute(navHandler));

sw.addEventListener('message', (event: any) => {
  if (event.data?.type === 'SKIP_WAITING') {
    sw.skipWaiting();
  }
  if (event.data?.type === 'SHOW_HABIT_NOTIFICATION') {
    const { title, body } = event.data.payload;
    event.waitUntil(
      sw.registration.showNotification(title, {
        body,
        icon: '/icons/pwa-192x192.png',
        badge: '/icons/pwa-192x192.png',
        tag: 'life-butler-daily-checkin',
      })
    );
  }
});

sw.addEventListener('notificationclick', (event: any) => {
  event.notification.close();
  event.waitUntil(
    sw.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if (typeof client.focus === 'function') return client.focus();
      }
      return sw.clients.openWindow('/');
    })
  );
});

sw.addEventListener('periodicsync', (event: any) => {
  if (event.tag === 'habit-evening-check') {
    event.waitUntil(
      sw.registration.showNotification('Life Butler Check-in', {
        body: 'Open Life Butler to review and log your habits for today.',
        icon: '/icons/pwa-192x192.png',
        tag: 'life-butler-periodic-checkin',
      })
    );
  }
});

sw.addEventListener('push', (event: any) => {
  if (!event.data) return;
  const payload = event.data.json();
  event.waitUntil(
    sw.registration.showNotification(payload.title || 'Life Butler Reminder', {
      body: payload.body || 'Time for your daily habit check-in.',
      icon: '/icons/pwa-192x192.png',
      tag: 'life-butler-push',
    })
  );
});