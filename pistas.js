// pistas.js — 📜 pistas y documentos (setup_pistas.sql). Un solo global: PISTAS.
// Jugador: PISTAS.leer(id) abre la hoja de una pista encima de cualquier página · PISTAS.hoja(p) la misma sin marcarla (vista previa del DM).
// DM y sub-DM: PISTAS.abrir() cuadro para preparar y entregar · PISTAS.dm(elemento) lo mismo adentro de una página.
// abrir({nueva:{e escena, c compartida}} | {edi:id} | {ent:id}) va derecho a eso y se cierra al terminar. 🔐 oculto y escenas: setup_pistas2.sql (D.v >= 2).
// PISTAS.alCambiar = función que avisa a la página que algo cambió. app.js lo baja recién cuando hace falta.
window.PISTAS = (() => {
  const K = { carta: ['📜', 'Carta'], mapa: ['🗺', 'Mapa'], imagen: ['🖼', 'Imagen'], nota: ['📝', 'Nota'] };
  const e = x => String(x ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'), nr = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''), ic = k => (K[k] || K.nota)[0], P = { leer, hoja, abrir, dm, K, ic, nr, alCambiar: null };
  const fal = r => r && r.error ? (r.error.code === 'PGRST202' || /schema cache/i.test(r.error.message || '') ? 'Falta correr setup_pistas.sql en Supabase.' : r.error.message || String(r.error)) : '';
  const rpc = async (f, a) => { try { return await sb.rpc(f, a) } catch (x) { return { error: x } } }, ping = () => { try { rtPing('pistas') } catch (x) { } }, aviso = () => { if (typeof P.alCambiar === 'function') P.alCambiar(); if (typeof pisVer === 'function') pisVer() };
  const st = document.createElement('style'); st.textContent = `.ptOv{position:fixed;inset:0;z-index:96;background:#000b;display:flex;align-items:center;justify-content:center;padding:10px;box-sizing:border-box;cursor:auto;touch-action:auto}
.ptH{position:relative;width:min(620px,100%);max-height:100%;overflow:auto;overscroll-behavior:contain;box-sizing:border-box;color:#2b1c08;background:radial-gradient(#f8ecc9,#e9d3a0 78%,#c9a765);border:1px solid #8a6a2f;box-shadow:0 0 0 4px #5b421a,0 8px 30px #000;padding:18px 18px 12px;font:17px/1.5 Georgia,serif}
.ptH.nota,.ptH.imagen,.ptH.mapa{background:#fbf5e3}.ptH h2{margin:0 44px 2px 0;font-size:22px;overflow-wrap:anywhere}.ptH .de{color:#6b5327;font-size:14px}.ptH .tx{white-space:pre-wrap;overflow-wrap:anywhere;margin:12px 0}
.ptH.mano .tx{font-family:"Segoe Script","Bradley Hand","Snell Roundhand","Apple Chancery","Dancing Script",cursive;font-size:19px;line-height:1.6}
.ptH .fo{display:block;max-width:100%;max-height:70vh;margin:12px auto;border:1px solid #8a6a2f;cursor:zoom-in}.ptH button{margin:0}.ptX{position:sticky;top:0;float:right;z-index:1;min-width:40px;min-height:40px}
.ptH .oc{border:2px dashed #8a5a12;background:#fff6d0;padding:8px 10px;margin:12px 0;white-space:pre-wrap;overflow-wrap:anywhere}.ptH .oc b{display:block;font:bold 14px Tahoma,sans-serif}.ptD textarea.co{min-height:64px}
.ptP{border-top:1px solid #b99758;margin-top:12px;padding-top:10px;font:14px Tahoma,Verdana,sans-serif}.ptP textarea{width:100%;box-sizing:border-box;min-height:62px;margin:4px 0;font:15px Tahoma,sans-serif}.ptB{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.ptZ{position:fixed;inset:0;z-index:97;background:#000;overflow:auto;cursor:zoom-out;display:grid}.ptZ img{margin:auto;max-width:none;width:max(100%,1400px)}
.ptC{width:min(680px,100%);max-height:100%;overflow:auto;overscroll-behavior:contain;box-sizing:border-box;background:#efe6c8;color:#222;border:3px solid #9a8f6a;border-radius:8px;padding:10px;font:14px Tahoma,Verdana,sans-serif}
.ptT{display:flex;gap:8px;justify-content:space-between;align-items:center;margin-bottom:6px}.ptT b{font-size:17px}.ptD .box{margin:6px 0;padding:8px;overflow-wrap:anywhere}.ptD .box small{display:block}.ptD button{margin:0;padding:6px 9px;min-height:36px}.ptD .ptB{margin-top:6px}.ptD input[type=text],.ptD textarea{width:100%;box-sizing:border-box;margin:3px 0}.ptD textarea{min-height:130px;font:15px/1.4 Georgia,serif}
.ptD .on{background:#ffd54a;border-style:inset}.ptD label.pj{display:flex;gap:8px;align-items:center;min-height:42px;border-bottom:1px dotted #aaa;margin:0}.ptD label.pj input{width:20px;height:20px;margin:0;flex:none}.ptD label.pj span{flex:1}.ptD .mi{max-width:120px;max-height:90px;border:1px solid #888;display:block;margin:4px 0}.ptD .er{color:#b00020;font-weight:bold}.ptD .ok{color:#1e7b34;font-weight:bold}`; document.head.appendChild(st);
  // un cuadro encima de todo: en el Tablero va adentro de la pantalla completa y sus toques no llegan al mapa
  function tapa(cls) { const o = document.createElement('div'); o.className = cls; ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'wheel', 'dblclick', 'contextmenu'].forEach(k => o.addEventListener(k, x => x.stopPropagation(), { passive: true })); (document.fullscreenElement || document.body).appendChild(o); return o }
  document.addEventListener('keydown', x => { if (x.key !== 'Escape') return; const l = document.querySelectorAll('.ptOv,.ptZ'), o = l[l.length - 1]; if (o) { x.stopPropagation(); o._c ? o._c() : o.remove() } }, true);
  document.addEventListener('fullscreenchange', () => document.querySelectorAll('.ptOv,.ptZ').forEach(o => (document.fullscreenElement || document.body).appendChild(o)));
  const mano = () => { try { return localStorage.getItem('ptLetra') !== 'n' } catch (x) { return true } };

  // ---------- la hoja ----------
  async function leer(id) { const r = await rpc('pista_leer', { p_id: +id }), m = fal(r); if (m) { alert(m); return } hoja(r.data, true); aviso() }
  function hoja(p, mia) {
    const o = tapa('ptOv'); let arm = 0, tm = 0, msj = '', pend = null; const k = K[p.k] ? p.k : 'nota';
    o.setAttribute('role', 'dialog'); o.setAttribute('aria-label', p.t);
    o.innerHTML = '<div class="ptH ' + k + (k === 'carta' && mano() ? ' mano' : '') + '"><button type="button" class="ptX" data-p="x" aria-label="Cerrar">✖</button><h2>' + ic(k) + ' ' + e(p.t) + '</h2>' + (mia ? '<div class="de">' + (p.de === 'el DM' ? 'La encontraste' : 'Te la mostró ' + e(p.de)) + ' el ' + new Date(p.f).toLocaleDateString('es-AR') + '</div>' : '<div class="de">Así la ve el jugador</div>') +
      (p.u ? '<img class="fo" src="' + e(p.u) + '" alt="' + e(p.t) + '" title="Tocá para agrandar">' : '') + (p.x ? '<div class="tx">' + e(p.x) + '</div>' : '') + (p.o ? '<div class="oc"><b>' + (mia ? '🔓 Lo que descifraron:' : p.r ? '🔓 Ya lo ven los que la tienen:' : '🔐 Solo lo ves vos:') + '</b>' + e(p.o) + '</div>' : '') + (k === 'carta' && p.x ? '<div class="ptB"><button type="button" data-p="letra"></button></div>' : '') +
      (mia ? '<div class="ptP"><label>✏ Mi anotación <small>(solo la ves vos)</small><textarea maxlength="2000" placeholder="Qué creés que significa, a quién preguntarle…">' + e(p.n) + '</textarea></label><div class="ptB"><button type="button" data-p="grupo"></button><small data-p="msj"></small></div></div>' : '') + '</div>';
    const H = o.firstChild, q = s => H.querySelector('[data-p="' + s + '"]'), T = H.querySelector('textarea');
    const pinta = () => { const l = q('letra'); if (l) l.textContent = H.classList.contains('mano') ? '🔤 Letra común' : '✒ Letra manuscrita'; const g = q('grupo'); if (g) { g.textContent = p.c ? '👥 Ya se la mostraste al grupo' : arm ? '✔ ¿Seguro? Les queda a todos' : '👥 Mostrar al grupo'; g.disabled = !!p.c; g.classList.toggle('on', !!arm) } if (q('msj')) q('msj').textContent = msj };
    const guarda = async () => { clearTimeout(tm); if (pend === null) return; const v = pend; pend = null; const r = await rpc('pista_nota', { p_id: p.id, p_texto: v }); msj = fal(r) ? '⚠ No se guardó: ' + fal(r) : '💾 Guardado'; if (r.error && pend === null) pend = v; else p.n = v; pinta() };
    if (T) { T.addEventListener('input', () => { pend = T.value; msj = '…'; pinta(); clearTimeout(tm); tm = setTimeout(guarda, 800) }); T.addEventListener('change', guarda) }
    o._c = async () => { if (pend !== null) await guarda(); if (pend !== null && !confirm('Tu anotación no se guardó. ¿Cerrar igual?')) return; o.remove(); if (mia) aviso() };
    o.addEventListener('click', async x => {
      if (x.target === o) { o._c(); return } if (x.target.classList.contains('fo')) { const z = tapa('ptZ'); z.innerHTML = '<img src="' + e(p.u) + '" alt="' + e(p.t) + '">'; z.onclick = () => z.remove(); return }
      const b = x.target.closest('button[data-p]'); if (!b) return; const a = b.dataset.p;
      if (a === 'x') o._c(); else if (a === 'letra') { const m = H.classList.toggle('mano'); try { localStorage.setItem('ptLetra', m ? 's' : 'n') } catch (z) { } pinta() }
      else if (a === 'grupo') { if (!arm) { arm = 1; pinta(); setTimeout(() => { arm = 0; pinta() }, 5000); return } arm = 0; b.disabled = true; const r = await rpc('pista_mostrar', { p_id: p.id }); if (fal(r)) msj = '⚠ ' + fal(r); else { p.c = true; msj = r.data ? '✔ Les llegó a ' + r.data + '.' : 'Ya la tenían todos.'; ping() } pinta() }
    }); pinta(); return o;
  }

  // ---------- preparar y entregar ----------
  let D = null, ED = null, EN = null, PJ = [], Q = '', FI = 't', MS = '', OC = false, EL = null, BOR = 0, REV = 0, SOLO = null;   // ED pista en edición · EN la que se está entregando {id, s: elegidos}
  let ABI = null;   // el cuadro abierto: un doble toque en 📨 abría dos, uno arriba del otro, y al cerrar quedaba el viejo con botones que ya no valían
  function abrir(op) { if (ABI && ABI.isConnected) return; op = op && !op.type ? op : null; const o = ABI = tapa('ptOv'), c = document.createElement('div'); c.className = 'ptC'; c.innerHTML = '<div class="ptT"><b>📜 Pistas y documentos</b><button type="button" data-x="1" aria-label="Cerrar">✖</button></div><div></div>'; o.appendChild(c); const v = EL; o._c = () => { if (ED && ED.suc && !confirm('Lo que escribiste no se guardó. ¿Cerrar igual?')) return; ED = EN = null; o.remove(); EL = v && v.isConnected ? v : null }; o.addEventListener('click', x => { if (x.target === o || x.target.closest('[data-x]')) o._c() }); ED = EN = null; SOLO = op ? o : null; dm(c.lastChild).then(() => { if (!op || !D) return; const p = op.edi && una(op.edi); if (op.nueva) { edita(null); ED.e = op.nueva.e || null; ED.c = !!op.nueva.c } else if (p) edita(p); else if (op.ent && una(op.ent)) { EN = { id: op.ent, s: new Set() }; MS = '' } pinta() }) }
  // abierto para una sola cosa: al terminarla se cierra
  const listo = () => { const o = SOLO; SOLO = null; if (o && o.isConnected) { ED = EN = null; o._c(); return true } };
  async function dm(el) { EL = el; if (!el._pt) { el._pt = 1; el.classList.add('ptD'); el.addEventListener('click', clic); el.addEventListener('input', escribe); el.addEventListener('change', cambia) } el.innerHTML = '<i>Cargando…</i>'; await trae() }
  async function trae() { const [r, h] = await Promise.all([rpc('pistas_dm'), rpc('hoy_ver')]); if (!EL) return; if (fal(r)) { EL.innerHTML = '<p class="er">' + e(fal(r)) + '</p>'; return } D = r.data; PJ = (h.data && h.data.l) || []; pinta() }
  const una = id => D.l.find(x => x.id === +id);
  function tarjeta(p) {
    const q = p.q.map(z => e(z.n) + (z.l ? ' ✔' : ' <small style="display:inline">(sin leer)</small>') + (z.de !== 'el DM' ? ' <small style="display:inline">de ' + e(z.de) + '</small>' : '')).join(', '), b = (a, t, x) => '<button type="button" data-a="' + a + '" data-id="' + p.id + '"' + (x || '') + '>' + t + '</button>';
    return '<div class="box"><b>' + ic(p.k) + ' ' + e(p.t) + '</b> ' + (p.c ? '👥' : '🔒') + (p.u ? ' 📷' : '') + (p.o ? p.r ? ' 🔓' : ' 🔐' : '') + (p.e ? '<small>🎬 ' + (p.e === D.es ? '<b>En pantalla: ' + e(p.et) + '</b>' : e(p.et)) + '</small>' : '') + '<small>' + e(p.x.replace(/\s+/g, ' ').slice(0, 110)) + (p.x.length > 110 ? '…' : '') + '</small><small>' + (q ? '🎒 La tienen: ' + q : '📦 Preparada, todavía no la tiene nadie.') + '</small><div class="ptB">' +
      b('ent', '📨 Entregar', D.dir ? '' : ' disabled title="Las entrega quien dirige la mesa"') + b('ver', '👁 Ver') + (p.o && D.dir ? b('rev', p.r ? '🔐 Volver a ocultar' : REV === p.id ? '✔ ¿Seguro?' : '🔓 Revelar lo oculto', REV === p.id ? ' class="on"' : '') : '') + (p.ed ? b('edi', '✏ Editar') + b('bor', BOR === p.id ? '✔ ¿Seguro?' : '🗑', BOR === p.id ? ' class="on"' : ' title="Borrar"') : '') + '</div></div>';
  }
  function pinta() {
    if (!EL || !D) return; const ms = MS ? '<p class="' + (MS[0] === '⚠' ? 'er' : 'ok') + '">' + e(MS) + '</p>' : '', dis = OC ? ' disabled' : ''; let h;
    if (ED) h = '<b>' + (ED.id ? '✏ Editar' : '＋ Nueva pista') + '</b><div class="ptB" role="group" aria-label="Qué es">' + Object.entries(K).map(([k, [i, t]]) => '<button type="button" data-a="k" data-k="' + k + '" class="' + (ED.k === k ? 'on' : '') + '" aria-pressed="' + (ED.k === k) + '">' + i + ' ' + t + '</button>').join('') + '</div><input type="text" data-f="t" maxlength="80" placeholder="Título: Carta manchada de sangre" aria-label="Título" value="' + e(ED.t) + '"><textarea data-f="x" maxlength="8000" placeholder="Lo que dice (podés dejarlo vacío si es solo una foto)" aria-label="Texto">' + e(ED.x) + '</textarea>' + (D.v >= 2 ? '<label>🔐 Texto oculto <small style="display:inline">(' + (ED.r ? 'ya se lo revelaste' : 'solo lo ves vos hasta que lo reveles') + ')</small><textarea class="co" data-f="o" maxlength="4000" placeholder="Está en élfico, dice que…">' + e(ED.o) + '</textarea></label>' : '') +
      (ED.v || ED.u ? '<img class="mi" src="' + e(ED.v || ED.u) + '" alt="Foto elegida">' : '') + '<div class="ptB"><button type="button" data-a="foto"' + dis + '>📷 ' + (ED.v || ED.u ? 'Cambiar la foto' : 'Poner una foto') + '</button>' + (ED.v || ED.u ? '<button type="button" data-a="sinf"' + dis + '>✖ Sin foto</button>' : '') + '<input type="file" accept="image/*" hidden></div>' +
      (ED.id && !ED.mio ? '' : '<label><input type="checkbox" data-f="c" style="width:auto"' + (ED.c ? ' checked' : '') + '> 👥 Que la vean y la usen los otros DM</label>') + (ED.q ? '<small>Ya la tiene' + (ED.q > 1 ? 'n ' + ED.q + ' jugadores: lo que cambies les cambia' : ' un jugador: lo que cambies le cambia') + ' también.</small>' : '') + ms +
      '<div class="ptB"><button type="button" data-a="gua"' + dis + '>💾 Guardar</button>' + (D.dir ? '<button type="button" data-a="gue"' + dis + '>📨 Guardar y entregar</button>' : '') + '<button type="button" data-a="vol"' + dis + '>Cancelar</button></div>';
    else if (EN) { const p = una(EN.id); if (!p) { EN = null; pinta(); return } const ya = new Set(p.q.map(z => z.pj)), L = PJ.filter(x => !ya.has(x.id)).sort((a, b) => b.on - a.on), n = EN.s.size;
      h = '<b>📨 ¿A quién le das «' + e(p.t) + '»?</b>' + (L.length ? '<div class="ptB"><button type="button" data-a="todos">Todos los que juegan hoy</button><button type="button" data-a="nada">Ninguno</button></div>' + L.map(x => '<label class="pj"><input type="checkbox" data-pj="' + e(x.id) + '"' + (EN.s.has(x.id) ? ' checked' : '') + dis + '><span>' + e(x.n) + (x.n !== x.u ? ' · ' + e(x.u) : '') + (x.on ? '' : ' <small style="display:inline">hoy no juega</small>') + '</span></label>').join('') : '<p>Ya la tienen todos.</p>') +
        (p.q.length ? '<small style="margin-top:8px">Ya la tienen:</small>' + p.q.map(z => '<label class="pj"><span>🎒 ' + e(z.n) + (z.l ? ' ✔ leída' : '') + '</span><button type="button" data-a="sac" data-pj="' + e(z.pj) + '"' + dis + '>Sacársela</button></label>').join('') : '') + ms + '<div class="ptB"><button type="button" data-a="dar"' + (n && !OC ? '' : ' disabled') + '>📨 Entregar' + (n ? ' a ' + n : '') + '</button><button type="button" data-a="vol">Volver</button></div>' }
    else { const q = nr(Q).trim(), L = D.l.slice().sort((a, b) => (!!b.e && b.e === D.es) - (!!a.e && a.e === D.es)).filter(p => (FI === 't' || (FI === 'p') === !p.q.length) && (!q || nr(p.t + ' ' + p.x + ' ' + (p.o || '') + ' ' + (p.et || '')).includes(q)));
      h = '<div class="ptB"><button type="button" data-a="nue">＋ Nueva pista</button>' + [['t', 'Todas'], ['p', '📦 Preparadas'], ['e', '🎒 Entregadas']].map(([k, t]) => '<button type="button" data-a="fil" data-k="' + k + '" class="' + (FI === k ? 'on' : '') + '">' + t + '</button>').join('') + '</div>' + (D.l.length > 5 ? '<input type="text" data-f="q" placeholder="🔎 Buscar" aria-label="Buscar" value="' + e(Q) + '">' : '') + ms + (D.dir ? '' : '<small>Podés prepararlas; las entrega quien dirige la mesa.</small>') + (L.map(tarjeta).join('') || '<p><i>' + (D.l.length ? 'No hay ninguna así.' : 'Todavía no hay pistas. Prepará una carta, un mapa o una nota y entregala cuando la encuentren.') + '</i></p>') }
    const a = document.activeElement, f = a && EL.contains(a) && a.dataset.f === 'q'; EL.innerHTML = h; if (f) { const i = EL.querySelector('[data-f=q]'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length) } }
  }
  const edita = p => { MS = ''; ED = p ? { id: p.id, k: p.k, t: p.t, x: p.x, u: p.u || null, u0: p.u || null, c: p.c, mio: p.mio, q: p.q.length, o: p.o || '', r: p.r } : { id: null, k: 'carta', t: '', x: '', u: null, u0: null, c: false, mio: true, q: 0, o: '', e: null } };
  const cual = u => { const m = /\/object\/public\/items\/([A-Za-z0-9._-]+)$/.exec(u || ''); return m && m[1].startsWith('pista-') ? m[1] : null }, tira = u => { const n = cual(u); if (n) sb.storage.from('items').remove([n]).then(() => { }, () => { }) };
  // la foto se achica acá (más grande que las de los objetos: un mapa se tiene que poder leer) y lleva un nombre imposible de adivinar
  async function sube(f) {
    if (typeof fotoChica !== 'function') await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'fotos.js?v=1'; s.onload = ok; s.onerror = () => no(new Error('No se pudo cargar fotos.js')); document.head.appendChild(s) });
    let r = await fotoChica(f, 1800); if (r.blob.size > 2e6) r = await fotoChica(f, 1200); if (r.blob.size > 2e6) throw new Error('La foto pesa más de 2 MB.');
    const n = 'pista-' + crypto.randomUUID() + '.' + r.ext, b = sb.storage.from('items'), z = await b.upload(n, r.blob, { contentType: r.blob.type }); if (z.error) throw z.error; return b.getPublicUrl(n).data.publicUrl;
  }
  async function guardar(dar) {
    if (OC || !ED) return; if (!ED.t.trim()) { MS = '⚠ Ponele un título.'; pinta(); return } if (!ED.x.trim() && !ED.u && !ED.arch) { MS = '⚠ Escribí algo o poné una foto.'; pinta(); return }
    OC = true; MS = ''; pinta(); let nueva = null;
    try { if (ED.arch) nueva = await sube(ED.arch); const u = nueva || ED.u, r = await rpc('pista_guardar', { p: Object.assign({ id: ED.id, k: ED.k, t: ED.t, x: ED.x, u, c: ED.c }, D.v >= 2 ? { o: ED.o, e: ED.e } : {}) }); if (fal(r)) throw new Error(fal(r));
      if (ED.u0 && ED.u0 !== u) tira(ED.u0); if (ED.q) ping(); const id = r.data; ED = null; EN = dar ? { id, s: new Set() } : null; MS = dar ? '' : '✔ Guardada.'; OC = false; if (!dar && listo()) { aviso(); return } await trae(); aviso() }
    catch (x) { if (nueva) tira(nueva); OC = false; MS = '⚠ ' + (x.message || x); pinta() }
  }
  async function clic(x) {
    const b = x.target.closest('button[data-a]'); if (!b || b.disabled || !D) return; const a = b.dataset.a, p = b.dataset.id && una(b.dataset.id); if (a !== 'bor') BOR = 0; if (a !== 'rev') REV = 0;
    if (!p && (b.dataset.id || EN && !una(EN.id) && /^(todos|dar|sac)$/.test(a))) { EN = null; MS = 'Esa pista ya no está.'; pinta(); trae(); return }   // la borraron recién (doble toque, u otro DM)
    if (a === 'nue') edita(null); else if (a === 'fil') { FI = b.dataset.k; MS = '' } else if (a === 'k') { if (!ED) return; ED.k = b.dataset.k; ED.suc = 1 } else if (a === 'ver') { hoja(p); return } else if (a === 'edi') edita(p); else if (a === 'ent') { EN = { id: p.id, s: new Set() }; MS = '' }
    else if (a === 'vol') { if (ED && ED.suc && !confirm('Lo que escribiste no se guardó. ¿Salir igual?')) return; if (listo()) return; ED = EN = null; MS = '' }
    else if (a === 'rev') { if (!p.r && REV !== p.id) { REV = p.id; MS = '⚠ ' + (p.q.length ? 'Lo van a ver los que la tienen y les sale el cartel otra vez. ' : 'Todavía no la tiene nadie: la van a recibir ya descifrada. ') + 'Tocá otra vez para revelarlo.'; pinta(); return } if (OC) return; OC = true; REV = 0; const r = await rpc('pista_revelar', { p_id: p.id, p_on: !p.r }); OC = false; MS = fal(r) ? '⚠ ' + fal(r) : p.r ? '✔ Vuelve a estar oculto.' : '✔ Revelado.'; if (!fal(r)) { ping(); await trae(); aviso(); return } }
    else if (a === 'foto') { const i = EL.querySelector('input[type=file]'); if (i) i.click(); return } else if (a === 'sinf') { ED.u = ED.v = ED.arch = null; ED.suc = 1 }
    else if (a === 'gua' || a === 'gue') { guardar(a === 'gue'); return }
    else if (a === 'todos') PJ.filter(z => z.on && !una(EN.id).q.some(y => y.pj === z.id)).forEach(z => EN.s.add(z.id)); else if (a === 'nada') EN.s.clear();
    else if (a === 'dar' || a === 'sac' || a === 'bor') {
      if (a === 'bor' && BOR !== p.id) { BOR = p.id; MS = p.q.length ? '⚠ Si la borrás, también la pierden los que la tienen. Tocá otra vez para borrarla.' : ''; pinta(); return } if (OC) return; OC = true; pinta(); let r;
      if (a === 'dar') { r = await rpc('pista_entregar', { p_id: EN.id, p_pjs: [...EN.s] }); MS = fal(r) ? '⚠ ' + fal(r) : '✔ Entregada a ' + r.data + (r.data === 1 ? ' jugador.' : ' jugadores.'); if (!fal(r)) EN = null }
      else if (a === 'sac') { r = await rpc('pista_sacar', { p_id: EN.id, p_pj: b.dataset.pj }); MS = fal(r) ? '⚠ ' + fal(r) : '✔ Ya no la tiene.' }
      else { r = await rpc('pista_borrar', { p_id: p.id }); MS = fal(r) ? '⚠ ' + fal(r) : '✔ Borrada.'; if (!fal(r)) tira(p.u); BOR = 0 }
      OC = false; if (!fal(r)) { ping(); if (a === 'dar' && listo()) { aviso(); return } await trae(); aviso(); return }
    } else return; pinta();
  }
  function escribe(x) { const f = x.target.dataset.f; if (f === 'q') { Q = x.target.value; pinta() } else if (ED && (f === 't' || f === 'x' || f === 'o')) { ED[f] = x.target.value; ED.suc = 1 } }
  function cambia(x) {
    const t = x.target; if (t.dataset.pj && EN) { t.checked ? EN.s.add(t.dataset.pj) : EN.s.delete(t.dataset.pj); pinta() } else if (t.dataset.f === 'c' && ED) { ED.c = t.checked; ED.suc = 1 }
    else if (t.type === 'file' && ED && t.files[0]) { ED.arch = t.files[0]; ED.v = URL.createObjectURL(t.files[0]); ED.suc = 1; pinta() }
  }
  return P;
})();
