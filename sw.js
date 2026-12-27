/* MoziHelper ЭП — офлайн и скорость.
   Этот файл отвечает только за папку /ep/. На том же адресе живёт сайт по линейной алгебре со своим sw.js:
   чужие кэши здесь не трогаем, а если он удалит наш — кэш соберётся заново при следующем открытии.
   Страница: сначала сеть (обновления видны сразу), без сети или при медленной — сохранённая копия.
   Ролики не перехватываем: браузер сам качает их частями. */
const CACHE = 'ep-7abb008ca3';
const SHELL = ['./', './manifest.webmanifest', './icon-192.png', './apple-touch-icon.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all(SHELL.map((u) => c.add(new Request(u, { cache: 'reload' })).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('ep-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

const keep = (req, res) => { if (res && res.ok && res.status === 200) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {}); } return res; };

const mine = (req) => caches.open(CACHE).then((c) => c.match(req)).catch(() => undefined);

self.addEventListener('fetch', (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || req.cache === 'no-store' || url.origin !== location.origin || req.headers.has('range') || /\.(mp4|zip)$/i.test(url.pathname)) return;
  if (req.mode === 'navigate') {
    const page = new Request('./');   /* у всех экранов одна страница */
    const net = fetch(req).then((res) => keep(page, res));
    e.waitUntil(net.catch(() => {}));
    e.respondWith(mine(page).then((hit) => {
      if (!hit) return net;
      return Promise.race([net.then((res) => (res.ok ? res : hit), () => hit), new Promise((ok) => setTimeout(() => ok(hit), 3000))]);
    }));
    return;
  }
  /* значки, обложки, субтитры: из кэша, а при новой версии сайта кэш новый */
  e.respondWith(mine(req).then((hit) => hit || fetch(req).then((res) => keep(req, res))));
});
