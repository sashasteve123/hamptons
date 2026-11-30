// HOVER: what the mouse (or a finger) is over, found by the thing's own painted shape, and a thin warm line around it.
// World-agnostic. Every standing thing is a cached sprite (world/scene.js objectSprite: { c, w, h, ox, oy } drawn at
// o.x + ox, o.y + oy); its alpha, sampled once at one cell per world unit, is the hit area, so a lamp beside a sofa is
// its own lamp. Things on the wall (a home's `looks`) are painted once here the same way. What has no picture (a door
// into a building outside) falls back to its rectangle.
// The mark: a thin ivory line just outside the silhouette with a soft dark edge beyond it, so it reads on pale floors and
// at night alike. It never covers the thing itself, and where something stands in front of the thing (a fern before a
// bar cart, someone passing) the line goes faint behind it rather than drawing over it.
import { sprite, canvas } from './paint.js';
import { wallDecor } from './furniture.js';

const MASK = new WeakMap(), MARK = new WeakMap(), SOLID = new WeakMap();
const TH = 170; // alpha that counts as the thing (soft shadows and glows painted into a sprite stay out); as paint.js ink()
const K = 2; // cells per world unit in the mark
const BEHIND = .22;
const MIN = 12; // the least a thing's hit area is across, in world units, however small it's painted // how much of the line is left where something nearer covers it

// the picture of a thing, or null: furniture and props carry theirs; a thing on the wall is painted here once
export function spriteOf(o) {
  const b = o.obj || o; if (b._sp) return b._sp;
  if (b.kind === 'decor' && b.f) { if (!b._hsp) { const d = b.f, X = b.x, floorY = b.y, w = (d.w || 1) * 16 + 8; b._hsp = sprite(w, 52, g => { g.translate(-(X - 4), -(floorY - 50)); wallDecor(g, d, X, floorY); }, -4, -50); } return b._hsp; }
  return null;
}
// where its picture sits in the world
const at = (o, sp) => { const b = o.obj || o; return [b.x + sp.ox, b.y + sp.oy]; };

// the alpha of a sprite, one cell per world unit
function maskOf(sp) {
  let m = MASK.get(sp); if (m) return m;
  const W = Math.max(1, Math.ceil(sp.w)), H = Math.max(1, Math.ceil(sp.h)), c = canvas(W, H), g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(sp.c, 0, 0, W, H); const d = g.getImageData(0, 0, W, H).data, a = new Uint8Array(W * H);
  let x0 = W, y0 = H, x1 = -1, y1 = -1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (d[(y * W + x) * 4 + 3] < TH) continue; a[y * W + x] = 1; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  const small = x1 < 0 ? 0 : Math.min(x1 - x0 + 1, y1 - y0 + 1); // a small thing (shoes on the floor, a cup) is given a little room round it
  m = { a, W, H, grow: Math.min(4, Math.max(0, (MIN - small) / 2)) }; MASK.set(sp, m); return m;
}

// is the point p on the thing (within pad world units of its painted shape)?
export function onThing(o, p, pad = 1.5) {
  const sp = spriteOf(o);
  if (!sp) { const [x, y, w, h] = o.rect; return p.x >= x - pad && p.x <= x + w + pad && p.y >= y - pad && p.y <= y + h + pad; }
  const m = maskOf(sp); pad += m.grow; const [sx, sy] = at(o, sp), lx = Math.floor(p.x - sx), ly = Math.floor(p.y - sy), r = Math.ceil(pad), r2 = pad * pad;
  for (let dy = -r; dy <= r; dy++) { const y = ly + dy; if (y < 0 || y >= m.H) continue; for (let dx = -r; dx <= r; dx++) { const x = lx + dx; if (x < 0 || x >= m.W || dx * dx + dy * dy > r2 + .5) continue; if (m.a[y * m.W + x]) return true; } }
  return false;
}
// where someone's figure is, roughly, as [x0, y0, x1, y1] (sim/people.js draws them: about 38 units tall standing, lower on
// a seat by its fit, foreshortened lying down, only a head on the pillow asleep)
export function personBox(q) {
  const fit = q.pose === 'sit' ? q._seatFit : null, cx = q.x + (fit?.dx || 0), base = q.y + (fit && !fit.ground ? fit.dy || 0 : 0);
  if (q.pose === 'sleep') return [cx - 5, q.y - 34, cx + 5, q.y - 22];
  if (q.pose === 'lie') return [cx - 6, q.y - 24, cx + 6, q.y + 5];
  if (q.pose === 'sit') return [cx - 6.5, base - 31, cx + 6.5, base + 1];
  return [cx - 6, base - 39, cx + 6, base + 1];
}
export const onPerson = (q, p, pad = 1.5) => { const [x0, y0, x1, y1] = personBox(q); return p.x >= x0 - pad && p.x <= x1 + pad && p.y >= y0 - pad && p.y <= y1 + pad; };
// how far in front someone stands (as game.js puts them in the depth list: by their feet, a seat's own depth when seated)
export const personDepth = q => q.y + (q.pose === 'lie' || q.pose === 'sleep' ? 6 : 0) + (q.pose === 'sit' && q._seatZ && q._seatZ.x === q.x && q._seatZ.y === q.y ? q._seatZ.z - q.y : 0);
// how far in front a thing stands (drawn later = in front), to choose between two that overlap
export const depthOf = o => { if (o.isPerson) return personDepth(o.p); const b = o.obj || o; return o.decor ? -1e6 + b.y : (b.z ?? b.y); };

// the solid shape of a sprite at K cells per unit, with a soft edge (the ramp keeps the line smooth, not stepped)
function solidOf(sp) {
  let c = SOLID.get(sp); if (c) return c;
  const W = Math.max(1, Math.ceil(sp.w * K)), H = Math.max(1, Math.ceil(sp.h * K)); c = canvas(W, H); const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(sp.c, 0, 0, W, H); const im = g.getImageData(0, 0, W, H), d = im.data;
  for (let i = 3; i < d.length; i += 4) d[i] = Math.max(0, Math.min(255, (d[i] - (TH - 50)) * 255 / 70)); g.putImageData(im, 0, 0);
  SOLID.set(sp, c); return c;
}
// the mark's picture for a sprite: the line and its dark edge outside the silhouette (its inside cut away), cached
function markOf(sp) {
  let mk = MARK.get(sp); if (mk) return mk;
  const P = 6, W = Math.ceil((sp.w + P * 2) * K), H = Math.ceil((sp.h + P * 2) * K), base = solidOf(sp), bw = base.width, bh = base.height;
  const sil = col => { const c = canvas(W, H), g = c.getContext('2d'); g.drawImage(base, P * K, P * K, bw, bh); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, W, H); return c; };
  const c = canvas(W, H), g = c.getContext('2d'), far = W + 50;
  g.save(); g.shadowColor = 'rgba(46,24,16,.55)'; g.shadowBlur = 2.2 * K; g.shadowOffsetX = far; g.drawImage(sil('#000'), -far, 0); g.restore(); // the soft dark edge
  const s = sil('rgba(255,236,196,1)'); for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; g.drawImage(s, Math.cos(a) * .7 * K, Math.sin(a) * .7 * K); } // the line
  g.globalCompositeOperation = 'destination-out'; g.drawImage(base, P * K, P * K, bw, bh); // the thing itself stays as painted
  mk = { c, ox: -P, oy: -P, w: sp.w + P * 2, h: sp.h + P * 2 }; MARK.set(sp, mk); return mk;
}

let work = null; // one canvas reused to lay the line and take out what stands in front
// the mark on o, in world units (ctx already in world space). a: 0..1 (the fade in). front: what's drawn after o in the
// scene ({ sp, x, y } for things, { p } for people), so the line goes faint where they cover it
export function drawMark(ctx, o, a, front = []) {
  const sp = spriteOf(o); ctx.save();
  if (!sp) { // no picture of its own (a door into a building): a small rounded frame in the same two tones
    const [x, y, w, h] = o.rect; ctx.globalAlpha = a * .5; ctx.strokeStyle = 'rgba(46,24,16,.6)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(x, y, w, h, 3); ctx.stroke();
    ctx.globalAlpha = a; ctx.strokeStyle = 'rgba(255,236,196,.95)'; ctx.lineWidth = .8; ctx.stroke(); ctx.restore(); return; }
  const [sx, sy] = at(o, sp), mk = markOf(sp), X0 = sx + mk.ox, Y0 = sy + mk.oy, X1 = X0 + mk.w, Y1 = Y0 + mk.h;
  const cover = front.filter(f => { if (f.sp) return f.x + f.sp.ox < X1 && f.x + f.sp.ox + f.sp.w > X0 && f.y + f.sp.oy < Y1 && f.y + f.sp.oy + f.sp.h > Y0; const [x0, y0, x1, y1] = personBox(f.p); return x1 > X0 && x0 < X1 && y1 > Y0 && y0 < Y1; });
  if (!cover.length) { ctx.globalAlpha = a; ctx.drawImage(mk.c, X0, Y0, mk.w, mk.h); ctx.restore(); return; }
  const W = mk.c.width, H = mk.c.height; if (!work || work.width < W || work.height < H) work = canvas(Math.max(W, work?.width || 0), Math.max(H, work?.height || 0));
  const g = work.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'copy'; g.globalAlpha = 1; g.drawImage(mk.c, 0, 0);
  g.globalCompositeOperation = 'destination-out'; g.globalAlpha = 1 - BEHIND; g.setTransform(K, 0, 0, K, -X0 * K, -Y0 * K);
  for (const f of cover) {
    if (f.sp) g.drawImage(solidOf(f.sp), f.x + f.sp.ox, f.y + f.sp.oy, f.sp.w, f.sp.h);
    else { const [x0, y0, x1, y1] = personBox(f.p); g.beginPath(); g.roundRect(x0, y0, x1 - x0, y1 - y0, 4); g.fill(); } // a person, roughly
  }
  ctx.globalAlpha = a; ctx.drawImage(work, 0, 0, W, H, X0, Y0, mk.w, mk.h); ctx.restore();
}
