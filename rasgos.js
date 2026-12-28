// rasgos.js — rasgos de clase con botón, en el turno del jugador (tablero.html, antes de mipj.js).
// Qué tiene cada uno lo guarda la Ficha en cmbEq.rg (rgLee): mo monje, ta guerrero, as Acción súbita, cc Campeón, am brujo, at ataques por Acción, atu CD de Golpe aturdidor.
// Los usos son las filas de Usos y espacios de la ficha (cmb), buscadas por nombre. Lo que mueve la ficha sin provocar lo hace rasgo_mover (setup_botones.sql).
// El Tablero pone RASGOS.ctx = lo que hace falta de tablero.js. Lo del turno en curso (golpes que quedan, ataques hechos) vive en ST y se olvida al cambiar el turno.
const RASGOS = (() => {
  const nr = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
  const e_ = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const RX = { ki: /^(puntos? de )?(concentracion|ki|chi|enfoque|foco|focus)\b/, me: /^metabolismo/, ta: /tomar aliento|second wind|nuevas? energias?/, as: /accion subita|oleada de accion|action surge/, am: /astucia magica|magical cunning/ };
  const T = { ki: 'puntos de concentración', me: 'Metabolismo', ta: 'Tomar aliento', as: 'Acción súbita', am: 'Astucia mágica' };
  let CMB = null, HP = null, ya = false, t0 = 0, ST = {};
  const X = () => R.ctx, yo = () => X() && X().yo();
  try { ST = JSON.parse(localStorage.getItem('valdoriaRas') || '{}'); } catch (e) { ST = {}; }
  const st = () => { const k = X().turno(); if (ST.k !== k) ST = { k, raf: 0, n: 0, as: 0, atu: 0, cr: 0 }; return ST; };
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
    as: ['⚡', 'Acción súbita', 'otra Acción en este turno (no sirve para Magia)', 0, 'as']
  };
  const lista = rg => (rg.mo ? ['gx'].concat(rg.mo > 1 ? ['ra', 'rt', 'dp', 'co', 'pv'] : [], rg.mo > 1 && fila('me') ? ['me'] : []) : []).concat(rg.ta ? ['ta'] : [], rg.as ? ['as'] : []);
  const golpes = rg => rg.mo >= 10 ? 3 : 2;
  function traba(k, rg, a) {   // por qué no se puede ahora ('' = se puede)
    const u = B[k][4] && fila(B[k][4]); if (B[k][4] && !u) return 'no tenés la fila «' + T[B[k][4]] + '» en Usos: 🔎 Revisar, en tu Ficha, la agrega';
    if (u && !u.act) return 'ya no te quedan usos'; if (B[k][3] && a.b) return 'ya usaste la Acción adicional';
    if (k === 'as' && !a.a) return 'primero usá tu Acción'; if (k === 'me' && (fila('ki') || {}).act >= (fila('ki') || {}).max && HP && HP.hp >= HP.hp_max) return 'tenés todos los puntos y la vida llena'; return '';
  }
  function boton(k, rg, a, at) {
    const b = B[k], w = traba(k, rg, a), u = b[4] && fila(b[4]), q = k === 'ta' ? '1d10 + ' + rg.ta + (rg.ta > 4 ? ' de vida, y media velocidad sin que te peguen' : ' de vida') : k === 'ra' ? golpes(rg) + ' ' + b[2] : k === 'gx' ? b[2] + ' 1d' + (rg.md || 6) : b[2];
    return '<button type="button" ' + (at ? 'data-at="ras" data-k' : 'data-ras') + '="' + k + '"' + (w || ya ? ' disabled' : '') + ' title="' + e_(w || q) + '"><b>' + b[0] + ' ' + b[1] + '</b><small>' + e_(q) + (b[4] ? ' · ' + (b[4] === 'ki' ? '1 punto' : u ? u.act + '/' + u.max : '') : b[3] && rg.mo ? ' · gratis' : '') + (w && !at ? '<br>⚠ ' + e_(w) : '') + '</small></button>';
  }

  async function ir(k) {
    const f = X().ficha(); if (ya || !f) return; const rg = X().rg(f), enC = X().enCombate(), mio = X().mio(); ya = true; X().pintar();
    try {
      await cargar(true); if (!CMB) throw new Error('No pude leer tu ficha. Probá de nuevo.');
      if (k === 'am') return X().aviso(await astucia(rg, enC));
      if (k !== 'ta' && !mio || enC && !mio) throw new Error('Esperá tu turno.');
      if (k === 'cr') { const r = await rpc('rasgo_mover', { p_id: f.id, p_k: 'cr' }); st().cr = 1; guarda(); return X().aviso('🏃 Podés moverte ' + X().pies(r.n | 0) + ' más sin que te peguen.'); }
      const a = X().acc() || {}, w = traba(k, rg, enC ? a : {}); if (w) throw new Error(w[0].toUpperCase() + w.slice(1) + '.');
      const s = enC ? st() : {};
      if (k === 'gx' || k === 'ra') { await X().marcar('b', true); if (k === 'ra') await mover('ki', -1); s.raf = k === 'ra' ? golpes(rg) : 1; s.rt = s.raf; guarda(); ya = false; await X().golpear(); return X().aviso((k === 'ra' ? '👊 Ráfaga: tenés ' + s.raf + ' golpes.' : '👊 Golpe extra: un golpe desarmado.') + ' No gastan la Acción.'); }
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
  // 🌑 Astucia mágica: un rito de 1 minuto que devuelve la mitad de los espacios de pacto
  async function astucia(rg, enC) {
    if (enC) throw new Error('Astucia mágica lleva 1 minuto: usala fuera del combate.');
    let i = -1, nv = 0; CMB.forEach((c, j) => { const n = c && (c.max | 0) > 0 ? X().espacio(c.n) | 0 : 0; if (n > nv) { nv = n; i = j; } });
    if (i < 0) throw new Error('No encuentro tus espacios de pacto en Usos y espacios.');
    const c = CMB[i], u = fila('am'), n = Math.min((c.max | 0) - (c.act | 0), rg.am >= 20 ? c.max | 0 : Math.ceil((c.max | 0) / 2));
    if (u && !u.act) throw new Error('Ya usaste Astucia mágica: vuelve con un descanso largo.'); if (n <= 0) throw new Error('Tenés todos tus espacios de pacto.');
    const p = [{ i, d: n }]; if (u) p.push({ i: u.i, d: -1 });
    else { let j = CMB.findIndex(z => !z || !String(z.n || '').trim()); if (j < 0) j = CMB.length; if (j > 14) throw new Error('No te queda lugar en Usos para anotar Astucia mágica.'); p.push({ i: j, s: { n: 'Astucia mágica', max: 1, act: 0, r: 'l' } }); }
    const r = await GF.guardar(yo(), { c: p }); if (r.error) throw new Error(r.error.message); if (r.data && r.data.cmb) CMB = r.data.cmb;
    return '🌑 Astucia mágica: recuperaste ' + n + (n > 1 ? ' espacios' : ' espacio') + ' de pacto.';
  }

  const R = {
    ctx: null, cargar, ir, golpes,
    hay: rg => !!(rg && (rg.mo || rg.ta)),
    puntos: () => { const u = fila('ki'); return u ? u.act : null; },
    gastar: (k, n) => cargar(true).then(() => mover(k, -(n || 1))).then(() => { avisa(); X().refrescar(); }),
    html() {
      const f = X().ficha(), rg = f && X().rg(f); if (!rg || !CMB) { cargar(true).then(() => X().pintar()); return '<i>Cargando…</i>'; }
      const a = X().acc() || {}, u = fila('ki');
      return (rg.mo > 1 && u ? '<div class="rasKi">Concentración <b>' + u.act + '</b>/' + u.max + (rg.atu ? ' <small>· 💫 Golpe aturdidor se elige al tirar el daño</small>' : '') + '</div>' : '') + '<div class="rasL">' + lista(rg).map(k => boton(k, rg, a)).join('') + '</div>';
    },
    // en ⚔ Atacar: los golpes de la adicional y cuántos ataques van
    enAtaque(f, dis) {
      const rg = X().rg(f); if (!X().mio()) return ''; const s = st(), a = X().acc() || {}, tot = (rg.at || 1) * (1 + (s.as | 0)); let h = '';
      if (s.raf > 0) h += '<div class="rasN">👊 ' + (s.rt > 1 ? 'Ráfaga: golpe ' + (s.rt - s.raf + 1) + ' de ' + s.rt : 'Golpe extra') + ' <small>(solo desarmado)</small></div>';
      else if (tot > 1) h += '<div class="rasN">' + (s.n < tot ? '⚔ Ataque ' + (s.n + 1) + ' de ' + tot : '✔ Ya hiciste tus ' + tot + ' ataques') + '</div>';
      if (rg.mo && !(s.raf > 0) && !a.b) { if (!CMB) cargar(true).then(() => X().pintar()); else h += '<div class="rasL">' + ['gx'].concat(rg.mo > 1 ? ['ra'] : []).map(k => boton(k, rg, a, 1)).join('') + '</div>'; }
      if (rg.as && s.n >= tot && a.a) { if (!CMB) cargar(true).then(() => X().pintar()); else if ((fila('as') || {}).act) h += '<div class="rasL">' + boton('as', rg, a, 1) + '</div>'; }
      return h;
    },
    // ¿este golpe es de la Ráfaga o del golpe extra? (no gasta la Acción)
    extra: (f, w) => X().mio() && st().raf > 0 && R.puno(w), puno: w => !!w && (!!w.u || /pu[nñ]o|desarmad|patada/i.test(w.n || '')),
    ataque(ex) { const s = st(); if (ex) s.raf--; else s.n++; guarda(); },
    quedan(f) { const rg = X().rg(f), s = st(), tot = (rg.at || 1) * (1 + (s.as | 0)); return s.raf > 0 || s.n > 0 && s.n < tot; },
    critico: f => !!X().rg(f).cc && X().mio() && !st().cr,
    aturdir(f, w) { const rg = X().rg(f); if (!rg.atu || !X().mio() && !X().enCombate()) return null; if (!CMB) cargar(true).then(() => X().pintar()); const u = fila('ki'); return { cd: rg.atu, act: u ? u.act : 0, ya: !!st().atu }; },
    aturdio(on) { st().atu = on ? 1 : 0; guarda(); },
    // botón para la fila de Usos (🎒 Usar y Mi ficha)
    deFila: n => RX.ta.test(nr(n)) ? 'ta' : RX.am.test(nr(n)) ? 'am' : ''
  };
  return R;
})();
