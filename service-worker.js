// Dhan Guru Service Worker
const CACHE_NAME = 'dhanguru-cache-v1';
const ASSETS_TO_CACHE = [
  '/',
  '/index.html',
  '/privacy.html',
  '/terms.html',
  '/rewards-policy.html',
  '/404.html',
  '/500.html',
  '/styles.css',
  '/main.js',
  '/favicon.svg',
  '/manifest.json',
  '/images/dhan-guru-logo.svg',
  '/images/app-mockup.svg',
  '/images/icons/quiz-icon.svg',
  '/images/icons/video-icon.svg',
  '/images/icons/refer-icon.svg',
  '/images/icons/secure-icon.svg',
  '/images/icons/gift-card.svg',
  '/images/icons/mobile-recharge.svg',
  '/images/icons/coupons.svg',
  '/images/screenshots/screenshot1.svg',
  '/images/screenshots/screenshot2.svg',
  '/images/screenshots/screenshot3.svg',
  '/images/screenshots/screenshot4.svg',
  'https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;700&family=Roboto:wght@400;500&display=swap'
];

// Install event - cache assets
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => {
        return cache.addAll(ASSETS_TO_CACHE);
      })
      .then(() => self.skipWaiting())
  );
});

// Activate event - clean up old caches
self.addEventListener('activate', event => {
  const currentCaches = [CACHE_NAME];
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return cacheNames.filter(cacheName => !currentCaches.includes(cacheName));
    }).then(cachesToDelete => {
      return Promise.all(cachesToDelete.map(cacheToDelete => {
        return caches.delete(cacheToDelete);
      }));
    }).then(() => self.clients.claim())
  );
});

// Fetch event - serve from cache, fall back to network
self.addEventListener('fetch', event => {
  // Skip cross-origin requests
  if (event.request.url.startsWith(self.location.origin) || 
      event.request.url.includes('fonts.googleapis.com')) {
    event.respondWith(
      caches.match(event.request)
        .then(cachedResponse => {
          if (cachedResponse) {
            return cachedResponse;
          }
          
          return fetch(event.request).then(response => {
            // Don't cache non-successful responses or non-GET requests
            if (!response || response.status !== 200 || event.request.method !== 'GET') {
              return response;
            }
            
            // Clone the response as it can only be consumed once
            const responseToCache = response.clone();
            
            caches.open(CACHE_NAME)
              .then(cache => {
                cache.put(event.request, responseToCache);
              });
              
            return response;
          });
        })
        .catch(() => {
          // If both cache and network fail, serve offline page for HTML requests
          if (event.request.headers.get('accept').includes('text/html')) {
            return caches.match('/404.html');
          }
        })
    );
  }
});

// Handle offline analytics
const offlineAnalytics = [];

self.addEventListener('sync', event => {
  if (event.tag === 'sync-analytics') {
    event.waitUntil(syncAnalytics());
  }
});

function syncAnalytics() {
  if (offlineAnalytics.length > 0) {
    // Send stored analytics data
    const data = [...offlineAnalytics];
    offlineAnalytics.length = 0;
    
    return fetch('/analytics', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify(data)
    });
  }
  return Promise.resolve();
}

// Push notification support
self.addEventListener('push', event => {
  const data = event.data.json();
  
  const options = {
    body: data.body,
    icon: '/favicon.svg',
    badge: '/favicon.svg',
    data: {
      url: data.url || '/'
    }
  };
  
  event.waitUntil(
    self.registration.showNotification('Dhan Guru', options)
  );
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  
  event.waitUntil(
    clients.openWindow(event.notification.data.url)
  );
});