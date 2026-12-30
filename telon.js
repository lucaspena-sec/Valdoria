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
  function meter() { const h = host(), hp = linea() || h; if (ov && ov.parentNode !== h) h.appendChild(ov); if (pill && pill.parentNode !== hp) { hp.appendChild(pill); pintarPill() } }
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
      '#nrD{display:none;position:absolute;right:52px;top:6px;bottom:6px;width:var(--nrw,380px);max-width:calc(100% - 64px);box-sizing:border-box;z-index:12;flex-direction:column;background:#f4ecd8;color:#222;border:2px solid #c9a227;border-radius:8px;box-shadow:0 4px 16px #000a;cursor:auto;touch-action:auto;user-select:text;-webkit-user-select:text}#nrD.ab,#nrD.min{display:flex}#vista.contira #nrD.ab{top:var(--tt,64px)}' +
      '#nrD .nrAn{position:absolute;left:-7px;top:0;bottom:0;width:12px;cursor:ew-resize;touch-action:none}#nrD .nrMin:empty,#nrD.min .nr,#nrD.min .nrAn{display:none}#nrD.min{top:auto;width:auto;max-width:min(420px,calc(100% - 64px));background:#1b1610ee}#nrD .nrMin{display:flex;gap:4px;padding:3px}#nrD .nrMin button{margin:0;min-height:32px;padding:3px 9px;flex:none}#nrD .nrMin .t{flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:bold}' +
      '#vista.tlab #nrD.min{right:auto;left:56px}#vista.apun #nrD{display:none!important}' +
      '@media(max-width:600px){#nrD.ab{left:6px;right:6px;top:auto!important;height:58%;width:auto;max-width:none}#nrD .nrAn{display:none}#nrD.min{left:6px;right:auto;max-width:calc(100% - 12px)}#vista.tlab #nrD{display:none!important}}' +
      '.telCt{display:inline-block;background:#1b1610e6;color:#fff;border:1px solid #c9a227;border-radius:12px;padding:2px 10px;margin:2px 4px 2px 0;font:14px Tahoma,Verdana,sans-serif}.telCt b{color:#ffd54a}.telCt i{color:#ff8a65;font-style:normal;letter-spacing:1px}.telCt.cb{animation:tlNv 2s ease-out}' +
      '#telCts{position:absolute;left:8px;top:calc(var(--tt,0px) + 6px);z-index:12;pointer-events:none;max-width:60%}#vista.sbab #telCts{left:58px}body.tv #telCts{left:auto;right:2vw;top:2vh;text-align:right}' +
      'body:not(.tv) #telon.sinft .tlImg{display:none}body:not(.tv) #telon.sinft .tlTx{flex:1;min-height:0;max-height:none;margin:8px 8px 2px;border:3px double #c9a227;border-radius:8px;padding:5vh max(18px,calc(50% - 360px));background:radial-gradient(#33261a,#120d08);display:flex;flex-direction:column;font-size:19px;line-height:1.55}body:not(.tv) #telon.sinft .tlTx>:first-child{margin-top:auto}body:not(.tv) #telon.sinft .tlTx>:last-child{margin-bottom:auto}#telon .tlLu{letter-spacing:.03em}#telon .tlLu:only-child{font-size:34px}body.tv #telon .tlLu:only-child{font-size:2.6em}#telon .tlLu small{display:block;font:italic .55em Georgia,serif;color:#cbb98a;margin-top:8px}' +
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
    ov.classList.toggle('solo', T.solo && !!d.imagen); ov.classList.toggle('sinft', !d.imagen);
    ov.querySelector('.tlPrev').style.display = T.prev ? '' : 'none';
    const tx = ov.querySelector('.tlTx'), ct = cts(d), nada = !(d.titulo || (d.bloques || []).length), lu = d.imagen || d.titulo ? '' : d.lugar ? '<h2 class="tlLu">' + esc(d.lugar) + '</h2>' : nada ? '<h2 class="tlLu">🎭<small>La escena está por empezar…</small></h2>' : '', hay = d.titulo || ct || lu || (d.bloques || []).length;
    tx.style.display = hay ? '' : 'none';
    tx.innerHTML = (T.tv && ct ? '<div class="tlCt">' + ct + '</div>' : ct) + (d.titulo ? '<h2>' + esc(d.titulo) + '</h2>' : '') + lu + bloques(d);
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
    c.remove('lado');
    if (d.imagen) { for (const v of [4.4, 3.9, 3.4]) { tam(v); if (tx.offsetHeight <= H * .46) return } c.add('lado') }
    for (const v of [4.6, 4, 3.5, 3, 2.6]) { tam(v); if (tx.scrollHeight <= tx.clientHeight + 2) return }
  }
  function pintarPill() {
    let h = '';
    if (T.modo === 'dm' && linea()) {   // en la línea del menú: corto (el narrador está en 📖, en la barra de la izquierda)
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
      else h = (h ? h.replace('<button type="button" data-tl="pleg"', '<button type="button" data-tl="esc" title="Narrador: textos y escenas"' + (P.est ? ' class="on"' : '') + '>📖</button><button type="button" data-tl="pleg"') : '<button type="button" data-tl="esc">📖 Narrar</button>');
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
    } catch (e) { } finally { T.ocup = false; if (P.est) { pPintar(); if (puVivo() || Date.now() - P.t > 15000) pCargar() } }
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
    else if (a === 'esc') { panel(); return }
    else if (a === 'nab') { pEst('ab'); return }
    else if (a === 'nx') { panelCerrar(); return }
    T.k = ''; pintar();
  }

  /* ---------- 📖 Narrador (narrar.js) para el DM: fijo a la derecha del mapa, arriba de todo lo demás del Tablero ---------- */
  // dock = el cuadro, est = '' cerrado | 'ab' abierto | 'min' achicado, porTl = lo achicó el Taller (al cerrarlo vuelve)
  const P = { dock: null, nar: null, est: '', porTl: false, ES: [], SC: [], PI: [], t: 0, tt: 0, carg: false, otra: false, err: '', gen: 0, cola: 0, suc: false, arm: 0 };
  const titE = NARRA.tit, sesDe = id => P.ES.find(x => x.id == id), escDe = id => P.SC.find(x => x.id == id);
  // lo que se escribe va de a uno; mientras hay algo viajando, lo que se haya leído no se usa (pisaría lo que ya se ve cambiado)
  let Q = Promise.resolve();
  function enCola(fn) {
    P.cola++; P.gen++; P.err = ''; const p = Q.then(fn).catch(e => { P.err = e.message || String(e); P.suc = true }).finally(() => { P.cola--; P.gen++; if (!P.cola && P.suc) pCargar(); pPintar() }); Q = p; return p;
  }
  const mal = r => { if (r.error) throw r.error; return r.data }, aviso = () => { try { rtPing('escenario') } catch (e) { } };
  // la primera vez baja todo; después, solo la sesión que se está usando
  async function pCargar(todo) {
    if (P.carg) { P.otra = P.otra || (todo ? 2 : 1); return } if (P.cola) { P.suc = true; return } P.carg = true; P.suc = false; const g = P.gen, a = !todo && P.t && P.nar && P.nar.escena(), sid = a && a.escenario_id, M = (P.ES.find(e => e.banco && e.compartido) || {}).id, B = P.nar && P.nar.base(), S = sid ? [...new Set([sid, M, B && (escDe(B.id) || {}).escenario_id].filter(Boolean))] : null;   // la sesión, el mazo y de donde se salió a jugar una carta
    try {
      let x = sb.from('escenarios').select('*').order('nombre'), y = sb.from('escenas').select('*').order('orden'); if (sid) { x = x.in('id', S); y = y.in('escenario_id', S) }
      const [r, s] = await Promise.all([x, y]); mal(r); mal(s); if (g !== P.gen) { P.suc = true; return }
      if (sid) { P.ES = P.ES.filter(e => !S.includes(e.id)).concat(r.data || []); const N = s.data || [], ya = new Set(N.map(e => e.id)); P.SC = P.SC.filter(e => !S.includes(e.escenario_id) && !ya.has(e.id)).concat(N) } else { P.ES = r.data || []; P.SC = s.data || []; P.tt = Date.now() }
      P.t = Date.now(); if (/^No se pudieron leer/.test(P.err)) P.err = '';
    } catch (e) { P.err = 'No se pudieron leer las escenas: ' + (e.message || e) } finally { P.carg = false; pPintar(); const o = P.otra; P.otra = false; if (o) pCargar(o === 2); else if (P.suc && !P.cola) pCargar() }
  }
  async function pPistas() { const r = await sb.rpc('pistas_dm'); P.PI = !r.error && r.data && (r.data.v || 0) >= 2 ? r.data.l || [] : []; pPintar() }
  function pPintar() { if (!P.nar || !P.est) return; P.nar.pintar(); pMin() }
  function pMin() {
    const m = P.dock.querySelector('.nrMin'), s = P.nar.escena(), e = T.est || {}, v = !!(s && e.mostrando && e.escena_id == s.id), h = P.est !== 'min' ? '' : '<button type="button" data-tl="nab" class="t" title="Abrir el narrador">📖 ' + esc(s ? titE(s) : 'Narrar') + '</button>' + (v ? '<button type="button" data-tl="levantar"' + (T.hace ? ' disabled' : '') + '>🗺 Al mapa</button>' : '') + '<button type="button" data-tl="nab" aria-label="Agrandar">▢</button><button type="button" data-tl="nx" aria-label="Cerrar">✖</button>';
    if (m._h !== h) { m._h = h; m.innerHTML = h }
  }
  async function pMostrar(id, desde) {   // desde = la escena de donde se salió, si es una carta del mazo: se anota en el diario de esa sesión
    const s = escDe(id); if (!s) return false;
    const u = await sb.from('escenario_estado').update({ escenario_id: s.escenario_id, escena_id: s.id, mostrando: true, actualizado: new Date().toISOString() }).eq('id', 1);
    if (u.error) { P.err = u.error.message; return false }
    aviso(); P.err = ''; T.est = Object.assign(T.est || {}, { escena_id: s.id, mostrando: true }); T.titId = s.id; T.tit = titE(s); T.k = '';
    const E = sesDe(((s.carta && escDe(desde)) || s).escenario_id);   // diario de la sesión (si existe la columna): se parte de cómo está ahora, la página de Escenarios también anota
    if (E && 'diario' in E) enCola(async () => {
      const d = mal(await sb.from('escenarios').select('diario').eq('id', E.id).maybeSingle()); if (!d) return;
      const L = (d.diario || []).concat({ ts: new Date().toISOString(), k: 'esc', x: (s.carta ? '🃏 ' : '') + titE(s), e: s.id }).slice(-300); mal(await sb.from('escenarios').update({ diario: L }).eq('id', E.id)); const e = sesDe(E.id); if (e) e.diario = L; aviso();
    });
    ver(); if (T.refrescar) T.refrescar(); return true;
  }
  /* 🃏 cartas (setup_mazo.sql) */
  const pCarta = (id, e) => enCola(async () => {
    const d = mal(await sb.from('escenas').select('carta').eq('id', id).maybeSingle()); if (!d) return; const k = Object.assign({}, d.carta, { e }); if (e === 'abierta' && !k.s) k.s = new Date().toISOString();
    mal(await sb.from('escenas').update({ carta: k }).eq('id', id)); const s = escDe(id); if (s) s.carta = k; aviso();
  });
  const pNueva = t => enCola(async () => { const m = mal(await sb.rpc('mazo_id')); mal(await sb.from('escenas').insert({ escenario_id: m, titulo: t, imagen: '', bloques: [], orden: Math.floor(Date.now() / 1000), carta: { e: 'abierta', s: new Date().toISOString() } })); aviso(); P.suc = true; P.t = 0 });
  // después de una carta: la escena y el mapa de antes
  async function pVolver(b) {
    const s = escDe(b.id); if (!s) return false; const u = await sb.from('escenario_estado').update({ escenario_id: s.escenario_id, escena_id: s.id, mostrando: b.m, actualizado: new Date().toISOString() }).eq('id', 1); if (u.error) { P.err = u.error.message; return false }
    aviso(); P.err = ''; T.est = Object.assign(T.est || {}, { escena_id: s.id, mostrando: b.m }); T.titId = s.id; T.tit = titE(s); T.k = ''; if (b.mp && T.volverMapa) T.err = await T.volverMapa(b.mp) || ''; ver(); if (T.refrescar) T.refrescar(); return true;
  }
  /* fotos y contadores (setup_escenas_ricas.sql): las mismas reglas que en dm-escenarios.html */
  const pFoto = (sid, id) => enCola(async () => { mal(await sb.from('escenas').update({ foto: id || null }).eq('id', sid)); const s = escDe(sid); if (s) s.foto = id || null; aviso(); ver() });
  const pCont = (eid, id, fn) => {   // sobre el valor que haya ahora en la base
    const s = escDe(eid); if (!s) return; const sid = s.escenario_id;
    return enCola(async () => {
      const d = mal(await sb.from('escenarios').select('conts').eq('id', sid).maybeSingle()); if (!d) return;
      const L = d.conts || [], c = L.find(x => x.id === id); if (!c) return; fn(c); c.v = Math.max(0, Math.min(c.mx, c.v || 0));
      mal(await sb.from('escenarios').update({ conts: L }).eq('id', sid)); const E = sesDe(sid); if (E) E.conts = L; aviso(); ver();
    });
  };
  function pOjo(eid, bid, on) {   // se ve al toque y se guarda detrás, partiendo de los textos como están en la base
    const s = escDe(eid), b = s && (s.bloques || []).find(x => x.id == bid); if (!b || b.k === 'nota') return Promise.resolve();
    const L = P.SC.filter(x => x.escenario_id == s.escenario_id && (x.bloques || []).some(y => y.id == bid)), pone = v => q => (q || []).forEach(y => { if (y.id == bid && y.k !== 'nota') y.v = v });
    L.forEach(x => pone(on)(x.bloques)); const ids = L.map(x => x.id), p = enCola(async () => {
      for (const id of ids) { const d = mal(await sb.from('escenas').select('bloques').eq('id', id).maybeSingle()); if (!d) continue; pone(on)(d.bloques); mal(await sb.from('escenas').update({ bloques: d.bloques || [] }).eq('id', id)) }
      aviso();
    }); pPintar(); return p;
  }
  function pKit(s) {
    const L = T.kit ? T.kit(s) : [];
    P.PI.filter(p => p.e == s.id).forEach(p => { L.push({ k: 'pe' + p.id, t: '📨 ' + p.t, ti: 'Entregar esta pista' }); if (p.o && !p.r) L.push({ k: 'pr' + p.id, t: P.arm === p.id ? '✔ ¿Seguro?' : '🔐 Revelar', ti: 'Mostrarles la parte oculta de «' + p.t + '»' }) });
    if (typeof PEDIR !== 'undefined') L.push({ k: 'ped', t: '🎲 Pedir', ti: 'Pedirles una tirada' });
    if (T.dados) L.push({ k: 'tir', t: '🎲 Tirar', ti: 'Tirar dados a la vista o en secreto' });
    return L;
  }
  async function pHacer(k, s) {
    if (k === 'ped') PEDIR.abrir(); else if (k === 'tir') MESAD.abrir();
    else if (/^pe\d/.test(k)) PISTAS.abrir({ ent: +k.slice(2) });
    else if (/^pr\d/.test(k)) {
      const id = +k.slice(2); if (P.arm !== id) { P.arm = id; pPintar(); setTimeout(() => { if (P.arm === id) { P.arm = 0; pPintar() } }, 5000); return }
      P.arm = 0; const r = await sb.rpc('pista_revelar', { p_id: id, p_on: true }); if (r.error) P.err = r.error.message; else try { rtPing('pistas') } catch (e) { } pPistas();
    } else if (T.hacer) T.hacer(k, s);
  }
  function pCrear() {
    const v = document.getElementById('vista'), d = document.createElement('div'); d.id = 'nrD'; d.setAttribute('role', 'region'); d.setAttribute('aria-label', 'Narrador'); d.innerHTML = '<div class="nrAn" title="Arrastrá para cambiar el ancho"></div><div class="nrMin"></div>';
    P.dock = d; P.nar = NARRA.crear({
      ses: () => P.ES, esc: () => P.SC, est: () => T.est, listo: () => !!P.t && !!T.est, err: () => P.err || T.err, mostrar: pMostrar, mapa: () => fijar(false), foto: pFoto, ojo: pOjo, cont: pCont, kit: pKit, volver: pVolver, donde: () => T.mapaId ? T.mapaId() : null,
      mazo: { get ok() { return P.SC.some(x => 'carta' in x) }, hoy: id => typeof HOY === 'undefined' || !HOY.l.length || HOY.l.some(x => x.id === id && x.on), nom: (id, n) => ((typeof HOY !== 'undefined' && HOY.l.find(x => x.id === id)) || {}).n || n || 'un personaje', estado: pCarta, nueva: pNueva }, hacer: pHacer,
      lista: () => { if (Date.now() - P.tt > 60000) pCargar(true) }, achicar: () => pEst('min'), cerrar: panelCerrar, fs: ['narrFsT', 18]
    }); d.appendChild(P.nar.el);
    // los toques, la rueda y los gestos son del cuadro, no del mapa
    ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'wheel', 'touchstart', 'dblclick', 'contextmenu'].forEach(ev => d.addEventListener(ev, e => e.stopPropagation(), { passive: true })); d.addEventListener('click', clic);
    const an = d.querySelector('.nrAn'), W = w => { w = Math.round(Math.max(300, Math.min(v.clientWidth * .6, w))); v.style.setProperty('--nrw', w + 'px'); return w }; W(+ls('narrAncho') || 380); let g = null;
    an.addEventListener('pointerdown', e => { g = { x: e.clientX, w: d.offsetWidth }; an.setPointerCapture(e.pointerId) }); an.addEventListener('pointermove', e => { if (g) W(g.w + g.x - e.clientX) });
    ['pointerup', 'pointercancel'].forEach(ev => an.addEventListener(ev, () => { if (!g) return; g = null; ls('narrAncho', String(d.offsetWidth)); P.nar.acomodar(); if (T.alPanel) T.alPanel(P.est) }));
    v.appendChild(d);
    if (typeof PEDIR !== 'undefined') PEDIR.conts = () => { const s = P.nar.escena(); return s ? P.nar.conts().map(c => ({ n: c.n || 'Contador', sumar: n => pCont(s.id, c.id, x => { x.v = (x.v || 0) + n }) })) : [] };
    document.addEventListener('keydown', e => { if (P.est === 'ab' && !T.prev && ![...document.querySelectorAll('#fichaOv,#nrGr,#cmbOv,#finOv,#mapOv,.ptOv,#ntO,#pdD')].some(x => x.getClientRects().length)) P.nar.tecla(e) });
  }
  function pEst(e) {
    const antes = P.est; P.est = e; P.porTl = false; if (P.dock) { P.dock.className = e; const v = document.getElementById('vista'); v.classList.toggle('narr', !!e); v.classList.toggle('nmin', e === 'min') }
    try { sessionStorage.setItem('narrEst', e) } catch (x) { } if (e && !antes) { pCargar(true); pPistas() } pPintar(); if (e === 'ab' && antes !== 'ab') P.nar.acomodar(); if (T.alPanel) T.alPanel(e);
  }
  // cerrado → abierto · achicado → abierto · abierto → cerrado
  function panel() { if (T.modo !== 'dm' || T.tv) return; if (!P.dock) pCrear(); pEst(P.est === 'ab' ? '' : 'ab') }
  function panelCerrar() { if (P.est) pEst('') }
  const panelAbierto = () => P.est;
  // el Taller ocupa el mismo lugar: mientras está abierto el narrador queda achicado
  function porTaller(on) { if (on && P.est === 'ab') { pEst('min'); P.porTl = true } else if (!on && P.porTl) pEst('ab') }


  function iniciar(o) {
    if (T.on || !o || (o.modo !== 'dm' && o.modo !== 'jug') || typeof sb === 'undefined') return;
    T.on = true; T.modo = o.modo; T.tv = !!o.tv; T.activo = o.activo || null; T.refrescar = o.refrescar || null; T.mapa = o.mapa || null; T.kit = o.kit || null; T.mapaId = o.mapaId || null; T.volverMapa = o.volverMapa || null; T.hacer = o.hacer || null; T.alPanel = o.alPanel || null; T.pleg = ls('telPleg') === '1';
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
    let q = ''; try { q = sessionStorage.getItem('narrEst') || '' } catch (e) { } if (q && T.modo === 'dm' && !T.tv) setTimeout(() => { if (!P.dock) { pCrear(); pEst(q) } }, 0);   // al recargar queda como estaba
  }

  // la tele en «Solo mapa»: la escena no lo tapa
  const permitir = on => { if (T.no === !on) return; T.no = !on; if (ov) pintar() };

  return { permitir, titulo: () => (T.d && T.d.titulo) || '', iniciar, ver, ubicar: meter, abierto: () => !!(ov && ov.classList.contains('ab')), panel, panelCerrar, panelAbierto, porTaller };
})();
