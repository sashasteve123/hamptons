// HOVER: what the mouse (or a finger) is over, found by the thing's own painted shape, and a quiet mark on it.
// World-agnostic. Every standing thing is a cached sprite (world/scene.js objectSprite: { c, w, h, ox, oy } drawn at
// o.x + ox, o.y + oy); its alpha, sampled once at one cell per world unit, is the hit area, so a lamp beside a sofa is
// its own lamp. Things on the wall (a home's `looks`) are painted once here the same way. What has no picture (a door
// into a building outside) falls back to its rectangle.
// The mark follows the silhouette and never covers the thing itself (styles: 'rim' a thin warm line with a soft dark
// edge outside it, so it reads on pale floors and at night alike; 'glow' a warm halo; 'label' its name in a small card;
// 'box' the old rectangle, kept only to compare).
import { sprite, canvas } from './paint.js';
import { wallDecor } from './furniture.js';

const MASK = new WeakMap(), MARK = new WeakMap();
const TH = 170; // alpha that counts as the thing (soft shadows and glows painted into a sprite stay out)

// the picture of a thing, or null: furniture and props carry theirs; a thing on the wall is painted here once
export function spriteOf(o) {
  const b = o.obj || o; if (b._sp) return b._sp;
  if (b.kind === 'decor' && b.f) { if (!b._hsp) { const d = b.f, X = b.x, floorY = b.y, w = (d.w || 1) * 16 + 8; b._hsp = sprite(w, 52, g => { g.translate(-(X - 4), -(floorY - 50)); wallDecor(g, d, X, floorY); }, -4, -50); } return b._hsp; }
  return null;
}
// where its picture sits in the world
const at = (o, sp) => { const b = o.obj || o; return [b.x + sp.ox, b.y + sp.oy]; };

// the alpha of a sprite, one cell per world unit, and the box of what's really painted
function maskOf(sp) {
  let m = MASK.get(sp); if (m) return m;
  const W = Math.max(1, Math.ceil(sp.w)), H = Math.max(1, Math.ceil(sp.h)), c = canvas(W, H), g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(sp.c, 0, 0, W, H); const d = g.getImageData(0, 0, W, H).data, a = new Uint8Array(W * H); let x0 = W, y0 = H, x1 = -1, y1 = -1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (d[(y * W + x) * 4 + 3] < TH) continue; a[y * W + x] = 1; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  m = { a, W, H, box: x1 < 0 ? [0, 0, W, H] : [x0, y0, x1 + 1 - x0, y1 + 1 - y0] }; MASK.set(sp, m); return m;
}

// is the point p on the thing (within pad world units of its painted shape)?
export function onThing(o, p, pad = 1.5) {
  const sp = spriteOf(o);
  if (!sp) { const [x, y, w, h] = o.rect; return p.x >= x - pad && p.x <= x + w + pad && p.y >= y - pad && p.y <= y + h + pad; }
  const m = maskOf(sp), [sx, sy] = at(o, sp), lx = Math.floor(p.x - sx), ly = Math.floor(p.y - sy), r = Math.ceil(pad), r2 = pad * pad;
  for (let dy = -r; dy <= r; dy++) { const y = ly + dy; if (y < 0 || y >= m.H) continue; for (let dx = -r; dx <= r; dx++) { const x = lx + dx; if (x < 0 || x >= m.W || dx * dx + dy * dy > r2 + .5) continue; if (m.a[y * m.W + x]) return true; } }
  return false;
}
// how far in front a thing stands (drawn later = in front), to choose between two that overlap
export const depthOf = o => { const b = o.obj || o; return o.decor ? -1e6 + b.y : (b.z ?? b.y); };

// the mark's picture for a sprite: the silhouette's outside edge only (its inside is cut away), cached per style
const K = 2; // cells per world unit in the mark
function markOf(sp, style) {
  let byS = MARK.get(sp); if (!byS) MARK.set(sp, byS = {}); if (byS[style]) return byS[style];
  const P = 6, W = Math.ceil((sp.w + P * 2) * K), H = Math.ceil((sp.h + P * 2) * K);
  // the solid shape only, hard-edged: a soft shadow painted into the sprite is no part of the thing
  const base = canvas(W, H), bg = base.getContext('2d', { willReadFrequently: true }); bg.drawImage(sp.c, P * K, P * K, sp.w * K, sp.h * K);
  { const im = bg.getImageData(0, 0, W, H), d = im.data; for (let i = 3; i < d.length; i += 4) d[i] = Math.max(0, Math.min(255, (d[i] - (TH - 50)) * 255 / 70)); bg.putImageData(im, 0, 0); }
  const sil = (col) => { const c = canvas(W, H), g = c.getContext('2d'); g.drawImage(base, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, W, H); return c; };
  const c = canvas(W, H), g = c.getContext('2d'), far = W + 50;
  const halo = (col, blur, n = 1) => { g.save(); g.shadowColor = col; g.shadowBlur = blur * K; g.shadowOffsetX = far; const s = sil('#000'); for (let i = 0; i < n; i++) g.drawImage(s, -far, 0); g.restore(); };
  const ring = (col, t) => { const s = sil(col); for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; g.drawImage(s, Math.cos(a) * t * K, Math.sin(a) * t * K); } };
  if (style === 'glow') { halo('rgba(255,206,140,.95)', 5, 2); halo('rgba(255,236,200,.9)', 1.6); }
  else { halo('rgba(46,24,16,.55)', 2.2); ring('rgba(255,236,196,1)', .7); } // 'rim' (and the label's own quiet line)
  g.globalCompositeOperation = 'destination-out'; g.drawImage(base, 0, 0); // the thing itself stays as painted
  return (byS[style] = { c, ox: -P, oy: -P, w: sp.w + P * 2, h: sp.h + P * 2 });
}

// draw the mark on o in world units (ctx already in world space). a: 0..1 (the fade in), name: for the label
export function drawMark(ctx, o, style, a, name) {
  const sp = spriteOf(o); ctx.save();
  if (style === 'box' || !sp) { // the old rectangle (and the fallback for what has no picture, kept small and soft)
    const [x, y, w, h] = o.rect;
    if (style === 'box') { const top = o.door ? y : y - Math.min(12, h * .6); ctx.globalAlpha = a * .3; ctx.fillStyle = 'rgba(255,244,222,.55)'; ctx.beginPath(); ctx.roundRect(x - 2, top - 2, w + 4, y + h - top + 4, 5); ctx.fill(); ctx.globalAlpha = a; ctx.strokeStyle = 'rgba(255,246,228,.9)'; ctx.lineWidth = .8; ctx.stroke(); }
    else { ctx.globalAlpha = a * .5; ctx.strokeStyle = 'rgba(46,24,16,.6)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(x, y, w, h, 3); ctx.stroke(); ctx.globalAlpha = a; ctx.strokeStyle = 'rgba(255,236,196,.95)'; ctx.lineWidth = .8; ctx.stroke(); }
    ctx.restore(); return; }
  const [sx, sy] = at(o, sp), mk = markOf(sp, style === 'glow' ? 'glow' : 'rim');
  if (style !== 'label') { ctx.globalAlpha = a; ctx.drawImage(mk.c, sx + mk.ox, sy + mk.oy, mk.w, mk.h); }
  else { ctx.globalAlpha = a; ctx.drawImage(mk.c, sx + mk.ox, sy + mk.oy, mk.w, mk.h); if (name) label(ctx, o, sp, sx, sy, name, a); }
  ctx.restore();
}
// a small card with the thing's name, just above it, the size of the screen's own small text whatever the zoom
function label(ctx, o, sp, sx, sy, name, a) {
  const m = maskOf(sp), [bx, by, bw] = m.box, T = ctx.getTransform(), cv = ctx.canvas, css = (cv.width / (cv.clientWidth || cv.width)) / (T.a || 1); // world units per css pixel
  const fam = (typeof getComputedStyle === 'function' && getComputedStyle(document.documentElement).getPropertyValue('--f-display').trim()) || 'Georgia, serif';
  const fs = 12.5 * css, padX = 8 * css, h = 20 * css; ctx.font = `italic 600 ${fs}px ${fam}`;
  const t = name.replace(/^(an?|the) /i, '').replace(/^./, c => c.toUpperCase()), tw = ctx.measureText(t).width, w = tw + padX * 2;
  const cx = sx + bx + bw / 2, top = sy + by - 4 * css - h;
  ctx.globalAlpha = a; ctx.shadowColor = 'rgba(40,20,14,.22)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 2;
  ctx.fillStyle = 'rgba(251,245,236,.94)'; ctx.beginPath(); ctx.roundRect(cx - w / 2, top, w, h, h / 2); ctx.fill();
  ctx.shadowColor = 'transparent'; ctx.strokeStyle = 'rgba(201,160,90,.55)'; ctx.lineWidth = css; ctx.stroke();
  ctx.fillStyle = '#5a3f3c'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(t, cx, top + h / 2 + css * .5);
}
