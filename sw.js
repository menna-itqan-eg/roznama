var CACHE = 'roznama-v10';
var ASSETS = ['./', './index.html', './progress.html', './khatma.html', './money.html',
              './lists.html', './trips.html', './courses.html', './english.html', './more.html',
              './style.css', './core.js', './app.js', './pages.js', './data.js', './courses-data.js', './english-data.js',
              './el-messiri-ar.woff2', './el-messiri-lat.woff2', './digits.woff2', './board.jpg'];
self.addEventListener('install', function (e) {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(ASSETS); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request).then(function (hit) {
    return hit || fetch(e.request).then(function (res) {
      var copy = res.clone();
      caches.open(CACHE).then(function (c) { c.put(e.request, copy); });
      return res;
    }).catch(function () { return caches.match('./index.html'); });
  }));
});
