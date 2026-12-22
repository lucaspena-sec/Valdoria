// hoy.js — 👥 quiénes juegan hoy (setup_muerte_hoy.sql). Una sola lista para combate, tiradas, botín, dar cosas y Terminamos por hoy.
// Lo marcado vale 18 horas; sin marcar juegan todos menos las cuentas que no aparecen en El grupo. Solo la cambia quien dirige.
// Uso: un botón con data-hoy (se rellena y abre el cuadro) · HOY.si(id del personaje) · HOY.cargar() · HOY.oyentes (se avisa cuando cambia)
window.HOY = (() => {
  const H = { ok: null, l: [], dir: false, oyentes: [], si: id => { const x = H.l.find(y => y.id === id); return !x || x.on }, abrir, cargar, pintar };
  const e = x => String(x ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'); let ov = null, err = '', ya = null, yendo = false;
  const s = document.createElement('style'); s.textContent = '#hoyOv{position:fixed;inset:0;z-index:95;background:#000a;display:flex;align-items:center;justify-content:center;padding:10px}#hoyOv[hidden]{display:none}#hoyBox{background:#efe6c8;color:#222;border:3px solid #9a8f6a;border-radius:8px;padding:12px;width:min(420px,100%);max-height:90%;overflow:auto;box-sizing:border-box}#hoyBox label{display:flex;gap:8px;align-items:center;min-height:42px;border-bottom:1px dotted #aaa;margin:0}#hoyBox input{width:20px;height:20px;margin:0;flex:none}#hoyBox label.no span{opacity:.55}#hoyBox small{display:block}'; document.head.appendChild(s);
  function pintar() {
    const si = H.l.filter(x => x.on).length;
    document.querySelectorAll('[data-hoy]').forEach(b => { b.hidden = !H.ok; const t = '👥 Juegan hoy: ' + si + ' de ' + H.l.length; if (b.textContent !== t) b.textContent = t });
    if (!ov || ov.hidden) return;
    const h = '<b>👥 ¿Quiénes juegan hoy?</b><small>Los que no juegan quedan sin tildar en combate, tiradas, botín y al terminar la noche. Vale por 18 horas.</small>' + (err ? '<div class="err">' + e(err) + '</div>' : '') +
      H.l.map(x => '<label class="' + (x.on ? '' : 'no') + '"><input type="checkbox" data-c="' + e(x.c) + '"' + (x.on ? ' checked' : '') + (H.dir && !yendo ? '' : ' disabled') + '><span><b>' + e(x.n) + '</b>' + (x.n !== x.u ? ' · ' + e(x.u) : '') + (x.va ? '<small>⚠ Ficha vacía' + (x.ot ? ': ¿no tiene que cambiar de personaje?' : '') + '</small>' : '') + '</span></label>').join('') +
      (H.dir ? '' : '<small>Solo quien dirige la mesa puede cambiarlo.</small>') + '<p style="margin:10px 0 0"><button type="button" data-a="x">✔ Listo</button>' + (H.dir ? ' <button type="button" data-a="r">↺ Como siempre</button>' : '') + '</p>';
    document.getElementById('hoyBox').innerHTML = h;
  }
  function toma(d) { const a = JSON.stringify(H.l); H.ok = true; H.l = d.l || []; H.dir = !!d.dir; pintar(); if (a !== JSON.stringify(H.l)) H.oyentes.forEach(f => { try { f() } catch (x) { } }) }
  function cargar() { return ya = ya || (async () => { try { const r = await sb.rpc('hoy_ver'); if (r.error) { if (H.ok === null) H.ok = false; pintar() } else toma(r.data) } catch (x) { } ya = null })() }
  async function fijar(c, on) { if (yendo) return; yendo = true; err = ''; let r; try { r = await sb.rpc('hoy_fijar', { p_cta: c, p_on: on }) } catch (x) { r = { error: x } } yendo = false; if (r.error) { err = r.error.message || String(r.error); pintar() } else { toma(r.data); try { rtPing('hoy') } catch (x) { } } }
  function abrir() {
    if (!ov) { ov = document.createElement('div'); ov.id = 'hoyOv'; ov.innerHTML = '<div id="hoyBox"></div>';
      ['pointerdown', 'pointermove', 'pointerup', 'wheel', 'dblclick'].forEach(k => ov.addEventListener(k, x => x.stopPropagation(), { passive: true }));
      ov.addEventListener('click', x => { const b = x.target.closest('button'); if (x.target === ov || b && b.dataset.a === 'x') ov.hidden = true; else if (b) fijar(null, null) });
      ov.addEventListener('change', x => { if (x.target.dataset.c) fijar(x.target.dataset.c, x.target.checked) }) }
    (document.fullscreenElement || document.body).appendChild(ov); ov.hidden = false; err = ''; pintar(); cargar();
  }
  document.addEventListener('click', x => { if (x.target.closest && x.target.closest('[data-hoy]')) { x.preventDefault(); abrir() } });
  H.iniciar = () => { try { rtIniciar('hoy', cargar) } catch (x) { } document.addEventListener('visibilitychange', () => { if (!document.hidden) cargar() }); return cargar() };
  return H;
})();
