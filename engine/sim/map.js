// MAP: the outdoor map, alive. World-agnostic: everything comes from world.map.
// - Markets (`map.markets: [{ id, days, hours, props }]`): their stalls come out on their day and hours (the props are
//   built hidden and walk-through; shown, they stand solid), and `marketOn(id)` tells the crowd to come.
// - Viewpoints (`map.viewpoints: [{ id, at, r, look, zoom, name, say, golden, act, ms }]`): stand still at one a
//   moment and the camera eases out and over to what there is to see (no letterbox: it opens up rather than leans in);
//   move and it comes back to you. One with `act` opens when that act is done (an act's `id`, e.g. climbing the
//   lighthouse), for `ms`. A line in your head the first time each day (the `golden` one in the golden hour).
// The camera rides on the build-mode camera hook (`G.build.camera`), which the frame asks once a frame.
import { TS, clamp, pick } from '../core/util.js';

export function makeMapLife(G) {
  const world = G.world, map = world.map, sc = G.outdoor, state = G.state, clock = G.clock;
  // ---- a save from before the map was redrawn (map.version): everyone who was outdoors is let go of their old spot, so
  // the start of the game places them afresh where their day takes them (the player too); cars parked on the old roads
  // and plates left on the old café tables go. And on any load, nobody is left standing inside something solid.
  const V = map.version || 1;
  if (G.hasSave && (state.mapV || 1) < V) { for (const p of Object.values(G.people)) if (p.scene === sc.id) { p.scene = null; p.goalKey = null; p.path = null; p.route = null; }
    if (state.feel?.cars) state.feel.cars = {}; if (Array.isArray(state.plates)) state.plates = state.plates.filter(pl => pl.scene !== sc.id); }
  state.mapV = V;
  const free = (x, y) => sc.solid[y]?.[x] === false;
  for (const p of Object.values(G.people)) { if (p.scene !== sc.id) continue; const tx = Math.floor(p.x / TS), ty = Math.floor((p.y - 4) / TS); if (free(tx, ty)) continue;
    let best = null; for (let r = 1; r < 12 && !best; r++) for (let dy = -r; dy <= r && !best; dy++) for (let dx = -r; dx <= r; dx++) if ((Math.abs(dx) === r || Math.abs(dy) === r) && free(tx + dx, ty + dy)) { best = [tx + dx, ty + dy]; break; }
    if (best) { p.x = (best[0] + .5) * TS; p.y = (best[1] + .5) * TS + 4; p.path = null; } else p.scene = null; }
  const markets = map.markets || [], vps = map.viewpoints || [];
  const stalls = sc.objects.filter(o => o.market);
  // ---- markets ----
  const isOn = m => { const d = clock.weekday(), h = clock.hour(); return (!m.days || m.days.includes(d)) && h >= m.hours[0] && h < m.hours[1] && !['rain', 'storm', 'snow'].includes(state.weather); };
  const on = {};
  function markets_() { for (const m of markets) { const now = isOn(m); if (on[m.id] === now) continue; on[m.id] = now;
    for (const o of stalls) { if (o.market !== m) continue; o.hidden = !now; const f = o.foot || [1, 1], x0 = Math.floor(o.p.x), y0 = Math.floor(o.p.y) + f[1] - 1;
      for (let x = x0; x < x0 + f[0]; x++) if (sc.solid[y0]?.[x] !== undefined) sc.solid[y0][x] = now; }
    sc._areas = null; } } // A* re-learns which tiles connect
  // ---- viewpoints ----
  let still = 0, active = null, until = 0, cam = null, seen = state.mapSeen || {}, lastActs = { ...(state.acts || {}) };
  const near = (me, v) => Math.hypot(me.x / TS - v.at[0], (me.y - 4) / TS - v.at[1]) <= (v.r || 1.5);
  function view(dt) {
    const me = G.me(); if (!me || me.scene !== sc.id || G.ui.blocking?.()) { active = null; cam = null; return null; }
    const acts = state.acts || {};
    for (const v of vps) if (v.act && (acts[v.act] || 0) > (lastActs[v.act] || 0)) { active = v; until = performance.now() + (v.ms || 12000); say(v); }
    lastActs = { ...acts };
    if (active?.act) { if (performance.now() > until || me.moving) active = null; }
    else { const v = !me.moving && vps.find(x => !x.act && near(me, x)); still = v ? still + dt : 0; if (v && still > 1.2) { if (active !== v) say(v); active = v; } else if (!v || me.moving) active = null; }
    // ease the camera out to the view, and back to you
    const tx = active ? me.x + (active.look[0] * TS - me.x) * .8 : me.x, ty = active ? me.y + (active.look[1] * TS - me.y) * .8 : me.y, tz = active ? active.zoom : 1.36 * (state.settings.zoom || 1);
    if (!cam) { if (!active) return null; cam = { x: me.x, y: me.y, zoom: 1.36 * (state.settings.zoom || 1) }; }
    const k = 1 - Math.pow(.04, dt); cam.x += (tx - cam.x) * k * .5; cam.y += (ty - cam.y) * k * .5; cam.zoom += (tz - cam.zoom) * k * .5;
    if (!active && Math.hypot(cam.x - me.x, cam.y - me.y) < 3 && Math.abs(cam.zoom - tz) < .02) { cam = null; return null; }
    return { x: cam.x, y: cam.y - 18, zoom: cam.zoom };
  }
  function say(v) { const day = clock.dayIndex(), k = v.id; if (seen[k] === day) return; seen[k] = day; state.mapSeen = seen;
    const golden = clock.golden?.() > .3 && v.golden, line = golden ? v.golden : pick(v.say || []); if (line) G.inner?.(line); }
  let tm = 0;
  function tick(dt) { if ((tm += dt) > 2) { tm = 0; markets_(); } }
  markets_();
  // ride on the build camera: the frame asks it once a frame
  if (G.build?.camera) { const c0 = G.build.camera; let last = performance.now(); G.build.camera = () => { const r = c0(); const now = performance.now(), dt = Math.min(.1, (now - last) / 1000); last = now; tick(dt); return r || view(dt); }; }
  return { marketOn: id => !!on[id], view: () => active, viewpoints: vps };
}
