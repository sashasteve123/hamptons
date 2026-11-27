// FEEL: being there (G.feel). World-agnostic: Hamptons words and the few outdoor coordinates are world.feel (data/feel.js),
// the hurricane's days are world.weather.hurricane (render/weather.js). Everything else is read off the ground:
//   - the sea: how deep it is where you stand (from the shore distance), so you wade in to the knees, the hips, the waist
//     and then swim; float, dive under a wave, splash; come out wet, glistening, and dry in the sun. Lifeguards whistle you
//     out in lightning or a rip; in winter only a polar plunge. Others swim more on hot afternoons.
//   - a sailboat at a dock by the marina place: out alone or with people; steer by pointing (she turns toward the way you
//     press, the wind matters: no sailing into it, fastest across it), the sail fills, a wake, drop anchor, swim off her,
//     watch the sunset, sail her home or skip. G.feel.sail(opts); G.feel.race(opts) for a regatta round marks.
//   - a convertible: parked by your house, driven along road (and gravel drive) tiles only, steering with lane keeping,
//     stopping for people and traffic; a cruise along the road graph to anywhere on the map (the map offers it), roads off
//     the map's edge carry on (east: Montauk, an interlude), parking by the door; passengers, their hair in the wind; a
//     radio with stations (audio/radio.js). G.feel.drive(opts).
//   - hurricane week: warnings (radio, people, a toast a day), plywood and tape on the windows, shops shut, the power out
//     at night (lamps off, candles on), everyone indoors (neighbours from weak homes shelter with friends), cozy beats by
//     candlelight, a wild sea; then branches down and things washed up on the beach, and a bright washed morning.
// State: state.feel = { cars: { personId: { x, y, h } }, radio, hur: { d0, said, found: [ids] } } (small, pruned).
import { TS, clamp, hash, strHash, pick, fill, dist } from '../core/util.js';
import { GROUND } from '../render/ground.js';
import { findPath } from '../world/path.js';
import { WX } from '../render/weather.js';
import { drawSailboat, drawWake, drawMark, drawConvertible, drawBoards, drawTape, drawClosed, drawDebris, drawTreasure, drawBreakers } from '../render/vehicles.js';
import { drawBust } from './people.js';

const TOPS = { dining_table: 9, table: 13, coffee_table: 6, side_table: 14, desk: 18, counter: 17, bar: 18, booth: 13.5, island: 17, kitchen_island: 17, nightstand: 12, dresser: 18, piano: 20 }; // where a candle stands (like ui/inventory.js)
const wrap = a => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };
const C = v => Math.floor(v / TS); // world → tile

export function makeFeel(G, D) {
  const W = G.world, FD = W.feel || {}, SW = FD.swim || {}, SA = FD.sail || {}, DR = FD.drive || {}, HU = FD.hurricane || {}, clock = G.clock, ui = G.ui;
  const st = () => G.state, S = () => (st().feel ||= {}), me = () => G.me(), out = () => G.outdoor, now = () => performance.now();
  const say = (lines, vars = {}) => { const l = [].concat(lines || []); if (l.length) { const v2 = { name: me()?.short || '', ...vars }; ui.inner(G.voice ? G.voice.pick(l, v2) : fill(pick(l), v2)); } }; // MINDS: a line that fits the hour
  const groundAt = (sc, tx, ty) => sc.ground[ty]?.[tx];
  const isWaterT = (sc, tx, ty) => !!GROUND[groundAt(sc, tx, ty)]?.water;
  const wx = () => WX.now, hp = () => G.wx?.hurricane?.() || null, dark = () => clock.darkness(), Q = () => G.view?.quality?.level || 0;
  const said = {}; const once = (k, mins) => { const t = st().time; if (said[k] != null && t - said[k] < mins) return false; said[k] = t; return true; }; // rate-limit words (game minutes)

  // =============================================================== the sea
  // how far each water tile is from a shore you could wade out from (sand, grass, marsh: not a dock or a wharf, which stand in deep water)
  function shoreDist(sc) { if (sc._feelShore) return sc._feelShore; const w = sc.w, h = sc.h, d = new Float32Array(w * h).fill(99), q = [], hard = new Set(['dock', 'boardwalk']);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const g = sc.ground[y][x]; if (!GROUND[g]?.swim && !hard.has(g)) { d[y * w + x] = 0; q.push(y * w + x); } }
    for (let i = 0; i < q.length; i++) { const k = q[i], x = k % w, y = (k / w) | 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + a, ny = y + b; if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue; const n = ny * w + nx; if (d[n] > d[k] + 1) { d[n] = d[k] + 1; q.push(n); } } }
    return (sc._feelShore = d); }
  function depthAt(sc, x, y) {
    const dl = sc.outdoor ? shoreDist(sc) : null; if (!dl) return 9; const w = sc.w, fx = x / TS - .5, fy = (y - 4) / TS - .5, x0 = Math.floor(fx), y0 = Math.floor(fy), ax = fx - x0, ay = fy - y0;
    const v = (i, j) => { if (i < 0 || j < 0 || i >= w || j >= sc.h) return 9; const g = GROUND[sc.ground[j][i]]; if (!g?.swim) return dl[j * w + i] === 0 ? 0 : 3; if (g.water === 'pool') return 9; return Math.min(dl[j * w + i], 12); };
    const val = (v(x0, y0) * (1 - ax) + v(x0 + 1, y0) * ax) * (1 - ay) + (v(x0, y0 + 1) * (1 - ax) + v(x0 + 1, y0 + 1) * ax) * ay;
    return Math.max(0, val - .5);
  }
  const depth = p => { const sc = G.scene(p.scene); return sc?.outdoor ? depthAt(sc, p.x, p.y) : 9; };
  const guard = () => { const m = me(); return G.peopleHere().filter(p => p !== m && !p.playing && (p.goal?.act === 'lifeguard' || p.goal?.place === SW.guards) && p.pose !== 'swim' && dist(p.x, p.y, m.x, m.y) < 700).sort((a, b) => dist(a.x, a.y, m.x, m.y) - dist(b.x, b.y, m.x, m.y))[0]; };
  function whistle(kind) { const g = guard(), day = dark() < .5; if (g && day) { if (once('whistle', 4)) { G.sound?.fx?.('whistle'); G.say(g, pick(SW.guard?.[kind] || ['Out of the water!'])); G.emote(g, 'bang', 1800); } } else if (once('noguard' + kind, 20)) ui.inner(SW.noGuard?.[kind] || ''); }
  const swimmy = o => (o?.for || []).includes('swim') || (o?.layers || []).some(l => /swim|bikini|trunks/.test(l.k || ''));
  let sea = { in: false, dry: null, ok: null, deep: false, asIs: -1e9, plunge: null, askAt: 0 };
  function pushBack(m) { const p = sea.ok || sea.dry; if (p) { m.x = p[0]; m.y = p[1]; } m.pose = 'stand'; m.path = null; m.moving = false; }
  function afterMove(dt) {
    const m = me(), sc = G.scene(m?.scene); if (!m || !sc) return;
    if (sc.outdoor && wx().storm > .3 && wx().wind > .8 && m.moving && m.pose !== 'swim') { const w = WX.now, a = (SA.windFrom ?? 140) * Math.PI / 180 + Math.PI, k = 16 * dt * w.wind, nx = m.x + Math.cos(a) * k, ny = m.y + Math.sin(a) * k; if (!D.blocked(sc, nx, ny)) { m.x = nx; m.y = ny; } } // the gale shoves you
    if (m.pose !== 'swim' || !sc.outdoor) {
      if (sea.in) { sea.in = false; sea.deep = false; if (m.swim) m.swim = null; if (sc.outdoor && once('out', 30)) say(SW.say?.out); }
      if (sc.outdoor) sea.dry = [m.x, m.y]; sea.ok = null; return; }
    const d = depthAt(sc, m.x, m.y), w = wx(), h = hp(), season = clock.season();
    if (!sea.in) { // the first step into the water
      if (w.storm > .3 || (h && (h.phase === 'landfall' || (h.phase === 'warning' && w.wind > .6)))) { pushBack(m); return whistle('storm'); }
      if (!sea.plunge && (season === 'winter' || (w.frost > .2))) { pushBack(m); if (now() - sea.askAt > 4000) { sea.askAt = now(); ui.choose(SW.plunge?.ask ? 'The sea' : '', SW.plunge?.ask || 'Too cold.', [{ t: SW.plunge?.yes || 'Run in', f: () => plunge() }, { t: SW.plunge?.no || 'No', f: () => {} }]); } return; }
      if (!sea.plunge && !swimmy(G.outfitOf(m)) && st().time - sea.asIs > 120) { pushBack(m); if (now() - sea.askAt > 4000) { sea.askAt = now(); askClothes(m); } return; }
      sea.in = true; sea.deep = false; G.sound?.fx?.('splash', { gain: .35 });
      if (!sea.plunge && once('wade', 25)) say(dark() > .55 ? SW.say?.night : GROUND[groundAt(sc, C(m.x), C(m.y - 4))]?.water === 'pool' ? SW.say?.pool : season !== 'summer' && once('cold', 120) ? [SW.cold] : SW.say?.wade);
    }
    const rough = (w.wind > .72 || w.storm > .2) && dark() < .55;
    if (!sea.plunge && rough && d > 1.15) { pushBack(m); return whistle('rough'); }
    if (!sea.plunge && d > 4.3 && dark() < .5 && guard()) whistle('far');
    sea.ok = [m.x, m.y];
    if (d > 1.6 && !sea.deep) { sea.deep = true; if (once('swim', 40) && !sea.plunge) say(dark() > .55 ? SW.say?.night : SW.say?.swim); }
    if (m.swim?.mode === 'float' && st().time) { m.mood = clamp(m.mood + dt * .25, 0, 100); m.energy = clamp(m.energy + dt * .05, 0, 100); }
  }
  function askClothes(m) { const o = G.outfitOf(m), c = SW.clothes || {};
    ui.choose(m.short, fill(c.ask || 'In that?', { outfit: (o?.name || 'that').replace(/^(her|his) /, 'your ') }), [
      { t: c.change || 'Change first', f: () => ui.fade(() => { D.dress(m, 'swim', clock.season()); m.dressedByPlayer = false; st().time += 6; G.pcacheClear?.(); }, () => ui.inner(pick(SW.say?.wade || ['In.']))) },
      { t: c.asIs || 'As I am', f: () => { sea.asIs = st().time; say(SW.asIs); } }, { t: c.not || 'Not now', f: () => {} }]); }
  function plunge() { const m = me(), sc = out(); let best = null; // run toward the deepest water close by
    for (let a = 0; a < 8; a++) { const ang = a / 8 * Math.PI * 2, x = m.x + Math.cos(ang) * 60, y = m.y + Math.sin(ang) * 60, d = depthAt(sc, x, y); if (!best || d > best.d) best = { d, ang }; }
    sea.plunge = { t0: now(), from: [m.x, m.y], ang: best?.ang ?? Math.PI / 2, splashed: false }; }
  function plungeMove(dt) { const P = sea.plunge, m = me(), sc = out(), e = (now() - P.t0) / 1000;
    if (e < 1.3) { const nx = m.x + Math.cos(P.ang) * 96 * dt, ny = m.y + Math.sin(P.ang) * 96 * dt; if (!D.blocked(sc, nx, ny)) { m.x = nx; m.y = ny; } m.moving = true; m.step += dt * 12; m.face = Math.abs(Math.cos(P.ang)) > .7 ? (Math.cos(P.ang) > 0 ? 'right' : 'left') : Math.sin(P.ang) > 0 ? 'down' : 'up'; }
    else if (e < 2.4) { m.moving = false; if (!P.splashed) { P.splashed = true; m.swim = { mode: 'splash', at: now() }; G.sound?.fx?.('splash'); G.say(m, pick(['Aaaah!', 'Oh my god!', 'Cold cold cold!'])); } }
    else if (e < 3.8) { const [fx, fy] = P.from, dx = fx - m.x, dy = fy - m.y, d = Math.hypot(dx, dy); if (d > 4) { m.x += dx / d * 104 * dt; m.y += dy / d * 104 * dt; m.moving = true; m.step += dt * 12; m.face = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up'; } }
    else { sea.plunge = null; m.moving = false; m.pose = 'stand'; m.wet = true; m.mood = clamp(m.mood + 15, 0, 100); m.energy = clamp(m.energy + 15, 0, 100); G.freshen?.(m, 20); G.pcacheClear?.(); G.skills?.practise?.('fitness', 2);
      ui.toast('A polar plunge', ''); say(SW.plunge?.done); const fans = G.peopleHere().filter(p => p !== m && !p.extra && dist(p.x, p.y, m.x, m.y) < 200).slice(0, 3); fans.forEach((p, i) => setTimeout(() => { G.say(p, pick(SW.plunge?.cheer || ['Brave!'])); G.emote(p, 'bang', 1500); }, 400 + i * 700)); if (fans.length) G.sound?.fx?.('cheer', { gain: .5 }); return; }
    m.pose = D.isWater(sc, m.x, m.y) ? 'swim' : 'stand'; if (m.pose === 'swim') m.wet = true; }
  function swimMenu() { const m = me(), here = G.peopleHere().filter(p => p !== m && p.pose === 'swim' && !p.extra && dist(p.x, p.y, m.x, m.y) < 60), who = here[0], sc = G.scene(m.scene), pool = GROUND[groundAt(sc, C(m.x), C(m.y - 4))]?.water === 'pool', deep = depthAt(sc, m.x, m.y) > 1.4 || pool;
    const opts = [];
    if (deep) opts.push({ t: 'Float on your back', f: () => { m.swim = { mode: 'float', at: now() }; say(SW.say?.float); G.skills?.practise?.('swimming', .5); } });
    if (deep) opts.push({ t: pool ? 'Dive under' : 'Dive under the next wave', f: () => { m.swim = { mode: 'dive', at: now() }; G.sound?.fx?.('dive'); setTimeout(() => G.sound?.fx?.('splash', { gain: .6 }), 1300); setTimeout(() => say(SW.say?.dive), 1700); G.skills?.practise?.('swimming', .5); } });
    opts.push({ t: who ? `Splash ${who.short}` : 'Splash about', f: () => { m.swim = { mode: 'splash', at: now() }; G.sound?.fx?.('splash'); if (who) { who.swim = { mode: 'splash', at: now() + 500 }; G.emote(who, 'bang', 1500); G.social?.bump?.(who.id, m.id, 2, G.social.rel(who.id, m.id).r >= 20 ? 1 : 0); setTimeout(() => say(SW.say?.splashWho, { who: who.short }), 900); } else setTimeout(() => say(SW.say?.splash), 900); } });
    ui.look(pool ? 'The pool' : 'The water', fill(dark() > .55 ? 'Dark water, and the lights along the shore.' : 'Salt, light, the long swell.', {}), opts); }

  // dry off in the sun (hair, skin); in the rain nothing dries outdoors
  function drying() { const t = st().time, w = wx();
    for (const p of Object.values(G.people)) { if (!p.wet) { p._dryAt = null; continue; } if (p.pose === 'swim' || p.goal?.act === 'bath') { p._dryAt = null; continue; }
      const sc = G.scene(p.scene), outdoorP = !!sc?.outdoor, mins = !outdoorP ? 55 : w.rain > .1 ? 999 : w.heat > .3 ? 22 : dark() > .5 ? 90 : w.cloud > .4 ? 65 : 38;
      if (p._dryAt == null) p._dryAt = t + mins; else if (mins > 900 && outdoorP) p._dryAt = Math.max(p._dryAt, t + 30); else if (t > p._dryAt) { p.wet = false; p._dryAt = null; if (p.playing) G.pcacheClear?.(); } } }
  // a hot afternoon: someone on the sand gets up and goes in
  let heatT = 0;
  function heatSwim() { const H = SW.heat; if (!H) return; const w = wx(), h = clock.hour(), m = me(); if (G.scene(m?.scene) !== out() || clock.season() === 'winter' || w.storm > .1 || w.rain > .1 || hp()) return;
    if (!(w.heat >= H.minHeat || (clock.season() === 'summer' && w.cloud < .2 && h >= 12 && h < 17)) || h < H.hours[0] || h > H.hours[1]) return;
    const inSea = Object.values(G.people).filter(p => p.mind?.r?.place === SW.swimPlace && p.mind.until > st().time).length; if (inSea >= H.max) return;
    const c = G.peopleHere().filter(p => !p.playing && !p.hold && !p.follow && !p.extra && p.pose === 'lie' && (SW.beachPlaces || []).includes(p.goal?.place) && dist(p.x, p.y, m.x, m.y) < 600);
    const p = pick(c); if (p && G.wants?.force) G.wants.force(p, SW.swimPlace, 'swim', 30 + (strHash(p.id) % 40), { kind: 'heat' }); }

  // =============================================================== the sailboat
  let BOAT = null, slipC = null, race = null;
  const TOP = 3; // a mast rises up the screen: keep boats this many tiles clear of the map's top edge so they're never cut off
  const waterAt = (x, y) => { const sc = out(), ty = C(y); return ty >= TOP && isWaterT(sc, C(x), ty); };
  function slip() { if (slipC) return slipC; const sc = out(), B = SA.boat || {}, dockN = (x, y) => [[0, 1], [0, -1], [1, 0], [-1, 0]].map(([a, b]) => [x + a, y + b]).find(([a, b]) => groundAt(sc, a, b) === 'dock');
    let s = B.slip; if (!(s && isWaterT(sc, s[0], s[1]) && dockN(s[0], s[1]))) { const pl = G.places[B.place], sp = (pl?.spots || []).find(Array.isArray); s = null; if (sp) { let bd = 1e9; for (let y = sp[1] - 14; y <= sp[1] + 14; y++) for (let x = sp[0] - 14; x <= sp[0] + 14; x++) if (isWaterT(sc, x, y) && dockN(x, y)) { const d = Math.hypot(x - sp[0], y - sp[1]); if (d < bd) { bd = d; s = [x, y]; } } } }
    if (!s) return null; const dk = dockN(s[0], s[1]), away = Math.atan2(s[1] - dk[1], s[0] - dk[0]);
    const prop = sc.objects.find(o => o.kind === 'prop' && o.t === 'boat' && Math.abs(o.x / TS - (s[0] + .5)) < 1.6 && Math.abs(o.y / TS - (s[1] + 1)) < 1.6);
    if (prop) { prop.p.name = prop.name = B.name; prop.p.desc = prop.desc = `${B.name}, ${B.what || 'a sailboat'}, at her mooring by the dock.`; }
    slipC = { x: (s[0] + .5 + Math.cos(away) * .7) * TS, y: (s[1] + .5 + Math.sin(away) * .7) * TS, dock: dk, prop, away, tile: s }; return slipC; }
  const windFrom = () => { const d = clock.dayIndex(), base = (SA.windFrom ?? 140) + ((hash(d, 4, 81) - .5) * 2) * (SA.windSwing ?? 40) + Math.sin(clock.hour() * .7) * 6 + (G.games?.windShift?.() || 0); return base * Math.PI / 180; }; // GAMES: a passing shift in the wind (the helm)
  const polar = th => th < .62 ? 0 : th < .85 ? (th - .62) / .23 * .6 : th < 1.4 ? .6 + (th - .85) / .55 * .4 : th < 2.1 ? 1 : 1 - (th - 2.1) / 1.04 * .3;
  const hullPts = (x, y, h) => { const c = Math.cos(h), s = Math.sin(h); return [[20, 0], [-18, 0], [2, 7], [2, -7]].filter(([a, b]) => waterAt(x + a * c - b * s, y + a * s + b * c)).length; };
  function hullOk(x, y, h, from) { const n = hullPts(x, y, h); return n === 4 || (from != null && n >= from && n >= 2); } // a hull that's touching may always work its way out
  function canSail(quiet) { const w = wx(), L = SA.say || {}, h = hp(); let why = null;
    if (BOAT) why = L.busy; else if (clock.season() === 'winter') why = L.winter; else if (dark() > .55) why = L.night; else if (w.storm > .25 || w.wind > .88 || (h && h.phase !== 'after')) why = L.rough;
    if (why && !quiet) ui.inner(why); return !why; }
  const companions = (lim = 3) => { const m = me(); return G.peopleHere().filter(p => p !== m && !p.extra && !p.hold && (p.follow === m.id || dist(p.x, p.y, m.x, m.y) < 60) && p.pose !== 'sleep').slice(0, lim); };
  function boatMenu() { const s = slip(); if (!s) return; const B = SA.boat || {}, m = me(), comp = companions(3), fol = comp.filter(p => p.follow === m.id);
    const opts = [{ t: `Take ${B.name} out alone`, f: () => sail({}) }];
    for (const p of comp.filter(p => p.follow !== m.id).slice(0, 2)) opts.push({ t: `Take ${p.short} out sailing`, f: () => sail({ with: [p, ...fol] }) });
    if (fol.length) opts.splice(0, 1, { t: fol.length > 1 ? `Take everyone out on ${B.name}` : `Take ${fol[0].short} out on ${B.name}`, f: () => sail({ with: fol }) });
    opts.push({ t: 'Not now', f: () => {} }); ui.look(`${B.name}`, `${B.what ? B.what[0].toUpperCase() + B.what.slice(1) : 'A sailboat'}, ${dark() > .3 ? 'the masthead light just visible' : 'her sail furled on the boom'}. The wind is ${windWords()}.`, opts); }
  const windWords = () => { const w = wx().wind, f = ((windFrom() * 180 / Math.PI) % 360 + 360) % 360, dirs = ['east', 'south-east', 'south', 'south-west', 'west', 'north-west', 'north', 'north-east'];
    return `${w < .3 ? 'light' : w < .55 ? 'a steady breeze' : w < .75 ? 'fresh' : 'strong'} from the ${dirs[Math.round(f / 45) % 8]}`; };
  function seat(i, side = 1) { return [[-16, -side * 2.4], [-9.5, -side * 3.6], [-9.5, side * 3.6], [-13.5, side * 3.4]][i] || [-12, 0]; }
  function sail(opts = {}) {
    const s = slip(); if (!s) { ui.toast('No boat here', ''); return false; }
    if (!opts.force && !canSail()) return false;
    const m = me(), go = () => {
      const crew = [m, ...[].concat(opts.with || []).filter(p => p && p !== m)].slice(0, 4);
      for (const p of crew) { if (p !== m) { p.hold = true; p.follow = p.follow === m.id ? m.id : null; } p.aboard = 'boat'; p.scene = p === m ? out().id : null; p.pose = 'stand'; p.path = null; p.moving = false; } // aboard: out of the scene's crowd (drawn with the boat)
      BOAT = { x: s.x, y: s.y, h: s.away, v: 0, side: 1, sideS: 1, boom: .2, fill: 0, luff: 1, heel: 0, anchored: false, hull: SA.boat?.hull, deck: SA.boat?.deck, sail: SA.boat?.sail, trim: SA.boat?.trim, seed: 1,
        crew: crew.map((p, i) => ({ p, fx: seat(i)[0], fy: seat(i)[1] })), wake: [], t0: st().time, opts, swam: false, sunset: false, auto: null, said: {} };
      if (s.prop) s.prop.hidden = true; m.sitting = false; G.sound?.fx?.('door', { gain: .4 });
      const who = crew[1]; say(who ? SA.say?.castWith : SA.say?.cast, { who: who?.short || '' }); ui.toast(`${SA.boat?.name || 'Sailing'}`, 'Arrows (or tap the water) to steer · E for the boat');
      opts.onStart?.(BOAT); };
    if (dist(m.x, m.y, s.x, s.y) > 12 * TS || m.scene !== out().id) { ui.fade(() => { st().time += 15; const dk = s.dock; G.place(m, out().id, dk[0], dk[1]); for (const p of [].concat(opts.with || [])) if (p && p !== m) { p.scene = out().id; p.x = m.x + 10; p.y = m.y; } go(); }, null, 600); }
    else go();
    return true;
  }
  function boatUpdate(B, dt, player) {
    const w = wx(), k = clamp(w.wind, .15, 1), wf = windFrom(); B.windTo = wf + Math.PI;
    let desired = null;
    if (player) { const [dx, dy] = D.input.dir(); if (dx || dy) { desired = Math.atan2(dy, dx); B.auto = null; B.tapAim = null; } else if (B.tapAim) { desired = Math.atan2(B.tapAim[1] - B.y, B.tapAim[0] - B.x); if (dist(B.x, B.y, ...B.tapAim) < 30) B.tapAim = null; } }
    if (desired == null && B.auto) desired = autoHeading(B, wf);
    if (B.anchored) { B.h += wrap(wf - B.h) * dt * .35; }
    else if (desired != null) { const diff = wrap(desired - B.h), rate = (.45 + Math.min(1, Math.abs(B.v) / 45) * .9); B.h += clamp(diff, -rate * dt, rate * dt); }
    const th = Math.abs(wrap(B.h - wf)), vmax = (34 + 72 * k) * (1 + (B.skill ?? (G.skills?.level?.(me(), 'sailing') || 0) * .025));
    const target = B.anchored || B.wait ? 0 : vmax * polar(th) * (B.trimK ?? 1); // GAMES: how well the sail is trimmed (the helm)
    B.v += (target - B.v) * dt * (target < B.v ? .9 : .45);
    const sb = [Math.cos(B.h + Math.PI / 2), Math.sin(B.h + Math.PI / 2)], side = Math.cos(wf) * sb[0] + Math.sin(wf) * sb[1] > 0 ? -1 : 1;
    B.sideS += (side - B.sideS) * Math.min(1, dt * 2.2); B.side = B.sideS;
    B.boom = clamp(.12 + (th - .6) / (Math.PI - .6) * 1.2, .1, 1.3); B.fill = th < .62 || B.anchored ? .15 : Math.min(1, .55 + k * .5); B.luff = th < .65 || B.anchored || B.wait ? .6 : 0;
    B.heel = (B.anchored ? 0 : k * Math.abs(Math.sin(th)) * Math.min(1, B.v / vmax) * .9);
    const nx = B.x + Math.cos(B.h) * B.v * dt, ny = B.y + Math.sin(B.h) * B.v * dt;
    if (hullOk(nx, ny, B.h, hullPts(B.x, B.y, B.h))) { B.x = nx; B.y = ny; }
    else { B.v = -B.v * .2; let best = null; for (const dh of [.5, -.5, 1, -1, 1.6, -1.6, 2.4, -2.4, Math.PI]) if (hullOk(B.x + Math.cos(B.h + dh) * 6, B.y + Math.sin(B.h + dh) * 6, B.h + dh)) { best = dh; break; } if (best != null) B.h += best * .4;
      if (player && now() - (B.bumpT || 0) > 2500) { B.bumpT = now(); G.sound?.fx?.('bump', { gain: .6 }); if (once('bump', 8)) say(SA.say?.bump); } }
    if (player && th < .62 && !B.anchored && !B.auto && Math.abs(B.v) < 8 && now() - (B.ironT || 0) > 9000) { B.ironT = now(); ui.inner(SA.say?.irons || ''); }
    const t = now(); if (!B.wake.length || t - B.wake[B.wake.length - 1][2] > 80) { if (Math.abs(B.v) > 4) B.wake.push([B.x - Math.cos(B.h) * 20, B.y - Math.sin(B.h) * 20, t, B.h]); if (B.wake.length > 72) B.wake.shift(); }
    while (B.wake.length && t - B.wake[0][2] > 6000) B.wake.shift();
  }
  // autopilot: a water route (A* over water), then pure pursuit; tack when the course is into the wind
  let waterSc = null;
  const waterScene = () => waterSc || (waterSc = (() => { const sc = out(), solid = []; for (let y = 0; y < sc.h; y++) { const r = []; for (let x = 0; x < sc.w; x++) r.push(y < TOP || !(isWaterT(sc, x, y) && [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([a, b]) => isWaterT(sc, x + a, y + b) || x + a < 0 || y + b < 0 || x + a >= sc.w || y + b >= sc.h))); solid.push(r); } return { id: 'feel-water', w: sc.w, h: sc.h, solid }; })());
  function routeWater(B, tx, ty) { const ws = waterScene(), p = findPath(ws, C(B.x), C(B.y), C(tx), C(ty), { limit: 30000 }); return p ? p.filter((_, i) => i % 2 === 0 || i === p.length - 1).map(([x, y]) => [(x + .5) * TS, (y + .5) * TS]).concat([[tx, ty]]) : [[tx, ty]]; }
  function autoHeading(B, wf) { const A = B.auto; while (A.path.length > 1 && dist(B.x, B.y, ...A.path[0]) < 26) A.path.shift(); const [tx, ty] = A.path[0];
    let d = Math.atan2(ty - B.y, tx - B.x); const off = Math.abs(wrap(d - wf));
    if (off < .82) { if (!A.tack || now() - A.tackT > 6500) { A.tackT = now(); A.tack = A.tack === 1 ? -1 : A.tack === -1 ? 1 : (wrap(d - wf) > 0 ? 1 : -1); } d = wf + A.tack * .88; }
    if (dist(B.x, B.y, A.x, A.y) < (A.r || 16)) { const f = A.done; B.auto = null; f?.(); }
    return d; }
  function steerHome(quick) { const s = slip(), B = BOAT; if (!B || !s) return; B.anchored = false;
    if (quick) { ui.fade(() => { st().time += Math.round(8 + dist(B.x, B.y, s.x, s.y) / 40); endSail(); }, null, 700); return; }
    const ap = [s.x + Math.cos(s.away) * 3.5 * TS, s.y + Math.sin(s.away) * 3.5 * TS]; B.auto = { x: ap[0], y: ap[1], path: routeWater(B, ...ap), r: 22, done: () => { B.auto = { x: s.x, y: s.y, path: [[s.x, s.y]], r: 14, done: () => endSail() }; } };
    ui.toast('Heading in', 'She sails herself home. Press an arrow to take the helm.'); }
  function endSail() { const B = BOAT, s = slip(); if (!B) return; const m = me(), sc = out(), dk = s.dock, mins = Math.round(st().time - B.t0);
    BOAT = null; if (s.prop) s.prop.hidden = false; if (sea.offBoat) sea.offBoat = null;
    const free = [[0, 0], [1, 0], [-1, 0], [0, 1], [2, 0], [-2, 0], [1, 1], [-1, 1]].map(([a, b]) => [dk[0] + a, dk[1] + b]).filter(([x, y]) => !sc.solid[y]?.[x]);
    B.crew.forEach((c, i) => { const p = c.p, [x, y] = free[i] || dk; p.aboard = null; p.scene = sc.id; p.x = (x + .5) * TS; p.y = (y + .5) * TS + 4; p.pose = 'stand'; p.moving = false; p.path = null; if (p !== m) { p.hold = false; p.goalKey = null; if (!p.follow) G.life?.decide?.(p, true); } });
    m.sitting = false; m.pose = 'stand'; G.place(m, sc.id, ...(free[0] || dk));
    const others = B.crew.map(c => c.p).filter(p => p !== m); G.skills?.practise?.('sailing', 2 + mins / 60); for (const p of others) G.social?.bump?.(p.id, m.id, 4, G.social.rel(p.id, m.id).r >= 15 ? 2 : 0);
    say(SA.say?.home); const res = { sunset: B.sunset, swam: B.swam, mins, with: others }; B.opts.onEnd?.(res); }
  function anchor(on) { const B = BOAT; if (!B) return; B.anchored = on; B.auto = null; if (on) { G.sound?.fx?.('anchor'); say(SA.say?.anchor); } else G.sound?.fx?.('anchor', { gain: .5 }); }
  function sunsetWatch() { const B = BOAT; if (!B) return; const [, set] = clock.sun(), h = clock.hour(), m = me(), who = B.crew.find(c => c.p !== m)?.p;
    const moment = () => { B.sunset = true; G.moment(B.x, B.y - 24, 10000, 1.5); m.mood = clamp(m.mood + 12, 0, 100); if (who) { const R = G.social.rel(who.id, m.id); if (R.r >= 25) { G.pair(who, m, 'hug', 9000); if (R.r >= 40) G.emote(who, 'heart', 3000); } G.social.bump(who.id, m.id, 3, R.r >= 15 ? 3 : 0); }
      setTimeout(() => say(who ? SA.say?.sunset : SA.say?.sunsetAlone, { who: who?.short || '' }), 1200); B.opts.onSunset?.(B); };
    if (h < set - 1.1) ui.fade(() => { st().time = clock.at(clock.day(), set - 1); G.skip?.(0); }, moment, 900); else moment(); }
  function swimOff() { const B = BOAT; if (!B) return; const m = me(), c = Math.cos(B.h), s = Math.sin(B.h); let at = null;
    for (const [a, b] of [[-26, 0], [0, 20], [0, -20], [26, 0]]) { const x = B.x + a * c - b * s, y = B.y + a * s + b * c; if (waterAt(x, y)) { at = [x, y]; break; } } if (!at) return ui.inner('Too close to the shore to dive.');
    const mate = B.crew.find(x => x.p !== m && (G.social.rel(x.p.id, m.id).r >= 15 || G.social.rel(x.p.id, m.id).f >= 40))?.p;
    sea.offBoat = { mate }; B.swam = true; for (const p of [m, mate].filter(Boolean)) { p.aboard = null; p.pose = 'swim'; p.wet = true; p.x = at[0]; p.y = at[1]; p.scene = out().id; } if (mate) mate.x += 12;
    G.sound?.fx?.('splash'); m.swim = { mode: 'dive', at: now() }; say(SA.say?.swimOff); if (mate) setTimeout(() => { G.say(mate, pick(['Wait for me!', 'Race you round the boat!', 'Oh, it’s cold!'])); G.sound?.fx?.('splash', { gain: .6 }); }, 1200); }
  function climbAboard() { const B = BOAT, O = sea.offBoat; if (!B || !O) return; const m = me(); for (const p of [m, O.mate].filter(Boolean)) { p.aboard = 'boat'; p.pose = 'stand'; } sea.offBoat = null; say([SA.say?.climb]); }
  function offBoatMove(dt) { const B = BOAT, m = me(), [dx, dy] = D.input.dir(), sp = 44; m.pose = 'swim'; m.wet = true;
    if (dx || dy) { if (m.swim?.mode === 'float') m.swim = null; const L = Math.hypot(dx, dy), nx = m.x + dx / L * sp * dt, ny = m.y + dy / L * sp * dt; if (waterAt(nx, ny) && dist(nx, ny, B.x, B.y) < 120 && dist(nx, ny, B.x, B.y) > 14) { m.x = nx; m.y = ny; } m.moving = true; m.face = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up'; }
    else m.moving = false;
    const O = sea.offBoat; if (O.mate) { const a = now() / 2600, tx = m.x + Math.cos(a) * 22, ty = m.y + Math.sin(a) * 10; if (waterAt(tx, ty)) { O.mate.x += (tx - O.mate.x) * dt * 1.5; O.mate.y += (ty - O.mate.y) * dt * 1.5; } O.mate.moving = Math.hypot(tx - O.mate.x, ty - O.mate.y) > 4; O.mate.face = tx > O.mate.x ? 'right' : 'left'; O.mate.pose = 'swim'; }
    B.v *= .95; }
  function boatHere() { const B = BOAT, m = me(), opts = [], L = SA.say || {}, [, set] = clock.sun(), h = clock.hour();
    if (sea.offBoat) { if (dist(m.x, m.y, B.x, B.y) < 34) return ui.look(SA.boat?.name || 'The boat', 'The ladder on the stern, wet and warm.', [{ t: 'Climb back aboard', f: climbAboard }, { t: 'Swim a little longer', f: () => {} }]); return swimMenu(); }
    if (race) opts.push({ t: race.done ? 'Sail back to the marina' : 'Keep racing', f: () => { if (race?.done) { race = null; steerHome(false); } } });
    else {
      opts.push(B.anchored ? { t: 'Weigh anchor', f: () => anchor(false) } : { t: 'Drop the anchor', f: () => anchor(true) });
      if (B.anchored && clock.season() !== 'winter' && wx().storm < .1) opts.push({ t: 'Swim off the boat', f: swimOff });
      if (h > set - 3.2 && h < set + .4 && !B.sunset) opts.push({ t: 'Watch the sunset', f: sunsetWatch });
      opts.push({ t: 'Sail her back to the marina', f: () => steerHome(false) }, { t: 'Back to the marina (skip ahead)', f: () => steerHome(true) }); }
    opts.push({ t: 'Carry on', f: () => {} });
    ui.look(SA.boat?.name || 'The boat', `The wind is ${windWords()}. ${B.anchored ? 'At anchor.' : B.v > 30 ? 'She’s flying.' : B.v > 8 ? 'Under way.' : 'Drifting.'}`, opts); }

  // ---- the regatta ----
  function raceStart(opts = {}) {
    const R = SA.race || {}, course = opts.course || R.course; if (!course) return false;
    const T = ([x, y]) => [(x + .5) * TS, (y + .5) * TS], [a, b] = course.start.map(T), marks = course.marks.map(T), mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const toFirst = Math.atan2(marks[0][1] - mid[1], marks[0][0] - mid[0]), back = [mid[0] - Math.cos(toFirst) * 40, mid[1] - Math.sin(toFirst) * 40];
    const others = [].concat(opts.rivals || []).filter(Boolean); const pool = Object.values(G.people).filter(p => !p.core && !p.playing && p.scene !== out().id && !p.extra);
    while (others.length < (opts.n ?? R.rivals ?? 3) && pool.length) others.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
    const go = () => {
      if (!BOAT) { if (!sail({ ...opts, force: true, with: opts.with || [] })) return; }
      const B = BOAT, n = others.length + 1, line = k => { const back = 34 + (k % 2) * 26; return [a[0] + (b[0] - a[0]) * (k + .5) / n - Math.cos(toFirst) * back, a[1] + (b[1] - a[1]) * (k + .5) / n - Math.sin(toFirst) * back]; }; // spread along the line, every other one a length back
      [B.x, B.y] = line(0); B.h = toFirst; B.v = 0; B.wait = true; B.anchored = false; B.auto = null;
      const boats = others.map((p, i) => { const [x, y] = line(i + 1), col = (R.colours || [])[i % (R.colours?.length || 1)] || ['#1f3a62', '#f4f0e6'];
        return { x, y, h: toFirst, v: 0, side: 1, sideS: 1, boom: .2, fill: 0, luff: 1, heel: 0, hull: col[0], sail: col[1], deck: '#eae2cc', trim: '#d8d0c0', seed: i + 2, crew: [{ p, fx: -15, fy: 0 }], wake: [], skill: -.12 + Math.random() * .14, wait: true, next: 0, ai: true, burgee: col[0] }; });
      race = { marks, a, b, mid, back, boats, me: { next: 0 }, t0: now() + 9000, done: false, finish: [], opts, name: opts.name || R.name || 'The race', laps: opts.laps || R.laps || 1, lap: 0 };
      ui.toast(race.name, R.say?.start || 'The start'); [5, 4, 3, 2, 1].forEach((s2, i) => setTimeout(() => race && ui.toast(String(s2), '', { now: true }), 4000 + i * 1000));
      setTimeout(() => { if (!race) return; G.sound?.fx?.('horn'); ui.toast(R.say?.gun || 'Go!', `Round the marks in order: ${race.marks.length}, then back across the line.`, { now: true }); for (const x of [B, ...race.boats]) x.wait = false; }, 9000); };
    if (BOAT) go(); else { ui.fade(() => { const s = slip(); if (s) G.place(me(), out().id, s.dock[0], s.dock[1]); go(); }, null, 600); }
    return true;
  }
  function raceTick(dt) { const R = race, B = BOAT; if (!R || !B) return; const W2 = windFrom(), all = [{ b: B, st: R.me, who: me() }, ...R.boats.map(b => ({ b, st: b, who: b.crew[0].p }))];
    for (const x of R.boats) { if (!x.wait && !x.finished) { const t0 = x.next < R.marks.length ? R.marks[x.next] : R.mid, sp = (x.seed - 3) * 9, tgt = [t0[0] + sp * .3, t0[1] + sp]; x.auto = x.auto?.k === x.next ? x.auto : { x: tgt[0], y: tgt[1], path: [tgt], r: 30, k: x.next, done: null }; } else x.auto = null; boatUpdate(x, dt, false); if (x.finished && x.v < 3) x.gone = (x.gone || 0) + dt; }
    if (now() < R.t0) return;
    for (const { b, st: s2, who } of all) { if (s2.finished) continue;
      if (s2.next < R.marks.length) { const [mx, my] = R.marks[s2.next]; if (dist(b.x, b.y, mx, my) < 38) { s2.next++; if (b === B) { G.sound?.fx?.('bump', { gain: .2 }); ui.toast(SA.race?.say?.round || 'Round!', standing()); } } }
      else { const d = segDist(b.x, b.y, R.a, R.b); if (d < 18) { s2.finished = true; R.finish.push(who); if (b === B) raceOver(); } } }
    if (R.finish.length && !R.me.finished && R.finish.length === R.boats.length) raceOver(); }
  const segDist = (x, y, [ax, ay], [bx, by]) => { const dx = bx - ax, dy = by - ay, t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy), 0, 1); return Math.hypot(x - ax - dx * t, y - ay - dy * t); };
  function standing() { const R = race, B = BOAT, score = (b, s2) => s2.finished ? 1e6 - R.finish.indexOf(s2 === R.me ? me() : b.crew[0].p) : s2.next * 1e4 - dist(b.x, b.y, ...(s2.next < R.marks.length ? R.marks[s2.next] : R.mid));
    const list = [{ b: B, s: R.me, me: true }, ...R.boats.map(b => ({ b, s: b }))].sort((x, y) => score(y.b, y.s) - score(x.b, x.s)), k = list.findIndex(x => x.me) + 1;
    return k === 1 ? SA.race?.say?.lead || 'Leading' : k === list.length ? SA.race?.say?.last || 'Last' : `${ord(k)} of ${list.length}`; }
  const ord = k => k + (['th', 'st', 'nd', 'rd'][k % 100 > 10 && k % 100 < 14 ? 0 : k % 10 < 4 ? k % 10 : 0]);
  function raceOver() { const R = race; if (!R || R.done) return; R.done = true; const m = me(); if (!R.finish.includes(m)) R.finish.push(m); const rank = R.finish.indexOf(m) + 1, of = R.boats.length + 1;
    G.sound?.fx?.('horn', { gain: .7 }); G.sound?.fx?.('cheer', { gain: .5 }); G.skills?.practise?.('sailing', 4);
    if (rank === 1) { say([SA.race?.say?.won]); const prize = R.opts.prize ?? SA.race?.prize; if (prize && !st().cheats?.money) m.money += prize; ui.toast(`${R.name}: first!`, prize ? `${G.price(prize)} and a silver cup.` : ''); }
    else { ui.inner(fill(SA.race?.say?.done || '', { place: ord(rank) })); ui.toast(`${R.name}: ${ord(rank)} of ${of}`, ''); }
    R.opts.onEnd?.({ rank, of, results: R.finish.map(p => p.id) }); setTimeout(() => { if (race === R) { race = null; } }, 25000); }

  // =============================================================== the convertible
  let CAR = null, drv = null, exits = null;
  const DRIVE = new Set(['road', 'gravel', 'bridge']); // a road's bridge over the stream is road too (trail bridges join nothing drivable)
  function driveGrid() { if (drv) return drv; const sc = out(), solid = []; for (let y = 0; y < sc.h; y++) { const r = []; for (let x = 0; x < sc.w; x++) r.push(!DRIVE.has(sc.ground[y][x])); solid.push(r); }
    drv = { id: 'feel-drive', w: sc.w, h: sc.h, solid };
    // roads that run off the edge of the map: runs of drivable border tiles, by side
    exits = []; const side = (x, y) => x === 0 ? 'west' : x === sc.w - 1 ? 'east' : y === 0 ? 'north' : 'south', seen = new Set();
    const border = []; for (let x = 0; x < sc.w; x++) border.push([x, 0], [x, sc.h - 1]); for (let y = 1; y < sc.h - 1; y++) border.push([0, y], [sc.w - 1, y]);
    for (const [x, y] of border) { if (solid[y][x] || seen.has(x + ',' + y) || sc.ground[y][x] !== 'road') continue; const run = [], q = [[x, y]]; seen.add(x + ',' + y);
      while (q.length) { const [a, b] = q.pop(); run.push([a, b]); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = a + dx, ny = b + dy; if (nx < 0 || ny < 0 || nx >= sc.w || ny >= sc.h || seen.has(nx + ',' + ny) || solid[ny][nx]) continue; if (!(nx === 0 || ny === 0 || nx === sc.w - 1 || ny === sc.h - 1) || side(nx, ny) !== side(x, y)) continue; seen.add(nx + ',' + ny); q.push([nx, ny]); } }
      const cx = run.reduce((s, r) => s + r[0], 0) / run.length, cy = run.reduce((s, r) => s + r[1], 0) / run.length; exits.push({ side: side(x, y), tiles: run, x: cx, y: cy, area: G.areaOf?.(Math.round(cx), Math.round(cy)) || '' }); }
    return drv; }
  const drivable = (x, y) => { const g = driveGrid(), tx = C(x), ty = C(y); return tx >= 0 && ty >= 0 && tx < g.w && ty < g.h && !g.solid[ty][tx]; };
  const kindAt = (x, y) => { const sc = out(), tx = C(x), ty = C(y), g = groundAt(sc, tx, ty); if (g === 'gravel') return 'gravel'; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (groundAt(sc, tx + dx, ty + dy) === 'path') return 'town'; return 'road'; };
  const carColour = p => DR.colours?.[p.id] || (DR.palette || ['#b8282e'])[strHash(p.id) % (DR.palette?.length || 1)];
  function parkingNear(tx, ty, prefer = 'gravel') { const sc = out(), g = driveGrid(); let best = null, bd = 1e9;
    for (let r = 0; r <= 12; r++) { for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue; const x = tx + dx, y = ty + dy; if (x < 0 || y < 0 || x >= g.w || y >= g.h || g.solid[y][x]) continue;
      const kind = sc.ground[y][x], d = Math.hypot(dx, dy) + (kind === prefer ? 0 : 3) + (sc.solid[y][x] ? 50 : 0); if (d < bd) { bd = d; best = [x, y]; } } if (r > 3 && best && bd < r) break; }
    if (!best) return null; const [x, y] = best, run = (dx, dy) => { let n = 0; for (let k = 1; k < 8; k++) { if (g.solid[y + dy * k]?.[x + dx * k] !== false) break; n++; } return n; }, horiz = run(1, 0) + run(-1, 0) >= run(0, 1) + run(0, -1); return { x: (x + .5) * TS, y: (y + .5) * TS, h: horiz ? 0 : Math.PI / 2 }; }
  function myCar(p = me()) { const s = S(), cars = (s.cars ||= {}); let c = cars[p.id];
    if (!c) { const hs = p.def.home?.scene, d = G.outdoor.doors.find(d => d.to === hs) || G.outdoor.doors.find(d => G.scene(d.to)?.home?.links && Object.values(G.scene(d.to).home.links).some(l => l.to === hs));
      const spot = d ? parkingNear(d.x, d.y + 1) : null; if (!spot) return null; c = cars[p.id] = { x: Math.round(spot.x), y: Math.round(spot.y), h: spot.h }; }
    return c; }
  function canDrive(quiet) { const w = wx(), h = hp(); const why = CAR ? 'You’re already driving.' : (w.storm > .5 || (h && h.phase === 'landfall' && clock.hour() > 11)) ? DR.say?.storm : null; if (why && !quiet) ui.inner(why); return !why; }
  function carMenu() { const m = me(), c = myCar(); if (!c) return; const comp = companions(3).filter(p => p.follow !== m.id), fol = G.peopleHere().filter(p => p.follow === m.id);
    const opts = [{ t: 'Just drive, the top down', f: () => drive({ with: fol }) }, { t: 'Drive to…', f: () => { pickDrive = { with: fol }; ui.openMap(); } }, { t: `Drive out to ${DR.montauk?.name || 'the end of the road'}`, f: () => drive({ with: fol, to: 'montauk' }) }];
    for (const p of comp.slice(0, 2)) opts.push({ t: `Ask ${p.short} to come for a drive`, f: () => invite(p, () => drive({ with: [...fol, p] })) });
    opts.push({ t: 'Not now', f: () => {} });
    const own = G.ride?.(m) === 'car'; ui.look(own ? 'Your convertible' : 'The convertible', `${own ? 'Yours' : fill(DR.borrowed || 'Borrowed', {})}: ${dark() > .5 ? 'chrome catching the streetlight' : 'the leather warm from the sun'}.${fol.length ? ` ${fol.map(p => p.short).join(' and ')} ${fol.length > 1 ? 'are' : 'is'} coming.` : ''}`, opts); }
  function invite(p, then) { const m = me(), R = G.social.rel(p.id, m.id); if (R.f >= 12 || R.r >= 12 || p.core && R.f >= 0) { G.say(p, pick(['I thought you’d never ask.', 'Shotgun!', 'Top down? Then yes.', 'Where are we going? Never mind. Yes.'])); then(); } else { G.say(p, pick(['Another time.', 'I don’t really know you.', 'Not today, thanks.'])); } }
  let pickDrive = null;
  function drive(opts = {}) {
    if (!canDrive()) return false; const m = me(), c = myCar(); if (!c) { ui.toast('No car', ''); return false; }
    const far = m.scene !== out().id || dist(m.x, m.y, c.x, c.y) > 3 * TS, mins = far ? Math.round(2 + dist(...(G.outdoorPos(m) || [c.x / TS, c.y / TS]).map(v => v * TS), c.x, c.y) / TS / 4) : 0;
    const go = () => { const crew = [m, ...[].concat(opts.with || []).filter(p => p && p !== m)].slice(0, 4), seats = [[-5, -4.8], [-5, 4.8], [-15.5, -4.8], [-15.5, 4.8]];
      for (const p of crew) { if (p !== m) { p.hold = true; } p.aboard = 'car'; p.scene = p === m ? out().id : null; p.pose = 'stand'; p.path = null; p.moving = false; }
      CAR = { x: c.x, y: c.y, h: c.h, v: 0, color: carColour(m), crew: crew.map((p, i) => ({ p, fx: seats[i][0], fy: seats[i][1] })), top: wx().rain > .2 ? 1 : 0, path: null, opts, t0: st().time, djT: now() + 9000, mode: 'free' };
      m.sitting = false; G.sound?.fx?.('door'); setTimeout(() => G.sound?.fx?.('engine'), 450);
      const who = crew[1]; say(who ? DR.say?.startWith : DR.say?.start, { who: who?.short || '' }); ui.toast(G.ride?.(m) === 'car' ? 'Your convertible' : 'The convertible', 'Arrows steer · E for the car · 1-4 the radio');
      if (S().radio == null) S().radio = 0; stationIdent(); D.ui?.radio(true);
      if (opts.to === 'montauk') toEdge('east'); else if (opts.to) cruiseTo(opts.to); };
    if (far) { ui.fade(() => { st().time += mins; G.place(m, out().id, C(c.x), C(c.y) - 1); go(); }, () => mins > 3 && ui.toast(fill(DR.say?.far || '', { mins }), ''), 700); }
    else go();
    return true;
  }
  const tileOfPl = pl => pl.door ? [pl.door[0], pl.door[1] + 1] : pl.tile ? [pl.tile[0], pl.tile[1] + 1] : [Math.round(pl.x), Math.round(pl.y) + 1];
  function plan(tx, ty) { // a route over road and gravel; if the two are not joined on the map, round by the roads that leave it
    const g = driveGrid(), cost = (x, y) => out().ground[y][x] === 'gravel' ? 1.5 : 0, sx = C(CAR.x), sy = C(CAR.y);
    const direct = findPath(g, sx, sy, tx, ty, { cost }); if (direct) return [direct];
    let best = null; for (const A of exits) for (const B of exits) { if (A === B || A.side !== B.side) continue; const a = A.tiles[A.tiles.length >> 1], b = B.tiles[B.tiles.length >> 1];
      const p1 = findPath(g, sx, sy, a[0], a[1], { cost }); if (!p1) continue; const p2 = findPath(g, b[0], b[1], tx, ty, { cost }); if (!p2) continue; const L = p1.length + p2.length + 60; if (!best || L < best.L) best = { L, legs: [p1, { portal: [A, B] }, p2] }; }
    return best?.legs || null; }
  function cruiseTo(pl) { const [tx, ty] = tileOfPl(pl), spot = parkingNear(tx, ty); if (!spot) return ui.toast('No road goes there', ''); const legs = plan(C(spot.x), C(spot.y)); if (!legs) return ui.toast('No road goes there', '');
    CAR.mode = 'cruise'; CAR.dest = { pl, spot }; CAR.legs = legs; CAR.leg = 0; setPath(); ui.toast(`To ${pl.label || pl.name}`, 'Cruising: press an arrow to take the wheel.'); }
  function toEdge(side) { let best = null; const g = driveGrid(); for (const e of exits) { if (e.side !== side) continue; const t = e.tiles[e.tiles.length >> 1], p = findPath(g, C(CAR.x), C(CAR.y), t[0], t[1]); if (p && (!best || p.length < best.p.length)) best = { p, e }; }
    if (!best) return ui.toast('No road out that way', ''); CAR.mode = 'cruise'; CAR.dest = { edge: best.e }; CAR.legs = [best.p]; CAR.leg = 0; setPath(); ui.toast(`Towards ${DR.edges?.[side]?.name || side}`, ''); }
  function setPath() { const L = CAR.legs?.[CAR.leg]; CAR.path = L && !L.portal && !L.done ? L.map(([x, y]) => [(x + .5) * TS, (y + .5) * TS]) : null; CAR.pi = 0;
    if (CAR.path) { let bi = 0, bd = 1e9; CAR.path.forEach(([x, y], i) => { const d = dist(x, y, CAR.x, CAR.y); if (d < bd) { bd = d; bi = i; } }); CAR.pi = bi; } } // pick up the route where the car is
  function laneTarget(Cr) { // pure pursuit along the path, held to the right-hand side of the road
    const P = Cr.path; if (!P) return null; while (Cr.pi < P.length - 1 && dist(Cr.x, Cr.y, ...P[Cr.pi]) < 30) Cr.pi++;
    const i = Math.min(P.length - 1, Cr.pi + 1), [px, py] = P[i], [qx, qy] = P[Math.max(0, i - 2)], seg = Math.atan2(py - qy, px - qx) || Cr.h, [a, b] = extents(px, py, seg), w = a + b + 8;
    const off = (Cr.stuck > 1.2 ? 0 : (b - a) / 2 + (w >= 28 ? w / 4 - 3 : 0)); return [px - Math.sin(seg) * off, py + Math.cos(seg) * off, Cr.pi >= P.length - 2]; } // the middle of the road, then the right-hand half of it
  function extents(x, y, h) { const nx = -Math.sin(h), ny = Math.cos(h); let a = 0, b = 0; for (let k = 4; k < 48; k += 4) { if (drivable(x + nx * k, y + ny * k)) b = k; else break; } for (let k = 4; k < 48; k += 4) { if (drivable(x - nx * k, y - ny * k)) a = k; else break; } return [a, b]; }
  function roadWidth(x, y, h) { const [a, b] = extents(x, y, h); return a + b + 8; }
  function carUpdate(dt) {
    const Cr = CAR, m = me(), [dx, dy] = D.input.dir(); let desired = null, throttle = 0;
    if (Cr.busy) { Cr.v = 0; m.x = Cr.x; m.y = Cr.y; m.moving = false; if (!ui.blocking() && now() - (Cr.busyAt || 0) > 5000) { Cr.busy = false; if (Cr.lastEdge) { placeAtExit(Cr.lastEdge); Cr.mode = 'free'; Cr.dest = null; } } return; } // (a choice waved away: turn round) // at the edge of the map, or between roads: waiting on a choice or a fade
    if (dx || dy) { if (Cr.mode === 'cruise') { Cr.mode = 'free'; Cr.path = null; Cr.dest = null; } desired = Math.atan2(dy, dx); throttle = 1; Cr.tapAim = null; }
    else if (Cr.tapAim) { desired = Math.atan2(Cr.tapAim[1] - Cr.y, Cr.tapAim[0] - Cr.x); throttle = .6; if (dist(Cr.x, Cr.y, ...Cr.tapAim) < 24) Cr.tapAim = null; }
    let limit = DR.speed?.[kindAt(Cr.x, Cr.y)] || 100;
    if (Cr.mode === 'cruise') { const L = Cr.legs?.[Cr.leg];
      if (L?.portal) { portal(L.portal[0], L.portal[1]); return; }
      const T = laneTarget(Cr); if (T) { desired = Math.atan2(T[1] - Cr.y, T[0] - Cr.x); throttle = 1; const ahead = Math.abs(wrap(desired - Cr.h)); limit = Math.min(limit, 36 + 110 * Math.max(0, 1 - ahead / 1.2));
        if (Cr.dest?.edge && (C(Cr.x) <= 2 || C(Cr.y) <= 2 || C(Cr.x) >= out().w - 3 || C(Cr.y) >= out().h - 3) && Cr.pi >= Cr.path.length - 4) { edgeReached(Cr.dest.edge); return; }
        if (T[2] && dist(Cr.x, Cr.y, T[0], T[1]) < 26) { if (Cr.leg < Cr.legs.length - 1) { Cr.leg++; setPath(); } else if (Cr.dest?.edge) { edgeReached(Cr.dest.edge); return; } else { arrive(); return; } } } }
    else if (desired != null) { // lane keeping: on a straight bit of road, a gentle pull to the right-hand side
      const w = roadWidth(Cr.x, Cr.y, Cr.h), diff = wrap(desired - Cr.h); if (Math.abs(diff) < .3 && w >= 28 && w < 80) { const nx = -Math.sin(Cr.h), ny = Math.cos(Cr.h); let a = 0; for (let k = 4; k < 48; k += 4) { if (drivable(Cr.x - nx * k, Cr.y - ny * k)) a = k; else break; } const lat = (w / 4 - 2) - (w / 2 - 4 - a); desired = Cr.h + clamp(-lat * .012, -.18, .18) + diff; } }
    // turning: easier slow; a car can't spin on the spot
    if (desired != null) { const diff = wrap(desired - Cr.h), rate = .5 + Math.min(1.6, Math.abs(Cr.v) / 50); Cr.h += clamp(diff, -rate * dt, rate * dt); if (Math.abs(diff) > 1.2) limit = Math.min(limit, 30); }
    // stop for people and for the car ahead
    const fx = Math.cos(Cr.h), fy = Math.sin(Cr.h), blockAt = (x, y, r) => { const ax = x - Cr.x, ay = y - Cr.y, along = ax * fx + ay * fy, lat = Math.abs(-ax * fy + ay * fx); return along > 10 && along < r && lat < 14; };
    if (G.peopleHere().some(p => !p.aboard && p !== m && blockAt(p.x, p.y, 54)) || (WX.cars?.() || []).some(o => o.d * fx > .3 && o.x > 3 * TS && o.x < (out().w - 3) * TS && blockAt(o.x, o.y, 74))) { limit = 0; Cr.brake = true; } else Cr.brake = throttle === 0;
    const target = throttle ? limit * throttle : 0; Cr.v += (target - Cr.v) * dt * (target < Cr.v ? 2.4 : 1.5);
    const nx = Cr.x + Math.cos(Cr.h) * Cr.v * dt, ny = Cr.y + Math.sin(Cr.h) * Cr.v * dt;
    Cr.stuck = throttle && Math.abs(Cr.v) < 4 && limit > 0 ? (Cr.stuck || 0) + dt : 0; // stuck against a verge: aim at the road itself for a moment
    if (drivable(nx, ny) && (drivable(nx + fx * 18, ny + fy * 18) || Cr.v < 26)) { Cr.x = nx; Cr.y = ny; }
    else { Cr.v *= .3; if (now() - (Cr.offT || 0) > 4000 && Cr.mode === 'free') { Cr.offT = now(); ui.inner(DR.say?.offroad || ''); } }
    // off the edge of the map: the road carries on
    const sc = out(), tx = C(Cr.x), ty = C(Cr.y); if (Cr.mode === 'free' && (tx <= 0 || ty <= 0 || tx >= sc.w - 1 || ty >= sc.h - 1)) { const e = exits.find(e => e.tiles.some(([a, b]) => Math.abs(a - tx) <= 1 && Math.abs(b - ty) <= 1)); if (e) { edgeReached(e); return; } }
    Cr.top += ((wx().rain > .2 ? 1 : 0) - Cr.top) * dt * .8; if (wx().rain > .2 && Cr.top < .2 && once('top', 60)) say([DR.say?.rain]);
    Cr.night = dark() > .35;
    m.x = Cr.x; m.y = Cr.y; m.moving = false; m.pose = 'stand';
    for (const c of Cr.crew) { c.p.x = Cr.x; c.p.y = Cr.y; if (c.p !== m) c.p.scene = null; }
    G.look.x += (Math.cos(Cr.h) * Cr.v * .45 - G.look.x) * Math.min(1, dt * 1.5); G.look.y += (Math.sin(Cr.h) * Cr.v * .35 - G.look.y) * Math.min(1, dt * 1.5);
    if (now() > Cr.djT) { Cr.djT = now() + 70000 + Math.random() * 50000; djLine(); }
  }
  function edgeReached(e) { const Cr = CAR; if (Cr.busy) return; Cr.busy = true; Cr.busyAt = now(); Cr.lastEdge = e; Cr.v = 0; const free = f => () => { Cr.busy = false; f(); }; const E = DR.edges?.[e.side] || {}, others = exits.filter(x => x.side === e.side && x !== e);
    const loop = x => ui.fade(() => { Cr.busy = false; st().time += 14 + Math.round(Math.random() * 8); placeAtExit(x); if (Cr.dest?.pl || Cr.opts?.back) { const pl = Cr.dest?.pl; if (pl) cruiseTo(pl); } else Cr.mode = 'free'; }, () => ui.inner(fill(DR.say?.loop || '', { road: x.area || 'the other road' })), 800);
    if (Cr.mode === 'cruise' && Cr.dest?.edge === e && E.far === 'montauk') return montauk(e);
    const opts = []; if (E.far === 'montauk') opts.push({ t: `On to ${DR.montauk?.name || E.name} (${DR.montauk?.mins || 45} min)`, f: () => montauk(e) });
    for (const x of others) opts.push({ t: `Loop back by ${x.area || 'the other road'}`, f: () => loop(x) });
    opts.push({ t: 'Turn round', f: free(() => { placeAtExit(e); Cr.mode = 'free'; }) });
    ui.choose(E.name || 'The road goes on', `${E.name ? E.name + ' is that way.' : ''} The road leaves the map here.`, opts); }
  function placeAtExit(e) { const Cr = CAR, sc = out(), t = e.tiles[e.tiles.length >> 1], inward = e.side === 'east' ? Math.PI : e.side === 'west' ? 0 : e.side === 'north' ? Math.PI / 2 : -Math.PI / 2;
    Cr.x = (t[0] + .5 + Math.cos(inward) * 2) * TS; Cr.y = (t[1] + .5 + Math.sin(inward) * 2) * TS; Cr.h = inward; Cr.v = 30; void sc; }
  function portal(A, B) { const Cr = CAR; if (Cr.busy) return; Cr.busy = true; Cr.busyAt = now(); Cr.lastEdge = null; ui.fade(() => { Cr.busy = false; st().time += 14; placeAtExit(B); Cr.leg++; setPath(); }, () => ui.inner(fill(DR.say?.loop || '', { road: B.area || 'the other road' })), 700); Cr.legs[Cr.leg] = { done: true }; }
  function montauk(e) { const Cr = CAR, M = DR.montauk || {}, crew = Cr.crew.map(c => c.p).filter(p => p !== me());
    ui.fade(() => { st().time += M.mins || 45; Cr.v = 0; }, () => D.ui?.montauk(M, crew, Cr.color, (res) => ui.fade(() => { Cr.busy = false; st().time += M.mins || 45; placeAtExit(e); Cr.mode = 'free'; Cr.dest = null; Cr.montauk = res; }, () => { if (Cr.opts?.back) cruiseTo(Cr.opts.back); }, 800)), 1000); }
  function arrive() { const Cr = CAR, pl = Cr.dest?.pl; Cr.x = Cr.dest.spot.x; Cr.y = Cr.dest.spot.y; park(pl); }
  function park(pl) { const Cr = CAR; if (!Cr) return; const m = me(), sc = out(); Cr.v = 0; S().cars[m.id] = { x: Math.round(Cr.x), y: Math.round(Cr.y), h: Cr.h }; CAR = null; D.ui?.radio(false); G.sound?.fx?.('door');
    const free = []; for (let r = 1; r < 5 && free.length < 5; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const x = C(Cr.x) + dx, y = C(Cr.y) + dy; if (Math.max(Math.abs(dx), Math.abs(dy)) === r && sc.solid[y]?.[x] === false && !driveGrid().solid[y]?.[x] && free.length < 5) free.push([x, y]); }
    if (!free.length) for (let r = 1; r < 4 && !free.length; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const x = C(Cr.x) + dx, y = C(Cr.y) + dy; if (sc.solid[y]?.[x] === false) free.push([x, y]); }
    Cr.crew.forEach((c, i) => { const p = c.p, [x, y] = free[i] || free[0] || [C(Cr.x), C(Cr.y) + 1]; p.aboard = null; p.scene = sc.id; p.x = (x + .5) * TS; p.y = (y + .5) * TS + 4; p.pose = 'stand'; p.moving = false; p.path = null;
      if (p !== m) { p.hold = false; if (!p.follow) { p.follow = m.id; } p.goalKey = null; } });
    G.place(m, sc.id, ...(free[0] || [C(Cr.x), C(Cr.y) + 1])); G.look.x = G.look.y = 0; say(DR.say?.park);
    const res = { mins: Math.round(st().time - Cr.t0), montauk: Cr.montauk, with: Cr.crew.map(c => c.p).filter(p => p !== m) }; Cr.opts?.onEnd?.(res);
    if (pl?.door) setTimeout(() => G.journeyTo?.(pl, 'walk'), 600); }
  function carHere() { const Cr = CAR, opts = [], stn = DR.stations || [];
    if (Cr.mode === 'cruise' && Cr.dest?.pl) opts.push({ t: 'Take the wheel', f: () => { Cr.mode = 'free'; Cr.path = null; } });
    opts.push({ t: 'Drive to…', f: () => { pickDrive = { live: true }; ui.openMap(); } });
    if (Cr.mode !== 'cruise') opts.push({ t: `Out to ${DR.montauk?.name || 'the end of the road'}`, f: () => toEdge('east') });
    opts.push({ t: 'Pull over and park', f: () => { if (!drivable(Cr.x, Cr.y)) return; const sp = parkingNear(C(Cr.x), C(Cr.y)); if (sp && dist(sp.x, sp.y, Cr.x, Cr.y) < 4 * TS) { Cr.x = sp.x; Cr.y = sp.y; } park(null); } });
    opts.push({ t: S().radio >= 0 ? 'Turn the radio off' : 'Turn the radio on', f: () => setStation(S().radio >= 0 ? -1 : 0) });
    stn.forEach((s2, i) => { if (i !== S().radio) opts.push({ t: `Radio: ${s2.name} · ${s2.tag}`, f: () => setStation(i) }); });
    opts.push({ t: 'Keep driving', f: () => {} });
    ui.look(G.ride?.(me()) === 'car' ? 'Your convertible' : 'The convertible', `${Cr.v > 60 ? 'The wind loud in your ears.' : 'The engine idling.'} ${S().radio >= 0 ? `On the radio: ${stn[S().radio]?.name}.` : 'The radio off.'}`, opts); }
  function setStation(i) { S().radio = i; G.sound?.fx?.('static'); stationIdent(); D.ui?.radio(!!CAR); }
  function stationIdent() { const s2 = (DR.stations || [])[S().radio]; if (s2) setTimeout(() => ui.toast(s2.name, pick(s2.dj) || s2.tag), 350); }
  function djLine() { const s2 = (DR.stations || [])[S().radio]; if (!s2) return; const h = hp(), ph = h && HU.phases?.[h.phase];
    if (ph?.radio) return ui.toast(s2.name, fill(pick(ph.radio), { storm: h.name }));
    if (Math.random() < .35 && G.forecast) return ui.toast(s2.name, fill(pick(DR.weather || ['{forecast}']), { forecast: G.forecast() }));
    ui.toast(s2.name, pick(s2.dj) || s2.tag); }

  // =============================================================== hurricane week
  const HD = W.weather?.hurricane || {};
  const sunsetH = () => clock.sun()[1];
  function inWin(win, h) { if (!h || !win) return false; const hr = clock.hour(), PH = ['watch', 'warning', 'landfall', 'after'], k = PH.indexOf(h.phase), s = PH.indexOf(win.phase), from = win.from === 'dusk' ? sunsetH() - .3 : win.from;
    return (k === s && hr >= from) || (k === s + 1 && hr < win.until); }
  const shutNow = () => inWin(HD.shut, hp()), powerOut = () => inWin(HD.power, hp()), shelterNow = () => inWin(HD.shelter, hp());
  function boardsK(b) { const h = hp(); if (!h || !HD.boards) return 0; const hr = clock.hour(), B = HD.boards, r = hash(b.x | 0, b.y | 0, 31);
    if (h.phase === 'warning') return hr < B.from ? 0 : r < (hr - B.from) / 6 ? 1 : 0; if (h.phase === 'landfall') return 1; if (h.phase === 'after') return hr < B.until - 5 ? 1 : r > (hr - (B.until - 5)) / 5 ? 1 : 0; return 0; }
  // the power: lamps off, the lit windows mostly dark, candles lit at home
  const cut = new Set();
  function power() { const off = powerOut(), sc = G.scene(me()?.scene);
    for (const id of [...cut]) { if (off) continue; const s2 = G.scene(id); if (!s2) continue; for (const L of s2.lights) if (L._feelCut) { L.off = false; L._feelCut = false; } s2.lights = s2.lights.filter(L => !L._feelCandle); for (const o of s2.objects) if (o._gCut && o.glows === o._gCut) { o.glows = o._gAll; o._gCut = null; } cut.delete(id); }
    if (!off) return; for (const s2 of [out(), sc]) { if (!s2 || cut.has(s2.id)) continue; cut.add(s2.id);
      for (const L of s2.lights) if (!L.off && !['fire', 'candle', 'window'].includes(L.kind)) { L.off = true; L._feelCut = true; }
      for (const o of s2.objects) if (o.kind === 'building' && o.glows?.length && !o._gCut) { o._gAll = o.glows; o._gCut = o.glows.filter((g, i) => g.k === 'win' && hash(i, o.x | 0, 77) > .7); o.glows = o._gCut; }
      if (s2.inside && !s2._cozy) { let n = 0; for (const o of s2.objects) { const top = TOPS[o.t]; if (o.kind !== 'furniture' || top == null || n >= 9 || hash(o.x | 0, o.y | 0, 13) < .35) continue; n++; // candles out on the tables, by the people who keep them for this
        const x = o.x + (o.f.w || 1) * TS / 2 + (hash(o.x | 0, 2, 13) - .5) * 6, y = o.y - top - 6; s2.lights.push({ x, y: y - 2, r: 30, c: [255, 186, 112], kind: 'candle', flames: [[x, y]], _feelCandle: true }); } } }
    if (sc?._cozy) { const z = (st().cozy ||= {}); z.set ||= {}; const h = hp(), until = clock.at(clock.day(), 9) + (h?.phase === 'landfall' ? 1440 : 0); for (const L of sc.lights) if (L.cozy) z.set[sc.id + '#' + L.room] = { on: true, until }; } }
  // where everyone rides it out: at home, unless home is flimsy (or small, sometimes): then with friends
  let hosts = {}, hostsFor = null;
  function shelterOf(p) { const h = hp(); if (!h) return null; if (hostsFor !== h.d0) { hosts = {}; hostsFor = h.d0; }
    if (hosts[p.id] !== undefined) return hosts[p.id]; const weak = new Set(HU.shelter?.weak || []), home = p.def.home?.scene, hh = home && G.household(home);
    let r = 'home'; if (!home || weak.has(home) || ((hh?.people.length || 1) <= 2 && hash(strHash(p.id), h.d0, 5) < .5)) { let best = null;
      for (const q of Object.values(G.people)) { if (q === p || q.playing || !q.def.home?.scene || weak.has(q.def.home.scene) || q.def.home.scene === home) continue; const n = G.household(q.def.home.scene)?.people.length || 1; if (n < 3) continue;
        const R = G.social?.rel(p.id, q.id) || { f: 0 }, s2 = (R.f || 0) + n * 2 + hash(strHash(p.id), strHash(q.id), 9) * 10; if (!best || s2 > best.s) best = { s: s2, q }; }
      if (best) r = best.q.id; }
    return (hosts[p.id] = r); }
  function shelterDecide(p, force) { if (!shelterNow() || p.playing || p.hold || p.follow || (p.approach && p.approach > now()) || p.aboard) return false;
    const hr = clock.hour(), target = shelterOf(p); if (!target) return false; if (target === 'home' && (hr >= 23.5 || hr < 6.5)) return false; // asleep in their own beds
    const pid = target === 'home' ? 'home' : 'visit:' + target, key = 'storm:' + pid; if (!force && p.goalKey === key && p.goal) return true;
    let g = G.life.spotFor(p, pid, 'sit'); if (!g) return false; g = G.wants?.useWorld?.(p, g, { place: pid, act: 'sit' }) || g;
    p.goalKey = key; p.goal = { ...g, act: g.act || 'sit' };
    if (p.scene !== g.scene) { if (p.scene && p.scene === G.here()) { const route = G.routeTo?.(p.scene, g.scene); if (route?.length) { p.route = route; p.path = null; p.pose = 'stand'; return true; } } p.scene = null; p.transitUntil = clock.time + 6 + (strHash(p.id) % 10); } else p.path = null;
    return true; }
  // the days themselves: a word each day, people talking about it, the night's beats
  let talkT = 0, beatT = 0, wasOut = false, knocked = null;
  function hurTick() { const h = hp(), m = me(); if (!h || !m) { wasOut = false; return; } const z = (S().hur ||= {}); if (z.d0 !== h.d0) { S().hur = { d0: h.d0, said: {}, found: [] }; } const Z = S().hur, ph = HU.phases?.[h.phase] || {};
    if (!Z.said[h.phase]) { Z.said[h.phase] = 1; ui.toast(fill(ph.title || h.phase, { storm: h.name }), fill(ph.toast || '', { storm: h.name })); if (h.phase === 'after' && clock.hour() < 14) setTimeout(() => say(HU.morning), 2500); }
    const t = now(), here = G.peopleHere().filter(p => p !== m && !p.extra && !p.moving && p.pose !== 'sleep' && dist(p.x, p.y, m.x, m.y) < 220);
    if (t > talkT && h.phase !== 'landfall' && here.length && !ui.blocking()) { talkT = t + 22000 + Math.random() * 25000; G.say(pick(here), fill(pick(ph.say || []), { storm: h.name })); }
    const off = powerOut(), sc = G.scene(m.scene);
    if (off && !wasOut && sc?.inside && here.length) { const p = pick(here); G.say(p, pick(HU.shelter?.beats?.[0]?.say || ['There goes the power.'])); G.emote(p, 'bang', 1500); }
    wasOut = off;
    if (shelterNow() && sc?.inside && here.length >= 2 && dark() > .2 && t > beatT && !ui.blocking()) { beatT = t + 35000 + Math.random() * 30000; const B = pick((HU.shelter?.beats || []).slice(1)), p = pick(here);
      if (B) { if (B.k === 'gust') { G.sound?.thunder?.(.2, .8); here.forEach(q => G.emote(q, 'bang', 1200)); } if (B.k === 'toast') { const q = here.find(x => x !== p); if (q) G.pair(p, q, 'toast', 3000); } G.say(p, pick(B.say)); } }
    if (shelterNow() && sc?.outdoor && once('outside', 60)) say(HU.shelter?.outside);
    // a knock at the door: someone from a flimsy house asks to wait it out with you
    if (shelterNow() && G.atHome?.(m) && !knocked && clock.hour() < 19 && !ui.blocking() && (!G.calm || G.calm.free('knock'))) { knocked = h.d0; // CALM: not over anything else const weak = new Set(HU.shelter?.weak || []);
      const p = Object.values(G.people).filter(q => q !== m && !q.playing && !q.hold && (weak.has(q.def.home?.scene) || shelterOf(q) !== 'home') && (G.social.rel(q.id, m.id).f >= 15 || G.social.rel(q.id, m.id).r >= 15)).sort((a, b) => G.social.rel(b.id, m.id).f - G.social.rel(a.id, m.id).f)[0];
      if (p) { G.calm?.did('knock'); G.sound?.ui?.('ring'); ui.choose(p.short, fill(HU.shelter?.knock || '{who} is at the door.', { who: p.short }), [{ t: HU.shelter?.knockYes || 'Come in', f: () => { hosts[p.id] = m.id; p.goalKey = null; G.life.decide(p, true); G.social.bump(p.id, m.id, 8, 0); } }, { t: HU.shelter?.knockNo || 'No', f: () => G.social.bump(p.id, m.id, -4, 0) }]); } } }
  function shelterMenu() { const m = me(), acts = HU.shelter?.acts || [], here = G.peopleHere().filter(p => p !== m && !p.extra && p.pose !== 'sleep');
    ui.look('The storm', pick(HU.shelter?.enter || ['The wind.']), acts.map(a => ({ t: a.t, f: () => {
      if (a.sleep) return ui.fade(() => { const day = clock.day() + (clock.hour() > 6 ? 1 : 0); st().time = clock.at(day, 7); m.energy = 100; G.skip?.(0); }, () => say([a.say]), 1200);
      ui.fade(() => { st().time += a.mins || 30; m.mood = clamp(m.mood + (a.mood || 0), 0, 100); for (const p of here) G.social.bump(p.id, m.id, a.f || 0, 0); }, () => say([a.say]), 900); } })).concat([{ t: 'Not now', f: () => {} }])); }
  // what the storm leaves: branches, shingles, seaweed, traps (for a couple of days), and treasures on the tideline
  let leftFor = null, debris = [], treasures = [];
  function leftovers() { const h = G.wx?.hurricane?.(clock.dayIndex()), h1 = G.wx?.hurricane?.(clock.dayIndex() - 1), h2 = G.wx?.hurricane?.(clock.dayIndex() - (HD.after?.days || 2));
    const src = [h, h1, h2].find(x => x && (x.phase === 'after' || x.phase === 'landfall')) || (h1?.phase === 'after' ? h1 : null); const d0 = src?.d0;
    if (d0 == null) { debris = []; treasures = []; leftFor = null; return; } const aft = d0 + 3, days = clock.dayIndex() - aft + clock.hour() / 24;
    if (clock.dayIndex() < aft && !(clock.dayIndex() === aft - 1 && clock.hour() > 23)) { debris = []; treasures = []; return; }
    if (days > (HD.after?.days || 2)) { debris = []; treasures = []; return; }
    if (leftFor !== d0) { leftFor = d0; const sc = out(), D2 = HU.debris || {}, n = D2.n || 30, kinds = D2.kinds || ['branch']; debris = []; treasures = [];
      for (let i = 0, tries = 0; debris.length < n && tries < 4000; tries++, i++) { const x = Math.floor(hash(i, d0, 41) * sc.w), y = Math.floor(hash(d0, i, 43) * sc.h), g = sc.ground[y]?.[x]; if (!g || sc.solid[y][x] || !['road', 'lawn', 'grass', 'meadow', 'path', 'sand', 'gravel', 'terrace'].includes(g)) continue;
        const wet = [[0, 1], [0, -1], [1, 0], [-1, 0], [0, 2]].some(([a, b]) => isWaterT(sc, x + a, y + b)); const kind = g === 'sand' ? (wet || hash(i, 2, d0) < .6 ? 'seaweed' : 'trap') : pick(kinds.filter(k => k !== 'seaweed'), () => hash(i, 3, d0));
        if (g === 'sand') continue; debris.push({ kind, x: (x + hash(i, 6)) * TS, y: (y + hash(i, 7)) * TS + 6, a: hash(i, 8) * 6.28, r: hash(i, 9) }); }
      // the wrack line: seaweed strewn along every beach where the sea came up, a trap or two among it
      const tl = []; for (let y = 1; y < sc.h - 1; y++) for (let x = 1; x < sc.w - 1; x++) if (sc.ground[y][x] === 'sand' && !sc.solid[y][x] && GROUND[sc.ground[y + 1][x]]?.water === 'ocean') tl.push([x, y]);
      const wr = []; for (let y = 1; y < sc.h - 1; y++) for (let x = 1; x < sc.w - 1; x++) if (sc.ground[y][x] === 'sand' && !sc.solid[y][x] && [[0, 1], [0, -1], [0, 2], [0, -2]].some(([a, b]) => GROUND[sc.ground[y + b]?.[x + a]]?.water)) wr.push([x, y]);
      wr.forEach(([x, y], i) => { if (hash(x, y, d0) > .3) return; debris.push({ kind: hash(y, x, d0) < .1 ? 'trap' : 'seaweed', x: (x + hash(i, 16)) * TS, y: (y + .3 + hash(i, 17) * .5) * TS, a: (hash(i, 18) - .5) * .6, r: hash(i, 19) }); });
      const T = HU.treasures || [], found = new Set(S().hur?.d0 === d0 ? S().hur.found || [] : []);
      T.forEach((tr, i) => { if (found.has(tr.id) || !tl.length) return; const [x, y] = tl[Math.floor(hash(i, d0, 51) * tl.length)]; treasures.push({ ...tr, x: (x + .5) * TS, y: (y + .6) * TS }); }); }
    const clear = days / (HD.after?.days || 2); for (const d of debris) d.gone = d.r < clear * 1.1; }
  function nearTreasure(m, r = 18) { return G.scene(m.scene) === out() ? treasures.find(t => !t.taken && dist(t.x, t.y, m.x, m.y - 4) < r) : null; }
  function takeTreasure(t) { t.taken = true; const Z = (S().hur ||= { found: [] }); (Z.found ||= []).push(t.id); if (Z.found.length > 20) Z.found.splice(0, Z.found.length - 20);
    G.bag().push({ id: 'feel_' + t.id, name: t.name, desc: t.desc, kind: t.kind || 'gift', romantic: t.romantic }); G.sound?.ui?.('note'); ui.look(t.name, t.desc, [{ t: 'Keep it', f: () => say(HU.found) }]); }

  // =============================================================== drawing: added to the depth-sorted list, and the glows
  const bust = (ctx, time) => (p, x, y, h, m) => drawBust(G, ctx, p, x, y, h, time, { wind: m.wind });
  const shoreCache = { cols: null };
  function shoreY(x) { const sc = out(); if (!shoreCache.cols) { shoreCache.cols = []; for (let tx = 0; tx < sc.w; tx++) { let y = null; for (let ty = sc.h - 1; ty > 0; ty--) if (GROUND[sc.ground[ty][tx]]?.water === 'ocean' && !GROUND[sc.ground[ty - 1][tx]]?.water) { y = ty; break; } shoreCache.cols.push(y == null ? null : y * TS); } } return shoreCache.cols[clamp(C(x), 0, sc.w - 1)]; }
  function items(sc, list, vs, time) {
    if (!vs?.player || sc !== out()) return list; const m = me(), t = time / 1000, cx = G.view.cam?.x ?? m.x - 300, cy = G.view.cam?.y ?? m.y - 200, VW = (G.view.VW || 400) / (G.view.zoom || 1), VH = (G.view.VH || 225) / (G.view.zoom || 1);
    const inV = (x, y, mg = 120) => x > cx - mg && x < cx + VW + mg && y > cy - mg && y < cy + VH + mg * 1.4;
    const hide = [BOAT, CAR].filter(Boolean); const L = hide.length ? list.filter(o => !(o.drawPerson && hide.some(v => o.x === v.x && o.y === v.y))) : list.slice(), add = o => L.push(o);
    if (BOAT) { const B = BOAT, w = wx().wind; for (const c of B.crew) c.wind = Math.min(1, B.v / 70 + w * .3);
      add({ z: B.y - 30, x: B.x, y: B.y - 30, drawPerson: g => drawWake(g, B.wake, now()) }); add({ z: B.y, x: B.x, y: B.y, feel: true, drawPerson: (g, tm) => { B._lamp = drawSailboat(g, B, tm / 1000, bust(g, tm)).lamp; } }); }
    if (!BOAT) { const s2 = slip(); if (s2 && !s2.prop && inV(s2.x, s2.y, 160)) { const Mo = s2._moored ||= { x: s2.x, y: s2.y, h: s2.away, v: 0, side: 1, boom: 0, heel: 0, furled: true, hull: SA.boat?.hull, deck: SA.boat?.deck, sail: SA.boat?.sail, trim: SA.boat?.trim, crew: [], seed: 3 };
      add({ z: Mo.y, x: Mo.x, y: Mo.y, drawPerson: (g, tm) => drawSailboat(g, Mo, tm / 1000) }); } } // at her mooring, the sail under its cover
    if (race) { for (const b of race.boats) { if (b.gone > 3) continue; if (inV(b.x, b.y, 200)) { add({ z: b.y - 30, x: b.x, y: b.y, drawPerson: g => drawWake(g, b.wake, now()) }); add({ z: b.y, x: b.x, y: b.y, feel: true, drawPerson: (g, tm) => drawSailboat(g, b, tm / 1000, bust(g, tm)) }); } }
      race.marks.forEach(([x, y], i) => inV(x, y) && add({ z: y, x, y, drawPerson: g => drawMark(g, x, y, t, i === race.me.next ? '#f8b030' : '#f08a2a') }));
      for (const p of [race.a, race.b]) if (inV(...p)) add({ z: p[1], x: p[0], y: p[1], drawPerson: g => drawMark(g, p[0], p[1], t, '#e8e2d4', true) }); }
    if (CAR) { const Cr = CAR; for (const c of Cr.crew) c.wind = Cr.top > .3 ? 0 : Math.min(1, Cr.v / 110);
      add({ z: Cr.y + 4, x: Cr.x, y: Cr.y, feel: true, drawPerson: (g, tm) => { Cr._lamps = drawConvertible(g, Cr, tm / 1000, bust(g, tm)); } }); }
    else if (m.scene === sc.id) { const c = S().cars?.[m.id]; if (c && inV(c.x, c.y)) { const P = { ...c, color: carColour(m), crew: [], top: wx().rain > .2 ? 1 : 0, v: 0 }; add({ z: c.y + 4, x: c.x, y: c.y, feel: true, drawPerson: (g, tm) => drawConvertible(g, P, tm / 1000) }); } }
    // hurricane: boards, tape, the closed cards; the leftovers; the wild sea; things flying
    const h = hp();
    if (h) { const shut = shutNow(); for (const o of sc.objects) { if (o.kind !== 'building' || !o.glows || !inV(o.x + o.b.w * 8, o.y, 220)) continue; const house = G.isHouse?.(o.b), k = boardsK(o);
      const wins = (o._gAll || o.glows).filter(g => (g.k === 'win' || g.k === 'shop') && g.w > 3 && g.h > 3);
      if (k && wins.length) add({ z: o.y + .05, x: o.x, y: o.y, drawPerson: g => { for (const [i, w] of wins.entries()) (house ? drawBoards(g, o.x + w.x, o.y + w.y, w.w, w.h, i + (o.x | 0)) : drawTape(g, o.x + w.x, o.y + w.y, w.w, w.h)); } });
      if (shut && !house) for (const d of o.b.doors || []) { const X = o.x + ((d.dx ?? 0) + .5) * TS, Y = o.y - 13; add({ z: o.y + .06, x: X, y: o.y, drawPerson: g => drawClosed(g, X, Y) }); } }
      if ((h.phase === 'landfall' || h.phase === 'warning') && wx().wind > .6) { const k = h.phase === 'landfall' ? 1 : .55, n = Q() >= 2 ? 6 : 14; add({ z: -1e5, x: 0, y: 0, drawPerson: g => drawBreakers(g, shoreY, cx - 40, cx + VW + 40, t, k, n) }); }
      if (h.phase === 'landfall' && wx().storm > .3) { const n = Q() >= 2 ? 12 : 30, a = (SA.windFrom ?? 140) * Math.PI / 180 + Math.PI, fx = Math.cos(a), fy = Math.sin(a) * .6;
        add({ z: 1e7, x: 0, y: 0, drawPerson: g => { g.save(); for (let i = 0; i < n; i++) { const ph = (t * (.5 + hash(i, 1, 3) * .5) + hash(i, 2, 3)) % 1, x = cx + ((hash(i, 3, 3) * VW + ph * VW * 1.4 * fx) % (VW + 80) + VW + 80) % (VW + 80) - 40, y = cy + ((hash(i, 4, 3) * VH + ph * VH * fy * 1.4) % VH + VH) % VH;
          g.fillStyle = i % 3 ? 'rgba(70,90,50,.75)' : 'rgba(120,90,60,.7)'; g.save(); g.translate(x, y); g.rotate(t * 9 + i); g.fillRect(-1.6, -.6, 3.2, 1.2); g.restore(); } g.restore(); } }); } }
    for (const d of debris) if (!d.gone && inV(d.x, d.y)) add({ z: d.y - (d.kind === 'seaweed' ? 900 : 0), x: d.x, y: d.y, drawPerson: g => drawDebris(g, d.kind, d.x, d.y, d.a, .85 + d.r * .4) });
    for (const tr of treasures) if (!tr.taken && inV(tr.x, tr.y)) add({ z: tr.y, x: tr.x, y: tr.y, drawPerson: g => { g.save(); g.translate(tr.x, tr.y); g.scale(1.35, 1.35); drawTreasure(g, tr.id, 0, 0, t + tr.x * .01); g.restore(); } });
    return L;
  }
  function overlay(ctx, time, sc) { if (sc?.inside) { for (const L of sc.lights) if (L._feelCandle) { const [x, y] = L.flames[0]; ctx.fillStyle = 'rgba(246,236,214,.95)'; ctx.fillRect(x - .7, y + 1, 1.4, 4.5); ctx.fillStyle = 'rgba(120,90,60,.6)'; ctx.fillRect(x - 1.4, y + 5.3, 2.8, .7); } return; }
    if (sc !== out()) return; const t = time / 1000, night = clamp(dark() / .55, 0, 1);
    const glow = (x, y, r, c, a) => { const G2 = ctx.createRadialGradient(x, y, 0, x, y, r); G2.addColorStop(0, `rgba(${c},${a})`); G2.addColorStop(1, `rgba(${c},0)`); ctx.fillStyle = G2; ctx.fillRect(x - r, y - r, r * 2, r * 2); };
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    if (CAR?._lamps && night > .2) { const { head, front: [fx, fy] } = CAR._lamps, nx = -fy, ny = fx; ctx.fillStyle = `rgba(255,240,200,${.16 * night})`; ctx.beginPath(); ctx.moveTo(head[0] + nx * 6, head[1] + ny * 6); ctx.lineTo(head[0] + fx * 110 + nx * 34, head[1] + fy * 110 + ny * 34); ctx.lineTo(head[0] + fx * 110 - nx * 34, head[1] + fy * 110 - ny * 34); ctx.lineTo(head[0] - nx * 6, head[1] - ny * 6); ctx.closePath(); ctx.fill();
      for (const k of [-1, 1]) glow(head[0] + nx * 6 * k, head[1] + ny * 6 * k, 9, '255,246,215', .7 * night); glow(CAR._lamps.tail[0], CAR._lamps.tail[1], 8, '255,50,40', (CAR.brake ? .55 : .3) * night); }
    if (BOAT?._lamp && night > .2) { glow(BOAT._lamp[0], BOAT._lamp[1], 14, '255,226,160', .55 * night); ctx.fillStyle = `rgba(255,240,200,${night})`; ctx.fillRect(BOAT._lamp[0] - .6, BOAT._lamp[1] - .6, 1.2, 1.2); }
    ctx.restore();
    if (race && BOAT && !race.me.finished) { const tgt = race.me.next < race.marks.length ? race.marks[race.me.next] : race.mid, a = Math.atan2(tgt[1] - BOAT.y, tgt[0] - BOAT.x), r = 30 + Math.sin(t * 4) * 2;
      ctx.save(); ctx.translate(BOAT.x + Math.cos(a) * r, BOAT.y - 30 + Math.sin(a) * r); ctx.rotate(a); ctx.fillStyle = 'rgba(248,176,48,.9)'; ctx.beginPath(); ctx.moveTo(5, 0); ctx.lineTo(-3, -3.5); ctx.lineTo(-1.5, 0); ctx.lineTo(-3, 3.5); ctx.closePath(); ctx.fill(); ctx.restore(); }
  }

  // =============================================================== sound
  function soundState(s) { if (!s || s.title) return s; const F = {}, h = hp();
    if (CAR) { const stn = (DR.stations || [])[S().radio], night = clock.hour() >= 20 || clock.hour() < 5;
      F.music = stn ? { style: night && stn.night ? stn.night : stn.style, level: .9, tone: 'car' } : null; F.beds = { road: { level: .7, density: Math.abs(CAR.v) / 120 }, ...(stn?.beds || {}) }; F.scale = .55; F.force = true; }
    else if (BOAT) { F.beds = { hull: { level: .8, density: Math.abs(BOAT.v) / 80 } }; F.musicScale = .6; }
    if (h && s.outdoor && (h.phase === 'landfall' || (h.phase === 'warning' && wx().wind > .7))) { F.beds = { ...(F.beds || {}), gale: { level: h.phase === 'landfall' ? clamp(wx().wind, .4, 1) : .45 } }; F.musicScale = .3; }
    else if (h?.phase === 'landfall' && !s.outdoor && shelterNow()) { F.beds = { ...(F.beds || {}), gale: { level: .45, bright: .12 }, rainwindow: .8 }; }
    if (powerOut() && !s.outdoor && !CAR) F.music = null; // no record player without the power
    return Object.keys(F).length ? { ...s, feel: F } : s; }

  // =============================================================== the frame: movement, E, the hint, taps
  function move(dt) { const m = me(); if (!m || ui.blocking()) { if (m && (CAR || BOAT)) m.moving = false; return !!(CAR || BOAT || sea.plunge); }
    if (CAR) { carUpdate(dt); return true; }
    if (BOAT) { if (sea.offBoat) { offBoatMove(dt); boatUpdate(BOAT, dt, false); } else { boatUpdate(BOAT, dt, true); m.x = BOAT.x; m.y = BOAT.y; m.moving = false; m.pose = 'stand';
      G.look.x += (Math.cos(BOAT.h) * BOAT.v * .5 - G.look.x) * Math.min(1, dt * 1.2); G.look.y += (Math.sin(BOAT.h) * BOAT.v * .4 - G.look.y) * Math.min(1, dt * 1.2); }
      for (const c of BOAT.crew) if (c.p.aboard === 'boat') { c.p.x = BOAT.x; c.p.y = BOAT.y; if (c.p !== m) c.p.scene = null; }
      BOAT.crew.forEach(c => { c.fy = Math.sign(c.fy || 1) * Math.abs(c.fy); }); raceTick(dt);
      const w = wx(); if (!race && !BOAT.auto && !BOAT.warned && (w.storm > .3 || dark() > .62)) { BOAT.warned = true; say([w.storm > .3 ? SA.say?.storm : SA.say?.dark]); steerHome(false); }
      return true; }
    if (sea.plunge) { plungeMove(dt); return true; }
    if (m.swim?.mode === 'float') { const [dx, dy] = D.input.dir(); if (dx || dy) m.swim = null; else { m.moving = false; return true; } }
    return false; }
  function act() { const m = me(); if (!m) return false;
    if (CAR) { carHere(); return true; } if (BOAT) { boatHere(); return true; }
    const tg = D.target?.(), idle = !tg || tg.decor || tg.obj?.overhead;
    const tr = nearTreasure(m); if (tr && (idle || dist(tg.x, tg.y, m.x, m.y) > 14)) { takeTreasure(tr); return true; }
    if (m.pose === 'swim' && idle) { swimMenu(); return true; }
    const s = G.scene(m.scene) === out() && slip(); if (s && s.prop && tg?.obj === s.prop) { boatMenu(); return true; }
    if (s && idle && !s.prop && dist(m.x, m.y, (s.dock[0] + .5) * TS, (s.dock[1] + .5) * TS) < 24) { boatMenu(); return true; }
    const c = G.scene(m.scene) === out() && S().cars?.[m.id]; if (c && dist(m.x, m.y - 4, c.x, c.y) < 30 && (idle || tg.isPerson === undefined && dist(tg.x, tg.y, m.x, m.y) > 18)) { carMenu(); return true; }
    if (idle && shelterNow() && G.scene(m.scene)?.inside) { shelterMenu(); return true; }
    return false; }
  function hint(text) { const m = me(); if (!m || ui.blocking()) return undefined;
    if (CAR) return CAR.mode === 'cruise' ? `Cruising to ${CAR.dest?.pl?.label || CAR.dest?.pl?.name || (DR.edges?.[CAR.dest?.edge?.side]?.name ?? 'the edge of the map')}…` : 'The car…';
    if (BOAT) return sea.offBoat ? (dist(m.x, m.y, BOAT.x, BOAT.y) < 34 ? 'Climb aboard…' : 'In the water…') : race && !race.done ? `Round mark ${Math.min(race.me.next + 1, race.marks.length)} · ${race.me.next >= race.marks.length ? 'to the line!' : 'E for the boat'}` : `${SA.boat?.name || 'The boat'}…`;
    if (nearTreasure(m) && !text) return 'Pick it up';
    { const s2 = !text && !m.moving && G.scene(m.scene) === out() && slip(); if (s2 && !s2.prop && dist(m.x, m.y, (s2.dock[0] + .5) * TS, (s2.dock[1] + .5) * TS) < 24) return `${SA.boat?.name || 'The boat'}…`; }
    if (m.pose === 'swim' && !text && !m.moving) return 'In the water…';
    const c = G.scene(m.scene) === out() && S().cars?.[m.id]; if (c && !text && !m.moving && dist(m.x, m.y - 4, c.x, c.y) < 30) return G.ride?.(m) === 'car' ? 'Your car…' : 'The convertible…';
    if (!text && !m.moving && shelterNow() && G.scene(m.scene)?.inside) return 'Wait out the storm…';
    return undefined; }
  function tap(p) { const m = me(); if (!m || ui.blocking()) return; if (CAR) { CAR.tapAim = [p.x, p.y]; if (CAR.mode === 'cruise') { CAR.mode = 'free'; CAR.path = null; } return; } if (BOAT && !sea.offBoat) { BOAT.tapAim = [p.x, p.y]; BOAT.auto = null; return; }
    const tr = treasures.find(t => !t.taken && dist(t.x, t.y, p.x, p.y) < 12); if (tr && dist(tr.x, tr.y, m.x, m.y) < 40) takeTreasure(tr); }
  function key(k) { if (!CAR) return false; const n = /^num(\d)$/.exec(k || '')?.[1]; if (n == null) return false; const i = +n - 1, L = DR.stations || []; if (i >= 0 && i < L.length) setStation(i); return true; }
  // the map, choosing a place: drive there yourself (and the usual ways)
  function trip(pl) { if (CAR) { pickDrive = null; ui.close(); cruiseTo(pl); return true; }
    if (pickDrive) { const P = pickDrive; pickDrive = null; ui.close(); if (CAR) cruiseTo(pl); else G.feel.drive({ with: P.with, to: pl }); return true; }
    const m = me(); if (!myCar(m) || !canDrive(true) || G.journey?.()) return false; const trips = G.tripsTo(pl), c = myCar(m), far = m.scene !== out().id || dist(m.x, m.y, c.x, c.y) > 3 * TS;
    const fol = G.peopleHere().filter(p => p.follow === m.id); const d = Math.round(4 + dist(c.x / TS, c.y / TS, pl.x, pl.y) / 7);
    if (ui.goSheet) { ui.goSheet(pl, [{ k: 'drive', t: 'Drive there yourself', sub: `the top down · about ${d} min${far ? ' (from the car)' : ''}`, c: `Drive yourself, the top down · ${d} min`, mins: d, f: () => G.feel.drive({ with: fol, to: pl }) }], { back: () => ui.openMap() }); return true; } // EASE: one sheet, the map left open
    ui.choose(pl.label || pl.name, 'How would you like to go?', [{ t: `Drive there yourself, the top down · about ${d} min${far ? ' (from where the car is)' : ''}`, f: () => G.feel.drive({ with: fol, to: pl }) },
      ...trips.flatMap(t => t.mode === 'walk' ? [{ t: `Walk there and watch · about ${t.mins} min`, f: () => G.journeyTo(pl, 'walk') }, { t: `Walk there, skip ahead · arrive in ${t.mins} min`, f: () => G.travelTo(pl, false, t) }] : [{ t: `${t.label}, skip ahead · arrive in ${t.mins} min${t.fare ? ` · ${G.price(t.fare)}` : ''}`, f: () => G.travelTo(pl, false, t) }]),
      { t: 'Back to the map', f: () => ui.openMap() }]); return true; }
  function travelled(pl, trip) { if (trip?.mode !== 'car') return; const m = me(), [tx, ty] = tileOfPl(pl), sp = parkingNear(tx, ty); if (sp) (S().cars ||= {})[m.id] = { x: Math.round(sp.x), y: Math.round(sp.y), h: sp.h }; } // skipping ahead by car: the car is there too

  // =============================================================== the tick
  let slowT = 0;
  function tick(dt) { const m = me(); if (!m) return; leftovers();
    if ((slowT += dt) > 1) { slowT = 0; drying(); power(); hurTick(); if ((heatT += 1) > (SW.heat?.every || 3) * 4) { heatT = 0; heatSwim(); } const cs = S().cars; if (cs) for (const id in cs) if (!G.people[id]?.core && id !== m.id) delete cs[id]; } }
  // on load: never left stranded in deep water (a save made mid-sail)
  function init() { const m = me(), sc = G.scene(m?.scene); if (!m || !sc?.outdoor) return; const tx = C(m.x), ty = C(m.y - 4); if (sc.solid[ty]?.[tx] && isWaterT(sc, tx, ty)) { const s = slip(); if (s) G.place(m, sc.id, s.dock[0], s.dock[1]); else G.unstick?.(m, true); } m.aboard = null; }

  const api = {
    depth, depthAt, move, after: afterMove, act, hint, tap, key, tick, items, overlay, sound: soundState, init, trip, travelled,
    shelter: shelterDecide, venueShut: () => shutNow(),
    sail: (opts = {}) => sail({ ...opts, with: [].concat(opts.with || []) }), race: raceStart, drive: (opts = {}) => { const t = { kind: 'drive', pl: opts.to && typeof opts.to === 'object' ? opts.to : null, opts }; const go = t => (t.result = drive({ ...t.opts, with: [].concat(t.opts.with || []) })); if (G.hooks) G.hooks.passage('beforeTravel', t, go); else go(t); return t.result ?? true; }, // HOOKS: a drive to a place asks first (GLAM)
    sailing: () => BOAT, driving: () => CAR, racing: () => race, station: () => (DR.stations || [])[S().radio], setStation, stations: () => DR.stations || [],
    // tests and the cheats: hurricane('watch'|'warning'|'landfall'|'after'|'off') makes today that day of one
    hurricane(phase) { const PH = ['watch', 'warning', 'landfall', 'after'], k = PH.indexOf(phase); G.wx?.forceHurricane?.(k < 0 ? null : clock.dayIndex() - k); leftFor = null; },
    status: () => ({ hurricane: hp(), shut: shutNow(), power: !powerOut(), shelter: shelterNow(), boat: BOAT && { x: BOAT.x | 0, y: BOAT.y | 0, v: BOAT.v | 0, h: +BOAT.h.toFixed(2), anchored: BOAT.anchored }, car: CAR && { x: CAR.x | 0, y: CAR.y | 0, v: CAR.v | 0, mode: CAR.mode }, debris: debris.length, treasures: treasures.filter(t => !t.taken).length }),
    _debug: { slip, exits: () => (driveGrid(), exits), shoreY, windFrom, treasures: () => treasures },
  };
  return api;
}
