// MAP: the illustrated Map screen. A hand-drawn map of the outdoor scene, painted once (and again when the season
// turns or the script font arrives) from the scene itself: watercolour washes for water, sand, grass, woods and fields
// with crisp smooth edges and an inked line round them (a ripple line or two offshore), the roads and lanes drawn
// from their own curves, little houses with their roofs and doors, trees as small inked canopies, hedges, the boats on
// the water, the lighthouse; names in a script (areas), in small italic along the roads, and under each house who lives
// there (G.household); a compass rose and a cartouche. World-agnostic: everything comes from the scene and
// `world.map.mapStyle` ({ script, fontUrl, title, sub }). G.mapCanvas() returns it (k = canvas px per tile), so the
// Map screen, Who's where and the People pages keep working on top of it.
import { TS, hash, clamp, shade, mix, rgba } from '../core/util.js';
import { GROUND } from '../render/ground.js';

const K = 10; // canvas pixels per tile
// the washes, by ground kind
const WASH = { water: '#9cc9d2', deep: '#7fb3c6', pond: '#93bfb6', pool: '#a6e0e6', sand: '#efdfb4', dune: '#e7d6a2', lawn: '#c6dc98', grass: '#cfdf9f', meadow: '#d9e0a0', forest: '#a7c286', woods: '#a7c286',
  field: '#e0cc92', marsh: '#bccb92', reed: '#a9c2a2', stone: '#efe7d6', land: '#d6e2a6' };
const kindOf = t => { const G = GROUND[t]; if (!G) return 'land'; if (G.water) return t === 'pool' ? 'pool' : t === 'pond' ? 'pond' : t === 'reedbed' ? 'reed' : t === 'stream' || t === 'ford' ? 'land' : 'water';
  return { sand: 'sand', dune: 'dune', lawn: 'lawn', grass: 'grass', meadow: 'meadow', forest: 'forest', woods: 'forest', field: 'field', marsh: 'marsh', terrace: 'stone', gravel: 'stone', cobble: 'stone', flag: 'stone' }[t] || 'land'; };
const KINDS = ['water', 'pond', 'pool', 'reed', 'sand', 'dune', 'lawn', 'grass', 'meadow', 'forest', 'field', 'marsh', 'stone', 'land'];
const INK = '#4a3b36', POOL = new Set(['water', 'pond', 'pool', 'sand', 'dune', 'stone']);

export function makeMapArt(G) {
  const world = G.world, ms = world.map.mapStyle || {}, script = ms.script || world.fonts?.body || 'Georgia, serif', body = world.fonts?.body || 'Georgia, serif';
  let cache = null, se0 = null, fontReady = !ms.fontUrl;
  if (ms.fontUrl && !document.querySelector(`link[data-mapfont]`)) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = ms.fontUrl; l.dataset.mapfont = '1'; document.head.appendChild(l); }
  if (!fontReady && document.fonts?.load) document.fonts.load(`40px ${script}`).then(() => { fontReady = true; cache = null; }).catch(() => {});
  // the house names on the map itself, so the home pins needn't carry them too
  if (!document.querySelector('style[data-mapart]')) { const st = document.createElement('style'); st.dataset.mapart = '1'; st.textContent = '.map .pin.home span{display:none}.map .pin.home{width:10px;height:10px;border-width:1.5px}.map canvas{image-rendering:auto}'; document.head.appendChild(st); }
  // painted ahead of time a few ms at a go (it is a big picture), or all at once if the map is opened first
  let job = null;
  const finish = () => { let r; while (!(r = job.it.next()).done); cache = r.value; se0 = job.se; job = null; };
  const startJob = () => { const se = G.clock.season(); job = { se, it: paint(G, se, script, body, ms) }; };
  const idle = () => { if (!cache || se0 !== G.clock.season()) { if (!job || job.se !== G.clock.season()) startJob(); const until = performance.now() + 5; let r; while (performance.now() < until) { r = job.it.next(); if (r.done) { cache = r.value; se0 = job.se; job = null; break; } } } setTimeout(idle, job ? 60 : 4000); };
  setTimeout(idle, 9000);
  return () => { const se = G.clock.season(); if (cache && se0 === se) return cache; if (!job || job.se !== se) startJob(); finish(); return cache; };
}

function* paint(G, se, script, body, ms) {
  const world = G.world, sc = G.outdoor, W = sc.w, H = sc.h, CW = W * K, CHh = H * K, c = document.createElement('canvas'); c.width = CW; c.height = CHh; const g = c.getContext('2d');
  const under = sc.under || sc.ground, winter = se === 'winter', autumn = se === 'autumn';
  // ---- 1. the washes: each pixel takes the kind of ground that weighs most there, from the tile grid smoothed, so
  // every edge is a smooth curve at full sharpness; a little darker toward its edge, like watercolour drying ----
  const NK = KINDS.length, idx = new Uint8Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) idx[y * W + x] = KINDS.indexOf(kindOf(under[y][x]));
  const img = g.createImageData(CW, CHh), d = img.data, cols = KINDS.map(k => hexRgb(WASH[k] || WASH.land)), deep = hexRgb(WASH.deep), win = hexRgb('#e8ece8');
  // each kind of ground as a soft field over the tiles (a small Gaussian), then per pixel the strongest of the kinds
  // found near it (usually one, so most pixels cost nothing)
  const F = KINDS.map(() => null), wk = [.06, .24, .4, .24, .06];
  for (let k = 0; k < NK; k++) { let any = false; for (let i = 0; i < W * H; i++) if (idx[i] === k) { any = true; break; } if (!any) continue;
    const a = new Float32Array(W * H), b = new Float32Array(W * H); for (let i = 0; i < W * H; i++) a[i] = idx[i] === k ? 1 : 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let v = 0; for (let t = -2; t <= 2; t++) v += a[y * W + clamp(x + t, 0, W - 1)] * wk[t + 2]; b[y * W + x] = v; }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let v = 0; for (let t = -2; t <= 2; t++) v += b[clamp(y + t, 0, H - 1) * W + x] * wk[t + 2]; a[y * W + x] = v; }
    F[k] = a; }
  const lab = new Uint8Array(CW * CHh), cand = []; yield;
  for (let py = 0; py < CHh; py++) for (let px = 0; px < CW; px++) { if (px === 0 && (py & 7) === 0) yield;
    const fx = px / K, fy = py / K, tx0 = Math.floor(fx), ty0 = Math.floor(fy); cand.length = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const k = idx[clamp(ty0 + j, 0, H - 1) * W + clamp(tx0 + i, 0, W - 1)]; if (!cand.includes(k)) cand.push(k); }
    if (cand.length === 1) { lab[py * CW + px] = cand[0]; continue; }
    const n = (fbm2(px / 9, py / 9) - .5) * .12; let best = cand[0], bw = -1; for (const k of cand) { const w = sample(F[k], W, H, fx, fy) + (k === 0 ? n : 0); if (w > bw) { bw = w; best = k; } }
    lab[py * CW + px] = best;
  }
  const dl = sc.distLand;
  for (let py = 0; py < CHh; py++) for (let px = 0; px < CW; px++) { if (px === 0 && (py & 7) === 0) yield; const i = py * CW + px, k = lab[i]; let [r, gg, b] = cols[k];
    if (KINDS[k] === 'water' && dl) { const t = clamp((sample(dl, W, H, px / K, py / K) - 1) / 7, 0, 1); r += (deep[0] - r) * t; gg += (deep[1] - gg) * t; b += (deep[2] - b) * t; }
    if (winter && KINDS[k] !== 'water') { r += (win[0] - r) * .35; gg += (win[1] - gg) * .35; b += (win[2] - b) * .35; }
    if (autumn && (KINDS[k] === 'forest' || KINDS[k] === 'lawn' || KINDS[k] === 'grass')) { r += 18; gg -= 4; b -= 14; }
    // edge darkening (watercolour pooling) and the paper's grain
    let edge = 0; if (POOL.has(KINDS[k])) for (const [ox, oy] of [[3, 0], [-3, 0], [0, 3], [0, -3]]) { const q = clamp(px + ox, 0, CW - 1) + clamp(py + oy, 0, CHh - 1) * CW; if (lab[q] !== k) edge = 1; } // the wash pools darker at the edge of water and sand
    const grain = .94 + hash(px, py, 3) * .06 + (fbm2(px / 40, py / 40) - .5) * .08, e = edge ? .92 : 1;
    d[i * 4] = r * grain * e; d[i * 4 + 1] = gg * grain * e; d[i * 4 + 2] = b * grain * e; d[i * 4 + 3] = 255; }
  g.putImageData(img, 0, 0); yield;
  // the inked line where land meets water, and ripple lines offshore
  g.lineJoin = g.lineCap = 'round';
  const isW = k => KINDS[k] === 'water' || KINDS[k] === 'pond';
  g.fillStyle = rgba(INK, .55); for (let py = 1; py < CHh - 1; py++) for (let px = 1; px < CW - 1; px++) { const i = py * CW + px; if (isW(lab[i]) && (!isW(lab[i - 1]) || !isW(lab[i + 1]) || !isW(lab[i - CW]) || !isW(lab[i + CW]))) g.fillRect(px - .4, py - .4, 1.4, 1.4); }
  if (dl) for (const lv of [1.6, 3.2]) { g.fillStyle = `rgba(255,255,255,${lv < 2 ? .55 : .35})`; for (let py = 0; py < CHh; py += 1) for (let px = 0; px < CW; px += 1) { if (!isW(lab[py * CW + px])) continue; const td = dl[Math.min(H - 1, (py / K) | 0) * W + Math.min(W - 1, (px / K) | 0)]; if (td < lv - 1.5 || td > lv + 1.5) continue; const v = sample(dl, W, H, px / K, py / K); if (Math.abs(v - lv) < .06 && hash(px >> 2, py >> 2, 5) > .15) g.fillRect(px, py, 1.3, 1.3); } }
  yield;
  // sand stipple, field furrows, reeds, a mown sheen on the lawns
  for (let ty = 0; ty < H; ty++) for (let tx = 0; tx < W; tx++) { const t = under[ty][tx], X = tx * K, Y = ty * K;
    if (t === 'sand' || t === 'dune') { g.fillStyle = rgba('#a88a5a', .35); for (let i = 0; i < 3; i++) g.fillRect(X + hash(tx, ty, i) * K, Y + hash(ty, tx, i + 3) * K, 1, 1); if (t === 'dune' && hash(tx, ty, 7) > .6) { g.strokeStyle = rgba('#6a8a4a', .6); g.lineWidth = .8; g.beginPath(); for (let b = -1; b <= 1; b++) { g.moveTo(X + 5 + b * 2, Y + 7); g.lineTo(X + 5 + b * 3, Y + 3); } g.stroke(); } }
    if (t === 'field' && !winter) { g.strokeStyle = rgba('#8a6a3a', .3); g.lineWidth = .8; for (let k = 2; k < K; k += 3) { g.beginPath(); g.moveTo(X, Y + k); g.lineTo(X + K, Y + k); g.stroke(); } }
    if ((t === 'reedbed' || t === 'marsh') && hash(tx, ty, 8) > .3) { g.strokeStyle = rgba('#5a7a4a', .7); g.lineWidth = .8; g.beginPath(); for (let b = 0; b < 3; b++) { const x = X + 2 + b * 3; g.moveTo(x, Y + 8); g.lineTo(x + 1, Y + 2); } g.stroke(); }
  }
  yield;
  // ---- 2. smooth made things: squares and terraces, then streams, then lanes and roads with inked edges ----
  const V = sc.vec?.shapes || [], u = K / TS;
  const pathOf = (sh, off = 0) => { const P = sh.pts, N = sh.N; g.beginPath(); for (let i = 0; i < P.length / 2; i++) { const x = (P[i * 2] + (N ? N[i * 2] * off : 0)) * u, y = (P[i * 2 + 1] + (N ? N[i * 2 + 1] * off : 0)) * u; i ? g.lineTo(x, y) : g.moveTo(x, y); } if (sh.kind === 'poly') g.closePath(); };
  for (const sh of V) if (sh.kind === 'poly' && ['terrace', 'gravel', 'cobble', 'flag', 'boardwalk', 'dock'].includes(sh.type)) { pathOf(sh); g.fillStyle = sh.type === 'boardwalk' || sh.type === 'dock' ? '#dcc19c' : sh.type === 'cobble' ? '#e6ddcc' : '#f0e8d6'; g.fill(); g.strokeStyle = rgba(INK, .45); g.lineWidth = 1; g.stroke(); }
  for (const sh of V) if (sh.type === 'stream') { pathOf(sh); g.strokeStyle = rgba(INK, .5); g.lineWidth = sh.hw * 2 * u + 2.4; g.stroke(); pathOf(sh); g.strokeStyle = '#9cc9d2'; g.lineWidth = sh.hw * 2 * u; g.stroke(); pathOf(sh); g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = .8; g.setLineDash([4, 6]); g.stroke(); g.setLineDash([]); }
  const lineOrder = ['trail', 'path', 'flag', 'gravel', 'sand', 'boardwalk', 'dock', 'steps', 'cobble', 'road', 'bridge', 'ford'];
  for (const t of lineOrder) for (const sh of V) { if (sh.kind !== 'line' || sh.type !== t) continue; const w = Math.max(1.6, sh.hw * 2 * u);
    if (t === 'trail' || t === 'sand') { pathOf(sh); g.strokeStyle = t === 'trail' ? rgba('#7a5a3a', .85) : rgba('#b89a6a', .9); g.lineWidth = 1.4; g.setLineDash(t === 'trail' ? [3, 3] : [2, 2]); g.stroke(); g.setLineDash([]); continue; }
    if (t === 'ford') { g.fillStyle = '#8a8478'; for (let i = 0; i < sh.pts.length / 2; i += 2) { g.beginPath(); g.arc(sh.pts[i * 2] * u, sh.pts[i * 2 + 1] * u, 1.6, 0, 7); g.fill(); } continue; }
    if (t === 'steps') { pathOf(sh); g.strokeStyle = rgba('#7a5a3a', .85); g.lineWidth = Math.min(w, 7); g.setLineDash([1.2, 2.2]); g.stroke(); g.setLineDash([]); continue; }
    if (t === 'bridge') { const P = sh.pts, n = P.length / 2, ax = P[0] * u, ay = P[1] * u, bx = P[n * 2 - 2] * u, by = P[n * 2 - 1] * u, L = Math.hypot(bx - ax, by - ay) || 1, nx = -(by - ay) / L * Math.min(w, 9) / 2, ny = (bx - ax) / L * Math.min(w, 9) / 2;
      g.fillStyle = '#e8d2ac'; g.strokeStyle = rgba(INK, .8); g.lineWidth = 1; g.beginPath(); g.moveTo(ax + nx, ay + ny); g.lineTo(bx + nx, by + ny); g.lineTo(bx - nx, by - ny); g.lineTo(ax - nx, ay - ny); g.closePath(); g.fill(); g.beginPath(); g.moveTo(ax + nx, ay + ny); g.lineTo(bx + nx, by + ny); g.moveTo(ax - nx, ay - ny); g.lineTo(bx - nx, by - ny); g.stroke(); continue; }
    const fill = { road: '#fbf5e6', path: '#f2dcc8', flag: '#efe6d4', gravel: '#f4ead4', boardwalk: '#e2c7a0', dock: '#d6b892', cobble: '#ece3d2', bridge: '#d8b88a' }[t] || '#f6efdf';
    pathOf(sh); g.strokeStyle = rgba(INK, .65); g.lineWidth = w + 2; g.stroke(); pathOf(sh); g.strokeStyle = fill; g.lineWidth = w; g.stroke();
    if (t === 'road' && sh.opts?.line) { pathOf(sh); g.strokeStyle = rgba('#c8a050', .7); g.lineWidth = .7; g.setLineDash([4, 4]); g.stroke(); g.setLineDash([]); } }
  // ---- 3. hedges and fences ----
  for (const o of sc.objects) if (o.t === 'run') { const r = o.p; if (r.kind === 'rope') continue; g.strokeStyle = r.kind === 'hedge' ? '#5e8a4e' : r.kind === 'stone' ? '#a8a296' : r.kind === 'picket' ? '#fbf8f0' : '#8a6a4a'; g.lineWidth = r.kind === 'hedge' ? 2.6 : 1.2;
    // the run's piece is stored as points relative to its anchor: draw it as the line from its bounding corners is not enough, so redraw from the original run points
    if (!r._drawn) { r._drawn = true; const pts = r.pts; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x * K, y * K) : g.moveTo(x * K, y * K)); if (r.kind === 'picket') g.setLineDash([2, 1.5]); g.stroke(); g.setLineDash([]); } }
  for (const o of sc.objects) if (o.t === 'run') o.p._drawn = false;
  yield;
  // ---- 4. trees: little inked canopies, lit from the upper left (pines as small dark spires); a few per tile at most ----
  const trees = sc.objects.filter(o => o.kind === 'prop' && (o.t === 'tree' || o.t === 'wood_tree')).map(o => ({ x: o.x, y: o.y, p: o.p }));
  for (let ty = 0; ty < H; ty++) for (let tx = 0; tx < W; tx++) if ((under[ty][tx] === 'forest' || under[ty][tx] === 'woods') && !sc.solid[ty][tx] && hash(tx, ty, 31) > .35) // the woods drawn as woods: a crown on most tiles
    trees.push({ x: (tx + .2 + hash(tx, ty, 32) * .6) * TS, y: (ty + .3 + hash(tx, ty, 33) * .6) * TS, p: { kind: ['tall_pine', 'beech', 'oak', 'birch', 'spruce', 'beech'][Math.floor(hash(tx, ty, 34) * 6)], scale: .75 + hash(tx, ty, 35) * .3 } });
  trees.sort((a, b) => a.y - b.y);
  for (const o of trees) { const k = o.p.kind, s = o.p.scale || 1, x = o.x * u, y = o.y * u, pine = k === 'pine' || k === 'tall_pine' || k === 'spruce';
    const leaf = winter ? (pine ? '#5a7a62' : null) : autumn && !pine ? ['#c8783a', '#d8a040', '#b8582a'][Math.floor(hash(o.x | 0, 1, 2) * 3)] : pine ? '#4e7a54' : k === 'birch' ? '#9ac46a' : k === 'dogwood' && se === 'spring' ? '#f6f2f4' : k === 'apple' || k === 'cherry' ? (se === 'spring' ? '#f4c8d4' : '#8ab85e') : '#6f9e52';
    g.fillStyle = 'rgba(60,50,40,.18)'; g.beginPath(); g.ellipse(x + 2.5, y + 1, 5 * s, 2.2 * s, 0, 0, 7); g.fill();
    if (!leaf) { g.strokeStyle = rgba('#6a5040', .8); g.lineWidth = .9; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 9 * s); g.moveTo(x, y - 5 * s); g.lineTo(x - 3 * s, y - 8 * s); g.moveTo(x, y - 6 * s); g.lineTo(x + 3 * s, y - 9 * s); g.stroke(); continue; }
    if (pine) { g.fillStyle = leaf; g.strokeStyle = rgba(INK, .7); g.lineWidth = .8; g.beginPath(); g.moveTo(x, y - 12 * s); g.lineTo(x + 4 * s, y); g.lineTo(x - 4 * s, y); g.closePath(); g.fill(); g.stroke(); continue; }
    const r = (k === 'old_oak' || k === 'elm' || k === 'beech' || k === 'willow' ? 6.4 : k === 'birch' || k === 'dogwood' || k === 'apple' || k === 'cherry' ? 3.6 : 5) * s;
    g.strokeStyle = rgba('#6a5040', .9); g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - r * .8); g.stroke();
    g.fillStyle = leaf; g.strokeStyle = rgba(INK, .7); g.lineWidth = .8; g.beginPath(); g.arc(x, y - r * 1.2, r, 0, 7); g.fill(); g.stroke();
    g.fillStyle = 'rgba(255,255,235,.35)'; g.beginPath(); g.arc(x - r * .3, y - r * 1.45, r * .45, 0, 7); g.fill(); }
  // ---- 5. the little things that make it a place: boats, the lighthouse, umbrellas on the sand, the gazebos ----
  for (const o of sc.objects) { if (o.kind !== 'prop') continue; const x = o.x * u, y = o.y * u, t = o.t;
    if (t === 'boat' || t === 'yacht') { g.fillStyle = '#fbf8f0'; g.strokeStyle = rgba(INK, .7); g.lineWidth = .7; g.beginPath(); g.moveTo(x - 4, y - 1); g.lineTo(x + 4, y - 1); g.lineTo(x + 2.6, y + 1); g.lineTo(x - 2.6, y + 1); g.closePath(); g.fill(); g.stroke(); if (o.p.boat === 'sail') { g.beginPath(); g.moveTo(x, y - 1); g.lineTo(x, y - 9); g.lineTo(x + 4, y - 2); g.closePath(); g.fill(); g.stroke(); } }
    else if (t === 'lighthouse') { g.fillStyle = '#fbf8f0'; g.strokeStyle = INK; g.lineWidth = 1; g.beginPath(); g.moveTo(x - 4, y); g.lineTo(x - 2.6, y - 20); g.lineTo(x + 2.6, y - 20); g.lineTo(x + 4, y); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#c8283a'; g.fillRect(x - 3.4, y - 12, 6.8, 3); g.fillStyle = '#f2d060'; g.fillRect(x - 2, y - 24, 4, 4); g.strokeRect(x - 2, y - 24, 4, 4); g.fillStyle = INK; g.beginPath(); g.moveTo(x - 3, y - 24); g.lineTo(x, y - 28); g.lineTo(x + 3, y - 24); g.fill();
      g.strokeStyle = 'rgba(242,208,96,.5)'; g.lineWidth = 1; for (const a of [-.4, .4, 2.7, 3.5]) { g.beginPath(); g.moveTo(x, y - 22); g.lineTo(x + Math.cos(a) * 18, y - 22 + Math.sin(a) * 9); g.stroke(); } }
    else if (t === 'umbrella' && hash(o.x | 0, o.y | 0, 3) > .4) { g.fillStyle = o.p.c || '#e8506a'; g.beginPath(); g.arc(x, y - 2, 2.2, Math.PI, 0); g.fill(); }
    else if (t === 'gazebo') { g.fillStyle = '#fbf8f0'; g.strokeStyle = INK; g.lineWidth = .9; g.beginPath(); g.moveTo(x - 6, y); g.lineTo(x - 6, y - 5); g.lineTo(x, y - 10); g.lineTo(x + 6, y - 5); g.lineTo(x + 6, y); g.closePath(); g.fill(); g.stroke(); }
    else if (t === 'fountain') { g.fillStyle = '#bfe2ea'; g.strokeStyle = rgba(INK, .7); g.lineWidth = .8; g.beginPath(); g.ellipse(x, y - 1, 5, 2.6, 0, 0, 7); g.fill(); g.stroke(); }
    else if (t === 'kiosk' || t === 'stand' || t === 'market_stall') { const w = (o.p.w || 3) * K * .8; g.fillStyle = o.p.c || '#e88aa8'; g.strokeStyle = rgba(INK, .7); g.lineWidth = .8; g.fillRect(x - w / 2, y - 5, w, 4); g.strokeRect(x - w / 2, y - 5, w, 4); } }
  yield;
  // ---- 6. the buildings: a little house each, its wall and its roof in its own colours, a door, windows; then its name ----
  const blds = sc.objects.filter(o => o.kind === 'building').sort((a, b) => a.y - b.y);
  for (const o of blds) drawHouse(g, o.b, winter);
  // ---- 7. names: who lives where, under each house; the venues in small capitals ----
  g.textAlign = 'center'; g.textBaseline = 'top'; const taken = [];
  for (const o of blds) { const b = o.b, x = (b.x + b.w / 2) * K, house = G.isHouse?.(b), hh = house ? G.household?.(b.home) : null;
    let text = house ? (hh?.title || b.name) : b.name.replace(/ ·.*$/, '').replace(/,.*$/, '').replace(/^The /, '');
    g.font = house ? `italic 600 12.5px ${body}` : `600 10px ${body}`; if (!house) text = text.toUpperCase();
    let lines = [text]; if (g.measureText(text).width > b.w * K + 14) { const words = text.split(' '), h = Math.ceil(words.length / 2); lines = [words.slice(0, h).join(' '), words.slice(h).join(' ')]; }
    if (house && lines.length > 1 && hh?.main?.length > 2) lines = [text.replace(/,.*$/, '').replace(/ & .*$/, '') + ' & family'];
    const lw = Math.max(...lines.map(l => g.measureText(l).width)), lh = lines.length * 12; let y = (b.y + b.d) * K + 3;
    for (let tries = 0; tries < 4 && taken.some(r => Math.abs(r[0] - x) < (r[2] + lw) / 2 + 2 && Math.abs(r[1] - y) < (r[3] + lh) / 2 + 1); tries++) y += 12;
    taken.push([x, y, lw, lh]); lines.forEach((l, i) => { halo(g, l, x, y + i * 12, 3); g.fillStyle = house ? '#5a3a3e' : '#3b3a4a'; g.fillText(l, x, y + i * 12); }); }
  // ---- 8. the road names, along their curves ----
  for (const L of world.map.labels || []) if (L.road) { const sh = nearestLine(V, L.x, L.y); if (sh) textOnCurve(g, sh, L.text, L.x * TS, L.y * TS, u, `italic 600 12px ${body}`); }
  // ---- 9. the areas, in script ----
  g.textBaseline = 'middle';
  for (const L of world.map.labels || []) if (L.area) { const sz = (L.size || 38) * 1.15; g.font = `${sz}px ${script}`; halo(g, L.text, L.x * K, L.y * K, 6, 'rgba(250,244,230,.75)'); g.fillStyle = '#3b2a2e'; g.fillText(L.text, L.x * K, L.y * K); }
  // ---- 10. a compass rose in the sea, the cartouche, the border ----
  compass(g, CW - 90, CHh - 90, 44); cartouche(g, CW, CHh, ms.title || world.map.name || '', ms.sub || '', script, body);
  g.strokeStyle = rgba(INK, .8); g.lineWidth = 3; g.strokeRect(6, 6, CW - 12, CHh - 12); g.lineWidth = 1; g.strokeRect(13, 13, CW - 26, CHh - 26);
  return c;
}

// a little house in 3/4 view: the roof over the back of the footprint, the front wall at the bottom, a door and windows
function drawHouse(g, b, winter) {
  const st = b, x = b.x * K, y = b.y * K, w = b.w * K, d = b.d * K, wall = b.wall || { glass: '#f2f0ec', brick: '#b0583e', barn: '#9a4a3a', motel: '#f0e4cc', diner: '#e8e6e0' }[b.style] || '#efe8da', roof = b.roof || { glass: '#e8e6e2', brick: '#4a4f58', georgian: '#4e5560', hotel: '#5e7a74', barn: '#5a5658', motel: '#c06a4a', church: '#5a5a62', diner: '#d8d6d2' }[b.style] || '#6c6a6c';
  const flat = ['glass', 'motel', 'diner'].includes(b.style), wallH = Math.min(d * .42, 14), front = b.roofType === 'front' || b.style === 'shack';
  g.fillStyle = 'rgba(60,40,50,.22)'; g.fillRect(x + 4, y + 4, w, d);
  // roof
  g.strokeStyle = INK; g.lineWidth = 1.1; g.lineJoin = 'round';
  const ry = y + d - wallH; let rc = winter ? mix(roof, '#f4f6fa', .6) : roof;
  if (flat) { g.fillStyle = rc; g.fillRect(x, y + 2, w, ry - y - 2); g.strokeRect(x, y + 2, w, ry - y - 2); }
  else if (front) { g.fillStyle = shade(rc, 1.08); g.beginPath(); g.moveTo(x - 1, ry); g.lineTo(x + w / 2, y); g.lineTo(x + w / 2, y + 2); g.lineTo(x - 1, ry); g.fill(); g.beginPath(); g.moveTo(x - 1, ry); g.lineTo(x + w / 2, y); g.lineTo(x + w + 1, ry); g.closePath(); g.fillStyle = rc; g.fill(); g.stroke(); g.fillStyle = shade(rc, .8); g.beginPath(); g.moveTo(x + w / 2, y); g.lineTo(x + w + 1, ry); g.lineTo(x + w / 2, ry); g.fill(); }
  else { const inset = b.roofType === 'hip' || b.style === 'georgian' || b.style === 'brick' ? Math.min(w * .2, 8) : 0; g.fillStyle = rc; g.beginPath(); g.moveTo(x - 1.5, ry); g.lineTo(x + inset, y + 1); g.lineTo(x + w - inset, y + 1); g.lineTo(x + w + 1.5, ry); g.closePath(); g.fill(); g.stroke();
    g.strokeStyle = rgba(INK, .35); g.lineWidth = .6; for (let yy = y + 4; yy < ry - 1; yy += 3) { g.beginPath(); g.moveTo(x, yy); g.lineTo(x + w, yy); g.stroke(); } g.strokeStyle = INK; g.lineWidth = 1.1;
    const nd = Math.min(b.dormers || 0, Math.floor(w / 14)); for (let i = 0; i < nd; i++) { const dx = x + w * (i + 1) / (nd + 1); g.fillStyle = wall; g.fillRect(dx - 2.5, ry - 7, 5, 5); g.strokeRect(dx - 2.5, ry - 7, 5, 5); } }
  if (b.style === 'church' || b.steeple) { const cx = x + w / 2; g.fillStyle = '#fbf8f0'; g.fillRect(cx - 3, y - 6, 6, 10); g.strokeRect(cx - 3, y - 6, 6, 10); g.fillStyle = rc; g.beginPath(); g.moveTo(cx - 4, y - 6); g.lineTo(cx, y - 18); g.lineTo(cx + 4, y - 6); g.closePath(); g.fill(); g.stroke(); }
  if (w > 150 && !flat) { const cx = x + w / 2; g.fillStyle = '#fbf8f0'; g.fillRect(cx - 3, y - 4, 6, 5); g.strokeRect(cx - 3, y - 4, 6, 5); }
  // wall, windows, door(s)
  g.fillStyle = wall; g.fillRect(x, ry, w, wallH); g.strokeRect(x, ry, w, wallH);
  const glass = b.style === 'glass'; g.fillStyle = glass ? '#9cc4dc' : '#7a9ab8';
  for (let wx = x + 4; wx < x + w - 4; wx += glass ? 5 : 7) g.fillRect(wx, ry + wallH * .25, glass ? 4 : 2.4, wallH * .35);
  g.fillStyle = b.doorColor || '#3a3a4a'; for (const dd of b.doors || [{ dx: Math.floor(b.w / 2) }]) { if (dd.hide) continue; const dx = x + (dd.dx + .5) * K; g.fillRect(dx - 2, ry + wallH * .4, 4, wallH * .6); }
  if (b.awning) { g.fillStyle = b.awning; g.fillRect(x + 2, ry + 1, w - 4, 2.4); }
  if (b.neonText) { g.fillStyle = b.neon || '#ff4fa0'; g.fillRect(x + w / 2 - 6, ry - 3, 12, 3); }
}
function halo(g, t, x, y, wdt, c = 'rgba(250,244,230,.85)') { g.lineWidth = wdt; g.strokeStyle = c; g.lineJoin = 'round'; g.strokeText(t, x, y); }
function nearestLine(V, x, y) { let best = null, bd = 1e9; for (const sh of V) { if (sh.kind !== 'line' || sh.type !== 'road') continue; for (let i = 0; i < sh.pts.length / 2; i++) { const d = Math.hypot(sh.pts[i * 2] / TS - x, sh.pts[i * 2 + 1] / TS - y); if (d < bd) { bd = d; best = sh; } } } return bd < 3 ? best : null; }
// letters set one by one along the curve, centred where the label is, upright enough to read
function textOnCurve(g, sh, text, x, y, u, font) {
  const P = sh.pts, n = P.length / 2; let i0 = 0, bd = 1e9; for (let i = 0; i < n; i++) { const d = Math.hypot(P[i * 2] - x, P[i * 2 + 1] - y); if (d < bd) { bd = d; i0 = i; } }
  g.font = font; const total = g.measureText(text).width / u; const cum = [0]; for (let i = 1; i < n; i++) cum[i] = cum[i - 1] + Math.hypot(P[i * 2] - P[i * 2 - 2], P[i * 2 + 1] - P[i * 2 - 1]);
  const flip = P[Math.min(n - 1, i0 + 1) * 2] < P[Math.max(0, i0 - 1) * 2]; let s = cum[i0] + (flip ? total / 2 : -total / 2);
  const at = s0 => { let i = 1; while (i < n - 1 && cum[i] < s0) i++; const f = clamp((s0 - cum[i - 1]) / ((cum[i] - cum[i - 1]) || 1), 0, 1); return [P[i * 2 - 2] + (P[i * 2] - P[i * 2 - 2]) * f, P[i * 2 - 1] + (P[i * 2 + 1] - P[i * 2 - 1]) * f, Math.atan2(P[i * 2 + 1] - P[i * 2 - 1], P[i * 2] - P[i * 2 - 2])]; };
  g.textAlign = 'center'; g.textBaseline = 'middle';
  for (const ch of text) { const cw = g.measureText(ch).width / u, [px, py, a] = at(s + (flip ? -cw / 2 : cw / 2)); g.save(); g.translate(px * u, py * u); g.rotate(flip ? a + Math.PI : a); g.lineWidth = 3; g.strokeStyle = 'rgba(251,245,230,.9)'; g.strokeText(ch, 0, 0); g.fillStyle = '#5a4a44'; g.fillText(ch, 0, 0); g.restore(); s += flip ? -cw : cw; }
}
function compass(g, x, y, r) { g.save(); g.translate(x, y); g.strokeStyle = INK; g.lineWidth = 1; g.fillStyle = 'rgba(250,244,230,.7)'; g.beginPath(); g.arc(0, 0, r * .62, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.arc(0, 0, r * .55, 0, 7); g.stroke();
  for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 - Math.PI / 2, L = k % 2 ? r * .55 : r; g.fillStyle = k % 2 ? '#c8a060' : (k === 0 ? '#b8404a' : '#4a3b36'); g.beginPath(); g.moveTo(Math.cos(a) * L, Math.sin(a) * L); g.lineTo(Math.cos(a + .25) * r * .16, Math.sin(a + .25) * r * .16); g.lineTo(0, 0); g.lineTo(Math.cos(a - .25) * r * .16, Math.sin(a - .25) * r * .16); g.closePath(); g.fill(); g.stroke(); }
  g.fillStyle = INK; g.font = `600 13px Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('N', 0, -r - 10); g.restore(); }
function cartouche(g, CW, CHh, title, sub, script, body) { const w = 330, h = 96, x = 40, y = CHh - h - 34; g.save(); // over the sea, in the corner
  g.fillStyle = 'rgba(250,244,230,.92)'; g.strokeStyle = INK; g.lineWidth = 1.4; g.beginPath(); g.roundRect(x, y, w, h, 14); g.fill(); g.stroke(); g.lineWidth = .7; g.beginPath(); g.roundRect(x + 6, y + 6, w - 12, h - 12, 10); g.stroke();
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#3b2a2e'; g.font = `52px ${script}`; g.fillText(title, x + w / 2, y + 42); g.font = `italic 14px ${body}`; g.fillStyle = '#6a5a54'; g.fillText(sub, x + w / 2, y + 76); g.restore(); }
// helpers
const bump = t => { t = Math.abs(t); return t < 1 ? (1.5 * t - 2.5) * t * t + 1 : t < 2 ? ((-.5 * t + 2.5) * t - 4) * t + 2 : 0; }; // a smooth (Catmull-Rom) kernel
function sample(arr, W, H, fx, fy) { fx -= .5; fy -= .5; const x0 = clamp(Math.floor(fx), 0, W - 1), y0 = clamp(Math.floor(fy), 0, H - 1), x1 = Math.min(W - 1, x0 + 1), y1 = Math.min(H - 1, y0 + 1), tx = clamp(fx - x0, 0, 1), ty = clamp(fy - y0, 0, 1);
  return (arr[y0 * W + x0] * (1 - tx) + arr[y0 * W + x1] * tx) * (1 - ty) + (arr[y1 * W + x0] * (1 - tx) + arr[y1 * W + x1] * tx) * ty; }
function hexRgb(h) { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
function fbm2(x, y) { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, a = hash(xi, yi, 21), b = hash(xi + 1, yi, 21), c = hash(xi, yi + 1, 21), d = hash(xi + 1, yi + 1, 21), sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy); return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy; }
