// guardar.js — guardar la ficha sin pisar lo que cambió otra pantalla (setup_ficha_guardar.sql).
// Se manda SOLO lo que cambió (GF.diff) y la vida va en más o en menos; el servidor lo aplica sobre lo que haya en ese momento.
// Sin el SQL hace lo mismo desde acá: relee la ficha, aplica los cambios y escribe.
// GF.aplicar y GF.calcVida son la MISMA cuenta que ficha_guardar y ficha_vida: si se cambia una, cambiar la otra.
const GF = (() => {
  const PARTES = ['car', 'salv', 'muerte', 'equipo', 'dg'];   // se guardan por partes, no enteras
  const obj = x => !!x && typeof x == 'object' && !Array.isArray(x);
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const clon = x => x === undefined ? undefined : JSON.parse(JSON.stringify(x));
  // igualdad sin mirar el orden de las claves (la base las devuelve en otro orden)
  function igual(a, b) {
    if (a === b) return true;
    if (Array.isArray(a) && Array.isArray(b)) return a.length == b.length && a.every((x, i) => igual(x, b[i]));
    if (obj(a) && obj(b)) { const k = Object.keys(a); return k.length == Object.keys(b).length && k.every(x => has(b, x) && igual(a[x], b[x])); }
    return false;
  }
  function diff(b, n) {   // de b (lo último guardado) a n (lo que hay en pantalla); null = nada que guardar
    b = b || {}; const p = {}, en = (g, k, v) => { (p[g] = p[g] || {})[k] = v; };
    for (const k in n) {
      if (igual(b[k], n[k])) continue;
      if (k == 'cmb' && Array.isArray(n.cmb)) {
        const L = Array.isArray(b.cmb) ? b.cmb : [], c = [];
        n.cmb.forEach((r, i) => {
          const o = obj(L[i]) ? L[i] : {}, s = {}; let d = 0;
          for (const f in r) if (!igual(o[f], r[f])) s[f] = r[f];
          const ks = Object.keys(s);
          // si solo cambió cuántos quedan, va como gasto o devolución: así se suma a lo gastado en otra pantalla
          if (ks.length == 1 && ks[0] == 'act' && typeof o.act == 'number' && typeof r.act == 'number') { d = r.act - o.act; delete s.act; }
          if (d) c.push({ i, d }); else if (ks.length) c.push({ i, s });
        });
        if (c.length) p.c = c;
      } else if (PARTES.includes(k) && obj(b[k]) && obj(n[k])) {
        const u = {}, q = [];
        for (const x in n[k]) if (!igual(b[k][x], n[k][x])) u[x] = n[k][x];
        for (const x in b[k]) if (!has(n[k], x)) q.push(x);
        if (Object.keys(u).length) en('u', k, u);
        if (q.length) en('ub', k, q);
      } else en('s', k, n[k]);
    }
    for (const k in b) if (!has(n, k)) (p.b = p.b || []).push(k);
    return Object.keys(p).length ? p : null;
  }
  function aplicar(datos, p) {
    const d = obj(datos) ? clon(datos) : {}; if (!p) return d;
    Object.assign(d, clon(p.s || {}));
    (p.b || []).forEach(k => delete d[k]);
    for (const k in p.u || {}) d[k] = { ...(obj(d[k]) ? d[k] : {}), ...clon(p.u[k]) };
    for (const k in p.ub || {}) if (obj(d[k])) p.ub[k].forEach(x => delete d[k][x]);
    if (p.c) {
      const L = Array.isArray(d.cmb) ? d.cmb : [], num = x => typeof x == 'number' ? Math.trunc(x) : 0;
      p.c.forEach(e => {
        while (L.length <= e.i) L.push({ n: '', max: 0, act: 0 });
        const f = { ...(obj(L[e.i]) ? L[e.i] : {}), ...clon(e.s || {}) };
        if (typeof e.d == 'number') f.act = Math.max(0, Math.min(num(f.max), num(f.act) + e.d));
        L[e.i] = f;
      });
      d.cmb = L;
    }
    return d;
  }
  function calcVida(f, p) {
    let h = f.hp, m = f.hp_max, t = f.hp_temp;
    if (p.mx != null) m = Math.max(1, p.mx);
    if (p.dmx != null) { m = Math.max(1, m + p.dmx); h += Math.max(0, p.dmx); }
    h = Math.min(h, m);
    if (p.d != null) { if (p.d >= 0) h = Math.min(m, h + p.d); else { const g = Math.min(t, -p.d); t -= g; h = Math.max(0, h + p.d + g); } }
    if (p.t != null) t = Math.max(0, t + p.t);
    if (p.min != null) h = Math.min(m, Math.max(h, p.min));
    return { hp: h, hp_max: m, hp_temp: t };
  }
  let ok = true;   // false = falta el SQL
  const falta = e => !!e && (e.code === 'PGRST202' || /could not find the function/i.test(e.message || ''));
  async function guardar(id, p) {   // → {data:{cmb,muerte,dg}} o {error}
    try {
      if (ok) { const r = await sb.rpc('ficha_guardar', { p_id: id, p }); if (!falta(r.error)) return r; ok = false; }
      const r = await sb.from('fichas').select('datos').eq('user_id', id).single(); if (r.error) return r;
      const d = aplicar(r.data.datos, p), u = await sb.from('fichas').update({ datos: d }).eq('user_id', id);
      return u.error ? u : { data: { cmb: d.cmb, muerte: d.muerte, dg: d.dg } };
    } catch (e) { return { error: { message: 'No se pudo guardar: revisá la conexión.' } }; }
  }
  async function vida(id, p) {   // → {data:{hp,hp_max,hp_temp}} o {error}
    try {
      if (ok) { const r = await sb.rpc('ficha_vida', { p_id: id, p }); if (!falta(r.error)) return r; ok = false; }
      const r = await sb.from('fichas').select('hp,hp_max,hp_temp').eq('user_id', id).single(); if (r.error) return r;
      const v = calcVida(r.data, p), u = await sb.from('fichas').update(v).eq('user_id', id);
      return u.error ? u : { data: v };
    } catch (e) { return { error: { message: 'No se pudo guardar la vida: revisá la conexión.' } }; }
  }
  return { diff, aplicar, calcVida, igual, clon, guardar, vida };
})();
