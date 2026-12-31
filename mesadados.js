/* mesadados.js — 🎲 dados en la escena, a la vista de todos (setup_mesa_dados.sql). Lo cargan escenario.html, tablero.html y dm-escenarios.html, después de dados.js.
   Un solo nombre global: MESAD.
   MESAD.iniciar({dm, boton})   dm = quien dirige (tira con el nombre de un NPC o en secreto); boton = poner el botón redondo flotante.
   MESAD.abrir() / cerrar()     el cuadro, pegado abajo para que la escena se siga viendo.
   MESAD.tira(el, n, min)       mantiene en `el` las últimas n tiradas de los últimos `min` minutos. Nunca las privadas: esa pantalla la puede estar viendo otro.
   Los bonos los pone el servidor. Sin el SQL quedan los dados sueltos de siempre (dados_tirar). */
var MESAD = (function () {
  'use strict';
  const H = ['Acrobacias', 'Arcanos', 'Atletismo', 'Engaño', 'Historia', 'Interpretación', 'Intimidación', 'Investigación', 'Juego de manos', 'Medicina', 'Naturaleza', 'Percepción', 'Perspicacia', 'Persuasión', 'Religión', 'Sigilo', 'Supervivencia', 'Trato con animales'];
  const C = { fue: 'Fuerza', des: 'Destreza', con: 'Constitución', int: 'Inteligencia', sab: 'Sabiduría', car: 'Carisma' }, CARAS = [4, 6, 8, 10, 12, 20, 100], INI = ['h6', 'h7', 'h13', 'h11', 'h12', 'h3'];
  const leer = (k, x) => { try { return JSON.parse(localStorage.getItem(k)) || x } catch (e) { return x } }, guardar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch (e) { } };
  const S = { on: false, dm: false, ab: false, tab: 'h', bd: {}, m: 0, et: '', n: '', priv: false, md: 'n', res: null, todas: false, I: null, ok: null, hace: false, err: '', ult: null, uso: leer('meUso', {}), npc: leer('meNpc', []) };
  let el = null, bt = null; const TI = [];
  const falta = e => !!e && (e.code === 'PGRST202' || /could not find the function/i.test(e.message || '')), sg = n => (n < 0 ? '−' : '+') + Math.abs(n);
  const host = () => { const f = document.fullscreenElement; return !f || f === document.documentElement ? document.body : f };
  const tot = () => CARAS.reduce((a, c) => a + (S.bd[c] || 0), 0), solo20 = () => tot() === 1 && S.bd[20] === 1;

  function estilos() {
    const s = document.createElement('style');
    s.textContent = '#meB{position:fixed;right:10px;bottom:calc(var(--bn,0px) + 12px);z-index:29;width:56px;height:56px;padding:0;margin:0;border:3px solid #c9a227;border-radius:50%;overflow:hidden;background:#12275c;box-shadow:0 3px 10px #000a;cursor:pointer}#meB img{display:block;width:100%;height:100%}' +
      '#meD{position:fixed;left:0;right:0;margin:0 auto;bottom:var(--bn,0px);max-width:480px;max-height:64vh;overflow:auto;overscroll-behavior:contain;z-index:95;box-sizing:border-box;background:#fffdf4;color:#1a1a1a;border:3px solid #c9a227;border-bottom:0;border-radius:12px 12px 0 0;box-shadow:0 -3px 16px #000a;padding:0 10px 10px;font:15px Tahoma,Verdana,sans-serif;text-align:left}#meD[hidden]{display:none}' +
      '#meD .meH{position:sticky;top:0;z-index:2;display:flex;align-items:center;gap:8px;background:#fffdf4;padding:7px 0 5px}#meD .meH img{width:30px;height:30px;border-radius:6px}#meD .meH b{flex:1;font-size:16px}' +
      '#meD button{margin:0;min-height:38px;padding:4px 10px;font-size:14px}#meD .meR{display:flex;flex-wrap:wrap;gap:6px;margin:7px 0;align-items:center}#meD .meR .on{background:#c9a227;color:#241a05;font-weight:bold;border-color:#7a5c00}' +
      '#meD .meG{display:grid;grid-template-columns:repeat(auto-fill,minmax(138px,1fr));gap:6px;margin:7px 0}#meD .meG button{display:flex;justify-content:space-between;align-items:center;gap:6px;text-align:left}#meD .meG b{color:inherit}' +
      '#meD .meC{display:grid;grid-template-columns:repeat(7,1fr);gap:4px;margin:7px 0}#meD .meC button{padding:4px 0;min-height:46px;position:relative}#meD .meC .on{background:#c9a227;color:#241a05;border-color:#7a5c00}#meD .meC small{display:block;font-weight:bold}' +
      '#meD input,#meD select{box-sizing:border-box;font-size:16px;min-height:36px;margin:0;max-width:100%}#meD label{display:block;font-size:13px}#meD label input{width:100%}#meD .me2{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:7px 0}' +
      '#meD .meT{width:100%;min-height:46px;font-size:17px;font-weight:bold}#meD .meP{background:#ece2ff}#meD .meE{color:#b00020;font-weight:bold}' +
      '#meD .meV{text-align:center;background:#1b1610;color:#fff;border-radius:10px;padding:6px 8px;margin:4px 0}#meD .meV .g{font:bold 40px/1.05 Georgia,serif;color:#ffd54a}#meD .meV.n20 .g{color:#8be08b}#meD .meV.n1 .g{color:#ff8a7a}' +
      '#meD .meZ{display:flex;flex-wrap:wrap;gap:4px;justify-content:center;margin:4px 0}#meD .meZ i{font:bold 16px Tahoma,sans-serif;min-width:30px;padding:4px 5px;box-sizing:border-box;background:#e6f1fb;color:#042c53;border-radius:6px}#meD .meZ i.no{opacity:.45;text-decoration:line-through}' +
      '#meL .dmlist{max-height:none}#meL .dmrow{padding:4px 0;border-bottom:1px dotted #c9b98a;font-size:14px}#meL .dmrow.yo{background:#eaf2ff}#meL .dmrow.priv{background:#f1e8ff}#meL .dmt.n20{color:#1e7b34}#meL .dmt.n1{color:#b00020}#meL .dmts{color:#666}' +
      '.meTi{display:flex;gap:6px;overflow-x:auto;padding:4px 6px;background:#000;font:14px Tahoma,Verdana,sans-serif}.meTi{scrollbar-width:none}.meTi::-webkit-scrollbar{display:none}.meTi:empty{display:none}.meTi span{flex:none;background:#241d14;color:#fff;border:1px solid #c9a227;border-radius:12px;padding:2px 10px}.meTi .dmt{color:#ffd54a}.meTi small{opacity:.8}' +
      '@media(max-width:480px){#telon .tlBar{gap:4px;padding:6px 3px}#telon .tlBar button{font-size:13px;padding:7px 6px}}' +
      '#telon.ab~#dmToast{bottom:calc(var(--bn,0px) + 96px)!important}' +
      '@media(min-width:761px){body:has(#tvBtn) #meB{bottom:62px}}@media(max-width:899.98px){body.dirg #meB{bottom:calc(var(--bn,0px) + var(--dgf,110px) + 8px)}}@media(orientation:landscape) and (max-height:500px){#meD{max-height:86vh}}';
    document.head.appendChild(s);
  }

  /* ---------- dibujo ---------- */
  const modos = () => '<div class="meR">' + [['n', 'Normal'], ['v', '⬆ Ventaja'], ['d', '⬇ Desventaja']].map(x => '<button type="button" data-me="md" data-v="' + x[0] + '" aria-pressed="' + (S.md === x[0]) + '"' + (S.md === x[0] ? ' class="on"' : '') + '>' + x[1] + '</button>').join('') + suBtn() + '</div>';
  const nomK = k => k[0] === 'h' ? H[+k.slice(1)] : (k[0] === 's' ? 'Salv. ' : '') + C[k.slice(1)], bonK = k => +(k[0] === 'h' ? S.I.h[+k.slice(1)] : S.I[k[0]][k.slice(1)]) || 0;
  const btK = k => '<button type="button" data-me="op" data-v="' + k + '"><span>' + nomK(k) + '</span><b>' + sg(bonK(k)) + '</b></button>';
  function habil() {
    if (!S.I) return '<p><i>Cargando tus bonos…</i></p>';
    const us = Object.keys(S.uso).filter(k => /^(h([0-9]|1[0-7])|[cs](fue|des|con|int|sab|car))$/.test(k)).sort((a, b) => S.uso[b] - S.uso[a]), L = [...new Set([...us, ...INI])].slice(0, 6);
    return modos() + '<div class="meG">' + L.map(btK).join('') + '</div><button type="button" data-me="todas">' + (S.todas ? '▴ Ver menos' : '▾ Todas las habilidades y salvaciones') + '</button>' +
      (S.todas ? '<div class="meG">' + H.map((x, i) => btK('h' + i)).join('') + '</div><b>Características</b><div class="meG">' + Object.keys(C).map(k => btK('c' + k)).join('') + '</div><b>Salvaciones</b><div class="meG">' + Object.keys(C).map(k => btK('s' + k)).join('') + '</div>' : '');
  }
  function sueltos() {
    const n = tot(), txt = CARAS.filter(c => S.bd[c]).map(c => S.bd[c] + 'd' + c).join(' + ') + (S.m && S.ok ? ' ' + sg(S.m) : '');
    return (S.dm && S.ok ? '<div class="me2"><label>¿Quién tira?<input data-me="n" maxlength="40" placeholder="DM" value="' + esc(S.n) + '" autocomplete="off"></label><label>¿Para qué?<input data-me="et" maxlength="40" placeholder="Engaño" value="' + esc(S.et) + '" autocomplete="off"></label></div>' +
        (S.npc.length ? '<div class="meR">' + S.npc.map((x, i) => '<button type="button" data-me="npc" data-v="' + i + '"' + (x === S.n ? ' class="on"' : '') + '>' + esc(x) + '</button>').join('') + (S.n ? '<button type="button" data-me="npc" data-v="-1">DM</button>' : '') + '</div>' : '')
      : '<label>¿Para qué? (opcional)<input data-me="et" maxlength="40" placeholder="Apuesta, suerte, regateo" value="' + esc(S.et) + '" autocomplete="off"></label>') +
      '<div class="meC">' + CARAS.map(c => '<button type="button" data-me="mas" data-v="' + c + '"' + (S.bd[c] ? ' class="on"' : '') + ' aria-label="Sumar un d' + c + '">d' + c + '<small>' + (S.bd[c] ? '×' + S.bd[c] : '&nbsp;') + '</small></button>').join('') + '</div>' +
      '<div class="meR">' + (S.ok ? '<button type="button" data-me="m-" aria-label="Restar uno al total">−</button><b>' + (S.m ? sg(S.m) : '+0') + '</b><button type="button" data-me="m+" aria-label="Sumar uno al total">＋</button>' : '') +
      (n ? '<button type="button" data-me="limpiar">✖ Vaciar</button>' : '<small>Tocá un dado varias veces para sumar más.</small>') + (S.dm ? '<button type="button" data-me="priv"' + (S.priv ? ' class="meP"' : '') + ' aria-pressed="' + S.priv + '">' + (S.priv ? '🔒 En secreto' : '📢 A la vista') + '</button>' : '') + '</div>' + (solo20() ? modos() : '') +
      '<button type="button" class="meT" data-me="tirar"' + (n ? '' : ' disabled') + '>🎲 Tirar ' + txt + '</button>';
  }
  function result() {
    const r = S.res; if (!r) return ''; const d = r.d || [], g = d[0] || {}, u = g.l != null, nat = u ? g.v[g.e | 0] : 0;
    return '<div class="meV' + (nat === 20 ? ' n20' : nat === 1 ? ' n1' : '') + '" role="status"><div>' + (r.priv ? '🔒 ' : '') + esc(r.et || '') + '</div><div class="g">' + esc(r.t) + '</div>' +
      '<div class="meZ">' + d.map(x => (x.v || []).map((v, i) => '<i' + (u && x.v.length > 1 && i !== (x.e | 0) ? ' class="no"' : '') + '>' + v + '</i>').join('')).join('') + '</div>' +
      '<small>' + esc(DMESA.detalle({ d }).replace(/\([^)]{60,}\)/g, '')) + (nat === 20 ? ' · ¡20 natural!' : nat === 1 ? ' · 1 natural' : '') + (r.priv ? ' · solo la ves vos' : ' · la ve toda la mesa') + '</small></div>' +
      '<button type="button" data-me="otra">🔁 Otra vez</button>';
  }
  function pintar() {
    if (!S.ab) return; if (el.parentNode !== host()) host().appendChild(el);
    const a = document.activeElement, k = a && el.contains(a) && a.tagName === 'INPUT' ? [a.dataset.me, a.selectionStart] : null, y = el.scrollTop, hab = !S.dm && S.ok !== false;
    el.innerHTML = '<div class="meH"><img src="img/ico-dados.svg" alt=""><b>Dados</b>' + (typeof CHIN !== 'undefined' && (CHIN.ok || S.dm) ? '<button type="button" data-me="chin">Chinchón</button>' : '') + '<button type="button" data-me="x" aria-label="Cerrar">✖</button></div>' +
      (S.err ? '<div class="meE" role="alert">⚠ ' + esc(S.err) + '</div>' : '') + (S.dm && S.ok === false ? '<div class="meE">Para tirar habilidades, sumar bonos o usar el nombre de un NPC corré setup_mesa_dados.sql en Supabase.</div>' : '') +
      result() + (hab ? '<div class="meR"><button type="button" data-me="tab" data-v="h"' + (S.tab === 'h' ? ' class="on"' : '') + '>Habilidad</button><button type="button" data-me="tab" data-v="d"' + (S.tab === 'd' ? ' class="on"' : '') + '>Dados sueltos</button></div>' : '') +
      (hab && S.tab === 'h' ? habil() : sueltos()) + '<div style="margin-top:10px"><b>📜 La mesa</b></div><div id="meL"></div>';
    el.scrollTop = y; if (S.hace) el.querySelectorAll('button:not([data-me=x])').forEach(b => b.disabled = true);
    if (k) { const i = el.querySelector('input[data-me=' + k[0] + ']'); if (i) { i.focus(); try { i.setSelectionRange(k[1], k[1]) } catch (e) { } } } lista();
  }
  function lista() { const l = el && el.querySelector('#meL'); if (l) l.innerHTML = DMESA.lista(12) }
  function tiras() {
    TI.forEach(x => { const z = Date.now() - x.min * 60000, h = (DMESA.l || []).filter(t => !t.p && t.ts > z).slice(-x.n).reverse().map(t => '<span>' + DMESA.texto(t) + '</span>').join(''); if (x._h !== h) { x._h = h; x.el.innerHTML = h } });
  }

  /* ---------- tirar ---------- */
  async function info() {
    let r; try { r = await sb.rpc('mesa_info') } catch (e) { r = { error: e } }
    if (r.error) { if (falta(r.error)) { S.ok = false; S.tab = 'd' } else { S.err = 'No se pudieron leer tus bonos. ' + (r.error.message || ''); if (!S.dm) S.tab = 'd'; S.ok = S.ok || null } }
    else { S.ok = true; S.I = r.data } pintar();
  }
  async function tirar(p, et) {
    if (S.hace) return; S.hace = true; S.err = ''; pintar(); let r;
    try {
      if (S.ok === false) { const x = await DMESA.tirar(p.d, p.et, p.priv, p.md); r = x.falta ? { error: { message: 'Falta setup_dados.sql en Supabase.' } } : x }
      else r = await sb.rpc('mesa_tirar', { p });
    } catch (e) { r = { error: e } }
    S.hace = false;
    if (r.error) { if (falta(r.error)) S.ok = false; S.err = r.error.message || 'No se pudo tirar.'; pintar(); return }
    const d = r.data; S.res = { d: d.d, t: d.t, et: (S.dm && p.n ? p.n + ': ' : '') + (et || 'Dados'), priv: !!p.priv }; S.ult = [p, et]; S.md = 'n'; el.scrollTop = 0;
    const g = d.d[0] || {}, nat = g.l != null ? g.v[g.e | 0] : 0; if (navigator.vibrate) try { navigator.vibrate(nat === 20 ? [60, 40, 60, 40, 120] : nat === 1 ? [200] : 30) } catch (e) { }
    pintar(); try { rtPing('dados'); if (d.cmb) rtPing('combate') } catch (e) { } DMESA.cargar();
  }
  function clic(e) {
    const b = e.target.closest('button[data-me]'); if (!b || b.disabled) return; const a = b.dataset.me, v = b.dataset.v;
    if (a === 'x') return cerrar(); if (a === 'chin') return CHIN.abrir();
    if (a === 'tab') S.tab = v; else if (a === 'md') S.md = v; else if (a === 'todas') S.todas = !S.todas; else if (a === 'priv') S.priv = !S.priv;
    else if (a === 'npc') S.n = +v < 0 ? '' : S.npc[+v];
    else if (a === 'mas') { S.err = ''; if ((S.bd[v] || 0) >= 20 || tot() >= 60) S.err = 'Hasta 20 dados de cada tipo y 60 en total.'; else S.bd[v] = (S.bd[v] || 0) + 1 }
    else if (a === 'limpiar') { S.bd = {}; S.m = 0; S.md = 'n' } else if (a === 'm-') S.m = Math.max(-50, S.m - 1); else if (a === 'm+') S.m = Math.min(50, S.m + 1);
    else if (a === 'op') { S.uso[v] = (S.uso[v] || 0) + 1; guardar('meUso', S.uso); return tirar({ op: { k: v[0], i: v[0] === 'h' ? +v.slice(1) : v.slice(1) }, md: S.md }, nomK(v)) }
    else if (a === 'otra' && S.ult) return tirar(S.ult[0], S.ult[1]);
    else if (a === 'tirar') {
      const p = { d: Object.assign({}, S.bd), et: S.et.trim(), md: solo20() ? S.md : 'n' }; if (S.ok) p.m = S.m;
      if (S.dm) { p.priv = S.priv; const n = S.n.trim(); if (n && S.ok) { p.n = n; S.npc = [n, ...S.npc.filter(x => x !== n)].slice(0, 6); guardar('meNpc', S.npc) } }
      return tirar(p, p.et);
    }
    pintar();
  }
  function abrir() { if (!S.on) return; S.ab = true; S.err = ''; if (S.dm && !tot()) S.bd = { 20: 1 }; el.hidden = false; if (S.ok !== false) info(); pintar(); el.scrollTop = 0; DMESA.cargar() }
  function cerrar() { S.ab = false; S.res = null; S.ult = null; if (el) el.hidden = true }
  function tira(e, n, min) { e.classList.add('meTi'); TI.push({ el: e, n: n || 3, min: min || 10 }); tiras() }

  function iniciar(o) {
    if (S.on || typeof DMESA === 'undefined') return; S.on = true; S.dm = !!(o && o.dm); if (S.dm) S.tab = 'd'; estilos();
    el = document.createElement('div'); el.id = 'meD'; el.hidden = true; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Dados'); document.body.appendChild(el);
    ['pointerdown', 'wheel', 'touchstart', 'dblclick', 'contextmenu'].forEach(ev => el.addEventListener(ev, e => e.stopPropagation(), { passive: true }));   // que no lleguen al mapa
    el.addEventListener('click', clic); el.addEventListener('input', e => { const k = e.target.dataset.me; if (k === 'n' || k === 'et') S[k] = e.target.value });
    document.addEventListener('keydown', e => { if (S.ab && e.key === 'Escape') { e.stopImmediatePropagation(); cerrar() } }, true);
    document.addEventListener('fullscreenchange', () => { if (S.ab) pintar() });
    if (o && o.boton) { bt = document.createElement('button'); bt.type = 'button'; bt.id = 'meB'; bt.title = 'Tirar dados'; bt.setAttribute('aria-label', 'Tirar dados'); bt.innerHTML = '<img src="img/ico-dados.svg" alt="">'; bt.onclick = () => S.ab ? cerrar() : abrir(); document.body.appendChild(bt) }
    DMESA.oyentes.push(() => { lista(); tiras() }); setInterval(tiras, 30000); DMESA.iniciar();
  }
  return { iniciar, abrir, cerrar, tira, get abierto() { return S.ab } };
})();
