// Portraits: large painterly busts for dialogue, the closet and the vanity.
// Drawn from the same data as the walking figure (look, outfit layers, hair style, makeup), so a
// change of clothes, a new lipstick or wet hair shows here too. Soft coloured outlines, glossy hair,
// luminous eyes, a hazy romantic backdrop. Moods: neutral, smile, sad, flirt, drunk, surprised.
import { shade, mix, rgba, hash, luma, hexToRgb } from '../core/util.js';
import { slots } from './people.js';

const PW = 100, PH = 120; // design units; canvas is scaled from these
const LIPS = { bare: null, nude: '#c9837a', pink_gloss: '#ea7896', cherry: '#d0283f', red: '#b0172c', berry: '#86223f' };

function G(g, c, x0, y0, x1, y1, a = 1.12, b = .82) { const L = g.createLinearGradient(x0, y0, x1, y1); L.addColorStop(0, shade(c, a)); L.addColorStop(1, shade(c, b)); return L; }
function fillOut(g, path, fill, line, lw = .55) { path(); g.fillStyle = fill; g.fill(); if (line) { g.strokeStyle = line; g.lineWidth = lw; g.lineJoin = 'round'; g.lineCap = 'round'; path(); g.stroke(); } }
const outl = c => rgba(shade(c, luma(c) > .7 ? .62 : .5), .85);
function E(g, x, y, rx, ry, rot = 0) { g.beginPath(); g.ellipse(x, y, Math.max(.01, rx), Math.max(.01, ry), rot, 0, Math.PI * 2); }

export function paintPortrait(g, p, mood = 'neutral', opts = {}) {
  const L = p.look || {}, sex = L.sex === 'm' ? 'm' : 'f', S = slots(p.layers), mk = p.makeup || {};
  const skin = L.skin || '#eecfb4', hair = p.wet ? shade(L.hair || '#6a4a30', .7) : (L.hair || '#6a4a30');
  const style = p.hairStyle || L.hairStyle || (sex === 'm' ? 'short_neat' : 'long_waves');
  const cx = 50, cy = 46, fw = sex === 'm' ? 14.6 : 12.9, fh = sex === 'm' ? 19.2 : 18.6; // face half-width / half-height

  backdrop(g, p, opts);
  // frame the sitter close, like a magazine portrait: the face fills the upper half
  g.save(); g.translate(50, 30); g.scale(1.32, 1.32); g.translate(-50, -30);
  // in a portrait, sunglasses are pushed up into the hair so you can see their eyes
  S.acc = S.acc.map(a => (a.k === 'face' && a.type !== 'reading_glasses' ? { k: 'head', type: 'sunglasses_up', c: a.c } : a));
  if (L.glow) glowHalo(g, cx, cy);
  hairBack(g, style, hair, cx, cy, fw, fh, sex);
  // neck and shoulders
  const shW = sex === 'm' ? 40 : 31, neckW = sex === 'm' ? 7.4 : 4.9, shY = sex === 'm' ? 80 : 79;
  const body = () => { g.beginPath(); g.moveTo(cx - neckW, cy + fh * .55); g.lineTo(cx - neckW - .6, shY - 8); g.bezierCurveTo(cx - neckW - 7, shY - 5, cx - shW + 9, shY - 3, cx - shW, shY + 9); g.lineTo(cx - shW - 4, PH + 2); g.lineTo(cx + shW + 4, PH + 2); g.lineTo(cx + shW, shY + 9); g.bezierCurveTo(cx + shW - 9, shY - 3, cx + neckW + 7, shY - 5, cx + neckW + .6, shY - 8); g.lineTo(cx + neckW, cy + fh * .55); g.closePath(); };
  fillOut(g, body, G(g, skin, cx - shW, shY - 20, cx + shW, PH, 1.08, .84), outl(skin), .5);
  // shadow under the jaw, collarbones
  g.fillStyle = rgba(shade(skin, .7), .38); E(g, cx, cy + fh * .98, neckW * 1.05, 3.2); g.fill();
  g.strokeStyle = rgba(shade(skin, .72), .45); g.lineWidth = .5; [-1, 1].forEach(d => { g.beginPath(); g.moveTo(cx + d * 3, shY - 2.5); g.quadraticCurveTo(cx + d * 11, shY - 4.4, cx + d * 18, shY - 3); g.stroke(); });
  clothes(g, S, sex, skin, cx, shY, shW, neckW, cy, fh);
  neckJewels(g, S.acc, cx, shY, cy, fh, neckW);
  if (sex === 'f') hairLocks(g, style, hair, cx, cy, fw, fh);
  // the face
  face(g, L, sex, skin, mk, cx, cy, fw, fh, mood, p);
  hairFront(g, style, hair, cx, cy, fw, fh, sex, L);
  headAcc(g, S.acc, cx, cy, fw, fh, style);
  earrings(g, S.acc, cx, cy, fw, fh, style);
  g.restore();
  if (L.glow) sparkle(g, cx, cy + 5, fw * 1.3, fh * 1.3);
  if (mood === 'drunk') { g.fillStyle = 'rgba(255,170,170,.08)'; g.fillRect(0, 0, PW, PH); }
  finish(g);
}

export function backdrop(g, p, opts) {
  const base = opts.bg || p.bg || '#f3dfe0', c2 = mix(base, '#f9e8c8', .5);
  const B = g.createLinearGradient(0, 0, PW, PH); B.addColorStop(0, shade(base, 1.06)); B.addColorStop(.55, c2); B.addColorStop(1, shade(base, .88)); g.fillStyle = B; g.fillRect(0, 0, PW, PH);
  // hazy bokeh: soft circles of light like a summer evening behind the sitter
  const seed = (p.look?.hair || '#000').length + (p.id || '').length;
  for (let i = 0; i < 16; i++) { const x = hash(i, seed, 1) * PW, y = hash(i, seed, 2) * PH * .8, r = 3 + hash(i, seed, 3) * 9, R = g.createRadialGradient(x, y, 0, x, y, r); const c = ['255,250,235', '255,215,225', '255,236,190', '220,236,255'][i % 4]; R.addColorStop(0, `rgba(${c},.55)`); R.addColorStop(1, `rgba(${c},0)`); g.fillStyle = R; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  const V = g.createRadialGradient(50, 46, 10, 50, 50, 78); V.addColorStop(0, 'rgba(255,248,236,.45)'); V.addColorStop(1, 'rgba(255,248,236,0)'); g.fillStyle = V; g.fillRect(0, 0, PW, PH);
}
export function glowHalo(g, cx, cy) { const R = g.createRadialGradient(cx, cy - 4, 6, cx, cy, 52); R.addColorStop(0, 'rgba(255,236,170,.55)'); R.addColorStop(.5, 'rgba(255,226,170,.22)'); R.addColorStop(1, 'rgba(255,226,170,0)'); g.fillStyle = R; g.fillRect(0, 0, PW, PH); }
export function sparkle(g, cx, cy, fw, fh) { for (let i = 0; i < 9; i++) { const a = hash(i, 4, 4) * 7, d = fw * 1.4 + hash(i, 5, 4) * 16, x = cx + Math.cos(a) * d, y = cy - 6 + Math.sin(a) * d * .9, s = .6 + hash(i, 6, 4) * 1.1; g.fillStyle = 'rgba(255,248,220,.9)'; g.beginPath(); g.moveTo(x, y - s * 2); g.lineTo(x + s * .4, y - s * .4); g.lineTo(x + s * 2, y); g.lineTo(x + s * .4, y + s * .4); g.lineTo(x, y + s * 2); g.lineTo(x - s * .4, y + s * .4); g.lineTo(x - s * 2, y); g.lineTo(x - s * .4, y - s * .4); g.fill(); } }
export function finish(g) { for (let i = 0; i < 900; i++) { const x = hash(i, 1, 77) * PW, y = hash(i, 2, 77) * PH; g.fillStyle = i % 2 ? 'rgba(255,255,255,.05)' : 'rgba(60,30,40,.04)'; g.fillRect(x, y, .45, .45); } const V = g.createRadialGradient(50, 55, 40, 50, 60, 85); V.addColorStop(0, 'rgba(80,40,60,0)'); V.addColorStop(1, 'rgba(80,40,60,.22)'); g.fillStyle = V; g.fillRect(0, 0, PW, PH); }

// ---- face ----
function face(g, L, sex, skin, mk, cx, cy, fw, fh, mood, p) {
  const jaw = sex === 'm' ? .74 : .56;
  const path = () => { g.beginPath(); g.moveTo(cx, cy - fh); g.bezierCurveTo(cx + fw * 1.02, cy - fh, cx + fw * 1.06, cy - fh * .1, cx + fw * .98, cy + fh * .18); g.bezierCurveTo(cx + fw * .92, cy + fh * .55, cx + fw * jaw, cy + fh * .8, cx + fw * .2, cy + fh * .98); g.quadraticCurveTo(cx, cy + fh * 1.05, cx - fw * .2, cy + fh * .98); g.bezierCurveTo(cx - fw * jaw, cy + fh * .8, cx - fw * .92, cy + fh * .55, cx - fw * .98, cy + fh * .18); g.bezierCurveTo(cx - fw * 1.06, cy - fh * .1, cx - fw * 1.02, cy - fh, cx, cy - fh); g.closePath(); };
  // ears first
  [-1, 1].forEach(d => fillOut(g, () => { E(g, cx + d * fw * .98, cy + fh * .12, 2.4, 4.2, d * .15); }, shade(skin, .96), outl(skin), .45));
  const R = g.createRadialGradient(cx - fw * .3, cy - fh * .3, 2, cx, cy, fw * 1.6); R.addColorStop(0, shade(skin, 1.08)); R.addColorStop(.7, skin); R.addColorStop(1, shade(skin, .86));
  fillOut(g, path, R, outl(skin), .55);
  g.save(); path(); g.clip();
  // soft modelling: temple and cheek shadow on the far side, light down the nose
  g.fillStyle = rgba(shade(skin, .78), .22); E(g, cx + fw * .85, cy + fh * .2, fw * .4, fh * .8); g.fill();
  g.fillStyle = 'rgba(255,250,240,.16)'; E(g, cx - fw * .35, cy - fh * .45, fw * .5, fh * .3); g.fill();
  // blush
  const flush = mood === 'drunk' ? .5 : mood === 'flirt' ? .34 : mk.blush ? .28 : sex === 'f' ? .14 : .06;
  [-1, 1].forEach(d => { const x = cx + d * fw * .55, y = cy + fh * .3, Rb = g.createRadialGradient(x, y, 0, x, y, 6.5); Rb.addColorStop(0, `rgba(236,108,120,${flush})`); Rb.addColorStop(1, 'rgba(236,108,120,0)'); g.fillStyle = Rb; g.fillRect(x - 7, y - 7, 14, 14); });
  if (L.freckles) { g.fillStyle = rgba(shade(skin, .6), .5); for (let i = 0; i < 26; i++) { const x = cx + (hash(i, 1, 3) - .5) * fw * 1.3, y = cy + fh * .1 + hash(i, 2, 3) * fh * .3; if (Math.abs(x - cx) < 1.2 && y < cy + fh * .3) continue; E(g, x, y, .35, .3); g.fill(); } }
  if ((L.marks || []).includes('stubble')) { g.fillStyle = rgba(shade(L.hair || '#3a2a20', .85), .18); g.beginPath(); g.moveTo(cx - fw * .95, cy + fh * .3); g.bezierCurveTo(cx - fw * .7, cy + fh * 1.1, cx + fw * .7, cy + fh * 1.1, cx + fw * .95, cy + fh * .3); g.lineTo(cx + fw * .5, cy + fh * .42); g.quadraticCurveTo(cx, cy + fh * .62, cx - fw * .5, cy + fh * .42); g.fill(); }
  g.restore();

  // ---- eyes ----
  const eyeY = cy + fh * .02, ex = fw * .45, ew = sex === 'm' ? 3.0 : 3.45, eh = sex === 'm' ? 1.85 : 2.45;
  const lid = mood === 'drunk' ? .45 : mood === 'flirt' ? .3 : mood === 'sad' ? .2 : mood === 'surprised' ? -.15 : 0;
  const iris = L.eyes || '#5a4a3a';
  [-1, 1].forEach(d => {
    const x = cx + d * ex, tilt = sex === 'f' ? d * -.06 : 0;
    // socket shadow / eyeshadow
    const shadowC = mk.eyes === 'smoky' ? 'rgba(80,50,70,.42)' : mk.eyes === 'winged' ? 'rgba(150,100,110,.18)' : 'rgba(150,100,100,.13)';
    g.fillStyle = shadowC; E(g, x, eyeY - eh * .55, ew * 1.08, eh * 1.15, tilt); g.fill();
    // almond: white
    const almond = () => { g.beginPath(); g.moveTo(x - ew * d * -1 * 0 - ew, eyeY + .2); g.bezierCurveTo(x - ew * .55, eyeY - eh * (1.05 - lid), x + ew * .55, eyeY - eh * (1.05 - lid), x + ew, eyeY - (d * .35)); g.bezierCurveTo(x + ew * .5, eyeY + eh * .78, x - ew * .5, eyeY + eh * .78, x - ew, eyeY + .2); g.closePath(); };
    almond(); g.fillStyle = '#fbf6f1'; g.fill();
    g.save(); almond(); g.clip();
    // iris with a gradient ring, pupil, highlights
    const ir = eh * 1.05, iy = eyeY + .15 + (mood === 'sad' ? .4 : 0), ix = x + d * -.2;
    const RI = g.createRadialGradient(ix, iy - ir * .3, .3, ix, iy, ir); RI.addColorStop(0, shade(iris, 1.45)); RI.addColorStop(.55, iris); RI.addColorStop(1, shade(iris, .55)); g.fillStyle = RI; E(g, ix, iy, ir, ir); g.fill();
    g.strokeStyle = shade(iris, .45); g.lineWidth = .35; E(g, ix, iy, ir, ir); g.stroke();
    g.fillStyle = '#16100f'; E(g, ix, iy, ir * .42, ir * .44); g.fill();
    g.fillStyle = 'rgba(30,20,20,.25)'; g.fillRect(x - ew, eyeY - eh * 1.1, ew * 2, eh * .55); // upper lid shadow on the eyeball
    g.restore();
    g.fillStyle = 'rgba(255,255,255,.96)'; E(g, ix - ir * .35, iy - ir * .38, ir * .3, ir * .26); g.fill(); E(g, ix + ir * .36, iy + ir * .3, ir * .13, ir * .12); g.fill();
    // upper lash line (thicker for women, flicked when winged)
    const lashC = sex === 'm' ? shade(L.brows || L.hair || '#3a2a20', .55) : '#1c1214', lw = sex === 'm' ? .55 : mk.eyes === 'bare' ? .7 : mk.eyes === 'heavy_lash' || mk.eyes === 'winged' ? 1.25 : 1;
    g.strokeStyle = lashC; g.lineWidth = lw; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - ew * 1.02, eyeY + .3); g.bezierCurveTo(x - ew * .55, eyeY - eh * (1.08 - lid), x + ew * .55, eyeY - eh * (1.08 - lid), x + ew * 1.04, eyeY - d * .35);
    if (sex === 'f' && (mk.eyes === 'winged' || mk.eyes === 'heavy_lash')) g.lineTo(x + d * ew * 1.5 - (d < 0 ? 0 : 0), eyeY - eh * .95 + (d < 0 ? 0 : 0));
    g.stroke();
    if (sex === 'f' && mk.eyes !== 'bare') { g.lineWidth = .32; g.strokeStyle = 'rgba(28,18,20,.85)'; const n = mk.eyes === 'heavy_lash' ? 4 : 3; for (let k = 0; k < n; k++) { const t = .62 + k * .13, lx = x + d * ew * t, ly = eyeY - eh * (1 - lid) * (1.05 - (t - .5) * 1.1); g.beginPath(); g.moveTo(lx, ly); g.quadraticCurveTo(lx + d * .5, ly - .7, lx + d * 1.0, ly - .75); g.stroke(); } }
    // lower lash, crease
    g.strokeStyle = rgba(shade(skin, .55), .5); g.lineWidth = .35; g.beginPath(); g.moveTo(x - ew * .8, eyeY + eh * .55); g.quadraticCurveTo(x, eyeY + eh * .95, x + ew * .85, eyeY + eh * .35); g.stroke();
    g.strokeStyle = rgba(shade(skin, .62), .55); g.lineWidth = .4; g.beginPath(); g.moveTo(x - ew * .75, eyeY - eh * 1.25); g.quadraticCurveTo(x, eyeY - eh * 1.75, x + ew * .85, eyeY - eh * 1.25); g.stroke();
    // brows
    const bc = L.brows || shade(L.hair || '#4a3020', .82), by = eyeY - eh * 2.0 - (mood === 'surprised' ? 1.2 : 0), sadT = mood === 'sad' ? 1 : 0;
    g.strokeStyle = rgba(bc, sex === 'm' ? .9 : .75); g.lineWidth = sex === 'm' ? 1.15 : .7; g.lineCap = 'round';
    g.beginPath(); const inner = x - d * ew * .92, outer = x + d * ew * 1.3;
    g.moveTo(inner, by + (sadT ? -.6 : .6)); g.quadraticCurveTo(x + d * ew * .3, by - (sex === 'm' ? 1 : 1.6) + sadT * .6, outer, by + (sex === 'm' ? .3 : .9) + sadT * .9); g.stroke();
  });
  // ---- nose ----
  g.strokeStyle = rgba(shade(skin, .66), .55); g.lineWidth = .55; g.beginPath(); g.moveTo(cx + 1.2, eyeY + 2); g.quadraticCurveTo(cx + 2.3, cy + fh * .34, cx + .9, cy + fh * .44); g.stroke();
  g.fillStyle = rgba(shade(skin, .6), .5); E(g, cx - 1.3, cy + fh * .45, .7, .4); g.fill(); E(g, cx + 1.5, cy + fh * .45, .7, .4); g.fill();
  g.fillStyle = 'rgba(255,250,242,.4)'; E(g, cx - .3, cy + fh * .3, .55, 2.2); g.fill();
  // ---- mouth ----
  const lipC = LIPS[mk.lips] || (sex === 'f' ? '#d0877e' : null), natural = mix(skin, '#c2686a', .5), lc = lipC || natural;
  const my = cy + fh * .66, mw = sex === 'm' ? 4.6 : 4.4, up = mood === 'smile' || mood === 'drunk' ? 1.1 : mood === 'flirt' ? .7 : mood === 'sad' ? -.8 : 0, open = mood === 'smile' ? .8 : mood === 'surprised' ? 1.6 : 0;
  const upper = () => { g.beginPath(); g.moveTo(cx - mw, my - up * .4); g.quadraticCurveTo(cx - mw * .45, my - 1.9, cx - mw * .14, my - 1.6); g.quadraticCurveTo(cx, my - 1.1, cx + mw * .14, my - 1.6); g.quadraticCurveTo(cx + mw * .45, my - 1.9, cx + mw + (mood === 'flirt' ? .3 : 0), my - up * .4 - (mood === 'flirt' ? .5 : 0)); g.quadraticCurveTo(cx, my + .2 + open * .2, cx - mw, my - up * .4); g.closePath(); };
  const lower = () => { g.beginPath(); g.moveTo(cx - mw * .92, my - up * .4 + .1); g.quadraticCurveTo(cx, my + open + .2, cx + mw * .92, my - up * .4 + .1); g.quadraticCurveTo(cx + mw * .6, my + 2.6 + open, cx, my + 2.8 + open); g.quadraticCurveTo(cx - mw * .6, my + 2.6 + open, cx - mw * .92, my - up * .4 + .1); g.closePath(); };
  if (open) { g.fillStyle = '#5a2a30'; E(g, cx, my + open * .5, mw * .7, open * .7); g.fill(); g.fillStyle = '#f6f0ea'; g.fillRect(cx - mw * .55, my - .2, mw * 1.1, Math.min(.9, open * .6)); }
  fillOut(g, upper, G(g, lc, cx, my - 2, cx, my, .92, .78), rgba(shade(lc, .62), .7), .35);
  fillOut(g, lower, G(g, lc, cx, my, cx, my + 3, 1.08, .86), rgba(shade(lc, .62), .6), .35);
  g.fillStyle = `rgba(255,255,255,${lipC && mk.lips !== 'nude' ? .55 : .25})`; E(g, cx - .6, my + 1.3 + open, 1.3, .45, -.1); g.fill();
  g.strokeStyle = rgba(shade(lc, .45), .7); g.lineWidth = .4; g.beginPath(); g.moveTo(cx - mw, my - up * .4); g.quadraticCurveTo(cx, my + .3 + open * .3, cx + mw, my - up * .4); g.stroke();
}

// ---- hair ----
const LONG = { long_waves: 1, long_straight: 1, teased_waves: 1, blowout: .7, slicked_wet: .55, braid: 0, ponytail: 0 };
function hairPaint(g, path, c, box, shine = true) {
  const Lg = g.createLinearGradient(box[0], box[1], box[2], box[3]); Lg.addColorStop(0, shade(c, 1.2)); Lg.addColorStop(.5, c); Lg.addColorStop(1, shade(c, .72));
  fillOut(g, path, Lg, rgba(shade(c, .5), .9), .6);
  g.save(); path(); g.clip();
  // strands: light and dark lines following the fall of the hair
  for (let i = 0; i < 46; i++) { const x0 = box[0] + hash(i, 1, 9) * (box[2] - box[0]), len = (box[3] - box[1]) * (.4 + hash(i, 2, 9) * .6), y0 = box[1] + hash(i, 3, 9) * (box[3] - box[1]) * .5, bend = (hash(i, 4, 9) - .5) * 6;
    g.strokeStyle = i % 3 === 0 ? rgba(shade(c, 1.35), .2) : rgba(shade(c, .7), .16); g.lineWidth = .25 + hash(i, 5, 9) * .3; g.beginPath(); g.moveTo(x0, y0); g.bezierCurveTo(x0 + bend, y0 + len * .3, x0 - bend, y0 + len * .7, x0 + bend * .5, y0 + len); g.stroke(); }
  g.restore();
}
function shineBand(g, cx, y, w, c) { g.save(); g.strokeStyle = rgba(shade(c, 1.8), .38); g.lineWidth = 2; g.lineCap = 'round'; g.beginPath(); g.ellipse(cx, y + 6, w, 7, 0, Math.PI * 1.2, Math.PI * 1.55); g.stroke(); g.strokeStyle = rgba(shade(c, 2.2), .45); g.lineWidth = 1.1; g.beginPath(); g.ellipse(cx, y + 6, w * .92, 6.4, 0, Math.PI * 1.22, Math.PI * 1.45); g.stroke(); g.restore(); }

function wavyEdge(g, x0, y0, x1, y1, amp, n, dir) { for (let i = 1; i <= n; i++) { const t = i / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t, mx = x0 + (x1 - x0) * (t - .5 / n), my = y0 + (y1 - y0) * (t - .5 / n); g.quadraticCurveTo(mx + dir * amp * (i % 2 ? 1 : -.4), my, x, y); } }

function hairBack(g, style, c, cx, cy, fw, fh, sex) {
  if (sex === 'm') return;
  const top = cy - fh - 4;
  if (style === 'long_waves' || style === 'teased_waves' || style === 'long_straight' || style === 'blowout' || style === 'slicked_wet') {
    const vol = style === 'teased_waves' ? 1.55 : style === 'blowout' ? 1.42 : style === 'long_waves' ? 1.46 : style === 'slicked_wet' ? 1.12 : 1.22, bottom = style === 'blowout' ? cy + fh * 2 : style === 'slicked_wet' ? cy + fh * 2.05 : cy + fh * 3.4, wave = style !== 'long_straight' && style !== 'slicked_wet';
    const path = () => { g.beginPath(); g.moveTo(cx, top - (style === 'teased_waves' ? 7 : 2)); g.bezierCurveTo(cx - fw * vol * 1.15, top, cx - fw * vol * 1.12, cy, cx - fw * vol, cy + fh * .9); if (wave) wavyEdge(g, cx - fw * vol, cy + fh * .9, cx - fw * vol * 1.08, bottom - 4, 2.2, 5, -1); else g.lineTo(cx - fw * vol * 1.04, bottom - 2); g.quadraticCurveTo(cx - fw * .6, bottom + 2, cx, bottom - 3); g.quadraticCurveTo(cx + fw * .6, bottom + 2, cx + fw * vol * 1.08, bottom - 4); if (wave) wavyEdge(g, cx + fw * vol * 1.08, bottom - 4, cx + fw * vol, cy + fh * .9, 2.2, 5, 1); else g.lineTo(cx + fw * vol, cy + fh * .9); g.bezierCurveTo(cx + fw * vol * 1.12, cy, cx + fw * vol * 1.15, top, cx, top - (style === 'teased_waves' ? 7 : 2)); g.closePath(); };
    hairPaint(g, path, shade(c, .9), [cx - fw * vol, top, cx + fw * vol, bottom]);
  } else if (style === 'bob') hairPaint(g, () => { g.beginPath(); g.ellipse(cx, cy + 1, fw * 1.32, fh * 1.18, 0, 0, 7); }, shade(c, .9), [cx - fw, top, cx + fw, cy + fh]);
  else if (style === 'ponytail' || style === 'braid') { // falls over one shoulder in front later; behind: just the head mass
    hairPaint(g, () => { g.beginPath(); g.ellipse(cx, cy - 2, fw * 1.15, fh * 1.12, 0, 0, 7); }, shade(c, .9), [cx - fw, top, cx + fw, cy + fh]);
  } else if (style === 'low_bun') { hairPaint(g, () => { g.beginPath(); g.ellipse(cx, cy + fh * .92, fw * .8, 5, 0, 0, 7); }, shade(c, .85), [cx - fw, cy + fh * .7, cx + fw, cy + fh * 1.2]); }
  else if (style === 'messy_bun') hairPaint(g, () => { g.beginPath(); g.ellipse(cx, cy - 1, fw * 1.12, fh * 1.08, 0, 0, 7); }, shade(c, .88), [cx - fw, cy - fh, cx + fw, cy + fh]);
}

// Long hair in front: two glossy locks that fall from the temples over the shoulders (Haley-style).
function hairLocks(g, style, c, cx, cy, fw, fh) {
  const spec = { long_waves: [1.3, 2.8, 1], teased_waves: [1.55, 2.6, 1.3], long_straight: [1.12, 2.9, 0], blowout: [1.32, 1.5, .8], slicked_wet: [1.0, 1.9, 0], bob: [1.18, .78, .3] }[style];
  if (!spec) return;
  const [vol, len, wav] = spec, by = cy + fh * (1 + len);
  [-1, 1].forEach(d => {
    const path = () => { g.beginPath();
      g.moveTo(cx + d * fw * .74, cy - fh * .62);
      g.bezierCurveTo(cx + d * fw * vol * 1.12, cy - fh * .45, cx + d * fw * vol * 1.06, cy + fh * .45, cx + d * fw * vol * 1.04, cy + fh * .95);
      if (wav) wavyEdge(g, cx + d * fw * vol * 1.04, cy + fh * .95, cx + d * fw * (vol + .12), by - 2, 2.2 * wav, Math.max(2, Math.round(len * 2.2)), d);
      else g.lineTo(cx + d * fw * (vol + .06), by - 1);
      // curled ends
      g.quadraticCurveTo(cx + d * fw * (vol - .1), by + 2.5, cx + d * fw * (vol - .5), by);
      if (wav) wavyEdge(g, cx + d * fw * (vol - .5), by, cx + d * fw * .9, cy + fh * 1.05, 1.6 * wav, Math.max(2, Math.round(len * 1.8)), -d);
      else g.lineTo(cx + d * fw * .9, cy + fh * 1.05);
      g.bezierCurveTo(cx + d * fw * .96, cy + fh * .5, cx + d * fw * 1.0, cy - fh * .05, cx + d * fw * .82, cy - fh * .3);
      g.closePath(); };
    hairPaint(g, path, c, [cx + d * fw * .8, cy - fh * .6, cx + d * fw * vol * 1.1, by]);
    // a ribbon of light down the lock
    g.save(); path(); g.clip(); g.strokeStyle = rgba(shade(c, 1.5), .2); g.lineWidth = 2.4; g.beginPath(); g.moveTo(cx + d * fw * 1.02, cy - fh * .3); g.bezierCurveTo(cx + d * fw * 1.25, cy + fh * .4, cx + d * fw * 1.0, cy + fh * 1.2, cx + d * fw * 1.2, by - 4); g.stroke(); g.restore();
  });
}

function hairFront(g, style, c, cx, cy, fw, fh, sex, L) {
  const top = cy - fh - 4.5;
  if (sex === 'm') {
    const vol = { short_neat: 3.2, short_messy: 5.2, curls: 7, slick_back: 3.4, tousled: 6.4, sun_streaked: 4.6, silver_temples: 3, cropped: 1.8 }[style] ?? 3.5;
    const messy = ['tousled', 'short_messy', 'curls', 'sun_streaked'].includes(style);
    // the mass: from the ears up over the crown
    const cap = () => { g.beginPath(); g.moveTo(cx - fw * 1.04, cy + fh * .18); g.bezierCurveTo(cx - fw * 1.24, top - vol * .4, cx - fw * .35, top - vol * 1.05, cx + fw * .25, top - vol * .95); g.bezierCurveTo(cx + fw * .95, top - vol * .8, cx + fw * 1.26, top + 3, cx + fw * 1.04, cy + fh * .18);
      g.lineTo(cx + fw * .94, cy - fh * .2); // sideburn to temple
      if (style === 'slick_back') g.bezierCurveTo(cx + fw * .7, cy - fh * .95, cx - fw * .5, cy - fh * 1.0, cx - fw * .92, cy - fh * .35);
      else if (messy) { const pts = [[.72, -.5], [.52, -.72], [.32, -.5], [.1, -.78], [-.12, -.55], [-.34, -.8], [-.55, -.55], [-.78, -.7], [-.9, -.3]]; pts.forEach(([x, y], i) => g.quadraticCurveTo(cx + fw * (x + .1), cy + fh * (y - (i % 2 ? .18 : .05)), cx + fw * x, cy + fh * y)); }
      else { g.bezierCurveTo(cx + fw * .7, cy - fh * .72, cx + fw * .2, cy - fh * .86, cx - fw * .25, cy - fh * .74); g.quadraticCurveTo(cx - fw * .5, cy - fh * .55, cx - fw * .55, cy - fh * .66); g.quadraticCurveTo(cx - fw * .8, cy - fh * .55, cx - fw * .92, cy - fh * .3); }
      g.lineTo(cx - fw * .94, cy + fh * .1); g.closePath(); };
    hairPaint(g, cap, c, [cx - fw, top - vol, cx + fw, cy]);
    shineBand(g, cx - 3, top - vol * .55, fw * .78, c);
    // individual locks for texture
    g.save(); cap(); g.clip(); g.strokeStyle = rgba(shade(c, .55), .45); g.lineWidth = .55;
    for (let i = 0; i < 9; i++) { const x = cx - fw * .9 + i * fw * .22; g.beginPath(); g.moveTo(x + 3, top - vol * .7); g.quadraticCurveTo(x - 1, top + 2, x - 2, cy - fh * .5); g.stroke(); }
    g.restore();
    if (style === 'curls') for (let i = 0; i < 22; i++) { const x = cx - fw + hash(i, 1, 2) * fw * 2, y = top - vol + hash(i, 2, 2) * (vol + 7); g.strokeStyle = rgba(shade(c, 1.45), .55); g.lineWidth = .6; g.beginPath(); g.arc(x, y, 1.5, 0, 5); g.stroke(); }
    if (style === 'sun_streaked') { g.strokeStyle = 'rgba(255,232,170,.5)'; g.lineWidth = .9; for (let i = 0; i < 7; i++) { g.beginPath(); g.moveTo(cx - fw * .8 + i * fw * .28, top - vol * .6); g.quadraticCurveTo(cx - fw * .6 + i * fw * .28, top + 3, cx - fw * .7 + i * fw * .3, cy - fh * .5); g.stroke(); } }
    if (style === 'silver_temples') [-1, 1].forEach(d => { g.fillStyle = 'rgba(218,218,224,.85)'; g.beginPath(); g.ellipse(cx + d * fw * .97, cy - fh * .12, 1.7, 5, 0, 0, 7); g.fill(); });
    return;
  }
  // women: the crown, a parting and a soft swoop of fringe; updos sit on top
  const up = ['high_bun', 'low_bun', 'messy_bun', 'ponytail', 'braid', 'slicked_wet'].includes(style);
  const part = style === 'long_straight' || up ? 0 : -fw * .3, crown = style === 'teased_waves' ? 10 : style === 'blowout' ? 6 : up ? 1.5 : 3.5;
  const cap = () => { g.beginPath();
    g.moveTo(cx - fw * .98, cy - fh * .05);
    g.bezierCurveTo(cx - fw * 1.24, top - crown * .6, cx - fw * .5, top - crown, cx + part, top - crown + .5);
    g.bezierCurveTo(cx + fw * .6, top - crown, cx + fw * 1.24, top - crown * .6, cx + fw * .98, cy - fh * .05);
    if (up) { g.bezierCurveTo(cx + fw * .9, cy - fh * .75, cx + fw * .3, cy - fh * .98, cx, cy - fh * .98); g.bezierCurveTo(cx - fw * .3, cy - fh * .98, cx - fw * .9, cy - fh * .75, cx - fw * .98, cy - fh * .05); }
    else if (style === 'bob' || style === 'pixie') { g.bezierCurveTo(cx + fw * .9, cy - fh * .55, cx + fw * .55, cy - fh * .62, cx + fw * .1, cy - fh * .56); g.quadraticCurveTo(cx - fw * .45, cy - fh * .52, cx - fw * .8, cy - fh * .4); g.lineTo(cx - fw * .98, cy - fh * .05); }
    else { // swoop from the parting across the forehead
      g.bezierCurveTo(cx + fw * .92, cy - fh * .5, cx + fw * .62, cy - fh * .8, cx + part + fw * .25, cy - fh * .86);
      g.bezierCurveTo(cx + part - fw * .1, cy - fh * .9, cx - fw * .45, cy - fh * .55, cx - fw * .7, cy - fh * .5);
      g.quadraticCurveTo(cx - fw * .92, cy - fh * .35, cx - fw * .98, cy - fh * .05); }
    g.closePath(); };
  hairPaint(g, cap, c, [cx - fw * 1.2, top - crown, cx + fw * 1.2, cy]);
  if (part) { g.strokeStyle = rgba(shade(c, .5), .6); g.lineWidth = .55; g.beginPath(); g.moveTo(cx + part, top - crown + 1); g.quadraticCurveTo(cx + part - 1, top + 2, cx + part - 3, top + 7); g.stroke(); }
  if (up) { g.strokeStyle = rgba(shade(c, .6), .4); g.lineWidth = .4; for (let i = -4; i <= 4; i++) { g.beginPath(); g.moveTo(cx + i * fw * .2, cy - fh * .9); g.quadraticCurveTo(cx + i * fw * .24, top - 1, cx + i * fw * .1, top - crown); g.stroke(); } }
  shineBand(g, cx + part * .4, top - crown * .55, fw * .98, c);
  if (style === 'high_bun') { hairPaint(g, () => { g.beginPath(); g.ellipse(cx, top - 5.5, 8, 6, 0, 0, 7); }, c, [cx - 8, top - 11, cx + 8, top]); g.strokeStyle = rgba(shade(c, .5), .6); g.lineWidth = .5; g.beginPath(); g.arc(cx, top - 5.5, 4.4, .3, 4.2); g.stroke(); }
  if (style === 'messy_bun') { hairPaint(g, () => { g.beginPath(); g.ellipse(cx + 3, top - 3, 9, 6.6, .3, 0, 7); }, c, [cx - 6, top - 10, cx + 12, top + 3]); g.strokeStyle = rgba(c, .95); g.lineWidth = .7; [-1, 1].forEach(d => { g.beginPath(); g.moveTo(cx + d * fw * .82, cy - fh * .5); g.bezierCurveTo(cx + d * fw * 1.1, cy, cx + d * fw * .9, cy + fh * .35, cx + d * fw * 1.08, cy + fh * .7); g.stroke(); }); }
  if (style === 'ponytail') hairPaint(g, () => { g.beginPath(); g.moveTo(cx + fw * .9, cy + fh * .25); g.bezierCurveTo(cx + fw * 1.7, cy + fh, cx + fw * 1.45, cy + fh * 2.4, cx + fw * 1.1, cy + fh * 3.2); g.bezierCurveTo(cx + fw * 1.9, cy + fh * 2.2, cx + fw * 2.05, cy + fh * .8, cx + fw * 1.1, cy - fh * .1); g.closePath(); }, c, [cx + fw, cy, cx + fw * 2, cy + fh * 3]);
  if (style === 'braid') for (let i = 0; i < 10; i++) { const y = cy + fh * .45 + i * 4.2, x = cx + fw * 1.08 + Math.sin(i * .7) * .8; hairPaint(g, () => { g.beginPath(); g.ellipse(x + (i % 2 ? 1 : -1), y, 3.6, 2.7, (i % 2 ? .5 : -.5), 0, 7); }, c, [x - 3, y - 3, x + 3, y + 3], false); }
  if (style === 'teased_waves') { g.strokeStyle = rgba(shade(c, 1.5), .4); g.lineWidth = .8; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(cx - fw * .6 + i * fw * .3, top - crown + 5, 4.4, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); } }
}

function clothes(g, S, sex, skin, cx, shY, shW, neckW, cy, fh) {
  const D = S.dress, T = S.top, W = S.swimsuit, O = S.outer;
  const src = D || W || T; if (!src && !O) return;
  if (src) {
    const c = src.c || '#f2ece2';
    let nl = 'crew';
    if (D) nl = { slip: 'v_straps', shift: 'boat', sundress: 'sweetheart', gown: 'v_straps', wrap: 'v', kaftan: 'deep_v', shirtdress: 'collar', tutu: 'scoop' }[D.cut] || 'scoop';
    else if (W) nl = W.racing ? 'racer' : 'scoop';
    else nl = { tee: 'crew', band_tee: 'crew', tank: 'scoop', camisole: 'v_straps', shirt: 'collar', blouse: 'v', sweater: 'crew', turtleneck: 'high', leotard: 'scoop', bikini: 'bikini', polo: 'collar', crop: 'scoop' }[T.type] || 'crew';
    const strap = ['v_straps', 'sweetheart', 'racer', 'bikini'].includes(nl), y0 = { crew: shY - 7, high: cy + fh * .9, collar: shY - 7.5, boat: shY - 3.5, scoop: shY + 3, v: shY - 4, deep_v: shY - 4, v_straps: shY + 7, sweetheart: shY + 9, racer: shY + 4, bikini: shY + 10 }[nl];
    if (nl === 'bikini') { [-1, 1].forEach(d => fillOut(g, () => { g.beginPath(); g.moveTo(cx + d * 1, PH + 1); g.lineTo(cx + d * 1.2, shY + 14); g.quadraticCurveTo(cx + d * 8, shY + 8, cx + d * 15, shY + 15); g.lineTo(cx + d * 16, PH + 1); g.closePath(); }, G(g, c, cx - 20, shY, cx + 20, PH), outl(c))); g.strokeStyle = shade(c, .85); g.lineWidth = .8; [-1, 1].forEach(d => { g.beginPath(); g.moveTo(cx + d * 8, shY + 9); g.lineTo(cx + d * 10, shY - 6); g.stroke(); }); return; }
    const garment = () => { g.beginPath();
      if (strap) g.moveTo(cx - shW * .5, y0 + 2); else { g.moveTo(cx - shW - 4, PH + 2); g.lineTo(cx - shW, shY + 6); g.bezierCurveTo(cx - shW + 6, shY - 4, cx - neckW - 6, shY - 6, cx - neckW - 2, y0); }
      if (nl === 'v' || nl === 'deep_v' || nl === 'collar') { g.lineTo(cx, shY + (nl === 'deep_v' ? 14 : nl === 'collar' ? (T?.open ? 16 : 7) : 8)); g.lineTo(cx + neckW + 2, y0); }
      else if (nl === 'v_straps') { g.quadraticCurveTo(cx - 6, y0 - 1, cx, y0 + 5); g.quadraticCurveTo(cx + 6, y0 - 1, cx + shW * .5, y0 + 2); }
      else if (nl === 'sweetheart') { g.quadraticCurveTo(cx - 9, y0 - 6, cx, y0 + 1); g.quadraticCurveTo(cx + 9, y0 - 6, cx + shW * .5, y0 + 2); }
      else if (nl === 'scoop' || nl === 'racer') g.quadraticCurveTo(cx, y0 + 8, cx + neckW + 2, y0);
      else if (nl === 'boat') g.quadraticCurveTo(cx, y0 + 3, cx + neckW + 14, y0 - .5);
      else if (nl === 'high') { g.lineTo(cx - neckW, y0); g.lineTo(cx + neckW, y0); }
      else g.quadraticCurveTo(cx, y0 + 4, cx + neckW + 2, y0);
      if (strap) g.lineTo(cx + shW * .58, PH + 2); else { g.bezierCurveTo(cx + neckW + 6, shY - 6, cx + shW - 6, shY - 4, cx + shW, shY + 6); g.lineTo(cx + shW + 4, PH + 2); }
      if (strap) g.lineTo(cx - shW * .58, PH + 2); g.closePath(); };
    fillOut(g, garment, G(g, c, cx - shW, shY - 6, cx + shW, PH, 1.18, .8), outl(c), .55);
    g.save(); garment(); g.clip();
    if (src.pat === 'breton' || src.pat === 'stripe') { g.fillStyle = src.patC || '#1f2e52'; for (let y = shY - 8; y < PH; y += 4) g.fillRect(0, y, PW, 1.6); }
    if (src.pat === 'check') { g.fillStyle = rgba(src.patC || '#1f2e52', .35); for (let x = 0; x < PW; x += 5) g.fillRect(x, 0, 2, PH); for (let y = 0; y < PH; y += 5) g.fillRect(0, y, PW, 2); }
    if (src.pat === 'floral') for (let i = 0; i < 80; i++) { const x = hash(i, 1, 4) * PW, y = shY - 8 + hash(i, 2, 4) * 40; g.fillStyle = [src.patC || '#e8708e', '#ffffff', '#f6d26a'][i % 3]; E(g, x, y, 1, .9); g.fill(); }
    if (src.pat === 'flag') { g.fillStyle = '#c8283a'; for (let y = shY + 4; y < PH; y += 4) g.fillRect(0, y, PW, 2); g.fillStyle = '#243a72'; g.fillRect(cx - shW, shY - 8, shW, 16); }
    if (src.sequins) for (let i = 0; i < 160; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,.85)' : 'rgba(255,236,210,.7)'; g.fillRect(hash(i, 3, 5) * PW, shY - 8 + hash(i, 4, 5) * 40, .6, .6); }
    if (src.sheen || D?.cut === 'slip' || T?.type === 'camisole') { g.fillStyle = 'rgba(255,255,255,.28)'; E(g, cx - 12, shY + 14, 6, 14, -.3); g.fill(); }
    // folds
    g.strokeStyle = rgba(shade(c, .7), .3); g.lineWidth = .5; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(cx - 16 + i * 10, PH); g.quadraticCurveTo(cx - 14 + i * 10, shY + 18, cx - 12 + i * 9, shY + 8); g.stroke(); }
    g.restore();
    if (strap) { g.strokeStyle = shade(c, .9); g.lineWidth = nl === 'racer' ? 2.4 : 1.1; [-1, 1].forEach(d => { g.beginPath(); g.moveTo(cx + d * shW * .45, y0 + 2); g.lineTo(cx + d * (neckW + 7), shY - 6.5); g.stroke(); }); }
    if (nl === 'collar') [-1, 1].forEach(d => fillOut(g, () => { g.beginPath(); g.moveTo(cx + d * (neckW + 1.5), y0 - 1.5); g.lineTo(cx + d * 1.6, shY + (T?.open ? 9 : 5)); g.lineTo(cx + d * 6.5, shY + 4); g.lineTo(cx + d * (neckW + 8), shY - 4); g.closePath(); }, G(g, shade(c, 1.08), cx - 10, y0, cx + 10, shY + 5), outl(c), .5));
    if (nl === 'high') { g.strokeStyle = rgba(shade(c, .7), .45); g.lineWidth = .5; for (let y = y0 + 2; y < shY - 7; y += 2) { g.beginPath(); g.moveTo(cx - neckW, y); g.lineTo(cx + neckW, y); g.stroke(); } }
    if (T?.type === 'band_tee') { g.fillStyle = rgba(shade(c, .4), .75); g.font = 'bold 5px Georgia'; g.textAlign = 'center'; g.fillText('★ LOVE ★', cx, shY + 22); }
  }
  if (O) {
    const c = O.c || '#b8915e', open = O.open !== 0;
    [-1, 1].forEach(d => {
      const path = () => { g.beginPath(); g.moveTo(cx + d * (neckW + (open ? 4 : 0)), shY - 7); g.bezierCurveTo(cx + d * (neckW + 8), shY - 7, cx + d * (shW - 6), shY - 5, cx + d * shW, shY + 6); g.lineTo(cx + d * (shW + 4), PH + 2); g.lineTo(cx + d * (open ? 12 : 0), PH + 2); g.lineTo(cx + d * (open ? 6 : 0), shY + 8); g.closePath(); };
      fillOut(g, path, G(g, c, cx - shW, shY - 8, cx + shW, PH, 1.16, .78), outl(c), .55);
      if (O.type === 'fur') { g.save(); path(); g.clip(); for (let i = 0; i < 260; i++) { const x = cx + d * hash(i, 1, d + 5) * shW, y = shY - 8 + hash(i, 2, d + 5) * 40; g.strokeStyle = rgba(shade(c, hash(i, 3, 5) > .5 ? 1.35 : .7), .5); g.lineWidth = .4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + d * .6, y + 2.2); g.stroke(); } g.restore(); }
      if (['blazer', 'dinner_jacket', 'suit_jacket', 'trench', 'coat', 'leather_jacket', 'denim_jacket'].includes(O.type)) fillOut(g, () => { g.beginPath(); g.moveTo(cx + d * (neckW + 4), shY - 7); g.lineTo(cx + d * (neckW + 10), shY - 5); g.lineTo(cx + d * 9, shY + 14); g.lineTo(cx + d * 6, shY + 8); g.closePath(); }, G(g, shade(c, O.type === 'dinner_jacket' ? .92 : 1.1), cx - 10, shY, cx + 10, shY + 14), outl(c), .45);
      if (O.type === 'hoodie') fillOut(g, () => { g.beginPath(); g.ellipse(cx + d * (neckW + 3), shY - 6, 5, 3.4, d * .3, 0, 7); }, shade(c, .92), outl(c), .45);
    });
    if (O.type === 'chef_jacket') { g.fillStyle = '#d0ccc4'; for (let y = shY + 2; y < PH; y += 6) { E(g, cx - 5, y, .9, .9); g.fill(); E(g, cx + 5, y, .9, .9); g.fill(); } }
  }
}
function neckJewels(g, acc, cx, shY, cy, fh, neckW) {
  acc.filter(a => a.k === 'neck').forEach(a => {
    const col = a.c || { pearls: '#f6efe2', gold_chain: '#e2b84a', cross: '#e2b84a', sapphire: '#2a4ab8', choker: '#1d1a1c', chains: '#e2b84a', locket: '#e2b84a', tie: '#1f2e52', bow_tie: '#1d1a1c', scarf: '#c8283a' }[a.type];
    if (a.type === 'pearls') { for (let i = 0; i <= 16; i++) { const t = i / 16, x = cx - 12 + 24 * t, y = shY - 5 + Math.sin(t * Math.PI) * 7; const R = g.createRadialGradient(x - .4, y - .4, .1, x, y, 1.2); R.addColorStop(0, '#ffffff'); R.addColorStop(1, '#d8cfc0'); g.fillStyle = R; E(g, x, y, 1.15, 1.15); g.fill(); } return; }
    if (a.type === 'choker') { g.fillStyle = col; g.fillRect(cx - neckW, cy + fh * .98 + 2, neckW * 2, 1.6); return; }
    if (a.type === 'tie') { g.fillStyle = col; g.beginPath(); g.moveTo(cx - 1.6, shY - 4); g.lineTo(cx + 1.6, shY - 4); g.lineTo(cx + 2.6, PH); g.lineTo(cx - 2.6, PH); g.fill(); return; }
    if (a.type === 'bow_tie') { g.fillStyle = col; g.beginPath(); g.moveTo(cx - 5, shY - 7); g.lineTo(cx + 5, shY - 3); g.lineTo(cx + 5, shY - 7); g.lineTo(cx - 5, shY - 3); g.fill(); return; }
    if (a.type === 'scarf') { fillOut(g, () => { g.beginPath(); g.ellipse(cx, shY - 6, neckW + 4, 3.4, 0, 0, 7); }, G(g, col, cx - 9, shY - 9, cx + 9, shY - 3), outl(col)); return; }
    g.strokeStyle = col; g.lineWidth = .5; g.beginPath(); g.moveTo(cx - 10, shY - 6); g.quadraticCurveTo(cx, shY + 7, cx + 10, shY - 6); g.stroke();
    if (a.type === 'chains') { g.lineWidth = .7; g.beginPath(); g.moveTo(cx - 13, shY - 5); g.quadraticCurveTo(cx, shY + 12, cx + 13, shY - 5); g.stroke(); }
    if (a.type === 'cross') { g.fillStyle = col; g.fillRect(cx - .5, shY + .6, 1, 4.4); g.fillRect(cx - 1.6, shY + 1.8, 3.2, .9); }
    if (a.type === 'sapphire' || a.type === 'locket') { const R = g.createRadialGradient(cx - .6, shY + 1.4, .2, cx, shY + 2.2, 2.4); R.addColorStop(0, shade(col, 1.8)); R.addColorStop(1, col); g.fillStyle = R; E(g, cx, shY + 2.2, 2, 2.3); g.fill(); g.strokeStyle = '#e2b84a'; g.lineWidth = .4; g.stroke(); }
  });
}
function earrings(g, acc, cx, cy, fw, fh, style) {
  const a = acc.find(x => x.k === 'earrings'); if (!a) return;
  if (['long_waves', 'teased_waves', 'blowout', 'long_straight'].includes(style) && a.type !== 'hoops') { /* mostly hidden by hair: show the near one only */ }
  const col = a.c || { diamond: '#ffffff', pearl: '#f6efe2', hoops: '#e2b84a', gold: '#e2b84a', mismatched: '#e8a0c0', silver_stud: '#d8dce2' }[a.type] || '#e2b84a';
  [-1, 1].forEach((d, i) => { const x = cx + d * fw * 1.02, y = cy + fh * .36;
    if (a.type === 'hoops') { g.strokeStyle = col; g.lineWidth = .8; g.beginPath(); g.arc(x, y + 2.6, 2.6, 0, 7); g.stroke(); return; }
    const c = a.type === 'mismatched' ? ['#e8a0c0', '#7fb6d6'][i] : col, R = g.createRadialGradient(x - .4, y - .4, .1, x, y, 1.4); R.addColorStop(0, '#ffffff'); R.addColorStop(1, c); g.fillStyle = R; E(g, x, y, a.type === 'pearl' ? 1.2 : .95, a.type === 'pearl' ? 1.2 : .95); g.fill();
    if (a.type === 'diamond') { g.fillStyle = 'rgba(255,255,255,.95)'; g.beginPath(); g.moveTo(x, y - 2.4); g.lineTo(x + .3, y); g.lineTo(x, y + 2.4); g.lineTo(x - .3, y); g.fill(); g.beginPath(); g.moveTo(x - 2.4, y); g.lineTo(x, y + .3); g.lineTo(x + 2.4, y); g.lineTo(x, y - .3); g.fill(); } });
}
function headAcc(g, acc, cx, cy, fw, fh, style) {
  acc.filter(a => a.k === 'head' || a.k === 'face').forEach(a => {
    const col = a.c || { headband: '#1d1a1c', bow: '#e8506a', scarf: '#c8283a', beret: '#1d1a1c', cap: '#1f2e52', sunhat: '#e8d8b0', flower_crown: '#f4a0b8', turban: '#f2ece0', sunglasses_up: '#2a2220', sunglasses: '#2a2220', aviators: '#7a6a5a', reading_glasses: '#c8a050' }[a.type];
    const top = cy - fh - 4;
    if (a.type === 'headband') { g.strokeStyle = shade(col, .7); g.lineWidth = 3.4; g.beginPath(); g.ellipse(cx, cy - 2, fw * 1.2, fh * 1.05, 0, Math.PI * 1.08, Math.PI * 1.92); g.stroke(); g.strokeStyle = col; g.lineWidth = 2.6; g.stroke(); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = .7; g.beginPath(); g.ellipse(cx, cy - 2.6, fw * 1.18, fh * 1.03, 0, Math.PI * 1.2, Math.PI * 1.5); g.stroke(); }
    if (a.type === 'bow') { const x = cx + fw * .9, y = top + 6; fillOut(g, () => { g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x - 8, y - 7, x - 9, y + 3, x, y); g.moveTo(x, y); g.bezierCurveTo(x + 8, y - 7, x + 9, y + 3, x, y); }, G(g, col, x - 8, y - 6, x + 8, y + 3), outl(col), .5); fillOut(g, () => { g.beginPath(); g.moveTo(x - 1, y); g.lineTo(x - 4, y + 9); g.lineTo(x - 1.5, y + 8); g.lineTo(x + 1.5, y + 9); g.lineTo(x + 1, y); g.closePath(); }, col, outl(col), .4); E(g, x, y, 1.6, 1.4); g.fillStyle = shade(col, .85); g.fill(); }
    if (a.type === 'beret') fillOut(g, () => { g.beginPath(); g.ellipse(cx + 5, top + 4.5, fw * 1.18, 6, -.2, 0, 7); }, G(g, col, cx - 12, top - 6, cx + 16, top + 6), outl(col), .5);
    if (a.type === 'cap') fillOut(g, () => { g.beginPath(); g.ellipse(cx, top + 5, fw * 1.12, 8.5, 0, Math.PI, 0); g.lineTo(cx + fw * 1.6, top + 7); g.lineTo(cx - fw * 1.12, top + 6); g.closePath(); }, G(g, col, cx - 14, top - 4, cx + 14, top + 8), outl(col), .5);
    if (a.type === 'sunhat') fillOut(g, () => { g.beginPath(); g.ellipse(cx, top + 6, fw * 2.3, 6, -.05, 0, 7); g.moveTo(cx + fw, top + 3); g.ellipse(cx, top + 1, fw * 1.05, 8, 0, Math.PI, 0); }, G(g, col, cx - 30, top - 6, cx + 30, top + 10), outl(col), .5);
    if (a.type === 'turban') fillOut(g, () => { g.beginPath(); g.ellipse(cx, top + 2, fw * 1.2, 10, 0, 0, 7); }, G(g, col, cx - 15, top - 8, cx + 15, top + 10), outl(col), .5);
    if (a.type === 'scarf') {
      if (['low_bun', 'messy_bun', 'high_bun', 'ponytail'].includes(style)) { // knotted around the bun: a band and two silk tails
        const bx = style === 'high_bun' || style === 'messy_bun' ? cx + 2 : cx + fw * .95, byy = style === 'high_bun' || style === 'messy_bun' ? top - 3 : cy + fh * .78;
        fillOut(g, () => { g.beginPath(); g.ellipse(bx, byy, 4.6, 2, -.3, 0, 7); }, G(g, col, bx - 4, byy - 2, bx + 4, byy + 2), outl(col), .4);
        fillOut(g, () => { g.beginPath(); g.moveTo(bx + 2, byy); g.bezierCurveTo(bx + 7, byy + 2, bx + 6, byy + 8, bx + 9, byy + 12); g.lineTo(bx + 6.5, byy + 12); g.bezierCurveTo(bx + 4, byy + 7, bx + 4, byy + 3, bx, byy + 1); g.closePath(); }, G(g, col, bx, byy, bx + 9, byy + 12), outl(col), .4);
      } else fillOut(g, () => { g.beginPath(); g.ellipse(cx, top + 5, fw * 1.14, 6, 0, Math.PI * 1.02, Math.PI * 1.98); g.ellipse(cx, top + 8, fw * 1.0, 3, 0, Math.PI * 1.98, Math.PI * 1.02, true); g.closePath(); }, G(g, col, cx - 15, top - 2, cx + 15, top + 8), outl(col), .5);
    }
    if (a.type === 'flower_crown') for (let i = 0; i < 11; i++) { const t = i / 10, x = cx - fw * 1.15 + t * fw * 2.3, y = top + 5 - Math.sin(t * Math.PI) * 6; const fc = ['#f4a0b8', '#ffffff', '#f6d26a', '#e8506a', '#c8a8e8'][i % 5]; for (let k = 0; k < 5; k++) { const ang = k / 5 * 7; g.fillStyle = fc; E(g, x + Math.cos(ang) * 1.2, y + Math.sin(ang) * 1.2, 1.1, .9, ang); g.fill(); } g.fillStyle = '#f6d26a'; E(g, x, y, .6, .6); g.fill(); }
    if (a.type === 'sunglasses_up') [-1, 1].forEach(d => fillOut(g, () => { g.beginPath(); g.ellipse(cx + d * 7, top + 4, 5.4, 3.4, d * .1, 0, 7); }, G(g, col, cx - 10, top, cx + 10, top + 7, 1.6, .9), outl(col), .5));
    if (a.type === 'sunglasses' || a.type === 'aviators' || a.type === 'reading_glasses') { const glass = a.type === 'reading_glasses'; [-1, 1].forEach(d => { const x = cx + d * fw * .46, y = cy + fh * .04; g.beginPath(); a.type === 'aviators' ? g.ellipse(x, y + .6, 5.4, 4.4, 0, 0, 7) : g.ellipse(x, y, 5.6, 3.8, 0, 0, 7); if (!glass) { const R = g.createLinearGradient(x, y - 4, x, y + 4); R.addColorStop(0, shade(col, 1.6)); R.addColorStop(1, col); g.fillStyle = R; g.fill(); } g.strokeStyle = glass ? col : shade(col, .6); g.lineWidth = .7; g.stroke(); if (!glass) { g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.ellipse(x - 2, y - 1.4, 1.6, .7, -.4, 0, 7); g.fill(); } }); g.strokeStyle = col; g.lineWidth = .7; g.beginPath(); g.moveTo(cx - 2.2, cy + fh * .02); g.quadraticCurveTo(cx, cy - 1, cx + 2.2, cy + fh * .02); g.stroke(); }
  });
}

// ---- cache ----
const CACHE = new Map();
export function portraitCanvas(p, mood = 'neutral', opts = {}) {
  const scale = opts.scale || 4, key = JSON.stringify([p.look, p.layers, p.hairStyle, p.makeup, p.wet ? 1 : 0, mood, opts.bg, scale, p.id]);
  let c = CACHE.get(key); if (c) return c;
  c = document.createElement('canvas'); c.width = PW * scale; c.height = PH * scale;
  const g = c.getContext('2d'); g.scale(scale, scale);
  try { paintPortrait(g, p, mood, opts); } catch (e) { console.error('portrait failed', e); }
  if (CACHE.size > 80) CACHE.delete(CACHE.keys().next().value);
  CACHE.set(key, c); return c;
}
