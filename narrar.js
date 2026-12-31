// narrar.js — 📖 el narrador: leer los textos de una escena, pasar imágenes y escenas y mostrarlas, sin salir de donde estás.
// Lo usan telon.js en el Tablero (fijo a la derecha del mapa) y dm-escenarios.html al Dirigir (pantalla completa, con grande: true: la imagen al lado del texto). Un solo nombre global: NARRA. Usa de afuera: esc (app.js) y PEDIR (tiradas.js, si está).
//   NARRA.crear(ctx) → {el, pintar(), tecla(evento), ir(id) mirar esa escena, escena()}. La pantalla no toca la base: todo pasa por ctx.
//   ctx = { ses() sesiones, esc() escenas, est() {escena_id, mostrando}, listo() ya se cargó, err() aviso,
//           mostrar(id), mapa(), foto(idEscena, idFoto), ojo(idEscena, idBloque, on), cont(idEscena, idContador, fn),
//           kit(s) [{k, t, ti}] botones de la escena, hacer(k, s), lista() se abrió la lista, achicar(), cerrar(), fs clave y tamaño de letra,
//           grande, partir(idEscena, idBloque) ✂ un bloque por párrafo, nom(idPersonaje) de quién es el susurro }. Sin achicar, partir, lista o nom, eso no sale.
//   🃏 mazo: {ok, hoy(pj) juega hoy, nom(pj), estado(idCarta, 'abierta'|'cerrada'), nueva(título)}, donde() → algo para recordar (el mapa abierto) y
//           volver({id, m mostrando, mp lo de donde()}) deja la mesa como estaba. Una carta es una escena con s.carta = {e, pj, s}. narrBase = de dónde se salió al abrir una.
//   Por dónde iba cada escena (narrPos) y cuál miraba (narrDonde) quedan en el dispositivo: los comparten las dos pantallas, también abiertas a la vez.
//   🎭 Ensayar: mientras N.ens, c es una mesa de mentira (copia de las escenas en memoria): no se escribe nada en la base ni en el dispositivo.
//           TODO lo que el narrador haga hacia afuera tiene que pasar por c, para que el ensayo lo frene.
//   Por dónde iba (narrPos) vale 10 horas: al otro día cada escena arranca en el primer texto.
// REGLA: mirar, avanzar o elegir NUNCA muestra nada a los jugadores; solo los botones 📺 y 👁 (y «👁 Al avanzar», si está prendido, en la escena que están viendo).
var NARRA = (function () {
  'use strict';
  const lee = (k, x) => { try { return JSON.parse(localStorage.getItem(k)) ?? x } catch (e) { return x } }, pone = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch (e) { } };
  const nrm = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  const tit = s => (s && s.titulo) || '(sin título)', parr = x => String(x || '').split(/\n\s*\n/).map(t => t.trim()).filter(Boolean);
  const conTx = s => ((s && s.bloques) || []).filter(b => (b.x || '').trim()), textos = s => conTx(s).filter(b => b.k !== 'nota'), notas = s => conTx(s).filter(b => b.k === 'nota');
  const fotos = s => [{ id: '', u: s.imagen, n: 'Principal' }].concat(s.fotos || []).filter(f => f.u);
  const viva = s => (s.fotos || []).find(f => f.id === s.foto) || { id: '', u: s.imagen, n: 'Principal' };
  const jugadas = e => new Set(((e && e.diario) || []).filter(x => x.k === 'esc' && x.e).map(x => +x.e));

  function estilos() {
    if (document.getElementById('nrSt')) return; const s = document.createElement('style'); s.id = 'nrSt';
    s.textContent = `.nr{display:flex;flex-direction:column;min-height:0;flex:1;font:14px Tahoma,Verdana,sans-serif;color:#222;--nf:18px}
.nr button{margin:0;padding:3px 8px;min-height:32px;font-size:14px;flex:none}.nr button.pri{background:linear-gradient(#3a6fd8,#12327f);color:#fff;font-weight:bold}.nr button[disabled]{opacity:.45}
.nr>div{flex:none}.nr>.nrB{flex:1 1 0}.nr>div:empty{display:none}.nr .nrE .mas{display:none}
.nrH{display:flex;gap:4px;align-items:center;padding:4px;background:#3a2c14;border-radius:6px 6px 0 0}.nrH .nrT{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:bold;text-align:left}.nrH .nrT.on{background:#ffd54a}
.nrE{display:flex;gap:6px;align-items:center;padding:4px 6px;border-bottom:1px solid #d9c998}.nrE img,.nrS img,.nrL img{width:54px;height:36px;object-fit:cover;flex:none;border:2px solid #777;box-sizing:border-box;background:#222}.nrE>div{flex:1;min-width:0;line-height:1.25}.nrE small{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#5b4b2a}.nrE.live{background:#fbe3dd}.nrE.live img{border-color:#d22}.nrE.live b{color:#a11212}
.nrE .nrG{cursor:zoom-in}.nrE a{color:#12327f;font-weight:bold}
.nrK{display:flex;flex-wrap:wrap;gap:4px;padding:4px 6px;max-height:76px;overflow-y:auto;border-bottom:1px solid #d9c998}.nr .nrK button{font-size:12px;padding:3px 6px;min-height:30px;white-space:nowrap}
.nrF{padding:4px 6px;border-bottom:1px solid #d9c998}.nrF>div{display:flex;gap:4px;overflow-x:auto;scrollbar-width:thin}.nr .nrF .f{flex:0 0 74px;padding:0;border:3px solid #777;background:#222;color:#fff;overflow:hidden}.nrF .f.viva{border-color:#d22}.nrF .f.sel{outline:3px solid #ffd54a;outline-offset:-3px}.nrF .f img{display:block;width:100%;height:40px;object-fit:cover}.nrF .f small{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.nrF>.pri{width:100%;margin-top:4px}
.nrY{display:flex;flex-wrap:wrap;gap:5px;align-items:center;padding:4px 6px;background:#e7dcf5;border-bottom:1px solid #b9a3d6}.nrY>span{flex:1 1 90px}.nr .nrY button{flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.nrC{padding:3px 6px;border-bottom:1px solid #d9c998;max-height:92px;overflow:auto}.nrC>div{display:flex;gap:4px;align-items:center;margin:2px 0}.nrC>div>span{flex:1;min-width:0}.nrC small{display:block;color:#555}
.nrB{position:relative;flex:1 1 0;min-height:60px;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;padding:6px}
.nrX{border:1px solid #cbb98a;border-left:5px solid #b9a56e;background:#fffaf0;margin:0 0 7px;padding:5px 9px;border-radius:4px;cursor:pointer}.nrX .h{display:flex;gap:6px;align-items:center;color:#5b4428}.nrX .h b{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:13px}
.nrX p{font:var(--nf)/1.45 Georgia,"Times New Roman",serif;margin:.4em 0;white-space:pre-wrap;overflow-wrap:anywhere;color:#1d150a}.nrX.cur{border-color:#c98b00;border-left-color:#c98b00;box-shadow:0 0 0 2px #e6b43a;background:#fff;cursor:auto}.nrX.fue{background:#efe6cf;padding:1px 9px}.nrX.fue b{font-weight:normal}
.nr .nrX .ojo{min-height:28px;font-size:13px;padding:1px 7px}.nr .nrX .ojo.on{background:#d9f2d9;border-color:#2e7d32}
.nrN{background:#e4e4ea;border:1px dashed #777;border-radius:4px;margin:0 0 7px;padding:5px 9px}.nrN p{font-size:calc(var(--nf)*.84);line-height:1.4;margin:.35em 0;white-space:pre-wrap;overflow-wrap:anywhere}
.nrP{display:flex;gap:4px;align-items:center;padding:4px 6px;border-top:1px solid #c9a227;background:#efe3c2}.nrP>span{flex:1;text-align:center;white-space:nowrap}.nrP .on{background:#d9f2d9;border-style:inset}
.nrS{display:flex;gap:5px;align-items:center;padding:4px 6px;border-top:1px solid #c9a227;background:#e6d6ab;border-radius:0 0 6px 6px}.nrS>div{flex:1;min-width:0;line-height:1.25}.nrS b,.nrS small{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.nrV{width:54px;height:36px;flex:none;display:flex;align-items:center;justify-content:center;background:#34404c;box-sizing:border-box;border:2px solid #777}
.nrL{display:flex;gap:4px;align-items:center;margin:0 0 4px}.nr .nrL .v{flex:1;min-width:0;display:flex;gap:6px;align-items:center;text-align:left;padding:2px 5px}.nrL .v>span:last-child{min-width:0;overflow:hidden;text-overflow:ellipsis}.nrL .v small{display:block;color:#555}.nrL.cur .v{outline:3px solid #ffd54a;outline-offset:-3px}.nrL.live img,.nrL.live .nrV{border-color:#d22}.nrL.jug .v{opacity:.65}
.nr h4{margin:8px 0 3px}.nr .nrQ{display:flex;gap:4px;margin-bottom:6px}.nr .nrQ select,.nr .nrQ input{margin:0;min-width:0;flex:1 1 50%;width:50%}.nr .nrMal.ens{background:#ffe08a;color:#3b2a00;border-color:#c9a227;display:flex;gap:6px;align-items:center}.nrMal.ens>span{flex:1;min-width:0}.nrMal:empty{padding:0;border:0}.nrMal{background:#fff3f3;color:#a00;padding:4px 8px;border-bottom:1px solid #d99}
@media(max-width:600px){.nr .nrE .mas{display:block}.nr:not(.mas) .nrK,.nr:not(.mas) .nrC{display:none}.nr .nrF .f{flex-basis:58px}.nrF .f img{height:30px}.nrF .f small,.nrP .lg{display:none}.nrF>div{scrollbar-width:none}.nr.mas .nrC{max-height:60px}}
.nr.gr>.nrI{background:#14110d;color:#b9a888;display:flex;align-items:center;justify-content:center;height:24vh;border:3px solid transparent;box-sizing:border-box}.nr.gr>.nrI.live{border-color:#d22}.nr.gr>.nrI img{max-width:100%;max-height:100%;object-fit:contain;cursor:zoom-in}.nr.gr .nrH,.nr.gr .nrS{border-radius:0}
@media(min-width:900px){.nr.gr{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);grid-template-rows:auto auto auto auto minmax(0,1fr) auto auto auto auto;grid-template-areas:"H H" "M M" "E B" "Y B" "G B" "F B" "C B" "K B" "S P"}.nr.gr>.nrH{grid-area:H}.nr.gr>.nrMal{grid-area:M}.nr.gr>.nrE{grid-area:E}.nr.gr>.nrY{grid-area:Y}.nr.gr>.nrI{grid-area:G;height:auto;min-height:0;overflow:hidden}.nr.gr>.nrF{grid-area:F}.nr.gr>.nrC{grid-area:C}.nr.gr>.nrK{grid-area:K;border-top:1px solid #d9c998;border-bottom:0}.nr.gr>.nrB{grid-area:B;min-height:0;border-left:1px solid #c9a227;padding:12px 16px}.nr.gr>.nrP{grid-area:P;border-left:1px solid #c9a227}.nr.gr>.nrS{grid-area:S}.nr.gr .nrK button{font-size:14px;min-height:34px}}
#nrGr{position:fixed;inset:0;z-index:95;background:#000d;display:flex;align-items:center;justify-content:center;cursor:zoom-out}#nrGr img{max-width:100%;max-height:100%;object-fit:contain}#nrGr span{position:absolute;left:0;right:0;top:0;background:#000b;color:#fff;text-align:center;padding:5px;font:14px Tahoma,sans-serif}`;
    document.head.appendChild(s);
  }

  // a dónde seguir: el primer camino sin jugar; si no hay, la que viene en el orden de la sesión
  function sigue(c, s) {
    const T = c.esc(), J = jugadas(c.ses().find(e => e.id == s.escenario_id)), C = (s.lleva || []).map(x => ({ t: x.t, d: T.find(y => y.id == x.e) })).filter(x => x.d);
    const k = C.find(x => !J.has(x.d.id)); if (k) return { d: k.d, t: k.t, n: C.length };
    const L = enOrden(c, s.escenario_id), d = L[L.findIndex(x => x.id == s.id) + 1]; return d ? { d, t: '', n: C.length } : null;
  }
  const enOrden = (c, ses) => c.esc().filter(x => x.escenario_id == ses).sort((a, b) => a.orden - b.orden || a.id - b.id);

  function crear(c) {
    estilos();
    const real = c; let POS0 = null; if (Date.now() - lee('narrPosT', 0) > 36e6) { pone('narrPos', {}); pone('narrPosT', Date.now()) }
    const poneN = (k, v) => { if (!N.ens) pone(k, v) };   // lo que recuerda el dispositivo; ensayando, nada
    const N = { ens: false, av: '', base: lee('narrBase', null), preg: null, v: null, ses: null, f: null, lista: false, q: '', nota: false, pant: null, hace: false }, KZ = ['H', 'M', 'E', 'Y', 'I', 'F', 'C', 'K', 'B', 'P', 'S']; let POS = lee('narrPos', {}), fs = +lee(c.fs[0], 0) || c.fs[1], auto = lee('narrAuto', 0) === 1;
    const el = document.createElement('div'); el.className = 'nr' + (c.grande ? ' gr' : '');
    el.innerHTML = KZ.map(k => '<div class="nr' + (k === 'M' ? 'Mal' : k) + '"></div>').join(''); el.style.setProperty('--nf', fs + 'px');
    const Z = {}; KZ.forEach((k, i) => Z[k] = el.children[i]);
    const pon = (z, h) => { if (z._h === h) return false; const t = z.scrollTop, x = z.scrollLeft; z._h = h; z.innerHTML = h; z.scrollTop = t; z.scrollLeft = x; return true };
    const de = id => c.esc().find(x => x.id == id), ses = id => c.ses().find(x => x.id == id), bt = (a, t, o) => '<button type="button" data-n="' + a + '"' + (o || '') + '>' + t + '</button>';
    const live = s => { const e = c.est() || {}; return !!(s && e.mostrando && e.escena_id == s.id) };
    const img = (u, cl) => u ? '<img src="' + esc(u) + '" alt=""' + (cl ? ' class="' + cl + '" data-n="grande" data-u="' + esc(u) + '" title="Verla grande, solo vos"' : ' loading="lazy"') + '>' : '<span class="nrV" title="Sin foto">📷</span>';
    const idx = s => { const B = textos(s), i = B.findIndex(b => String(b.id) === POS[s.id]); return i < 0 ? 0 : i };
    function anota(s, b) { if (!N.ens) POS = lee('narrPos', {}); delete POS[s.id]; POS[s.id] = String(b.id); const K = Object.keys(POS); if (K.length > 80) delete POS[K[0]]; poneN('narrPos', POS); poneN('narrPosT', Date.now()) }

    // qué escena se mira: si cambia la que está en pantalla, se va a esa; si no, la que estabas mirando
    function ubicar() {
      const e = c.est() || {}, p = e.escena_id && de(e.escena_id); if (!c.listo()) return;
      if (p && N.pant !== p.id) { const antes = N.pant; N.pant = p.id; const g = antes == null && !e.mostrando ? de(lee('narrDonde', 0)) : null; mirar(g || p) }
      if (!de(N.v)) { const g = de(lee('narrDonde', 0)), A = c.ses().filter(x => x.estado !== 'arch' && x.estado !== 'jugada' && !x.banco); mirar(g || (N.ses && enOrden(c, N.ses)[0]) || A.map(x => enOrden(c, x.id)[0]).find(Boolean) || c.esc().find(x => !x.carta) || c.esc()[0] || null) }
    }
    function mirar(s) {
      const a = de(N.v), e = c.est() || {}; if (s && s.carta && (!a || !a.carta)) base(e.escena_id == s.id ? lee('narrBase', null) || (a ? { id: a.id, esc: a.id, m: !!e.mostrando, mos: true, sac: s.id } : null) : a ? { id: a.id, esc: e.escena_id, m: !!e.mostrando } : null);   // si ya estaba en pantalla, se sacó desde la otra ventana
      else if (s && !s.carta) { if (N.base && N.base.sac) N.preg = N.base.sac; base(null) }
      N.f = null; N.nota = false; N.v = s ? s.id : null; if (s) { if (!s.carta) N.ses = s.escenario_id; poneN('narrDonde', s.id) } N.sube = true }
    function base(b) { N.base = b; poneN('narrBase', b) }
    const flags = x => (x.encuentro_id ? '⚔' : '') + (x.loot_id ? '🎁' : '');
    // 🃏 lo que pega con donde están: mismo lugar, o sobre alguien que juega hoy
    function hMazo() {
      const bu = nrm(N.cq).split(' ').filter(Boolean), L = c.esc().filter(x => x.carta && bu.every(w => nrm([tit(x), x.lugar, x.carta.pj && c.mazo.nom(x.carta.pj, x.carta.n)].join(' ')).includes(w))), b = N.base && de(N.base.id), s = b || de(N.v), lu = s && !s.carta ? nrm(s.lugar) : '', M = L.filter(x => x.carta.e === 'mazo'), lug = x => nrm(x.lugar), A = x => x.carta.pj;
      const ya = M.filter(x => (lug(x) && lug(x) === lu) || (A(x) && !lug(x) && c.mazo.hoy(A(x)))).sort((p, q) => !!lug(q) - !!lug(p)), lib = M.filter(x => !lug(x) && !A(x)), ot = M.filter(x => !ya.includes(x) && !lib.includes(x)), ab = L.filter(x => x.carta.e === 'abierta').sort((p, q) => String(p.carta.s || '').localeCompare(String(q.carta.s || '')));
      const f = x => '<div class="nrL' + (x.id == N.v ? ' cur' : '') + (live(x) ? ' live' : '') + '"><button type="button" class="v" data-n="ver" data-id="' + x.id + '">' + (viva(x).u ? img(viva(x).u) : '') + '<span><b>' + esc(tit(x)) + '</b>' + (flags(x) ? ' ' + flags(x) : '') + (x.lugar || A(x) || x.carta.s ? '<small>' + [x.lugar && '📍 ' + esc(x.lugar), A(x) && '👤 ' + esc(c.mazo.nom(A(x), x.carta.n)), x.carta.s && 'Salió el ' + esc(x.carta.s.slice(8, 10) + '/' + x.carta.s.slice(5, 7))].filter(Boolean).join(' · ') + '</small>' : '') + '</span></button>' +
        (live(x) ? '' : bt('sacar', '🃏 Sacar', ' data-id="' + x.id + '" title="Jugarla ahora: si tiene foto o texto, los jugadores la ven"')) + (x.carta.e === 'abierta' ? bt('cerrada', '✔', ' data-id="' + x.id + '" title="Se cerró: ya no hace falta que vuelva"') : '') + '</div>';
      const g = (t, l, ay) => l.length ? '<h4>' + t + '</h4>' + (ay ? '<small>' + ay + '</small>' : '') + l.map(f).join('') : '';
      return (g('✨ Pegan ahora', ya) + g('Cuando quieras', lib) + g('🧵 Quedaron abiertas', ab) + g('De otro lugar o de alguien que hoy no juega', ot) || (bu.length ? '<p>Ninguna carta dice eso. Con ＋ la anotás como algo que quedó abierto.</p>' : '') || '<p>El mazo está vacío. Una carta es algo que puede pasar: un encuentro en la calle, un rumor, alguien que vuelve. Preparalas en <a href="dm-escenarios.html?mazo=1" target="_blank">🃏 Mazo</a>.</p>') +
        '<p><a href="dm-escenarios.html?mazo=1" target="_blank">✏ Preparar cartas</a></p>';
    }
    async function sacar(id) {
      const s = de(id); if (!s || N.hace) return; if (N.v != id) mirar(s); const b = N.base, ve = !!viva(s).u || textos(s).some(x => !x.p); N.hace = true; N.lista = false; pintar();
      try {
        if (b) { if (!b.mos) b.mp = c.donde ? await c.donde() : null; b.sac = id; base(b) }
        if (ve) { if (await c.mostrar(id, b && b.id) === false) return; N.pant = id; if (b) { b.mos = true; base(b) } if (!viva(s).u) for (const x of textos(s).filter(puede).slice(0, 1)) await c.ojo(s.id, x.id, true); else await revelar(s, [textos(s)[idx(s)]]) }
        await c.mazo.estado(id, 'abierta');
      } finally { N.hace = false; pintar() }
    }
    async function volver() {
      const b = N.base, s = de(N.v), a = b && de(b.id); if (!a || N.hace) return; N.hace = true; pintar();
      try { if (b.mos && await c.volver({ id: de(b.esc) ? b.esc : b.id, m: b.m, mp: b.mp }) === false) return; N.pant = (c.est() || {}).escena_id || null; N.lista = false; mirar(a); N.preg = b.sac || null } finally { N.hace = false; pintar() }
    }

    const marca = x => { if (typeof PEDIR === 'undefined') return esc(x); const h = PEDIR.marcar(x); return N.ens ? h.replace(/ data-pd=/g, ' data-ep=') : h };
    function carta(s, b, i, cur) {
      const ti = (b.k === 'leer' ? '📖 ' : '') + esc(b.t || '') + (b.p ? ' 🤫' + (c.nom ? ' <small>' + esc(c.nom(b.p)) + '</small>' : '') : ''), oj = '<button type="button" class="ojo' + (b.v ? ' on' : '') + '" data-n="ojo" data-b="' + esc(String(b.id)) + '" title="' + (b.v ? 'Los jugadores lo ven: tocá para ocultarlo' : b.p ? 'Revelar el susurro a su jugador' : 'Tocá para que lo vean') + '">' + (b.v ? '👁 Lo ven' : '🙈 Oculto') + '</button>';
      if (i < cur) return '<div class="nrX fue" data-n="tx" data-b="' + esc(String(b.id)) + '"><div class="h"><b>✔ ' + ti + '</b>' + oj + '</div></div>';
      return '<div class="nrX' + (i === cur ? ' cur' : '') + '" data-n="tx" data-b="' + esc(String(b.id)) + '"><div class="h"><b>' + ti + '</b>' + (c.partir && parr(b.x).length > 1 ? bt('partir', '✂', ' class="ojo" data-b="' + esc(String(b.id)) + '" title="Partir en un texto por párrafo, para revelarlos de a uno"') : '') + oj + '</div>' + parr(b.x).map(t => '<p>' + esc(t) + '</p>').join('') + '</div>';
    }
    function hTextos(s) {
      const cur = idx(s); let i = 0;
      const h = conTx(s).map(b => b.k === 'nota' ? '<div class="nrN"><b>🔒 ' + esc(b.t && b.t !== 'DM' ? b.t : 'Nota tuya') + '</b>' + parr(b.x).map(t => '<p>' + marca(t) + '</p>').join('') + '</div>' : carta(s, b, i++, cur)).join('');
      const C = (s.lleva || []).map(x => ({ x, d: de(x.e) })).filter(x => x.d);
      return (h || '<p><i>Esta escena no tiene textos.</i></p>') + (C.length ? '<h4>➡ ¿A dónde van?</h4>' + C.map(({ x, d }) => fila(d, x.t)).join('') : '');
    }
    function fila(x, t) {
      const J = jugadas(ses(x.escenario_id)).has(x.id), otra = x.escenario_id != N.ses;
      return '<div class="nrL' + (x.id == N.v ? ' cur' : '') + (live(x) ? ' live' : '') + (J ? ' jug' : '') + '"><button type="button" class="v" data-n="ver" data-id="' + x.id + '">' + img(viva(x).u) + '<span><b>' + (J ? '✔ ' : '') + esc(tit(x)) + '</b>' + (t || x.lugar || otra ? '<small>' + esc(t || (x.lugar ? '📍 ' + x.lugar : '')) + (otra ? ' (' + esc((ses(x.escenario_id) || {}).nombre || '') + ')' : '') + '</small>' : '') + '</span></button>' +
        (live(x) ? '' : bt('mos', '📺', ' data-id="' + x.id + '" title="Mostrarla a los jugadores"')) + '</div>';
    }
    function hLista() {
      const q = nrm(N.q);
      if (!q) return enOrden(c, N.ses).map(x => fila(x)).join('') || '<p><i>Esta sesión no tiene escenas.</i></p>';
      const A = [], B = []; for (const x of c.esc()) { if (nrm(tit(x) + ' ' + (x.lugar || '')).includes(q)) A.push([x]); else { const b = conTx(x).find(b => nrm((b.t || '') + ' ' + b.x).includes(q)); if (b) B.push([x, 'En «' + (b.t || 'un texto') + '»']) } }
      return A.concat(B).slice(0, 30).map(z => fila(z[0], z[1])).join('') || '<p><i>No hay escenas con eso.</i></p>';
    }
    function pintar() {
      ubicar(); const s = de(N.v), e = c.est() || {}, er = c.err();
      pon(Z.M, er ? '⚠ ' + esc(er) : N.ens ? '<span>🎭 <b>Ensayando.</b> ' + esc(N.av || 'Los jugadores no ven nada y no queda nada guardado.') + '</span>' + bt('ens', '✖ Terminar') : ''); Z.M.classList.toggle('ens', N.ens && !er);
      if (!s) { pon(Z.H, '<b class="nrT" style="color:#ffd54a">📖 Narrar</b>' + bt('x', '✖', ' title="Cerrar"')); ['E', 'Y', 'I', 'K', 'F', 'C', 'P', 'S'].forEach(k => pon(Z[k], '')); pon(Z.B, er ? '' : c.listo() ? '<p>No hay escenas. Creá la sesión en <a href="dm-escenarios.html">🎬 Escenarios</a>.</p>' : '<p><i>Cargando escenas…</i></p>'); return }
      const L = s.carta ? [s] : enOrden(c, s.escenario_id), i = L.findIndex(x => x.id == s.id), lv = live(s), en = e.mostrando && !lv && de(e.escena_id), v = viva(s), F = fotos(s), z = F.find(f => f.id === N.f) || v, dis = N.hace ? ' disabled' : '';
      pon(Z.H, bt('esc-', '◀', ' title="Mirar la escena anterior (no la muestra)"' + (i > 0 ? '' : ' disabled')) + '<button type="button" class="nrT' + (N.lista === true ? ' on' : '') + '" data-n="lista" aria-expanded="' + (N.lista === true) + '" title="Ver todas las escenas">' + esc(tit(s)) + ' ▾</button>' + bt('esc+', '▶', ' title="Mirar la escena siguiente (no la muestra)"' + (i < L.length - 1 ? '' : ' disabled')) + (c.achicar ? bt('min', '▁', ' title="Achicar"') : '') + bt('x', c.grande ? '✖ Cerrar' : '✖', ' title="Cerrar"'));
      if (c.grande) { pon(Z.I, z.u ? '<img src="' + esc(z.u) + '" alt="" data-n="grande" data-u="' + esc(z.u) + '" title="Verla grande, solo vos">' : '<span>📷 Esta escena no tiene foto</span>'); Z.I.classList.toggle('live', lv && z.id === v.id) }
      Z.E.classList.toggle('live', lv);
      pon(Z.E, (c.grande ? '' : img(z.u, 'nrG')) + '<div>' + (lv ? (N.ens ? '<b>🎭 La estarían viendo</b>' : '<b>📺 La están viendo</b>') : e.escena_id == s.id ? (N.ens ? '<b>🎭 Verían el mapa</b>' : '<b>🗺 Ven el mapa</b>') : '<b>👁 La mirás solo vos</b>') + '<small>' + (en ? 'En pantalla: <a href="#" data-n="ver" data-id="' + en.id + '">' + esc(tit(en)) + '</a>' : s.carta ? (s.lugar ? '📍 ' + esc(s.lugar) : 'Pega en cualquier lugar') : (i + 1) + ' de ' + L.length + (s.lugar ? ' · 📍 ' + esc(s.lugar) : '')) + '</small></div>' + bt('mas', '⋯', ' class="mas' + (el.classList.contains('mas') ? ' on' : '') + '" title="Tu nota, encuentro, botín, tiradas y contadores"') +
        (lv ? bt('mapa', '🗺 Al mapa', dis) : (en ? bt('mapa', '🗺', dis + ' title="Al mapa: tapar la escena que están viendo"') : '') + '<button type="button" class="pri" data-n="mos" data-id="' + s.id + '"' + dis + '>📺 Mostrar</button>'));
      const ba = s.carta && N.base && de(N.base.id), pr = !s.carta && N.preg && de(N.preg), D = ' data-id="';
      pon(Z.Y, s.carta ? '<span>' + (s.carta.e === 'mazo' ? '🃏 Carta del mazo' : s.carta.e === 'abierta' ? '🧵 Carta abierta' + (viva(s).u || textos(s).length ? '' : ': contala vos') : '✔ Carta cerrada') + '</span>' + (ba ? bt('volver', '↩ ' + (N.base.mos ? N.base.m ? '📺 ' : '🗺 ' : '') + 'Volver a «' + esc(tit(ba)) + '»', dis + ' title="' + (N.base.mos ? N.base.m ? 'Los jugadores vuelven a ver la escena de antes' : 'Los jugadores vuelven al mapa' : 'Nadie la vio: volvés vos solo') + '"' + (N.base.sac ? ' class="pri"' : '')) : '') + (!(ba && N.base.sac) && s.carta.e === 'mazo' ? '<button type="button" class="pri" data-n="sacar"' + D + s.id + '"' + dis + '>🃏 Sacar</button>' : '') + (s.carta.e === 'abierta' && !(ba && N.base.sac) ? bt('cerrada', '✔ Se cerró', D + s.id + '"') : '')
        : pr ? '<span>¿Cómo quedó «' + esc(tit(pr)) + '»?</span>' + bt('abierta', '🧵 Abierta', D + pr.id + '" title="Tiene que volver: queda en el mazo, en «Quedaron abiertas»"') + bt('cerrada', '✔ Se cerró', D + pr.id + '"') : '');
      const NT = notas(s); pon(Z.K, (c.mazo && c.mazo.ok ? bt('mazo', '🃏 Mazo', N.lista === 'mazo' ? ' class="on"' : '') : '') + (NT.length ? bt('nota', '🔒 Mi nota', N.nota ? ' class="on"' : '') : '') + c.kit(s).map(x => bt('kit', esc(x.t), ' data-k="' + esc(x.k) + '" title="' + esc(x.ti || '') + '"')).join('') + (N.ens ? '' : bt('ens', '🎭 Ensayar', ' title="Practicar la sesión: los jugadores no ven nada y no queda nada guardado"')));
      pon(Z.F, F.length > 1 && 'fotos' in s ? '<div>' + F.map(f => '<button type="button" data-n="fot" data-f="' + esc(f.id) + '" class="f' + (f.id === v.id ? ' viva' : '') + (f.id === z.id ? ' sel' : '') + '"><img src="' + esc(f.u) + '" alt=""><small>' + esc(f.n) + '</small></button>').join('') + '</div>' + (z.id !== v.id ? '<button type="button" class="pri" data-n="fotok" data-f="' + esc(z.id) + '"' + dis + '>' + (lv ? '📺 Mostrar' : '✔ Dejar lista') + ' «' + esc(z.n) + '»</button>' : '') : '');
      pon(Z.C, conts(s).map(k => { const E = (k.ef || []).filter(x => (x.x || '').trim()).sort((p, q) => p.en - q.en), a = E.filter(x => x.en <= k.v).pop(), q = E.find(x => x.en > k.v), b = (n, t, ti) => bt(n, t, ' data-c="' + esc(k.id) + '" title="' + ti + '"');
        return '<div class="nrCt"><span><b>' + esc(k.n || 'Contador') + '</b> ' + k.v + ' de ' + k.mx + (a ? '<small><b>' + a.en + ':</b> ' + esc(a.x) + '</small>' : '') + (q ? '<small>Al llegar a ' + q.en + ': ' + esc(q.x) + '</small>' : '') + '</span>' + b('ct-', '−', 'Bajar') + b('ct+', '＋', 'Subir') + b('ctv', k.ver ? '👁' : '🙈', k.ver ? 'Lo ven' : 'Solo vos') + '</div>' }).join(''));
      if (N.lista === 'mazo') {
        pon(Z.B, '<div class="nrQ"><input data-n="cq" maxlength="80" placeholder="🔎 Buscar, o anotar algo que quedó abierto…" aria-label="Buscar una carta, o anotar algo que quedó abierto">' + bt('cnueva', '＋', ' title="Anotarlo como algo que quedó abierto"') + '</div><div></div>'); pon(Z.B.lastElementChild, hMazo());
      } else if (N.lista) {   // el buscador no se vuelve a dibujar mientras se escribe
        const ord = { prep: 1, lista: 0, jugada: 3, arch: 4 };
        if (pon(Z.B, '<div class="nrQ"><select data-n="ses" aria-label="Sesión">' + c.ses().filter(x => !x.banco || !x.compartido || !(c.mazo && c.mazo.ok)).sort((a, b) => (ord[a.estado] || 0) - (ord[b.estado] || 0) || a.nombre.localeCompare(b.nombre)).map(x => '<option value="' + x.id + '"' + (x.id == N.ses ? ' selected' : '') + '>' + (x.banco ? '⚡ ' : '') + esc(x.nombre) + (x.estado === 'jugada' ? ' ✔' : x.estado === 'arch' ? ' 📦' : '') + '</option>').join('') + '</select><input data-n="q" type="search" placeholder="🔎 Buscar en todas" aria-label="Buscar escena"></div><div></div>')) Z.B.querySelector('input').value = N.q;
        pon(Z.B.lastElementChild, hLista() + '<p><a href="dm-escenarios.html?esc=' + s.id + '" target="_blank">✏ Editar «' + esc(tit(s)) + '» en Escenarios</a></p>');
      } else pon(Z.B, hTextos(s));
      const n = textos(s).length, k = idx(s);
      pon(Z.P, n ? bt('tx-', '◀', ' title="Texto anterior (←)"' + (k > 0 ? '' : ' disabled')) + bt('fs-', 'A−', ' title="Letra más chica"') + bt('fs+', 'A+', ' title="Letra más grande"') + '<span>' + (k + 1) + ' de ' + n + '</span>' + bt('auto', '👁<span class="lg"> Al avanzar</span>', (auto ? ' class="on"' : '') + ' aria-pressed="' + auto + '" title="Al pasar a un texto se revela solo, si están viendo esta escena"') + '<button type="button" class="pri" data-n="tx+" title="Seguir leyendo (→)">Seguir ▶</button>' : '');
      const q = s.carta ? null : sigue(c, s); pon(Z.S, q ? img(viva(q.d).u) + '<div><small>Sigue' + (q.t ? ' · ' + esc(q.t) : '') + (q.n > 1 ? ' · 🔀 ' + q.n + ' caminos' : '') + '</small><b>' + esc(tit(q.d)) + '</b></div>' + bt('ver', '👁 Mirar', ' data-id="' + q.d.id + '" title="Verla solo vos"') + (live(q.d) ? '' : bt('mos', '📺 Mostrar', ' data-id="' + q.d.id + '"' + dis)) : '');
      if (N.sube) { N.sube = false; if (!N.lista) aLaVista() } fin();
    }
    const conts = s => ((ses(s.escenario_id) || {}).conts || []).filter(k => k.al === 'ses' || (k.al === 'lug' ? nrm(k.l) === nrm(s.lugar) : k.e == s.id));
    function aLaVista() { const x = Z.B.querySelector('.nrX.cur'); Z.B.scrollTop = x && idx(de(N.v)) > 0 ? x.offsetTop - 6 : 0 }
    // ¿queda texto de este bloque más abajo? entonces «Seguir» primero baja
    const falta = () => { const x = !N.lista && Z.B.querySelector('.nrX.cur'); return x && x.offsetHeight > Z.B.clientHeight - 12 && x.offsetTop + x.offsetHeight > Z.B.scrollTop + Z.B.clientHeight + 6 };
    function fin() { const b = Z.P.querySelector('[data-n="tx+"]'), s = de(N.v); if (!b || !s) return; const f = falta(), u = idx(s) >= textos(s).length - 1, t = f ? 'Bajar ▼' : u ? 'Fin ✔' : 'Seguir ▶'; if (b.textContent !== t) b.textContent = t; b.disabled = !f && u }
    const puede = b => b && !b.p && !b.v;
    async function revelar(s, L) { if (auto && live(s)) for (const b of L.filter(puede)) await c.ojo(s.id, b.id, true) }
    async function mover(d) {
      const s = de(N.v); if (!s) return; if (N.lista) { N.lista = false; N.sube = true; pintar(); return }
      if (N.nota) { N.nota = false; aLaVista(); pintar(); if (d > 0) return }
      if (d > 0 && falta()) { Z.B.scrollTop += Z.B.clientHeight * .8; fin(); return }
      const B = textos(s), i = idx(s), j = i + d; if (j < 0 || j >= B.length) return;
      anota(s, B[j]); N.sube = true; pintar(); if (d > 0) await revelar(s, [B[i], B[j]]);
    }
    async function mostrar(id) {
      if (N.hace) return; const s = de(id); if (!s) return; N.hace = true; pintar();
      try { if (await c.mostrar(id) !== false) { N.pant = id; N.lista = false; if (N.v != id) mirar(s); await revelar(s, [textos(s)[idx(s)]]) } } finally { N.hace = false; pintar() }
    }
    function grande(u) {
      const o = document.createElement('div'); o.id = 'nrGr'; o.innerHTML = '<img src="' + esc(u) + '" alt=""><span>👁 La ves solo vos · tocá para cerrar</span>';
      const x = () => { o.remove(); document.removeEventListener('keydown', k, true) }, k = e => { if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); x() } };
      ['pointerdown', 'wheel', 'dblclick'].forEach(v => o.addEventListener(v, e => e.stopPropagation())); o.onclick = x; document.addEventListener('keydown', k, true); const f = document.fullscreenElement; (f && f !== document.documentElement ? f : document.body).appendChild(o);
    }
    // 🎭 ensayo
    function aviso(t) { N.av = t; pintar(); clearTimeout(N.avT); N.avT = setTimeout(() => { N.av = ''; if (N.ens) pintar() }, 4000) }
    function mesa() {   // la mesa de mentira: todo oculto, como si recién empezara
      const cl = x => JSON.parse(JSON.stringify(x)), E = cl(real.ses()), S = cl(real.esc()), t = { escena_id: null, mostrando: false }, d = id => S.find(x => x.id == id), no = q => () => { aviso('Acá ' + q + '. Ensayando no se hace.'); return Promise.resolve() };
      S.forEach(s => (s.bloques || []).forEach(b => { b.v = false }));
      return Object.assign(Object.create(real), {
        ses: () => E, esc: () => S, est: () => t, listo: () => true, err: () => '', lista: null, partir: null, donde: async () => null, hacer: (k, s) => { const x = real.kit(s).find(y => y.k === k); aviso('En la partida: ' + (x ? x.ti || x.t : 'eso') + '.') },
        mostrar: async id => { const s = d(id), g = E.find(x => x.id == s.escenario_id); t.escena_id = s.id; t.mostrando = true; if (g && !s.carta) (g.diario = g.diario || []).push({ k: 'esc', e: s.id }); return true },
        mapa: async () => { t.mostrando = false }, volver: async b => { t.escena_id = b.id; t.mostrando = b.m; return true }, foto: async (e, f) => { d(e).foto = f || null },
        ojo: async (e, id, on) => { const s = d(e); S.forEach(x => { if (x.escenario_id == s.escenario_id) (x.bloques || []).forEach(b => { if (b.id == id && b.k !== 'nota') b.v = on }) }); pintar() },
        cont: async (e, id, fn) => { const k = ((E.find(x => x.id == d(e).escenario_id) || {}).conts || []).find(x => x.id === id); if (k) { fn(k); k.v = Math.max(0, Math.min(k.mx, k.v || 0)); pintar() } },
        mazo: real.mazo && { ok: real.mazo.ok, hoy: real.mazo.hoy, nom: real.mazo.nom, estado: async (id, e) => { const s = d(id); s.carta = Object.assign({}, s.carta, { e }); pintar() }, nueva: no('se anota la carta') },
        cerrar: () => { ensayar(false); real.cerrar() } });
    }
    function ensayar(on) {
      if (N.ens === on || N.hace) return; clearTimeout(N.avT); N.av = ''; N.lista = false; N.nota = false; N.f = null; N.preg = null;
      if (on) { const s = de(N.v), a = s && s.carta && N.base ? N.base.id : N.v; POS0 = { v: N.v, base: N.base, ses: N.ses }; N.ens = true; el.classList.remove('mas'); c = mesa(); POS = {}; N.base = null; N.pant = null; N.v = a }
      else { N.ens = false; c = real; POS = lee('narrPos', {}); N.v = POS0.v; N.base = POS0.base; N.ses = POS0.ses; N.pant = (c.est() || {}).escena_id || null }
      N.sube = true; pintar();
    }
    // tiradas.js escucha los [data-pd] de toda la página: ensayando, el botón lleva otro nombre (hTextos)
    el.addEventListener('click', e => { const b = N.ens && e.target.closest('[data-ep]'); if (b) { e.preventDefault(); e.stopPropagation(); aviso('En la partida: les pide ' + b.textContent.replace(/^\W+/, '').trim() + '.') } }, true);
    el.addEventListener('click', async e => {
      const b = e.target.closest('[data-n]'); if (!b || b.disabled || e.target.closest('.pdB')) return; const a = b.dataset.n, s = de(N.v); if (b.tagName === 'A') e.preventDefault();
      if (a === 'x') c.cerrar(); else if (a === 'ens') ensayar(!N.ens); else if (a === 'min') c.achicar();
      else if (a === 'q' || a === 'cq' || a === 'ses' || !s) return;
      else if (a === 'esc-' || a === 'esc+') { const L = enOrden(c, s.escenario_id), d = L[L.findIndex(x => x.id == s.id) + (a === 'esc+' ? 1 : -1)]; if (d) { N.lista = false; mirar(d); pintar() } }
      else if (a === 'mazo') { N.cq = ''; N.lista = N.lista === 'mazo' ? false : 'mazo'; N.sube = true; Z.B.scrollTop = 0; pintar(); if (N.lista && c.lista) c.lista() }
      else if (a === 'sacar') sacar(+b.dataset.id);
      else if (a === 'volver') volver();
      else if (a === 'abierta' || a === 'cerrada') { if (N.preg == b.dataset.id) N.preg = null; pintar(); c.mazo.estado(+b.dataset.id, a) }
      else if (a === 'cnueva') nueva();
      else if (a === 'lista') { N.lista = N.lista !== true; N.q = ''; if (!s.carta) N.ses = s.escenario_id; N.sube = true; Z.B.scrollTop = 0; pintar(); if (N.lista && c.lista) c.lista() }
      else if (a === 'ver') { const d = de(b.dataset.id); if (d) { N.lista = false; mirar(d); pintar() } }
      else if (a === 'mos') { const x = de(b.dataset.id); if (x && x.carta && c.mazo && c.mazo.ok) sacar(x.id); else mostrar(+b.dataset.id) }
      else if (a === 'mapa') { if (N.hace) return; N.hace = true; pintar(); try { await c.mapa() } finally { N.hace = false; pintar() } }
      else if (a === 'grande') grande(b.dataset.u);
      else if (a === 'fot') { N.f = b.dataset.f; pintar() }
      else if (a === 'fotok') { const f = b.dataset.f; N.hace = true; pintar(); try { await c.foto(s.id, f) } finally { N.hace = false; N.f = null; pintar() } }
      else if (a === 'partir') c.partir(s.id, b.dataset.b);
      else if (a === 'ojo') { const x = (s.bloques || []).find(y => String(y.id) === b.dataset.b); if (x) c.ojo(s.id, x.id, !x.v) }
      else if (a === 'tx') { const x = textos(s).find(y => String(y.id) === b.dataset.b); if (x && !String(getSelection())) { if (idx(s) === textos(s).indexOf(x)) return; anota(s, x); N.sube = true; pintar() } }
      else if (a === 'tx-' || a === 'tx+') mover(a === 'tx+' ? 1 : -1);
      else if (a === 'fs-' || a === 'fs+') { fs = Math.max(13, Math.min(44, fs + (a === 'fs+' ? 2 : -2))); pone(c.fs[0], fs); el.style.setProperty('--nf', fs + 'px'); fin() }
      else if (a === 'auto') { auto = !auto; pone('narrAuto', auto ? 1 : 0); pintar(); revelar(s, [textos(s)[idx(s)]]) }
      else if (a === 'nota') { N.nota = !N.nota; if (N.lista) { N.lista = false; pintar() } if (N.nota) { const x = Z.B.querySelector('.nrN'); if (x) Z.B.scrollTop = x.offsetTop - 6 } else aLaVista(); pintar() }
      else if (a === 'mas') { el.classList.toggle('mas'); pintar(); fin() }
      else if (a === 'kit') c.hacer(b.dataset.k, s);
      else if (a === 'ct-' || a === 'ct+') c.cont(s.id, b.dataset.c, x => { x.v = (x.v || 0) + (a === 'ct+' ? 1 : -1) });
      else if (a === 'ctv') { const k = conts(s).find(x => x.id === b.dataset.c), v = !(k && k.ver); c.cont(s.id, b.dataset.c, x => { x.ver = v }) }
    });
    el.addEventListener('change', e => { if (e.target.dataset.n === 'ses') { N.ses = +e.target.value; N.q = ''; Z.B._h = ''; pintar() } });
    el.addEventListener('input', e => { if (e.target.dataset.n === 'cq') { N.cq = e.target.value; pon(Z.B.lastElementChild, hMazo()) } if (e.target.dataset.n === 'q') { N.q = e.target.value; pon(Z.B.lastElementChild, hLista()) } });
    async function nueva() { const i = Z.B.querySelector('[data-n=cq]'), t = i && i.value.trim(); if (!t) return; i.value = ''; N.cq = ''; await c.mazo.nueva(t.slice(0, 80)); pintar() }
    el.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.dataset.n === 'cq') { e.preventDefault(); nueva() } });
    Z.B.addEventListener('scroll', fin, { passive: true });
    function tecla(e) {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName || '')) return false;
      const d = e.key === 'ArrowRight' || e.key === 'PageDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'PageUp' ? -1 : 0; if (!d) return false; e.preventDefault(); mover(d); return true;
    }
    addEventListener('storage', e => { if (e.key === 'narrPos' && el.isConnected && !N.ens) { POS = lee('narrPos', {}); N.sube = true; pintar() } });   // se avanzó en la otra pantalla
    const ir = id => { const s = de(id); if (!s) return; N.pant = (c.est() || {}).escena_id || null; N.lista = false; if (!s.carta || !N.base || N.base.sac != s.id) mirar(s); else { N.v = s.id; N.sube = true } pintar() };
    return { el, pintar, tecla, ir, lista: () => N.lista && (N.lista = false, N.sube = true, pintar(), true), ensayar, ensaya: () => N.ens, mazo: () => { N.cq = ''; N.lista = 'mazo'; N.sube = true; pintar() }, escena: () => de(N.v), base: () => N.base, conts: () => { const s = de(N.v); return s ? conts(s) : [] }, acomodar: () => { aLaVista(); fin() } };
  }
  return { crear, fotos, viva, tit, jugadas };
})();
