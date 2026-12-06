'use strict';
const CACHE_NAME = 'mmd-offline-v5';
const ASSETS = [
  './',
  './mmd.html',
  './index.html',
  './styles.css',
  './manifest.json',
  './icon.svg',
  './storage.js',
  './illustrations.js',
  './safety.js',
  './timers.js',
  './report.js',
  './views.js',
  './app.js'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(
      keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key))
    )).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  event.respondWith(
    caches.match(event.request).then(cached => cached || fetch(event.request))
  );
});
