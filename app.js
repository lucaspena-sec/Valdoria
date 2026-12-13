// Datos de tu proyecto de Supabase (Project Settings > API)
const SUPABASE_URL = 'https://ljvjkpdyczpltqnrpwam.supabase.co';
const SUPABASE_KEY = 'sb_publishable_gGf6x3H7-b0hqsm8YZ6f_g_ulNay1Sd';
const sb = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

// Escapa texto para meterlo en HTML (lo usan todas las páginas)
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';');

// Unidad de distancia que prefiere ver cada persona en este dispositivo: 'ft' (pies) o 'm' (metros)
const getU=()=>{try{return localStorage.getItem('unidad')||'ft'}catch(e){return 'ft'}};
function cambiarUnidad(v){try{localStorage.setItem('unidad',v)}catch(e){}if(typeof reUnidad=='function')reUnidad();else location.reload()}

// El usuario escribe solo un nombre; internamente se usa como mail falso
const limpio = u => u.trim().toLowerCase().replace(/[^a-z0-9_]/g, '');
const mail = u => limpio(u) + '@valdoria.app';

// Devuelve el personaje ACTIVO de la cuenta (cada personaje es una fila de profiles).
// Si no hay ninguno activo, manda a elegir uno (salvo en la propia pantalla de personajes).
async function perfil(opc) {
  const { data: { session } } = await sb.auth.getSession();
  if (!session) { location.href = 'index.html'; return null; }
  let { data, error } = await sb.from('profiles').select('*').eq('cuenta_id', session.user.id).eq('es_actual', true).is('borrado_en', null).limit(1);
  if (error) { // base de datos todavía sin setup_personajes.sql: funciona como antes
    const r = await sb.from('profiles').select('*').eq('id', session.user.id).single();
    return await _rol(r.data);
  }
  const p = data && data[0];
  if (!p) { if (!(opc && opc.sinPJ)) location.href = 'personajes.html'; return null; }
  return await _rol(p);
}
// Rol de la cuenta: DM principal, sub-DM, y quién dirige la mesa (si todavía no corriste setup_subdm.sql, todo sigue como antes)
async function _rol(p) {
  if (!p) return p;
  let rol = null;
  try { const r = await sb.rpc('mi_rol'); if (!r.error && r.data) rol = r.data; } catch (e) {}
  if (!rol) rol = { dm: !!p.is_dm, subdm: false, master: !!p.is_dm, dirige: !!p.is_dm, director: null, director_nombre: null };
  p.master = !!rol.master; p.subdm = !!rol.subdm; p.dirige = !!rol.dirige; p.mesa = rol.director ? (rol.director_nombre || '?') : ''; p.espia = !!rol.espia; p.espiaHasta = rol.espia_hasta || null; p.pendientes = rol.pendientes || 0; p.cambiarClave = !!rol.cambiar_clave;
  if (p.cambiarClave && !/clave\.html$/.test(location.pathname)) location.href = 'clave.html';
  return p;
}
async function espiaOff() { await sb.rpc('espiar_off'); location.reload(); }
async function salir() { await sb.auth.signOut(); location.href = 'index.html'; }

async function cabecera(titulo) {
  const p = await perfil(); if (!p) return null;
  document.getElementById('cab').innerHTML =
   `<div class="tb"><span>⚔ ${titulo}</span><span>👤 ${p.username}${p.is_dm?' 👑 DM':p.subdm?' 🎭 Sub-DM':''}${p.nombre&&p.nombre!==p.username?' · 🧙 '+p.nombre.replace(/[<>&"]/g,''):''} · 💰 <span id="oro">${p.gold}</span> po</span></div>
    <div class="nav"><a href="main.html">Inicio</a><a href="tienda.html">Tienda</a><a href="equipo.html">Equipamiento</a><a href="ficha.html">Ficha PJ</a><a href="combate.html">Combate</a><a href="escenario.html">Escenario</a><a href="tablero.html">Tablero</a><a href="bestiario.html">Bestiario</a><a href="novedades.html">Novedades</a><a href="torre.html">Torre</a>${p.master?'<a href="dm.html">Panel DM'+(p.pendientes?' 🔔'+p.pendientes:'')+'</a>':''}${p.is_dm?'':'<a href="personajes.html?cambiar=1">🔄 Personaje</a>'}<a href="clave.html">🔑 Mi clave</a><a href="#" onclick="salir();return false">Salir</a><span class="uni">📏 <label><input type="radio" name="un" style="width:auto" ${getU()=='ft'?'checked':''} onchange="cambiarUnidad('ft')"> Pies</label> <label><input type="radio" name="un" style="width:auto" ${getU()=='m'?'checked':''} onchange="cambiarUnidad('m')"> Metros</label></span></div>${p.mesa?'<div class="mesabar">🎬 Dirige la mesa: <b>'+String(p.mesa).replace(/[<>&"]/g,'')+'</b>'+(p.dirige&&!p.is_dm?' (vos)':'')+'</div>':''}${p.espia?'<div class="mesabar espia">🕵 Modo espía activo hasta '+new Date(p.espiaHasta).toLocaleTimeString('es-AR',{hour:'2-digit',minute:'2-digit'})+' · <a href="#" style="color:#ffd54a" onclick="espiaOff();return false">Desactivar</a></div>':''}`;
  avIniciar(p); tuIniciar(p);
  return p;
}

// ===== Aviso 🎁: ítems u oro que le dieron a tu personaje (setup_avisos.sql; sin el SQL no hace nada) =====
// Pide mis_avisos() al abrir la página, cada 20 s (60 s si Realtime está conectado) y al volver a la pestaña.
// Quien da algo manda un ping 'avisos' (avPing) para que le llegue al toque a quien tenga Realtime.
const AV = { ok: true, l: [], k: '', n: 0, vis: 0 };   // vis = último id ya marcado como visto (por si llega una respuesta vieja)
function avIniciar(p) {
  if (p.is_dm || new URLSearchParams(location.search).get('tv') == '1') return;   // el DM principal no juega; la TV no avisa
  avVer();
  setInterval(() => { if (!AV.ok || document.hidden) return; AV.n++; if (typeof RT != 'undefined' && RT.ok && AV.n % 3) return; avVer(); }, 20000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) avVer(); });
  if (typeof rtIniciar == 'function') rtIniciar('avisos', avVer);
}
async function avVer() {
  if (!AV.ok) return;
  let r; try { r = await sb.rpc('mis_avisos'); } catch (e) { return; }
  if (r.error) { if (r.error.code == 'PGRST202' || /mis_avisos|schema cache/i.test(r.error.message || '')) AV.ok = false; return; }
  const d = r.data || {}, o = document.getElementById('oro');
  if (o && d.oro != null && o.textContent != String(d.oro)) o.textContent = d.oro;
  const l = (Array.isArray(d.l) ? d.l : []).filter(x => x.id > AV.vis), k = l.map(x => x.id).join(',');
  if (k === AV.k) return;
  const nuevo = l.some(x => !AV.l.some(y => y.id == x.id));
  AV.k = k; AV.l = l; avPintar();
  if (nuevo) {
    try { if (navigator.vibrate) navigator.vibrate([80, 60, 80]); } catch (e) {}
    avMarcar(l.filter(x => x.t == 'item' && x.i).map(x => x.i));
    if (typeof alAviso == 'function') try { alAviso(l); } catch (e) {}
  }
}
// guarda los ids del inventario recién llegados para que Equipamiento los resalte
function avMarcar(ids) {
  if (!ids.length) return;
  try { const a = JSON.parse(localStorage.getItem('avNuevos') || '[]'); localStorage.setItem('avNuevos', JSON.stringify([...new Set([...a, ...ids])].slice(-60))); } catch (e) {}
}
function avPintar() {
  let b = document.getElementById('avBox');
  const nav = document.querySelector('.nav a[href="equipo.html"]');
  if (nav) nav.textContent = 'Equipamiento' + (AV.l.length ? ' 🎁' : '');
  if (!AV.l.length) { if (b) b.remove(); return; }
  const g = {};
  AV.l.forEach(x => { const key = x.t + '|' + (x.n || '') + '|' + (x.de || ''); if (!g[key]) g[key] = { ...x, c: 0 }; g[key].c += x.c || 0; });
  const fila = x => '<div style="padding:2px 0">• ' + (x.t == 'oro' ? '💰 <b>' + x.c + ' po</b>' : (x.c > 1 ? '<b>' + x.c + '×</b> ' : '') + '<b>' + esc(x.n) + '</b>') + ' <small>' + (x.de == 'el DM' ? 'del DM' : 'de ' + esc(x.de || '?')) + '</small></div>';
  const hay = AV.l.some(x => x.t == 'item'), aca = /equipo\.html$/.test(location.pathname);
  if (!b) { b = document.createElement('div'); b.id = 'avBox'; document.body.appendChild(b); }
  b.style.cssText = 'position:fixed;top:8px;left:50%;transform:translateX(-50%);z-index:60;width:min(360px,calc(100% - 32px));max-height:60vh;overflow:auto;background:#fffdf4;border:3px outset #ffd54a;box-shadow:0 4px 16px #000a;padding:8px 10px;font:13px Tahoma,Verdana,sans-serif;color:#000';
  b.innerHTML = '<div style="font-size:15px;font-weight:bold;margin-bottom:4px">🎁 ¡Recibiste algo!</div>' + Object.values(g).map(fila).join('') +
    '<div style="margin-top:6px">' + (hay && !aca ? '<button onclick="avOk(1)">🎒 Ver en Equipamiento</button> ' : '') + '<button onclick="avOk(0)">OK</button></div>';
}
async function avOk(ir) {
  const max = Math.max(0, ...AV.l.map(x => x.id));
  AV.vis = Math.max(AV.vis, max); AV.l = []; AV.k = ''; avPintar();
  try { await sb.rpc('avisos_visto', { p_hasta: max }); } catch (e) {}
  if (ir) location.href = 'equipo.html';
}
// avisa a los demás que hay algo nuevo (lo llaman las páginas que dan ítems u oro; necesita rt.js)
async function avPing() {
  if (typeof rtIniciar != 'function') return;
  try { if (!RT.ch) rtIniciar('_', () => {}); for (let i = 0; i < 30 && !RT.ok; i++) await new Promise(z => setTimeout(z, 100)); rtPing('avisos'); } catch (e) {}
}

// ===== Aviso ⚔ "¡Es tu turno!" en todas las páginas (setup_turno.sql; sin el SQL no hace nada) =====
// mi_turno() es liviana: en combate se consulta cada 5 s (cada 30 s si Realtime está conectado: el ping 'combate' lo trae al toque),
// fuera de combate cada 30 s (60 s con Realtime). Al jugador le avisa su turno (y que es el siguiente); a quien dirige,
// el turno de una criatura que tiene estados. Una página puede definir alTurno(d) para enterarse (la ficha la usa).
// Lo ya visto se recuerda por ronda y turno (localStorage tuVisto) para no repetirlo al cambiar de página.
const TUE = { agarrado: ['✊', 'Agarrado', 'Velocidad 0. Desventaja al atacar a quien no te agarra.'], apresado: ['⛓', 'Apresado', 'Velocidad 0. Desventaja en tus ataques y salvaciones de Destreza; te atacan con ventaja.'],
  asustado: ['😱', 'Asustado', 'Desventaja en pruebas y ataques mientras veas la fuente del miedo; no podés acercarte a ella.'], aturdido: ['💫', 'Aturdido', 'Incapacitado, no hablás; te atacan con ventaja.'],
  cegado: ['🙈', 'Cegado', 'No ves. Desventaja en tus ataques; te atacan con ventaja.'], encantado: ['💘', 'Encantado', 'No podés atacar ni dañar a quien te encantó.'],
  ensordecido: ['🔇', 'Ensordecido', 'No oís; fallás las pruebas que necesitan oído.'], envenenado: ['🤢', 'Envenenado', 'Desventaja en ataques y pruebas de característica.'],
  agotado: ['😩', 'Agotado', ''], incapacitado: ['🚫', 'Incapacitado', 'Sin acciones, acciones adicionales ni reacciones.'],
  inconsciente: ['💤', 'Inconsciente', 'Incapacitado y derribado, velocidad 0.'], invisible: ['👻', 'Invisible', 'Ventaja en tus ataques; te atacan con desventaja.'],
  paralizado: ['🧊', 'Paralizado', 'Incapacitado, velocidad 0. Fallás salvaciones de Fuerza y Destreza.'], petrificado: ['🗿', 'Petrificado', 'Incapacitado e inmóvil.'],
  derribado: ['🛌', 'Derribado', 'Solo te arrastrás (pararte cuesta la mitad del movimiento). Desventaja al atacar.'],
  ventaja: ['⬆', 'Ventaja', 'Tirás 2d20 y te quedás con el mayor.'], desventaja: ['⬇', 'Desventaja', 'Tirás 2d20 y te quedás con el menor.'],
  conc: ['🧠', 'Concentración', 'Si recibís daño, salvación de Constitución para mantenerla.'] };
const TUINC = { aturdido: ['incapacitado'], inconsciente: ['incapacitado', 'derribado'], paralizado: ['incapacitado'], petrificado: ['incapacitado'] };
const TU = { ok: false, d: null, n: 0, k: '', vis: '', box: null, tm: null, pasando: false };
function tuIniciar(p) {
  if (new URLSearchParams(location.search).get('tv') == '1') return;   // la TV no avisa
  TU.ok = true; try { TU.vis = localStorage.getItem('tuVisto') || ''; TU.min = localStorage.getItem('tuMin') == '1'; } catch (e) {}
  tuVer();
  setInterval(() => { if (!TU.ok || document.hidden) return; TU.n++; const rt = typeof RT != 'undefined' && RT.ok, en = TU.d && TU.d.a;
    if (TU.n % (en ? (rt ? 6 : 1) : (rt ? 12 : 6))) return; tuVer(); }, 5000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) tuVer(); });
  document.addEventListener('fullscreenchange', () => { if (TU.box) tuPintar(true); });
  if (typeof rtIniciar == 'function') rtIniciar('combate', tuVer);
}
async function tuVer() {
  if (!TU.ok) return;
  let r; try { r = await sb.rpc('mi_turno'); } catch (e) { return; }
  if (r.error) { if (r.error.code == 'PGRST202' || /mi_turno|schema cache/i.test(r.error.message || '')) TU.ok = false; return; }
  TU.d = r.data || { a: false };
  if (typeof alTurno == 'function') try { alTurno(TU.d); } catch (e) {}
  tuPintar();
}
// lista de estados con su efecto (los que traen otros incluidos los suman, como en Combate)
function tuEst(est) {
  const l = (Array.isArray(est) ? est : []).filter(e => e && TUE[e.k]), ks = new Set(l.map(e => e.k)), out = l.slice();
  l.forEach(e => (TUINC[e.k] || []).forEach(h => { if (!ks.has(h)) { ks.add(h); out.push({ k: h, her: 1 }); } }));
  return out.map(e => { const t = TUE[e.k], n = Math.max(1, Math.min(6, parseInt(e.n) || 1));
    const ef = e.k == 'agotado' ? '−' + 2 * n + ' a toda tirada de d20 y −' + 5 * n + ' pies de velocidad' : e.k == 'conc' && e.x ? 'Mantenés «' + e.x + '». ' + t[2] : t[2];
    return '<div style="padding:2px 0">' + t[0] + ' <b>' + t[1] + (e.k == 'agotado' ? ' ' + n : '') + '</b>' + (e.her ? ' <small>(incluido)</small>' : '') + ': ' + esc(ef) + '</div>'; }).join('');
}
function tuClave(d) {
  if (!d || !d.a) return '';
  const b = d.r + '|' + d.t;
  if (d.yo) return 'yo|' + b;
  if (d.d && d.c && Array.isArray(d.c.e) && d.c.e.length) return 'c|' + b;
  if (d.sig) return 'sig|' + b;
  return '';
}
function tuPintar(mover) {
  const d = TU.d, k = tuClave(d), padre = document.fullscreenElement || document.body;
  if (!k || k === TU.vis) { if (TU.box) { TU.box.remove(); TU.box = null; } TU.k = k; return; }
  if (TU.box && TU.k === k && !mover) return;
  const nuevo = TU.k !== k; TU.k = k;
  if (!TU.box) { TU.box = document.createElement('div'); TU.box.id = 'tuBox'; }
  if (TU.box.parentNode !== padre) padre.appendChild(TU.box);
  if (!nuevo && mover) return;
  if (nuevo) { TU.arm = 0; TU.err = ''; }
  tuHtml();
  if (nuevo) {
    const aca = s => location.pathname.endsWith(s), tipo = k.split('|')[0];
    try { if (navigator.vibrate) navigator.vibrate(tipo == 'yo' ? (aca('combate.html') ? 0 : [200, 100, 200]) : tipo == 'c' ? [120] : [60]); } catch (e) {}
    // minimizado: late 3 veces para que se note
    if (TU.min && tipo != 'sig') try { TU.box.animate([{ transform: 'translateX(-50%) scale(1)' }, { transform: 'translateX(-50%) scale(1.12)' }, { transform: 'translateX(-50%) scale(1)' }], { duration: 500, iterations: 3 }); } catch (e) {}
    clearTimeout(TU.tm); if (tipo == 'sig') TU.tm = setTimeout(tuOk, 9000);
  }
}
// dibuja el cartel (grande o minimizado: ➖ lo achica a una pastilla con lo importante; se recuerda en localStorage tuMin)
function tuHtml() {
  const d = TU.d, k = TU.k; if (!TU.box || !k || !d) return;
  const aca = s => location.pathname.endsWith(s), tipo = k.split('|')[0], bt = (f, t, x) => '<button onclick="' + f + '" style="margin:2px;' + (x || '') + '">' + t + '</button>';
  const arm = TU.arm && Date.now() - TU.arm < 5000, roj = 'background:#ffcdd2;border-color:#c62828;font-weight:bold',
    pas = (largo) => bt('tuPasar()', arm ? '✔ ¿Seguro? Tocá otra vez' : tipo == 'yo' ? (largo ? '⏭ Terminar mi turno' : '⏭ Terminar') : (largo ? '⏭ Pasar turno' : '⏭ Pasar'), arm ? roj : ''),
    err = TU.err ? '<div style="color:#b71c1c;margin-top:4px">' + esc(TU.err) + '</div>' : '',
    ics = l => (Array.isArray(l) ? l : []).filter(e => e && TUE[e.k]).map(e => '<span title="' + TUE[e.k][1] + '">' + TUE[e.k][0] + '</span>').join('');
  let h, col = '#ffd54a';
  const min = TU.min && tipo != 'sig';
  if (min) {
    col = tipo == 'c' ? '#e57373' : col;
    h = '<b>' + (tipo == 'yo' ? '⚔ Tu turno' : '🐉 ' + esc(d.c.n)) + '</b> <small>R' + d.r + '</small> ' + ics(tipo == 'yo' ? d.e : d.c.e) + ' ' + pas(false) +
      bt('tuMin(false)', '▢', '') + bt('tuOk()', '✖', '') + err;
    TU.box.style.cssText = 'position:fixed;' + (aca('tablero.html') ? 'bottom:56px' : 'top:6px') + ';left:50%;transform:translateX(-50%);z-index:70;max-width:calc(100% - 16px);white-space:nowrap;overflow:auto;background:#fffdf4;border:2px outset ' + col + ';border-radius:20px;box-shadow:0 2px 10px #000a;padding:2px 8px;font:13px Tahoma,Verdana,sans-serif;color:#000;text-align:center';
    TU.box.innerHTML = h; TU.box.title = tipo == 'yo' ? 'Es tu turno (▢ para ver el detalle)' : ''; return;
  }
  const mn = '<button onclick="tuMin(true)" title="Minimizar: deja solo lo importante" style="position:absolute;top:4px;right:4px;padding:0 7px;margin:0">➖</button>';
  if (tipo == 'yo') h = mn + '<div style="font-size:18px;font-weight:bold">⚔ ¡Es tu turno!</div><small>Ronda ' + d.r + '</small>' + (d.e && d.e.length ? '<div style="margin-top:6px">' + tuEst(d.e) + '</div>' : '') +
    '<div style="margin-top:8px">' + (aca('combate.html') ? '' : bt("tuIr('combate.html')", '⚔ Combate')) + (aca('tablero.html') ? '' : bt("tuIr('tablero.html')", '🗺 Tablero')) + pas(true) + bt('tuOk()', 'OK') + '</div>' + err;
  else if (tipo == 'c') { col = '#e57373'; h = mn + '<div style="font-size:16px;font-weight:bold">🐉 Turno de ' + esc(d.c.n) + (d.c.esc ? ' <small>(🙈 escondida)</small>' : '') + '</div><small>Ronda ' + d.r + ' · tiene estados:</small><div style="margin-top:6px">' + tuEst(d.c.e) + '</div>' +
    '<div style="margin-top:8px">' + pas(true) + bt('tuOk()', 'OK') + '</div>' + err; }
  else { col = '#90caf9'; h = '<div style="font-size:15px;font-weight:bold">⏳ Preparate: después de este turno te toca a vos.</div><div style="margin-top:6px">' + bt('tuOk()', 'OK') + '</div>'; }
  TU.box.style.cssText = 'position:fixed;top:14%;left:50%;transform:translateX(-50%);z-index:70;width:min(380px,calc(100% - 32px));max-height:70vh;overflow:auto;background:#fffdf4;border:3px outset ' + col + ';box-shadow:0 4px 20px #000c;padding:10px 12px;font:13px Tahoma,Verdana,sans-serif;color:#000;text-align:center';
  TU.box.innerHTML = h; TU.box.title = '';
}
function tuMin(on) { TU.min = !!on; try { localStorage.setItem('tuMin', on ? '1' : '0'); } catch (e) {} tuHtml(); }
function tuOk() { TU.vis = TU.k; try { localStorage.setItem('tuVisto', TU.vis); } catch (e) {} clearTimeout(TU.tm); tuPintar(); }
function tuIr(u) { tuOk(); location.href = u; }
// terminar/pasar el turno: se confirma tocando dos veces (confirm() saca de la pantalla completa y en algunos celulares no aparece)
async function tuPasar() {
  const d = TU.d; if (!d || !d.a || TU.pasando) return;
  clearTimeout(TU.armT);
  if (!(TU.arm && Date.now() - TU.arm < 5000)) { TU.arm = Date.now(); TU.err = ''; tuHtml(); TU.armT = setTimeout(() => { TU.arm = 0; tuHtml(); }, 5000); return; }
  TU.arm = 0; TU.pasando = true;
  let r; try { r = await sb.rpc('pasar_turno', { p_turno: d.t }); } catch (e) { r = { error: e }; }
  TU.pasando = false;
  if (r.error) { TU.err = '⚠ ' + (r.error.message || 'No se pudo pasar el turno.'); tuHtml(); return; }
  tuOk();
  if (typeof rtPing == 'function') { rtPing('combate'); rtPing('tablero'); }
  document.dispatchEvent(new Event('valdoria-turno'));
  tuVer();
}
