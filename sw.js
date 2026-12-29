// Copia guardada de asiabysele.com.ar para que abra rápido y no se caiga si falla la conexión.
var V = 'asb-v9';
var BASE = ['./', './index.html', './datos.js', './extra.js', './personaje.webp', './pelo-izq.webp', './pelo-der.webp', './ojos.webp', './fondo.webp', './selena.jpg', './petalos.js', './islas3d.js', './vistas.js', './cuenta.js', './404.html', './idols.js', './exhibicion.js', './exhibicion.css', './membresia.js'];
self.addEventListener('install', function (e) {
  self.skipWaiting();
  e.waitUntil(caches.open(V).then(function (c) { return Promise.all(BASE.map(function (u) { return c.add(u).catch(function () {}); })); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== V; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); }));
});
function guardar(req, res) { if (res && res.ok) { var c = res.clone(); caches.open(V).then(function (x) { x.put(req, c); }); } return res; }
self.addEventListener('fetch', function (e) {
  var r = e.request; if (r.method !== 'GET') return;
  var u = new URL(r.url);
  var mismo = u.origin === self.location.origin;
  var fuente = /^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if (!mismo && !fuente) return;
  if (mismo && (r.mode === 'navigate' || /\.(html|js)$/.test(u.pathname) || u.pathname === '/')) {
    // primero la red (para tener siempre lo último); si tarda más de 3 s o falla, la copia guardada
    e.respondWith(new Promise(function (ok) {
      var listo = false;
      var t = setTimeout(function () { caches.match(r).then(function (m) { if (m && !listo) { listo = true; ok(m); } }); }, 3000);
      fetch(r.url, { cache: 'no-cache', credentials: 'same-origin' }).then(function (res) { clearTimeout(t); guardar(r, res); if (!listo) { listo = true; ok(res); } })
        .catch(function () { clearTimeout(t); caches.match(r).then(function (m) { if (!listo) { listo = true; ok(m || caches.match('./index.html')); } }); });
    }));
    return;
  }
  // imágenes y tipografías: primero la copia guardada
  e.respondWith(caches.match(r).then(function (m) { return m || fetch(r).then(function (res) { return guardar(r, res); }); }));
});
