// telon.js — 🎭 Telón del Tablero: la escena que muestra el DM tapa el mapa de los jugadores, así nadie cambia de página.
// Telón abajo = escenario_estado.mostrando (no hace falta SQL nuevo). El DM lo levanta con "🗺 Al mapa" (oculta la escena
// y, si hacía falta, muestra el tablero). Lo carga solo tablero.html (ANTES de tablero.js, que llama TELON.iniciar).
// Usa de afuera: sb, esc (app.js), rtIniciar, rtPing, rtTocaPoll (rt.js). Un solo global: TELON.
var TELON = (function () {
  const T = { on: false, modo: '', tv: false, activo: null, refrescar: null, d: null, k: '', esc: null, vis: null, min: false, solo: false,
    sus: null, prev: false, est: null, tit: '', titId: null, pleg: false, ocup: false, img: '', err: '', nuevos: [], hace: false };
  let ov = null, pill = null;
  const ls = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v) } catch (e) { } };

  function host() { return document.fullscreenElement || document.body }
  function meter() { const h = host(); if (ov && ov.parentNode !== h) h.appendChild(ov); if (pill && pill.parentNode !== h) h.appendChild(pill) }
  function estilos() {
    const s = document.createElement('style');
    s.textContent = '#telon{position:fixed;inset:0;z-index:58;background:#000;color:#fff;display:none;flex-direction:column}' +
      '#telon.ab{display:flex}' +
      '#telon .tlImg{flex:1;min-height:0;display:flex;align-items:center;justify-content:center;overflow:auto;cursor:zoom-in}' +
      '#telon .tlImg img{max-width:100%;max-height:100%;object-fit:contain;transition:opacity .25s}' +
      '#telon.x2 .tlImg{display:block;cursor:zoom-out}#telon.x2 .tlImg img{max-width:none;max-height:none;width:250%}' +
      '#telon .tlTx{max-height:40vh;overflow:auto;background:#1b1610;border-top:2px solid #c9a227;padding:6px 14px;font:16px/1.45 Georgia,serif}' +
      '#telon.solo .tlTx{display:none}' +
      '#telon h2{margin:2px 0 6px;color:#ffd54a;font:bold 20px Georgia,serif;text-align:center}' +
      '#telon .tlB{margin:4px 0 10px;white-space:pre-wrap}#telon .tlB>b{display:block;color:#ffd54a;font-size:14px}' +
      '#telon .tlB.sus{background:#2b1f3a;border-left:4px solid #b388ff;padding:4px 8px}' +
      '#telon .tlB.nv{animation:tlNv 2.4s ease-out}@keyframes tlNv{0%{background:#c9a22766}100%{background:transparent}}' +
      '#telon .tlBar{display:flex;gap:6px;justify-content:center;flex-wrap:wrap;padding:6px;background:#000}' +
      '#telon .tlBar button{font-size:15px;padding:6px 12px;margin:0}' +
      '#telon .tlPrev{background:#5c6bc0;color:#fff;text-align:center;font-size:13px;padding:3px}' +
      '#telPill{position:fixed;left:8px;bottom:34px;z-index:57;display:none;align-items:center;gap:4px;flex-wrap:wrap;max-width:calc(100% - 16px);background:#1b1610ee;color:#fff;border:2px solid #c9a227;border-radius:18px;padding:3px 8px;font:13px Tahoma,Verdana,sans-serif;box-shadow:0 2px 10px #000a}' +
      '#telPill.ab{display:flex}#telPill button{font-size:13px;padding:2px 8px;margin:0}#telPill .tlErr{color:#ffb4b4;flex-basis:100%}' +
      'body.tv #telon .tlBar{display:none}body.tv #telon .tlTx{font-size:22px}body.tv #telon h2{font-size:30px}' +
      '@media (prefers-reduced-motion:reduce){#telon .tlB.nv{animation:none}}';
    document.head.appendChild(s);
  }

  /* ---------- dibujo ---------- */
  function bloques(d) {
    return (d.bloques || []).map(b => '<div class="tlB' + (b.s ? ' sus' : '') + (T.nuevos.includes(b.id) ? ' nv' : '') + '" data-b="' + esc(String(b.id)) + '"><b>' + (b.s ? '🤫 ' : '') + esc(b.t || '') +
      (b.s ? ' <small>(solo para vos)</small>' : '') + '</b>' + esc(b.x || '') + '</div>').join('');
  }
  function ponerImg(u) {
    const im = ov.querySelector('img'); if (u === T.img) return; const primera = !T.img; T.img = u;
    if (!u) { im.removeAttribute('src'); return }
    if (primera) { im.src = u; im.style.opacity = 1; return }
    const pre = new Image(); const poner = () => { if (u !== T.img) return; im.style.opacity = 0; setTimeout(() => { if (u !== T.img) return; im.src = u; im.style.opacity = 1 }, 230) };
    pre.onload = poner; pre.onerror = poner; pre.src = u;
  }
  function pintarOv() {
    const d = T.d, abierto = !!(d && d.mostrando) && (T.prev || (T.modo !== 'dm' && !T.min));
    ov.classList.toggle('ab', abierto);
    if (!abierto) { ov.classList.remove('x2'); return }
    meter(); ponerImg(d.imagen || '');
    ov.classList.toggle('solo', T.solo);
    ov.querySelector('.tlPrev').style.display = T.prev ? '' : 'none';
    const tx = ov.querySelector('.tlTx'), hay = d.titulo || (d.bloques || []).length;
    tx.style.display = hay ? '' : 'none';
    tx.innerHTML = (d.titulo ? '<h2>' + esc(d.titulo) + '</h2>' : '') + bloques(d);
    if (T.nuevos.length) { const L = tx.querySelectorAll('.tlB.nv'), el = L[L.length - 1]; if (el) setTimeout(() => el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 60) }
    ov.querySelector('.tlBar').innerHTML = T.prev
      ? '<button type="button" data-tl="cprev">✖ Cerrar la vista previa</button>'
      : '<button type="button" data-tl="min"><b>🗺 Ver el mapa</b></button>' + (hay ? '<button type="button" data-tl="solo">' + (T.solo ? '📝 Ver los textos' : '🖼 Solo la imagen') + '</button>' : '');
  }
  function pintarPill() {
    let h = '';
    if (T.modo === 'dm') {
      const e = T.est;
      if (e && e.escena_id) {
        const tit = '«' + esc(T.tit || 'escena') + '»';
        if (T.pleg) h = '<button type="button" data-tl="pleg" title="Telón">🎭' + (e.mostrando ? ' ●' : '') + '</button>';
        else if (e.mostrando) h = '🎭 <b>Telón abajo:</b> ' + tit + ' <button type="button" data-tl="levantar"><b>🗺 Al mapa</b></button><button type="button" data-tl="prev" title="Ver lo que ven los jugadores">👁</button><button type="button" data-tl="pleg" title="Achicar">➖</button>';
        else h = '🎭 <button type="button" data-tl="bajar" title="Vuelve a tapar el mapa con la escena">Volver a ' + tit + '</button><button type="button" data-tl="pleg" title="Achicar">➖</button>';
      }
    } else if (!T.tv && T.d && T.d.mostrando && T.min) h = '<button type="button" data-tl="abrir">🎭 Ver la escena</button>';
    if (h && T.err) h += '<span class="tlErr">⚠ ' + esc(T.err) + '</span>';
    if (h && T.hace) h = h.replace(/<button /g, '<button disabled ');
    pill.innerHTML = h; pill.classList.toggle('ab', !!h); if (h) meter();
  }
  const pintar = () => { pintarOv(); pintarPill() };

  /* ---------- datos ---------- */
  async function ver() {
    if (!T.on || T.ocup || (document.hidden && !T.tv)) return; T.ocup = true;
    try {
      const dm = T.modo === 'dm';
      let r = await sb.rpc('escenario_ver', { p_tv: T.tv || dm }); if (r.error) r = await sb.rpc('escenario_ver');
      if (dm) {
        const e = await sb.from('escenario_estado').select('mostrando,escena_id').eq('id', 1).maybeSingle();
        if (!e.error) {
          T.est = e.data || null;
          const id = T.est && T.est.escena_id;
          if (id && id !== T.titId) { const t = await sb.from('escenas').select('titulo').eq('id', id).maybeSingle(); T.tit = t.data ? (t.data.titulo || '(sin título)') : ''; T.titId = id }
        }
      }
      if (r.error || !r.data) { pintarPill(); return }
      const d = r.data, ids = (d.bloques || []).map(b => b.id);
      T.nuevos = [];
      if (d.mostrando) {
        if (d.escena !== T.esc) {   // escena nueva (o primera carga): baja el telón, salvo que ya la hayas achicado antes
          T.esc = d.escena; T.vis = new Set(ids); T.solo = false; T.min = !dm && ls('telMin') === String(d.escena);
        } else {
          const nv = ids.filter(i => !T.vis.has(i)); nv.forEach(i => T.vis.add(i));
          if (nv.length && !dm) { T.nuevos = nv; T.min = false; T.solo = false; ls('telMin', '') }   // texto nuevo revelado: vuelve a abrirse
        }
      } else { T.esc = null; if (T.prev) T.prev = false }
      if (!dm && !T.tv) {   // susurros: vibra con uno nuevo
        const sus = (d.bloques || []).filter(b => b.s).map(b => b.id);
        if (T.sus && sus.some(i => !T.sus.includes(i)) && navigator.vibrate) navigator.vibrate([120, 80, 120]);
        T.sus = sus;
      }
      const k = JSON.stringify(d) + '|' + JSON.stringify(T.est) + '|' + T.min;
      if (k === T.k && !T.nuevos.length) { pintarPill(); return }
      T.k = k; T.d = d; pintar();
    } catch (e) { } finally { T.ocup = false }
  }

  /* ---------- acciones del DM ---------- */
  async function fijar(mostrando) {
    T.err = ''; T.hace = true; pintarPill();
    try {
      const u = await sb.from('escenario_estado').update({ mostrando, actualizado: new Date().toISOString() }).eq('id', 1);
      if (u.error) { T.err = u.error.message; return }
      if (!mostrando && T.activo && !T.activo()) {   // al levantar el telón, que los jugadores vean el tablero
        const a = await sb.from('tablero_estado').update({ activo: true }).eq('id', 1);
        if (a.error) T.err = 'No se pudo mostrar el tablero: ' + a.error.message;
        else try { rtPing('tablero') } catch (e) { }
      }
      try { rtPing('escenario') } catch (e) { }
      if (T.est) T.est.mostrando = mostrando; T.prev = false;
    } finally { T.hace = false; T.k = ''; await ver(); if (T.refrescar) T.refrescar() }
  }

  function clic(e) {
    const b = e.target.closest('[data-tl]'); if (!b || b.disabled) return; const a = b.dataset.tl;
    if (a === 'min') { T.min = true; T.prev = false; ls('telMin', String(T.esc || '')); }
    else if (a === 'abrir') { T.min = false; ls('telMin', ''); }
    else if (a === 'solo') T.solo = !T.solo;
    else if (a === 'prev') { T.prev = true; T.solo = false }
    else if (a === 'cprev') T.prev = false;
    else if (a === 'pleg') { T.pleg = !T.pleg; ls('telPleg', T.pleg ? '1' : '') }
    else if (a === 'levantar') { fijar(false); return }
    else if (a === 'bajar') { fijar(true); return }
    T.k = ''; pintar();
  }

  function iniciar(o) {
    if (T.on || !o || (o.modo !== 'dm' && o.modo !== 'jug') || typeof sb === 'undefined') return;
    T.on = true; T.modo = o.modo; T.tv = !!o.tv; T.activo = o.activo || null; T.refrescar = o.refrescar || null; T.pleg = ls('telPleg') === '1';
    estilos();
    ov = document.createElement('div'); ov.id = 'telon';
    ov.innerHTML = '<div class="tlPrev">👁 Vista previa: así lo ven los jugadores</div><div class="tlImg"><img alt="Escena"></div><div class="tlTx"></div><div class="tlBar"></div>';
    pill = document.createElement('div'); pill.id = 'telPill';
    document.body.appendChild(ov); document.body.appendChild(pill);
    // que los toques, la rueda y los gestos no lleguen al mapa (en pantalla completa viven dentro de #vista)
    [ov, pill].forEach(x => ['pointerdown', 'wheel', 'touchstart', 'dblclick', 'contextmenu'].forEach(ev => x.addEventListener(ev, e => e.stopPropagation(), { passive: true })));
    ov.addEventListener('click', clic); pill.addEventListener('click', clic);
    ov.querySelector('.tlImg').addEventListener('click', () => ov.classList.toggle('x2'));
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && ov.classList.contains('ab') && !T.tv) { if (T.prev) T.prev = false; else { T.min = true; ls('telMin', String(T.esc || '')) } T.k = ''; pintar() } });
    document.addEventListener('fullscreenchange', meter);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) ver() });
    try { rtIniciar('escenario', ver) } catch (e) { }
    setInterval(() => { try { if (rtTocaPoll(8)) ver() } catch (e) { ver() } }, 4000);
    ver();
  }

  return { iniciar, ver, abierto: () => !!(ov && ov.classList.contains('ab')) };
})();
