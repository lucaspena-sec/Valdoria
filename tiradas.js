/* tiradas.js — 🎲 el DM pide una tirada desde su nota (setup_pedidos.sql). Lo cargan dm-escenarios.html y tablero.html. Un solo nombre global: PEDIR.
   PEDIR.buscar(texto)   [{a,z,ops:[{k:'h'|'s'|'c',i}],cd,modo}]: "Percepción DC 13", "Investigación o Intuición DC 14", "salvación de Sabiduría DC 12", "Supervivencia DC 12 con ventaja".
   PEDIR.marcar(texto)   el texto en HTML seguro, con cada tirada hecha botón (un toque abre el cuadro; nada se manda hasta "Pedirles la tirada").
   PEDIR.abrir(ops,cd,modo)   el cuadro; sin ops se elige a mano.
   PEDIR.conts           función opcional → [{n,sumar(cuántos)}]: contadores a los que se les puede sumar los que fallaron.
   El cartel del jugador está en app.js (pd*). Al jugador nunca le llega la dificultad ni si pasó. */
var PEDIR = (function () {
  'use strict';
  const H = ['Acrobacias', 'Arcanos', 'Atletismo', 'Engaño', 'Historia', 'Interpretación', 'Intimidación', 'Investigación', 'Juego de manos', 'Medicina', 'Naturaleza', 'Percepción', 'Perspicacia', 'Persuasión', 'Religión', 'Sigilo', 'Supervivencia', 'Trato con animales'];
  const C = { fue: 'Fuerza', des: 'Destreza', con: 'Constitución', int: 'Inteligencia', sab: 'Sabiduría', car: 'Carisma' };
  // sin tildes ni mayúsculas, letra por letra: las posiciones siguen valiendo para el texto original
  const nrm = t => String(t || '').replace(/[^\x00-\x7f]/g, c => { const n = c.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); return n.length === c.length ? n : c }).toLowerCase();
  const T = {}; H.forEach((n, i) => T[nrm(n)] = { k: 'h', i }); Object.keys(C).forEach(k => T[nrm(C[k])] = { k: 'c', i: k });
  Object.entries({ acrobacia: 0, arcana: 1, arcano: 1, 'conocimiento arcano': 1, enganar: 3, actuacion: 5, interpretar: 5, intimidar: 6, investigar: 7, prestidigitacion: 8, medicinas: 9, percibir: 11, intuicion: 12, persuadir: 13, religiones: 14, sigiloso: 15, 'manejo de animales': 17 }).forEach(([n, i]) => T[n] = { k: 'h', i });
  const NO = Object.keys(T).sort((a, b) => b.length - a.length).join('|'), PRE = '(?:(?:tirada|prueba|chequeo|control|salvacion|ts)\\s+(?:de\\s+)?)?', UNO = PRE + '(?:' + NO + ')(?:\\s*\\((?:' + NO + ')\\))?',
    LI = UNO + '(?:\\s*(?:,|/|\\bo\\b|\\bu\\b)\\s*' + UNO + ')*', VE = '(?:\\s*,?\\s*\\(?con\\s+(ventaja|desventaja)\\b\\)?)?', DC = '\\(?\\b(?:dc|cd)\\s*:?\\s*(\\d{1,2})\\b\\)?';
  const RX = new RegExp('(?<![\\p{L}\\d])(?:(' + LI + ')' + VE + '\\s*[:,]?\\s*' + DC + VE + '|' + DC + '\\s*(?:de|en|:)?\\s*(' + LI + ')(?![\\p{L}\\d])' + VE + ')', 'gu');
  function buscar(txt) {
    const t = nrm(txt), R = []; let r; RX.lastIndex = 0;
    while ((r = RX.exec(t))) {
      const li = r[1] || r[6], cd = +(r[3] || r[5]), ve = r[2] || r[4] || r[7], ops = []; if (!(cd >= 1 && cd <= 40)) continue;
      let salv = false; for (const x of li.matchAll(new RegExp('(salvacion|ts|tirada|prueba|chequeo|control)?(?:\\s+de)?\\s*(?<!\\p{L})(' + NO + ')(?!\\p{L})(\\s*\\((?:' + NO + ')\\))?', 'gu'))) {
        if (x[1]) salv = x[1] === 'salvacion' || x[1] === 'ts';
        let o = T[x[2]]; if (o.k === 'c' && x[3]) o = T[x[3].replace(/[\s()]+/g, ' ').trim()] || o;   // "Sabiduría (Percepción)"
        o = o.k === 'c' && salv ? { k: 's', i: o.i } : { k: o.k, i: o.i }; if (!ops.some(y => y.k === o.k && y.i === o.i)) ops.push(o) }
      if (ops.length) R.push({ a: r.index, z: r.index + r[0].length, ops: ops.slice(0, 4), cd, modo: ve ? (ve === 'ventaja' ? 'v' : 'd') : 'n' });
    }
    return R;
  }
  function marcar(txt) {
    txt = String(txt || ''); let h = '', p = 0;
    for (const x of buscar(txt)) { h += esc(txt.slice(p, x.a)) + '<button type="button" class="pdB" data-pd="' + esc(JSON.stringify([x.ops, x.cd, x.modo])) + '" title="Pedir esta tirada">🎲 ' + esc(txt.slice(x.a, x.z)) + '</button>'; p = x.z }
    return h + esc(txt.slice(p));
  }
  const nom = o => o.k === 'h' ? H[o.i] : (o.k === 's' ? 'Salvación de ' : '') + C[o.i], noms = l => l.map(nom).join(' o ');

  /* ---------- cuadro del DM ---------- */
  const D = { ver: false, ops: null, cd: 13, modo: 'n', G: null, no: new Set(), P: null, err: '', hace: false, mano: false, sumo: {} };
  try { D.no = new Set(JSON.parse(localStorage.getItem('pdNo') || '[]')) } catch (e) { }   // a quién desmarcaste, para la próxima
  let el = null, pil = null, tm = null;
  const falta = e => !!e && (e.code === 'PGRST202' || /could not find the function/i.test(e.message || '')), msj = e => falta(e) ? 'Para pedir tiradas corré setup_pedidos.sql en Supabase.' : (e.message || String(e));
  const pend = () => D.P && D.P.ab ? (D.P.l || []).filter(x => x.t == null).length : 0;
  function crear() {
    if (el) return; const s = document.createElement('style');
    s.textContent = '.pdB{display:inline;margin:1px 0;padding:0 6px!important;font:inherit!important;line-height:1.5;background:#dfe6f5!important;color:#12275c!important;border:1px solid #12327f!important;border-radius:4px;cursor:pointer;text-align:left;white-space:normal}' +
      '#pdD{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(var(--bn,0px) + 6px);width:min(440px,calc(100vw - 12px));max-height:72vh;overflow:auto;overscroll-behavior:contain;z-index:95;background:#fffdf4;color:#1a1a1a;border:3px solid #c9a227;box-shadow:0 3px 16px #000a;padding:8px 10px;box-sizing:border-box;font:14px Tahoma,Verdana,sans-serif}' +
      '#pdD .pdH{display:flex;align-items:center;gap:6px}#pdD .pdH b{flex:1;font-size:16px}#pdD button{margin:2px 0;padding:6px 10px}#pdD input[type=number]{width:58px;margin:0;padding:5px}#pdD select{width:auto;margin:0;padding:6px}' +
      '#pdD .pdR{display:flex;align-items:center;gap:8px;border-top:1px solid #cfc7a8;padding:5px 0;min-height:30px}#pdD .pdR label{flex:1;display:flex;gap:8px;align-items:center;min-width:0}#pdD .pdR input{width:auto;margin:0}#pdD .pdR>span:first-child{flex:1;min-width:0}' +
      '#pdD .ok{color:#27500a;font-weight:bold}#pdD .no{color:#8b1a1a;font-weight:bold}#pdD .pdC{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:6px 0}#pdD .pri{background:linear-gradient(#3a6fd8,#12327f);color:#fff;font-weight:bold;width:100%}#pdD .pdE{color:#b00}' +
      '#pdP{position:fixed;right:8px;top:8px;z-index:94;margin:0;padding:5px 11px;border-radius:16px;border:2px solid #c9a227;background:#1b1610;color:#fff;font:bold 14px Tahoma,Verdana,sans-serif;cursor:pointer}';
    document.head.appendChild(s);
    el = document.createElement('div'); el.id = 'pdD'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Pedir una tirada');
    pil = document.createElement('button'); pil.id = 'pdP'; pil.type = 'button'; pil.onclick = () => { D.ver = true; pintar(); cargar() };
    [el, pil].forEach(x => ['pointerdown', 'wheel', 'touchstart', 'dblclick', 'contextmenu'].forEach(v => x.addEventListener(v, e => e.stopPropagation(), { passive: true })));
    el.addEventListener('click', clic); el.addEventListener('change', cambio);
    document.addEventListener('fullscreenchange', () => { if (D.ver || pil.isConnected) pintar() });
    try { rtIniciar('pedido', () => { if (D.P || D.ver) cargar() }) } catch (e) { }
    tm = setInterval(() => { if (!document.hidden && pend()) cargar() }, 3000);
  }
  const res = x => { const g = x.d || {}, v = g.v || [], n = v[v.length > 1 ? (g.e | 0) : 0]; return '<span class="' + (x.ok === true ? 'ok' : x.ok === false ? 'no' : '') + '" title="' + esc(v.join(' / ') + ' ' + (g.m < 0 ? '− ' + -g.m : '+ ' + (g.m || 0))) + '">' + x.t + (x.ok === true ? ' ✅ pasa' : x.ok === false ? ' ❌ falla' : '') + (n === 20 ? ' ✨' : n === 1 ? ' 💀' : '') + '</span>' };
  function html() {
    const x = '<button type="button" data-p="x" title="Cerrar">✖</button>', er = D.err ? '<div class="pdE">⚠ ' + esc(D.err) + '</div>' : '';
    if (D.P) {
      const P = D.P, L = P.l || [], f = pend(), mal = L.filter(y => y.ok === false).length, bien = L.filter(y => y.ok === true).length, varias = P.ops.length > 1;
      let h = '<div class="pdH"><b>🎲 ' + esc(P.etq) + (P.cd ? ' DC ' + P.cd : '') + '</b>' + x + '</div>' + er + L.map(y => '<div class="pdR"><span>' + esc(y.n) + (varias && y.d ? ' <small>' + esc(y.d.l || '') + '</small>' : '') + '</span>' + (y.t != null ? res(y) : P.ab ? '<small>⏳ esperando</small><button type="button" data-p="por" data-j="' + esc(y.pj) + '" title="Tirar vos por ' + esc(y.n) + '">🎲</button>' : '<small>no tiró</small>') + '</div>').join('');
      if (P.cd && bien + mal) h += '<div class="pdC"><b>Pasan ' + bien + ' de ' + (bien + mal) + '</b></div>';
      if (!f && mal) { let K = []; try { K = PEDIR.conts ? PEDIR.conts() || [] : [] } catch (e) { } h += '<div class="pdC">' + K.map((c, i) => D.sumo[P.id + '|' + c.n] ? '<small>✔ sumado a ' + esc(c.n) + '</small>' : '<button type="button" data-p="sum" data-i="' + i + '">＋' + mal + ' a ' + esc(c.n) + ' <small>(' + (mal > 1 ? 'los que fallaron' : 'el que falló') + ')</small></button>').join('') + '</div>' }
      return h + '<div class="pdC">' + (f ? '<button type="button" data-p="fin">No esperar más</button>' : '') + '<button type="button" data-p="otra">🎲 Otra tirada</button></div>';
    }
    const o = D.ops || [], uno = k => '<option value="' + esc(k) + '"' + (o[0] && o[0].k + ':' + o[0].i === k ? ' selected' : '') + '>';
    let h = '<div class="pdH"><b>🎲 ' + (o.length && !D.mano ? esc(noms(o)) : 'Pedir una tirada') + '</b>' + x + '</div>' + er;
    if (D.mano) h += '<div class="pdC"><select data-p="op" aria-label="Qué tirada"><option value="">Elegí cuál…</option><optgroup label="Habilidades">' + H.map((n, i) => uno('h:' + i) + esc(n) + '</option>').join('') + '</optgroup><optgroup label="Salvaciones">' + Object.keys(C).map(k => uno('s:' + k) + 'Salvación de ' + C[k] + '</option>').join('') + '</optgroup><optgroup label="Características">' + Object.keys(C).map(k => uno('c:' + k) + C[k] + '</option>').join('') + '</optgroup></select></div>';
    h += '<div class="pdC"><label>DC <input type="number" min="1" max="40" data-p="cd" value="' + (D.cd || '') + '"></label><select data-p="modo" aria-label="Ventaja"><option value="n">Normal</option><option value="v"' + (D.modo === 'v' ? ' selected' : '') + '>⬆ Con ventaja</option><option value="d"' + (D.modo === 'd' ? ' selected' : '') + '>⬇ Con desventaja</option></select></div>';
    if (!o.length) return h;
    if (!D.G) return h + (D.err ? '' : '<p><i>Buscando los bonos…</i></p>');
    if (!D.G.length) return h + '<p><i>No hay personajes activos.</i></p>';
    h += D.G.map(y => { const b = o.length > 1 ? o.map((z, i) => nom(z).replace('Salvación de ', '') + ' ' + sg(y.b[i])).join(' · ') : sg(y.b[0]);
      return '<div class="pdR"><label><input type="checkbox" data-p="q" data-j="' + esc(y.pj) + '"' + (D.no.has(y.pj) ? '' : ' checked') + '> <span>' + esc(y.n) + ' <small>' + esc(b) + '</small></span></label>' + (y.pas == null ? '' : '<small>pasiva</small><span class="' + (D.cd ? (y.pas >= D.cd ? 'ok' : 'no') : '') + '">' + y.pas + (D.cd && y.pas >= D.cd ? ' ✅' : '') + '</span>') + '</div>' }).join('');
    return h + '<button type="button" data-hoy hidden></button><button type="button" class="pri" data-p="pedir">📣 Pedirles la tirada</button><small>Les sale un cartel para tirar. No ven la DC ni si pasaron.</small>';
  }
  const sg = n => (n < 0 ? '−' + -n : '+' + (n || 0));
  function pintar() {
    crear(); const h = document.fullscreenElement || document.body, f = pend();
    if (D.ver) { if (el.parentNode !== h) h.appendChild(el); const a = document.activeElement; if (!(el.contains(a) && /^(INPUT|SELECT)$/.test(a.tagName) && a.type !== 'checkbox' && !D.P)) { const st = el.scrollTop; el.innerHTML = html(); if (window.HOY) HOY.pintar(); el.scrollTop = st } } else el.remove();
    if (!D.ver && D.P && D.P.ab && (f || D.nue)) { const n = (D.P.l || []).length; if (pil.parentNode !== h) h.appendChild(pil); pil.textContent = '🎲 ' + (n - f) + ' de ' + n + (f ? '' : ' ✔'); pil.title = D.P.etq } else pil.remove();
  }
  async function grupo() {
    D.G = null; const k = JSON.stringify(D.ops); pintar(); let r; try { r = await sb.rpc('pedido_grupo', { p_ops: D.ops }) } catch (e) { r = { error: e } }
    if (JSON.stringify(D.ops) !== k) return; if (r.error) D.err = msj(r.error); else { D.err = ''; D.G = r.data || []; if (D.G.some(y => y.hoy !== undefined) && !D.hoy) { D.hoy = true; D.no = new Set(D.G.filter(y => y.hoy === false).map(y => y.pj)) } } pintar();
  }
  async function cargar() {
    let r; try { r = await sb.rpc('pedido_ver') } catch (e) { return } if (r.error) { if (D.ver && D.P) { D.err = msj(r.error); pintar() } return }
    if (D.P && r.data && r.data.id >= D.P.id) { const a = pend(); D.P = r.data; if (a && !pend()) { D.nue = true; try { navigator.vibrate && navigator.vibrate(60) } catch (e) { } } pintar() }
  }
  if (window.HOY) HOY.oyentes.push(() => { if (D.ver && !D.P && D.ops) { D.hoy = false; grupo() } });   // cambiaron quiénes juegan con el cuadro abierto
  function abrir(ops, cd, modo) {
    D.ver = true; D.hoy = false; D.P = null; D.nue = false; D.err = ''; D.mano = !(ops && ops.length); D.ops = D.mano ? null : ops; D.cd = cd || (D.mano ? D.cd : null); D.modo = modo || 'n'; if (document.activeElement && el && el.contains(document.activeElement)) document.activeElement.blur();
    if (D.ops) grupo(); else pintar();
  }
  const avisa = () => { try { rtPing('pedido'); rtPing('dados'); rtPing('combate') } catch (e) { } };
  async function hacer(fn) { if (D.hace) return; D.hace = true; D.err = ''; try { const r = await fn(); if (r && r.error) D.err = msj(r.error) } catch (e) { D.err = msj(e) } D.hace = false; pintar() }
  function clic(e) {
    const b = e.target.closest('button[data-p]'); if (!b) return; const a = b.dataset.p;
    if (a === 'x') { D.ver = false; D.nue = false; if (D.P && !pend()) D.P = null; pintar() }
    else if (a === 'otra') abrir();
    else if (a === 'pedir') hacer(async () => {
      const q = D.G.filter(y => !D.no.has(y.pj)).map(y => y.pj), i = el.querySelector('[data-p=cd]'); D.cd = Math.min(40, Math.max(0, Math.round(+i.value) || 0)) || null; if (!q.length) return { error: { message: 'Marcá a quién se la pedís.' } };
      const r = await sb.rpc('pedido_hacer', { p_ops: D.ops, p_cd: D.cd, p_modo: D.modo, p_pjs: q }); if (r.error) return r;
      D.P = { id: r.data, etq: noms(D.ops), ops: D.ops, cd: D.cd, ab: true, l: D.G.filter(y => q.includes(y.pj)).map(y => ({ pj: y.pj, n: y.n })) }; avisa() });
    else if (a === 'por') hacer(async () => { const P = D.P, G = (P.ops.length > 1 && (await sb.rpc('pedido_grupo', { p_ops: P.ops })).data) || [], y = G.find(z => z.pj === b.dataset.j), i = y ? y.b.indexOf(Math.max(...y.b)) : 0;   // con dos opciones, la mejor
      const r = await sb.rpc('pedido_tirar', { p_id: P.id, p_op: i, p_modo: P.modo || D.modo, p_pj: b.dataset.j }); if (r.error) return r; avisa(); await cargar() });
    else if (a === 'fin') hacer(async () => { const r = await sb.rpc('pedido_cerrar', { p_id: D.P.id }); if (r.error) return r; D.P.ab = false; avisa(); await cargar() });
    else if (a === 'sum') { const c = (PEDIR.conts() || [])[+b.dataset.i]; if (c) { D.sumo[D.P.id + '|' + c.n] = 1; c.sumar(D.P.l.filter(y => y.ok === false).length); pintar() } }
  }
  function cambio(e) {
    const i = e.target, a = i.dataset.p;
    if (a === 'q') { if (i.checked) D.no.delete(i.dataset.j); else D.no.add(i.dataset.j); if (!D.hoy) try { localStorage.setItem('pdNo', JSON.stringify([...D.no])) } catch (e) { } }
    else if (a === 'modo') D.modo = i.value;
    else if (a === 'cd') { D.cd = Math.min(40, Math.max(0, Math.round(+i.value) || 0)) || null; i.blur(); setTimeout(pintar, 200) }   // un respiro: si tocaste "Pedirles", que el botón no se mueva
    else if (a === 'op') { i.blur(); const [k, v] = i.value.split(':'); D.ops = k ? [{ k, i: k === 'h' ? +v : v }] : null; D.err = ''; if (D.ops) grupo(); else pintar() }
  }
  // en captura: dentro de una tarjeta del narrador o de un desplegable, el toque es para la tirada
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-pd]'); if (!b) return; e.preventDefault(); e.stopPropagation(); try { const [o, c, m] = JSON.parse(b.dataset.pd); abrir(o, c, m) } catch (x) { } }, true);
  return { buscar, marcar, abrir, conts: null, nom, get abierto() { return D.ver } };
})();
