// iniciativa.js — 🎲 cada jugador tira su iniciativa (setup_iniciativa.sql). Lo usa quien dirige, en Tablero y Combate.
// TINI.ok (hay SQL) · TINI.casillas() (html de las opciones) · TINI.on() · TINI.pedir(ids o null) · TINI.iniciar(fn) (fn se llama cuando cambia algo)
// Mientras falta alguien muestra el cuadro #iniOv: quién tiró, 🎲 tirar por uno, por todos los que faltan, o dejar de esperar.
window.TINI = (() => {
  const H = { ok: false, on: () => H.ok && lee('valdoriaIniJ', '1') === '1', casillas, pedir, iniciar, ver, empezar, al: false }; let D = null, fn = null, box = null, va = false, err = '', tm = 0, esp = false, fin = 0;
  const e = x => String(x ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'), lee = (k, d) => { try { return localStorage.getItem(k) ?? d } catch (x) { return d } };
  let sor = false;
  const s = document.createElement('style'); s.textContent = '#iniOv{position:fixed;left:50%;top:calc(var(--tt,56px) + 14px);transform:translateX(-50%);z-index:82;width:min(360px,calc(100vw - 20px));max-height:60vh;overflow:auto;box-sizing:border-box;background:#efe6c8;color:#222;border:3px solid #c9a227;box-shadow:0 4px 20px #000b;padding:8px 10px;font:15px Tahoma,Verdana,sans-serif}#iniOv .f{display:flex;align-items:center;gap:8px;border-bottom:1px dotted #aaa;min-height:36px}#iniOv .f span{flex:1;min-width:0;overflow-wrap:anywhere}#iniOv .f button{padding:4px 10px}#iniOv .p{color:#8b4a00}#iniOv .bs{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}#iniOv .bs button{flex:1 1 auto;padding:8px}.iniOp label{display:block;margin:4px 0}.iniOp input{width:auto;margin:0 4px 0 0}'; document.head.appendChild(s);
  function casillas() { return H.ok ? '<div class="iniOp"><label><input type="checkbox" data-ini="on"' + (H.on() ? ' checked' : '') + '> 📱 Que cada jugador tire su iniciativa</label><label' + (H.on() ? '' : ' hidden') + '><input type="checkbox" data-ini="sor"' + (sor ? ' checked' : '') + '> 😲 Los agarraron por sorpresa (tiran con desventaja)</label></div>' : '' }
  document.addEventListener('change', x => { const k = x.target.dataset && x.target.dataset.ini; if (!k) return; if (k === 'sor') sor = x.target.checked; else { try { localStorage.setItem('valdoriaIniJ', x.target.checked ? '1' : '0') } catch (y) { } const l = x.target.closest('.iniOp').querySelectorAll('label')[1]; if (l) l.hidden = !x.target.checked } }, true);   // antes que los oyentes de la página
  const pings = () => { try { ['pedido', 'combate', 'tablero', 'dados'].forEach(c => rtPing(c)) } catch (x) { } };
  function toma(d) {
    const a = D; D = d; err = ''; const k = JSON.stringify(d), igual = a && JSON.stringify(a) === k;
    if (d.n) { esp = true; fin = 0 } else if (esp) { esp = false; fin = d.a && d.q ? Date.now() + 6000 : 0; if (fin) setTimeout(pintar, 6100) }
    if (!igual) { pintar(); if (a && fn) fn() } clearTimeout(tm); if (d.n) tm = setTimeout(ver, 3000);
  }
  async function rpc(f, p) { if (va) return { error: { message: 'Esperá un segundo' } }; va = true; pintar(); let r; try { r = await sb.rpc(f, p) } catch (x) { r = { error: x } } va = false; if (r.error) { err = r.error.message || String(r.error); pintar() } return r }
  async function ver() { clearTimeout(tm); if (document.hidden) return; let r; try { r = await sb.rpc('ini_ver') } catch (x) { r = { error: x } } if (r.error) { if (D && D.n) tm = setTimeout(ver, 5000); return } H.ok = true; H.al = !!r.data.al; if (!va) toma(r.data) }
  // empieza sin pedir tiradas; si alguien tiene Alerta, primero puede cambiar (setup_alerta.sql, H.al)
  async function empezar() { const r = await rpc('ini_empezar'); if (!r.error) { toma(r.data); pings() } return r }
  async function pedir(ids) { const r = await rpc('ini_pedir', { p_ids: ids || null, p_modo: sor ? 'd' : 'n' }); if (!r.error) { sor = false; toma(r.data); pings() } return r }
  function pintar() {
    if (!D || !D.n && Date.now() > fin) { if (box) { box.remove(); box = null } return }
    if (!box) { box = document.createElement('div'); box.id = 'iniOv'; ['pointerdown', 'wheel', 'touchstart', 'dblclick', 'contextmenu'].forEach(v => box.addEventListener(v, x => x.stopPropagation(), { passive: true })); box.addEventListener('click', clic) }
    const p = document.fullscreenElement || document.body; if (box.parentNode !== p) p.appendChild(box); const no = va ? ' disabled' : '';
    const sw = D.l.filter(x => x.s), so = sw.length && sw.length === D.n;   // ⚡ ya tiraron todos y solo falta que decidan los de Alerta
    box.innerHTML = D.n ? (so ? '<b>⚡ Esperando a ' + e(sw.map(x => x.n).join(' y ')) + '</b> <small>Por Alerta puede cambiar su iniciativa con un compañero.</small>' : '<b>🎲 ' + (D.a ? 'Se suman al combate' : 'Tirando iniciativa') + '</b> <small>' + (D.n === 1 ? 'falta 1' : 'faltan ' + D.n) + '</small>') + (err ? '<div class="err">⚠ ' + e(err) + '</div>' : '') +
      D.l.filter(x => !D.a || x.p).map(x => '<div class="f' + (x.p ? ' p' : '') + '"><span>' + (x.p ? '⏳ ' : '✔ ') + e(x.n) + '</span>' + (x.p && !x.s ? '<button type="button" data-c="' + x.c + '"' + no + '>🎲 Tirar</button>' : '<b>' + x.t + '</b>') + '</div>').join("") +
      (D.a ? '' : '<small>' + (so ? 'Cuando decida, el combate empieza solo.' : 'Cuando tiren todos, el combate empieza solo.') + '</small>') + '<div class="bs"><button type="button" data-a="t"' + no + '>' + (D.a ? '🎲 Tirar por los que faltan' : so ? '⚔ Empezar sin esperar' : '⚔ Tirar por los que faltan y empezar') + '</button><button type="button" data-a="x"' + no + '>✖ No esperar</button></div>'
      : '<b>⚔ ¡Empezó el combate!</b> Turno de ' + e(D.q) + '.';
  }
  async function clic(x) {
    const b = x.target.closest('button'); if (!b) { if (D && !D.n) { fin = 0; pintar() } return } let r;
    if (b.dataset.c) { r = await rpc('ini_tirar', { p_modo: 'n', p_c: +b.dataset.c }); await ver() } else { r = await rpc('ini_cerrar', { p_tirar: b.dataset.a === 't' }); if (!r.error) toma(r.data) }
    if (!r.error) pings();
  }
  function iniciar(f) { fn = f; try { rtIniciar('pedido', ver) } catch (x) { } document.addEventListener('visibilitychange', ver); document.addEventListener('fullscreenchange', pintar); return ver() }
  return H;
})();
