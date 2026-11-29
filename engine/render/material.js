// ==== LOOK ==== Materials: the feel of things, laid over the shapes the painters already draw, baked into their cached
// sprites (free a frame). Small seamless tiles made once (fabric weave, linen, wood grain, wool pile, a fine grain) and
// laid inside the current path with `inside(g, kind, ...)`: upholstery shows its weave, sheets their linen, wood its grain
// along the board and a varnished sheen, rugs their pile. Strength follows the colour (grain on dark walnut, barely a
// whisper on white paint), so nothing gets muddy. `globalThis.__lookOff = { materials: true }` turns it off.
import { hash, hexToRgb } from '../core/util.js';
import { R, LOOK } from './paint.js';

const T = {}; let scratch = null;
function tile(key, wU, hU, draw) { // a pattern wU x hU world units, at the sprites' own resolution (R px a unit)
  if (T[key]) return T[key]; if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas'); c.width = Math.round(wU * R); c.height = Math.round(hU * R); const g = c.getContext('2d'); draw(g, c.width, c.height);
  scratch ||= document.createElement('canvas').getContext('2d'); const p = scratch.createPattern(c, 'repeat'); p.setTransform?.(new DOMMatrix([1 / R, 0, 0, 1 / R, 0, 0]));
  return (T[key] = p); }
const px = (g, x, y, c) => { g.fillStyle = c; g.fillRect(x, y, 1, 1); };
const PAT = {
  // a plain weave: over-under threads, a pixel each
  weave: () => tile('weave2', 6, 6, (g, W, H) => { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const r = hash(0, y, 97), c = hash(x, 0, 98), v = hash(x, y, 99), t = (x + y) % 2 ? r : c; // threads both ways, each its own shade, and a little fuzz
      const a = (t - .5) * .5 + (v - .5) * .25; px(g, x, y, a > 0 ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${-a})`); } }),
  // linen: fine threads with slubs (thicker, uneven runs), both ways
  linen: () => tile('linen', 12, 12, (g, W, H) => { for (let y = 0; y < H; y++) { const a = .1 + hash(y, 3, 91) * .25; g.fillStyle = hash(y, 1, 92) > .5 ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a * .7})`; g.fillRect(0, y, W, 1);
    if (hash(y, 4, 93) > .7) { const x0 = hash(y, 5, 94) * W; g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(x0, y, 3 + hash(y, 6, 95) * 8, 1); } }
    for (let x = 0; x < W; x += 2) { g.fillStyle = `rgba(255,255,255,${.06 + hash(x, 7, 96) * .12})`; g.fillRect(x, 0, 1, H); } }),
  // wood grain: long wavy streaks along the board, a few darker growth lines and one cathedral arch
  grain: () => tile('grain', 40, 10, (g, W, H) => { for (let y = 0; y < H; y++) { const base = hash(y, 1, 81); g.fillStyle = base > .5 ? `rgba(255,236,200,${.08 + (base - .5) * .3})` : `rgba(40,20,10,${.06 + (.5 - base) * .35})`; g.fillRect(0, y, W, 1); }
    g.lineWidth = 1; for (let k = 0; k < 7; k++) { const y0 = hash(k, 2, 82) * H, amp = 1 + hash(k, 3, 83) * 3, f = (1 + Math.round(hash(k, 4, 84) * 2)) * Math.PI * 2 / W; g.strokeStyle = k % 3 ? 'rgba(50,26,12,.32)' : 'rgba(255,236,206,.3)'; g.beginPath();
      for (let x = 0; x <= W; x += 2) { const y = y0 + Math.sin(x * f + k) * amp; x ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
    const cx = W * .5, cy = H * 1.4; g.strokeStyle = 'rgba(50,26,12,.28)'; for (let r = H * .9; r < H * 1.6; r += 2.2) { g.beginPath(); g.ellipse(cx, cy, r * 2.2, r, 0, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); } }),
  // wool pile: tufts, light tips and dark roots
  pile: () => tile('pile', 6, 6, (g, W, H) => { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const v = hash(x, y, 71); if (v > .72) px(g, x, y, `rgba(255,255,255,${(v - .72) * 1.4})`); else if (v < .3) px(g, x, y, `rgba(0,0,0,${(.3 - v) * 1.3})`); } }),
  // a fine grain for painted and lacquered things (paint has a texture too)
  fine: () => tile('fine', 5, 5, (g, W, H) => { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const v = hash(x, y, 61); if (v > .86) px(g, x, y, 'rgba(255,255,255,.4)'); else if (v < .12) px(g, x, y, 'rgba(0,0,0,.35)'); } }),
};
const luma = c => { try { const [r, g, b] = hexToRgb(c); return (r * .3 + g * .59 + b * .11) / 255; } catch (e) { return .6; } };
export const matOn = () => LOOK.on && !LOOK.off('materials');
// lay a material inside the current path (call right after filling it): kind, the colour it's laid on, the box it covers
export function inside(g, kind, c, x, y, w, h, k = 1) {
  if (!matOn()) return; const p = PAT[kind]?.(); if (!p) return; const L = typeof c === 'string' && c[0] === '#' ? luma(c) : .6;
  const a = ({ weave: .07 + (1 - L) * .08, linen: .32, grain: .25 + (1 - L) * .45, pile: .22 + (1 - L) * .1, fine: .22 }[kind] || .2) * k;
  g.save(); g.clip(); g.globalAlpha = Math.min(1, a); g.fillStyle = p;
  if (kind === 'grain') { const m = g.getTransform(); const off = hash(Math.round(x * 3), Math.round(y * 3), 5) * 40; g.translate(x - off, y); g.fillRect(off - 1, -1, w + 2, h + 2); g.setTransform(m); }
  else g.fillRect(x - 1, y - 1, w + 2, h + 2);
  g.restore();
}
// varnish or lacquer: a soft band of reflected light across a top (the window's light, from the upper left)
export function sheen(g, x, y, w, h, a = .22) { if (!matOn()) return; g.save(); g.clip(); const G = g.createLinearGradient(x, y, x + w, y + h); G.addColorStop(0, 'rgba(255,250,240,0)'); G.addColorStop(.3, `rgba(255,250,240,${a})`); G.addColorStop(.42, 'rgba(255,250,240,0)'); G.addColorStop(.62, `rgba(255,250,240,${a * .45})`); G.addColorStop(.7, 'rgba(255,250,240,0)'); g.fillStyle = G; g.fillRect(x, y, w, h); g.restore(); }
// soft creases in cloth (sheets, a duvet): a few long shallow folds, lit on one side, shaded on the other
export function creases(g, x, y, w, h, seed = 1, n = 5, a = .16) { if (!matOn()) return; g.save(); g.clip(); g.lineCap = 'round'; g.filter = 'blur(1.6px)';
  for (let i = 0; i < n; i++) { const x0 = x + hash(i, seed, 1) * w, y0 = y + hash(i, seed, 2) * h, L = w * (.2 + hash(i, seed, 3) * .35), ang = (hash(i, seed, 4) - .5) * 1.2, bend = (hash(i, seed, 5) - .5) * h * .3;
    const x1 = x0 + Math.cos(ang) * L, y1 = y0 + Math.sin(ang) * L, mx = (x0 + x1) / 2 - Math.sin(ang) * bend, my = (y0 + y1) / 2 + Math.cos(ang) * bend;
    g.strokeStyle = `rgba(70,50,60,${a})`; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x0, y0 + .7); g.quadraticCurveTo(mx, my + .7, x1, y1 + .7); g.stroke();
    g.strokeStyle = `rgba(255,255,255,${a * 1.8})`; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x0, y0 - .4); g.quadraticCurveTo(mx, my - .4, x1, y1 - .4); g.stroke(); }
  g.restore(); }
// ==== /LOOK ====
