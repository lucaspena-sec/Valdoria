/* 🖼 Miniaturas de las fotos de escenas. Las listas muestran cuadritos de 50 a 180 píxeles, pero la foto entera pesa cientos de KB y al abrirla ocupa varios MB de memoria.
   La primera vez que un cuadrito queda a la vista se achica la foto en este dispositivo y se guarda; después sale al instante y sin bajar nada.
   Un solo global: MINI.img(url, ' atributos') → '<img …>'. Si algo falla (sin permiso para copiarla, sin lugar) muestra la foto entera, como antes.
   Lo cargan dm-escenarios.html y tablero.html, antes de narrar.js. */
var MINI = (function () {
  'use strict';
  const K = 'minis1', ANCHO = 320, TOPE = 90, NADA = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
  let M = {}, tm = 0, sc = 0, yendo = 0; const COLA = [], MAL = new Set(), HAY = new Set();
  try { M = JSON.parse(localStorage.getItem(K) || '{}') || {} } catch (e) { M = {} }
  const e = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  function guarda() {
    clearTimeout(tm); tm = setTimeout(() => {
      let L = Object.entries(M).sort((a, b) => b[1].t - a[1].t);
      for (let n = TOPE; n > 5; n = n >> 1) { M = Object.fromEntries(L.slice(0, n)); try { localStorage.setItem(K, JSON.stringify(M)); return } catch (x) { } }   // sin lugar: menos
    }, 1500)
  }
  const pone = (u, src) => document.querySelectorAll('img[data-mini]').forEach(i => { if (i.dataset.mini === u) { i.src = src; i.removeAttribute('data-mini') } });
  async function achica(u) {
    let r; try { r = await fetch(u) } catch (x) { r = await fetch(u + (u.includes('?') ? '&' : '?') + 'mini=1') }   // el navegador puede tener guardada una copia que no deja leer
    if (!r.ok) throw new Error('foto ' + r.status);
    const b = await createImageBitmap(await r.blob()), k = Math.min(1, ANCHO / b.width), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(b.width * k)); c.height = Math.max(1, Math.round(b.height * k));
    const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.fillStyle = '#222'; x.fillRect(0, 0, c.width, c.height); x.drawImage(b, 0, 0, c.width, c.height); b.close(); return c.toDataURL('image/jpeg', .72)
  }
  // de a dos, para que la pantalla siga respondiendo
  async function sigue() {
    if (yendo >= 2 || !COLA.length) return; yendo++; const u = COLA.shift();
    try { const d = await achica(u); M[u] = { t: Date.now(), d }; guarda(); pone(u, d) } catch (x) { MAL.add(u); pone(u, u) } finally { HAY.delete(u); yendo--; sigue() }
  }
  const pide = u => { if (HAY.has(u)) return; HAY.add(u); COLA.push(u); sigue() };
  const ojo = 'IntersectionObserver' in window ? new IntersectionObserver(L => L.forEach(x => { if (x.isIntersecting) { ojo.unobserve(x.target); if (x.target.dataset.mini) pide(x.target.dataset.mini) } }), { rootMargin: '250px' }) : null;
  function busca() { sc = 0; document.querySelectorAll('img[data-mini]').forEach(i => { const u = i.dataset.mini; if (M[u]) { i.src = M[u].d; i.removeAttribute('data-mini') } else if (ojo) ojo.observe(i); else pide(u) }) }
  function img(u, at) {
    if (!u) return ''; const m = M[u]; if (m) { if (Date.now() - m.t > 864e5) { m.t = Date.now(); guarda() } return '<img src="' + m.d + '" alt=""' + (at || '') + '>' }
    if (MAL.has(u) || !/^(https?:|\/)/.test(u) || typeof createImageBitmap !== 'function') return '<img src="' + e(u) + '" alt="" loading="lazy"' + (at || '') + '>';
    if (!sc) sc = setTimeout(busca, 0); return '<img src="' + NADA + '" data-mini="' + e(u) + '" alt=""' + (at || '') + '>'
  }
  return { img }
})();
