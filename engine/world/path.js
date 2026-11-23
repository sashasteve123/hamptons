// Getting around: A* across a scene's tiles, and routes between scenes through their doors.
import { TS } from '../core/util.js';

// A* on the tile grid (4 directions, plus diagonals where both sides are open). Returns tile list.
// Which tiles can reach which: every open tile labelled with its connected area (4-way; a diagonal step needs both
// sides open, so it never joins areas a 4-way walk couldn't). Rebuilt when the scene's grid changes, or every few seconds.
function areas(sc) { const now = performance.now(), A = sc._areas; if (A && A.solid === sc.solid && now - A.at < 5000) return A.c;
  const W = sc.w, H = sc.h, N = W * H, c = new Int32Array(N).fill(-1), st = new Int32Array(N); let id = 0;
  for (let i = 0; i < N; i++) { if (c[i] >= 0 || sc.solid[(i / W) | 0][i % W]) continue; let sp = 0; st[sp++] = i; c[i] = id;
    while (sp) { const k = st[--sp], x = k % W, y = (k / W) | 0;
      if (x > 0 && c[k - 1] < 0 && !sc.solid[y][x - 1]) { c[k - 1] = id; st[sp++] = k - 1; } if (x < W - 1 && c[k + 1] < 0 && !sc.solid[y][x + 1]) { c[k + 1] = id; st[sp++] = k + 1; }
      if (y > 0 && c[k - W] < 0 && !sc.solid[y - 1][x]) { c[k - W] = id; st[sp++] = k - W; } if (y < H - 1 && c[k + W] < 0 && !sc.solid[y + 1][x]) { c[k + W] = id; st[sp++] = k + W; } }
    id++; }
  sc._areas = { solid: sc.solid, at: now, c }; return c; }
// scratch space shared by every search (typed arrays, stamped rather than cleared)
let B = null;
const bufs = n => { if (!B || B.n < n) B = { n, g: new Float32Array(n), came: new Int32Array(n), seen: new Uint32Array(n), stamp: 0, hk: new Float64Array(4096), hv: new Int32Array(4096) }; return B; };
export function findPath(sc, sx, sy, tx, ty, opts = {}) {
  const W = sc.w, H = sc.h, free = (x, y) => x >= 0 && y >= 0 && x < W && y < H && (!sc.solid[y][x] || (x === tx && y === ty && opts.toSolid));
  if (sx === tx && sy === ty) return [[tx, ty]];
  if (!free(tx, ty)) { // nearest free tile to the target
    let best = null, bd = 1e9; for (let r = 1; r < 6 && !best; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const x = tx + dx, y = ty + dy; if (free(x, y)) { const d = Math.abs(dx) + Math.abs(dy); if (d < bd) { bd = d; best = [x, y]; } } }
    if (!best) return null; [tx, ty] = best;
  }
  // a hopeless search is answered at once: start and goal in areas that never meet
  if (sx >= 0 && sy >= 0 && sx < W && sy < H && !sc.solid[sy][sx] && !opts.cost) { const c = areas(sc), from = c[sy * W + sx];
    if (sc.solid[ty][tx]) { let ok = false; for (let dy = -1; dy <= 1 && !ok; dy++) for (let dx = -1; dx <= 1; dx++) { const x = tx + dx, y = ty + dy; if (x >= 0 && y >= 0 && x < W && y < H && c[y * W + x] === from) { ok = true; break; } } if (!ok) return null; }
    else if (c[ty * W + tx] !== from) return null; }
  const S = bufs(W * H), g = S.g, came = S.came, seen = S.seen, stamp = ++S.stamp; let hk = S.hk, hv = S.hv, hn = 0;
  if (stamp > 4e9) { seen.fill(0); S.stamp = 1; }
  const h = (x, y) => Math.abs(x - tx) + Math.abs(y - ty);
  const push = (f, k) => { if (hn === hk.length) { const a = new Float64Array(hn * 2), b = new Int32Array(hn * 2); a.set(hk); b.set(hv); hk = S.hk = a; hv = S.hv = b; }
    let i = hn++; while (i > 0) { const p = (i - 1) >> 1; if (hk[p] <= f) break; hk[i] = hk[p]; hv[i] = hv[p]; i = p; } hk[i] = f; hv[i] = k; };
  const pop = () => { const top = hv[0]; hn--; if (hn > 0) { const f = hk[hn], k = hv[hn]; let i = 0; for (;;) { const l = i * 2 + 1, r = l + 1; let m = -1, mf = f; if (l < hn && hk[l] < mf) { m = l; mf = hk[l]; } if (r < hn && hk[r] < mf) { m = r; mf = hk[r]; } if (m < 0) break; hk[i] = hk[m]; hv[i] = hv[m]; i = m; } hk[i] = f; hv[i] = k; } return top; };
  const s0 = sy * W + sx; seen[s0] = stamp; g[s0] = 0; came[s0] = -1; push(h(sx, sy), s0);
  let steps = 0; const limit = opts.limit || 40000, goal = ty * W + tx;
  while (hn && steps++ < limit) {
    const k = pop(), x = k % W, y = (k / W) | 0;
    if (k === goal) { const out = []; let c = k; while (c >= 0) { out.push([c % W, (c / W) | 0]); c = came[c]; } return out.reverse(); }
    const gx = g[k];
    for (let d = 0; d < 8; d++) { const dx = DX[d], dy = DY[d], nx = x + dx, ny = y + dy; if (!free(nx, ny)) continue;
      if (dx && dy && (!free(x + dx, y) || !free(x, y + dy))) continue;
      const nk = ny * W + nx, ng = gx + (dx && dy ? 1.41 : 1) + (opts.cost ? opts.cost(nx, ny) : 0);
      if (seen[nk] === stamp && g[nk] <= ng) continue;
      seen[nk] = stamp; g[nk] = ng; came[nk] = k; push(ng + h(nx, ny), nk); }
  }
  return null;
}
const DX = [1, -1, 0, 0, 1, 1, -1, -1], DY = [0, 0, 1, -1, 1, -1, 1, -1];

// Doors between scenes: from the outdoor map's building doors and each interior's exits and links.
// edges[scene] = [{ to, tile: [x,y] in this scene, arrive: [x,y] in the other scene }]
export function linkScenes(world, scenes, outdoorId) {
  const edges = {}, add = (a, e) => (edges[a] ||= []).push(e);
  const out = scenes[outdoorId];
  for (const d of out.doors) {
    const inner = scenes[d.to]; if (!inner) continue;
    const ex = inner.exits?.[d.at] || inner.exits?.A; if (!ex) continue;
    const [ix, iy] = ex[0];
    add(outdoorId, { to: d.to, tile: [d.x, d.y], arrive: [ix, iy - 1], at: d.at, label: d.name });
    for (const [tx, ty] of ex) add(d.to, { to: outdoorId, tile: [tx, ty], arrive: [d.x, d.y], label: 'Outside' }); // every tile of a wide door leads out
  }
  for (const id in scenes) {
    const sc = scenes[id]; if (!sc.home?.links) continue;
    for (const k in sc.home.links) {
      const L = sc.home.links[k], other = scenes[L.to]; if (!other || !sc.exits[k]) continue;
      const oe = other.exits?.[L.at]; if (!oe) continue;
      const [ox, oy] = oe[Math.floor(oe.length / 2)], arrive = other.solid[oy - 1]?.[ox] === false ? [ox, oy - 1] : [ox, oy + 1];
      for (const [x, y] of sc.exits[k]) add(id, { to: L.to, tile: [x, y], arrive, label: L.label, stairs: true }); // any step of a wide staircase
    }
  }
  return edges;
}
// The sequence of doors to walk through to get from one scene to another (breadth-first).
export function routeScenes(edges, from, to) {
  if (from === to) return [];
  const prev = { [from]: null }, q = [from];
  while (q.length) { const s = q.shift(); for (const e of edges[s] || []) { if (e.to in prev) continue; prev[e.to] = { s, e }; if (e.to === to) { const out = []; let c = to; while (prev[c]) { out.unshift(prev[c].e); c = prev[c].s; } return out; } q.push(e.to); } }
  return null;
}
export const tileOf = (v) => Math.floor(v / TS);
export const centre = t => t * TS + TS / 2;
