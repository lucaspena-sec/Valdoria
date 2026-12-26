/* chinchon.js — 🎲 chinchón de dados en la escena (setup_chinchon.sql). Lo cargan escenario.html, tablero.html y dm-escenarios.html, después de mesadados.js.
   Un solo nombre global: CHIN.
   CHIN.iniciar({dm, tv, vis})   vis = función: ¿va la pastilla "Chinchón: te toca"? (en el Tablero, solo con la escena abierta). tv = solo mirar, en grande.
   CHIN.abrir() / cerrar()       el cuadro. Al empezar una partida se abre solo a los que juegan.
   CHIN.ok                       false = falta el SQL.
   Las reglas (qué combina, puntos, turno, quién gana) están SOLO en el servidor; acá se dibuja lo que manda chin_ver. */
var CHIN = (function () {
  'use strict';
  const S = { on: false, dm: false, tv: false, vis: null, ab: false, ok: null, d: null, k: '', sel: [], por: false, corta: false, hace: false, err: '', no: new Set(), si: new Set(), npc: [], ped: false, armar: false, nuevos: [] };
  let el = null, pi = null, tvEl = null, tm = null, ult = 0;
  const ls = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v) } catch (e) { } };
  const falta = e => !!e && (e.code === 'PGRST202' || /could not find the function/i.test(e.message || ''));
  const host = () => { const f = document.fullscreenElement; return !f || f === document.documentElement ? document.body : f };
  const jug = () => S.d && S.d.st === 'juego', tuS = () => jug() ? S.d.l[S.d.tu] : null, mio = () => { const s = tuS(); return !!s && s.yo }, juego = () => { const s = tuS(); return !!s && (s.yo || (S.d.dir && (s.npc || S.por))) };

  function estilos() {
    const s = document.createElement('style');
    s.textContent = '#chD{position:fixed;left:0;right:0;margin:0 auto;bottom:var(--bn,0px);max-width:520px;max-height:78vh;overflow:auto;overscroll-behavior:contain;z-index:95;box-sizing:border-box;background:#123524;color:#fff;border:3px solid #c9a227;border-bottom:0;border-radius:12px 12px 0 0;box-shadow:0 -3px 16px #000a;padding:0 10px 12px;font:15px Tahoma,Verdana,sans-serif;text-align:left}#chD[hidden]{display:none}' +
      '#chD .chH{position:sticky;top:0;z-index:2;background:#123524;display:flex;align-items:center;gap:8px;padding:7px 0 5px}#chD .chH img{width:30px;height:30px;border-radius:6px}#chD .chH b{flex:1;font-size:16px}#chD button{margin:0;min-height:40px;padding:4px 11px;font-size:14px}' +
      '.chS{background:#0b2418;border:2px solid transparent;border-radius:10px;padding:6px 8px;margin:6px 0}.chS.tu{border-color:#ffd54a}.chS.ga{background:#4a3a08;border-color:#ffd54a}.chS .n{display:flex;justify-content:space-between;gap:8px;font-weight:bold}.chS .n span:last-child{flex:none;font-weight:normal}' +
      '.chM{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:5px;margin-top:5px;max-width:380px}.chM>*{display:flex;align-items:center;justify-content:center;box-sizing:border-box;border-radius:8px;font:bold 17px Tahoma,sans-serif!important;background:#e6f1fb!important;color:#042c53!important;min-height:32px!important;padding:0!important;border:2px solid #fff!important}' +
      '.chM .g1{background:#b9e08a!important;color:#173404!important;border-color:#5f9a1f!important}.chM .g2{background:#fbc566!important;color:#412402!important;border-color:#b86f00!important}.chM .nu{animation:chN .7s ease-out}@keyframes chN{from{transform:rotate(-200deg) scale(.3)}}#chD .chM button{min-height:46px!important;font-size:21px!important}.chM .s{outline:4px solid #ff8a1e;transform:translateY(-5px)}' +
      '#chD .chR{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0;align-items:center}#chD .pri{background:#c9a227;color:#241a05;font-weight:bold;border-color:#7a5c00;flex:1;min-height:46px}#chD .pel{background:#b71c1c;color:#fff}#chD .chE{color:#ffb4b4;font-weight:bold}#chD .chG{text-align:center;font:bold 22px Georgia,serif;color:#ffd54a;margin:6px 0}#chD .ly{color:#cfe3d6;font-size:13px}#chD .ly i{display:inline-block;width:12px;height:12px;border-radius:3px;vertical-align:-1px;margin:0 3px 0 8px}' +
      '#chD label{display:flex;align-items:center;gap:8px;min-height:38px}#chD input[type=checkbox]{width:20px;height:20px;margin:0}#chD input[type=text]{flex:1;min-width:0;font-size:16px;min-height:38px;box-sizing:border-box;margin:0}#chD summary{cursor:pointer;padding:6px 0}' +
      '#chP{position:fixed;right:10px;bottom:calc(var(--bn,0px) + 76px);z-index:60;margin:0;padding:8px 14px;border:2px solid #c9a227;border-radius:20px;background:#123524;color:#fff;font:bold 14px Tahoma,Verdana,sans-serif;box-shadow:0 2px 10px #000a;cursor:pointer}#chP[hidden]{display:none}#chP.tu{background:#c9a227;color:#241a05}#telon.ab~#chP{bottom:auto;top:8px}@media(max-width:899.98px){body.dirg #chP{bottom:calc(var(--bn,0px) + var(--dgf,110px) + 72px)}}@media(min-width:761px){body:has(#tvBtn) #chP{bottom:126px}}' +
      '#chT{position:fixed;right:2vw;top:50%;transform:translateY(-50%);z-index:62;width:46vw;max-height:94vh;overflow:hidden;box-sizing:border-box;background:#123524f2;color:#fff;border:.4vh solid #c9a227;border-radius:2vh;padding:1.5vh 1.5vw;font:2.6vh Tahoma,Verdana,sans-serif}#chT .chG{font:bold 4vh Georgia,serif;color:#ffd54a;text-align:center}#chT .chS{padding:.8vh 1vw;margin:.8vh 0}#chT .chM{max-width:none;gap:.5vw}#chT .chM>*{font-size:3.4vh!important;min-height:5vh!important}#chT.muchos{font-size:2vh}#chT.muchos .chM>*{font-size:2.4vh!important;min-height:3.4vh!important}' +
      '@media(orientation:landscape) and (max-height:500px){#chD{max-height:94vh}}@media(prefers-reduced-motion:reduce){.chM .nu{animation:none}}';
    document.head.appendChild(s);
  }

  /* ---------- dibujo ---------- */
  function silla(x, i, toca) {
    const d = S.d, fin = d.st === 'fin', ga = fin && (d.gana || []).includes(i), or = x.d.map((n, j) => j).sort((a, b) => (x.g[a] || 9) - (x.g[b] || 9) || x.d[a] - x.d[b] || a - b), nu = d.ult && d.ult.s === i ? x.nu || [] : [];
    const cara = j => { const c = (x.g[j] ? 'g' + x.g[j] : '') + (nu.includes(j) && S.nuevos.includes(i) ? ' nu' : '') + (S.sel.includes(j) && toca ? ' s' : ''), t = x.d[j] + (x.g[j] ? ', combinado' : ', suelto');
      return toca ? '<button type="button" data-ch="dado" data-v="' + j + '" class="' + c + '" aria-pressed="' + S.sel.includes(j) + '" aria-label="' + t + '">' + x.d[j] + '</button>' : '<span class="' + c + '" title="' + t + '">' + x.d[j] + '</span>' };
    return '<div class="chS' + (jug() && d.tu === i ? ' tu' : '') + (ga ? ' ga' : '') + '"><div class="n"><span>' + (ga ? '🏆 ' : jug() && d.tu === i ? '▶ ' : '') + esc(x.n) + (x.yo ? ' (vos)' : '') + (d.corta === i ? ' ✂' : '') + '</span><span>' + (x.p === 0 ? '¡Chinchón! −10' : x.p + (x.p === 1 ? ' punto' : ' puntos')) + '</span></div><div class="chM">' + or.map(cara).join('') + '</div></div>';
  }
  function titulo() {
    const d = S.d; if (d.st === 'fin') { const g = (d.gana || []).map(i => d.l[i]), n = g.map(x => esc(x.n)).join(' y '); return (g[0] && g[0].p === 0 ? '¡Chinchón! ' : '') + (g.length > 1 ? 'Empate: ganan ' : 'Gana ') + n }
    return mio() ? '¡Te toca!' : 'Turno de ' + esc(tuS().n);
  }
  function jugada() { const u = S.d.ult; if (!u || S.d.corta != null) return S.d.corta != null ? '✂ Cortó ' + esc(S.d.l[S.d.corta].n) + '.' : ''; return esc(S.d.l[u.s].n) + ' cambió ' + u.de.join(' y ') + ' por <b>' + u.a.join(' y ') + '</b>.' }
  function mesa() {
    const d = S.d, j = juego(), t = tuS(); let h = '<div class="chG" role="status">' + titulo() + '</div>' + (jugada() ? '<div class="ly" style="text-align:center">' + jugada() + '</div>' : '');
    const L = d.l.map((x, i) => [x, i]), pri = ([x, i]) => j && i === d.tu ? 0 : x.yo ? 1 : 2; if (d.st === 'fin') L.sort((a, b) => a[0].p - b[0].p || a[1] - b[1]); else L.sort((a, b) => pri(a) - pri(b) || a[1] - b[1]);
    if (j) {
      h += silla(t, d.tu, true) + '<div class="ly">Tocá 1 o 2 dados que no te sirvan y volvé a tirarlos.</div><div class="chR"><button type="button" class="pri" data-ch="tirar"' + (S.sel.length ? '' : ' disabled') + '>🎲 Volver a tirar ' + (S.sel.length || '') + '</button>' +
        (t.p <= 5 ? '<button type="button" class="pel" data-ch="cortar">' + (S.corta ? '¿Seguro? Cortar' : '✂ Cortar con ' + t.p) + '</button>' : '') + '</div>'; L.shift();
    } else if (jug() && d.dir) h += '<div class="chR"><button type="button" data-ch="por">Jugar por ' + esc(t.n) + '</button></div>';
    h += L.map(([x, i]) => silla(x, i, false)).join('') + '<div class="ly"><i style="background:#b9e08a"></i><i style="background:#fbc566;margin-left:0"></i>combinados <i style="background:#e6f1fb"></i>sueltos</div>';
    if (d.dir) h += '<div class="chR">' + (d.st === 'fin' ? '<button type="button" class="pri" data-ch="otra">🔁 Revancha</button><button type="button" data-ch="armar">Cambiar jugadores</button>' : '') + '<button type="button" data-ch="fin">' + (S.ped ? '¿Seguro? Levantar la mesa' : '✖ Levantar la mesa') + '</button></div>';
    return h;
  }
  function armar() {
    const P = S.d.pjs || [], rec = (() => { try { return JSON.parse(ls('meNpc')) || [] } catch (e) { return [] } })().filter(x => !S.npc.includes(x)), n = P.filter(marcado).length + S.npc.length;
    return '<div class="ly">¿Quiénes juegan?</div>' + P.map(x => '<label><input type="checkbox" data-ch="pj" data-v="' + esc(x.pj) + '"' + (marcado(x) ? ' checked' : '') + '>' + esc(x.n) + '</label>').join('') +
      S.npc.map((x, i) => '<div class="chR" style="margin:3px 0"><b style="flex:1">' + esc(x) + ' <small>(lo jugás vos)</small></b><button type="button" data-ch="nx" data-v="' + i + '" aria-label="Sacar">✖</button></div>').join('') +
      '<div class="chR"><input type="text" id="chN" maxlength="40" placeholder="Sumar un NPC: Fade" aria-label="Nombre del NPC"><button type="button" data-ch="nmas">＋</button></div>' + (rec.length ? '<div class="chR">' + rec.map(x => '<button type="button" data-ch="nrec" data-v="' + esc(x) + '">＋ ' + esc(x) + '</button>').join('') + '</div>' : '') +
      '<div class="chR"><button type="button" class="pri" data-ch="abrir"' + (n < 2 || n > 8 ? ' disabled' : '') + '>🎲 Repartir a ' + n + '</button></div><div class="ly">' + (n < 2 ? 'Hacen falta al menos dos.' : n > 8 ? 'Hasta ocho en la mesa.' : 'Siete d12 para cada uno. Empieza uno al azar.') + '</div>';
  }
  const marcado = x => S.si.has(x.pj) || (x.hoy && !S.no.has(x.pj));
  const reglas = '<details><summary>📖 Cómo se juega</summary><div class="ly">Combiná tus 7 dados en grupos de 3 o más: <b>pierna</b> (iguales) o <b>escalera</b> (seguidos; el 12 no une con el 1). En tu turno volvés a tirar 1 o 2 dados, o <b>cortás</b> si tenés 5 puntos sueltos o menos. Al cortar gana quien tenga menos puntos sueltos. Con los 7 combinados es <b>chinchón</b> y ganás en el acto.</div></details>';
  function pintar() {
    pildora(); if (S.tv) return tele(); if (!S.ab || !el) return; if (el.parentNode !== host()) host().appendChild(el);
    const y = el.scrollTop, hay = S.d && S.d.id, i0 = el.querySelector('#chN'), foco = i0 && document.activeElement === i0, txt = i0 ? i0.value : '';
    el.innerHTML = '<div class="chH"><img src="img/ico-dados.svg" alt=""><b>Chinchón de dados</b><button type="button" data-ch="x" aria-label="Cerrar">✖</button></div>' + (S.err ? '<div class="chE" role="alert">⚠ ' + esc(S.err) + '</div>' : '') +
      (S.ok === false ? '<p>' + (S.dm ? 'Para jugar corré setup_chinchon.sql en Supabase.' : 'Todavía no está listo.') + '</p>' : !S.d ? '<p><i>Cargando…</i></p>' : hay && !S.armar ? mesa() : S.d.dir ? armar() : '<p>No hay ninguna partida abierta. La arma quien dirige la mesa.</p>') + reglas;
    const i1 = el.querySelector('#chN'); if (i1) { i1.value = txt; if (foco) i1.focus() } if (S.hace) el.querySelectorAll('button:not([data-ch=x])').forEach(b => b.disabled = true); el.scrollTop = y;
  }
  function pildora() {
    if (!pi) return; const ver = !!(S.d && S.d.id) && !S.ab && (!S.vis || S.vis()); pi.hidden = !ver; if (!ver) return; if (pi.parentNode !== host()) host().appendChild(pi);
    pi.classList.toggle('tu', mio()); pi.textContent = '🎲 Chinchón' + (mio() ? ': te toca' : S.d.st === 'fin' ? ': terminó' : '');
  }
  function tele() {
    const hay = S.d && S.d.id; tvEl.hidden = !hay; if (!hay) return; const L = S.d.l.map((x, i) => [x, i]); if (S.d.st === 'fin') L.sort((a, b) => a[0].p - b[0].p || a[1] - b[1]);
    tvEl.classList.toggle('muchos', L.length > 5); tvEl.innerHTML = '<div class="chG">' + titulo().replace('¡Te toca!', () => 'Turno de ' + esc((tuS() || {}).n || '')) + '</div>' + L.map(([x, i]) => silla(x, i, false)).join('').replace(/ \(vos\)/g, '');
  }

  /* ---------- datos ---------- */
  function poner(d) {
    const a = S.d, k = JSON.stringify(d); S.ok = true; S.err = ''; if (k === S.k) return false; S.k = k; S.d = d;
    const cambio = !a || a.id !== d.id || a.ver !== d.ver; S.nuevos = cambio && d.ult ? [d.ult.s] : [];
    if (cambio) { S.sel = []; S.por = false; S.corta = false; S.ped = false; if (mio() && !(a && a.id === d.id && a.tu === d.tu) && navigator.vibrate) try { navigator.vibrate([60, 60, 60]) } catch (e) { } }
    if (d.id && d.l.some(x => x.yo) && ls('chVis') !== String(d.id) && !S.tv) { ls('chVis', String(d.id)); if (!S.vis || S.vis()) abrir(true) }   // empezó una partida mía
    return true;
  }
  async function ver() {
    if (!S.on || S.ok === false) return; if (S.hace || (document.hidden && !S.tv)) return false; ult = Date.now(); let r; try { r = await sb.rpc('chin_ver') } catch (e) { r = { error: e } }
    if (S.hace) return false; if (r.error) { if (falta(r.error)) { S.ok = false; pintar(); return } return false }
    if (poner(r.data)) pintar(); S.nuevos = [];
  }
  async function mandar(fn, p) {
    if (S.hace) return; S.hace = true; S.err = ''; pintar(); let r; try { r = await sb.rpc(fn, p) } catch (e) { r = { error: e } } S.hace = false;
    if (r.error) { if (falta(r.error)) S.ok = false; const m = r.error.message || 'No se pudo.'; await ver(); S.err = m; pintar(); return false }
    S.sel = []; S.corta = S.ped = false; poner(r.data); pintar(); S.nuevos = []; try { rtPing('chin') } catch (e) { } return true;
  }
  const sumarNpc = t => { t = String(t || '').trim().slice(0, 40); if (t && !S.npc.includes(t)) S.npc.push(t) };
  async function clic(e) {
    const b = e.target.closest('[data-ch]'); if (!b || b.disabled) return; const a = b.dataset.ch, v = b.dataset.v, d = S.d; if (a !== 'cortar') S.corta = false; if (a !== 'fin') S.ped = false;
    if (a === 'x') return cerrar();
    if (a === 'dado') { const i = +v; S.sel = S.sel.includes(i) ? S.sel.filter(x => x !== i) : [...S.sel, i].slice(-2) }
    else if (a === 'tirar') { if (S.sel.length) return mandar('chin_tirar', { p_id: d.id, p_ver: d.ver, p_i: S.sel }) }
    else if (a === 'cortar') { if (S.corta) return mandar('chin_cortar', { p_id: d.id, p_ver: d.ver }); S.corta = true }
    else if (a === 'por') S.por = true;
    else if (a === 'otra') return mandar('chin_otra', { p_id: d.id });
    else if (a === 'fin') { if (S.ped) { S.armar = false; return mandar('chin_cerrar', { p_id: d.id }) } S.ped = true }
    else if (a === 'armar') { S.armar = true; if (!S.npc.length) S.npc = d.l.filter(x => x.npc).map(x => x.n) }
    else if (a === 'pj') { if (b.checked) { S.si.add(v); S.no.delete(v) } else { S.no.add(v); S.si.delete(v) } }
    else if (a === 'nx') S.npc.splice(+v, 1); else if (a === 'nrec') sumarNpc(v); else if (a === 'nmas') { const i = el.querySelector('#chN'); sumarNpc(i.value); i.value = '' }
    else if (a === 'abrir') { const i = el.querySelector('#chN'); sumarNpc(i.value); i.value = ''; const p = { p_pjs: S.d.pjs.filter(marcado).map(x => x.pj), p_npc: S.npc }, ar = S.armar; S.armar = false; if (await mandar('chin_abrir', p) === false) { S.armar = ar; pintar() } return }
    pintar();
  }
  function abrir(solo) { if (!S.on || S.tv) return; if (typeof MESAD !== 'undefined') MESAD.cerrar(); S.ab = true; S.err = ''; el.hidden = false; pintar(); if (solo !== true) { el.scrollTop = 0; ver() } }
  function cerrar() { S.ab = false; S.armar = false; S.sel = []; if (el) el.hidden = true; pildora() }

  function iniciar(o) {
    if (S.on || typeof sb === 'undefined') return; o = o || {}; S.on = true; S.dm = !!o.dm; S.tv = !!o.tv; S.vis = o.vis || null; estilos();
    if (S.tv) { tvEl = document.createElement('div'); tvEl.id = 'chT'; tvEl.hidden = true; document.body.appendChild(tvEl) }
    else {
      el = document.createElement('div'); el.id = 'chD'; el.hidden = true; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Chinchón de dados'); pi = document.createElement('button'); pi.type = 'button'; pi.id = 'chP'; pi.hidden = true; pi.onclick = abrir; document.body.append(el, pi);
      [el, pi].forEach(x => ['pointerdown', 'wheel', 'touchstart', 'dblclick', 'contextmenu'].forEach(ev => x.addEventListener(ev, e => e.stopPropagation(), { passive: true })));   // que no lleguen al mapa
      el.addEventListener('click', clic); el.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'chN') { e.preventDefault(); el.querySelector('[data-ch=nmas]').click() } });
      document.addEventListener('keydown', e => { if (S.ab && e.key === 'Escape') { e.stopImmediatePropagation(); cerrar() } }, true); document.addEventListener('fullscreenchange', pintar);
    }
    const oye = puOye('ch', ver); try { rtIniciar('chin', oye) } catch (e) { } document.addEventListener('visibilitychange', () => { if (!document.hidden) oye() });
    tm = setInterval(() => { pildora(); if (puVivo()) return; const viva = S.d && S.d.id, c = typeof RT !== 'undefined' && RT.ok ? 12000 : viva ? 3000 : 9000; if (Date.now() - ult >= c) ver() }, 1500); ver();
  }
  return { iniciar, abrir, cerrar, get ok() { return S.ok } };
})();
