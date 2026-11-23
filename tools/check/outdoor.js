// The outdoor map, checked (dev tool): node tools/check-outdoor.mjs [--dist]
// Builds the outdoor scene with the real builder and asks what someone walking about would notice: buildings standing
// on each other or in water; doors you can't walk up to; places whose spots are blocked or cut off; walkable pockets
// you can never get into (or out of); things of note stood in water; every home with a door outside (or a link inside).
// With --dist it also walks (A*) between the main places and prints how far each is.
import world from '../../worlds/hamptons/world.js';
import map from '../../worlds/hamptons/data/map.js';
import homes from '../../worlds/hamptons/data/homes.js';
import places from '../../worlds/hamptons/data/places.js';
import { buildOutdoor } from '../../engine/world/scene.js';
import { findPath } from '../../engine/world/path.js';
import { GROUND } from '../../engine/render/ground.js';

const args = process.argv.slice(2), wantDist = args.includes('--dist');
function build(map) { const sc = buildOutdoor(map, world); return sc; }
// connected areas (4-way), and the main one (where most doors are)
function areasOf(sc) { const W = sc.w, H = sc.h, c = new Int32Array(W * H).fill(-1), size = []; let id = 0;
  for (let i = 0; i < W * H; i++) { if (c[i] >= 0 || sc.solid[(i / W) | 0][i % W]) continue; const st = [i]; c[i] = id; let n = 0;
    while (st.length) { const k = st.pop(), x = k % W, y = (k / W) | 0; n++; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue; const q = ny * W + nx; if (c[q] >= 0 || sc.solid[ny][nx]) continue; c[q] = id; st.push(q); } }
    size.push(n); id++; }
  return { c, size }; }
function check(map, label, plc) {
  const sc = build(map), out = [], W = sc.w, A = areasOf(sc), at = (x, y) => A.c[y * W + x];
  // the main area: the one most doors open onto
  const votes = {}; for (const d of sc.doors) { const a = at(d.x, d.y); if (a >= 0) votes[a] = (votes[a] || 0) + 1; }
  const main = +Object.entries(votes).sort((a, b) => b[1] - a[1])[0][0];
  // 1. buildings on each other, or on water
  const B = map.buildings; for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) { const a = B[i], b = B[j]; if (a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.d && b.y < a.y + a.d) out.push(`buildings overlap: ${a.id} and ${b.id}`); }
  for (const b of B) { let wet = 0; for (let y = b.y; y < b.y + b.d; y++) for (let x = b.x; x < b.x + b.w; x++) if (GROUND[sc.ground[y]?.[x]]?.water) wet++; if (wet > b.w * b.d * .25) out.push(`${b.id} stands in water (${wet} tiles)`); }
  // 2. doors: walkable, and on the main area
  for (const d of sc.doors) { if (sc.solid[d.y]?.[d.x] !== false) out.push(`door of ${d.building}${d.at && d.at !== 'A' ? ' ' + d.at : ''} at ${d.x},${d.y} is blocked`); else if (at(d.x, d.y) !== main) out.push(`door of ${d.building} at ${d.x},${d.y} is cut off from the rest (area of ${A.size[at(d.x, d.y)]} tiles)`); }
  // 3. the open-air places' spots
  for (const pl of plc) { if (pl.scene !== sc.id) continue; for (const s of pl.spots) { const sp = Array.isArray(s) ? s : sc.spots[s]; if (!sp) { out.push(`place ${pl.id}: no spot called ${s}`); continue; } const x = Math.floor(sp[0]), y = Math.floor(sp[1]);
    const ok = sc.solid[y]?.[x] === false ? at(x, y) === main : [[0, 1], [1, 0], [-1, 0], [0, -1]].some(([dx, dy]) => at(x + dx, y + dy) === main);
    if (!ok) out.push(`place ${pl.id}: spot ${sp[0]},${sp[1]} (${sp[2] || ''}) is ${sc.solid[y]?.[x] ? 'blocked' : 'cut off'} [${sc.ground[y]?.[x]}]`); } }
  // 4. pockets of walkable ground you can't reach (water you could swim in counts as reachable from the shore)
  const pockets = A.size.map((n, i) => [i, n]).filter(([i, n]) => i !== main && n >= 1);
  const nooks = pockets.filter(([, n]) => n <= 2).length; if (nooks) console.log(`  (note: ${nooks} nooks of a tile or two boxed in between trees: harmless)`);
  for (const [i, n] of pockets.filter(([, n]) => n > 2)) { let x0 = 1e9, y0 = 1e9, land = 0; for (let k = 0; k < A.c.length; k++) if (A.c[k] === i) { const x = k % W, y = (k / W) | 0; if (!GROUND[sc.ground[y][x]]?.water) land++; x0 = Math.min(x0, x); y0 = Math.min(y0, y); } if (land) out.push(`a pocket of ${n} walkable tiles (${land} on land) near ${x0},${y0} can't be reached`); }
  // 5. named props standing in water (only boats, buoys, lilies and floats belong there)
  for (const o of sc.objects) if (o.kind === 'prop' && (o.p.name || o.p.acts)) { const x = Math.floor(o.p.x), y = Math.floor(o.p.y); if (GROUND[sc.ground[y]?.[x]]?.water && !['boat', 'yacht', 'buoy', 'lilies', 'pool_float'].includes(o.t)) out.push(`${o.p.name || o.t} at ${x},${y} stands in ${sc.ground[y][x]}`); }
  console.log(`${label}: ${sc.doors.length} doors, ${A.size.length} areas (main ${A.size[main]} tiles)\n` + (out.length ? out.map(s => '  ' + s).join('\n') : '  outdoor ok'));
  return { sc, main, A, problems: out.length };
}
const r = check(map, 'map', places);
// every home is reached: a door on the map, or a link from another floor
{ const out = new Set(r.sc.doors.map(d => d.to)), linked = new Set(homes.flatMap(h => Object.values(h.links || {}).map(l => l.to))), lost = homes.filter(h => !out.has(h.id) && !linked.has(h.id) && !h.spareOnly).map(h => h.id);
  if (lost.length) { console.log('  homes with no way in: ' + lost.join(', ')); r.problems++; } }
if (wantDist) {
  const where = k => { if (k.startsWith('door:')) { const d = r.sc.doors.find(d => d.building === k.slice(5)); return d && [d.x, d.y]; } const pl = places.find(p => p.id === k); const s = pl?.spots.find(s => Array.isArray(s)); return s && [Math.floor(s[0]), Math.floor(s[1])]; };
  const K = ['door:bookshop', 'door:dots_diner', 'door:saint', 'wharf', 'marina', 'door:church', 'door:linden_club', 'farm_stand', 'door:dune_club', 'door:hart_house', 'door:grand_dune', 'door:seawatch', 'lifeguard_stand', 'door:model_house', 'door:motel', 'door:ashby_estate', 'door:montauk_house'];
  const len = (a, b) => { const p = findPath(r.sc, a[0], a[1], b[0], b[1], { limit: 200000 }); if (!p) return null; let L = 0; for (let i = 1; i < p.length; i++) L += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return L; };
  let sum = 0, n = 0; for (let i = 0; i < K.length; i++) for (let j = i + 1; j < K.length; j++) { const a = where(K[i]), b = where(K[j]); if (!a || !b) continue; const L = len(a, b); if (L == null) console.log(`  no way from ${K[i]} to ${K[j]}`); else { sum += L; n++; } }
  console.log(`walking between ${K.length} main places (${n} pairs): ${sum.toFixed(0)} tiles in all`);
}
if (r.problems) process.exitCode = 1;
