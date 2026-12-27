/* notas.js — 📝 notas rápidas de la mesa (setup_notas.sql). Lo cargan tablero.html, escenario.html y diario.html. Un solo nombre global: NOTAS.
   NOTAS.iniciar({pj, boton})  pj = id del personaje activo; boton = poner el botón redondo flotante (Escenario).
   NOTAS.abrir() / cerrar() / abierto() / alternar()   la ventanita, encima del mapa o de la escena.
   NOTAS.en(el, cronicas)      las mismas notas adentro de una página (Diario › 📝 Notas), con las de otras sesiones [{id, t}] y el buscador.
   Una nota nace 🔒 privada y solo su dueño la pasa a 👥. Primero se guarda en el dispositivo (COLA) y de ahí se manda: si se corta internet no se pierde,
   y el servidor reconoce la repetida por su cid. El título del bloque (b null = automático) lo pone el servidor con la escena que se estaba mostrando.
   Se bajan al abrir y después solo si cambia la huella 'nt' del pulso. */
var NOTAS = (() => {
  'use strict';
  const K = { nota: ['📝', 'Nota'], persona: ['🧑', 'Persona'], lugar: ['📍', 'Lugar'], mision: ['🎯', 'Misión'], dato: ['🔎', 'Dato'] };
  const PH = { nota: 'Anotá y Enter…', persona: 'Nombre y quién es…', lugar: 'Nombre del lugar y qué hay…', mision: 'Qué hay que hacer, para quién…', dato: 'Qué averiguaron…' };
  const e = x => String(x ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const lee = (k, x) => { try { return JSON.parse(localStorage.getItem(k)) ?? x } catch (z) { return x } }, pone = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch (z) { } };
  const S = { pj: null, l: null, esc: '', cr: null, crs: [], k: 'nota', g: false, dst: null, tit: false, f: '', q: '', busca: null, ed: null, d: null, arm: '', msj: '', mal: false, falta: false, plg: new Set() };
  let COLA = lee('notasCola', []), ov = null, pag = null, bt = null, on = false, va = false, tmC = 0, tmA = 0, tmQ = 0, pide = 0;
  const falta = r => !!r && (r.code === 'PGRST202' || /could not find the function|schema cache/i.test(r.message || ''));
  const rpc = async (f, a) => { try { return await sb.rpc(f, a) } catch (x) { return { error: x } } };
  const ping = () => { try { rtPing('notas') } catch (x) { } };
  const mio = q => !q.pj || !S.pj || q.pj === S.pj, uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2));
  const host = () => { const f = document.fullscreenElement; return !f || f === document.documentElement ? document.body : f };
  const caja = () => ov || pag;

  function estilos() {
    if (document.getElementById('ntSt')) return; const s = document.createElement('style'); s.id = 'ntSt';
    s.textContent = '#ntO{position:fixed;z-index:76;right:64px;top:104px;width:380px;max-width:calc(100% - 76px);max-height:min(620px,calc(100% - 118px));display:flex;flex-direction:column;box-sizing:border-box;background:#efe6c8;color:#222;border:2px solid #c9a227;border-radius:8px;box-shadow:0 6px 24px #000b;font:14px Tahoma,Verdana,sans-serif;cursor:auto;touch-action:auto;user-select:text;-webkit-user-select:text}' +
      '@media(max-width:760px){#ntO{left:6px;right:6px;top:6px;width:auto;max-width:none;max-height:52vh;max-height:52dvh}#ntO.ed{max-height:80dvh}}' +
      '#ntO .ntT{display:flex;gap:6px;align-items:center;padding:5px 6px 5px 10px;background:#12275c;color:#fff;border-radius:6px 6px 0 0}#ntO .ntT b{flex:1;font-size:15px}#ntO .ntT a{color:#ffe9a8;padding:8px 4px}' +
      '.ntC{padding:6px 8px;flex:none}.ntL{padding:0 8px 8px}#ntO .ntL{overflow:auto;overscroll-behavior:contain;min-height:0}.ntC button,.ntL button,#ntO .ntT button{margin:0;min-height:38px;padding:4px 9px;font:14px Tahoma,Verdana,sans-serif}' +
      '.ntK{display:flex;gap:4px;margin-bottom:5px}.ntK button{flex:1;min-width:0;padding:4px 2px}.ntK button span{font-size:12px}.ntK .on,.ntB .on{background:#ffd54a;border-style:inset;font-weight:bold}@media(max-width:400px){.ntK button span{display:none}.ntK button.on span{display:inline}}' +
      '.ntE{display:flex;gap:5px;align-items:stretch}.ntE textarea{flex:1;min-width:0;height:42px;min-height:42px;margin:0;resize:none;font:16px/1.4 Tahoma,sans-serif;padding:7px;box-sizing:border-box;border:2px inset #fff;background:#fff;color:#000}.ntE .ntS{font-size:18px;font-weight:bold;background:#c9a227}' +
      '.ntB{display:flex;gap:5px;align-items:center;flex-wrap:wrap;margin-top:5px}.ntB select,.ntB input{margin:0;flex:1;min-width:110px;max-width:100%;min-height:38px;box-sizing:border-box;font-size:14px}.ntB input[type=search]{flex:1 1 200px}.ntM{font-size:13px;margin-top:4px}.ntM:empty{display:none}.ntM.mal{color:#b00020;font-weight:bold}' +
      '.ntH{display:flex;gap:5px;align-items:center;margin:9px 0 3px;border-bottom:2px solid #7a1f1f}.ntH b{flex:1;color:#7a1f1f;font:bold 16px Georgia,serif;overflow-wrap:anywhere}.ntH button{min-height:34px;padding:2px 8px}' +
      '.ntN{display:flex;gap:6px;width:100%;text-align:left;align-items:flex-start;border-bottom:1px dotted #8a7d55;padding:6px 2px;box-sizing:border-box;font:15px/1.35 Georgia,serif}.ntN[data-n]{cursor:pointer}.ntN[data-n]:hover{background:#fff6d0}.ntN .tx{flex:1;min-width:0;white-space:pre-wrap;overflow-wrap:anywhere}.ntN small{color:#5a5030;font:12px Tahoma,sans-serif}.ntN .es{color:#8a5a12}' +
      '.ntX{border:2px solid #c9a227;background:#fffdf4;padding:7px;margin:4px 0}.ntX textarea{width:100%;box-sizing:border-box;min-height:70px;margin:0 0 5px;font:16px/1.4 Georgia,serif}.ntV{padding:8px 2px;color:#5a5030}' +
      '#ntBt{position:fixed;right:76px;bottom:calc(var(--bn,0px) + 12px);z-index:29;width:56px;height:56px;padding:0;margin:0;border:3px solid #c9a227;border-radius:50%;background:#12275c;color:#fff;font-size:26px;box-shadow:0 3px 10px #000a;cursor:pointer}body.tv #ntBt,body.tv #ntO{display:none}';
    document.head.appendChild(s);
  }

  // ---------- traer y mandar ----------
  async function traer() {
    if (!caja()) return; const n = ++pide, cr = S.cr, r = await rpc('notas_ver', { p_cronica: cr }); if (n !== pide || !caja()) return;
    if (r.error) { S.falta = falta(r.error); if (!S.l) avisa(S.falta ? 'Las notas todavía no están listas: falta correr el SQL de las notas en Supabase. Lo que anotes queda guardado en este dispositivo.' : 'No se pudieron bajar las notas: ' + r.error.message, true); lista(); return false }
    S.falta = false; S.pj = S.pj || r.data.yo; S.l = r.data.l; const cam = S.esc !== r.data.esc; S.esc = r.data.esc;
    if (S.mal) avisa(''); if (cam) destino(); lista(); if (S.q) buscar();
  }
  async function manda() {
    if (va) return; va = true; clearTimeout(tmC); let hubo = false, g = false;
    try {
      for (const q of COLA.filter(mio)) {
        const r = await rpc('nota_guardar', { p: { cid: q.cid, pj: q.pj, k: q.k, x: q.x, b: q.b, g: q.g, h: Math.max(0, Math.round((Date.now() - q.t) / 1000)) } });
        if (r.error) {
          q.err = r.error.code && !falta(r.error) ? r.error.message : ''; q.va = 0; if (!q.err) { S.falta = falta(r.error); if (!S.falta) tmC = setTimeout(manda, 8000); break }
          continue;
        }
        COLA = COLA.filter(z => z.cid !== q.cid); hubo = true; g = g || q.g; if (S.l && S.cr === null && r.data.y && !S.l.some(z => z.id === r.data.id)) S.l.push(r.data);
      }
    } finally { va = false }
    pone('notasCola', COLA); lista(); if (g) ping(); if (hubo && COLA.some(q => mio(q) && !q.err && !S.falta)) manda();
  }
  function anotar() {
    const t = caja() && caja().querySelector('.ntE textarea'); if (!t) return; const x = t.value.trim(); if (!x) { t.focus(); return }
    COLA.push({ cid: uid(), pj: S.pj, k: S.k, x: x.slice(0, 600), b: S.dst, g: S.g, t: Date.now(), en: S.dst === null ? S.esc : S.dst }); pone('notasCola', COLA); pone('notasBor', '');
    t.value = ''; S.k = 'nota'; S.g = false; if (S.q) { S.q = ''; S.busca = null } avisa(''); cabeza(); lista(); const L = caja().querySelector('.ntL'), u = [...L.querySelectorAll('[data-cola]')].pop(); if (u && u.scrollIntoView) u.scrollIntoView({ block: 'nearest' });
    const y = caja().querySelector('.ntE textarea'); if (y) y.focus({ preventScroll: true }); manda();
  }
  async function cambia(f, a, com) { const r = await rpc(f, a); if (r.error) { avisa('⚠ ' + r.error.message, true); return false } avisa(''); if (com) ping(); await traer(); return true }
  function buscar() { clearTimeout(tmQ); const q = S.q.trim(); if (q.length < 2) { S.busca = null; lista(); return } tmQ = setTimeout(async () => { const r = await rpc('notas_buscar', { p_q: q }); if (S.q.trim() !== q) return; if (r.error) { avisa('⚠ ' + r.error.message, true); return } S.busca = r.data; lista() }, 300) }

  // ---------- dibujar ----------
  function avisa(t, mal) { S.msj = t; S.mal = !!mal && !!t; const m = caja() && caja().querySelector('.ntM'); if (m) { m.textContent = t; m.className = 'ntM' + (S.mal ? ' mal' : '') } }
  const junta = () => { const c = S.cr === null ? COLA.filter(mio).map(q => ({ cola: q.cid, k: q.k, x: q.x, b: q.en || '', g: q.g, y: true, c: q.t, err: q.err })) : []; return [...(S.l || []), ...c].sort((a, b) => a.c - b.c) };
  const bloques = () => { const s = new Set(); junta().forEach(n => { if (n.b) s.add(n.b) }); return [...s] };
  const ops = (v, auto) => { const L = bloques(); if (v && !L.includes(v)) L.push(v); return (auto ? '<option value="a"' + (v === null ? ' selected' : '') + '>' + (S.esc ? '🎬 ' + e(S.esc) + ' (sigue la escena)' : '🎬 Sigue la escena') + '</option>' : '') + '<option value="-"' + (v === '' ? ' selected' : '') + '>Sin título</option>' + L.map(b => '<option value="b' + e(b) + '"' + (v === b ? ' selected' : '') + '>' + e(b) + '</option>').join('') + '<option value="+">＋ Título nuevo…</option>' };
  const tipos = (k, d) => Object.keys(K).map(t => '<button type="button" data-a="' + d + '" data-v="' + t + '" class="' + (t === k ? 'on' : '') + '" aria-pressed="' + (t === k) + '" title="' + K[t][1] + '">' + K[t][0] + ' <span>' + K[t][1] + '</span></button>').join('');
  const cand = g => '<button type="button" data-a="g" class="' + (g ? 'on' : '') + '" aria-pressed="' + !!g + '" title="' + (g ? 'La va a ver todo el grupo' : 'Solo la ves vos') + '">' + (g ? '👥 Del grupo' : '🔒 Solo yo') + '</button>';
  function destino() { const s = caja() && caja().querySelector('.ntC [data-c=dst]'); if (s && document.activeElement !== s) s.innerHTML = ops(S.dst, true) }
  function cabeza() {
    const C = caja() && caja().querySelector('.ntC'); if (!C) return; const v = C.querySelector('.ntE textarea'), x = v ? v.value : lee('notasBor', '');
    if (S.cr !== null) { C.innerHTML = '<div class="ntM' + (S.mal ? ' mal' : '') + '">' + e(S.msj) + '</div>'; return }
    if (!v) C.innerHTML = '<div class="ntK"></div><div class="ntE"><textarea maxlength="600" rows="1" enterkeyhint="send" aria-label="Nota nueva"></textarea><button type="button" class="ntS" data-a="ok" aria-label="Guardar la nota">➤</button></div><div class="ntB"></div><div class="ntM"></div>';
    C.querySelector('.ntK').innerHTML = tipos(S.k, 'k'); const t = C.querySelector('.ntE textarea'); if (!v) t.value = x; t.placeholder = PH[S.k];
    C.querySelector('.ntB').innerHTML = cand(S.g) + (S.tit ? '<input type="text" maxlength="60" data-c="tit" placeholder="Título del bloque" aria-label="Título del bloque nuevo"><button type="button" data-a="tit">✔</button><button type="button" data-a="notit" aria-label="Cancelar">✖</button>' : '<select data-c="dst" aria-label="Bloque donde va la nota">' + ops(S.dst, true) + '</select>'); avisa(S.msj, S.mal);
  }
  function fila(n, ses) {
    if (S.ed && n.id === S.ed) return editor(n); const h = new Date(n.c), hoy = Date.now() - n.c < 64800000;
    const pie = [n.y ? '' : e(n.n), ses ? '📖 ' + e(n.ct || 'Esta sesión') + (n.b ? ' · ' + e(n.b) : '') : hoy ? h.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' }) : '', n.cola ? '<span class="es">' + (n.err ? '⚠ ' + e(n.err) : S.falta ? '⏳ guardada en este dispositivo' : '⏳ mandando…') + '</span>' : ''].filter(Boolean).join(' · ');
    return '<div class="ntN"' + (n.y && n.id ? ' data-n="' + n.id + '" role="button" tabindex="0" title="Tocá para cambiarla"' : '') + (n.cola ? ' data-cola="' + e(n.cola) + '"' : '') + '><span title="' + K[n.k][1] + '">' + K[n.k][0] + '</span><span class="tx">' + e(n.x) + (pie ? '<br><small>' + pie + '</small>' : '') + '</span>' + (n.err ? '<button type="button" data-a="tirar" data-v="' + e(n.cola) + '" aria-label="Descartar">🗑</button>' : '<span title="' + (n.g ? 'Del grupo' : 'Solo la ves vos') + '">' + (n.g ? '👥' : '🔒') + '</span>') + '</div>';
  }
  function editor(n) {
    const d = S.d; return '<div class="ntX"><div class="ntK">' + tipos(d.k, 'ek') + '</div><textarea maxlength="600" data-c="ex" aria-label="Texto de la nota">' + e(d.x) + '</textarea><div class="ntB">' + cand(d.g).replace('data-a="g"', 'data-a="eg"') + (d.tit ? '<input type="text" maxlength="60" data-c="etit" value="' + e(d.nt || '') + '" placeholder="Título del bloque" aria-label="Título del bloque nuevo">' : '<select data-c="edst" aria-label="Mover a otro bloque">' + ops(d.b, false) + '</select>') + '</div><div class="ntB"><button type="button" data-a="eok" class="on">✔ Listo</button><button type="button" data-a="eno">Cancelar</button><button type="button" data-a="edel">' + (S.arm === 'del' ? '🗑 ¿Seguro? Tocá otra vez' : '🗑 Borrar') + '</button></div></div>';
  }
  function lista() {
    const L = caja() && caja().querySelector('.ntL'); if (!L) return; const act = document.activeElement, foco = L.contains(act) && act.dataset ? act.dataset.c : '', ini = foco && act.selectionStart, y = L.scrollTop;
    const T = junta(), pasa = n => !S.f || (S.f === 'mias' ? n.y : S.f === 'grupo' ? n.g : n.k === S.f); let h = '';
    if (pag) h += '<div class="ntB"><input type="search" data-c="q" value="' + e(S.q) + '" placeholder="🔍 Buscar en todas las sesiones" aria-label="Buscar en todas las sesiones">' + (S.crs.length ? '<select data-c="cr" aria-label="Sesión"><option value="">Esta sesión</option>' + S.crs.map(c => '<option value="' + (+c.id) + '"' + (S.cr === +c.id ? ' selected' : '') + '>' + e(c.t) + '</option>').join('') + '</select>' : '') + '</div>';
    if (!S.busca && (T.length > 5 || S.f || pag)) h += '<div class="ntB"><select data-c="f" aria-label="Qué notas mostrar">' + [['', 'Todas las notas'], ['mias', 'Las mías'], ['grupo', '👥 Las del grupo'], ...Object.keys(K).map(k => [k, K[k].join(' ')])].map(([v, t]) => '<option value="' + v + '"' + (S.f === v ? ' selected' : '') + '>' + t + '</option>').join('') + '</select></div>';
    if (S.busca) h += S.busca.length ? S.busca.map(n => fila(n, true)).join('') : '<div class="ntV">No hay notas con «' + e(S.q) + '».</div>';
    else {
      const M = new Map(); T.filter(pasa).forEach(n => { if (!M.has(n.b)) M.set(n.b, []); M.get(n.b).push(n) });
      if (ov) { const B = [...M]; B.sort((a, b) => b[1][b[1].length - 1].c - a[1][a[1].length - 1].c); M.clear(); B.forEach(([k, v]) => M.set(k, v)) }   // en la mesa, arriba el bloque que se está usando
      M.forEach((N, b) => {
        const mias = N.filter(n => n.y && n.id), priv = mias.filter(n => !n.g).length, ab = S.plg.has('·' + b);
        h += '<div class="ntH"><b>' + (b ? e(b) : 'Sin título') + '</b>' + (mias.length ? '<button type="button" data-a="blq" data-v="' + e(b) + '" aria-expanded="' + ab + '" aria-label="Opciones del bloque">⋯</button>' : '') + '</div>';
        if (ab && mias.length) h += '<div class="ntB" style="margin-bottom:5px"><button type="button" data-a="bg" data-v="' + e(b) + '">' + (priv ? (S.arm === 'bg' + b ? '✔ ¿Seguro? Las ve todo el grupo' : '👥 Compartir ' + (priv === 1 ? 'mi nota privada' : 'mis ' + priv + ' privadas')) : '🔒 Volver privadas las mías') + '</button><input type="text" maxlength="60" data-c="bt" data-v="' + e(b) + '" value="' + e(b) + '" placeholder="Título" aria-label="Título del bloque"><button type="button" data-a="bt" data-v="' + e(b) + '">✏ Cambiar título</button></div>';
        h += N.map(n => fila(n)).join('');
      });
      if (!M.size) h += '<div class="ntV">' + (S.l === null && !S.falta && !S.mal ? 'Cargando…' : S.f ? 'No hay notas de ese tipo.' : S.cr !== null ? 'No hay notas de esa sesión.' : 'Todavía no hay notas de esta sesión. Escribí arriba lo que va contando el DM: nombres, lugares, encargos. Nadie más las ve hasta que las compartas.') + '</div>';
    }
    if (L._h === h) return; L._h = h; L.innerHTML = h; L.scrollTop = y; if (ov) ov.classList.toggle('ed', !!S.ed);
    if (foco) { const n = L.querySelector('[data-c="' + foco + '"]'); if (n) { n.focus({ preventScroll: true }); try { n.setSelectionRange(ini, ini) } catch (x) { } } }
  }

  // ---------- toques ----------
  function arma(k) { S.arm = k; clearTimeout(tmA); if (k) tmA = setTimeout(() => { S.arm = ''; lista() }, 5000); lista() }
  const nota = id => [...(S.l || []), ...(S.busca || [])].find(n => n.id === id);
  function editar(id) { const n = nota(id); if (!n || !n.y) return; S.ed = id; S.d = { k: n.k, x: n.x, b: n.b, g: n.g, era: n.g }; S.arm = ''; lista(); const X = caja().querySelector('.ntX'); if (X) X.scrollIntoView({ block: 'nearest' }) }
  async function toque(x) {
    const b = x.target.closest('[data-a]'); if (!b) { const n = x.target.closest('[data-n]'); if (n && !String(getSelection())) editar(+n.dataset.n); return } const a = b.dataset.a, v = b.dataset.v, d = S.d;
    if (a === 'x') cerrar(); else if (a === 'ok') anotar();
    else if (a === 'k' || a === 'g') { if (a === 'k') S.k = v; else S.g = !S.g; cabeza(); const t = caja().querySelector('.ntE textarea'); if (t) t.focus({ preventScroll: true }) }
    else if (a === 'tit') { const i = caja().querySelector('[data-c=tit]'), t = i.value.trim(); if (!t) { i.focus(); return } S.dst = t; S.tit = false; cabeza(); caja().querySelector('.ntE textarea').focus({ preventScroll: true }) }
    else if (a === 'notit') { S.tit = false; cabeza() }
    else if (a === 'tirar') { COLA = COLA.filter(q => q.cid !== v); pone('notasCola', COLA); lista() }
    else if (a === 'blq') { const k = '·' + v; S.plg.has(k) ? S.plg.delete(k) : S.plg.add(k); arma('') }
    else if (a === 'bg') { const priv = junta().some(n => n.y && n.id && n.b === v && !n.g); if (priv && S.arm !== 'bg' + v) { arma('bg' + v); return } arma(''); cambia('notas_bloque', { p_cronica: S.cr, p_de: v, p: { g: priv } }, true) }
    else if (a === 'bt') { const t = b.parentNode.querySelector('[data-c=bt]').value.trim(); if (t === v) { S.plg.delete('·' + v); lista(); return } S.plg.delete('·' + v); if (S.dst === v) { S.dst = t; } await cambia('notas_bloque', { p_cronica: S.cr, p_de: v, p: { b: t } }, true); destino() }
    else if (a === 'ek') { d.k = v; lista() } else if (a === 'eg') { d.g = !d.g; lista() } else if (a === 'eno') { S.ed = S.d = null; lista() }
    else if (a === 'eok') { if (!d.x.trim()) { avisa('La nota está vacía: escribí algo o borrala.', true); return } const id = S.ed, p = { k: d.k, x: d.x, b: d.tit ? (d.nt || '').trim() : d.b, g: d.g }; b.disabled = true; if (await cambia('nota_cambiar', { p_id: id, p }, d.g || d.era)) { S.ed = S.d = null; lista(); destino() } else b.disabled = false }
    else if (a === 'edel') { if (S.arm !== 'del') { arma('del'); return } const id = S.ed, g = d.era; arma(''); if (await cambia('nota_borrar', { p_id: id }, g)) { S.ed = S.d = null; lista(); destino() } }
  }
  function escribe(x) {
    const c = x.target.dataset.c, v = x.target.value; if (x.target.closest('.ntE')) { clearTimeout(S.tb); S.tb = setTimeout(() => pone('notasBor', x.target.value), 250); return }
    if (c === 'ex') S.d.x = v; else if (c === 'etit') S.d.nt = v; else if (c === 'q') { S.q = v; buscar() }
  }
  function elige(x) {
    const c = x.target.dataset.c, v = x.target.value;
    if (c === 'dst') { if (v === '+') { S.tit = true; cabeza(); caja().querySelector('[data-c=tit]').focus() } else S.dst = v === 'a' ? null : v === '-' ? '' : v.slice(1) }
    else if (c === 'edst') { if (v === '+') { S.d.tit = true; lista(); caja().querySelector('[data-c=etit]').focus() } else S.d.b = v === '-' ? '' : v.slice(1) }
    else if (c === 'f') { S.f = v; lista() } else if (c === 'cr') { S.cr = v ? +v : null; S.l = null; S.ed = S.d = null; S.q = ''; S.busca = null; cabeza(); lista(); traer() }
  }
  function tecla(x) {
    x.stopPropagation(); if (x.isComposing) return; const c = x.target.dataset && x.target.dataset.c;   // las letras no disparan los atajos del Tablero
    if (x.key === 'Enter' && x.target.closest('.ntE textarea') && !x.shiftKey) { x.preventDefault(); anotar() }
    else if (x.key === 'Enter' && c === 'tit') { x.preventDefault(); caja().querySelector('[data-a=tit]').click() } else if (x.key === 'Enter' && c === 'bt') { x.preventDefault(); x.target.parentNode.querySelector('[data-a=bt]').click() }
    else if ((x.key === 'Enter' || x.key === ' ') && x.target.dataset.n) { x.preventDefault(); editar(+x.target.dataset.n) }
    else if (x.key === 'Escape') { x.preventDefault(); if (S.ed) { S.ed = S.d = null; lista() } else if (ov) cerrar() }
  }
  function engancha(o) { o.addEventListener('click', toque); o.addEventListener('input', escribe); o.addEventListener('change', elige); o.addEventListener('keydown', tecla) }

  // ---------- abrir ----------
  function abrir() {
    if (ov) return; estilos(); pag = null; S.cr = null; S.q = ''; S.busca = null; S.ed = S.d = null; ov = document.createElement('div'); ov.id = 'ntO'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', 'Notas rápidas');
    ov.innerHTML = '<div class="ntT"><b>📝 Notas</b><a href="diario.html?t=n" target="_blank" rel="noopener">📖 Diario</a><button type="button" data-a="x" aria-label="Cerrar las notas">✖</button></div><div class="ntC"></div><div class="ntL"></div>';
    ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'wheel', 'dblclick', 'contextmenu', 'touchstart'].forEach(k => ov.addEventListener(k, x => x.stopPropagation(), { passive: true }));   // el mapa se roba los toques
    engancha(ov); host().appendChild(ov); cabeza(); lista(); ov.querySelector('.ntE textarea').focus({ preventScroll: true }); traer(); manda(); botones();
  }
  function cerrar() { if (!ov) return; const t = ov.querySelector('.ntE textarea'); if (t) pone('notasBor', t.value); ov.remove(); ov = null; botones() }
  function botones() { if (bt) bt.setAttribute('aria-expanded', !!ov) }
  function en(el, crs) {
    const an = pag && pag.querySelector('.ntE textarea'); if (an) pone('notasBor', an.value); estilos(); if (ov) cerrar(); const mismo = el.querySelector('.ntL'); S.crs = crs || []; if (S.cr !== null && !S.crs.some(c => +c.id === S.cr)) S.cr = null; pag = el;
    if (!mismo) { el.innerHTML = '<div class="hoja"><div class="ntC"></div><div class="ntL"></div></div>'; engancha(el.firstChild) } cabeza(); lista(); traer(); manda();
  }
  function sale() { const t = pag && pag.querySelector('.ntE textarea'); if (t) pone('notasBor', t.value); pag = null; S.cr = null; S.q = ''; S.busca = null; S.ed = S.d = null }
  function iniciar(o) {
    if (on) return; on = true; S.pj = o.pj || null; estilos();
    const oye = puOye('nt', () => caja() ? traer() : undefined); if (typeof rtIniciar === 'function') rtIniciar('notas', () => { if (caja()) oye() });
    setInterval(() => { if (!puVivo() && caja() && !document.hidden) traer() }, 20000);
    addEventListener('online', () => manda()); document.addEventListener('visibilitychange', () => { if (!document.hidden && caja()) oye() });
    document.addEventListener('fullscreenchange', () => { if (ov) host().appendChild(ov) }); addEventListener('storage', x => { if (x.key === 'notasCola' && !va) COLA = lee('notasCola', []) });
    if (o.boton) { bt = document.createElement('button'); bt.type = 'button'; bt.id = 'ntBt'; bt.textContent = '📝'; bt.title = 'Notas rápidas'; bt.setAttribute('aria-label', 'Notas rápidas'); bt.onclick = alternar; document.body.appendChild(bt); botones() }
    if (COLA.some(mio)) manda();
  }
  const abierto = () => !!ov, alternar = () => ov ? cerrar() : abrir();
  return { iniciar, abrir, cerrar, abierto, alternar, en, sale };
})();
