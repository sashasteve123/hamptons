// Restyled people: painted figures and portraits (baked by tools/bake-people.py) repainted in a
// character's own colours. Every pixel carries a label (skin, hair, main garment, second garment,
// keep); hair and garments take the new colour at the painted pixel's own lightness, so folds,
// shine and shadow survive; skin is gently shifted; eyes and lips stay as painted.
import { hexToRgb, clamp } from '../core/util.js';
import { backdrop, glowHalo, sparkle, finish } from './portrait.js';
import { outfitSpec, drawBody, drawBust, drawEarrings, gaitBob, drawHat } from './dress.js';

const SKIN = 1, HAIR = 2, GA = 3, GB = 4, KEEP = 5;
const loadImg = src => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('image ' + src)); i.src = src; });
const lum = (r, g, b) => .299 * r + .587 * g + .114 * b;

export function makeRestyle(base, meta) {
  const sources = new Map(), cache = new Map();
  async function load(name) {
    if (sources.has(name)) return sources.get(name);
    const m = meta[name]; if (!m) return null;
    const p = (async () => {
      const out = { name, meta: m };
      for (const kind of ['walk', 'face']) {
        if (!m[kind]) continue;
        const [img, mask] = await Promise.all([loadImg(`${base}/${name}-${kind}.webp`), loadImg(`${base}/${name}-${kind}-mask.png`)]);
        const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d', { willReadFrequently: true });
        g.drawImage(img, 0, 0); const px = g.getImageData(0, 0, c.width, c.height);
        g.clearRect(0, 0, c.width, c.height); g.drawImage(mask, 0, 0); const mk = g.getImageData(0, 0, c.width, c.height).data;
        const lab = new Uint8Array(c.width * c.height); for (let i = 0; i < lab.length; i++) lab[i] = Math.round(mk[i * 4] / 40);
        // the reference lightness of each label (its median-ish average), so new colours sit at the same depth
        const sum = new Float64Array(6), n = new Float64Array(6), avg = [];
        for (let i = 0; i < lab.length; i++) { const k = lab[i]; if (!k || px.data[i * 4 + 3] < 80) continue; const o = i * 4; sum[k] += lum(px.data[o], px.data[o + 1], px.data[o + 2]); n[k]++; }
        for (let k = 0; k < 6; k++) avg[k] = n[k] ? sum[k] / n[k] : 128;
        const meanRgb = k => { let r = 0, gg = 0, b = 0, c2 = 0; for (let i = 0; i < lab.length; i++) if (lab[i] === k && px.data[i * 4 + 3] > 80) { r += px.data[i * 4]; gg += px.data[i * 4 + 1]; b += px.data[i * 4 + 2]; c2++; } return c2 ? [r / c2, gg / c2, b / c2] : [200, 160, 140]; };
        out[kind] = { w: c.width, h: c.height, data: px.data, lab, avg, skin: meanRgb(SKIN), portrait: kind === 'face' };
        if (kind === 'face' && m.hairMask) { // GLAM: where this painting's hair is (tools/bake-hair-mask.py), so the salon can dye it and pin it up
          const hm = await loadImg(`${base}/${name}-face-hairmask.png`).catch(() => null);
          if (hm) { g.clearRect(0, 0, c.width, c.height); g.drawImage(hm, 0, 0); const hd = g.getImageData(0, 0, c.width, c.height).data, hl = new Uint8Array(lab); let sm = 0, k = 0;
            for (let i = 0; i < hl.length; i++) { if (hl[i] === HAIR) hl[i] = KEEP; if (hd[i * 4] > 127 && hl[i] !== SKIN) { hl[i] = HAIR; if (px.data[i * 4 + 3] > 80) { sm += lum(px.data[i * 4], px.data[i * 4 + 1], px.data[i * 4 + 2]); k++; } } }
            const av = avg.slice(); av[HAIR] = k ? sm / k : 128; out.face.hairLab = { ...out.face, lab: hl, avg: av, found: true }; } }
      }
      return out;
    })();
    sources.set(name, p);
    return p;
  }

  // Repaint one picture. col: { skin, hair, a, b } as hex. Returns a canvas.
  function paint(pic, col) {
    const c = document.createElement('canvas'); c.width = pic.w; c.height = pic.h;
    const g = c.getContext('2d'), out = g.createImageData(pic.w, pic.h), d = out.data, s = pic.data, L = pic.lab;
    const T = { [HAIR]: col.hair && !col.keepHair ? hexToRgb(col.hair) : null, [GA]: hexToRgb(col.a), [GB]: hexToRgb(col.b || col.a) };
    const lip = col.lips ? hexToRgb(col.lips) : null;
    const sk = col.skin ? hexToRgb(col.skin) : null, sr = pic.skin, skf = sk ? [sk[0] / sr[0], sk[1] / sr[1], sk[2] / sr[2]] : [1, 1, 1];
    // a light target (white linen) needs gentler contrast than a dark one, or folds turn to grey stripes
    const gain = {}; for (const k of [HAIR, GA, GB]) { const t = T[k]; if (!t) continue; const tl = lum(t[0], t[1], t[2]) / 255; gain[k] = tl > .8 ? .55 : tl > .6 ? .8 : 1; }
    const bare = col.bare && pic.portrait; // a portrait in swimwear: the shoulders are skin, not cloth
    for (let i = 0; i < L.length; i++) {
      const o = i * 4, k0 = L[i], k = bare && (k0 === GA || k0 === GB || (k0 === KEEP && i / pic.w > pic.h * .58)) ? SKIN : k0, r0 = s[o], g0 = s[o + 1], b0 = s[o + 2];
      // cloth turned to skin keeps its folds as soft shading around the skin's own lightness
      const sh = k !== k0 ? lum(r0, g0, b0) / Math.max(8, pic.avg[k0]) : 1, r = k !== k0 ? clamp(sr[0] * (.82 + .18 * sh), 0, 255) : r0, gg = k !== k0 ? clamp(sr[1] * (.82 + .18 * sh), 0, 255) : g0, b = k !== k0 ? clamp(sr[2] * (.82 + .18 * sh), 0, 255) : b0;
      d[o + 3] = s[o + 3];
      if ((k === HAIR && T[HAIR]) || k === GA || k === GB) {
        const t = T[k], ratio = lum(r, gg, b) / Math.max(8, pic.avg[k]), q = 1 + (ratio - 1) * gain[k];
        if (q <= 1) { d[o] = t[0] * q; d[o + 1] = t[1] * q; d[o + 2] = t[2] * q; }
        else { const w = Math.min(k === HAIR ? (lum(t[0], t[1], t[2]) < 90 ? .16 : .38) : 1, (q - 1) * .85); d[o] = t[0] + (255 - t[0]) * w; d[o + 1] = t[1] + (255 - t[1]) * w; d[o + 2] = t[2] + (255 - t[2]) * w; }
      } else if (k === 0 && pic.bg && col.bgTop) { // the old room behind a portrait, repainted as a light, hazy summer room
        const y = Math.floor(i / pic.w) / pic.h, top = col.bgTop, bot = col.bgBot, l = lum(r, gg, b) / 255, v = .62 + l * .48, m = .72;
        d[o] = clamp(r * (1 - m) + (top[0] + (bot[0] - top[0]) * y) * v * m, 0, 255); d[o + 1] = clamp(gg * (1 - m) + (top[1] + (bot[1] - top[1]) * y) * v * m, 0, 255); d[o + 2] = clamp(b * (1 - m) + (top[2] + (bot[2] - top[2]) * y) * v * m, 0, 255);
      } else if (k === SKIN) { d[o] = clamp(r * skf[0], 0, 255); d[o + 1] = clamp(gg * skf[1], 0, 255); d[o + 2] = clamp(b * skf[2], 0, 255); }
      else if (k === KEEP && lip && r > gg * 1.25 && r > b * 1.15 && r > 90) { const m = .62; d[o] = r * (1 - m) + lip[0] * m * (r / 200); d[o + 1] = gg * (1 - m) + lip[1] * m * (r / 200); d[o + 2] = b * (1 - m) + lip[2] * m * (r / 200); }
      else { d[o] = r; d[o + 1] = gg; d[o + 2] = b; }
    }
    g.putImageData(out, 0, 0);
    return c;
  }
  const key = (name, kind, col) => name + kind + col.skin + col.hair + col.a + col.b + (col.lips || '') + (col.bare ? 'bare' : '') + (col.spec ? JSON.stringify(col.spec) + (col.build || '') + (col.hairLength || '') + (col.hairFull ? 'F' : '') + (col.glow ? 'g' : '') : '') + (col.hairDo || '') + (col.dyed ? 'd' : '') + (col.neckFix ? 'n' : '') + (kind === 'f' && col.makeup ? JSON.stringify(col.makeup) : '');
  // SMOOTH: a sheet is baked a cell at a time (bakeSteps), so it can be spread over frames: first the cells for standing,
  // sitting and holding (then the sheet can be drawn), then the walk, one way of facing at a time, the way they're walking first.
  // walkSheet(src, col) bakes all of it at once; sheet(src, col, opt) returns what is ready (or null) and lets pump() do the rest.
  const keep = (k, c) => { cache.set(k, c); while (cache.size > 120) { const k0 = cache.keys().next().value; cache.delete(k0); jobs.delete(k0); } };
  const touch = (k, c) => { cache.delete(k); cache.set(k, c); return c; }; // least recently drawn goes first
  const jobs = new Map(); let frameNo = 0;
  const job = (src, col, k) => { let j = jobs.get(k); if (!j) { j = { k, pri: Infinity, seen: -1, want: null, out: null }; j.it = bakeSteps(src, col, j, c => keep(k, c), paint); jobs.set(k, j); } return j; };
  const step = j => { const r = j.it.next(); if (r.done) { jobs.delete(j.k); if (r.value && !cache.has(j.k)) keep(j.k, r.value); } return r.done; };
  function walkSheet(src, col) { const k = key(src.name, 'w', col); let c = cache.get(k); if (c && !c._job) return touch(k, c); const j = job(src, col, k); while (!step(j)); return cache.get(k); }
  function sheet(src, col, opt = {}) { const k = key(src.name, 'w', col), c = cache.get(k);
    if (c && !c._job) return touch(k, c);
    const j = job(src, col, k); if (j.seen !== frameNo) { j.seen = frameNo; j.pri = Infinity; } j.pri = Math.min(j.pri, opt.pri ?? 1e6); if (opt.dir && c) j.want = opt.dir;
    if (opt.now) { while (!j.out && !step(j)); if (opt.dir) { j.want = opt.dir; while (j.out?._job && !j.out._gait[opt.dir] && !step(j)); } } // the first frame somewhere new: everyone in view is drawn at once
    return cache.get(k) || null; }
  // a few ms a frame: the sheets still to bake, the nearest first (base cells before anyone's walk), the walk being walked first
  function pump(ms) { frameNo++; const end = performance.now() + ms;
    while (jobs.size && performance.now() < end) { let best = null, bs = Infinity; for (const j of jobs.values()) { const s = (j.out ? (j.want && !j.out._gait[j.want] ? 1e5 : 1e7) : 0) + Math.min(j.pri, 1e5 - 1); if (s < bs) { bs = s; best = j; } }
      if (!best) break; step(best); } }
  function faceCanvas(src, col) {
    if (src.meta.bakedHair && !col.dyed) col = { ...col, keepHair: true };   // the bake already chose this hair's colour (unless it has been dyed since: GLAM)
    if ((col.dyed || col.hairDo) && !src.meta.bakedHair && src.face.hairLab) { src = { ...src, face: src.face.hairLab }; if (!col.dyed) col = { ...col, keepHair: true }; } // GLAM: a painting whose hair was found (tools/bake-hair-mask.py): dyed, or pinned up
    const k = key(src.name, 'f', col); let c = cache.get(k); if (!c) { c = paint(src.face, col); if (col.spec) c = dressPortrait(c, src, col); cache.set(k, c); if (cache.size > 120) cache.delete(cache.keys().next().value); } return c; }
  const has = (src, col) => { const c = cache.get(key(src.name, 'w', col)); return !!c && !c._job; };
  return { load, walkSheet, sheet, pump, pending: () => jobs.size, faceCanvas, sources, has, meta };
}

// SMOOTH: the bake as steps. The painting is recoloured, then the cells are drawn one at a time (each yields): first all but
// the walk, and the sheet is handed over (onBase) to be drawn while the walk is done, one way of facing at a time, the one
// job.want asks for first (whichever way they are walking). out._gait says which ways are done; out._job is there until all are.
function* bakeSteps(src, col, job, onBase, paint) {
  let c = paint(src.walk, col); yield;
  if (!col.spec) { job.out = c; c._gait = { front: true, side: true, back: true }; onBase(c); return c; }
  return yield* dressSheet(c, src, col, job, onBase);
}
// Pick the colours a restyled figure wears for an outfit: the main garment and a second one.
// Every frame keeps its painted head and hair; the body and clothes are generated (dress.js).
function* dressSheet(painted, src, col, job, onBase) {
  const pic = src.walk, W = painted.width, L = pic.lab, frames = src.meta.walk.frames, sex = src.meta.sex;
  const Hs = frames.find(f => f.key === 'stand:front:0').oy, u = Hs / 100;
  // The sheet is all cells, each the painted head (and long painted hair) over a body drawn fresh, wide enough for that body:
  // every painted frame gets one (standing, a step, evening, seated: f.p remembers where it was in the painting), and then the
  // walk (GN poses round a stride for each way of facing, the figure rising and falling as it goes), seated on a chair (seat:*,
  // legs and all) and a hand up holding something, standing (hold:*) or seated (seathold:*), each with the head of the standing
  // frame that faces that way. Cells are PAD taller than the painting: from the front, the foot stepping toward you lands lower.
  if (!src.meta.walk._gait) { let x = 0; const add = o => { frames.push({ ...o, x }); x += o.w; };
    // (a step seen from behind is never shown, nor the painted sitting front and side: they share the cell of the standing one)
    const alias = f => { const [kind, dir, st] = f.key.split(':'); return kind === 'sit' && dir !== 'back' ? 'seat:' + dir : dir === 'back' && +st ? `${kind}:back:0` : null; };
    for (const f of frames.slice()) { const [kind, dir] = f.key.split(':'), w = kind === 'sit' ? (dir === 'side' ? 104 : 72) : dir === 'side' ? 80 : 72;
      f.p = { x: f.x, w: f.w, h: f.h, ox: f.ox, oy: f.oy }; if (alias(f)) { f.alias = alias(f); continue; } Object.assign(f, { x, w, h: f.h + PAD, ox: kind === 'sit' && dir === 'side' ? 36 : w / 2 }); x += w; }
    for (const dir of ['front', 'side', 'back']) { const b = frames.find(f => f.key === `stand:${dir}:0`); if (!b) continue; const w = dir === 'side' ? 88 : 72, h = b.h;
      for (let k = 0; k < GN; k++) add({ key: `gait:${dir}:${k}`, dir, gait: k, base: b.key, w, h, ox: w / 2, oy: b.oy });
      const cut = Math.round(b.oy * .56), sw = dir === 'side' ? 104 : 72, sox = dir === 'side' ? 36 : 36, soy = Math.round(b.oy * (dir === 'side' ? .74 : SEAT_FB)); // the floor under the hips: seated, the head is lower than standing (dress.js drawBody, seat)
      add({ key: `seat:${dir}`, dir, seat: true, base: b.key, w: sw, h, ox: sox, oy: soy, cut }); add({ key: `ground:${dir}`, dir, seat: true, ground: true, base: b.key, w: sw, h, ox: sox, oy: Math.round(b.oy * .52), cut }); // on a chair; on the ground (a blanket)
      if (dir !== 'back') add({ key: `fold:${dir}`, dir, fold: true, base: b.key, w: 72, h, ox: 36, oy: b.oy }); // LIVES: arms folded (cross, or keeping someone out)
      if (dir !== 'back') { add({ key: `hold:${dir}`, dir, hold: true, base: b.key, w: dir === 'side' ? 76 : 72, h, ox: dir === 'side' ? 32 : 36, oy: b.oy }); add({ key: `seathold:${dir}`, dir, seat: true, hold: true, base: b.key, w: sw, h, ox: sox, oy: soy, cut }); } }
    for (const f of frames) if (f.alias) { const t = frames.find(x => x.key === f.alias); if (t) Object.assign(f, { x: t.x, w: t.w, h: t.h, ox: t.ox, oy: t.oy, cut: t.cut, seat: t.seat }); }
    src.meta.walk._gait = GN; src.meta.walk._w = x; }
  const OW = src.meta.walk._w, OH = painted.height + PAD, skin = col.skin || '#e8c4a8';
  const out = document.createElement('canvas'); out.width = OW; out.height = OH; const og = out.getContext('2d');
  // SMOOTH: each cell is drawn in a cell-sized canvas (in the sheet's coordinates), then laid into the sheet: body, painted
  // head, hair in front, in that order, so a cell is finished in one step and the work can be spread over frames
  const cc = document.createElement('canvas'); cc.width = Math.max(...frames.map(f => f.alias ? 0 : f.w)); cc.height = OH; const g = cc.getContext('2d');
  const pg = painted.getContext('2d'), im = pg.getImageData(0, 0, W, painted.height), d = im.data;
  // long hair is the same shape in every cell that faces one way: painted once, then stamped (leaning with the stride)
  const stamps = new Map(), HX = Math.round(16 * u), HY = Math.round(14 * u);
  const hairStamp = (k, cx, ny, sway, draw) => { let c = stamps.get(k); if (!c) { c = document.createElement('canvas'); c.width = 2 * HX; c.height = Math.round(44 * u); draw(c.getContext('2d')); stamps.set(k, c); }
    swayed(g, cx, ny, 25 * u, sway, () => g.drawImage(c, cx - HX, ny - HY)); };
  const lay = f => og.drawImage(cc, 0, 0, f.w, OH, f.x, 0, f.w, OH), fresh = f => { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cc.width, OH); g.setTransform(1, 0, 0, 1, -f.x, 0); };
  const NY = new Map(); // this bake's neck line, bob and stride phase per cell (the frames themselves are shared by every outfit)
  const cell = (f, q, body) => { const { ny, bob, ph } = NY.get(f), dir = f.dir || f.key.split(':')[1], cx = Math.round(f.x + f.ox);
    fresh(f); body(); lay(f); // hair behind and the body
    og.save(); og.beginPath(); og.rect(f.x, 0, f.w, OH); og.clip(); og.drawImage(painted, q.x, 0, q.w, q.h, Math.round(f.x + f.ox - q.ox), bob, q.w, q.h); og.restore(); // the painted head
    if (col.hairLength === 'long') { fresh(f); hairStamp('f' + dir, cx, ny, hairSway(ph, f.dir, u), q2 => longHairFront(q2, HX, HY, u, dir, col)); lay(f); }
    if (col.hairDo && !f.key.startsWith('sit')) { fresh(f); hairDoSprite(g, cx, ny, u, dir, col, true, bob, hairSway(ph, f.dir, u)); lay(f); }
    const hd = NY.get(f); if (col.spec?.head && hd.T != null) { fresh(f); drawHat(g, col.spec.head, cx + hd.hx, hd.T + bob, hd.hw, u, dir); lay(f); } }; // WARDROBE: a hat over the head
  let nyFront = null; // where the neck ends seen from the front (the back follows it)
  for (const f of frames) { if (f.base || f.alias) continue;
    const [kind, dir, st] = f.key.split(':'), sit = kind === 'sit', P0 = f.p, pcx = Math.round(P0.x + P0.ox), cx = Math.round(f.x + f.ox);
    // the neck: where cloth first appears under the chin, down the middle of the figure
    let ny = Math.round(.2 * Hs);
    if (dir !== 'back') for (let y = Math.round(.13 * Hs); y < .26 * Hs; y++) { let n = 0; for (let x = pcx - 2; x <= pcx + 2; x++) { const k = L[y * W + x]; if (k === 3 || k === 4) n++; } if (n >= 3) { ny = y; break; } }
    ny = clamp(ny, Math.round(.17 * Hs), Math.round(.215 * Hs));
    if (col.neckFix && dir !== 'back') { // GLAM: hair up (or cut short) shows the neck: where the painting widens below the chin is where the shoulders begin
      const run = y => { let n = 0; for (let x = pcx - 8; x <= pcx + 8; x++) if (L[y * W + x] === 1) n++; return n; }, w0 = run(Math.round(.14 * Hs));
      for (let y = Math.round(.145 * Hs); y < ny; y++) if (run(y) > w0 * 1.3 + 1) { ny = Math.max(Math.round(.158 * Hs), y + Math.round(.6 * u)); break; } }
    // the neck below the chin is never longer than a neck: a painting whose collar is open (skin all the way down) or high
    // (cloth only far below) would otherwise leave a long stalk of painted neck under the head. From behind, as from the front.
    const runAt = y => { let x0 = -1; for (let dx = 0; dx < 4 * u && x0 < 0; dx++) { if (L[y * W + pcx + dx] === 1) x0 = pcx + dx; else if (L[y * W + pcx - dx] === 1) x0 = pcx - dx; } if (x0 < 0) return 0; let l = x0, r = x0; while (l > P0.x && L[y * W + l - 1] === 1) l--; while (r < P0.x + P0.w - 1 && L[y * W + r + 1] === 1) r++; return (r - l + 1) / 2; };
    let chin = null; if (dir !== 'back') { let fw = 0; for (let y = Math.round(.06 * Hs); y < .2 * Hs; y++) { const w = runAt(y); if (y < .11 * Hs) fw = Math.max(fw, w); else if (chin == null && fw && w < fw * .72) chin = y; }
      if (chin != null) ny = clamp(Math.min(ny, Math.round(chin + 5 * u)), Math.round(.158 * Hs), ny); if (dir === 'front') nyFront = ny; }
    else if (nyFront != null) ny = Math.min(ny, nyFront + Math.round(.5 * u));
    // the hair's own colour, from the crown, so collars and cravats mislabelled as hair can be told apart
    let hr = 0, hg = 0, hb = 0, hn = 0, S = pic.data;
    for (let y = Math.round(.01 * Hs); y < .09 * Hs; y++) for (let x = P0.x; x < P0.x + P0.w; x++) { const i = y * W + x; if ((L[i] === 2 || L[i] === 5) && S[i * 4 + 3] > 200) { hr += S[i * 4]; hg += S[i * 4 + 1]; hb += S[i * 4 + 2]; hn++; } }
    const hairLike = i => hn && Math.abs(S[i * 4] - hr / hn) + Math.abs(S[i * 4 + 1] - hg / hn) + Math.abs(S[i * 4 + 2] - hb / hn) < 110;
    // keep the face and the hair; collars, cravats, ruffs and everything below the neck go (short hair stops at the nape)
    const hairTo = col.hairDo ? ny - .6 * u : src.meta.hair === 'long' ? .72 * Hs : ny + (src.meta.hair === 'up' ? 1.5 : -.5) * u;
    // the painted neck: traced down from the jaw, never wider than at its narrowest (the painting's own neckline goes), and
    // fading into the drawn neck below the chin
    const neck = [], fade0 = col.neckFix ? Math.min(.172 * Hs, ny - .4 * u) : .172 * Hs; { let mn = 1e9, mc = pcx;
      for (let y = Math.round(.13 * Hs); y < ny; y++) { let x0 = -1; for (let dx = 0; dx < 4 * u && x0 < 0; dx++) { if (L[y * W + pcx + dx] === 1) x0 = pcx + dx; else if (L[y * W + pcx - dx] === 1) x0 = pcx - dx; }
        if (x0 < 0) continue; let l = x0, r = x0; while (l > P0.x && L[y * W + l - 1] === 1) l--; while (r < P0.x + P0.w - 1 && L[y * W + r + 1] === 1) r++;
        const hw = (r - l + 1) / 2; if (hw < mn) { mn = hw; mc = (l + r) / 2; } neck[y] = hw > mn + .6 * u ? [mc, mn + .3 * u] : [(l + r) / 2, hw]; } }
    const y0 = Math.round(chin != null ? Math.min(.14 * Hs, chin - u) : .14 * Hs); // from just above the chin: collar tips beside the jaw go too (but never the face or hair)
    for (let y = y0; y < P0.h; y++) for (let x = P0.x; x < P0.x + P0.w; x++) {
      const i = y * W + x, k = L[i]; if (y < .14 * Hs && k !== 0 && k !== 3 && k !== 4) continue;
      if (k === 1 && y < ny && neck[y] && Math.abs(x - neck[y][0]) <= neck[y][1]) { if (chin != null) { const f0 = Math.min(fade0, chin + .5 * u); if (y > f0) d[i * 4 + 3] *= clamp(1 - (y - f0) / (1.6 * u), 0, 1); } else if (y > fade0) d[i * 4 + 3] *= clamp((ny - y) / (ny - fade0 + 1), 0, 1); continue; } // just under the jaw the painting gives way to the drawn neck (a painted neck carries its collar's shading) // chin and the neck itself
      if ((k === 2 || k === 5) && y < hairTo && hairLike(i) && !(chin != null && src.meta.hair !== 'long' && y > chin - .3 * u)) continue; // (short hair ends at the jaw: what is below it is collar) // hair falling past the shoulders (or, worn up, only to the nape)
      if (k === 5 && y < (chin != null ? Math.min(chin, .155 * Hs) : .155 * Hs) && Math.abs(x - pcx) < 6 * u) continue; // the mouth (never below the chin: collar bits)
      d[i * 4 + 3] = 0;
    }
    pg.putImageData(im, 0, 0, P0.x, 0, P0.w, P0.h); // this frame's painting, cleared below the neck
    // WARDROBE: where the crown of the head is, and how wide the head is a little below it (for a hat)
    let T = null, hw = 4.4 * u, hx = 0; for (let y = Math.round(.09 * Hs); y >= 0; y--) { let n = 0; for (let x = Math.round(pcx - 5 * u); x <= pcx + 5 * u; x++) { const k = L[y * W + x]; if ((k === 1 || k === 2 || k === 5) && S[(y * W + x) * 4 + 3] > 100) n++; } if (n >= 3) T = y; else if (T != null) break; } // (up from the eyes while the head goes on)
    if (T != null) { const y = Math.round(T + 5 * u); let l = pcx, r = pcx; while (l > P0.x && L[y * W + l - 1] && L[y * W + l - 1] !== 3 && L[y * W + l - 1] !== 4) l--; while (r < P0.x + P0.w - 1 && L[y * W + r + 1] && L[y * W + r + 1] !== 3 && L[y * W + r + 1] !== 4) r++; hw = clamp((r - l) / 2, 3.6 * u, 5.6 * u); hx = clamp((l + r) / 2 - pcx, -1.5 * u, 1.5 * u); }
    NY.set(f, { ny, bob: 0, ph: null, T, hw, hx }); f._ny = ny;
    const o = {}; cell(f, P0, () => {
      if (col.hairLength === 'long') hairStamp('b' + dir, cx, ny, 0, q => longHairBack(q, HX, HY, u, dir, col, sex));
      if (col.hairDo) hairDoSprite(g, cx, ny, u, dir, col, false);
      drawBody(g, col.spec, { cx, ny, feet: f.oy, u, dir, step: +st || 0, sit, sex, build: col.build, out: o }, skin); });
    f.hand = o.hands[1] || null; yield;
  }
  // the drawn cells: hair behind, the body at that point of the stride (or seated, or holding), the head on top
  const drawn = f => { const b = frames.find(x => x.key === f.base), B = b && NY.get(b); if (!B) return;
    const cx = Math.round(f.x + f.ox), ph = f.gait != null ? f.gait / GN * Math.PI * 2 : null, bob = ph != null ? Math.round(gaitBob(ph, sex) * u) : 0, ny = B.ny + bob; NY.set(f, { ny, bob, ph, T: B.T, hw: B.hw, hx: B.hx }); f._ny = ny; f._bob = bob; f._ph = ph;
    const o = {}; cell(f, b.p, () => {
      if (col.hairLength === 'long') hairStamp('b' + f.dir, cx, ny, hairSway(ph, f.dir, u), q => longHairBack(q, HX, HY, u, f.dir, col, sex));
      if (col.hairDo) hairDoSprite(g, cx, ny, u, f.dir, col, false);
      drawBody(g, col.spec, { cx, ny, feet: f.oy, floor: f.oy, u, dir: f.dir, step: 0, phase: ph, bob, seat: !!f.seat, ground: !!f.ground, hold: !!f.hold, fold: !!f.fold, sex, build: col.build, out: o }, skin); });
    f.hand = o.hold || o.hands[1] || null; };
  for (const f of frames) if (f.base && f.gait == null) { drawn(f); yield; } // seated and holding
  out._gait = {}; out._job = job; job.out = out; onBase(out); // it can be drawn now; the walk follows
  const left = ['front', 'side', 'back'].filter(dir => frames.some(f => f.gait != null && f.dir === dir));
  while (left.length) { const dir = left.includes(job.want) ? job.want : left[0]; left.splice(left.indexOf(dir), 1);
    for (const f of frames) if (f.gait != null && f.dir === dir) { drawn(f); yield; }
    out._gait[dir] = true; }
  delete out._job; return out;
}
const GN = 12, PAD = 12;
// LIVES: seated from the front or behind, the shins are drawn shorter than life (knees close over the feet, the lap close under
// the hips), so the figure is lower and squarer than standing and reads as seated at a glance; in profile the true L.
export const SEAT_FB = .66;
// long hair swings a little with the walk: side to side behind the hips (seen from the front or behind), back and forth in profile
const hairSway = (ph, dir, u) => ph == null ? 0 : dir === 'side' ? (-.5 + .45 * Math.sin(2 * ph - .6)) * u : 1.1 * u * Math.sin(ph - .1 * Math.PI - 1.1);
// lean a shape hung from (x, y0) so its lower end moves by `dx` over `len`
function swayed(g, x, y0, len, dx, draw) { if (!dx) return draw(); g.save(); g.translate(x, y0); g.transform(1, 0, dx / len, 1, 0, 0); g.translate(-x, -y0); draw(); g.restore(); }
// GLAM: hair worn up, at walking size. 'up' a chignon at the nape, 'bun' a knot on the crown, 'ponytail' a tail from the
// back of the head, 'braid' a plait over the shoulder (down the back from behind). Behind the head (front: false) or over
// it (front: true); in profile the back of the head is to the left.
function hairDoSprite(g, cx, ny, u, dir, col, front, dy = 0, sway = 0) {
  const k = col.hairDo, c = col.hair || '#8a6a4a', side = dir === 'side', back = dir === 'back', top = 1.4 * u + dy;
  const blob = (x, y, rx, ry) => hairPaint(g, () => { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); }, c, x - rx, x + rx, y - ry, y + ry);
  if (k === 'bun') { if (front === (back || side)) blob(side ? cx - 2 * u : cx, side ? top + 1.2 * u : back ? top + 1.4 * u : top + .3 * u, 2.2 * u, 2 * u); return; }
  if (!front) return;
  if (k === 'up') { if (back) blob(cx, ny - 3.4 * u, 2.5 * u, 1.9 * u); else if (side) blob(cx - 3.5 * u, ny - 3.8 * u, 1.9 * u, 2.1 * u); return; }
  if (k === 'ponytail') { if (dir === 'front') return; return swayed(g, cx, 7 * u + dy, ny + 6 * u - 7 * u - dy, sway * .8, () => { const x0 = side ? cx - 3.4 * u : cx, y0 = side ? 6.5 * u + dy : 7 * u + dy, x1 = side ? cx - 4.6 * u : cx + .3 * u, y1 = ny + (side ? 4.5 : 6) * u;
    hairPaint(g, () => { g.beginPath(); g.moveTo(x0 - .9 * u, y0); g.quadraticCurveTo(x0 - 1.8 * u, (y0 + y1) / 2, x1 - .3 * u, y1); g.quadraticCurveTo(x1 + .3 * u, y1 + .8 * u, x1 + .5 * u, y1 - .2 * u); g.quadraticCurveTo(x0 + 1.6 * u, (y0 + y1) / 2, x0 + .9 * u, y0); g.closePath(); }, c, x0 - 2 * u, x0 + 2 * u, y0, y1);
    blob(x0, y0, 1.1 * u, .8 * u); }); }
  if (k === 'braid') { const x0 = side ? cx - 3.2 * u : back ? cx : cx + 3.4 * u, y0 = ny - 4 * u, x1 = side ? cx - 3.6 * u : back ? cx : cx + 4.2 * u, y1 = ny + (side ? 10 : 11) * u, n = 7;
    for (let i = 0; i < n; i++) { const t = i / (n - 1), x = x0 + (x1 - x0) * t + (i % 2 ? .5 : -.5) * u, y = y0 + (y1 - y0) * t, r = (1.25 - t * .45) * u; hairPaint(g, () => { g.beginPath(); g.ellipse(x, y, r, r * 1.25, (i % 2 ? .5 : -.5), 0, 7); }, c, x - r, x + r, y - r, y + r); }
    g.fillStyle = shadeHex(c, .6); g.beginPath(); g.arc(x1, y1 + 1 * u, .45 * u, 0, 7); g.fill(); }
}
// longer hair for those who wear it long (look.hairLength: 'long'): a fall down the back, and locks
// over the shoulders in front, in the hair's own colour with lighter strands
function hairPaint(g, path, c, x0, x1, y0, y1) {
  const [r, gg, b] = hexToRgb(c), sh = f => `rgb(${clamp(r * f, 0, 255) | 0},${clamp(gg * f, 0, 255) | 0},${clamp(b * f * .97, 0, 255) | 0})`;
  const V = g.createLinearGradient(0, y0, 0, y1); V.addColorStop(0, sh(.92)); V.addColorStop(.3, sh(1.08)); V.addColorStop(1, sh(.86));
  g.fillStyle = V; path(); g.fill();
  const H = g.createLinearGradient(x0, 0, x1, 0); H.addColorStop(0, 'rgba(60,30,10,.22)'); H.addColorStop(.35, 'rgba(255,245,220,.18)'); H.addColorStop(.6, 'rgba(255,245,220,0)'); H.addColorStop(1, 'rgba(60,30,10,.2)');
  g.fillStyle = H; path(); g.fill();
  g.save(); path(); g.clip(); g.lineWidth = .3;
  for (let i = 0; i < 22; i++) { const x = x0 + (x1 - x0) * ((i * .618) % 1), wv = (i % 2 ? 1 : -1) * (x1 - x0) * .06; g.strokeStyle = i % 3 ? 'rgba(255,244,214,.32)' : 'rgba(90,55,20,.22)';
    g.beginPath(); g.moveTo(x, y0); g.bezierCurveTo(x + wv, y0 + (y1 - y0) * .33, x - wv, y0 + (y1 - y0) * .66, x + wv * .5, y1); g.stroke(); }
  g.restore();
}
function longHairBack(g, cx, ny, u, dir, col, front, sway = 0) {
  const c = col.hair || '#e6c06f', side = dir === 'side', w = (side ? 4 : 5.6) * u, top = ny - (front ? 5 : 9) * u, bot = ny + (dir === 'back' ? 25 : 21) * u, o = side ? -2.4 * u : 0;
  // fuller below the shoulders, softly waved at the edges, ending in a rounded point
  const p = () => { g.beginPath(); g.moveTo(cx - w * .7 + o, top);
    g.bezierCurveTo(cx - w * 1.15 + o, ny + 2 * u, cx - w * 1.3 + o, ny + 10 * u, cx - w * 1.05 + o, bot - 7 * u);
    g.quadraticCurveTo(cx - w * .9 + o, bot - 2 * u, cx - w * .45 + o, bot - .5 * u); g.quadraticCurveTo(cx + o, bot + 1.4 * u, cx + w * .45 + o, bot - .5 * u);
    g.quadraticCurveTo(cx + w * .9 + o, bot - 2 * u, cx + w * 1.05 + o, bot - 7 * u); g.bezierCurveTo(cx + w * 1.3 + o, ny + 10 * u, cx + w * 1.15 + o, ny + 2 * u, cx + w * .7 + o, top); g.closePath(); };
  swayed(g, cx, ny, bot - ny, sway, () => hairPaint(g, p, c, cx - w * 1.3 + o, cx + w * 1.3 + o, top, bot));
}
function longHairFront(g, cx, ny, u, dir, col, sway = 0) {
  if (dir === 'back') { longHairBack(g, cx, ny, u, dir, col, true, sway); return; }
  const c = col.hair || '#e6c06f';
  for (const s of dir === 'side' ? [-1] : [-1, 1]) { // a lock over each shoulder, a soft S that thins to the ends
    const x0 = cx + s * 4.2 * u + (dir === 'side' ? 1.5 * u : 0), y0 = ny - 6 * u, y1 = ny + 16 * u;
    const p = () => { g.beginPath(); g.moveTo(x0 - s * 1.4 * u, y0); g.bezierCurveTo(x0 + s * 1.4 * u, ny + 1 * u, x0, ny + 9 * u, x0 + s * 1.4 * u, y1);
      g.bezierCurveTo(x0 + s * 3.4 * u, ny + 10 * u, x0 + s * 3.6 * u, ny + 2 * u, x0 + s * 1.8 * u, y0); g.closePath(); };
    swayed(g, x0, ny, y1 - ny, sway * .7, () => hairPaint(g, p, c, x0 - 2 * u, x0 + 3.5 * u, y0, y1));
  }
}

// A portrait keeps the painted face and hair; neck, shoulders and clothes are painted fresh, and
// everyone gets a gentle beauty pass: softer skin, a flush on the cheeks, light in the eyes, gloss.
function dressPortrait(painted, src, col) {
  const pic = src.face, W = pic.w, H = pic.h, L = pic.lab, S = pic.data, sex = src.meta.sex;
  const pg = painted.getContext('2d'), im = pg.getImageData(0, 0, W, H), d = im.data;
  let cx = 0, n = 0; for (let y = 150; y < 260; y++) for (let x = 60; x < W - 60; x++) if (L[y * W + x] === SKIN) { cx += x; n++; } cx = n ? Math.round(cx / n) : W / 2;
  // the hair's colour, from beside the face (the masks call hair below the chin "background", so it has
  // to be traced): follow that colour down from the jaw, strand by strand
  let hr = 0, hg = 0, hb = 0, hn = 0;
  for (let y = 190; y < 270; y++) for (let x = 0; x < W; x++) { const dx = Math.abs(x - cx); if (dx < 50 || dx > 100) continue; const i = y * W + x; if (L[i] !== SKIN && L[i] !== 0) { hr += d[i * 4]; hg += d[i * 4 + 1]; hb += d[i * 4 + 2]; hn++; } }
  if (hn) { hr /= hn; hg /= hn; hb /= hn; }
  const dist = (i, r, gg, b) => Math.abs(d[i * 4] - r) + Math.abs(d[i * 4 + 1] - gg) + Math.abs(d[i * 4 + 2] - b);
  const hairLike = i => hn > 400 && src.meta.hair === 'long' && !src.meta.bakedHair && dist(i, hr, hg, hb) < 100; // only hair worn long falls past the chin
  const hair = new Uint8Array(W * H), q = [];
  for (let y = 236; y < 262; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (Math.abs(x - cx) > 46 && L[i] !== SKIN && hairLike(i)) { hair[i] = 1; q.push(i); } }
  while (q.length) { const i = q.pop(), x = i % W, y = (i / W) | 0;
    for (const j of [i - 1, i + 1, i + W, i - W]) { if (j < 0 || j >= W * H || hair[j]) continue; const yj = (j / W) | 0; if (yj < 236 || Math.abs((j % W) - x) > 1) continue;
      if (L[j] === SKIN || !hairLike(j) || dist(j, d[i * 4], d[i * 4 + 1], d[i * 4 + 2]) > 70) continue; if (Math.abs((j % W) - cx) < 30 && yj > 300) continue; hair[j] = 1; q.push(j); } }
  const keep = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x, k = L[i], dx = Math.abs(x - cx);
    if (k === HAIR) { keep[i] = 1; continue; }   // hair the mask knows about (baked heads label all of it)
    if (hair[i]) { keep[i] = col.hairDo ? 0 : 1; continue; }
    if (k === 0) continue;
    if (y < 250) { keep[i] = 1; continue; }
    if (k === SKIN ? (y < 284 || (y < 300 && dx < 24)) : (y < 284 && dx < 30)) keep[i] = 1; }
  const isBg = i => L[i] === 0 && !hair[i];
  const up = col.hairDo && (src.meta.bakedHair || src.face.found) ? sweepUp(keep, L, d, W, H, cx, col.hair) : null; // GLAM: hair worn up: only what hugs the head stays
  // the room behind: fill where the old clothes were from the background either side
  const bg = document.createElement('canvas'); bg.width = W; bg.height = H; const bgc = bg.getContext('2d'), bi = bgc.createImageData(W, H), b = bi.data;
  for (let y = 0; y < H; y++) { let last = -1; const row = [];
    for (let x = 0; x < W; x++) { const i = y * W + x; if (isBg(i)) row.push(x); }
    for (let x = 0; x < W; x++) { const i = y * W + x, o = i * 4;
      if (isBg(i)) { b[o] = d[o]; b[o + 1] = d[o + 1]; b[o + 2] = d[o + 2]; b[o + 3] = 255; continue; }
      let l = -1, r = -1; for (let k = row.length - 1; k >= 0; k--) if (row[k] < x) { l = row[k]; break; } for (const k of row) if (k > x) { r = k; break; }
      if (l < 0 && r < 0) { const up = o - W * 4; if (y) { b[o] = b[up]; b[o + 1] = b[up + 1]; b[o + 2] = b[up + 2]; } b[o + 3] = 255; continue; }
      const t = l < 0 ? 1 : r < 0 ? 0 : (x - l) / (r - l), oa = (y * W + (l < 0 ? r : l)) * 4, ob = (y * W + (r < 0 ? l : r)) * 4;
      for (let c = 0; c < 3; c++) b[o + c] = d[oa + c] * (1 - t) + d[ob + c] * t; b[o + 3] = 255; } }
  bgc.putImageData(bi, 0, 0);
  const out = document.createElement('canvas'); out.width = W; out.height = H; const g = out.getContext('2d');
  g.filter = 'blur(6px)'; g.drawImage(bg, 0, 0); g.filter = 'none';
  // skin tone as it is on this face
  let sr = 0, sg = 0, sb = 0, sn = 0; for (let y = 266; y < 284; y++) for (let x = cx - 16; x < cx + 16; x++) { const i = y * W + x; if (L[i] === SKIN) { sr += d[i * 4]; sg += d[i * 4 + 1]; sb += d[i * 4 + 2]; sn++; } }
  const skin = sn ? '#' + [sr, sg, sb].map(v => Math.round(v / sn).toString(16).padStart(2, '0')).join('') : col.skin;
  const body = document.createElement('canvas'); body.width = W; body.height = H; const bgx = body.getContext('2d');
  const hairRGB = hn ? [hr, hg, hb] : null;
  const addHair = col.hairLength === 'long' && (src.meta.hair !== 'long' || col.hairFull); // painted long hair needs no help, unless it's to fall further (look.hairFull)   // painted long hair needs no help
  if (addHair) portraitHair(bgx, cx, col, false, hairRGB);
  if (up) hairDoPortrait(bgx, col.hairDo, cx, up, false);
  drawBust(bgx, col.spec, { cx, sex }, skin);
  g.filter = 'blur(0.9px)'; g.drawImage(body, 0, 0); g.filter = 'none';
  // the painted head and hair on top
  for (let i = 0; i < keep.length; i++) { if (!keep[i]) { d[i * 4 + 3] = 0; continue; } const y = (i / W) | 0; if (up) d[i * 4 + 3] *= up.fade[i]; if (L[i] === SKIN && y > 262) d[i * 4 + 3] *= clamp((292 - y) / 30, 0, 1); else if (!hair[i] && L[i] !== HAIR && y > 262 && L[i] !== 0) d[i * 4 + 3] *= clamp((290 - y) / 20, 0, 1); }
  pg.putImageData(im, 0, 0); g.drawImage(painted, 0, 0);
  if (addHair) { bgx.clearRect(0, 0, W, H); portraitHair(bgx, cx, col, true, hairRGB); g.filter = 'blur(1.1px)'; g.drawImage(body, 0, 0); g.filter = 'none'; }
  if (up) { bgx.clearRect(0, 0, W, H); hairDoPortrait(bgx, col.hairDo, cx, up, true); g.filter = 'blur(.6px)'; g.drawImage(body, 0, 0); g.filter = 'none'; }
  if (col.spec?.ears) earrings(g, col.spec.ears, L, keep, d, W, H, cx, up);
  beauty(g, d, L, W, cx, col, sex);
  if (col.spec?.head) { // WARDROBE: a hat, at the portrait's own size. The faces are aligned (the eyes near 200, the chin near 282), so the hat
    // sits by the eyes, not by however high the painted hair goes; hair that would stand up through its crown is cleared first
    const hu = 13, T = 101, y = Math.round(T + 5 * hu); let l = cx, r = cx; while (l > cx - 90 && L[y * W + l - 1] && L[y * W + l - 1] !== GA && L[y * W + l - 1] !== GB) l--; while (r < cx + 90 && L[y * W + r + 1] && L[y * W + r + 1] !== GA && L[y * W + r + 1] !== GB) r++;
    const hw = clamp((r - l) / 2, 3.8 * hu, 5.6 * hu), hx = clamp((l + r) / 2, cx - 12, cx + 12), t = col.spec.head.t;
    if (!['headband', 'sunglasses_up', 'flower_crown', 'bow', 'visor'].includes(t)) { g.save(); g.beginPath(); g.ellipse(hx, T - 4 * hu, hw * 1.25, 6.4 * hu, 0, 0, 7); g.clip(); g.filter = 'blur(6px)'; g.drawImage(bg, 0, 0); g.filter = 'none'; g.restore(); }
    const tc = document.createElement('canvas'); tc.width = W; tc.height = H; drawHat(tc.getContext('2d'), col.spec.head, hx, T, hw, hu, 'front', true); g.filter = 'blur(.5px)'; g.drawImage(tc, 0, 0); g.filter = 'none'; }
  return out;
}
// GLAM: hair worn up, in a portrait. Whatever hugs the head stays (a sleek dome down to the ears, feathered at its edge);
// the lengths go, and the bun, the knot, the ponytail or the plait is painted in the hair's own texture, cut from the crown.
function sweepUp(keep, L, d, W, H, cx, hairHex) {
  const isH = i => L[i] === HAIR; // (only baked heads label all of their hair)
  let fw = 0, yTop = H; for (let y = 176; y < 232; y++) { let a = -1, b = -1; for (let x = Math.max(0, cx - 110); x < Math.min(W, cx + 110); x++) if (L[y * W + x] === SKIN) { if (a < 0) a = x; b = x; } if (a >= 0) fw = Math.max(fw, (b - a) / 2); }
  for (let y = 30; y < 200 && yTop === H; y++) for (let x = cx - 24; x < cx + 24; x++) { const i = y * W + x; if (keep[i] && isH(i) && d[i * 4 + 3] > 120) { yTop = y; break; } }
  fw = clamp(fw, 40, 70); const ex = fw + 15, ecy = 192, ey = Math.max(70, ecy - yTop + 4), fade = new Float32Array(W * H).fill(1);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (!keep[i] || L[i] === SKIN) continue;
    const r = Math.hypot((x - cx) / ex, (y - ecy) / (y < ecy ? ey : 96)); if (r > .86) fade[i] = clamp((1 - r) * 9 + .55, 0, 1); }
  // the hair's own texture and colour, from the crown
  let tex = null, rgb = hairHex ? hexToRgb(hairHex) : [120, 90, 60];
  for (const [x0, y0] of [[cx - 62, yTop + 26], [cx + 16, yTop + 26], [cx - 22, yTop + 8], [cx - 70, yTop + 50], [cx + 26, yTop + 50]]) {
    let n = 0, r = 0, gg = 0, b = 0; for (let y = y0; y < y0 + 40; y++) for (let x = x0; x < x0 + 40; x++) { const i = y * W + x; if (isH(i) && d[i * 4 + 3] > 200) { n++; r += d[i * 4]; gg += d[i * 4 + 1]; b += d[i * 4 + 2]; } }
    if (n > 1450) { rgb = [r / n, gg / n, b / n]; tex = document.createElement('canvas'); tex.width = tex.height = 40; const tg = tex.getContext('2d'), im = tg.createImageData(40, 40);
      for (let y = 0; y < 40; y++) for (let x = 0; x < 40; x++) { const i = ((y0 + y) * W + x0 + x) * 4, o = (y * 40 + x) * 4; const ok = isH((y0 + y) * W + x0 + x); im.data[o] = ok ? d[i] : rgb[0]; im.data[o + 1] = ok ? d[i + 1] : rgb[1]; im.data[o + 2] = ok ? d[i + 2] : rgb[2]; im.data[o + 3] = 255; }
      tg.putImageData(im, 0, 0); break; } }
  if (!tex) { let n = 0, r = 0, gg = 0, b = 0; for (let i = 0; i < L.length; i++) if (L[i] === HAIR && d[i * 4 + 3] > 200) { n++; r += d[i * 4]; gg += d[i * 4 + 1]; b += d[i * 4 + 2]; } if (n) rgb = [r / n, gg / n, b / n]; }
  return { fade, yTop, fw, rgb, tex };
}
function hairDoPortrait(g, kind, cx, up, front) {
  const W = g.canvas.width, H = g.canvas.height, L0 = (up.rgb[0] + up.rgb[1] + up.rgb[2]) / 3, kk = L0 > 150 ? .8 : 1, [r, gg, b] = up.rgb.map(v => v * kk), sh = (f, a = 1) => `rgba(${clamp(r * f, 0, 255) | 0},${clamp(gg * f, 0, 255) | 0},${clamp(b * f, 0, 255) | 0},${a})`, dark = (r + gg + b) / 3 < 70, hi = dark ? 1.9 : 1.32;
  const off = () => { const t = document.createElement('canvas'); t.width = W; t.height = H; return t; };
  // a strand-painted shape along a centre line: a gradient across, fine strands that follow the line, light where it turns to us
  const along = (q, P, w, n, lw = 1) => { for (let i = 0; i < n; i++) { const f = (i + .5) / n * 2 - 1, wob = Math.sin(i * 2.7) * .12; q.lineWidth = lw * (i % 4 ? .8 : 1.4); q.strokeStyle = i % 3 === 0 ? sh(.55, .35) : i % 3 === 1 ? sh(hi, .3) : sh(1.12, .25);
      q.beginPath(); for (let k = 0; k <= 24; k++) { const t = k / 24, [x, y, nx, ny] = P(t), ww = w(t) * (f + wob * Math.sin(t * 6 + i)); k ? q.lineTo(x + nx * ww, y + ny * ww) : q.moveTo(x + nx * ww, y + ny * ww); } q.stroke(); } };
  const top = up.yTop;
  if (!front) {
    if (kind === 'bun') { const t = off(), q = t.getContext('2d'), X = cx, Y = top + 4, rx = 30, ry = 23;
      const R = q.createRadialGradient(X - 9, Y - 10, 3, X, Y, rx * 1.1); R.addColorStop(0, sh(hi * .95)); R.addColorStop(.55, sh(1)); R.addColorStop(1, sh(.62)); q.fillStyle = R; q.beginPath(); q.ellipse(X, Y, rx, ry, 0, 0, 7); q.fill();
      q.save(); q.beginPath(); q.ellipse(X, Y, rx, ry, 0, 0, 7); q.clip(); for (let i = 0; i < 22; i++) { const a0 = i * .9, k = .35 + (i % 7) / 9; q.strokeStyle = i % 3 ? sh(hi, .28) : sh(.5, .32); q.lineWidth = i % 4 ? .9 : 1.5; q.beginPath(); q.ellipse(X, Y + 2, rx * k, ry * k * .8, -.25, a0, a0 + 2.4); q.stroke(); } q.restore();
      q.strokeStyle = sh(.55, .5); q.lineWidth = 1.2; q.beginPath(); q.ellipse(X, Y, rx, ry, 0, 0, 7); q.stroke(); g.drawImage(t, 0, 0); }
    return; }
  const s = 1;
  if (kind === 'ponytail') { const t = off(), q = t.getContext('2d');
    const C = tt => { const a = 1 - tt, x = cx + s * (a * a * a * 46 + 3 * a * a * tt * 66 + 3 * a * tt * tt * 50 + tt * tt * tt * 72), y = 240 + tt * 232, dx = s * (3 * a * a * (66 - 46) + 6 * a * tt * (50 - 66) + 3 * tt * tt * (72 - 50)), dy = 232, L = Math.hypot(dx, dy); return [x, y, dy / L, -dx / L]; };
    const w = tt => (11 + Math.sin(tt * Math.PI) * 9) * (1 - Math.max(0, tt - .8) * 3.2);
    const body = () => { q.beginPath(); for (let k = 0; k <= 30; k++) { const [x, y, nx, ny] = C(k / 30), ww = w(k / 30); k ? q.lineTo(x + nx * ww, y + ny * ww) : q.moveTo(x + nx * ww, y + ny * ww); } for (let k = 30; k >= 0; k--) { const [x, y, nx, ny] = C(k / 30), ww = w(k / 30); q.lineTo(x - nx * ww, y - ny * ww); } q.closePath(); };
    const V = q.createLinearGradient(cx + 30, 0, cx + 96, 0); V.addColorStop(0, sh(.5)); V.addColorStop(.38, sh(1.18)); V.addColorStop(.55, sh(1)); V.addColorStop(1, sh(.48)); q.fillStyle = V; body(); q.fill(); const V2 = q.createLinearGradient(0, 240, 0, 472); V2.addColorStop(0, 'rgba(40,20,10,.28)'); V2.addColorStop(.4, 'rgba(40,20,10,0)'); V2.addColorStop(1, 'rgba(40,20,10,.25)'); q.fillStyle = V2; body(); q.fill();
    q.save(); body(); q.clip(); along(q, C, w, 34); q.restore();
    q.globalCompositeOperation = 'destination-in'; const F = q.createLinearGradient(0, 240, 0, 286); F.addColorStop(0, 'rgba(0,0,0,0)'); F.addColorStop(1, 'rgba(0,0,0,1)'); q.fillStyle = F; q.fillRect(0, 0, W, H);
    g.drawImage(t, 0, 0); return; }
  if (kind === 'braid') { const t = off(), q = t.getContext('2d'), n = 24;
    const C = tt => { const a = 1 - tt; return [cx + s * (a * a * a * 50 + 3 * a * a * tt * 64 + 3 * a * tt * tt * 54 + tt * tt * tt * 68), 248 + tt * 214]; };
    for (let i = 0; i < n; i++) { const tt = i / (n - 1), [x0, y0] = C(tt), [x1, y1] = C(Math.min(1, tt + .02)), ang = Math.atan2(y1 - y0, x1 - x0), sd = i % 2 ? 1 : -1, k = 1 - tt * .38, rx = 14 * k, ry = 8.6 * k;
      const X = x0 + Math.cos(ang + Math.PI / 2) * sd * 4.6 * k, Y = y0 + Math.sin(ang + Math.PI / 2) * sd * 4.6 * k, rot = ang + sd * .78 + Math.PI / 2;
      q.save(); q.translate(X, Y); q.rotate(rot);
      const R = q.createLinearGradient(0, -ry, 0, ry); R.addColorStop(0, sh(hi)); R.addColorStop(.45, sh(1.02)); R.addColorStop(1, sh(.55)); q.fillStyle = R; q.beginPath(); q.ellipse(0, 0, rx, ry, 0, 0, 7); q.fill();
      q.lineWidth = .8; for (let j = 0; j < 5; j++) { const f = (j - 2) / 2.6; q.strokeStyle = j % 2 ? sh(hi, .35) : sh(.6, .3); q.beginPath(); q.ellipse(0, f * ry * .5, rx * .92, ry * .32, 0, Math.PI * 1.08, Math.PI * 1.92); q.stroke(); }
      q.strokeStyle = sh(.42, .7); q.lineWidth = 1.3; q.beginPath(); q.ellipse(0, 0, rx, ry, 0, .15, Math.PI - .15); q.stroke(); q.restore(); }
    const [x, y] = C(1); q.fillStyle = sh(.45); q.beginPath(); q.ellipse(x, y + 9, 6, 3.2, 0, 0, 7); q.fill();
    const T = () => { q.beginPath(); q.moveTo(x - 6, y + 10); q.quadraticCurveTo(x - 9, y + 26, x - 1, y + 34); q.quadraticCurveTo(x + 4, y + 26, x + 7, y + 10); q.closePath(); }; q.fillStyle = sh(1); T(); q.fill(); q.save(); T(); q.clip(); along(q, tt => [x, y + 10 + tt * 24, 1, 0], () => 7, 10); q.restore();
    q.globalCompositeOperation = 'destination-in'; const F = q.createLinearGradient(0, 238, 0, 270); F.addColorStop(0, 'rgba(0,0,0,0)'); F.addColorStop(1, 'rgba(0,0,0,1)'); q.fillStyle = F; q.fillRect(0, 0, W, H);
    g.drawImage(t, 0, 0); }
}
// GLAM: earrings on the lobes (just below where the face meets the hair, at the jaw's top), under any hair that falls over them
function earrings(g, e, L, keep, d, W, H, cx, up) {
  const y = 236, row = x => L[y * W + x] === SKIN; let a = -1, b = -1; for (let x = cx - 110; x < cx + 110; x++) if (row(x)) { if (a < 0) a = x; b = x; } if (a < 0) return;
  const t = document.createElement('canvas'); t.width = W; t.height = H; const q = t.getContext('2d'); drawEarrings(q, e, [[a - 2, y + 2], [b + 2, y + 2]]);
  if (!up) { const m = q.createImageData(W, H); for (let i = 0; i < W * H; i++) if (keep[i] && L[i] === HAIR && d[i * 4 + 3] > 60) m.data[i * 4 + 3] = d[i * 4 + 3]; const mc = document.createElement('canvas'); mc.width = W; mc.height = H; mc.getContext('2d').putImageData(m, 0, 0); q.globalCompositeOperation = 'destination-out'; q.drawImage(mc, 0, 0); }
  g.drawImage(t, 0, 0);
}
// The beauty pass: what a portrait painter (or a good make-up artist) would do. The face is sculpted (a soft shadow
// round its edge and under the cheekbones, light on the forehead, the bridge of the nose, the cheekbones and the
// chin), the eyes are defined (a lash line, a wash of shadow on the lid, brows filled in, catchlights), the lips are
// given their shape and some colour and gloss, and the hair a sheen. Men get the sculpting, the light and the
// catchlights, and a much lighter hand elsewhere. Alix (col.glow) gets the most: a honey highlight, a little bronzer,
// a flick of liner, freckles from the sun, glossier lips.
function beauty(g, d, L, W, cx, col, sex) {
  const H = d.length / 4 / W, glow = !!col.glow, fem = sex !== 'm', strong = glow ? 1.4 : 1;
  // GLAM: the make-up she chose at the vanity (col.makeup: lips, eyes, blush, skin, lid); without one, the everyday face
  const mk = col.makeup || {}, eyesK = fem ? mk.eyes || 'mascara' : 'bare', skinK = mk.skin || '', lid = fem ? mk.lid || '' : '', blushK = mk.blush;
  // the face (skin above the jaw) as a mask
  const fm = document.createElement('canvas'); fm.width = W; fm.height = H; const fg = fm.getContext('2d'), fi = fg.createImageData(W, H);
  let fy0 = H, fy1 = 0; for (let y = 0; y < Math.min(H, 286); y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (L[i] === SKIN && d[i * 4 + 3] > 0) { fi.data[i * 4 + 3] = 255; if (y < fy0) fy0 = y; if (y > fy1) fy1 = y; } }
  fg.putImageData(fi, 0, 0);
  const layer = (draw, op, blur = 0) => { const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); draw(x); x.globalCompositeOperation = 'destination-in'; x.drawImage(fm, 0, 0);
    g.save(); g.globalCompositeOperation = op; if (blur) g.filter = `blur(${blur}px)`; g.drawImage(c, 0, 0); g.restore(); };
  // find the eyes and the mouth
  const eyes = [];
  for (const s of [-1, 1]) { let best = 1e9, bx = 0, by = 0, sx = 0, sy = 0, n = 0;
    for (let y = 178; y < 212; y++) for (let x = cx + (s < 0 ? -46 : 14); x < cx + (s < 0 ? -14 : 46); x++) { if (L[y * W + x] === 0) continue; const i = y * W + x, l = d[i * 4] + d[i * 4 + 1] + d[i * 4 + 2]; if (l < best) { best = l; bx = x; by = y; } }
    for (let y = by - 7; y <= by + 7; y++) for (let x = bx - 9; x <= bx + 9; x++) { const i = y * W + x, l = d[i * 4] + d[i * 4 + 1] + d[i * 4 + 2]; if (l < best + 140) { sx += x; sy += y; n++; } }
    if (n) eyes.push({ s, x: sx / n, y: sy / n }); }
  let lx = 0, ln = 0, my0 = 1e9, my1 = -1; for (let y = 232; y < 280; y++) for (let x = cx - 16; x < cx + 16; x++) { const o = (y * W + x) * 4; if (d[o] > d[o + 1] * 1.28 && d[o] > d[o + 2] * 1.15 && d[o] > 110) { lx += x; ln++; if (y < my0) my0 = y; if (y > my1) my1 = y; } }
  const mouth = ln > 20 ? { x: lx / ln, y: my1 - (my1 - my0) * .45 } : null, // where the lips meet: a little above the bottom of the painted mouth
   _u = 0, ey = eyes.length ? eyes.reduce((a, e) => a + e.y, 0) / eyes.length : 195;
  // 1. sculpt: shadow round the edge of the face (the mask blurred and subtracted from itself), and a contour under the cheekbones
  { const e = document.createElement('canvas'); e.width = W; e.height = H; const x = e.getContext('2d'); x.fillStyle = 'rgba(150,80,70,1)'; x.fillRect(0, 0, W, H); x.globalCompositeOperation = 'destination-in'; x.drawImage(fm, 0, 0);
    x.globalCompositeOperation = 'destination-out'; x.filter = 'blur(9px)'; x.drawImage(fm, 0, 0); x.drawImage(fm, 0, 0); x.filter = 'none';
    g.save(); g.globalCompositeOperation = 'multiply'; g.globalAlpha = .55; g.filter = 'blur(2px)'; g.drawImage(e, 0, 0); g.restore(); }
  layer(x => { for (const s of [-1, 1]) { const X = cx + s * 36, Y = ey + 32, R = x.createRadialGradient(X, Y, 1, X, Y, 18); R.addColorStop(0, `rgba(170,110,90,${glow ? .18 : .24})`); R.addColorStop(1, 'rgba(170,100,80,0)'); x.fillStyle = R; x.save(); x.translate(X, Y); x.rotate(s * -.5); x.scale(1.6, .55); x.translate(-X, -Y); x.fillRect(X - 20, Y - 20, 40, 40); x.restore(); }
    const R = x.createLinearGradient(0, fy1 - 18, 0, fy1); R.addColorStop(0, 'rgba(150,90,80,0)'); R.addColorStop(1, 'rgba(150,90,80,.3)'); x.fillStyle = R; x.fillRect(0, fy1 - 18, W, 20); }, 'multiply', 1.5);
  // the blush
  const bl = !fem ? (blushK === false ? 0 : .05) : blushK === false ? 0 : blushK === 'soft' ? (glow ? 0 : .07) : blushK === 'rosy' ? (glow ? .05 : .15) : blushK === 'peach' ? (glow ? .04 : .12) : (glow ? 0 : .11), bc = blushK === 'peach' ? '240,150,118' : '236,120,128';
  for (const s of [-1, 1]) { const x = cx + s * 34, y = ey + 24, R = g.createRadialGradient(x, y, 2, x, y, 22); R.addColorStop(0, `rgba(${bc},${bl})`); /* Alix's painted face has its own colour already */ R.addColorStop(1, 'rgba(240,110,125,0)'); g.fillStyle = R; g.save(); g.translate(x, y); g.scale(1.5, .85); g.translate(-x, -y); g.fillRect(x - 24, y - 24, 48, 48); g.restore(); }
  // warmth: a living skin tone rather than paper white
  layer(x => { x.fillStyle = 'rgba(236,170,140,.3)'; x.fillRect(0, 0, W, H); }, 'soft-light');
  if (glow) layer(x => { for (const s of [-1, 1]) { const X = cx + s * 34, Y = ey + 24, R = x.createRadialGradient(X, Y, 2, X, Y, 22); R.addColorStop(0, 'rgba(246,222,206,.45)'); R.addColorStop(1, 'rgba(246,222,206,0)'); x.fillStyle = R; x.save(); x.translate(X, Y); x.scale(1.4, .85); x.translate(-X, -Y); x.fillRect(X - 24, Y - 24, 48, 48); x.restore(); } }, 'source-over', 1); /* soften the painted flush to a hint */
  // 2. light: forehead, the bridge of the nose, the cheekbones, the chin, the cupid's bow
  layer(x => { const hi = glow ? '255,236,190' : '255,246,236', dot = (X, Y, rx, ry, a) => { const R = x.createRadialGradient(X, Y, 0, X, Y, rx); R.addColorStop(0, `rgba(${hi},${a})`); R.addColorStop(1, `rgba(${hi},0)`); x.fillStyle = R; x.save(); x.translate(X, Y); x.scale(1, ry / rx); x.translate(-X, -Y); x.fillRect(X - rx, Y - rx, rx * 2, rx * 2); x.restore(); };
    dot(cx, ey - 30, 22, 12, .45); dot(cx, ey + 10, 4, 14, .55); for (const s of [-1, 1]) dot(cx + s * 30, ey + 16, 12, 5, glow ? .7 : .45); if (mouth) { dot(cx, mouth.y + 16, 8, 5, .4); dot(mouth.x, mouth.y - 6, 4, 2, .5); } }, 'screen', 1);
  // GLAM: sun-kissed (a warm bronzer where the sun would catch, and its freckles), dewy (a wet-look glow on the high points)
  if (skinK === 'sunkissed') { layer(x => { const dot = (X, Y, rx, ry, a) => { const R = x.createRadialGradient(X, Y, 0, X, Y, rx); R.addColorStop(0, `rgba(214,136,86,${a})`); R.addColorStop(1, 'rgba(214,136,86,0)'); x.fillStyle = R; x.save(); x.translate(X, Y); x.scale(1, ry / rx); x.translate(-X, -Y); x.fillRect(X - rx, Y - rx, rx * 2, rx * 2); x.restore(); };
      dot(cx, ey - 30, 26, 10, .14); dot(cx, ey + 14, 10, 6, .16); for (const s of [-1, 1]) dot(cx + s * 36, ey + 20, 20, 10, .2); }, 'multiply', 2);
    if (!glow) layer(x => { for (let i = 0; i < 12; i++) { const a = Math.sin(i * 12.9898) * 43758.5453 % 1, b = Math.sin(i * 78.233) * 12345.678 % 1; x.fillStyle = `rgba(190,130,92,${.1 + Math.abs(a) * .08})`; x.beginPath(); x.arc(cx + a * 18, ey + 13 + Math.abs(b) * 7, .5, 0, 7); x.fill(); } }, 'multiply'); }
  if (skinK === 'dewy' || skinK === 'sunkissed') layer(x => { const hi = skinK === 'dewy' ? '255,250,244' : '255,232,190', dot = (X, Y, rx, ry, a) => { const R = x.createRadialGradient(X, Y, 0, X, Y, rx); R.addColorStop(0, `rgba(${hi},${a})`); R.addColorStop(1, `rgba(${hi},0)`); x.fillStyle = R; x.save(); x.translate(X, Y); x.scale(1, ry / rx); x.translate(-X, -Y); x.fillRect(X - rx, Y - rx, rx * 2, rx * 2); x.restore(); };
    for (const s of [-1, 1]) dot(cx + s * 31, ey + 13, 9, 4, glow ? .3 : .42); dot(cx + 1, ey + 25, 3, 2.4, .4); dot(cx, ey - 24, 10, 5, .2); }, 'screen', .8);
  // a soft shadow down one side of the nose
  layer(x => { x.strokeStyle = 'rgba(160,100,90,.35)'; x.lineWidth = 2.4; x.lineCap = 'round'; x.beginPath(); x.moveTo(cx - 5, ey + 6); x.quadraticCurveTo(cx - 6, ey + 18, cx - 4, ey + 26); x.stroke(); }, 'multiply', 2);
  // freckles across the nose and cheeks, from the sun
  if (glow) layer(x => { for (let i = 0; i < 14; i++) { const a = Math.sin(i * 12.9898) * 43758.5453 % 1, b = Math.sin(i * 78.233) * 12345.678 % 1; const X = cx + a * 17, Y = ey + 13 + Math.abs(b) * 7; x.fillStyle = `rgba(196,140,100,${.13 + Math.abs(a) * .1})`; x.beginPath(); x.arc(X, Y, .45 + Math.abs(b) * .3, 0, 7); x.fill(); } }, 'multiply');
  // 3. the eyes: a wash on the lid, the lash line (with a flick for Alix), the lower lashes, the brows, the light in them
  for (const e of eyes) { const s = e.s, out = s; // outer corner is away from the nose
    const smoky = eyesK === 'smoky', bareEye = eyesK === 'bare', wing = eyesK === 'winged' ? 1 : smoky ? .45 : 0, heavy = eyesK === 'heavy_lash';
    if (fem && !bareEye) { const wash = smoky ? 'rgba(84,58,70,.72)' : lid === 'rose' ? 'rgba(206,120,134,.34)' : lid === 'bronze' ? 'rgba(176,112,70,.36)' : glow ? 'rgba(190,130,110,.32)' : 'rgba(160,110,120,.24)', rr = smoky ? 15 : 11;
      const R = g.createRadialGradient(e.x + out * 2, e.y - 5, 1, e.x + out * 2, e.y - 5, rr); R.addColorStop(0, wash); R.addColorStop(1, 'rgba(160,110,120,0)'); g.save(); g.globalCompositeOperation = 'multiply'; if (smoky) g.filter = 'blur(1.2px)'; g.fillStyle = R; g.translate(e.x, e.y - 5); g.scale(1.3, smoky ? .82 : .7); g.translate(-e.x, -e.y + 5); g.fillRect(e.x - 20, e.y - 22, 40, 32); g.restore();
      if (lid === 'champagne' || lid === 'bronze') { const S = g.createRadialGradient(e.x, e.y - 6, 0, e.x, e.y - 6, 7); S.addColorStop(0, lid === 'bronze' ? 'rgba(255,214,160,.4)' : 'rgba(255,240,210,.5)'); S.addColorStop(1, 'rgba(255,240,210,0)'); g.save(); g.globalCompositeOperation = 'screen'; g.fillStyle = S; g.fillRect(e.x - 9, e.y - 14, 18, 14); g.restore(); } }
    g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
    if (fem) { const fl = bareEye ? 8.6 : glow ? 11.6 + wing * 3.4 : 10 + wing * 5, fy = bareEye ? 3 : glow ? 5.2 + wing * 2.6 : 4 + wing * 3.6;
      g.fillStyle = `rgba(34,20,24,${bareEye ? .38 : heavy ? .92 : .82})`; g.beginPath(); g.moveTo(e.x - out * 7.5, e.y - 1.4); g.quadraticCurveTo(e.x, e.y - (heavy ? 7 : 6.2), e.x + out * 8.4, e.y - 2.8); g.lineTo(e.x + out * fl, e.y - fy); g.lineTo(e.x + out * 7.8, e.y - .8); g.quadraticCurveTo(e.x, e.y - 3.4, e.x - out * 7.5, e.y - .4); g.closePath(); g.fill(); // the lash line, heavier at the outer corner, a flick
      if (heavy) { g.strokeStyle = 'rgba(30,18,22,.7)'; g.lineWidth = .7; g.beginPath(); for (let k = 0; k < 6; k++) { const t = k / 5, x = e.x - out * 5 + out * 13 * t, y = e.y - 4.6 + Math.abs(t - .45) * 2.4; g.moveTo(x, y); g.lineTo(x + out * (1 + t * 1.6), y - 2.2 - t); } g.stroke(); }
      g.strokeStyle = `rgba(60,40,44,${smoky ? .5 : bareEye ? .1 : .22})`; g.lineWidth = smoky ? 1.8 : .7; if (smoky) g.filter = 'blur(.8px)'; g.beginPath(); g.moveTo(e.x - out * 6, e.y + 3.4); g.quadraticCurveTo(e.x, e.y + 4.8, e.x + out * 7, e.y + 2.2); g.stroke(); g.filter = 'none'; }
    else { g.strokeStyle = 'rgba(50,34,34,.45)'; g.lineWidth = 1; g.beginPath(); g.moveTo(e.x - out * 7, e.y - 1.2); g.quadraticCurveTo(e.x, e.y - 4.6, e.x + out * 7.5, e.y - 2); g.stroke(); }
    // the brow: an arch filled in softly over the painted one
    const bc = col.hair && col.hair !== '#ffffff' ? col.hair : '#6a4a3a', [br, bg2, bb] = hexToRgb(bc), dk = `rgba(${Math.round(br * .55)},${Math.round(bg2 * .5)},${Math.round(bb * .5)},${fem ? .42 : .5})`;
    let bY = 0, bN = 0; for (let y = Math.round(e.y) - 18; y < e.y - 6; y++) for (let x = Math.round(e.x) - 8; x < e.x + 8; x++) { const o = (y * W + x) * 4, l = d[o] + d[o + 1] + d[o + 2]; if (L[y * W + x] && l < 420) { bY += y; bN++; } } // where the painted brow sits
    if (bN > 6) { const by = bY / bN; g.strokeStyle = dk; g.globalAlpha = .6; g.lineWidth = fem ? 1.8 : 2.6; g.beginPath(); g.moveTo(e.x - out * 8, by + 1.2); g.quadraticCurveTo(e.x + out * 2, by - 2.4, e.x + out * 10, by + .6); g.stroke(); g.globalAlpha = 1; }
    g.restore();
    if (glow) { const R = g.createRadialGradient(e.x, e.y + .8, 0, e.x, e.y + .8, 3.6); R.addColorStop(0, 'rgba(170,215,255,.45)'); R.addColorStop(1, 'rgba(170,215,255,0)'); g.save(); g.globalCompositeOperation = 'screen'; g.fillStyle = R; g.fillRect(e.x - 4, e.y - 3, 8, 8); g.restore(); }
    g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.arc(e.x + 2.2, e.y - 2, 1.8 * Math.min(1.25, strong), 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.45)'; g.beginPath(); g.arc(e.x - 2, e.y + 1.8, 1, 0, 7); g.fill(); }
  // 4. the lips: their shape, some colour, and gloss on the lower lip
  const LIP = { bare: null, nude: null, pink_gloss: [234, 120, 150], cherry: [208, 40, 63], red: [176, 23, 44], berry: [134, 34, 63], coral: [236, 104, 88], rose: [196, 92, 108], peach: [232, 146, 120] }, lk = fem ? mk.lips : null;
  if (mouth) { const x = mouth.x, y = mouth.y - .4, w = fem ? 9.5 : 8, c = col.lips ? hexToRgb(col.lips) : (lk && LIP[lk]) || (glow ? [222, 112, 120] : fem ? [210, 104, 112] : [190, 120, 112]), a = !fem ? .25 : lk === 'bare' ? .3 : .55, gloss = !fem ? 0 : ['red', 'berry'].includes(lk) && !mk.gloss ? .5 : lk === 'bare' ? .6 : 1;
    g.save(); g.globalCompositeOperation = 'multiply'; g.filter = 'blur(.7px)'; g.fillStyle = `rgba(${c},${a})`;
    g.beginPath(); g.moveTo(x - w, y); g.quadraticCurveTo(x - w * .5, y - 3.4, x - 1.4, y - 3); g.quadraticCurveTo(x, y - 2, x + 1.4, y - 3); g.quadraticCurveTo(x + w * .5, y - 3.4, x + w, y); g.quadraticCurveTo(x, y + 1.2, x - w, y); g.fill(); // upper lip, with its bow
    g.beginPath(); g.moveTo(x - w * .92, y + .4); g.quadraticCurveTo(x, y + (fem ? 5.4 : 4.2), x + w * .92, y + .4); g.quadraticCurveTo(x, y + 1.6, x - w * .92, y + .4); g.fill(); g.restore(); // lower lip
    g.save(); g.strokeStyle = `rgba(${c.map(v => Math.round(v * .5))},.45)`; g.lineWidth = .8; g.beginPath(); g.moveTo(x - w * .9, y + .3); g.quadraticCurveTo(x, y + 1.6, x + w * .9, y + .3); g.stroke(); g.restore(); // the line between
    if (fem && gloss) { const R = g.createRadialGradient(x + 2, y + 2.8, 0, x + 2, y + 2.8, 5); R.addColorStop(0, `rgba(255,245,245,${(glow ? .7 : .5) * gloss})`); R.addColorStop(1, 'rgba(255,245,245,0)'); g.fillStyle = R; g.beginPath(); g.ellipse(x + 2, y + 2.8, 5, 1.5, 0, 0, 7); g.fill(); } }
  g.canvas._lm = { eyes, mouth, ey, cx, fy1 }; // LIVES: where the eyes and the mouth are, for a mood on the portrait (composePortrait)
  // 5. the hair: a soft sheen across the crown and down the lengths
  { const hm = document.createElement('canvas'); hm.width = W; hm.height = H; const hg = hm.getContext('2d'), hi = hg.createImageData(W, H); for (let i = 0; i < W * H; i++) if (L[i] === HAIR && d[i * 4 + 3] > 0) hi.data[i * 4 + 3] = 255; hg.putImageData(hi, 0, 0);
    const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.strokeStyle = glow ? 'rgba(255,240,200,.55)' : 'rgba(255,248,240,.32)'; x.lineWidth = 7; x.lineCap = 'round';
    x.beginPath(); x.ellipse(cx, fy0 + 30, 50, 34, 0, Math.PI * 1.15, Math.PI * 1.85); x.stroke(); for (const s2 of [-1, 1]) { x.lineWidth = 4; x.beginPath(); x.moveTo(cx + s2 * 58, fy0 + 60); x.quadraticCurveTo(cx + s2 * 66, fy0 + 120, cx + s2 * 60, fy0 + 170); x.stroke(); }
    x.globalCompositeOperation = 'destination-in'; x.drawImage(hm, 0, 0); g.save(); g.globalCompositeOperation = 'screen'; g.filter = 'blur(3px)'; g.drawImage(c, 0, 0); g.restore(); }
}
// long hair for a portrait: a fall behind the shoulders and a lock over each one, waving to the bottom of
// the frame. Each lock fades in at the top so it grows out of the painted hair rather than starting at a line.
function portraitHair(g, cx, col, front, painted) {
  const want = hexToRgb(col.hair || '#e6c06f'), mixK = col.hairFull ? .25 : .65, [r, gg, b] = painted ? painted.map((v, k) => v * mixK + want[k] * (1 - mixK)) : want, sh = (f, a = 1) => `rgba(${clamp(r * f, 0, 255) | 0},${clamp(gg * f, 0, 255) | 0},${clamp(b * f * .97, 0, 255) | 0},${a})`;
  const W = g.canvas.width, H = g.canvas.height;
  const lock = (pts, w0, w1, wave) => {
    const t = document.createElement('canvas'); t.width = W; t.height = H; const q = t.getContext('2d');
    const p = () => { q.beginPath(); q.moveTo(pts[0][0] - w0, pts[0][1]); q.bezierCurveTo(pts[1][0] - w0 * 1.1 - wave, pts[1][1], pts[2][0] - w1 + wave, pts[2][1], pts[3][0] - w1 * .55, pts[3][1]);
      q.quadraticCurveTo(pts[3][0], pts[3][1] + 10, pts[3][0] + w1 * .55, pts[3][1]); q.bezierCurveTo(pts[2][0] + w1 + wave, pts[2][1], pts[1][0] + w0 * 1.1 - wave, pts[1][1], pts[0][0] + w0, pts[0][1]); q.closePath(); };
    const V = q.createLinearGradient(0, pts[0][1], 0, pts[3][1]); V.addColorStop(0, sh(1)); V.addColorStop(.3, sh(1.12)); V.addColorStop(.75, sh(.96)); V.addColorStop(1, sh(.82)); q.fillStyle = V; p(); q.fill();
    q.save(); p(); q.clip();
    const Hl = q.createLinearGradient(pts[0][0] - w1, 0, pts[0][0] + w1, 0); Hl.addColorStop(0, sh(.7, .35)); Hl.addColorStop(.4, sh(1.3, .25)); Hl.addColorStop(.55, sh(1.3, 0)); Hl.addColorStop(1, sh(.7, .3)); q.fillStyle = Hl; q.fillRect(0, 0, W, H);
    for (let i = 0; i < 40; i++) { const f = i / 39, ox = (f - .5) * 2, wv = Math.sin(i * 2.3) * 4; q.lineWidth = i % 4 ? .9 : 1.6; q.strokeStyle = i % 3 ? sh(1.38, .28) : sh(.62, .26);
      q.beginPath(); q.moveTo(pts[0][0] + ox * w0 * .9, pts[0][1]); q.bezierCurveTo(pts[1][0] + ox * w0 - wave + wv, pts[1][1], pts[2][0] + ox * w1 + wave - wv, pts[2][1], pts[3][0] + ox * w1 * .45, pts[3][1] + 6); q.stroke(); }
    q.restore();
    // fade in from the top
    q.globalCompositeOperation = 'destination-in'; const F = q.createLinearGradient(0, pts[0][1], 0, pts[0][1] + 46); F.addColorStop(0, 'rgba(0,0,0,0)'); F.addColorStop(1, 'rgba(0,0,0,1)'); q.fillStyle = F; q.fillRect(0, 0, W, H);
    q.globalCompositeOperation = 'destination-out'; const E = q.createRadialGradient(cx, 214, 40, cx, 214, 60); E.addColorStop(0, 'rgba(0,0,0,1)'); E.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = E; q.fillRect(0, 0, W, H); // never over the face
    g.drawImage(t, 0, 0);
  };
  if (col.hairFull) { // long, soft, slightly loose waves falling well past the shoulders (Lola): narrower, and waving as they go
    if (!front) for (const s of [-1, 1]) lock([[cx + s * 78, 160], [cx + s * 104, 280], [cx + s * 96, 390], [cx + s * 104, 494]], 22, 26, s * 16);
    else for (const s of [-1, 1]) { lock([[cx + s * 80, 160], [cx + s * 100, 268], [cx + s * 88, 372], [cx + s * 104, 492]], 22, 27, s * 18); lock([[cx + s * 66, 184], [cx + s * 78, 290], [cx + s * 64, 392], [cx + s * 76, 490]], 13, 17, -s * 16); }
    return; }
  if (!front) for (const s of [-1, 1]) lock([[cx + s * 80, 150], [cx + s * 132, 270], [cx + s * 140, 390], [cx + s * 122, 492]], 30, 42, s * 12);
  else for (const s of [-1, 1]) {
    lock([[cx + s * 82, 148], [cx + s * 104, 250], [cx + s * 112, 360], [cx + s * 118, 492]], 26, 30, s * 12);   // the outer fall, full at the jaw
    lock([[cx + s * 70, 156], [cx + s * 74, 240], [cx + s * 90, 340], [cx + s * 74, 488]], 15, 22, -s * 12);     // framing the face, then over the shoulder
    lock([[cx + s * 76, 170], [cx + s * 96, 280], [cx + s * 70, 380], [cx + s * 96, 494]], 13, 18, s * 16);      // a wave crossing in front
  }
}

export function outfitColours(look, layers = [], wet, keepHair) {
  const by = k => layers.find(l => l.k === k);
  const dress = by('dress'), top = by('top'), bottom = by('bottom'), outer = by('outer'), swim = by('swimsuit');
  let a, b;
  if (swim) { a = swim.c; b = swim.c; }
  else if (dress) { a = dress.c; b = outer ? outer.c : dress.c; }
  else if (top && bottom) { a = outer ? outer.c : top.c; b = bottom.c; }
  else if (top) { a = outer ? outer.c : top.c; b = top.c; }
  else { a = outer?.c || '#f2ece2'; b = a; }
  // GLAM: look.glam = { hairDo, dyed, lips } (set by the dressing room, the vanity and the salon): a hair style worn up or
  // down, hair dyed since the bake chose its colour, and the lipstick (which reads at walking size too)
  const gl = look.glam || {}, dyed = !!gl.dyed; if (dyed) keepHair = false;
  const hair = keepHair ? null : wet ? shadeHex(look.hair, .72) : look.hair;
  const hd = gl.hairDo && !wet ? gl.hairDo : null, up = hd && hd !== 'long' && hd !== 'down';
  return { skin: look.skin, hair: hair || look.hair, keepHair, a: a || '#f2ece2', b: b || a || '#f2ece2', spec: outfitSpec(layers), hairLength: up ? null : hd === 'long' ? 'long' : look.hairLength, hairFull: up ? false : look.hairFull, glow: look.glow,
    hairDo: up ? hd : null, dyed, lips: gl.lips || undefined, neckFix: !!(up || gl.shortened), build: look.build };
}

function shadeHex(h, f) { const [r, g, b] = hexToRgb(h); return '#' + [r, g, b].map(v => Math.round(v * f).toString(16).padStart(2, '0')).join(''); }

// LIVES: a mood on the painted face, in the face's own pixels (lm: the eyes and the mouth beauty() found): happy (the corners
// of the mouth up, the cheeks lifted and warm), sad (the corners down, the inner brows raised, wet lower lids), hungover (dark
// sunglasses, a little pale), angry (the inner brows drawn down, the mouth pressed, a flush), in love (a rosy flush, a small
// smile, more light in the eyes). Subtle, like the beauty pass; Alix keeps her glow (her flush stays softer).
const MOODED = new Set(['happy', 'sad', 'hungover', 'angry', 'love']);
function moodFace(g, lm, mood, glow) {
  const { mouth, ey, cx } = lm, m = mouth || { x: cx, y: ey + 50 }, e2 = [...(lm.eyes || [])].sort((a, b) => a.x - b.x);
  // the painted faces share one geometry (eyes about 24 either side of the middle, at 200): an eye found far from where an eye
  // would be (a dark lock of hair, a brow, a hat) is put back where it belongs, from the other eye if that one is right
  const okEye = e => e && Math.abs(Math.abs(e.x - cx) - 24) < 9 && Math.abs(e.y - 200) < 11;
  const L0 = e2.find(e => e.x < cx), R0 = e2.find(e => e.x > cx), yy = okEye(L0) ? L0.y : okEye(R0) ? R0.y : 200;
  const eyes = [okEye(L0) ? { ...L0, s: -1 } : { s: -1, x: cx - 24, y: yy }, okEye(R0) ? { ...R0, s: 1 } : { s: 1, x: cx + 24, y: yy }];
  const blob = (x, y, rx, ry, c, op = 'source-over') => { const R = g.createRadialGradient(x, y, 0, x, y, rx); R.addColorStop(0, c); R.addColorStop(1, c.replace(/[\d.]+\)$/, '0)')); g.save(); g.globalCompositeOperation = op; g.translate(x, y); g.scale(1, ry / rx); g.translate(-x, -y); g.fillStyle = R; g.fillRect(x - rx, y - rx, rx * 2, rx * 2); g.restore(); };
  const corners = (dy, a = .55, w = 1.3) => { g.save(); g.lineCap = 'round'; g.strokeStyle = `rgba(130,58,62,${a})`; g.lineWidth = w; g.filter = 'blur(.5px)';
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(m.x + s * 6.5, m.y + .6); g.quadraticCurveTo(m.x + s * 9.4, m.y + .4 + dy * .4, m.x + s * 11, m.y + dy); g.stroke(); } g.restore(); };
  const brows = (inner, outer, a = .5) => { g.save(); g.lineCap = 'round'; g.strokeStyle = `rgba(60,36,34,${a})`; g.lineWidth = 2; g.filter = 'blur(.6px)';
    for (const e of eyes) { const s = e.s; g.beginPath(); g.moveTo(e.x - s * 7, e.y - 13 + inner); g.quadraticCurveTo(e.x, e.y - 15 + (inner + outer) / 2, e.x + s * 8, e.y - 13 + outer); g.stroke(); } g.restore(); };
  if (mood === 'happy' || mood === 'love') {
    corners(mood === 'love' ? -1.8 : -2.6, glow ? .4 : .55);
    for (const s of [-1, 1]) blob(cx + s * 30, ey + 20, 15, 8, `rgba(255,${mood === 'love' ? 150 : 175},${mood === 'love' ? 165 : 150},${glow ? .16 : mood === 'love' ? .3 : .2})`, 'multiply');
    for (const s of [-1, 1]) blob(cx + s * 28, ey + 15, 9, 4, 'rgba(255,248,236,.35)', 'screen');
    for (const e of eyes) { g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.arc(e.x - 1.5, e.y + 1.4, mood === 'love' ? 1.3 : .9, 0, 7); g.fill(); g.save(); g.strokeStyle = 'rgba(120,70,60,.28)'; g.lineWidth = .8; g.beginPath(); g.moveTo(e.x - 6, e.y + 4.6); g.quadraticCurveTo(e.x, e.y + 3.4, e.x + 6, e.y + 4.6); g.stroke(); g.restore(); } // smiling eyes
    if (mood === 'love') blob(cx, ey + 10, 60, 50, 'rgba(255,190,200,.12)', 'screen'); }
  else if (mood === 'sad') {
    corners(2.4, .5); brows(-3.2, 1.2, .42);
    for (const e of eyes) { blob(e.x, e.y + 4.5, 8, 2.6, 'rgba(220,110,115,.28)', 'multiply'); g.save(); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = .7; g.beginPath(); g.moveTo(e.x - 5, e.y + 3.4); g.quadraticCurveTo(e.x, e.y + 4.6, e.x + 5, e.y + 3.4); g.stroke(); g.restore(); }
    blob(cx, ey + 20, 70, 60, 'rgba(150,170,200,.14)', 'multiply'); }
  else if (mood === 'angry') {
    brows(3.2, -2.2, .6); g.save(); g.strokeStyle = 'rgba(110,50,52,.45)'; g.lineWidth = 1.2; g.lineCap = 'round'; g.beginPath(); g.moveTo(m.x - 8, m.y + .8); g.lineTo(m.x + 8, m.y + .8); g.stroke(); g.restore(); corners(1.2, .35);
    for (const s of [-1, 1]) blob(cx + s * 30, ey + 20, 16, 8, 'rgba(230,90,90,.22)', 'multiply'); }
  else if (mood === 'hungover') {
    blob(cx, ey + 20, 70, 60, 'rgba(205,220,200,.16)', 'multiply');
    // big glamorous sunglasses, Jackie O's: soft tortoiseshell frames, rounded-square lenses a little wider at the top,
    // dark at the brow and warmer below, a sheen across each; wide enough to cover the inner ends of the brows
    const W2 = 17, T = 14, B = 15, lens = (x, y, s, i) => { const ix = x - s * W2, ox = x + s * W2, r = 11; g.beginPath(); // the inner edge sits square, the outer corner sweeps up a touch
      g.moveTo(ix, y - T + 2); g.quadraticCurveTo(ix, y - T, ix + s * r * .6, y - T); g.lineTo(ox - s * r, y - T - 1.2); g.quadraticCurveTo(ox + s * 1.2, y - T - 1.2, ox + s * .6, y - T + r);
      g.lineTo(ox - s * .6, y + B - r); g.quadraticCurveTo(ox - s * 1, y + B, ox - s * r, y + B); g.lineTo(ix + s * r, y + B); g.quadraticCurveTo(ix, y + B, ix, y + B - r); g.closePath(); };
    const ly = (eyes[0].y + eyes[1].y) / 2 + 1, at = eyes.map(e => [e.x + e.s * 1.5, ly]);
    g.save(); g.filter = 'blur(1.2px)'; g.fillStyle = 'rgba(40,24,20,.3)'; for (const [x, y] of at) { g.beginPath(); g.ellipse(x, y + B + 2, W2, 3, 0, 0, 7); g.fill(); } g.restore(); // a soft shadow on the cheeks
    g.save();
    for (const [i, [x, y]] of at.entries()) { const s = eyes[i].s;
      lens(x, y, s, i); const LG = g.createLinearGradient(0, y - T, 0, y + B); LG.addColorStop(0, 'rgba(22,14,12,.97)'); LG.addColorStop(.55, 'rgba(46,28,22,.93)'); LG.addColorStop(1, 'rgba(96,60,42,.86)'); g.fillStyle = LG; g.fill();
      g.save(); lens(x, y, s, i); g.clip(); g.fillStyle = 'rgba(255,246,236,.42)'; g.beginPath(); g.moveTo(x - 12, y - T); g.lineTo(x - 5, y - T); g.lineTo(x - 15, y + B); g.lineTo(x - 22, y + B); g.closePath(); g.fill();
        g.fillStyle = 'rgba(255,246,236,.18)'; g.beginPath(); g.moveTo(x - 2, y - T); g.lineTo(x + 1, y - T); g.lineTo(x - 8, y + B); g.lineTo(x - 11, y + B); g.closePath(); g.fill(); g.restore();
      lens(x, y, s, i); g.lineWidth = 2.6; g.strokeStyle = '#4a2a18'; g.stroke(); // the frame, tortoiseshell
      g.lineWidth = 1; g.strokeStyle = 'rgba(196,130,70,.75)'; g.setLineDash([2.2, 3.4, 1.2, 2.6]); g.lineDashOffset = i * 3; lens(x, y, s, i); g.stroke(); g.setLineDash([]);
      g.strokeStyle = 'rgba(255,230,200,.35)'; g.lineWidth = .7; g.beginPath(); g.moveTo(x - s * W2 + s * 3, y - T - .4); g.lineTo(x + s * W2 - s * 6, y - T - 1.4); g.stroke(); } // light along the top of the frame
    { const [[x0, y0], [x1]] = at, i0 = x0 + W2, i1 = x1 - W2; g.strokeStyle = '#4a2a18'; g.lineWidth = 2.4; g.lineCap = 'round'; g.beginPath(); g.moveTo(i0, y0 - T + 4); g.quadraticCurveTo((i0 + i1) / 2, y0 - T + 1, i1, y0 - T + 4); g.stroke(); } // the bridge
    g.restore(); corners(1.4, .3); }
}
// A portrait: our hazy backdrop, the restyled sitter, Alix's glow. Size in CSS pixels x scale.
export function composePortrait(face, opts = {}) {
  const scale = opts.scale || 4, PW = 100, PH = 120, c = document.createElement('canvas'); c.width = PW * scale; c.height = PH * scale;
  const g = c.getContext('2d'); g.scale(scale, scale);
  if (opts.glow) glowHalo(g, 50, 44);
  // the sitter fills the frame from the shoulders up, a little larger than life
  const k = Math.max(PW / face.width, PH / face.height) * 1.04, w = face.width * k, h = face.height * k;
  g.filter = 'saturate(1.16) contrast(1.12)'; g.drawImage(face, (PW - w) / 2, PH - h, w, h); g.filter = 'none';
  if (face._lm && MOODED.has(opts.mood)) { g.save(); g.translate((PW - w) / 2, PH - h); g.scale(k, k); moodFace(g, face._lm, opts.mood, !!opts.glow); g.restore(); } // LIVES: the face wears the mood
  // a summer grade: the old candlelit rooms become hazy, sunlit ones (lifted, warmed, a little rose)
  g.save();
  g.globalCompositeOperation = 'screen'; g.fillStyle = 'rgba(255,226,206,.05)'; g.fillRect(0, 0, PW, PH);
  g.globalCompositeOperation = 'soft-light'; g.fillStyle = 'rgba(255,196,176,.24)'; g.fillRect(0, 0, PW, PH);
  g.globalCompositeOperation = 'source-over';
  const V = g.createRadialGradient(PW / 2, PH * .42, PH * .2, PW / 2, PH * .5, PH * .8); V.addColorStop(0, 'rgba(255,248,240,0)'); V.addColorStop(1, 'rgba(255,240,232,.22)'); g.fillStyle = V; g.fillRect(0, 0, PW, PH);
  g.restore();
  // the summer haze: a soft bloom from the top and a little bokeh, lightly over everything
  g.save(); g.globalCompositeOperation = 'screen';
  const G = g.createLinearGradient(0, 0, 0, PH); G.addColorStop(0, 'rgba(255,236,220,.2)'); G.addColorStop(.5, 'rgba(255,236,220,.03)'); G.addColorStop(1, 'rgba(255,236,220,0)'); g.fillStyle = G; g.fillRect(0, 0, PW, PH);
  for (let i = 0; i < 9; i++) { const x = (Math.sin(i * 12.9898 + (opts.id || '').length) * 43758.5453 % 1 + 1) % 1 * PW, y = ((Math.sin(i * 78.233) * 43758.5453 % 1 + 1) % 1) * PH * .55, r = 3 + (i % 4) * 2.5, R2 = g.createRadialGradient(x, y, 0, x, y, r); R2.addColorStop(0, 'rgba(255,244,226,.35)'); R2.addColorStop(1, 'rgba(255,244,226,0)'); g.fillStyle = R2; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  g.restore();
  if (opts.glow) { g.save(); g.globalCompositeOperation = 'screen'; const R = g.createRadialGradient(50, 44, 22, 50, 44, 60); R.addColorStop(0, 'rgba(255,226,160,0)'); R.addColorStop(.35, 'rgba(255,222,150,.28)'); R.addColorStop(1, 'rgba(255,222,150,0)'); g.fillStyle = R; g.fillRect(0, 0, PW, PH); g.restore(); sparkle(g, 50, 46, 18, 22); }
  if (opts.mood === 'drunk') { g.fillStyle = 'rgba(255,160,170,.1)'; g.fillRect(0, 0, PW, PH); }
  finish(g); if (face._lm) c._lm = face._lm; // (where the eyes and the mouth are: tools)
  return c;
}
