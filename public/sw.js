'use strict';

// Minimal service worker to enable PWA installation ("Add to Home Screen").
// Network requests always go straight to LAN so downloads stay instant and fresh.
self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', () => {
  // Pass through all requests directly to the LAN server.
});
