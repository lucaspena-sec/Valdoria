// revisar.js — 🔎 Revisar con el manual 2024, dentro de ficha.html (sin SQL). Necesita clases.js.
// Compara usos, espacios, subclase, armas y CA anotada con lo que toca por clase, especie y nivel. Solo propone: nada cambia sin tocar un botón.
// "Está bien así" queda en datos.revNo. Usa lo de ficha.html: S, EQ, DCAT, RO, mc, pbf, calc, guardarD… Un solo nombre global: REV.
const REV = (() => {
  const nr = CLASES.nr, de = { c: '🌙 corto', l: '☀ largo', m: 'a mano' }; let SIG = null, L = [];
  const box = () => document.getElementById('rvBox');
  const fila = re => S.datos.cmb.findIndex(x => re.test(nr(x.n)));
  // deja la fila con ese máximo; si subís el máximo, sumás la diferencia; si no existe, usa la primera vacía
  function poner(i, n, max, r) {
    const C = S.datos.cmb; if (i < 0) i = C.findIndex(x => !(x.n || '').trim() && !x.max);
    if (i < 0) { aviso({ message: 'No quedan filas vacías en Usos y espacios: borrá el nombre de una que no uses.' }); return; }
    const x = C[i], era = x.max | 0; if (!(x.n || '').trim()) { x.n = n; x.act = 0; }
    x.act = Math.max(0, Math.min(max, (x.act | 0) + (max > era ? max - era : 0))); x.max = max; if (r) x.r = r; pintarCmb();
  }
  const campo = (k, v) => { S.datos[k] = v; const e = document.querySelector('[data-k="' + k + '"]'); if (e) e.value = v; };
  // [nombre, cómo reconocer la fila, máximo, recarga] que salen de la especie y la subclase
  function propios(c, sub, n) {
    const d = S.datos, pb = pbf(), e = nr(d.esp), t = nr((d.rasgosEsp || []).map(x => x.n + ' ' + x.t).join(' ')), o = [], uno = (nom, re, max, r) => o.push([nom, re, max, r]);
    if (/goli/.test(e)) {
      const G = [['Salto de las nubes', /nubes|nuves/, /gigante de las nubes|excursion de las nubes/], ['Aguante de la piedra', /piedra/, /gigante de piedra|resistencia de la piedra/], ['Frío de la escarcha', /escarcha/, /gigante de (la )?escarcha/], ['Quemadura del fuego', /quemadura|gigante de fuego/, /gigante de fuego/], ['Derribo de las colinas', /colina/, /gigante de las colinas/], ['Trueno de las tormentas', /tormenta/, /gigante de las tormentas/]].filter(x => x[2].test(t) || x[2].test(nr(d.ali)));
      if (G.length == 1) uno(G[0][0], G[0][1], pb, 'l');
      if (n >= 5) uno('Forma grande', /forma grande/, 1, 'l');
    }
    if (/tief|tifl/.test(e)) {
      const z = e + ' ' + t, l = /abisal|abyssal/.test(z) ? ['Rayo de enfermedad', /enfermedad|ray of sick/, 'Inmovilizar persona', /inmovilizar/] : /ctonic|chthonic/.test(z) ? ['Falsa vida', /falsa vida/, 'Rayo de debilitamiento', /debilita/] : /infernal/.test(z) ? ['Reprensión infernal', /reprension/, 'Oscuridad', /oscuridad/] : null;
      if (l && n >= 3) uno(l[0], l[1], 1, 'l'); if (l && n >= 5) uno(l[2], l[3], 1, 'l');
    }
    if (sub == 'Círculo de las Estrellas' && n >= 3) uno('Saeta guía (Mapa estelar)', /saeta guia|mapa estelar/, Math.max(1, mc('sab')), 'l');
    if (sub == 'Patrón Archihada' && n >= 3) uno('Pasos de las hadas (Paso brumoso)', /pasos? de las? hadas?|paso brumoso/, Math.max(1, mc('car')), 'l');
    if (sub == 'Cuchilla del Alma' && n >= 3) uno('Dados de energía psiónica', /energia|psionic/, n >= 17 ? 12 : n >= 13 ? 10 : n >= 9 ? 8 : n >= 5 ? 6 : 4, 'l');
    return o;
  }
  function buscar() {
    const d = S.datos, o = [], n = Math.max(1, Math.min(20, parseInt(d.nivel) || 1)), c = CLASES.de(d.clase); if (!c) return o;
    const mas = (k, t, b, f) => o.push({ k, t, b, f });
    let sub = CLASES.subDe(c, d.sub);
    // subclase escrita ≠ la de los rasgos anotados
    if (DCAT && (d.rasgosSub || []).length) {
      const v = {}; d.rasgosSub.forEach(e => { const a = CLASES.alt(e.n), s = new Set(DCAT.filter(x => x.tipo == 'subclase' && CLASES.alt(x.nombre) == a && c.subs.some(z => z[0] == (x.ef || {}).cl)).map(x => x.ef.cl)); s.forEach(x => v[x] = (v[x] || 0) + 1); });
      const m = Object.entries(v).sort((a, b) => b[1] - a[1]);
      if (m.length && sub != m[0][0] && !v[sub] && (m.length == 1 || m[0][1] > m[1][1])) { const s = m[0][0]; mas('sub:' + s, 'Tus rasgos de subclase son de <b>' + esc(s) + '</b> y en Subclase dice «' + esc(d.sub || 'nada') + '».', 'Poner ' + s, () => campo('sub', s)); sub = s; }
    }
    const uso = (k, nom, i, max, r) => {
      const x = d.cmb[i], rx = x ? x.r || 'l' : '';
      if (!x) mas(k + ':' + max, 'Falta <b>' + esc(nom) + '</b>: ' + max + (max == 1 ? ' uso' : ' usos') + ', vuelve con descanso ' + de[r] + '.', '＋ Agregar', () => poner(-1, nom, max, r));
      else if ((x.max | 0) != max) mas(k + ':' + max, '<b>' + esc(x.n.trim()) + '</b> tiene máximo ' + (x.max | 0) + ' y a tu nivel ' + (max == 1 ? 'es' : 'son') + ' <b>' + max + '</b>.', 'Dejar en ' + max, () => poner(i, nom, max, r));
      else if (rx != r) mas(k + ':' + r, '<b>' + esc(x.n.trim()) + '</b> vuelve con descanso ' + de[r] + ' y está en ' + de[rx] + '.', 'Corregir', () => poner(i, nom, max, r));
    };
    const z = CLASES.lanza(c, sub || d.sub), E = CLASES.espacios(z, n), pac = z && z.tipo == 'pact';
    E.forEach((q, i) => { if (q) uso('esp' + (i + 1), pac ? 'Espacios de pacto nivel ' + (i + 1) : 'Nivel ' + (i + 1), d.cmb.findIndex(x => CLASES.slotNv(x.n) == i + 1 || pac && /pacto|pact/.test(nr(x.n))), q, pac ? 'c' : 'l'); });
    if (z) d.cmb.forEach(x => { const s = CLASES.slotNv(x.n); if (s && x.max && !E[s - 1]) mas('mas' + s, 'Tenés <b>' + esc(x.n.trim()) + '</b> y a tu nivel no hay espacios de nivel ' + s + '.', '', null); });
    (c.u || []).forEach(([nom, re, f, r]) => { const q = f(n, mc); if (q) uso('u' + nom, nom, fila(re), q, typeof r == 'function' ? r(n) : r); });
    propios(c, sub, n).forEach(([nom, re, q, r]) => uso('p' + nom, nom, fila(re), q, r));
    (Array.isArray(EQ) ? EQ : []).filter(esArma).forEach(it => {
      const w = eqD(it), v = eqOv(it.id), pr = w.props || [], quita = f => () => { delete S.datos.equipo[it.id][f]; eqLimpia(it.id); pintarEq(true); };
      if (v.comp === false && w.comp === 'Simple' && !/mag|hechic|druid/.test(nr(c.n))) mas('comp' + it.id, '<b>' + esc(it.nombre) + '</b> es un arma simple: tu clase es competente (+' + pbf() + ' al ataque) y la tenés sin competencia.', 'Marcar competente', quita('comp'));
      if (v.car === 'des' && !pr.includes('Sutil') && !pr.includes('Distancia') && !pr.includes('Munición') && w.tipoArma !== 'A distancia' && !(monjeD() || dtTiene('diestro')) && w.dano) mas('car' + it.id, '<b>' + esc(it.nombre) + '</b> no es Sutil: se usa con Fuerza y la tenés con Destreza.', 'Pasar a automático', quita('car'));
    });
    // conjuros preparados: si faltan. Los de la subclase van aparte, así que de más no se avisa
    if (c.pre && z) { const q = c.pre(n), p = (d.conjuros || []).filter(x => x && (x.nv | 0) > 0 && x.prep).length; if (p && p < q) mas('prep' + n + ':' + p, 'Tenés <b>' + p + '</b> conjuros preparados y a tu nivel podés <b>' + q + '</b>, más los de tu subclase.', '', null); }
    // la CA de Armadura de mago (13 + Destreza) no es un error: la lanza en el Tablero
    const mago = (d.conjuros || []).some(x => x && /armadura de mago|mage armor/.test(nr(x.n))) && Array.isArray(EQ) && !eqAt(1) && parseInt(d.ca) === eqCA().tot + 3;
    if (Array.isArray(EQ) && String(d.ca || '').trim() && !mago) { const t = eqCA().tot, a = parseInt(d.ca); if (a && a != t) mas('ca' + a + ':' + t, 'Tu CA anotada es ' + a + ' y con lo que tenés puesto da <b>' + t + '</b> <small>(' + esc(eqCA().det) + ')</small>.', 'Poner ' + t, () => campo('ca', String(t))); }
    return o;
  }
  function pintar(forzar) {
    const b = box(); if (!b || !S.datos || !Array.isArray(EQ)) return; const no = new Set(S.datos.revNo || []); L = buscar().filter(x => !no.has(x.k));
    const s = L.map(x => x.k + x.t).join('|') + RO; if (s === SIG && !forzar) return; SIG = s; const ab = !!b.querySelector('details[open]');
    b.innerHTML = !L.length ? '' : '<details class="box" style="background:#fff8e0"' + (ab ? ' open' : '') + '><summary><b>🔎 ' + L.length + (L.length == 1 ? ' cosa' : ' cosas') + ' para revisar con el manual</b></summary>' +
      L.map((x, i) => '<div style="border-top:1px dotted #9a8f6a;padding:6px 0">' + x.t + (RO ? '' : '<br>' + (x.f ? '<button onclick="REV.si(' + i + ')">' + esc(x.b) + '</button> ' : '') + '<button onclick="REV.no(' + i + ')">Está bien así</button>') + '</div>').join('') + '</details>';
  }
  const si = i => { const x = L[i]; if (!x || RO) return; x.f(); calc(); guardarD(); pintar(true); };
  const no = i => { const x = L[i]; if (!x || RO) return; S.datos.revNo = [...new Set([...(S.datos.revNo || []), x.k])].slice(-60); guardarD(); pintar(true); };
  return { pintar, buscar, si, no };
})();
