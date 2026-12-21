// nivel.js — ⬆ Subir de nivel guiado, dentro de ficha.html (setup_nivel.sql). Necesita clases.js y guardar.js.
// El DM habilita la subida (profiles.sube); acá el jugador elige y al confirmar se guarda todo junto con nivel_subir.
// Usa lo de ficha.html: S, BASE, UID, RO, DCAT, BIB, calc, mc, carB, dtNorm… Un solo nombre global: NIV.
const NIV = (() => {
  let NF = 0;   // nivel al que tiene que llegar un personaje nuevo (setup_crear2.sql)
  let G = null, SUBE = null, OCUP = false, avi = '', SIG = null, FEST = '';   // G = subida abierta
  const $ = id => document.getElementById(id), nr = CLASES.nr, sg = n => (n < 0 ? '−' : '+') + Math.abs(n);
  const niv = d => Math.max(1, Math.min(20, parseInt(d.nivel) || 1));
  const CN = k => (AB.find(a => a[0] == k) || [0, k])[1];
  const st = document.createElement('style');
  st.textContent = `.nvgo{display:block;width:100%;font-size:17px;font-weight:bold;background:linear-gradient(#ffe9a0,#d9a520);border-color:#fff3c4;margin:6px 0}
.nvov{position:fixed;inset:0;z-index:80;background:#000a;overflow:auto;padding:8px;overscroll-behavior:contain}
.nvov .nvw{max-width:620px;margin:0 auto;background:#ece5cf;border:2px outset #fff}
.nvov .nvh{display:flex;justify-content:space-between;align-items:center;gap:8px;background:linear-gradient(#3a6fd8,#12327f);color:#fff;font-weight:bold;padding:6px 8px}
.nvov .nvh button{padding:2px 9px;margin:0}.nvov .nvc{padding:10px}
.nvov .nvp{display:flex;gap:4px;margin-bottom:8px}.nvov .nvp i{flex:1;height:6px;background:#b9ae8a}.nvov .nvp i.on{background:#c9a227}
.nvov .nvo{display:block;border:2px outset #fff;background:#fffdf4;padding:8px;margin:5px 0;cursor:pointer}.nvov .nvo.on{background:#fff0b8;outline:2px solid #c9a227}
.nvov input[type=radio],.nvov input[type=checkbox]{width:auto;margin:0 4px 0 0}
.nvov .nvf{position:sticky;bottom:-8px;display:flex;justify-content:space-between;gap:8px;background:#ece5cf;border-top:1px solid #9a8f6a;padding:6px 10px}
.nvov .nvl{max-height:42vh;overflow:auto}.nvov .nvm{color:#b00020;font-weight:bold}.nvov .nvd{font-size:26px}
.nvov table{width:100%;border-collapse:collapse}.nvov td{border-bottom:1px dotted #9a8f6a;padding:4px}.nvov td:last-child{text-align:right;font-weight:bold}`;
  document.head.appendChild(st);

  // corre una cuenta de la ficha como si los datos fueran d (sin tocar nada)
  function con(d, f) { const o = S.datos; S.datos = d; BT = null; try { return f(); } finally { S.datos = o; BT = null; } }
  // de qué nivel de espacios es una fila de "Usos y espacios": MISMA regla que cjSlotNv de tablero.js (si se cambia una, cambiar la otra)
  function slotNv(nom) {
    let s = nr(nom).replace(/[^a-z0-9°º]+/g, ' ').trim(), n = null, m; if (!s) return null;
    const OR = ['primer', 'segundo', 'tercer', 'cuarto', 'quinto', 'sexto', 'septimo', 'octavo', 'noveno'], ROM = ['i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii', 'ix'];
    const toma = (re, f) => { if (n == null && (m = s.match(re))) { const v = f(m); if (v >= 1 && v <= 9) { n = v; s = s.replace(m[0], ' '); } } };
    toma(/\b(?:nivel(?:es)?|nv|niv|lvl|lv|level|n)\s*([1-9])(?!\d)\s*(?:er|ero|do|ro|to|mo|vo|no|°|º)?(?![a-z0-9])/, x => +x[1]);
    toma(/(?:^|\s)([1-9])\s*(?:er|ero|do|ro|to|mo|vo|no|st|nd|rd|th|°|º)?\s*(?:nivel|nv|niv|lvl|level)\b/, x => +x[1]);
    toma(new RegExp('\\b(' + OR.join('|') + ')o?\\s+(?:nivel|level)\\b'), x => OR.indexOf(x[1]) + 1);
    toma(/\b(?:nivel|nv)\s+(viii|vii|iii|iv|vi|ix|ii|v|i)\b/, x => ROM.indexOf(x[1]) + 1);
    toma(/\b(?:espacios?|slots?|ranuras?|conjuros?|hechizos?)\b(?:\s+de)?(?:\s+(?:conjuros?|hechizos?))?\s+([1-9])(?!\d)\s*(?:er|ero|do|ro|to|mo|vo|no|°|º)?(?![a-z0-9])/, x => +x[1]);
    if (n == null) return null;
    const ok = /^(?:espacios?|slots?|spells?|ranuras?|conjuros?|hechizos?|magia|magicos?|pacto|lanzador|lanzamiento|de|del|la|el|los|para|por|mago|maga|brujo|bruja|clerigo|druida|bardo|hechicero|hechicera|paladin|explorador|artifice|nivel(?:es)?|usos?|descanso|corto|largo)$/;
    return s.split(/\s+/).filter(Boolean).every(w => ok.test(w)) ? n : null;
  }

  // ---- lo que se eligió, convertido en una ficha nueva ----
  const conocida = () => !!CLASES.de(S.datos.clase);
  const C = () => conocida() ? CLASES.de(S.datos.clase) : CLASES.de(G.clase);
  const subTxt = () => (S.datos.sub || '').trim() || (G.sub || '').trim();
  const dote = () => G.op == 'dote' && DCAT ? DCAT.find(x => x.id == G.dote) : null;
  const dado = () => dgD().d || (C() ? C().d : dgAuto(S.datos.clase)) || G.dado;
  const copia = (c, car) => { const o = { n: c.nombre, t: c.texto, did: c.id, dv: c.ver }; if ((c.ef || {}).k) o.ef = { k: c.ef.k }; if (car && o.ef && o.ef.k == 'resiliente') o.car = car; return o; };
  const subidas = () => G.op == 'mejora' ? [G.c1, G.c2].filter(Boolean) : dote() && G.dcar ? [G.dcar] : [];
  // la ficha sin rasgos, usos ni conjuros nuevos: alcanza para calcular modificadores
  function basica() {
    const d = GF.clon(S.datos); d.nivel = G.a;
    if (!conocida() && G.clase && G.clase != '-') d.clase = G.clase;
    if (!conocida() && G.clase == '-' && G.dado && !dgD().d) d.dg.d = G.dado;
    if (!(d.sub || '').trim() && (G.sub || '').trim()) d.sub = G.sub.trim();
    subidas().forEach(k => d.car[k] = (+d.car[k] || 10) + 1);
    const c = dote(); if (c) d.dotes.push(copia(c, G.dcar)); return d;
  }
  const extraAuto = () => { const e = nr(S.datos.esp), s = nr(subTxt()); return (/enan|dwarf/.test(e) ? 1 : 0) + (/draconi/.test(s) ? (G.a == 3 ? 3 : G.a > 3 ? 1 : 0) : 0); };
  function vidaCalc() {
    const d = basica(), m0 = mc('con'), m1 = con(d, () => mc('con')), D = dado(), b = G.pv == 'tirar' ? SUBE.t || 0 : D ? D / 2 + 1 : 0;
    const ex = G.ex == null ? extraAuto() : G.ex, du = (con(d, () => dtTiene('duro')) ? 2 * G.a : 0) - (dtTiene('duro') ? 2 * (G.a - 1) : 0), re = (m1 - m0) * (G.a - 1);
    return { b, m1, ex, du, re, t: b ? Math.max(1, b + m1) + ex + re + du : 0 };
  }

  // ---- usos y espacios: cuánto cambian de un nivel al otro (se suma la diferencia, así se respeta lo que haya de más) ----
  function usos() {
    const c = C(), d = basica(), L = S.datos.cmb, o = [], a = G.a;
    const mk = (i, n, nv, r, on, viejo) => { const de = i < 0 ? 0 : L[i].max | 0; o.push({ k: n, i, n, de, a: Math.max(0, i < 0 ? nv : de + nv - viejo), r, on }); };
    const p0 = pbf(), p1 = con(d, pbf); if (p0 != p1) L.forEach((x, i) => { if (x.max && CREA.usosPB.has(nr(x.n))) mk(i, x.n, p1, null, true, p0); });   // los de la especie
    if (!c) return o;
    const z0 = CLASES.lanza(c, S.datos.sub), z1 = CLASES.lanza(c, subTxt()), e0 = CLASES.espacios(z0, a - 1), e1 = CLASES.espacios(z1, a);
    if (z1 && z1.tipo == 'pact') {
      const n0 = e0.length, n1 = e1.length, i = L.findIndex(x => /pacto|pact/.test(nr(x.n)) || slotNv(x.n) == n0);
      if (i < 0) mk(-1, 'Espacios de pacto nivel ' + n1, e1[n1 - 1], 'c', true, 0);
      else if (n0 != n1 || e0[n0 - 1] != e1[n1 - 1]) mk(i, n0 != n1 ? 'Espacios de pacto nivel ' + n1 : L[i].n, e1[n1 - 1], null, true, e0[n0 - 1]);
    } else for (let k = 0; k < 9; k++) {
      const v = e0[k] || 0, w = e1[k] || 0, i = L.findIndex(x => slotNv(x.n) == k + 1);
      if (!w || (i >= 0 && v == w)) continue; mk(i, i < 0 ? 'Nivel ' + (k + 1) : L[i].n, w, i < 0 ? 'l' : null, i >= 0 || v != w, v);
    }
    (c.u || []).forEach(([n, re, f, r]) => {
      const v = f(a - 1, mc), w = con(d, () => f(a, mc)), i = L.findIndex(x => re.test(nr(x.n))), R = typeof r == 'function' ? r : () => r, r1 = R(a), r0 = R(a - 1);
      if (!w || (i >= 0 && v == w && r1 == r0)) return; mk(i, i < 0 ? n : L[i].n, w, i < 0 || r1 != r0 ? r1 : null, i >= 0 || !v, v);
    });
    return o;
  }
  const usoOn = u => G.us[u.k] ?? u.on;

  // ---- rasgos ----
  function rasgos() {
    const c = C(), d = basica(), ya = new Set(dtTodos().map(e => CLASES.alt(e.n))), cat = con(d, rcSugs), o = [], v = new Set();
    cat.forEach(x => { const nu = (+x.ef.nv || 1) == G.a; v.add(CLASES.alt(x.nombre)); o.push({ k: 'c' + x.id, n: x.nombre, c: x, on: nu, viejo: !nu, L: x.tipo === 'subclase' ? 'rasgosSub' : 'rasgosClase' }); });
    ((c && c.f[G.a]) || []).forEach(n => { if (!ya.has(CLASES.alt(n)) && !v.has(CLASES.alt(n))) o.push({ k: 'n' + n, n, on: true, L: 'rasgosClase' }); });
    return o;
  }
  const rasOn = r => G.ra[r.k] ?? r.on;

  function nueva() {   // → {d: ficha nueva, h: lo que hace falta para deshacer, falta, V}
    const d = basica(), V = vidaCalc(), h = { a: G.a, m: SUBE.m || 'no', h: V.t, f: new Date().toISOString().slice(0, 10), txt: [], fe: [], cj: [], us: [] }, falta = [];
    if (SUBE.t) { h.t = SUBE.t; h.td = SUBE.td; }
    h.txt.push('+' + V.t + ' de vida (' + (G.pv == 'tirar' ? 'tiró ' + SUBE.t : 'promedio') + ')');
    if (d.clase != S.datos.clase) h.cla = S.datos.clase || '';
    if (d.sub != S.datos.sub) { h.sub = S.datos.sub || ''; h.txt.push(d.sub); }
    const su = subidas(); if (su.length) { h.car = {}; su.forEach(k => h.car[k] = (h.car[k] || 0) + 1); h.txt.push(Object.entries(h.car).map(([k, n]) => '+' + n + ' ' + CN(k)).join(', ')); }
    const c = dote(); if (c) { h.fe.push(['dotes', c.nombre]); h.txt.push('dote ' + c.nombre); }
    if (V.du) { h.pg = V.du; d.pgObj = (+d.pgObj || 0) + V.du; }
    const R = rasgos().filter(rasOn).map(r => [r.L, r.c ? copia(r.c) : { n: r.n, t: '' }]);
    if ((G.rn || '').trim()) R.push([G.rsub ? 'rasgosSub' : 'rasgosClase', { n: G.rn.trim().slice(0, 80), t: G.rt || '' }]);
    R.forEach(([L, e]) => { d[L].push(e); h.fe.push([L, e.n]); }); if (R.length) h.txt.push(R.map(r => r[1].n).join(', '));
    usos().filter(usoOn).forEach(u => {
      let i = u.i; if (i < 0) i = d.cmb.findIndex(x => !(x.n || '').trim() && !x.max); if (i < 0) { falta.push(u.n); return; }
      const p = d.cmb[i]; h.us.push([i, u.i < 0 ? null : { n: p.n, max: p.max, r: p.r || 'l' }, u.n]);
      d.cmb[i] = { ...p, n: u.n, max: u.a, act: Math.max(0, Math.min(u.a, (p.act | 0) + u.a - (p.max | 0))) }; if (u.r) d.cmb[i].r = u.r;
    });
    const z = CLASES.lanza(C(), subTxt()), cj = (BIB || []).filter(b => G.cj.has(b.id));
    cj.forEach(b => { const x = bibNueva(b, nuevoCid(), !(z && z.libro) || !(b.datos || {}).nv); d.conjuros.push(x); h.cj.push(x.id); }); if (cj.length) h.txt.push(cj.map(b => b.nombre).join(', '));
    if (z && !d.conj) { d.conj = z.conj; h.conj = 1; }
    d.nvh = [...(Array.isArray(d.nvh) ? d.nvh : []), h].slice(-20);
    return { d, h, falta, V };
  }

  // ---- pasos ----
  function pasos() {
    const p = []; if (!conocida()) p.push('clase'); p.push('vida');
    if (G.a >= 3 && !(S.datos.sub || '').trim()) p.push('sub');
    if (SUBE.m && SUBE.m != 'no') p.push('mejora');
    p.push('rasgos'); if (usos().length) p.push('usos');
    if (CLASES.lanza(C(), subTxt())) p.push('conj'); p.push('fin'); return p;
  }
  function valida(p) {   // '' = se puede seguir
    if (p == 'clase') return C() ? '' : G.clase == '-' ? (dado() ? '' : 'Elegí el dado de golpe.') : 'Elegí tu clase.';
    if (p == 'vida') return !dado() ? 'Falta tu dado de golpe.' : !G.pv ? 'Elegí promedio o tirar.' : G.pv == 'tirar' && !SUBE.t ? 'Tirá el dado primero.' : '';
    if (p == 'sub') return (G.sub || '').trim() ? '' : 'Elegí o escribí tu subclase.';
    if (p == 'mejora') {
      if (!G.op) return 'Elegí mejora de características o una dote.';
      if (G.op == 'mejora' && (!G.c1 || !G.c2)) return 'Elegí las dos subidas (podés repetir la misma).';
      const c = dote(), x = subidas(); if (G.op == 'dote' && !c) return 'Elegí una dote.';
      if (c && (c.ef || {}).k == 'resiliente' && !G.dcar) return 'Resiliente necesita una característica.';
      const tope = c && c.tipo == 'epica' ? 30 : 20, m = x.find(k => carB(k) + x.filter(y => y == k).length > tope); if (m) return CN(m) + ' no puede pasar de ' + tope + '.';
    }
    return '';
  }
  const op = (n, v, t, x) => '<label class="nvo' + (G[n] == v ? ' on' : '') + '"><input type="radio" name="nv_' + n + '" data-r="' + n + '" value="' + v + '"' + (G[n] == v ? ' checked' : '') + (x || '') + '>' + t + '</label>';
  const selCar = (n, v, vacio) => '<select data-s="' + n + '" style="width:auto"><option value="">' + vacio + '</option>' + AB.map(([k, t]) => '<option value="' + k + '"' + (v == k ? ' selected' : '') + '>' + t + ' (' + carB(k) + ')</option>').join('') + '</select>';
  const H = {
    clase: () => '<h3>🧙 ¿Cuál es tu clase?</h3><p><small>' + (S.datos.clase ? 'No reconozco «' + esc(S.datos.clase) + '».' : 'Tu ficha no tiene clase.') + ' La necesito para saber qué ganás.</small></p>' +
      '<select data-s="clase"><option value="">— elegila —</option>' + CLASES.L.map(c => '<option' + (G.clase == c.n ? ' selected' : '') + '>' + c.n + '</option>').join('') + '<option value="-"' + (G.clase == '-' ? ' selected' : '') + '>Otra (propia de la mesa)</option></select>' +
      (G.clase == '-' ? '<p>Dado de golpe: <select data-s="dado" style="width:auto"><option value="">—</option>' + [6, 8, 10, 12].map(x => '<option value="' + x + '"' + (dado() == x ? ' selected' : '') + '>d' + x + '</option>').join('') + '</select></p>' : ''),
    vida: () => {
      const D = dado(), V = vidaCalc(), ya = !!SUBE.t;
      return '<h3>❤ Vida</h3>' + (D ? op('pv', 'prom', '<b>Promedio</b>: ' + (D / 2 + 1), ya ? ' disabled' : '') + op('pv', 'tirar', '<b>Tirar 1d' + (SUBE.td || D) + '</b>' + (ya ? ': <b class="nvd">🎲 ' + SUBE.t + '</b>' : ' <small>una sola vez y lo ve la mesa</small>')) +
        (G.pv == 'tirar' && !ya ? '<button data-b="tirar">🎲 Tirar ahora</button>' : '') + (ya ? '<small>Ya tiraste: vale ese resultado.</small>' : '') : '<p class="nvm">No sé cuál es tu dado de golpe: volvé un paso o elegilo en ⚔ Combate › Dados de golpe.</p>') +
        '<p>Otros bonos de este nivel: <input type="number" data-n="ex" min="0" max="20" value="' + V.ex + '" style="width:70px"> <small>(enano +1, hechicero dracónico +1…)</small></p>' +
        (G.pv && V.t ? '<p><b>+' + V.t + ' de vida máxima</b><br><small>' + V.b + ' ' + sg(V.m1) + ' Con' + (V.ex ? ' +' + V.ex + ' otros' : '') + (V.re ? ' ' + sg(V.re) + ' por la Constitución de los niveles anteriores' : '') + (V.du ? ' +' + V.du + ' Duro' : '') + '</small></p>' : '');
    },
    sub: () => {
      const c = C(), l = c ? c.subs : [], P = [...new Set(l.map(x => x[1]))], otra = G.sotra || (G.sub && !l.some(x => x[0] == G.sub));
      return '<h3>🔰 Subclase</h3><p>Elegí tu subclase' + (c ? ' de ' + c.n : '') + ':</p>' + (l.length ? '<select data-s="subs"><option value="">— elegila —</option>' + P.map(p => '<optgroup label="' + p + '">' + l.filter(x => x[1] == p).map(x => '<option' + (!otra && G.sub == x[0] ? ' selected' : '') + '>' + x[0] + '</option>').join('') + '</optgroup>').join('') + '<option value="-"' + (otra ? ' selected' : '') + '>Otra (escribirla)</option></select>' : '') +
        (otra || !l.length ? '<input data-t="sub" maxlength="60" placeholder="Nombre de la subclase" value="' + esc(G.sub || '') + '">' : '');
    },
    mejora: () => {
      const D = SUBE.m == 'dote', c = dote();
      let h = '<h3>💪 ' + (D ? 'Mejora o dote' : 'Mejora de características') + '</h3>';
      if (D) h += op('op', 'mejora', '<b>Mejorar características</b>') + op('op', 'dote', '<b>Elegir una dote</b>');
      if (G.op == 'mejora') h += '<p>+1 a ' + selCar('c1', G.c1, '— elegí —') + '<br>+1 a ' + selCar('c2', G.c2, '— elegí —') + '</p><small>Para un +2, elegí la misma en las dos. El tope es 20.</small>';
      if (G.op == 'dote') h += (c ? '<div class="nvo on"><b>' + esc(c.nombre) + '</b> <small>' + (DTTIPO[c.tipo] || '') + (c.req ? ' · ' + esc(c.req) : '') + '</small><p style="white-space:pre-wrap">' + esc(uni(c.texto)) + '</p>+1 a: ' + selCar('dcar', G.dcar, 'no da') + '<br><small>Las dotes generales y épicas suelen dar +1 a una característica: fijate cuáles permite.</small></div>' : '') +
        '<input data-q="dq" placeholder="Buscar dote" value="' + esc(G.dq || '') + '"><div class="nvl" id="nvLis">' + lisDotes() + '</div>';
      return h;
    },
    rasgos: () => {
      const R = rasgos(), c = C(), a = G.a, sub = c && c.ns.includes(a), av = c && c.av[a], es = ((c && c.es) || []).map(([n, f]) => [n, f(a - 1), f(a)]).filter(x => String(x[1]) != String(x[2]));
      const fila = r => '<label class="nvo' + (rasOn(r) ? ' on' : '') + '"><input type="checkbox" data-c="ra" value="' + esc(r.k) + '"' + (rasOn(r) ? ' checked' : '') + '><b>' + esc(r.n) + '</b>' + (r.c ? (dtK(r.c) ? ' <small>✨ ' + DTEF[dtK(r.c)] + '</small>' : '') + (r.c.texto ? '<br><small>' + esc(uni(r.c.texto.slice(0, 220))) + (r.c.texto.length > 220 ? '…' : '') + '</small>' : '') + (r.c.req ? '<br><small>⚠ ' + esc(r.c.req) + '</small>' : '') : ' <small>· sin texto todavía en el catálogo</small>') + '</label>';
      const nu = R.filter(r => !r.viejo), vi = R.filter(r => r.viejo), hs = sub && !nu.some(r => r.L == 'rasgosSub'); G.rsub = !!hs;
      return '<h3>📘 Rasgos nuevos</h3>' + (nu.map(fila).join('') || '<p>' + (c ? 'Tu clase no gana rasgos nuevos en este nivel' + (hs ? ', pero tu subclase sí.' : '.') : 'Anotá abajo lo que ganes.') + '</p>') +
        (es.length ? '<p>' + es.map(x => '📈 ' + x[0] + ': <b>' + x[2] + '</b>' + (x[1] && x[1] !== '+0' ? ' <small>(antes ' + x[1] + ')</small>' : '')).join('<br>') + '</p>' : '') + (av ? '<p>✋ ' + av + '</p>' : '') +
        '<details' + (hs || G.rn ? ' open' : '') + '><summary>' + (hs ? '🔰 <b>Tu subclase' + (subTxt() ? ' (' + esc(subTxt()) + ')' : '') + ' te da un rasgo en este nivel</b>: anotalo del libro' : '＋ Escribir otro rasgo') + '</summary><input data-t="rn" maxlength="80" placeholder="Nombre del rasgo" value="' + esc(G.rn || '') + '"><textarea data-t="rt" rows="4" style="width:100%" placeholder="Qué hace (opcional)">' + esc(G.rt || '') + '</textarea></details>' +
        (vi.length ? '<details' + (vi.some(rasOn) ? ' open' : '') + '><summary>De niveles anteriores que no tenés (' + vi.length + ')</summary>' + vi.map(fila).join('') + '</details>' : '');
    },
    usos: () => '<h3>🔋 Usos y espacios</h3><p><small>Se suma la diferencia a lo que ya tenías. Destildá lo que no quieras.</small></p>' + usos().map(u => '<label class="nvo' + (usoOn(u) ? ' on' : '') + '"><input type="checkbox" data-c="us" value="' + esc(u.k) + '"' + (usoOn(u) ? ' checked' : '') + '><b>' + esc(u.n) + '</b>: ' + (u.i < 0 ? '<b>' + u.a + '</b> <small>(fila nueva' + (u.on ? '' : ': ya te correspondía de antes') + ')</small>' : u.n != S.datos.cmb[u.i].n ? '<b>' + u.a + '</b> <small>(antes «' + esc(S.datos.cmb[u.i].n) + '»: ' + u.de + ')</small>' : u.de + ' → <b>' + u.a + '</b>') + (u.r == 'c' ? ' <small>🌙 vuelve con descanso corto</small>' : '') + '</label>').join(''),
    conj: () => {
      const z = CLASES.lanza(C(), subTxt()), L = cjs(), n = f => L.filter(f).length, sel = (BIB || []).filter(b => G.cj.has(b.id)), s0 = sel.filter(b => !(b.datos || {}).nv).length, tr = z.tr(G.a), pr = z.pre(G.a), mx = CLASES.espacios(z, G.a).length;
      return '<h3>✨ Conjuros</h3><p>' + (tr ? 'Trucos: tenés ' + n(c => !c.nv) + ' de <b>' + tr + '</b><br>' : '') + 'Preparados: tenés ' + n(c => c.nv > 0 && c.prep) + ' de <b>' + pr + '</b><br>Hasta conjuros de <b>nivel ' + mx + '</b>' + (z.libro ? '<br><small>Mago: sumás 2 conjuros a tu libro. Se agregan sin preparar.</small>' : '') + '</p>' +
        '<p><b>Elegidos ahora:</b> ' + (sel.length ? sel.map(b => esc(b.nombre)).join(', ') + ' <small>(' + s0 + ' trucos, ' + (sel.length - s0) + ' conjuros)</small>' : 'ninguno') + '</p>' +
        (BIB ? '<label><input type="checkbox" data-c="tod"' + (G.tod ? ' checked' : '') + '> Ver también los de otras clases</label><input data-q="cq" placeholder="Buscar conjuro" value="' + esc(G.cq || '') + '"><div class="nvl" id="nvLis">' + lisCj() + '</div>' : '<small>La biblioteca no está disponible.</small>') +
        '<p><small>Es opcional: también podés agregarlos o cambiarlos después en ✨ Conjuros.</small></p>';
    },
    fin: () => {
      const N = nueva(), a = S.datos, d = N.d, f = [], par = (n, x, y) => { if (String(x) != String(y)) f.push('<tr><td>' + n + '</td><td>' + esc(x) + ' → ' + esc(y) + '</td></tr>'); };
      par('Nivel', G.a - 1, G.a); par('❤ Vida máxima', S.hpmax, S.hpmax + N.V.t); par('Competencia', '+' + pbf(), '+' + con(d, pbf)); par('Clase', a.clase || '—', d.clase || '—'); par('Subclase', a.sub || '—', d.sub || '—');
      AB.forEach(([k, n]) => par(n, a.car[k], d.car[k])); if (d.conj && a.conj) { par('CD de conjuros', vCd(), con(d, vCd)); par('Ataque de conjuros', sg(vCatk()), sg(con(d, vCatk))); }
      d.cmb.forEach((c, i) => { const o = a.cmb[i] || {}; if (c.n != o.n || c.max != o.max) f.push('<tr><td>' + esc(c.n) + '</td><td>' + ((o.n || '').trim() ? (c.n != o.n ? esc(o.n) + ': ' : '') + o.max + ' → ' : '') + c.max + '</td></tr>'); });
      const l = [...N.h.fe.map(x => x[1]), ...d.conjuros.filter(c => N.h.cj.includes(c.id)).map(c => '✨ ' + c.n)];
      return '<h3>✅ Así queda tu personaje</h3><table>' + f.join('') + '</table>' + (l.length ? '<p><b>Se agrega:</b> ' + l.map(esc).join(', ') + '</p>' : '') + (N.falta.length ? '<p class="nvm">No hay filas libres en Usos y espacios para: ' + N.falta.map(esc).join(', ') + '.</p>' : '') + '<small>Nada cambia hasta que confirmes. Después se puede deshacer desde Datos › Historial de niveles.</small>';
    }
  };
  function lisDotes() {
    if (!DCAT) return '<small>Cargando…</small>';
    const q = dtNorm(G.dq), ya = new Set((S.datos.dotes || []).map(e => dtNorm(e.n)));
    return DCAT.filter(c => !dtRasgo(c) && c.tipo != 'estilo' && (c.tipo != 'epica' || G.a >= 19) && !/^mejora de caracteristica/.test(dtNorm(c.nombre)) && !ya.has(dtNorm(c.nombre)) && (!q || dtNorm(c.nombre + ' ' + c.texto).includes(q)))
      .map(c => '<details class="nvo"><summary><b>' + esc(c.nombre) + '</b> <small>' + (DTTIPO[c.tipo] || '') + (c.req ? ' · ' + esc(c.req) : '') + '</small></summary><p style="white-space:pre-wrap">' + esc(uni(c.texto)) + '</p><button data-b="dote" data-v="' + c.id + '">Elegir esta</button></details>').join('') || '<small>No hay dotes con eso.</small>';
  }
  function lisCj() {
    const z = CLASES.lanza(C(), subTxt()), q = bibNorm(G.cq), mx = CLASES.espacios(z, G.a).length, ya = new Set(cjs().map(c => bibNorm(c.n))), nv = b => +(b.datos || {}).nv || 0;
    const l = BIB.filter(b => nv(b) <= mx && (nv(b) || z.tr(G.a)) && !ya.has(bibNorm(b.nombre)) && (G.tod || z.re.test(nr((b.datos || {}).cl))) && (!q || bibNorm(b.nombre).includes(q)))
      .sort((a, b) => nv(a) - nv(b) || a.nombre.localeCompare(b.nombre, 'es'));
    return l.slice(0, 80).map(b => '<div class="nvo' + (G.cj.has(b.id) ? ' on' : '') + '"><label><input type="checkbox" data-c="cj" value="' + b.id + '"' + (G.cj.has(b.id) ? ' checked' : '') + '><b>' + esc(b.nombre) + '</b></label> <small>' + NVN(nv(b)) + ((b.datos || {}).esc ? ' · ' + esc(b.datos.esc) : '') + '</small><details><summary><small>Leer</small></summary>' + cartaCj(b.datos || {}) + '</details></div>').join('') + (l.length > 80 ? '<small>Hay ' + (l.length - 80) + ' más: usá el buscador.</small>' : '') || '<small>No hay conjuros para agregar con eso. Probá con “Ver también los de otras clases”.</small>';
  }

  function pinta(arriba) {
    const o = $('nvOv'); if (!G || !o) return; const P = pasos(), p = P.includes(G.p) ? G.p : (G.p = P[0]), i = P.indexOf(p), ls = $('nvLis') ? $('nvLis').scrollTop : 0, y = o.scrollTop;
    o.innerHTML = '<div class="nvw"><div class="nvh"><span>⬆ Subir a nivel ' + G.a + (enCamino() ? ' <small>(de ' + NF + ')</small>' : '') + '</span><button data-b="cerrar" aria-label="Cerrar">✖</button></div><div class="nvc"><div class="nvp">' + P.map((x, j) => '<i class="' + (j <= i ? 'on' : '') + '"></i>').join('') + '</div>' + H[p]() + '</div>' +
      '<div class="nvf" style="flex-wrap:wrap">' + (avi ? '<div class="nvm" style="flex-basis:100%">' + esc(avi) + '</div>' : '') + (!i && puedeVolver() ? '<button data-b="volver"' + (OCUP ? ' disabled' : '') + '>↩ Nivel ' + (G.a - 1) + '</button>' : '<button data-b="atras"' + (i ? '' : ' disabled') + '>◀ Atrás</button>') + (p == 'fin' ? '<button data-b="ok"' + (OCUP ? ' disabled' : '') + ' style="background:linear-gradient(#ffe9a0,#d9a520);font-weight:bold">' + (OCUP ? 'Guardando…' : '⬆ ¡Subir a nivel ' + G.a + '!') + '</button>' : '<button data-b="sig">Siguiente ▶</button>') + '</div></div>';
    if (!arriba) { o.scrollTop = y; if ($('nvLis')) $('nvLis').scrollTop = ls; } else o.scrollTop = 0;
  }
  function abrir() {
    if (RO || !SUBE) return; const a = niv(S.datos) + 1; if (a > 20) return;
    if (!G || G.a != a || G.m != SUBE.m) G = { a, m: SUBE.m, p: '', ra: {}, us: {}, cj: new Set(), pv: '', op: SUBE.m == 'mejora' ? 'mejora' : '' };
    if (SUBE.t) G.pv = 'tirar'; avi = '';
    let o = $('nvOv'); if (!o) { o = document.createElement('div'); o.id = 'nvOv'; o.className = 'nvov'; document.body.appendChild(o); o.addEventListener('click', clic); o.addEventListener('change', cambio); o.addEventListener('input', tecla); }
    o.style.display = ''; document.body.style.overflow = 'hidden'; pinta(1);
  }
  function cerrar() { const o = $('nvOv'); if (o) o.style.display = 'none'; document.body.style.overflow = ''; }
  function clic(e) {
    const b = e.target.closest('[data-b]'); if (!b || OCUP) return; const P = pasos(), i = P.indexOf(G.p); avi = '';
    if (b.dataset.b == 'cerrar') return cerrar();
    if (b.dataset.b == 'volver') return deshacer();
    if (b.dataset.b == 'atras') { G.p = P[Math.max(0, i - 1)]; return pinta(1); }
    if (b.dataset.b == 'sig') { avi = valida(G.p); if (!avi) G.p = P[i + 1]; return pinta(!avi); }
    if (b.dataset.b == 'dote') { G.dote = b.dataset.v; G.dcar = ''; return pinta(1); }
    if (b.dataset.b == 'tirar') return tirar(); if (b.dataset.b == 'ok') return subir();
  }
  function cambio(e) {
    const x = e.target, D = x.dataset; avi = '';
    if (D.r) { G[D.r] = x.value; if (D.r == 'op') { G.c1 = G.c2 = G.dcar = ''; G.dote = null; } }
    else if (D.s == 'subs') { G.sotra = x.value == '-'; G.sub = G.sotra ? '' : x.value; }
    else if (D.s) { G[D.s] = D.s == 'dado' ? +x.value || null : x.value; if (D.s == 'clase') { G.sub = ''; G.ra = {}; G.us = {}; G.cj.clear(); } }
    else if (D.n) G.ex = Math.max(0, Math.min(20, parseInt(x.value) || 0));
    else if (D.c == 'tod') G.tod = x.checked; else if (D.c == 'cj') x.checked ? G.cj.add(+x.value) : G.cj.delete(+x.value);
    else if (D.c) G[D.c][x.value] = x.checked; else return;
    pinta();
  }
  function tecla(e) { const D = e.target.dataset; if (D.t) G[D.t] = e.target.value; if (D.q) { G[D.q] = e.target.value; $('nvLis').innerHTML = D.q == 'dq' ? lisDotes() : lisCj(); } }

  const mal = e => e && /PGRST202|could not find/i.test((e.code || '') + (e.message || '')) ? 'Falta correr setup_nivel.sql en Supabase.' : e.message;
  async function tirar() {
    OCUP = true; let r; try { r = await sb.rpc('nivel_tirar', { p_dado: dado() }); } catch (e) { r = { error: { message: 'No se pudo tirar: revisá la conexión.' } }; } OCUP = false;
    if (r.error) avi = mal(r.error); else { SUBE = r.data; G.pv = 'tirar'; try { if (navigator.vibrate) navigator.vibrate(60); rtPing('dados'); } catch (x) {} } pinta();
  }
  // deja la pantalla igual que la ficha nueva
  function mostrar(d, r) {
    S.datos = d; BASE = GF.clon(d); if (r.g) ['cmb', 'muerte', 'dg'].forEach(k => { if (r.g[k]) BASE[k] = GF.clon(r.g[k]); }); GS++; HPS++; ponerVida(r); BT = null; RCSIG = null;
    document.querySelectorAll('[data-k]').forEach(e => e.value = d[e.dataset.k] ?? ''); document.querySelectorAll('#car input').forEach((e, i) => e.value = d.car[AB[i][0]]);
    FEAT.forEach(k => { if (k in FED) fedCerrar(k); }); calc(); pintarCmb(); dtEmparejar(); FEAT.forEach(k => pintarFeat(k)); pintarCj(); pintarBib(); pintarEq(true); boton();
  }
  async function aplicar(rpc, armar) {   // primero trae lo último de la base, para no pisar lo que cambió otra pantalla
    await dFlush(); await refrescar(); const x = armar(), r = await sb.rpc(rpc, { ...x.arg, p_patch: GF.diff(BASE, x.d) }); return { x, data: r.data, error: r.error };
  }
  async function subir() {
    const f = pasos().map(p => [p, valida(p)]).find(x => x[1]); if (f) { G.p = f[0]; avi = f[1]; return pinta(1); }
    OCUP = true; pinta(); let r; try { r = await aplicar('nivel_subir', () => { const N = nueva(); return { d: N.d, arg: { p_nivel: G.a, p_dmx: N.V.t } }; }); } catch (e) { console.warn(e); r = { error: { message: 'No se pudo guardar: revisá la conexión y probá de nuevo.' } }; }
    OCUP = false; if (r.error) { avi = mal(r.error); return pinta(); }
    const a = G.a; SUBE = null; G = null; cerrar(); mostrar(r.x.d, r.data); fiesta(a == NF ? '🎉 ¡Tu personaje está listo, en nivel ' + a + '!' : '🎉 ¡Subiste a nivel ' + a + '!'); if (NF > a) seguir(1); try { if (navigator.vibrate) navigator.vibrate([60, 50, 60, 50, 160]); } catch (e) {}
  }
  function fichaAntes() {   // la ficha sin lo que sumó el último nivel
    const d = GF.clon(S.datos), h = d.nvh.pop(); d.nivel = h.a - 1; if (h.sub != null) d.sub = h.sub; if (h.cla != null) d.clase = h.cla; if (h.conj) d.conj = '';
    for (const k in h.car || {}) d.car[k] = Math.max(1, (+d.car[k] || 10) - h.car[k]);
    (h.fe || []).forEach(([L, n]) => { const i = d[L].map(e => dtNorm(e.n)).lastIndexOf(dtNorm(n)); if (i >= 0) d[L].splice(i, 1); });
    d.conjuros = d.conjuros.filter(c => !(h.cj || []).includes(c.id));
    (h.us || []).forEach(([i, p, n]) => { const x = d.cmb[i]; if (!x || dtNorm(x.n) != dtNorm(n)) return; d.cmb[i] = p ? { ...x, ...p, act: Math.max(0, Math.min(p.max, x.act - (x.max - p.max))) } : { n: '', max: 0, act: 0, r: 'l' }; });
    if (h.pg) { d.pgObj = (+d.pgObj || 0) - h.pg; if (!d.pgObj) delete d.pgObj; }
    if (d.dg && d.dg.g > d.nivel) d.dg.g = d.nivel; return { d, h };
  }
  async function deshacer() {
    const L = S.datos.nvh || [], h = L[L.length - 1]; if (RO || OCUP || !h) return;
    if (!confirm('¿Deshacer la subida a nivel ' + h.a + '? Se quita lo que elegiste en ese nivel y podés volver a hacerlo. Si tiraste la vida, queda la misma tirada.')) return;
    OCUP = true; let r; try { r = await aplicar('nivel_deshacer', () => { const x = fichaAntes(); return { d: x.d, arg: { p_dmx: -x.h.h } }; }); } catch (e) { console.warn(e); r = { error: { message: 'No se pudo deshacer: revisá la conexión.' } }; }
    OCUP = false; if (r.error) return aviso({ message: mal(r.error) }); SUBE = r.data.sube || null; const v = !!G; G = null; cerrar(); mostrar(r.x.d, r.data); if (v) abrir(); else fiesta('↩ Volviste a nivel ' + (h.a - 1) + '.');
  }
  // personaje nuevo camino al nivel del grupo: el servidor habilita solo la subida siguiente (ab = abrir la ventana)
  const enCamino = () => NF >= niv(S.datos) + 1, puedeVolver = () => { const L = S.datos.nvh; return enCamino() && Array.isArray(L) && !!L.length && L[L.length - 1].a == niv(S.datos); };
  async function seguir(ab) {
    if (RO || OCUP || !enCamino()) return;
    if (!SUBE) { OCUP = true; let r = {}; try { r = await sb.rpc('crear_sigue'); } catch (e) {} OCUP = false; if (r.data) SUBE = r.data; }
    boton(); if (ab && SUBE) abrir();
  }
  const meta = () => enCamino() ? NF : 0;
  // el cartel va aparte de #msg, que se borra con cada guardado
  function fiesta(t) { FEST = t; boton(); setTimeout(() => { FEST = ''; boton(); }, 12000); }
  function boton() {
    const b = $('nvB'), l = $('nvHis'); if (!b) return; const n = niv(S.datos), L = Array.isArray(S.datos.nvh) ? S.datos.nvh : [], u = L[L.length - 1], sig = [!!SUBE, n, L.length, FEST, NF].join(); if (sig === SIG) return; SIG = sig;
    b.innerHTML = (FEST ? '<div class="box" style="background:#fff0b8;text-align:center;font-size:17px"><b>' + FEST + '</b></div>' : '') + (SUBE && !RO && n < 20 ? '<button class="nvgo" onclick="NIV.abrir()">⬆ ' + (enCamino() ? 'Seguir armando: nivel ' + (n + 1) + ' (hasta el ' + NF + ')' : '¡Podés subir a nivel ' + (n + 1) + '!') + '</button>' : '');
    l.innerHTML = L.length ? '<details><summary><b>📜 Historial de niveles</b> <small>(' + L.length + ')</small></summary>' + L.slice().reverse().map(h => '<p><b>Nivel ' + h.a + '</b> <small>' + esc(String(h.f || '').split('-').reverse().join('/')) + '</small><br>' + esc((h.txt || []).join(' · ')) + '</p>').join('') + (!RO && u.a == n && (!SUBE || enCamino()) ? '<button onclick="NIV.deshacer()">↩ Deshacer nivel ' + u.a + '</button>' : '') + '</details>' : '';
  }
  // p = fila de profiles; la ficha lo llama al abrir y cada vez que refresca
  function poner(p) {
    if (OCUP) return; const s = p && p.sube && typeof p.sube == 'object' ? p.sube : null;
    NF = p && +p.crea_n || 0; if (!s && G) { cerrar(); G = null; } SUBE = s; if (s && s.t && G) G.pv = 'tirar'; boton();
    if (!s && enCamino()) seguir();   // quedó por la mitad (se cortó la conexión, estaba en combate…)
  }
  return { abrir, deshacer, poner, boton, con, aplicar, mostrar, seguir, meta };   // desde con, las usa crear.js
})();
