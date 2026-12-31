// antes.js — ✅ Antes de jugar (Panel DM): repasa jugadores, mesa y sesión, y dice qué falta con un enlace para arreglarlo. Solo lee, sin SQL propio.
// Se carga al abrir el cuadro #anBox (o con dm.html?antes=1, o ?antes=<id de la sesión>). Usa CLASES (clases.js) y HOY (hoy.js).
window.ANTES = (() => {
  const IC = { mal: '⛔', av: '⚠', ok: '✔', inf: 'ℹ' }; let D = null, SEL = null, va = false, ROL = null;
  const li = (s, h, b) => ({ s, h, b }), a = (u, t) => '<a class="btn anB" href="' + u + '">' + t + '</a>', nums = (n, u, v) => n + ' ' + (n === 1 ? u : v);
  // lo que falta en la ficha de un jugador
  function pj(x, f, g) {
    const L = [], d = f || {};
    if (x.va) return [li('mal', 'La ficha está vacía.' + (x.ot ? ' Tiene ' + nums(x.ot, 'personaje más', 'personajes más') + ': que elija el suyo con 🔄 Personaje.' : ' Que la complete en Ficha PJ.'))];
    const U = (Array.isArray(d.cmb) ? d.cmb : []).filter(c => c && String(c.n || '').trim() && +c.max > 0), gas = U.filter(c => c.r !== 'm' && +c.act < +c.max), her = x.hp != null && x.hp < x.mx;
    if (x.hp != null && x.hp <= 0) L.push(li('mal', 'Está en 0 PG.')); else if (her) L.push(li('av', 'Está herido: ' + x.hp + ' de ' + x.mx + ' PG.'));
    if (gas.length) L.push(li('av', 'Le faltan usos: ' + esc(gas.map(c => c.n + ' ' + c.act + '/' + c.max).join(', ')) + '.'));
    if (her || gas.length) L.push(li('inf', 'Si ya descansaron, que toque ☀ Descanso largo en su Ficha.'));
    const n = Math.max(1, Math.min(20, parseInt(d.nivel) || 1)), z = CLASES.lanza(CLASES.de(d.clase || ''), d.sub || '');
    if (z) {
      const nec = CLASES.espacios(z, n), hay = new Set(U.map(c => CLASES.slotNv(c.n)).filter(Boolean)), pacto = z.tipo === 'pact' && U.some(c => /pacto|pact/.test(CLASES.nr(c.n)));
      const fal = pacto ? [] : nec.map((m, i) => [m, i + 1]).filter(([m, i]) => m > 0 && !hay.has(i));
      if (fal.length) L.push(li('mal', 'No tiene cargados sus espacios de conjuro: le ' + (fal.length === 1 && fal[0][0] === 1 ? 'falta ' : 'faltan ') + fal.map(([m, i]) => m + ' de nivel ' + i).join(', ') + '. Se cargan en Ficha › Combate › Usos y espacios.'));
      if (Array.isArray(d.conjuros) && nec.length) { if (!d.conjuros.length) L.push(li('av', 'No tiene conjuros en la ficha.')); else if (!d.conjuros.some(c => c && c.prep)) L.push(li('av', 'No marcó ningún conjuro como preparado.')) }
    }
    if (typeof d.inib !== 'number' || !d.prb) L.push(li('av', 'Que abra su Ficha PJ una vez: así se guardan su iniciativa y sus tiradas.'));
    if (g && g.su) L.push(li('av', 'Tiene pendiente subir de nivel.')); if (g && g.de) L.push(li('inf', 'Todavía no escribió su diario de la última sesión.'));
    return L;
  }
  function mesa() {
    const L = [], c = D.cmb, e = D.est, s = e && D.esc.find(x => x.id === e.escena_id), on = HOY.l.filter(x => x.on).length;
    L.push(ROL.dirige ? li('ok', 'La mesa la dirigís vos.') : li('mal', 'La mesa la dirige ' + esc(ROL.director_nombre || 'otro DM') + '.' + (ROL.dm ? ' Recuperala acá abajo, en «Mesa dirigida por».' : '')));
    if (HOY.ok) L.push(li(on ? 'ok' : 'mal', nums(on, 'jugador marcado', 'jugadores marcados') + ' para hoy, de ' + HOY.l.length + '.', '<button type="button" data-hoy></button>'));
    if (c && c.activo) L.push(li('av', 'Quedó un combate abierto (ronda ' + c.ronda + ').', a('combate.html', '⚔ Verlo'))); else if (D.nc) L.push(li('av', nums(D.nc, 'combatiente preparado', 'combatientes preparados') + ' de antes.', a('combate.html', '⚔ Verlos')));
    if (e && e.mostrando) L.push(li('inf', 'Los jugadores están viendo la escena «' + esc(s ? s.titulo || 'sin título' : '?') + '».', a('dm-escenarios.html' + (s ? '?esc=' + s.id : ''), '🎬 Verla')));
    if (D.tab) { const m = D.map.find(x => x.id === D.tab.mapa_id); L.push(li('inf', 'En el Tablero está ' + (m ? 'el mapa «' + esc(m.n) + '»' : 'un mapa sin guardar') + (D.tab.activo ? ', a la vista de los jugadores.' : ', escondido.'), a('tablero.html', '🗺 Verlo'))) }
    if (D.ini && D.ini.sc) L.push(li('inf', esc(D.ini.sc.n || 'El cronista') + ' todavía no publicó la crónica «' + esc(D.ini.sc.t || '') + '».'));
    return L;
  }
  const kit = (l, t, s) => l.length ? [li(s || 'av', t + ' ' + l.slice(0, 8).map(x => '<a href="dm-escenarios.html?esc=' + x.id + '">' + esc(x.titulo || 'sin título') + '</a>').join(', ') + (l.length > 8 ? ' y ' + (l.length - 8) + ' más' : '') + '.')] : [];
  function sesion(id) {
    const E = D.esc.filter(x => x.escenario_id === id), L = []; if (!E.length) return [li('mal', 'Esta sesión no tiene escenas.')];
    const bq = s => Array.isArray(s.bloques) ? s.bloques : [], enc = s => D.enc.find(x => x.id === s.encuentro_id), mp = s => D.map.find(m => m.e === s.id), lv = s => Array.isArray(s.lleva) ? s.lleva : [];
    E.forEach(s => bq(s).filter(b => b && b.f && String(b.x || '').trim()).forEach(b => L.push(...kit([s], '📌 Pendiente (' + esc(String(b.x).replace(/\s*\n\s*/g, ' · ').slice(0, 160)) + ') en', 'av'))));
    L.push(...kit(E.filter(s => !s.imagen && !bq(s).some(b => b && b.f)), 'Sin foto:'), ...kit(E.filter(s => !bq(s).some(b => b && String(b.x || '').trim())), 'Sin nada escrito:'),
      ...kit(E.filter(s => s.encuentro_id && !enc(s)), 'El encuentro ya no existe:', 'mal'), ...kit(E.filter(s => { const e = enc(s); return e && ((e.datos || {}).criaturas || []).some(c => !D.cri.has(+c.cid)) }), 'El encuentro usa criaturas borradas del bestiario:', 'mal'),
      ...kit(E.filter(s => { const e = enc(s), r = e && DIFI.mide((e.datos || {}).criaturas); return r && r.N.length && r.n === 3 }), '💀 El encuentro es más que alto para los que juegan hoy:'),
      ...kit(E.filter(s => enc(s) && !mp(s)), 'Tiene encuentro pero no mapa:'), ...kit(E.filter(s => s.loot_id && !D.loo.has(s.loot_id)), 'El botín ya no existe:', 'mal'), ...kit(E.filter(s => lv(s).some(c => !D.esc.some(x => x.id === c.e))), 'Lleva a una escena borrada:'));
    if (!L.length) L.push(li('ok', 'No le falta nada a ninguna escena.'));
    const n = f => E.filter(f).length; L.push(li('inf', nums(E.length, 'escena', 'escenas') + ': ' + n(mp) + ' con mapa, ' + n(enc) + ' con encuentro, ' + n(s => s.loot_id) + ' con botín y ' + n(s => lv(s).length) + ' con caminos.', a('dm-escenarios.html?ses=' + id, '🎬 Abrirla')));
    return L;
  }
  // 🃏 el mazo (setup_mazo.sql): lo que quedó abierto y las cartas que pegan con esta sesión o con los de hoy
  function mazo(id) {
    const C = D.esc.filter(x => x.carta), nr = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase(), L = [], lu = new Set(D.esc.filter(x => id && x.escenario_id === id).map(x => nr(x.lugar)).filter(Boolean)), hoy = new Map(HOY.l.filter(x => x.on).map(x => [x.id, x.n]));
    if (!C.length) return L;
    const q = x => '<a href="dm-escenarios.html?esc=' + x.id + '">' + esc(x.titulo || 'sin título') + '</a>' + (x.carta.pj ? ' <small>👤 ' + esc(hoy.get(x.carta.pj) || x.carta.n || 'un personaje') + '</small>' : '') + (x.lugar ? ' <small>📍 ' + esc(x.lugar) + '</small>' : '') + (x.carta.s ? ' <small>' + x.carta.s.slice(8, 10) + '/' + x.carta.s.slice(5, 7) + '</small>' : ''),
      l = (t, A) => A.length && L.push(li('inf', t + '<br>' + A.slice(0, 10).map(x => '· ' + q(x)).join('<br>') + (A.length > 10 ? '<br>… y ' + (A.length - 10) + ' más' : ''))), M = C.filter(x => x.carta.e === 'mazo');
    l('🧵 Quedaron abiertas: ¿alguna vuelve hoy?', C.filter(x => x.carta.e === 'abierta').sort((p, z) => String(p.carta.s || '').localeCompare(String(z.carta.s || ''))));
    const P = M.filter(x => x.lugar ? lu.has(nr(x.lugar)) : hoy.has(x.carta.pj)).sort((p, z) => !!z.lugar - !!p.lugar);
    if (P.length) L.push(li('inf', '<details><summary>' + nums(P.length, 'carta pega', 'cartas pegan') + ' con esta sesión o con los que juegan hoy</summary>' + P.map(x => '· ' + q(x)).join('<br>') + '</details>'));
    L.push(li('inf', nums(M.length, 'carta', 'cartas') + ' sin salir en el mazo.', a('dm-escenarios.html?mazo=1', '🃏 Abrirlo'))); return L;
  }
  function elegida() {   // la próxima con fecha; si no hay, la última que se tocó y no se jugó
    const V = D.ses.filter(x => !x.banco && x.estado !== 'jugada' && x.estado !== 'arch'), hoy = new Date(Date.now() - 432e5).toISOString().slice(0, 10), F = V.filter(x => x.fecha && String(x.fecha).slice(0, 10) >= hoy).sort((p, q) => String(p.fecha).localeCompare(String(q.fecha)));
    return (F[0] || V.sort((p, q) => q.id - p.id)[0] || {}).id || null;
  }
  const lista = L => '<ul class="anL">' + L.map(x => '<li class="' + x.s + '"><span>' + IC[x.s] + '</span><div>' + x.h + (x.b ? ' ' + x.b : '') + '</div></li>').join('') + '</ul>';
  function pintar() {
    const box = document.getElementById('anIn'), cnt = document.getElementById('anCnt'); if (!D) return;
    const M = mesa(), P = D.fic ? HOY.l.filter(x => x.on).map(x => [x, pj(x, D.fic[x.id], ((D.ini || {}).gr || []).find(g => g.id === x.id))]) : [], S = SEL ? sesion(SEL) : [li('av', 'No hay ninguna sesión por jugar.', a('dm-escenarios.html', '🎬 Crear una'))];
    const Z = mazo(SEL), T = [...M, ...P.flatMap(p => p[1]), ...S], c = k => T.filter(x => x.s === k).length, f = d => d ? ' (' + String(d).slice(8, 10) + '/' + String(d).slice(5, 7) + ')' : '';
    cnt.textContent = c('mal') || c('av') ? '⛔ ' + c('mal') + ' · ⚠ ' + c('av') : '✔ Todo listo';
    const sel = D.ses.filter(x => !x.banco && (x.id === SEL || x.estado !== 'jugada' && x.estado !== 'arch'));
    box.innerHTML = '<div class="anH"><small>⛔ conviene arreglarlo antes · ⚠ para mirar · ℹ para saber</small><button type="button" data-an="re">🔄 Revisar de nuevo</button></div><h4>🎲 La mesa</h4>' + lista(M) +
      (D.fic ? '<h4>🧙 Los que juegan</h4>' + (P.map(([x, L]) => '<b>' + esc(x.n) + '</b>' + (x.n !== x.u ? ' <small>' + esc(x.u) + '</small>' : '') + lista(L.length ? L : [li('ok', 'Listo para jugar.')])).join('') || '<p><i>No hay nadie marcado para hoy.</i></p>') : '') +
      '<h4>🎬 La sesión</h4>' + (sel.length > 1 ? '<select data-an="ses" aria-label="Sesión">' + sel.map(x => '<option value="' + x.id + '"' + (x.id === SEL ? ' selected' : '') + '>' + esc(x.nombre) + f(x.fecha) + '</option>').join('') + '</select>' : sel.length ? '<b>' + esc(sel[0].nombre) + f(sel[0].fecha) + '</b>' : '') + lista(S) + (Z.length ? '<h4>🃏 El mazo</h4>' + lista(Z) : '');
    HOY.pintar();
  }
  async function cargar() {
    if (va) return; va = true; const box = document.getElementById('anIn'); if (!D) box.innerHTML = '<p><i>Revisando…</i></p>';
    try {
      const rl = await sb.rpc('mi_rol'); if (rl.error) throw rl.error; ROL = rl.data || {}; const dir = !!ROL.dirige, q = t => sb.from(t), nada = Promise.resolve({ data: null });
      const [, , se, es, en, lo, cr, mp, ce, nc, et, tb, ini, fi] = await Promise.all([DIFI.cargar(true), HOY.cargar(), q('escenarios').select('*'), q('escenas').select('*').order('orden'), q('encuentros').select('id,datos'), q('loots').select('id'), q('criaturas').select('id'), sb.rpc('tablero_mapas_lista2').then(r => r.error ? sb.rpc('tablero_mapas_lista') : r),
        q('combate_estado').select('activo,ronda').eq('id', 1).maybeSingle(), dir ? q('combatientes').select('id') : nada, q('escenario_estado').select('escena_id,mostrando').eq('id', 1).maybeSingle(), dir ? q('tablero_estado').select('mapa_id,activo').eq('id', 1).maybeSingle() : nada, sb.rpc('inicio_ver'),
        dir ? q('fichas').select('user_id,clase:datos->>clase,sub:datos->>sub,nivel:datos->>nivel,cmb:datos->cmb,prb:datos->prb,inib:datos->inib,conjuros:datos->conjuros') : nada]);
      const mal = se.error || es.error || fi.error; if (mal) throw mal;
      D = { ses: se.data || [], esc: es.data || [], enc: en.data || [], loo: new Set((lo.data || []).map(x => x.id)), cri: new Set((cr.data || []).map(x => x.id)), map: (mp.data && mp.data.maps) || [], cmb: ce.data, nc: (nc.data || []).length, est: et.data, tab: tb.data, ini: ini.data, fic: fi.data ? Object.fromEntries(fi.data.map(x => [x.user_id, x])) : null };
      if (!D.ses.some(x => x.id === SEL)) SEL = elegida(); pintar();
    } catch (e) { box.innerHTML = '<p class="err">No se pudo revisar: ' + esc(e.message || e) + '</p><button type="button" data-an="re">🔄 Probar de nuevo</button>' } va = false;
  }
  function iniciar() {
    const b = document.getElementById('anBox'), p = new URLSearchParams(location.search).get('antes'); b.style.display = '';
    b.addEventListener('toggle', () => { if (b.open) cargar() }); b.addEventListener('click', e => { if (e.target.closest('[data-an=re]')) cargar() }); b.addEventListener('change', e => { if (e.target.dataset.an === 'ses') { SEL = +e.target.value; pintar() } });
    HOY.oyentes.push(() => { if (b.open) pintar() }); document.addEventListener('visibilitychange', () => { if (!document.hidden && b.open) cargar() });
    if (p) { if (+p > 1) SEL = +p; b.open = true; b.scrollIntoView({ block: 'start' }) }
  }
  return { iniciar };
})();
