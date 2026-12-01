// DRIVE: the car (G.feel's convertible), world-agnostic. Words and speeds are world.feel.drive (data/feel.js); the roads
// are read off the ground (the map's own road and gravel curves, so a diagonal lane is as smooth as it is drawn).
//
// The car lives in your inventory (Things), like a car in The Sims: there is no car parked anywhere on the map. Only people
// who own one have one (G.ride(p) === 'car'); everyone else walks, cycles, takes a taxi or is driven by a friend.
//   - Going somewhere: choose a place (the map, the travel sheet, Things → Drive to…). Indoors you're walked out of the
//     door first. The car comes round to the kerb beside you (from the road nearest you: if that is a walk away you walk to
//     it), you and whoever is with you get in, and it drives itself along the roads; any key, the stick or a tap and you
//     have the wheel. At the place it pulls up at the kerb nearest the door, everyone steps out onto the pavement (never
//     into the road), and the car drives off and fades: back in your inventory. "Arrive" skips the rest of the drive.
//   - Go for a drive (Things): the car comes round and you drive where you like (the radio, the coast road, off the map's
//     edge to Montauk). E gets out wherever you are: the car stops, everyone steps onto the pavement, the car goes.
//   - Drunk: no lecture, just the sensible ways: a taxi, or a sober friend at the wheel (yours or their car).
// Controls. Keys: ↑/W go, ↓/S brake and then reverse, ←/→ steer (sharper slow, gentler fast); hold ↑ alone and the car
// keeps to its lane round the bends (lane assist). The thumb stick (phones): point where to go, the car turns that way
// along the road; pull back to reverse. Tap or click the road: the car drives itself there. E: out.
// Never stuck: the road is a smooth mask (sub-tile cells) with a signed distance to its edge; the car slides along an edge
// (the part of the move into the verge is taken away and the nose eases round), the verge softly turns it back, a car
// wedged nose-in for a moment is nudged toward open road, and a self-driving car that stops making progress re-plans,
// then hops on along its route. Traffic (render/ambient.js) yields to you and you brake for it; people step aside.
import { TS, clamp, strHash, pick, fill, dist } from '../core/util.js';
import { GROUND } from '../render/ground.js';
import { PROPS } from '../render/props.js';
import { inPoly } from '../world/shapes.js';
import { findPath } from '../world/path.js';
import { WX } from '../render/weather.js';
import { drawCar, CAR_LEN, CAR_WID } from '../render/vehicles.js';

const touch = () => typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
const wrap = a => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };
const C = v => Math.floor(v / TS), CELL = 4, HARD = 2, SOFT = 7;

// two oriented boxes (centre, heading, length, width) overlap (separating axes)
function boxHit(ax, ay, ah, al, aw, bx, by, bh, bl, bw) { const dx = bx - ax, dy = by - ay;
  for (const a of [ah, ah + Math.PI / 2, bh, bh + Math.PI / 2]) { const c = Math.cos(a), s = Math.sin(a), pa = Math.abs(al / 2 * Math.cos(ah - a)) + Math.abs(aw / 2 * Math.sin(ah - a)), pb = Math.abs(bl / 2 * Math.cos(bh - a)) + Math.abs(bw / 2 * Math.sin(bh - a)); if (Math.abs(dx * c + dy * s) > pa + pb) return false; }
  return true; }

export function makeDrive(G, D, F) {
  const { DR, say, once, wx, hp, dark, S, out, me, now, ui, clock, st, companions, bust } = F;
  const SP = { road: 92, town: 60, gravel: 34, bridge: 46, reverse: 24, ...(DR.speed || {}) }, SAY = DR.say || {};
  let CAR = null, GHOST = null, pend = null, pickDrive = null, RF = null, exits = null;
  const stats = { nudges: 0, hops: 0, replans: 0, snaps: 0, offroad: 0, drives: 0, arrived: 0 };

  // ================================================================== the road, read off the ground
  // RF = { W, H (cells), m (mask), sd (signed distance to the edge, units: + on the road), tiles (an A* grid), segs (the
  // road curves, for lanes), lines, idx (tile → segs) }
  function field() { if (RF) return RF; const sc = out(), TW = sc.w, TH = sc.h, W = TW * TS / CELL, H = TH * TS / CELL, N = W * H, m = new Uint8Array(N);
    const DRV = new Set(DR.ground || ['road', 'gravel']), BR = DR.bridge || 'bridge', shapes = (sc.vec?.shapes || []).filter(s => DRV.has(s.type));
    const stamp = (ax, ay, bx, by, r) => { const x0 = Math.max(0, Math.floor((Math.min(ax, bx) - r) / CELL)), x1 = Math.min(W - 1, Math.ceil((Math.max(ax, bx) + r) / CELL)), y0 = Math.max(0, Math.floor((Math.min(ay, by) - r) / CELL)), y1 = Math.min(H - 1, Math.ceil((Math.max(ay, by) + r) / CELL));
      const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy || 1e-9, r2 = r * r;
      for (let j = y0; j <= y1; j++) { const py = (j + .5) * CELL; for (let i = x0; i <= x1; i++) { const px = (i + .5) * CELL; let t = ((px - ax) * dx + (py - ay) * dy) / L2; t = t < 0 ? 0 : t > 1 ? 1 : t; const ex = ax + dx * t - px, ey = ay + dy * t - py; if (ex * ex + ey * ey <= r2) m[j * W + i] = 1; } } };
    const segs = [], lines = [];
    for (const s of shapes) { const p = s.pts, n = p.length / 2;
      if (s.kind === 'line') { const r = Math.max(7, s.hw + .5), i0 = segs.length / 7; for (let k = 0; k < n - 1; k++) stamp(p[k * 2], p[k * 2 + 1], p[k * 2 + 2], p[k * 2 + 3], r);
        for (let k = 0; k < n - 1; k += 2) { const e = Math.min(n - 1, k + 2); segs.push(p[k * 2], p[k * 2 + 1], p[e * 2], p[e * 2 + 1], s.hw, lines.length, k); }
        lines.push({ i0, i1: segs.length / 7 - 1, hw: s.hw, type: s.type }); }
      else { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (let k = 0; k < n; k++) { x0 = Math.min(x0, p[k * 2]); x1 = Math.max(x1, p[k * 2]); y0 = Math.min(y0, p[k * 2 + 1]); y1 = Math.max(y1, p[k * 2 + 1]); }
        for (let j = Math.max(0, Math.floor(y0 / CELL)); j <= Math.min(H - 1, Math.ceil(y1 / CELL)); j++) for (let i = Math.max(0, Math.floor(x0 / CELL)); i <= Math.min(W - 1, Math.ceil(x1 / CELL)); i++) if (inPoly(p, (i + .5) * CELL, (j + .5) * CELL)) m[j * W + i] = 1; } }
    // the tiles themselves (a map without curves, a rect of gravel); a bridge only where a road crosses it (a footbridge stays a footbridge)
    const K = TS / CELL, fillTile = (x, y) => { for (let j = 0; j < K; j++) for (let i = 0; i < K; i++) m[(y * K + j) * W + x * K + i] = 1; };
    // DRIVE (fixes 2): only where a kind has no drawn shapes of its own (its tiles are all there is): a gravel drive drawn as a
    // curve across the tiles is the curve, not the whole of each tile it touches (the lawn in the corners of the tiles was
    // 'road', and a car leaving the Hart house cut across it to the road)
    const drawn = new Set(shapes.map(s2 => s2.type));
    for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) { const g = sc.ground[y][x]; if ((DRV.has(g) && !drawn.has(g)) || (g === BR && !sc.vec)) fillTile(x, y); }
    // never: water, a building, anything standing on the road (a tree, a lamp, a parked car: the props' own footprints)
    const bad = new Uint8Array(TW * TH);
    // (water drawn over the road, a stream, is water; the soft edge of a pond or a reed bed under a road's painted edge is road)
    for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) { const g = sc.ground[y][x], G0 = GROUND[g]; if (G0?.water && g !== BR && !(G0.soft && sc.vec)) bad[y * TW + x] = 2; }
    for (const o of sc.objects) { if (o.kind === 'building' && o.b) { const b = o.b; for (let y = b.y; y < b.y + b.d; y++) for (let x = b.x; x < b.x + b.w; x++) if (x >= 0 && y >= 0 && x < TW && y < TH && sc.solid[y][x]) bad[y * TW + x] = 1; continue; } // (where its walls really stand: a road may run under the eaves)
      if (o.kind !== 'prop' || !o.p || o.p.walk || o.t === 'run') continue; const def = PROPS[o.t]; if (!def) continue; const foot = typeof def.foot === 'function' ? def.foot(o.p) : def.foot; if (!foot) continue;
      if (def.segment) continue; // (a fence along a run is the verge's business)
      const x0 = o.p.x * TS + 1, x1 = (o.p.x + foot[0]) * TS - 1, y1 = (o.p.y + foot[1]) * TS - 1, y0 = y1 - 13; // its base, where it stands
      for (let j = Math.floor(y0 / CELL); j <= Math.floor(y1 / CELL); j++) for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) if (i >= 0 && j >= 0 && i < W && j < H) m[j * W + i] = 0; }
    // a bridge's deck is drawn over the water: under it (inside its rails and its square ends), the boards are road
    const deck = new Uint8Array(N); for (const sh of sc.vec?.shapes || []) { if (sh.type !== BR || sh.kind !== 'line') continue; const p = sh.pts, n = p.length / 2, hw = sh.hw - 1.5;
      const x0 = 0, x1 = W - 1, y0 = 0, y1 = H - 1;
      for (let k = 0; k < n - 1; k++) { const ax = p[k * 2], ay = p[k * 2 + 1], dx = p[k * 2 + 2] - ax, dy = p[k * 2 + 3] - ay, L2 = dx * dx + dy * dy || 1; // (along its own curve; square at the two ends)
        const sx0 = Math.max(x0, Math.floor((Math.min(ax, ax + dx) - hw) / CELL)), sx1 = Math.min(x1, Math.ceil((Math.max(ax, ax + dx) + hw) / CELL)), sy0 = Math.max(y0, Math.floor((Math.min(ay, ay + dy) - hw) / CELL)), sy1 = Math.min(y1, Math.ceil((Math.max(ay, ay + dy) + hw) / CELL));
        for (let j = sy0; j <= sy1; j++) for (let i = sx0; i <= sx1; i++) { const px = (i + .5) * CELL, py = (j + .5) * CELL; let t = ((px - ax) * dx + (py - ay) * dy) / L2; if ((k === 0 && t < 0) || (k === n - 2 && t > 1)) continue; t = clamp(t, 0, 1); if (Math.hypot(ax + dx * t - px, ay + dy * t - py) <= hw) deck[j * W + i] = 1; } } }
    for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) if (bad[y * TW + x]) for (let j = 0; j < K; j++) for (let i = 0; i < K; i++) { const c = (y * K + j) * W + x * K + i; if (bad[y * TW + x] === 2 && deck[c]) continue; m[c] = 0; }
    // the signed distance (chamfer 3-4, in and out), so the car knows how far it is from the edge and which way the road is
    const din = new Float32Array(N), dout = new Float32Array(N), BIG = 1e7; for (let i = 0; i < N; i++) { din[i] = m[i] ? BIG : 0; dout[i] = m[i] ? 0 : BIG; }
    for (const d of [din, dout]) { for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const k = j * W + i; let v = d[k]; if (!v) continue; if (i > 0) v = Math.min(v, d[k - 1] + 3); if (j > 0) { v = Math.min(v, d[k - W] + 3); if (i > 0) v = Math.min(v, d[k - W - 1] + 4); if (i < W - 1) v = Math.min(v, d[k - W + 1] + 4); } d[k] = v; }
      for (let j = H - 1; j >= 0; j--) for (let i = W - 1; i >= 0; i--) { const k = j * W + i; let v = d[k]; if (!v) continue; if (i < W - 1) v = Math.min(v, d[k + 1] + 3); if (j < H - 1) { v = Math.min(v, d[k + W] + 3); if (i < W - 1) v = Math.min(v, d[k + W + 1] + 4); if (i > 0) v = Math.min(v, d[k + W - 1] + 4); } d[k] = v; } }
    const sd = new Float32Array(N); for (let i = 0; i < N; i++) sd[i] = m[i] ? Math.min(din[i], 3e3) * CELL / 3 - CELL / 2 : -(Math.min(dout[i], 3e3) * CELL / 3 - CELL / 2);
    // the A* grid: a tile is road if a car could stand somewhere in it (and the route goes by that spot, the roomiest in the tile)
    const solid = [], tileRoom = new Float32Array(TW * TH), tileAt = new Float32Array(TW * TH * 2);
    for (let y = 0; y < TH; y++) { const r = []; for (let x = 0; x < TW; x++) { let best = -1e9, bi = 0, bj = 0; for (let j = 0; j < K; j++) for (let i = 0; i < K; i++) { const v = sd[(y * K + j) * W + x * K + i] - (Math.abs(i - 1.5) + Math.abs(j - 1.5)) * .01; if (v > best) { best = v; bi = i; bj = j; } }
      tileRoom[y * TW + x] = best; tileAt[(y * TW + x) * 2] = (x * K + bi + .5) * CELL; tileAt[(y * TW + x) * 2 + 1] = (y * K + bj + .5) * CELL; r.push(!(best >= 5)); } solid.push(r); }
    // lanes: which road curves pass near each tile
    const idx = new Array(TW * TH); for (let s = 0; s < segs.length / 7; s++) { const o = s * 7, hw = segs[o + 4] + 20, x0 = Math.max(0, C(Math.min(segs[o], segs[o + 2]) - hw)), x1 = Math.min(TW - 1, C(Math.max(segs[o], segs[o + 2]) + hw)), y0 = Math.max(0, C(Math.min(segs[o + 1], segs[o + 3]) - hw)), y1 = Math.min(TH - 1, C(Math.max(segs[o + 1], segs[o + 3]) + hw));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) (idx[y * TW + x] ||= []).push(s); }
    RF = { W, H, TW, TH, m, sd, segs: Float32Array.from(segs), lines, idx, tileRoom, tileAt, grid: { id: 'feel-drive', w: TW, h: TH, solid } };
    // roads that run off the edge of the map: runs of road border tiles, by side
    exits = []; const side = (x, y) => x === 0 ? 'west' : x === TW - 1 ? 'east' : y === 0 ? 'north' : 'south', seen = new Set(), border = [];
    for (let x = 0; x < TW; x++) border.push([x, 0], [x, TH - 1]); for (let y = 1; y < TH - 1; y++) border.push([0, y], [TW - 1, y]);
    for (const [x, y] of border) { if (solid[y][x] || seen.has(x + ',' + y) || sc.ground[y][x] !== 'road') continue; const run = [], q = [[x, y]]; seen.add(x + ',' + y);
      while (q.length) { const [a, b] = q.pop(); run.push([a, b]); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = a + dx, ny = b + dy; if (nx < 0 || ny < 0 || nx >= TW || ny >= TH || seen.has(nx + ',' + ny) || solid[ny][nx]) continue; if (!(nx === 0 || ny === 0 || nx === TW - 1 || ny === TH - 1) || side(nx, ny) !== side(x, y)) continue; seen.add(nx + ',' + ny); q.push([nx, ny]); } }
      const cx = run.reduce((s, r) => s + r[0], 0) / run.length, cy = run.reduce((s, r) => s + r[1], 0) / run.length; exits.push({ side: side(x, y), tiles: run, x: cx, y: cy, area: G.areaOf?.(Math.round(cx), Math.round(cy)) || '' }); }
    WX.room = room; // DRIVE (fixes 2): how far inside the drawn road a point is (render/ambient.js keeps the traffic on it)
    WX.onRoad = (x, y) => room(x, y) > 1.5; // traffic stops only for people standing in the road (render/ambient.js); DRIVE (fixes): in it, not on the kerb line (a car in its lane clears the kerb by 2)
    WX.noPass = (x, y, w = CAR_WID) => kindAt(x, y) === 'bridge' || room(x, y) < w / 2 - 1; // DRIVE (fixes): nobody overtakes on a bridge, or where the other lane is too narrow
    return RF; }
  // how far inside the road (units; negative: off it), smooth between cells
  function room(x, y) { const F = field(), fx = x / CELL - .5, fy = y / CELL - .5, i = Math.floor(fx), j = Math.floor(fy), ax = fx - i, ay = fy - j;
    const v = (a, b) => (a < 0 || b < 0 || a >= F.W || b >= F.H) ? -40 : F.sd[b * F.W + a];
    return (v(i, j) * (1 - ax) + v(i + 1, j) * ax) * (1 - ay) + (v(i, j + 1) * (1 - ax) + v(i + 1, j + 1) * ax) * ay; }
  const onRoad = (x, y) => room(x, y) >= 0;
  function grad(x, y) { const gx = room(x + 2.5, y) - room(x - 2.5, y), gy = room(x, y + 2.5) - room(x, y - 2.5), L = Math.hypot(gx, gy); return L > 1e-4 ? [gx / L, gy / L] : [0, 0]; }
  // the road curve you're on, oriented the way you're facing: { px, py (nearest point), ux, uy, hw, lat (+: right of travel), al (alignment) }
  function lane(x, y, h, keep = -1) { const F = field(), tx = C(x), ty = C(y); if (tx < 0 || ty < 0 || tx >= F.TW || ty >= F.TH) return null; const L = F.idx[ty * F.TW + tx]; if (!L) return null;
    const hx = Math.cos(h), hy = Math.sin(h), S7 = F.segs; let best = null, bs = 1e9;
    for (const i of L) { const o = i * 7, ax = S7[o], ay = S7[o + 1], dx = S7[o + 2] - ax, dy = S7[o + 3] - ay, L2 = dx * dx + dy * dy || 1, hw = S7[o + 4]; let t = ((x - ax) * dx + (y - ay) * dy) / L2; t = t < 0 ? 0 : t > 1 ? 1 : t;
      const px = ax + dx * t, py = ay + dy * t, d = Math.hypot(x - px, y - py); if (d > hw + 12) continue; const len = Math.sqrt(L2); let ux = dx / len, uy = dy / len, al = ux * hx + uy * hy, dir = 1; if (al < 0) { ux = -ux; uy = -uy; al = -al; dir = -1; }
      const sc = d + (1 - al) * 46 - (S7[o + 5] === keep ? 10 : 0); if (sc < bs) { bs = sc; best = { px, py, ux, uy, hw, al, d, i, t, dir }; } }
    if (best) { best.lat = (x - best.px) * -best.uy + (y - best.py) * best.ux; best.line = S7[best.i * 7 + 5]; } return best; }
  function laneAhead(ln, d) { const F = field(), S7 = F.segs, Li = F.lines[S7[ln.i * 7 + 5]]; let i = ln.i, x = ln.px, y = ln.py, ux = ln.ux, uy = ln.uy, left = d;
    while (left > 0) { const o = i * 7, ex = ln.dir > 0 ? S7[o + 2] : S7[o], ey = ln.dir > 0 ? S7[o + 3] : S7[o + 1], rem = Math.hypot(ex - x, ey - y);
      if (rem > 1e-3) { ux = (ex - x) / rem; uy = (ey - y) / rem; } if (rem >= left) { x += ux * left; y += uy * left; break; } left -= rem; x = ex; y = ey; i += ln.dir; if (i < Li.i0 || i > Li.i1) { x += ux * left; y += uy * left; break; } }
    return [x, y, ux, uy]; }
  const laneOff = hw => hw >= 13 ? hw * .53 : 0; // two lanes: keep right (as the traffic does); a drive or a lane: the middle
  // the nearest point a car can stand (room enough), to (x, y)
  function kerbNear(x, y, maxR = 16 * TS, minRoom = SOFT) { const F = field(), ci = Math.floor(x / CELL), cj = Math.floor(y / CELL), R = Math.ceil(maxR / CELL); let best = null, bd = 1e9;
    for (let j = Math.max(0, cj - R); j <= Math.min(F.H - 1, cj + R); j++) for (let i = Math.max(0, ci - R); i <= Math.min(F.W - 1, ci + R); i++) { if (F.sd[j * F.W + i] < minRoom) continue; const px = (i + .5) * CELL, py = (j + .5) * CELL, d = Math.hypot(px - x, py - y); if (d < bd) { bd = d; best = [px, py]; } }
    return best; }
  function snapToRoad(Cr) { if (room(Cr.x, Cr.y) >= HARD) return false; stats.snaps++; let x = Cr.x, y = Cr.y;
    for (let k = 0; k < 30 && room(x, y) < HARD + 2; k++) { const [gx, gy] = grad(x, y); if (!gx && !gy) break; x += gx * 2; y += gy * 2; }
    if (room(x, y) < HARD) { const k = kerbNear(Cr.x, Cr.y, 20 * TS, HARD + 2); if (k) [x, y] = k; } Cr.x = x; Cr.y = y; return true; }
  function kindAt(x, y) { const sc = out(), tx = C(x), ty = C(y), g = sc.ground[ty]?.[tx]; if (g === 'gravel') return 'gravel'; if (g === (DR.bridge || 'bridge')) return 'bridge';
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (sc.ground[ty + dy]?.[tx + dx] === 'path') return 'town'; return 'road'; }

  // DRIVE (fixes): the car's own lines fit the moment. A line may be tagged (data: feel.drive.say): top (true: the hood up,
  // false: the top down), and anything the inner voice reads (dark, wx, se, h: sim/voice.js); only a line that fits is said
  // (never a stale fallback); `at`, where (kindAt: 'road' out in the country, 'town', 'gravel', 'bridge'); it is dropped if the moment has passed before it gets its turn on screen (valid()).
  function line(list, vars = {}, valid) { const L = [].concat(list || []).filter(Boolean), top = CAR ? CAR.top > .5 : wx().rain > .2, v2 = { name: me()?.short || '', ...vars };
    const P0 = CAR || me(), here = P0 ? kindAt(P0.x, P0.y) : 'road', ok = L.filter(l => typeof l === 'string' || ((l.top == null || !!l.top === top) && (l.at == null || [].concat(l.at).includes(here)))); if (!ok.length) return; // (fixes 3: at: the kind of road it's said on (kindAt: road, town, gravel, bridge): no hedges on Main Street)
    const t = G.voice ? G.voice.choose(ok, v2, false, { again: 30 }) : fill(typeof ok[0] === 'string' ? pick(ok) : pick(ok).t, v2); if (t) ui.inner(t, { valid }); }
  // ================================================================== who has a car, and the ways in
  const owns = p => !!p && G.ride?.(p) === 'car';
  const drunk = p => (p?.drunk || 0) > (DR.drunkAt ?? 40);
  const carColour = p => DR.colours?.[p.id] || (DR.palette || ['#b8282e'])[strHash(p.id) % (DR.palette?.length || 1)];
  const carName = p => fill(DR.carName || 'convertible', {});
  const colourWord = p => DR.colourWords?.[carColour(p)] || '';
  function canDrive(quiet) { const w = wx(), h = hp(); const why = CAR ? 'You’re already driving.' : (w.storm > .5 || (h && h.phase === 'landfall' && clock.hour() > 11)) ? SAY.storm : null; if (why && !quiet) ui.inner(why); return !why; }
  const following = () => { const m = me(); return Object.values(G.people).filter(p => p !== m && p.follow === m.id && p.scene && !p.aboard); };
  // a sober friend who could drive you (in your car, or theirs)
  function friendDriver(cands) { const m = me(); return [...cands, ...following()].find(p => p && p !== m && !p.extra && !drunk(p) && (owns(m) || owns(p)) && p.pose !== 'sleep') || null; }
  // drive(opts): { with, to: place | 'montauk' | null, driver, date, onStart, onSunset, onEnd }
  function drive(opts = {}) {
    if (!canDrive()) return false; const m = me(), withP = [].concat(opts.with || []).filter(p => p && p !== m);
    let driver = opts.driver || null;
    if (!driver && !owns(m) && !opts.date) { driver = withP.find(owns) || following().find(owns) || null; if (!driver) { ui.toast(SAY.noCar || 'No car', ''); return false; } }
    if (!driver && drunk(m)) { askDrunk(opts, withP); return true; }
    const car = driver && owns(driver) ? driver : owns(m) ? m : (driver || m);
    const o = { ...opts, with: [...new Set([...(driver ? [driver] : []), ...withP])], driver, color: carColour(car), owner: car };
    if (m.scene !== out().id) { stepOut(() => summon(o)); return true; }
    summon(o); return true; }
  function askDrunk(opts, withP) { pend = null; const m = me(), f = friendDriver(withP), pl = opts.to && typeof opts.to === 'object' ? opts.to : null, L = DR.drunk || {};
    const ch = []; if (f) ch.push({ t: fill(L.friend || '{who} drives', { who: f.short }), f: () => drive({ ...opts, driver: f, with: withP }) });
    if (pl) { const t = taxiTrip(pl); ch.push({ t: `${L.taxi || 'Take a taxi'} · ${t.mins} min · ${G.price(t.fare)}`, f: () => G.travelTo(pl, false, t) }); }
    ch.push({ t: L.not || 'Not tonight', f: () => {} });
    ui.choose(L.title || 'The car', fill(pick([].concat(L.ask || 'You’ve had a few. The car can wait till tomorrow.')), { who: f?.short || '' }), ch); }
  function taxiTrip(pl) { const pos = G.outdoorPos(me()) || [pl.x, pl.y], d = Math.hypot(pos[0] - pl.x, pos[1] - pl.y); return { mode: 'taxi', label: 'Take a taxi', mins: Math.round(6 + d / 9), fare: Math.round(14 + d * .9) }; }
  // indoors: out of the building's door first (with whoever is with you)
  function stepOut(then) { const m = me(), sc = G.scene(m.scene), L = Object.values(sc?.home?.links || {}).map(l => l.to), d = G.outdoor.doors.find(d => d.to === m.scene) || G.outdoor.doors.find(d => L.includes(d.to)) || G.outdoor.doors.find(d => G.scene(d.to)?.home?.links && Object.values(G.scene(d.to).home.links).some(l => l.to === m.scene));
    if (!d) { ui.toast(SAY.noRoad || 'No road from here', ''); return; } const fol = following().filter(p => p.scene === m.scene);
    ui.fade(() => { st().time += 1; G.place(m, out().id, d.x, d.y + 1); fol.forEach((p, i) => { p.scene = out().id; p.x = m.x + (i % 2 ? -12 : 12); p.y = m.y + 2; p.path = null; p.route = null; p.moving = false; }); }, () => then(), 450); }
  // the car comes round to the kerb by you (walking to the road first if it's a little way off)
  function summon(o) { const m = me(), k = kerbNear(m.x, m.y - 4, 40 * TS, 10) || kerbNear(m.x, m.y - 4, 40 * TS);
    if (!k) { ui.toast(SAY.noRoad || 'No road from here', ''); return false; }
    const d = dist(k[0], k[1], m.x, m.y - 4);
    if (d <= 3.2 * TS) return appear(o, k);
    const sc = out(), dst = walkSpotBy(k[0], k[1]), path = dst && findPath(sc, C(m.x), C(m.y - 4), dst[0], dst[1]);
    if (path && path.length < 60) { m.path = path.slice(1); pend = { o, k, t0: now(), last: now(), dst, tries: 0 }; ui.toast(SAY.toRoad || 'Out to the road', '', { key: 'arrive' }); return true; }
    ui.fade(() => { st().time += Math.max(1, Math.round(d / TS / 5)); const w = dst || [C(k[0]), C(k[1])]; G.place(m, sc.id, w[0], w[1]); }, () => appear(o, k), 500); return true; }
  function walkSpotBy(x, y) { const sc = out(); let best = null, bd = 1e9; for (let r = 0; r < 6; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const tx = C(x) + dx, ty = C(y) + dy; if (sc.solid[ty]?.[tx] !== false || GROUND[sc.ground[ty][tx]]?.water) continue; const d = Math.hypot(dx, dy) + (room((tx + .5) * TS, (ty + .5) * TS) > 0 ? 2 : 0); if (d < bd) { bd = d; best = [tx, ty]; } } return best; }
  // DRIVE (fixes): the walk out to the kerb waits out a dialog (its clock stops), and a walk cut short (a dialog cleared the
  // path) sets off again; nobody climbs into a car that's still a walk away
  function pendTick() { if (!pend) return; const m = me(), P = pend; if (m.scene !== out().id) { pend = null; return; }
    if (ui.blocking()) { P.t0 += now() - P.last; P.last = now(); return; } P.last = now();
    const there = dist(m.x, m.y - 4, P.k[0], P.k[1]) < 2.6 * TS;
    if (!there && !m.path?.length && now() - P.t0 > 600 && now() - P.t0 < 25000 && P.tries < 2) { P.tries++; const sc = out(), path = P.dst && findPath(sc, C(m.x), C(m.y - 4), P.dst[0], P.dst[1]); if (path && path.length > 1) { m.path = path.slice(1); return; } }
    if (there || (!m.path?.length && now() - P.t0 > 600) || now() - P.t0 > 25000) { pend = null; m.path = null;
      if (drunk(m) && !P.o.driver) return askDrunk(P.o, [].concat(P.o.with || []).filter(p => p !== P.o.driver)); // (a drink on the way out to the road)
      if (there || dist(m.x, m.y - 4, P.k[0], P.k[1]) < 5 * TS) appear(P.o, P.k); else ui.fade(() => { const w = P.dst || [C(P.k[0]), C(P.k[1])]; G.place(m, out().id, w[0], w[1]); }, () => appear(P.o, P.k), 400); } }
  function appear(o, k) { const m = me(), sc = out(); let [x, y] = k, h = 0;
    if (!o.driver && drunk(m)) { askDrunk(o, [].concat(o.with || [])); return false; } // DRIVE (fixes): a drink since you asked for the car: not at the wheel
    // which way: toward the place you're going, else along the road the way you're facing
    const face = { left: Math.PI, right: 0, up: -Math.PI / 2, down: Math.PI / 2 }[m.face] ?? 0, pl = o.to && typeof o.to === 'object' ? o.to : null, toward = pl ? Math.atan2(pl.y * TS - y, pl.x * TS - x) : face;
    const ln = lane(x, y, toward); if (ln) { h = Math.atan2(ln.uy, ln.ux); const off = laneOff(ln.hw); if (off) { const nx = ln.px - ln.uy * off, ny = ln.py + ln.ux * off; if (room(nx, ny) >= SOFT) { x = nx; y = ny; } } } else h = toward;
    const crew = [m, ...[].concat(o.with || [])].filter((p, i, a) => p && a.indexOf(p) === i).slice(0, 4), seats = [[-5, -4.8], [-5, 4.8], [-15.5, -4.8], [-15.5, 4.8]];
    if (o.driver) { const i = crew.indexOf(o.driver); crew.splice(i, 1); crew.unshift(o.driver); } // whoever drives sits behind the wheel
    for (const p of crew) { if (p !== m) p.hold = true; p.aboard = 'car'; p.scene = p === m ? sc.id : null; p.pose = 'stand'; p.path = null; p.route = null; p.moving = false; }
    CAR = { x, y, h, v: 0, color: o.color, crew: crew.map((p, i) => ({ p, fx: seats[i][0], fy: seats[i][1] })), top: wx().rain > .2 ? 1 : 0, wipers: wx().rain > .2, night: dark() > .35, opts: o, t0: st().time, djT: now() + 9000, mode: 'free', chauffeur: o.driver || null, alpha: 0, prog: { t: now(), x, y }, wedge: 0, brake: false, signal: 0 };
    snapToRoad(CAR); m.sitting = false; G.sound?.fx?.('door'); setTimeout(() => G.sound?.fx?.('engine'), 450); stats.drives++;
    const who = crew.find(p => p !== m && p !== o.driver), dr = o.driver;
    { const C0 = CAR, t0 = now(); line(dr ? SAY.chauffeur || '{who} drives.' : who ? SAY.startWith : SAY.start, { who: dr?.short || who?.short || '' }, () => CAR === C0 && !C0.out && now() - t0 < 14000 && !(C0.route && C0.route.len - C0.route.s < 120)); } // (setting off: not once you're nearly there)
    ui.toast(dr ? fill(SAY.chauffeurT || '{who} at the wheel', { who: dr.short }) : `${owns(m) ? 'Your' : 'The'} ${carName(m)}`, dr ? (SAY.chauffeurHelp || 'E: out here') : touch() ? (SAY.helpTouch || 'Thumb: steer · tap the road: drive there · E: out') : (SAY.help || '↑ go · ↓ brake, reverse · ←→ steer · E: out · 1-4 radio'));
    if (S().radio == null) S().radio = 0; stationIdent(); D.ui?.radio(true); D.ui?.drivebar?.(true);
    o.onStart?.(CAR);
    if (o.to === 'montauk') toEdge('east'); else if (o.to) cruiseTo(o.to); else if (o.driver) toEdge('east');
    return true; }

  // ================================================================== the self-driving route
  const tileOfPl = pl => pl.door ? [pl.door[0], pl.door[1] + 1] : pl.tile ? [pl.tile[0], pl.tile[1] + 1] : [Math.round(pl.x), Math.round(pl.y) + 1];
  const cost = (x, y) => { const F = field(), r = F.tileRoom[y * F.TW + x]; return (out().ground[y][x] === 'gravel' ? .6 : 0) + (r < 6 ? 1.2 : r < 10 ? .4 : 0); }; // keep to the middle of the road, and to roads over drives
  function plan(tx, ty) { const g = field().grid, sx = C(CAR.x), sy = C(CAR.y), direct = findPath(g, sx, sy, tx, ty, { cost, limit: 60000 }); if (direct) return [direct];
    let best = null; for (const A of exits) for (const B of exits) { if (A === B || A.side !== B.side) continue; const a = A.tiles[A.tiles.length >> 1], b = B.tiles[B.tiles.length >> 1];
      const p1 = findPath(g, sx, sy, a[0], a[1], { cost, limit: 60000 }); if (!p1) continue; const p2 = findPath(g, b[0], b[1], tx, ty, { cost, limit: 60000 }); if (!p2) continue; const L = p1.length + p2.length + 60; if (!best || L < best.L) best = { L, legs: [p1, { portal: [A, B] }, p2] }; }
    return best?.legs || null; }
  // where to pull up for a place: the road nearest its door, with room for the car (a world can name a stop: drive.stops)
  function stopFor(pl) { const st0 = DR.stops?.[pl.id]; const [tx, ty] = st0 || tileOfPl(pl); return kerbNear((tx + .5) * TS, (ty + .5) * TS, 24 * TS); }
  function cruiseTo(pl) { if (!CAR) return; field(); const k = pl.pt || stopFor(pl); if (!k) return ui.toast(SAY.noRoad || 'No road goes there', ''); const legs = plan(C(k[0]), C(k[1])); if (!legs) return ui.toast(SAY.noRoad || 'No road goes there', '');
    CAR.mode = 'cruise'; CAR.dest = { pl, spot: k }; CAR.legs = legs; CAR.leg = 0; setRoute();
    if (!pl.pt) ui.toast(`To ${pl.label || pl.name}`, CAR.chauffeur ? '' : (SAY.cruise || 'It drives itself. Steer and it’s yours.'), { key: 'drive' }); }
  function toEdge(side) { if (!CAR) return; let best = null; const g = field().grid; for (const e of exits) { if (e.side !== side) continue; const t = e.tiles[e.tiles.length >> 1], p = findPath(g, C(CAR.x), C(CAR.y), t[0], t[1], { cost, limit: 60000 }); if (p && (!best || p.length < best.p.length)) best = { p, e }; }
    if (!best) return ui.toast('No road out that way', ''); CAR.mode = 'cruise'; CAR.dest = { edge: best.e }; CAR.legs = [best.p]; CAR.leg = 0; setRoute(); ui.toast(`Towards ${DR.edges?.[side]?.name || side}`, '', { key: 'drive' }); }
  // a leg of tiles → a smooth line to follow: tile centres, corners cut where the road allows (string pulling)
  const clear = (ax, ay, bx, by, need) => { const L = Math.hypot(bx - ax, by - ay), n = Math.ceil(L / 4); for (let i = 1; i < n; i++) if (room(ax + (bx - ax) * i / n, ay + (by - ay) * i / n) < need) return false; return true; };
  function setRoute() { const Cr = CAR, L = Cr.legs?.[Cr.leg]; Cr.route = null; if (!L || L.portal || L.done) return;
    const F = field(), pts = L.map(([x, y]) => [F.tileAt[(y * F.TW + x) * 2], F.tileAt[(y * F.TW + x) * 2 + 1]]);
    if (Cr.leg === Cr.legs.length - 1 && Cr.dest?.spot) { // pull up on the right-hand side of the road, the way you arrive
      let [sx, sy] = Cr.dest.spot; const q = pts[Math.max(0, pts.length - 4)], ln = lane(sx, sy, Math.atan2(sy - q[1], sx - q[0]));
      if (ln && ln.al > .6 && !Cr.dest.pl?.pt) { const off = laneOff(ln.hw), nx = ln.px - ln.uy * off, ny = ln.py + ln.ux * off; if (room(nx, ny) >= SOFT) { sx = nx; sy = ny; Cr.dest.spot = [sx, sy]; } }
      pts.push([sx, sy]); }
    const P = [pts[0]]; let a = 0; while (a < pts.length - 1) { let b = Math.min(pts.length - 1, a + 1); for (let c = Math.min(pts.length - 1, a + 14); c > a + 1; c--) if (clear(pts[a][0], pts[a][1], pts[c][0], pts[c][1], 9)) { b = c; break; } P.push(pts[b]); a = b; }
    const cum = [0]; for (let i = 1; i < P.length; i++) cum.push(cum[i - 1] + dist(P[i - 1][0], P[i - 1][1], P[i][0], P[i][1]));
    let s = 0, bd = 1e9; for (let i = 0; i < P.length - 1; i++) { const pr = proj(P, i, Cr.x, Cr.y); if (pr.d < bd) { bd = pr.d; s = cum[i] + pr.t * (cum[i + 1] - cum[i]); } }
    Cr.route = { P, cum, s, len: cum[cum.length - 1], best: s, bestT: now(), tries: 0 }; }
  function proj(P, i, x, y) { const [ax, ay] = P[i], [bx, by] = P[i + 1], dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy || 1; let t = ((x - ax) * dx + (y - ay) * dy) / L2; t = clamp(t, 0, 1); return { t, d: Math.hypot(ax + dx * t - x, ay + dy * t - y) }; }
  function at(R, s) { s = clamp(s, 0, R.len); let i = 1; while (i < R.cum.length - 1 && R.cum[i] < s) i++; const f = (s - R.cum[i - 1]) / ((R.cum[i] - R.cum[i - 1]) || 1), [ax, ay] = R.P[i - 1], [bx, by] = R.P[i]; return [ax + (bx - ax) * f, ay + (by - ay) * f, Math.atan2(by - ay, bx - ax)]; }
  function follow(Cr) { const R = Cr.route; if (!R) return null;
    // where we are along it (searching a little way either side of where we were)
    let s = R.s, bd = 1e9; for (let i = 0; i < R.P.length - 1; i++) { if (R.cum[i + 1] < R.s - 60 || R.cum[i] > R.s + 120) continue; const pr = proj(R.P, i, Cr.x, Cr.y); if (pr.d < bd) { bd = pr.d; s = R.cum[i] + pr.t * (R.cum[i + 1] - R.cum[i]); } }
    R.s = s; const rem = R.len - s, La = 18 + Math.abs(Cr.v) * .4; let [tx, ty, th] = at(R, s + La);
    // along a road the route follows, the road's own curve (smooth, in lane); at a junction or off the end of it, the route
    const here = lane(Cr.x, Cr.y, at(R, s)[2]); if (here && here.al > .93 && rem > La + 12) { const [ax, ay, ux, uy] = laneAhead(here, La); if (ux * Math.cos(th) + uy * Math.sin(th) > .9 && Math.hypot(ax - tx, ay - ty) < here.hw + 6) { tx = ax; ty = ay; th = Math.atan2(uy, ux); } }
    // the right-hand lane where the road is wide enough, easing to the kerb at the end
    if (Cr.dodge) { tx -= Math.sin(th) * Cr.dodge; ty += Math.cos(th) * Cr.dodge; } // round someone standing in the road
    const ln = lane(tx, ty, th); if (ln && ln.al > .8) { let off = (laneOff(ln.hw) + (ln.hw >= 13 ? Cr.squeeze || 0 : 0)) * clamp((rem - 10) / 40, 0, 1); const need = Cr.squeeze > 1 ? 3 : SOFT + 1; while (off > 0 && room(tx - Math.sin(th) * off, ty + Math.cos(th) * off) < need) off -= 2; /* (making room for an oncoming car: onto the verge edge) */ if (off > 0) { tx -= Math.sin(th) * off; ty += Math.cos(th) * off; } }
    // slow for the bends ahead, and to stop at the end
    let turn = 0; for (const d of [30, 60, 95]) { const [, , h2] = at(R, s + d); turn = Math.max(turn, Math.abs(wrap(h2 - th)) * (1 - d / 140)); }
    const corner = turn > .2 ? Math.max(26, SP.road - 70 * Math.min(1, turn / 1.1)) : 1e9, stop = Math.sqrt(2 * 70 * Math.max(0, rem - 2)) + 4;
    return { tx, ty, rem, limit: Math.min(corner, stop), signal: turn > .5 ? Math.sign(wrap(at(R, s + 60)[2] - Math.atan2(Math.sin(Cr.h), Math.cos(Cr.h)))) : 0 }; }
  // a self-driving car that stops getting anywhere: plan again from here; still nothing: on a little way along its route
  function progressWatch(Cr) { const R = Cr.route; if (!R) return; if (R.s > R.best + 6) { R.best = R.s; R.bestT = now(); R.tries = 0; return; } if (Cr.waitFor) { R.bestT = now(); return; }
    if (now() - R.bestT < 2600) return; R.bestT = now();
    if (R.tries++ < 1) { stats.replans++; const L = Cr.legs[Cr.leg]; const k = Cr.dest?.spot || (L && L[L.length - 1] && [(L[L.length - 1][0] + .5) * TS, (L[L.length - 1][1] + .5) * TS]); if (k) { const p = findPath(field().grid, C(Cr.x), C(Cr.y), C(k[0]), C(k[1]), { cost, limit: 60000 }); if (p) { Cr.legs[Cr.leg] = p; setRoute(); Cr.route.tries = 1; } } stats.replanAt = [C(Cr.x), C(Cr.y), Cr.dbg]; return; }
    stats.hops++; stats.hopAt = [C(Cr.x), C(Cr.y), Cr.dbg]; const [x, y, h] = at(R, R.s + 40); Cr.x = x; Cr.y = y; Cr.h = h; Cr.v = Math.min(Cr.v, 20); R.tries = 0; R.best = R.s + 40; snapToRoad(Cr); }

  // ================================================================== the car, a frame
  function carUpdate(dt) {
    const Cr = CAR, m = me(), K = D.input.keys, A = D.input.analog, sc = out();
    if (Cr.alpha < 1) Cr.alpha = Math.min(1, Cr.alpha + dt * 3);
    if (Cr.busy) { Cr.v = 0; m.x = Cr.x; m.y = Cr.y; m.moving = false; if (!ui.blocking() && now() - (Cr.busyAt || 0) > 5000) { Cr.busy = false; if (Cr.lastEdge) { placeAtExit(Cr.lastEdge); Cr.mode = 'free'; Cr.dest = null; } } return; } // at the edge of the map, waiting on a choice (waved away: turn round)
    if (room(Cr.x, Cr.y) < HARD) snapToRoad(Cr);
    const kb = !Cr.chauffeur && !A && (K.up || K.down || K.left || K.right), stick = !Cr.chauffeur && A;
    let throttle = 0, steer = 0, desired = null, limit = SP[kindAt(Cr.x, Cr.y)] || SP.road; Cr.signal = 0;
    if ((kb || stick) && Cr.mode === 'cruise') takeWheel();
    if (Cr.out) { throttle = 0; } // stopping to get out
    // DRIVE (fixes): a stand-off at a junction (a car across your way that is itself waiting for you, neither able to move
    // without running into the other): the car you're in backs off a length, and the other goes
    else if (Cr.backT > now() && (Cr.mode === 'cruise' || Cr.chauffeur)) { throttle = -1; desired = Cr.h + Math.PI; }
    else if (Cr.backT && now() < Cr.backT + 3500 && (Cr.mode === 'cruise' || Cr.chauffeur)) { throttle = 0; } // (and then waits there a moment, room left for the other to move)
    else if (kb) { Cr.backT = 0; throttle = (K.up ? 1 : 0) - (K.down ? 1 : 0); steer = (K.right ? 1 : 0) - (K.left ? 1 : 0); Cr.tapAim = null; if (steer && Math.abs(Cr.v) > 5) Cr.signal = steer; }
    else if (stick) { const a = Math.atan2(A[1], A[0]), back = Math.abs(wrap(a - Cr.h)) > 2.3; if (back && Cr.v < 12) { throttle = -1; desired = a; } else { throttle = 1; desired = a; } Cr.tapAim = null; }
    else if (Cr.mode === 'cruise') { const L = Cr.legs?.[Cr.leg]; if (L?.portal) { portal(L.portal[0], L.portal[1]); return; }
      const T = follow(Cr); if (T) { desired = Math.atan2(T.ty - Cr.y, T.tx - Cr.x); throttle = 1; limit = Math.min(limit, T.limit); Cr.signal = T.signal;
        if (Cr.dest?.edge && (C(Cr.x) <= 2 || C(Cr.y) <= 2 || C(Cr.x) >= sc.w - 3 || C(Cr.y) >= sc.h - 3) && T.rem < 80) { edgeReached(Cr.dest.edge); return; }
        if (T.rem < 7 && Math.abs(Cr.v) < 10) { if (Cr.leg < Cr.legs.length - 1) { Cr.leg++; setRoute(); } else if (Cr.dest?.edge) { edgeReached(Cr.dest.edge); return; } else { arrived(); return; } } }
      progressWatch(Cr); }
    // lane assist: ↑ alone (or the stick along the road) keeps to the lane round the bends
    if (!Cr.out && Cr.mode === 'free' && throttle > 0 && !steer && Cr.v > 4) { const ln = lane(Cr.x, Cr.y, Cr.h, Cr.onLine ?? -1); // (the road you're on, straight through a junction)
      if (ln && ln.al > .6) { Cr.onLine = ln.line; const [ax, ay, ux, uy] = laneAhead(ln, 22 + Cr.v * .4), off = laneOff(ln.hw) + (Cr.dodge || 0) + (ln.hw >= 13 ? Cr.squeeze || 0 : 0), tx = ax - uy * off, ty = ay + ux * off, want = Math.atan2(ty - Cr.y, tx - Cr.x);
        if (desired == null) desired = want; else if (Math.abs(wrap(want - desired)) < .55) desired = want; } }
    // steering: sharper slow, gentler fast; never on the spot
    const sp = Math.abs(Cr.v), agility = clamp(sp / 26, .35, 1) * (1 - .4 * clamp((sp - 55) / 50, 0, 1)), rate = 2.2 * agility, rev = Cr.v < -1 || (throttle < 0 && Cr.v < 3);
    if (steer) { Cr.h += steer * rate * dt * (Cr.v < -1 ? -1 : 1); Cr.onLine = null; } // (a turn: whichever road you turn onto)
    else if (desired != null) { const diff = wrap(desired - (rev ? Cr.h + Math.PI : Cr.h)); Cr.h += clamp(diff, -rate * dt, rate * dt); if (Math.abs(diff) > 1.1) limit = Math.min(limit, 30); }
    // the verge: off the middle and heading out, the wheel comes back a little and the car slows
    const r0 = room(Cr.x, Cr.y), [gx, gy] = grad(Cr.x, Cr.y), fx = Math.cos(Cr.h), fy = Math.sin(Cr.h), outward = -(fx * gx + fy * gy) * Math.sign(Cr.v || 1);
    if (r0 < SOFT && outward > .15 && Math.abs(Cr.v) > 3) { const tan = Math.atan2(gy, gx) + (wrap(Cr.h - Math.atan2(gy, gx)) > 0 ? Math.PI / 2 : -Math.PI / 2), k = (1 - Math.max(0, r0) / SOFT) * 1.6; Cr.h += clamp(wrap((rev ? tan + Math.PI : tan) - Cr.h), -k * dt, k * dt); limit = Math.min(limit, 40); if (Cr.mode === 'free' && once('verge', 3)) stats.offroad++; }
    // people, the traffic: slow, stop, and the people step out of the way
    const free = clearAhead(Cr, dt), dir = Math.sign(Cr.v) || (throttle < 0 ? -1 : 1); if (free < 1e8) { limit = Math.min(limit, Math.sqrt(2 * 130 * Math.max(0, free - 3))); }
    // speed
    let target; if (throttle > 0) target = limit; else if (throttle < 0) target = Cr.v > 3 ? 0 : -Math.min(SP.reverse, dir < 0 ? limit : SP.reverse); else target = 0;
    if (Cr.out) target = 0; const dv = target - Cr.v, acc = dv > 0 ? (Cr.v < 0 ? 140 : 46 + 20 * (1 - clamp(Cr.v / SP.road, 0, 1))) : (throttle < 0 || free < 60 || Cr.out ? 150 : throttle > 0 ? 90 : 38);
    Cr.v += clamp(dv, -acc * dt, acc * dt); Cr.stall = Math.abs(Cr.v) < 2 && throttle ? (Cr.stall || 0) + dt : Math.max(0, (Cr.stall || 0) - dt * .4); Cr.dbg = { limit: Math.round(limit), free: Math.round(Math.min(free, 9999)), thr: throttle, room: Math.round(room(Cr.x, Cr.y)), wait: Cr.waitFor ? (Cr.waitFor.id || 'x') : Cr.backT > now() ? 'backing off' : null, blk: free < 1e8 ? Cr.blk : null }; Cr.brake = dv < -2 && (throttle <= 0 || free < 60 || target < Cr.v - 6) || (throttle < 0 && Cr.v > 0) || (Math.abs(Cr.v) < 1 && !throttle);
    // move, sliding along the edge rather than stopping at it
    { const x0 = Cr.x, y0 = Cr.y, h0 = Cr.h; move(Cr, dt); // DRIVE (fixes 2): never into another vehicle: a step that would touch one (or close on one already touching) is undone
      for (const o of WX.vehicles?.() || []) { if (Math.abs(o.x - Cr.x) > 50 || Math.abs(o.y - Cr.y) > 50) continue; const L = o.len || 20, Wd = o.wid || 8;
        if (boxHit(Cr.x, Cr.y, Cr.h, CAR_LEN, CAR_WID, o.x, o.y, o.h, L, Wd) && (!boxHit(x0, y0, h0, CAR_LEN, CAR_WID, o.x, o.y, o.h, L, Wd) || Math.hypot(Cr.x - o.x, Cr.y - o.y) < Math.hypot(x0 - o.x, y0 - o.y))) { Cr.x = x0; Cr.y = y0; Cr.h = h0; Cr.v = 0; stats.held = (stats.held || 0) + 1; break; } }
      separate(Cr); }
    keepClear(Cr);
    wedgeWatch(Cr, dt, throttle, desired);
    // off the edge of the map by hand: the road carries on
    const tx = C(Cr.x), ty = C(Cr.y); if (Cr.mode === 'free' && !Cr.out && (tx <= 0 || ty <= 0 || tx >= sc.w - 1 || ty >= sc.h - 1)) { const e = exits.find(e => e.tiles.some(([a, b]) => Math.abs(a - tx) <= 1 && Math.abs(b - ty) <= 1)); if (e) { edgeReached(e); return; } }
    Cr.top += ((wx().rain > .2 ? 1 : 0) - Cr.top) * dt * .8; if (wx().rain > .2 && Cr.top < .2 && once('top', 60)) line(SAY.rain, {}, () => CAR === Cr && !Cr.out); Cr.wipers = Cr.top > .5 && wx().rain > .05; Cr.night = dark() > .35;
    m.x = Cr.x; m.y = Cr.y; m.moving = false; m.pose = 'stand'; m.path = null;
    for (const c of Cr.crew) { c.p.x = Cr.x; c.p.y = Cr.y; if (c.p !== m) c.p.scene = null; }
    WX.me = { x: Cr.x, y: Cr.y, h: Cr.h, v: Cr.v, len: CAR_LEN, wid: CAR_WID, wait: Cr.waitFor?.id ?? null }; // (wait: the traffic car you're waiting on: render/ambient.js unties a stand-off) // render/ambient.js: the traffic sees you
    const lead = clamp(Cr.v, -40, 100); G.look.x += (Math.cos(Cr.h) * lead * .5 - G.look.x) * Math.min(1, dt * 1.4); G.look.y += (Math.sin(Cr.h) * lead * .3 - G.look.y) * Math.min(1, dt * 1.4); // the camera leads a little
    keepInView(dt); // DRIVE (fixes 2): ...but never so far that the car slips under the drive bar or the top of the screen
    if (Cr.out && Math.abs(Cr.v) < 2) { unload(Cr.out.pl); return; }
    if (now() > Cr.djT) { Cr.djT = now() + 70000 + Math.random() * 50000; djLine(); }
  }
  // DRIVE (fixes 3): the car is never left inside another vehicle (a long frame, the traffic stepping as you did): it is
  // pushed out the shortest way (separating axes), along the road, never off it; the traffic does the same on its side
  // (render/ambient.js), so two can never stand locked together
  function separate(Cr) { for (let pass = 0; pass < 3; pass++) { let moved = false;
    for (const o of WX.vehicles?.() || []) { if (Math.abs(o.x - Cr.x) > 50 || Math.abs(o.y - Cr.y) > 50) continue; const L = o.len || 20, Wd = o.wid || 8, dx = o.x - Cr.x, dy = o.y - Cr.y; let best = null;
      for (const a of [Cr.h, Cr.h + Math.PI / 2, o.h, o.h + Math.PI / 2]) { const c = Math.cos(a), s = Math.sin(a), pa = Math.abs(CAR_LEN / 2 * Math.cos(Cr.h - a)) + Math.abs(CAR_WID / 2 * Math.sin(Cr.h - a)), pb = Math.abs(L / 2 * Math.cos(o.h - a)) + Math.abs(Wd / 2 * Math.sin(o.h - a)), pr = dx * c + dy * s, ov = pa + pb - Math.abs(pr);
        if (ov <= 0) { best = null; break; } if (!best || ov < best.ov) best = { ov, c: -Math.sign(pr || 1) * c, s: -Math.sign(pr || 1) * s }; }
      if (!best) continue; const k = best.ov + .6; let nx = Cr.x + best.c * k, ny = Cr.y + best.s * k;
      if (room(nx, ny) < HARD - .2) { const fx = Math.cos(Cr.h), fy = Math.sin(Cr.h), al = best.c * fx + best.s * fy, sg = al === 0 ? -Math.sign(dx * fx + dy * fy) || -1 : Math.sign(al); nx = Cr.x; ny = Cr.y; for (let m = 1; m <= 30; m++) { const px = Cr.x + fx * sg * m, py = Cr.y + fy * sg * m; if (room(px, py) < HARD - .2) break; nx = px; ny = py; if (!boxHit(px, py, Cr.h, CAR_LEN, CAR_WID, o.x, o.y, o.h, L, Wd)) break; } } // (off the road that way: back or on along it instead)
      if (nx !== Cr.x || ny !== Cr.y) { Cr.x = nx; Cr.y = ny; Cr.v = 0; stats.seps = (stats.seps || 0) + 1; moved = true; } }
    if (!moved) return; } }
  function move(Cr, dt) { const step = Cr.v * dt; if (Math.abs(step) < 1e-4) return; const fx = Math.cos(Cr.h), fy = Math.sin(Cr.h); let dx = fx * step, dy = fy * step; const nx = Cr.x + dx, ny = Cr.y + dy, r1 = room(nx, ny);
    if (r1 >= HARD || r1 >= room(Cr.x, Cr.y) + .01) { Cr.x = nx; Cr.y = ny; return; }
    const [gx, gy] = grad(nx, ny), dn = dx * gx + dy * gy; if (dn < 0) { dx -= gx * dn; dy -= gy * dn; } // take away the part of the move into the verge: a slide
    let sx = Cr.x + dx, sy = Cr.y + dy, r2 = room(sx, sy); if (r2 < HARD) { sx += gx * (HARD - r2 + .3); sy += gy * (HARD - r2 + .3); r2 = room(sx, sy); }
    if (r2 >= HARD - .2) { Cr.x = sx; Cr.y = sy; }
    const into = clamp(-dn / Math.abs(step), 0, 1); Cr.v *= 1 - into * Math.min(1, dt * 7); // head-on: slows fast; a graze: hardly at all
    const sl = Math.hypot(dx, dy); if (sl > 1e-3) { const want = Math.atan2(dy, dx) + (Cr.v < 0 ? Math.PI : 0); Cr.h += clamp(wrap(want - Cr.h), -2.4 * dt, 2.4 * dt); } // the nose comes round along the edge
    if (into > .6 && Math.abs(Cr.v) > 25 && now() - (Cr.bumpT || 0) > 2500) { Cr.bumpT = now(); G.sound?.fx?.('bump', { gain: .5 }); } }
  // DRIVE (fixes 2): the car stays in the clear part of the screen: below the top bar, the clock and the needs card, above the
  // drive bar (on a phone the clear band is narrow). The band is read off the page (every half second) in world units, and
  // the camera's lead is clamped so the car (busts and all) sits inside it.
  let band = null, bandT = 0;
  function readBand() { if (typeof document === 'undefined') return null; const cv = document.querySelector('canvas#view') || document.querySelector('canvas'); if (!cv) return null; const R = cv.getBoundingClientRect(); if (!R.height) return null;
    let top = R.top, bot = R.bottom; const mid = R.top + R.height / 2;
    for (const e of document.querySelectorAll('.ui .bar, .ui .me, .ui .needs, .ui .btns, .ui .clock, .inner:not(.off)')) { /* (fixes 3: the line, where a phone puts it up top) */ const r = e.getBoundingClientRect(); if (r.height && r.bottom < mid) top = Math.max(top, r.bottom); }
    for (const e of document.querySelectorAll('.feel-drive:not(.off), .hint:not(.off), .inner:not(.off)')) { const r = e.getBoundingClientRect(); if (r.height && r.top > mid) bot = Math.min(bot, r.top); }
    const Z = G.view.zoom || 1, s = R.height / (G.view.VH / Z); // css px per world unit
    return { top: (top - R.top) / s, bot: (bot - R.top) / s, w: R.width / s, h: R.height / s }; }
  function keepInView(dt) { if (now() - bandT > 400) { band = readBand(); bandT = now(); } const B = band; if (!B) return;
    const y = B.h / 2 + 18 - G.look.y, x = B.w / 2 - G.look.x, up = 16, down = 10, side = 20; let ly = G.look.y, lx = G.look.x; // (where the car sits on screen, world units from the top left; its busts reach ~16 above, its body ~10 below)
    if (B.bot - B.top > up + down + 8) { if (y + down > B.bot - 4) ly = B.h / 2 + 18 - (B.bot - 4 - down); if (y - up < B.top + 4) ly = B.h / 2 + 18 - (B.top + 4 + up); }
    else ly = B.h / 2 + 18 - (B.top + B.bot) / 2;
    if (x - side < 6) lx = B.w / 2 - 6 - side; if (x + side > B.w - 6) lx = B.w / 2 - (B.w - 6 - side);
    const k = Math.min(1, (dt || .016) * 5); G.look.y += (ly - G.look.y) * k; G.look.x += (lx - G.look.x) * k; } // (eased: a line coming up moves the view gently)
  // DRIVE (fixes): nobody stands in a car. Whoever is inside its footprint (a little more: an umbrella, a shoulder) steps out
  // to the nearer side, onto anywhere they can stand; the passers-by (sim/extras.js) wait at the edge of it (G.vehicleAt)
  const KEEP = 5;
  function inCar(V, x, y, mg = KEEP) { const fx = Math.cos(V.h), fy = Math.sin(V.h), dx = x - V.x, dy = y - V.y, al = dx * fx + dy * fy, lt = -dx * fy + dy * fx; return Math.abs(al) < CAR_LEN / 2 + mg && Math.abs(lt) < CAR_WID / 2 + mg ? [al, lt, fx, fy] : null; }
  function keepClear(V) { const sc = out(), m = me();
    for (const p of G.peopleHere()) { if (p === m || p.aboard || p.pose === 'swim' || p.sitting || ['sit', 'lie', 'sleep'].includes(p.pose)) continue; /* (someone seated: the car waits for them, clearAhead) */ const r = inCar(V, p.x, p.y - 3); if (!r) continue; const [al, lt, fx, fy] = r;
      const need0 = CAR_WID / 2 + KEEP + 1, spot = k => [V.x + fx * al - fy * k * need0, V.y + fy * al + fx * k * need0], kerbward = k => room(...spot(k)); // (fixes 2: toward the kerb, off the road, never out into the other lane)
      const sides = [1, -1].sort((a, b) => (kerbward(a) - kerbward(b)) || (Math.abs(fx) > .5 ? fx * a - fx * b : 0)); // (then: the far side of the car as you look, behind it, not in front of its bonnet)
      for (const k of sides) { const need = k * (CAR_WID / 2 + KEEP + 1), nx = V.x + fx * al - fy * need, ny = V.y + fy * al + fx * need + 3; if (!D.blocked(sc, nx, ny)) { p.x = nx; p.y = ny; break; } } } }
  G.vehicleAt = (x, y, mg = KEEP) => [CAR, GHOST].some(V => V && (V.alpha ?? 1) > .3 && inCar(V, x, y, mg)) || (WX.vehicles?.() || []).some(o => !o.bike && Math.abs(o.x - x) < 30 && Math.abs(o.y - y) < 30 && (() => { const fx = Math.cos(o.h), fy = Math.sin(o.h), dx = x - o.x, dy = y - o.y; return Math.abs(dx * fx + dy * fy) < o.len / 2 + mg && Math.abs(-dx * fy + dy * fx) < o.wid / 2 + mg; })());
  // wedged (pressing on and getting nowhere): a gentle nudge toward the open road
  function wedgeWatch(Cr, dt, throttle, desired) { const P = Cr.prog; if (now() - P.t > 500) { const moved = dist(P.x, P.y, Cr.x, Cr.y); Cr.wedge = (throttle || Cr.mode === 'cruise') && !Cr.waitFor && !Cr.out && moved < 2.5 ? Cr.wedge + (now() - P.t) / 1000 : 0; P.t = now(); P.x = Cr.x; P.y = Cr.y; }
    if (Cr.wedge < .9) { Cr.nudging = false; return; } if (!Cr.nudging) { Cr.nudging = true; stats.nudges++; }
    const intend = desired != null ? desired : Cr.h + (throttle < 0 ? Math.PI : 0); let best = null, bs = -1e9;
    for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), r = Math.min(room(Cr.x + c * 12, Cr.y + s * 12), room(Cr.x + c * 24, Cr.y + s * 24), room(Cr.x + c * 36, Cr.y + s * 36)), sc = Math.min(r, 14) + 8 * Math.cos(wrap(a - intend)); if (sc > bs) { bs = sc; best = a; } }
    if (best == null) return; const fwd = Math.cos(wrap(best - Cr.h)) >= 0, face = fwd ? best : best + Math.PI; Cr.h += clamp(wrap(face - Cr.h), -2.6 * dt, 2.6 * dt);
    const nx = Cr.x + Math.cos(best) * 16 * dt, ny = Cr.y + Math.sin(best) * 16 * dt; if (room(nx, ny) >= HARD) { Cr.x = nx; Cr.y = ny; } Cr.v = (fwd ? 1 : -1) * Math.min(Math.abs(Cr.v), 10); }
  // the free road ahead (the way the car is going): people (who step aside), the passers-by, the traffic
  function clearAhead(Cr, dt) { const m = me(), sc = out(), d = Cr.v < -1 ? -1 : 1, fx = Math.cos(Cr.h) * d, fy = Math.sin(Cr.h) * d, rx = -fy, ry = fx, half = CAR_LEN / 2; let free = 1e9; Cr.waitFor = null;
    const rel = (x, y) => { const ax = x - Cr.x, ay = y - Cr.y; return [ax * fx + ay * fy, ax * rx + ay * ry]; };
    // people: whoever can steps aside; someone who stays put (chatting in the road, a passer-by), the car steers round if the
    // road allows (a little to one side, slowly), and only waits if it doesn't
    let dodge = 0, sq = 0; const peds = [];
    for (const p of G.peopleHere()) { if (p === m || p.aboard || p.pose === 'swim') continue; const [al, lt] = rel(p.x, p.y - 3); if (al < 0 || al > half + 60 || Math.abs(lt - (Cr.dodge || 0)) > CAR_WID / 2 + 7) continue; if (room(p.x, p.y - 3) < -4) continue;
      const still = p.sitting || ['sit', 'lie', 'sleep'].includes(p.pose) || p.hold; if (!still && !p.playing) { const s = room(p.x + rx * 10, p.y - 3 + ry * 10) < room(p.x - rx * 10, p.y - 3 - ry * 10) ? 1 : -1, k = 46 * dt, /* (fixes 2: to the kerb, not into the other lane) */ nx = p.x + rx * s * k, ny = p.y + ry * s * k; if (!D.blocked(sc, nx, ny)) { p.x = nx; p.y = ny; p.face = Math.abs(rx * s) > Math.abs(ry * s) ? (rx * s > 0 ? 'right' : 'left') : (ry * s > 0 ? 'down' : 'up'); } } // they step aside
      peds.push([al, lt, p]); }
    for (const e of G._crowdNow || []) { if (e.pose === 'swim' || e.pose === 'lie') continue; const [al, lt] = rel(e.x, e.y - 3); if (al > 0 && al < half + 50 && Math.abs(lt - (Cr.dodge || 0)) < CAR_WID / 2 + 6 && room(e.x, e.y - 3) > -3) peds.push([al, lt, e]); }
    // (a bicycle ahead going your way: the car follows it at its pace, as on any narrow lane; by hand you can pass it)
    const bikes = d > 0 && !Cr.out ? (WX.vehicles?.() || []).filter(o => o.bike && Math.cos(o.h) * fx + Math.sin(o.h) * fy > .5).map(o => [...rel(o.x, o.y)]).filter(([al, lt]) => al > 0 && al < half + 50 && Math.abs(lt - (Cr.dodge || 0)) < CAR_WID / 2 + 5) : [];
    if (d > 0 && !Cr.out) for (const [al, lt] of peds) { const need = lt >= 0 ? lt - (CAR_WID / 2 + 6) : lt + (CAR_WID / 2 + 6); if (Math.abs(need) > Math.abs(dodge) && Math.abs(need) < 22) dodge = need; }
    if (dodge) { const ok = [half, half + 30, half + 60].every(a => room(Cr.x + fx * a + rx * dodge, Cr.y + fy * a + ry * dodge) >= 4) && !(WX.vehicles?.() || []).some(o => { const [al, lt] = rel(o.x, o.y); return al > -20 && al < 140 + Math.abs(o.v || 0) * 2 && Math.abs(lt - dodge) < (CAR_WID + (o.wid || 8)) / 2 + 1 && !bikes.some(([ba, bl]) => Math.abs(ba - al) < 1 && Math.abs(bl - lt) < 1); }); if (!ok) dodge = 0; }
    Cr.dodgeT = dodge; Cr.dodge = (Cr.dodge || 0) + clamp(dodge - (Cr.dodge || 0), -18 * dt, 18 * dt);
    for (const [al, lt, p] of peds) { const clearOf = Math.abs(lt - Cr.dodge) > CAR_WID / 2 + 4; if (clearOf) { free = Math.min(free, Math.max(al - half - 5, 0) + 30); continue; } free = Math.min(free, al - half - 5); Cr.waitFor = p; } // steering round: slow, not stopped
    for (const o of WX.vehicles?.() || []) { const [al, lt] = rel(o.x, o.y), opp = Math.cos(o.h) * fx + Math.sin(o.h) * fy < -.5; if (al < 0 || al > 160 + (opp ? Math.abs(o.v || 0) * 1.5 : 0)) continue;
      if (opp && Cr.stall > 3 && Math.abs(lt) > 10) { free = Math.min(free, 30); continue; } // face to face a while with a little room between: squeeze by, slowly (never a stand-off)
      { const pr = 8 + Math.abs(Cr.v) * .5; if (!o.yieldMe && boxHit(Cr.x + fx * pr / 2, Cr.y + fy * pr / 2, Math.atan2(fy, fx), CAR_LEN + pr, CAR_WID + 2, o.x, o.y, o.h, o.len || 20, o.wid || 8)) { const g = Math.max(0, al - (CAR_LEN + (o.len || 20)) / 2 - 7); if (g < free) { free = g; Cr.blk = { al: Math.round(al), lt: Math.round(lt), cross: true }; Cr.waitFor = o; } continue; } } // anything the road just ahead would run into (a car turning across)
      if (o.yieldMe) { const pr = 8 + Math.abs(Cr.v) * .5; if (!boxHit(Cr.x + fx * pr / 2, Cr.y + fy * pr / 2, Math.atan2(fy, fx), CAR_LEN + pr, CAR_WID + 2, o.x, o.y, o.h, o.len || 20, o.wid || 8)) continue; } // it's waiting for you (a junction): go on, unless you'd run into it if (opp && al > -20 && al < 130 && lt < 0) { const need = (CAR_WID + (o.wid || 8)) / 2 + 3 + lt; if (need > 0) { sq = Math.max(sq, Math.min(need, 8)); } } // an oncoming car close by: keep over as far as it takes
      const ext = Math.abs((o.len || 20) / 2 * Math.sin(o.h - Math.atan2(fy, fx))) + Math.abs((o.wid || 8) / 2 * Math.cos(o.h - Math.atan2(fy, fx))); if (Math.abs(lt) > CAR_WID / 2 + ext + 1.5 + (Math.abs(Math.sin(o.h - Math.atan2(fy, fx))) > .2 ? 2.5 : 0)) continue; /* (one at a slant: a little more room, its corner swings) */ // (an oncoming car in its own lane is no obstacle; one over the line is, with room to spare; one at a slant is as wide as it stands across your way)
      const g = al - (CAR_LEN + (o.len || 20)) / 2 - (o.bike ? 5 : 7); if (g < free) { free = g; Cr.blk = { al: Math.round(al), lt: Math.round(lt), opp, bike: o.bike }; if (g < 40 || Math.abs(Cr.v) < 3) Cr.waitFor = o; } }
    Cr.squeezeT = sq; Cr.squeeze = (Cr.squeeze || 0) + clamp(sq - (Cr.squeeze || 0), -10 * dt, 16 * dt);
    const wo = Cr.waitFor; if (d > 0 && wo && (wo.yieldMe || /you$/.test(wo.why || '') || ((wo.wait || 0) > 6 && (Cr.mode === 'cruise' || Cr.chauffeur))) && Math.abs(Cr.v) < 2 && !(Cr.backT > now())) { Cr.standT = (Cr.standT || 0) + dt; if (Cr.standT > 1.5) { Cr.backT = now() + 1400; Cr.standT = 0; stats.backoffs = (stats.backoffs || 0) + 1; } } else if (!wo) Cr.standT = 0;
    return free; }
  function takeWheel() { const Cr = CAR; if (!Cr || Cr.chauffeur) return; Cr.mode = 'free'; Cr.route = null; Cr.legs = null; Cr.dest = null; Cr.busy = false; D.ui?.drivebar?.(true); }

  // ================================================================== arriving, getting out
  function arrived() { const Cr = CAR; if (!Cr) return; const pl = Cr.dest?.pl; stats.arrived++; if (pl?.pt) { Cr.mode = 'free'; Cr.route = null; Cr.dest = null; D.ui?.drivebar?.(true); return; } getOut(pl || null); }
  function getOut(pl) { const Cr = CAR; if (!Cr || Cr.out) return; if (Cr.busy) { Cr.busy = false; ui.close?.(); } /* (at the map's edge, a choice open: out here instead) */ Cr.out = { pl, t0: now() }; Cr.mode = 'free'; Cr.route = null; }
  // everyone steps out onto the pavement (the side nearest the door), never into the road; the car pulls away and is gone
  function dropTiles(Cr, toward) { const sc = out(), L = []; for (let r = 0; r <= 10; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue; const x = C(Cr.x) + dx, y = C(Cr.y) + dy;
      if (sc.solid[y]?.[x] !== false || GROUND[sc.ground[y][x]]?.water || (sc.under?.[y]?.[x] && GROUND[sc.under[y][x]]?.water)) continue; const cx = (x + .5) * TS, cy = (y + .5) * TS, rr = room(cx, cy), gr = sc.ground[y][x]; const d = dist(cx, cy, Cr.x, Cr.y) + (rr > -3 ? (gr === 'gravel' ? 14 : 70) + Math.max(0, rr) * 2 : 0) + (gr === (DR.bridge || 'bridge') ? 400 : 0) + (wetNear(x, y) ? 120 : 0) /* DRIVE (fixes): dry ground, off the bridge, not at the water's edge */ + (toward ? dist(cx, cy, toward[0], toward[1]) * .35 : 0); L.push({ x, y, d }); } // the pavement, a verge; a forecourt at a pinch; the road never if there's anything else
    return L.sort((a, b) => a.d - b.d); }
  const wetNear = (x, y) => { const sc = out(); for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const g = sc.ground[y + j]?.[x + i]; if (g && (GROUND[g]?.water || g === (DR.bridge || 'bridge'))) return true; } return false; };
  function unload(pl) { const Cr = CAR; if (!Cr) return; const m = me(), sc = out(), door = pl ? tileOfPl(pl).map(v => (v + .5) * TS) : null, spots = dropTiles(Cr, door), mins = Math.round(st().time - Cr.t0);
    CAR = null; WX.me = null; D.ui?.radio(false); D.ui?.drivebar?.(false); G.sound?.fx?.('door');
    Cr.crew.forEach((c, i) => { const p = c.p, s = spots[i] || spots[0] || { x: C(Cr.x), y: C(Cr.y) + 1 }; p.aboard = null; p.scene = sc.id; p.x = (s.x + .5) * TS + (i && spots[i] === spots[0] ? 6 : 0); p.y = (s.y + .5) * TS + 4; p.pose = 'stand'; p.moving = false; p.path = null; p.route = null;
      if (p !== m) { p.hold = false; if (Cr.chauffeur === p && !Cr.opts.with?.includes?.(p)) { p.goalKey = null; G.life?.decide?.(p, true); } else if (!p.follow) p.follow = m.id; p.goalKey = null; } });
    const s0 = spots[0]; if (s0) { m.scene = sc.id; m.x = (s0.x + .5) * TS; m.y = (s0.y + .5) * TS + 4; m.path = null; m.route = null; m.pose = 'stand'; m.moving = false; } m.face = door ? (Math.abs(door[0] - m.x) > Math.abs(door[1] - m.y) ? (door[0] > m.x ? 'right' : 'left') : door[1] > m.y ? 'down' : 'up') : 'down';
    G.look.x = G.look.y = 0; { const t0 = now(), w = Cr.crew.length > 1; line(pl ? (w ? SAY.arriveWith || SAY.arrive : SAY.arrive) || SAY.park : SAY.park, {}, () => !CAR && !pend && now() - t0 < 15000); } // (top: as the car was)
    GHOST = { ...Cr, crew: Cr.chauffeur && owns(Cr.chauffeur) && !Cr.opts.with?.includes?.(Cr.chauffeur) ? Cr.crew.filter(c => c.p === Cr.chauffeur) : [], t0: now(), v: 0, out: null, brake: false, signal: 1 }; // pulls away and is gone (back in the inventory)
    if (GHOST.crew.length) { const p = GHOST.crew[0].p; p.aboard = 'car'; p.scene = null; }
    const res = { mins, montauk: Cr.montauk, with: Cr.crew.map(c => c.p).filter(p => p !== m) }; Cr.opts?.onEnd?.(res);
    if (pl?.door) setTimeout(() => { if (!CAR && me().scene === sc.id) G.journeyTo?.(pl, 'walk'); }, 700); }
  function ghostTick(dt) { const Gh = GHOST; if (!Gh) return; const e = (now() - Gh.t0) / 1000; Gh.alpha = clamp(1 - (e - .6) / 1.4, 0, 1);
    if (e > .5) { Gh.v = Math.min(44, Gh.v + 40 * dt); const ln = lane(Gh.x, Gh.y, Gh.h); if (ln && ln.al > .5) { const [ax, ay, ux, uy] = laneAhead(ln, 26), off = laneOff(ln.hw); Gh.h += clamp(wrap(Math.atan2(ay + ux * off - Gh.y, ax - uy * off - Gh.x) - Gh.h), -1.5 * dt, 1.5 * dt); }
      const nx = Gh.x + Math.cos(Gh.h) * Gh.v * dt, ny = Gh.y + Math.sin(Gh.h) * Gh.v * dt; if (room(nx, ny) >= HARD) { Gh.x = nx; Gh.y = ny; } }
    for (const c of Gh.crew) { c.p.x = Gh.x; c.p.y = Gh.y; } if (Gh.alpha > .3) keepClear(Gh);
    if (Gh.alpha <= 0) { for (const c of Gh.crew) { const p = c.p; p.aboard = null; p.goalKey = null; G.life?.decide?.(p, true); if (p.scene == null) { const g = p.goal; if (g) { p.scene = g.scene; p.x = (g.x + .5) * TS; p.y = (g.y + .5) * TS + 4; } } } GHOST = null; } }
  // skip the rest of the drive: you're there
  function skipArrive() { const Cr = CAR; if (!Cr || Cr.mode !== 'cruise' || !Cr.dest?.pl || Cr.dest.pl.pt) return false; const pl = Cr.dest.pl, R = Cr.route, left = (R ? R.len - R.s : 0) + Cr.legs.slice(Cr.leg + 1).reduce((s, L) => s + (L.portal ? 14 * 9 * TS : (L.length || 0) * TS), 0);
    ui.fade(() => { st().time += Math.max(1, Math.round(left / TS / 9)); const k = Cr.dest.spot; Cr.x = k[0]; Cr.y = k[1]; const ln = lane(k[0], k[1], Cr.h); if (ln) Cr.h = Math.atan2(ln.uy, ln.ux); Cr.v = 0; Cr.leg = Cr.legs.length - 1; Cr.route = null; G.skip?.(0); }, () => { if (CAR === Cr) unload(pl); }, 600); return true; }

  // ================================================================== off the edge of the map
  function edgeReached(e) { const Cr = CAR; if (Cr.busy) return; Cr.busy = true; Cr.busyAt = now(); Cr.lastEdge = e; Cr.v = 0; const free = f => () => { Cr.busy = false; f(); }; const E = DR.edges?.[e.side] || {}, others = exits.filter(x => x.side === e.side && x !== e);
    const loop = x => ui.fade(() => { Cr.busy = false; st().time += 14 + Math.round(Math.random() * 8); placeAtExit(x); const pl = Cr.dest?.pl; if (pl && !pl.pt) cruiseTo(pl); else Cr.mode = 'free'; }, () => ui.inner(fill(SAY.loop || '', { road: x.area || 'the other road' })), 800);
    if (Cr.mode === 'cruise' && Cr.dest?.edge === e && E.far === 'montauk') return montauk(e);
    if (Cr.chauffeur && E.far === 'montauk') return montauk(e);
    const opts = []; if (E.far === 'montauk') opts.push({ t: `On to ${DR.montauk?.name || E.name} (${DR.montauk?.mins || 45} min)`, f: () => montauk(e) });
    for (const x of others) opts.push({ t: `Loop back by ${x.area || 'the other road'}`, f: () => loop(x) });
    opts.push({ t: 'Turn round', f: free(() => { placeAtExit(e); Cr.mode = 'free'; }) });
    ui.choose(E.name || 'The road goes on', `${E.name ? E.name + ' is that way.' : ''} The road leaves the map here.`, opts); }
  function placeAtExit(e) { const Cr = CAR, t = e.tiles[e.tiles.length >> 1], inward = e.side === 'east' ? Math.PI : e.side === 'west' ? 0 : e.side === 'north' ? Math.PI / 2 : -Math.PI / 2;
    Cr.x = (t[0] + .5 + Math.cos(inward) * 2) * TS; Cr.y = (t[1] + .5 + Math.sin(inward) * 2) * TS; Cr.h = inward; Cr.v = 30; const ln = lane(Cr.x, Cr.y, inward); if (ln) { const off = laneOff(ln.hw); Cr.x = ln.px - ln.uy * off; Cr.y = ln.py + ln.ux * off; Cr.h = Math.atan2(ln.uy, ln.ux); } snapToRoad(Cr); }
  function portal(A, B) { const Cr = CAR; if (Cr.busy) return; Cr.busy = true; Cr.busyAt = now(); Cr.lastEdge = null; ui.fade(() => { Cr.busy = false; st().time += 14; placeAtExit(B); Cr.leg++; setRoute(); }, () => ui.inner(fill(SAY.loop || '', { road: B.area || 'the other road' })), 700); Cr.legs[Cr.leg] = { done: true }; }
  function montauk(e) { const Cr = CAR, M = DR.montauk || {}, crew = Cr.crew.map(c => c.p).filter(p => p !== me());
    ui.fade(() => { st().time += M.mins || 45; Cr.v = 0; }, () => D.ui?.montauk(M, crew, Cr.color, (res) => ui.fade(() => { Cr.busy = false; st().time += M.mins || 45; placeAtExit(e); Cr.mode = 'free'; Cr.dest = null; Cr.montauk = res; }, () => { if (Cr.opts?.back) cruiseTo(Cr.opts.back); else if (Cr.chauffeur) { const h = me().def.home?.scene, d = G.outdoor.doors.find(d => d.to === h); if (d) cruiseTo({ name: 'home', x: d.x, y: d.y, door: [d.x, d.y] }); } }, 800)), 1000); }

  // ================================================================== E, the menu, taps, keys, the radio
  function carHere() { const Cr = CAR, opts = [], stn = DR.stations || [];
    opts.push({ t: Cr.chauffeur ? (SAY.outHere || 'Out here') : 'Get out here', f: () => getOut(null) });
    if (Cr.mode === 'cruise' && Cr.dest?.pl && !Cr.dest.pl.pt) opts.push({ t: `Arrive · skip the rest of the drive`, f: () => skipArrive() });
    if (Cr.mode === 'cruise' && !Cr.chauffeur) opts.push({ t: 'Take the wheel', f: () => takeWheel() });
    if (!Cr.chauffeur) opts.push({ t: 'Drive to…', f: () => { pickDrive = { live: true }; ui.openMap(); } });
    if (Cr.mode !== 'cruise' && !Cr.chauffeur) opts.push({ t: `Out to ${DR.montauk?.name || 'the end of the road'}`, f: () => toEdge('east') });
    opts.push({ t: S().radio >= 0 ? 'Turn the radio off' : 'Turn the radio on', f: () => setStation(S().radio >= 0 ? -1 : 0) });
    stn.forEach((s2, i) => { if (i !== S().radio) opts.push({ t: `Radio: ${s2.name} · ${s2.tag}`, f: () => setStation(i) }); });
    opts.push({ t: 'Keep driving', f: () => {} });
    ui.look(Cr.chauffeur ? fill(SAY.chauffeurT || '{who} at the wheel', { who: Cr.chauffeur.short }) : `${owns(me()) ? 'Your' : 'The'} ${carName(me())}`, `${Cr.v > 60 ? 'The wind loud in your ears.' : 'The engine idling.'} ${S().radio >= 0 ? `On the radio: ${stn[S().radio]?.name}.` : 'The radio off.'}`, opts); }
  function setStation(i) { S().radio = i; G.sound?.fx?.('static'); stationIdent(); D.ui?.radio(!!CAR); }
  function stationIdent() { const s2 = (DR.stations || [])[S().radio]; if (s2) setTimeout(() => ui.toast(s2.name, pick(s2.dj) || s2.tag), 350); }
  function djLine() { const s2 = (DR.stations || [])[S().radio]; if (!s2) return; const h = hp(), ph = h && F.HU.phases?.[h.phase];
    if (ph?.radio) return ui.toast(s2.name, fill(pick(ph.radio), { storm: h.name }));
    if (Math.random() < .35 && G.forecast) return ui.toast(s2.name, fill(pick(DR.weather || ['{forecast}']), { forecast: G.forecast() }));
    ui.toast(s2.name, pick(s2.dj) || s2.tag); }
  // a tap (or a click) while driving: on the car, its menu; on the road, drive yourself there
  function tap(p) { const Cr = CAR; if (!Cr) return false; if (dist(p.x, p.y, Cr.x, Cr.y) < 22) { carHere(); return true; } if (Cr.chauffeur) return true;
    const k = kerbNear(p.x, p.y, 6 * TS, 6); if (!k) { ui.inner(SAY.offroad || ''); return true; } takeWheel(); cruiseTo({ name: 'there', pt: k, x: k[0] / TS, y: k[1] / TS }); return true; }
  function key(k) { if (!CAR) return false; const n = /^num(\d)$/.exec(k || '')?.[1]; if (n == null) return false; const i = +n - 1, L = DR.stations || []; if (i >= 0 && i < L.length) setStation(i); return true; }

  // ================================================================== the map, Things, the travel sheet
  function trip(pl) { const m = me(); if (CAR) { pickDrive = null; ui.close(); if (CAR.chauffeur) return true; takeWheel(); cruiseTo(pl); return true; }
    if (pickDrive) { const P = pickDrive; pickDrive = null; ui.close(); drive({ with: P.with, to: pl }); return true; }
    if (!canDrive(true) || G.journey?.() || m.aboard) return false; const fol = following(), pos = G.outdoorPos(m) || [pl.x, pl.y], d = Math.round(3 + Math.hypot(pos[0] - pl.x, pos[1] - pl.y) / 7);
    const extras = [];
    if (owns(m) && !drunk(m)) extras.push({ k: 'drive', t: 'Drive there', sub: `${DR.driveSub || 'the car comes round · steer, or let it drive'} · about ${d} min`, c: `Drive · ${d} min`, mins: d, f: () => drive({ with: fol, to: pl }) });
    else { const f = friendDriver([]); if (f && (drunk(m) || !owns(m))) extras.push({ k: 'friend', t: fill(DR.drunk?.friend || '{who} drives', { who: f.short }), sub: `about ${d} min`, c: `${fill(DR.drunk?.friend || '{who} drives', { who: f.short })} · ${d} min`, mins: d, primary: drunk(m), f: () => drive({ with: fol, to: pl, driver: f }) });
      if (owns(m) && drunk(m)) { const t = taxiTrip(pl); extras.push({ k: 'taxi2', t: DR.drunk?.taxi || 'Take a taxi', sub: `${t.mins} min · ${G.price(t.fare)}`, c: `Taxi · ${t.mins} min · ${G.price(t.fare)}`, mins: t.mins, fare: t.fare, primary: !f, f: () => G.travelTo(pl, false, t) }); } }
    if (!extras.length) return false;
    if (ui.goSheet) { ui.goSheet(pl, extras, { back: () => ui.openMap() }); return true; }
    ui.choose(pl.label || pl.name, 'How would you like to go?', [...extras.map(x => ({ t: `${x.t} · ${x.sub}`, f: x.f })), { t: 'Back to the map', f: () => ui.openMap() }]); return true; }
  // a trip by car skipped ahead, after a drink: a taxi instead (no lecture)
  function beforeTravel(t) { if (t.kind !== 'travel' || t.trip?.mode !== 'car' || !drunk(me())) return; t.trip = taxiTrip(t.pl); setTimeout(() => say([].concat(DR.drunk?.taxiSay || 'You leave the car be tonight. A taxi.')), 900); }
  // Things: the car, in your inventory
  function thing(p = me()) { if (!owns(p)) return ''; const busy = !!CAR || !!pend, c = carColour(p);
    return `<div class="fact car"><small>${DR.thingLabel || 'Your car'}</small><b><i style="display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:6px;background:${c};box-shadow:0 0 0 1px rgba(0,0,0,.2)"></i>${fill(DR.thingName || 'The convertible', {})}</b><small>${colourWord(p) || ''}${busy ? ' · out now' : ''}</small>${busy ? '' : `<span class="acts" style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px"><button class="chip" type="button" data-car="drive">${DR.goDrive || 'Go for a drive'}</button><button class="chip" type="button" data-car="to">Drive to…</button></span>`}</div>`; }
  function thingAct(a) { const m = me(); ui.close(); const fol = following(); if (a === 'drive') drive({ with: fol }); else if (a === 'to') { if (drunk(m)) return drive({ with: fol }); pickDrive = { with: fol }; ui.openMap(); } }

  // ================================================================== drawing, sound, the frame
  function items(add) { if (CAR) { const Cr = CAR; for (const c of Cr.crew) c.wind = Cr.top > .3 ? 0 : Math.min(1, Math.abs(Cr.v) / 90); add({ z: Cr.y + 6, x: Cr.x, y: Cr.y, feel: true, drawPerson: (g, tm) => { Cr._lamps = drawCar(g, Cr, tm / 1000, bust(g, tm)); } }); }
    if (GHOST) { const Gh = GHOST; for (const c of Gh.crew) c.wind = 0; add({ z: Gh.y + 6, x: Gh.x, y: Gh.y, feel: true, drawPerson: (g, tm) => { Gh._lamps = drawCar(g, Gh, tm / 1000, bust(g, tm)); } }); } }
  function overlay(ctx, night, glow) { for (const V of [CAR, GHOST]) { if (!V?._lamps || night <= .2) continue; const a = V.alpha ?? 1, { head, front: [fx, fy] } = V._lamps, nx = -fy, ny = fx; ctx.fillStyle = `rgba(255,240,200,${.16 * night * a})`; ctx.beginPath(); ctx.moveTo(head[0] + nx * 5, head[1] + ny * 5); ctx.lineTo(head[0] + fx * 90 + nx * 28, head[1] + fy * 90 + ny * 28); ctx.lineTo(head[0] + fx * 90 - nx * 28, head[1] + fy * 90 - ny * 28); ctx.lineTo(head[0] - nx * 5, head[1] - ny * 5); ctx.closePath(); ctx.fill();
    for (const k of [-1, 1]) glow(head[0] + nx * 5 * k, head[1] + ny * 5 * k, 7, '255,246,215', .7 * night * a); glow(V._lamps.tail[0], V._lamps.tail[1], 7, '255,50,40', (V.brake ? .6 : .3) * night * a); } }
  function sound(F2) { if (!CAR) return; const stn = (DR.stations || [])[S().radio], night = clock.hour() >= 20 || clock.hour() < 5;
    F2.music = stn ? { style: night && stn.night ? stn.night : stn.style, level: .9, tone: 'car' } : null; F2.beds = { road: { level: .7, density: Math.abs(CAR.v) / 100 }, ...(stn?.beds || {}) }; F2.scale = .55; F2.force = true; }
  // DRIVE (fixes 2): the traffic too: someone standing in a car's way (not seated, not held for a scene) steps aside to the
  // nearer kerb, as they do for yours; a car never has to swing out round them into the oncoming lane and get stuck there
  function trafficCourtesy(dt) { if (!RF || ui.blocking()) return; const sc = out(), m = me(); if (m?.scene !== sc.id) return;
    for (const o of WX.vehicles?.() || []) { if (o.bike || !/someone/.test(o.why || '')) continue; const fx = Math.cos(o.h), fy = Math.sin(o.h);
      for (const p of G.peopleHere()) { if (p === m || p.aboard || p.hold || p.sitting || ['sit', 'lie', 'sleep', 'swim'].includes(p.pose) || p.playing) continue;
        const dx = p.x - o.x, dy = p.y - 3 - o.y, al = dx * fx + dy * fy, lt = -dx * fy + dy * fx; if (al < 0 || al > (o.len || 26) / 2 + 50 || Math.abs(lt) > (o.wid || 11) / 2 + 7) continue;
        const sgn = room(p.x - fy * 10, p.y - 3 + fx * 10) < room(p.x + fy * 10, p.y - 3 - fx * 10) ? 1 : -1, k = 46 * dt, nx = p.x - fy * sgn * k, ny = p.y + fx * sgn * k; if (!D.blocked(sc, nx, ny)) { p.x = nx; p.y = ny; p.face = Math.abs(fy) > Math.abs(fx) ? (-fy * sgn > 0 ? 'right' : 'left') : (fx * sgn > 0 ? 'down' : 'up'); } } } }
  function frame(dt) { const m = me(); if (!m) return false; trafficCourtesy(dt); ghostTick(dt); if (pend) pendTick(); if (!CAR) { WX.me = null; return false; } if (ui.blocking()) { m.moving = false; return true; } carUpdate(dt); return true; }
  function hint() { if (!CAR) return undefined; if (touch()) return ''; /* (fixes 3: on a touch screen there's no E: the bar has Get out and Arrive) */ const Cr = CAR; return Cr.chauffeur ? fill(SAY.chauffeurT || '{who} at the wheel', { who: Cr.chauffeur.short }) + ' · E: out' : Cr.mode === 'cruise' ? `To ${Cr.dest?.pl?.label || Cr.dest?.pl?.name || (DR.edges?.[Cr.dest?.edge?.side]?.name ?? 'the edge of the map')}… · E: out` : 'E: out'; }
  // a save from before the car lived in your inventory: the parked cars go (silently)
  function init() { const s = S(); if (s.cars) delete s.cars; // (the road is read once, when the game is idle, not as you first get in)
    if (!RF) { const go = () => { try { field(); } catch (e) { console.error(e); } }; if (typeof requestIdleCallback === 'function') setTimeout(() => requestIdleCallback(go, { timeout: 8000 }), 6000); else setTimeout(go, 6000); } const m = me(); if (m?.aboard === 'car') m.aboard = null; for (const p of Object.values(G.people)) if (p.aboard === 'car') { p.aboard = null; p.hold = false; } }
  const cancelPend = () => { if (pend) { pend = null; ui.toast('Never mind', '', { key: 'arrive' }); } };

  return { drive, frame, hint, tap, key, trip, items, overlay, sound, init, thing, thingAct, beforeTravel, carHere, getOut, skipArrive, takeWheel, cancelPend,
    driving: () => CAR, pending: () => pend, dims: { len: CAR_LEN, wid: CAR_WID }, ghost: () => GHOST, owns, laneAhead, setStation, stationIdent, field, room, onRoad, lane, kerbNear, stopFor, cruiseTo, toEdge, exits: () => (field(), exits),
    traffic: () => WX.vehicles?.() || [], crossings: () => WX.crossings?.() || [], // (tests) the road ahead for a driver who isn't the car: the route to a place, as points
    _routeTo: pl => { if (!CAR) return null; const k = pl.pt || stopFor(pl); if (!k) return null; const legs = plan(C(k[0]), C(k[1])), F = field(); return legs ? { stop: k, pts: legs.flatMap(L => L.portal || L.done ? [] : L.map(([x, y]) => [F.tileAt[(y * F.TW + x) * 2], F.tileAt[(y * F.TW + x) * 2 + 1]])) } : null; },
    _path: (a, b, c, d) => findPath(field().grid, a, b, c, d, { cost, limit: 60000 }), stats: () => ({ ...stats }), status: () => CAR && { x: CAR.x | 0, y: CAR.y | 0, v: CAR.v | 0, h: +CAR.h.toFixed(2), mode: CAR.mode, out: !!CAR.out, chauffeur: CAR.chauffeur?.id || null, rem: CAR.route ? Math.round(CAR.route.len - CAR.route.s) : null, leg: CAR.leg, legs: CAR.legs?.length || 0, dbg: CAR.dbg } };
}
