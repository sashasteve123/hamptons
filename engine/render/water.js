// Water that glows. The sea, the bay, the harbour, ponds and pools hold the sky and what stands at their edge:
//   - the sky's colour in bands (render/sky.js), far to near, and over the wet sand at the waterline;
//   - soft reflections: mirrored, rippled, fading copies of the houses, lamp posts, boats and masts and people at the
//     water's edge (flipped copies, in bands that waver, the deeper ones fainter, crossed by light ripple lines);
//   - a glittering path toward the low sun (west in the evening, east at dawn), light dancing on open water by day,
//     caustics in the pools, ice light on a frozen pond;
//   - foam that runs up the sand in a curling line and slides back, leaving the sand dark and wet; a soft lap of light
//     along quays, docks and the edges of pools;
//   - after dark (drawn after the light, so they glow): stars over the sea, the moon's path and the moon itself, in its
//     phase, lamps and lit windows laid down the water in long wavering streaks, the lighthouse beam catching the water,
//     lightning (near and far) on the sea, the pools lit from below.
// Where the water is: a mask per 256-unit chunk of the map, marching squares over a 2-unit grid of the ground as the
// ground painter sees it (ground.js _typeAt; the shoreline's own smooth field, so the edge matches the painted one),
// built once per scene and season (winter: ponds are ice, pools covered), a little at a time (a resumable builder,
// ~1.5 ms a frame; on arriving, what is in view at once). The mask is a Path2D: filling or clipping by it costs what
// the pixels it covers cost, no offscreen pictures, no full-screen passes. SMOOTH: the governor's level trims the
// reflections (fewer, coarser bands, none at 3), the sparkles and the lace.
import { TS, clamp, hash, smooth } from '../core/util.js';
import { GROUND, _typeAt, sampleDist, fbm } from './ground.js';
import { objectSprite } from '../world/scene.js';
import { WX } from './weather.js';
import { beamAngle, BEAM } from './ambient.js';
import { rgba } from './sky.js';

const U = 2, CW = 256, NC = CW / U, M = NC + 1; // a mask cell is 2 world units; a mask chunk is 256 units (128 cells)
const KIND = { ocean: 1, bay: 2, pond: 3, pool: 4 };
const SANDY = new Set(['sand', 'dune']);
const shoreF = (sc, x, y) => sampleDist(sc.distLand, sc, x, y) - sampleDist(sc.distWater, sc, x, y) + (fbm(x / 16, y / 16, 23) - .5) * 1.1; // as ground.js typeAt
const vn1 = (x, n) => { const i = Math.floor(x), f = x - i; return hash(i, n, 51) + (hash(i + 1, n, 51) - hash(i, n, 51)) * smooth(f); };

// ---- the mask: what one sample of the ground is (v > 0 water, the smooth field where the shore is soft) ----
function sample(sc, x, y, winter, o) {
  const tx = clamp(Math.floor(x / TS), 0, sc.w - 1), ty = clamp(Math.floor(y / TS), 0, sc.h - 1), ti = ty * sc.w + tx, g0 = sc.ground[ty][tx];
  const W0 = GROUND[g0]?.water, dl = sc.distLand ? sc.distLand[ti] : 9, dw = sc.distWater ? sc.distWater[ti] : 9;
  const near = (W0 && W0 !== 'pool' ? dl <= 2 : dw <= 2) || !!sc.vec?.tiles?.get(ti);
  const t = near ? _typeAt(sc, x, y) : g0, w = GROUND[t]?.water, soft = !!GROUND[t]?.soft && !!sc.distLand;
  o.kind = 0; o.sandy = SANDY.has(t) ? 1 : 0; o.iv = -1; o.v = -1;
  if (t === 'pool') { if (winter) return; // covered for the winter
    const lx = x - tx * TS, ly = y - ty * TS, P = (dx, dy) => sc.ground[ty + dy]?.[tx + dx] === 'pool'; let d = 9;
    if (!P(-1, 0)) d = Math.min(d, lx); if (!P(1, 0)) d = Math.min(d, TS - lx); if (!P(0, -1)) d = Math.min(d, ly); if (!P(0, 1)) d = Math.min(d, TS - ly);
    o.v = clamp((d - 1.2) / 1.5, -1, 1); o.kind = KIND.pool; return; } // inside the coping
  if (w === 'ocean' || w === 'bay' || w === 'pond') { let v = 1; if (near && soft) { const f = shoreF(sc, x, y); v = f > 0 ? clamp(f, .04, 1) : .3; }
    if (w === 'pond' && winter) { o.iv = v; return; } o.v = v; o.kind = KIND[w]; return; }
  if (near && soft) { const f = shoreF(sc, x, y); o.v = f < 0 ? clamp(f, -1, -.04) : -.3; }
}
// marching squares over a chunk's samples, traced into outlines. Each cell's piece of water runs clockwise (corners TL,
// TR, BR, BL), so a side two cells share is walked once each way and cancels: the outline of the whole is the shoreline
// (the pieces from one crossing to the next) plus the stretches of the chunk's own border that lie in water. These are
// joined end to end into closed loops (a hole of land inside runs the other way round, so it stays a hole) and thinned
// where they run straight: a few hundred points a chunk instead of thousands of little polygons, which is what makes
// filling and clipping by them cheap. The shoreline pieces (and their kinds) go to `segs` for the foam.
const KEY = (x, y) => Math.round(x * 64) * 131071 + Math.round(y * 64);
function simplify(P, tol) { const n = P.length / 2; if (n < 5) return P; const keep = new Uint8Array(n); keep[0] = keep[n - 1] = 1; let st = [[0, n - 1]];
  { let far = 0, fd = -1; for (let i = 1; i < n - 1; i++) { const d = (P[i * 2] - P[0]) ** 2 + (P[i * 2 + 1] - P[1]) ** 2; if (d > fd) { fd = d; far = i; } } if (far) { keep[far] = 1; st = [[0, far], [far, n - 1]]; } } // a closed loop: split at its farthest point
  while (st.length) { const [a, b] = st.pop(); const ax = P[a * 2], ay = P[a * 2 + 1], dx = P[b * 2] - ax, dy = P[b * 2 + 1] - ay, L = Math.hypot(dx, dy) || 1; let md = 0, mi = -1;
    for (let i = a + 1; i < b; i++) { const d = Math.abs((P[i * 2] - ax) * dy - (P[i * 2 + 1] - ay) * dx) / L; if (d > md) { md = d; mi = i; } }
    if (md > tol && mi > 0) { keep[mi] = 1; st.push([a, mi], [mi, b]); } }
  const out = []; for (let i = 0; i < n; i++) if (keep[i]) out.push(P[i * 2], P[i * 2 + 1]); return out; }
function march(get, x0, y0, segs, K, Sd, sc) {
  const E = [], CX = [0, 1, 1, 0], CY = [0, 0, 1, 1], vals = [0, 0, 0, 0], pts = [], mid = [];
  const cross = (i, j, e) => { const A = vals[e], Bv = vals[(e + 1) & 3], ax = x0 + (i + CX[e]) * U, ay = y0 + (j + CY[e]) * U, bx = x0 + (i + CX[(e + 1) & 3]) * U, by = y0 + (j + CY[(e + 1) & 3]) * U, f = A / (A - Bv); return [ax + (bx - ax) * f, ay + (by - ay) * f]; };
  const load = (i, j) => { const k0 = j * M + i; vals[0] = get(k0); vals[1] = get(k0 + 1); vals[2] = get(k0 + M + 1); vals[3] = get(k0 + M); };
  // the shoreline: inside each cell the outline goes from one crossing to the next
  for (let j = 0; j < NC; j++) for (let i = 0; i < NC; i++) { load(i, j); const n = (vals[0] > 0) + (vals[1] > 0) + (vals[2] > 0) + (vals[3] > 0); if (n === 0 || n === 4) continue;
    pts.length = 0; mid.length = 0; const k0 = j * M + i, kk = [k0, k0 + 1, k0 + M + 1, k0 + M];
    for (let e = 0; e < 4; e++) { if (vals[e] > 0) { pts.push(x0 + (i + CX[e]) * U, y0 + (j + CY[e]) * U); mid.push(0); } if ((vals[e] > 0) !== (vals[(e + 1) & 3] > 0)) { pts.push(...cross(i, j, e)); mid.push(1); } }
    let kind = 0, sandy = 0; if (segs) for (let e = 0; e < 4; e++) { if (vals[e] > 0) kind = Math.max(kind, K[kk[e]]); else if (Sd[kk[e]]) sandy = 1; }
    const m = mid.length; for (let q = 0; q < m; q++) { const q2 = (q + 1) % m; if (!mid[q] || !mid[q2]) continue; E.push(pts[q * 2], pts[q * 2 + 1], pts[q2 * 2], pts[q2 * 2 + 1]); if (segs) segs.push(pts[q * 2], pts[q * 2 + 1], pts[q2 * 2], pts[q2 * 2 + 1], kind, sandy); } }
  // the chunk's border where it is water, walked clockwise (each cell side as that cell's own outline walks it)
  const side = (i, j, e) => { load(i, j); const A = vals[e] > 0, B = vals[(e + 1) & 3] > 0; if (!A && !B) return; const a = [x0 + (i + CX[e]) * U, y0 + (j + CY[e]) * U], b = [x0 + (i + CX[(e + 1) & 3]) * U, y0 + (j + CY[(e + 1) & 3]) * U];
    if (A && B) E.push(...a, ...b); else if (A) E.push(...a, ...cross(i, j, e)); else E.push(...cross(i, j, e), ...b); };
  for (let i = 0; i < NC; i++) side(i, 0, 0); for (let j = 0; j < NC; j++) side(NC - 1, j, 1); for (let i = NC - 1; i >= 0; i--) side(i, NC - 1, 2); for (let j = NC - 1; j >= 0; j--) side(0, j, 3);
  if (!E.length) return null;
  // join into loops, thin them, make the path
  const n = E.length / 4, from = new Map(), used = new Uint8Array(n), P = new Path2D(), bb = [1e9, 1e9, -1e9, -1e9];
  for (let s = 0; s < n; s++) { const k = KEY(E[s * 4], E[s * 4 + 1]); if (!from.has(k)) from.set(k, s); }
  for (let s0 = 0; s0 < n; s0++) { if (used[s0]) continue; const L = [E[s0 * 4], E[s0 * 4 + 1]]; let s = s0;
    while (s != null && !used[s]) { used[s] = 1; L.push(E[s * 4 + 2], E[s * 4 + 3]); s = from.get(KEY(E[s * 4 + 2], E[s * 4 + 3])); }
    const Q = simplify(L, .35); if (Q.length < 6) continue; P.moveTo(Q[0], Q[1]); for (let q = 2; q < Q.length; q += 2) { P.lineTo(Q[q], Q[q + 1]); if (Q[q] < bb[0]) bb[0] = Q[q]; if (Q[q + 1] < bb[1]) bb[1] = Q[q + 1]; if (Q[q] > bb[2]) bb[2] = Q[q]; if (Q[q + 1] > bb[3]) bb[3] = Q[q + 1]; } P.closePath(); }
  return bb[0] < 1e9 ? { path: P, bb } : null;
}
// the shoreline as lines: the segments joined end to end (each runs along its cell's clockwise outline, so one's end is
// the next one's start), split where the shore changes from sand (the swash) to a hard edge (a lap of light), thinned to
// a point every ~4 units, each point with its normal toward the land: from the smooth field where the shore is soft (the
// same at a point two chunks share, so the wave's edge is one unbroken line), else square to the line
function chains(sc, raw) {
  const n = raw.length / 6, key = (x, y) => Math.round(x * 64) * 131071 + Math.round(y * 64), starts = new Map(), hasPrev = new Uint8Array(n), used = new Uint8Array(n), out = [];
  const cls = i => (raw[i * 6 + 5] && raw[i * 6 + 4] <= 2 ? raw[i * 6 + 4] : 10 + (raw[i * 6 + 4] === 4 ? 4 : 0)); // 1, 2: a swash (ocean, bay); 10, 14: a lap (14: a pool)
  for (let i = 0; i < n; i++) starts.set(key(raw[i * 6], raw[i * 6 + 1]), i);
  for (let i = 0; i < n; i++) { const j = starts.get(key(raw[i * 6 + 2], raw[i * 6 + 3])); if (j != null && cls(j) === cls(i)) hasPrev[j] = 1; }
  const grad = (x, y) => { const e = 1.5, gx = shoreF(sc, x + e, y) - shoreF(sc, x - e, y), gy = shoreF(sc, x, y + e) - shoreF(sc, x, y - e), L = Math.hypot(gx, gy); return L > 1e-4 ? [-gx / L, -gy / L] : null; };
  const walk = i0 => { const c = cls(i0), P = [raw[i0 * 6], raw[i0 * 6 + 1]]; let i = i0;
    while (i != null && !used[i] && cls(i) === c) { used[i] = 1; P.push(raw[i * 6 + 2], raw[i * 6 + 3]); i = starts.get(key(raw[i * 6 + 2], raw[i * 6 + 3])); }
    const m = P.length / 2, keep = []; for (let q = 0; q < m; q++) if (q % 2 === 0 || q === m - 1) keep.push(q);
    const p = new Float32Array(keep.length * 4), bb = [1e9, 1e9, -1e9, -1e9];
    keep.forEach((q, r) => { const x = P[q * 2], y = P[q * 2 + 1], a = Math.max(0, q - 1), b = Math.min(m - 1, q + 1), dx = P[b * 2] - P[a * 2], dy = P[b * 2 + 1] - P[a * 2 + 1], L = Math.hypot(dx, dy) || 1;
      let nn = [dy / L, -dx / L]; if (c <= 2 && sc.distLand) nn = grad(x, y) || nn; p.set([x, y, nn[0], nn[1]], r * 4); bb[0] = Math.min(bb[0], x); bb[1] = Math.min(bb[1], y); bb[2] = Math.max(bb[2], x); bb[3] = Math.max(bb[3], y); });
    if (keep.length > 1) out.push({ kind: c <= 2 ? c : c - 10, swash: c <= 2, p, bb }); };
  for (let i = 0; i < n; i++) if (!hasPrev[i] && !used[i]) walk(i);
  for (let i = 0; i < n; i++) if (!used[i]) walk(i);
  return out; }
// one chunk, built in steps (rows of samples), then marched
function* buildChunk(sc, ci, cj, winter) {
  const x0 = ci * CW, y0 = cj * CW, V = new Float32Array(M * M), I = winter ? new Float32Array(M * M).fill(-1) : null, K = new Uint8Array(M * M), Sd = new Uint8Array(M * M), o = {};
  const xm = sc.w * TS - .25, ym = sc.h * TS - .25; let nW = 0, nI = 0, nP = 0;
  for (let j = 0; j < M; j++) { for (let i = 0; i < M; i++) { const k = j * M + i; sample(sc, Math.min(x0 + i * U, xm), Math.min(y0 + j * U, ym), winter, o); V[k] = o.v; K[k] = o.kind; Sd[k] = o.sandy; if (I) I[k] = o.iv; if (o.v > 0) { nW++; if (o.kind === 4) nP++; } if (o.iv > 0) nI++; }
    if ((j & 7) === 7) yield; }
  if (!nW && !nI) return { empty: true };
  const raw = [], water = nW ? march(k => V[k], x0, y0, raw, K, Sd, sc) : null, pool = nP ? march(k => (K[k] === 4 ? V[k] : -1), x0, y0, null, K, Sd, sc) : null, ice = nI ? march(k => I[k], x0, y0, null, K, Sd, sc) : null;
  return { empty: !water && !ice, water, pool, ice, chains: raw.length ? chains(sc, raw) : [] };
}

// ---- the reflections' scratch pictures: things that move (people, boats) drawn small, each in its own little canvas
// (SMOOTH: a picture drawn into and then copied from in the same frame is copied whole first: keep each one small),
// then copied flipped, in bands ----
const SW = 64, SH = 72, BX = 32, BY = 66, SLOTS = 12; // a slot, in world units; where the feet stand in it
const slots = []; let slotS = 0, fn = 0;
function slot(i, s) { if (slotS !== s) { slots.length = 0; slotS = s; } let c = slots[i]; if (!c) { c = slots[i] = document.createElement('canvas'); c.width = Math.ceil(SW * s); c.height = Math.ceil(SH * s); } return c; }
// the caustic net of light on a pool floor: a tileable picture (the borders of a Voronoi pattern, softened)
let _cau = null;
function caustic() { if (_cau) return _cau; const S = 96, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), im = g.createImageData(S, S), P = [];
  for (let i = 0; i < 11; i++) P.push([hash(i, 1, 501) * S, hash(i, 2, 501) * S]);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { let d1 = 1e9, d2 = 1e9; for (const [px, py] of P) { let dx = Math.abs(x - px), dy = Math.abs(y - py); dx = Math.min(dx, S - dx); dy = Math.min(dy, S - dy); const d = dx * dx + dy * dy; if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; }
    const e = Math.sqrt(d2) - Math.sqrt(d1), v = Math.pow(Math.max(0, 1 - e / 4.2), 2.4), o = (y * S + x) * 4; im.data[o] = 255; im.data[o + 1] = 255; im.data[o + 2] = 250; im.data[o + 3] = Math.round(255 * v); }
  g.putImageData(im, 0, 0); return (_cau = c); }

export function makeWater(world, sky) {
  const W = world.weather?.sky?.water || {}, kSky = W.sky ?? 1, kRef = W.reflect ?? 1, kGlit = W.glitter ?? 1;
  let F = null, lastSc = null, lastCam = [0, 0], pat = null;
  // the mask chunks in view (and the ring round them, ahead of time, while there is time)
  function frameMask(sc, cx, cy, VW, VH, winter, urgent) {
    const key = winter ? 'w' : 's', st = sc._water && sc._water.key === key ? sc._water : (sc._water = { key, ch: new Map() });
    const until = performance.now() + (urgent ? 400 : 1.5), get = (ci, cj, need) => { if (ci < 0 || cj < 0 || ci * CW >= sc.w * TS || cj * CW >= sc.h * TS) return null; const id = ci * 1000 + cj; let e = st.ch.get(id);
      if (!e) { e = { it: buildChunk(sc, ci, cj, winter), r: null }; st.ch.set(id, e); }
      while (!e.r && (need || performance.now() < until)) { const n = e.it.next(); if (n.done) { e.r = n.value; break; } if (!need && performance.now() >= until) break; if (need && !urgent && performance.now() >= until) break; }
      return e.r; };
    const c0 = Math.floor(cx / CW), c1 = Math.floor((cx + VW) / CW), r0 = Math.floor(cy / CW), r1 = Math.floor((cy + VH) / CW);
    // SMOOTH: the same chunks as last frame: the same Path2D objects (the browser keeps what it worked out for them)
    const ready = []; for (let j = r0; j <= r1; j++) for (let i = c0; i <= c1; i++) { const r = get(i, j, true); if (r && !r.empty) ready.push([i * 1000 + j, r]); }
    const ck = st.key + sc.id + ready.map(e => e[0]).join(); let C = st.comb; if (!C || C.k !== ck) { C = st.comb = { k: ck, path: new Path2D(), pools: new Path2D(), ice: new Path2D(), segs: [], bb: [1e9, 1e9, -1e9, -1e9], any: false, anyP: false, anyI: false };
    for (const [, r] of ready) { const { path, pools, ice, segs, bb } = C;
      if (r.water) { path.addPath(r.water.path); C.any = true; const b = r.water.bb; bb[0] = Math.min(bb[0], b[0]); bb[1] = Math.min(bb[1], b[1]); bb[2] = Math.max(bb[2], b[2]); bb[3] = Math.max(bb[3], b[3]); }
      if (r.pool) { pools.addPath(r.pool.path); C.anyP = true; } if (r.ice) { ice.addPath(r.ice.path); C.anyI = true; } for (const c of r.chains) segs.push(c); } }
    const { path, pools, ice, segs, bb, any, anyP, anyI } = C;
    for (let j = r0 - 1; j <= r1 + 1 && performance.now() < until; j++) for (let i = c0 - 1; i <= c1 + 1; i++) if (i < c0 || i > c1 || j < r0 || j > r1) get(i, j, false); // ahead
    const vb = [Math.max(bb[0], cx), Math.max(bb[1], cy), Math.min(bb[2], cx + VW), Math.min(bb[3], cy + VH)];
    return { sc: sc.id, path: any ? path : null, pools: anyP ? pools : null, ice: anyI ? ice : null, chains: segs, any: any || anyI, bb: vb, cx, cy, VW, VH };
  }
  const isWater = (sc, x, y, winter) => { const g = sc.ground[Math.floor(y / TS)]?.[Math.floor(x / TS)], w = GROUND[g]?.water; return w === 'ocean' || w === 'bay' || (!winter && (w === 'pond' || w === 'pool')); };
  const below = (sc, x, y, max, winter) => { for (let d = 0; d <= max; d += 4) if (isWater(sc, x, y + d, winter)) return d; return null; };
  // the things on the map that could ever be mirrored (water within reach below them) and those that stand in the water,
  // found once a scene and season by tiles alone (SMOOTH: a frame looks at these few, not at every object on the map)
  const index = (sc, winter) => { const k = winter ? 'w' : 's'; if (sc._widx?.k === k) return sc._widx; const refl = [], float = [];
    for (const o of sc.objects) { if (o.flat || !o.paint || o.drawPerson || (o.kind !== 'prop' && o.kind !== 'building')) continue; const w = o.kind === 'building' ? (o.b?.w || 4) * TS : 16;
      if (o.kind === 'prop' && isWater(sc, o.x, o.y - 2, winter)) float.push(o); if ([.1, .5, .9].some(f => below(sc, o.x + (o.kind === 'building' ? w * f : (f - .5) * 24), o.y + 2, 150, winter) != null)) refl.push(o); }
    return (sc._widx = { k, refl, float }); };

  const api = {
    get frame() { return F; },
    path: () => F?.path || null,
    // ---- under everything that stands: the sky on the water, the sun's path, the glitter, the reflections, the foam ----
    under(ctx, sc, state, time, cx, cy, VW, VH, wx, items, refl, Q, kk) {
      const winter = state.season === 'winter', urgent = lastSc !== sc || Math.abs(cx - lastCam[0]) > VW * .8 || Math.abs(cy - lastCam[1]) > VH * .8; lastSc = sc; lastCam = [cx, cy]; // arriving, or a jump: what is in view at once
      F = frameMask(sc, cx, cy, VW, VH, winter, urgent); if (!F.any) return;
      // what floats or stands in the water (boats, swimmers, a moored launch): the glow laid on after the light leaves them be
      const holes = F.holes = [], hole = (x0, y0, x1, y1) => { if (x1 > cx && x0 < cx + VW && y1 > cy && y0 < cy + VH) holes.push(x0, y0, x1 - x0, y1 - y0); }, key = winter ? 'w' : 's';
      for (const o of items) if (o.drawPerson && o.x != null && o.y != null && o.z > -1e4 && o.z < 1e6 && isWater(sc, o.x, o.y + 1, winter)) { if (o.feel) { hole(o.x - 24, o.y - 9, o.x + 24, o.y + 5); hole(o.x - 11, o.y - 54, o.x + 11, o.y - 9); } } // a hull and its sails (swimmers: only a head above the water)
      for (const r of refl || []) { hole(r.x - 22, r.y - 9, r.x + 22, r.y + 4); hole(r.x - 14, r.y - 50, r.x + 14, r.y - 9); }
      for (const o of index(sc, winter).float) { if (o.hidden || o.x < cx - 120 || o.x > cx + VW + 120 || o.y < cy - 10 || o.y > cy + VH + 80) continue; if (o._onW?.k !== key) o._onW = { k: key, v: isWater(sc, o.x, o.y - 2, winter) }; if (!o._onW.v) continue; const sp = objectSprite(o, state.season), x0 = o.x + sp.ox, y0 = o.y + sp.oy, hb = Math.min(sp.h, 12); hole(x0 + sp.w * .08, o.y - hb, x0 + sp.w * .92, y0 + sp.h); if (sp.h > 16) hole(x0 + sp.w * .3, y0, x0 + sp.w * .7, o.y - hb); }
      const s = sky.f || sky.frame(state, wx, time), t = time / 1000, b = s.bands, L = Q.level;
      // 1. the sky's bands on the water (and the ice)
      // the far side of the water (away from the shore in view) takes the horizon's colours, the near side the sky overhead
      const bb = F.bb, down = (bb[1] + bb[3]) / 2 > cy + VH / 2, farY = down ? bb[3] : bb[1], nearY = down ? bb[1] : bb[3]; F.farY = farY; F.nearY = nearY;
      const grad = k => { const G = ctx.createLinearGradient(0, farY, 0, nearY + (down ? -1 : 1)); G.addColorStop(0, rgba(b[0], b[0][3] * k)); G.addColorStop(.18, rgba(mixc(b[0], b[1], .45), b[0][3] * k * 1.06)); G.addColorStop(.55, rgba(b[1], b[1][3] * k)); G.addColorStop(1, rgba(b[2], b[2][3] * k)); return G; };
      ctx.save();
      const OFF = globalThis.__waterOff || {}; /* debug: switch parts off to measure them */
      if (F.ice) { ctx.fillStyle = grad(.8); ctx.fill(F.ice); if (s.day > .1) { ctx.fillStyle = `rgba(255,255,255,${(.8 * s.day).toFixed(3)})`; for (let i = 0; i < 26; i++) { const n = Math.floor(t * .8 + hash(i, 2, 61) * 5), x = cx + hash(i, n, 62) * VW, y = cy + hash(n, i, 63) * VH, a = Math.sin((t * .8 + hash(i, 2, 61) * 5 - n) * Math.PI); if (!isIce(sc, x, y)) continue; ctx.globalAlpha = a; ctx.fillRect(x - 1.2, y - .2, 2.4, .4); ctx.fillRect(x - .2, y - 1.2, .4, 2.4); } ctx.globalAlpha = 1; } } // ice light
      if (F.path && L >= 3) { if (!OFF.sky) { ctx.fillStyle = grad(kSky * (1 - .55 * s.warm)); ctx.fill(F.path); } } // SMOOTH: the least: the sky alone, a plain fill
      else if (F.path && !OFF.clip) { ctx.clip(F.path); const R4 = [bb[0] - 1, bb[1] - 1, bb[2] - bb[0] + 2, bb[3] - bb[1] + 2]; // SMOOTH: one clip for all of it (the outline is rasterised once)
        if (!OFF.sky) { ctx.fillStyle = grad(kSky * (1 - .55 * s.warm)); ctx.fillRect(R4[0], R4[1], R4[2], R4[3]);
          if (s.warm > .05 && L < 2) { const G = ctx.createLinearGradient(0, F.farY, 0, F.nearY); G.addColorStop(0, rgba([255, 200, 150], .5 * s.warm * kSky)); G.addColorStop(1, rgba([196, 162, 214], .5 * s.warm * kSky)); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = G; ctx.fillRect(R4[0], R4[1], R4[2], R4[3]); ctx.globalCompositeOperation = 'source-over'; }
          if (winter) { ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = 'rgba(170,186,206,.5)'; ctx.fillRect(R4[0], R4[1], R4[2], R4[3]); ctx.globalCompositeOperation = 'source-over'; } } // the warm hours deepen the water: amber far off, violet close in; winter's sea is cold, steel-grey
        // 3. light dancing on open water by day
        if (s.day > .05 && L < 3) dance(ctx, sc, s, cx, cy, VW, VH, t, L, kGlit);
        // 4. reflections
        if (L < 3 && kRef > 0 && !OFF.reflect) reflect(ctx, sc, state, time, cx, cy, VW, VH, wx, items, refl, L, kk, s, winter);
      }
      ctx.restore();
      // 5. the sky on the wet sand, the swash running up and sliding back, the lap of light along quays and pools
      if (F.chains.length && !OFF.foam) foam(ctx, F, s, b, t, wx, L, cx, cy, VW, VH);
      // 6. caustics on the pool floors
      if (F.pools && !winter && s.night < .85) { const c = caustic(); pat ||= ctx.createPattern(c, 'repeat'); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = pat;
        for (const [sx, sy, dx, dy, a] of [[.36, .36, t * 2.2, t * 1.1, .13], [.5, .46, -t * 1.6, t * 1.7, .1]]) { pat.setTransform(new DOMMatrix().translate(dx, dy).scale(sx, sy)); ctx.globalAlpha = a * (1 - s.night) * (.4 + .6 * (1 - (wx.cloud || 0))); ctx.fill(F.pools); }
        ctx.restore(); }
    },
    // ---- after the light: what glows on the water at night, and the lightning ----
    over(ctx, sc, state, time, cx, cy, VW, VH, wx, Q) {
      if (!F || !F.any || F.sc !== sc.id || !F.path || globalThis.__waterOff?.over) return; const s = sky.f; if (!s) return;
      const t = time / 1000, night = s.night, L = Q.level, lamps = night > .12, beams = night > .3 ? (sc._lh || (sc._lh = sc.objects.filter(o => o.t === 'lighthouse'))) : [];
      if (!(night > .12 || s.flash > .01 || s.far > .01 || s.warm > .03) && !beams.length) return;
      const R4 = [F.bb[0] - 1, F.bb[1] - 1, F.bb[2] - F.bb[0] + 2, F.bb[3] - F.bb[1] + 2]; if (R4[2] <= 0 || R4[3] <= 0) return; // the water's own part of the frame
      ctx.save(); ctx.clip(F.path);
      if (s.warm > .03 && L < 3) { const b = s.bands, G = ctx.createLinearGradient(0, F.farY, 0, F.nearY); G.addColorStop(0, rgba(mixc(b[0], [255, 176, 96], .4), .46 * s.warm * kSky)); G.addColorStop(.45, rgba(b[1], .2 * s.warm * kSky)); G.addColorStop(1, rgba(b[2], 0)); // the golden hour, dawn and dusk: the water glows with the sky, after the light (so the grade doesn't muddy it)
        const C = ctx.createLinearGradient(0, F.farY, 0, F.nearY), w = s.warm * kSky, dusk = clamp((s.hour - s.set + .2) / 1.2, 0, 1); C.addColorStop(0, rgba(mixc([255, 150, 60], [255, 104, 70], dusk), .8 * w)); C.addColorStop(1, rgba(mixc([255, 120, 150], [190, 90, 190], dusk), .6 * w));
        if (L < 2) { ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = C; ctx.fillRect(R4[0], R4[1], R4[2], R4[3]); } // colour: the sunset in the water
        ctx.globalCompositeOperation = 'screen'; ctx.fillStyle = G; ctx.fillRect(R4[0], R4[1], R4[2], R4[3]); } // light: it glows
      const sun = s.sun && s.sun.k > .02, bm = beams.filter(o => Math.abs(o.x - (cx + VW / 2)) < 900 && Math.abs(o.y - (cy + VH / 2)) < 700), ba = night * (1 - (wx.fog || 0) * .4);
      if (sun) sunPath(ctx, s, F, cx, cy, VW, VH, t, L, kGlit, true); // the low sun's path: a warm band toward it...
      ctx.globalCompositeOperation = 'lighter';
      for (const o of bm) beamOnWater(ctx, o, t, ba, cx, cy, VW, VH, true); // the lighthouse beam lying on the water
      if (s.flash > .01) { ctx.fillStyle = `rgba(206,214,255,${(.4 * s.flash).toFixed(3)})`; ctx.fillRect(R4[0], R4[1], R4[2], R4[3]); }
      if (s.far > .01) { const a = s.axis, G = ctx.createLinearGradient(cx + a[0] * VW, cy + a[1] * VH, cx + a[2] * VW, cy + a[3] * VH); G.addColorStop(0, `rgba(196,186,255,${(.32 * s.far).toFixed(3)})`); G.addColorStop(.6, 'rgba(196,186,255,0)'); ctx.fillStyle = G; ctx.fillRect(R4[0], R4[1], R4[2], R4[3]); }
      // the points of light, not over what floats there (boats): their own little holes in the clip (too small to see as holes)
      if (F.holes.length && L < 3) { const H = new Path2D(); H.rect(cx - 20, cy - 20, VW + 40, VH + 40); for (let i = 0; i < F.holes.length; i += 4) H.rect(F.holes[i], F.holes[i + 1], F.holes[i + 2], F.holes[i + 3]); ctx.clip(H, 'evenodd'); }
      if (sun) sunPath(ctx, s, F, cx, cy, VW, VH, t, L, kGlit, false); // ...glittering
      ctx.globalCompositeOperation = 'lighter';
      if (s.stars > .03) stars(ctx, s, cx, cy, VW, VH, t, L);
      if (s.moon.k > .03) moonPath(ctx, s, F, cx, cy, VW, VH, t, L);
      if (lamps) streaks(ctx, sc, state, s, cx, cy, VW, VH, t, winterOf(state), L);
      for (const o of bm) beamOnWater(ctx, o, t, ba, cx, cy, VW, VH, false);
      ctx.restore();
      if (F.pools && night > .25 && !winterOf(state)) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(40,190,222,${(.3 * night).toFixed(3)})`; ctx.fill(F.pools); // the pools lit from below
        if (pat) { pat.setTransform(new DOMMatrix().translate(t * 1.4, t * .8).scale(.5, .5)); ctx.fillStyle = pat; ctx.globalAlpha = .12 * night; ctx.fill(F.pools); } ctx.restore(); }
    },
  };
  const winterOf = state => state.season === 'winter';
  const isIce = (sc, x, y) => sc.ground[Math.floor(y / TS)]?.[Math.floor(x / TS)] === 'pond';
  const mixc = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k, 1];

  // ---- the sun's path: three soft bands one inside the other (screen, so it brightens without bleaching), then glitter ----
  // it starts at the far side of the water, on the sun's side (west in the evening), narrow and blazing, and comes across
  // to the near shore, wider and softer, as a sun path does
  function sunPath(g, s, F, cx, cy, VW, VH, t, L, kG, bands) { // bands: the soft light (true), or the glitter on it (false)
    const S = s.sun, west = S.x < .5, down = F.farY > F.nearY, sx = cx + (west ? .1 : .9) * VW, sy = F.farY + (down ? 10 : -10), ex = cx + (west ? .62 : .38) * VW, ey = F.nearY;
    const dx = ex - sx, dy = ey - sy, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len, c = S.c, k = S.k * kG;
    g.save(); g.globalCompositeOperation = 'screen'; if (bands) {
    if (L < 3) { const hot = g.createRadialGradient(sx, sy, 0, sx, sy, 240); hot.addColorStop(0, rgba(c, .75 * k)); hot.addColorStop(.3, rgba(c, .3 * k)); hot.addColorStop(1, rgba(c, 0)); g.fillStyle = hot; g.fillRect(sx - 240, sy - 240, 480, 480); } // the sun's own glare on the water
    const G = (a) => { const Gr = g.createLinearGradient(sx, sy, ex, ey); Gr.addColorStop(0, rgba(c, a)); Gr.addColorStop(.5, rgba(c, a * .6)); Gr.addColorStop(1, rgba(c, a * .25)); return Gr; };
    if (L < 2) for (const [w0, w1, a] of [[22, 120, .16], [10, 62, .2], [3, 22, .24]]) { g.fillStyle = G(a * k); g.beginPath(); g.moveTo(sx + nx * w0, sy + ny * w0); g.lineTo(ex + nx * w1, ey + ny * w1); g.lineTo(ex - nx * w1, ey - ny * w1); g.lineTo(sx - nx * w0, sy - ny * w0); g.closePath(); g.fill(); } g.restore(); return; }
    g.globalCompositeOperation = 'lighter'; const n = Math.round([220, 190, 110, 70][L] * Math.min(1, k * 1.6)), hi = new Path2D(), lo = new Path2D();
    for (let i = 0; i < n; i++) { const r = t * (1.6 + hash(i, 1, 71) * 1.4) + hash(i, 2, 71) * 7, m = Math.floor(r), ph = r - m, u = hash(i, m, 72), v = hash(i, m, 73) * 2 - 1, w = 8 + u * 58;
      const x = sx + dx * u + nx * v * Math.abs(v) * w, y = sy + dy * u + ny * v * Math.abs(v) * w, a = Math.sin(ph * Math.PI), sz = (.9 + hash(i, m, 74) * 2.4) * (.5 + u * .7);
      if (a < .3) continue; const P = a > .75 && Math.abs(v) < .4 ? hi : lo; P.rect(x - sz, y - .22, sz * 2, .44); if (P === hi && hash(i, m, 75) > .7) { P.moveTo(x, y - sz * .6); P.lineTo(x + .35, y); P.lineTo(x, y + sz * .6); P.lineTo(x - .35, y); P.closePath(); } }
    g.fillStyle = rgba([255, Math.min(244, c[1] + 26), Math.min(200, c[2] + 40)], Math.min(1, k * 1.5)); g.fill(hi); g.fillStyle = rgba(c, .6 * Math.min(1, k * 1.5)); g.fill(lo);
    g.restore(); }
  // ---- light dancing on open water by day: points of sun that wink on and off, each in its own patch of water ----
  function dance(g, sc, s, cx, cy, VW, VH, t, L, kG) {
    const C = 22, x0 = Math.floor(cx / C), x1 = Math.ceil((cx + VW) / C), y0 = Math.floor(cy / C), y1 = Math.ceil((cy + VH) / C), P = new Path2D(), pr = .34 * s.day * [1, 1, .7, .5][L] * kG;
    for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) { if (hash(i, j, 81) > pr) continue; const r = t * (1.1 + hash(i, j, 82)) + hash(i, j, 83) * 9, m = Math.floor(r), ph = r - m, a = Math.sin(ph * Math.PI); if (a < .35) continue;
      const x = (i + hash(i, m, 84)) * C + Math.sin(t * 1.3 + i) * 1.5, y = (j + hash(m, j, 85)) * C, sz = (.7 + hash(i, m, 86) * 1.5) * a; P.moveTo(x - sz, y); P.quadraticCurveTo(x, y - .55, x + sz, y); P.quadraticCurveTo(x, y + .2, x - sz, y); } // a curl of light on a ripple's back
    g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = `rgba(255,252,236,${(.55 * Math.min(1, s.day * 1.3)).toFixed(3)})`; g.fill(P); g.restore(); }

  // ---- reflections ----
  function reflect(g, sc, state, time, cx, cy, VW, VH, wx, items, refl, L, kk, s, winter) {
    const t = time / 1000, se = state.season, key = (winter ? 'w' : 's') + (sc._lid || 0), max = [26, 20, 12, 0][L], band = [4, 5, 7, 10][L];
    const a0 = (.52 - .2 * s.night) * (1 - Math.min(.6, (wx.rain || 0) * .7)) * (1 - Math.min(.55, Math.max(0, (wx.wind || 0) - .3) * .9)) * (1 - (wx.fog || 0) * .6) * kRef, wob = .35 + (wx.wind || 0) * 1.6;
    if (a0 < .04) return; const C = [], mx = cx + VW / 2, my = cy + VH / 2;
    for (const o of index(sc, winter).refl) { if (o.hidden) continue; if (o.x < cx - 300 || o.x > cx + VW + 60 || o.y < cy - 30 || o.y > cy + VH) continue;
      let r = o._rw; if (!r || r.k !== key) { const sp = objectSprite(o, se), H = -sp.oy, far = Math.min(H * .95, 150); let d = null;
        if (H > 10 && sp.w > 4) for (const fx of [.2, .5, .8]) { const dd = below(sc, o.x + sp.ox + sp.w * fx, o.y + 2, far, winter); if (dd != null && (d == null || dd < d)) d = dd; }
        r = o._rw = { k: key, d, H }; }
      if (r.d == null) continue; const sp = objectSprite(o, se); if (o.x + sp.ox > cx + VW || o.x + sp.ox + sp.w < cx) continue;
      C.push({ d2: Math.hypot(o.x - mx, o.y - my) + (o.kind === 'building' ? 60 : 0), src: sp.c, ps: sp.c.width / sp.w, X0: o.x + sp.ox, Y0: o.y + sp.oy, w: sp.w, h: sp.h, yb: o.y, d: r.d, len: Math.min(sp.h, o.kind === 'building' ? 110 : 80), seed: o.x * .37, b: o.kind === 'building' ? band * 1.6 : band }); }
    const dyn = [];
    for (const o of items) { if (!o.drawPerson || o.x == null || o.y == null || o.x < cx - 40 || o.x > cx + VW + 40 || o.y < cy - 10 || o.y > cy + VH + 6) continue; if (o.z < -1e4 || o.z > 1e6) continue;
      const d = below(sc, o.x, o.y + 1, 44, winter); if (d == null || (d < 4 && !o.feel)) continue; // someone in the water isn't reflected; a boat is
      dyn.push({ o, d, d2: Math.hypot(o.x - mx, o.y - my) }); }
    for (const r of refl || []) if (r.x > cx - 60 && r.x < cx + VW + 60 && r.y > cy - 10 && r.y < cy + VH + 10) dyn.push({ o: { x: r.x, y: r.y, drawPerson: r.draw }, d: 0, d2: Math.hypot(r.x - mx, r.y - my) });
    dyn.sort((p, q) => p.d2 - q.d2); C.sort((p, q) => p.d2 - q.d2);
    const nd = Math.min(dyn.length, SLOTS, [10, 8, 5, 0][L]), ns = Math.min(C.length, max - nd);
    if (nd) { const as = Math.round(Math.min(1.5, kk * .34) * 4) / 4, every = L ? 3 : 2; fn++; // SMOOTH: each redrawn every 2nd (3rd) frame: a reflection a frame behind is not to be seen
      for (let i = 0; i < nd; i++) { const { o, d } = dyn[i], A = slot(i, as), ag = A.getContext('2d'); if (!(Math.abs(o.x - (A._x ?? -1e9)) < 6 && Math.abs(o.y - A._y) < 6) || (fn + i) % every === 0) { A._x = o.x; A._y = o.y;
        ag.setTransform(1, 0, 0, 1, 0, 0); ag.globalAlpha = 1; ag.globalCompositeOperation = 'source-over'; ag.clearRect(0, 0, A.width, A.height);
        ag.setTransform(as, 0, 0, as, -as * (o.x - BX), -as * (o.y - BY)); try { o.drawPerson(ag, time); } catch (e) { /* a drawing that can't be mirrored is just not reflected */ } }
        C.push({ src: A, ps: as, X0: o.x - BX, Y0: o.y - BY, w: SW, h: BY, yb: o.y, d, len: 46, seed: i * 1.7 + o.x * .1, b: band, sx: 0, sy: 0 }); } }
    const streak = new Path2D(); let ns2 = 0;
    for (let i = 0; i < C.length; i++) { const c = C[i]; if (!c.sx && c.sx !== 0) { if (ns2 >= ns) continue; ns2++; }
      const K = Math.ceil(c.len / c.b); for (let k = Math.floor(c.d / c.b); k < K; k++) { const top = Math.max(c.Y0, c.yb - (k + 1) * c.b), bot = Math.min(c.yb, c.yb - k * c.b); if (bot <= top) continue;
        const a = a0 * Math.pow(1 - k * c.b / c.len, 1.25); if (a < .02) break; const dx = Math.sin(t * 2.1 + k * 1.3 + c.seed) * wob * (.15 + k * .22);
        g.setTransform(kk, 0, 0, -kk, kk * (dx - cx), kk * (2 * c.yb - cy)); g.globalAlpha = a; g.drawImage(c.src, (c.sx || 0), (c.sy || 0) + (top - c.Y0) * c.ps, c.w * c.ps, (bot - top) * c.ps, c.X0, top, c.w, bot - top); }
      const y0 = c.yb + Math.max(c.d, 2), span = Math.max(4, c.len - c.d); for (let q = 0; q < 3; q++) { const y = y0 + ((t * (3 + q) + q * 9.7 + c.seed) % span); streak.rect(c.X0 + c.w * .2 - 2, y, c.w * .6 + 4, .42); } }
    g.setTransform(kk, 0, 0, kk, -cx * kk, -cy * kk); g.globalAlpha = 1; g.fillStyle = `rgba(226,242,250,${(.22 * (1 - s.night)).toFixed(3)})`; g.fill(streak); }

  // ---- the swash on the sand, the lap along hard edges ----
  function foam(g, F, s, b, t, wx, L, cx, cy, VW, VH) {
    const lacy = L < 2, sheet = new Path2D(), wet = new Path2D(), sheen = L < 3 ? new Path2D() : null, rush = new Path2D(), back = new Path2D(), lip = lacy ? new Path2D() : null, lace = lacy ? new Path2D() : null, left = new Path2D(), lap = [new Path2D(), new Path2D(), new Path2D()];
    const blow = 1 + (wx.wind || 0) * .7 + (wx.storm || 0) * .6;
    const wave = (x, y, kind, o) => { const per = kind === 1 ? 7.4 : 4.8, D = (kind === 1 ? 9.5 : 3.4) * blow, ph = t / per + x * .0042 + Math.sin(x * .013 + y * .009) * .28, n = Math.floor(ph), u = ph - n;
      const A = D * (.55 + .45 * vn1(x / 110, n)), r = u < .3 ? Math.pow(Math.sin(u / .3 * Math.PI / 2), .8) : u < .4 ? 1 : Math.pow(1 - (u - .4) / .6, 1.6); o.f = A * r; o.A = A; o.u = u; o.n = n; };
    const W = {}, step = L >= 2 ? 2 : 1, wide = (q, n) => q + step < n ? q + step : q === n - 1 ? -1 : n - 1;
    let fr = new Float32Array(256);
    for (const ch of F.chains) { const bb = ch.bb; if (bb[2] < cx - 24 || bb[0] > cx + VW + 24 || bb[3] < cy - 24 || bb[1] > cy + VH + 24) continue;
      const p = ch.p, n = p.length / 4;
      if (ch.swash) { if (fr.length < n * 6) fr = new Float32Array(n * 6);
        for (let q = 0; q < n; q += step) { const x = p[q * 4], y = p[q * 4 + 1], nx = p[q * 4 + 2], ny = p[q * 4 + 3]; wave(x, y, ch.kind, W); fr[q * 6] = x + nx * W.f; fr[q * 6 + 1] = y + ny * W.f; fr[q * 6 + 2] = x + nx * W.A; fr[q * 6 + 3] = y + ny * W.A; fr[q * 6 + 4] = W.u; fr[q * 6 + 5] = W.n; }
        if (n - 1 > 0 && (n - 1) % step) { const q = n - 1, x = p[q * 4], y = p[q * 4 + 1], nx = p[q * 4 + 2], ny = p[q * 4 + 3]; wave(x, y, ch.kind, W); fr.set([x + nx * W.f, y + ny * W.f, x + nx * W.A, y + ny * W.A, W.u, W.n], q * 6); }
        const idx = []; for (let q = 0; q < n; q = wide(q, n)) { idx.push(q); if (q === n - 1) break; }
        // the sheet running up (shore forward, its edge back), the dark wet sand (its edge forward, the reach back), the sky on the wet sand
        sheet.moveTo(p[0], p[1]); for (const q of idx) sheet.lineTo(p[q * 4], p[q * 4 + 1]); for (let r = idx.length - 1; r >= 0; r--) sheet.lineTo(fr[idx[r] * 6], fr[idx[r] * 6 + 1]); sheet.closePath();
        wet.moveTo(fr[0], fr[1]); for (const q of idx) wet.lineTo(fr[q * 6], fr[q * 6 + 1]); for (let r = idx.length - 1; r >= 0; r--) wet.lineTo(fr[idx[r] * 6 + 2], fr[idx[r] * 6 + 3]); wet.closePath();
        if (sheen) { sheen.moveTo(p[0], p[1]); for (const q of idx) sheen.lineTo(p[q * 4], p[q * 4 + 1]); for (let r = idx.length - 1; r >= 0; r--) { const q = idx[r]; sheen.lineTo(p[q * 4] + p[q * 4 + 2] * 9, p[q * 4 + 1] + p[q * 4 + 3] * 9); } sheen.closePath(); }
        // the edge of the water: bright while it runs up, thinner as it slides back; the curl's shadow; lace behind it, and left at the top of the run
        for (let r = 0; r + 1 < idx.length; r++) { const a = idx[r], c = idx[r + 1], u = fr[a * 6 + 4];
          if (Math.hypot(fr[a * 6] - p[a * 4], fr[a * 6 + 1] - p[a * 4 + 1]) + Math.hypot(fr[c * 6] - p[c * 4], fr[c * 6 + 1] - p[c * 4 + 1]) < .5) continue;
          const P = u < .36 ? rush : back; P.moveTo(fr[a * 6], fr[a * 6 + 1]); P.lineTo(fr[c * 6], fr[c * 6 + 1]);
          if (lip && u < .3) { lip.moveTo(fr[a * 6] - p[a * 4 + 2], fr[a * 6 + 1] - p[a * 4 + 3]); lip.lineTo(fr[c * 6] - p[c * 4 + 2], fr[c * 6 + 1] - p[c * 4 + 3]); }
          if (lace) { const wn = fr[a * 6 + 5], sx = Math.round(p[a * 4] * 3); for (let i = 0; i < 3; i++) { const h = hash(sx, i, wn), d = .6 + hash(sx + 7, i, wn) * (u < .4 ? 2.6 : 4.5), x = fr[a * 6] + (fr[c * 6] - fr[a * 6]) * h - p[a * 4 + 2] * d, y = fr[a * 6 + 1] + (fr[c * 6 + 1] - fr[a * 6 + 1]) * h - p[a * 4 + 3] * d; lace.rect(x - .45, y - .2, .9, .4); }
            if (u > .42) for (let i = 0; i < 2; i++) { const h = hash(sx, 5 + i, wn); left.rect(fr[a * 6 + 2] + (fr[c * 6 + 2] - fr[a * 6 + 2]) * h - .5, fr[a * 6 + 3] + (fr[c * 6 + 3] - fr[a * 6 + 3]) * h - .2, 1, .4); } } } }
      else if (L < 3) { const o = ch.kind === 4 ? .6 : 1; for (let q = 0; q + 1 < n; q++) { const x0 = p[q * 4], y0 = p[q * 4 + 1], a = .5 + .5 * Math.sin(t * 1.4 + x0 * .09 + y0 * .05), P = lap[a < .33 ? 0 : a < .66 ? 1 : 2];
        P.moveTo(x0 - p[q * 4 + 2] * o, y0 - p[q * 4 + 3] * o); P.lineTo(p[q * 4 + 4] - p[q * 4 + 6] * o, p[q * 4 + 5] - p[q * 4 + 7] * o); } } }
    g.save();
    if (sheen) { const G = g.createLinearGradient(0, cy, 0, cy + VH); G.addColorStop(0, rgba(b[0], .34 * kSky)); G.addColorStop(.5, rgba(b[1], .26 * kSky)); G.addColorStop(1, rgba(b[2], .2 * kSky)); g.fillStyle = G; g.fill(sheen); } // the wet sand holds the sky
    g.fillStyle = 'rgba(92,66,44,.17)'; g.fill(wet); // drained, dark and glossy where the wave was
    const sc0 = mixc(b[1], [214, 242, 238], .55); g.fillStyle = rgba(sc0, .4); g.fill(sheet); // the thin sheet of water running up
    g.lineCap = 'round'; if (lip) { g.strokeStyle = 'rgba(24,64,76,.16)'; g.lineWidth = 1.1; g.stroke(lip); } // the curl's shadow under the lip
    g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 1.15; g.stroke(rush); g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = .7; g.stroke(back);
    if (lacy) { g.fillStyle = 'rgba(255,255,255,.72)'; g.fill(lace); g.fillStyle = 'rgba(255,255,255,.4)'; g.fill(left); }
    g.lineWidth = .5; for (let i = 0; i < 3; i++) { g.strokeStyle = `rgba(240,252,255,${(.16 + i * .14).toFixed(3)})`; g.stroke(lap[i]); }
    g.restore(); }

  // ---- night: stars, the moon's path, lamps and windows laid down the water, the lighthouse beam ----
  function stars(g, s, cx, cy, VW, VH, t, L) { const n = [120, 110, 60, 34][L], P = [new Path2D(), new Path2D(), new Path2D()];
    for (let i = 0; i < n; i++) { const x = cx + hash(i, 1, 91) * VW, y = cy + hash(i, 2, 91) * VH, tw = .5 + .5 * Math.sin(t * (1.3 + hash(i, 3, 91) * 2.2) + i * 2.7), big = hash(i, 4, 91) > .9, sz = big ? .75 : .42 + hash(i, 5, 91) * .3;
      const b = tw < .35 ? 0 : tw < .75 ? 1 : 2; P[b].rect(x - sz / 2, y - sz / 2, sz, sz); if (big && b === 2) { P[b].rect(x - sz * 1.8, y - .15, sz * 3.6, .3); P[b].rect(x - .15, y - sz * 1.8, .3, sz * 3.6); } }
    for (let b = 0; b < 3; b++) { g.fillStyle = `rgba(236,240,255,${((.25 + b * .3) * s.stars).toFixed(3)})`; g.fill(P[b]); } }
  function moonPath(g, s, F, cx, cy, VW, VH, t, L) {
    const m = s.moon, k = m.k, mx = cx + m.x * VW, my = clamp((F.bb[1] + F.bb[3]) / 2, cy + 12, cy + VH - 12), step = [2.2, 2.2, 3.2, 4][L], P = [new Path2D(), new Path2D()], col = [236, 236, 226];
    const G = g.createRadialGradient(mx, my, 0, mx, my, 80); G.addColorStop(0, rgba(col, .22 * k)); G.addColorStop(.35, rgba(col, .07 * k)); G.addColorStop(1, rgba(col, 0)); g.fillStyle = G; g.fillRect(mx - 80, my - 80, 160, 160);
    for (let y = cy - step, r = 0; y < cy + VH + step; y += step, r++) { const dist = Math.abs(y - my), fall = Math.exp(-dist * dist / (2 * 110 * 110)), w = 6 + dist * .14; if (fall < .05) continue;
      const n = Math.floor(t * 2.6 + hash(r, 1, 93) * 4), cnt = 1 + Math.floor(hash(r, n, 94) * 2.6);
      for (let q = 0; q < cnt; q++) { const v = hash(r, n + q * 7, 95) * 2 - 1, x = mx + v * Math.abs(v) * w + Math.sin(t * 1.7 + r * .6) * 1.2, len = (1.6 + hash(r, q, 96) * 5) * (1 - Math.abs(v) * .5), P0 = fall > .55 && Math.abs(v) < .5 ? P[1] : P[0]; P0.rect(x - len / 2, y, len, .55); } }
    g.fillStyle = rgba(col, .3 * k); g.fill(P[0]); g.fillStyle = rgba([250, 248, 236], .66 * k); g.fill(P[1]);
    // the moon itself, in its phase, wavering on the water: a little squashed, as a reflection is, and broken into slices by
    // the ripples, each sliding its own way
    const R = 4.4, kx = Math.cos(2 * Math.PI * m.phase), sl = R * .62 / 2;
    for (let q = 0; q < 4; q++) { const y0 = my - R * .62 + q * sl, off = Math.sin(t * 2.2 + q * 1.9) * (.5 + q * .3);
      g.save(); g.beginPath(); g.rect(mx - 14, y0 + .1, 28, sl - .2); g.clip(); g.translate(mx + off, my); g.scale(m.waxing ? 1 : -1, .62);
      g.fillStyle = rgba([150, 160, 190], .12 * k); g.beginPath(); g.arc(0, 0, R, 0, 7); g.fill(); // the dark of it, faintly
      g.fillStyle = rgba([255, 250, 232], .8 * k); g.beginPath(); g.arc(0, 0, R, -Math.PI / 2, Math.PI / 2, false); g.ellipse(0, 0, R * Math.abs(kx), R, 0, Math.PI / 2, -Math.PI / 2, kx > 0); g.fill(); g.restore(); } }
  function streaks(g, sc, state, s, cx, cy, VW, VH, t, winter, L) {
    const night = s.night, warm = new Path2D(), soft = new Path2D(); let n = 0; const glows = [];
    const add = (x, my, len, w, seed) => { if (my < cy - len || my > cy + VH + len || x < cx - 20 || x > cx + VW + 20 || !isWater(sc, x, my, winter)) return false; n++;
      for (let y = my - len * .35, r = 0; y < my + len; y += L >= 2 ? 2.8 : 1.9, r++) { if (hash(r, Math.floor(t * 2 + seed), 98) < .22) continue; const f = 1 - Math.abs(y - my) / len, ww = w * (.5 + hash(r, Math.floor(t * 3 + seed), 97)) * (.6 + .4 * f), x0 = x + Math.sin(t * 2.3 + r * .7 + seed) * 1.3; (f > .55 ? warm : soft).rect(x0 - ww / 2, y, ww, .6); } return true; };
    for (const Lt of sc.lights) { if (Lt.kind === 'window' || Lt.off || (Lt.seasons && !Lt.seasons.includes(state.season))) continue;
      const base = Lt.base ?? Lt.y + (Lt.kind === 'lamp' ? 34 : 8), my = 2 * base - Lt.y; if (add(Lt.x, my, 40, 4.5, Lt.x)) glows.push([Lt.x, my, Lt.c.join(',')]); }
    for (const o of index(sc, winter).refl) { if (o.kind !== 'building' || !o.glows || !o._rw || o._rw.d == null || o._rw.d > 110) continue; if (o.x > cx + VW + 20 || o.x + o.b.w * TS < cx - 20) continue;
      o.glows.forEach((gw, i) => { const lit = gw.k === 'neon' || gw.k === 'lamp' || gw.k === 'stained' || hash(i, o.x | 0, state.day || 0) > .32; if (!lit) return; const X = o.x + gw.x + gw.w / 2, my = 2 * o.y - (o.y + gw.y + gw.h / 2); add(X, my, 26, Math.max(2.5, gw.w * .8), i * 3.1); }); }
    if (!n) return; g.fillStyle = `rgba(255,178,96,${(.34 * night).toFixed(3)})`; g.fill(soft); g.fillStyle = `rgba(255,212,146,${(.6 * night).toFixed(3)})`; g.fill(warm); if (L >= 2) return;
    for (const [x, y, c] of glows) { g.save(); g.translate(x, y); g.scale(1, .5); const G = g.createRadialGradient(0, 0, 0, 0, 0, 16); G.addColorStop(0, `rgba(${c},${(.3 * night).toFixed(3)})`); G.addColorStop(1, `rgba(${c},0)`); g.fillStyle = G; g.fillRect(-16, -16, 32, 32); g.restore(); } }
  function beamOnWater(g, o, t, a, cx, cy, VW, VH, cone) { // cone: the light lying on the water (true), or its glitter (false)
    const x = o.x, y = o.y - BEAM.h, ang = beamAngle(t), dx = Math.cos(ang), dy = Math.sin(ang) * .62, nx = -dy, ny = dx, len = BEAM.len, w = BEAM.w;
    if (cone) { const G = g.createLinearGradient(x, y, x + dx * len, y + dy * len); G.addColorStop(0, `rgba(255,240,196,${(.2 * a).toFixed(3)})`); G.addColorStop(.5, `rgba(255,240,196,${(.08 * a).toFixed(3)})`); G.addColorStop(1, 'rgba(255,240,196,0)'); g.fillStyle = G;
    g.beginPath(); g.moveTo(x + nx * 2, y + ny * 2); g.lineTo(x + dx * len + nx * w, y + dy * len + ny * w); g.lineTo(x + dx * len - nx * w, y + dy * len - ny * w); g.lineTo(x - nx * 2, y - ny * 2); g.closePath(); g.fill(); return; }
    const P = new Path2D(); for (let i = 0; i < 60; i++) { const m = Math.floor(t * 4 + hash(i, 1, 98) * 3), u = .04 + hash(i, m, 99) * .9, v = (hash(m, i, 99) * 2 - 1) * w * u, px = x + dx * len * u + nx * v, py = y + dy * len * u + ny * v;
      if (px < cx || px > cx + VW || py < cy || py > cy + VH) continue; const sz = 1 + hash(i, m, 100) * 2.4; P.rect(px - sz, py - .25, sz * 2, .5); }
    g.fillStyle = `rgba(255,246,214,${(.7 * a).toFixed(3)})`; g.fill(P); }
  return api;
}
