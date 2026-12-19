// Offline app shell. The list itself comes from Firebase (live) or
// localStorage (demo); this only caches the static files so the app
// opens instantly and works in a supermarket with bad reception.
var CACHE = 'family-groceries-v49';
var SHELL = [
  '.', 'index.html', 'styles.css',
  'firebase-config.js', 'js/logic.js', 'js/store.js', 'js/app.js',
  'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png'
];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(SHELL); })
    .then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; })
      .map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  var url = new URL(e.request.url);
  if (url.origin !== self.location.origin) return; // Firebase etc: network only
  // Network-first so updates land immediately; cache is the offline fallback.
  e.respondWith(
    fetch(e.request, { cache: 'no-store' }).then(function (res) {
      var copy = res.clone();
      caches.open(CACHE).then(function (c) { c.put(e.request, copy); });
      return res;
    }).catch(function () { return caches.match(e.request); })
  );
});
