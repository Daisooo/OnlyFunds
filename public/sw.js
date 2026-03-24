/// <reference lib="webworker" />

const CACHE_NAME = 'onlyfunds-v5';
const OFFLINE_URL = '/offline.html';

// Assets to cache immediately on install
const PRECACHE_ASSETS = [
  '/',
  '/offline.html',
  '/manifest.json',
  '/icons/icon-192x192.png',
  '/icons/icon-512x512.png',
  '/favicon.png',
  '/apple-touch-icon.png',
];

// Install event - cache essential assets
self.addEventListener('install', (event: ExtendableEvent) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log('[ServiceWorker] Precaching essential assets');
      return cache.addAll(PRECACHE_ASSETS);
    })
  );
  // Activate immediately
  (self as unknown as ServiceWorkerGlobalScope).skipWaiting();
});

// Activate event - clean old caches
self.addEventListener('activate', (event: ExtendableEvent) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames
          .filter((cacheName) => cacheName !== CACHE_NAME)
          .map((cacheName) => {
            console.log('[ServiceWorker] Removing old cache:', cacheName);
            return caches.delete(cacheName);
          })
      );
    })
  );
  // Take control of all clients immediately
  (self as unknown as ServiceWorkerGlobalScope).clients.claim();
});

// Fetch event - network first, fall back to cache
self.addEventListener('fetch', (event: FetchEvent) => {
  // Skip cross-origin requests
  if (!event.request.url.startsWith(self.location.origin)) {
    return;
  }

  // Skip non-GET requests
  if (event.request.method !== 'GET') {
    return;
  }

  // For navigation requests, use network-first strategy
  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          // Clone the response before caching
          const responseClone = response.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseClone);
          });
          return response;
        })
        .catch(() => {
          // Network failed, try cache
          return caches.match(event.request).then((cachedResponse) => {
            if (cachedResponse) {
              return cachedResponse;
            }
            // Return offline page for navigation requests
            return caches.match(OFFLINE_URL) as Promise<Response>;
          });
        })
    );
    return;
  }

  // For other requests, use stale-while-revalidate strategy
  event.respondWith(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.match(event.request).then((cachedResponse) => {
        const fetchPromise = fetch(event.request)
          .then((networkResponse) => {
            // Update cache with new response
            cache.put(event.request, networkResponse.clone());
            return networkResponse;
          })
          .catch(() => {
            // Network failed, return cached response if available
            return cachedResponse;
          });

        // Return cached response immediately, update in background
        return cachedResponse || fetchPromise;
      });
    })
  );
});

// Handle background sync for offline payments
(self as unknown as ServiceWorkerGlobalScope).addEventListener('sync', (event: SyncEvent) => {
  if (event.tag === 'sync-payments') {
    event.waitUntil(
      // Sync payments when back online
      Promise.resolve(console.log('[ServiceWorker] Syncing payments...'))
    );
  }
});

// Handle push notifications (for future use)
(self as unknown as ServiceWorkerGlobalScope).addEventListener('push', (event: PushEvent) => {
  if (event.data) {
    const data = event.data.json();
    const options = {
      body: data.body,
      icon: '/icons/icon-192x192.png',
      badge: '/icons/icon-72x72.png',
      vibrate: [100, 50, 100],
      data: {
        url: data.url || '/',
      },
    };
    
    event.waitUntil(
      (self as unknown as ServiceWorkerGlobalScope).registration.showNotification(
        data.title || 'Ipon & Lending Tracker',
        options
      )
    );
  }
});

// Handle notification click
(self as unknown as ServiceWorkerGlobalScope).addEventListener('notificationclick', (event: NotificationEvent) => {
  event.notification.close();
  
  event.waitUntil(
    (self as unknown as ServiceWorkerGlobalScope).clients.matchAll().then((clientList) => {
      // If a window is already open, focus it
      for (const client of clientList) {
        if (client.url === event.notification.data.url && 'focus' in client) {
          return client.focus();
        }
      }
      // Otherwise open a new window
      if ((self as unknown as ServiceWorkerGlobalScope).clients.openWindow) {
        return (self as unknown as ServiceWorkerGlobalScope).clients.openWindow(
          event.notification.data.url
        );
      }
      return Promise.resolve();
    })
  );
});

export {};
