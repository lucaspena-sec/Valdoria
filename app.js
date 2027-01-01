// Datos de tu proyecto de Supabase (Project Settings > API)
const SUPABASE_URL = 'https://ljvjkpdyczpltqnrpwam.supabase.co';
const SUPABASE_KEY = 'sb_publishable_gGf6x3H7-b0hqsm8YZ6f_g_ulNay1Sd';
/* 📡 Conexión: si se corta internet, lo que solo LEE se vuelve a pedir solo (hasta unos 20 s) y sale un cartel. Antes, un corte de un segundo al abrir una
   página hacía creer que faltaba un SQL: apagaba funciones hasta recargar y decía "corré setup_…". Lo que ESCRIBE no se repite nunca (se podría hacer dos veces).
   Una función nueva de la base que solo lee se suma a RED.LEE. */
const RED = { j: new Map(), v: new Map(), lenta: false, mal: 0, roto: false, LEE: new Set(('viaje_ver acceso_ver accion_info agarre_info agarre_mios ataques_ev bestiario_ficha bestiario_lista chin_ver cinturon_ver combate_orden combate_ver combate_ver2 combate_ver3 combate_vis conc_mias conjuro_parcial conjuros_ev conocidos_ver crear_cfg cronica_fotos_hoy cronicas_fotos cura_destinos dados_ver diario_pend diario_ver efectos_ver escenario_ver ficha_ver fichas_compartidas golpes_mios golpes_ver hoy_ver ini_ver inicio_ver inv_espacios invocadas_ver maniobras_ev mesa_info mi_rol mi_solicitud mi_turno mis_ataques mis_avisos mis_personajes notas_buscar notas_ver pedido_grupo pedido_mio pedido_ver personajes_activos pistas_dm pistas_mias pistas_pend salvas_ver solicitudes_lista subdms_lista tablero_agregados tablero_agregados_tv tablero_bg_usos tablero_log tablero_mapa_versiones tablero_mapas_lista tablero_mapas_lista2 tablero_mapas_minis tablero_memoria tablero_memoria_desde tablero_memoria_desde_tv tablero_memoria_tv tablero_muros tablero_muros_tv tablero_niebla tablero_niebla_tv tablero_ver tablero_ver_tv tienda_ver tiradas_ver trampas_cfg trampas_ev pulso').split(' ')) };
/* De a una: si la misma lectura ya está en camino, las que llegan esperan y comparten UNA sola nueva cuando esa vuelve (nunca reciben un dato de antes de pedirlo).
   Sin esto, con la base lenta cada aviso sumaba otro pedido igual y se ahogaba sola (pasó jugando el 2026-12-26). */
function redFetch(u, o) {
  const url = typeof u == 'string' ? u : (u && u.url) || String(u), f = (url.match(/\/rest\/v1\/rpc\/(\w+)/) || [])[1];
  if (!f || !RED.LEE.has(f) || o && o.signal) return redPide(u, o);
  return redUna(url + ((o && typeof o.body == 'string' && o.body) || ''), () => redPide(u, o)).then(r => r.clone());
}
function redUna(k, pedir) {
  const s = RED.v.get(k);
  if (s) { if (!s.sig) { const ya = () => redUna(k, pedir); s.sig = s.p.then(ya, ya) } return s.sig }
  const n = { p: pedir() }, fuera = () => { if (RED.v.get(k) === n) RED.v.delete(k) }; RED.v.set(k, n); n.p.then(fuera, fuera); return n.p;
}
async function redPide(u, o) {
  const url = typeof u == 'string' ? u : (u && u.url) || String(u), m = ((o && o.method) || 'GET').toUpperCase(), f = (url.match(/\/rest\/v1\/rpc\/(\w+)/) || [])[1];
  const lee = url.includes('/rest/v1/') && (f ? RED.LEE.has(f) : m == 'GET' || m == 'HEAD');
  if (!lee) {
    try { const r = await fetch(u, o); redBien(); return r } catch (e) {
      if (o && o.signal && o.signal.aborted) throw e; RED.lenta = false; redMal();
      throw Object.assign(new Error('se cortó internet. Cuando vuelva, fijate si se hizo antes de repetirlo.'), { name: 'Sin conexión' });
    }
  }
  const una = async () => { // si en 20 s no contesta nada, se da por cortada
    const c = new AbortController(), t = setTimeout(() => c.abort(), 20000), s = o && o.signal, ab = () => c.abort(); if (s) { if (s.aborted) c.abort(); s.addEventListener('abort', ab) }
    try { const r = await fetch(u, { ...o, signal: c.signal }); return r.status == 429 || r.status >= 502 && r.status <= 504 || r.status >= 520 && r.status <= 524 ? { r } : { r, ok: 1 } }
    catch (e) { if (s && s.aborted) throw e; return { e } } finally { clearTimeout(t); if (s) s.removeEventListener('abort', ab) }
  };
  const k = m + url + ((o && typeof o.body == 'string' && o.body) || ''), ya = RED.j.get(k); if (ya) return (await ya).clone(); // la misma lectura ya se está reintentando
  let x = await una(); if (x.ok) { redBien(); return x.r }
  const lenta = () => !!x.r || !!x.e && x.e.name == 'AbortError';   // contestó mal o no contestó a tiempo: hay internet y la que no da abasto es la base. Se insiste mucho menos
  const p = (async () => {
    for (let i = 0; i < (lenta() ? 4 : 6); i++) {
      const ms = lenta() ? [2500, 6000, 12000, 20000][i] * (.7 + Math.random() * .6) : [400, 900, 1800, 3500, 6000, 8000][i]; RED.lenta = lenta(); redMal(); await new Promise(z => { const t = setTimeout(fin, ms); function fin() { clearTimeout(t); removeEventListener('online', fin); z() } addEventListener('online', fin) });
      x = await una(); if (x.ok) { redBien(); return x.r }
    }
    RED.roto = true; if (x.r) return x.r; throw Object.assign(new Error('se cortó internet.'), { name: 'Sin conexión' });
  })(); RED.j.set(k, p); const fuera = () => RED.j.delete(k); p.then(fuera, fuera); return (await p).clone();
}
function redMal() { if (!RED.mal) RED.mal = Date.now(); if (!RED.t) RED.t = setTimeout(() => { RED.t = 0; redPinta() }, 1300) }
function redBien() { if (!RED.mal) return; RED.mal = 0; clearTimeout(RED.t); RED.t = 0; redPinta() }
function redPinta() {
  let b = document.getElementById('redBox'); if (!document.body || document.body.classList.contains('tv')) return;
  if (!RED.mal && !b) { RED.roto = false; return }
  if (!b) { b = document.createElement('div'); b.id = 'redBox'; b.setAttribute('role', 'status'); b.style.cssText = 'position:fixed;top:4px;left:50%;transform:translateX(-50%);z-index:9999;background:#7a1f1f;color:#fff;font:bold 14px Tahoma,Verdana,sans-serif;padding:6px 12px;border-radius:16px;box-shadow:0 2px 8px #0008;text-align:center;max-width:92vw'; b.addEventListener('pointerdown', e => e.stopPropagation()) }
  const h = document.fullscreenElement || document.body; if (b.parentNode != h) h.appendChild(b);
  if (RED.mal) { b.style.background = '#7a1f1f'; b.textContent = RED.lenta ? '🐢 La base está lenta. Esperando…' : '📡 Sin conexión. Reintentando…'; return }
  b.style.background = '#1f6b34';
  if (RED.roto) { b.innerHTML = '✔ Volvió la conexión <button style="margin-left:6px" onclick="location.reload()">🔄 Recargar</button>'; return }
  b.textContent = '✔ Volvió la conexión'; setTimeout(() => { if (!RED.mal && !RED.roto) b.remove() }, 2200);
}
const sb = supabase.createClient(SUPABASE_URL, SUPABASE_KEY, { global: { fetch: redFetch } });

/* 💓 Pulso (setup_pulso.sql): una sola pregunta liviana, "¿cambió algo?", en vez de repetir diez consultas en vacío (casi 400 por minuto con cinco pantallas quietas).
   pulso() devuelve una huella por tema; puOye(tema, fn) vuelve a llamar a fn SOLO si cambió la suya, y cada tanto igual (max) por lo que depende de la hora.
   - puOye devuelve la función para los avisos en vivo y para cuando se vuelve a la pestaña: con el pulso andando pregunta primero; sin él pide como siempre.
   - Si fn devuelve false (falló, o no podía en ese momento), se vuelve a intentar en el pulso siguiente: el cambio no se pierde.
   - op.propia: la huella la pone la página con puSabe, cuando le llega el dato (el Tablero: viaja en tablero_ver().pl).
   Sin el SQL puVivo() es false y siguen las consultas de antes: todo setInterval viejo empieza con if (puVivo()) return.
   REGLA: una consulta periódica nueva va con puOye; si lee una tabla que no está en su tema, se la suma en pulso(). */
const PU = { ok: null, v: null, u: 0, d: 0, L: [], va: false, otra: false, tm: 0, mal: 0 };
const puVivo = () => PU.ok === true;
function puOye(k, fn, op) {
  const l = Object.assign({ k, fn, sig: PU.v ? PU.v[k] : undefined, t: Date.now(), max: () => 150000 }, op); if (l.propia) l.sig = undefined;
  PU.L.push(l); puArranca(); return () => puVivo() ? (puYa(), undefined) : fn();
}
function puSabe(k, sig) { if (sig) PU.L.forEach(l => { if (l.k === k && l.propia) { l.sig = sig; l.t = Date.now(); } }); }
const puTapada = () => document.hidden && !(document.body && document.body.classList.contains('tv'));   // la tele sigue aunque la ventana quede tapada
function puArranca() {
  if (PU.tm || PU.ok === false) return; puYa();
  PU.tm = setInterval(() => {
    if (PU.ok === false) { clearInterval(PU.tm); return; } if (puTapada()) return;
    const c = typeof RT == 'undefined' || RT.ok ? 8000 : 3000;   // sin tiempo real, más seguido. Con la base lenta, más espaciado
    if (performance.now() - PU.u >= Math.min(30000, Math.max(c, PU.d * 4, PU.mal * 5000))) puYa();
  }, 500);
}
async function puYa() {
  if (PU.ok === false) return; if (PU.va) { PU.otra = true; return; }
  PU.va = true; const t0 = performance.now(); let r; try { r = await sb.rpc('pulso'); } catch (e) { r = { error: e }; }
  PU.va = false; PU.u = performance.now(); PU.d = PU.u - t0;
  if (r.error || !r.data) { if (r.error && (r.error.code == 'PGRST202' || /function public\.pulso/i.test(r.error.message || ''))) PU.ok = false; else PU.mal = Math.min(4, PU.mal + 1); PU.otra = false; return; }
  PU.ok = true; PU.mal = 0; PU.v = r.data; const now = Date.now();
  PU.L.forEach(l => {
    const s = r.data[l.k]; if (l.va || (s !== undefined && s === l.sig && now - l.t < l.max())) return;
    if (!l.propia) l.sig = s; l.t = now; let p; try { p = l.fn(); } catch (e) { p = false; }
    if (p && p.then) { l.va = true; p.then(x => { l.va = false; if (x === false && !l.propia) l.sig = undefined; }, () => { l.va = false; if (!l.propia) l.sig = undefined; }); }
    else if (p === false && !l.propia) l.sig = undefined;
  });
  if (PU.otra) { PU.otra = false; puYa(); }
}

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
  puArranca();   // el primer pulso sale antes que las consultas de la página: así lo que se pide después ya es más nuevo
  const pr = sb.rpc('mi_rol').then(r => r, () => null);   // va a la vez que el personaje: esperar uno para pedir el otro era una vuelta de internet de más en cada página
  let { data, error } = await sb.from('profiles').select('*').eq('cuenta_id', session.user.id).eq('es_actual', true).is('borrado_en', null).limit(1);
  if (error) { // base de datos todavía sin setup_personajes.sql: funciona como antes
    const r = await sb.from('profiles').select('*').eq('id', session.user.id).single();
    return await _rol(r.data, pr);
  }
  const p = data && data[0];
  if (!p) { if (!(opc && opc.sinPJ)) location.href = 'personajes.html'; return null; }
  return await _rol(p, pr);
}
// Rol de la cuenta: DM principal, sub-DM, y quién dirige la mesa (si todavía no corriste setup_subdm.sql, todo sigue como antes)
async function _rol(p, pr) {
  if (!p) return p;
  let rol = null;
  try { const r = await (pr || sb.rpc('mi_rol')); if (r && !r.error && r.data) rol = r.data; } catch (e) {}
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
   `<div class="tb"><span><span class="tbs">⚔ </span>${titulo}</span><span class="tbu"><span class="tbn">${p.nombre&&p.nombre!==p.username&&!p.is_dm?`<span class="tbs">👤 ${p.username}</span>`:"👤 "+p.username}${p.is_dm?' 👑 DM':p.subdm?' 🎭 Sub-DM':''}${p.nombre&&p.nombre!==p.username?'<span class="tbs"> ·</span> 🧙 '+p.nombre.replace(/[<>&"]/g,''):''}</span><span class="tbs"> · </span><span class="oroT">💰 <span id="oro">${p.gold}</span> po</span></span></div>
    <div class="nav"><a href="main.html">Inicio</a><a href="tienda.html">Tienda</a><a href="equipo.html">Equipamiento</a><a href="ficha.html">Ficha PJ</a><a href="combate.html">Combate</a><a href="escenario.html">Escenario</a><a href="tablero.html">Tablero</a><a href="bestiario.html">Bestiario</a><a href="diario.html">Diario</a><a href="pistas.html">Pistas</a><a href="novedades.html">Novedades</a><a href="torre.html">Torre</a>${p.master?'<a href="dm.html">Panel DM'+(p.pendientes?' 🔔'+p.pendientes:'')+'</a>':''}${p.is_dm?'':'<a href="personajes.html?cambiar=1">🔄 Personaje</a>'}<a href="clave.html">🔑 Mi clave</a><a href="#" onclick="salir();return false">Salir</a><span class="uni">📏 <label><input type="radio" name="un" style="width:auto" ${getU()=='ft'?'checked':''} onchange="cambiarUnidad('ft')"> Pies</label> <label><input type="radio" name="un" style="width:auto" ${getU()=='m'?'checked':''} onchange="cambiarUnidad('m')"> Metros</label></span></div>${p.mesa?'<div class="mesabar">🎬 Dirige la mesa: <b>'+String(p.mesa).replace(/[<>&"]/g,'')+'</b>'+(p.dirige&&!p.is_dm?' (vos)':'')+'</div>':''}${p.espia?'<div class="mesabar espia">🕵 Modo espía activo hasta '+new Date(p.espiaHasta).toLocaleTimeString('es-AR',{hour:'2-digit',minute:'2-digit'})+' · <a href="#" style="color:#ffd54a" onclick="espiaOff();return false">Desactivar</a></div>':''}`;
  mdIniciar(p); mnuIniciar(); bnIniciar(p); avIniciar(p); tuIniciar(p); diIniciar(p); pdIniciar(p); gpIniciar(p); pisIniciar(p); calIniciar(p); biIniciar(p);
  return p;
}

// ===== Números de la ficha al día =====
// CA, ataques, iniciativa, crítico… los calcula ficha.html y quedan guardados: Combate y el Tablero usan eso. Si cambia una regla de cálculo, sin esto
// cada jugador tenía que abrir su Ficha. Al entrar a cualquier página se recalcula solo, una vez por versión, personaje y dispositivo, en un marco escondido.
// Subir CALV cada vez que cambie un cálculo de la ficha.
const CALV = 11;
function calIniciar(p) {
  if (p.is_dm || /^(ficha|equipo|personajes|clave)\.html$/.test(location.pathname.split('/').pop())) return;
  const k = CALV + '|' + p.id; try { if (localStorage.getItem('fichaCalc') === k) return; } catch (e) { return; }
  setTimeout(() => {
    const f = document.createElement('iframe'); f.hidden = true; f.tabIndex = -1; f.setAttribute('aria-hidden', 'true'); f.src = 'ficha.html?calc=1';
    const fin = () => { clearTimeout(t); removeEventListener('message', oir); f.remove(); }, t = setTimeout(fin, 30000);
    const oir = e => { if (e.origin !== location.origin || e.source !== f.contentWindow || e.data !== 'valdoria-calc') return; try { localStorage.setItem('fichaCalc', k); } catch (z) {} fin(); if (typeof rtPing == 'function') try { rtPing('combate'); } catch (z) {} };
    addEventListener('message', oir); document.body.append(f);
  }, 2500);
}

// ===== Menú de arriba plegado en el celular (hasta 760 px; en la compu sigue en renglones) =====
// ☰ lo despliega encima de la página, con un fondo que tapa lo demás: tocar afuera, Escape o elegir lo cierran.
// El punto rojo sale solo si algún enlace del menú tiene 🎁, 🪶 o 🔔. El Tablero usa este mismo botón también en la compu (menuFino lo acomoda)
// y el Inicio no lo lleva: ahí ya están todos los íconos. Los estilos están en style.css (#cab.mn).
function mnuIniciar() {
  const c = document.getElementById('cab'), t = c.querySelector('.tb'), n = c.querySelector('.nav'), pag = location.pathname.split('/').pop() || 'main.html';
  if (new URLSearchParams(location.search).get('tv') == '1') return;
  c.classList.add('mn');
  if (pag == 'main.html') return;
  const aca = n.querySelector('a[href="' + pag + '"]'); if (aca) aca.setAttribute('aria-current', 'page');
  const b = document.createElement('button'); b.type = 'button'; b.id = 'menuB'; b.textContent = '☰ Menú';
  n.id = 'menuN'; b.setAttribute('aria-controls', 'menuN'); b.setAttribute('aria-expanded', 'false');
  const abierto = () => n.classList.contains('ab'), poner = on => {
    if (on === abierto()) return;
    n.classList.toggle('ab', on); document.body.classList.toggle('mnab', on); b.setAttribute('aria-expanded', on ? 'true' : 'false');
    if (!on) return;
    const bn = document.getElementById('bnav');   // que no llegue a la barra de abajo: si no entra, se desliza adentro
    n.style.maxHeight = Math.max(160, innerHeight - Math.max(0, c.getBoundingClientRect().bottom) - (bn ? bn.offsetHeight : 0) - 8) + 'px'; n.scrollTop = 0;
  };
  b.onclick = () => poner(!abierto());
  n.addEventListener('click', e => { if (e.target.closest('a')) poner(false); });
  n.addEventListener('change', () => poner(false));
  addEventListener('pointerdown', e => { if (abierto() && !(e.target.closest && e.target.closest('#menuN,#menuB'))) poner(false); }, true);
  addEventListener('keydown', e => { if (e.key == 'Escape' && abierto()) { e.stopPropagation(); poner(false); b.focus(); } }, true);
  const punto = () => { const hay = /🎁|🪶|🔔|📩/u.test(n.textContent); b.classList.toggle('pt', hay); b.setAttribute('aria-label', hay ? 'Menú, hay algo nuevo' : 'Menú'); };
  new MutationObserver(punto).observe(n, { childList: true, characterData: true, subtree: true }); punto();
  // si llega un aviso importante con el menú abierto, el menú se corre
  new MutationObserver(l => { if (abierto() && l.some(m => [...m.addedNodes].some(x => /^(tuBox|pdBox)$/.test(x.id || '')))) poner(false); }).observe(document.body, { childList: true });
  t.prepend(b);
}

// ===== Carteles de a uno =====
// 📜 pistas, 🎁 regalos y 📖 diario hacen fila en ese orden: se ve uno por vez, y ninguno mientras esté el de tu turno o el de una tirada pedida.
// Con tu personaje en combate, el regalo y el diario esperan a que termine (la marca queda igual en el menú y en la barra de abajo).
// Cada cartel nace escondido (display none) y este es el único que los muestra: llamarlo cada vez que uno aparece o se va.
function carteles() {
  const g = i => document.getElementById(i), pd = g('pdBox'), tu = g('tuBox'), grande = tu && !tu.classList.contains('tumin'), fs = document.fullscreenElement;
  if (tu) tu.style.visibility = pd && grande ? 'hidden' : '';
  const espera = TU.ok && (TU.d ? !!(TU.d.a && TU.d.en) : performance.now() < 6000);   // hasta saber si hay combate, espera un poco
  let libre = !pd && !grande && !g('gpBox');
  const fila = [['piBox', true], ['avBox', !espera], ['diBox', !espera]].map(([i, ok]) => ({ b: g(i), ok })).filter(x => x.b);
  fila.sort((x, y) => (y.b.style.display != 'none') - (x.b.style.display != 'none'));   // el que ya se está leyendo no se cambia por otro
  fila.forEach(({ b, ok }) => {
    const on = libre && ok; if (on) libre = false;
    b.style.display = on ? '' : 'none';
    if (!on) return;
    const padre = fs && fs !== document.documentElement ? fs : document.body; if (b.parentNode !== padre) padre.appendChild(b);
    if (!b._vib) return;
    const m = g('menuB'); if (m && m.getAttribute('aria-expanded') == 'true') m.click();   // con el menú abierto, el menú se corre
    try { if (navigator.vibrate) navigator.vibrate(b._vib); } catch (e) {}
    b._vib = null;
  });
}
document.addEventListener('fullscreenchange', () => carteles());

// ===== Aviso 🎁: ítems u oro que le dieron a tu personaje (setup_avisos.sql; sin el SQL no hace nada) =====
// Pide mis_avisos() al abrir la página, cada 20 s (60 s si Realtime está conectado) y al volver a la pestaña.
// Quien da algo manda un ping 'avisos' (avPing) para que le llegue al toque a quien tenga Realtime.
const AV = { ok: true, l: [], k: '', n: 0, vis: 0 };   // vis = último id ya marcado como visto (por si llega una respuesta vieja)
function avIniciar(p) {
  if (p.is_dm || new URLSearchParams(location.search).get('tv') == '1') return;   // el DM principal no juega; la TV no avisa
  const oye = puOye('av', avVer); avVer();
  setInterval(() => { if (!AV.ok || document.hidden || puVivo()) return; AV.n++; if (typeof RT != 'undefined' && RT.ok && AV.n % 3) return; avVer(); }, 20000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) oye(); });
  if (typeof rtIniciar == 'function') rtIniciar('avisos', oye);
}
async function avVer() {
  if (!AV.ok) return;
  let r; try { r = await sb.rpc('mis_avisos'); } catch (e) { return false; }
  if (r.error) { if (r.error.code == 'PGRST202' || /mis_avisos|schema cache/i.test(r.error.message || '')) AV.ok = false; return !AV.ok; }
  const d = r.data || {}, o = document.getElementById('oro');
  if (o && d.oro != null && o.textContent != String(d.oro)) o.textContent = d.oro;
  const l = (Array.isArray(d.l) ? d.l : []).filter(x => x.id > AV.vis), k = l.map(x => x.id).join(',');
  if (k === AV.k) return;
  const nuevo = l.some(x => !AV.l.some(y => y.id == x.id));
  AV.k = k; AV.l = l; avPintar(nuevo);
  if (nuevo) {
    avMarcar(l.filter(x => x.t == 'item' && x.i).map(x => x.i));
    if (typeof alAviso == 'function') try { alAviso(l); } catch (e) {}
  }
}
// guarda los ids del inventario recién llegados para que Equipamiento los resalte
function avMarcar(ids) {
  if (!ids.length) return;
  try { const a = JSON.parse(localStorage.getItem('avNuevos') || '[]'); localStorage.setItem('avNuevos', JSON.stringify([...new Set([...a, ...ids])].slice(-60))); } catch (e) {}
}
function avPintar(nuevo) {
  let b = document.getElementById('avBox');
  const nav = document.querySelector('.nav a[href="equipo.html"]');
  if (nav) nav.textContent = 'Equipamiento' + (AV.l.length ? ' 🎁' : '');
  bnPunto('equipo.html', AV.l.length);
  if (!AV.l.length) { if (b) b.remove(); carteles(); return; }
  const g = {};
  AV.l.forEach(x => { const key = x.t + '|' + (x.n || '') + '|' + (x.de || ''); if (!g[key]) g[key] = { ...x, c: 0 }; g[key].c += x.c || 0; });
  const fila = x => '<div style="padding:2px 0">• ' + (x.t == 'oro' ? '💰 <b>' + x.c + ' po</b>' : (x.c > 1 ? '<b>' + x.c + '×</b> ' : '') + '<b>' + esc(x.n) + '</b>') + ' <small>' + (x.de == 'el DM' ? 'del DM' : 'de ' + esc(x.de || '?')) + '</small></div>';
  const hay = AV.l.some(x => x.t == 'item'), aca = /equipo\.html$/.test(location.pathname);
  let vis = b && b.style.display != 'none';
  if (!b) { b = document.createElement('div'); b.id = 'avBox'; document.body.appendChild(b); }
  b.style.cssText = 'position:fixed;top:8px;left:50%;transform:translateX(-50%);z-index:60;width:min(360px,calc(100% - 32px));max-height:60vh;overflow:auto;background:#fffdf4;border:3px outset #ffd54a;box-shadow:0 4px 16px #000a;padding:8px 10px;font:13px Tahoma,Verdana,sans-serif;color:#000';
  b.innerHTML = '<div style="font-size:15px;font-weight:bold;margin-bottom:4px">🎁 ¡Recibiste algo!</div>' + Object.values(g).map(fila).join('') +
    '<div style="margin-top:6px">' + (hay && !aca ? '<button onclick="avOk(1)">🎒 Ver en Equipamiento</button> ' : '') + '<button onclick="avOk(0)">OK</button></div>';
  if (!vis) b.style.display = 'none';
  if (nuevo) b._vib = [80, 60, 80];
  carteles();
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
  asustado: ['😱', 'Asustado', 'Desventaja en pruebas y ataques mientras veas la fuente del miedo; no podés acercarte a ella.'], aturdido: ['💫', 'Aturdido', 'Incapacitado, no hablás; fallás salvaciones de Fuerza y Destreza; te atacan con ventaja.'],
  cegado: ['🙈', 'Cegado', 'No ves. Desventaja en tus ataques; te atacan con ventaja.'], encantado: ['💘', 'Encantado', 'No podés atacar ni dañar a quien te encantó.'],
  ensordecido: ['🔇', 'Ensordecido', 'No oís; fallás las pruebas que necesitan oído.'], envenenado: ['🤢', 'Envenenado', 'Desventaja en ataques y pruebas de característica.'],
  agotado: ['😩', 'Agotado', ''], incapacitado: ['🚫', 'Incapacitado', 'Sin acciones, acciones adicionales ni reacciones.'],
  inconsciente: ['💤', 'Inconsciente', 'Incapacitado y derribado, velocidad 0.'], invisible: ['👻', 'Invisible', 'Ventaja en tus ataques; te atacan con desventaja.'],
  paralizado: ['🧊', 'Paralizado', 'Incapacitado, velocidad 0. Fallás salvaciones de Fuerza y Destreza.'], petrificado: ['🗿', 'Petrificado', 'Incapacitado e inmóvil; resistís todo daño.'],
  derribado: ['🛌', 'Derribado', 'Te arrastrás: cada casilla cuesta 5 pies más. Levantarte cuesta la mitad de tu velocidad. Desventaja al atacar.'],
  nublado: ['🌀', 'Mente nublada', 'Restás 1d6 a ataques, pruebas y salvaciones para mantener la concentración.'],
  ventaja: ['⬆', 'Ventaja', 'Tirás 2d20 y te quedás con el mayor.'], desventaja: ['⬇', 'Desventaja', 'Tirás 2d20 y te quedás con el menor.'],
  conc: ['🧠', 'Concentración', 'Si recibís daño, salvación de Constitución para mantenerla.'] };
const TUINC = { aturdido: ['incapacitado'], inconsciente: ['incapacitado', 'derribado'], paralizado: ['incapacitado'], petrificado: ['incapacitado'] };
const TU = { ok: false, d: null, n: 0, k: '', vis: '', box: null, tm: null, pasando: false };
function tuIniciar(p) {
  if (new URLSearchParams(location.search).get('tv') == '1') return;   // la TV no avisa
  TU.ok = true; try { TU.vis = localStorage.getItem('tuVisto') || ''; TU.min = localStorage.getItem('tuMin') == '1'; } catch (e) {}
  const oye = puOye('tu', tuVer); tuVer(); setTimeout(carteles, 6100);
  setInterval(() => { if (!TU.ok || document.hidden || puVivo()) return; TU.n++; const rt = typeof RT != 'undefined' && RT.ok, en = TU.d && TU.d.a;
    if (TU.n % (en ? (rt ? 6 : 1) : (rt ? 12 : 6))) return; tuVer(); }, 5000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) oye(); });
  document.addEventListener('fullscreenchange', () => { if (TU.box) tuPintar(true); });
  if (typeof rtIniciar == 'function') rtIniciar('combate', oye);
}
async function tuVer() {
  if (!TU.ok) return;
  let r; try { r = await sb.rpc('mi_turno'); } catch (e) { return false; }
  if (r.error) { if (r.error.code == 'PGRST202' || /mi_turno|schema cache/i.test(r.error.message || '')) { TU.ok = false; carteles(); } return !TU.ok; }
  TU.d = r.data || { a: false };
  bnPunto('combate.html', TU.d.a && TU.d.yo);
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
  if (!k || k === TU.vis) { if (TU.box) { TU.box.remove(); TU.box = null; } TU.k = k; carteles(); return; }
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
  TU.box.classList.toggle('tumin', !!min);
  if (min) {
    col = tipo == 'c' ? '#e57373' : col;
    h = '<b>' + (tipo == 'yo' ? (d.iv ? '👻 ' + esc(d.iv) : '⚔ Tu turno') : '🐉 ' + esc(d.c.n)) + '</b> <small>R' + d.r + '</small> ' + ics(tipo == 'yo' ? (d.iv ? d.ive : d.e) : d.c.e) + ' ' + pas(false) +
      bt('tuMin(false)', '▢', '') + bt('tuOk()', '✖', '') + err;
    TU.box.style.cssText = 'position:fixed;' + (aca('tablero.html') ? 'bottom:56px' : 'top:6px') + ';left:50%;transform:translateX(-50%);z-index:70;max-width:calc(100% - 16px);white-space:nowrap;overflow:auto;background:#fffdf4;border:2px outset ' + col + ';border-radius:20px;box-shadow:0 2px 10px #000a;padding:2px 8px;font:13px Tahoma,Verdana,sans-serif;color:#000;text-align:center';
    TU.box.innerHTML = h; TU.box.title = tipo == 'yo' ? 'Es tu turno (▢ para ver el detalle)' : ''; carteles(); return;
  }
  const mn = '<button onclick="tuMin(true)" title="Minimizar: deja solo lo importante" style="position:absolute;top:4px;right:4px;padding:0 7px;margin:0">➖</button>';
  if (tipo == 'yo') h = mn + '<div style="font-size:18px;font-weight:bold">' + (d.iv ? '👻 Turno de ' + esc(d.iv) : '⚔ ¡Es tu turno!') + '</div><small>Ronda ' + d.r + '</small>' + (E => E && E.length ? '<div style="margin-top:6px">' + tuEst(E) + '</div>' : '')(d.iv ? d.ive : d.e) +
    '<div style="margin-top:8px">' + (aca('combate.html') ? '' : bt("tuIr('combate.html')", '⚔ Combate')) + (aca('tablero.html') ? '' : bt("tuIr('tablero.html')", '🗺 Tablero')) + pas(true) + bt('tuOk()', 'OK') + '</div>' + err;
  else if (tipo == 'c') { col = '#e57373'; h = mn + '<div style="font-size:16px;font-weight:bold">🐉 Turno de ' + esc(d.c.n) + (d.c.esc ? ' <small>(🙈 escondida)</small>' : '') + '</div><small>Ronda ' + d.r + ' · tiene estados:</small><div style="margin-top:6px">' + tuEst(d.c.e) + '</div>' +
    '<div style="margin-top:8px">' + pas(true) + bt('tuOk()', 'OK') + '</div>' + err; }
  else { col = '#90caf9'; h = '<div style="font-size:15px;font-weight:bold">⏳ Preparate: después de este turno te toca a vos.</div><div style="margin-top:6px">' + bt('tuOk()', 'OK') + '</div>'; }
  TU.box.style.cssText = 'position:fixed;top:14%;left:50%;transform:translateX(-50%);z-index:70;width:min(380px,calc(100% - 32px));max-height:70vh;overflow:auto;background:#fffdf4;border:3px outset ' + col + ';box-shadow:0 4px 20px #000c;padding:10px 12px;font:13px Tahoma,Verdana,sans-serif;color:#000;text-align:center';
  TU.box.innerHTML = h; TU.box.title = ''; carteles();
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

// ===== Aviso 📖 "Nueva entrada de diario" y 🪶 cronista (setup_diario.sql; sin el SQL no hace nada) =====
// diario_pend() dice qué entradas le faltan a mi personaje. El cartel sale una sola vez por entrada y dispositivo
// (localStorage diVisto); mientras falte algo queda la marca en el menú, en Inicio y en la barra de abajo.
const DI = { ok: true, l: [], box: null, n: 0 };
function diIniciar(p) {
  if (p.is_dm || new URLSearchParams(location.search).get('tv') == '1') return;
  const oye = puOye('di', diVer); diVer();
  setInterval(() => { if (!DI.ok || document.hidden || puVivo()) return; DI.n++; if (typeof RT != 'undefined' && RT.ok && DI.n % 5) return; diVer(); }, 60000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) oye(); });
  document.addEventListener('fullscreenchange', () => { if (DI.box) (document.fullscreenElement || document.body).appendChild(DI.box); });
  if (typeof rtIniciar == 'function') rtIniciar('diario', oye);
}
async function diVer() {
  if (!DI.ok) return;
  let r; try { r = await sb.rpc('diario_pend'); } catch (e) { return false; }
  if (r.error) { if (r.error.code == 'PGRST202' || /diario_pend|schema cache/i.test(r.error.message || '')) DI.ok = false; return !DI.ok; }
  DI.l = Array.isArray(r.data) ? r.data : [];
  const hay = DI.l.length > 0, nav = document.querySelector('.nav a[href="diario.html"]'), app = document.querySelector('.app[href="diario.html"]');
  if (nav) nav.textContent = 'Diario' + (hay ? ' 🪶' : '');
  if (app) app.lastChild.textContent = 'Diario' + (hay ? ' 🪶' : '');
  bnPunto('main.html', hay || PIS.n > 0);
  const x = DI.l[0], k = x ? x.id + (x.c ? 'c' : '') : '';
  let v = ''; try { v = localStorage.getItem('diVisto') || ''; } catch (e) {}
  if (!x || k === v || /diario\.html$/.test(location.pathname)) { if (DI.box) { DI.box.remove(); DI.box = null; carteles(); } return; }
  if (DI.box && DI.box.dataset.k === k) return;
  if (DI.box) DI.box.remove();
  const b = DI.box = document.createElement('div'); b.id = 'diBox'; b.dataset.k = k;
  b.style.cssText = 'position:fixed;top:12%;left:50%;transform:translateX(-50%);z-index:72;width:min(380px,calc(100% - 32px));max-height:74vh;overflow:auto;box-sizing:border-box;background:#efe6c8;border:4px double #3a3320;box-shadow:0 4px 24px #000c;padding:14px 12px;font:15px/1.4 Georgia,serif;color:#1a1a1a;text-align:center';
  b.innerHTML = (x.c ? '<div style="background:#2a2110;color:#f6e3a1;border:2px solid #c9a227;padding:10px;margin-bottom:10px">✨ <b style="font-size:18px">¡Los dioses eligieron a ' + esc(x.n) + '!</b> ✨<br>Sos el cronista de esta sesión. Escribí las crónicas del grupo y tendrás su favor.</div>' : '') +
    '<div style="font-size:19px;font-weight:bold">📖 Nueva entrada de diario</div><div style="margin:4px 0 10px">«' + esc(x.t) + '»<br>' + (x.d ? '¿Qué viviste hoy, ' + esc(x.n) + '?' : 'Te falta la crónica del grupo.') + '</div>' +
    (x.d ? '<button data-e="d" style="width:100%;font-weight:bold">✍ Escribir mi diario</button>' : '') + (x.c ? '<button data-e="c" style="width:100%;font-weight:bold">🪶 Escribir las crónicas</button>' : '') + '<button data-e="" style="width:100%">Más tarde</button>';
  b.addEventListener('pointerdown', e => e.stopPropagation());   // en el Tablero el mapa se roba los toques
  b.onclick = e => { const t = e.target.closest('button'); if (!t) return; try { localStorage.setItem('diVisto', k); } catch (z) {} b.remove(); DI.box = null; carteles(); if (t.dataset.e) location.href = 'diario.html?e=' + t.dataset.e + '&id=' + x.id; };
  b.style.display = 'none'; b._vib = x.c ? [120, 60, 120, 60, 240] : [120, 60, 120];
  (document.fullscreenElement || document.body).appendChild(b); carteles();
}

// ===== Cartel 📜: encontraste una pista (setup_pistas.sql; sin el SQL no hace nada) =====
// Pide pistas_pend() al abrir, cada 20 s (60 s con Realtime) y con el ping 'pistas'. La hoja se lee encima de la página (pistas.js se baja recién ahí).
// Mientras quede alguna sin leer: 📩 en el menú y en Inicio, y el punto rojo de la barra de abajo.
const PIS = { ok: true, n: 0, l: [], k: '', t: 0, box: null };
function pisIniciar(p) {
  if (p.is_dm || new URLSearchParams(location.search).get('tv') == '1') return;
  const oye = puOye('pi', pisVer); pisVer(); setInterval(() => { if (!PIS.ok || document.hidden || puVivo() || ++PIS.t % (typeof RT != 'undefined' && RT.ok ? 3 : 1)) return; pisVer(); }, 20000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) oye(); });
  document.addEventListener('fullscreenchange', () => { if (PIS.box) (document.fullscreenElement || document.body).appendChild(PIS.box); });
  if (typeof rtIniciar == 'function') rtIniciar('pistas', oye);
}
async function pisVer() {
  if (!PIS.ok) return;
  let r; try { r = await sb.rpc('pistas_pend'); } catch (e) { return false; }
  if (r.error) { if (r.error.code == 'PGRST202' || /pistas_pend|schema cache/i.test(r.error.message || '')) PIS.ok = false; return !PIS.ok; }
  const d = r.data || {}; PIS.n = d.n || 0; PIS.l = Array.isArray(d.l) ? d.l : [];
  const t = 'Pistas' + (PIS.n ? ' 📩' : ''), nav = document.querySelector('.nav a[href="pistas.html"]'), app = document.querySelector('.app[href="pistas.html"]');
  if (nav && nav.textContent != t) nav.textContent = t; if (app) app.lastChild.textContent = t;
  bnPunto('main.html', PIS.n > 0 || DI.l.length > 0);
  const k = PIS.l.map(x => x.id).join(), aca = /pistas\.html$/.test(location.pathname);
  if (k === PIS.k && !!PIS.box === (!!k && !aca)) return;
  const nuevo = k && k !== PIS.k; PIS.k = k; if (PIS.box) { PIS.box.remove(); PIS.box = null; carteles(); }
  if (!k) return;
  if (aca) { sb.rpc('pistas_visto', { p_ids: PIS.l.map(x => x.id) }).then(() => {}, () => {}); return; }
  const b = PIS.box = document.createElement('div'), x = PIS.l[0], otras = PIS.l.length - 1; b.id = 'piBox'; b.setAttribute('role', 'alertdialog'); b.setAttribute('aria-label', 'Encontraste algo');
  b.style.cssText = 'position:fixed;top:14%;left:50%;transform:translateX(-50%);z-index:74;width:min(350px,calc(100% - 28px));box-sizing:border-box;background:radial-gradient(#f8ecc9,#e3c98f);border:3px solid #5b421a;box-shadow:0 4px 24px #000c;padding:14px 12px;font:16px/1.4 Georgia,serif;color:#2b1c08;text-align:center';
  b.innerHTML = '<div style="font-size:34px;line-height:1">' + ({ mapa: '🗺', imagen: '🖼', nota: '📝' }[x.k] || '📜') + '</div><b>' + (x.r ? '🔓 ¡Descifraron algo!' : x.de == 'el DM' ? 'Encontraste algo' : esc(x.de) + ' te muestra algo') + '</b><div style="font-size:19px;margin:4px 0 10px;overflow-wrap:anywhere">' + esc(x.t) + '</div>' + (otras ? '<small>y ' + (otras > 1 ? otras + ' más' : 'otra más') + ' en 📜 Pistas</small>' : '') +
    '<div style="display:flex;gap:6px;margin-top:6px"><button data-l="1" style="flex:1;font-weight:bold;padding:10px">Leer</button><button style="flex:1;padding:10px">Después</button></div>';
  ['pointerdown', 'wheel', 'touchstart', 'dblclick', 'contextmenu'].forEach(v => b.addEventListener(v, e => e.stopPropagation(), { passive: true }));   // en el Tablero el toque no llega al mapa
  b.onclick = async e => {
    const c = e.target.closest('button'); if (!c) return; const ids = c.dataset.l ? [x.id] : PIS.l.map(y => y.id); b.remove(); PIS.box = null; carteles();
    try { await sb.rpc('pistas_visto', { p_ids: ids }); } catch (z) {}
    if (c.dataset.l) pisLeer(x.id); else pisVer();
  };
  b.style.display = 'none'; if (nuevo) b._vib = [90, 60, 160];
  (document.fullscreenElement || document.body).appendChild(b); carteles();
}
async function pisLeer(id) {
  try { if (!window.PISTAS) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'pistas.js?v=5'; s.onload = ok; s.onerror = no; document.head.appendChild(s); }); PISTAS.leer(id); }
  catch (e) { location.href = 'pistas.html?id=' + id; }
}

// ===== App instalable (PWA): manifest.json + sw.js. Todo queda adentro de esta función: no agrega nombres globales =====
(() => {
  const TV = new URLSearchParams(location.search).get('tv') == '1';
  try { if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {}); } catch (e) {}

  // Botón de instalar: aparece en <div id="instBox"> (Inicio) solo si se puede instalar y todavía no se abrió como app
  let ped = null;
  const enApp = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
  function instalar() {
    const b = document.getElementById('instBox'); if (!b) return;
    const ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1), ff = /Android/.test(ua) && /Firefox/.test(ua);
    b.innerHTML = enApp() ? '' : ped ? '<button style="font-weight:bold;width:100%">📲 Instalar Valdoria</button>' :
      ios || ff ? '<details><summary style="cursor:pointer;font-weight:bold;padding:6px 0">📲 Instalar Valdoria</summary><ol style="margin:4px 0;padding-left:20px">' +
        (ios ? '<li>Tocá <b>Compartir</b> (el cuadrado con la flecha hacia arriba).</li><li>Elegí <b>Agregar a inicio</b>.</li><li>Tocá <b>Agregar</b>. Al abrirla, puede pedirte la clave una vez más.</li>'
          : '<li>Abrí el menú <b>⋮</b> del navegador.</li><li>Elegí <b>Instalar</b> o <b>Agregar a pantalla de inicio</b>.</li>') + '</ol></details>' : '';
    const bt = b.querySelector('button');
    if (bt) bt.onclick = async () => { const p = ped; ped = null; try { p.prompt(); await p.userChoice; } catch (e) {} instalar(); };
  }
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); ped = e; instalar(); });
  addEventListener('appinstalled', () => { ped = null; const b = document.getElementById('instBox'); if (b) b.innerHTML = '<b>✅ ¡Listo! Ya tenés el ícono de Valdoria.</b>'; });
  document.addEventListener('DOMContentLoaded', instalar);

  // Aviso de versión nueva: compara esta página con la publicada (al volver a la pestaña y cada 10 min). Nunca recarga sola.
  if (TV) return;
  const url = location.href.split('#')[0];
  let base = null, visto = 0, ult = Date.now(), caja = null, yendo = false;
  const leer = async cache => { const r = await fetch(url, { cache }); if (!r.ok) throw 0; return { f: Date.parse(r.headers.get('last-modified')) || 0, t: await r.text() }; };
  async function revisar() {
    if (document.hidden || yendo || Date.now() - ult < 120000) return;
    yendo = true; ult = Date.now();
    try {
      if (!base) base = await leer('force-cache');
      const n = await leer('no-cache');
      if (n.t !== base.t && n.f > base.f && n.f > visto) avisar(n.f);
    } catch (e) {}
    yendo = false;
  }
  function avisar(f) {
    if (caja) caja.remove();
    caja = document.createElement('div'); caja.id = 'verBox';
    caja.style.cssText = 'position:fixed;bottom:64px;left:50%;transform:translateX(-50%);z-index:75;width:max-content;max-width:calc(100% - 24px);box-sizing:border-box;background:#fffdf4;border:3px outset #ffd54a;box-shadow:0 4px 16px #000a;padding:8px 10px;font:13px Tahoma,Verdana,sans-serif;color:#000;text-align:center';
    caja.innerHTML = '✨ <b>Hay una versión nueva de esta página.</b><div style="margin-top:4px"><button>🔄 Actualizar</button> <button>Después</button></div>';
    const [a, b] = caja.querySelectorAll('button');
    a.onclick = () => location.reload();
    b.onclick = () => { visto = f; caja.remove(); caja = null; };
    caja.addEventListener('pointerdown', e => e.stopPropagation());   // en el Tablero el mapa se roba los toques
    (document.fullscreenElement || document.body).appendChild(caja);
  }
  document.addEventListener('fullscreenchange', () => { if (caja) (document.fullscreenElement || document.body).appendChild(caja); });
  setTimeout(async () => { try { if (!base) base = await leer('force-cache'); } catch (e) {} }, 4000);
  document.addEventListener('visibilitychange', revisar);
  setInterval(revisar, 600000);
})();

// ===== Barra de abajo en el celular (hasta 760 px de ancho; la dibuja cabecera) =====
// Su alto queda en la variable CSS --bn: todo lo que va pegado abajo se corre con calc(… + var(--bn)).
// En el Tablero se pliega con ▾ (se recuerda en localStorage bnMin). Se esconde mientras se escribe.
function bnIniciar(p) {
  if (document.getElementById('bnav') || new URLSearchParams(location.search).get('tv') == '1') return;
  const pag = location.pathname.split('/').pop() || 'main.html', tab = pag == 'tablero.html';
  const L = p.is_dm ? [['main.html', 'inicio', 'Inicio'], ['dm.html', 'panel', 'Panel'], ['dm-escenarios.html', 'sesiones', 'Sesiones'], ['combate.html', 'combate', 'Combate'], ['tablero.html', 'tablero', 'Tablero']]
    : [['main.html', 'inicio', 'Inicio'], ['ficha.html', 'ficha', 'Ficha'], ['equipo.html', 'equipo', 'Equipo'], ['combate.html', 'combate', 'Combate'], ['tablero.html', 'tablero', 'Tablero']].concat(p.master ? [['dm.html', 'panel', 'Panel']] : []);
  const s = document.createElement('style'), B = 'calc(', V = ' + var(--bn))!important}', pie = navigator.standalone === true ? 16 : 0;   // iPhone como app: lugar para la rayita de abajo
  s.textContent = ':root{--bn:0px}#bnav,#bnAb{display:none}@media(max-width:760px){' +
    'body.conbn{--bn:' + (52 + pie) + 'px}body.conbn.bnmin,body.conbn.bntx{--bn:0px}' +
    'body.conbn{padding-bottom:calc(8px + var(--bn))}body.conbn.tzon{padding-bottom:calc(56px + var(--bn))}' +
    'body.conbn #bnav{display:flex;position:fixed;left:0;right:0;bottom:0;height:' + (52 + pie) + 'px;padding-bottom:' + pie + 'px;box-sizing:border-box;z-index:45;background:linear-gradient(#3a6fd8,#12327f);border-top:2px solid #c9a227;box-shadow:0 -2px 8px #0006;user-select:none;-webkit-user-select:none}' +
    'body.conbn.bnmin #bnav,body.conbn.bntx #bnav{display:none}body.conbn.bnmin:not(.bntx) #bnAb{display:block}' +
    '#bnav a{flex:1 1 0;min-width:0;position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;color:#fff;text-decoration:none;font:11px Tahoma,Verdana,sans-serif;-webkit-tap-highlight-color:transparent}' +
    '#bnav a img{display:block;border-radius:5px;box-shadow:0 0 0 1px #8fb4f0}#bnav a.on img{box-shadow:0 0 0 1px #ffd54a}#bnav a.on{background:#0a1f57;color:#ffd54a;font-weight:bold;box-shadow:inset 0 3px 0 #ffd54a}#bnav a:active{background:#0a1f57}' +
    '#bnav a.pt::after{content:"";position:absolute;top:2px;left:calc(50% + 9px);width:10px;height:10px;border-radius:50%;background:#ff3b30;border:2px solid #fff;box-sizing:border-box}' +
    '#bnCe{flex:0 0 34px;margin:0;padding:0;border:0;border-left:1px solid #ffffff40;background:none;color:#fff;font-size:18px}' +
    '#bnAb{position:fixed;right:6px;bottom:' + pie + 'px;z-index:45;margin:0;padding:3px 14px;border:2px solid #c9a227;border-bottom:0;border-radius:8px 8px 0 0;background:#12327f;color:#fff;font-size:15px}' +
    // lo que ya iba pegado abajo en cada página
    '.tzbar{bottom:var(--bn)!important}.tzres,.tzhi{bottom:' + B + '54px' + V + '#concOv,#agOv{bottom:' + B + '8px' + V + '#rtBadge{bottom:' + B + '4px' + V + '#verBox{bottom:' + B + '64px' + V +
    'body>#dmToast{bottom:' + B + '44px' + V + 'body>#telPill{bottom:' + B + '34px' + V + (tab ? 'body>#tuBox.tumin{bottom:' + B + '56px' + V : '') +
    '#vista:not(:fullscreen):not(.fsx) #sdrw{bottom:' + B + '6px' + V + '#vista:not(:fullscreen):not(.fsx) #sMsg{bottom:' + B + '54vh + 12px' + V + '}';
  document.head.appendChild(s);
  const n = document.createElement('nav'); n.id = 'bnav'; n.setAttribute('aria-label', 'Secciones');
  n.innerHTML = L.map(x => '<a href="' + x[0] + '"' + (x[0] == pag ? ' class="on" aria-current="page"' : '') + '><img src="img/ico-' + x[1] + '.svg" alt="" width="28" height="28" draggable="false">' + x[2] + '</a>').join('') + (tab ? '<button id="bnCe" title="Plegar la barra" aria-label="Plegar la barra">▾</button>' : '');
  document.body.appendChild(n); document.body.classList.add('conbn');
  if (tab) {
    const ab = document.createElement('button'); ab.id = 'bnAb'; ab.textContent = '▴'; ab.title = 'Mostrar la barra'; ab.setAttribute('aria-label', 'Mostrar la barra'); document.body.appendChild(ab);
    const pon = m => { document.body.classList.toggle('bnmin', m); try { localStorage.setItem('bnMin', m ? '1' : '0'); } catch (e) {} };
    try { if (localStorage.getItem('bnMin') == '1') document.body.classList.add('bnmin'); } catch (e) {}
    document.getElementById('bnCe').onclick = () => pon(true); ab.onclick = () => pon(false);
  }
  const esTx = e => e && e.matches && e.matches('textarea,[contenteditable=true],input:not([type=checkbox]):not([type=radio]):not([type=button]):not([type=file]):not([type=range]):not([type=color])');
  document.addEventListener('focusin', e => document.body.classList.toggle('bntx', !!esTx(e.target)));
  document.addEventListener('focusout', () => setTimeout(() => { if (!esTx(document.activeElement)) document.body.classList.remove('bntx'); }, 150));
}
// puntito rojo en un botón de la barra (🎁 en Equipo, tu turno en Combate)
function bnPunto(href, on) { const a = document.querySelector('#bnav a[href="' + href + '"]'); if (a) a.classList.toggle('pt', !!on); }

// ===== Pantalla siempre encendida en Combate y Tablero (el modo TV tiene la suya) =====
// Se suelta tras 30 minutos sin tocar nada (para no gastar batería si quedó olvidada) y vuelve al tocar.
(() => {
  if (!navigator.wakeLock || !/(combate|tablero)\.html$/.test(location.pathname) || new URLSearchParams(location.search).get('tv') == '1') return;
  let w = null, pidiendo = false, ult = Date.now();
  async function pedir() {
    if (w || pidiendo || document.hidden) return;
    pidiendo = true;
    try { const x = await navigator.wakeLock.request('screen'); w = x; x.addEventListener('release', () => { if (w === x) w = null; }); } catch (e) {}
    pidiendo = false;
  }
  const toque = () => { ult = Date.now(); pedir(); };
  document.addEventListener('pointerdown', toque, true); document.addEventListener('keydown', toque, true);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) toque(); });
  setInterval(() => { if (w && Date.now() - ult > 1800000) w.release().catch(() => {}); }, 60000);
  pedir();
})();
// ===== Cartel 🎲: el DM te pide una tirada (setup_pedidos.sql; sin el SQL no hace nada) =====
// Sale en cualquier página. Pide pedido_mio() cada 8 s (24 s con Realtime) y con el ping 'pedido'. Tira el servidor; nunca llega la dificultad.
const PDJ = { ok: true, d: null, r: null, modo: 'n', id: 0, n: 0, err: '', hace: false, box: null, tm: 0 };
function pdIniciar(p) {
  if (p.is_dm || new URLSearchParams(location.search).get('tv') == '1') return;
  const oye = puOye('pe', pdVer); pdVer(); setInterval(() => { if (!PDJ.ok || document.hidden || puVivo() || ++PDJ.n % (typeof RT != 'undefined' && RT.ok ? 3 : 1)) return; pdVer(); }, 8000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) oye(); });
  document.addEventListener('fullscreenchange', () => { if (PDJ.box) pdPintar(); });
  if (typeof rtIniciar == 'function') rtIniciar('pedido', oye);
}
async function pdVer() {
  if (!PDJ.ok) return; if (PDJ.hace) return false;
  let r; try { r = await sb.rpc('pedido_mio'); } catch (e) { return false; }
  if (PDJ.hace) return false;
  if (r.error) { if (r.error.code == 'PGRST202' || /pedido_mio|schema cache/i.test(r.error.message || '')) PDJ.ok = false; return !PDJ.ok; }
  const d = r.data || null;
  if (d && d.id != PDJ.id) { PDJ.id = d.id; PDJ.modo = d.modo || 'n'; PDJ.man = false; PDJ.dado = ''; PDJ.r = null; PDJ.err = ''; try { if (navigator.vibrate) navigator.vibrate([150, 80, 150]); } catch (e) {} }
  const k = JSON.stringify(d); if (k === PDJ.k && PDJ.box) return; PDJ.k = k; PDJ.d = d; PDJ.bo = ''; pdPintar();
  if (d && d.mano && MD.sb) mdBono('pedido_tirar', { p_id: -1 }).then(l => { if (PDJ.d !== d) return; PDJ.bo = mdBonoTxt(l); const i = document.getElementById('pdMano'), f = i && document.activeElement == i; pdPintar(); if (f) document.getElementById('pdMano').focus(); }).catch(() => {});
}
function pdPintar() {
  const d = PDJ.d, r = PDJ.r, padre = document.fullscreenElement || document.body;
  if (!d && !r) { if (PDJ.box) { PDJ.box.remove(); PDJ.box = null; carteles(); } return; }
  if (!PDJ.box) {
    PDJ.box = document.createElement('div'); PDJ.box.id = 'pdBox'; PDJ.box.setAttribute('role', 'alertdialog'); PDJ.box.setAttribute('aria-label', 'El DM te pide una tirada');
    PDJ.box.style.cssText = 'position:fixed;left:50%;top:16%;transform:translateX(-50%);width:min(340px,calc(100vw - 20px));box-sizing:border-box;z-index:85;background:#fff3cd;color:#3d2e00;border:3px solid #c9a227;box-shadow:0 4px 20px #000b;padding:10px 12px;text-align:center;font:15px Tahoma,Verdana,sans-serif';
    ['pointerdown', 'wheel', 'touchstart', 'dblclick', 'contextmenu'].forEach(v => PDJ.box.addEventListener(v, e => e.stopPropagation(), { passive: true }));   // en el Tablero el toque no llega al mapa
  }
  if (PDJ.box.parentNode !== padre) { padre.appendChild(PDJ.box); carteles(); }
  const sg = n => n < 0 ? '− ' + -n : '+ ' + n, err = PDJ.err ? '<div style="color:#b00">⚠ ' + esc(PDJ.err) + '</div>' : '';
  if (r) {
    const g = (r.d || [])[0] || {}, v = g.v || [], n = v[v.length > 1 ? (g.e | 0) : 0];
    PDJ.box.innerHTML = '<div>' + esc(g.l || '') + '</div><div style="font-size:44px;font-weight:bold;line-height:1.1">' + r.t + '</div><small>🎲 ' + v.join(' / ') + (g.k == 'v' ? ' ⬆' : g.k == 'd' ? ' ⬇' : '') + ' ' + sg(g.m || 0) + (g.x ? ' − ' + -g.x + ' agot.' : '') + (g.b ? ' ' + esc(g.b) : '') + (n == 20 ? ' · ✨ 20 natural' : n == 1 ? ' · 💀 1 natural' : '') + '</small>' + (r.psi ? '<div><button onclick="const i=PDJ.r.ped,t=PDJ.r.t;pdOk();psiTirar(i,t)" style="font-size:14px">🔮 ¿Fallaste? Sumá tu dado psiónico</button></div>' : '') + '<div><button onclick="pdOk()">OK</button></div>';
    return;
  }
  if (d.sw) {   // ⚡ Alerta (setup_alerta.sql): ya tiraron todos y puede cambiar su iniciativa con un compañero
    const bo = (c, t, x) => '<button onclick="pdCambia(' + c + ')"' + (PDJ.hace ? ' disabled' : '') + ' style="display:block;width:100%;font-size:16px;padding:9px;' + (x || '') + '">' + t + '</button>';
    PDJ.box.innerHTML = '<b style="font-size:17px">⚡ Alerta: ¿cambiás tu iniciativa?</b>' + err + '<div style="margin:6px 0">La tuya es <b>' + d.mi + '</b>. Podés cambiarla con un compañero que esté de acuerdo:</div>' +
      (d.l || []).map(x => bo(x.c, '<b>' + esc(x.n) + '</b> · ' + x.i)).join('') + bo('null', 'Me quedo con mi ' + d.mi, 'margin-top:10px;font-size:14px');
    return;
  }
  PDJ.box.innerHTML = '<b style="font-size:17px">' + (d.ini ? '⚔ ¡Combate! Tirá tu iniciativa' : '🎲 El DM te pide una tirada') + '</b>' + err + '<div style="display:flex;gap:4px;margin:8px 0">' + [['n', 'Normal'], ['v', '⬆ Ventaja'], ['d', '⬇ Desv.']].map(x => '<button aria-pressed="' + (PDJ.modo == x[0]) + '" onclick="PDJ.man=true;PDJ.modo=\'' + x[0] + '\';pdPintar()" style="flex:1;padding:6px 2px;font-size:13px;' + (PDJ.modo == x[0] ? 'background:#ffe08a;font-weight:bold' : '') + '">' + x[1] + '</button>').join('') + '</div>' + suBtn() +
    (d.ops.length > 1 ? '<small>Elegí una:</small>' : '') + d.ops.map((o, i) => '<button onclick="pdTirar(' + i + ')"' + (PDJ.hace ? ' disabled' : '') + ' style="display:block;width:100%;font-size:17px;padding:10px"><b>' + esc(o.n) + '</b> ' + sg(o.b) + '</button>').join('') +
    // 🎲 el que prefiere tirar su dado en la mesa (setup_iniciativa2.sql: llega d.mano)
    (d.mano ? '<div style="margin-top:10px;padding-top:8px;border-top:1px dotted #8a6a2a"><label for="pdMano"><b>¿Tiraste tu propio dado?</b></label><div style="display:flex;gap:6px;justify-content:center;align-items:center;margin:4px 0"><input id="pdMano" type="number" inputmode="numeric" min="1" max="20" placeholder="d20" value="' + esc(PDJ.dado || '') + '" oninput="PDJ.dado=this.value" onkeydown="if(event.key==\'Enter\')pdMano()" style="width:84px;margin:0;font-size:20px;text-align:center"><button onclick="pdMano()"' + (PDJ.hace ? ' disabled' : '') + ' style="margin:0;padding:9px 14px">✔ Usar mi dado</button></div><small>Poné solo lo que salió en el d20: ' + (PDJ.bo ? '' : 'la web le suma tu bono (' + sg(d.ops[0].b) + ').') + (PDJ.modo == 'v' ? ' Con ventaja, el más alto de los dos.' : PDJ.modo == 'd' ? ' Con desventaja, el más bajo de los dos.' : '') + '</small>' + (PDJ.bo ? '<div class="bo" style="margin-top:4px">' + PDJ.bo + '</div>' : '') + '</div>' : MD.sb ? '<button onclick="mdPoner(' + !MD.on + ')" style="margin:10px 0 0;font-size:13px">' + (MD.on ? '✔ Tirás tus dados · que tire la web' : '🎲 Prefiero tirar mis dados') + '</button>' : '');
}
function pdMano() {
  const n = Number(PDJ.dado); if (!Number.isInteger(n) || n < 1 || n > 20) { PDJ.err = 'Poné un número de 1 a 20: lo que salió en el d20.'; pdPintar(); return; }
  pdTirar(0, n);
}
async function pdTirar(i, dado) {
  if (PDJ.hace || !PDJ.d) return; PDJ.hace = true; PDJ.err = ''; pdPintar();
  let r; try { r = dado ? await sb.rpc('ini_tirar', { p_d: dado }) : await sb.rpc('pedido_tirar',{ p_id: PDJ.d.id, p_op: i, p_modo: PDJ.man && PDJ.modo == 'n' ? 'N' : PDJ.modo }); } catch (e) { r = { error: e }; }
  PDJ.hace = false;
  if (r.error) { PDJ.err = r.error.message || String(r.error); pdPintar(); setTimeout(() => { PDJ.k = ''; pdVer(); }, 1500); return; }
  PDJ.r = r.data; if (PDJ.r && PDJ.d) PDJ.r.ped = PDJ.d.id; PDJ.d = null; PDJ.k = 'null'; pdPintar(); try { if (navigator.vibrate) navigator.vibrate(60); } catch (e) {}
  try { if (typeof rtPing == 'function') { rtPing('pedido'); rtPing('dados'); rtPing('combate'); if (r.data.emp !== undefined) rtPing('tablero'); } } catch (e) {}
  if (r.data.emp) pdEmpezo();
  clearTimeout(PDJ.tm); PDJ.tm = setTimeout(pdOk, r.data.psi ? 30000 : 12000);
}
async function pdCambia(c) {
  if (PDJ.hace || !PDJ.d) return; PDJ.hace = true; PDJ.err = ''; pdPintar();
  let r; try { r = await sb.rpc('ini_cambiar', { p_c: c }); } catch (e) { r = { error: e }; }
  PDJ.hace = false;
  if (r.error) { PDJ.err = r.error.message || String(r.error); pdPintar(); setTimeout(() => { PDJ.k = ''; pdVer(); }, 1500); return; }
  PDJ.d = null; PDJ.k = 'null'; pdPintar();
  try { if (typeof rtPing == 'function') ['pedido', 'dados', 'combate', 'tablero'].forEach(x => rtPing(x)); } catch (e) {}
  if (r.data.emp) pdEmpezo();
}
// empezó el combate con lo que hice yo: el aviso en vivo les llega a los demás, no a esta pantalla (tardaba hasta 8 segundos en enterarse)
function pdEmpezo() { document.dispatchEvent(new Event('valdoria-turno')); if (puVivo()) puYa(); if (typeof tuVer == 'function') setTimeout(tuVer, 300); }
function pdOk() { clearTimeout(PDJ.tm); PDJ.r = null; pdPintar(); }

// ===== 🛡 Te pegaron: reaccionar a un golpe (setup_picaro.sql) =====
// Al jugador, en cualquier página, si su ficha tiene con qué: Esquiva asombrosa, Duelista defensivo, Desviar ataques (y devolver el golpe), Caída lenta,
// Aguante de la piedra o Reprensión infernal (setup_reacciones.sql). El daño ya está descontado: reaccionar devuelve lo que corresponda.
const GPJ = { ok: true, l: [], r: null, box: null, hace: false, n: 0, k: '', id: 0, fin: 0, tm: 0, err: '', pre: '' };
function gpIniciar(p) {
  if (p.is_dm || p.dirige || new URLSearchParams(location.search).get('tv') == '1') return;
  const oye = puOye('gp', gpVer); gpVer(); setInterval(() => { if (!GPJ.ok || document.hidden || puVivo() || ++GPJ.n % 2) return; gpVer(); }, 4000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) oye(); });
  document.addEventListener('fullscreenchange', () => { if (GPJ.box) gpPintar(); });
  if (typeof rtIniciar == 'function') rtIniciar('golpe', oye);
}
async function gpVer() {
  if (!GPJ.ok) return; if (GPJ.hace) return false;
  let r; try { r = await sb.rpc('golpes_mios'); } catch (e) { return false; }
  if (GPJ.hace) return false;
  if (r.error) { if (r.error.code == 'PGRST202' || /golpes_mios|schema cache/i.test(r.error.message || '')) GPJ.ok = false; return !GPJ.ok; }
  GPJ.l = (Array.isArray(r.data) ? r.data : []).map(x => Object.assign(x, { h: Date.now() + x.s * 1000 }));
  const u = Math.max(0, ...GPJ.l.map(x => +x.id)); if (u > GPJ.id) { GPJ.id = u; GPJ.r = null; GPJ.pre = ''; GPJ.err = ''; try { if (navigator.vibrate) navigator.vibrate([200, 80, 200]); } catch (e) {} }
  gpPintar();
}
function gpPintar() {
  clearTimeout(GPJ.tm); GPJ.l = GPJ.l.filter(x => x.h > Date.now()); const x = GPJ.l[GPJ.l.length - 1], r = GPJ.r, padre = document.fullscreenElement || document.body;
  if (!x && !r) { if (GPJ.box) { GPJ.box.remove(); GPJ.box = null; carteles(); } return; }
  if (!GPJ.box) {
    GPJ.box = document.createElement('div'); GPJ.box.id = 'gpBox'; GPJ.box.setAttribute('role', 'alertdialog'); GPJ.box.setAttribute('aria-label', 'Te pegaron: podés reaccionar');
    GPJ.box.style.cssText = 'position:fixed;left:50%;top:64px;transform:translateX(-50%);width:min(340px,calc(100vw - 20px));box-sizing:border-box;z-index:86;background:#ffe3df;color:#4a0d06;border:3px solid #b3261e;box-shadow:0 4px 20px #000b;padding:10px 12px;text-align:center;font:15px Tahoma,Verdana,sans-serif';
    ['pointerdown', 'wheel', 'touchstart', 'dblclick', 'contextmenu'].forEach(v => GPJ.box.addEventListener(v, e => e.stopPropagation(), { passive: true }));
  }
  if (GPJ.box.parentNode !== padre) { padre.appendChild(GPJ.box); carteles(); }
  if (r) { GPJ.box.innerHTML = '<b>' + esc(r) + '</b><div><button onclick="GPJ.r=null;gpPintar()">OK</button></div>'; GPJ.tm = setTimeout(() => { GPJ.r = null; gpPintar(); }, 9000); return; }
  if (x.dv) {   // 🔁 desvió el golpe entero
    const z = x.dv, no = GPJ.hace ? ' disabled' : ''; GPJ.box.setAttribute('aria-label', 'Devolver el golpe');
    GPJ.box.innerHTML = (GPJ.pre ? '<div>' + esc(GPJ.pre) + '</div>' : '') + '<b style="font-size:17px">🔁 ¿Le devolvés el golpe a alguien?</b><div><small>Gasta 1 punto de concentración. Salva Destreza CD ' + z.cd + ' o recibe 2d' + z.md + (+z.m ? ' ' + mdSg(+z.m) : '') + '.</small></div>' + (GPJ.err ? '<div style="color:#b00">⚠ ' + esc(GPJ.err) + '</div>' : '') +
      ((z.l || []).slice(0, 8).map(o => '<button data-gd="' + esc(o.id) + '" onclick="gpDevolver(' + x.id + ',this.dataset.gd)"' + no + ' style="display:block;width:100%;font-size:16px;padding:9px;margin:6px 0 0"><b>A ' + esc(o.n) + '</b></button>').join('') || '<div>No ves a nadie a ' + (z.c ? '5' : '60') + ' pies o menos.</div>') +
      '<button data-gp="nodv" onclick="gpDevolver(' + x.id + ',null)"' + no + ' style="margin-top:8px">No devolverlo</button>';
    GPJ.tm = setTimeout(gpPintar, Math.max(300, x.h - Date.now())); return;
  }
  GPJ.box.setAttribute('aria-label', 'Te pegaron: podés reaccionar');
  const sg = n => (+n ? ' ' + (n < 0 ? '−' : '+') + ' ' + Math.abs(n) : ''), tit = x.or == 'k' ? '🪂 La caída te hizo ' + x.dn + ' de daño' : x.or == 't' ? '🪤 La trampa te hizo ' + x.dn + ' de daño' : x.or == 'c' ? '✨ ' + esc(x.ar || 'Un conjuro') + (x.na ? ' de ' + esc(x.na) : '') + ': ' + x.dn + ' de daño' : x.or == 'x' ? '💔 Recibiste ' + x.dn + ' de daño' : '🛡 ' + esc(x.na || 'Alguien que no ves') + ' te pegó' + (x.ar ? ' con ' + esc(x.ar) : '') + ': ' + x.dn + ' de daño';
  const dis = GPJ.hace ? ' disabled' : '', b = (k, t, s) => '<button data-gp="' + k + '" onclick="gpUsar(' + x.id + ',\'' + k + '\')"' + dis + ' style="display:block;width:100%;font-size:16px;padding:9px;margin:6px 0 0"><b>' + t + '</b><br><small>' + s + '</small></button>';
  GPJ.box.innerHTML = (GPJ.pre ? '<div>' + esc(GPJ.pre) + '</div>' : '') + '<b style="font-size:17px">' + tit + '</b>' + (x.cae ? '<div>💀 Te dejó en 0 PG, pero todavía podés reaccionar.</div>' : '') + (GPJ.err ? '<div style="color:#b00">⚠ ' + esc(GPJ.err) + '</div>' : '') +
    (x.esq != null ? b('esq', 'Esquiva asombrosa', 'El daño baja de ' + x.dn + ' a ' + x.esq) : '') +
    (x.due ? b('due', 'Duelista defensivo +' + x.due + ' CA', x.fa ? 'Ese golpe falla, y te cubre cuerpo a cuerpo hasta tu próximo turno' : 'No alcanza para frenar este golpe, pero te cubre cuerpo a cuerpo hasta tu próximo turno') : '') +
    (x.des != null ? b('des', 'Desviar ataques', 'Baja 1d10' + sg(x.des) + '. Si lo dejás en 0, podés devolverlo') : '') +
    (x.cai ? b('cai', 'Caída lenta', 'El daño baja de ' + x.dn + ' a ' + Math.max(0, x.dn - x.cai)) : '') +
    (x.agu != null ? b('agu', 'Aguante de la piedra', 'Baja 1d12' + sg(x.agu) + ' · te ' + (x.aq == 1 ? 'queda 1 uso' : 'quedan ' + x.aq + ' usos')) : '') +
    (x.rep && x.q ? '<button data-gp="rep" onclick="gpRep(' + x.id + ')"' + dis + ' style="display:block;width:100%;font-size:16px;padding:9px;margin:6px 0 0"><b>🔥 Reprensión infernal</b><br><small>Abre el conjuro contra ' + esc(x.na || 'quien te lastimó') + '</small></button>' : '') +
    (x.su ? b('sue', '🍀 Que tire con desventaja', 'Gasta un punto de suerte (te ' + (x.su == 1 ? 'queda 1' : 'quedan ' + x.su) + ')' + (x.nr ? '' : ' y no tu Reacción')) : '') +
    '<button data-gp="no" onclick="gpUsar(' + x.id + ',\'no\')"' + dis + ' style="margin-top:8px">Dejarlo pasar</button><div><small>' + (['esq', 'due', 'des', 'cai', 'agu', 'rep'].some(k => x[k] != null) ? (x.su ? 'Lo demás gasta' : 'Gasta') + ' tu Reacción. ' : '') + 'Tenés un minuto.</small></div>';
  GPJ.tm = setTimeout(gpPintar, Math.max(300, x.h - Date.now()));
}
async function gpUsar(id, k) {
  if (GPJ.hace) return; const x = GPJ.l.find(z => z.id == id) || {}; GPJ.hace = true; GPJ.err = ''; gpPintar(); let r;
  try { r = await sb.rpc('golpe_reaccion', { p_id: id, p_k: k }); } catch (e) { r = { error: e }; } GPJ.hace = false;
  if (r.error) { GPJ.err = r.error.message || String(r.error); gpPintar(); return; }
  const d = r.data || {}; GPJ.pre = ''; if (k == 'sue' && d.su != null) { SU.n = d.su; suPinta(); } GPJ.l = k == 'no' ? GPJ.l.filter(z => z.id != id) : [];
  const baja = ' = ' + Math.max(0, d.di + d.m) + '. Daño: ' + d.dn + ' → ' + d.v + '.', dado = d.di + (d.m ? ' ' + (d.m < 0 ? '−' : '+') + ' ' + Math.abs(d.m) : '');
  if (k != 'no' && d.v != null) GPJ.r = (k == 'sue' ? '🍀 Con desventaja sacó ' + d.nu + (d.fa ? ': ¡el golpe de ' + (x.na || 'quien te atacó') + ' falla!' : ' (total ' + d.t + '): igual te pega' + (d.v < d.dn ? ', pero ya no es crítico: ' + d.dn + ' → ' + d.v + ' de daño.' : '.')) : k == 'esq' ? '🛡 Esquiva asombrosa: ' + d.dn + ' → ' + d.v + ' de daño.' : k == 'des' ? '🛡 Desviar ataques: ' + dado + baja : k == 'agu' ? '🪨 Aguante de la piedra: ' + dado + baja + ' Te ' + (d.aq == 1 ? 'queda 1 uso.' : 'quedan ' + d.aq + ' usos.') : k == 'cai' ? '🪂 Caída lenta: ' + d.dn + ' → ' + d.v + ' de daño.' : d.fa ? '🛡 ¡El golpe de ' + (x.na || 'quien te atacó') + ' falla!' : '🛡 +' + (x.due || '') + ' CA cuerpo a cuerpo hasta tu próximo turno.') + ' Tenés ' + d.hp + '/' + d.mx + ' PG.' + (d.cn ? ' Al caer perdiste la concentración en ' + d.cn + ': avisale al DM.' : '');
  if (d.dv || d.sg) { GPJ.pre = GPJ.r; GPJ.r = null; await gpVer(); if (!GPJ.l.length) { GPJ.r = GPJ.pre; } }
  gpPintar(); try { if (typeof rtPing == 'function') ['golpe', 'combate', 'tablero'].forEach(c => rtPing(c)); } catch (e) {}
  document.dispatchEvent(new Event('valdoria-golpe'));
}
async function gpDevolver(id, fo) {
  if (GPJ.hace) return; GPJ.hace = true; GPJ.err = ''; gpPintar(); let r;
  try { r = await sb.rpc('golpe_devolver', { p_id: id, p_fo: fo }); } catch (e) { r = { error: e }; } GPJ.hace = false;
  if (r.error) { GPJ.err = r.error.message || String(r.error); gpPintar(); return; }
  const d = r.data || {}; GPJ.pre = ''; GPJ.l = GPJ.l.filter(z => z.id != id);
  if (d.n) { GPJ.r = '🔁 ' + d.n + ' tiene que salvar o recibe ' + d.tot + ' de daño. Te ' + (d.q == 1 ? 'queda 1 punto' : 'quedan ' + d.q + ' puntos') + ' de concentración.'; try { if (typeof rtPing == 'function') ['conjuro', 'dados', 'combate', 'tablero'].forEach(c => rtPing(c)); } catch (e) {} document.dispatchEvent(new Event('valdoria-golpe')); }
  gpPintar();
}
// 🔥 Reprensión infernal: el conjuro se lanza desde el Tablero, con quien lo lastimó ya elegido. El golpe queda contestado
async function gpRep(id) {
  const x = GPJ.l.find(z => z.id == id); if (!x || GPJ.hace) return; await gpUsar(id, 'no'); if (GPJ.err) return;
  const e = new CustomEvent('valdoria-rep', { detail: x.q, cancelable: true }); if (document.dispatchEvent(e)) location.href = 'tablero.html?rep=' + encodeURIComponent(x.q);
}

// ===== 🎵 Inspiración bárdica: el dado que me dio un compañero (setup_inspiracion.sql) =====
// Al jugador, en cualquier página. Se ofrece solo cuando falló algo: lo que resuelve la base llega en bardica_mia().l; una tirada suelta (Ficha, Mis dados) la agrega biSuelta.
// d = {id, d caras, de, h minutos, l fallos}. Avisa a la página con el evento 'valdoria-insp' {k, id, r}
const BI = { ok: true, d: null, mt: 0, lm: [], lo: null, r: null, box: null, hace: false, err: '', no: {}, n: 0, nu: 0, tm: 0 };
// 🧠 Mente táctica (setup_suerte.sql): mt = usos de Tomar aliento, lm = pruebas de característica que falló. Va en el mismo cartel que la Inspiración
// 🍀 Afortunado (setup_suerte.sql): SU.on = la próxima tirada propia va con ventaja (con_suerte). Donde se elige Normal/Ventaja/Desventaja va suBtn()
const SU = { n: null, on: false, si: false, tm: 0 };
const SUQ = /^(tirar_prueba|pedido_tirar|ini_tirar|ataque_tirar|salva_tirar|conjuro_salvar|conc_salvar|trampa_salvar|maniobra_salvar|agarre_escapar|muerte_tirar|mesa_tirar|accion_hacer|accion_buscar)$/;
const suVa = (f, a) => SU.on && SU.n > 0 && SUQ.test(f) && a.p_ok == null && !(f == 'mesa_tirar' && !(a.p && a.p.op)) && !(f == 'accion_hacer' && (a.p || {}).k != 'esc') && !(f == 'ataque_tirar' && /^iv-/.test(a.p_fa));
const suTxt = () => SU.on ? '🍀 Con suerte ✔' : '🍀 Suerte (' + SU.n + ')';
const suBtn = () => SU.si ? '<button type="button" data-su aria-pressed="' + SU.on + '" title="Afortunado: tu próxima tirada va con ventaja. El punto se gasta al tirar"' + (SU.n > 0 ? '' : ' hidden') + '>' + suTxt() + '</button>' : '';
function suPinta() { clearTimeout(SU.tm); if (!(SU.n > 0)) SU.on = false; document.querySelectorAll('[data-su]').forEach(b => { b.hidden = !(SU.n > 0); b.textContent = suTxt(); b.setAttribute('aria-pressed', SU.on); }); if (SU.on) SU.tm = setTimeout(() => { SU.on = false; suPinta(); }, 90000); }
const BIQ = /^(pedido_tirar|ataque_tirar|salva_tirar|conjuro_salvar|conc_salvar|trampa_salvar|maniobra_salvar|muerte_tirar)$/;
function biIniciar(p) {
  if (p.is_dm || p.dirige || new URLSearchParams(location.search).get('tv') == '1') return;
  const ori = sb.rpc.bind(sb); SU.si = true; const es = document.createElement('style'); es.textContent = '[data-su][hidden]{display:none!important}[data-su][aria-pressed=true]{background:#2e8b57!important;color:#fff!important;font-weight:bold}'; document.head.appendChild(es);
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-su]'); if (!b) return; e.stopPropagation(); e.preventDefault(); SU.on = !SU.on; suPinta(); }, true);
  sb.rpc = (f, a, o) => {   // apenas tira algo suyo se mira si falló; con la suerte prendida, esa tirada va por con_suerte
    const su = suVa(f, a || {}), mira = (BI.d || BI.mt > 0) && (BIQ.test(f) || /^(tirar_prueba|mesa_tirar|agarre_escapar)$/.test(f)), des = /^descanso_/.test(f);
    if (!su && !mira && !des) return ori(f, a, o);
    const r = Promise.resolve(su ? ori('con_suerte', { p_f: f, p_a: a || {} }) : ori(f, a, o)); if (su) { SU.on = false; suPinta(); }
    if (des) r.then(() => setTimeout(biVer, 300), () => {}); if (su) r.then(x => { if (x && x.data && x.data.su != null) { SU.n = x.data.su; suPinta(); document.dispatchEvent(new Event('valdoria-psi')); } }, () => {});
    if (mira) r.then(x => { if (x && !x.error) { if (BIQ.test(f)) setTimeout(biVer, 200); else biSuelta(f, a || {}, x.data); } }, () => {}); return r;
  };
  const oye = puOye('in', biVer, { max: () => BI.d ? 8000 : 150000 }); biVer(); setInterval(() => { if (!BI.ok || document.hidden || puVivo() || ++BI.n % (BI.d ? 2 : 8)) return; biVer(); }, 4000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) oye(); }); document.addEventListener('fullscreenchange', () => { if (BI.box) biPintar(); });
  if (typeof rtIniciar == 'function') { rtIniciar('inspira', () => biVer()); rtIniciar('ataque', () => { if (BI.d) setTimeout(biVer, 400); }); }
}
async function biVer() {
  if (!BI.ok) return; if (BI.hace) return false; let r; try { r = await sb.rpc('bardica_mia'); } catch (e) { return false; }
  if (BI.hace) return false; if (r.error) { if (r.error.code == 'PGRST202' || /bardica_mia|schema cache/i.test(r.error.message || '')) BI.ok = false; return !BI.ok; }
  const z = r.data || {}; BI.mt = +z.mt || 0; BI.lm = z.lm || []; if (SU.n !== (z.su ?? null)) { SU.n = z.su ?? null; suPinta(); }
  const d = z.d ? z : null, era = BI.d; BI.d = d; if (!d && !BI.mt) BI.lo = null;
  if (d) { let v = ''; try { v = localStorage.getItem('biVisto'); } catch (e) {} if (v != d.id) { try { localStorage.setItem('biVisto', d.id); } catch (e) {} BI.nu = 1; BI.r = '🎵 ' + d.de + ' te inspiró: tenés 1d' + d.d + ' durante una hora. Cuando falles un ataque, una salvación o una prueba te va a aparecer para sumarlo.'; try { if (navigator.vibrate) navigator.vibrate([60, 50, 60]); } catch (e) {} } }
  if (!!era != !!d) document.dispatchEvent(new Event('valdoria-insp0')); biPintar();
}
function biSuelta(f, a, d) {
  if (!d) return; const g = (d.d || [])[0] || {}, n = (g.v || [])[g.e | 0]; if (d.ok === true || n == 20 && d.ok !== false || n == 1 && /^Ataque/.test(a.p_etiqueta || '')) return;
  const mt = BI.mt > 0 && (f == 'agarre_escapar' || f == 'mesa_tirar' && /^[hc]$/.test(((a.p || {}).op || {}).k) || f == 'tirar_prueba' && (a.p_etiqueta in mdHab || Object.values(mdCar).includes(a.p_etiqueta))); if (!BI.d && !mt) return;   // 🧠 solo pruebas de característica
  BI.lo = { k: d.ok === false ? 'es' : '', id: d.ok === false ? a.p_c : Date.now(), t: a.p_etiqueta || g.l || 'tu tirada', tot: d.t, q: d.ok === false ? null : 1, i: !!BI.d, m: mt, h: Date.now() + (mt ? 40000 : 25000) }; biPintar();
}
const biOferta = () => { if (BI.lo && BI.lo.h < Date.now()) BI.lo = null; if (BI.lo && !(BI.lo.i && BI.d) && !(BI.lo.m && BI.mt > 0)) BI.lo = null; if (BI.lo) return BI.lo;
  const L = new Map(); if (BI.d) (BI.d.l || []).forEach(x => L.set(x.k + x.id, { ...x, i: true })); if (BI.mt > 0) (BI.lm || []).forEach(x => L.set(x.k + x.id, { ...L.get(x.k + x.id), ...x, m: true })); return [...L.values()].find(x => !BI.no[x.k + x.id]) || null; };
function biPintar() {
  clearTimeout(BI.tm); const x = biOferta(); if (x && BI.nu) { BI.r = null; BI.nu = 0; }   // lo que falló no espera al aviso de que se la dieron
  const r = BI.r, padre = document.fullscreenElement || document.body;
  if (!x && !r) { if (BI.box) { BI.box.remove(); BI.box = null; } return; }
  if (!BI.box) {
    BI.box = document.createElement('div'); BI.box.id = 'biBox'; BI.box.setAttribute('role', 'dialog'); BI.box.setAttribute('aria-label', 'Inspiración bárdica');
    BI.box.style.cssText = 'position:fixed;left:50%;bottom:calc(var(--bn,0px) + 96px);transform:translateX(-50%);width:min(330px,calc(100vw - 20px));box-sizing:border-box;z-index:87;background:#e8f7ec;color:#0f3d1e;border:3px solid #2e8b57;box-shadow:0 4px 20px #000b;padding:9px 12px;text-align:center;font:15px Tahoma,Verdana,sans-serif';
    ['pointerdown', 'wheel', 'touchstart', 'dblclick', 'contextmenu'].forEach(v => BI.box.addEventListener(v, e => e.stopPropagation(), { passive: true }));
  }
  if (BI.box.parentNode !== padre) padre.appendChild(BI.box);
  if (r) { BI.box.innerHTML = '<b>' + esc(r) + '</b><div><button data-bi="ok" onclick="BI.r=null;biPintar()">OK</button></div>'; BI.tm = setTimeout(() => { BI.r = null; biPintar(); }, 12000); return; }
  const dis = BI.hace ? ' disabled' : '';
  BI.box.innerHTML = '<b style="font-size:16px">' + (x.i ? '🎵 ' : '🧠 ') + (x.q ? '¿Fallaste? ' : 'Fallaste: ') + esc(x.t) + (x.tot != null ? ' (sacaste ' + x.tot + ')' : '') + '</b>' + (BI.err ? '<div style="color:#b00">⚠ ' + esc(BI.err) + '</div>' : '') +
    (x.m && BI.mt > 0 ? '<button data-bi="mt" onclick="biMente()"' + dis + ' style="display:block;width:100%;font-size:16px;padding:9px;margin:6px 0 0"><b>🧠 Sumar 1d10</b><br><small>Mente táctica: gasta Tomar aliento (te ' + (BI.mt == 1 ? 'queda 1' : 'quedan ' + BI.mt) + ') solo si alcanza</small></button>' : '') +
    (x.i && BI.d ? '<button data-bi="si" onclick="biUsar()"' + dis + ' style="display:block;width:100%;font-size:16px;padding:9px;margin:6px 0 0"><b>🎵 Sumar 1d' + BI.d.d + '</b><br><small>Inspiración de ' + esc(BI.d.de) + ' · se gasta aunque no alcance</small></button>' : '') +
    '<button data-bi="no" onclick="biUsar(true)"' + dis + ' style="margin-top:7px">' + (x.k == 'co' ? 'No: pierdo la concentración' : x.i ? 'No, la guardo' : 'No') + '</button>';
  if (x === BI.lo) BI.tm = setTimeout(biPintar, Math.max(300, x.h - Date.now()));
}
async function biUsar(no) {
  const x = biOferta(); if (!x || BI.hace) return; if (no && x.k != 'co') { if (x === BI.lo) BI.lo = null; else BI.no[x.k + x.id] = 1; BI.err = ''; biPintar(); return; }
  BI.hace = true; BI.err = ''; biPintar(); let r; try { r = await sb.rpc('bardica_usar', { p_k: x.k && x.k != 'es' ? x.k : null, p_id: x.k && x.k != 'es' ? x.id : null, p_no: !!no }); } catch (e) { r = { error: e }; } BI.hace = false;
  if (r.error) { BI.err = r.error.message || String(r.error); biPintar(); setTimeout(() => { BI.err = ''; biVer(); }, 3000); return; }
  BI.nu = 0; const d = r.data || {}, tt = d.t != null ? d.t : x.tot != null ? x.tot + d.n : null; BI.lo = null; if (!no) BI.d = null;
  BI.r = no ? '🧠 Perdiste la concentración' + (d.x ? ' en ' + d.x : '') + '. Guardaste tu Inspiración.' : '🎵 +' + d.n + (tt != null ? ': ' + (tt - d.n) + ' → ' + tt : '') + '. ' + (d.g === true ? '✅ ¡Con eso te alcanzó!' : d.g === false ? '❌ No alcanzó.' : x.k == 'at' ? 'El DM ve si con eso le pegás.' : 'Decile al DM cuánto te dio.');
  biPintar(); try { if (navigator.vibrate) navigator.vibrate(d.g ? [60, 40, 60] : 60); } catch (e) {}
  try { if (typeof rtPing == 'function') [{ at: 'ataque', cj: 'conjuro', ped: 'pedido', tr: 'trampa', mn: 'maniobra' }[x.k], 'dados', 'combate', 'tablero'].filter(Boolean).forEach(c => rtPing(c)); } catch (e) {}
  document.dispatchEvent(new CustomEvent('valdoria-insp', { detail: { k: x.k, id: x.id, r: d } }));
}
// 🧠 Mente táctica: tira el d10. En una suelta la web no sabe la dificultad: lo dice el jugador y recién ahí se gasta
async function biMente() {
  const x = biOferta(); if (!x || BI.hace) return; BI.hace = true; BI.err = ''; biPintar(); let r; try { r = await sb.rpc('tactica_dado', { p_k: x.k || null, p_id: x.k ? x.id : null }); } catch (e) { r = { error: e }; } BI.hace = false;
  if (r.error) { BI.err = r.error.message || String(r.error); biPintar(); setTimeout(() => { BI.err = ''; biVer(); }, 3000); return; }
  const d = r.data || {}, tt = d.t != null ? d.t : x.tot != null ? x.tot + d.n : null, tx = '🧠 +' + d.n + (tt != null ? ': ' + (tt - d.n) + ' → ' + tt : '') + '. '; BI.lo = null; if (d.q != null) BI.mt = d.q;
  if (d.g == null) { psiCartel('<b>' + tx + '</b><div>¿Con eso la prueba salió bien?</div><div style="display:flex;gap:6px"><button data-ps="si" onclick="biMenteGasta()" style="flex:1">✔ Sí: gastar Tomar aliento</button><button data-ps="no" onclick="psiCartel(\'\')" style="flex:1">No: no se gasta</button></div>'); BI.r = null; }
  else BI.r = tx + (d.g ? (x.k == 'es' ? '✅ ¡Te soltaste!' : '✅ ¡Con eso pasaste!') + ' Gastaste un Tomar aliento.' : '❌ No alcanzó: Tomar aliento no se gastó.');
  biPintar(); try { if (navigator.vibrate) navigator.vibrate(d.g ? [60, 40, 60] : 60); } catch (e) {}
  try { if (typeof rtPing == 'function') ['pedido', 'dados', 'combate', 'tablero'].forEach(c => rtPing(c)); } catch (e) {}
  document.dispatchEvent(new Event('valdoria-psi')); if (x.k == 'es') document.dispatchEvent(new Event('valdoria-golpe')); setTimeout(biVer, 400);
}
async function biMenteGasta() { const r = await psiPide('tactica_gasta'); if (r) { BI.mt = r.data; psiCartel('🧠 Gastaste un Tomar aliento. Te ' + (r.data == 1 ? 'queda' : 'quedan') + ' <b>' + r.data + '</b>.<div><button onclick="psiCartel(\'\')">OK</button></div>', 6000); } }
// 🎵 usarlo sin que la web sepa en qué (🎒 Usar)
function biLibre() { if (!BI.d) return; BI.lo = { k: '', id: Date.now(), t: 'sumalo a lo que falló', q: null, i: true, h: Date.now() + 25000 }; biPintar(); }

// ===== 🔮 Dados psiónicos: Don psirreforzado y Susurros psíquicos (setup_picaro.sql) =====
const PSI = { hace: false, d: null };
const psiFila = l => { const i = (l || []).findIndex(c => c && /dado/i.test(c.n || '') && /energ[ií]a|psi[oó]nic/i.test(c.n)); return i < 0 ? null : { i, act: +l[i].act || 0, max: +l[i].max || 0 }; };
function psiCartel(h, tm) {
  let b = document.getElementById('psBox'); clearTimeout(PSI.tm); if (!h) { if (b) b.remove(); return; }
  if (!b) { b = document.createElement('div'); b.id = 'psBox'; b.setAttribute('role', 'dialog'); b.setAttribute('aria-label', 'Dado psiónico'); b.style.cssText = 'position:fixed;left:50%;top:16%;transform:translateX(-50%);width:min(320px,calc(100vw - 20px));box-sizing:border-box;z-index:84;background:#efe6ff;color:#2a1650;border:3px solid #7b4fd0;box-shadow:0 4px 20px #000b;padding:10px 12px;text-align:center;font:15px Tahoma,Verdana,sans-serif'; ['pointerdown', 'wheel', 'touchstart', 'dblclick', 'contextmenu'].forEach(v => b.addEventListener(v, e => e.stopPropagation(), { passive: true })); }
  const padre = document.fullscreenElement || document.body; if (b.parentNode !== padre) padre.appendChild(b); b.innerHTML = h; if (tm) PSI.tm = setTimeout(() => psiCartel(''), tm);
}
async function psiPide(f, a) {
  if (PSI.hace) return null; PSI.hace = true; let r; try { r = await sb.rpc(f, a); } catch (e) { r = { error: e }; } PSI.hace = false;
  if (r.error) { psiCartel('⚠ ' + esc(r.error.code == 'PGRST202' ? 'El DM tiene que correr el SQL del pícaro.' : r.error.message || String(r.error)) + '<div><button onclick="psiCartel(\'\')">OK</button></div>', 9000); return null; }
  try { if (typeof rtPing == 'function') { rtPing('dados'); rtPing('pedido'); rtPing('combate'); } } catch (e) {} document.dispatchEvent(new Event('valdoria-psi')); return r;
}
const psiNum = (t, n, s) => '<div>' + t + '</div><div style="font-size:42px;font-weight:bold;line-height:1.1">' + n + '</div>' + (s ? '<small>' + s + '</small>' : ''), psiOk = '<div><button onclick="psiCartel(\'\')">OK</button></div>';
// ped = pedido del DM (la base sabe si alcanza) o null (lo dice el jugador); t = lo que había sacado
async function psiTirar(ped, t) {
  const r = await psiPide('psi_dado', { p_ped: ped || null }); if (!r) return; const d = r.data, h = psiNum('🔮 Don psirreforzado', '+' + d.n, t != null ? t + ' + ' + d.n + ' = <b>' + (t + d.n) + '</b>' : 'Sumáselo a la prueba que fallaste.');
  if (d.g != null) psiCartel(h + '<div><b>' + (d.g ? '✅ ¡Con eso pasaste! Se gastó el dado (te quedan ' + d.q + ').' : 'El dado no se gastó: solo se gasta si convierte un fallo en éxito.') + '</b></div>' + psiOk, 15000);
  else psiCartel(h + '<div>¿Con eso la prueba salió bien?</div><div style="display:flex;gap:6px"><button data-ps="si" onclick="psiGasta()" style="flex:1">✔ Sí: gastarlo</button><button data-ps="no" onclick="psiCartel(\'\')" style="flex:1">No: no se gasta</button></div>');
}
async function psiGasta() { const r = await psiPide('psi_gasta'); if (r) psiCartel('🔮 Gastaste un dado psiónico. Te quedan <b>' + r.data + '</b>.' + psiOk, 6000); }
async function psiSusurro() { const r = await psiPide('psi_susurro'); if (r) psiCartel(psiNum('🔮 Susurros psíquicos', r.data.n + (r.data.n == 1 ? ' hora' : ' horas'), 'Elegí a quiénes que veas, hasta tantos como tu bono de competencia: hablan con vos en silencio a 1 milla o menos.') + '<div>' + (r.data.gr ? 'La primera vez después de un descanso largo es gratis.' : 'Gastó un dado: te quedan ' + r.data.q + '.') + '</div>' + psiOk, 20000); }

// ===== 🎲 Tiro mis dados: para el jugador que tira de verdad en la mesa (setup_dados_propios.sql) =====
// Interruptor en el menú (por dispositivo). Prendido, antes de cada tirada suya se le pregunta qué salió y se manda con con_dados;
// apagado no cambia nada. Todo pasa por sb.rpc: una tirada NUEVA del jugador se suma en mdQue() y en la lista de con_dados.
const MD = { on: false, sb: null, cola: Promise.resolve(), ok: null, ant: null, ev: {} };
const mdNom = { salva_tirar: 'Salvación', conjuro_salvar: 'Salvación', conc_salvar: '🧠 Concentración', trampa_salvar: '🪤 Salvación', maniobra_salvar: 'Salvación', agarre_escapar: '🤸 Escaparse', muerte_tirar: '💀 Salvación contra muerte', pedido_tirar: 'Lo que pidió el DM', accion_hacer: 'Sigilo', accion_buscar: '🔎 Buscar', mesa_tirar: 'Tirada', nivel_tirar: '⬆ Vida del nivel', descanso_corto: '🌙 Dados de golpe', pocion_usar: '🧪 Poción', psi_dado: '🔮 Dado psiónico', psi_susurro: '🔮 Susurros psíquicos', golpe_reaccion: '🛡 Reaccionar', golpe_devolver: '🔁 Golpe devuelto', bardica_usar: '🎵 Inspiración bárdica', tactica_dado: '🧠 Mente táctica' };
// qué dados hay que tirar: {t título, d {caras: cuántos}, m modo} o null si esa llamada no tira nada suyo
async function mdQue(f, a) {
  const d20 = (t, m) => ({ t, d: { 20: 1 }, m }), p = a.p || {}, jn = o => { const r = {}; Object.entries(o || {}).forEach(([k, n]) => { if (+n > 0) r[k] = +n; }); return Object.keys(r).length ? r : null; };
  if (f == 'con_suerte') { const q = await mdQue(a.p_f, a.p_a); return q && { ...q, m: q.m == 'd' ? 'n' : 'v' }; }
  if (f == 'tirar_prueba') return d20(a.p_etiqueta, a.p_modo);
  if (f == 'ataque_tirar') return d20('Ataque: ' + a.p_arma, a.p_modo);
  if (/^(pedido_tirar|salva_tirar|conjuro_salvar|conc_salvar|trampa_salvar|maniobra_salvar|agarre_escapar|muerte_tirar)$/.test(f)) return a.p_ok != null ? null : d20(f == 'pedido_tirar' && a.p_id < 0 ? 'Iniciativa' : mdNom[f], a.p_modo);
  if (f == 'accion_buscar') return d20(mdNom[f], p.m);
  if (f == 'accion_hacer') return p.k == 'esc' ? d20(mdNom[f], p.m) : null;
  if (f == 'mesa_tirar') return p.op ? d20(mdNom[f], p.md) : null;
  let d = null, t = mdNom[f];
  if (f == 'tirar_dano') { d = jn(a.p_dados); t = a.p_etiqueta; }
  else if (f == 'ataque_dano') { d = jn(a.p_dados); t = 'Daño'; }
  else if (f == 'dados_tirar') { if (/^(💥 )?(Daño|Curación):/.test(a.p_etq || '')) { d = jn(a.p_dados); t = a.p_etq; } }
  else if (f == 'conjuro_lanzar') { d = jn(p.dd); t = 'Daño: ' + p.n; }
  else if (f == 'conjuro_dar') { if (p.tot == null) d = jn(p.dd); t = p.n; if (d && p.k == 'dano') { const n = (p.obj || []).reduce((s, o) => s + Math.max(1, +o.c || 1), 0); Object.keys(d).forEach(k => d[k] *= n); } }
  else if (f == 'nivel_tirar') d = { [a.p_dado]: 1 };
  else if (f == 'pocion_usar') { if (!a.p_max && typeof CURA != 'undefined' && CURA) { d = {}; CURA.x.t.replace(/(\d*)d(\d+)/g, (_, n, c) => { d[c] = (d[c] || 0) + (+n || 1); return ''; }); d = jn(d); t = '🧪 ' + CURA.c.n; } }
  else if (f == 'golpe_reaccion') { if (a.p_k == 'des') { d = { 10: 1 }; t = '🛡 Desviar ataques'; } else if (a.p_k == 'agu') { d = { 12: 1 }; t = '🪨 Aguante de la piedra'; } }
  else if (f == 'golpe_devolver') { const x = GPJ.l.find(z => z.id == a.p_id); if (a.p_fo && x && x.dv) d = { [x.dv.md]: 2 }; }
  else if (f == 'tactica_dado') d = { 10: 1 };
  else if (f == 'bardica_usar') { if (!a.p_no && BI.d) d = { [BI.d.d]: 1 }; }
  else if (/^psi_/.test(f)) { const D = await mdDatos(), z = psiFila(D.cmb), n = +D.nivel || 1; if (z && (z.act > 0 || f == 'psi_susurro')) d = { [+(/\bd(4|6|8|10|12)\b/.exec(D.cmb[z.i].n) || [])[1] || (n > 16 ? 12 : n > 10 ? 10 : n > 4 ? 8 : 6)]: 1 }; }
  else if (f == 'descanso_corto') { if (a.p_n > 0) { const r = await sb.from('fichas').select('dg:datos->dg,dgx:datos->dgx').eq('user_id', MD.pj).maybeSingle(), x = r.data || {}, c = +((x.dg || {}).d || x.dgx); if (c) d = { [c]: +a.p_n }; } }
  return d ? { t, d, m: 'n' } : null;
}
// De qué está hecho lo que suma la web: [[qué, cuánto]…] o null si no se sabe. El total sale de lo que se va a tirar; lo que no sea
// característica ni competencia queda como "objetos y rasgos". Lo de los efectos (Bendición…) lo suma el servidor al tirar
const mdCar = { fue: 'Fuerza', des: 'Destreza', con: 'Constitución', int: 'Inteligencia', sab: 'Sabiduría', car: 'Carisma' };
const mdHab = { 'Acrobacias': 'des', 'Arcanos': 'int', 'Atletismo': 'fue', 'Engaño': 'car', 'Historia': 'int', 'Interpretación': 'car', 'Intimidación': 'car', 'Investigación': 'int', 'Juego de manos': 'des', 'Medicina': 'sab', 'Naturaleza': 'int', 'Percepción': 'sab', 'Perspicacia': 'sab', 'Persuasión': 'car', 'Religión': 'int', 'Sigilo': 'des', 'Supervivencia': 'sab', 'Trato con animales': 'sab' };   // en el orden de HAB
const mdSg = n => (n < 0 ? '−' : '+') + Math.abs(n);
async function mdDatos() { if (typeof vSal == 'function' && typeof S == 'object' && S && S.datos) return S.datos; const r = await sb.from('fichas').select('datos').eq('user_id', MD.pj).maybeSingle(); return (r.data && r.data.datos) || {}; }
function mdPrueba(D, k, i, tot) {   // k: h habilidad (0-17), s salvación, c característica
  const c = k == 'h' ? Object.values(mdHab)[i] : i; if (!mdCar[c]) return null;
  const pb = Math.ceil(Math.max(1, Math.min(20, +D.nivel || 1)) / 4) + 1, x = k == 'h' ? Math.max(0, Math.min(2, +(D.hab || [])[i] || 0)) : k == 's' && (D.salv || {})[c] ? 1 : 0;
  const b = Math.floor(((+(D.car || {})[c] || 10) - 10) / 2), l = [[mdCar[c], b], [x == 2 ? 'pericia (competencia doble)' : 'competencia', pb * x]];
  if (tot != null) l.push(['objetos y rasgos', tot - b - pb * x]); return l;
}
function mdNombre(D, t, tot) {   // por el nombre que lleva la tirada
  t = String(t || ''); const s = /^Salv(\.|ación de) /.test(t), n = t.replace(/^Salv(\.|ación de) /, ''), c = Object.keys(mdCar).find(k => mdCar[k] == n), h = Object.keys(mdHab).indexOf(n);
  return n == 'contra muerte' ? [] : n == 'Iniciativa' ? mdPrueba(D, 'c', 'des', tot) : c ? mdPrueba(D, s ? 's' : 'c', c, tot) : h >= 0 ? mdPrueba(D, 'h', h, tot) : null;
}
// arma del equipo (la Ficha guarda en cmbEq.l[].bk de qué sale cada número) o conjuro
function mdArma(D, n, tot, dano) {
  const w = n && ((D.cmbEq || {}).l || []).filter(e => e.bk && e.n && e.n.slice(0, n.length) == n), nu = e => dano ? e.bk.dm + (e.bk.bd || 0) + (e.bk.gr || 0) : e.bk.m + e.bk.pb + (e.bk.ba || 0), e = w && (w.find(z => nu(z) == tot) || w[0]);
  if (e) {
    if (dano ? e.bk.xd : e.bk.xa) return [['lo que pusiste a mano en tu Ficha', tot]];
    const l = dano ? [[mdCar[e.bk.k], e.bk.dm], ['arma y objetos', e.bk.bd || 0], ['Maestro en armas pesadas', e.bk.gr || 0]] : [[mdCar[e.bk.k], e.bk.m], ['competencia', e.bk.pb], ['arma y objetos', e.bk.ba || 0]]; return l.concat([['otros', tot - nu(e)]]);
  }
  const j = D.cjs || {}, pb = Math.ceil(Math.max(1, Math.min(20, +D.nivel || 1)) / 4) + 1;
  if (((D.cmbEq || {}).l || []).some(z => n && z.n && z.n.slice(0, n.length) == n)) return [[dano ? 'tu arma' : 'tu bono de ataque', tot]];   // arma guardada antes de que existiera bk
  if (!dano && j.atk != null && mdCar[j.k]) return [[mdCar[j.k], j.m], ['competencia', pb], ['objetos y otros', tot - j.m - pb]];
  return [[!dano ? 'tu bono de ataque' : tot && j.m === tot && mdCar[j.k] ? mdCar[j.k] : 'parte fija', tot]];
}
async function mdBono(f, a) {
  if (f == 'con_suerte') return mdBono(a.p_f, a.p_a);
  const p = a.p || {}, id = l => (l || []).find(x => x.id == (a.p_obj || a.p_ev || a.p_id)), rpc = async (n, x) => (await MD.sb(n, x)).data, max = d => Object.entries(d || {}).reduce((s, [c, n]) => s + c * n, 0); let l = null, x;
  const D = await mdDatos(), dano = (n, m, cr, d) => mdArma(D, n, +m || 0, true).concat(cr ? [['crítico (el máximo de los dados)', max(d)]] : []), sin = t => String(t || '').replace(/^(💥 )?(Ataque|Daño|Curación): /, '');
  if (f == 'tirar_prueba') l = mdNombre(D, a.p_etiqueta, a.p_mod) || mdArma(D, sin(a.p_etiqueta), a.p_mod);
  else if (f == 'ataque_tirar') l = /^iv-/.test(a.p_fa) ? [['su bono de ataque', a.p_mod]] : mdArma(D, a.p_arma, a.p_mod);
  else if (f == 'tirar_dano') l = dano(sin(a.p_etiqueta), a.p_mod, a.p_crit, a.p_dados);
  else if (f == 'ataque_dano') { x = MD.ev[a.p_ev]; if (x) l = x.iv ? [['su daño fijo', a.p_mod]].concat(x.cr ? [['crítico (el máximo de los dados)', max(a.p_dados)]] : []) : dano(x.n, a.p_mod, x.cr, a.p_dados); }
  else if (f == 'pedido_tirar') { const o = PDJ.d && (a.p_id < 0 ? PDJ.d.ops[0] : PDJ.d.ops[a.p_op]); if (o) l = mdNombre(D, a.p_id < 0 ? 'Iniciativa' : o.n, o.b); }
  else if (f == 'mesa_tirar') { const k = p.op.k, i = p.op.i, b = k == 's' ? (D.svs || {})[i] : ((D.prb || {})[k == 'h' ? 'h' : 'c'] || {})[i]; l = mdPrueba(D, k, i, b); }
  else if (f == 'conjuro_salvar') { x = id(await rpc('conjuros_ev')); if (x && x.m != null) l = mdPrueba(D, 's', x.sc, x.m); }
  else if (f == 'salva_tirar') { x = id(((await rpc('salvas_ver')) || {}).l); if (x && x.m != null) l = mdPrueba(D, 's', x.sc, x.m); }
  else if (f == 'trampa_salvar') { x = id(await rpc('trampas_ev')); if (x) l = mdPrueba(D, 's', x.sc); }
  else if (f == 'maniobra_salvar') { x = id(await rpc('maniobras_ev')); if (x) l = mdPrueba(D, 's', a.p_car, a.p_car == 'fue' ? x.sf : x.sd); }
  else if (f == 'golpe_reaccion') { x = id(GPJ.l); if (x) l = a.p_k == 'agu' ? [['Constitución', x.agu]] : [['Destreza y nivel de monje', x.des]]; }
  else if (f == 'golpe_devolver') { x = id(GPJ.l); if (x && x.dv) l = [['Destreza', x.dv.m]]; }
  else if (f == 'bardica_usar') l = [];
  else if (f == 'conc_salvar') l = mdPrueba(D, 's', 'con', +a.p_mod || 0);
  else if (f == 'agarre_escapar') { x = await rpc('agarre_info', { p_c: a.p_c }); if (x) l = mdPrueba(D, 'h', a.p_h == 'atl' ? 2 : 0, x[a.p_h]); }
  else if (f == 'accion_buscar') { x = await rpc('busca_info', { p_fa: p.fa }); x = x && x[p.h]; if (x != null) l = /^iv-/.test(p.fa) ? [['su bono', x]] : mdPrueba(D, 'h', { per: 11, ins: 12, med: 9, sup: 16 }[p.h], x); }
  else if (f == 'accion_hacer') { x = await rpc('accion_info', { p_fa: p.fa }); if (x && x.s != null) l = /^iv-/.test(p.fa) ? [['su Sigilo', x.s]] : mdPrueba(D, 'h', 15, x.s); }
  else if (f == 'muerte_tirar' || /^psi_/.test(f)) l = [];
  else if (f == 'conjuro_lanzar') l = mdArma(D, null, +p.dm || 0, true);
  else if (f == 'conjuro_dar') { l = mdArma(D, null, +p.dm || 0, true); const n = p.k == 'dano' ? (p.obj || []).reduce((s, o) => s + Math.max(1, +o.c || 1), 0) : 1; if (n > 1) l = l.map(z => [z[0] + ' ×' + n, z[1] * n]); }
  else if (f == 'pocion_usar' && CURA) { let m = 0; CURA.x.t.replace(/\s/g, '').replace(/[−–]/g, '-').replace(/\d*d\d+/g, '').replace(/[+-]\d+/g, z => { m += +z; }); l = [['de la poción', m]]; }
  else if (f == 'descanso_corto') { x = D.mcon != null ? +D.mcon : mdPrueba(D, 'c', 'con')[0][1]; l = [['Constitución' + (a.p_n > 1 ? ' ×' + a.p_n : ''), x * a.p_n]]; }
  else if (f == 'nivel_tirar') l = [['Constitución', D.mcon != null ? +D.mcon : mdPrueba(D, 'c', 'con')[0][1]]];
  if (l && !/dano|dar|lanzar$|pocion|descanso|nivel|^psi/.test(f) && !/^iv-/.test(a.p_fa || p.fa || '') && TU.d && TU.d.a) { const g = (TU.d.e || []).find(z => z.k == 'agotado'); if (g) l.push(['Agotado', -2 * Math.max(1, Math.min(6, +g.n || 1))]); }
  return l;
}
function mdBonoTxt(l) {
  if (!l) return ''; const t = l.reduce((s, x) => s + x[1], 0), v = l.filter((x, i) => x[1] || !i && Object.values(mdCar).includes(x[0]));
  if (!v.some(x => x[1])) return 'Acá la web <b>no suma nada</b>' + (l.length && Object.values(mdCar).includes(l[0][0]) ? ' (' + esc(l[0][0]) + ' +0)' : '') + '.';
  return 'La web te suma <b style="font-size:17px">' + mdSg(t) + '</b><br>' + v.map(x => esc(x[0]) + ' <b>' + mdSg(x[1]) + '</b>').join(' · ');
}
function mdIniciar(p) {
  if (p.is_dm || p.dirige || new URLSearchParams(location.search).get('tv') == '1') return;
  try { MD.on = localStorage.getItem('misDados') == '1'; } catch (e) {} MD.pj = p.id;
  const n = document.querySelector('#cab .nav'), s = document.createElement('span'); s.className = 'uni'; s.style.marginLeft = '10px';
  s.innerHTML = '<label title="Tirás con tus dados de verdad y ponés acá lo que salió: la web le suma los bonos"><input type="checkbox" id="misD" style="width:auto"> 🎲 Tiro mis dados</label>'; n.appendChild(s);
  s.firstChild.firstChild.checked = MD.on; s.firstChild.firstChild.addEventListener('change', e => mdPoner(e.target.checked));
  const ori = MD.sb = sb.rpc.bind(sb);
  sb.rpc = (f, a, o) => {
    if (!MD.on || !(f in mdNom || f == 'con_suerte' && a.p_f != 'ini_tirar' || /^(tirar_prueba|ataque_tirar|tirar_dano|ataque_dano|dados_tirar|conjuro_lanzar|conjuro_dar)$/.test(f))) return ori(f, a, o);
    const r = MD.cola.then(() => mdTira(ori, f, a || {})).then(z => { const b = f == 'con_suerte' ? a.p_a : a; if ((f == 'con_suerte' ? a.p_f : f) == 'ataque_tirar' && z.data && z.data.id) MD.ev[z.data.id] = { n: b.p_arma, cr: z.data.cr, iv: /^iv-/.test(b.p_fa) }; return z; }); MD.cola = r.catch(() => {}); return r;   // de a una pregunta por vez
  };
}
async function mdPoner(on) {
  const c = document.getElementById('misD');
  if (on && !MD.ok) { const r = await MD.sb('con_dados', { p_f: '', p_a: {}, p_d: {} }); MD.ok = !r.error; if (r.error) { if (c) c.checked = false; alert(r.error.code == 'PGRST202' ? 'Todavía no está disponible: el DM tiene que correr setup_dados_propios en Supabase.' : 'No se pudo: ' + r.error.message); return; } }
  MD.on = !!on; if (c) c.checked = MD.on; try { localStorage.setItem('misDados', MD.on ? '1' : '0'); } catch (e) {} if (PDJ.box) pdPintar();
}
async function mdTira(ori, f, a) {
  let q; try { q = await mdQue(f, a); } catch (e) { q = null; } if (!q) return ori(f, a); q.b = mdBono(f, a).catch(() => null);
  const k = f + '|' + q.t + '|' + JSON.stringify(q.d), an = MD.ant && MD.ant.k == k && Date.now() - MD.ant.ts < 120000 ? MD.ant : null;
  let v = an && an.conf ? an.v : await mdPregunta(q, an && an.v);   // si el servidor pidió confirmar, no se vuelve a preguntar
  if (v === 'web') return ori(f, a); if (!v) return { data: null, error: { message: 'No se tiró nada.' } };
  let r; try { r = await ori('con_dados', { p_f: f, p_a: a, p_d: v }); } catch (e) { r = { data: null, error: e }; }
  if (r.error && r.error.code == 'PGRST202') r = { data: null, error: { message: 'Todavía no se puede con tus dados: destildá «Tiro mis dados» en el menú.' } };
  MD.ant = r.error || (r.data && r.data.conf) ? { k, v, ts: Date.now(), conf: !r.error } : null;   // si falló, quedan escritos
  return r;
}
// hasta 3 dados de un tipo se ponen de a uno; si son más, la suma (y se reparte). Devuelve {caras:[valores]}, 'web' o null
function mdPregunta(q, antes) {
  return new Promise(listo => {
    const G = Object.entries(q.d).map(([c, n]) => ({ c: +c, n, s: n > 3 })), b = document.createElement('div'); b.id = 'mdBox'; b.setAttribute('role', 'dialog'); b.setAttribute('aria-label', 'Poné lo que salió en tus dados');
    b.style.cssText = 'position:fixed;inset:0;z-index:2000;background:#0009;display:flex;align-items:flex-start;justify-content:center;padding:12vh 10px 10px;box-sizing:border-box;overflow:auto;font:15px Tahoma,Verdana,sans-serif;color:#3d2e00';
    const inp = (g, i) => '<input type="number" inputmode="numeric" data-c="' + g.c + '" min="' + (g.s ? g.n : 1) + '" max="' + (g.s ? g.n * g.c : g.c) + '" value="' + (antes && antes[g.c] ? (g.s ? antes[g.c].reduce((x, y) => x + y, 0) : antes[g.c][i] || '') : '') + '" aria-label="' + (g.s ? 'Suma de ' + g.n + 'd' + g.c : 'd' + g.c) + '" placeholder="' + (g.s ? 'suma' : 'd' + g.c) + '" style="width:84px;margin:0;font-size:22px;text-align:center">';
    const d20 = G.length == 1 && G[0].c == 20;
    q.b.then(l => { const t = mdBonoTxt(l), e = b.querySelector('.bo'); if (t && e) e.innerHTML = t + (d20 && TU.d && TU.d.a ? '<br><small>Si tenés Bendición u otro efecto, se suma aparte.</small>' : ''); });
    b.innerHTML = '<form style="background:#fff3cd;border:3px solid #c9a227;box-shadow:0 4px 20px #000b;padding:12px;width:min(340px,100%);box-sizing:border-box;text-align:center"><b style="font-size:17px">🎲 ' + esc(q.t || 'Tirada') + '</b>' +
      G.map(g => '<div style="margin:10px 0"><div>Tirá <b>' + g.n + 'd' + g.c + '</b>' + (g.s ? ' y poné la suma' : '') + '</div><div style="display:flex;gap:6px;justify-content:center;flex-wrap:wrap;margin-top:4px">' + Array.from({ length: g.s ? 1 : g.n }, (_, i) => inp(g, i)).join('') + '</div></div>').join('') +
      '<div class="bo" style="margin:8px 0;padding:6px;background:#fffbe8;border:1px solid #d9c27a">La web le suma tu bono</div><small>' + (d20 ? 'Poné solo lo que salió en el dado. ' + (q.m == 'v' ? '<b>Con ventaja: el más alto de los dos.</b>' : q.m == 'd' ? '<b>Con desventaja: el más bajo de los dos.</b>' : 'Con ventaja o desventaja, tirá dos y poné el que vale.') : 'Poné solo lo que salió en los dados.') + '</small><div class="e" style="color:#b00;min-height:1.2em"></div>' +
      '<button style="display:block;width:100%;font-size:17px;padding:10px;font-weight:bold">✔ Listo</button><div style="display:flex;gap:6px;margin-top:6px"><button type="button" data-m="web" style="flex:1;margin:0">🎲 Que tire la web</button><button type="button" data-m="no" style="flex:1;margin:0">✖ Cancelar</button></div></form>';
    const fin = v => { document.removeEventListener('keydown', esc2, true); document.removeEventListener('fullscreenchange', pone); b.remove(); listo(v); }, esc2 = e => { if (e.key == 'Escape') { e.preventDefault(); e.stopPropagation(); fin(null); } };
    const pone = () => { const h = document.fullscreenElement || document.body; if (b.parentNode !== h) h.appendChild(b); };
    ['pointerdown', 'wheel', 'touchstart', 'dblclick', 'contextmenu', 'keydown', 'click', 'input', 'change'].forEach(v => b.addEventListener(v, e => e.stopPropagation()));   // en el Tablero nada de esto llega al mapa
    b.querySelectorAll('[data-m]').forEach(x => x.addEventListener('click', () => fin(x.dataset.m == 'web' ? 'web' : null)));
    b.querySelector('form').addEventListener('submit', e => {
      e.preventDefault(); const r = {};
      for (const i of b.querySelectorAll('input')) {
        const v = Number(i.value), c = i.dataset.c, g = G.find(z => z.c == c); if (!i.value.trim() || !Number.isInteger(v) || v < +i.min || v > +i.max) { b.querySelector('.e').textContent = 'Poné un número de ' + i.min + ' a ' + i.max + '.'; i.focus(); return; }
        if (g.s) { const x = Math.floor(v / g.n), m = v - x * g.n; r[c] = Array.from({ length: g.n }, (_, j) => x + (j < m ? 1 : 0)); } else (r[c] = r[c] || []).push(v);
      } fin(r);
    });
    b.querySelector('form').noValidate = true; document.addEventListener('keydown', esc2, true); document.addEventListener('fullscreenchange', pone); pone(); const i = b.querySelector('input'); i.focus(); i.select();
  });
}

/* 🎒 Sesión en la notebook (setup_viaje.sql): mientras se juega allá, esta base queda solo para mirar y la traba está en el servidor. Esto es nada más que el cartel. */
(() => {
  if (/[?&]tv=1/.test(location.search) || window.top !== window) return; let u = 0, on = false;
  const ver = async () => {
    if (Date.now() - u < 20000) return; u = Date.now(); let r; try { r = await sb.rpc('viaje_ver'); } catch (e) { return; } if (r.error) return;
    on = !!(r.data && r.data.f); let b = document.getElementById('viBox'); if (!on) { if (b) b.remove(); return; } if (b || !document.body) return;
    b = document.createElement('div'); b.id = 'viBox'; b.setAttribute('role', 'status'); b.innerHTML = '🎲 <b>Estamos jugando en la notebook.</b> Acá se puede mirar, pero no se guarda nada.';
    b.style.cssText = 'position:fixed;left:50%;bottom:calc(6px + var(--bn,0px));transform:translateX(-50%);z-index:70;width:max-content;max-width:94vw;box-sizing:border-box;background:#5a3b00;color:#fff;border:1px solid #ffc94d;border-radius:8px;padding:5px 10px;font:13px Tahoma,Verdana,sans-serif;text-align:center;pointer-events:none'; document.body.appendChild(b);
  };
  const va = () => { ver(); setInterval(() => { if (on && !document.hidden) ver(); }, 60000); document.addEventListener('visibilitychange', () => { if (!document.hidden) ver(); }); };
  if (document.readyState == 'loading') document.addEventListener('DOMContentLoaded', va); else va();
})();
