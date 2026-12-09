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
  avIniciar(p);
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
