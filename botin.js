// botin.js — 🎁 Botín y 🏁 fin del combate sin salir del Tablero (solo quien dirige). No hace falta SQL nuevo.
// Lo carga solo tablero.html (ANTES de tablero.js, que llama BOTIN.abrir(ctx)). Un solo global: BOTIN.
// Usa de afuera: sb, esc, avPing (app.js), CATN, RARN, cjNorm (comun.js).
// Los ítems del catálogo y el oro van por repartir_loot (todo junto); los creados acá y NO guardados en el catálogo, por
// dm_dar_suelto (de a uno por persona: mochila y, si no entra, cofre). Lo que no entra vuelve a la lista con nombre y apellido.
var BOTIN = (function () {
  const nfVacio = () => ({ n: '', ds: '', cat: '', rar: 'comun', cant: 1, guardar: false, file: null, url: '' });
  const G = { items: [], oroI: '', oroC: '', sel: {}, pre: null, inf: '', msg: '', ok: false, cat: [], loots: [], lootErr: false, pjs: [], vida: {}, enC: new Set(),
    muertos: [], botDado: new Set(), escOp: null, escOtra: null, escVista: new Set(), q: '', fc: '', nf: nfVacio(), ab: { bot: true, mue: true, bus: false, cre: false, gua: false },
    carg: false, ocup: false, arm: 0, finMu: true, finEf: true, sc: [], nid: 1 };
  let X = null, ov = null;
  const num = v => Math.max(0, parseInt(v) || 0), cant = v => Math.min(99, Math.max(1, parseInt(v) || 1));
  const falta = e => e && (e.code === 'PGRST202' || /could not find the function|does not exist/i.test(e.message || ''));
  const nomPJ = id => (G.pjs.find(p => p.id === id) || {}).nombre || '(jugador)';
  const catDe = id => G.cat.find(i => String(i.id) === String(id));
  const barajar = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a };
  const lsEsc = () => { try { return JSON.parse(localStorage.getItem('valdoriaBotinEsc') || '{}') || {} } catch (e) { return {} } };
  const selIds = () => G.pjs.filter(p => G.sel[p.id]).map(p => p.id);

  /* ---------- ventanita ---------- */
  function crear() {
    const s = document.createElement('style');
    s.textContent = '#finOv{position:fixed;inset:0;z-index:80;background:rgba(0,0,0,.55);display:flex;align-items:flex-start;justify-content:center;overflow:auto;padding:12px 6px;overscroll-behavior:contain;cursor:default;touch-action:pan-y;user-select:text}' +
      '#finBox{background:#f4ecd8;color:#222;border:2px solid #8d6e63;border-radius:8px;padding:10px;width:100%;max-width:560px;box-sizing:border-box;font:14px Tahoma,Verdana,sans-serif;text-align:left}' +
      '#finBox h3{margin:0 0 6px;display:flex;align-items:center;gap:6px}#finBox h3 span{flex:1}#finBox h4{margin:10px 0 3px}' +
      '#finBox input,#finBox select,#finBox textarea{margin:2px 0;box-sizing:border-box}#finBox input[type=checkbox]{width:auto;margin:0}#finBox input[type=number]{width:74px}#finBox select{width:auto;max-width:100%}' +
      '#finBox .bl{display:flex;align-items:center;gap:6px;flex-wrap:wrap;padding:3px 0;border-bottom:1px dotted #bbb;margin:0}#finBox .bl .bn{flex:1 1 130px;min-width:0;word-break:break-word}' +
      '#finBox button{margin:2px 0;padding:4px 9px}#finBox small{color:#555}#finBox details{border:1px solid #c9b79a;border-radius:6px;padding:3px 7px;margin:5px 0;background:#fffdf3}#finBox summary{cursor:pointer;font-weight:bold;padding:3px 0}' +
      '#finBox .bres{max-height:190px;overflow:auto}#finBox .bpre{border:2px solid #c9a227;border-radius:6px;background:#fff8dc;padding:6px;margin:6px 0}#finBox .bav{color:#a33;margin:4px 0}#finBox .bok{color:#1b5e20;margin:4px 0}' +
      '#finBox .bfo{width:52px;height:52px;border:2px solid #9a8f6a;background:#14110b center/cover no-repeat;display:inline-flex;align-items:center;justify-content:center;font-size:22px;flex:none}' +
      '#finBox .bfin{border-top:2px solid #8d6e63;margin-top:10px;padding-top:6px}#finBox .bgo{font-weight:bold}#finBox .bgo.arm{background:#ffcdd2;color:#000}';
    document.head.appendChild(s);
    ov = document.createElement('div'); ov.id = 'finOv'; ov.hidden = true; ov.innerHTML = '<div id="finBox"></div>';
    // dentro de la pantalla completa la ventanita vive en #vista: sus toques y teclas no son para el mapa
    ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'wheel', 'dblclick', 'keydown'].forEach(ev => ov.addEventListener(ev, e => { if (ev === 'keydown' && e.key === 'Escape') cerrar(); e.stopPropagation() }, { passive: true }));
    ov.addEventListener('click', clic); ov.addEventListener('input', escribir); ov.addEventListener('change', cambiar);
    document.addEventListener('fullscreenchange', host); host()
  }
  function host() { const h = document.fullscreenElement || document.body; if (ov && ov.parentNode !== h) h.appendChild(ov) }
  function cerrar() { if (ov && !G.ocup) ov.hidden = true }
  const decir = (t, ok) => { G.msg = t || ''; G.ok = !!ok; pintar() };

  async function abrir(ctx) {
    if (G.ocup) { if (ov) ov.hidden = false; return }
    if (!ov) crear(); X = ctx; host(); ov.hidden = false; ov.scrollTop = 0;
    if (!ctx.hayCmb) G.botDado.clear();
    Object.assign(G, { pre: null, msg: '', arm: 0, carg: true, finMu: true, finEf: true, escOp: null }); if (!ctx.fin || !G.items.length) G.inf = '';
    pintar();
    try {
      const m = ctx.mapa, [it, lo, cb, fi, pj, es] = await Promise.all([
        sb.from('items').select('id,nombre,categoria,rareza').order('nombre'), sb.from('loots').select('*').order('nombre'),
        ctx.hayCmb ? sb.from('combatientes').select('*') : Promise.resolve({ data: [] }), sb.from('fichas').select('user_id,hp,hp_max'), ctx.pjs(),
        m && m.e != null ? sb.from('escenas').select('id,titulo,loot_id').eq('id', m.e).maybeSingle() : Promise.resolve({ data: null })]);
      if (X !== ctx) return;
      G.cat = it.data || []; G.lootErr = !!lo.error; G.loots = lo.data || []; G.pjs = pj || [];
      G.vida = {}; (fi.data || []).forEach(f => G.vida[f.user_id] = f);
      const CB = cb.data || []; G.enC = new Set(CB.filter(c => c.tipo === 'pj').map(c => c.jugador));
      const vivo = id => !!(G.vida[id] && G.vida[id].hp > 0), base = G.enC.size ? G.enC : ctx.enMapa && ctx.enMapa.size ? ctx.enMapa : null;
      G.sel = {}; G.pjs.forEach(p => { G.sel[p.id] = vivo(p.id) && (base ? base.has(p.id) : !window.HOY || HOY.si(p.id)) });
      await leerMuertos(CB); if (X !== ctx) return;
      // loot de la escena del mapa: entra solo si la lista está vacía y todavía no se repartió
      const e = es && es.data, l = e && e.loot_id ? G.loots.find(x => x.id == e.loot_id) : null;
      if (l) { const ya = lsEsc()[e.id + ':' + l.id]; G.escOp = { id: e.id, t: e.titulo || '(escena)', l, ya };
        if (!ya && !G.items.length && !num(G.oroI) && !num(G.oroC) && !G.escVista.has(e.id + ':' + l.id)) { G.escVista.add(e.id + ':' + l.id); sumarLoot(l, e.id) } }
      if (it.error) G.msg = it.error.message
    } catch (e) { G.msg = 'No se pudo cargar el botín: ' + ((e && e.message) || e) }
    G.carg = false; pintar()
  }
  // lo que llevaban las criaturas caídas o noqueadas (equipo del bestiario), junto por objeto
  async function leerMuertos(CB) {
    const L = CB.filter(c => c.tipo === 'criatura' && (c.hp <= 0 || Array.isArray(c.estados) && c.estados.some(e => e && e.k === 'inconsciente' && e.nq)) && c.criatura_id != null), ids = [...new Set(L.map(c => c.criatura_id))]; G.muertos = []; if (!ids.length) return;
    const r = await sb.from('criaturas').select('id,equipo:datos->equipo').in('id', ids), M = {};
    L.forEach(c => { const x = (r.data || []).find(z => z.id == c.criatura_id);
      (Array.isArray(x && x.equipo) ? x.equipo : []).forEach(e => { if (!e || !e.n || e.pend) return; const q = cant(e.q), it = (e.iid != null && catDe(e.iid)) || G.cat.find(i => cjNorm(i.nombre) === cjNorm(e.n));
        const k = it ? 'i' + it.id : 'n' + cjNorm(e.n), m = M[k] = M[k] || { k, n: it ? it.nombre : e.n, id: it ? it.id : null, q: 0, de: [] }; m.q = Math.min(99, m.q + q); m.de.push(c.alias || c.nombre) }) });
    G.muertos = Object.values(M)
  }

  /* ---------- lista ---------- */
  function sumarItem(id, nombre, q, modo, extra) {
    const ya = !extra && G.items.find(l => !l.nuevo && !l.bot && String(l.id) === String(id) && l.modo === modo && modo !== 'para');
    if (ya) ya.cant = cant(ya.cant + q); else G.items.push(Object.assign({ k: G.nid++, id, nombre, cant: cant(q), modo, para: '' }, extra || {})); G.pre = null }
  function sumarLoot(l, esc) { const d = l.datos || {}, o = d.oro || {}; if (num(o.monto)) { const c = o.modo === 'cada' ? 'oroC' : 'oroI'; G[c] = String(num(G[c]) + num(o.monto)) }
    (d.items || []).forEach(x => sumarItem(x.id, x.nombre, x.cant || 1, x.modo === 'cada' ? 'cada' : 'repartir')); if (esc != null) G.sc.push(esc + ':' + l.id); G.pre = null }
  const hayAlgo = () => G.items.length || num(G.oroI) || num(G.oroC);
  const lootTxt = l => { const d = l.datos || {}, o = d.oro || {}; return [num(o.monto) ? '🪙 ' + num(o.monto) + (o.modo === 'cada' ? ' a cada uno' : '') : '', ...(d.items || []).map(x => (x.cant > 1 ? x.cant + '× ' : '') + x.nombre)].filter(Boolean).join(', ') || 'vacío' };
  const loteTxt = a => { const m = {}; a.forEach(x => m[x.nombre] = (m[x.nombre] || 0) + 1); return Object.entries(m).map(([n, c]) => (c > 1 ? c + '× ' : '') + n).join(', ') };

  // reparto: oro en partes iguales (lo que sobra, de a 1 a jugadores sorteados) e ítems parejos, igual que en Combate
  function plan() {
    const ids = barajar(selIds()), n = ids.length, por = {}, de = u => por[u] = por[u] || { oro: 0, items: [] }, I = num(G.oroI), C = num(G.oroC);
    if (!hayAlgo()) return { mal: 'Poné algo de oro o agregá ítems.' };
    if (!n && (I || C || G.items.some(l => l.modo !== 'para'))) return { mal: 'Elegí al menos un jugador en 👥 Para quién.' };
    const sin = G.items.filter(l => l.modo === 'para' && !G.pjs.some(p => p.id === l.para)); if (sin.length) return { mal: 'Elegí para quién es: ' + sin.map(l => l.nombre).join(', ') + '.' };
    ids.forEach((u, i) => de(u).oro = C + Math.floor(I / n) + (i < I % n ? 1 : 0));
    const pool = [];
    G.items.forEach(l => { for (let k = 0; k < cant(l.cant); k++) { if (l.modo === 'cada') ids.forEach(u => de(u).items.push(l)); else if (l.modo === 'para') de(l.para).items.push(l); else pool.push(l) } });
    barajar(pool).forEach((l, i) => de(ids[i % n]).items.push(l));
    return { orden: [...ids, ...Object.keys(por).filter(u => !ids.includes(u))], por }
  }

  /* ---------- entregar ---------- */
  async function subir(l) { if (!l.file || l.url) return l.url || '';
    const blob = await X.comprimir(l.file, 800), n = 'suelto-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8) + '.jpg', b = sb.storage.from('items');
    const r = await b.upload(n, blob, { contentType: 'image/jpeg' }); if (r.error) throw r.error; return l.url = b.getPublicUrl(n).data.publicUrl }
  // un ítem suelto para una persona → {m, c} unidades en mochila y cofre, f las que no entraron, e error que no es por lugar
  async function darSuelto(u, l, q) {
    const R = { m: 0, c: 0, f: q, e: '' };
    const uno = async (lug, n) => { const a = { p_user: u, p_nombre: l.nombre, p_desc: l.ds || '', p_lugar: lug, p_cat: l.cat || null, p_rareza: l.rar || 'comun', p_cant: n }; if (l.url) a.p_imagen = l.url;
      const r = await sb.rpc('dm_dar_suelto', a); if (!r.error) { R[lug === 'mochila' ? 'm' : 'c'] += n; R.f -= n; return true }
      if (!/lleno/i.test(r.error.message || '')) R.e = falta(r.error) ? 'para dar ítems creados corré setup_dar3.sql' : (r.error.message || 'error') + (r.error.code ? '' : '; si se cortó la conexión, mirá el Registro antes de reintentar'); return false };
    for (const lug of ['mochila', 'cofre']) { if (!R.f || R.e) break; if (await uno(lug, R.f)) break; if (R.f > 1) while (R.f && !R.e && await uno(lug, 1)); }
    return R
  }
  async function entregar() {
    const P = G.pre; if (!P || G.ocup) return; G.ocup = true; decir('⏳ Entregando…', true);
    const entregas = [], sue = [], inf = {}, de = u => inf[u] = inf[u] || { oro: 0, dado: [], mal: [] }; let dado = false, cortado = '';
    P.orden.forEach(u => { const r = P.por[u], c = r.items.filter(l => !l.nuevo), S = new Map(); r.items.filter(l => l.nuevo).forEach(l => S.set(l, (S.get(l) || 0) + 1));
      if (r.oro || c.length) entregas.push({ user: u, oro: r.oro, items: c.map(l => l.id) }); S.forEach((q, l) => sue.push({ u, l, q })) });
    const bots = G.items.filter(l => l.bot).map(l => l.bot), vuelve = [];
    try {
      for (const s of sue) await subir(s.l);          // las fotos primero: si fallan, todavía no se dio nada
      if (entregas.length) { const r = await sb.rpc('repartir_loot', { p_plan: { entregas } }); if (r.error) throw r.error; dado = true;
        ((r.data && r.data.informe) || []).forEach(x => { const d = de(x.user); d.oro = x.oro || 0; if (x.error) d.mal.push(x.error);
          (x.entregados || []).forEach(e => d.dado.push({ nombre: e.nombre + (e.lugar === 'cofre' ? ' (cofre)' : '') }));
          (x.pendientes || []).forEach(e => { const l = G.items.find(z => !z.nuevo && String(z.id) === String(e.id)), n = l ? l.nombre : e.nombre; d.mal.push(n + ' (' + e.motivo + ')');
            if (/llen/i.test(e.motivo || '')) { const y = vuelve.find(z => z.id === e.id && z.para === x.user); if (y) y.cant++; else vuelve.push({ k: G.nid++, id: e.id, nombre: n, cant: 1, modo: 'para', para: x.user }) } }) }) }
      for (const s of sue) { const R = cortado ? { m: 0, c: 0, f: s.q, e: cortado } : await darSuelto(s.u, s.l, s.q), d = de(s.u); if (R.m || R.c) dado = true; if (R.e) cortado = R.e;
        for (let i = 0; i < R.m; i++) d.dado.push({ nombre: s.l.nombre }); for (let i = 0; i < R.c; i++) d.dado.push({ nombre: s.l.nombre + ' (cofre)' });
        if (R.f) { d.mal.push((R.f > 1 ? R.f + '× ' : '') + s.l.nombre + ' (' + (R.e || 'mochila y cofre llenos') + ')'); vuelve.push(Object.assign({}, s.l, { k: G.nid++, cant: R.f, modo: 'para', para: s.u })) } }
    } catch (e) {
      if (!dado) { G.ocup = false; decir('No se entregó nada: ' + ((e && e.message) || e) + (e && e.code ? '' : '. Si se cortó la conexión, mirá el Registro antes de reintentar.')); return }
      cortado = (e && e.message) || String(e) }
    // desde acá algo se entregó: en la lista queda solo lo que falta, para no darlo dos veces
    if (!dado) { G.ocup = false; G.items = vuelve.length ? vuelve : G.items; G.pre = null; decir('No se entregó nada: ' + (cortado || 'no había lugar en la mochila ni en el cofre') + '.'); return }
    const m = lsEsc(); G.sc.forEach(k => m[k] = Date.now()); try { localStorage.setItem('valdoriaBotinEsc', JSON.stringify(Object.fromEntries(Object.entries(m).slice(-200)))) } catch (e) { }
    if (G.escOp && G.sc.includes(G.escOp.id + ':' + G.escOp.l.id)) G.escOp.ya = Date.now();
    bots.forEach(k => G.botDado.add(k)); Object.assign(G, { items: vuelve, oroI: '', oroC: '', pre: null, sc: [], ocup: false });
    const us = Object.keys(inf);
    G.inf = '<div class="bpre"><b>✅ Botín entregado</b>' + us.map(u => { const d = inf[u]; return '<div class="bl"><b class="bn">' + esc(nomPJ(u)) + '</b><span>' + ([d.oro ? '🪙 +' + d.oro : '', d.dado.length ? esc(loteTxt(d.dado)) : ''].filter(Boolean).join(' · ') || 'nada') + '</span>' + (d.mal.length ? '<span class="bav">⚠ Sin entregar: ' + esc(d.mal.join(', ')) + '</span>' : '') + '</div>' }).join('') +
      (vuelve.length ? '<small>Lo que no se entregó quedó en la lista, para la misma persona, para reintentar.</small>' : '') + '</div>';
    decir(''); try { avPing() } catch (e) { }
    X.diario('loot', 'Botín: ' + us.map(u => { const d = inf[u], t = [d.oro ? d.oro + ' de oro' : '', loteTxt(d.dado)].filter(Boolean).join(', '); return t ? nomPJ(u) + ': ' + t : '' }).filter(Boolean).join(' · '))
  }

  /* ---------- crear un ítem (como el ítem suelto del Panel DM) ---------- */
  async function crearItem() {
    const f = G.nf, n = f.n.trim().slice(0, 120); if (G.ocup) return;
    if (!n) { decir('Escribí el nombre del ítem.'); return }
    if (f.guardar && !f.cat) { decir('Para guardarlo en el catálogo elegí una categoría.'); return }
    if (f.guardar) { G.ocup = true; decir('⏳ Guardando en el catálogo…', true);
      try { const img = await subir(f), r = await sb.from('items').insert({ nombre: n, descripcion: f.ds.trim() || null, precio: 0, categoria: f.cat, rareza: f.rar, imagen: img, datos: {} }).select('id').single(); if (r.error) throw r.error;
        G.cat.push({ id: r.data.id, nombre: n, categoria: f.cat, rareza: f.rar }); sumarItem(r.data.id, n, f.cant, 'repartir') }
      catch (e) { G.ocup = false; decir('No se pudo guardar en el catálogo: ' + ((e && e.message) || e)); return }
      G.ocup = false }
    else sumarItem(null, n, f.cant, 'repartir', { nuevo: true, ds: f.ds.trim(), cat: f.cat, rar: f.rar, file: f.file, url: f.url });
    if (f.pv) URL.revokeObjectURL(f.pv); G.nf = nfVacio(); decir('＋ «' + n + '» está en la lista para repartir' + (f.guardar ? ' y quedó en el catálogo (precio 0)' : '') + '.', true)
  }

  /* ---------- dibujo ---------- */
  const op = (o, v) => Object.entries(o).map(([k, t]) => '<option value="' + k + '"' + (String(v) === k ? ' selected' : '') + '>' + esc(t) + '</option>').join('');
  const det = (k, t, h) => '<details data-ab="' + k + '"' + (G.ab[k] ? ' open' : '') + '><summary>' + t + '</summary>' + h + '</details>';
  function resHtml() { const q = cjNorm(G.q); if (!q && !G.fc) return '<small>Escribí un nombre o elegí una categoría.</small>';
    const r = G.cat.filter(i => (!q || cjNorm(i.nombre).includes(q)) && (!G.fc || i.categoria === G.fc));
    return r.slice(0, 30).map(i => '<div class="bl"><span class="bn">' + esc(i.nombre) + ' <small>' + esc(CATN[i.categoria] || '') + ' · ' + esc(RARN[i.rareza] || '') + '</small></span><button type="button" data-b="add" data-id="' + esc(i.id) + '">＋</button></div>').join('') + (r.length > 30 ? '<small>Mostrando 30 de ' + r.length + ': afiná la búsqueda.</small>' : '') || '<i>Sin resultados.</i>' }
  const resumen = () => { const n = G.items.reduce((s, l) => s + cant(l.cant), 0), o = [num(G.oroI) ? num(G.oroI) : '', num(G.oroC) ? num(G.oroC) + ' c/u' : ''].filter(Boolean).join(' + '); return [o ? '🪙 ' + o : '', n ? n + ' ítem' + (n > 1 ? 's' : '') : ''].filter(Boolean).join(' · ') };
  function botHtml() {
    if (G.carg) return '<p>⏳ Cargando…</p>';
    let h = ''; const E = G.escOp;
    if (E) { const en = G.sc.includes(E.id + ':' + E.l.id); h += '<div class="bl"><span class="bn">🎬 Loot de la escena «' + esc(E.t) + '»: <b>' + esc(E.l.nombre) + '</b> <small>' + esc(lootTxt(E.l)) + '</small></span>' + (en ? '<small>✔ en la lista</small>' : (E.ya ? '<small>ya lo repartiste</small>' : '') + '<button type="button" data-b="esc">＋ Sumar</button>') + '</div>' }
    if (G.muertos.length) h += det('mue', '💀 Lo que llevaban los muertos', '<small>Tildá lo que queda para repartir.</small>' + G.muertos.map(m => { const on = G.items.some(l => l.bot === m.k), da = G.botDado.has(m.k);
      return '<label class="bl"><input type="checkbox" data-bot="' + esc(m.k) + '"' + (on ? ' checked' : '') + (m.id == null ? ' disabled' : '') + '> <span class="bn">' + esc(m.n) + (m.q > 1 ? ' ×' + m.q : '') + ' <small>' + esc([...new Set(m.de)].slice(0, 5).join(', ')) + (m.id == null ? ' · ⚠ ya no está en el catálogo: podés crearlo abajo' : da ? ' · ✅ ya repartido' : '') + '</small></span></label>' }).join(''));
    h += det('gua', '📦 Loots guardados', G.lootErr ? '<i>No se pudieron leer los loots guardados.</i>' : G.loots.length ? '<div class="bres">' + G.loots.map(l => '<div class="bl"><span class="bn"><b>' + esc(l.nombre) + '</b> <small>' + esc(lootTxt(l)) + '</small></span><button type="button" data-b="loot" data-id="' + esc(l.id) + '">＋ Sumar</button></div>').join('') + '</div>' : '<i>Todavía no guardaste loots (se arman en Combate › Loot).</i>');
    h += det('bus', '🔎 Agregar del catálogo', '<div class="bl"><input data-g="q" class="bn" placeholder="Buscar ítem" value="' + esc(G.q) + '" autocomplete="off"><select data-g="fc"><option value="">Todas</option>' + op(CATN, G.fc) + '</select></div><div id="finRes" class="bres">' + resHtml() + '</div>');
    const f = G.nf;
    h += det('cre', '✨ Crear un ítem', '<input data-n="n" maxlength="120" placeholder="Nombre" style="width:100%" value="' + esc(f.n) + '"><textarea data-n="ds" rows="2" placeholder="Descripción" style="width:100%">' + esc(f.ds) + '</textarea>' +
      '<select data-n="cat"><option value="">Sin categoría (no se apila)</option>' + op(CATN, f.cat) + '</select> <select data-n="rar">' + op(RARN, f.rar) + '</select> <label style="display:inline">× <input type="number" data-n="cant" min="1" max="99" value="' + f.cant + '"></label>' +
      '<div class="bl"><span class="bfo"' + (f.pv ? ' style="background-image:url(\'' + esc(f.pv) + '\')"' : '') + '>' + (f.pv ? '' : '📷') + '</span><label class="bn">Foto (opcional) <input type="file" accept="image/*" data-foto="1" style="width:100%"></label>' + (f.file ? '<button type="button" data-b="sinfoto">✖ Quitar foto</button>' : '') + '</div>' +
      '<label class="bl"><input type="checkbox" data-n="guardar"' + (f.guardar ? ' checked' : '') + '> <span class="bn">📚 Guardarlo también en el catálogo <small>(precio 0; bonos, daño y demás se cargan en 📚 Catálogo)</small></span></label><button type="button" data-b="crear">＋ Agregar a la lista</button>');
    h += '<h4>🪙 Oro</h4><div class="bl"><label class="bn"><input type="number" min="0" data-g="oroI" placeholder="0" value="' + esc(G.oroI) + '"> a repartir en partes iguales</label><label class="bn"><input type="number" min="0" data-g="oroC" placeholder="0" value="' + esc(G.oroC) + '"> a cada uno</label></div>';
    h += '<h4>🎒 Lo que se va a repartir</h4>' + (G.items.map(l => '<div class="bl"><b class="bn">' + esc(l.nombre) + (l.nuevo ? ' <small>✨ creado acá</small>' : l.id != null && !catDe(l.id) ? ' <small>⚠ ya no está en el catálogo</small>' : '') + '</b>× <input type="number" min="1" max="99" data-c="' + l.k + '" value="' + l.cant + '" style="width:56px"><select data-m="' + l.k + '">' + op({ repartir: 'Repartir', cada: 'A cada uno', para: 'Para…' }, l.modo) + '</select>' +
      (l.modo === 'para' ? '<select data-p="' + l.k + '"><option value="">¿Quién?</option>' + G.pjs.map(p => '<option value="' + esc(p.id) + '"' + (l.para === p.id ? ' selected' : '') + '>' + esc(p.nombre) + '</option>').join('') + '</select>' : '') + '<button type="button" data-b="quitar" data-id="' + l.k + '" title="Sacar de la lista">✖</button></div>').join('') || '<i>Todavía no agregaste ítems.</i>');
    h += '<h4>👥 Para quién</h4>' + (G.pjs.map(p => { const v = G.vida[p.id]; return '<label class="bl"><input type="checkbox" data-pj="' + esc(p.id) + '"' + (G.sel[p.id] ? ' checked' : '') + '> <span class="bn">' + esc(p.nombre) + '</span><small>' + (G.enC.has(p.id) ? '⚔ ' : '') + (v ? (v.hp > 0 ? '❤ ' : '💀 ') + v.hp + '/' + v.hp_max : 'sin ficha') + '</small></label>' }).join('') || '<i>No hay jugadores.</i>');
    h += '<div id="finPre">' + preHtml() + '</div>';
    return h }
  function preHtml() { const P = G.pre; if (!P) return '<button type="button" data-b="vista" class="bgo">👁 Vista previa</button>';
    return '<div class="bpre"><b>👁 Vista previa</b>' + P.orden.map(u => { const r = P.por[u]; return '<div class="bl"><b class="bn">' + esc(nomPJ(u)) + '</b><span>' + ([r.oro ? '🪙 ' + r.oro : '', r.items.length ? esc(loteTxt(r.items)) : ''].filter(Boolean).join(' · ') || '<i>nada</i>') + '</span></div>' }).join('') +
      '<button type="button" data-b="dar" class="bgo"' + (G.ocup ? ' disabled' : '') + '>✔ Dar el botín</button> <button type="button" data-b="vista"' + (G.ocup ? ' disabled' : '') + '>🎲 Volver a sortear</button></div>' }
  function pintar() { if (!ov || !X) return; const F = X.fin, y = ov.scrollTop, r = document.getElementById('finRes'), ry = r ? r.scrollTop : 0;
    let h = '<h3><span>' + (F ? '🏁 Terminar el combate' : '🎁 Repartir botín') + '</span><button type="button" data-b="cerrar" title="Cerrar">✖</button></h3>';
    if (F && F.pend.length) h += '<div class="bav">⚠ Quedó sin resolver: ' + esc(F.pend.join(', ')) + '. Cerrá esta ventana si querés resolverlo antes.</div>';
    h += G.inf + det('bot', '🎁 Botín' + (F ? ' <small>(opcional)</small>' : '') + ' <small id="finSum">' + esc(resumen()) + '</small>', botHtml());
    h += '<div id="finMsg" class="' + (G.ok ? 'bok' : 'bav') + '">' + esc(G.msg) + '</div>';
    if (F) h += '<div class="bfin">' + (F.muertas.length ? '<label class="bl"><input type="checkbox" data-f="finMu"' + (G.finMu ? ' checked' : '') + '> <span class="bn">Quitar del tablero las criaturas muertas <small>(' + F.muertas.length + ': ' + esc(F.muertas.slice(0, 8).join(', ')) + (F.muertas.length > 8 ? '…' : '') + ')</small></span></label>' : '') +
      (F.efectos ? '<label class="bl"><input type="checkbox" data-f="finEf"' + (G.finEf ? ' checked' : '') + '> <span class="bn">Borrar las áreas 📣 que quedaron en el mapa <small>(' + F.efectos + ')</small></span></label>' : '') +
      '<small>Se quitan todos los combatientes de Combate, con sus estados. Las demás fichas se quedan donde están.</small><br><button type="button" data-b="fin" class="bgo' + (armado() ? ' arm' : '') + '"' + (G.ocup ? ' disabled' : '') + '>' + (armado() ? '✔ ¿Terminar sin dar el botín? Tocá otra vez' : '🏁 Terminar el combate') + '</button></div>';
    ov.firstChild.innerHTML = h; ov.scrollTop = y; const r2 = document.getElementById('finRes'); if (r2) r2.scrollTop = ry }
  const armado = () => Date.now() - G.arm < 5000 && !!hayAlgo();
  function sinPre() { if (G.pre) { G.pre = null; const p = document.getElementById('finPre'); if (p) p.innerHTML = preHtml() } const s = document.getElementById('finSum'); if (s) s.textContent = resumen() }

  /* ---------- eventos ---------- */
  function clic(e) {
    if (e.target === ov) { cerrar(); return }
    const sm = e.target.closest('summary'); if (sm) { const d = sm.parentNode; G.ab[d.dataset.ab] = !d.open; return }
    const b = e.target.closest('[data-b]'); if (!b || b.disabled) return; const k = b.dataset.b, id = b.dataset.id;
    if (k === 'cerrar') { cerrar(); return } if (G.ocup) return; G.msg = ''; if (k !== 'fin') G.arm = 0;
    if (k === 'add') { const i = catDe(id); if (i) sumarItem(i.id, i.nombre, 1, 'repartir'); pintar() }
    else if (k === 'loot') { const l = G.loots.find(x => String(x.id) === id); if (l) { sumarLoot(l); decir('＋ Se sumó «' + l.nombre + '».', true) } }
    else if (k === 'esc') { if (G.escOp) sumarLoot(G.escOp.l, G.escOp.id); pintar() }
    else if (k === 'quitar') { G.items = G.items.filter(l => String(l.k) !== id); G.pre = null; pintar() }
    else if (k === 'crear') crearItem();
    else if (k === 'sinfoto') { if (G.nf.pv) URL.revokeObjectURL(G.nf.pv); Object.assign(G.nf, { file: null, pv: '', url: '' }); pintar() }
    else if (k === 'vista') { const P = plan(); G.pre = P.mal ? null : P; decir(P.mal || '') }
    else if (k === 'dar') entregar();
    else if (k === 'fin') terminar() }
  function escribir(e) { const t = e.target, d = t.dataset;
    if (d.g === 'q') { G.q = t.value; document.getElementById('finRes').innerHTML = resHtml() }
    else if (d.g === 'oroI' || d.g === 'oroC') { G[d.g] = t.value; sinPre() }
    else if (d.c) { const l = G.items.find(x => String(x.k) === d.c); if (l) { l.cant = cant(t.value); sinPre() } }
    else if (d.n && t.type !== 'checkbox') G.nf[d.n] = d.n === 'cant' ? cant(t.value) : t.value }
  function cambiar(e) { const t = e.target, d = t.dataset;
    if (d.g === 'fc') { G.fc = t.value; document.getElementById('finRes').innerHTML = resHtml() }
    else if (d.c) { const l = G.items.find(x => String(x.k) === d.c); if (l) t.value = l.cant }
    else if (d.m) { const l = G.items.find(x => String(x.k) === d.m); if (l) l.modo = t.value; G.pre = null; pintar() }
    else if (d.p) { const l = G.items.find(x => String(x.k) === d.p); if (l) l.para = t.value; sinPre() }
    else if (d.pj) { G.sel[d.pj] = t.checked; sinPre() }
    else if (d.f) G[d.f] = t.checked;
    else if (d.n === 'guardar') G.nf.guardar = t.checked;
    else if (d.bot) { const m = G.muertos.find(x => x.k === d.bot); G.items = G.items.filter(l => l.bot !== d.bot); if (t.checked && m) sumarItem(m.id, m.n, m.q, 'repartir', { bot: m.k }); G.pre = null; pintar() }
    else if (d.foto) { const a = t.files[0]; if (!a) return; if (G.nf.pv) URL.revokeObjectURL(G.nf.pv); Object.assign(G.nf, { file: a, pv: URL.createObjectURL(a), url: '' }); pintar() } }
  async function terminar() {
    if (hayAlgo() && !armado()) { G.arm = Date.now(); decir('Hay botín en la lista que todavía no entregaste.'); setTimeout(() => { if (!armado()) { G.arm = 0; if (!ov.hidden && !G.ocup) pintar() } }, 5100); return }
    G.arm = 0; G.ocup = true; decir('⏳ Terminando…', true); const r = await X.terminar({ muertas: G.finMu, efectos: G.finEf }); G.ocup = false;
    if (r) { decir('No se pudo: ' + r); return }
    G.botDado.clear(); G.muertos = []; G.items = G.items.filter(l => !l.bot); G.pre = null; G.msg = ''; ov.hidden = true }
  return { abrir, cerrar }
})();
