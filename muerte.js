// muerte.js — 💀 salvaciones contra muerte (setup_muerte_hoy.sql). Lo usan el Tablero, Combate y la Ficha.
// m = fichas.datos.muerte = {ok, fail, k}: k = 'ronda:combatiente' de la última tirada. El servidor tira, cuenta y anota; acá solo se muestra.
window.MUERTE = (() => {
  const n = x => Math.max(0, Math.min(3, x | 0)), falta = e => !!e && (e.code === 'PGRST202' || /schema cache|could not find/i.test(e.message || ''));
  const estado = m => { m = m || {}; return n(m.fail) >= 3 ? 'muerto' : n(m.ok) >= 3 ? 'estable' : 'cae' };
  // casillas; con edit se tocan (data-mue="ok|fail" data-v="cantidad nueva")
  const casillas = (m, edit) => { m = m || {}; const f = (k, si, t) => [0, 1, 2].map(i => { const on = i < n(m[k]), c = 'mueC ' + k + (on ? ' on' : ''); return edit ? '<button type="button" class="' + c + '" data-mue="' + k + '" data-v="' + (n(m[k]) === i + 1 ? i : i + 1) + '" title="' + t + ' ' + (i + 1) + '">' + (on ? si : '○') + '</button>' : '<i class="' + c + '">' + (on ? si : '○') + '</i>' }).join('');
    return '<span class="mueS" aria-label="Éxitos ' + n(m.ok) + ', fallos ' + n(m.fail) + '">' + f('ok', '✔', 'Éxito') + '<i class="mueB">|</i>' + f('fail', '✖', 'Fallo') + '</span>' };
  const texto = r => { const m = r.m || {}; return r.nat === 20 ? '¡20 natural! Vuelve en sí con 1 PG.' : estado(m) === 'muerto' ? '☠ ' + r.t + ': tercer fallo. Murió.' : estado(m) === 'estable' ? r.t + ': tercer éxito. Queda estable, inconsciente.' : r.nat === 1 ? '1 natural: dos fallos.' : r.t + (r.t >= 10 ? ': éxito.' : ': fallo.') };
  const listo = r => { if (falta(r.error)) return { error: { message: 'Falta correr setup_muerte_hoy.sql en Supabase.' }, falta: true }; if (!r.error) try { rtPing('combate'); rtPing('dados') } catch (e) { } return r };
  const pide = async (f, a) => { try { return listo(await sb.rpc(f, a)) } catch (e) { return { error: e } } };
  const s = document.createElement('style'); s.textContent = '.mueS{white-space:nowrap}.mueC{font-style:normal;font-weight:bold;opacity:.55;margin:0 1px}.mueC.on{opacity:1}.mueC.ok.on{color:#2fae55}.mueC.fail.on{color:#e0483e}.mueB{opacity:.4;margin:0 4px;font-style:normal}.mueF{display:flex;flex-wrap:wrap;gap:2px 6px;align-items:center;margin:3px 0}button.mueC{min-width:32px;min-height:32px;padding:0;margin:2px 1px}'; document.head.appendChild(s);
  const tirar = (pj, modo) => pide('muerte_tirar', { p_pj: pj || null, p_modo: modo || 'n' });
  // renglón de quien dirige: casillas que se tocan y 🎲. Al terminar avisa con el evento valdoria-mue {error | texto}
  const fila = (pj, nom, m, ya) => { const st = estado(m); return '<div class="mueF" data-muep="' + esc(pj) + '" data-m="' + n((m || {}).ok) + '|' + n((m || {}).fail) + '">💀 <b>' + esc(nom) + '</b> ' + (st === 'muerto' ? '☠ murió ' : st === 'estable' ? 'está estable ' : 'con 0 PG ') + casillas(m, true) + (st === 'cae' ? ya ? ' <small>ya tiró en esta ronda</small>' : ' <button type="button" data-muet="1" title="Tirar la salvación por su jugador">🎲 Tirar</button>' : '') + '</div>' };
  let va = false;
  document.addEventListener('click', async e => { const b = e.target.closest && e.target.closest('.mueF button'); if (!b || va) return; va = true; const f = b.closest('.mueF'), [ok, fail] = f.dataset.m.split('|');
    const r = b.dataset.muet ? await tirar(f.dataset.muep) : await poner(f.dataset.muep, { ok, fail }, b.dataset.mue, b.dataset.v); va = false;
    document.dispatchEvent(new CustomEvent('valdoria-mue', { detail: { error: r.error && r.error.message, texto: b.dataset.muet && !r.error ? '💀 ' + texto(r.data) : '' } })) });
  const poner = (pj, m, k, v) => { const q = { ok: n(m.ok), fail: n(m.fail) }; q[k] = n(v); return pide('muerte_poner', { p_pj: pj, p_ok: q.ok, p_fail: q.fail }) };
  return { estado, fila, casillas, texto, falta, tirar };
})();
