// formas.js — 🐾 Forma salvaje del druida dentro de ficha.html (setup_forma.sql). Un solo nombre global: FORMAS.
// Elige acá las bestias que conoce (datos.fsf = ids del Bestiario); se transforma desde 💪 Rasgos del Tablero.
// Mientras dura, las tiradas de la Ficha usan los números de la bestia: FORMAS.num('car'|'sal'|'hab'|'ini', cuál). La ficha guardada no cambia nunca.
const FORMAS = (() => {
  let L = null, F = null, sig = '', q = '', ya = false;
  const box = () => document.getElementById('fsB'), esD = () => { const c = typeof CLASES != 'undefined' && CLASES.de(S.datos.clase); return !!c && c.n === 'Druida' && (parseInt(S.datos.nivel) || 1) >= 2; };
  const mias = () => Array.isArray(S.datos.fsf) ? S.datos.fsf.map(Number) : [];
  const elegidas = () => mias().filter(id => L.l.some(c => +c.id === id));   // las que ya no sirven (el DM la sacó, cambió) no cuentan
  const golpe = d => (d.acciones || []).filter(e => /\d+d\d+|de da[ñn]o/i.test(e.t || '')).map(e => { const a = /[+]\s*\d+/.exec(e.t), x = /\((\d+d\d+(?:\s*[+-]\s*\d+)?)\)/.exec(e.t); return e.n + (a ? ' ' + a[0].replace(/\s/g, '') : '') + (x ? ', ' + x[1].replace(/\s/g, '') : ''); }).join(' · ');
  async function cargar(forzar) {
    const b = box(); if (!b || !UID || CALC) return; if (!esD()) { b.hidden = true; L = null; sig = ''; return; }
    const k = [S.datos.nivel, S.datos.sub, UID].join('|'); if (!forzar && k === sig) return; sig = k;
    if (!RO) await dFlush();   // el servidor mira el nivel ya guardado
    const [r, f] = await Promise.all([sb.rpc('formas_lista', RO ? { p_pj: UID } : {}), sb.from('formas').select('n,d,ov').eq('pj', UID).eq('activa', true).maybeSingle()]);
    if (r.error || !r.data || !r.data.max) { b.hidden = true; L = null; return; } L = r.data; F = f && !f.error && f.data || null; b.hidden = false; pintar();
  }
  function pintar() {
    const b = box(); if (!b || !L) return; const E = elegidas(), n = E.length, lleno = n >= L.max, ab = [...b.querySelectorAll('.fsC details[open]')].map(x => x.dataset.i);
    document.getElementById('fsR').innerHTML = (F ? '<b>transformada en ' + esc(F.n) + '</b> · ' : '') + n + ' de ' + L.max + ' elegidas';
    const vis = L.l.filter(c => !q || cjNorm(c.n).includes(q));
    document.getElementById('fsIn').innerHTML = (F ? '<div class="fsA">🐾 Estás transformada en <b>' + esc(F.n) + '</b>: CA ' + esc(F.ov.ca) + ', ' + esc(uni(F.d.vel || '')) + '. Las tiradas de esta ficha ya usan sus números; para atacar, el Tablero. Volvés a tu cuerpo desde 💪 Rasgos.</div>' : '') +
      '<small>Elegí hasta <b>' + L.max + '</b> bestias de VD ' + (+L.vd === .25 ? '1/4' : +L.vd === .5 ? '1/2' : L.vd) + ' o menos' + (L.vu ? '' : ', sin vuelo') + '. Después de un descanso largo podés cambiar una.</small>' +
      '<div class="fsL">' + vis.map(c => { const d = c.d || {}, on = E.includes(+c.id);
        return '<div class="fsC' + (on ? ' on' : '') + '"><label><input type="checkbox" data-fs="' + c.id + '"' + (on ? ' checked' : '') + (RO || lleno && !on ? ' disabled' : '') + '>' + (c.img ? '<img src="' + esc(c.img) + '" alt="" loading="lazy" onerror="this.remove()">' : '<i>🐾</i>') +
          '<span><b>' + esc(c.n) + '</b><small>VD ' + esc(d.vd) + ' · ' + esc(d.tamano || '') + ' · CA ' + esc(d.ca) + ' · ' + esc(uni(d.vel || '')) + '</small><small>' + esc(golpe(d)) + '</small></span></label><details data-i="' + c.id + '"' + (ab.includes(String(c.id)) ? ' open' : '') + '><summary>Ver todo</summary>' + bloque({ id: 'fs' + c.id, nombre: c.n, tipo: 'Bestia', datos: d }) + '</details></div>'; }).join('') + '</div>' +
      (vis.length ? '' : '<small><i>' + (q ? 'Ninguna se llama así.' : 'No hay bestias que te sirvan en el Bestiario: pedile al DM que cargue alguna.') + '</i></small>');
  }
  document.addEventListener('change', e => {
    const c = e.target.closest && e.target.closest('[data-fs]'); if (!c || RO || !L) return; const id = +c.dataset.fs; let E = elegidas().filter(x => x !== id);
    if (c.checked) { if (E.length >= L.max) { c.checked = false; return; } E.push(id); } S.datos.fsf = E; guardarD(); pintar();
  });
  return {
    cargar, pintar, buscar(v) { q = cjNorm(v); pintar(); }, activa: () => F && F.n || '',
    num(t, k) { if (!F || !F.ov || !F.ov.prb) return null; const o = F.ov, v = t === 'car' ? o.prb.c[k] : t === 'sal' ? o.svs[k] : t === 'hab' ? o.prb.h[k] : t === 'ini' ? o.inib : null; return v == null || !isFinite(+v) ? null : +v; }
  };
})();
