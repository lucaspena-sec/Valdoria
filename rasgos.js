// rasgos.js — rasgos de clase con botón, en el turno del jugador (tablero.html, antes de mipj.js).
// Qué tiene cada uno lo guarda la Ficha en cmbEq.rg (rgLee): mo monje, ta guerrero, as Acción súbita, cc Campeón, am brujo, at ataques por Acción, atu CD de Golpe aturdidor.
// Los usos son las filas de Usos y espacios de la ficha (cmb), buscadas por nombre. Lo que mueve la ficha sin provocar lo hace rasgo_mover (setup_botones.sql).
// El Tablero pone RASGOS.ctx = lo que hace falta de tablero.js. Lo del turno en curso (golpes que quedan, ataques hechos) vive en ST y se olvida al cambiar el turno.
const RASGOS = (() => {
  const nr = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
  const e_ = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const RX = { ki: /^(puntos? de )?(concentracion|ki|chi|enfoque|foco|focus)\b/, me: /^metabolismo/, ta: /tomar aliento|second wind|nuevas? energias?/, as: /accion subita|oleada de accion|action surge/, am: /astucia magica|magical cunning/, bi: /inspiracion bardica|bardic inspiration/, fs: /forma salvaje|wild shape/, rs: /resurgi(r|miento) salvaje|wild resurgence/ };
  const T = { ki: 'puntos de concentración', me: 'Metabolismo', ta: 'Tomar aliento', as: 'Acción súbita', am: 'Astucia mágica', fs: 'Forma salvaje', bi: 'Inspiración bárdica' };
  const EST = { ea: 'arq', ec: 'cal', ed: 'dra' }, ESN = { arq: '🏹 Arquero', cal: '🏆 Cáliz', dra: '🐉 Dragón' };   // ✨ Forma estelar (setup_estelar.sql)
  const LIBRE = ['ta', 'ea', 'ec', 'ed', 'ef', 'r1', 'r2', 'fz', 'fv', 'ib', 'r3'];   // se pueden usar sin combate
  let FL = null, ft = 0;   // 🐾 Forma salvaje (setup_forma.sql): FL = [{id, n, img, d}] las que eligió en su Ficha; false = falta el SQL
  async function formas(forzar) {
    if (FL === false || !forzar && Date.now() - ft < 60000) return; ft = Date.now();
    try { const r = await sb.rpc('formas_lista', {}); if (r.error) { if (X().falta(r.error)) FL = false; return; } const k = ((r.data || {}).k || []).map(Number); FL = ((r.data || {}).l || []).filter(c => k.includes(+c.id)); avisa(); X().pintar(); } catch (e) { }
  }
  let CMB = null, HP = null, ya = false, t0 = 0, ST = {};
  const X = () => R.ctx, yo = () => X() && X().yo();
  try { ST = JSON.parse(localStorage.getItem('valdoriaRas') || '{}'); } catch (e) { ST = {}; }
  const st = () => { const k = X().turno(); if (ST.k !== k) ST = { k, raf: 0, n: 0, as: 0, cr: 0 }; if (!ST.us) ST.us = {}; return ST; };
  const guarda = () => { try { localStorage.setItem('valdoriaRas', JSON.stringify(ST)); } catch (e) { } };
  const avisa = () => { try { document.dispatchEvent(new Event('valdoria-ras')); } catch (e) { } };

  async function cargar(forzar) {
    if (!yo() || !forzar && Date.now() - t0 < 4000) return; t0 = Date.now();
    try { const r = await sb.from('fichas').select('hp,hp_max,cmb:datos->cmb').eq('user_id', yo()).maybeSingle(); if (!r.error && r.data) { CMB = Array.isArray(r.data.cmb) ? r.data.cmb : []; HP = r.data; } } catch (e) { }
  }
  const fila = k => { const i = (CMB || []).findIndex(c => c && RX[k].test(nr(c.n)) && (c.max | 0) > 0); return i < 0 ? null : { i, act: CMB[i].act | 0, max: CMB[i].max | 0 }; };
  async function mover(k, d) {   // d = −1 gasta, +n devuelve
    const u = fila(k); if (!u) return; CMB[u.i].act = Math.max(0, Math.min(u.max, u.act + d));
    const r = await GF.guardar(yo(), { c: [{ i: u.i, d }] }); if (r.error) X().aviso('⚠ No se pudo anotar el uso: ' + r.error.message); else if (r.data && r.data.cmb) CMB = r.data.cmb;
  }
  async function rpc(n, p) { let r; try { r = await sb.rpc(n, p); } catch (e) { r = { error: e }; } if (r.error) throw new Error(n === 'rasgo_mover' && X().falta(r.error) ? 'El DM tiene que correr el SQL de los rasgos con botón.' : r.error.message || String(r.error)); return r.data; }
  async function curar(dado, mas, nom) {
    const r = await rpc('tirar_dano', { p_etiqueta: nom, p_dados: { [dado]: 1 }, p_mod: mas, p_crit: false }), v = await GF.vida(yo(), { d: r.t });
    if (v.error) throw new Error(v.error.message); HP = { ...HP, ...v.data }; return '❤ +' + r.t + ' (' + v.data.hp + '/' + v.data.hp_max + ')';
  }

  // cada botón: k → [ícono, nombre, qué hace, b = gasta la adicional, u = fila de usos que gasta]
  const B = {
    gx: ['👊', 'Golpe extra', 'un golpe desarmado', 1],
    ra: ['👊👊', 'Ráfaga', 'golpes desarmados', 1, 'ki'],
    rt: ['🚪', 'Retirarte', 'te alejás sin que te peguen', 1],
    dp: ['🛡', 'Defensa paciente', 'te retirás y esquivás', 1, 'ki'],
    co: ['🏃', 'Correr', 'tu velocidad de más', 1],
    pv: ['💨', 'Paso del viento', 'corrés y te retirás', 1, 'ki'],
    me: ['✨', 'Metabolismo', 'todos tus puntos y vida, al tirar iniciativa', 0, 'me'],
    ta: ['💚', 'Tomar aliento', '', 1, 'ta'],
    as: ['⚡', 'Acción súbita', 'otra Acción en este turno (no sirve para Magia)', 0, 'as'],
    mc: ['🤲', 'Mano de curación', '', 0, 'ki'],
    av: ['💥', 'Avasallar', 'otro ataque con la misma arma, si hiciste un crítico o lo dejaste en 0', 1],
    em: ['🐂', 'Embestir', 'ataque con los cuernos, si corriste y te moviste 20 pies o más', 1],
    hen: ['🪓', 'Hendir', '', 0],
    ea: ['🏹', 'Arquero', '', 1, 'fs'],
    ec: ['🏆', 'Cáliz', '', 1, 'fs'],
    ed: ['🐉', 'Dragón', '9 o menos vale 10 en concentración y en pruebas de Inteligencia y Sabiduría', 1, 'fs'],
    fl: ['🏹', 'Flecha estelar', '', 1],
    r1: ['🌿', 'Recuperar una Forma salvaje', 'gastando un espacio de conjuro, sin acción', 0],
    r2: ['🌿', 'Espacio de nivel 1', 'a cambio de una Forma salvaje, sin acción · una vez por descanso largo', 0],
    fz: ['🐾', 'Forma salvaje', '', 1, 'fs'],
    fv: ['🙋', 'Volver a tu cuerpo', 'conservás la vida que tenés', 1],
    ib: ['🎵', 'Dar Inspiración', '', 1, 'bi'],
    r3: ['🎵', 'Recuperar un uso', 'gastando un espacio de conjuro, sin acción', 0]
  };
  let CL = null, clt = 0;   // 🎵 compañeros a los que puede inspirar [{id, n, ya}]: los dice la base, porque alcanza con que lo oigan
  async function comp(forzar) {
    if (!forzar && Date.now() - clt < 8000) return; clt = Date.now();
    try { const r = await sb.rpc('bardica_comp'), v = JSON.stringify(CL); if (r.error) { if (X().falta(r.error)) { clt = Date.now() + 9e6; CL = []; } } else CL = r.data || []; if (JSON.stringify(CL) !== v) { avisa(); X().pintar(); } } catch (e) { }
  }
  let PICI = false, PIC3 = false;   // 🎵 eligiendo a quién inspirar, o qué espacio gastar
  let PICR = false;   // 🌿 eligiendo qué espacio gastar
  const esp = () => (CMB || []).map((c, i) => ({ i, c, nv: c && (c.max | 0) > 0 ? X().espacio(c.n) | 0 : 0 })).filter(z => z.nv > 0);
  const tiro = () => X().enCombate() && st().us.arq0 === 1;   // el tiro que viene con la transformación
  let PICK = false;   // 🤲 eligiendo a quién curar
  const enRaf = () => { const s = st(); return s.rk === 'puno' && s.rt > 1 && s.raf > 0; };   // en plena Ráfaga la Mano de curación reemplaza un golpe
  const lista = rg => (rg.mo ? ['gx'].concat(rg.mo > 1 ? ['ra', 'rt', 'dp', 'co', 'pv'] : [], rg.mo > 1 && fila('me') ? ['me'] : [], rg.mm != null ? ['mc'] : []) : []).concat(rg.ta ? ['ta'] : [], rg.as ? ['as'] : []);
  const golpes = rg => rg.mo >= 10 ? 3 : 2;
  function traba(k, rg, a) {   // por qué no se puede ahora ('' = se puede)
    if (k === 'mc') { if (enRaf()) return ''; if (a.a) return 'ya usaste tu Acción (en una Ráfaga reemplaza un golpe)'; }
    if (EST[k]) { const e = X().est(); if (e === EST[k]) return rg.es.x > 1 ? 'es la que tenés' : ''; if (e && rg.es.x > 1) return ''; }
    if (k === 'fl') return a.b && !tiro() ? 'ya usaste la Acción adicional' : '';
    if (k === 'r1') { const f = fila('fs'); return !f ? 'no tenés la fila «Forma salvaje» en Usos' : f.act ? 'solo cuando no te quedan Formas salvajes' : X().enCombate() && st().us.r1 ? 'una vez por turno' : !esp().some(z => z.c.act > 0) ? 'no te quedan espacios' : ''; }
    if (k === 'r3') { const f = fila('bi'); return !f ? 'no tenés la fila «Inspiración bárdica» en Usos' : f.act >= f.max ? 'tenés todos los usos' : !esp().some(z => z.c.act > 0) ? 'no te quedan espacios' : ''; }
    if (k === 'r2') { const f = fila('fs'), r = fila('rs'), e = esp().find(z => z.nv === 1); return r && !r.act ? 'vuelve con un descanso largo' : !f || !f.act ? 'no te quedan Formas salvajes' : !e ? 'no tenés la fila de espacios de nivel 1' : e.c.act >= e.c.max ? 'tenés todos los de nivel 1' : ''; }
    const u = B[k][4] && fila(B[k][4]); if (B[k][4] && !u) return 'no tenés la fila «' + T[B[k][4]] + '» en Usos: 🔎 Revisar, en tu Ficha, la agrega';
    if (u && !u.act) return 'ya no te quedan usos'; if (B[k][3] && a.b) return 'ya usaste la Acción adicional';
    if (k === 'as' && !a.a) return 'primero usá tu Acción'; if (k === 'me' && (fila('ki') || {}).act >= (fila('ki') || {}).max && HP && HP.hp >= HP.hp_max) return 'tenés todos los puntos y la vida llena'; return '';
  }
  const flecha = rg => rg.es.x + 'd8' + (rg.es.m < 0 ? '' : '+') + rg.es.m;
  function boton(k, rg, a, at) {
    const b = B[k], w = traba(k, rg, a), u = b[4] && fila(b[4]), q = k === 'ta' ? '1d10 + ' + rg.ta + (rg.ta > 4 ? ' de vida, y media velocidad sin que te peguen' : ' de vida') : k === 'mc' ? 'cura 1d' + (rg.md || 6) + ' + ' + rg.mm + ' al tocar, ' + (enRaf() ? 'en lugar de un golpe' : 'con tu Acción') : k === 'ra' ? golpes(rg) + ' ' + b[2] : k === 'gx' ? b[2] + ' 1d' + (rg.md || 6) : k === 'ea' ? 'flecha de ' + flecha(rg) + ' radiante a ' + X().pies(60) + ', ahora y en cada turno' : k === 'ib' ? '1d' + rg.ib.d + ' para un compañero a ' + X().pies(60) + ', por si falla algo en la próxima hora' : k === 'ec' ? 'al curar con un espacio, cura ' + flecha(rg) + ' a otro' : k === 'fl' ? flecha(rg) + ' radiante' + (tiro() ? ' · viene con la transformación' : '') : b[2];
    return '<button type="button" ' + (at ? 'data-at="ras" data-k' : 'data-ras') + '="' + k + '"' + (w || ya ? ' disabled' : '') + ' title="' + e_(w || q) + '"><b>' + b[0] + ' ' + b[1] + '</b><small>' + e_(q) + (b[4] ? ' · ' + (b[4] === 'ki' ? k === 'mc' && enRaf() ? 'gratis' : '1 punto' : u ? u.act + '/' + u.max : '') : b[3] && rg.mo ? ' · gratis' : '') + (w && !at ? '<br>⚠ ' + e_(w) : '') + '</small></button>';
  }

  async function ir(k, w0) {
    let a0 = ''; if (k === 'r1') { PICR = !PICR; return X().pintar(); } if (/^r1:/.test(k)) { a0 = k.slice(3); k = 'r1'; PICR = false; }
    if (k === 'mc') { PICK = !PICK; return X().pintar(); } if (/^mc:/.test(k)) { a0 = k.slice(3); k = 'mc'; PICK = false; }
    if (k === 'ib') { PICI = !PICI; PIC3 = false; if (PICI) comp(true); return X().pintar(); } if (/^ib:/.test(k)) { a0 = k.slice(3); k = 'ib'; PICI = false; }
    if (k === 'r3') { PIC3 = !PIC3; PICI = false; return X().pintar(); } if (/^r3:/.test(k)) { a0 = k.slice(3); k = 'r3'; PIC3 = false; }
    let cid = 0; if (/^fz:/.test(k)) { cid = +k.slice(3); k = 'fz'; }
    const f = X().ficha(); if (ya || !f) return; const rg = X().rg(f), enC = X().enCombate(), mio = X().mio(); ya = true; X().pintar();
    try {
      await cargar(true); if (!CMB) throw new Error('No pude leer tu ficha. Probá de nuevo.');
      if (k === 'am') return X().aviso(await astucia(rg, enC));
      if (k === 'ef') { await rpc('forma_estelar', { p_id: f.id, p_k: null }); await X().efectos(); X().aviso('✨ Termina tu Forma estelar.'); try { rtPing('tablero'); } catch (e) { } return; }
      if (!LIBRE.includes(k) && !mio || enC && !mio) throw new Error('Esperá tu turno.');
      if (k === 'cr') { const r = await rpc('rasgo_mover', { p_id: f.id, p_k: 'cr' }); st().cr = 1; guarda(); return X().aviso('🏃 Podés moverte ' + X().pies(r.n | 0) + ' más sin que te peguen.'); }
      const a = X().acc() || {}, w = traba(k, rg, enC ? a : {}); if (w) throw new Error(w[0].toUpperCase() + w.slice(1) + '.');
      const s = enC ? st() : {};
      if (k === 'gx' || k === 'ra') { await X().marcar('b', true); if (k === 'ra') await mover('ki', -1); s.raf = k === 'ra' ? golpes(rg) : 1; s.rt = s.raf; s.rk = 'puno'; guarda(); ya = false; await X().golpear(); return X().aviso((k === 'ra' ? '👊 Ráfaga: tenés ' + s.raf + ' golpes.' : '👊 Golpe extra: un golpe desarmado.') + ' No gastan la Acción.'); }
      if (EST[k]) { const r = await rpc('forma_estelar', { p_id: f.id, p_k: EST[k] }); if (enC) { if (k === 'ea' && !r.gratis) s.us.arq0 = 1; else delete s.us.arq0; guarda(); }
        await cargar(true); await X().efectos(); try { rtPing('tablero'); } catch (e) { }
        if (k === 'ea' && enC && !r.gratis) { ya = false; X().ping(); await X().golpear('arq'); return X().aviso('🏹 Arquero: tocá a quién le tirás la primera flecha. Dura 10 minutos.'); }
        X().aviso('✨ Forma estelar: ' + ESN[EST[k]] + '. Dura 10 minutos' + (r.q != null ? ' · te ' + (r.q === 1 ? 'queda' : 'quedan') + ' ' + r.q + ' de Forma salvaje' : '') + '.'); }
      if (k === 'fz') { const r = await rpc('forma_salvaje', { p_id: f.id, p_cid: cid }); await cargar(true); await X().efectos(); try { rtPing('tablero'); rtPing('combate'); } catch (e) { }
        X().aviso('🐾 Te transformás en ' + r.n + ': +' + r.tmp + ' de vida temporal. Dura ' + r.h + (r.h > 1 ? ' horas' : ' hora') + ' · te ' + (r.q === 1 ? 'queda' : 'quedan') + ' ' + r.q + ' de Forma salvaje.'); }
      if (k === 'fv') { await rpc('forma_salvaje', { p_id: f.id, p_cid: null }); await X().efectos(); try { rtPing('tablero'); rtPing('combate'); } catch (e) { } X().aviso('🙋 Volvés a tu cuerpo.'); }
      if (k === 'fl') { ya = false; return await X().golpear('arq'); }
      if (k === 'r1') { const e = esp().find(z => String(z.i) === a0); if (!e || !(e.c.act > 0)) throw new Error('No te queda ese espacio.'); await cambio([{ i: e.i, d: -1 }, { i: fila('fs').i, d: 1 }]); if (enC) { s.us.r1 = 1; guarda(); } X().aviso('🌿 Recuperaste una Forma salvaje a cambio de un espacio de nivel ' + e.nv + '.'); }
      if (k === 'ib') { const r = await rpc('bardica_dar', { p_pj: a0 }); await cargar(true); await comp(true); await X().efectos(); try { rtPing('inspira'); rtPing('tablero'); } catch (e) { } X().aviso('🎵 Inspiraste a ' + r.n + ': tiene 1d' + r.d + ' durante una hora. Te ' + (r.q === 1 ? 'queda 1 uso.' : 'quedan ' + r.q + ' usos.')); }
      if (k === 'r3') { const e = esp().find(z => String(z.i) === a0); if (!e || !(e.c.act > 0)) throw new Error('No te queda ese espacio.'); await cambio([{ i: e.i, d: -1 }, { i: fila('bi').i, d: 1 }]); X().aviso('🎵 Recuperaste un uso de Inspiración a cambio de un espacio de nivel ' + e.nv + '.'); }
      if (k === 'r2') { const p = [{ i: fila('fs').i, d: -1 }, { i: esp().find(z => z.nv === 1).i, d: 1 }], u = fila('rs'); p.push(u ? { i: u.i, d: -1 } : nueva('Resurgir salvaje')); await cambio(p); X().aviso('🌿 Recuperaste un espacio de nivel 1 a cambio de una Forma salvaje.'); }
      if (k === 'av' || k === 'em' || k === 'hen') { if (k !== 'hen') await X().marcar('b', true); else s.us.hen = 1; s.raf = s.rt = 1; s.rk = k; s.rw = w0 || s.ul || ''; guarda(); ya = false; await X().golpear(k, s.rw); return X().aviso(B[k][0] + ' ' + B[k][1] + ': ' + (k === 'hen' ? 'tocá al otro objetivo, el que está al lado.' : 'este ataque no gasta la Acción.')); }
      if (k === 'mc') { const gr = enRaf(), r = await rpc('conjuro_dar', { p: { fa: f.id, n: 'Mano de curación', k: 'cura', dd: { [rg.md || 6]: 1 }, dm: Math.max(0, rg.mm), obj: [{ id: a0 }] } });
        if (r.conf) throw new Error(r.conf.join(' ')); if (gr) { s.raf--; guarda(); } else { await mover('ki', -1); await X().marcar('a', true); }
        const z = (r.l || [])[0] || {}; X().aviso('🤲 Mano de curación: ' + (z.pend ? 'el DM confirma la cura de ' + r.t + '.' : '+' + (z.cur != null ? z.cur : r.t) + ' de vida' + (z.n ? ' a ' + z.n : '') + '.')); }
      if (k === 'rt') { await rpc('tablero_retirar', { p_id: f.id, p_k: 'b', p_on: true }); X().aviso('🚪 Podés alejarte sin que te peguen.'); }
      if (k === 'co') { const r = await rpc('tablero_correr', { p_id: f.id, p_k: 'b', p_on: true, p_modo: X().modo(f) }); X().aviso('🏃 Corrés: +' + X().pies(r.n | 0) + '.'); }
      if (k === 'dp') { await rpc('rasgo_mover', { p_id: f.id, p_k: 'dp' }); await mover('ki', -1); X().aviso('🛡 Defensa paciente: te alejás sin que te peguen y te atacan con desventaja hasta tu próximo turno.'); }
      if (k === 'pv') { const r = await rpc('rasgo_mover', { p_id: f.id, p_k: 'pv', p_modo: X().modo(f) }); await mover('ki', -1); X().aviso('💨 Paso del viento: +' + X().pies(r.n | 0) + ' y nadie te pega al alejarte. Tu salto vale el doble.'); }
      if (k === 'me') { const u = fila('ki'), t = await curar(rg.md || 6, rg.mo, 'Metabolismo'); await mover('me', -1); if (u && u.max > u.act) await mover('ki', u.max - u.act); X().aviso('✨ Recuperaste todos tus puntos y ' + t + '.'); }
      if (k === 'ta') { if (HP && HP.hp <= 0) throw new Error('Estás en 0: no podés usarlo.'); const t = await curar(10, rg.ta, 'Tomar aliento'); await mover('ta', -1); let m = '';
        if (enC) { await X().marcar('b', true); if (rg.ta > 4) try { const r = await rpc('rasgo_mover', { p_id: f.id, p_k: 'ta' }); if (r.n) m = ' Además te movés ' + X().pies(r.n) + ' más sin que te peguen.'; } catch (e) { m = ' (' + e.message + ')'; } }
        X().aviso('💚 Tomás aliento: ' + t + '.' + m); }
      if (k === 'as') { await X().marcar('a', false); await mover('as', -1); s.as = (s.as | 0) + 1; guarda(); X().aviso('⚡ Acción súbita: tenés otra Acción en este turno.'); }
      if (enC) X().ping();
    } catch (e) { X().aviso('⚠ ' + (e.message || e)); } finally { ya = false; avisa(); X().refrescar(); }
  }
  // varios cambios juntos en Usos y espacios; nueva() = la fila de un rasgo que se usa una vez por descanso largo y todavía no está
  async function cambio(p) { const r = await GF.guardar(yo(), { c: p }); if (r.error) throw new Error(r.error.message); if (r.data && r.data.cmb) CMB = r.data.cmb; }
  function nueva(n) { let j = CMB.findIndex(z => !z || !String(z.n || '').trim()); if (j < 0) j = CMB.length; if (j > 14) throw new Error('No te queda lugar en Usos para anotar ' + n + '.'); return { i: j, s: { n, max: 1, act: 0, r: 'l' } }; }
  // 🌑 Astucia mágica: un rito de 1 minuto que devuelve la mitad de los espacios de pacto
  async function astucia(rg, enC) {
    if (enC) throw new Error('Astucia mágica lleva 1 minuto: usala fuera del combate.');
    let i = -1, nv = 0; CMB.forEach((c, j) => { const n = c && (c.max | 0) > 0 ? X().espacio(c.n) | 0 : 0; if (n > nv) { nv = n; i = j; } });
    if (i < 0) throw new Error('No encuentro tus espacios de pacto en Usos y espacios.');
    const c = CMB[i], u = fila('am'), n = Math.min((c.max | 0) - (c.act | 0), rg.am >= 20 ? c.max | 0 : Math.ceil((c.max | 0) / 2));
    if (u && !u.act) throw new Error('Ya usaste Astucia mágica: vuelve con un descanso largo.'); if (n <= 0) throw new Error('Tenés todos tus espacios de pacto.');
    const p = [{ i, d: n }]; if (u) p.push({ i: u.i, d: -1 });
    else p.push(nueva('Astucia mágica'));
    await cambio(p);
    return '🌑 Astucia mágica: recuperaste ' + n + (n > 1 ? ' espacios' : ' espacio') + ' de pacto.';
  }

  function bardo(rg, a) {
    const u = fila('bi'), L = CL || [], w = traba('ib', rg, a);
    return '<div class="rasKi">Inspiración bárdica <b>' + (u ? u.act + '</b>/' + u.max : '—</b>') + '</div><div class="rasL">' + ['ib'].concat(rg.ib.u ? ['r3'] : []).map(k => boton(k, rg, a)).join('') + '</div>' +
      (PICI && !w ? '<div class="rasN">🎵 ¿A quién inspirás?</div><div class="atM">' + (L.map(z => '<button type="button" data-ras="ib:' + e_(z.id) + '"' + (ya || z.ya ? ' disabled title="Ya tiene un dado"' : '') + '>' + e_(z.n) + (z.ya ? ' 🎵' : '') + '</button>').join('') || !CL && '<i>Cargando…</i>' || '<small>No hay ningún compañero a ' + X().pies(60) + ' o menos.</small>') + '</div>' : '') +
      (PIC3 && !traba('r3', rg, a) ? '<div class="rasN">¿Qué espacio gastás?</div><div class="atM">' + esp().filter(z => z.c.act > 0).map(z => '<button type="button" data-ras="r3:' + z.i + '">Nivel ' + z.nv + ' (' + z.c.act + ')</button>').join('') + '</div>' : '');
  }
  function druida(rg, a) {
    const e = rg.es && X().est(), u = fila('fs'); let h = '<div class="rasKi">Forma salvaje <b>' + (u ? u.act + '</b>/' + u.max : '—</b>') + (e ? ' · ✨ <b>' + ESN[e] + '</b> <button type="button" data-ras="ef"' + (ya ? ' disabled' : '') + ' title="Terminar la Forma estelar (gratis)">✖ Terminar</button>' : '') + '</div>';
    if (rg.es) h += (e === 'arq' ? '<div class="rasL">' + boton('fl', rg, a) + '</div>' : '') + '<div class="rasN">✨ Forma estelar' + (e ? rg.es.x > 1 ? ': cambiar gratis' : ': volver a usarla' : '') + '</div><div class="rasL">' + ['ea', 'ec', 'ed'].map(k => boton(k, rg, a)).join('') + '</div>';
    if (FL !== false && rg.dr >= 2) { const z = X().forma(), w = traba('fz', rg, a); formas();
      const H = '<div class="rasN">🐾 Forma salvaje' + (z ? ': sos ' + e_(z.n) + ' · CA ' + e_(z.d.ca) : '') + '</div>' + (z ? '<div class="rasL">' + boton('fv', rg, a) + '</div>' : '') +
        (!FL ? '<i>Cargando…</i>' : !FL.length ? '<small>Elegí tus bestias en la <a href="ficha.html" target="_blank" rel="noopener">Ficha PJ</a> › Combate › 🐾 Forma salvaje.</small>' : (w ? '<small>⚠ ' + e_(w[0].toUpperCase() + w.slice(1)) + '</small>' : '') + '<div class="rasL rasF">' + FL.filter(c => !z || +c.id !== +z.cid).map(c =>
          '<button type="button" data-ras="fz:' + c.id + '"' + (w || ya ? ' disabled' : '') + '>' + (c.img ? '<img src="' + e_(c.img) + '" alt="" onerror="this.remove()">' : '') + '<span><b>' + e_(c.n) + '</b><small>CA ' + e_(c.d.ca) + ' · ' + e_(X().texto(c.d.vel || '')) + '</small></span></button>').join('') + '</div>'); if (z) { const i = h.indexOf('</div>') + 6; h = h.slice(0, i) + H + h.slice(i); } else h += H; }   // transformada, volver va primero
    if (rg.dr >= 5) h += '<div class="rasN">🌿 Resurgir salvaje</div><div class="rasL">' + ['r1', 'r2'].map(k => boton(k, rg, a)).join('') + '</div>' + (PICR && !traba('r1', rg, a) ? '<div class="rasN">¿Qué espacio gastás?</div><div class="atM">' + esp().filter(z => z.c.act > 0).map(z => '<button type="button" data-ras="r1:' + z.i + '">Nivel ' + z.nv + ' (' + z.c.act + ')</button>').join('') + '</div>' : '');
    return h;
  }

  const R = {
    ctx: null, cargar, ir, golpes,
    comp: () => { comp(); return CL || []; }, bajo: () => { const L = esp().filter(z => z.c.act > 0).sort((x, y) => x.nv - y.nv); return L[0] ? { i: L[0].i, nv: L[0].nv } : null; },
    hay: rg => !!(rg && (rg.ib || rg.mo || rg.ta || rg.es || rg.dr >= 5 || rg.dr >= 2 && FL !== false)),
    formas: () => { if (FL !== false) formas(); return FL || []; }, forma: () => X() ? X().forma() : null, olvida() { ft = 0; },
    est: () => X() ? X().est() : null, nomEst: k => ESN[k] || '', flecha,
    puntos: () => { const u = fila('ki'); return u ? u.act : null; },
    gastar: (k, n) => cargar(true).then(() => mover(k, -(n || 1))).then(() => { avisa(); X().refrescar(); }),
    html() {
      const f = X().ficha(), rg = f && X().rg(f); if (!rg || !CMB) { cargar(true).then(() => X().pintar()); return '<i>Cargando…</i>'; }
      const a = X().acc() || {}, u = fila('ki');
      return (rg.mo > 1 && u ? '<div class="rasKi">Concentración <b>' + u.act + '</b>/' + u.max + (rg.atu ? ' <small>· 💫 Golpe aturdidor se elige al tirar el daño</small>' : '') + '</div>' : '') + (rg.ib ? bardo(rg, a) : '') + (rg.es || rg.dr >= 2 ? druida(rg, a) : '') + '<div class="rasL">' + lista(rg).map(k => boton(k, rg, a)).join('') + '</div>' + (PICK && rg.mm != null && !traba('mc', rg, a) ? '<div class="rasN">🤲 ¿A quién tocás?</div><div class="atM">' + X().cerca().map(z => '<button type="button" data-ras="mc:' + e_(z.id) + '">' + e_(z.n) + '</button>').join('') + '</div>' : '');
    },
    // en ⚔ Atacar: los golpes de la adicional y cuántos ataques van
    enAtaque(f, dis) {
      const rg = X().rg(f); if (!X().mio()) return ''; const s = st(), a = X().acc() || {}, tot = (rg.at || 1) * (1 + (s.as | 0)); let h = '';
      if (s.raf > 0) h += '<div class="rasN">' + (s.rk && s.rk !== 'puno' ? B[s.rk][0] : '👊') + ' ' + (s.rt > 1 ? 'Ráfaga: golpe ' + (s.rt - s.raf + 1) + ' de ' + s.rt : s.rk && s.rk !== 'puno' ? B[s.rk][1] + ': 1 ataque' : 'Golpe extra') + ' <small>(' + (s.rk === 'em' ? 'con los cuernos' : s.rk && s.rk !== 'puno' ? 'con ' + e_(s.rw) + (s.rk === 'hen' ? ', sin sumar el modificador' : '') : 'solo desarmado') + ')</small></div>';
      else if (tot > 1) h += '<div class="rasN">' + (s.n < tot ? '⚔ Ataque ' + (s.n + 1) + ' de ' + tot : '✔ Ya hiciste tus ' + tot + ' ataques') + '</div>';
      if (rg.mo && !(s.raf > 0) && !a.b) { if (!CMB) cargar(true).then(() => X().pintar()); else h += '<div class="rasL">' + ['gx'].concat(rg.mo > 1 ? ['ra'] : []).map(k => boton(k, rg, a, 1)).join('') + '</div>'; }
      const mas = [].concat(!(s.raf > 0) && !a.b && rg.av && s.n > 0 && s.ul ? ['av'] : [], !(s.raf > 0) && !a.b && rg.emb && X().corrio() ? ['em'] : []);
      if (mas.length) h += '<div class="rasL">' + mas.map(k => boton(k, rg, a, 1)).join('') + '</div>';
      if (rg.es && X().est() === 'arq' && (tiro() || !a.b)) h += '<div class="rasL">' + boton('fl', rg, a, 1) + '</div>';
      if (rg.as && s.n >= tot && a.a) { if (!CMB) cargar(true).then(() => X().pintar()); else if ((fila('as') || {}).act) h += '<div class="rasL">' + boton('as', rg, a, 1) + '</div>'; }
      return h;
    },
    // ¿este golpe es de la Ráfaga o del golpe extra? (no gasta la Acción)
    extra: (f, w) => X().mio() && st().raf > 0 && R.sirve(st().rk, st().rw, w), rk: () => st().rk || 'puno',
    // la flecha del Arquero: el primer tiro ya lo pagó la transformación; después, la Acción adicional → true si hay que marcarla
    flechaPaga() { const s = st(); if (s.us.arq0 === 1) { s.us.arq0 = 2; guarda(); return false; } return true; }, tiro,
    sirve: (rk, rw, w) => rk === 'arq' ? w.rg === 'arq' : rk === 'em' ? /cuerno/i.test(w.n || '') : rk === 'av' || rk === 'hen' ? w.n === rw : R.puno(w), puno: w => !!w && (!!w.u || /pu[nñ]o|desarmad|patada/i.test(w.n || '')),
    ataque(ex, w) { const s = st(); if (ex) s.raf--; else { s.n++; if (w && !w.u && w.al && w.al.me > 0) s.ul = w.n; } guarda(); },
    // extras al pegar (exLista de tablero.js): us() = los ya usados en este turno; tiene() = cuántos quedan (null = todavía no se leyó); cobrar() = el golpe pegó
    us: () => X().enCombate() ? st().us : {},
    uso(L, on) { const u = st().us; L.forEach(k => { if (on) u[k] = 1; else delete u[k]; }); guarda(); },
    tiene: k => { if (!CMB) return null; const u = fila(k); return u ? u.act : 0; },
    async cobrar(L) { await cargar(true); for (const k of L) if (k === 'b') await X().marcar('b', true); else await mover(k, -1); avisa(); X().refrescar(); },
    // Colegio de las Espadas: 10 pies de más al usar la Acción de Atacar (una vez por turno)
    async pasos() { const s = st(), f = X().ficha(); if (s.us.es || !f) return; s.us.es = 1; guarda(); try { await rpc('rasgo_mover', { p_id: f.id, p_k: 'es' }); X().refrescar(); } catch (e) { } },
    quedan(f) { const rg = X().rg(f), s = st(), tot = (rg.at || 1) * (1 + (s.as | 0)); return s.raf > 0 || s.n > 0 && s.n < tot; },
    critico: f => !!X().rg(f).cc && X().mio() && !st().cr,

    // botón para la fila de Usos (🎒 Usar y Mi ficha)
    deFila: n => RX.ta.test(nr(n)) ? 'ta' : RX.am.test(nr(n)) ? 'am' : RX.fs.test(nr(n)) ? 'fs' : RX.bi.test(nr(n)) ? 'bi' : ''
  };
  return R;
})();
