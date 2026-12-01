// DRIVE: the car, driven for real (PORT=8765 OUT=dir node tools/tests/drive.mjs [only…]).
// The car lives in your inventory; it comes round to the kerb, drives itself (or you do) and lets you out on the pavement.
// Checks, with screenshots (`drv-*`):
//   - bridges: every bridge a road crosses on, self-driven and by hand (the arrow keys, lane assist), the diagonal one at
//     Further Lane by the pond included; the road is wide enough the whole way across
//   - from the Hart beach house to Saint, Ondine (the Dune Club), the Dune Club, Main Street and the marina: self-driven, and
//     driven by hand by a bot pressing the arrow keys; never stuck (progress over time), never off the road, and there
//   - rain (the top up, the wipers) and night (headlights); a phone (390x844, touch: the thumb stick, a tap on the road)
//   - the car from Things (Go for a drive, then E), Drive from indoors, an old save with a parked car, nobody's car left
//     on the map, someone without a car, after a few drinks (a taxi, a friend), people stepping aside, reverse, a wedge
//   - traffic: the bridge watched for a couple of game hours: nothing stands still for long without a reason, nothing
//     overlaps (cars and bicycles, oriented boxes)
// Prints PASS/FAIL lines and "no errors" (or the console errors).
import { createRequire } from 'module'; import { mkdirSync } from 'fs';
const { chromium } = createRequire('/home/user/three-cities/tools/')('playwright');
const PORT = process.env.PORT || 8765, S = (process.env.OUT || '/tmp/drive-shots') + '/'; mkdirSync(S, { recursive: true });
const ONLY = process.argv.slice(2); const want = k => !ONLY.length || ONLY.includes(k);
const URL = `http://127.0.0.1:${PORT}/dist/hamptons/index.html#debug`;
const b = await chromium.launch(); const errs = []; let fails = 0, passes = 0;
const ok = (c, m) => { if (c) passes++; else fails++; console.log(`${c ? 'PASS' : 'FAIL'} ${m}`); };
async function open(vp = { width: 1280, height: 800 }, touch = false) {
  const p = await b.newPage({ viewport: vp, hasTouch: touch, isMobile: touch, deviceScaleFactor: touch ? 2 : 1 });
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(URL); await p.waitForTimeout(1500); if (touch) await p.tap('[data-s]'); else await p.click('[data-s]'); await p.waitForTimeout(3200);
  await p.evaluate(() => { const G = __game; G.moment?.(0, 0, 1, 1); G.ui.close?.(); G.state.settings.quality = 'auto'; G.state.cheats.needs = true; });
  await p.waitForTimeout(400);
  // a sampler in the page: where the car is, how much road under it, whether it gets anywhere
  await p.evaluate(() => { const G = __game; window.__trk = { on: false, n: 0, minRoom: 99, worst: null, stuck: 0, stuckAt: null, hist: [], overlaps: 0, maxWait: 0, peds: 0, twin: 0, twinRun: 0 };
    setInterval(() => { const T = window.__trk; if (!T.on) return; const Cr = G.feel.driving(); if (!Cr) { T.hist.length = 0; return; } const c = G.feel.car, r = c.room(Cr.x, Cr.y), now = performance.now(); T.n++;
      if (r < T.minRoom) { T.minRoom = r; T.worst = [Math.round(Cr.x / 16), Math.round(Cr.y / 16)]; }
      T.hist.push([now, Cr.x, Cr.y]); while (T.hist.length && now - T.hist[0][0] > 6000) T.hist.shift();
      const st = c.status(), waiting = !!st?.dbg?.wait || G.ui.blocking() || Cr.busy || Cr.out || G.paused;
      if (waiting) T.hist.length = 0; /* (stuck: 5.5s getting nowhere with no reason; the clock starts again after a wait) */ if (!waiting && T.hist.length > 20 && now - T.hist[0][0] > 5500) { const [, x0, y0] = T.hist[0], mv = Math.hypot(Cr.x - x0, Cr.y - y0); if (mv < 10) { T.stuck++; T.stuckAt = [Math.round(Cr.x / 16), Math.round(Cr.y / 16), st?.dbg?.wait, (c.traffic().find(o => o.id === st?.dbg?.wait) || {}).why, c.traffic().filter(o => Math.hypot(o.x - Cr.x, o.y - Cr.y) < 90).map(o => o.id + ':' + o.why + ':' + Math.round(o.v)).join(' ')]; T.hist.length = 0; } }
      if (waiting) T.maxWait = Math.max(T.maxWait, (T.waitT = (T.waitT || 0) + .2)); else T.waitT = 0;
      const DM = c.dims; // DRIVE (fixes): nobody in the car's footprint (characters and passers-by), and nobody aboard drawn standing too
      for (const q of [...G.peopleHere(), ...(G._crowdNow || [])]) { if (q === G.me() || q.aboard || q.pose === 'swim' || q.sitting || ['sit', 'lie', 'sleep'].includes(q.pose)) continue; const fx = Math.cos(Cr.h), fy = Math.sin(Cr.h), dx = q.x - Cr.x, dy = q.y - 3 - Cr.y; if (Math.abs(dx * fx + dy * fy) < DM.len / 2 - 1 && Math.abs(-dx * fy + dy * fx) < DM.wid / 2 - 1) { T.peds++; if ((T.pd ||= []).length < 3) T.pd.push([q.id, Math.round(Cr.x / 16), Math.round(Cr.y / 16)]); } }
      if (G.me().aboard && G.me().scene && Math.hypot(G.me().x - Cr.x, G.me().y - Cr.y) > 1) { if (++T.twinRun > 1) T.twin++; } else T.twinRun = 0; // (two samples running: a frame's lag as the car is placed at the kerb is no body left behind)
      for (const o of c.traffic()) { if (boxHit(Cr.x, Cr.y, Cr.h, DM.len, DM.wid, o.x, o.y, o.h, o.len, o.wid, 0)) { T.overlaps++; if ((T.ov ||= []).length < 4) { const fx = Math.cos(Cr.h), fy = Math.sin(Cr.h), dx = o.x - Cr.x, dy = o.y - Cr.y; T.ov.push({ at: [Math.round(Cr.x / 16), Math.round(Cr.y / 16)], al: Math.round(dx * fx + dy * fy), lt: Math.round(-dx * fy + dy * fx), dh: +Math.cos(o.h - Cr.h).toFixed(2), v: Math.round(Cr.v), ov: Math.round(o.v), bike: o.bike, pass: o.pass, dbg: c.status()?.dbg }); } } } }, 200);
    // oriented boxes overlapping by more than `slack` (separating axis)
    window.boxHit = (ax, ay, ah, al, aw, bx, by, bh, bl, bw, slack) => { const axes = [ah, ah + Math.PI / 2, bh, bh + Math.PI / 2], dx = bx - ax, dy = by - ay;
      for (const a of axes) { const c = Math.cos(a), s = Math.sin(a), pa = Math.abs(al / 2 * Math.cos(ah - a)) + Math.abs(aw / 2 * Math.sin(ah - a)), pb = Math.abs(bl / 2 * Math.cos(bh - a)) + Math.abs(bw / 2 * Math.sin(bh - a)); if (Math.abs(dx * c + dy * s) > pa + pb - slack) return false; } return true; }; });
  return p;
}
const shot = (p, n) => p.screenshot({ path: S + 'drv-' + n + '.png' });
const W8 = ms => new Promise(r => setTimeout(r, ms));
const trk = (p, on = true) => p.evaluate(on => { Object.assign(window.__trk, { on, ov: [], pd: [], peds: 0, twin: 0, n: 0, minRoom: 99, worst: null, stuck: 0, stuckAt: null, hist: [], overlaps: 0, maxWait: 0 }); }, on);
const trkGet = p => p.evaluate(() => { const T = window.__trk; return { n: T.n, minRoom: +T.minRoom.toFixed(1), worst: T.worst, stuck: T.stuck, stuckAt: T.stuckAt, overlaps: T.overlaps, ov: T.ov || [], peds: T.peds, pd: T.pd || [], twin: T.twin, maxWait: +T.maxWait.toFixed(1) }; });
const plFind = (p, re) => p.evaluate(src => { const G = __game, R = new RegExp(src, 'i'); const pl = G.mapPlaces().find(pl => R.test(pl.id || '') || R.test(pl.name) || R.test(pl.sub || '') || R.test(pl.label || ''));
  if (pl) return pl; const P = Object.values(G.places).find(q => q.scene === 'east_end' && (R.test(q.id) || R.test(q.name))), s0 = P?.spots.find(Array.isArray); return s0 ? { id: P.id, name: P.name, x: s0[0] + .5, y: s0[1] + 1, tile: [s0[0], s0[1]] } : null; }, re.source); // (an open-air place: its first spot)
const home = async p => { await p.evaluate(() => { __game.ui.close(); __game.feel.driving() && __game.feel.getOut(); }); await waitFor(p, () => !__game.feel.driving() && !__game.feel.car.pending(), 8000);
  return p.evaluate(() => { const G = __game, m = G.me(), hs = m.def.home.scene, d = G.outdoor.doors.find(d => d.to === hs) || G.outdoor.doors.find(d => G.scene(d.to)?.home?.links && Object.values(G.scene(d.to).home.links).some(l => l.to === hs)); G.journey?.() && G.input?.emit?.('move'); G.place(m, 'east_end', d.x, d.y + 1); G.ui.close(); return [d.x, d.y]; }); };
// GLAM may ask "Change first?" before a trip (swimwear to a club): go as you are
const asIs = async p => { await p.waitForTimeout(500); await p.evaluate(() => { const b = [...document.querySelectorAll('.dlg button, .layer button')].find(b => /as I am/i.test(b.textContent)); b?.click(); }); };
const carGone = p => p.evaluate(() => !__game.feel.driving() && !__game.feel.car.ghost());
async function waitFor(p, f, ms, arg) { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await p.evaluate(f, arg)) return true; await W8(250); } return false; }
const status = p => p.evaluate(() => __game.feel.car.status());
const stats = p => p.evaluate(() => __game.feel.car.stats());

// ---- a self-driven trip, from home to a place ----
async function autoTrip(p, name, re, tag) {
  await home(p); await p.waitForTimeout(400); const pl = await plFind(p, re); if (!pl) return ok(false, `auto ${name}: no such place`);
  const s0 = await stats(p); await trk(p); const t0 = Date.now();
  await p.evaluate(pl => __game.feel.drive({ to: pl }), pl); await asIs(p);
  ok(await waitFor(p, () => !!__game.feel.driving(), 30000), `auto ${name}: the car comes round`); const stop = await p.evaluate(() => __game.feel.driving()?.dest?.spot || null); await p.waitForTimeout(2500); await shot(p, `${tag}-a`);
  let mid = false; const done = await waitFor(p, () => { const Cr = __game.feel.driving(); if (Cr && !window.__mid && Cr.route && Cr.route.s > Cr.route.len * .5) { window.__mid = 1; } return !Cr; }, 170000);
  const T = await trkGet(p), s1 = await stats(p), secs = Math.round((Date.now() - t0) / 1000);
  if (!done) console.log('  (where it stood) ' + JSON.stringify(await p.evaluate(() => { const G = __game, Cr = G.feel.driving(); if (!Cr) return null; return { at: [+(Cr.x / 16).toFixed(1), +(Cr.y / 16).toFixed(1), +Cr.h.toFixed(2)], v: Math.round(Cr.v), dbg: G.feel.car.status()?.dbg, near: G.feel.car.traffic().filter(o => Math.hypot(o.x - Cr.x, o.y - Cr.y) < 90).map(o => ({ id: o.id, x: +(o.x / 16).toFixed(1), y: +(o.y / 16).toFixed(1), h: +o.h.toFixed(2), v: Math.round(o.v), why: o.why, w: +o.wait.toFixed(1) })) }; })));
  const me = await p.evaluate(([pl, stop]) => { const G = __game, m = G.me(), c = G.feel.car, d = pl.door || [pl.x, pl.y]; return { x: m.x / 16, y: m.y / 16, room: +c.room(m.x, m.y - 4).toFixed(1), ground: m.scene === 'east_end' ? G.outdoor.ground[Math.floor((m.y - 4) / 16)][Math.floor(m.x / 16)] : 'indoors', far: +Math.hypot(m.x / 16 - d[0] - .5, m.y / 16 - d[1] - 1).toFixed(1), stop: stop ? +(Math.hypot(m.x - stop[0], m.y - 4 - stop[1]) / 16).toFixed(1) : 99, scene: m.scene }; }, [pl, stop]);
  await p.waitForTimeout(900); await shot(p, `${tag}-b`);
  ok(done && s1.arrived > s0.arrived && me.stop < 3.5, `auto ${name}: there in ${secs}s (out ${me.stop} tiles from where it pulled up, ${me.far} from the door${me.far > 6 ? ': a walk on from the road' : ''})`);
  ok(T.stuck === 0 && s1.hops === s0.hops, `auto ${name}: never stuck (stuck ${T.stuck}${T.stuckAt ? ' at ' + T.stuckAt : ''}, hops ${s1.hops - s0.hops}${s1.hops > s0.hops ? ' ' + JSON.stringify(s1.hopAt) : ''}, nudges ${s1.nudges - s0.nudges}, replans ${s1.replans - s0.replans}${s1.replans > s0.replans ? ' ' + JSON.stringify(s1.replanAt) : ''})`);
  ok(T.minRoom >= -.5, `auto ${name}: on the road all the way (least room ${T.minRoom}${T.worst ? ' at ' + T.worst : ''}, ${T.n} samples)`);
  ok(me.ground !== 'road', `auto ${name}: stepped out onto the pavement, not into the road (${me.ground}, room ${me.room})`);
  ok(T.overlaps === 0, `auto ${name}: never through another car or a bicycle (${T.overlaps}${T.overlaps ? ' ' + JSON.stringify(T.ov) : ''})`);
  ok(T.peds === 0, `auto ${name}: nobody inside the car's footprint, characters or passers-by (${T.peds}${T.peds ? ' ' + JSON.stringify(T.pd) : ''})`);
  ok(T.twin === 0, `auto ${name}: you are only in the car, never left standing by the road as well (${T.twin})`);
  ok(await waitFor(p, () => !__game.feel.driving() && !__game.feel.car.ghost(), 5000), `auto ${name}: the car is gone again (back in Things)`);
  if (pl.door && me.far > 4) { const inside = await waitFor(p, door => { const G = __game, d = G.outdoor.doors.find(d => d.x === door[0] && d.y === door[1]); return !!d && G.me().scene === d.to; }, 60000, pl.door); await shot(p, `${tag}-in`); ok(inside, `auto ${name}: walked on from the car (${me.far} tiles) and in at the door`); }
  await trk(p, false);
}
// ---- a trip driven by hand: a bot on the arrow keys follows the route, then E ----
async function manualTrip(p, name, re, tag) {
  await home(p); await p.waitForTimeout(300); const pl = await plFind(p, re); if (!pl) return ok(false, `manual ${name}: no such place`);
  await p.evaluate(() => __game.feel.drive({})); await waitFor(p, () => !!__game.feel.driving(), 8000); await p.waitForTimeout(500);
  const R = await p.evaluate(pl => __game.feel.car._routeTo(pl), pl); if (!R) return ok(false, `manual ${name}: no route`);
  const s0 = await stats(p); await trk(p); const t0 = Date.now(); let keys = { ArrowUp: 0, ArrowLeft: 0, ArrowRight: 0, ArrowDown: 0 }, i = 0, done = false, shotMid = false;
  const set = async (k, on) => { if (!!keys[k] === on) return; keys[k] = on; if (on) await p.keyboard.down(k); else await p.keyboard.up(k); };
  while (Date.now() - t0 < 290000) {
    const c = await status(p); if (!c) break; const [sx, sy] = R.stop, dEnd = Math.hypot(sx - c.x, sy - c.y);
    while (i < R.pts.length - 1 && Math.hypot(R.pts[i][0] - c.x, R.pts[i][1] - c.y) < 34) i++;
    let j = i; while (j < R.pts.length - 1 && Math.hypot(R.pts[j][0] - c.x, R.pts[j][1] - c.y) < 40) j++;
    const [tx, ty] = j >= R.pts.length - 1 ? [sx, sy] : R.pts[j], want = Math.atan2(ty - c.y, tx - c.x); let diff = want - c.h; while (diff > Math.PI) diff -= Math.PI * 2; while (diff < -Math.PI) diff += Math.PI * 2;
    if (dEnd < 26) { await set('ArrowUp', false); await set('ArrowLeft', false); await set('ArrowRight', false); await set('ArrowDown', c.v > 4); if (Math.abs(c.v) < 6) { await set('ArrowDown', false); await p.keyboard.press('KeyE'); done = true; break; } }
    else { await set('ArrowUp', !(Math.abs(diff) > 1.2 && c.v > 30) && !(dEnd < 90 && c.v > 40)); await set('ArrowDown', dEnd < 90 && c.v > 45); await set('ArrowLeft', diff < -.12); await set('ArrowRight', diff > .12); }
    if (!shotMid && i > R.pts.length * .45) { shotMid = true; await shot(p, `${tag}-mid`); }
    await W8(90);
  }
  if (!done) console.log('  (where it stood) ' + JSON.stringify(await p.evaluate(() => { const G = __game, Cr = G.feel.driving(); if (!Cr) return null; return { at: [+(Cr.x / 16).toFixed(1), +(Cr.y / 16).toFixed(1), +Cr.h.toFixed(2)], v: Math.round(Cr.v), dbg: G.feel.car.status()?.dbg, held: G.feel.car.stats().held, near: G.feel.car.traffic().filter(o => Math.hypot(o.x - Cr.x, o.y - Cr.y) < 90).map(o => ({ id: o.id, x: +(o.x / 16).toFixed(1), y: +(o.y / 16).toFixed(1), h: +o.h.toFixed(2), v: Math.round(o.v), why: o.why })) }; })));
  for (const k of Object.keys(keys)) await set(k, false);
  if (!done) { await p.waitForTimeout(1500); await p.keyboard.press('KeyE'); } /* (out of time: E all the same, so where she steps out is checked too) */
  await waitFor(p, () => !__game.feel.driving(), 8000);
  const T = await trkGet(p), s1 = await stats(p), secs = Math.round((Date.now() - t0) / 1000), out = await p.evaluate(() => { const G = __game, m = G.me(); return { room: +G.feel.car.room(m.x, m.y - 4).toFixed(1), walk: !G.outdoor.solid[Math.floor((m.y - 4) / 16)][Math.floor(m.x / 16)] }; });
  await p.waitForTimeout(600); await shot(p, `${tag}-out`);
  ok(done, `manual ${name}: driven there on the arrow keys in ${secs}s`);
  ok(T.stuck === 0, `manual ${name}: never stuck (stuck ${T.stuck}${T.stuckAt ? ' at ' + T.stuckAt : ''}, nudges ${s1.nudges - s0.nudges}, hops ${s1.hops - s0.hops})`);
  ok(T.minRoom >= -.5, `manual ${name}: on the road all the way (least room ${T.minRoom}${T.worst ? ' at ' + T.worst : ''})`);
  ok(out.room < 0 && out.walk, `manual ${name}: E: out onto the pavement (room ${out.room})`);
  await trk(p, false);
}

const p = await open();
// ================================================================== the road itself: every bridge a road crosses
if (want('bridges')) {
  const BR = await p.evaluate(() => { const G = __game, c = G.feel.car, F = c.field(), sc = G.outdoor, seen = new Set(), out = [];
    for (let y = 0; y < sc.h; y++) for (let x = 0; x < sc.w; x++) { if (sc.ground[y][x] !== 'bridge' || seen.has(x + ',' + y)) continue; const q = [[x, y]], cl = []; seen.add(x + ',' + y);
      while (q.length) { const [a, b2] = q.pop(); cl.push([a, b2]); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) { const k = (a + dx) + ',' + (b2 + dy); if (!seen.has(k) && sc.ground[b2 + dy]?.[a + dx] === 'bridge') { seen.add(k); q.push([a + dx, b2 + dy]); } } }
      const road = cl.filter(([a, b2]) => !F.grid.solid[b2][a]);
      // each road through it (a bridge can carry two that meet there): the lane at that road's roomiest tile on the boards
      const by = {}; for (const [a, b2] of road) { const x = F.tileAt[(b2 * F.TW + a) * 2], y = F.tileAt[(b2 * F.TW + a) * 2 + 1], ln = c.lane(x, y, 0), r = F.tileRoom[b2 * F.TW + a]; if (!ln || ln.d > 8) continue; if (!by[ln.line] || r > by[ln.line].r) by[ln.line] = { r, a, b2, ln }; }
      if (!road.length) out.push({ at: [Math.round(cl.reduce((s, v) => s + v[0], 0) / cl.length), Math.round(cl.reduce((s, v) => s + v[1], 0) / cl.length)], tiles: cl.length, road: 0, lane: null });
      // follow the road from the boards both ways (110 units, along its own curve): where a car starts and ends a crossing; a
      // road that ends on the boards (a drive meeting the road there) is no crossing of its own
      for (const { a, b2, ln } of Object.values(by)) { const ends = [], h0 = Math.atan2(ln.uy, ln.ux); let spur = false;
        for (const dir of [1, -1]) { const L2 = c.lane(ln.px, ln.py, h0 + (dir < 0 ? Math.PI : 0)); let e = null; for (let d = 0; d <= 110; d += 4) { const [x, y, ux, uy] = c.laneAhead(L2, d); if (c.room(x, y) < 4) { if (d < 48) spur = true; break; } e = { x, y, ux, uy, d }; } ends.push(e); } // (on to a junction is far enough)
        // and it really crosses the stream here: water off both sides of the road within a few tiles of the boards
        let wl = false, wr = false; for (let d = -112; d <= 112; d += 4) { const x = ln.px + ln.ux * d, y = ln.py + ln.uy * d; for (let k = 18; k <= 70; k += 4) for (const sd2 of [-1, 1]) { const gx = Math.floor((x - ln.uy * k * sd2) / 16), gy = Math.floor((y + ln.ux * k * sd2) / 16); if (sc.ground[gy]?.[gx] === 'stream') { if (sd2 < 0) wl = true; else wr = true; } } }
        out.push({ at: [a, b2], tiles: cl.length, road: road.length, spur: spur || !(wl && wr), hw: ln.hw, ends, lane: { x: ln.px, y: ln.py, ux: ln.ux, uy: ln.uy, hw: ln.hw } }); } }
    return out; });
  const roadBridges = BR.filter(x => x.road && x.lane && !x.spur); console.log('bridges', JSON.stringify(BR.map(x => ({ at: x.at, tiles: x.tiles, road: x.road }))));
  ok(roadBridges.length >= 3, `${roadBridges.length} road crossings of the stream on bridges (${BR.filter(x => !x.road).length} more bridges are footbridges and the drawbridge on the quay, which no road reaches)`);
  for (const B of roadBridges) {
    // the road is wide enough the whole way across: each lane's line sampled every 2 units, 7 tiles either side
    const wide = await p.evaluate(B => { const c = __game.feel.car, L = B.lane; let least = 99, at = null; // along the road's own curve, both ways, both lanes
      for (const dir of [1, -1]) { const ln = c.lane(L.x, L.y, Math.atan2(L.uy * dir, L.ux * dir)); const far = Math.min(64, B.ends[dir > 0 ? 0 : 1]?.d ?? 64); for (let d = 0; d <= far; d += 2) { const [x, y, ux, uy] = c.laneAhead(ln, d); for (const side of [-1, 1]) { const off = (ln.hw >= 13 ? ln.hw * .53 : 0) * side, r = c.room(x - uy * off, y + ux * off); if (r < least) { least = r; at = [Math.round((x - uy * off) / 16), Math.round((y + ux * off) / 16)]; } } } }
      return { least: +least.toFixed(1), at }; }, B);
    ok(wide.least >= 6, `bridge at ${B.at}: both lanes clear across it and its joins, 4 tiles either side (least room in the middle of a lane ${wide.least} units at ${wide.at}; ~8 is a full lane)`);
    for (const how of ['auto', 'keys']) for (const dir of [1, -1]) {
      const [A, Z] = dir > 0 ? [B.ends[1], B.ends[0]] : [B.ends[0], B.ends[1]]; // from one end (heading in) to the other
      await p.evaluate(A => { const G = __game, m = G.me(); G.feel.driving() && G.feel.getOut(); G.place(m, 'east_end', Math.floor(A.x / 16), Math.floor(A.y / 16)); }, A);
      await p.waitForTimeout(300); await p.evaluate(() => __game.feel.drive({})); await waitFor(p, () => !!__game.feel.driving(), 8000);
      await waitFor(p, A => !__game.feel.car.traffic().some(o => Math.hypot(o.x - A.x, o.y - A.y) < 50), 15000, A); // (the start clear of traffic: never set down on top of a car)
      await p.evaluate(([A, hw]) => { const Cr = __game.feel.driving(), off = hw >= 13 ? hw * .53 : 0, ux = -A.ux, uy = -A.uy; Cr.x = A.x - uy * off; Cr.y = A.y + ux * off; Cr.h = Math.atan2(uy, ux); Cr.v = 0; Cr.alpha = 1; }, [A, B.hw]);
      await trk(p); const t0 = Date.now();
      if (how === 'auto') await p.evaluate(([Z, hw]) => { const off = hw >= 13 ? hw * .53 : 0, x = Z.x - Z.uy * off, y = Z.y + Z.ux * off; __game.feel.car.cruiseTo({ name: 'there', pt: [x, y], x: x / 16, y: y / 16 }); }, [Z, B.hw]);
      else await p.keyboard.down('ArrowUp');
      let shotOn = false;
      let lastR = null; const crossed = await (async () => { while (Date.now() - t0 < 45000) { /* (45s: behind a bicycle on a lane, at its pace) */ const r = await p.evaluate(([B, Z]) => { const Cr = __game.feel.driving(); if (!Cr) return { gone: 1 }; return { mid: Math.hypot(Cr.x - B.lane.x, Cr.y - B.lane.y), end: Math.hypot(Cr.x - Z.x, Cr.y - Z.y), past: (Cr.x - Z.x) * Z.ux + (Cr.y - Z.y) * Z.uy, at: [Math.round(Cr.x / 16), Math.round(Cr.y / 16)], v: Math.round(Cr.v), dbg: __game.feel.car.status()?.dbg }; }, [B, Z]); lastR = r;
        if (r.gone) return false; if (!shotOn && r.mid < 30) { shotOn = true; await shot(p, `bridge-${B.at.join('-')}-${how}-${dir > 0 ? 'a' : 'b'}`); } if (r.end < 34 || r.past > 0) return true; await W8(150); } return false; })();
      if (how === 'keys') await p.keyboard.up('ArrowUp');
      const T = await trkGet(p); ok(crossed && T.stuck === 0 && T.minRoom >= -.5, `bridge at ${B.at}: ${how === 'auto' ? 'self-driven' : 'held ↑ (lane assist)'} ${dir > 0 ? 'one way' : 'the other'}: across in ${((Date.now() - t0) / 1000).toFixed(1)}s, least room ${T.minRoom}${crossed ? '' : ' last ' + JSON.stringify(lastR)}${T.stuck ? `, stuck ${T.stuck} at ${JSON.stringify(T.stuckAt)}` : ''}`);
      await trk(p, false); await p.evaluate(() => __game.feel.getOut()); await waitFor(p, () => !__game.feel.driving(), 6000);
    }
  }
}
// ================================================================== trips from the Hart beach house
const TRIPS = [['Saint', /^saint$/], ['Ondine', /ondine|dune club/], ['the Dune Club', /dune club/], ['Main Street', /main street/], ['the marina', /marina/], ['the cabin at Cedar Pond', /cabin at cedar/]].filter(([n]) => !process.env.TRIP || new RegExp(process.env.TRIP, 'i').test(n));
if (want('auto')) for (const [n, re] of TRIPS) await autoTrip(p, n, re, 'auto-' + n.replace(/\W+/g, '').toLowerCase());
if (want('manual')) for (const [n, re] of TRIPS) await manualTrip(p, n, re, 'keys-' + n.replace(/\W+/g, '').toLowerCase());

// ================================================================== rain, night
if (want('weather')) {
  await p.evaluate(() => { const G = __game; G.jumpTo(14); G.setWeather('rain', .9); G.state.weather = 'rain'; });
  await home(p); await p.waitForTimeout(2500);
  const pl = await plFind(p, /main street/); await p.evaluate(pl => __game.feel.drive({ to: pl }), pl); await asIs(p); await waitFor(p, () => !!__game.feel.driving(), 15000); await p.waitForTimeout(6000);
  const r = await p.evaluate(() => { const Cr = __game.feel.driving(); return Cr && { top: +Cr.top.toFixed(2), wipers: !!Cr.wipers, rain: __game.state.weather }; }); await shot(p, 'rain');
  ok(r && (r.rain !== 'rain' || (r.top > .8 && r.wipers)), `rain: the top up and the wipers going (${JSON.stringify(r)})`);
  await p.evaluate(() => __game.feel.arrive()); await waitFor(p, () => !__game.feel.driving(), 10000);
  await p.evaluate(() => { const G = __game; G.jumpTo(22.5); }); await home(p); await p.waitForTimeout(500);
  await p.evaluate(pl => __game.feel.drive({ to: pl }), pl); await asIs(p); await waitFor(p, () => !!__game.feel.driving(), 15000); await p.waitForTimeout(7000);
  const n = await p.evaluate(() => { const Cr = __game.feel.driving(); return Cr && { night: !!Cr.night, lamps: !!Cr._lamps }; }); await shot(p, 'night');
  ok(n && n.night && n.lamps, `night: headlights on (${JSON.stringify(n)})`);
  const t0 = Date.now(); await p.evaluate(() => __game.feel.arrive()); const arr = await waitFor(p, () => !__game.feel.driving(), 10000);
  ok(arr, `Arrive (the quick skip) ends the drive at the place in ${((Date.now() - t0) / 1000).toFixed(1)}s`); await p.waitForTimeout(800); await shot(p, 'night-arrived');
  await p.evaluate(() => { const G = __game; G.jumpTo(11); G.setWeather('clear', 0); G.state.weather = 'clear'; });
}

// ================================================================== the car in Things; out with E; from indoors; old saves; nobody's car on the map
if (want('things')) {
  await home(p); await p.waitForTimeout(300);
  await p.keyboard.press('KeyI'); await p.waitForTimeout(700); await shot(p, 'things');
  const has = await p.evaluate(() => !!document.querySelector('[data-car="drive"]')); ok(has, 'Things lists your car, with Go for a drive and Drive to…');
  if (has) { await p.click('[data-car="drive"]'); }
  const came = await waitFor(p, () => !!__game.feel.driving(), 15000); ok(came, 'Go for a drive: the car comes round to the kerb'); await p.waitForTimeout(800); await shot(p, 'things-car');
  await p.keyboard.down('ArrowUp'); await p.waitForTimeout(3500); await p.keyboard.up('ArrowUp'); await p.waitForTimeout(300);
  const moved = await status(p); await p.keyboard.press('KeyE'); const outE = await waitFor(p, () => !__game.feel.driving(), 6000);
  const pos = await p.evaluate(() => { const G = __game, m = G.me(); return { room: +G.feel.car.room(m.x, m.y - 4).toFixed(1), walk: !G.outdoor.solid[Math.floor((m.y - 4) / 16)][Math.floor(m.x / 16)] }; });
  ok(outE && pos.room < 0 && pos.walk, `E gets out (after ${moved?.v | 0} u/s down the road), onto the pavement (room ${pos.room})`);
  await p.waitForTimeout(2500); ok(await carGone(p), 'the car drives off and is gone (back in Things)'); await shot(p, 'things-out');
  // indoors: walked out of the door first, then the car
  await p.evaluate(() => { const G = __game, m = G.me(), sc = G.scene(m.def.home.scene); G.place(m, sc.id, Math.floor(sc.w / 2), Math.floor(sc.h / 2)); G.unstick?.(m, true); }); await p.waitForTimeout(800);
  const pl = await plFind(p, /^saint$/); await p.evaluate(pl => __game.feel.drive({ to: pl }), pl); await asIs(p);
  const inCar = await waitFor(p, () => !!__game.feel.driving() && __game.me().scene === 'east_end', 15000); await p.waitForTimeout(1500); await shot(p, 'indoors-out');
  ok(inCar, 'Drive from indoors: out of the door, and the car is at the kerb'); await p.evaluate(() => __game.feel.arrive()); await waitFor(p, () => !__game.feel.driving() && !__game.feel.car.ghost(), 15000);
  // an old save: a parked car left on the map goes
  await p.evaluate(() => { const G = __game, m = G.me(); (G.state.feel ||= {}).cars = { [m.id]: { x: m.x, y: m.y + 40, h: 0 }, grant: { x: 100, y: 100, h: 0 } }; G.feel.init(); });
  ok(await p.evaluate(() => !__game.state.feel.cars), 'an old save with parked cars: they are gone (the car is in Things)');
  const parked = await p.evaluate(() => { const G = __game, L = G.view.items ? G.view.items(G.outdoor, [], { player: G.me() }, performance.now()) : []; return L.filter(o => o.feel).length; });
  ok(parked === 0, `no player car drawn anywhere on the map while not driving (${parked})`);
}

// ================================================================== who drives: no car, a few drinks, a friend
if (want('who')) {
  await home(p);
  const luke = await p.evaluate(() => { const G = __game, L = G.people.luke; if (!L) return null; return { ride: G.ride(L) }; });
  if (luke) { await p.evaluate(() => { const G = __game; G.switchTo('luke'); }); await p.waitForTimeout(1500);
    const r = await p.evaluate(async () => { const G = __game, m = G.me(); const pl = G.mapPlaces().find(p => /saint/i.test(p.name)); return { id: m.id, ride: G.ride(m), drove: G.feel.drive({ to: pl }), car: !!G.feel.driving(), thing: !!G.feel.carThing(m) }; });
    ok(r.id !== 'luke' || (!r.drove && !r.car && !r.thing), `someone without a car (${r.id}, ${r.ride}): no car in Things, no driving (${JSON.stringify(r)})`);
    await p.evaluate(() => { const G = __game; G.switchTo('alix'); }); await p.waitForTimeout(1500); }
  await home(p); await p.evaluate(() => { __game.setDrunk(65); }); await p.waitForTimeout(300);
  const pl = await plFind(p, /^saint$/); await p.evaluate(pl => __game.feel.drive({ to: pl }), pl); await p.waitForTimeout(600); await shot(p, 'drunk');
  const dk = await p.evaluate(() => ({ car: !!__game.feel.driving(), dlg: document.querySelector('.dlg:not(.off)')?.innerText || document.querySelector('.layer')?.innerText || '' }));
  ok(!dk.car && /taxi/i.test(dk.dlg), `after a few drinks: no driving; a taxi offered, no lecture ("${dk.dlg.replace(/\s+/g, ' ').slice(0, 120)}")`);
  await p.evaluate(() => __game.ui.close()); const m0 = await p.evaluate(() => __game.me().money);
  await p.evaluate(pl => { const G = __game; G.travelTo(pl, false, G.tripsTo(pl).find(t => t.mode === 'car')); }, pl); await p.waitForTimeout(2500);
  const m1 = await p.evaluate(() => __game.me().money); ok(m1 < m0, `"By car, skip ahead" after a few drinks goes by taxi (${m0} → ${m1})`);
  await p.evaluate(() => { __game.setDrunk(0); __game.me().drunk = 0; });
}

// ================================================================== people step aside; reverse; a wedge against the verge
if (want('handling')) {
  await home(p); await p.evaluate(() => __game.feel.drive({})); await waitFor(p, () => !!__game.feel.driving(), 8000);
  // on Dune Road, heading west, someone standing in the lane ahead
  const setup = await p.evaluate(() => { const G = __game, Cr = G.feel.driving(), c = G.feel.car, k = c.kerbNear(60 * 16, 90 * 16, 160, 10), ln = c.lane(k[0], k[1], Math.PI); Cr.x = ln.px + ln.uy * 8.5 * -1; Cr.y = ln.py - ln.ux * 8.5 * -1;
    Cr.x = ln.px - ln.uy * 8.5; Cr.y = ln.py + ln.ux * 8.5; Cr.h = Math.atan2(ln.uy, ln.ux); Cr.v = 0; const who = Object.values(G.people).find(p => !p.playing && p.scene === 'east_end' && !p.aboard) || Object.values(G.people).find(p => !p.playing && !p.aboard);
    who.scene = 'east_end'; who.x = Cr.x + Math.cos(Cr.h) * 90; who.y = Cr.y + Math.sin(Cr.h) * 90 + 3; who.path = null; who.hold = false; who.pose = 'stand'; who.sitting = false; window.__who = who.id; return { who: who.id, y0: who.y }; });
  await trk(p); await p.keyboard.down('ArrowUp'); await p.waitForTimeout(2600); await shot(p, 'stepaside'); await p.waitForTimeout(2400); await p.keyboard.up('ArrowUp');
  const sa = await p.evaluate(() => { const G = __game, Cr = G.feel.driving(), w = G.people[window.__who]; return { moved: Math.round(Math.hypot(w.x - (Cr.x), 0)), lat: Math.round(Math.abs((w.x - Cr.x) * -Math.sin(Cr.h) + (w.y - 3 - Cr.y) * Math.cos(Cr.h))), carPast: ((w.x - Cr.x) * Math.cos(Cr.h) + (w.y - Cr.y) * Math.sin(Cr.h)) < 0 }; });
  const T = await trkGet(p); ok(sa.carPast && sa.lat > 9, `someone in the road steps aside and the car goes by (${JSON.stringify(sa)}, stuck ${T.stuck})`);
  // reverse: ↓ from a stop really backs up
  await p.waitForTimeout(500); const r0 = await status(p); await p.keyboard.down('ArrowDown'); await p.waitForTimeout(2200); const r1 = await status(p); await p.keyboard.up('ArrowDown');
  ok(r1.v < -5 && Math.hypot(r1.x - r0.x, r1.y - r0.y) > 15, `↓ brakes, then reverses (v ${r1.v}, ${Math.round(Math.hypot(r1.x - r0.x, r1.y - r0.y))} units back)`);
  // nose into the verge and keep pressing: it slides along and away, never a dead stop
  await p.evaluate(() => { const Cr = __game.feel.driving(); Cr.h += 1.25; Cr.v = 0; }); await trk(p);
  const w0 = await status(p); await p.keyboard.down('ArrowUp'); await p.waitForTimeout(5000); await p.keyboard.up('ArrowUp'); const w1 = await status(p), T2 = await trkGet(p);
  ok(Math.hypot(w1.x - w0.x, w1.y - w0.y) > 40 && T2.minRoom >= -.5, `↑ into the verge: slides along it and carries on (${Math.round(Math.hypot(w1.x - w0.x, w1.y - w0.y))} units, least room ${T2.minRoom})`); await shot(p, 'verge');
  // steering is sharper slow than fast
  await p.evaluate(() => __game.feel.getOut()); await waitFor(p, () => !__game.feel.driving(), 6000); await trk(p, false);
}

// ================================================================== traffic: the bridge watched for a couple of game hours
if (want('traffic')) {
  await p.evaluate(() => { const G = __game; G.feel.driving() && G.feel.getOut(); G.jumpTo(10); G.place(G.me(), 'east_end', 100, 64); G.ui.close(); });
  await p.waitForTimeout(1500); await shot(p, 'traffic-bridge');
  const res = await p.evaluate(async () => { const G = __game, c = G.feel.car, stillT = {}, worst = {}; let overlaps = 0, pairs = new Set(), n = 0; const t0 = G.state.time, r0 = performance.now();
    await new Promise(res => { const iv = setInterval(() => { n++; const V = c.traffic();
      for (const o of V) { const k = o.id; if (o.v < 1) stillT[k] = (stillT[k] || 0) + .25; else stillT[k] = 0; worst[k] = Math.max(worst[k] || 0, stillT[k]); }
      for (let i = 0; i < V.length; i++) for (let j = i + 1; j < V.length; j++) { const a = V[i], b2 = V[j]; if (Math.hypot(a.x - b2.x, a.y - b2.y) > 60 || a.fade < .5 || b2.fade < .5 || a.x < 48 || a.y < 48 || a.x > G.outdoor.w * 16 - 48 || a.y > G.outdoor.h * 16 - 48) continue; /* (lanes wrap round off the map edges, out of sight) */ if (boxHit(a.x, a.y, a.h, a.len, a.wid, b2.x, b2.y, b2.h, b2.len, b2.wid, 0)) { overlaps++; pairs.add(`${a.id}${a.bike ? 'b' : ''}/${b2.id}${b2.bike ? 'b' : ''}@${Math.round(a.x / 16)},${Math.round(a.y / 16)}`); } }
      if (G.state.time - t0 > 130 || performance.now() - r0 > 170000) { clearInterval(iv); res(); } }, 250); });
    const W = Object.entries(worst).sort((a, b) => b[1] - a[1]); return { mins: Math.round(G.state.time - t0), n, overlaps, pairs: [...pairs].slice(0, 8), longest: W.slice(0, 3), count: c.traffic().length }; });
  await shot(p, 'traffic-after');
  ok(res.longest.every(([, s]) => s < 20), `traffic: over ${res.mins} game minutes nothing stood still 20s or more (longest ${JSON.stringify(res.longest)}; ${res.count} vehicles)`);
  ok(res.overlaps === 0, `traffic: no two vehicles overlap (those fading in or out at a lane's end aside) (${res.overlaps} samples ${JSON.stringify(res.pairs)})`);
}
await p.close();

// ================================================================== a phone: the thumb stick, a tap on the road
if (want('phone')) {
  const q = await open({ width: 390, height: 844 }, true), cdp = await q.context().newCDPSession(q);
  const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], i) => ({ x, y, id: i })) });
  await home(q); await q.waitForTimeout(400); await q.evaluate(() => __game.feel.drive({})); await waitFor(q, () => !!__game.feel.driving(), 8000); await q.waitForTimeout(1500); await shot(q, 'phone-car');
  const bar = await q.evaluate(() => { const r = document.querySelector('.feel-drive')?.getBoundingClientRect(); return r && { w: Math.round(r.width), h: Math.round(r.height), off: document.querySelector('.feel-drive').classList.contains('off') }; });
  ok(bar && !bar.off && bar.w <= 390 && bar.h >= 40, `phone: the bar (Get out, Car…) fits and is thumb-sized (${JSON.stringify(bar)})`);
  // the stick: point down the road (the way the car faces) and it drives, round the bend with the road
  await trk(q); const s0 = await status(q); const [vx, vy] = [Math.cos(s0.h), Math.sin(s0.h)];
  await touch('touchStart', [[195, 600]]); for (let i = 1; i <= 8; i++) { await touch('touchMove', [[195 + vx * 9 * i, 600 + vy * 9 * i]]); await W8(25); }
  await q.waitForTimeout(4500); await shot(q, 'phone-stick'); await touch('touchEnd', []); await q.waitForTimeout(500);
  const s1 = await status(q), T = await trkGet(q); ok(Math.hypot(s1.x - s0.x, s1.y - s0.y) > 60 && T.minRoom >= -.5, `phone: the thumb stick drives it (${Math.round(Math.hypot(s1.x - s0.x, s1.y - s0.y))} units, least room ${T.minRoom})`);
  // tap the road ahead: it drives itself there
  const tgt = await q.evaluate(() => { const G = __game, Cr = G.feel.driving(), c = G.feel.car, k = c.kerbNear(Cr.x + Math.cos(Cr.h) * 150, Cr.y + Math.sin(Cr.h) * 150, 200, 8); const cv = document.querySelector('canvas'), r = cv.getBoundingClientRect(), v = G.view, z = v.zoom || 1, cam = v.cam; return k && cam ? { k, sx: r.left + (k[0] - cam.x) * z * r.width / v.VW, sy: r.top + (k[1] - cam.y) * z * r.height / v.VH } : { k }; });
  if (tgt.sx != null && tgt.sx > 0 && tgt.sx < 390 && tgt.sy > 0 && tgt.sy < 844) await q.touchscreen.tap(tgt.sx, tgt.sy); else await q.evaluate(k => __game.feel.car.tap ? __game.feel.car.tap({ x: k[0], y: k[1] }) : 0, tgt.k);
  await q.waitForTimeout(400); const md = await status(q); await q.waitForTimeout(5000); const s2 = await status(q); await shot(q, 'phone-tap');
  ok(md?.mode === 'cruise' || (s2 && Math.hypot(s2.x - tgt.k[0], s2.y - tgt.k[1]) < 40), `phone: a tap on the road ahead drives it there (${md?.mode}, ${s2 ? Math.round(Math.hypot(s2.x - tgt.k[0], s2.y - tgt.k[1])) : '?'} units off)`);
  await q.evaluate(() => document.querySelector('.feel-drive [data-d="out"]')?.click()); const gone = await waitFor(q, () => !__game.feel.driving(), 6000); await q.waitForTimeout(800); await shot(q, 'phone-out');
  ok(gone, 'phone: Get out on the bar');
  // the whole trip on a phone: Drive there, then Arrive
  const pl = await plFind(q, /^saint$/); await q.evaluate(pl => __game.feel.drive({ to: pl }), pl); await asIs(q); await waitFor(q, () => !!__game.feel.driving(), 8000); await q.waitForTimeout(3000); await shot(q, 'phone-cruise');
  await q.evaluate(() => document.querySelector('.feel-drive [data-d="arrive"]')?.click()); const got = await waitFor(q, () => !__game.feel.driving(), 12000); await q.waitForTimeout(1200); await shot(q, 'phone-arrived');
  ok(got, 'phone: Arrive ⏩ on the bar skips to the door');
  await q.close();
}
console.log(`${passes} PASS, ${fails} FAIL`);
console.log(errs.length ? 'ERRORS ' + [...new Set(errs)].join('\n') : 'no errors'); await b.close();
