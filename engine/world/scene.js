// Scenes: the outdoor world and every room, built from data.
// A scene has a ground grid, a solid grid, objects (sprites drawn depth-sorted with people),
// doors, lights, windows and named spots. Outdoor scenes come from a map description
// (ground shapes, buildings, props); interiors come from a text layout plus furniture.
import { TS, hash, shade, mix, rgba } from '../core/util.js';
import { GROUND, computeShore, paintChunk, paintChunkSteps, CH } from '../render/ground.js';
import { PROPS } from '../render/props.js';
import { drawBuilding, buildingSize } from '../render/buildings.js';
import { FURNITURE, DECOR, FACE_CAP, wallDecor } from '../render/furniture.js';
import { ink, sprite, R, vgradFill, courses, rrect } from '../render/paint.js';
import { smoothPts, rasterShape, indexShapes } from './shapes.js'; // MAP: curved, organic ground shapes
import { drawRun } from '../render/runs.js'; // MAP: hedges and fences along curves

export function blankScene(id, w, h, opts = {}) {
  return { id, w, h, ground: Array.from({ length: h }, () => new Array(w).fill(opts.fill || 'grass')), solid: Array.from({ length: h }, () => new Array(w).fill(false)),
    objects: [], doors: [], lights: [], windows: [], spots: {}, decals: [], labels: [], zones: [], chunks: new Map(), ...opts };
}
const block = (sc, x, y, w, h, v = true) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (sc.solid[j] && i >= 0 && i < sc.w) sc.solid[j][i] = v; };

// ---------------- outdoor ----------------
// map = { w, h, fill, ground: [ops], buildings: [...], props: [...], scatter: [...], labels: [...] }
// ground ops: ['rect', type, x, y, w, h] | ['ellipse', type, cx, cy, rx, ry] | ['path', type, [[x,y],...], width] | ['line', ...]
export function buildOutdoor(map, world) {
  const sc = blankScene(map.id || 'outside', map.w, map.h, { fill: map.fill || 'grass', outdoor: true, name: map.name });
  // MAP: `under` is the ground beneath the smooth vector shapes (what shows outside a curved road's edge in its tiles)
  const under = sc.under = sc.ground.map(r => r.slice()), shapes = [], cut = new Int32Array(sc.w * sc.h);
  const set = (x, y, t) => { if (x >= 0 && y >= 0 && x < sc.w && y < sc.h) { sc.ground[y][x] = under[y][x] = t; cut[y * sc.w + x] = shapes.length; } };
  const setVec = (x, y, t) => { if (x >= 0 && y >= 0 && x < sc.w && y < sc.h) sc.ground[y][x] = t; };
  for (const op of map.ground) {
    const [k, t] = op;
    if (k === 'curve' || k === 'blob') { addShape(op, sc, shapes, set, setVec); continue; } // ==== MAP ====
    if (k === 'rect') { const [, , x, y, w, h] = op; for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) set(i, j, t); }
    else if (k === 'ellipse') { const [, , cx, cy, rx, ry] = op; for (let j = Math.floor(cy - ry); j <= cy + ry; j++) for (let i = Math.floor(cx - rx); i <= cx + rx; i++) if (((i + .5 - cx) / rx) ** 2 + ((j + .5 - cy) / ry) ** 2 <= 1) set(i, j, t); }
    else if (k === 'path') { const [, , pts, wd = 2] = op; for (let s = 0; s < pts.length - 1; s++) { const [x0, y0] = pts[s], [x1, y1] = pts[s + 1], n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 2 + 1; for (let q = 0; q <= n; q++) { const x = x0 + (x1 - x0) * q / n, y = y0 + (y1 - y0) * q / n; for (let j = 0; j < wd; j++) for (let i = 0; i < wd; i++) set(Math.round(x - wd / 2 + i), Math.round(y - wd / 2 + j), t); } } }
    else if (k === 'wavy') { // a band whose edge wanders (shorelines): ['wavy', type, y0, y1, amp, seed] fills from y0 (+wave) to y1
      const [, , y0, y1, amp = 2, seed = 1] = op; for (let i = 0; i < sc.w; i++) { const e = Math.round(y0 + Math.sin(i * .11 + seed) * amp + Math.sin(i * .037 + seed * 2) * amp * 1.4); for (let j = Math.min(e, y1); j <= Math.max(e, y1); j++) set(i, j, t); } }
  }
  if (map.roadLines) sc.roadLines = map.roadLines;
  if (shapes.length) sc.vec = { shapes, tiles: indexShapes(shapes, sc.w, sc.h, cut) }; // MAP
  if (map.canopy) sc.canopy = true; // MAP: the trees shade the ground
  computeShore(sc);
  // water: you can swim near the shore; beyond that the sea is too far out
  for (let y = 0; y < sc.h; y++) for (let x = 0; x < sc.w; x++) { const g = GROUND[sc.ground[y][x]]; if (g && !g.walk && !(g.swim && sc.distLand[y * sc.w + x] <= 5)) sc.solid[y][x] = true; }
  // buildings
  for (const b of map.buildings || []) addBuilding(sc, b);
  // props, then scatter (generated props placed by rule, skipping anything occupied)
  for (const p of map.props || []) addProp(sc, p);
  for (const r of map.runs || []) addRun(sc, r); // MAP: hedges, fences, walls along curves, with gaps to slip through
  for (const s of map.scatter || []) scatter(sc, s);
  // MAP: what only comes out now and then (the market on its day): added hidden and walk-through; shown by the map's tick
  for (const m of map.markets || []) for (const p of m.props || []) { const o = addProp(sc, { ...p, walk: true }); if (o) { o.hidden = true; o.market = m; o.foot = PROPS[p.t] && (typeof PROPS[p.t].foot === 'function' ? PROPS[p.t].foot(p) : PROPS[p.t].foot); } }
  if (map.viewpoints) sc.viewpoints = map.viewpoints;
  for (const l of map.labels || []) sc.labels.push(l);
  for (const z of map.zones || []) sc.zones.push(z);
  Object.assign(sc.spots, map.spots || {});
  return sc;
}

export function addBuilding(sc, b) {
  const { W, top } = buildingSize(b);
  block(sc, b.x, b.y, b.w, b.d);
  if (b.wing?.back) { const ww = b.wing.w, x0 = b.wing.side === 'left' ? b.x : b.x + b.w - ww; block(sc, x0, b.y + b.d - b.wing.back, ww, b.wing.back, false); } // MAP: the strip in front of a set-back wing is open
  const anchorX = b.x * TS, anchorY = (b.y + b.d) * TS;
  const obj = { kind: 'building', id: b.id, b, x: anchorX, y: anchorY, z: anchorY, name: b.name, desc: b.desc, glows: [],
    paint(se) { let glows; const sp = sprite(W + 40, top + 20, g => { g.translate(20, top + 6); glows = drawBuilding(g, b, se).glows; }, -20, -top - 6); obj.glows = glows; return sp; } };
  sc.objects.push(obj);
  // doors: an opening in the solid footprint, a trigger just below it
  for (const d of (b.doors || (b.door ? [b.door] : []))) {
    const dx = b.x + d.dx, bk = b.wing?.back && (b.wing.side === 'left' ? d.dx < b.wing.w : d.dx >= b.w - b.wing.w) ? b.wing.back : 0, by = b.y + b.d - bk; sc.solid[by - 1][dx] = true; // MAP: a door in a set-back wing
    sc.doors.push({ x: dx, y: by, w: 1, h: 1, to: d.to || b.home, at: d.at || 'A', name: b.name, building: b.id, outsideOf: true, label: d.label });
    sc.spots[`door:${b.id}${d.at && d.at !== 'A' ? ':' + d.at : ''}`] = [dx, by];
  }
  if (b.label !== false && b.name) sc.labels.push({ text: b.name, x: b.x + b.w / 2, y: b.y - 1, building: b.id });
  return obj;
}

const SHARED = new Map(); // MAP: sprites shared by look (key from the prop kind's `share`)
export function addProp(sc, p) {
  const def = PROPS[p.t]; if (!def) { console.warn('no prop', p.t); return; }
  const foot = typeof def.foot === 'function' ? def.foot(p) : def.foot;
  const [bw, bh] = def.box(p);
  // anchor: base centre of the footprint, or bottom-left for segments
  const seg = def.segment || def.anchor === 'left' || def.anchor === 'bottom';
  const ax = seg ? p.x * TS : (p.x + (foot ? foot[0] / 2 : .5)) * TS, ay = (p.y + (foot ? foot[1] : 1)) * TS - (def.segment ? 0 : 2);
  if (foot && !p.walk) block(sc, p.x, p.y + (def.segment ? 0 : foot[1] - 1), foot[0], def.segment ? foot[1] : 1);
  if (def.deep && !p.walk) block(sc, Math.floor(p.x), Math.floor(p.y) - def.deep + 1, foot ? foot[0] : 1, def.deep); // MAP: a kiosk is deeper than one row
  const ox = seg ? -8 : -bw / 2, oy = -bh + 6;
  const obj = { kind: 'prop', t: p.t, p, x: ax, y: ay, z: def.flat ? ay - 1000 : ay, flat: !!def.flat, name: p.name, desc: p.desc, seatH: p.seatH ?? def.seatH, perch: def.perch, // DUTIES: a high seat (a lifeguard's chair). SEATED: how high its seat is (people.js seatFit)
    paint(se) { return sprite(bw, bh + 8, g => { g.translate(-ox, -oy); def.draw(g, p, se); }, ox, oy); } };
  const key = def.share?.(p); if (key) { obj.paint = se => { const k = key + '|' + se; let sp = SHARED.get(k); if (!sp) { sp = sprite(bw, bh + 8, g => { g.translate(-ox, -oy); def.draw(g, p, se); }, ox, oy); SHARED.set(k, sp); } return sp; }; } // MAP: the woods' trees share a few paintings
  if (p.acts) obj.f = { id: p.id || `${p.t}@${p.x},${p.y}`, acts: p.acts, x: p.x, y: p.y, w: foot ? foot[0] : 1, d: 1 }; // MAP: things outdoors you can do something with (data/SCHEMA.md "acts")
  sc.objects.push(obj);
  if (def.light) sc.lights.push({ x: ax, y: ay + def.light.y, r: def.light.r, c: def.light.c, kind: def.light.kind || 'lamp', night: true });
  if (def.seat || p.seat) sc.spots[p.id || `${p.t}@${p.x},${p.y}`] = def.chair ? [p.x + def.chair[0], p.y, p.seat || def.seat, def.chair[1]] /* SEATED: on its chair, facing the table, not in the table */ : [p.x + (foot ? foot[0] / 2 - .5 : 0), p.y, p.seat || def.seat];
  return obj;
}

// ==== MAP ==== ------------------------------------------------------------------------------------------------
// ['curve', type, [[x, y], ...], width, opts]: a smooth line (a road, a lane, a trail, a stream, a boardwalk), in
// tiles; opts: { line: 'centre'|'double', kerb, edges, walk: sidewalk width each side (walkType), amp: wobble of
// the edge, vec: false to lay it on the tiles only, minR, connect, cap: 'butt' for square ends (a bridge's deck) }. ['blob', type, [[x, y], ...], opts]: a smooth
// closed shape (a lawn, a cove, a pond, a terrace, a square). Hard grounds are also kept as vectors (exact edges).
const VEC = new Set(['road', 'path', 'gravel', 'terrace', 'trail', 'boardwalk', 'dock', 'bridge', 'steps', 'cobble', 'flag', 'stream', 'ford']);
const BRIDGING = new Set(['boardwalk', 'dock', 'bridge', 'ford', 'steps']);
function addShape(op, sc, shapes, set, setVec) {
  const [k, type, pts] = op, line = k === 'curve', width = line ? op[3] : 0, o = (line ? op[4] : op[3]) || {};
  if (line && o.walk) addShape(['curve', o.walkType || 'path', pts, width + o.walk * 2, { kerb: false, grassEdge: o.grassEdge }], sc, shapes, set, setVec); // the sidewalks under it
  const vec = o.vec ?? VEC.has(type), sh = { type, kind: line ? 'line' : 'poly', pts: smoothPts(pts, !line, o.step || 3), hw: width * TS / 2, amp: o.amp ?? (type === 'trail' ? 1.6 : type === 'stream' ? 1.4 : 0), ns: o.ns, seed: o.seed, opts: o,
    minR: o.minR ?? (BRIDGING.has(type) ? Math.max(width * TS / 2, 9) : 0), connect: o.connect ?? (BRIDGING.has(type) || type === 'stream') };
  rasterShape(sh, sc.w, sc.h, vec ? setVec : set);
  if (vec) shapes.push(sh);
}
// a run of hedge, picket, stone wall, split rail or rope along a curve; gaps ([x, y, r] tiles) left open
function addRun(sc, r) {
  const P = r.sharp ? densify(r.pts, 2) : smoothPts(r.pts, !!r.closed, 2), n = P.length / 2, gaps = r.gaps || []; // sharp: straight sides and corners (a field's rails)
  const open = (x, y) => gaps.some(([gx, gy, gr = 1]) => Math.hypot(x / TS - gx, y / TS - gy) <= gr);
  let piece = [];
  const flush = () => { if (piece.length >= 4) addRunPiece(sc, r, piece); piece = []; };
  for (let i = 0; i < n; i++) { const x = P[i * 2], y = P[i * 2 + 1];
    if (open(x, y)) { flush(); continue; }
    if (r.solid !== false) { const tx = Math.floor(x / TS), ty = Math.floor((y - 1) / TS); if (sc.solid[ty] && tx >= 0 && tx < sc.w) sc.solid[ty][tx] = true; }
    piece.push(x, y); if (piece.length >= 52) { const lx = piece[piece.length - 2], ly = piece[piece.length - 1]; addRunPiece(sc, r, piece); piece = [lx, ly]; } }
  flush();
}
function densify(pts, step) { const out = []; for (let i = 0; i < pts.length - 1; i++) { const [ax, ay] = pts[i], [bx, by] = pts[i + 1], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) * TS / step)); for (let k = 0; k < n; k++) out.push((ax + (bx - ax) * k / n) * TS, (ay + (by - ay) * k / n) * TS); } const l = pts[pts.length - 1]; out.push(l[0] * TS, l[1] * TS); return out; }
function addRunPiece(sc, r, pts) {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (let i = 0; i < pts.length; i += 2) { x0 = Math.min(x0, pts[i]); x1 = Math.max(x1, pts[i]); y0 = Math.min(y0, pts[i + 1]); y1 = Math.max(y1, pts[i + 1]); }
  const h = r.h || ({ hedge: 18, picket: 10, stone: 7, rail: 11, rope: 8 }[r.kind] || 12), pad = 8, local = pts.map((v, i) => (i % 2 ? v - y1 : v - x0)), seed = Math.round(x0 * 7 + y0);
  const W = x1 - x0 + pad * 2, Ht = y1 - y0 + h + pad * 2;
  const obj = { kind: 'prop', t: 'run', p: { ...r, x: x0 / TS, y: y1 / TS }, x: x0, y: y1, z: y1, name: r.name, desc: r.desc, pts: local, runH: h, runW: x1 - x0, runD: y1 - y0, // SHADE: its shape, for the sun's shadow (render/shade.js)
    paint(se) { return sprite(W, Ht, g => { g.translate(pad, Ht - pad); drawRun(g, r, local, se, seed); }, -pad, -Ht + pad); } };
  sc.objects.push(obj);
}
// ==== /MAP ====
function free(sc, x, y, w = 1, h = 1) { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (j < 0 || i < 0 || j >= sc.h || i >= sc.w || sc.solid[j][i]) return false; return true; }
// SENSE: is any made ground (a road, a sidewalk, a drive) within [side, up, down] tiles of (x, y)?
const MADE = new Set(['road', 'path', 'gravel', 'cobble', 'flag', 'terrace', 'bridge', 'steps', 'boardwalk', 'dock']);
function nearMade(sc, x, y, [side, up, down = side], of) { const set = of ? new Set(of) : MADE;
  for (let j = y - up; j <= y + down; j++) for (let i = x - side; i <= x + side; i++) if (set.has(sc.ground[j]?.[i])) return true; return false; }
// scatter: { t, on: ['grass'], area: [x,y,w,h], n, every, seed, params, clear: [side, up, down] (tiles kept free of made ground) }
function scatter(sc, s) {
  const [ax, ay, aw, ah] = s.area || [0, 0, sc.w, sc.h], seed = s.seed || 7, n = s.n || 20;
  // SENSE: ground cover (grass, flowers, reeds you walk through) keeps a tile clear round anything placed by hand: a stand and the
  // spot behind it where someone works, a towel, a bench; nobody serves from, or lies in, a clump of dune grass
  const made = s.walk ? sc.objects.filter(o => o.kind === 'prop' && o.p && !o.p._sc && o.p.x >= ax - 6 && o.p.x <= ax + aw + 6 && o.p.y >= ay - 3 && o.p.y <= ay + ah + 3) : [];
  const nearHand = (x, y) => made.some(o => { const w = o.p.w || PROPS[o.p.t]?.foot?.[0] || 1; return x >= Math.floor(o.p.x) - 1 && x <= Math.ceil(o.p.x + w) && y >= Math.floor(o.p.y) - 1 && y <= Math.ceil(o.p.y) + 1; });
  let placed = 0;
  for (let i = 0; i < n * 8 && placed < n; i++) {
    const x = ax + Math.floor(hash(i, seed, 1) * aw), y = ay + Math.floor(hash(i, seed, 2) * ah);
    if (s.on && !s.on.includes(sc.ground[y]?.[x])) continue;
    if (!free(sc, x - (s.gap || 0), y - (s.gap || 0), 1 + (s.gap || 0) * 2, 1 + (s.gap || 0) * 2)) continue;
    if (made.length && nearHand(x, y)) continue;
    if (s.clear && nearMade(sc, x, y, s.clear, s.clearOf)) continue; // SENSE: trees stand back from the roads they line (the canopy is above the trunk: more room up)
    const p = { t: s.t, x, y, seed: i + seed, ...(typeof s.params === 'function' ? s.params(i, x, y) : s.params || {}) };
    if (s.walk) p.walk = true; p._sc = 1;
    addProp(sc, p); placed++;
  }
}

// ---------------- interiors ----------------
const FLOOR_CH = { '.': null, o: 'oak', h: 'herringbone', p: 'pine', k: 'dark_wood', m: 'marble', c: 'checker', t: 'tile', r: 'terracotta', a: 'carpet', n: 'concrete', s: 'sisal', l: 'linoleum', g: 'gravel', w: 'pool', e: 'terrace', b: 'boardwalk' };
export function buildInterior(home, world, ov) {
  if (ov) home = applyOverrides(home, ov); // the player's own changes to their home (build mode)
  const L = home.layout, H = L.length, W = Math.max(...L.map(r => r.length));
  const sc = blankScene(home.id, W, H, { fill: 'void', inside: true, name: home.name, home, wallH: 2, owner: home.owner, floorColor: home.floorColor });
  const legend = { ...FLOOR_CH, ...(home.legend || {}) };
  const base = home.floor || 'oak';
  sc.wallTiles = Array.from({ length: H }, () => new Array(W).fill(false));
  sc.exits = {};
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const ch = L[y][x] || ' ';
    if (ch === '#' || ch === ' ' || ch === 'W') { sc.ground[y][x] = 'void'; sc.solid[y][x] = true; sc.wallTiles[y][x] = ch !== ' '; if (ch === 'W') sc.windows.push({ tx: x, ty: y }); continue; }
    if (ch === 'd') { sc.ground[y][x] = base; sc.doorway = sc.doorway || []; sc.doorway.push([x, y]); continue; }
    if (/[A-Z]/.test(ch)) { // an exit: walk onto it to leave
      sc.ground[y][x] = base; (sc.exits[ch] ||= []).push([x, y]); continue;
    }
    sc.ground[y][x] = legend[ch] || base;
    if (ch === 'w') sc.solid[y][x] = true;
  }
  sc.structural = sc.solid.map(r => r.slice()); // walls, windows and water only: what build mode places furniture against
  // rooms: flood fill floor areas (doorways and exits split rooms)
  const roomAt = Array.from({ length: H }, () => new Array(W).fill(-1)), isDoorway = (x, y) => L[y][x] === 'd' || /[A-Z]/.test(L[y][x] || '');
  sc.rooms = [];
  for (const r of home.rooms || []) {
    const [sx, sy] = r.at, id = sc.rooms.length, q = [[sx, sy]]; roomAt[sy][sx] = id;
    while (q.length) { const [x, y] = q.pop(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H || roomAt[ny][nx] >= 0 || sc.wallTiles[ny][nx] || L[ny][nx] === ' ') continue; roomAt[ny][nx] = id; if (!isDoorway(nx, ny)) q.push([nx, ny]); } }
    sc.rooms.push({ ...r, id });
    if (r.floor) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (roomAt[y][x] === id && !isDoorway(x, y) && L[y][x] === '.') sc.ground[y][x] = r.floor;
  }
  sc.roomAt = roomAt;
  sc.roomOf = (tx, ty) => sc.rooms[roomAt[ty]?.[tx]] || null;
  // the walls: painted faces above floors, dark caps on top, window glass and doorway frames
  sc.decals.push(wallLayer(sc, home));
  // furniture and things
  for (const f of home.furniture || []) addFurniture(sc, f);
  for (const d of home.decor || []) { sc.decals.push(wallThing(sc, d)); const dd = DECOR[d.t] || {}; if (d.name || dd.name) (sc.looks ||= []).push({ kind: 'decor', t: d.t, f: d, x: d.x * TS, y: d.y * TS, name: d.name || dd.name, desc: d.desc || dd.desc }); } // a thing on the wall you can look at
  // a bed or chair whose usual standing tile (just in front) is blocked is reached from beside it instead
  for (const f of home.furniture || []) { const w = f.w || 1, d = f.d || 1; for (const id of [f.id, ...(f.alias || [])].filter(Boolean)) { const sp = sc.spots[id]; if (!sp || sp[3] || sc.solid[sp[1]]?.[sp[0]] === false) continue;
    const ring = []; for (let y = f.y - 1; y <= f.y + d; y++) for (let x = f.x - 1; x <= f.x + w; x++) if ((y === f.y - 1 || y === f.y + d || x === f.x - 1 || x === f.x + w) && sc.solid[y]?.[x] === false) ring.push([x, y, Math.abs(y - (f.y + d)) + Math.abs(x - (f.x + w / 2))]);
    ring.sort((p, q) => p[2] - q[2]); if (ring[0]) sc.spots[id] = [ring[0][0], ring[0][1], sp[2]]; } }
  Object.assign(sc.spots, home.spots || {});
  return sc;
}

// wall paper patterns, painted on a face from y0 (top) to y1 (floor line)
export function paintWall(g, X, y0, Y1, w, wall) { paper(g, X, y0, Y1, w, wall); } // a swatch of wall, for pickers
function paper(g, X, y0, Y1, w, wall) {
  const c = wall.c || '#efe6d6', c2 = wall.c2 || shade(c, .85), kind = wall.paper || 'plain', hgt = Y1 - y0;
  g.fillStyle = vgradFill(g, y0, Y1, shade(c, 1.04), shade(c, .9)); g.fillRect(X, y0, w, hgt);
  if (kind === 'stripe') { g.fillStyle = rgba(c2, .55); for (let x = X; x < X + w; x += 4) g.fillRect(x, y0, 1.6, hgt); }
  else if (kind === 'toile' || kind === 'floral' || kind === 'chintz') { for (let y = y0 + 2; y < Y1 - 6; y += 6) for (let x = X + ((y / 6 | 0) % 2 ? 3 : 0); x < X + w; x += 6) { g.fillStyle = rgba(c2, kind === 'toile' ? .5 : .75); g.beginPath(); g.arc(x + 1.5, y + 1.5, kind === 'chintz' ? 1.3 : 1, 0, 7); g.fill(); if (kind !== 'toile') { g.fillStyle = rgba('#5f8a54', .6); g.fillRect(x + 2.4, y + 2, 1.2, .6); } } }
  else if (kind === 'grasscloth') { for (let x = X; x < X + w; x += .8) { g.fillStyle = rgba(shade(c, .9 + hash(x * 10 | 0, 3, 3) * .15), .5); g.fillRect(x, y0, .5, hgt); } }
  else if (kind === 'shiplap' || kind === 'boards') { for (let y = y0; y < Y1; y += 3) { g.fillStyle = rgba(shade(c, .8), .6); g.fillRect(X, y, w, .4); } }
  else if (kind === 'tile') { for (let y = y0; y < Y1; y += 2.6) for (let x = X + ((y / 2.6 | 0) % 2 ? 2.6 : 0); x < X + w; x += 5.2) { g.strokeStyle = rgba(shade(c, .82), .6); g.lineWidth = .3; g.strokeRect(x, y, 5.2, 2.6); } }
  else if (kind === 'brick') courses(g, X, y0, w, hgt, c, 2.2, { tile: 5, jitter: .12, line: shade(c, .7) });
  else if (kind === 'velvet') { for (let x = X; x < X + w; x += 3) { g.fillStyle = rgba(shade(c, .8), .35); g.fillRect(x, y0, 1.4, hgt); } }
  else if (kind === 'glass') { g.fillStyle = vgradFill(g, y0, Y1, '#bcd6e6', '#7fa0bc'); g.fillRect(X, y0 + 2, w, hgt - 6); g.fillStyle = 'rgba(255,255,255,.3)'; for (let x = X; x < X + w; x += 12) { g.fillRect(x + 2, y0 + 3, 2, hgt - 8); } g.fillStyle = '#2a2a2e'; for (let x = X; x < X + w; x += 16) g.fillRect(x, y0 + 2, .8, hgt - 6); }
  else if (kind === 'concrete') { for (let i = 0; i < w * hgt / 20; i++) { g.fillStyle = rgba(shade(c, .9), .3); g.fillRect(X + hash(i, 1, 4) * w, y0 + hash(i, 2, 4) * hgt, 1, 1); } }
  else if (kind === 'stone') courses(g, X, y0, w, hgt, c, 4, { tile: 8, jitter: .1, line: shade(c, .78) });
  // wainscot / panelling on the lower third, a chair rail, a skirting board, a crown moulding
  if (wall.panel || kind === 'panel') { const py = Y1 - hgt * .4; g.fillStyle = wall.panelC || '#f6f2ea'; g.fillRect(X, py, w, Y1 - py); for (let x = X + 2; x < X + w - 3; x += 8) { g.strokeStyle = rgba(shade(wall.panelC || '#f6f2ea', .8), .8); g.lineWidth = .4; g.strokeRect(x, py + 2, 6, Y1 - py - 5); } g.fillStyle = shade(wall.panelC || '#f6f2ea', 1.02); g.fillRect(X, py - .8, w, 1.4); }
  if (kind !== 'glass') { g.fillStyle = wall.trim || '#f6f2ea'; g.fillRect(X, Y1 - 2.2, w, 2.2); g.fillStyle = 'rgba(0,0,0,.15)'; g.fillRect(X, Y1 - .4, w, .4); g.fillStyle = wall.trim || '#f6f2ea'; g.fillRect(X, y0, w, 1.4); }
}

function wallLayer(sc, home) {
  const W = sc.w, H = sc.h, wt = sc.wallTiles, walkable = (x, y) => y >= 0 && y < H && x >= 0 && x < W && !wt[y][x] && (home.layout[y][x] || ' ') !== ' ';
  const capC = home.cap || '#3a3032';
  // a doorway through a side wall (walls above and below it) shows no wall face above it, only the wall top
  const vDoor = (x, y) => (home.layout[y] || '')[x] === 'd' && wt[y - 1]?.[x] && wt[y + 1]?.[x];
  return { x: 0, y: 0, w: W * TS, h: H * TS, draw(g, se) {
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (!wt[y][x]) continue;
      const X = x * TS, Y = y * TS;
      // a face: this wall tile has floor directly below (or one more wall tile, then floor)
      const below1 = walkable(x, y + 1) && !vDoor(x, y + 1), below2 = !below1 && !vDoor(x, y + 1) && wt[y + 1]?.[x] && walkable(x, y + 2) && !vDoor(x, y + 2);
      if (below1 || below2) {
        const floorY = (below1 ? y + 1 : y + 2) * TS, room = sc.roomOf(x, below1 ? y + 1 : y + 2), wall = { ...(home.wall || {}), ...(room?.wall || {}) };
        const top = below1 ? Y - (wt[y - 1]?.[x] ? 0 : 0) : Y;
        paper(g, X, top, below1 ? Y + TS : Y + TS, TS, wall);
        if (below2) { /* upper half of a two-row face continues on the next tile */ }
        continue;
      }
      // wall seen from above: the cap, with a soft lip where it meets a face or the floor
      g.fillStyle = capC; g.fillRect(X, Y, TS, TS);
      g.fillStyle = shade(capC, 1.25); if (walkable(x, y - 1)) g.fillRect(X, Y, TS, 1.6);
      if (walkable(x - 1, y)) { g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(X, Y, 1, TS); } if (walkable(x + 1, y)) { g.fillStyle = shade(capC, 1.3); g.fillRect(X + TS - 1, Y, 1, TS); }
    }
    // faces split over two rows were painted per tile: re-paint whole faces so wallpaper runs top to bottom
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (!wt[y][x] || !walkable(x, y + 1) || vDoor(x, y + 1) || !wt[y - 1]?.[x]) continue;
      const room = sc.roomOf(x, y + 1), wall = { ...(home.wall || {}), ...(room?.wall || {}) };
      paper(g, x * TS, (y - 1) * TS, (y + 1) * TS, TS, wall);
      // the top of the wall, seen from above: its thickness, then a soft shadow where the face begins
      const Y0 = (y - 1) * TS; g.fillStyle = capC; g.fillRect(x * TS, Y0, TS, FACE_CAP);
      if (walkable(x, y - 2)) { g.fillStyle = shade(capC, 1.3); g.fillRect(x * TS, Y0, TS, 1.2); }
      g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(x * TS, Y0 + FACE_CAP, TS, 1.4);
    }
    // windows on faces: glass with daylight, curtains, a sill
    for (const w of sc.windows) {
      const X = w.tx * TS, faceBottom = (w.ty + 1) * TS, top = faceBottom - 23, room = sc.roomOf(w.tx, w.ty + 1), curtain = room?.curtain || home.curtain || '#f6f2ea';
      g.fillStyle = '#f6f2ea'; g.fillRect(X + 1.5, top - 1, TS - 3, 22);
      g.fillStyle = vgradFill(g, top, top + 20, se === 'winter' ? '#dfe8f2' : '#bfe0f0', se === 'winter' ? '#b8c8d8' : '#8ec0dc'); g.fillRect(X + 3, top + 1, TS - 6, 18);
      g.fillStyle = 'rgba(255,255,255,.4)'; g.beginPath(); g.moveTo(X + 3, top + 12); g.lineTo(X + 9, top + 1); g.lineTo(X + 11, top + 1); g.lineTo(X + 3, top + 16); g.fill();
      g.fillStyle = '#f6f2ea'; g.fillRect(X + TS / 2 - .4, top + 1, .8, 18); g.fillRect(X + 3, top + 9.5, TS - 6, .8);
      g.fillStyle = rgba(curtain, .92); g.beginPath(); g.moveTo(X, top - 3); g.lineTo(X + 4.5, top - 3); g.quadraticCurveTo(X + 3, top + 10, X + 4, top + 22); g.lineTo(X, top + 22); g.fill(); g.beginPath(); g.moveTo(X + TS, top - 3); g.lineTo(X + TS - 4.5, top - 3); g.quadraticCurveTo(X + TS - 3, top + 10, X + TS - 4, top + 22); g.lineTo(X + TS, top + 22); g.fill();
      g.fillStyle = shade(curtain, .85); g.fillRect(X - 1, top - 4, TS + 2, 1.4);
      g.fillStyle = '#efe9dd'; g.fillRect(X + 1, top + 20, TS - 2, 1.6);
      // once per window: walls repaint per chunk (and again on rebuilds), and the light list must not fill with copies
      if (!sc.lights.some(L => L.kind === 'window' && L.window && L.window.X === X + 3 && L.window.Y === top + 1)) sc.lights.push({ x: X + TS / 2, y: faceBottom + 6, r: 34, c: [255, 236, 200], kind: 'window', window: { X: X + 3, Y: top + 1, W: TS - 6, H: 18 } });
    }
    // doorways cut into horizontal walls: a painted door frame on the face, a threshold on the floor
    for (const [x, y] of sc.doorway || []) {
      if (!wt[y - 1]?.[x] || vDoor(x, y)) continue; // only frames in horizontal walls
      if (wt[y - 1]?.[x] && wt[y + 1]?.[x] && !wt[y][x - 1] && !wt[y][x + 1]) continue;
      const X = x * TS, Y = y * TS;
      g.fillStyle = '#f6f2ea'; g.fillRect(X - 1.5, Y - 30, 2, 30); g.fillRect(X + TS - .5, Y - 30, 2, 30); g.fillRect(X - 1.5, Y - 31, TS + 3, 2);
    }
    // exits: a doormat inside the door
    for (const k in sc.exits) for (const [x, y] of sc.exits[k]) {
      const X = x * TS, Y = y * TS;
      if (home.links && home.links[k]) { // stairs going up: treads getting lighter toward the top
        for (let i = 0; i < 5; i++) { g.fillStyle = shade('#a8845e', .8 + i * .07); g.fillRect(X + 1, Y + TS - (i + 1) * 3.2, TS - 2, 3.2); g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(X + 1, Y + TS - (i + 1) * 3.2, TS - 2, .5); }
        g.fillStyle = '#6a4a33'; g.fillRect(X, Y, 1.2, TS); g.fillRect(X + TS - 1.2, Y, 1.2, TS); continue; }
      g.fillStyle = '#8a6a4c'; g.fillRect(X + 2, Y + 3, TS - 4, TS - 6); g.fillStyle = '#a8845e'; g.fillRect(X + 3, Y + 4, TS - 6, TS - 8); }
  } };
}

function wallThing(sc, d) { // a painting, mirror, shelf... on the face of the wall row above floor row d.y
  const X = d.x * TS, floorY = d.y * TS;
  return { x: X - 4, y: floorY - 50, w: (d.w || 1) * TS + 8, h: 52, draw(g, se) { wallDecor(g, d, X, floorY); } };
}

export function addFurniture(sc, f) {
  const def = FURNITURE[f.t]; if (!def) { console.warn('no furniture', f.t); return; }
  const w = f.w || 1, d = f.d || 1, ax = f.x * TS, ay = (f.y + d) * TS, H = (f.h || def.h || 24) + d * TS;
  if (!def.flat && !def.overhead && !def.walk && !f.walk) block(sc, f.x, f.y, w, d);
  const obj = { kind: 'furniture', t: f.t, f, id: f.id, key: f._key, x: ax, y: ay, z: def.flat ? (f.t === 'rug' ? -2e6 : -1e6) + ay : // rugs lie under everything else on the floor
      def.overhead ? ay + 4000 : ay, flat: !!def.flat, overhead: !!def.overhead,
    name: f.name, desc: f.desc || def.desc, use: f.use || def.use, owner: f.owner, secret: f.secret,
    paint(se) { return paintFurniture(f, se); } };
  sc.objects.push(obj);
  if (def.light && !(f.t === 'fireplace' && f.lit === false)) { const L = def.light; sc.lights.push({ x: ax + w * TS / 2, y: ay + (L.y || -10), r: L.r, c: L.c, kind: L.kind, always: L.always, furniture: f.id, seasons: f.lit === 'winter' ? ['winter', 'autumn'] : null }); }
  if (f.t === 'side_table' && f.lamp) sc.lights.push({ x: ax + w * TS / 2, y: ay - 20, r: 36, c: [255, 214, 160], kind: 'lamp' });
  if (f.lamp !== false && f.t === 'nightstand') sc.lights.push({ x: ax + w * TS / 2, y: ay - 22, r: 40, c: [255, 214, 160], kind: 'lamp' });
  if (f.t === 'vanity' && (f.mirror === 'hollywood')) sc.lights.push({ x: ax + w * TS / 2, y: ay - 40, r: 44, c: [255, 240, 210], kind: 'lamp', always: true });
  // a seat's spot: in front of it, or (facing 'up', like pews and theatre seats) on it, facing away from you
  if (f.id) for (const id of [f.id, ...(f.alias || [])]) sc.spots[id] = f.facing === 'up' ? [f.x + Math.floor(w / 2), f.y + d - 1, def.use, 'up'] : f.facing === 'left' || f.facing === 'right' ? [f.x + Math.floor(w / 2), f.y + d - 1, def.use, f.facing] : [f.x + Math.floor(w / 2), f.y + d, def.use, def.use === 'eat' ? 'up' : undefined]; // LIVES: at a table, facing it
  if (f.id && f.t === 'booth') [f.id, ...(f.alias || [])].forEach((id, i) => { sc.spots[id] = i % 2 ? [f.x + w - 1, f.y + d - 1, 'sit', 'left'] : [f.x, f.y + d - 1, 'sit', 'right']; }); // LIVES: in the booth (its benches face each other), not on the floor in front
  return obj;
}

// A piece of furniture's sprite: drawn standing on its footprint, anchored at its bottom-left corner.
export function paintFurniture(f, se) {
  const def = FURNITURE[f.t], w = f.w || 1, d = f.d || 1, H = (f.h || def.h || 24) + d * TS;
  const sp = sprite(w * TS + 24, H + 30, g => { g.translate(12, H + 24); def.draw(g, { ...f, w, d }, se); }, -12, -H - 24);
  if (!def.overhead && f.t !== 'staircase') ink(sp.c, { threshold: def.flat ? 200 : 170 }); return sp;
}

// ---------------- the player's own changes to a home (build mode) ----------------
// Stored per home as { moved: { key: { x, y, facing } }, gone: [key], added: [piece], dmoved, dgone, dadded (wall decor),
// rooms: { roomName: { floor, wall } }, floorColor }. A piece's key is its id, or "type@x,y" from the home's own data.
export function pieceKeys(list) { const seen = {}; return (list || []).map(f => { let k = f.id || `${f.t}@${f.x},${f.y}`; if (seen[k]) k += '#' + seen[k]++; else seen[k] = 1; return k; }); }
const SEAT_USES = new Set(['sit', 'lie', 'eat', 'write', 'read']);
export function applyOverrides(home, ov) {
  if (!ov) return home;
  const merge = (list, moved = {}, gone = [], added = []) => { const keys = pieceKeys(list), g = new Set(gone), out = [];
    (list || []).forEach((f, i) => { if (!g.has(keys[i])) out.push({ ...f, ...(moved[keys[i]] || {}), _key: keys[i] }); });
    for (const a of added) out.push({ ...a, _key: a.k }); return out; };
  const furniture = merge(home.furniture, ov.moved, ov.gone, ov.added);
  // in a home the player has made their own, every seat can be sat on (it needs an id for its spot)
  for (const f of furniture) if (!f.id && SEAT_USES.has(f.use || FURNITURE[f.t]?.use)) f.id = `${home.id}~${f._key}`;
  const rooms = (home.rooms || []).map(r => { const o = ov.rooms?.[r.name]; if (!o) return r; const n = { ...r }; if (o.floor) n.floor = o.floor; if (o.wall) n.wall = { ...(r.wall || {}), ...o.wall }; if (o.curtain) n.curtain = o.curtain; return n; });
  return { ...home, furniture, decor: merge(home.decor, ov.dmoved, ov.dgone, ov.dadded), rooms, floorColor: { ...(home.floorColor || {}), ...(ov.floorColor || {}) }, base: home.base || home };
}

// ---------------- painting & caching ----------------
const keepChunk = (sc, key, c) => { sc.chunks.set(key, c); if (sc.chunks.size > 40) sc.chunks.delete(sc.chunks.keys().next().value); };
export function groundChunk(sc, cx, cy, pal, se) {
  const key = cx + ',' + cy + se;
  let c = sc.chunks.get(key);
  if (c) { sc.chunks.delete(key); sc.chunks.set(key, c); return c; } /* most recently seen last: what's on screen is never the one let go */
  const half = sc._warm?.get(key); /* begun ahead of time: finish it */
  if (half) { let r; while (!(r = half.next()).done); c = r.value; sc._warm.delete(key); } else c = paintChunk(sc, cx, cy, pal, se);
  keepChunk(sc, key, c); return c;
}
// paint the ground just off screen ahead of time, a slice at a time, until `until` (performance.now() ms)
export function warmChunks(sc, list, pal, se, until) {
  const W = (sc._warm ||= new Map());
  for (const [cx, cy] of list) { const key = cx + ',' + cy + se; if (sc.chunks.has(key)) continue;
    let it = W.get(key); if (!it) { if (W.size >= 3) W.delete(W.keys().next().value); it = paintChunkSteps(sc, cx, cy, pal, se); W.set(key, it); }
    while (performance.now() < until) { const r = it.next(); if (r.done) { W.delete(key); keepChunk(sc, key, r.value); break; } }
    if (performance.now() >= until) return; }
}
export function objectSprite(o, se) { if (!o._sp || o._se !== se) { o._sp = o.paint(se); o._se = se; } return o._sp; }
export function releaseScene(sc) { sc.chunks.clear(); for (const o of sc.objects) { o._sp = null; } }
export { CH };
