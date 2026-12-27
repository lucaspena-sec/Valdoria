// telon.js — 🎭 Telón del Tablero: la escena que muestra el DM tapa el mapa de los jugadores, así nadie cambia de página.
// Telón abajo = escenario_estado.mostrando (no hace falta SQL nuevo). El DM lo levanta con "🗺 Al mapa" (oculta la escena
// y, si hacía falta, muestra el tablero). Lo carga solo tablero.html (ANTES de tablero.js, que llama TELON.iniciar).
// Usa de afuera: sb, esc (app.js), rtIniciar, rtPing, rtTocaPoll (rt.js). Un solo global: TELON.
var TELON = (function () {
  const T = { on: false, modo: '', tv: false, activo: null, refrescar: null, d: null, k: '', esc: null, vis: null, min: false, solo: false,
    sus: null, prev: false, est: null, tit: '', titId: null, pleg: false, ocup: false, img: '', err: '', nuevos: [], hace: false };
  let ov = null, pill = null;
  const ls = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v) } catch (e) { } };

  function host() { const f = document.fullscreenElement; return !f || f === document.documentElement ? document.body : f }   // en la tele la pantalla completa es toda la página: adentro de <body> valen los estilos body.tv
  // la pastilla va en la línea del menú (#telHost); en pantalla completa, sobre el mapa
  function linea() { return !document.fullscreenElement && !document.body.classList.contains('fsx') && document.getElementById('telHost') }
  function meter() { const h = host(), hp = linea() || h; if (ov && ov.parentNode !== h) h.appendChild(ov); if (pill && pill.parentNode !== hp) { hp.appendChild(pill); pintarPill() } if (P.flot && P.flot.parentNode !== h) h.appendChild(P.flot) }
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
      'body.tv #telon .tlBar{display:none}body.tv #telon .tlImg{position:absolute;inset:0;overflow:hidden;cursor:none}body.tv #telon .tlImg img{width:100%;height:100%;position:relative}body.tv #telon .tlFo{position:absolute;inset:-6vh;background:center/cover no-repeat;filter:blur(4vh) brightness(.45)}body.tv #telon .tlTx{position:absolute;left:0;right:0;bottom:0;max-height:none;box-sizing:border-box;overflow:hidden;border:0;padding:9vh 7vw 3.5vh;font:var(--tf,4vh)/1.4 Georgia,serif;background:linear-gradient(transparent,#000c 7vh,#000e);text-shadow:0 .2vh .6vh #000}body.tv #telon.lado .tlImg{right:42vw}body.tv #telon.lado .tlTx{left:58vw;top:0;padding:4vh 2.5vw;background:#14100b;border-left:.4vh solid #c9a227;display:flex;flex-direction:column;overflow:auto;scrollbar-width:none}body.tv #telon.lado .tlTx>:first-child{margin-top:auto}body.tv #telon.lado .tlTx>:last-child{margin-bottom:auto}body.tv #telon.sinft .tlTx{top:0;display:flex;flex-direction:column;overflow:auto;scrollbar-width:none;padding:6vh 12vw;background:radial-gradient(#2a2015,#0b0805)}body.tv #telon.sinft .tlTx>:first-child{margin-top:auto}body.tv #telon.sinft .tlTx>:last-child{margin-bottom:auto}body.tv #telon h2{font-size:1.5em;margin:0 0 .3em}body.tv #telon .tlB{margin:0 0 .6em}body.tv #telon .tlB>b{font-size:.75em}body.tv #telon .tlCt{position:fixed;right:2vw;top:2vh;z-index:3}body.tv #telon .telCt,body.tv #telCts .telCt{font-size:3vh;border-radius:2vh;padding:.6vh 1.6vh}' +
      '#tlEsc{position:fixed;right:8px;top:60px;bottom:60px;width:min(360px,calc(100% - 16px));z-index:59;display:none;flex-direction:column;background:#f4ecd8;color:#222;border:2px solid #c9a227;border-radius:8px;box-shadow:0 4px 16px #000a;font:14px Tahoma,Verdana,sans-serif}' +
      '#tlEsc.ab{display:flex}#tlEsc .tpHd{display:flex;align-items:center;gap:6px;padding:4px 6px;background:#3a2c14;color:#ffd54a;border-radius:6px 6px 0 0}#tlEsc .tpHd b{flex:1}#tlEsc .tpHd button{margin:0;padding:2px 9px}' +
      '#tlEsc .tpIn{overflow-y:auto;padding:4px 6px;flex:1;min-height:0;overscroll-behavior:contain}' +
      '.tpPanel button{margin:2px 0}.tpPanel select{width:auto;max-width:100%}.tpSes{display:block;margin:2px 0 6px}' +
      '.tpCur{display:flex;gap:6px;align-items:flex-start;margin:4px 0}.tpCur img{width:96px;height:64px;object-fit:cover;border:3px solid #555;flex:none}.tpCur.live img{border-color:#d22}' +
      '.tpRow{display:flex;gap:4px;flex-wrap:wrap}.tpTit{font-weight:bold;margin:8px 0 2px}' +
      '.tpB{border-top:1px dotted #aaa;padding:2px 0}.tpB summary{cursor:pointer}.tpB.nota{color:#666}.tpB.leer .tpX{background:#fff8e6;border-left:4px solid #8a5a22;padding:4px 8px}' +
      '.tpX{white-space:pre-wrap;font:16px/1.45 Georgia,serif;margin:3px 0 6px}.tpB.nota .tpX{font:13px Tahoma,sans-serif}' +
      '.tpOjo{padding:1px 6px;font-size:15px}.tpOjo.on{background:#fff;border-color:#ffd54a}' +
      '.tpCam{display:block;width:100%;text-align:left}.tpCam small{display:block;color:#555}' +
      '.tpList{display:flex;flex-wrap:wrap;gap:4px}.tpList button{font-size:13px;padding:3px 7px}.tpList .jug{opacity:.6}.tpList .cur{outline:3px solid #ffd54a}.tpList .live{outline:3px solid #d22}' +
      '.tpFuera{border:2px solid #d22;background:#fff3f3;padding:4px;margin:4px 0}.tpErr{color:#b00}.tpPie{margin:10px 0 2px;font-size:12px}' +
      '.telCt{display:inline-block;background:#1b1610e6;color:#fff;border:1px solid #c9a227;border-radius:12px;padding:2px 10px;margin:2px 4px 2px 0;font:14px Tahoma,Verdana,sans-serif}.telCt b{color:#ffd54a}.telCt i{color:#ff8a65;font-style:normal;letter-spacing:1px}.telCt.cb{animation:tlNv 2s ease-out}' +
      '#telCts{position:absolute;left:8px;top:calc(var(--tt,0px) + 6px);z-index:12;pointer-events:none;max-width:60%}body.tv #telCts{left:auto;right:2vw;top:2vh;text-align:right}' +
      '.tpFo{display:flex;gap:4px;overflow-x:auto;padding:3px}.tpFo button{flex:0 0 76px;padding:0;border:3px solid #777;background:#222;color:#fff;overflow:hidden}.tpFo .viva{border-color:#d22}.tpFo .sel{outline:3px solid #ffd54a}.tpFo img{display:block;width:100%;height:44px;object-fit:cover}.tpFo small{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
      '.tpC{display:flex;gap:4px;align-items:flex-start;border:1px solid #a89f80;padding:3px 5px;margin:3px 0}.tpC>div{flex:1;min-width:0}.tpC button{min-width:36px}.tpC small{display:block;color:#555}' +
      '@media (prefers-reduced-motion:reduce){#telon .tlB.nv{animation:none}}';
    document.head.appendChild(s);
  }

  /* ---------- dibujo ---------- */
  // 🔢 contadores que el DM dejó a la vista: sobre la escena y, con el telón arriba, sobre el mapa
  function cts(d) {
    return ((d && d.conts) || []).map(c => '<span class="telCt' + (T.ctA && T.ctA[c.n] !== undefined && T.ctA[c.n] !== c.v ? ' cb' : '') + '"><b>' + esc(c.n || 'Contador') + '</b> ' + (+c.v || 0) + ' de ' + (+c.mx || 0) + (c.mx <= 10 ? ' <i>' + '●'.repeat(+c.v || 0) + '</i>' : '') + '</span>').join('');
  }
  function pintarCts() {
    const v = document.getElementById('vista'); if (!v) return; let e = document.getElementById('telCts');
    const h = ov.classList.contains('ab') ? '' : cts(T.d); if (!e) { if (!h) return; e = document.createElement('div'); e.id = 'telCts'; v.appendChild(e) }
    if (e._h !== h) { e._h = h; e.innerHTML = h }
  }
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
    const d = T.d, abierto = !!(d && d.mostrando) && !T.no && (T.prev || (T.modo !== 'dm' && !T.min));
    ov.classList.toggle('ab', abierto);
    if (!abierto) { ov.classList.remove('x2'); return }
    meter(); ponerImg(d.imagen || ''); ov.querySelector('img').style.display = d.imagen ? '' : 'none';
    ov.classList.toggle('solo', T.solo && !!d.imagen);
    ov.querySelector('.tlPrev').style.display = T.prev ? '' : 'none';
    const tx = ov.querySelector('.tlTx'), ct = cts(d), hay = d.titulo || ct || (d.bloques || []).length;
    tx.style.display = hay ? '' : 'none';
    tx.innerHTML = (T.tv && ct ? '<div class="tlCt">' + ct + '</div>' : ct) + (d.titulo ? '<h2>' + esc(d.titulo) + '</h2>' : '') + bloques(d);
    if (T.tv) acomodar(tx, d);
    if (T.nuevos.length) { const L = tx.querySelectorAll('.tlB.nv'), el = L[T.tv ? 0 : L.length - 1]; if (el) setTimeout(() => el.scrollIntoView({ block: T.tv ? 'start' : 'nearest', behavior: 'smooth' }), 60) }
    ov.querySelector('.tlBar').innerHTML = T.prev
      ? '<button type="button" data-tl="cprev">✖ Cerrar la vista previa</button>'
      : '<button type="button" data-tl="min"><b>🗺 Ver el mapa</b></button>' + (T.dados ? '<button type="button" data-tl="tirar"><img src="img/ico-dados.svg" alt="" style="width:22px;height:22px;border-radius:4px;vertical-align:-6px"> <b>Tirar</b></button>' : '') + (!T.tv && typeof NOTAS !== 'undefined' ? '<button type="button" data-tl="notas"><b>📝 Notas</b></button>' : '') + (hay && d.imagen ? '<button type="button" data-tl="solo">' + (T.solo ? '📝 Ver los textos' : '🖼 Solo la imagen') + '</button>' : '');
  }
  // la tele: foto a toda la pantalla y el texto abajo, lo más grande que entre; si es largo, pasa a una columna al costado de la foto
  function acomodar(tx, d) {
    let fo = ov.querySelector('.tlFo'); if (!fo) { fo = document.createElement('div'); fo.className = 'tlFo'; ov.querySelector('.tlImg').prepend(fo) }
    fo.style.backgroundImage = d.imagen ? 'url("' + String(d.imagen).replace(/["\\\n]/g, encodeURIComponent) + '")' : 'none';
    const H = innerHeight, c = ov.classList, tam = v => tx.style.setProperty('--tf', v + 'vh');
    c.remove('lado'); c.toggle('sinft', !d.imagen);
    if (d.imagen) { for (const v of [4.4, 3.9, 3.4]) { tam(v); if (tx.offsetHeight <= H * .46) return } c.add('lado') }
    for (const v of [4.6, 4, 3.5, 3, 2.6]) { tam(v); if (tx.scrollHeight <= tx.clientHeight + 2) return }
  }
  function pintarPill() {
    let h = '';
    if (T.modo === 'dm' && linea()) {   // en la línea del menú: corto (las escenas están en 🎬, en la barra de la izquierda)
      const e = T.est, tit = '«' + esc(T.tit || 'escena') + '»';
      if (e && e.escena_id) h = e.mostrando
        ? '<span class="lg">🎭 <b>Telón abajo:</b> ' + tit + '</span><button type="button" data-tl="levantar" title="Levanta el telón: los jugadores ven el mapa">🗺 Al mapa</button><button type="button" data-tl="prev" title="Ver lo que ven los jugadores">👁</button>'
        : '<button type="button" data-tl="bajar" title="Vuelve a tapar el mapa con la escena">🎭 Volver<span class="lg"> a ' + tit + '</span></button>';
    } else if (T.modo === 'dm') {
      const e = T.est;
      if (e && e.escena_id) {
        const tit = '«' + esc(T.tit || 'escena') + '»';
        if (T.pleg) h = '';
        else if (e.mostrando) h = '🎭 <b>Telón abajo:</b> ' + tit + ' <button type="button" data-tl="levantar"><b>🗺 Al mapa</b></button><button type="button" data-tl="prev" title="Ver lo que ven los jugadores">👁</button><button type="button" data-tl="pleg" title="Achicar">➖</button>';
        else h = '🎭 <button type="button" data-tl="bajar" title="Vuelve a tapar el mapa con la escena">Volver a ' + tit + '</button><button type="button" data-tl="pleg" title="Achicar">➖</button>';
      }
      if (T.pleg) h = '<button type="button" data-tl="pleg" title="Telón y escenas">🎭' + (e && e.mostrando ? ' ●' : '') + '</button>';
      else h = (h ? h.replace('<button type="button" data-tl="pleg"', '<button type="button" data-tl="esc" title="Escenas de la sesión"' + (P.el && P.flot && P.flot.contains(P.el) ? ' class="on"' : '') + '>🎬</button><button type="button" data-tl="pleg"') : '<button type="button" data-tl="esc">🎬 Escenas</button>');
    } else if (!T.tv && T.d && T.d.mostrando && T.min) h = '<button type="button" data-tl="abrir">🎭 Ver la escena</button>';
    if (h && T.err) h += '<span class="tlErr">⚠ ' + esc(T.err) + '</span>';
    if (h && T.hace) h = h.replace(/<button /g, '<button disabled ');
    pill.innerHTML = h; pill.classList.toggle('ab', !!h); if (h) meter();
  }
  const pintar = () => { pintarOv(); pintarPill(); pintarCts() };

  /* ---------- datos ---------- */
  async function ver() {
    if (!T.on) return; if (T.ocup || (document.hidden && !T.tv)) return false; T.ocup = true;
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
      if (r.error || !r.data) { pintarPill(); return false }
      const d = r.data, ids = (d.bloques || []).map(b => b.id);
      T.nuevos = [];
      if (d.mostrando) {
        if (d.escena !== T.esc) {   // escena nueva (o primera carga): baja el telón, salvo que ya la hayas achicado antes
          T.esc = d.escena; T.vis = new Set(ids); T.solo = false; T.min = !dm && ls('telMin') === String(d.escena);
        } else {
          const nv = ids.filter(i => !T.vis.has(i)); nv.forEach(i => T.vis.add(i));
          if (nv.length && !dm) { T.nuevos = nv; T.min = false; T.solo = false; ls('telMin', '') }   // texto nuevo revelado: vuelve a abrirse
          else if (!dm && T.imA && d.imagen && d.imagen !== T.imA) { T.min = false; ls('telMin', '') }   // otra foto de la misma escena: también
        }
        T.imA = d.imagen || '';
      } else { T.esc = null; if (T.prev) T.prev = false }
      if (!dm && !T.tv) {   // susurros: vibra con uno nuevo
        const sus = (d.bloques || []).filter(b => b.s).map(b => b.id);
        if (T.sus && sus.some(i => !T.sus.includes(i)) && navigator.vibrate) navigator.vibrate([120, 80, 120]);
        T.sus = sus;
      }
      const k = JSON.stringify(d) + '|' + JSON.stringify(T.est) + '|' + T.min;
      if (k === T.k && !T.nuevos.length) { pintarPill(); return }
      T.k = k; T.d = d; pintar();
      T.ctA = {}; (d.conts || []).forEach(c => T.ctA[c.n] = c.v);
    } catch (e) { } finally { T.ocup = false; if (T.modo === 'dm' && P.el) pRefrescar() }
  }

  /* ---------- acciones del DM ---------- */
  async function fijar(mostrando) {
    if (T.hace) return; T.err = ''; T.hace = true; pintarPill(); let av = '';
    try {
      // al levantar el telón se abre el mapa de esa escena (si tiene, y no hay un combate en curso)
      if (!mostrando && T.mapa && T.est && T.est.escena_id) try { av = await T.mapa(T.est.escena_id) || '' } catch (e) { }
      const u = await sb.from('escenario_estado').update({ mostrando, actualizado: new Date().toISOString() }).eq('id', 1);
      if (u.error) { T.err = u.error.message; return }
      if (!mostrando && T.activo && !T.activo()) {   // al levantar el telón, que los jugadores vean el tablero
        const a = await sb.from('tablero_estado').update({ activo: true }).eq('id', 1);
        if (a.error) T.err = 'No se pudo mostrar el tablero: ' + a.error.message;
        else try { rtPing('tablero') } catch (e) { }
      }
      try { rtPing('escenario') } catch (e) { }
      if (T.est) T.est.mostrando = mostrando; T.prev = false; if (av && !T.err) T.err = av;
    } finally { T.hace = false; T.k = ''; await ver(); if (T.refrescar) T.refrescar() }
  }

  function clic(e) {
    const b = e.target.closest('[data-tl]'); if (!b || b.disabled) return; const a = b.dataset.tl;
    if (a === 'tirar') { MESAD.abrir(); return }
    if (a === 'notas') { NOTAS.alternar(); return }
    if (a === 'min') { if (T.dados) { MESAD.cerrar(); CHIN.cerrar() } T.min = true; T.prev = false; ls('telMin', String(T.esc || '')); }
    else if (a === 'abrir') { T.min = false; ls('telMin', ''); }
    else if (a === 'solo') T.solo = !T.solo;
    else if (a === 'prev') { T.prev = true; T.solo = false }
    else if (a === 'cprev') T.prev = false;
    else if (a === 'pleg') { T.pleg = !T.pleg; ls('telPleg', T.pleg ? '1' : '') }
    else if (a === 'levantar') { fijar(false); return }
    else if (a === 'bajar') { fijar(true); return }
    else if (a === 'esc') { if (P.el && P.flot && P.flot.contains(P.el)) panelCerrar(); else panel(); return }
    T.k = ''; pintar();
  }


  /* ---------- 🎬 Escenas para el DM (barra lateral del Tablero o ventanita) ---------- */
  const P = { el: null, flot: null, ses: null, vista: null, ES: [], SC: [], t: 0, carg: false, err: '', est0: '' };
  const titE = s => (s && s.titulo) || '(sin título)';
  const sesDe = id => P.ES.find(x => x.id == id);
  const escDe = id => P.SC.find(x => x.id == id);
  const jugadasDe = e => new Set(((e && e.diario) || []).filter(x => x.k === 'esc' && x.e).map(x => +x.e));
  async function pCargar() {
    if (P.carg) return; P.carg = true;
    try {
      const [a, b] = await Promise.all([sb.from('escenarios').select('*').order('nombre'), sb.from('escenas').select('*').order('orden')]);
      if (a.error || b.error) { P.err = (a.error || b.error).message; return }
      P.ES = a.data || []; P.SC = b.data || []; P.err = ''; P.t = Date.now();
    } catch (e) { P.err = String(e.message || e) } finally { P.carg = false }
  }
  function pSesion() {   // la sesión de la escena en pantalla manda; si no, la última elegida
    const e = T.est && escDe(T.est.escena_id);
    if (e && P.est0 !== String(T.est.escena_id)) { P.est0 = String(T.est.escena_id); P.ses = e.escenario_id; P.vista = e.id }
    if (!P.ses || !sesDe(P.ses)) { const g = +ls('telSes'); P.ses = sesDe(g) ? g : (P.ES.find(x => x.estado !== 'arch' && x.estado !== 'jugada' && !x.banco) || P.ES[0] || {}).id || null }
    const L = P.SC.filter(x => x.escenario_id == P.ses);
    if (!P.vista || !L.some(x => x.id == P.vista)) P.vista = (L[0] || {}).id || null;
    return L;
  }
  function pHtml() {
    if (P.err) return '<p class="tpErr">⚠ ' + esc(P.err) + '</p>';
    if (!P.t) return '<p><i>Cargando escenas…</i></p>';
    if (!P.ES.length) return '<p><i>No hay sesiones. Crealas en 🎬 Escenarios.</i></p>';
    const L = pSesion(), E = sesDe(P.ses), J = jugadasDe(E), s = escDe(P.vista), est = T.est || {};
    const live = x => !!(x && est.mostrando && est.escena_id == x.id);
    const ord = { prep: 1, lista: 0, jugada: 3, arch: 4 };
    let h = '<label class="tpSes">Sesión <select data-tp="ses">' + P.ES.slice().sort((a, b) => (ord[a.estado] || 0) - (ord[b.estado] || 0) || a.nombre.localeCompare(b.nombre)).map(e => '<option value="' + e.id + '"' + (e.id == P.ses ? ' selected' : '') + '>' + (e.banco ? '⚡ ' : '') + esc(e.nombre) + (e.estado === 'jugada' ? ' ✔' : e.estado === 'arch' ? ' 📦' : '') + '</option>').join('') + '</select></label>';
    const en = escDe(est.escena_id);
    if (est.mostrando && en && en.id != P.vista) h += '<div class="tpFuera">📺 En pantalla: <b>' + esc(titE(en)) + '</b> <button type="button" data-tp="ver" data-id="' + en.id + '">Ir</button><button type="button" data-tp="mapa">🗺 Al mapa</button></div>';
    if (s) {
      const bq = (s.bloques || []).filter(b => (b.x || '').trim());
      h += '<div class="tpCur' + (live(s) ? ' live' : '') + '">' + (viva(s).u ? '<img src="' + esc(viva(s).u) + '" alt="">' : '') + '<div><b>' + esc(titE(s)) + '</b>' + (s.lugar ? '<br><small>📍 ' + esc(s.lugar) + '</small>' : '') +
        '<br><small>' + (live(s) ? '🎭 <b>Telón abajo</b>: los jugadores la ven' : (est.escena_id == s.id ? 'Telón arriba (están en el mapa)' : 'No se está mostrando')) + (J.has(s.id) ? ' · ✔ jugada' : '') + '</small></div></div>';
      h += '<div class="tpRow">' + (live(s) ? '<button type="button" data-tp="mapa"><b>🗺 Al mapa</b></button><button type="button" data-tp="prev">👁 Vista previa</button>' : '<button type="button" data-tp="mos" data-id="' + s.id + '"><b>📺 ' + (est.escena_id == s.id ? 'Volver a la escena' : 'Mostrar') + '</b></button>') + '</div>';
      const F = fotos(s), v = viva(s), z = F.find(f => P.fs && P.fs.e == s.id && f.id === P.fs.id) || v;
      if ('fotos' in s && F.length > 1) h += '<div class="tpFo">' + F.map(f => '<button type="button" data-tp="fot" data-f="' + esc(f.id) + '" class="' + (f.id === v.id ? 'viva ' : '') + (f.id === z.id ? 'sel' : '') + '"><img src="' + esc(f.u) + '" alt=""><small>' + esc(f.n) + '</small></button>').join('') + '</div>' +
        (z.id !== v.id ? '<button type="button" data-tp="fotok" data-f="' + esc(z.id) + '"><b>' + (live(s) ? '📺 Mostrar «' : '✔ Dejar lista «') + esc(z.n) + '»</b></button>' : '');
      h += contsDe(s).map(c => { const L = (c.ef || []).filter(x => (x.x || '').trim()).sort((p, q) => p.en - q.en), a = L.filter(x => x.en <= c.v).pop(), q = L.find(x => x.en > c.v), b = (k, t) => '<button type="button" data-tp="' + k + '" data-c="' + esc(c.id) + '">' + t + '</button>';
        return '<div class="tpC"><div><b>' + esc(c.n || 'Contador') + '</b> ' + c.v + ' de ' + c.mx + (a ? '<br><b>' + a.en + ':</b> ' + esc(a.x) : '') + (q ? '<small>Al llegar a ' + q.en + ': ' + esc(q.x) + '</small>' : '') + '</div>' + b('ct-', '−') + b('ct+', '＋') + b('ctv', c.ver ? '👁' : '🙈') + '</div>' }).join('');
      if (bq.length) h += '<div class="tpTit">📝 Textos <small>(👁 revela al instante)</small></div>' + bq.map(b => '<details class="tpB' + (b.k === 'leer' ? ' leer' : b.k === 'nota' ? ' nota' : '') + '"><summary>' +
        (b.k === 'nota' ? '<span class="tpOjo" title="Nota del DM: nunca la ven">🔒</span>' : '<button type="button" class="tpOjo' + (b.v ? ' on' : '') + '" data-tp="ojo" data-b="' + esc(String(b.id)) + '">' + (b.v ? '👁' : '🙈') + '</button>') +
        ' ' + (b.k === 'leer' ? '📖 ' : '') + esc(b.t || '') + (b.p ? ' 🤫' : '') + '</summary><div class="tpX">' + (b.k === 'nota' && typeof PEDIR !== 'undefined' ? PEDIR.marcar(b.x) : esc(b.x || '')) + '</div></details>').join('');
      else h += '<p><small><i>Esta escena no tiene textos.</i></small></p>';
      const C = (s.lleva || []).map(c => ({ c, d: escDe(c.e) })).filter(x => x.d);
      if (C.length) h += '<div class="tpTit">➡ ¿A dónde van?</div>' + C.map(({ c, d }) => '<button type="button" class="tpCam" data-tp="mos" data-id="' + d.id + '">▶ ' + esc(titE(d)) + (d.escenario_id != P.ses ? ' <small>(' + esc((sesDe(d.escenario_id) || {}).nombre || '') + ')</small>' : '') + (J.has(d.id) ? ' ✔' : '') + (c.t ? '<small>' + esc(c.t) + '</small>' : '') + '</button>').join('');
    }
    if (L.length) h += '<div class="tpTit">🧭 Escenas de la sesión <small>(tocá una para verla acá)</small></div><div class="tpList">' + L.map(x => '<button type="button" data-tp="ver" data-id="' + x.id + '" class="' + (x.id == P.vista ? 'cur ' : '') + (live(x) ? 'live ' : '') + (J.has(x.id) ? 'jug' : '') + '">' + (live(x) ? '📺 ' : '') + esc(titE(x)) + (J.has(x.id) ? ' ✔' : '') + '</button>').join('') + '</div>';
    else h += '<p><small><i>Esta sesión no tiene escenas.</i></small></p>';
    return h + '<p class="tpPie"><a href="dm-escenarios.html" target="_blank">✏ Editar escenas y 📖 Narrador</a></p>' + (typeof PEDIR !== 'undefined' ? '<button type="button" data-tp="ped">🎲 Pedir una tirada</button>' : '') + (T.dados ? '<button type="button" data-tp="tir">🎲 Tirar yo</button>' : '');
  }
  function pPintar() {
    if (!P.el) return; const h = pHtml(); if (P.el._h === h) return; P.el._h = h;
    const st = P.el.scrollTop; P.el.innerHTML = h; P.el.scrollTop = st;
  }
  async function pRefrescar(forzar) { if (!P.el) return; if (forzar || Date.now() - P.t > 15000) await pCargar(); pPintar() }
  async function pMostrar(id) {
    const s = escDe(id); if (!s) return;
    const u = await sb.from('escenario_estado').update({ escenario_id: s.escenario_id, escena_id: s.id, mostrando: true, actualizado: new Date().toISOString() }).eq('id', 1);
    if (u.error) { P.err = u.error.message; pPintar(); return }
    try { rtPing('escenario') } catch (e) { }
    T.est = Object.assign(T.est || {}, { escena_id: s.id, mostrando: true }); T.titId = s.id; T.tit = titE(s); P.vista = s.id; P.ses = s.escenario_id; P.est0 = String(s.id);
    const E = sesDe(s.escenario_id);   // diario de la sesión (si existe la columna)
    if (E && 'diario' in E) try {   // se parte de cómo está ahora: la página de Escenarios también anota
      const r = await sb.from('escenarios').select('diario').eq('id', E.id).maybeSingle();
      if (!r.error && r.data) { E.diario = (r.data.diario || []).concat({ ts: new Date().toISOString(), k: 'esc', x: titE(s), e: s.id }).slice(-300); await sb.from('escenarios').update({ diario: E.diario }).eq('id', E.id); rtPing('escenario') }
    } catch (e) { }
    T.k = ''; await ver(); if (T.refrescar) T.refrescar(); pPintar();
  }
  /* fotos y contadores (setup_escenas_ricas.sql): las mismas reglas que en dm-escenarios.html */
  const fotos = s => [{ id: '', u: s.imagen, n: 'Principal' }].concat(s.fotos || []).filter(f => f.u);
  const viva = s => (s.fotos || []).find(f => f.id === s.foto) || { id: '', u: s.imagen, n: 'Principal' };
  const nrm = t => String(t || '').trim().toLowerCase();
  const contsDe = s => ((sesDe(s.escenario_id) || {}).conts || []).filter(c => c.al === 'ses' || (c.al === 'lug' ? nrm(c.l) === nrm(s.lugar) : c.e == s.id));
  async function pFoto(id) {
    const s = escDe(P.vista); if (!s) return; const u = await sb.from('escenas').update({ foto: id || null }).eq('id', s.id);
    if (u.error) P.err = u.error.message; else { s.foto = id || null; P.fs = null; try { rtPing('escenario') } catch (e) { } }
    pPintar(); ver();
  }
  let CQ = Promise.resolve();
  function pCont(id, fn) {   // sobre el valor que haya ahora en la base
    const s = escDe(P.vista); if (!s) return; const sid = s.escenario_id;
    CQ = CQ.then(async () => {
      const r = await sb.from('escenarios').select('conts').eq('id', sid).maybeSingle(); if (r.error) throw r.error; if (!r.data) return;
      const L = r.data.conts || [], c = L.find(x => x.id === id); if (!c) return; fn(c); c.v = Math.max(0, Math.min(c.mx, c.v || 0));
      const u = await sb.from('escenarios').update({ conts: L }).eq('id', sid); if (u.error) throw u.error;
      const E = sesDe(sid); if (E) E.conts = L; pPintar(); try { rtPing('escenario') } catch (e) { } ver();
    }).catch(e => { P.err = 'No se guardó el contador: ' + (e.message || e); pPintar() });
  }
  async function pOjo(bid) {
    const s = escDe(P.vista); if (!s) return; const b = (s.bloques || []).find(x => x.id == bid); if (!b || b.k === 'nota') return; const v = !b.v;
    const L = P.SC.filter(x => x.escenario_id == s.escenario_id && (x.bloques || []).some(y => y.id == bid));
    for (const x of L) {   // se parte de los textos como están ahora, para no pisar lo que se esté escribiendo en Escenarios
      const r = await sb.from('escenas').select('bloques').eq('id', x.id).maybeSingle(); if (r.error) { P.err = r.error.message; break } if (!r.data) continue;
      const bq = r.data.bloques || []; bq.forEach(y => { if (y.id == bid && y.k !== 'nota') y.v = v });
      const u = await sb.from('escenas').update({ bloques: bq }).eq('id', x.id); if (u.error) { P.err = u.error.message; break } x.bloques = bq
    }
    try { rtPing('escenario') } catch (e) { }
    pPintar();
  }
  function pClic(e) {
    const b = e.target.closest('[data-tp]'); if (!b || b.disabled || b.tagName === 'SELECT') return; const a = b.dataset.tp;
    if (a === 'x') { panelCerrar(); return }
    if (b.tagName === 'BUTTON' && b.closest('summary')) e.preventDefault();
    if (a === 'ped') PEDIR.abrir();
    else if (a === 'tir') MESAD.abrir();
    else if (a === 'ver') { P.vista = +b.dataset.id; const s = escDe(P.vista); if (s) P.ses = s.escenario_id; pPintar(); if (P.el) (P.el.closest('#sdrwIn') || P.el).scrollTop = 0 }
    else if (a === 'mos') pMostrar(+b.dataset.id);
    else if (a === 'mapa') fijar(false).then(pPintar);
    else if (a === 'prev') { T.prev = true; T.solo = false; T.k = ''; pintar() }
    else if (a === 'ojo') pOjo(b.dataset.b);
    else if (a === 'fot') { P.fs = { e: P.vista, id: b.dataset.f }; pPintar() }
    else if (a === 'fotok') pFoto(b.dataset.f);
    else if (a === 'ct-' || a === 'ct+') pCont(b.dataset.c, c => { c.v = (c.v || 0) + (a === 'ct+' ? 1 : -1) });
    else if (a === 'ctv') { const s = escDe(P.vista), c = contsDe(s).find(x => x.id === b.dataset.c), v = !(c && c.ver); pCont(b.dataset.c, x => { x.ver = v }) }
  }
  function pCambio(e) { const s = e.target.closest('[data-tp="ses"]'); if (!s) return; P.ses = +s.value; ls('telSes', String(P.ses)); P.vista = null; pPintar() }
  function enganchar(el) { if (el._tp) return; el._tp = 1; el.addEventListener('click', pClic); el.addEventListener('change', pCambio) }
  function panel(el) {   // el = contenedor (cajón de la barra lateral); sin el = ventanita flotante
    if (T.modo !== 'dm') return;
    if (!el) {
      if (!P.flot) {
        P.flot = document.createElement('div'); P.flot.id = 'tlEsc';
        P.flot.innerHTML = '<div class="tpHd"><b>🎬 Escenas</b><button type="button" data-tp="x">✖</button></div><div class="tpIn"></div>';
        ['pointerdown', 'wheel', 'touchstart', 'dblclick', 'contextmenu'].forEach(ev => P.flot.addEventListener(ev, x => x.stopPropagation(), { passive: true }));
        enganchar(P.flot);
      }
      host().appendChild(P.flot); P.flot.classList.add('ab'); el = P.flot.querySelector('.tpIn');
    } else { if (P.flot) P.flot.classList.remove('ab'); enganchar(el) }
    if (typeof PEDIR !== 'undefined') PEDIR.conts = () => { const s = escDe(P.vista); return s ? contsDe(s).map(c => ({ n: c.n || 'Contador', sumar: n => pCont(c.id, x => { x.v = (x.v || 0) + n }) })) : [] };
    P.el = el; el._h = ''; el.classList.add('tpPanel'); pPintar(); pRefrescar(true); pintarPill();
  }
  function panelCerrar() {
    if (P.flot) P.flot.classList.remove('ab');
    if (P.el) { P.el.classList.remove('tpPanel'); if (!P.flot || !P.flot.contains(P.el)) P.el.innerHTML = ''; P.el._h = '' }
    P.el = null; pintarPill();
  }
  const panelAbierto = () => !!P.el;

  function iniciar(o) {
    if (T.on || !o || (o.modo !== 'dm' && o.modo !== 'jug') || typeof sb === 'undefined') return;
    T.on = true; T.modo = o.modo; T.tv = !!o.tv; T.activo = o.activo || null; T.refrescar = o.refrescar || null; T.mapa = o.mapa || null; T.pleg = ls('telPleg') === '1';
    estilos();
    ov = document.createElement('div'); ov.id = 'telon';
    ov.innerHTML = '<div class="tlPrev">👁 Vista previa: así lo ven los jugadores</div><div class="tlImg"><img alt="Escena"></div><div class="tlTx"></div><div class="tlMe"></div><div class="tlBar"></div>';
    pill = document.createElement('div'); pill.id = 'telPill';
    document.body.appendChild(ov); document.body.appendChild(pill);
    // que los toques, la rueda y los gestos no lleguen al mapa (en pantalla completa viven dentro de #vista)
    [ov, pill].forEach(x => ['pointerdown', 'wheel', 'touchstart', 'dblclick', 'contextmenu'].forEach(ev => x.addEventListener(ev, e => e.stopPropagation(), { passive: true })));
    if (!T.tv && typeof MESAD !== 'undefined') { T.dados = true; MESAD.iniciar({ dm: T.modo === 'dm' }); MESAD.tira(ov.querySelector('.tlMe'), 3, 10) }
    if (typeof CHIN !== 'undefined') CHIN.iniciar({ dm: T.modo === 'dm', tv: T.tv, vis: () => ov.classList.contains('ab') || (T.modo === 'dm' && !!T.est && !!T.est.mostrando) });
    ov.addEventListener('click', clic); pill.addEventListener('click', clic);
    ov.querySelector('.tlImg').addEventListener('click', () => ov.classList.toggle('x2'));
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && ov.classList.contains('ab') && !T.tv) { if (T.prev) T.prev = false; else { T.min = true; ls('telMin', String(T.esc || '')) } T.k = ''; pintar() } });
    document.addEventListener('fullscreenchange', meter);
    if (T.tv) window.addEventListener('resize', () => { if (T.d) pintarOv() });
    const oye = puOye('es', ver); document.addEventListener('visibilitychange', () => { if (!document.hidden) oye() });
    try { rtIniciar('escenario', oye) } catch (e) { }
    setInterval(() => { if (puVivo()) return; try { if (rtTocaPoll(4, 'telon')) ver() } catch (e) { ver() } }, 4000);
    ver();
  }

  // la tele en «Solo mapa»: la escena no lo tapa
  const permitir = on => { if (T.no === !on) return; T.no = !on; if (ov) pintar() };

  return { permitir, titulo: () => (T.d && T.d.titulo) || '', iniciar, ver, ubicar: meter, abierto: () => !!(ov && ov.classList.contains('ab')), panel, panelCerrar, panelAbierto };
})();
