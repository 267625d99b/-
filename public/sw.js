// Service Worker للتطبيق
const CACHE_NAME = 'driver-management-v2.0.0';
const STATIC_CACHE = 'static-v2.0.0';
const DYNAMIC_CACHE = 'dynamic-v2.0.0';
const API_CACHE = 'api-v2.0.0';

// الملفات الثابتة للتخزين المؤقت
const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/offline.html'
];

// تثبيت Service Worker
self.addEventListener('install', (event) => {
  console.log('[SW] Installing Service Worker...');
  event.waitUntil(
    caches.open(STATIC_CACHE)
      .then((cache) => {
        console.log('[SW] Caching static assets');
        return cache.addAll(STATIC_ASSETS);
      })
      .then(() => self.skipWaiting())
  );
});

// تفعيل Service Worker
self.addEventListener('activate', (event) => {
  console.log('[SW] Activating Service Worker...');
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames
          .filter((name) => name !== STATIC_CACHE && name !== DYNAMIC_CACHE && name !== API_CACHE)
          .map((name) => {
            console.log('[SW] Deleting old cache:', name);
            return caches.delete(name);
          })
      );
    }).then(() => self.clients.claim())
  );
});

// استراتيجية التخزين المؤقت
const cacheStrategies = {
  // Cache First - للملفات الثابتة
  cacheFirst: async (request) => {
    const cached = await caches.match(request);
    if (cached) return cached;
    
    try {
      const response = await fetch(request);
      if (response.ok) {
        const cache = await caches.open(STATIC_CACHE);
        cache.put(request, response.clone());
      }
      return response;
    } catch (error) {
      return caches.match('/offline.html');
    }
  },

  // Network First - للـ API
  networkFirst: async (request) => {
    try {
      const response = await fetch(request);
      if (response.ok) {
        const cache = await caches.open(API_CACHE);
        // Clone response before caching
        const responseToCache = response.clone();
        cache.put(request, responseToCache);
      }
      return response;
    } catch (error) {
      const cached = await caches.match(request);
      if (cached) return cached;
      
      // إرجاع استجابة فارغة للـ API
      return new Response(JSON.stringify({ 
        error: 'offline',
        message: 'لا يوجد اتصال بالإنترنت',
        cached: false 
      }), {
        headers: { 'Content-Type': 'application/json' }
      });
    }
  },

  // Stale While Revalidate - للمحتوى الديناميكي
  staleWhileRevalidate: async (request) => {
    const cachedResponse = await caches.match(request);
    
    const networkPromise = fetch(request)
      .then(async (networkResponse) => {
        if (networkResponse && networkResponse.ok) {
          const responseClone = networkResponse.clone();
          caches.open(DYNAMIC_CACHE).then((cache) => {
            cache.put(request, responseClone);
          });
        }
        return networkResponse;
      })
      .catch(() => cachedResponse);

    return cachedResponse || networkPromise;
  }
};

// معالجة الطلبات
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // تجاهل طلبات chrome-extension
  if (url.protocol === 'chrome-extension:') return;

  // تجاهل طلبات POST, PUT, DELETE - لا يمكن تخزينها
  if (request.method !== 'GET') return;

  // طلبات API
  if (url.pathname.startsWith('/api/')) {
    event.respondWith(cacheStrategies.networkFirst(request));
    return;
  }

  // الصور والملفات الثابتة
  if (request.destination === 'image' || 
      url.pathname.match(/\.(js|css|woff2?|ttf|eot)$/)) {
    event.respondWith(cacheStrategies.cacheFirst(request));
    return;
  }

  // صفحات HTML
  if (request.mode === 'navigate') {
    event.respondWith(cacheStrategies.networkFirst(request));
    return;
  }

  // باقي الطلبات
  event.respondWith(cacheStrategies.staleWhileRevalidate(request));
});

// مزامنة الخلفية
self.addEventListener('sync', (event) => {
  console.log('[SW] Background sync:', event.tag);
  
  if (event.tag === 'sync-pending-requests') {
    event.waitUntil(syncPendingRequests());
  }
});

// معالجة الطلبات المعلقة
async function syncPendingRequests() {
  try {
    const cache = await caches.open('pending-requests');
    const requests = await cache.keys();
    
    for (const request of requests) {
      try {
        const cachedResponse = await cache.match(request);
        const data = await cachedResponse.json();
        
        await fetch(data.url, {
          method: data.method,
          headers: data.headers,
          body: JSON.stringify(data.body)
        });
        
        await cache.delete(request);
        console.log('[SW] Synced request:', data.url);
      } catch (error) {
        console.error('[SW] Failed to sync request:', error);
      }
    }
  } catch (error) {
    console.error('[SW] Sync failed:', error);
  }
}

// الإشعارات
self.addEventListener('push', (event) => {
  console.log('[SW] Push received:', event);
  
  const data = event.data?.json() || {
    title: 'نظام إدارة السائقين',
    body: 'لديك إشعار جديد',
    icon: '/icons/icon-192x192.png'
  };

  event.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body,
      icon: data.icon || '/icons/icon-192x192.png',
      badge: '/icons/badge.png',
      vibrate: [100, 50, 100],
      data: data.data,
      actions: data.actions || []
    })
  );
});

// النقر على الإشعار
self.addEventListener('notificationclick', (event) => {
  console.log('[SW] Notification clicked:', event);
  event.notification.close();

  const urlToOpen = event.notification.data?.url || '/';

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true })
      .then((windowClients) => {
        for (const client of windowClients) {
          if (client.url === urlToOpen && 'focus' in client) {
            return client.focus();
          }
        }
        return clients.openWindow(urlToOpen);
      })
  );
});

// رسائل من التطبيق
self.addEventListener('message', (event) => {
  console.log('[SW] Message received:', event.data);
  
  if (event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
  
  if (event.data.type === 'CACHE_URLS') {
    event.waitUntil(
      caches.open(DYNAMIC_CACHE).then((cache) => {
        return cache.addAll(event.data.urls);
      })
    );
  }
});
