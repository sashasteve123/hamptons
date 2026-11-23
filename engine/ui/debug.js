// The debug panel (Menu → Debug, or the ` key): see what's going on and make things happen.
//  - Overlays: frame time and counts, who's who (name, what they're doing, their needs), the walkable grid, seats
//    and spots, doors; a list of recent errors
//  - Time: speed, the next hour / day / season, pause the world but not you
//  - Make it happen: a scene between two people (any written one, or one that writes itself), tonight's set piece,
//    an unsigned note, fireworks, any weather
//  - Go anywhere (every scene), bring anyone to you or go to them, and read anyone's state
//  - The save: copy it, download it, wipe it
// World-agnostic: it only reads what the engine and world already have.
import { TS } from '../core/util.js';

export function makeDebug(G, root) {
  const { world, state } = G, ui = G.ui, S = () => (state.settings.debug ||= { fps: false, who: false, grid: false, spots: false });
  const errors = [];
  addEventListener('error', e => { errors.unshift(`${new Date().toLocaleTimeString()} ${e.message} (${(e.filename || '').split('/').pop()}:${e.lineno})`); if (errors.length > 30) errors.pop(); badge(); });
  addEventListener('unhandledrejection', e => { errors.unshift(`${new Date().toLocaleTimeString()} ${e.reason?.message || e.reason}`); if (errors.length > 30) errors.pop(); badge(); });
  const css = document.createElement('style'); css.textContent = `
.dbg h3{margin:12px 0 6px;font:600 15px var(--f-display)}.dbg .chips{display:flex;flex-wrap:wrap;gap:6px}.dbg .chip.on{background:var(--ink);color:var(--paper)}
.dbg select,.dbg input{font:15px var(--f-body);padding:5px 8px;border:1px solid var(--line);border-radius:8px;background:#fff;max-width:100%}
.dbg pre{font:12px/1.4 ui-monospace,Menlo,monospace;background:#f6efe4;border:1px solid var(--line);border-radius:8px;padding:8px;max-height:240px;overflow:auto;white-space:pre-wrap;margin:6px 0 0}
.dbg .err{color:#a8303a}.dbghud{position:absolute;left:12px;bottom:12px;z-index:4;pointer-events:none;font:12px/1.35 ui-monospace,Menlo,monospace;color:#fff;background:rgba(20,14,20,.72);border-radius:8px;padding:6px 9px;white-space:pre}`;
  document.head.appendChild(css);
  const hud = document.createElement('div'); hud.className = 'dbghud'; hud.style.display = 'none'; root.appendChild(hud);
  function badge() { if (S().fps) hud.dataset.err = errors.length; }

  // ---- overlays: drawn in world space after everything else ----
  G.on('overlay', (ctx, time, sc) => { const o = S(); if (!(o.who || o.grid || o.spots)) return;
    const cam = G.view.cam, VW = G.view.VW / (G.view.zoom || 1), VH = G.view.VH / (G.view.zoom || 1), x0 = Math.max(0, Math.floor(cam.x / TS)), y0 = Math.max(0, Math.floor(cam.y / TS)), x1 = Math.min(sc.w, Math.ceil((cam.x + VW) / TS) + 1), y1 = Math.min(sc.h, Math.ceil((cam.y + VH) / TS) + 1);
    ctx.save();
    if (o.grid) { for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { if (sc.solid?.[y]?.[x]) { ctx.fillStyle = 'rgba(220,40,60,.22)'; ctx.fillRect(x * TS, y * TS, TS, TS); } ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.lineWidth = .3; ctx.strokeRect(x * TS, y * TS, TS, TS); }
      ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.font = '4px monospace'; for (let y = y0; y < y1; y += 2) for (let x = x0; x < x1; x += 2) ctx.fillText(`${x},${y}`, x * TS + 1, y * TS + 5);
      for (const d of sc.doors || []) { ctx.strokeStyle = 'rgba(80,200,255,.9)'; ctx.lineWidth = 1; ctx.strokeRect(d.x * TS + 1, d.y * TS + 1, TS - 2, TS - 2); } }
    if (o.spots) for (const [id, s] of Object.entries(sc.spots || {})) { if (!Array.isArray(s)) continue; const X = (s[0] + .5) * TS, Y = (s[1] + .5) * TS; ctx.fillStyle = s[2] === 'sit' ? 'rgba(255,200,60,.85)' : s[2] === 'lie' || s[2] === 'sleep' ? 'rgba(160,120,255,.85)' : 'rgba(120,230,140,.85)'; ctx.beginPath(); ctx.arc(X, Y, 2.2, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = '3.4px monospace'; ctx.fillText(id.slice(0, 16), X + 3, Y + 1); }
    if (o.who) for (const p of G.peopleHere()) { if (p === G.me()) continue; const n = G.needs?.(p) || {}, low = Object.entries(n).filter(([, v]) => v != null && v < 30).map(([k]) => k);
      const lines = [p.short + (p.def.core ? ' ★' : ''), `${p.goal?.act || p.pose || '-'} @ ${G.places?.[p.goal?.place]?.name || p.goal?.place || '-'}`, low.length ? 'low: ' + low.join(' ') : '', (p.def.traits || []).slice(0, 3).join(', ')].filter(Boolean);
      ctx.font = '4px monospace'; const w = Math.max(...lines.map(l => ctx.measureText(l).width)) + 4, X = p.x - w / 2, Y = p.y - 62 - lines.length * 5;
      ctx.fillStyle = 'rgba(20,14,20,.7)'; ctx.fillRect(X, Y, w, lines.length * 5 + 2); ctx.fillStyle = '#fff'; lines.forEach((l, i) => ctx.fillText(l, X + 2, Y + 5 + i * 5)); }
    ctx.restore(); }, { priority: -10, name: 'debug' }); // over everything (it used to be overwritten by the game's own overlay)
  // the corner readout
  let fr = 0, acc = 0, last = performance.now(), ms = 0;
  (function tick() { const t = performance.now(), dt = t - last; last = t; acc += dt; fr++; if (acc > 500) { ms = acc / fr; acc = 0; fr = 0;
      if (S().fps) { const me = G.me(), sc = G.scene?.(G.here()); hud.style.display = '';
        hud.textContent = `${(1000 / ms).toFixed(0)} fps · ${ms.toFixed(1)} ms\n${G.here()} · tile ${me ? Math.floor(me.x / TS) + ',' + Math.floor(me.y / TS) : '-'}\n${G.clock.weekdayName()} ${G.clock.clockStr()} · ${G.clock.season()} day ${G.clock.dayOfSeason()} · ${state.weather}\npeople here ${G.peopleHere().length} · crowd ${G._crowdCount ?? 0} · scene ${G.drama?.live() ? 'playing' : '-'}${errors.length ? `\nerrors ${errors.length}` : ''}`; }
      else hud.style.display = 'none'; }
    requestAnimationFrame(tick); })();

  // ---- the panel ----
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  function open() {
    const body = document.createElement('div'), D = world.drama || {}, o = S(); body.className = 'dbg';
    const me = G.me(), people = Object.values(G.people).sort((a, b) => (b.def.core ? 1 : 0) - (a.def.core ? 1 : 0) || a.name.localeCompare(b.name));
    const sceneIds = Object.keys(G.scenesById ? G.scenesById() : {}).length ? Object.keys(G.scenesById()) : [world.map.id, ...world.homes.map(h => h.id)];
    const tog = (k, l) => `<button class="chip${o[k] ? ' on' : ''}" data-tog="${k}" type="button">${l}</button>`, act = (k, l) => `<button class="chip" data-act="${k}" type="button">${l}</button>`;
    body.innerHTML = `
      <h3>Show</h3><div class="chips">${tog('fps', 'Frame time & where')}${tog('who', 'Who\'s who')}${tog('grid', 'Walkable grid & doors')}${tog('spots', 'Seats & spots')}</div>
      <h3>Time</h3><div class="chips">${[['x1', 'Normal'], ['x4', 'Fast'], ['x20', 'Very fast']].map(([k, l]) => act('speed:' + k, l)).join('')}${act('hour', '+1 hour')}${act('day', 'Next day')}${act('season', 'Next season')}${act('pause', G.paused ? 'Unpause' : 'Pause')}${act('unstick', 'I\'m stuck (U)')}</div>
      <h3>Weather</h3><div class="chips">${['clear', 'rain', 'storm', 'fog', 'snow', 'heat', 'wind'].map(w => act('wx:' + w, w)).join('')}</div>
      <h3>Make it happen</h3><div class="chips">${act('gen', 'A scene that writes itself, here')}${act('fireworks', 'Fireworks')}${act('whisper', 'An unsigned note')}${act('opening', 'Replay the opening')}${act('party', 'Tonight’s party')}</div>
      <div class="chips" style="margin-top:6px"><select data-vig aria-label="Written scene"><option value="">A written scene…</option>${(D.vignettes || []).map(v => `<option value="${esc(v.id)}">${esc(v.id)} (${esc(v.who.join(' & '))})</option>`).join('')}</select>${act('vig', 'Go and watch it')}</div>
      <div class="chips" style="margin-top:6px"><select data-ev aria-label="Set piece"><option value="">A set piece…</option>${(D.calendar || []).map(e => `<option value="${esc(e.id)}">${esc(e.name)}</option>`).join('')}</select>${act('ev', 'Go to it')}</div>
      <h3>Go anywhere</h3><div class="chips"><select data-scene aria-label="Scene">${sceneIds.map(id => `<option value="${esc(id)}"${id === G.here() ? ' selected' : ''}>${esc(G.scene(id)?.name || id)} (${esc(id)})</option>`).join('')}</select>${act('go', 'Go')}</div>
      <h3>Anyone</h3><div class="chips"><select data-who aria-label="Person">${people.filter(p => p !== me).map(p => `<option value="${p.id}">${esc(p.name)}${p.def.core ? ' ★' : ''}</option>`).join('')}</select>${act('bring', 'Bring them here')}${act('goto', 'Go to them')}${act('inspect', 'Their state')}${act('play', 'Play as them')}</div>
      <pre data-out hidden></pre>
      <h3>The save</h3><div class="chips">${act('copy', 'Copy save')}${act('wipe', 'Wipe save and restart')}</div>
      <h3>Errors ${errors.length ? `(${errors.length})` : ''}</h3>${errors.length ? `<pre class="err">${esc(errors.join('\n'))}</pre>` : '<p class="sub">None so far.</p>'}`;
    const out = body.querySelector('[data-out]'), show = t => { out.hidden = false; out.textContent = t; };
    const val = k => body.querySelector(`[data-${k}]`)?.value, who = () => G.people[val('who')];
    body.addEventListener('click', async e => { const b = e.target.closest('[data-tog],[data-act]'); if (!b) return;
      if (b.dataset.tog) { o[b.dataset.tog] = !o[b.dataset.tog]; b.classList.toggle('on', o[b.dataset.tog]); G.saveNow?.(); return; }
      const [a, arg] = b.dataset.act.split(':');
      if (a === 'speed') state.settings.dayMinutes = { x1: state.settings._dayMinutes || 30, x4: 7.5, x20: 1.5 }[arg] ?? 30, arg === 'x1' || (state.settings._dayMinutes ||= state.settings.dayMinutes);
      if (a === 'unstick') { ui.close(); G.unstick(); return; }
      if (a === 'hour') G.skip(60); if (a === 'day') G.skip(1440); if (a === 'season') G.skip(1440 * (world.calendar?.seasonLength || 7));
      if (a === 'pause') { ui.togglePause?.(); b.textContent = G.paused ? 'Unpause' : 'Pause'; }
      if (a === 'wx') { state.weather = arg; if (G.weatherNow) Object.assign(G.weatherNow, { kind: arg }); ui.toast('Weather', arg); }
      if (a === 'gen' && state.drama) { state.drama.lastT = -1e9; ui.toast('A scene', 'One will start between two people near you who are standing about (give it a few seconds).'); }
      if (a === 'fireworks') { G.fx.fireworks = performance.now() + 60000; ui.toast('Fireworks', 'Best seen outdoors after dark.'); }
      if (a === 'whisper') { const w = (D.whispers || [])[Math.floor(Math.random() * (D.whispers || []).length)]; if (w) G.notes.deliver(me.id, { from: null, kind: 'note', text: w.text.replace(/\{name\}/g, me.short), anon: true }); }
      if (a === 'opening' && state.drama) { state.drama.opened = 0; ui.close(); G.drama.opening(); return; }
      if (a === 'party') { const pl = G.places[G.partyPlace?.()]; if (pl) { ui.close(); G.jumpTo(Math.max(G.clock.hour(), 22)); G.goQuietly(pl.scene, pl.id); return; } }
      if (a === 'vig') { const v = (D.vignettes || []).find(x => x.id === val('vig')); if (!v) return; ui.close();
        if (v.season) G.setSeason(v.season); for (let i = 0; i < 7 && v.days && !v.days.includes(G.clock.weekday()); i++) G.skip(1440);
        if (v.hours) G.jumpTo(v.hours[0] + .2); for (const f of [].concat(v.after || [])) state.flags[f] = 1; if (state.drama) { delete state.drama.seen[v.id]; state.drama.lastT = -1e9; }
        const scId = v.scene || G.places[v.at]?.scene, pl = G.places[v.at], sp = pl?.spots?.map(s => Array.isArray(s) ? s : G.scene(scId)?.spots?.[s]).find(Boolean) || v.tile;
        if (scId && sp) G.place(me, scId, sp[0] + 3, sp[1] + 1); return; }
      if (a === 'ev') { const ev = (D.calendar || []).find(x => x.id === val('ev')); if (!ev) return; ui.close(); if (ev.season) G.setSeason(ev.season);
        for (let i = 0; i < 7 && G.clock.dayOfSeason() !== ev.day; i++) G.skip(1440); G.jumpTo((ev.from || 19) + .3); const pl = G.places[ev.place]; if (pl) G.goQuietly(pl.scene, pl.id); return; }
      if (a === 'go') { const id = val('scene'), sc = G.scene(id); if (!sc) return; ui.close(); const e = (G.edges?.[id] || [])[0], s0 = Object.values(sc.spots || {}).find(Array.isArray);
        const t = e?.tile || s0 || [Math.floor(sc.w / 2), Math.floor(sc.h / 2)]; G.place(me, id, t[0], t[1]); return; }
      const p = who(); if (!p) return;
      if (a === 'bring') { p.follow = null; p.hold = false; G.place(p, me.scene, Math.round(me.x / TS) + 1, Math.round(me.y / TS)); p.goalKey = 'here'; ui.toast(p.short, 'is here.'); }
      if (a === 'goto') { if (!p.scene) return show(`${p.name} is on the way somewhere.`); ui.close(); G.place(me, p.scene, Math.round(p.x / TS) + 1, Math.round(p.y / TS)); return; }
      if (a === 'play') { ui.close(); G.switchTo?.(p.id); return; }
      if (a === 'inspect') { const R = G.social.rel(p.id, me.id), Rm = G.social.rel(me.id, p.id);
        show(JSON.stringify({ name: p.name, scene: p.scene, tile: p.scene ? [Math.floor(p.x / TS), Math.floor(p.y / TS)] : null, pose: p.pose, moving: p.moving, goal: p.goal, hold: !!p.hold, follow: p.follow || null,
          needs: G.needs?.(p), mood: Math.round(p.mood ?? 0), drunk: Math.round(p.drunk || 0), money: p.money, traits: p.def.traits, outfit: p.outfit, theyFeel: { f: R.f, r: R.r, dating: !!R.dating }, youFeel: { f: Rm.f, r: Rm.r },
          remembers: G.memory?.of(p.id).filter(m => m.by === me.id).map(m => m.k), skills: G.skillsOf?.(p) }, null, 2)); }
      if (a === 'copy') { try { await navigator.clipboard.writeText(JSON.stringify(state)); ui.toast('Save copied', 'It\'s on your clipboard.'); } catch { show(JSON.stringify(state).slice(0, 4000) + ' …'); } }
      if (a === 'wipe') ui.choose('Wipe the save?', 'Everything goes: your summers, your house, who loves you. There is no undo.', [{ t: 'Wipe it', f: () => G.newGame() }, { t: 'Keep it', f: () => {} }]);
    });
    ui.panel('Debug', 'See what\'s going on, and make things happen.', body, true);
  }
  addEventListener('keydown', e => { if (e.code === 'Backquote' && e.shiftKey && !e.target.closest?.('input,textarea,select')) { e.preventDefault(); open(); } });
  return { open, errors };
}
