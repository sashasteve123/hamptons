// Painting helpers shared by every painter. Drawing happens in world units; canvases are
// R device pixels per unit, so "one pixel" of fine pixel art is one world unit.
import { hash, shade, rgba, hexToRgb } from '../core/util.js';

export const R = 3;

export function canvas(wPx, hPx) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(wPx)); c.height = Math.max(1, Math.ceil(hPx)); return c; }

// A sprite is a cached picture of something in the world, drawn in world units.
// ox/oy: where the sprite's top-left sits relative to the object's anchor.
export function sprite(w, h, draw, ox = 0, oy = 0) {
  const c = canvas(w * R, h * R), g = c.getContext('2d');
  g.scale(R, R); g.imageSmoothingEnabled = true;
  try { draw(g); } catch (e) { console.error('sprite paint failed', e); }
  return { c, w, h, ox, oy };
}

// Ink: a soft, light coloured outline around everything solid in a sprite, the way an illustrator would draw
// it: each edge takes a deepened version of the colour it borders (never black), slightly translucent.
// Soft shadows and glows (low alpha) are left alone so only real objects get edges.
export function ink(c, opts = {}) {
  const g = c.getContext('2d', { willReadFrequently: true }), W = c.width, H = c.height; if (!W || !H) return c;
  const im = g.getImageData(0, 0, W, H), d = im.data, A = new Uint8Array(W * H), th = opts.threshold || 170, rad = opts.width || 2, deep = opts.deep || .66;
  for (let i = 0; i < W * H; i++) A[i] = d[i * 4 + 3] >= th ? 1 : 0;
  const out = new Uint8ClampedArray(d);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x; if (A[i]) continue;
    let r = 0, gg = 0, b = 0, n = 0, near = 9;
    for (let dy = -rad; dy <= rad; dy++) { const yy = y + dy; if (yy < 0 || yy >= H) continue; for (let dx = -rad; dx <= rad; dx++) { const xx = x + dx; if (xx < 0 || xx >= W) continue; const j = yy * W + xx; if (!A[j]) continue;
      const dd = Math.abs(dx) + Math.abs(dy); if (dd > rad + 1) continue; near = Math.min(near, dd); r += d[j * 4]; gg += d[j * 4 + 1]; b += d[j * 4 + 2]; n++; } }
    if (!n) continue;
    r /= n; gg /= n; b /= n; const l = (r + gg + b) / 3, k = l < 70 ? 1.35 : deep; // dark things get a lighter rim instead, so they don't vanish
    let R2 = r * k, G2 = gg * k, B2 = b * k; const m = (R2 + G2 + B2) / 3; R2 = m + (R2 - m) * 1.15; G2 = m + (G2 - m) * 1.15; B2 = m + (B2 - m) * 1.15; // a touch richer
    const a = (near <= 1 ? .5 : .16) * 255, base = d[i * 4 + 3] / 255, fa = a / 255 + base * (1 - a / 255);
    const o = i * 4; out[o] = (R2 * a / 255 + d[o] * base * (1 - a / 255)) / fa; out[o + 1] = (G2 * a / 255 + d[o + 1] * base * (1 - a / 255)) / fa; out[o + 2] = (B2 * a / 255 + d[o + 2] * base * (1 - a / 255)) / fa; out[o + 3] = fa * 255;
  }
  im.data.set(out); g.putImageData(im, 0, 0); return c;
}
export function rrect(g, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
export function ell(g, cx, cy, rx, ry, rot = 0) { g.beginPath(); g.ellipse(cx, cy, Math.max(.01, rx), Math.max(.01, ry), rot, 0, Math.PI * 2); }
export function fillEll(g, cx, cy, rx, ry, c, rot = 0) { g.fillStyle = c; ell(g, cx, cy, rx, ry, rot); g.fill(); }
export function rect(g, x, y, w, h, c) { g.fillStyle = c; g.fillRect(x, y, w, h); }
export function vgrad(g, x, y, w, h, c0, c1) { const G = g.createLinearGradient(0, y, 0, y + h); G.addColorStop(0, c0); G.addColorStop(1, c1); g.fillStyle = G; g.fillRect(x, y, w, h); }
export function hgradFill(g, x0, x1, c0, c1) { const G = g.createLinearGradient(x0, 0, x1, 0); G.addColorStop(0, c0); G.addColorStop(1, c1); return G; }
export function vgradFill(g, y0, y1, c0, c1) { const G = g.createLinearGradient(0, y0, 0, y1); G.addColorStop(0, c0); G.addColorStop(1, c1); return G; }
export function radial(g, x, y, r, c0, c1) { const G = g.createRadialGradient(x, y, 0, x, y, r); G.addColorStop(0, c0); G.addColorStop(1, c1); return G; }

// ==== SHADE ==== the realism pass's switch (`globalThis.__lookOff = true`, or { part: true }, turns it off for A/B tests)
export const LOOK = { get on() { return !globalThis.__lookOff; }, off: k => { const o = globalThis.__lookOff; return o === true || !!(o && o[k]); } };
// while an outdoor prop is painted (render/shade.js casts its real shadow along the sun), its painted shadow is only the
// contact shade right under it: the ground darkening where the light can't reach, not a shadow thrown one fixed way
export const SHADOWS = { cast: false };
// ==== /SHADE ====
// soft contact shadow under things (always cast slightly down and right: the sun is in the south-west... it is the sea)
export function shadow(g, cx, cy, rx, ry, a = .28) { if (SHADOWS.cast) { cx *= .22; cy = Math.min(cy, 1.2) * .6; rx *= .64; ry *= .82; a = Math.min(.42, a * 1.15); } g.save(); g.fillStyle = radial(g, 0, 0, 1, `rgba(40,30,40,${a})`, 'rgba(40,30,40,0)'); g.translate(cx, cy); g.scale(rx, ry); g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore(); }

// fine speckle texture: dots of related colours, deterministic
export function speckle(g, x, y, w, h, cols, density, seed = 0, size = 1) {
  const n = Math.round(w * h * density);
  for (let i = 0; i < n; i++) { const px = x + Math.floor(hash(i, seed, 11) * w), py = y + Math.floor(hash(i, seed, 12) * h); g.fillStyle = cols[Math.floor(hash(i, seed, 13) * cols.length)]; g.fillRect(px, py, size, size); }
}
// subtle film grain across a whole sprite
export function grain(g, x, y, w, h, a = .05, seed = 1) {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const v = hash(i + x, j + y, seed); if (v < .12) { g.fillStyle = `rgba(255,255,255,${a})`; g.fillRect(x + i, y + j, 1, 1); } else if (v > .88) { g.fillStyle = `rgba(0,0,0,${a})`; g.fillRect(x + i, y + j, 1, 1); } }
}
// a horizontal band of shingles / clapboard / planks
export function courses(g, x, y, w, h, base, rowH, opts = {}) {
  const { stagger = true, jitter = .08, line = shade(base, .82), hi = shade(base, 1.08), seed = 0, tile = 0 } = opts;
  g.fillStyle = base; g.fillRect(x, y, w, h);
  for (let r = 0, yy = y; yy < y + h; r++, yy += rowH) {
    g.fillStyle = hi; g.fillRect(x, yy, w, .5);
    g.fillStyle = line; g.fillRect(x, yy + rowH - .6, w, .6);
    if (tile) { const off = stagger && r % 2 ? tile / 2 : 0; for (let xx = x - off; xx < x + w; xx += tile) { const v = hash(Math.round(xx), r, seed); g.fillStyle = shade(base, 1 - jitter + v * jitter * 2); g.fillRect(Math.max(x, xx + .4), yy + .5, Math.min(tile - .6, x + w - xx - .4), rowH - 1.1); g.fillStyle = line; g.fillRect(xx, yy, .5, rowH - .5); } }
  }
}
export const col = (c, a) => (a == null ? c : rgba(c, a));
export { shade, hexToRgb };
