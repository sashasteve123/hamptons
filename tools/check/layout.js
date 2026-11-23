// Layout check for interiors (dev tool): node tools/check-layout.mjs [homeId]
// Builds each home with the real scene builder and asks what a person walking through it would notice:
// furniture in walls or on top of other furniture, doorways and exits blocked, rooms you can't reach from
// the front door, beds/seats/spots you can't get to, and wall decor not hanging on a visible wall.
// Last, every building somebody lives in must have a bath or a shower (a `tub`, any kind) that you can walk to from a bed.
import homes from '../../worlds/hamptons/data/homes.js';
import cast from '../../worlds/hamptons/data/characters/index.js';
import background from '../../worlds/hamptons/data/background.js';
import places from '../../worlds/hamptons/data/places.js';
import { buildInterior } from '../../engine/world/scene.js';
import { FURNITURE } from '../../engine/render/furniture.js';
const want = process.argv[2], out = [], bathReach = {}; // home id -> { tub, bed, link }: a tub, and whether a bed or a door to another floor reaches it
for (const h of homes) {
  if (want && h.id !== want) continue;
  const sc = buildInterior(h, {}), L = h.layout, W = sc.w, H = sc.h, P = [];
  const at = (x, y) => (L[y] || '')[x] || ' ', isWall = (x, y) => '#W '.includes(at(x, y));
  // 1. furniture footprints: in walls, overlapping other blocking furniture, sitting on doorways/exits
  const occ = {};
  for (const f of h.furniture || []) { const def = FURNITURE[f.t]; if (!def) { P.push(`unknown furniture ${f.t}`); continue; }
    const blocks = !def.flat && !def.overhead && !def.walk && !f.walk, w = f.w || 1, d = f.d || 1, name = f.id || `${f.t}@${f.x},${f.y}`;
    for (let y = f.y; y < f.y + d; y++) for (let x = f.x; x < f.x + w; x++) {
      if (isWall(x, y)) P.push(`${name} sits in a wall at ${x},${y}`);
      else if ((at(x, y) === 'd' || /[A-Z]/.test(at(x, y))) && blocks) P.push(`${name} blocks the doorway at ${x},${y}`);
      if (blocks) { if (occ[x + ',' + y]) P.push(`${name} overlaps ${occ[x + ',' + y]} at ${x},${y}`); occ[x + ',' + y] = name; } } }
  // 2. reach: flood from the front door (exit A, else any exit)
  const start = (sc.exits.A || Object.values(sc.exits)[0] || [])[0], seen = new Set();
  if (start) { const q = [start]; seen.add(start + ''); while (q.length) { const [x, y] = q.pop(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy, k = nx + ',' + ny; if (nx < 0 || ny < 0 || nx >= W || ny >= H || seen.has(k) || sc.solid[ny][nx]) continue; seen.add(k); q.push([nx, ny]); } } }
  for (const r of sc.rooms) { const [x, y, w, hh] = r.rect || []; let any = false; if (r.rect) for (let j = y; j < y + hh; j++) for (let i = x; i < x + w; i++) if (seen.has(i + ',' + j)) any = true; if (r.rect && !any) P.push(`room "${r.name}" can't be reached from the door`); }
  for (const k in sc.exits) for (const [x, y] of sc.exits[k]) if (!seen.has(x + ',' + y)) P.push(`exit ${k} at ${x},${y} can't be reached`);
  // 3. every named spot (beds, seats, places) must be standable and reachable
  const named = new Set([...(h.furniture || []).flatMap(f => [f.id, ...(f.alias || [])]).filter(Boolean)]);
  for (const id of named) { const s = sc.spots[id]; if (!s) continue; const [x, y] = s;
    if (s[3]) { const nb = [[x, y + 1], [x - 1, y], [x + 1, y], [x, y - 1]].some(([i, j]) => seen.has(i + ',' + j)); if (!nb) P.push(`can't get to ${id} (nothing walkable beside the seat)`); continue; } // sat on directly (facing seats)
    if (sc.solid[y]?.[x] !== false || !seen.has(x + ',' + y)) P.push(`can't get to ${id} (its spot ${x},${y} is ${sc.solid[y]?.[x] ? 'blocked' : 'unreachable'})`); }
  for (const pl of places) if (pl.scene === h.id) for (const s of pl.spots || []) if (Array.isArray(s)) { const [x, y] = s; if (sc.solid[y]?.[x] !== false || !seen.has(x + ',' + y)) P.push(`place ${pl.id} spot ${x},${y} is blocked or unreachable`); }
  // 4. wall decor: on a visible wall face, not over a window or a doorway
  for (const d of h.decor || []) for (let x = d.x; x < d.x + (d.w || 1); x++) { const below = at(x, d.y), up1 = at(x, d.y - 1), up2 = at(x, d.y - 2);
    if (below === ' ' || '#W'.includes(below)) P.push(`${d.t} at ${d.x},${d.y}: no floor below it`);
    else if (!'#W'.includes(up1)) P.push(`${d.t} at ${d.x},${d.y}: no wall above it`);
    else if ((up1 === 'W' || up2 === 'W') && d.t !== 'stained_glass') P.push(`${d.t} at ${d.x},${d.y}: covers a window`);
    else if (below === 'd' || /[A-Z]/.test(below)) P.push(`${d.t} at ${d.x},${d.y}: hangs over a doorway`); }
  // 5. baths: flood from each tub's standing tiles; note whether a bed or a link to another floor of the building is on the same side of the walls
  const R = { tub: false, bed: false, link: false, wc: (h.furniture || []).some(f => f.t === 'toilet'), basin: (h.furniture || []).some(f => f.t === 'basin') };
  const flood = from => { const s2 = new Set(from.map(p => p + '')), q = [...from]; while (q.length) { const [x, y] = q.pop(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy, k = nx + ',' + ny; if (nx < 0 || ny < 0 || nx >= W || ny >= H || s2.has(k) || sc.solid[ny][nx]) continue; s2.add(k); q.push([nx, ny]); } } return s2; };
  for (const f of (h.furniture || []).filter(f => f.t === 'tub')) { R.tub = true; const w = f.w || 1, d = f.d || 1, ring = [];
    for (let y = f.y - 1; y <= f.y + d; y++) for (let x = f.x - 1; x <= f.x + w; x++) if ((y < f.y || y >= f.y + d || x < f.x || x >= f.x + w) && sc.solid[y]?.[x] === false) ring.push([x, y]);
    const near = flood(ring);
    if ((h.furniture || []).some(b => (b.t === 'bed' || b.t === 'cot' || b.spare) && b.id && sc.spots[b.id] && near.has(sc.spots[b.id][0] + ',' + sc.spots[b.id][1]))) R.bed = true;
    if (Object.keys(h.links || {}).some(k => (sc.exits[k] || []).some(p => near.has(p + '')))) R.link = true;
    if (!ring.length) P.push(`${f.name || 'the ' + (f.kind || 'bath')} at ${f.x},${f.y} can't be stood beside`); }
  bathReach[h.id] = R;
  if (P.length) out.push(`${h.id}\n` + [...new Set(P)].map(p => '  ' + p).join('\n'));
}
// every building somebody lives in: a bath or shower somewhere in it, reachable from a bed (on the same floor, or by the stairs)
const lives = {}; for (const p of [...cast, ...background]) if (p.home?.scene) (lives[p.home.scene] ||= []).push(p.short || p.id);
const byB = {}; for (const h of homes) (byB[h.building || h.id] ||= []).push(h);
const noBath = [], soft = [];
for (const [b, hs] of Object.entries(byB)) {
  if (want && !hs.some(h => h.id === want)) continue;
  const who = hs.flatMap(h => lives[h.id] || []); if (!who.length) continue;
  const rs = hs.map(h => bathReach[h.id] || {}), multi = hs.length > 1;
  if (!rs.some(r => r.tub)) noBath.push(`${b} (${who.join(', ')}): no bath or shower anywhere in the building`);
  else if (!rs.some(r => r.tub && (r.bed || (multi && r.link)))) noBath.push(`${b} (${who.join(', ')}): there is a bath, but no bed can walk to it`);
  else if (!rs.some(r => r.wc) || !rs.some(r => r.basin)) soft.push(`${b}: a bath but no ${rs.some(r => r.wc) ? 'basin' : 'toilet'}`);
}
if (noBath.length) out.push('NO BATHROOM where people live:\n' + noBath.map(p => '  ' + p).join('\n'));
if (soft.length) console.log('note (not an error): ' + soft.join('; '));
console.log(out.length ? out.join('\n') : 'layout ok');
if (out.length) process.exitCode = 1;
