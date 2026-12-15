/* MyIlmu service worker v2
   - Semua halaman .html (index, myaccount, admin): rangkaian dahulu, simpanan sebagai sandaran luar talian.
     Kemas kini sampai kepada pelanggan lama sebaik sahaja mereka dalam talian.
     Jika rangkaian lambat (lebih 4 saat) dan ada salinan, salinan dipaparkan dahulu.
   - Ikon dan manifest: simpanan dahulu. Naikkan CACHE bila ikon atau manifest berubah.
   - Kunci simpanan = alamat tanpa ?query, supaya pautan kongsi (?fbclid=...) tidak menggandakan salinan. */
const CACHE = 'myilmu-cache-v2';
const AWALAN = 'myilmu-cache-';
const ASET = ['./', 'index.html', 'myaccount.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
const HALAMAN = /(^|\/)([^\/]*\.html)?$/;
const TEMPOH = 4000;

const kunci = (url) => { const u = new URL(url, self.location.href); return u.origin + u.pathname; };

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
      .then(ks => Promise.all(ks.filter(k => k.startsWith(AWALAN) && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

async function rangkaianDahulu(e, req) {
  const k = kunci(req.url);
  const c = await caches.open(CACHE);
  const ambil = fetch(req, { cache: 'no-cache' }).then(r => {
    if (r && r.status === 200 && r.type === 'basic') e.waitUntil(c.put(k, r.clone()).catch(() => {}));
    return r;
  });
  ambil.catch(() => {});
  try {
    return await Promise.race([ambil, new Promise((_, no) => setTimeout(() => no(new Error('lambat')), TEMPOH))]);
  } catch (err) {
    let hit = await c.match(k);
    if (!hit && req.mode === 'navigate') hit = (await c.match(kunci('index.html'))) || (await c.match(kunci('./')));
    if (hit) return hit;
    return ambil;
  }
}

async function simpananDahulu(e, req) {
  const k = kunci(req.url);
  const c = await caches.open(CACHE);
  const hit = await c.match(k);
  if (hit) return hit;
  const r = await fetch(req);
  if (r && r.status === 200 && r.type === 'basic') e.waitUntil(c.put(k, r.clone()).catch(() => {}));
  return r;
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || req.headers.has('range')) return;
  const u = new URL(req.url);
  if (u.origin !== self.location.origin) return;
  if (!u.pathname.startsWith(new URL(self.registration.scope).pathname)) return;
  if (req.mode === 'navigate' || HALAMAN.test(u.pathname)) e.respondWith(rangkaianDahulu(e, req));
  else e.respondWith(simpananDahulu(e, req));
});
