/* MyIlmu service worker
   - Halaman (index.html, myaccount.html): rangkaian dahulu, simpanan sebagai sandaran luar talian.
     Ini memastikan kemas kini sampai kepada pelanggan lama sebaik sahaja mereka dalam talian.
   - Ikon dan manifest: simpanan dahulu.
   Tak perlu ubah fail ini bila kandungan berubah. Naikkan CACHE hanya jika senarai ASET berubah. */
const CACHE = 'myilmu-cache-v1';
const ASET = ['./', 'index.html', 'myaccount.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
const HALAMAN = /(^|\/)(index\.html|myaccount\.html)?$/;

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE)
      .then(c => Promise.allSettled(ASET.map(u => c.add(new Request(u, { cache: 'reload' })))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

async function rangkaianDahulu(req) {
  const c = await caches.open(CACHE);
  try {
    const r = await fetch(req, { cache: 'no-cache' });
    if (r && r.ok) c.put(req, r.clone());
    return r;
  } catch (err) {
    const hit = await c.match(req, { ignoreSearch: true });
    if (hit) return hit;
    if (req.mode === 'navigate') {
      const idx = await c.match('index.html');
      if (idx) return idx;
    }
    throw err;
  }
}

async function simpananDahulu(req) {
  const c = await caches.open(CACHE);
  const hit = await c.match(req);
  if (hit) return hit;
  const r = await fetch(req);
  if (r && r.ok) c.put(req, r.clone());
  return r;
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const u = new URL(req.url);
  if (u.origin !== self.location.origin) return;
  if (req.mode === 'navigate' || HALAMAN.test(u.pathname)) {
    e.respondWith(rangkaianDahulu(req));
  } else {
    e.respondWith(simpananDahulu(req));
  }
});
