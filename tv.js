// 📺 Transmitir a la tele. La tele es otra ventana de esta misma compu (tablero.html?tv=1), que pide al servidor solo lo que ven los jugadores.
// El control (Tablero, Escenarios, Combate y Panel DM) y la tele hablan por BroadcastChannel: no sale de la compu ni necesita SQL.
// Un solo global: TVR. Cargarlo después de app.js y rt.js. Control: TVR.iniciar({boton, vista}) · Tele: TVR.tele({...}) desde tablero.js.
const TVR = (() => {
  const TV = new URLSearchParams(location.search).get('tv') === '1', KC = 'valdoriaTv', KF = 'valdoriaTvFija';
  const leer = k => { try { return JSON.parse(localStorage.getItem(k) || 'null') } catch (e) { return null } };
  const poner = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)) } catch (e) { } };
  let bc = null; try { bc = new BroadcastChannel('valdoria-tv') } catch (e) { }
  const manda = m => { try { if (bc) bc.postMessage(m) } catch (e) { } };
  const MODOS = ['auto', 'mapa', 'pausa'], CAMS = ['auto', 'todo', 'sigo', 'fija'];
  const limpia = c => ({ modo: MODOS.includes(c && c.modo) ? c.modo : 'auto', cam: CAMS.includes(c && c.cam) ? c.cam : 'auto' });

  /* ---------- la tele ---------- */
  let H = null, C = null, sigo = null, fija = null, pau = null, ult = '', ultT = 0;
  const pings = {};
  // qué cámara usar: null = nadie la maneja desde esta compu (vale lo guardado en la base, como siempre)
  const cam = () => C ? { k: C.cam, v: C.cam === 'sigo' ? sigo : C.cam === 'fija' ? fija : null } : null;
  function pintarPausa() {
    const on = !!C && C.modo === 'pausa';
    if (on && !pau) {
      pau = document.createElement('div'); pau.id = 'tvPausa';
      pau.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:radial-gradient(circle at 50% 45%,#16213f,#05070d 70%);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3vh;color:#ffd54a;font:bold 6vh Georgia,serif;letter-spacing:.12em';
      pau.innerHTML = '<img src="img/icono-512.png" alt="" style="width:34vh;border-radius:5vh"><span>VALDORIA</span>';
      document.documentElement.appendChild(pau);
    }
    if (pau) pau.style.display = on ? 'flex' : 'none';
  }
  function aplicar(c) {
    c = limpia(c); const antes = C; C = c;
    if (c.cam === 'fija' && H && (!antes || antes.cam !== 'fija')) { fija = H.vista(); poner(KF, fija) }
    if (c.cam === 'sigo' && (!antes || antes.cam !== 'sigo')) { sigo = null; manda({ t: 'dame' }) }
    pintarPausa();
    if (document.body) document.body.classList.toggle('tvsigo', c.cam === 'sigo');
    if (H) { H.telon(c.modo !== 'mapa'); H.camara() }
    contar(true);
  }
  function contar(ya) {
    if (!H) return; const e = Object.assign(H.estado(), { fs: !!document.fullscreenElement || (innerHeight >= screen.height - 2 && innerWidth >= screen.width - 2), tapada: document.hidden }, C || limpia(null)), k = JSON.stringify(e);
    if (!ya && k === ult && Date.now() - ultT < 2000) return; ult = k; ultT = Date.now(); manda({ t: 'estoy', e });
  }
  const presentar = () => { try { if (window.opener) window.opener.postMessage({ tvr: 'soy' }, location.origin) } catch (e) { } };
  async function completa() { try { await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); return true } catch (e) { return false } }
  if (TV) {
    C = leer(KC); if (C) C = limpia(C); fija = leer(KF); pintarPausa();
    if (bc) bc.addEventListener('message', ev => {
      const m = ev.data || {};
      if (m.t === 'cfg') aplicar(m.c);
      else if (m.t === 'hola') { presentar(); contar(true) }
      else if (m.t === 'vista' && C && C.cam === 'sigo') { sigo = m.v; if (H) H.camara() }
      else if (m.t === 'cerrar') window.close();
      else if (m.t === 'ping' && m.c && !pings[m.c]) pings[m.c] = setTimeout(() => { pings[m.c] = 0; try { (RT.fn[m.c] || []).forEach(f => { try { f() } catch (e) { } }) } catch (e) { } }, 120);
    });
    window.addEventListener('message', async ev => {
      if (ev.origin !== location.origin || !ev.data || ev.data.tvr !== 'fs') return;
      if (!document.fullscreenElement && !await completa()) manda({ t: 'fsno' }); contar(true);
    });
    document.addEventListener('dblclick', () => { if (document.fullscreenElement) document.exitFullscreen(); else completa() }, true);
    document.addEventListener('fullscreenchange', () => contar(true));
    window.addEventListener('pagehide', () => manda({ t: 'chau' }));
  }
  // o = {vista(): encuadre actual, camara(): acomodarla, telon(bool): la escena puede tapar el mapa, estado(): {que, tit}}
  function tele(o) {
    if (!TV || H) return; H = o; document.title = '📺 Valdoria (tele)';
    if (C) { document.body.classList.toggle('tvsigo', C.cam === 'sigo'); H.telon(C.modo !== 'mapa'); if (C.cam === 'sigo') manda({ t: 'dame' }); H.camara() }
    presentar(); contar(true); setInterval(contar, 700);
  }

  /* ---------- el control ---------- */
  let O = null, E = null, visto = 0, ref = null, av = '', abre = false, pan = null, btn = null, tmV = 0, abT = 0, pide = null, pideT = 0;
  // cómo se extiende la pantalla en cada sistema
  const LIN = /Linux/.test(navigator.userAgent) && !/Android/.test(navigator.userAgent);
  const EXT = LIN ? 'abrí <b>Menú → Configuración → Pantalla</b> y dejá la tele <b>al costado</b> de la tuya, sin duplicar' : 'apretá <b>Windows + P</b> y elegí <b>Extender</b>';
  const viva = () => !!E && Date.now() - visto < 7000;
  const guarda = c => { c = limpia(c); poner(KC, c); pide = c; pideT = Date.now(); if (E) Object.assign(E, c); manda({ t: 'cfg', c }); pintar() };
  async function abrir() {
    if (viva()) { panel(true); return }
    av = ''; let s = null;
    if (window.getScreenDetails && screen.isExtended) try {   // pide permiso la primera vez: sirve para saber dónde está la tele
      const d = await window.getScreenDetails(), a = d.currentScreen; s = d.screens.find(x => x.left !== a.left || x.top !== a.top) || null;
    } catch (e) { }
    poner(KC, limpia(null)); poner(KF, null);   // cada vez que se transmite arranca en automático
    const w = window.open('tablero.html?tv=1', 'valdoriaTV', s ? 'popup,left=' + s.availLeft + ',top=' + s.availTop + ',width=' + s.availWidth + ',height=' + s.availHeight : 'popup,width=1280,height=720');
    if (w) { ref = w; abT = Date.now(); av = s ? '' : 'Arrastrá la ventana nueva hasta la tele y después tocá ⛶.' }
    else av = 'El navegador no dejó abrir la ventana. Tocá otra vez; si no aparece, permití las ventanas emergentes de esta página.';
    panel(true);
  }
  function pedirFs() {
    av = '';
    if (!ref || ref.closed) av = 'Hacé doble clic sobre la tele para ponerla en pantalla completa.';
    else try { ref.postMessage({ tvr: 'fs' }, { targetOrigin: location.origin, delegate: 'fullscreen' }) } catch (e) { try { ref.postMessage({ tvr: 'fs' }, location.origin) } catch (x) { } }
    pintar();
  }
  const queMuestra = e => e.que === 'pausa' ? '⬛ En pausa: se ve solo el logo' : e.que === 'escena' ? '🎭 La escena' + (e.tit ? ' «' + esc(e.tit) + '»' : '') :
    e.que === 'mapa' ? '🗺 El mapa' + (e.cmb ? ' (combate)' : '') : '🚫 Nada: el tablero está oculto y no hay ninguna escena';
  function html() {
    const b = (g, k, t, ti) => '<button type="button" data-tv="' + g + '" data-k="' + k + '" title="' + ti + '"' + (E[g] === k ? ' class="on" aria-pressed="true"' : '') + '>' + t + '</button>';
    let h = '<div class="tvH"><b>📺 Tele</b><button type="button" data-tv="x" title="Cerrar este cuadro">✖</button></div>';
    if (!viva()) h += Date.now() - abT < 15000 ? '<p>⏳ Abriendo la tele…</p>' :
      (screen.isExtended === false ? '<p class="tvA">⚠ La compu ve una sola pantalla. Conectá la tele y ' + EXT + ' (si queda duplicada verían tu pantalla).</p>' : '<p>La tele tiene que estar como segunda pantalla: ' + EXT + '.</p>') +
      '<button type="button" class="pri" data-tv="abrir">📺 Transmitir a la tele</button><small>Ellos ven solo lo que ve un jugador. Vos seguís usando la página acá.</small>';
    else h += '<p class="tvQ">🟢 ' + queMuestra(E) + '</p>' +
      (E.tapada ? '<p class="tvA">⚠ La ventana de la tele está minimizada o tapada.</p>' : '') +
      (E.fs ? '' : (LIN ? '<small>Si la ventana quedó en esta pantalla: arrastrala desde la barra del título hasta la tele (o con <b>Alt</b> apretado, desde cualquier parte) y recién después tocá ⛶.</small>' : '') + '<button type="button" class="pri" data-tv="fs">⛶ Poner en pantalla completa</button>') +
      '<small>Qué muestra</small><div class="tvR">' + b('modo', 'auto', '🔄 Automático', 'La escena cuando la mostrás; si no, el mapa') + b('modo', 'mapa', '🗺 Solo mapa', 'Aunque muestres una escena, en la tele queda el mapa') + b('modo', 'pausa', '⬛ Pausa', 'Tapa la tele con el logo mientras preparás algo') + '</div>' +
      '<small>Cámara del mapa</small><div class="tvR">' + b('cam', 'auto', '🤖 Automática', 'Sigue al personaje del turno; si no hay combate, a todos los personajes') + b('cam', 'todo', '🗺 Todo el mapa', 'Se ve el mapa entero') + b('cam', 'sigo', '👁 Seguir mi vista', 'La tele acompaña lo que mirás en el Tablero') + b('cam', 'fija', '📌 Dejarla ahí', 'La cámara no se mueve más de donde está') + '</div>' +
      (E.cam === 'sigo' ? '<small>Movete por el mapa en el Tablero y la tele te acompaña.</small>' : '') + '<button type="button" data-tv="cerrar">Dejar de transmitir</button>';
    return h + (av ? '<p class="tvA">' + av + '</p>' : '');
  }
  function pintar() {
    if (!O) return; const v = viva(), p = v && E.modo === 'pausa';
    if (btn) { const t = p ? '⬛ Tele en pausa' : v ? '📺 Tele 🟢' : '📺' + (O.boton ? '<span class="lg"> Transmitir</span>' : ' Transmitir'); if (btn._h !== t) { btn._h = t; btn.innerHTML = t } btn.classList.toggle('tvP', p) }
    if (!abre) { if (pan) pan.style.display = 'none'; return }
    if (!pan) {
      pan = document.createElement('div'); pan.id = 'tvPan'; pan.setAttribute('role', 'dialog'); pan.setAttribute('aria-label', 'Control de la tele');
      ['pointerdown', 'wheel', 'touchstart', 'dblclick', 'contextmenu'].forEach(x => pan.addEventListener(x, e => e.stopPropagation(), { passive: true }));
      pan.addEventListener('click', clic);
    }
    const d = document.fullscreenElement || document.body; if (pan.parentNode !== d) d.appendChild(pan);
    pan.style.display = ''; const h = html(); if (pan._h !== h) { pan._h = h; pan.innerHTML = h }
  }
  function panel(on) { abre = on === undefined ? !abre : !!on; if (abre) manda({ t: 'hola' }); pintar() }
  function clic(ev) {
    const x = ev.target.closest('[data-tv]'); if (!x) return; const a = x.dataset.tv; ev.stopPropagation();
    if (a === 'x') panel(false); else if (a === 'abrir') abrir(); else if (a === 'fs') pedirFs();
    else if (a === 'cerrar') { manda({ t: 'cerrar' }); E = null; ref = null; abT = 0; av = ''; pintar() }
    else { av = ''; guarda({ modo: E.modo, cam: E.cam, [a]: x.dataset.k }) }
  }
  function estilos() {
    const s = document.createElement('style');
    s.textContent = '#tvPan{position:fixed;right:10px;' + (O.boton ? 'top:44px' : 'bottom:calc(var(--bn,0px) + 52px)') + ';z-index:85;width:min(330px,calc(100vw - 20px));max-height:calc(100vh - 110px);overflow:auto;box-sizing:border-box;background:#fffdf4;color:#222;border:3px solid #12327f;border-radius:10px;box-shadow:0 5px 20px #000a;padding:8px 10px;font:14px Tahoma,Verdana,sans-serif}' +
      '#tvPan p{margin:6px 0}#tvPan small{display:block;margin:8px 0 3px;color:#444}#tvPan>button{width:100%;margin:6px 0 0}#tvPan .pri{font-weight:bold;padding:10px}.tvH{display:flex;align-items:center;gap:6px}.tvH b{flex:1;font-size:16px}.tvQ{font-weight:bold}.tvR{display:grid;grid-template-columns:1fr 1fr;gap:4px}.tvR button{margin:0;padding:8px 4px}.tvR [data-k=pausa]{grid-column:1/-1}.tvR button.on{background:#ffe08a;outline:2px solid #c77700;font-weight:bold}.tvA{background:#fff3cd;border:1px solid #c9a227;padding:5px 7px}' +
      '#tvBtn{position:fixed;right:10px;bottom:calc(var(--bn,0px) + 10px);z-index:44;border-radius:18px;padding:7px 13px;box-shadow:0 2px 8px #0008}.tvP{background:#b71c1c!important;color:#fff!important}' +
      '@media(max-width:760px){#tvBtn,#tvPan,#tvAbrir,.tvSi{display:none!important}}';   // desde el celular no se transmite
    document.head.appendChild(s);
  }
  // o.boton = un botón de la página (si no, se crea uno flotante) · o.vista() = lo que mira el DM en el mapa
  function iniciar(o) {
    if (TV || O || !bc) return; O = o || {}; estilos();
    btn = O.boton || document.createElement('button');
    if (!O.boton) { btn.type = 'button'; btn.id = 'tvBtn'; document.body.appendChild(btn) }
    btn.title = 'Transmitir a la tele y manejar lo que se ve'; btn.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); panel() });
    bc.addEventListener('message', ev => {
      const m = ev.data || {};
      if (m.t === 'estoy') { E = m.e; visto = Date.now(); if (pide && visto - pideT < 1500) Object.assign(E, pide);   // un aviso que salió antes del último toque no lo deshace
        if (abT) abT = 0; if (E.fs) av = ''; pintar() }
      else if (m.t === 'chau') { visto = 0; pintar() }
      else if (m.t === 'dame') mira(true);
      else if (m.t === 'fsno') { av = 'No se pudo desde acá: hacé doble clic sobre la tele.'; pintar() }
    });
    window.addEventListener('message', ev => { if (ev.origin === location.origin && ev.data && ev.data.tvr === 'soy') ref = ev.source });
    // lo que cambia el DM le llega a la tele al instante, aunque no ande el tiempo real
    if (typeof rtPing === 'function') { const p = window.rtPing; window.rtPing = c => { p(c); manda({ t: 'ping', c }) } }
    document.addEventListener('fullscreenchange', pintar);
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && abre) panel(false) });
    setInterval(pintar, 1000); manda({ t: 'hola' }); pintar();
  }
  // el DM movió su mapa: si la tele lo sigue, se le avisa (como mucho 8 veces por segundo)
  function mira(ya) {
    if (!O || !O.vista || (!ya && (!viva() || E.cam !== 'sigo')) || tmV) return;
    tmV = setTimeout(() => { tmV = 0; const v = O.vista(); if (v) manda({ t: 'vista', v }) }, ya ? 0 : 120);
  }
  return { iniciar, tele, cam, mira, abrir, panel, viva };
})();
window.TVR = TVR;
