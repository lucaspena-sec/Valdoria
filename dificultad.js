// dificultad.js — ⚖ dificultad de un encuentro con la regla del manual 2024 (presupuesto de XP por personaje). Solo para DM y sub-DM. Sin SQL.
// Usa HOY (hoy.js) para saber quiénes juegan. Uso: DIFI.html([{cid,cant,nombre}], [ids de PJ]) devuelve un renglón que se completa solo cuando
// llegan los datos y se recalcula si cambia 👥 Juegan hoy · DIFI.mide(lista, ids) → {n 0-3, xp, tope, …} o null · DIFI.cargar() antes de mostrar.
window.DIFI = (() => {
  const XP = { '0': 10, '1/8': 25, '1/4': 50, '1/2': 100, 1: 200, 2: 450, 3: 700, 4: 1100, 5: 1800, 6: 2300, 7: 2900, 8: 3900, 9: 5000, 10: 5900, 11: 7200, 12: 8400, 13: 10000, 14: 11500, 15: 13000, 16: 15000, 17: 18000, 18: 20000, 19: 22000, 20: 25000, 21: 33000, 22: 41000, 23: 50000, 24: 62000, 25: 75000, 26: 90000, 27: 105000, 28: 120000, 29: 135000, 30: 155000 };
  const VD = ['0', '1/8', '1/4', '1/2', ...Array.from({ length: 30 }, (_, i) => String(i + 1))];
  // lo que aguanta cada personaje según su nivel: [baja, moderada, alta]
  const PR = [[50, 75, 100], [100, 150, 200], [150, 225, 400], [250, 375, 500], [500, 750, 1100], [600, 1000, 1400], [750, 1300, 1700], [1000, 1700, 2100], [1300, 2000, 2600], [1600, 2300, 3100], [1900, 2900, 4100], [2200, 3700, 4700], [2600, 4200, 5400], [2900, 4900, 6200], [3300, 5400, 7800], [3800, 6100, 9800], [4500, 7200, 11700], [5000, 8700, 14200], [5500, 10700, 17200], [6400, 13200, 22000]];
  const NO = ['🟢 Baja', '🟡 Moderada', '🔴 Alta', '💀 Más que alta'];
  const e = x => String(x ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'), num = n => String(n).replace(/\B(?=(\d{3})+$)/g, '.');
  let CR = null, NV = {}, t0 = 0, ya = null;
  const s = document.createElement('style'); s.textContent = '.difi{border-left:5px solid #999;background:#fffdf3;color:#222;padding:4px 8px;margin:5px 0;border-radius:4px;font-size:14px}.difi small{display:block}.difi.n0{border-color:#2f8f3e}.difi.n1{border-color:#d9a400}.difi.n2{border-color:#c62828}.difi.n3{border-color:#4a148c;background:#f6ecff}[data-dif]:empty{display:none}'; document.head.appendChild(s);
  const vd = t => { const m = /\d+\s*\/\s*\d+|\d+/.exec(String(t ?? '')); if (!m) return null; const v = m[0].replace(/\s/g, ''), k = v.includes('/') ? v : String(+v); return k in XP ? k : null }, val = k => k.includes('/') ? 1 / +k.split('/')[1] : +k;
  function mide(L, ids) {
    if (!CR || !Array.isArray(L)) return null;
    const M = [], sin = []; let n = 0, xp = 0;
    L.forEach(x => { const c = CR.get(+x.cid), k = c ? vd(c.vd) : null, q = Math.max(1, +x.cant || 1), nom = (c && c.nombre) || x.nombre || '?'; if (k == null) { if (!sin.includes(nom)) sin.push(nom); return } n += q; xp += XP[k] * q; M.push({ k, nom }) });
    if (!n && !sin.length) return null;
    const H = window.HOY && HOY.l || [], P = ids || H.filter(x => x.on).map(x => x.id), N = [], sn = [];
    P.forEach(i => { const v = NV[i]; if (v) N.push(v); else sn.push((H.find(x => x.id === i) || {}).n || 'un jugador') });
    const T = [0, 1, 2].map(i => N.reduce((a, v) => a + PR[v - 1][i], 0)), d = xp <= T[0] ? 0 : xp <= T[1] ? 1 : xp <= T[2] ? 2 : 3;
    const mas = N.length && d < 3 ? VD.find(k => xp + XP[k] > T[d]) : null, pr = N.length ? Math.round(N.reduce((a, v) => a + v, 0) / N.length) : 0;
    return { n: d, xp, tope: T[Math.min(d, 2)], T, N, sin, sn, cr: n, mas, muchas: N.length > 0 && n > 2 * N.length, fuerte: N.length ? [...new Set(M.filter(x => val(x.k) > pr).map(x => x.nom + ' (VD ' + x.k + ')'))] : [] };
  }
  function txt(L, ids, corto) {
    const r = mide(L, ids); if (!r) return '';
    const av = [], y = l => l.slice(0, 4).join(', ') + (l.length > 4 ? ' y ' + (l.length - 4) + ' más' : '');
    if (r.sin.length) av.push('Falta contar a ' + e(y(r.sin)) + ': no tiene' + (r.sin.length > 1 ? 'n' : '') + ' VD.');
    if (r.sn.length && r.N.length) av.push('No se cuenta a ' + e(y(r.sn)) + ': falta el nivel en su ficha.');
    if (!r.cr) return '<div class="difi">⚖ <b>Sin calcular</b><small>' + av.join('<br>') + '</small></div>';
    if (!r.N.length) return '<div class="difi">⚖ <b>' + num(r.xp) + ' XP</b><small>Para saber la dificultad falta quiénes juegan (con su nivel cargado).</small></div>';
    const a = Math.min(...r.N), b = Math.max(...r.N), q = r.N.length;
    if (r.muchas) av.push('Son más de dos criaturas por jugador: va a costar más de lo que dice la cuenta.');
    if (r.fuerte.length) av.push(e(y(r.fuerte)) + (r.fuerte.length > 1 ? ' superan' : ' supera') + ' el nivel del grupo: puede' + (r.fuerte.length > 1 ? 'n' : '') + ' bajar a alguien de un golpe.');
    return '<div class="difi n' + r.n + '"><b>' + NO[r.n] + '</b> · ' + num(r.xp) + (r.n < 3 ? ' de ' + num(r.tope) + ' XP' : ' XP (alta llega a ' + num(r.tope) + ')') + ' · ' + q + (q > 1 ? ' jugadores' : ' jugador') + ' de nivel ' + (a === b ? a : a + ' a ' + b) +
      (av.length ? '<small>' + av.map(x => '⚠ ' + x).join('<br>') + '</small>' : '') + (r.mas && !corto ? '<small>Con un VD ' + r.mas + ' más pasa a ' + NO[r.n + 1] + '.</small>' : '') + '</div>';
  }
  function html(L, ids, corto) {
    const j = { l: (L || []).map(x => ({ cid: x.cid, cant: x.cant, nombre: x.nombre })), i: ids || null, c: corto ? 1 : 0 }; if (!t0) cargar();
    return '<div data-dif="' + e(JSON.stringify(j)) + '">' + txt(j.l, j.i, j.c) + '</div>';
  }
  function repasa() { document.querySelectorAll('[data-dif]').forEach(x => { try { const j = JSON.parse(x.dataset.dif), h = txt(j.l, j.i, j.c); if (x._d !== h) { x._d = h; x.innerHTML = h } } catch (z) { } }) }
  // una ficha vacía no cuenta como nivel 1. Niveles: de las fichas si dirige; si no (un sub-DM que prepara), los de El grupo
  function cargar(forzar) {
    if (ya || !forzar && Date.now() - t0 < 60000) return ya || Promise.resolve(); t0 = Date.now() || 1;
    return ya = (async () => {
      try {
        const [c, f] = await Promise.all([sb.from('criaturas').select('id,nombre,vd:datos->>vd'), sb.from('fichas').select('user_id,nivel:datos->>nivel'), HOY.cargar()]); if (c.error) throw c.error;
        const N = {}, va = new Set(HOY.l.filter(x => x.va).map(x => x.id)), pon = (i, v) => { v = parseInt(v); if (v > 1 || v === 1 && !va.has(i)) N[i] = Math.min(20, v) }; (f.data || []).forEach(x => pon(x.user_id, x.nivel));
        if (!HOY.dir && HOY.l.some(x => !N[x.id])) { const g = await sb.rpc('inicio_ver'); ((g.data || {}).gr || []).forEach(x => { if (!N[x.id]) pon(x.id, x.nv) }) }
        CR = new Map((c.data || []).map(x => [x.id, x])); NV = N; repasa();
      } catch (z) { t0 = 0 } ya = null
    })();
  }
  HOY.oyentes.push(repasa); document.addEventListener('visibilitychange', () => { if (!document.hidden && t0) cargar() });
  return { html, mide, cargar, NO };
})();
