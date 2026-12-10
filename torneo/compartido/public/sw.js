// Service worker propio y chico (<= 80 lineas), con lista de exclusion explicita.
// Causa de E01 en ruta-2027: el SW interceptaba rutas que no debia. Aca NUNCA toca:
//   - nada que no sea GET del mismo origen (Booking, WhatsApp, etc. no pasan por aca),
//   - /ir, /api y /version (siempre van a la red).
const VERSION = 'ruta-sw-1';
const PRECARGA = ['./', './datos/escapadas.json', './datos/rutas.json', './datos/cotizaciones.json', './manifest.webmanifest'];
const NUNCA = [/^\/ir(\/|$)/, /^\/api(\/|$)/, /^\/version$/];

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(VERSION);
    let extra = [];
    try { extra = await (await fetch('./precarga.json', { cache: 'no-store' })).json(); } catch { /* en desarrollo no existe */ }
    await c.addAll([...new Set([...PRECARGA, ...extra])]);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (NUNCA.some((re) => re.test(url.pathname))) return;

  if (req.mode === 'navigate') {
    // Red primero (para ver siempre lo ultimo); sin red, el shell guardado.
    e.respondWith(
      fetch(req).then((r) => { guardar(req, r.clone()); return r; })
        .catch(() => caches.match(req).then((r) => r || caches.match('./'))),
    );
    return;
  }
  // Archivos: lo guardado al instante y se refresca de fondo.
  e.respondWith(
    caches.match(req).then((guardado) => {
      const red = fetch(req).then((r) => { if (r.ok) guardar(req, r.clone()); return r; });
      return guardado || red;
    }),
  );
});

function guardar(req, resp) {
  if (resp.ok) caches.open(VERSION).then((c) => c.put(req, resp));
}
