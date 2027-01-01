/* روزنامة — service worker: أوفلاين + تحديث الصفحات من الشبكة الأول */
var CACHE = 'roznama-v14';
var ASSETS = ['./', './index.html', './calendar.html', './progress.html', './khatma.html', './money.html',
              './lists.html', './trips.html', './courses.html', './english.html', './more.html',
              './style.css', './core.js', './app.js', './pages.js', './data.js', './courses-data.js', './english-data.js',
              './pwa.js', './manifest.json',
              './el-messiri-ar.woff2', './el-messiri-lat.woff2', './digits.woff2', './board.jpg',
              './icons/icon-192.png', './icons/icon-512.png',
              './icons/icon-maskable-192.png', './icons/icon-maskable-512.png',
              './icons/apple-touch-icon.png'];

self.addEventListener('install', function (e) {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return Promise.all(ASSETS.map(function (u) {
      return c.add(new Request(u, { cache: 'reload' })).catch(function () {});
    }));
  }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

function put(req, res) {
  if (!res || !res.ok || res.type === 'opaque') return res;
  var copy = res.clone();
  caches.open(CACHE).then(function (c) { c.put(req, copy); });
  return res;
}

/* الصفحات: الشبكة الأول، ولو مفيش نت نعرض النسخة المحفوظة (عشان التحديثات توصل) */
function page(e) {
  return fetch(e.request).then(function (res) {
    return put(e.request, res);
  }).catch(function () {
    return caches.match(e.request).then(function (hit) {
      return hit || caches.match('./index.html');
    });
  });
}

/* الملفات الثابتة: نعرض المحفوظ بسرعة ونحدّثه في الخلفية */
function asset(e) {
  return caches.match(e.request).then(function (hit) {
    var net = fetch(e.request).then(function (res) { return put(e.request, res); }).catch(function () { return null; });
    if (hit) { e.waitUntil(net); return hit; }
    return net.then(function (res) { return res || caches.match('./index.html'); });
  });
}

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (req.mode === 'navigate') { e.respondWith(page(e)); return; }
  e.respondWith(asset(e));
});
