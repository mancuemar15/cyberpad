// Permite abrir CyberPad sin internet. Solo guarda la propia web y las fuentes: la base de datos no pasa por aquí.
// Cada vez que se abre se pide la versión nueva; la guardada es para cuando no hay red o tarda demasiado.
const CACHE = 'cyberpad-1', PAGE = new URL('./', self.registration.scope).href;
const FILES = [PAGE, 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png', 'icons/apple-touch-icon.png'];
const FONTS = ['https://fonts.googleapis.com', 'https://fonts.gstatic.com'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(x => new Request(x, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {                   // otras webs del mismo github.io comparten almacén: solo se borra lo de esta
  e.waitUntil(caches.keys().then(all => Promise.all(all.filter(x => x.startsWith('cyberpad-') && x !== CACHE).map(x => caches.delete(x)))).then(() => self.clients.claim()));
});

const save = async (key, r) => { if (r.ok) await (await caches.open(CACHE)).put(key, r.clone()); return r; };
const saved = key => caches.open(CACHE).then(c => c.match(key));

async function page(e) {
  const url = new URL(e.request.url), home = url.origin + url.pathname === PAGE || url.pathname.endsWith('/index.html');
  const net = fetch(e.request.url, { cache: 'no-cache' }).then(r => home ? save(PAGE, r) : r);
  e.waitUntil(net.catch(() => {}));
  const late = new Promise(ok => setTimeout(ok, 4000)).then(() => saved(PAGE));
  const r = await Promise.race([net.catch(() => null), late]);
  return r && r.status < 500 ? r : await saved(PAGE) || net;
}
async function asset(e) {                                  // lo guardado al momento, y se renueva por detrás
  const old = await saved(e.request), net = fetch(e.request).then(r => save(e.request, r));
  if (!old) return net;
  e.waitUntil(net.catch(() => {})); return old;
}
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url), own = e.request.url.startsWith(self.registration.scope);
  if (e.request.mode === 'navigate') { if (own) e.respondWith(page(e)); }
  else if (own || FONTS.includes(url.origin)) e.respondWith(asset(e));
});
