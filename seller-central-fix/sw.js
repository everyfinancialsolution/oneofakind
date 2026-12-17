/* ONE OF A KIND - Progressive Web App Service Worker
   =====================================================
   - Full app shell precached for instant offline loading
   - All pages cached with network-first strategy
   - Images cached for offline browsing (max 200)
   - API calls cached for offline product viewing
   - Background sync for offline actions

   Bump V on every release; old caches are deleted on activate. */

const V = 'ook-site-v106';
const IMG = 'ook-img-v2';
const API = 'ook-api-v2';
const KEEP = [V, IMG, API];

// Core app shell - always cached first
const APP_SHELL = [
  '/',
  '/index.html',
  '/shop.html',
  '/offline.html',
  '/500.html',
  '/assets/app.css',
  '/assets/app.js',
  '/assets/i18n.js',
  '/assets/site-data.js',
  '/assets/backend-config.js',
  '/assets/seller-central.css',
  '/assets/sc-mobile.css',
  '/assets/sc-light.css',
  '/assets/pwa-install.js',
  '/assets/staff.css',
  '/manifest-seller.webmanifest',
  '/manifest-admin.webmanifest',
  '/assets/sc-listing.js',
  '/assets/collection-hero.css',
  '/assets/pwa-mobile.css',
  '/assets/pwa-mobile.js',
  '/assets/fonts/font-0.woff2',
  '/assets/fonts/font-1.woff2',
  '/favicon.svg',
  '/assets/icon-192.png',
  '/assets/icon-512.png',
  '/manifest.webmanifest'
];

// All pages to cache for full offline experience
const ALL_PAGES = [
  '/shop-women.html',
  '/shop-men.html',
  '/shop-kids.html',
  '/shop-vintage.html',
  '/shop-gems-stones.html',
  '/flagship-store.html',
  '/off-price.html',
  '/seller-central.html',
  '/sell.html',
  '/saved.html',
  '/orders.html',
  '/account.html',
  '/rewards.html',
  '/membership.html',
  '/brands.html',
  '/grade-guide.html',
  '/how-it-works.html',
  '/how-to-sell.html',
  '/shipping.html',
  '/returns.html',
  '/auctions.html',
  '/live.html',
  '/gift-cards.html',
  '/about.html',
  '/help.html',
  '/contact.html',
  '/privacy.html',
  '/terms.html',
  '/cookies.html'
];

// Install: cache app shell immediately
self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(V).then(cache =>
      Promise.all([
        ...APP_SHELL.map(url => cache.add(url).catch(() => {})),
        ...ALL_PAGES.map(url => cache.add(url).catch(() => {}))
      ])
    ).then(() => self.skipWaiting())
  );
});

// Activate: clean old caches and take control
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => !KEEP.includes(k)).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

// Trim cache to max items
async function trim(name, max) {
  const cache = await caches.open(name);
  const keys = await cache.keys();
  for (let i = 0; i < keys.length - max; i++) {
    await cache.delete(keys[i]);
  }
}

// Fetch handler with smart caching strategies
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // Leave other origins (CDNs, fonts, analytics) to the browser. The worker's CSP connect-src does not
  // allow them, so fetching them here fails and breaks module imports ("Importing a module script failed").
  if (url.origin !== location.origin && !/\.supabase\.co$/.test(url.hostname)) return;

  // Images: cache first, then network (max 200 images)
  if (req.destination === 'image' && /^https?:$/.test(url.protocol)) {
    e.respondWith(
      caches.open(IMG).then(cache =>
        cache.match(req).then(cached => {
          if (cached) return cached;
          return fetch(req).then(res => {
            if (res.ok || res.type === 'opaque') {
              cache.put(req, res.clone());
              trim(IMG, 200);
            }
            return res;
          });
        })
      ).catch(() => Response.error())
    );
    return;
  }

  // Fonts: cache first (long-lived)
  if (req.destination === 'font') {
    e.respondWith(
      caches.open(V).then(cache =>
        cache.match(req).then(cached =>
          cached || fetch(req).then(res => {
            if (res.ok) cache.put(req, res.clone());
            return res;
          })
        )
      ).catch(() => caches.match(req))
    );
    return;
  }

  // CSS/JS: stale-while-revalidate
  if (req.destination === 'style' || req.destination === 'script') {
    e.respondWith(
      caches.open(V).then(cache =>
        cache.match(req).then(cached => {
          const fetchPromise = fetch(req).then(res => {
            if (res.ok) cache.put(req, res.clone());
            return res;
          });
          return cached || fetchPromise;
        })
      ).catch(() => caches.match(req))
    );
    return;
  }

  // Supabase API: network first, cache fallback for public reads
  if (/\.supabase\.co$/.test(url.hostname) && /^\/rest\/v1\//.test(url.pathname)) {
    const apikey = req.headers.get('apikey');
    const auth = req.headers.get('authorization');
    const isPublic = apikey && auth === 'Bearer ' + apikey;
    if (!isPublic) return;

    e.respondWith(
      fetch(req).then(res => {
        if (res.ok) {
          const clone = res.clone();
          caches.open(API).then(cache => {
            cache.put(req, clone);
            trim(API, 100);
          });
        }
        return res;
      }).catch(() => caches.match(req).then(m => m || Response.error()))
    );
    return;
  }

  // Skip cross-origin requests
  if (url.origin !== location.origin) return;

  // HTML pages: network first, cache fallback, offline.html as last resort
  if (req.mode === 'navigate' || req.destination === 'document') {
    e.respondWith(
      fetch(req).then(res => {
        if (res.ok && res.type === 'basic') {
          const clone = res.clone();
          caches.open(V).then(cache => cache.put(req, clone));
        }
        return res;
      }).catch(() =>
        caches.match(req, { ignoreSearch: true })
          .then(cached => cached || caches.match('/offline.html'))
      )
    );
    return;
  }

  // Other same-origin requests: network first
  e.respondWith(
    fetch(req).then(res => {
      if (res.ok && res.type === 'basic') {
        const clone = res.clone();
        caches.open(V).then(cache => cache.put(req, clone));
      }
      return res;
    }).catch(() => caches.match(req).then(m => m || Response.error()))
  );
});

// Background sync for offline actions (future use)
self.addEventListener('sync', e => {
  if (e.tag === 'sync-saved-items') {
    e.waitUntil(syncSavedItems());
  }
});

async function syncSavedItems() {
  console.log('[SW] Syncing saved items...');
}

// Push notifications (future use)
self.addEventListener('push', e => {
  if (!e.data) return;
  const data = e.data.json();
  e.waitUntil(
    self.registration.showNotification(data.title || 'ONE OF A KIND', {
      body: data.body || 'New items just dropped!',
      icon: '/assets/icon-192.png',
      badge: '/assets/icon-72.png',
      tag: data.tag || 'ook-notification',
      data: { url: data.url || '/' }
    })
  );
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(
    clients.matchAll({ type: 'window' }).then(list => {
      const url = e.notification.data?.url || '/';
      for (const client of list) {
        if (client.url === url && 'focus' in client) return client.focus();
      }
      if (clients.openWindow) return clients.openWindow(url);
    })
  );
});
