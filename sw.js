// Service worker de Valdoria (PWA).
// - Las páginas (HTML) se piden SIEMPRE a la red; sin conexión se muestra offline.html.
// - Solo se guardan: .js/.css propios con ?v=N, img/ y la librería de Supabase (versión fija en jsdelivr).
// - Supabase (datos, fotos, tiempo real) y todo lo demás pasa de largo: nunca se guarda.
// FRENO DE EMERGENCIA: poner APAGAR = true y subir; borra lo guardado y la web queda como si esto no existiera.
const APAGAR = false;
const CACHE = 'valdoria-1';
const BASE = new URL('./', self.location).href;
const FIJOS = ['offline.html', 'img/icono-192.png'];
const REV = new Map();   // cuándo se revisó por última vez cada archivo guardado

self.addEventListener('install', e => {
  self.skipWaiting();
  if (!APAGAR) e.waitUntil(caches.open(CACHE).then(c => c.addAll(FIJOS.map(f => new Request(BASE + f, { cache: 'no-cache' })))));
});
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('valdoria-') && (APAGAR || k !== CACHE)) await caches.delete(k);
  await self.clients.claim();
})()));

self.addEventListener('fetch', e => {
  const q = e.request;
  if (APAGAR || q.method !== 'GET') return;
  const u = new URL(q.url);
  if (q.mode === 'navigate') { if (q.url.startsWith(BASE)) e.respondWith(pagina(q.url)); return; }
  if (q.url.startsWith(BASE)) {
    const r = q.url.slice(BASE.length);
    if (/^[\w-]+\.(js|css)\?v=\d+$/.test(r) || /^img\/[\w-]+\.(png|svg)$/.test(r)) e.respondWith(guardado(e, q.url, true));
  } else if (u.host === 'cdn.jsdelivr.net' && /@\d+\.\d+\.\d+\//.test(u.pathname)) e.respondWith(guardado(e, q.url, false));
});

async function pagina(url) {
  try { return await fetch(url, { cache: 'no-cache', credentials: 'same-origin', redirect: 'manual' }); }
  catch (err) { return (await caches.match(BASE + 'offline.html')) || Response.error(); }
}
// primero lo guardado; si es propio, por detrás se revisa (una vez por hora) que siga igual al de la web
async function guardado(e, url, revisar) {
  let c = null, r = null;
  try { c = await caches.open(CACHE); r = await c.match(url); } catch (err) {}
  if (!r) return bajar(c, url, e);
  if (revisar && Date.now() - (REV.get(url) || 0) > 3600000) { REV.set(url, Date.now()); e.waitUntil(bajar(c, url, e).catch(() => {})); }
  return r;
}
async function bajar(c, url, e) {
  const r = await fetch(url, { mode: 'cors', credentials: 'omit', cache: 'no-cache' });
  if (r.ok && c) { REV.set(url, Date.now()); e.waitUntil(guardar(c, url, r.clone()).catch(() => {})); }
  return r;
}
async function guardar(c, url, r) {
  await c.put(url, r);
  const p = url.split('?')[0];   // borra las versiones viejas del mismo archivo
  if (p !== url) for (const k of await c.keys()) if (k.url !== url && k.url.split('?')[0] === p) await c.delete(k);
}
