// Furniture and things in rooms, in 3/4 view. Each piece stands on a footprint (x, y, w, d tiles);
// the painter's origin is the bottom-left of that footprint and it draws upward. Colours come from
// the room data (c, c2, wood, fabric...). Every piece also says what it's for (use) and how it reads
// when you look at it (desc), which room data can override.
import { TS, hash, shade, mix, rgba } from '../core/util.js';
import { rrect, ell, fillEll, vgradFill, hgradFill, radial, shadow, courses } from './paint.js';
import { NATURE_FURNITURE, NATURE_WALL, NATURE_THINGS, NATURE_NAMES, stoneHearth } from './furniture-nature.js'; // NATURE
import { inside, sheen, creases, matOn } from './material.js'; // LOOK: weave, linen, grain, pile, varnish

const WOOD = { oak: '#b5814f', walnut: '#6e4a33', mahogany: '#6a3428', white: '#f4f0e8', black: '#2a2628', teak: '#a06a3e', pine: '#d8b07c', gilt: '#d8b04a', cane: '#d9b98a', chrome: '#c9ccd2', lacquer: '#1d1a1c' };
const wood = (o, d = 'oak') => WOOD[o.wood || d] || o.wood || WOOD[d];
function box(g, x, y, w, h, top, front, depth, opts = {}) { // a lit block: front face + top face
  g.fillStyle = vgradFill(g, y, y + h, shade(front, 1.06), shade(front, .82)); g.fillRect(x, y, w, h);
  if (matOn()) { g.beginPath(); g.rect(x, y, w, h); inside(g, opts.mat || 'grain', front, x, y, w, h, .8); } // LOOK: the grain along the board
  g.fillStyle = top; g.fillRect(x, y - depth, w, depth);
  if (matOn()) { g.beginPath(); g.rect(x, y - depth, w, depth); inside(g, opts.mat || 'grain', top, x, y - depth, w, depth); sheen(g, x, y - depth, w, depth, .16); g.fillStyle = 'rgba(40,24,20,.14)'; g.fillRect(x, y - .6, w, .6); } // LOOK: varnish, and the edge in shade
  g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(x, y - depth, w, .7);
  g.fillStyle = rgba(shade(front, .55), .5); g.fillRect(x, y, w, .5); if (opts.outline !== false) { g.strokeStyle = rgba(shade(front, .5), .55); g.lineWidth = .4; g.strokeRect(x, y - depth, w, h + depth); }
}
function legs(g, x0, x1, y, h, c, n = 2) { g.fillStyle = c; for (let i = 0; i < n; i++) g.fillRect(x0 + (x1 - x0 - 1.4) * (n === 1 ? .5 : i / (n - 1)), y, 1.4, h); }
function pillow(g, x, y, w, h, c) { g.fillStyle = shade(c, .82); rrect(g, x + .5, y + .6, w, h, h / 2.2); g.fill(); g.fillStyle = vgradFill(g, y, y + h, shade(c, 1.08), shade(c, .9)); rrect(g, x, y, w, h, h / 2.2); g.fill(); g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(x + w * .25, y + h * .25, w * .3, .5); }
function fold(g, x, y, w, h, c, a = .25) { g.strokeStyle = rgba(shade(c, .7), a); g.lineWidth = .4; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(x + w * (.2 + i * .25), y); g.quadraticCurveTo(x + w * (.25 + i * .25), y + h * .5, x + w * (.18 + i * .26), y + h); g.stroke(); } }
function flowersVase(g, cx, by, kind = 'peonies', s = 1) {
  const vase = { peonies: '#f4f0e8', hydrangea: '#e8eef4', roses: '#f4f0e8', tuberoses: '#e8f0ee', dying: '#c8c0b0' }[kind] || '#f4f0e8';
  g.fillStyle = hgradFill(g, cx - 2 * s, cx + 2 * s, vase, shade(vase, .78)); g.beginPath(); g.moveTo(cx - 1.8 * s, by); g.quadraticCurveTo(cx - 2.6 * s, by - 3 * s, cx - 1.2 * s, by - 5 * s); g.lineTo(cx + 1.2 * s, by - 5 * s); g.quadraticCurveTo(cx + 2.6 * s, by - 3 * s, cx + 1.8 * s, by); g.fill();
  const cols = { peonies: ['#f7c6d6', '#f2a7bf', '#fff0f4', '#e88aa8'], hydrangea: ['#8fa8e6', '#b4c6f2', '#d8e2fa', '#7a90d8'], roses: ['#f4f0e8', '#f7d2dc', '#ffffff', '#e8b4c0'], tuberoses: ['#ffffff', '#f6f2ea', '#eef4ea', '#f8f4ee'], dying: ['#b88a7a', '#a87868', '#c8a090', '#8a6a5a'] }[kind];
  for (let i = 0; i < 6; i++) fillEll(g, cx + (hash(i, 1, 3) - .5) * 5 * s, by - 6 * s - hash(i, 2, 3) * 3 * s, .9 * s, .9 * s, '#4f8a46');
  for (let i = 0; i < 7; i++) { const x = cx + (hash(i, 3, 3) - .5) * 6 * s, y = by - 7 * s - hash(i, 4, 3) * 4 * s, c = cols[i % 4]; fillEll(g, x, y, 1.6 * s, 1.4 * s, shade(c, .85)); fillEll(g, x - .3, y - .3, 1.1 * s, 1 * s, c); }
  if (kind === 'dying') { g.fillStyle = '#a87868'; g.fillRect(cx + 3 * s, by - .5, 1, .6); g.fillRect(cx - 4 * s, by - .3, .8, .5); }
}
function bottle(g, x, y, c = '#3a5a3a', h = 5) { g.fillStyle = c; g.fillRect(x - .8, y - h, 1.6, h); g.fillRect(x - .35, y - h - 2, .7, 2); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x - .5, y - h + .5, .35, h - 1); }
function glass(g, x, y, c = 'rgba(240,220,160,.8)') { g.fillStyle = 'rgba(230,240,245,.75)'; g.beginPath(); g.moveTo(x - 1, y - 3); g.lineTo(x + 1, y - 3); g.lineTo(x + .3, y - 1); g.lineTo(x - .3, y - 1); g.fill(); g.fillStyle = c; g.fillRect(x - .7, y - 2.6, 1.4, .8); g.fillStyle = 'rgba(230,240,245,.8)'; g.fillRect(x - .15, y - 1, .3, 1); g.fillRect(x - .6, y, 1.2, .3); }
function book(g, x, y, w, h, c) { g.fillStyle = c; g.fillRect(x, y - h, w, h); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(x, y - h, .4, h); }
const BOOKC = ['#8a2a2a', '#2a4a7a', '#d8c08a', '#3a6a4a', '#e8d8c0', '#6a3a5a', '#c87a4a', '#1f2e52', '#f2e8d8'];

// ---- beds ----
// LOOK: linen you could feel: the weave over the sheets, pillows and duvet, and soft creases where someone lay
function bed(g, o) { bed0(g, o); if (!matOn()) return; const W = o.w * TS, D = o.d * TS, sheet = o.c || '#f8f4ec', cy0 = -D + 15;
  g.beginPath(); rrect(g, .8, -D + 1, W - 1.6, D - 4.6, 2.6); inside(g, 'linen', sheet, .8, -D + 1, W - 1.6, D - 4.6, .8);
  if (D > 30) { g.beginPath(); g.rect(.8, cy0 + 4, W - 1.6, -cy0 - 10); creases(g, .8, cy0 + 4, W - 1.6, -cy0 - 10, Math.round(W * 3 + D), 3, o.messy ? .14 : .1); } }
function bed0(g, o) { // a made-up bed seen from above and a little in front: headboard, layered pillows, a quilted duvet, a throw
  const W = o.w * TS, D = o.d * TS, sheet = o.c || '#f8f4ec', cover = o.c2 || sheet, frame = wood(o, o.frame === 'iron' ? 'white' : 'walnut'), messy = o.messy, head = o.head || '#e2d8c8';
  shadow(g, W / 2, 0, W / 2 + 4, 4, .28);
  const fp = o.frame === 'four_poster', posts = [[1.2, -D + 1], [W - 1.2, -D + 1]];
  if (fp) { // slim turned posts with finials, and a sheer canopy whose drapes are tied back at the head
    for (const [x] of posts) { g.fillStyle = hgradFill(g, x - 1, x + 1, shade(frame, 1.25), shade(frame, .85)); g.fillRect(x - .7, -D - 40, 1.4, 41); for (const y of [-D - 8, -D - 26]) fillEll(g, x, y, 1.2, .8, shade(frame, 1.1)); fillEll(g, x, -D - 41, 1.1, 1.4, '#d8b04a'); }
    g.fillStyle = 'rgba(252,250,244,.75)'; g.beginPath(); g.moveTo(-.5, -D - 39); g.lineTo(W + .5, -D - 39); g.lineTo(W + .5, -D - 35); for (let x = W; x >= 0; x -= W / 6) g.quadraticCurveTo(x - W / 12, -D - 32, x - W / 6, -D - 35); g.closePath(); g.fill(); // the valance, scalloped
    for (const [x, sg] of [[1.2, 1], [W - 1.2, -1]]) { g.fillStyle = 'rgba(252,250,244,.55)'; g.beginPath(); g.moveTo(x, -D - 36); g.quadraticCurveTo(x + sg * 5, -D - 22, x + sg * 1.4, -D - 12); g.quadraticCurveTo(x + sg * 3, -D - 6, x, -D - 2); g.lineTo(x, -D - 36); g.fill(); fillEll(g, x + sg * 1.4, -D - 12, 1, .7, '#e8c8d0'); }
  }
  if (o.frame === 'iron') { g.strokeStyle = frame; g.lineWidth = .9; for (let x = 2.6; x < W - 2; x += 3.2) { g.beginPath(); g.moveTo(x, -D + 2); g.lineTo(x, -D - 12); g.stroke(); }
    g.lineWidth = 1.2; g.beginPath(); g.moveTo(.8, -D + 2); g.lineTo(.8, -D - 13); g.quadraticCurveTo(W / 2, -D - 19, W - .8, -D - 13); g.lineTo(W - .8, -D + 2); g.stroke();
    for (const x of [W * .3, W * .7]) { g.lineWidth = .6; g.beginPath(); g.arc(x, -D - 8, 2, 0, 7); g.stroke(); } fillEll(g, .8, -D - 13.6, 1.3, 1.3, '#d8b04a'); fillEll(g, W - .8, -D - 13.6, 1.3, 1.3, '#d8b04a'); }
  else if (o.frame === 'upholstered' || !o.frame || o.frame === 'wood') { const hb = 15, up = o.frame !== 'wood';
    g.fillStyle = up ? vgradFill(g, -D - hb, -D + 2, shade(head, 1.1), shade(head, .84)) : vgradFill(g, -D - hb, -D + 2, shade(frame, 1.2), shade(frame, .85));
    g.beginPath(); g.moveTo(0, -D + 3); g.lineTo(0, -D - hb + 4); g.quadraticCurveTo(0, -D - hb, 4, -D - hb); g.quadraticCurveTo(W / 2, -D - hb - 3, W - 4, -D - hb); g.quadraticCurveTo(W, -D - hb, W, -D - hb + 4); g.lineTo(W, -D + 3); g.closePath(); g.fill();
    if (up) { for (let y = -D - hb + 4; y < -D + 1; y += 4) for (let x = 3 + ((y / 4 | 0) % 2 ? 2 : 0); x < W - 2; x += 4) { fillEll(g, x, y, .55, .55, rgba(shade(head, .62), .8)); fillEll(g, x - .2, y - .25, .25, .25, 'rgba(255,255,255,.5)'); }
      g.strokeStyle = rgba(shade(head, .7), .6); g.lineWidth = .4; g.beginPath(); g.moveTo(.4, -D + 2); g.lineTo(.4, -D - hb + 4); g.quadraticCurveTo(.4, -D - hb + .4, 4, -D - hb + .4); g.quadraticCurveTo(W / 2, -D - hb - 2.6, W - 4, -D - hb + .4); g.quadraticCurveTo(W - .4, -D - hb + .4, W - .4, -D - hb + 4); g.lineTo(W - .4, -D + 2); g.stroke(); }
    else { g.strokeStyle = rgba(shade(frame, .6), .6); g.lineWidth = .4; g.strokeRect(3, -D - hb + 4, W - 6, hb - 5); } }
  else if (fp) { g.fillStyle = vgradFill(g, -D - 10, -D + 2, shade(frame, 1.2), shade(frame, .85)); rrect(g, 1.4, -D - 9, W - 2.8, 11, 2); g.fill(); g.strokeStyle = rgba(shade(frame, .6), .5); g.lineWidth = .35; g.strokeRect(4, -D - 7, W - 8, 7); }
  // the base and the mattress edge
  g.fillStyle = vgradFill(g, -6, 0, shade(frame, 1.05), shade(frame, .8)); rrect(g, .4, -6.4, W - .8, 6.4, 1.4); g.fill();
  g.fillStyle = vgradFill(g, -D + 2, -4, shade(sheet, 1.05), shade(sheet, .9)); rrect(g, .8, -D + 2, W - 1.6, D - 5.6, 2.6); g.fill();
  // pillows: two euro shams standing against the headboard, two sleeping pillows, an accent cushion
  const pn = W > 26 ? 2 : 1, pw = (W - 5) / pn - 1;
  for (let i = 0; i < pn; i++) cushion(g, 2.5 + i * (pw + 1.4), -D + 1, pw, 7.4, o.sham || shade(cover, .98), 2.6);
  for (let i = 0; i < pn; i++) { const off = messy && i ? 1.6 : 0; g.save(); g.translate(2.8 + i * (pw + 1.4) + pw / 2, -D + 8.4 + off); if (messy) g.rotate(i ? .12 : -.05); cushion(g, -pw / 2, -2.8, pw, 5.6, o.pillow || '#ffffff', 2.6); g.restore(); }
  if (o.throw && W > 20) cushion(g, W / 2 - 3.6, -D + 11.2, 7.2, 4.4, o.throw, 2);
  // the duvet: quilted, turned down over the top sheet; or kicked into a drift
  const cy0 = -D + 15;
  if (messy) {
    g.fillStyle = vgradFill(g, cy0 - 4, -4, shade(cover, 1.06), shade(cover, .86)); g.beginPath(); g.moveTo(1, cy0 + 3); g.bezierCurveTo(W * .2, cy0 - 5, W * .45, cy0 - 1, W * .55, cy0 + 4); g.bezierCurveTo(W * .7, cy0 + 9, W * .85, cy0 + 1, W - 1, cy0 + 2); g.lineTo(W - .4, -3.6); g.quadraticCurveTo(W * .6, -1.6, .4, -3.6); g.closePath(); g.fill();
    g.strokeStyle = rgba(shade(cover, .72), .5); g.lineWidth = .4; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(W * (.15 + i * .2), cy0 + 2 + (i % 2) * 3); g.bezierCurveTo(W * (.2 + i * .2), cy0 + 8, W * (.1 + i * .22), -10, W * (.18 + i * .2), -4.5); g.stroke(); }
    g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.moveTo(W * .2, cy0 - 3); g.bezierCurveTo(W * .4, cy0 - 1, W * .5, cy0 + 2, W * .55, cy0 + 4); g.lineTo(W * .5, cy0 + 4); g.bezierCurveTo(W * .42, cy0 + 1, W * .3, cy0 - 1.4, W * .2, cy0 - 2.2); g.fill();
  } else {
    g.fillStyle = vgradFill(g, cy0, -4, shade(cover, 1.05), shade(cover, .87)); rrect(g, .5, cy0, W - 1, -3.6 - cy0, 1.8); g.fill();
    g.strokeStyle = rgba(shade(cover, .78), .35); g.lineWidth = .3; for (let y = cy0 + 6; y < -5; y += 5) { g.beginPath(); g.moveTo(1, y); g.lineTo(W - 1, y); g.stroke(); } for (let x = 6; x < W - 2; x += 6) { g.beginPath(); g.moveTo(x, cy0 + 3); g.lineTo(x, -4.5); g.stroke(); }
    g.fillStyle = shade(sheet, 1.08); rrect(g, .5, cy0 - .4, W - 1, 3.6, 1.2); g.fill(); g.fillStyle = rgba(shade(sheet, .74), .5); g.fillRect(.6, cy0 + 3, W - 1.2, .45); // the turned-down sheet
    if (o.throw) { g.fillStyle = vgradFill(g, -12, -4, shade(o.throw, 1.08), shade(o.throw, .84)); rrect(g, -.2, -12, W + .4, 7.6, 1.2); g.fill(); fold(g, 1, -12, W - 2, 7.4, o.throw, .3); g.fillStyle = shade(o.throw, .9); for (let x = 1; x < W - .5; x += 1.1) g.fillRect(x, -4.5, .35, 1.4); }
  }
  if (o.pattern === 'floral') { g.save(); g.beginPath(); g.rect(.5, cy0 + 3, W - 1, -7 - cy0); g.clip(); for (let i = 0; i < W * D / 7; i++) { const x = 1 + hash(i, 1, 5) * (W - 2), y = cy0 + 3 + hash(i, 2, 5) * (-7 - cy0); fillEll(g, x, y, .8, .7, ['#f4a0b8', '#a8c8a0', '#e8708e', '#f8d0dc'][i % 4]); } g.restore(); }
  if (o.pattern === 'monogram') { g.fillStyle = rgba(shade(sheet, .55), .7); g.font = 'italic 4px Georgia'; g.textAlign = 'center'; g.fillText(o.mono || 'AH', W / 2, cy0 + 2.6); }
  if (o.tray) { const tx = W * .64, ty = cy0 + 10; // breakfast in bed, abandoned: a white tray, coffee, a croissant with a bite gone, a bud vase
    g.fillStyle = 'rgba(60,40,40,.18)'; rrect(g, tx - 5.6, ty - 2.4, 11.6, 5.4, .8); g.fill(); g.fillStyle = '#fbf8f2'; rrect(g, tx - 6, ty - 3, 12, 5.4, .8); g.fill(); g.fillStyle = '#e8e2d6'; g.fillRect(tx - 6, ty + 1.8, 12, .6);
    fillEll(g, tx - 3, ty, 1.5, .8, '#f6f2ec'); fillEll(g, tx - 3, ty - .3, 1.1, .55, '#6a4028'); g.fillStyle = '#f6f2ec'; g.fillRect(tx - 1.6, ty - .6, .7, .5);
    g.fillStyle = '#d89a4a'; g.beginPath(); g.ellipse(tx + 1.6, ty - .2, 2, .9, -.2, 0, 7); g.fill(); g.fillStyle = '#e8b868'; g.fillRect(tx + .6, ty - .7, 2, .35); fillEll(g, tx + 3.4, ty - .4, .7, .7, '#fbf8f2');
    g.fillStyle = 'rgba(220,236,244,.8)'; g.fillRect(tx + 4.2, ty - 3.4, .8, 2.4); fillEll(g, tx + 4.6, ty - 4, .8, .7, '#f2a7bf'); }
  if (o.book && !o.tray && !o.hat) openBook(g, W * .7, cy0 + 9, o.book, .2);
  if (o.slippers) slippers(g, W * .16, 3.4, o.slippers);
  if (o.hat) { const hx = W * .3, hy = cy0 + 13; fillEll(g, hx + .6, hy + .6, 5, 2, 'rgba(60,40,30,.15)'); fillEll(g, hx, hy, 5, 2, '#e8d4a4'); g.strokeStyle = 'rgba(160,130,80,.5)'; g.lineWidth = .2; g.beginPath(); g.ellipse(hx, hy, 3.6, 1.4, 0, 0, 7); g.stroke(); fillEll(g, hx, hy - .9, 2.4, 1.5, '#dcc490'); g.fillStyle = '#1d1a1c'; g.fillRect(hx - 2.4, hy - .6, 4.8, .55); }
  for (const x of [1.6, W - 1.6]) { g.fillStyle = shade(frame, .7); g.fillRect(x - .7, -1.2, 1.4, 1.6); }
}
function cot(g, o) { const W = o.w * TS, D = o.d * TS; shadow(g, W / 2 + 2, -1, W / 2 + 3, 3, .22); g.fillStyle = '#8a8a7a'; g.fillRect(1, -4, 1, 4); g.fillRect(W - 2, -4, 1, 4); g.fillStyle = '#c8bca4'; rrect(g, 0, -D + 4, W, D - 7, 1.4); g.fill(); g.fillStyle = '#e8e0cc'; rrect(g, 1, -D + 5, W - 2, 5, 2); g.fill(); g.fillStyle = o.c || '#7a8a9a'; g.fillRect(.5, -D + 13, W - 1, D - 16); fold(g, 1, -D + 13, W - 2, D - 16, o.c || '#7a8a9a', .4); }
function nightstand(g, o) { const W = o.w * TS, c = wood(o, 'white'); shadow(g, W / 2 + 2, -1, W / 2 + 2, 2.4, .22); box(g, 1, -9, W - 2, 9, shade(c, 1.08), c, 6); g.fillStyle = rgba(shade(c, .6), .5); g.fillRect(2, -6, W - 4, .4); fillEll(g, W / 2, -4, .6, .6, '#d8b04a');
  if (o.lamp !== false) { const lc = o.lampC || '#f4ead8'; g.fillStyle = '#d8b04a'; g.fillRect(W / 2 - .4, -20, .8, 6); fillEll(g, W / 2, -14.5, 2.6, 1.2, o.base || '#e8d8c0'); g.fillStyle = vgradFill(g, -26, -19, shade(lc, 1.05), shade(lc, .86)); g.beginPath(); g.moveTo(W / 2 - 3, -26); g.lineTo(W / 2 + 3, -26); g.lineTo(W / 2 + 4.6, -19); g.lineTo(W / 2 - 4.6, -19); g.closePath(); g.fill(); }
  (o.things || []).forEach((t, i) => thing(g, t, 3 + i * 4, -15)); }
function thing(g, t, x, y) { // small objects left on surfaces: the life in a room
  if (COZY_THINGS[t]) { COZY_THINGS[t](g, x, y); return; } if (NATURE_THINGS[t]) { NATURE_THINGS[t](g, x, y); return; } // NATURE
  if (t === 'candlestick') { g.fillStyle = '#d8b04a'; g.fillRect(x - .3, y - 4.6, .6, 4.2); fillEll(g, x, y - .3, 1.1, .4, '#c8a040'); g.fillStyle = '#fbf6ea'; g.fillRect(x - .35, y - 7, .7, 2.4); fillEll(g, x, y - 7.4, .3, .6, '#ffd070'); return; }
  if (t === 'clock') { g.fillStyle = '#c8a040'; rrect(g, x - 1.6, y - 4.2, 3.2, 4.2, 1.4); g.fill(); fillEll(g, x, y - 2.6, 1, 1, '#fbf6ea'); g.fillStyle = '#3a2a24'; g.fillRect(x - .1, y - 3.2, .2, .7); return; }
  if (t === 'lemons') { fillEll(g, x, y - .8, 2.6, 1.1, '#e8e4dc'); for (const [dx, dy] of [[-1, -1.6], [1, -1.6], [0, -2.6]]) fillEll(g, x + dx, y + dy, 1.1, .9, '#f2d24a'); return; }
  if (t === 'glass') glass(g, x, y); else if (t === 'wine') glass(g, x, y, 'rgba(160,30,50,.85)'); else if (t === 'champagne') { bottle(g, x, y, '#2a4a2a', 6); g.fillStyle = '#d8b04a'; g.fillRect(x - .4, y - 8, .8, 1); }
  else if (t === 'book') { book(g, x - 2, y, 4, 1.2, '#2a4a7a'); book(g, x - 1.6, y - 1.2, 3.6, 1, '#e8d8c0'); } else if (t === 'perfume') { g.fillStyle = 'rgba(240,200,210,.8)'; rrect(g, x - 1, y - 3, 2, 3, .5); g.fill(); g.fillStyle = '#d8b04a'; g.fillRect(x - .4, y - 4, .8, 1); }
  else if (t === 'pearls') { g.strokeStyle = '#fbf7ee'; g.lineWidth = .7; g.beginPath(); g.ellipse(x, y - .6, 2.2, .9, 0, 0, 7); g.stroke(); } else if (t === 'earrings') { fillEll(g, x - .6, y - .5, .45, .45, '#ffffff'); fillEll(g, x + .6, y - .4, .45, .45, '#ffffff'); g.fillStyle = '#ece4d8'; ell(g, x, y, 1.8, .6); g.fill(); }
  else if (t === 'ashtray') { fillEll(g, x, y - .4, 1.8, .7, '#c9ccd2'); g.fillStyle = '#f4f0e8'; g.fillRect(x - .2, y - 1, 1.4, .4); } else if (t === 'cross') { g.fillStyle = '#d8b04a'; g.fillRect(x - .2, y - 2, .4, 2); g.fillRect(x - .7, y - 1.5, 1.4, .35); }
  else if (t === 'photo') { g.fillStyle = '#d8b04a'; g.fillRect(x - 1.6, y - 4, 3.2, 4); g.fillStyle = '#c8b8a8'; g.fillRect(x - 1.1, y - 3.5, 2.2, 3); } else if (t === 'phone') { g.fillStyle = '#e8e0d0'; rrect(g, x - 2, y - 2, 4, 2, .5); g.fill(); g.fillStyle = '#d8d0c0'; rrect(g, x - 2.2, y - 3.2, 4.4, 1.2, .5); g.fill(); g.fillStyle = '#a8a090'; fillEll(g, x, y - 1, .8, .5, '#a8a090'); }
  else if (t === 'invitations') { const cs = ['#fbf8f2', '#f4ecdc', '#fbf6f0', '#f2e8e8']; for (let i = 0; i < 4; i++) { const xx = x - 4 + i * 2.4, hh = 4 + (i % 2) * .8; g.save(); g.translate(xx, y); g.rotate((i - 1.5) * .07); g.fillStyle = 'rgba(60,40,30,.2)'; g.fillRect(.3, -hh, 2.6, hh); g.fillStyle = cs[i]; g.fillRect(0, -hh, 2.6, hh); g.fillStyle = i % 2 ? '#d8b04a' : 'rgba(60,50,60,.45)'; g.fillRect(.5, -hh + 1, 1.6, .3); g.fillRect(.7, -hh + 1.7, 1.2, .25); g.restore(); } }
  else if (t === 'backgammon') { g.fillStyle = '#6a4028'; g.fillRect(x - 4.4, y - 2.6, 8.8, 2.6); g.fillStyle = '#efe3c8'; g.fillRect(x - 4, y - 2.4, 3.8, 2.2); g.fillRect(x + .2, y - 2.4, 3.8, 2.2); for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#8a2a2a' : '#1f2e52'; const bx = x - 3.9 + (i % 3) * 1.3 + (i > 2 ? 4.2 : 0); g.beginPath(); g.moveTo(bx, y - 2.4); g.lineTo(bx + 1.1, y - 2.4); g.lineTo(bx + .55, y - 1.1); g.fill(); } for (const [dx, c] of [[-2.6, '#fbf8f2'], [-1.2, '#1d1a1c'], [1.6, '#fbf8f2'], [2.8, '#1d1a1c'], [2.2, '#1d1a1c']]) fillEll(g, x + dx, y - .7, .55, .3, c); }
  else if (t === 'pearl_dishes') { for (let i = 0; i < 7; i++) { const xx = x - 6 + i * 2; fillEll(g, xx, y - .4, .85, .35, '#f6f2ec'); g.strokeStyle = 'rgba(160,150,140,.6)'; g.lineWidth = .15; g.beginPath(); g.ellipse(xx, y - .4, .85, .35, 0, 0, 7); g.stroke(); fillEll(g, xx - .2, y - .6, .3, .25, '#ffffff'); fillEll(g, xx + .25, y - .5, .3, .25, '#fbf4ec'); } }
  else if (t === 'bell_jar') { g.fillStyle = '#6a4a33'; g.fillRect(x - 2, y - .8, 4, .8); g.strokeStyle = '#4f8a46'; g.lineWidth = .3; g.beginPath(); g.moveTo(x, y - .8); g.quadraticCurveTo(x - .6, y - 3, x + .2, y - 4.4); g.stroke(); fillEll(g, x + .2, y - 4.6, .8, .6, '#e88aa8'); fillEll(g, x - .6, y - 3, .5, .3, '#4f8a46'); g.fillStyle = 'rgba(220,236,244,.35)'; g.beginPath(); g.moveTo(x - 1.7, y - .8); g.lineTo(x - 1.7, y - 4.6); g.arc(x, y - 4.6, 1.7, Math.PI, 0); g.lineTo(x + 1.7, y - .8); g.fill(); g.fillStyle = 'rgba(255,255,255,.6)'; g.fillRect(x - 1.2, y - 5, .3, 3); }
  else if (t === 'sunglasses') { g.fillStyle = '#1d1a1c'; fillEll(g, x - .9, y - .5, .8, .5, '#1d1a1c'); fillEll(g, x + .9, y - .5, .8, .5, '#1d1a1c'); g.fillRect(x - .2, y - .7, .4, .2); }
  else if (t === 'post') { for (let i = 0; i < 4; i++) { g.fillStyle = ['#fbf8f2', '#efe6d6', '#f4ecec', '#e8eef4'][i]; g.fillRect(x - 2.4 + (i % 2) * .5, y - .6 - i * .55, 4.6, .55); } g.fillStyle = '#c8283a'; fillEll(g, x + .2, y - 2.6, .4, .25, '#a8202e'); }
  else if (t === 'shells') { fillEll(g, x, y - .7, 2.6, 1, '#d8dce2'); fillEll(g, x, y - 1, 2.1, .6, '#a8b0b8'); for (const [dx, c] of [[-1, '#f6e6dc'], [.4, '#fbf4ec'], [1.3, '#f2d6c8'], [-.2, '#efe2d0']]) fillEll(g, x + dx, y - 1.4 - Math.abs(dx) * .1, .8, .6, c); }
  else if (t === 'keys') { g.strokeStyle = '#c9ccd2'; g.lineWidth = .3; g.beginPath(); g.arc(x, y - .5, .7, 0, 7); g.stroke(); g.fillStyle = '#d8b04a'; g.fillRect(x + .5, y - .6, 1.6, .35); g.fillStyle = '#1d1a1c'; g.fillRect(x - 1.8, y - .7, 1.2, .6); }
  else if (t === 'urn') { g.fillStyle = hgradFill(g, x - 2.4, x + 2.4, '#f0f2f4', '#9aa0aa'); g.beginPath(); g.moveTo(x - 1.4, y); g.lineTo(x + 1.4, y); g.lineTo(x + .8, y - 1.2); g.quadraticCurveTo(x + 3, y - 2.6, x + 2.6, y - 4.6); g.lineTo(x - 2.6, y - 4.6); g.quadraticCurveTo(x - 3, y - 2.6, x - .8, y - 1.2); g.fill(); flowersVase(g, x, y - 3.4, 'hydrangea', 1.25); }
  else if (t === 'candle') { g.fillStyle = '#f4f0e6'; g.fillRect(x - .5, y - 3.5, 1, 3.5); fillEll(g, x, y - 4.2, .4, .7, '#ffd890'); } else if (t === 'flowers') flowersVase(g, x, y, 'peonies', .6); else if (t === 'dying_roses') flowersVase(g, x, y, 'dying', .6);
  else if (t === 'icecream') { g.fillStyle = '#f4ead8'; g.fillRect(x - 1.2, y - 2.4, 2.4, 2.4); fillEll(g, x, y - 2.6, 1.3, .6, '#f7c6d6'); } else if (t === 'records') { for (let i = 0; i < 3; i++) { g.fillStyle = ['#c8283a', '#2a4a7a', '#e8c070'][i]; g.fillRect(x - 2 + i * .4, y - 4.4 + i * .2, 4, 4); } }
  else if (t === 'clock') { fillEll(g, x, y - 2, 1.6, 1.6, '#d8b04a'); fillEll(g, x, y - 2, 1.2, 1.2, '#fbf7ee'); g.fillStyle = '#2a2628'; g.fillRect(x - .1, y - 2.8, .2, .9); } else if (t === 'pills') { g.fillStyle = '#e88a3a'; g.fillRect(x - .7, y - 2.2, 1.4, 2.2); g.fillStyle = '#f4f0e8'; g.fillRect(x - .8, y - 2.6, 1.6, .5); }
  else if (t === 'silver_box') { g.fillStyle = hgradFill(g, x - 1.6, x + 1.6, '#f0f2f4', '#a8acb4'); g.fillRect(x - 1.6, y - 1.6, 3.2, 1.6); g.fillStyle = '#ffffff'; g.fillRect(x - 1.6, y - 1.8, 3.2, .3); }
  else if (t === 'lipstick') { g.fillStyle = '#d8b04a'; g.fillRect(x - .4, y - 1.6, .8, 1.6); g.fillStyle = '#c8283a'; g.fillRect(x - .3, y - 2.4, .6, .8); } else if (t === 'brush') { g.fillStyle = '#e8e6e0'; rrect(g, x - 1.8, y - 1, 3.6, 1, .4); g.fill(); } else if (t === 'tiffany') { g.fillStyle = '#7fd2c8'; g.fillRect(x - 1.4, y - 2.4, 2.8, 2.4); g.fillStyle = '#ffffff'; g.fillRect(x - .2, y - 2.4, .4, 2.4); g.fillRect(x - 1.4, y - 1.4, 2.8, .3); }
  else if (t === 'typewriter') { g.fillStyle = '#2a3a34'; rrect(g, x - 3.4, y - 2.6, 6.8, 2.6, .6); g.fill(); g.fillStyle = '#f6f2ea'; g.fillRect(x - 2, y - 5.4, 4, 2.8); } else if (t === 'lamp') { g.fillStyle = '#d8b04a'; g.fillRect(x - .3, y - 6, .6, 6); g.fillStyle = '#f4ead8'; g.beginPath(); g.moveTo(x - 2, y - 9); g.lineTo(x + 2, y - 9); g.lineTo(x + 3, y - 6); g.lineTo(x - 3, y - 6); g.fill(); }
  else if (t === 'coffee') { g.fillStyle = '#f4f0e8'; g.fillRect(x - .9, y - 1.8, 1.8, 1.8); g.fillStyle = '#6a4a30'; g.fillRect(x - .7, y - 1.8, 1.4, .4); } else if (t === 'croissant') { fillEll(g, x, y - .7, 1.6, .8, '#d8a04a'); } else if (t === 'cigarettes') { g.fillStyle = '#f4f0e8'; g.fillRect(x - 1, y - 1.6, 2, 1.6); g.fillStyle = '#c8283a'; g.fillRect(x - 1, y - 1.6, 2, .5); }
  else if (t === 'tray') { fillEll(g, x, y - .4, 3.4, 1.1, '#d8dce2'); fillEll(g, x - 1, y - 1, .8, .6, '#f4f0e8'); glass(g, x + 1.2, y - .2); }
}

// ---- dressing: vanity, closet, rail, mirror ----
function vanity(g, o) {
  const W = o.w * TS, c = wood(o, 'white'), mirror = o.mirror || 'gilt';
  shadow(g, W / 2 + 3, -1, W / 2 + 3, 3, .24);
  // the mirror on the wall above
  const mx = W / 2, my = -30;
  if (mirror === 'hollywood') { g.fillStyle = '#f4f0e8'; rrect(g, mx - 11, my - 14, 22, 18, 1.6); g.fill(); g.fillStyle = vgradFill(g, my - 12, my + 3, '#dfe8ee', '#a8b8c4'); g.fillRect(mx - 9, my - 12, 18, 14); for (let i = 0; i < 5; i++) { fillEll(g, mx - 10.5 + i * 5.2, my - 13.4, .9, .9, '#fff8e0'); } for (let i = 0; i < 4; i++) { fillEll(g, mx - 10.4, my - 9 + i * 3.4, .9, .9, '#fff8e0'); fillEll(g, mx + 10.4, my - 9 + i * 3.4, .9, .9, '#fff8e0'); } }
  else { const fc = mirror === 'silver' ? '#d0d4da' : mirror === 'cracked' ? '#c4c8ce' : '#d8b04a'; g.fillStyle = fc; ell(g, mx, my - 4, 8.6, 10.6); g.fill(); g.fillStyle = vgradFill(g, my - 14, my + 6, '#e4ecf0', '#9ab0be'); ell(g, mx, my - 4, 7.2, 9.2); g.fill(); g.fillStyle = 'rgba(255,255,255,.4)'; g.beginPath(); g.moveTo(mx - 5, my - 6); g.lineTo(mx - 1, my - 12); g.lineTo(mx + 1, my - 12); g.lineTo(mx - 4, my - 3); g.fill(); if (mirror === 'cracked') { g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = .3; g.beginPath(); g.moveTo(mx + 3, my - 11); g.lineTo(mx + 1, my - 5); g.lineTo(mx + 4, my - 1); g.moveTo(mx + 1, my - 5); g.lineTo(mx - 2, my - 3); g.stroke(); } }
  // the table, its skirt or legs, and everything on it
  if (o.skirt) { g.fillStyle = vgradFill(g, -12, 0, shade(o.skirt, 1.05), shade(o.skirt, .85)); g.beginPath(); g.moveTo(0, -12); g.lineTo(W, -12); g.lineTo(W + 1, 0); g.lineTo(-1, 0); g.fill(); fold(g, 0, -12, W, 12, o.skirt, .35); g.fillStyle = shade(o.skirt, 1.1); g.fillRect(-.5, -13, W + 1, 2); }
  else { box(g, 0, -12, W, 3, shade(c, 1.08), c, 5); legs(g, 1, W - 1, -9, 9, shade(c, .85), 2); g.fillStyle = rgba(shade(c, .5), .5); g.fillRect(W / 2 - 3, -11, 6, .4); }
  const items = o.things || ['perfume', 'lipstick', 'brush', 'perfume'];
  items.forEach((t, i) => thing(g, t, 3 + i * ((W - 6) / Math.max(1, items.length - 1)), -14.5));
  // a stool tucked in
  if (o.stool !== false) { fillEll(g, W / 2, -1, 4, 1.6, 'rgba(40,30,40,.18)'); g.fillStyle = shade(o.stoolC || '#f2d6dc', .9); g.fillRect(W / 2 - 3, -4, 1, 4); g.fillRect(W / 2 + 2, -4, 1, 4); g.fillStyle = o.stoolC || '#f2d6dc'; ell(g, W / 2, -4.6, 4, 1.8); g.fill(); }
}
function closet(g, o) { // a tall armoire / built-in closet against the wall, doors ajar
  const W = o.w * TS, c = wood(o, 'white'), H = 34;
  shadow(g, W / 2 + 3, -1, W / 2 + 4, 3, .26);
  box(g, 0, -H, W, H, shade(c, 1.1), c, 4);
  g.fillStyle = shade(c, 1.12); g.fillRect(-1, -H - 5, W + 2, 2); // cornice
  const open = o.open !== false;
  if (open) { // left door swung open: you see the clothes inside
    g.fillStyle = '#3a3036'; g.fillRect(2, -H + 3, W / 2 - 2, H - 7);
    const cols = o.clothes || ['#f2ece2', '#1d1a1c', '#cfdcea', '#e8c8d0', '#b8915e', '#efe3d2'];
    for (let i = 0; i < Math.floor((W / 2 - 3) / 2.2); i++) { const cc = cols[i % cols.length], x = 3 + i * 2.2; g.fillStyle = vgradFill(g, -H + 5, -9, shade(cc, 1.05), shade(cc, .8)); g.beginPath(); g.moveTo(x, -H + 5); g.lineTo(x + 2, -H + 5); g.lineTo(x + 2.4, -9 - (i % 3) * 3); g.lineTo(x - .4, -9 - (i % 3) * 3); g.fill(); }
    g.fillStyle = '#d8b04a'; g.fillRect(2, -H + 4.6, W / 2 - 2, .5);
    g.fillStyle = vgradFill(g, -H, 0, shade(c, 1.12), shade(c, .9)); g.beginPath(); g.moveTo(1, -H + 1); g.lineTo(-4, -H + 3); g.lineTo(-4, -2); g.lineTo(1, -3); g.fill(); g.strokeStyle = rgba(shade(c, .6), .5); g.lineWidth = .4; g.stroke();
  } else { g.strokeStyle = rgba(shade(c, .6), .5); g.lineWidth = .5; g.strokeRect(2, -H + 2, W / 2 - 3, H - 5); }
  g.strokeStyle = rgba(shade(c, .6), .5); g.lineWidth = .5; g.strokeRect(W / 2 + 1, -H + 2, W / 2 - 3, H - 5); g.strokeRect(W / 2 + 3, -H + 5, W / 2 - 7, H - 11);
  fillEll(g, W / 2 + 2.4, -H / 2, .6, .6, '#d8b04a');
  if (o.bag) { g.fillStyle = 'rgba(250,250,250,.9)'; rrect(g, W - 7, -H + 6, 4, 18, 1.4); g.fill(); g.strokeStyle = 'rgba(200,200,210,.8)'; g.lineWidth = .3; g.stroke(); } // a garment bag at the back
}
function rail(g, o) { // an open clothes rail, every hanger something
  const W = o.w * TS, H = 30, cols = o.clothes || ['#f4d8e0', '#1d1a1c', '#ffffff', '#e8c070', '#c8283a', '#9ac0e0', '#f2ece2'];
  shadow(g, W / 2 + 2, -1, W / 2 + 3, 2.6, .22);
  g.fillStyle = '#d8b04a'; g.fillRect(1, -H, 1, H); g.fillRect(W - 2, -H, 1, H); g.fillRect(0, -H, W, 1); g.fillRect(0, -1, 3, 1); g.fillRect(W - 3, -1, 3, 1);
  for (let i = 0; i < Math.floor((W - 5) / 2.4); i++) { const cc = cols[i % cols.length], x = 3 + i * 2.4, len = 12 + (i * 7 % 9); g.strokeStyle = '#a8a090'; g.lineWidth = .3; g.beginPath(); g.moveTo(x + 1, -H + 1); g.lineTo(x + 1, -H + 2.6); g.stroke(); g.fillStyle = vgradFill(g, -H + 2, -H + 2 + len, shade(cc, 1.06), shade(cc, .82)); g.beginPath(); g.moveTo(x, -H + 2.6); g.lineTo(x + 2.2, -H + 2.6); g.lineTo(x + 2.8, -H + 2.6 + len); g.lineTo(x - .6, -H + 2.6 + len); g.fill(); }
  if (o.shoes !== false) for (let i = 0; i < W / 4; i++) fillEll(g, 3 + i * 4, -1.4, 1.4, .7, ['#c8283a', '#1d1a1c', '#e8d8c0', '#d8b04a'][i % 4]);
}
function mirrorStand(g, o) { shadow(g, 6, -1, 6, 2, .2); g.fillStyle = '#d8b04a'; rrect(g, 0, -34, 10, 34, 5); g.fill(); g.fillStyle = vgradFill(g, -32, -2, '#e6eef2', '#9ab0be'); rrect(g, 1.2, -32.8, 7.6, 31.6, 4); g.fill(); g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.moveTo(2, -10); g.lineTo(6, -30); g.lineTo(7.5, -30); g.lineTo(3, -8); g.fill(); }

// ---- sitting ----
// ---- upholstery: one way of drawing cloth over a frame, shared by sofas, armchairs and chaises ----
function cushion(g, x, y, w, h, c, r = 2.2, piping = true) { // a plump cushion: lit from above left, darker at the seams, piped edge
  const G = g.createLinearGradient(x, y, x + w * .3, y + h); G.addColorStop(0, shade(c, 1.1)); G.addColorStop(.55, shade(c, 1.0)); G.addColorStop(1, shade(c, .84));
  g.fillStyle = G; rrect(g, x, y, w, h, r); g.fill();
  const H = g.createRadialGradient(x + w * .4, y + h * .35, .5, x + w * .4, y + h * .35, Math.max(w, h) * .6); H.addColorStop(0, 'rgba(255,255,255,.22)'); H.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = H; rrect(g, x, y, w, h, r); g.fill();
  if (matOn()) { inside(g, 'weave', c, x, y, w, h); const S = g.createLinearGradient(0, y + h * .62, 0, y + h); S.addColorStop(0, 'rgba(40,24,30,0)'); S.addColorStop(1, 'rgba(40,24,30,.16)'); g.fillStyle = S; rrect(g, x, y, w, h, r); g.fill(); } // LOOK: the weave, and the cushion rounding away underneath
  if (piping) { g.strokeStyle = rgba(shade(c, .72), .55); g.lineWidth = .35; rrect(g, x + .3, y + .3, w - .6, h - .6, r); g.stroke(); }
}
function throwOver(g, x, y, w, h, c) { // a throw blanket over an arm or a corner: folds, and a fringe
  g.fillStyle = vgradFill(g, y, y + h, shade(c, 1.08), shade(c, .82)); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + w * .5, y - 1, x + w, y + .4); g.lineTo(x + w * .92, y + h); g.quadraticCurveTo(x + w * .5, y + h + 1.2, x + w * .06, y + h); g.closePath(); g.fill();
  fold(g, x, y + 1, w, h - 1.5, c, .35); g.fillStyle = shade(c, .9); for (let i = x + w * .1; i < x + w * .9; i += 1) g.fillRect(i, y + h + .2, .35, 1.2);
}
function turnedLegs(g, xs, y, c) { for (const x of xs) { g.fillStyle = shade(c, .85); g.fillRect(x - .6, y, 1.2, 2.2); fillEll(g, x, y + 2.3, .8, .45, shade(c, .6)); } }
function sofa(g, o) {
  const W = o.w * TS, c = o.c || '#ece4d6', D = Math.min(o.d * TS, 18), back = o.facing === 'up', legC = wood(o, 'walnut');
  shadow(g, W / 2, 0, W / 2 + 3, 3.4, .28);
  const n = Math.max(2, Math.min(4, Math.round((W - 8) / 12))), inner = W - 8, cw = inner / n;
  if (back) { // seen from behind: the seat cushions and pillows just visible over a tall upholstered back
    for (let i = 0; i < n; i++) cushion(g, 4 + i * cw + .3, -D - 3, cw - .6, 6, c, 2);
    (o.cushions || ['#9ab8d8', '#f2c6d2']).forEach((pc, i) => cushion(g, i ? W - 12 : 5, -D - 6, 7, 5, pc, 2.4));
    for (const x of [0, W - 4.4]) cushion(g, x, -D - 2, 4.4, D - 2, c, 2.2);                    // arms
    cushion(g, 1.6, -D + 1, W - 3.2, D - 3, shade(c, .97), 2.4);                               // the back, toward you
    g.strokeStyle = rgba(shade(c, .7), .4); g.lineWidth = .35; for (let i = 1; i < n; i++) { g.beginPath(); g.moveTo(1.6 + i * (W - 3.2) / n, -D + 2); g.lineTo(1.6 + i * (W - 3.2) / n, -3); g.stroke(); }
    if (o.throw) throwOver(g, W * .55, -D + 1, W * .3, D - 5, o.throw);
    turnedLegs(g, [2.5, W - 2.5], -2.4, legC); return; }
  cushion(g, 1.6, -D - 6, W - 3.2, 9, shade(c, .95), 3);                                         // the back frame
  for (let i = 0; i < n; i++) cushion(g, 4 + i * cw + .3, -D - 4.6, cw - .6, 8.2, c, 2.4);        // loose back cushions
  (o.cushions || ['#9ab8d8', '#f2c6d2']).forEach((pc, i) => { const x = i ? W - 13 : 5.2; g.save(); g.translate(x + 3.8, -D + 1.4); g.rotate(i ? .12 : -.12); cushion(g, -3.8, -3, 7.6, 6.2, pc, 2.6); g.restore(); });
  for (let i = 0; i < n; i++) { cushion(g, 4 + i * cw + .3, -D + 3.6, cw - .6, D - 9, c, 1.8); g.fillStyle = rgba(shade(c, .8), .9); g.fillRect(4 + i * cw + .6, -5.6, cw - 1.2, 2.2); } // seats and their fronts
  for (const x of [0, W - 4.6]) { cushion(g, x, -D - .8, 4.6, D - 2.4, shade(c, 1.02), 2.2); fillEll(g, x + 2.3, -D - .4, 2.3, 1.3, shade(c, 1.12)); } // rolled arms
  g.fillStyle = vgradFill(g, -3.6, -1.6, shade(c, .86), shade(c, .74)); g.fillRect(1.2, -3.6, W - 2.4, 2); // the base rail
  if (o.throw) throwOver(g, W - 9, -D + 2, 8, D - 6, o.throw);
  if (o.book) openBook(g, W * .42, -D + 8.2, o.book, -.12);
  turnedLegs(g, [2.5, W - 2.5], -1.8, legC);
}
function armchair(g, o) {
  const c = o.c || '#e8dcc8', W = 14, legC = '#5a3a2a';
  if (o.facing === 'left' || o.facing === 'right') { // in profile: the back on the far side, the seat open toward the room
    const L = o.facing === 'left'; shadow(g, 7, 0, 8, 2.8, .26); g.save(); if (L) { g.translate(W, 0); g.scale(-1, 1); }
    cushion(g, 0, -24, 5.4, 22, shade(c, .96), 2.6);                     // the back
    cushion(g, 3.6, -12.4, W - 4, 7.6, c, 2);                            // the seat
    g.fillStyle = rgba(shade(c, .8), .9); g.fillRect(4, -5.4, W - 4.8, 2);
    cushion(g, 2.4, -16.4, W - 2.6, 4.2, shade(c, 1.04), 2);              // the near arm
    fillEll(g, W - .4, -14.3, 1.4, 2.1, shade(c, 1.1));
    if (o.cushion) cushion(g, 1.8, -22, 4.4, 7, o.cushion, 2);
    if (o.throw) throwOver(g, 4.2, -16.8, 7.4, 9.6, o.throw);
    turnedLegs(g, [2, W - 1.6], -3.4, legC); g.restore(); return; }
  shadow(g, 7, 0, 8, 2.8, .26);
  if (o.facing === 'up') { cushion(g, 2.4, -17, W - 4.8, 5, c, 2); for (const x of [0, W - 3.6]) cushion(g, x, -15, 3.6, 12, c, 1.8); cushion(g, 1.4, -12, W - 2.8, 10, shade(c, .96), 2.4); turnedLegs(g, [2.2, W - 2.2], -2.2, legC); return; }
  cushion(g, 1.4, -21, W - 2.8, 10, shade(c, .96), 3);                    // back
  if (o.cushion) cushion(g, 3.8, -16.6, 6.4, 5.4, o.cushion, 2.4);
  cushion(g, 3.2, -11.6, W - 6.4, 7, c, 1.8); g.fillStyle = rgba(shade(c, .8), .9); g.fillRect(3.6, -5, W - 7.2, 2); // seat
  for (const x of [0, W - 3.8]) { cushion(g, x, -15.4, 3.8, 12.4, shade(c, 1.02), 1.8); fillEll(g, x + 1.9, -15, 1.9, 1.1, shade(c, 1.12)); } // arms
  if (o.throw) throwOver(g, W - 7.4, -16.2, 7.6, 12.4, o.throw); // a throw over the arm, falling onto the seat
  turnedLegs(g, [2.2, W - 2.2], -3, legC);
}
function chaise(g, o) { // a chaise longue: one scrolled end, a long seat, a bolster, brass-capped legs
  const W = o.w * TS, c = o.c || '#c8a8c0', legC = o.legC || '#c8a040'; shadow(g, W / 2, 0, W / 2 + 3, 3, .26);
  cushion(g, 1, -11, W - 2, 8.6, c, 2.4); g.fillStyle = rgba(shade(c, .78), .9); g.fillRect(1.4, -3.4, W - 2.8, 1.8);
  g.fillStyle = vgradFill(g, -22, -6, shade(c, 1.1), shade(c, .82)); g.beginPath(); g.moveTo(.6, -4); g.quadraticCurveTo(-1.4, -18, 4, -22); g.quadraticCurveTo(8.6, -23, 8.6, -17.6); g.quadraticCurveTo(6.4, -17, 6.2, -10.5); g.lineTo(6.2, -4); g.closePath(); g.fill();
  fillEll(g, 5.4, -19.6, 2.6, 2.6, shade(c, 1.12)); fillEll(g, 5.4, -19.6, 1.3, 1.3, shade(c, .86));
  g.fillStyle = vgradFill(g, -12, -6, shade(c, 1.12), shade(c, .86)); rrect(g, 7, -12.6, 6, 4, 2); g.fill(); // the bolster
  g.fillStyle = shade(c, .75); g.fillRect(9.8, -12.6, .4, 4);
  if (o.throw) throwOver(g, W * .55, -11.2, W * .3, 6, o.throw);
  for (const x of [2, W * .5, W - 2]) { g.fillStyle = shade(wood(o, 'walnut'), .9); g.fillRect(x - .6, -1.8, 1.2, 1.8); fillEll(g, x, 0, .9, .45, legC); }
}
function stool(g, o) { const c = o.c || '#c8283a'; fillEll(g, 4, -.5, 3.4, 1.2, 'rgba(40,30,40,.18)'); g.fillStyle = '#c9ccd2'; g.fillRect(3.4, -10, 1.2, 10); g.fillRect(1.6, -1, 4.8, .8); g.fillStyle = vgradFill(g, -12, -9, shade(c, 1.2), c); ell(g, 4, -10.6, 3.6, 1.6); g.fill(); }
function diningTable(g, o) {
  const W = o.w * TS, D = o.d * TS, c = wood(o, 'walnut'), cloth = o.cloth;
  shadow(g, W / 2 + 3, -1, W / 2 + 4, D / 4, .24);
  const chairs = (y, up) => { for (let x = 6; x < W - 4; x += 12) { g.fillStyle = shade(o.chair || c, up ? .8 : 1); if (up) { g.fillRect(x - 3, y - 12, 6, 12); g.fillStyle = shade(o.chair || c, 1.1); g.fillRect(x - 3, y - 12, 6, 1.4); } else { g.fillRect(x - 3, y - 4, 6, 4); g.fillRect(x - 3, y, .8, 3); g.fillRect(x + 2.2, y, .8, 3); g.fillStyle = shade(o.seat || '#e8dcc8', 1); g.fillRect(x - 3, y - 5, 6, 2); } } };
  chairs(-D + 4, true);
  g.fillStyle = cloth || c; g.fillRect(0, -D + 3, W, D - 7); if (matOn()) { g.beginPath(); g.rect(0, -D + 3, W, D - 7); if (cloth) { inside(g, 'linen', cloth, 0, -D + 3, W, D - 7, .7); creases(g, 0, -D + 3, W, D - 7, W + D, 3, .08); } else { inside(g, 'grain', c, 0, -D + 3, W, D - 7); sheen(g, 0, -D + 3, W, D - 7, .2); } } // LOOK
  g.fillStyle = cloth ? shade(cloth, .9) : shade(c, .8); g.fillRect(0, -4, W, cloth ? 4 : 2.4);
  if (!cloth) { g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(1, -D + 4, W - 2, 1); legs(g, 1, W - 1, -2, 2, shade(c, .7), 2); } else fold(g, 0, -4, W, 4, cloth, .3);
  // a centrepiece and places set
  if (o.set !== false) { for (let x = 6; x < W - 4; x += 12) { fillEll(g, x, -D + 8, 2.2, 1, '#fbf8f2'); fillEll(g, x, -8, 2.2, 1, '#fbf8f2'); glass(g, x + 3, -D + 9); } flowersVase(g, W / 2, -D / 2 - 1, o.flowers || 'hydrangea', .8); if (o.candles) for (const dx of [-8, 8]) { g.fillStyle = '#d8d0c0'; g.fillRect(W / 2 + dx - .4, -D / 2 - 6, .8, 6); fillEll(g, W / 2 + dx, -D / 2 - 6.8, .4, .7, '#ffd890'); } }
  if (o.candelabra && o.set !== false) for (const th of thingsAt(o)) candelabra(g, th.x, th.y); // ROOMLIGHT: silver candelabra down the table (lit at dusk: COZY)
  chairs(2, false);
}
function smallTable(g, o) { const W = o.w * TS, c = o.c || wood(o, 'white'); shadow(g, W / 2 + 2, -1, W / 2 + 2, 2, .2); if (o.round) { fillEll(g, W / 2, -10, W / 2 - 1, 3, shade(c, .85)); fillEll(g, W / 2, -10.6, W / 2 - 1, 3, c); g.fillStyle = shade(c, .7); g.fillRect(W / 2 - .6, -9, 1.2, 9); fillEll(g, W / 2, -.5, 3, 1, shade(c, .7)); } else { box(g, 1, -9, W - 2, 2, shade(c, 1.1), c, 5); legs(g, 2, W - 2, -7, 7, shade(c, .8), 2); } (o.things || []).forEach((t, i) => thing(g, t, 4 + i * ((W - 8) / Math.max(1, (o.things.length - 1))), o.round ? -12 : -14)); }
function coffeeTable(g, o) { // a low table, lacquered or waxed: a reflection along the top, a stack of big books, a tray, flowers
  const W = o.w * TS, D = o.d * TS, c = o.c || wood(o, 'walnut'), top = -D + 6; shadow(g, W / 2, 0, W / 2 + 3, 2.4, .24);
  for (const x of [1.2, W - 2.4]) { g.fillStyle = shade(c, .72); g.fillRect(x, top + 2, 1.2, -top - 2); }
  g.fillStyle = shade(c, .8); rrect(g, 0, top + 1.6, W, 2.4, .8); g.fill();
  g.fillStyle = vgradFill(g, top - 3, top + 2, shade(c, 1.18), shade(c, .96)); rrect(g, 0, top - 3, W, 4.6, 1.2); g.fill(); inside(g, 'grain', c, 0, top - 3, W, 4.6); // LOOK
  g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(2, top - 2.6, W - 4, .5); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(W * .3, top - 2.2, W * .25, 2.6);
  const th = o.things || ['books', 'flowers', 'tray']; th.forEach((t, i) => { const x = 4 + i * ((W - 8) / Math.max(1, th.length - 1)), y = top - .6;
    if (t === 'books' || t === 'book') { for (let k = 0; k < (t === 'books' ? 3 : 2); k++) { const bc = ['#2f4a6a', '#e8d8c0', '#c84a4a', '#f2ece2'][(k + i) % 4]; g.fillStyle = bc; g.fillRect(x - 3.2 + k * .3, y - 1 - k * 1.1, 6.4 - k * .8, 1.1); g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(x - 3 + k * .3, y - .55 - k * 1.1, 6 - k * .8, .25); } }
    else if (t === 'tray') { g.fillStyle = '#c8a040'; rrect(g, x - 3.4, y - 1.2, 6.8, 1.6, .5); g.fill(); thing(g, 'glass', x - 1.4, y - 1.2); thing(g, 'glass', x + 1.4, y - 1.2); }
    else thing(g, t, x, y); });
}
function desk(g, o) { const W = o.w * TS, c = wood(o, 'walnut'); shadow(g, W / 2 + 3, -1, W / 2 + 3, 2.6, .24); box(g, 0, -12, W, 12, shade(c, 1.12), c, 6); g.fillStyle = rgba(shade(c, .55), .6); g.fillRect(W - 9, -10, 7, .4); g.fillRect(W - 9, -6, 7, .4); fillEll(g, W - 5.5, -8, .5, .5, '#d8b04a'); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(2, -10, W - 13, 10); (o.things || ['lamp', 'book', 'typewriter']).forEach((t, i, a) => thing(g, t, 4 + i * ((W - 8) / Math.max(1, a.length - 1)), -18)); if (o.chair !== false) { g.fillStyle = shade(o.chairC || '#6a4a33', .9); g.fillRect(W / 2 - 3.5, -4, 7, 1.6); g.fillRect(W / 2 - 3, -2.4, .8, 2.4); g.fillRect(W / 2 + 2.2, -2.4, .8, 2.4); } }
function bookshelf(g, o) { const W = o.w * TS, H = o.h || 36, c = wood(o, 'walnut'); shadow(g, W / 2 + 3, -1, W / 2 + 3, 2.6, .24); box(g, 0, -H, W, H, shade(c, 1.1), c, 4); const rows = Math.floor((H - 4) / 8); for (let r = 0; r < rows; r++) { const y = -H + 3 + r * 8; g.fillStyle = shade(c, .55); g.fillRect(1.6, y, W - 3.2, 7); let x = 2; while (x < W - 3) { const w = 1 + hash(x | 0, r, o.seed || 3) * 1.4, h = 5 + hash(r, x | 0, 2) * 1.8; if (hash(x | 0, r, 9) > .92) { x += 2.4; continue; } book(g, x, y + 7, w, h, BOOKC[Math.floor(hash(x | 0, r, 4) * BOOKC.length)]); x += w + .15; } if (o.trophies && r === 0) for (let i = 0; i < 3; i++) { g.fillStyle = '#d8b04a'; g.fillRect(4 + i * 6, y + 2, 2, 5); fillEll(g, 5 + i * 6, y + 2, 2, 1, '#e8c860'); } } }
// ---- pianos ----
// A grand seen from the keyboard end: the case on three slim legs with brass castors and the pedal lyre, the keys
// facing you, the music desk up with a score open on it, the long straight bass side on the left and the curved
// bentside sweeping round to the tail. Open (lid raised on its stick, the gold plate and strings showing) when
// nothing is standing on it; closed, glossy, with its photographs and flowers when something is.
function piano(g, o) {
  if (o.upright) return uprightPiano(g, o);
  const W = o.w * TS, D = (o.d || 2) * TS, c = o.c || '#16121a', pale = parseInt(c.slice(1, 3), 16) > 140;
  const x0 = 5, x1 = W - 5, w = x1 - x0, yf = -9, yb = -D + 1.5, E = 15, B = 9; // plan: front of the case, back; E top of the case, B its underside
  const open = o.open ?? !(o.things && o.things.length);
  const gloss = (a, b) => pale ? shade(c, a) : shade(c, b);
  const path = (P) => { // the case outline, through an affine map P(x, y) -> [X, Y]
    g.beginPath(); g.moveTo(...P(x0, yf)); g.lineTo(...P(x1, yf)); g.lineTo(...P(x1, yf - 2.5));
    g.bezierCurveTo(...P(x1 - w * .1, yf - 9), ...P(x0 + w * .62, yb + 11), ...P(x0 + w * .5, yb + 4.5)); // the bentside swings in...
    g.bezierCurveTo(...P(x0 + w * .4, yb - .5), ...P(x0 + w * .12, yb - 1), ...P(x0 + 1.5, yb + .5)); // ...and rounds into the tail
    g.quadraticCurveTo(...P(x0, yb + 1), ...P(x0, yb + 3)); g.closePath(); };
  const at = dy => (x, y) => [x, y + dy];
  // its shadow on the floor, then the legs and the lyre under the case
  g.fillStyle = 'rgba(30,20,20,.22)'; path((x, y) => [x + 1.5, y + 1.2]); g.fill();
  const leg = (x, y) => { g.fillStyle = hgradFill(g, x - 1.3, x + 1.3, gloss(1, 1.9), gloss(.8, .9)); g.beginPath(); g.moveTo(x - 1.4, y - B); g.lineTo(x + 1.4, y - B); g.lineTo(x + .8, y - 1.2); g.lineTo(x - .8, y - 1.2); g.fill(); g.fillStyle = '#c8a040'; g.fillRect(x - .9, y - 1.6, 1.8, .7); fillEll(g, x, y - .4, 1, .6, '#a88a3a'); };
  leg(x0 + w * .34, yb + 6);
  { const lx = x0 + w / 2, ly = -5; // the lyre: two curved posts and three brass pedals
    g.strokeStyle = gloss(.85, 1.6); g.lineWidth = .9; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(lx + s * 1.8, ly - B); g.quadraticCurveTo(lx + s * 3.4, ly - 5, lx + s * 1.4, ly - 1.6); g.stroke(); }
    g.fillStyle = gloss(.9, 1.3); g.fillRect(lx - 2.6, ly - 1.8, 5.2, 1); g.fillStyle = '#e0bc54'; for (const s of [-1.6, 0, 1.6]) g.fillRect(lx + s - .4, ly - .9, .8, 1.3); }
  leg(x0 + 1.4, -2.5); leg(x1 - 1.4, -2.5); // the front legs, under the cheeks
  // the case: its rim built up from the underside, the lower edge darker, the top edge catching the light
  const rim = hgradFill(g, x0, x1, gloss(.96, 1.55), gloss(.8, .75));
  for (let e = B; e < E; e += .5) { g.fillStyle = rim; path(at(-e)); g.fill(); }
  g.strokeStyle = gloss(.7, .5); g.lineWidth = .6; path(at(-B)); g.stroke();
  g.fillStyle = pale ? 'rgba(255,255,255,.5)' : 'rgba(255,255,255,.14)'; g.fillRect(x1 - 1.6, yf - E + 1.5, .6, E - B - 2); // a reflection down the treble corner
  const cos = Math.cos(.62), sin = Math.sin(.62), lid = (x, y) => [x0 + (x - x0) * cos, y - E - (x - x0) * sin];
  if (open) { // inside: spruce soundboard, the gold plate with its holes, strings fanning to the tail, the row of dampers
    g.fillStyle = '#d9b27a'; path(at(-E)); g.fill(); g.save(); path(at(-E)); g.clip();
    g.fillStyle = '#c99a3c'; g.beginPath(); g.moveTo(x0 + 2, yf - E - 2); g.lineTo(x1 - 2, yf - E - 2); g.quadraticCurveTo(x0 + w * .62, yb - E + 12, x0 + w * .38, yb - E + 3); g.lineTo(x0 + 2, yb - E + 4); g.closePath(); g.fill();
    g.fillStyle = 'rgba(255,240,180,.35)'; g.fillRect(x0 + 2, yf - E - 2.2, w - 4, .6);
    for (const [hx, hy] of [[.25, .45], [.45, .4], [.33, .7], [.6, .3]]) fillEll(g, x0 + w * hx, yf - E - (yf - yb) * hy, 1.5, 1.1, '#8a6a2a');
    g.strokeStyle = 'rgba(250,246,236,.55)'; g.lineWidth = .18; for (let i = 0; i < 26; i++) { const t = i / 25, sx = x0 + 2 + t * (w - 6); g.beginPath(); g.moveTo(sx, yf - E - 3.5); g.lineTo(x0 + 2 + t * w * .5, yb - E + 4 + t * 6); g.stroke(); }
    g.fillStyle = '#2a2224'; for (let x = x0 + 2.5; x < x1 - 3; x += 1.5) g.fillRect(x, yf - E - 4.4, 1.1, 1.3);
    g.restore(); g.strokeStyle = gloss(.92, 1.5); g.lineWidth = 1.6; path(at(-E)); g.stroke();
    const sx = x0 + w * .74, sy = yf - 8; g.strokeStyle = gloss(.82, 1.3); g.lineWidth = .7; g.beginPath(); g.moveTo(sx, sy - E); g.lineTo(...lid(x0 + (sx - x0) / cos, sy)); g.stroke(); // the prop stick
    g.fillStyle = gloss(.72, .55); path((x, y) => { const [X, Y] = lid(x, y); return [X, Y + 1.1]; }); g.fill(); // the lid's edge
    g.fillStyle = hgradFill(g, x0, x0 + w * cos, gloss(1.02, 1.7), gloss(.88, .85)); path(lid); g.fill();
    g.save(); path(lid); g.clip(); g.fillStyle = pale ? 'rgba(255,255,255,.45)' : 'rgba(255,255,255,.12)'; g.beginPath(); g.moveTo(x0 + 6, yf - E); g.lineTo(x0 + 12, yf - E); g.lineTo(x0 + 26, yb - E - 20); g.lineTo(x0 + 20, yb - E - 20); g.fill(); g.restore();
  } else { // closed: a deep lacquer with a long soft reflection and the window caught in it
    g.fillStyle = gloss(1.04, 1.6); path(at(-E)); g.fill(); g.save(); path(at(-E)); g.clip();
    g.fillStyle = vgradFill(g, yb - E, yf - E, gloss(.98, 1.25), gloss(.9, .85)); g.fillRect(0, yb - E - 2, W, yf - yb + 4);
    g.fillStyle = pale ? 'rgba(255,255,255,.5)' : 'rgba(255,255,255,.1)'; g.beginPath(); g.moveTo(x0 + 4, yf - E); g.lineTo(x0 + 13, yf - E); g.lineTo(x0 + 25, yb - E); g.lineTo(x0 + 16, yb - E); g.fill();
    g.fillStyle = pale ? 'rgba(255,255,255,.6)' : 'rgba(230,236,245,.16)'; g.fillRect(x0 + w * .58, yb - E + 6, 3, 4); g.fillRect(x0 + w * .58 + 3.6, yb - E + 6, 3, 4);
    g.restore(); g.strokeStyle = pale ? 'rgba(255,255,255,.9)' : 'rgba(255,255,255,.22)'; g.lineWidth = .4; path(at(-E - .2)); g.stroke();
  }
  // the music desk, a score open on it
  { const mx = x0 + w / 2, by = yf - 2.5 - E, hw = 9, ht = 9;
    g.fillStyle = gloss(.9, 1.4); g.beginPath(); g.moveTo(mx - hw, by); g.lineTo(mx + hw, by); g.lineTo(mx + hw - .8, by - ht); g.lineTo(mx - hw + .8, by - ht); g.fill();
    g.fillStyle = gloss(.8, .8); g.fillRect(mx - hw - .4, by - .4, hw * 2 + .8, 1.2);
    for (const s of [-1, 1]) { const px = s < 0 ? mx - 7.2 : mx + .2; g.fillStyle = s < 0 ? '#fbf8f0' : '#f2ede2'; g.beginPath(); g.moveTo(px, by - .6); g.lineTo(px + 7, by - .6); g.lineTo(px + 7 - (s > 0 ? .5 : 0), by - 7.6); g.lineTo(px + (s < 0 ? .5 : 0), by - 7.6); g.fill();
      g.fillStyle = 'rgba(60,50,50,.35)'; for (const sy of [by - 6.6, by - 3.6]) for (let l = 0; l < 3; l++) g.fillRect(px + 1, sy + l * .7, 5, .18);
      g.fillStyle = 'rgba(40,30,30,.6)'; for (let n = 0; n < 4; n++) { fillEll(g, px + 1.6 + n * 1.3, by - 6.2 + hash(n, s, 7) * 1.2, .3, .25, 'rgba(40,30,30,.7)'); fillEll(g, px + 1.8 + n * 1.2, by - 3.2 + hash(n, s, 9) * 1.2, .3, .25, 'rgba(40,30,30,.7)'); } }
    g.fillStyle = 'rgba(120,100,90,.4)'; g.fillRect(mx - .1, by - 7.6, .2, 7); }
  // the keyboard: cheeks, the fallboard folded back, the keys, the key slip
  { const ky = yf - 10.5, kx0 = x0 + 2.2, kx1 = x1 - 2.2; // keys top at elevation 10.5, from the case front to the slip
    for (const cx of [x0, x1 - 2.2]) { g.fillStyle = gloss(.95, 1.3); g.fillRect(cx, yf - 12.5, 2.2, 8.5); }
    g.fillStyle = gloss(.86, .9); g.fillRect(kx0, yf - 13, kx1 - kx0, 2.6);
    g.fillStyle = vgradFill(g, ky, -1 - 10.5, '#e9e2d2', '#fbf8f0'); g.fillRect(kx0, ky, kx1 - kx0, (yf - (-1.5)) * -1);
    const n = Math.round((kx1 - kx0) / 1.5), kw = (kx1 - kx0) / n;
    g.fillStyle = 'rgba(120,110,100,.55)'; for (let i = 1; i < n; i++) g.fillRect(kx0 + i * kw - .08, ky, .16, 7.5);
    for (let i = 0; i < n - 1; i++) if ([0, 1, 3, 4, 5].includes((i + 5) % 7)) { const bx = kx0 + (i + 1) * kw - kw * .3; g.fillStyle = '#16121a'; g.fillRect(bx, ky, kw * .6, 4.4); g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(bx + .1, ky + .2, kw * .2, 3.4); }
    g.fillStyle = vgradFill(g, -11.5, -8.5, gloss(1, 1.4), gloss(.84, .75)); g.fillRect(x0, -1 - 10.5, w, 3); g.fillStyle = pale ? 'rgba(255,255,255,.7)' : 'rgba(255,255,255,.2)'; g.fillRect(x0, -1 - 10.5, w, .35); }
  if (!open && o.things) o.things.forEach((t, i) => { const p = [[x0 + 5, yb - E + 9], [x0 + w * .82, yf - E - 4], [x0 + 10, yb - E + 6], [x0 + w * .62, yb - E + 12]][i % 4]; thing(g, t, p[0], p[1]); });
  if (o.bench !== false) { const bx = x0 + w / 2 - 7; // the bench, tucked in under the keys: tufted leather on four legs
    g.fillStyle = 'rgba(30,20,20,.18)'; g.fillRect(bx + 1, 2, 14, 1.2); g.fillStyle = gloss(.8, 1.2); for (const lx of [bx + 1, bx + 13]) g.fillRect(lx, -3.5, 1, 6);
    g.fillStyle = gloss(.9, 1.4); g.fillRect(bx, -3.5, 15, 2.2); cushion(g, bx - .2, -7, 15.4, 3.8, pale ? '#e8e2d8' : '#241c20', 1.2, false); }
}
function uprightPiano(g, o) { // an upright against the wall: a moulded top with its things, a carved panel and candle sconces, keys, the lower panel and pedals
  const W = o.w * TS, c = o.c || '#2a1c18', top = -44, face = -22, x0 = 1, x1 = W - 1;
  shadow(g, W / 2, -1, W / 2 + 2, 2.4, .26);
  g.fillStyle = shade(c, .75); g.fillRect(x0 + 1, -11, x1 - x0 - 2, 11); // the lower panel, in shadow under the keys
  g.fillStyle = rgba(shade(c, 1.3), .5); g.strokeStyle = rgba(shade(c, 1.4), .5); g.lineWidth = .4; g.strokeRect(x0 + 4, -9, x1 - x0 - 8, 6);
  g.fillStyle = '#e0bc54'; for (const s of [-2, 0, 2]) g.fillRect(W / 2 + s - .4, -2, .8, 1.6);
  for (const lx of [x0 + 1, x1 - 3]) { g.fillStyle = hgradFill(g, lx, lx + 2, shade(c, 1.35), shade(c, .8)); g.fillRect(lx, -12, 2, 12); fillEll(g, lx + 1, -.3, 1.3, .5, shade(c, .6)); } // the toe blocks
  g.fillStyle = vgradFill(g, top, face, shade(c, 1.12), shade(c, .9)); g.fillRect(x0, top, x1 - x0, face - top); // the upper case
  g.fillStyle = shade(c, 1.35); g.fillRect(x0 - .8, top - 3, x1 - x0 + 1.6, 3); g.fillStyle = shade(c, 1.6); g.fillRect(x0 - .8, top - 3, x1 - x0 + 1.6, .6); g.fillStyle = shade(c, .7); g.fillRect(x0 - .4, top, x1 - x0 + .8, .6); // the moulded top
  const px = x0 + 4, pw = x1 - x0 - 8; g.strokeStyle = rgba(shade(c, 1.5), .7); g.lineWidth = .5; g.strokeRect(px, top + 3, pw, 9); g.strokeStyle = rgba(shade(c, .55), .6); g.strokeRect(px + .6, top + 3.6, pw - 1.2, 7.8); // a carved panel
  g.strokeStyle = rgba(shade(c, 1.6), .55); g.lineWidth = .35; g.beginPath(); for (let i = 0; i < 3; i++) { const cx = px + pw * (.25 + i * .25); g.moveTo(cx - 2, top + 7.5); g.quadraticCurveTo(cx, top + 4.5, cx + 2, top + 7.5); g.quadraticCurveTo(cx, top + 10, cx - 2, top + 7.5); } g.stroke();
  g.fillStyle = '#fbf8f0'; g.fillRect(W / 2 - 6, face - 8, 5.6, 6.4); g.fillStyle = '#f2ede2'; g.fillRect(W / 2 + .4, face - 8, 5.6, 6.4); g.fillStyle = 'rgba(60,50,50,.35)'; for (const sx of [W / 2 - 5.4, W / 2 + 1]) for (let l = 0; l < 3; l++) { g.fillRect(sx, face - 7 + l * .7, 4.4, .18); g.fillRect(sx, face - 4.2 + l * .7, 4.4, .18); } // a hymn book open on the desk
  g.fillStyle = shade(c, .8); g.fillRect(W / 2 - 7, face - 2, 14, 1); // its ledge
  for (const sx of [x0 + 1.5, x1 - 1.5]) { g.fillStyle = '#d8b04a'; g.fillRect(sx - .3, face - 9, .6, 4); g.fillRect(sx - 1.2, face - 9.4, 2.4, .6); g.fillStyle = '#fbf6ea'; g.fillRect(sx - .35, face - 12, .7, 2.6); fillEll(g, sx, face - 12.4, .3, .55, '#ffd070'); } // brass candle sconces
  g.fillStyle = shade(c, .78); g.fillRect(x0, face, x1 - x0, 2.4); // the fallboard folded back
  const kx0 = x0 + 2, kx1 = x1 - 2, ky = face + 2.4; g.fillStyle = vgradFill(g, ky, ky + 5, '#e9e2d2', '#fbf8f0'); g.fillRect(kx0, ky, kx1 - kx0, 5);
  const n = Math.round((kx1 - kx0) / 1.5), kw = (kx1 - kx0) / n; g.fillStyle = 'rgba(120,110,100,.55)'; for (let i = 1; i < n; i++) g.fillRect(kx0 + i * kw - .08, ky, .16, 5);
  for (let i = 0; i < n - 1; i++) if ([0, 1, 3, 4, 5].includes((i + 5) % 7)) { const bx = kx0 + (i + 1) * kw - kw * .3; g.fillStyle = '#16121a'; g.fillRect(bx, ky, kw * .6, 3); }
  for (const cx of [x0, x1 - 2]) { g.fillStyle = shade(c, 1.1); g.fillRect(cx, face, 2, 8); } // the cheeks
  g.fillStyle = vgradFill(g, ky + 5, ky + 7.5, shade(c, 1.25), shade(c, .85)); g.fillRect(x0, ky + 5, x1 - x0, 2.5); g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(x0, ky + 5, x1 - x0, .35); // the key slip
  if (o.things) o.things.forEach((t, i) => thing(g, t, x0 + 5 + i * ((x1 - x0 - 10) / Math.max(1, o.things.length - 1)), top - 2.6));
  if (o.bench !== false) { const bx = W / 2 - 6; g.fillStyle = shade(c, 1.05); for (const lx of [bx + .5, bx + 11]) g.fillRect(lx, -2, 1, 4); g.fillStyle = shade(c, .9); g.fillRect(bx, -3, 12, 1.8); cushion(g, bx - .2, -6, 12.4, 3.4, shade(c, 1.15), 1, false); }
}
function fireplace(g, o, se) { // a carved marble chimneypiece: pilasters, a frieze, a deep mantel, a gilt overmantel mirror;
  // in summer the cold grate holds a mound of hydrangeas, in winter a fire
  const W = o.w * TS, c = o.c || '#f2ece2', lit = o.lit === 'winter' ? (se === 'winter' || se === 'autumn') : o.lit !== false && o.lit !== undefined ? o.lit : (se === 'winter' || se === 'autumn');
  if (o.stone) return stoneHearth(g, o, se, lit); // NATURE: a fieldstone hearth (furniture-nature.js)
  shadow(g, W / 2, 0, W / 2 + 3, 2.4, .26);
  if (o.mirror !== false) { const mw = W * .7, mx = (W - mw) / 2, my = -50; // the overmantel mirror, arched
    g.fillStyle = '#c8a040'; g.beginPath(); g.moveTo(mx - 1.4, -26); g.lineTo(mx - 1.4, my + 6); g.quadraticCurveTo(W / 2, my - 7, mx + mw + 1.4, my + 6); g.lineTo(mx + mw + 1.4, -26); g.closePath(); g.fill();
    g.fillStyle = vgradFill(g, my, -27, '#e6eef2', '#9fb4c2'); g.beginPath(); g.moveTo(mx, -27); g.lineTo(mx, my + 6.6); g.quadraticCurveTo(W / 2, my - 5, mx + mw, my + 6.6); g.lineTo(mx + mw, -27); g.closePath(); g.fill();
    g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.moveTo(mx + 2, -28); g.lineTo(mx + 5, my + 4); g.lineTo(mx + 7, my + 4); g.lineTo(mx + 4, -28); g.fill(); fillEll(g, W / 2, my - 3.6, 1.6, 1.2, '#e8c860'); }
  const vg = (x0, w, y0, h) => { g.fillStyle = hgradFill(g, x0, x0 + w, shade(c, 1.05), shade(c, .86)); g.fillRect(x0, y0, w, h); };
  vg(0, W, -24, 24);                                                                  // the body
  g.strokeStyle = rgba(shade(c, .8), .35); g.lineWidth = .3; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(hash(i, 1, 6) * W, -24); g.bezierCurveTo(hash(i, 2, 6) * W, -16, hash(i, 3, 6) * W, -8, hash(i, 4, 6) * W, 0); g.stroke(); } // veins
  for (const x of [0, W - 4]) { vg(x, 4, -22, 22); g.fillStyle = shade(c, 1.12); g.fillRect(x - .4, -23.4, 4.8, 1.6); g.fillStyle = rgba(shade(c, .7), .5); g.fillRect(x + 1.6, -20, .6, 18); } // pilasters
  g.fillStyle = shade(c, .93); g.fillRect(4, -23, W - 8, 4); g.fillStyle = rgba(shade(c, .72), .6); for (let x = 6; x < W - 6; x += 3) fillEll(g, x, -21, .7, .7, rgba(shade(c, .76), .6)); // frieze
  g.fillStyle = shade(c, 1.15); rrect(g, -2.4, -27.6, W + 4.8, 3.4, .8); g.fill(); g.fillStyle = rgba(shade(c, .6), .5); g.fillRect(-2, -24.4, W + 4, .8); // the mantel shelf
  // the firebox: an arch, a back of old brick, a brass fender
  const fx = 6, fw = W - 12; g.fillStyle = '#2a1e1c'; g.beginPath(); g.moveTo(fx, 0); g.lineTo(fx, -11); g.quadraticCurveTo(W / 2, -18, fx + fw, -11); g.lineTo(fx + fw, 0); g.closePath(); g.fill();
  g.save(); g.clip(); g.fillStyle = 'rgba(140,70,50,.35)'; for (let y = -17; y < 0; y += 1.6) for (let x = fx + ((y * 10 | 0) % 2 ? 0 : 1.2); x < fx + fw; x += 2.4) g.fillRect(x, y, 2, 1.2); g.restore();
  if (lit) { for (const [dx, w2] of [[-2.4, 4.6], [2.2, 4.4], [0, 5.4]]) { g.fillStyle = '#5a3a24'; rrect(g, W / 2 + dx - w2 / 2, -2.6, w2, 1.4, .6); g.fill(); }
    fillEll(g, W / 2, -3.4, 5.4, 2.4, '#ff8a2a'); fillEll(g, W / 2 - 1.4, -6, 2.4, 3.6, '#ffb04a'); fillEll(g, W / 2 + 1.6, -5.4, 2, 3, '#ffc85a'); fillEll(g, W / 2, -6.6, 1.4, 2.6, '#fff0c0'); }
  else if (se === 'summer' || se === 'spring') { // a mound of hydrangea heads in the cold grate, leaves tucked between
    const heads = [[-.62, -3.4, '#8fa8e0'], [.62, -3.6, '#a9bdf0'], [-.25, -7, '#f2f0ec'], [.3, -6.6, '#9ab4ea'], [0, -3, '#b8c8f4']];
    for (const [hx] of heads) fillEll(g, W / 2 + hx * (fw / 2 - 2), -2.2, 2.4, 1.2, '#3f6a3a');
    for (const [hx, hy, col] of heads) { const cx0 = W / 2 + hx * (fw / 2 - 3); fillEll(g, cx0, hy, 3, 2.5, shade(col, .82));
      for (let k = 0; k < 16; k++) { const a = hash(k, 3, cx0 | 0) * 7, r = Math.sqrt(hash(k, 4, cx0 | 0)) * 2.4; fillEll(g, cx0 + Math.cos(a) * r, hy + Math.sin(a) * r * .8, .65, .55, k % 3 ? col : shade(col, 1.12)); } } }
  else { for (const [dx, w2] of [[-2.4, 4.6], [2.2, 4.4], [0, 5.4]]) { g.fillStyle = '#6a4a30'; rrect(g, W / 2 + dx - w2 / 2, -2.6, w2, 1.4, .6); g.fill(); } }
  g.fillStyle = '#c8a040'; g.fillRect(fx - 1, -1.4, fw + 2, .9); for (let x = fx; x < fx + fw; x += 2.4) g.fillRect(x, -2.6, .5, 1.4);
  const th = o.things || ['candle', 'clock', 'photo', 'candle']; th.forEach((t, i) => thing(g, t === 'candle' ? 'candlestick' : t, 3 + i * ((W - 6) / Math.max(1, th.length - 1)), -27.6));
}
function showerStall(g, o) { // kind 'shower': a tiled shower against the wall, a stone tray, a rain head on an arm, a glass screen in a fine frame
  const W = o.w * TS, D = o.d * TS, tc = o.tile || '#e8eef0', metal = o.taps === 'gold' ? ['#f2d27a', '#b08a2a'] : ['#f2f4f6', '#9aa0aa'], top = -D - 24;
  shadow(g, W / 2, -1, W / 2, 2, .2);
  g.fillStyle = vgradFill(g, top, -D + 1, shade(tc, 1.04), shade(tc, .9)); g.fillRect(.6, top, W - 1.2, -top); // the tiled back and sides
  g.strokeStyle = rgba(shade(tc, .72), .55); g.lineWidth = .3;
  for (let y = top, r = 0; y < -1; y += 2.6, r++) for (let x = .6 + (r % 2 ? 2.6 : 0) - 5.2; x < W - .6; x += 5.2) { const a = Math.max(.6, x), b = Math.min(W - .6, x + 5.2); if (b > a) g.strokeRect(a, y, b - a, 2.6); }
  g.fillStyle = vgradFill(g, -D + 1, -1, '#d8d4cc', '#efece6'); g.fillRect(1.4, -D + 1.6, W - 2.8, D - 2.8); // the tray
  fillEll(g, W / 2, -D / 2, 1.3, .6, '#a8aab0'); fillEll(g, W / 2, -D / 2, .7, .3, '#7a7c82');
  g.fillStyle = 'rgba(120,170,190,.18)'; g.fillRect(2, -D + 2.4, W - 4, D - 4.4); // wet stone
  // the head: a riser up the back wall, an arm, a wide rose; the mixer below it
  const hx = W / 2; g.fillStyle = hgradFill(g, hx - .6, hx + .6, metal[0], metal[1]); g.fillRect(hx - .45, -D - 19, .9, 15);
  g.fillRect(hx - .45, -D - 19.4, .9, .9); g.fillRect(hx - .4, -D - 19.4, .8, 6); fillEll(g, hx, -D - 13.4, 3.2, 1, metal[1]); fillEll(g, hx, -D - 13.8, 3, .8, metal[0]);
  fillEll(g, hx, -D - 6, 1.3, 1.3, metal[1]); fillEll(g, hx, -D - 6.2, 1, 1, metal[0]); g.fillStyle = metal[1]; g.fillRect(hx - .2, -D - 6.6, 1.6, .5);
  g.strokeStyle = 'rgba(200,225,235,.5)'; g.lineWidth = .25; for (const dx of [-2, -1, 0, 1, 2]) { g.beginPath(); g.moveTo(hx + dx, -D - 12.6); g.lineTo(hx + dx * 1.3, -D - 2); g.stroke(); } // a fall of water
  // a niche of bottles
  g.fillStyle = rgba(shade(tc, .7), .5); g.fillRect(W - 6.6, -D - 12, 5, 4.4); g.fillStyle = shade(tc, .95); g.fillRect(W - 6.2, -D - 11.6, 4.2, 3.6);
  for (const [dx, c] of [[0, '#f2ece2'], [1.6, '#c8d8e0'], [3, '#e8c8b0']]) { g.fillStyle = c; g.fillRect(W - 6 + dx, -D - 10.6, 1.1, 2.8); }
  // the glass: a screen across the front, frameless but for a fine rail along the top, and a handle
  g.fillStyle = 'rgba(214,236,244,.22)'; g.fillRect(1, top + 2, W - 2, -1 - top - 2);
  g.fillStyle = 'rgba(255,255,255,.4)'; g.beginPath(); g.moveTo(3, -3); g.lineTo(6, -3); g.lineTo(12, top + 6); g.lineTo(9, top + 6); g.fill();
  g.fillStyle = hgradFill(g, 0, W, metal[0], metal[1]); g.fillRect(.6, top + 1.4, W - 1.2, .7); g.fillRect(.6, top + 1.4, .7, -top - 2.4); g.fillRect(W - 1.3, top + 1.4, .7, -top - 2.4);
  g.fillRect(W * .62, top + 12, .6, 6);
  if (o.towel !== false) { const tc2 = o.towel || '#fbf8f2', cx = W * .3, t0 = top + 1.4; g.fillStyle = vgradFill(g, t0, t0 + 9, shade(tc2, 1.02), shade(tc2, .86)); g.fillRect(cx - 2.6, t0, 5.2, 9); g.fillStyle = rgba(shade(tc2, .7), .5); g.fillRect(cx - 2.6, t0 + 7.4, 5.2, .5); }
}
function marbleTub(g, o) { // kind 'marble': a deep bath set into a block of veined marble, candles on the ledge, a filler at the back
  const W = o.w * TS, D = o.d * TS, mc = o.c || '#f4f0ea', E = 8, metal = o.taps === 'chrome' ? ['#f2f4f6', '#9aa0aa'] : ['#f2d27a', '#b08a2a'];
  shadow(g, W / 2 + 1, -1, W / 2 + 1, 2.6, .24);
  const vein = (x0, y0, x1, y1, k) => { g.strokeStyle = rgba(shade(mc, .55), .35); g.lineWidth = .3; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo((x0 + x1) / 2 + k, (y0 + y1) / 2 - k / 2, x1, y1); g.stroke(); };
  box(g, .5, -E, W - 1, E - .5, mc, shade(mc, .94), D - 2);
  for (let i = 0; i < 4; i++) vein(1 + i * W / 4, -E + 1 + hash(i, 1, 5) * 3, 3 + i * W / 4 + 6, -1.5, 2 - i); // on the front
  for (let i = 0; i < 3; i++) vein(1 + i * W / 3, -E - D + 3, W / 3 * (i + 1), -E - 1.5, 3); // on the ledge
  const ix = 3.4, iy = -E - D + 4.4, iw = W - 6.8, ih = D - 6.6; g.fillStyle = vgradFill(g, iy, iy + ih, '#d8d4cc', '#f2efe8'); rrect(g, ix, iy, iw, ih, 3); g.fill();
  g.save(); rrect(g, ix + .6, iy + .6, iw - 1.2, ih - 1.2, 2.6); g.clip(); g.fillStyle = vgradFill(g, iy + 2, iy + ih, 'rgba(140,196,212,.9)', 'rgba(190,226,236,.88)'); g.fillRect(ix, iy + 1.6, iw, ih);
  for (let i = 0; i < 18; i++) { const x = ix + 2 + hash(i, 2, 9) * (iw - 4), y = iy + 3 + hash(i, 3, 9) * (ih - 4); fillEll(g, x, y, .8 + hash(i, 4, 9), .6, 'rgba(255,255,255,.9)'); }
  g.restore();
  const tx = W / 2, ty = iy - .6; g.fillStyle = hgradFill(g, tx - .8, tx + .8, metal[0], metal[1]); g.fillRect(tx - .5, ty - 5, 1, 5); g.beginPath(); g.moveTo(tx - .5, ty - 5); g.quadraticCurveTo(tx, ty - 6.4, tx + 2.4, ty - 4.6); g.lineTo(tx + 2.4, ty - 3.6); g.quadraticCurveTo(tx + .3, ty - 5, tx + .5, ty - 3.8); g.fill();
  fillEll(g, tx - 2.4, ty - .6, .8, .5, metal[0]); fillEll(g, tx + 2.4, ty - .6, .8, .5, metal[0]);
  thing(g, 'candle', 2.2, -E - 1.2); thing(g, 'candle', W - 2.4, -E - 1.6); thing(g, 'perfume', W - 4.6, -E - D + 3.4);
  if (o.towel !== false) { const tc = o.towel || '#fbf8f2'; for (let k = 0; k < 2; k++) { g.fillStyle = shade(tc, 1 - k * .06); g.fillRect(1.2, -E - D + 3.2 - k * 1.4, 4.4, 1.4); g.fillStyle = rgba(shade(tc, .7), .5); g.fillRect(1.2, -E - D + 4.4 - k * 1.4, 4.4, .3); } }
}
function tub(g, o) { // a roll-top bath on brass claw feet: white enamel sides, a deep interior, bathwater and foam, a filler at the back, a tray across the rim
  if (o.kind === 'shower') return showerStall(g, o); if (o.kind === 'marble') return marbleTub(g, o);
  const W = o.w * TS, D = o.d * TS, out = o.c || '#f6f3ec', E = 11, B = 3, x0 = 1.5, x1 = W - 1.5, yb = -D + 2.5, yf = -2;
  const stad = (ins, dy, ry = 0) => { const a = x0 + ins, b = x1 - ins, t = yb + ins + ry, f = yf - ins, r = (f - t) / 2; g.beginPath(); g.moveTo(a + r, t + dy); g.lineTo(b - r, t + dy); g.arc(b - r, t + r + dy, r, -Math.PI / 2, Math.PI / 2); g.lineTo(a + r, f + dy); g.arc(a + r, t + r + dy, r, Math.PI / 2, Math.PI * 1.5); g.closePath(); };
  shadow(g, W / 2 + 1, -1.5, W / 2 + 1, 3.4, .26);
  const foot = (x, y) => { const s = x < W / 2 ? -1 : 1; g.fillStyle = '#c09a38'; g.beginPath(); g.moveTo(x - .8, y - B - .6); g.quadraticCurveTo(x + s * 1.4, y - 2, x + s * .9, y - .6); g.lineTo(x - s * .4, y - .6); g.quadraticCurveTo(x + s * .2, y - 2, x + .8, y - B - .6); g.fill(); for (const k of [-.7, 0, .7]) fillEll(g, x + s * .4 + k, y - .4, .45, .45, '#d8b04a'); fillEll(g, x + s * .4, y - .9, .9, .55, '#e8c860'); };
  foot(x0 + 5, yb + 4); foot(x1 - 5, yb + 4); // the back feet, mostly hidden
  for (let e = B; e <= E; e += .5) { const ins = 1.6 * (1 - (e - B) / (E - B)); g.fillStyle = hgradFill(g, x0, x1, shade(out, 1.03), shade(out, .8)); stad(ins, -e); g.fill(); } // the body, swelling out to the roll top
  g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(x0 + 4, yf - E + 1.5, (x1 - x0) * .45, .6); // a highlight along the side
  g.strokeStyle = rgba(shade(out, .6), .35); g.lineWidth = .4; stad(1.6, -B); g.stroke();
  foot(x0 + 4, yf - .2); foot(x1 - 4, yf - .2);
  // the roll top, then the inside, then the water lower down
  g.fillStyle = '#fdfcf8'; stad(0, -E); g.fill(); g.strokeStyle = 'rgba(170,165,155,.5)'; g.lineWidth = .35; g.stroke();
  g.fillStyle = vgradFill(g, yb - E, yf - E, '#d9d6ce', '#f6f4ee'); stad(1.4, -E); g.fill();
  g.save(); stad(1.4, -E); g.clip();
  const wy = -E + 3.2; g.fillStyle = vgradFill(g, yb + wy, yf + wy, 'rgba(150,200,214,.9)', 'rgba(196,228,236,.85)'); stad(1.4, wy, 0); g.fill();
  g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = .3; for (const k of [0, 1]) { g.beginPath(); g.moveTo(x0 + 6 + k * 9, yb + wy + 4 + k); g.quadraticCurveTo(x0 + 9 + k * 9, yb + wy + 3 + k, x0 + 12 + k * 9, yb + wy + 4 + k); g.stroke(); }
  for (let i = 0; i < 16; i++) { const t = hash(i, 4, 7), x = i < 9 ? x0 + 3 + t * 6 : x1 - 9 + t * 6, y = yb + wy + 2 + hash(i, 5, 7) * 7; fillEll(g, x, y, .9 + hash(i, 6, 7), .7 + hash(i, 7, 7) * .5, 'rgba(255,255,255,.92)'); fillEll(g, x - .3, y - .25, .4, .3, '#ffffff'); }
  g.restore();
  g.fillStyle = 'rgba(0,0,0,.08)'; g.beginPath(); g.ellipse(W / 2, yb - E + 2.2, (x1 - x0) / 2 - 3, 1, 0, 0, Math.PI); g.fill(); // the shadow under the back rim
  // the filler at the back: a pillar tap with a spout over the water, the hand shower in its cradle
  const tx = W / 2, ty = yb - E; const metal = o.taps === 'chrome' ? ['#f2f4f6', '#9aa0aa'] : ['#f2d27a', '#b08a2a'];
  g.fillStyle = hgradFill(g, tx - .8, tx + .8, metal[0], metal[1]); g.fillRect(tx - .6, ty - 7, 1.2, 7.4); g.beginPath(); g.moveTo(tx - .6, ty - 7); g.quadraticCurveTo(tx, ty - 8.6, tx + 3, ty - 6.6); g.lineTo(tx + 3, ty - 5.4); g.quadraticCurveTo(tx + .4, ty - 7, tx + .6, ty - 5.6); g.fill();
  fillEll(g, tx - 1.6, ty - 4, .7, .5, metal[0]); fillEll(g, tx + 1.6, ty - 4, .7, .5, metal[0]); g.fillStyle = metal[1]; g.fillRect(tx - 3.2, ty - 6.4, 1.6, .7); fillEll(g, tx - 3.6, ty - 6, .9, .7, metal[0]);
  if (o.towel !== false) { const tc = o.towel || '#fbf8f2', cx = W * .7, top = yf - E - .8; // a towel thrown over the front of the rim
    g.fillStyle = shade(tc, .82); g.fillRect(cx - 3.4, top - 1.6, 6.8, 1.8);
    g.fillStyle = vgradFill(g, top, top + 7.5, shade(tc, 1.02), shade(tc, .86)); g.beginPath(); g.moveTo(cx - 3.4, top); g.lineTo(cx + 3.4, top); g.lineTo(cx + 3.1, top + 7); g.quadraticCurveTo(cx, top + 7.8, cx - 3.1, top + 7); g.closePath(); g.fill();
    g.fillStyle = rgba(shade(tc, .7), .5); g.fillRect(cx - 3.2, top + 5.6, 6.4, .5); g.fillRect(cx - .1, top + .6, .3, 4.6); }
  if (o.caddy) { const cx = W * .68, t = yb - E - .3, f = yf - E + .3; // a slatted teak rack bridging the rim: a candle and a paperback
    g.fillStyle = 'rgba(60,40,30,.16)'; g.fillRect(cx - 1.6, t + 1.2, 4, f - t); g.fillStyle = '#a87a4c'; g.fillRect(cx - 2.2, t, .7, f - t); g.fillRect(cx + 1.5, t, .7, f - t);
    g.fillStyle = '#c8a070'; for (let y = t + 1; y < f - .5; y += 1.6) g.fillRect(cx - 2.2, y, 4.4, .7);
    thing(g, 'candle', cx, t + 5.4); g.fillStyle = '#2a4a7a'; g.fillRect(cx - 1.6, f - 3.4, 3.2, 1.2); g.fillStyle = '#fbf8f2'; g.fillRect(cx - 1.5, f - 3.5, 3, .3); }
}
function basin(g, o) { const W = o.w * TS; shadow(g, W / 2 + 2, -1, W / 2 + 2, 2, .2); box(g, 0, -12, W, 12, '#f2f0ea', o.c || '#e8e4dc', 6); fillEll(g, W / 2, -14.4, W / 2 - 3, 2, '#d8e8ee'); g.fillStyle = '#d0d4da'; g.fillRect(W / 2 - .4, -20, .8, 3.6); g.fillStyle = '#d8b04a'; rrect(g, W / 2 - 5, -32, 10, 12, 4); g.fill(); g.fillStyle = vgradFill(g, -31, -21, '#e4ecf0', '#9ab0be'); rrect(g, W / 2 - 4, -31, 8, 10, 3.4); g.fill(); (o.things || ['perfume']).forEach((t, i) => thing(g, t, 3 + i * 3, -18)); }
function towel(g, o) { g.fillStyle = '#d8b04a'; g.fillRect(0, -26, 12, .8); g.fillStyle = o.c || '#f4efe4'; g.fillRect(1, -25.2, 10, 10); g.fillStyle = rgba(shade(o.c || '#f4efe4', .8), .6); g.fillRect(1, -17, 10, 1); }

// ---- kitchens, bars ----
function counter(g, o) { const W = o.w * TS, c = o.c || '#f2f0ea', top = o.top || '#e8e4dc'; shadow(g, W / 2 + 2, -1, W / 2 + 2, 2, .2); box(g, 0, -14, W, 14, top, c, 8); for (let x = 1; x < W - 1; x += 8) { g.strokeStyle = rgba(shade(c, .7), .5); g.lineWidth = .4; g.strokeRect(x + .6, -12.6, 6.8, 11.6); fillEll(g, x + 4, -10.6, 1.2, .3, '#c9ccd2'); } if (o.sink) { fillEll(g, W / 2, -18, 4, 2, '#c9ccd2'); g.fillStyle = '#c9ccd2'; g.fillRect(W / 2 - .4, -24, .8, 5); g.fillRect(W / 2 - .4, -24, 3, .8); } (o.things || ['coffee', 'flowers', 'croissant']).forEach((t, i, a) => thing(g, t, 4 + i * ((W - 8) / Math.max(1, a.length - 1)), -17)); if (o.shelf) { g.fillStyle = shade(c, .9); g.fillRect(0, -34, W, 1.4); for (let x = 2; x < W - 2; x += 3.2) { g.fillStyle = ['#f4f0e8', '#7fb6c8', '#f2c6d2', '#e8d8c0'][(x | 0) % 4]; rrect(g, x, -38, 2.4, 4, .8); g.fill(); } } }
function stove(g, o) { const W = o.w * TS, c = o.c || '#e8e2d4'; shadow(g, W / 2 + 2, -1, W / 2 + 2, 2, .2); box(g, 0, -14, W, 14, '#2a2628', c, 8); g.fillStyle = '#4a4648'; [[W * .3, -18], [W * .7, -18], [W * .3, -15], [W * .7, -15]].forEach(([x, y]) => { g.strokeStyle = '#6a6668'; g.lineWidth = .5; ell(g, x, y, 2, .9); g.stroke(); }); g.fillStyle = '#1a1414'; g.fillRect(2, -11, W - 4, 7); g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(2, -11, W - 4, .8); g.fillStyle = '#c9ccd2'; g.fillRect(3, -12.6, W - 6, .6); if (o.pot) { g.fillStyle = '#b8b8bc'; g.fillRect(W * .3 - 2.6, -21, 5.2, 3.6); g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(W * .3 - 2.6, -21, 5.2, .6); } }
function fridge(g, o) { const c = o.c || '#e8f0ec'; shadow(g, 9, -1, 9, 2, .2); g.fillStyle = vgradFill(g, -32, 0, shade(c, 1.06), shade(c, .86)); rrect(g, 0, -32, 15, 32, 3); g.fill(); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0, -22, 15, .5); g.fillStyle = '#c9ccd2'; g.fillRect(12, -28, .8, 5); g.fillRect(12, -19, .8, 7); g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(1.5, -30, 1, 26); if (o.notes) { g.fillStyle = '#fff6c0'; g.fillRect(4, -20, 3, 3); g.fillStyle = '#f2c6d2'; g.fillRect(7.6, -15, 3, 3.4); } }
function bar(g, o) { // a long bar with stools, bottles on the back shelf (back shelf is wall decor)
  const W = o.w * TS, c = wood(o, 'mahogany'), top = o.top || '#2a1c18';
  shadow(g, W / 2 + 3, -1, W / 2 + 3, 2.4, .26);
  box(g, 0, -15, W, 15, top, c, 7); g.fillStyle = '#d8b04a'; g.fillRect(0, -3, W, .7); for (let x = 3; x < W; x += 6) { g.fillStyle = rgba(shade(c, .6), .6); g.fillRect(x, -13, .4, 10); }
  for (let x = 6; x < W; x += 14) { glass(g, x, -17); if (hash(x, 1, 2) > .5) glass(g, x + 4, -17, 'rgba(250,240,200,.85)'); }
  if (o.stools !== false) for (let x = 8; x < W - 4; x += 14) { g.save(); g.translate(x - 4, 10); stool(g, { c: o.stoolC || '#c8283a' }); g.restore(); }
}
function barCart(g, o) { shadow(g, 7, -1, 7, 2, .2); g.fillStyle = '#d8b04a'; g.fillRect(0, -14, 1, 14); g.fillRect(13, -14, 1, 14); g.fillRect(0, -14, 14, 1); g.fillRect(0, -6, 14, 1); fillEll(g, 2, -.6, 1.2, 1.2, '#2a2628'); fillEll(g, 12, -.6, 1.2, 1.2, '#2a2628'); bottle(g, 3, -15, '#3a5a3a', 6); bottle(g, 6, -15, '#c8a050', 5); bottle(g, 9, -15, 'rgba(220,230,240,.8)', 7); glass(g, 12, -15); glass(g, 4, -7); glass(g, 8, -7, 'rgba(250,240,200,.8)'); }
function barShelf(g, o) { const W = o.w * TS; for (let r = 0; r < 2; r++) { g.fillStyle = '#d8b04a'; g.fillRect(0, -8 - r * 10, W, .8); for (let x = 2; x < W - 2; x += 2.6) bottle(g, x, -8.4 - r * 10, ['#3a5a3a', '#c8a050', 'rgba(220,230,240,.8)', '#6a2a2a', '#2a3a5a'][Math.floor(hash(x | 0, r, 3) * 5)], 5 + hash(x | 0, r, 4) * 3); } g.fillStyle = 'rgba(255,240,210,.12)'; g.fillRect(0, -30, W, 30); }
function booth(g, o) { // diner booth: two red vinyl benches and a table, seen from the side
  const W = o.w * TS, c = o.c || '#c8283a'; shadow(g, W / 2 + 2, -1, W / 2 + 3, 3, .24);
  [[0, 1], [W - 6, -1]].forEach(([x, f]) => { g.fillStyle = vgradFill(g, -20, 0, shade(c, 1.2), shade(c, .8)); rrect(g, x, -20, 6, 20, 2); g.fill(); g.strokeStyle = rgba(shade(c, .6), .6); g.lineWidth = .4; for (let y = -18; y < -2; y += 3) { g.beginPath(); g.moveTo(x + .6, y); g.lineTo(x + 5.4, y); g.stroke(); } });
  g.fillStyle = '#c9ccd2'; g.fillRect(W / 2 - .7, -10, 1.4, 10); g.fillStyle = vgradFill(g, -13, -10, '#f4f0e8', '#d8d4cc'); g.fillRect(7, -13, W - 14, 3); g.fillStyle = '#c9ccd2'; g.fillRect(7, -10.2, W - 14, .6);
  (o.things || ['coffee', 'icecream']).forEach((t, i) => thing(g, t, 10 + i * (W - 20) / 1, -13));
}
function jukebox(g, o) { shadow(g, 7, -1, 7, 2, .24); g.fillStyle = vgradFill(g, -26, 0, '#e8a040', '#a85a28'); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -18); g.arc(7, -18, 7, Math.PI, 0); g.lineTo(14, 0); g.fill(); g.fillStyle = '#ffe0a0'; g.beginPath(); g.arc(7, -18, 5, Math.PI, 0); g.fill(); for (let i = 0; i < 5; i++) { g.fillStyle = ['#ff5a7a', '#5ac8ff', '#ffd85a', '#7aff9a', '#ff9a5a'][i]; g.fillRect(2 + i * 2.2, -14, 1.4, 7); } g.fillStyle = '#c9ccd2'; g.fillRect(2, -6, 10, 4); }
function recordPlayer(g, o) { const W = o.w * TS, c = o.c || wood(o, 'teak'); shadow(g, W / 2 + 2, -1, W / 2 + 2, 2, .2); box(g, 0, -12, W, 12, shade(c, 1.1), c, 6); legs(g, 2, W - 2, 0, 0, c, 2); g.fillStyle = rgba(shade(c, .6), .5); for (let x = 2; x < W - 2; x += 1.4) g.fillRect(x, -10, .4, 8); // record sleeves leaning in the cabinet
  g.fillStyle = o.player || '#e8e0d0'; rrect(g, W / 2 - 6, -19, 12, 6, 1); g.fill(); fillEll(g, W / 2 - 1, -16.4, 3.4, 1.6, '#1a1414'); fillEll(g, W / 2 - 1, -16.4, 1, .5, o.label || '#c8283a'); g.strokeStyle = '#c9ccd2'; g.lineWidth = .4; g.beginPath(); g.moveTo(W / 2 + 4, -18); g.lineTo(W / 2 + 1, -16); g.stroke();
  for (let i = 0; i < 3; i++) { g.fillStyle = ['#c8283a', '#2a4a7a', '#e8c070', '#3a6a4a'][i]; g.fillRect(W - 6 + i * .5, -18 - i * .2, 5, 5); } }
// LOOK: wool you could sink your toes into: the pile over the whole rug, a soft shadow along its far edge where it lifts,
// and a knotted fringe at the ends of a long one
function rug(g, o) { rug0(g, o); if (!matOn()) return; const W = o.w * TS, D = o.d * TS, c = o.c || '#c8a888';
  g.beginPath(); if (o.round) g.ellipse(W / 2, -D / 2, W / 2, D / 2, 0, 0, 7); else rrect(g, 0, -D, W, D, 1); inside(g, 'pile', c, 0, -D, W, D);
  const G = g.createLinearGradient(0, -D, 0, 0); G.addColorStop(0, 'rgba(255,248,236,.08)'); G.addColorStop(.5, 'rgba(255,248,236,0)'); G.addColorStop(1, 'rgba(40,24,24,.1)'); g.fillStyle = G; g.fill();
  if (!o.round && !o.runner && D >= 2 * TS) { g.fillStyle = shade(o.c2 || shade(c, .8), 1.5); for (const y of [-D - 1.4, .1]) for (let x = 1.2; x < W - 1; x += .9) { g.globalAlpha = .55 + hash(x * 7 | 0, y | 0, 3) * .4; g.fillRect(x, y, .35, 1.3 + hash(x * 5 | 0, 2, 4) * .4); } g.globalAlpha = 1; } }
function rug0(g, o) { const W = o.w * TS, D = o.d * TS, c = o.c || '#c8a888', c2 = o.c2 || shade(c, .8);
  if (o.round) { fillEll(g, W / 2, -D / 2, W / 2, D / 2, c2); fillEll(g, W / 2, -D / 2, W / 2 - 2, D / 2 - 2, c); return; }
  g.fillStyle = c2; rrect(g, 0, -D, W, D, 1); g.fill(); g.fillStyle = c; g.fillRect(2, -D + 2, W - 4, D - 4);
  if (o.pattern === 'persian') { // a proper oriental rug: guard stripes, a border of rosettes, an allover field, a medallion, corner spandrels
    const acc = o.c3 || mix(c2, '#c8a050', .35), ivory = mix(c, '#fbf4e6', .55), deep = shade(c2, .78), B = Math.min(5, Math.max(3, Math.min(W, D) * .14));
    g.fillStyle = c2; g.fillRect(1.2, -D + 1.2, W - 2.4, D - 2.4);                                  // border ground
    g.strokeStyle = ivory; g.lineWidth = .45; g.strokeRect(1.9, -D + 1.9, W - 3.8, D - 3.8); g.strokeRect(B + .8, -D + B + .8, W - 2 * B - 1.6, D - 2 * B - 1.6);
    for (let x = 3.2; x < W - 2.4; x += 3.4) for (const y of [-D + 1.2 + B / 2 + .4, -1.2 - B / 2 - .4]) { fillEll(g, x, y, .95, .7, acc); fillEll(g, x, y, .4, .35, ivory); }
    for (let y = -D + B + 3; y < -B - 2; y += 3.4) for (const x of [1.2 + B / 2 + .4, W - 1.2 - B / 2 - .4]) { fillEll(g, x, y, .7, .95, acc); fillEll(g, x, y, .35, .4, ivory); }
    const fx = B + 1.3, fy = -D + B + 1.3, fw = W - 2 * fx, fh = D - 2 * (B + 1.3);
    g.fillStyle = c; g.fillRect(fx, fy, fw, fh);
    g.save(); g.beginPath(); g.rect(fx, fy, fw, fh); g.clip();
    for (let y = fy + 2; y < fy + fh; y += 4.2) for (let x = fx + 2 + ((y - fy) / 4.2 % 2 < 1 ? 0 : 2.1); x < fx + fw; x += 4.2) { // the allover field: tiny flowers and leaves
      g.fillStyle = rgba(deep, .32); g.beginPath(); g.moveTo(x, y - .9); g.lineTo(x + .9, y); g.lineTo(x, y + .9); g.lineTo(x - .9, y); g.fill(); fillEll(g, x, y, .32, .32, rgba(acc, .9)); }
    // the medallion: lobed, layered, with pendants above and below
    const mx = W / 2, my = -D / 2, mrx = Math.min(fw * .26, 13), mry = Math.min(fh * .34, 9);
    for (const [k, col] of [[1.18, ivory], [1, c2], [.72, acc], [.46, ivory], [.24, c2]]) { g.fillStyle = col; g.beginPath();
      for (let i = 0; i <= 32; i++) { const t = i / 32 * Math.PI * 2, lob = 1 + .12 * Math.cos(t * 8); const px = mx + Math.cos(t) * mrx * k * lob, py = my + Math.sin(t) * mry * k * lob; i ? g.lineTo(px, py) : g.moveTo(px, py); } g.fill(); }
    for (const sgn of [-1, 1]) { g.fillStyle = c2; g.beginPath(); g.moveTo(mx - 1.6, my + sgn * mry * 1.05); g.lineTo(mx, my + sgn * (mry * 1.05 + 2.6)); g.lineTo(mx + 1.6, my + sgn * mry * 1.05); g.fill(); }
    for (const [cx0, cy0] of [[fx, fy], [fx + fw, fy], [fx, fy + fh], [fx + fw, fy + fh]]) { g.fillStyle = c2; g.beginPath(); g.ellipse(cx0, cy0, Math.min(fw * .16, 7), Math.min(fh * .2, 5), 0, 0, 7); g.fill(); g.fillStyle = rgba(acc, .9); g.beginPath(); g.ellipse(cx0, cy0, Math.min(fw * .08, 3.5), Math.min(fh * .1, 2.5), 0, 0, 7); g.fill(); }
    g.restore();
    const wear = g.createRadialGradient(mx, my, 1, mx, my, Math.max(W, D) * .7); wear.addColorStop(0, 'rgba(255,248,236,.1)'); wear.addColorStop(1, 'rgba(60,30,20,.12)'); g.fillStyle = wear; g.fillRect(1.2, -D + 1.2, W - 2.4, D - 2.4); }
  else if (o.pattern === 'stripe') { // a flat-woven dhurrie: broad soft bands across its width, a thin pinstripe between
    const n = Math.max(3, Math.round(D / 7)); for (let i = 0; i < n; i++) { const y = -D + 2 + (i + .5) * (D - 4) / n; g.fillStyle = rgba(c2, .55); g.fillRect(2, y - 1.6, W - 4, 3.2); g.fillStyle = rgba(c2, .3); g.fillRect(2, y + 3, W - 4, .5); } }
  else if (!o.pattern) { // a plain wool rug: an inner border band, a soft weave and a little wear, so it never reads as a blank panel
    g.strokeStyle = rgba(c2, .7); g.lineWidth = 1; g.strokeRect(4.5, -D + 4.5, W - 9, D - 9); g.strokeStyle = rgba(shade(c, 1.12), .6); g.lineWidth = .4; g.strokeRect(6, -D + 6, W - 12, D - 12);
    for (let y = -D + 3; y < -2; y += 1.6) { g.fillStyle = rgba(shade(c, (y * 7 | 0) % 2 ? .96 : 1.03), .5); g.fillRect(2, y, W - 4, .6); }
    const R = g.createRadialGradient(W / 2, -D / 2, 2, W / 2, -D / 2, Math.max(W, D) / 1.4); R.addColorStop(0, rgba(shade(c, 1.06), .35)); R.addColorStop(1, rgba(shade(c, .9), .25)); g.fillStyle = R; g.fillRect(2, -D + 2, W - 4, D - 4); }
  else if (o.pattern === 'zebra') { g.fillStyle = '#1d1a1c'; for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(3 + i * W / 9, -D + 2); g.quadraticCurveTo(6 + i * W / 9, -D / 2, 2 + i * W / 9, -2); g.lineTo(4 + i * W / 9, -2); g.quadraticCurveTo(8 + i * W / 9, -D / 2, 5 + i * W / 9, -D + 2); g.fill(); } }
  for (let x = 1; x < W; x += 1.4) { g.fillStyle = shade(c2, 1.2); g.fillRect(x, -D - 1, .4, 1); g.fillRect(x, 0, .4, 1); }
}
function plant(g, o) { // potted plants, drawn leaf by leaf, lit from the upper left
  const s = o.scale || 1, kind = o.kind || 'palm', potC = o.pot || '#ece6da'; shadow(g, 5, -1, 6.5, 2.2, .24);
  // a glazed pot: rounded belly, a rolled rim, soil showing
  g.fillStyle = hgradFill(g, 1, 9, shade(potC, 1.06), shade(potC, .74)); g.beginPath(); g.moveTo(1.2, -8.2); g.quadraticCurveTo(.4, -3, 2.4, 0); g.lineTo(7.6, 0); g.quadraticCurveTo(9.6, -3, 8.8, -8.2); g.closePath(); g.fill();
  g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(2.2, -7, .7, 5);
  fillEll(g, 5, -8.4, 4.3, 1.25, shade(potC, 1.1)); fillEll(g, 5, -8.3, 3.5, .85, '#4a3428');
  const leafG = (x0, y0, x1, y1, base) => { const G = g.createLinearGradient(x0, y0, x1, y1); G.addColorStop(0, shade(base, 1.25)); G.addColorStop(1, shade(base, .78)); return G; };
  if (kind === 'palm' || kind === 'fern') {
    const fern = kind === 'fern', n = fern ? 13 : 7;
    for (let i = 0; i < n; i++) {
      const t = (i + .5) / n, a = -Math.PI / 2 + (t - .5) * (fern ? 3.3 : 2.5), L = (fern ? 10 + hash(i, 2, 3) * 4 : 20 + hash(i, 2, 3) * 7) * s, droop = fern ? 9 : 10;
      const ex = 5 + Math.cos(a) * L, ey = -9 + Math.sin(a) * L * .55 + droop * Math.abs(Math.cos(a)), cx = 5 + Math.cos(a) * L * .45, cy = -9 + Math.sin(a) * L * .85;
      const col = i % 3 === 0 ? '#4f8c44' : i % 3 === 1 ? '#3f7a3a' : '#5c9a4c';
      g.strokeStyle = shade(col, .8); g.lineWidth = .45; g.beginPath(); g.moveTo(5, -9); g.quadraticCurveTo(cx, cy, ex, ey); g.stroke();
      const steps = fern ? 9 : 11; // leaflets along the frond
      for (let k = 1; k < steps; k++) { const u = k / steps, px = (1 - u) * (1 - u) * 5 + 2 * (1 - u) * u * cx + u * u * ex, py = (1 - u) * (1 - u) * -9 + 2 * (1 - u) * u * cy + u * u * ey;
        const tx = 2 * (1 - u) * (cx - 5) + 2 * u * (ex - cx), ty = 2 * (1 - u) * (cy + 9) + 2 * u * (ey - cy), tl = Math.hypot(tx, ty) || 1, nx = -ty / tl, ny = tx / tl, ll = (fern ? 1.5 : 3.4) * (1 - u * .5) * s;
        g.strokeStyle = k % 2 ? shade(col, 1.12) : col; g.lineWidth = fern ? .55 : .7;
        for (const sg of [-1, 1]) { g.beginPath(); g.moveTo(px, py); g.lineTo(px + nx * ll * sg + tx / tl * ll * .6, py + ny * ll * sg + ty / tl * ll * .6 + ll * .35); g.stroke(); } }
    }
  } else if (kind === 'fiddle') {
    g.strokeStyle = '#6a5040'; g.lineWidth = .9; g.beginPath(); g.moveTo(5, -9); g.quadraticCurveTo(4.4, -20, 5.4, -31 * s); g.stroke();
    const leaves = 9; for (let i = 0; i < leaves; i++) {
      const y = -12 - i * (19 * s / leaves), side = i % 2 ? 1 : -1, x = 5 + side * .4, ang = side * (.95 + hash(i, 4, 1) * .55) - Math.PI / 2, Lf = (5.6 + hash(i, 5, 1) * 1.6) * (1 - i / leaves * .35);
      const base = i % 3 === 0 ? '#3f7a3a' : i % 3 === 1 ? '#4c8a44' : '#356c34';
      g.save(); g.translate(x, y); g.rotate(ang + Math.PI / 2);
      g.fillStyle = leafG(-2, -Lf, 2, 0, base); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-2.4, -Lf * .25, -2.6, -Lf * .55, -1.6, -Lf * .7); g.bezierCurveTo(-2.4, -Lf * .9, -1, -Lf * 1.05, 0, -Lf); g.bezierCurveTo(1, -Lf * 1.05, 2.4, -Lf * .9, 1.6, -Lf * .7); g.bezierCurveTo(2.6, -Lf * .55, 2.4, -Lf * .25, 0, 0); g.fill();
      g.strokeStyle = 'rgba(220,240,190,.45)'; g.lineWidth = .3; g.beginPath(); g.moveTo(0, -.3); g.lineTo(0, -Lf * .9); g.stroke(); g.restore();
    }
  } else if (kind === 'orchid') {
    for (const [dx, r] of [[-2.8, -.2], [2.8, .2], [0, 0]]) { g.save(); g.translate(5 + dx * .3, -9); g.rotate(r * 2); g.fillStyle = leafG(-3, -1, 3, 1, '#3d7438'); fillEll(g, dx, -.4, 3.4, 1.1, null); g.beginPath(); g.ellipse(dx, -.4, 3.4, 1.1, 0, 0, 7); g.fill(); g.restore(); }
    g.strokeStyle = '#5a6a3a'; g.lineWidth = .45; g.beginPath(); g.moveTo(5, -9); g.quadraticCurveTo(3.6, -21, 10.6, -17 * s); g.stroke();
    const fc = o.flower || '#fbf4f6', lip = o.lip || '#c84a8a';
    for (let i = 0; i < 5; i++) { const u = i / 4, x = 4.2 + u * 6.4, y = -19.5 - Math.sin(u * 2.4) * 2.6 + u * 3;
      for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2 - Math.PI / 2; fillEll(g, x + Math.cos(a) * 1.25, y + Math.sin(a) * 1.05, k === 0 ? 1 : 1.25, .95, k === 0 ? shade(fc, .95) : fc); }
      fillEll(g, x, y + .4, .6, .55, lip); fillEll(g, x - .4, y - .35, .35, .3, 'rgba(255,255,255,.95)'); }
  } else if (kind === 'olive') {
    g.strokeStyle = '#7a6450'; g.lineWidth = .9; g.beginPath(); g.moveTo(5, -9); g.bezierCurveTo(4, -15, 6.5, -18, 5, -24); g.stroke();
    for (let i = 0; i < 70; i++) { const a = hash(i, 1, 8) * 7, r = hash(i, 2, 8), x = 5 + Math.cos(a) * r * 7, y = -27 + Math.sin(a) * r * 5.5; g.save(); g.translate(x, y); g.rotate(a); fillEll(g, 0, 0, 1.4, .45, i % 3 ? '#8aa07a' : '#a8b894'); g.restore(); }
  }
}
function chandelier(g, o) { // hangs from the ceiling: drawn high above its footprint
  const W = 26, y0 = -(o.hang || 40), sheet = o.sheet;
  // the chain rises out of the top of the picture toward the ceiling, fading as it goes, so it reads as hung, not floating
  { const C = g.createLinearGradient(0, y0 - 70, 0, y0 - 4); C.addColorStop(0, 'rgba(168,148,106,0)'); C.addColorStop(1, 'rgba(168,148,106,.9)'); g.strokeStyle = C; g.lineWidth = .7; g.beginPath(); g.moveTo(W / 2, y0 - 70); g.lineTo(W / 2, y0 - 4); g.stroke(); fillEll(g, W / 2, y0 - 4, 1.4, 1, '#d8b04a'); }
  if (sheet) { // bagged in linen: gathered and tied at the top, bulging over the arms, a ragged hem with a few crystals showing below
    const cx = W / 2, t = y0 - 6;
    for (let i = 0; i < 5; i++) { const x = cx - 7 + i * 3.5; g.fillStyle = 'rgba(230,244,255,.85)'; g.fillRect(x - .2, y0 + 9, .4, 1.8 + (i % 2)); fillEll(g, x, y0 + 11.2 + (i % 2), .4, .55, 'rgba(255,255,255,.95)'); }
    g.fillStyle = vgradFill(g, t, y0 + 11, '#fbf9f4', '#ddd8cc'); g.beginPath(); g.moveTo(cx - 1.2, t); g.quadraticCurveTo(cx - 6, t + 3, cx - 11, y0 + 3); g.quadraticCurveTo(cx - 12.4, y0 + 7, cx - 10, y0 + 10);
    for (let i = 0; i <= 8; i++) { const x = cx - 10 + i * 2.5; g.lineTo(x, y0 + 10 + (i % 2 ? 1.4 : 0) + hash(i, 3, 5) * .8); }
    g.quadraticCurveTo(cx + 12.4, y0 + 7, cx + 11, y0 + 3); g.quadraticCurveTo(cx + 6, t + 3, cx + 1.2, t); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(180,170,155,.55)'; g.lineWidth = .3; for (const k of [-.7, -.35, 0, .35, .7]) { g.beginPath(); g.moveTo(cx + k * 2, t + 1.5); g.quadraticCurveTo(cx + k * 13, y0 + 3, cx + k * 12, y0 + 10.4); g.stroke(); }
    g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.moveTo(cx - 2, t + 2); g.quadraticCurveTo(cx - 8, y0 + 2, cx - 7, y0 + 8); g.lineTo(cx - 5.6, y0 + 8); g.quadraticCurveTo(cx - 6, y0 + 2, cx - 1, t + 2.4); g.fill();
    g.fillStyle = '#c8b898'; g.fillRect(cx - 1.6, t - .4, 3.2, 1); g.strokeStyle = '#c8b898'; g.lineWidth = .35; g.beginPath(); g.moveTo(cx, t); g.quadraticCurveTo(cx + 2.6, t - .6, cx + 2.2, t + 2.6); g.moveTo(cx, t); g.quadraticCurveTo(cx - 2.4, t - .4, cx - 1.6, t + 2.2); g.stroke(); return; }
  { const R = g.createRadialGradient(W / 2, y0, 1, W / 2, y0, 14); R.addColorStop(0, 'rgba(255,236,190,.45)'); R.addColorStop(1, 'rgba(255,236,190,0)'); g.fillStyle = R; g.fillRect(W / 2 - 14, y0 - 14, 28, 28); }
  g.fillStyle = '#d8b04a'; g.fillRect(W / 2 - .7, y0 - 4, 1.4, 9); fillEll(g, W / 2, y0 + 6, 1.6, 2, '#e8c86a');
  g.strokeStyle = '#d8b04a'; g.lineWidth = .8; g.beginPath(); g.ellipse(W / 2, y0 + 2, 10, 3, 0, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.ellipse(W / 2, y0 - 1, 6, 2, 0, 0, Math.PI * 2); g.stroke();
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, x = W / 2 + Math.cos(a) * 9.5, y = y0 + 2 + Math.sin(a) * 2.8; g.fillStyle = 'rgba(230,244,255,.85)'; g.fillRect(x - .25, y + .4, .5, 2.2); fillEll(g, x, y + 2.8, .45, .6, 'rgba(255,255,255,.9)'); }
  for (let i = 0; i < 7; i++) { const x = W / 2 - 10 + i * 20 / 6, y = y0 + 2 + Math.sin(i / 6 * Math.PI) * 3; g.fillStyle = '#f4f0e6'; g.fillRect(x - .4, y - 3, .8, 3); fillEll(g, x, y - 3.6, .5, .8, '#ffe6a8'); g.fillStyle = 'rgba(220,240,255,.8)'; g.fillRect(x - .2, y + .4, .4, 1.4); }
}
function barre(g, o) { const W = o.w * TS; g.fillStyle = '#d8c8a8'; g.fillRect(0, -16, W, 1.4); g.fillStyle = '#c9ccd2'; for (let x = 2; x < W; x += W / 3) g.fillRect(x, -16, .8, 6); }
function easel(g, o) { shadow(g, 6, -1, 6, 2, .2); g.strokeStyle = '#a8845a'; g.lineWidth = 1; g.beginPath(); g.moveTo(2, 0); g.lineTo(6, -30); g.lineTo(10, 0); g.moveTo(6, -30); g.lineTo(6, -2); g.stroke(); g.fillStyle = '#f6f2ea'; g.fillRect(0, -26, 12, 14); const cs = o.colors || ['#7fb6d6', '#f2c6d2', '#e8c070', '#3d7a3a']; for (let i = 0; i < 20; i++) { g.fillStyle = cs[i % cs.length]; g.fillRect(1 + hash(i, 1, 4) * 10, -25 + hash(i, 2, 4) * 12, 2, 1.2); } g.fillStyle = '#a8845a'; g.fillRect(-1, -12, 14, 1); }
function trunk(g, o) { const W = o.w * TS; shadow(g, W / 2 + 2, -1, W / 2 + 2, 2, .2); box(g, 0, -9, W, 9, '#8a5a3a', o.c || '#6a4028', 5); g.fillStyle = '#d8b04a'; g.fillRect(0, -9, W, .7); g.fillRect(W / 2 - 1, -7, 2, 2); }
function suitcase(g, o) { if (o.open) { const c = o.c || '#c8a070'; shadow(g, 9, -1, 10, 2, .2); // open on the floor, lid against the wall, clothes spilling over the side
    g.fillStyle = shade(c, .82); rrect(g, 2, -15, 14, 9, 1); g.fill(); g.fillStyle = '#e8dcc8'; g.fillRect(3, -14, 12, 7); g.fillStyle = rgba(shade(c, .6), .5); g.fillRect(3, -10.6, 12, .4);
    g.fillStyle = c; rrect(g, 1, -6.5, 16, 6.5, 1); g.fill(); g.fillStyle = '#efe6d6'; g.fillRect(2, -6, 14, 2);
    (o.clothes || ['#f7f3ec', '#cfdcea', '#e8c8d0', '#1d1a1c']).forEach((cc, i) => { g.fillStyle = cc; g.beginPath(); const x = 2.5 + i * 3.3; g.moveTo(x, -6); g.quadraticCurveTo(x + 2, -8.2 + (i % 2), x + 4, -6); g.lineTo(x + 3.6, -4.6); g.lineTo(x + .4, -4.6); g.fill(); });
    g.fillStyle = '#cfdcea'; g.beginPath(); g.moveTo(15, -5.4); g.quadraticCurveTo(19, -4, 18.4, 0); g.lineTo(16.2, .2); g.quadraticCurveTo(16.6, -3, 14.6, -4); g.fill(); g.fillStyle = shade(c, .65); g.fillRect(1, -1.2, 16, .5); return; }
  shadow(g, 6, -1, 6, 1.6, .18); g.fillStyle = o.c || '#c8a070'; rrect(g, 0, -6, 12, 6, 1); g.fill(); g.fillStyle = shade(o.c || '#c8a070', .7); g.fillRect(0, -3.4, 12, .5); g.fillRect(5, -7.4, 2, 1.4); }
function safe(g, o) { shadow(g, 6, -1, 6, 2, .2); box(g, 0, -12, 12, 12, '#5a5a62', '#3a3a42', 4); fillEll(g, 6, -6, 2.4, 2.4, '#c9ccd2'); fillEll(g, 6, -6, 1, 1, '#2a2a32'); }
function clutter(g, o) { // clothes dropped where they were taken off: a dress, a cardigan, heels, a hat, a bikini, a glass, a paperback
  const W = o.w * TS, D = o.d * TS, seed = o.seed || 4, cols = o.clothes || ['#f2ece2', '#1d1a1c', '#cfdcea', '#e8c8d0', '#d8b04a'];
  const kinds = o.shoes === true ? ['heels'] : ['dress', 'cardigan', 'heels', 'dress', 'hat', 'bikini', 'glass', 'book'];
  const cloth = (c, path) => { g.fillStyle = 'rgba(60,40,40,.12)'; g.save(); g.translate(.8, 1.2); path(); g.fill(); g.restore(); g.fillStyle = vgradFill(g, -6, 6, shade(c, 1.08), shade(c, .84)); path(); g.fill(); g.strokeStyle = rgba(shade(c, .62), .55); g.lineWidth = .35; path(); g.stroke(); };
  for (let i = 0; i < (o.n || 5); i++) {
    const x = hash(i, seed, 1) * (W - 10) + 5, y = -D + hash(i, seed, 2) * (D - 6) + 5, c = cols[i % cols.length], kind = kinds[Math.floor(hash(i, seed, 3) * kinds.length)], rot = (hash(i, seed, 5) - .5) * 1.4;
    g.save(); g.translate(x, y); g.rotate(rot);
    if (kind === 'dress') { // laid flat: straps, bodice, a flared skirt with a fold
      cloth(c, () => { g.beginPath(); g.moveTo(-1.8, -4.6); g.lineTo(-1.2, -2.6); g.quadraticCurveTo(-2.2, -.6, -4.6, 3.6); g.quadraticCurveTo(0, 5, 4.8, 3.4); g.quadraticCurveTo(2.2, -.6, 1.2, -2.6); g.lineTo(1.8, -4.6); g.lineTo(1, -4.6); g.lineTo(.4, -2.8); g.lineTo(-.4, -2.8); g.lineTo(-1, -4.6); g.closePath(); });
      g.strokeStyle = rgba(shade(c, .66), .5); g.lineWidth = .3; g.beginPath(); g.moveTo(-.4, -1); g.quadraticCurveTo(-.8, 1.4, -1.6, 3.8); g.moveTo(.8, -.6); g.quadraticCurveTo(1.4, 1.6, 2.4, 3.6); g.stroke(); }
    else if (kind === 'cardigan') { // crumpled, one sleeve flung out
      cloth(c, () => { g.beginPath(); g.moveTo(-3, -2.4); g.quadraticCurveTo(0, -3.6, 3, -2.4); g.lineTo(3.4, 2.4); g.quadraticCurveTo(0, 3.4, -3.4, 2.4); g.closePath(); g.moveTo(3, -2); g.quadraticCurveTo(6, -1, 7, 1.6); g.lineTo(6, 2.4); g.quadraticCurveTo(5, .4, 3.2, .2); g.moveTo(-3, -2); g.quadraticCurveTo(-4.6, .4, -3.8, 3); g.lineTo(-3, 2.6); g.closePath(); });
      g.strokeStyle = rgba(shade(c, .6), .5); g.lineWidth = .3; g.beginPath(); g.moveTo(0, -3); g.lineTo(.2, 2.8); g.stroke(); for (let k = 0; k < 3; k++) fillEll(g, .7, -1.6 + k * 1.6, .25, .25, '#f4ecd8'); }
    else if (kind === 'heels') { const hc = ['#c8283a', '#1d1a1c', '#d8b04a', '#e8c8d0'][i % 4]; // a pair of stilettos, one fallen over
      for (const [dx, dy, r] of [[-1.6, 0, 0], [1.8, .8, .5]]) { g.save(); g.translate(dx, dy); g.rotate(r); g.fillStyle = hc; g.beginPath(); g.moveTo(-2.6, .4); g.quadraticCurveTo(-2.6, -1.2, -1, -1.2); g.lineTo(2.2, -.2); g.quadraticCurveTo(2.8, .4, 2.2, .6); g.closePath(); g.fill(); g.fillRect(-2.5, .4, .45, 1.8); g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(-1.2, -.9, 2, .3); g.restore(); } }
    else if (kind === 'hat') { const hc = '#e8d0a0'; fillEll(g, .6, .8, 5, 2.4, 'rgba(60,40,40,.1)'); fillEll(g, 0, 0, 5, 2.4, hc); fillEll(g, 0, -.6, 2.4, 1.6, shade(hc, 1.06)); g.fillStyle = c === '#1d1a1c' ? '#1d1a1c' : '#2a3a5a'; g.fillRect(-2.4, -.2, 4.8, .7); g.strokeStyle = rgba(shade(hc, .7), .5); g.lineWidth = .25; for (let k = 0; k < 5; k++) { g.beginPath(); g.ellipse(0, 0, 3 + k * .45, 1.4 + k * .22, 0, 0, 7); g.stroke(); } }
    else if (kind === 'bikini') { g.fillStyle = c; for (const sx of [-1.6, 1.6]) { g.beginPath(); g.moveTo(sx - 1.4, -1); g.lineTo(sx, -3); g.lineTo(sx + 1.4, -1); g.closePath(); g.fill(); } g.beginPath(); g.moveTo(-2, 1.2); g.lineTo(2, 1.2); g.lineTo(0, 3.2); g.closePath(); g.fill(); g.strokeStyle = shade(c, .7); g.lineWidth = .25; g.beginPath(); g.moveTo(-3, -1); g.lineTo(3, -1); g.stroke(); }
    else if (kind === 'glass') glass(g, 0, 0);
    else { g.fillStyle = 'rgba(60,40,40,.12)'; g.fillRect(-2.4, .2, 5.6, 1); g.fillStyle = ['#2a4a7a', '#c84a4a', '#f2ece2'][i % 3]; g.beginPath(); g.moveTo(-3, .6); g.lineTo(0, -1.2); g.lineTo(3, .6); g.lineTo(0, 1.2); g.closePath(); g.fill(); g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = .3; g.beginPath(); g.moveTo(0, -1.2); g.lineTo(0, 1.2); g.stroke(); }
    g.restore();
  }
}
function boxes(g, o) { // a stack of lidded boxes (hatboxes, linen boxes); or wooden crates if that's what they are
  const crate = /crate|case|oars|firewood|peach|corn|apple|rosé|champagne/i.test(o.name || ''), pal = o.colors || (crate ? ['#c89a68', '#b88a5a'] : ['#f2e4e4', '#dfe8f0', '#f4ecd8']);
  shadow(g, 7, 0, 7, 2, .22);
  if (crate) { for (const [x, y, w, h] of [[0, -7, 9, 7], [8, -6, 7, 6], [2, -13, 8, 6]]) { const c = pal[(x + y) & 1]; box(g, x, y, w, h, shade(c, 1.12), c, 2.4); g.fillStyle = rgba(shade(c, .6), .7); for (let k = 1; k < 3; k++) g.fillRect(x, y + k * h / 3, w, .35); g.fillRect(x + .6, y, .5, h); g.fillRect(x + w - 1.1, y, .5, h); } return; }
  [[0, -6.4, 8.4, 6.4, 0], [8.6, -5.4, 6.6, 5.4, 1], [1.4, -12, 6.8, 5.4, 2]].forEach(([x, y, w, h, i]) => { const c = pal[i % pal.length];
    if (i === 2) { g.fillStyle = vgradFill(g, y, y + h, shade(c, 1.05), shade(c, .86)); g.fillRect(x, y, w, h); fillEll(g, x + w / 2, y, w / 2, 1.3, shade(c, 1.12)); fillEll(g, x + w / 2, y + h, w / 2, 1.3, shade(c, .84)); g.fillStyle = rgba(shade(c, .7), .6); for (let k = x + 1; k < x + w; k += 1.6) g.fillRect(k, y + .6, .5, h - .6); g.fillStyle = '#c86a7a'; g.fillRect(x, y + h * .45, w, .7); return; } // a striped hatbox
    box(g, x, y, w, h, shade(c, 1.1), c, 2.2); g.fillStyle = shade(c, 1.15); g.fillRect(x - .3, y - 2.4, w + .6, 1.6); g.fillStyle = rgba(shade(c, .7), .5); g.fillRect(x - .3, y - .8, w + .6, .4);
    g.fillStyle = i ? '#9ab0c8' : '#c8a040'; g.fillRect(x + w / 2 - .3, y - 2.4, .6, h + 2.4); });
}
function djBooth(g, o) { const W = o.w * TS; shadow(g, W / 2 + 2, -1, W / 2 + 2, 2.4, .26); box(g, 0, -16, W, 16, '#2a2628', '#1a1618', 7); g.fillStyle = '#ff4fa0'; g.fillRect(0, -3, W, .8); [[W * .3], [W * .7]].forEach(([x]) => { fillEll(g, x, -19.5, 3.6, 1.6, '#3a3638'); fillEll(g, x, -19.5, 2.8, 1.2, '#1a1414'); fillEll(g, x, -19.5, .6, .3, '#ff4fa0'); }); g.fillStyle = '#6a6668'; g.fillRect(W / 2 - 2.4, -21, 4.8, 3); }
function pew(g, o) { const W = o.w * TS, c = wood(o, 'oak'); shadow(g, W / 2 + 2, -1, W / 2 + 2, 2, .2);
  if (o.facing === 'up') { // seen from behind: the seat, then the high back toward you (the congregation faces the altar)
    g.fillStyle = shade(c, 1.05); g.fillRect(0, -14, W, 6); if (o.velvet) { g.fillStyle = o.velvet; g.fillRect(.5, -13.5, W - 1, 4); }
    box(g, 0, -9, W, 9, shade(c, 1.12), shade(c, .82), 2); g.fillStyle = shade(c, .75); g.fillRect(1, -1, 1.4, 1); g.fillRect(W - 2.4, -1, 1.4, 1); return; }
  box(g, 0, -16, W, 7, shade(c, 1.1), c, 2); g.fillStyle = shade(c, .9); g.fillRect(0, -9, W, 3); g.fillRect(1, -6, 1.4, 6); g.fillRect(W - 2.4, -6, 1.4, 6); if (o.velvet) { g.fillStyle = o.velvet; g.fillRect(.5, -10, W - 1, 1.6); } }
function pastryCase(g, o) { const W = o.w * TS; shadow(g, W / 2 + 2, -1, W / 2 + 2, 2, .2); box(g, 0, -14, W, 14, '#e8e4dc', o.c || '#7fa8a0', 6); g.fillStyle = 'rgba(220,240,245,.55)'; g.fillRect(1, -24, W - 2, 10); g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = .4; g.strokeRect(1, -24, W - 2, 10); for (let i = 0; i < W / 4; i++) fillEll(g, 3 + i * 4, -15.5, 1.6, .9, ['#d8a04a', '#f7c6d6', '#8a5a3a', '#f4ead8'][i % 4]); for (let i = 0; i < W / 5; i++) fillEll(g, 3 + i * 5, -20.5, 1.6, .9, ['#e8506a', '#f6d26a', '#d8a04a'][i % 3]); }
function guitar(g, o) { fillEll(g, 3, -5, 3, 4, '#b8783a'); fillEll(g, 3, -10, 2.2, 2.6, '#b8783a'); fillEll(g, 3, -6, 1, 1, '#2a1a10'); g.fillStyle = '#4a2a1a'; g.fillRect(2.5, -22, 1, 12); }
function hammockIn(g, o) { const W = o.w * TS; if (o.posts !== false) { g.fillStyle = shade(wood(o, 'teak'), .9); g.fillRect(-1, -24, 2.4, 24); g.fillRect(W - 1.4, -24, 2.4, 24); fillEll(g, .2, -24.5, 1.6, .8, shade(wood(o, 'teak'), 1.2)); fillEll(g, W - .2, -24.5, 1.6, .8, shade(wood(o, 'teak'), 1.2)); } g.strokeStyle = '#d8c8a8'; g.lineWidth = .6; g.beginPath(); g.moveTo(0, -18); g.quadraticCurveTo(W / 2, -2, W, -18); g.stroke(); g.fillStyle = o.c || '#e8d8b8'; g.beginPath(); g.moveTo(3, -14); g.quadraticCurveTo(W / 2, 0, W - 3, -14); g.quadraticCurveTo(W / 2, -6, 3, -14); g.fill(); g.fillStyle = 'rgba(200,80,90,.55)'; for (let x = 5; x < W - 4; x += 3) g.fillRect(x, -9 + Math.abs(x - W / 2) * .2, 1, 2); }
function lightStudio(g, o) { shadow(g, 5, -1, 5, 1.6, .2); g.strokeStyle = '#2a2628'; g.lineWidth = .7; g.beginPath(); g.moveTo(1, 0); g.lineTo(5, -6); g.lineTo(9, 0); g.moveTo(5, -6); g.lineTo(5, -26); g.stroke(); g.strokeStyle = '#f4f0e8'; g.lineWidth = 1.4; g.beginPath(); g.arc(5, -30, 4.4, 0, 7); g.stroke(); g.fillStyle = 'rgba(255,250,235,.6)'; g.beginPath(); g.arc(5, -30, 3.4, 0, 7); g.fill(); }
function telephone(g, o) { smallTable(g, { w: 1, d: 1, round: true, c: o.c || '#f4f0e8', things: ['phone'] }); }
function trophyShelf(g, o) { bookshelf(g, { ...o, trophies: true, h: o.h || 24 }); }
function floorLamp(g, o) { shadow(g, 4, -1, 4, 1.4, .2); g.fillStyle = '#d8b04a'; g.fillRect(3.6, -30, .8, 30); fillEll(g, 4, -.5, 3, 1, '#c8a040'); g.fillStyle = vgradFill(g, -38, -30, '#fbf2e0', '#e8d4b4'); g.beginPath(); g.moveTo(1, -38); g.lineTo(7, -38); g.lineTo(9, -30); g.lineTo(-1, -30); g.closePath(); g.fill(); }
function radio(g, o) { smallTable(g, { w: 1, d: 1, c: o.c || wood(o, 'walnut'), things: [] }); g.fillStyle = '#8a5a3a'; rrect(g, 3, -18.5, 10, 6, 2); g.fill(); g.fillStyle = '#e8d8b8'; rrect(g, 4, -17.6, 5, 4, 1.4); g.fill(); fillEll(g, 11, -15.6, .8, .8, '#d8b04a'); }
function clothesPile(g, o) { clutter(g, { ...o, n: o.n || 6 }); }

// ---- small things that hide something (they catch the light now and then) ----
function secretThing(g, o) {
  const k = o.kind || 'box', c = o.c;
  if (k === 'floorboard') { g.fillStyle = '#8a6040'; g.fillRect(1, -4, 14, 3); g.fillStyle = '#a87850'; g.fillRect(1, -4.6, 14, .8); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(1, -1.4, 14, 1); g.fillStyle = '#fbf8f2'; g.fillRect(9, -2.4, 3, 1.2); return; }
  if (k === 'garment_bag') { g.fillStyle = '#d8b04a'; g.fillRect(6, -34, 1, 2); g.fillStyle = 'rgba(250,250,252,.95)'; rrect(g, 3, -32, 7, 28, 2); g.fill(); g.strokeStyle = 'rgba(190,190,200,.8)'; g.lineWidth = .3; g.stroke(); g.fillStyle = 'rgba(255,255,255,.6)'; g.fillRect(4, -30, 1.4, 24); g.strokeStyle = '#c9ccd2'; g.beginPath(); g.moveTo(6.5, -31); g.lineTo(6.5, -6); g.stroke(); return; }
  if (k === 'letters') { for (let i = 0; i < 4; i++) { g.fillStyle = ['#fbf6ea', '#f6efe0', '#fbf8f2', '#efe6d4'][i]; g.save(); g.translate(4 + i * 1.6, -3 - i * .7); g.rotate((i - 1.5) * .15); g.fillRect(-3, -2, 6, 4); g.restore(); } g.strokeStyle = '#c8283a'; g.lineWidth = .4; g.beginPath(); g.moveTo(2, -4); g.lineTo(10, -3); g.stroke(); return; }
  if (k === 'file') { g.fillStyle = '#d8b878'; g.fillRect(2, -4, 10, 4); g.fillStyle = '#c8a868'; g.fillRect(2, -4.8, 4, 1); g.fillStyle = '#3a2a20'; g.font = '2.2px Georgia'; g.fillText(o.label || 'Taxes', 4, -1.4); return; }
  if (k === 'polaroids') { for (let i = 0; i < 3; i++) { g.save(); g.translate(5 + i * 3, -2); g.rotate((i - 1) * .3); g.fillStyle = '#fbf8f2'; g.fillRect(-2, -2.4, 4, 4.6); g.fillStyle = ['#7a6a8a', '#c8a080', '#4a5a7a'][i]; g.fillRect(-1.5, -1.9, 3, 3); g.restore(); } return; }
  if (k === 'ballet_bag') { g.fillStyle = c || '#f2c8c8'; rrect(g, 2, -7, 11, 6, 2); g.fill(); g.strokeStyle = shade(c || '#f2c8c8', .7); g.lineWidth = .5; g.beginPath(); g.arc(7.5, -7, 3, Math.PI, 0); g.stroke(); g.fillStyle = '#fbf6ea'; g.fillRect(9, -8, 3, 2); return; }
  if (k === 'swim_bag') { g.fillStyle = c || '#2f5a8a'; rrect(g, 2, -6, 11, 5.4, 2); g.fill(); g.fillStyle = '#fbf6ea'; g.fillRect(9, -7, 3, 2); return; }
  if (k === 'box') { g.fillStyle = c || '#e8d8c0'; g.fillRect(3, -5, 9, 5); g.fillStyle = shade(c || '#e8d8c0', 1.1); g.fillRect(2.6, -6, 9.8, 1.4); return; }
  if (k === 'tiffany') { g.fillStyle = '#7fd2c8'; g.fillRect(5, -4, 5, 4); g.fillStyle = '#ffffff'; g.fillRect(7.1, -4, .8, 4); g.fillRect(5, -2.4, 5, .6); return; }
  if (k === 'receipts') { for (let i = 0; i < 5; i++) { g.fillStyle = '#fbf8f2'; g.save(); g.translate(5 + i * 1.3, -2); g.rotate((i - 2) * .25); g.fillRect(-1.2, -3, 2.4, 4); g.restore(); } return; }
  if (k === 'lipstick') { g.fillStyle = '#d8b04a'; g.fillRect(7, -2.4, 1.2, 2.4); g.fillStyle = '#c8283a'; g.fillRect(7.1, -3.4, 1, 1); return; }
  if (k === 'bracelet') { g.strokeStyle = '#f0f2f4'; g.lineWidth = .7; g.beginPath(); g.ellipse(7.5, -1.4, 2.4, 1, 0, 0, 7); g.stroke(); fillEll(g, 6, -1.6, .5, .5, '#cfe6ff'); return; }
  if (k === 'shoes') { fillEll(g, 5, -1.2, 2.4, 1, c || '#f2e8d8'); fillEll(g, 10, -1.2, 2.4, 1, c || '#f2e8d8'); return; }
  if (k === 'record') { fillEll(g, 7.5, -2, 4, 1.6, '#1a1414'); fillEll(g, 7.5, -2, 1.2, .5, '#c8283a'); return; }
  if (k === 'drawer') { g.fillStyle = '#6a4a33'; g.fillRect(2, -5, 11, 5); g.fillStyle = '#d8b04a'; g.fillRect(7, -3, 1.4, .8); return; }
  if (k === 'investigator') { g.fillStyle = '#c8a878'; g.fillRect(2, -5, 11, 5); g.fillStyle = '#a88858'; g.fillRect(2, -5.8, 5, 1); g.fillStyle = '#fbf8f2'; g.fillRect(4, -6.4, 7, 1); return; }
  if (k === 'bracelet_friend') { g.strokeStyle = '#f4a0b8'; g.lineWidth = .6; g.beginPath(); g.ellipse(7.5, -1.4, 2.2, .9, 0, 0, 7); g.stroke(); return; }
}
function garmentBag(g, o) { // a garment bag hung on a little chrome stand (on its own on the floor it would make no sense)
  if (o.stand !== false) { shadow(g, 6, -1, 6, 1.6, .2); g.fillStyle = '#c9ccd2'; g.fillRect(1, -38, .9, 38); g.fillRect(11, -38, .9, 38); g.fillRect(.5, -38.5, 12, 1.1); g.fillRect(-.5, -.8, 4, .8); g.fillRect(9.5, -.8, 4, .8); }
  g.save(); g.translate(1, -4); secretThing(g, { kind: 'garment_bag' }); g.restore(); }

// ---- wall decor (painted on the wall face; x, y in wall-face units: y = height above the floor line) ----
// A wall face is two tiles (32 units) high; its top FACE_CAP units are the wall's thickness seen from
// above, so everything that hangs must fit in the FACE units below that.
export const FACE_CAP = 6, FACE = 32 - FACE_CAP;
export function wallDecor(g, d, X, floorY) {
  const t = d.t, w = (d.w || 1) * TS;
  if (NATURE_WALL[t]) return NATURE_WALL[t](g, d, X, floorY); // NATURE: crafts on the wall (furniture-nature.js)
  if (t === 'painting' || t === 'portrait') { const isP = t === 'portrait' || d.style === 'portrait', W = d.pw || (isP ? 12 : 16), H = d.ph || (isP ? 16 : 11), cx = X + w / 2, y = Math.min(floorY - 4 - H, Math.max(floorY - FACE + 1.5, floorY - (d.h ?? 13) - H)); /* always inside the wall face, never above it */ g.fillStyle = 'rgba(30,20,30,.25)'; g.fillRect(cx - W / 2 + 1, y + 1, W, H); g.fillStyle = d.frame || '#d8b04a'; g.fillRect(cx - W / 2 - 1.2, y - 1.2, W + 2.4, H + 2.4); const cs = d.colors || ['#7fb6d6', '#e8d8b0', '#4f8a5a', '#f2c6d2'];
    if (isP) { g.fillStyle = vgradFill(g, y, y + H, '#3a3040', '#6a5040'); g.fillRect(cx - W / 2, y, W, H); fillEll(g, cx, y + H * .42, W * .2, H * .22, d.skin || '#f0d8c0'); g.fillStyle = d.hair || '#e8c070'; g.beginPath(); g.ellipse(cx, y + H * .36, W * .26, H * .26, 0, Math.PI, 0); g.fill(); g.fillRect(cx - W * .26, y + H * .36, W * .1, H * .4); g.fillRect(cx + W * .16, y + H * .36, W * .1, H * .4); g.fillStyle = d.dress || '#f6f2ea'; g.beginPath(); g.moveTo(cx - W * .38, y + H); g.quadraticCurveTo(cx, y + H * .56, cx + W * .38, y + H); g.fill(); }
    else if (d.style === 'abstract') { g.fillStyle = '#f6f2ea'; g.fillRect(cx - W / 2, y, W, H); for (let i = 0; i < 6; i++) { g.fillStyle = cs[i % cs.length]; g.fillRect(cx - W / 2 + hash(i, 1, d.seed || 2) * W * .7, y + hash(i, 2, d.seed || 2) * H * .7, W * .3, H * .3); } }
    else if (d.style === 'poster') { g.fillStyle = d.bg || '#1d1a1c'; g.fillRect(cx - W / 2, y, W, H); fillEll(g, cx, y + H * .4, W * .2, H * .2, '#f0d8c0'); g.fillStyle = '#f6f2ea'; g.fillRect(cx - W * .35, y + H * .75, W * .7, 1); }
    else { g.fillStyle = vgradFill(g, y, y + H, cs[0], cs[1]); g.fillRect(cx - W / 2, y, W, H); g.fillStyle = cs[2]; g.beginPath(); g.moveTo(cx - W / 2, y + H); g.quadraticCurveTo(cx - W * .1, y + H * .45, cx + W / 2, y + H * .7); g.lineTo(cx + W / 2, y + H); g.fill(); fillEll(g, cx + W * .2, y + H * .3, 1.4, 1.4, '#fff4d0'); }
    return; }
  if (t === 'mirror') { const cx = X + w / 2, y = floorY - FACE + 1.5; g.fillStyle = '#d8b04a'; rrect(g, cx - 6, y, 12, 17, 5.5); g.fill(); g.fillStyle = vgradFill(g, y, y + 17, '#e4ecf0', '#9ab0be'); rrect(g, cx - 4.9, y + 1.1, 9.8, 14.8, 4.6); g.fill(); g.fillStyle = 'rgba(255,255,255,.45)'; g.fillRect(cx - 2.6, y + 3, 1, 8); return; }
  if (t === 'sconce') { const cx = X + w / 2, y = floorY - 19; g.fillStyle = '#d8b04a'; g.fillRect(cx - .5, y, 1, 4); g.fillStyle = '#fbf2e0'; g.beginPath(); g.moveTo(cx - 2, y - 3); g.lineTo(cx + 2, y - 3); g.lineTo(cx + 2.6, y + 1); g.lineTo(cx - 2.6, y + 1); g.fill(); return; }
  if (t === 'shelf') { const y = floorY - 17; g.fillStyle = '#f4f0e8'; g.fillRect(X + 2, y, w - 4, 1.4); (d.things || ['book', 'flowers', 'photo']).forEach((tt, i, a) => thing(g, tt, X + 5 + i * ((w - 10) / Math.max(1, a.length - 1)), y)); return; }
  if (t === 'bar_shelf') { g.save(); g.translate(X, floorY - 14); barShelf(g, { w: d.w || 3 }); g.restore(); return; }
  if (t === 'cross' || t === 'icon') { const cx = X + w / 2, y = floorY - 23; if (t === 'icon') { g.fillStyle = '#d8b04a'; g.fillRect(cx - 3, y, 6, 8); g.fillStyle = '#6a3a2a'; g.fillRect(cx - 2.2, y + .8, 4.4, 6.4); fillEll(g, cx, y + 3, 1.2, 1.4, '#f0d8c0'); } else { g.fillStyle = d.c || '#6a4a30'; g.fillRect(cx - .5, y, 1, 7); g.fillRect(cx - 2, y + 2, 4, 1); } return; }
  if (t === 'polaroids') { const y = floorY - 24; for (let i = 0; i < (d.n || 6); i++) { const x = X + 3 + (i % 3) * 5 + hash(i, 1, 3), yy = y + Math.floor(i / 3) * 6 + hash(i, 2, 3); g.fillStyle = '#fbf8f2'; g.fillRect(x, yy, 4, 4.6); g.fillStyle = ['#7fb6d6', '#e8c070', '#f2c6d2', '#4f8a5a'][i % 4]; g.fillRect(x + .5, yy + .5, 3, 3); } return; }
  if (t === 'sketches') { const y = floorY - 25; for (let i = 0; i < (d.n || 6); i++) { const x = X + 2 + (i % 3) * 6, yy = y + Math.floor(i / 3) * 8; g.fillStyle = '#fbf8f2'; g.fillRect(x, yy, 5, 7); g.strokeStyle = 'rgba(60,50,60,.5)'; g.lineWidth = .3; g.beginPath(); g.moveTo(x + 1, yy + 6); g.quadraticCurveTo(x + 2.5, yy + 1, x + 4, yy + 6); g.stroke(); } return; }
  if (t === 'poems') { const y = floorY - 24; for (let i = 0; i < (d.n || 5); i++) { const x = X + 2 + (i % 3) * 5 + hash(i, 4, 1) * 2, yy = y + Math.floor(i / 3) * 7 + hash(i, 5, 1) * 2; g.fillStyle = '#f8f4e8'; g.fillRect(x, yy, 4, 5.4); g.fillStyle = 'rgba(40,40,60,.5)'; for (let k = 0; k < 4; k++) g.fillRect(x + .5, yy + 1 + k * 1.1, 3 - (k % 2), .3); } return; }
  if (t === 'pointe_shoes') { const cx = X + w / 2, y = floorY - 24; g.fillStyle = '#c9ccd2'; g.fillRect(cx - .3, y, .6, 2); for (let i = 0; i < 2; i++) { g.fillStyle = '#f2c8c8'; rrect(g, cx - 2 + i * 2.4, y + 2, 1.8, 6, .8); g.fill(); } g.strokeStyle = '#f2c8c8'; g.lineWidth = .3; g.beginPath(); g.moveTo(cx, y + 1); g.lineTo(cx - 1, y + 9); g.moveTo(cx, y + 1); g.lineTo(cx + 2, y + 9); g.stroke(); return; }
  if (t === 'family_tree') { const cx = X + w / 2, y = floorY - 25; g.fillStyle = '#6a4a30'; g.fillRect(cx - 10, y, 20, 14); g.fillStyle = '#f2e8d0'; g.fillRect(cx - 9, y + 1, 18, 12); g.strokeStyle = '#6a4a30'; g.lineWidth = .3; for (let i = 0; i < 7; i++) { g.strokeRect(cx - 8 + (i % 4) * 4.4, y + 2 + Math.floor(i / 4) * 5, 3, 2.4); } return; }
  if (t === 'records_wall') { const y = floorY - 24; for (let i = 0; i < (d.n || 6); i++) { const x = X + 2 + (i % 3) * 6, yy = y + Math.floor(i / 3) * 7; g.fillStyle = ['#c8283a', '#2a4a7a', '#e8c070', '#1d1a1c', '#f2c6d2', '#3a6a4a'][i % 6]; g.fillRect(x, yy, 5.4, 5.4); fillEll(g, x + 2.7, yy + 2.7, 1.2, 1.2, '#1a1414'); } return; }
  if (t === 'trophies') { const y = floorY - 24; g.fillStyle = '#f4f0e8'; g.fillRect(X + 2, y, w - 4, 1.2); for (let i = 0; i < (d.n || 4); i++) { const x = X + 4 + i * ((w - 8) / Math.max(1, (d.n || 4) - 1)); g.fillStyle = '#d8b04a'; g.fillRect(x - .6, y - 4, 1.2, 4); fillEll(g, x, y - 5, 1.6, 1.4, '#e8c860'); } return; }
  if (t === 'medals') { const y = floorY - 24; for (let i = 0; i < (d.n || 4); i++) { const x = X + 3 + i * 3.4; g.strokeStyle = ['#c8283a', '#2a4a7a'][i % 2]; g.lineWidth = .6; g.beginPath(); g.moveTo(x - 1, y); g.lineTo(x, y + 4); g.lineTo(x + 1, y); g.stroke(); fillEll(g, x, y + 5, 1.2, 1.2, ['#d8b04a', '#c9ccd2', '#c8844a'][i % 3]); } return; }
  if (t === 'contact_sheets') { const y = floorY - 25; for (let i = 0; i < (d.n || 4); i++) { const x = X + 2 + i * 5; g.fillStyle = '#1d1a1c'; g.fillRect(x, y + (i % 2) * 2, 4.4, 6); g.fillStyle = 'rgba(220,220,220,.7)'; for (let k = 0; k < 3; k++) g.fillRect(x + .5, y + (i % 2) * 2 + .5 + k * 1.8, 3.4, 1.2); } return; }
  if (t === 'neon') { const cx = X + w / 2, y = floorY - 21; g.font = 'italic 6px Georgia'; g.textAlign = 'center'; g.fillStyle = d.c || '#ff4fa0'; g.fillText(d.text || 'Saint', cx, y); return; }
  if (t === 'stained_glass') { const cx = X + w / 2, y = floorY - 26; g.save(); g.beginPath(); g.moveTo(cx - 5, y + 22); g.lineTo(cx - 5, y + 5); g.arc(cx, y + 5, 5, Math.PI, 0); g.lineTo(cx + 5, y + 22); g.clip(); for (let yy = y; yy < y + 22; yy += 2.4) for (let xx = cx - 5; xx < cx + 5; xx += 2.4) { g.fillStyle = ['#c8284a', '#2a5ab8', '#e8b030', '#2a8a5a', '#8a3ab8'][Math.floor(hash(xx | 0, yy | 0, 7) * 5)]; g.fillRect(xx, yy, 2.4, 2.4); } g.restore(); return; }
  if (t === 'moodboard') { const cx = X + w / 2, y = floorY - 25, W = d.pw || 22, H = 13; // a linen board: fabric swatches, a sketch, a ribbon, a photograph, a pressed flower, all pinned straight
    g.fillStyle = 'rgba(30,20,30,.2)'; g.fillRect(cx - W / 2 + 1, y + 1, W, H); g.fillStyle = '#f2ead8'; g.fillRect(cx - W / 2 - 1, y - 1, W + 2, H + 2); g.fillStyle = '#e8dcc4'; g.fillRect(cx - W / 2, y, W, H);
    const sw = d.swatches || ['#f2d6dc', '#1d1a1c', '#c8a878', '#f7f3ec', '#1f2e52', '#e8b8b8'];
    sw.forEach((c, i) => { const sx = cx - W / 2 + 1.2 + (i % 3) * 3.4, sy = y + 1.2 + Math.floor(i / 3) * 4.2; g.fillStyle = c; g.fillRect(sx, sy, 3, 3.6); g.fillStyle = '#d8b04a'; g.fillRect(sx + 1.3, sy - .2, .4, .4); });
    g.fillStyle = '#fbf8f2'; g.fillRect(cx + 1, y + 1, 4.6, 6.4); g.strokeStyle = 'rgba(60,50,60,.55)'; g.lineWidth = .25; g.beginPath(); g.arc(cx + 3.3, y + 2.4, .7, 0, 7); g.moveTo(cx + 3.3, y + 3.1); g.lineTo(cx + 2, y + 6.8); g.lineTo(cx + 4.6, y + 6.8); g.closePath(); g.stroke();
    g.fillStyle = '#3a3040'; g.fillRect(cx + 6.6, y + 1.4, 3.6, 4.4); fillEll(g, cx + 8.4, y + 3, .8, .9, '#f0d8c0'); g.fillStyle = '#fbf8f2'; g.fillRect(cx + 6.6, y + 5.8, 3.6, .8);
    g.strokeStyle = '#e8a0b0'; g.lineWidth = .5; g.beginPath(); g.moveTo(cx + 1, y + 10); g.quadraticCurveTo(cx + 4, y + 8.4, cx + 7, y + 10.2); g.quadraticCurveTo(cx + 8.6, y + 11, cx + 10, y + 9.4); g.stroke(); fillEll(g, cx + 4.4, y + 11.4, .6, .5, '#d9a3b0'); return; }
  if (t === 'hat_peg') { const cx = X + w / 2, y = floorY - 24; g.fillStyle = '#d8b04a'; fillEll(g, cx, y, .6, .6, '#c8a040'); fillEll(g, cx + .3, y + 4.6, 5.4, 1.8, 'rgba(60,40,30,.15)'); fillEll(g, cx, y + 4, 5.4, 1.8, d.c || '#e8d4a4'); fillEll(g, cx, y + 2.6, 2.6, 2, shade(d.c || '#e8d4a4', .92)); g.fillStyle = d.band || '#1d1a1c'; g.fillRect(cx - 2.6, y + 3, 5.2, .6);
    if (d.scarf) { g.strokeStyle = d.scarf; g.lineWidth = .8; g.beginPath(); g.moveTo(cx + 2, y + 3.6); g.quadraticCurveTo(cx + 3.4, y + 8, cx + 2.4, y + 11); g.stroke(); } return; }
  if (t === 'ghost') { const cx = X + w / 2, W = d.pw || 16, H = d.ph || 11, y = floorY - 13 - H; // where a picture hung until it was sold: a brighter patch of unfaded wall, and the hook
    g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(cx - W / 2, y, W, H); g.fillStyle = 'rgba(255,250,240,.18)'; g.fillRect(cx - W / 2 + .6, y + .6, W - 1.2, H - 1.2); g.strokeStyle = 'rgba(120,100,80,.16)'; g.lineWidth = .4; g.strokeRect(cx - W / 2, y, W, H); g.fillStyle = 'rgba(120,100,80,.14)'; g.fillRect(cx - W / 2, y + H, W, .6); fillEll(g, cx, y - 1.4, .5, .5, '#b8a070'); return; }
  if (t === 'menu') { const cx = X + w / 2, y = floorY - 25; g.fillStyle = '#1d1a1c'; g.fillRect(cx - 9, y, 18, 10); g.fillStyle = '#f6f2ea'; for (let k = 0; k < 4; k++) g.fillRect(cx - 7, y + 2 + k * 2, 10 - (k % 2) * 3, .5); return; }
}


// ---- more pieces for full, rich rooms ----
function sculpture(g, o) { // a plinth with a piece on it: a marble bust, a bronze, an abstract form
  shadow(g, 5, -1, 6, 2, .22); box(g, 1, -16, 9, 16, '#f6f2ea', '#ece6da', 3);
  const k = o.kind || 'bust', c = o.c || (k === 'bronze' ? '#8a6a3a' : k === 'abstract' ? '#2a2a2e' : '#f4f0ea');
  if (k === 'bust') { fillEll(g, 5.5, -22, 2.6, 3.2, c); g.fillStyle = shade(c, .9); g.beginPath(); g.moveTo(1.8, -19); g.quadraticCurveTo(5.5, -21, 9.2, -19); g.lineTo(8.4, -16.5); g.lineTo(2.6, -16.5); g.fill(); fillEll(g, 4.8, -22.8, 1, 1.2, 'rgba(255,255,255,.4)'); for (let i = 0; i < 5; i++) fillEll(g, 3.4 + i * 1.05, -24.8 + Math.abs(i - 2) * .5, .75, .6, shade(c, i % 2 ? .93 : 1.02)); g.fillStyle = rgba(shade(c, .7), .5); g.fillRect(5.7, -22.4, .5, 1.6);
    if (o.shades) { g.fillStyle = '#1d1a1c'; g.beginPath(); g.ellipse(4.5, -22.4, 1.2, .8, 0, 0, 7); g.ellipse(6.7, -22.4, 1.2, .8, 0, 0, 7); g.fill(); g.fillRect(2.6, -22.8, 5.8, .35); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(4, -22.9, .6, .3); g.fillRect(6.2, -22.9, .6, .3); } }
  else if (k === 'bronze') { g.fillStyle = hgradFill(g, 3, 8, shade(c, 1.3), shade(c, .7)); g.beginPath(); g.moveTo(4, -16.5); g.quadraticCurveTo(2, -22, 5, -27); g.quadraticCurveTo(8, -24, 6.5, -21); g.quadraticCurveTo(9, -19, 7.5, -16.5); g.fill(); }
  else { g.fillStyle = c; g.beginPath(); g.arc(5.5, -21, 3.6, 0, 7); g.fill(); g.fillStyle = '#f6f2ea'; g.beginPath(); g.arc(5.5, -21, 1.5, 0, 7); g.fill(); }
}
function dressForm(g, o) { // a tailor's dummy, sometimes wearing something half-made
  shadow(g, 4, -1, 4, 1.4, .2); g.fillStyle = '#5a4030'; g.fillRect(3.6, -10, .9, 10); g.fillRect(1, -.8, 7, .8);
  const c = o.c || '#efe6d6'; g.fillStyle = hgradFill(g, 0, 8, shade(c, 1.05), shade(c, .8)); g.beginPath(); g.moveTo(2, -26); g.quadraticCurveTo(4, -27.5, 6.4, -26); g.lineTo(7, -22); g.quadraticCurveTo(6, -18, 7, -12); g.lineTo(1.4, -12); g.quadraticCurveTo(2.5, -18, 1.4, -22); g.closePath(); g.fill();
  g.fillStyle = '#c8b494'; g.fillRect(3.4, -28.5, 1.6, 2.5); if (o.dress) { g.fillStyle = rgba(o.dress, .95); g.beginPath(); g.moveTo(1.6, -21); g.lineTo(6.8, -21); g.lineTo(8.4, -9); g.lineTo(0, -9); g.fill(); }
}
function flowerBuckets(g, o) { // galvanised buckets crowded with cut flowers (a florist, a farm stand, a party)
  const W = o.w * TS, kinds = o.kinds || ['peonies', 'roses', 'hydrangea', 'tuberoses'];
  for (let i = 0; i < Math.max(2, Math.round(W / 6)); i++) { const x = 3 + i * (W - 6) / Math.max(1, Math.round(W / 6) - 1), row = i % 2;
    g.fillStyle = hgradFill(g, x - 2.6, x + 2.6, '#c8ccd0', '#8a9096'); g.fillRect(x - 2.4, -6 - row * 3, 4.8, 6); g.fillStyle = '#6a7076'; g.fillRect(x - 2.6, -6.4 - row * 3, 5.2, .6);
    flowersVase(g, x, -5.5 - row * 3, kinds[i % kinds.length], 1.1); }
}
function shelves(g, o) { // open shelving with goods: jars, tins, bottles, folded linens, boxes
  const W = o.w * TS, c = wood(o, 'white'), H = o.tall ? 34 : 26; box(g, 0, -H, W, H, shade(c, 1.05), shade(c, .9), 4);
  const goods = o.goods || 'pantry', pal = { pantry: ['#c8283a', '#f2d06a', '#5a8a4a', '#e8e0d0', '#2a4a7a'], linens: ['#f4f0e8', '#d8e4ee', '#f2d8de', '#e8dcc8'], hardware: ['#8a8a8a', '#c87a3a', '#2a5a8a', '#d8b04a'], paint: ['#c8283a', '#2a5a8a', '#f2d06a', '#5a8a4a', '#f4f0e8'] }[goods] || ['#c8a878'];
  for (let r = 0; r < (o.tall ? 3 : 2); r++) { const y = -H + 3 + r * 10; g.fillStyle = shade(c, .78); g.fillRect(1, y + 8, W - 2, .9);
    for (let x = 2; x < W - 3; x += 3.2) { const k = hash(x | 0, r, W | 0), cc = pal[Math.floor(k * pal.length)]; if (goods === 'linens') { g.fillStyle = cc; g.fillRect(x, y + 4.5, 3, 3.5); g.fillStyle = 'rgba(0,0,0,.1)'; g.fillRect(x, y + 6, 3, .4); } else if (k > .5) { g.fillStyle = cc; rrect(g, x, y + 3 + (k > .8 ? 0 : 1.5), 2.4, 5 - (k > .8 ? 0 : 1.5), .6); g.fill(); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x + .4, y + 4, .5, 2); } else { g.fillStyle = cc; g.fillRect(x, y + 4.5, 2.6, 3.5); g.fillStyle = '#f4f0e8'; g.fillRect(x + .4, y + 5.5, 1.8, 1); } } }
}
function coatStand(g, o) { shadow(g, 4, -1, 4, 1.4, .2); g.fillStyle = '#4a3020'; g.fillRect(3.6, -30, 1.2, 30); g.fillRect(1, -.8, 6.4, .8); const cols = o.coats || ['#c8a878', '#1d1a1c', '#c9617a'];
  cols.forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.moveTo(4.2 + (i - 1) * 2, -28); g.quadraticCurveTo(4.2 + (i - 1) * 5, -18, 4.2 + (i - 1) * 4, -10); g.lineTo(4.2 + (i - 1) * 1, -10); g.closePath(); g.fill(); }); fillEll(g, 4.2, -31, 1.6, .8, '#4a3020'); }
function consoleTable(g, o) { // a hall or sofa-back console: lamp, flowers, a stack of books, a tray
  const W = o.w * TS, c = o.c || wood(o, 'walnut'); shadow(g, W / 2 + 2, -1, W / 2 + 2, 2, .2); box(g, 0, -14, W, 3, shade(c, 1.12), c, 3); legs(g, 1, W - 1, -11, 11, shade(c, .8), o.w > 2 ? 4 : 2);
  if (o.lamp !== false) { g.fillStyle = '#e8d8b8'; g.fillRect(3, -22, 4, 8); g.fillStyle = vgradFill(g, -28, -22, '#fbf2e0', '#e8d4b4'); g.beginPath(); g.moveTo(1.5, -28); g.lineTo(8.5, -28); g.lineTo(9.5, -22); g.lineTo(.5, -22); g.fill(); }
  flowersVase(g, W - 5, -14, o.flowers || 'hydrangea', 1.2); if (W > 20) (o.things || ['book', o.thing || 'perfume']).forEach((t, i, a) => thing(g, t, W / 2 - (a.length - 2) * 4 + i * 5, -14));
}
function sideTable(g, o) { const c = o.c || wood(o, 'walnut'); shadow(g, 5, -1, 5, 1.6, .2); fillEll(g, 5, -12, 4.6, 1.8, shade(c, .85)); fillEll(g, 5, -12.4, 4.6, 1.8, c); g.fillStyle = shade(c, .75); g.fillRect(4.4, -11, 1.2, 11);
  if (o.lamp) { g.fillStyle = '#e8d8b8'; g.fillRect(3.6, -18, 2.8, 5.6); g.fillStyle = vgradFill(g, -23, -18, '#fbf2e0', '#e8d4b4'); g.beginPath(); g.moveTo(2, -23); g.lineTo(8, -23); g.lineTo(9, -18); g.lineTo(1, -18); g.fill(); } else (o.things || ['glass', 'book']).forEach((t, i) => thing(g, t, 3 + i * 4, -12.6)); }
function chair(g, o) { // a single chair: a dining chair, a bistro chair, a desk chair; facing 'up' shows its back
  const c = o.c || wood(o, 'walnut'), seat = o.seat || shade(c, 1.15), bistro = o.style === 'bistro'; shadow(g, 5, -1, 5, 1.6, .2);
  if (o.facing === 'up') { g.fillStyle = seat; g.fillRect(1.5, -9, 7, 3); g.fillStyle = c; if (bistro) { g.strokeStyle = c; g.lineWidth = .9; g.beginPath(); g.arc(5, -12, 4, Math.PI, 0); g.stroke(); g.fillRect(1, -12, .9, 12); g.fillRect(8.1, -12, .9, 12); } else { g.fillRect(1.5, -17, 7, 2); g.fillRect(1.5, -17, 1.2, 17); g.fillRect(7.3, -17, 1.2, 17); g.fillRect(3.2, -15, 3.6, 1); } return; }
  if (o.facing === 'left' || o.facing === 'right') { // LIVES: turned sideways, in profile: the back on the far side, the seat open toward where it faces
    g.save(); if (o.facing === 'left') { g.translate(10, 0); g.scale(-1, 1); } g.fillStyle = c;
    if (bistro) { g.strokeStyle = c; g.lineWidth = .9; g.beginPath(); g.moveTo(2.2, -9); g.quadraticCurveTo(.6, -14, 2.6, -18); g.stroke(); } else g.fillRect(1.4, -19, 1.6, 13);
    g.fillStyle = vgradFill(g, -9.5, -6, shade(seat, 1.1), shade(seat, .85)); rrect(g, 1.4, -9.5, 7.6, 3.2, 1); g.fill(); legs(g, 2, 8.4, -6, 6, c, 2); g.restore(); return; }
  if (bistro) { g.strokeStyle = c; g.lineWidth = .9; g.beginPath(); g.arc(5, -15, 4, Math.PI, 0); g.stroke(); g.fillStyle = c; g.fillRect(1, -15, .9, 8); g.fillRect(8.1, -15, .9, 8); }
  else { g.fillStyle = c; g.fillRect(1.5, -19, 7, 2); g.fillRect(1.5, -19, 1.2, 10); g.fillRect(7.3, -19, 1.2, 10); g.fillStyle = shade(c, .85); g.fillRect(3.2, -17, 3.6, 6); }
  g.fillStyle = vgradFill(g, -9, -6, shade(seat, 1.1), shade(seat, .85)); rrect(g, 1, -9.5, 8, 3.5, 1); g.fill(); legs(g, 1.5, 8.5, -6, 6, c, 2);
}
function dresser(g, o) { // a chest of drawers: lamp, a framed photo, a dish of earrings
  const W = o.w * TS, c = o.c || wood(o, 'walnut'); shadow(g, W / 2 + 2, -1, W / 2 + 2, 2, .2); box(g, 0, -18, W, 17, shade(c, 1.1), c, 4);
  for (let r = 0; r < 3; r++) { g.fillStyle = rgba(shade(c, .7), .7); g.fillRect(1, -17 + r * 5.6 + 5, W - 2, .5); for (const x of W > 20 ? [W * .25, W * .75] : [W / 2]) { g.fillStyle = '#d8b04a'; g.fillRect(x - 1.2, -15 + r * 5.6, 2.4, .9); } }
  legs(g, 1, W - 1, -1, 1, shade(c, .7), 2); if (o.lamp !== false) { g.fillStyle = '#e8d8b8'; g.fillRect(3, -27, 3.4, 5); g.fillStyle = vgradFill(g, -32, -27, '#fbf2e0', '#e8d4b4'); g.beginPath(); g.moveTo(1.5, -32); g.lineTo(7.8, -32); g.lineTo(8.8, -27); g.lineTo(.5, -27); g.fill(); }
  (o.things || ['photo', 'earrings', 'perfume']).forEach((t, i) => thing(g, t, W - 4 - i * 4, -22)); }
function toilet(g, o) { shadow(g, 5, -1, 5, 1.6, .2); box(g, 2, -18, 7, 6, '#f6f4ee', '#e8e4dc', 2); fillEll(g, 5.5, -6, 4, 3.4, '#ece8e0'); fillEll(g, 5.5, -6.6, 3.2, 2.5, '#f8f6f0'); fillEll(g, 5.5, -6.4, 2, 1.4, '#cfe2ea'); g.fillStyle = '#d8b04a'; g.fillRect(7.6, -17, 1.2, .8); }
function staircase(g, o) { // stairs: 'up' rises into the wall behind (the hall), 'down' drops through the floor (the landing)
  const W = o.w * TS, D = o.d * TS, c = o.c || '#b88a5e', runner = o.runner || '#7a2a3a', n = Math.round(D / 4);
  if (o.dir === 'down') {
    g.fillStyle = '#2a2024'; g.fillRect(0, -D, W, D); // the stairwell
    for (let i = 0; i < n; i++) { const y = -D + i * (D / n), k = 1 - i / n * .55; g.fillStyle = shade(c, k); g.fillRect(1, y + .6, W - 2, D / n - .6); g.fillStyle = shade(runner, k); g.fillRect(W * .25, y + .6, W * .5, D / n - .6); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(1, y + D / n - .8, W - 2, .8); }
    g.fillStyle = shade(c, .7); g.fillRect(0, -D - 1.2, W, 2.4); g.fillRect(W - 1.4, -D, 1.6, D); // the balustrade round the opening
    g.fillStyle = shade(c, .55); for (let x = 2; x < W - 1; x += 3) g.fillRect(x, -D - 6, .8, 5); for (let y = -D + 2; y < 0; y += 3) g.fillRect(W - 1, y - 5, .8, 5);
    g.fillStyle = shade(c, 1.15); g.fillRect(0, -D - 6.5, W, 1.2); g.fillRect(W - 1.6, -D - 6.5, 1.2, D + 1); return; }
  for (let i = 0; i < n; i++) { const y = -(i + 1) * (D / n), k = .78 + i / n * .32; g.fillStyle = shade(c, k); g.fillRect(0, y, W, D / n); g.fillStyle = shade(runner, k); g.fillRect(W * .25, y, W * .5, D / n); g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(0, y + D / n - .7, W, .7); g.fillStyle = '#d8b04a'; g.fillRect(W * .25, y + D / n - .9, W * .5, .35); }
  g.fillStyle = '#241c20'; g.fillRect(0, -D - 24, W, 24); g.fillStyle = shade(c, .9); g.fillRect(-1, -D - 25, W + 2, 2); // the stairwell continuing up through the wall
  g.fillStyle = shade(c, .6); g.fillRect(W - 1, -D - 22, 1.4, D + 22); for (let y = -D - 18; y < -2; y += 3.4) g.fillRect(W - 1.2, y, .8, 6); // banister and balusters
  g.fillStyle = shade(c, 1.2); g.fillRect(W - 1.8, -D - 22, 1.6, D + 16); fillEll(g, W - 1, -8, 1.6, 1.6, shade(c, .8)); // the rail and the newel post
}
function backdrop(g, o) { // a photographer's paper roll on a crossbar, falling down the wall and curving out across the floor
  const W = o.w * TS, D = o.d * TS, c = o.c || '#fbfaf6';
  g.fillStyle = '#2a2a2e'; g.fillRect(-1, -D - 30, 1.4, D + 30); g.fillRect(W - .4, -D - 30, 1.4, D + 30); g.fillRect(-1.5, -D - 31, W + 3, 1.6);   // stands and crossbar
  fillEll(g, W / 2, -D - 29, W / 2, 1.6, shade(c, .92));                                                                                         // the roll
  const G = g.createLinearGradient(0, -D - 28, 0, 0); G.addColorStop(0, shade(c, .93)); G.addColorStop(.55, shade(c, .99)); G.addColorStop(.7, c); G.addColorStop(1, shade(c, .96));
  g.fillStyle = G; g.beginPath(); g.moveTo(1, -D - 28); g.lineTo(W - 1, -D - 28); g.lineTo(W - 1, -D * .55); g.quadraticCurveTo(W, -2, W + 1, 0); g.lineTo(-1, 0); g.quadraticCurveTo(0, -2, 1, -D * .55); g.closePath(); g.fill();
  g.fillStyle = 'rgba(0,0,0,.06)'; g.fillRect(1, -D * .62, W - 2, 1.2);
}
function bedBench(g, o) { const W = o.w * TS, c = o.c || '#e8d8c8'; shadow(g, W / 2 + 1, -1, W / 2 + 1, 1.6, .18); g.fillStyle = vgradFill(g, -9, -4, shade(c, 1.1), shade(c, .88)); rrect(g, 0, -9, W, 5, 2); g.fill(); g.strokeStyle = rgba(shade(c, .7), .5); g.lineWidth = .3; for (let x = 4; x < W - 2; x += 4) { g.beginPath(); g.moveTo(x, -8.5); g.lineTo(x, -4.5); g.stroke(); } legs(g, 1, W - 1, -4, 4, wood(o, 'walnut'), 2); if (o.throw) { g.fillStyle = o.throw; g.fillRect(W - 7, -9.4, 5, 6); } }
function pendant(g, o) { // a hanging light over a table or island (overhead), its flex rising to the ceiling
  { const C = g.createLinearGradient(0, -110, 0, -44); C.addColorStop(0, 'rgba(40,30,30,0)'); C.addColorStop(1, 'rgba(40,30,30,.6)'); g.strokeStyle = C; g.lineWidth = .5; g.beginPath(); g.moveTo(5, -110); g.lineTo(5, -44); g.stroke(); } const c = o.c || '#d8b04a'; g.fillStyle = hgradFill(g, 0, 10, shade(c, 1.2), shade(c, .7)); g.beginPath(); g.moveTo(1, -40); g.quadraticCurveTo(5, -47, 9, -40); g.closePath(); g.fill(); fillEll(g, 5, -40, 3.6, .8, '#fff4d8'); }
function ceilingFan(g, o) { { const C = g.createLinearGradient(0, -110, 0, -46); C.addColorStop(0, 'rgba(60,40,30,0)'); C.addColorStop(1, 'rgba(60,40,30,.7)'); g.strokeStyle = C; g.lineWidth = .9; g.beginPath(); g.moveTo(7, -110); g.lineTo(7, -46); g.stroke(); } g.fillStyle = 'rgba(60,40,30,.75)'; for (let i = 0; i < 4; i++) { g.save(); g.translate(7, -46); g.rotate(i * Math.PI / 2 + .4); g.beginPath(); g.ellipse(6, 0, 6, 1.4, 0, 0, 7); g.fill(); g.restore(); } fillEll(g, 7, -46, 1.8, 1.8, '#d8b04a'); }
function popcorn(g, o) { shadow(g, 5, -1, 5, 1.6, .2); box(g, 0, -10, 10, 10, '#c8283a', '#a82030', 2); g.fillStyle = 'rgba(230,245,250,.6)'; g.fillRect(.6, -22, 8.8, 11); g.fillStyle = '#f8f0d0'; for (let i = 0; i < 26; i++) fillEll(g, 1.5 + hash(i, 1, 9) * 7, -12 - hash(i, 2, 9) * 6, .8, .7, i % 3 ? '#fbf4dc' : '#f2d890'); g.fillStyle = '#c8283a'; g.fillRect(0, -24, 10, 2); g.fillStyle = '#f6e0a0'; g.font = '2px serif'; }
function tripod(g, o) { shadow(g, 4, -1, 4, 1.4, .2); g.strokeStyle = '#2a2a2e'; g.lineWidth = .6; g.beginPath(); g.moveTo(4, -18); g.lineTo(0, 0); g.moveTo(4, -18); g.lineTo(8, 0); g.moveTo(4, -18); g.lineTo(4.5, -1); g.stroke(); box(g, 1.5, -23, 5, 4, '#3a3a3e', '#2a2a2e', 1); fillEll(g, 4, -21, 1.3, 1.3, '#6a8aa8'); }

// ---- story pieces: things that say who lives here and what happened last night ----
function champagneBucket(g, o) { // a silver bucket on a tall stand, a bottle upended in the ice, a napkin over the rim
  const cx = 8; shadow(g, cx, -1, 5, 1.6, .2);
  g.strokeStyle = '#b8bcc4'; g.lineWidth = .6; g.beginPath(); g.moveTo(cx - 3.5, 0); g.lineTo(cx - 2.6, -12); g.moveTo(cx + 3.5, 0); g.lineTo(cx + 2.6, -12); g.moveTo(cx, .4); g.lineTo(cx, -12); g.stroke();
  g.fillStyle = '#c9ccd2'; g.beginPath(); g.ellipse(cx, -6, 3, .8, 0, 0, 7); g.lineWidth = .4; g.stroke();
  g.fillStyle = hgradFill(g, cx - 3.6, cx + 3.6, '#f4f6f8', '#8a909a'); g.beginPath(); g.moveTo(cx - 3.6, -19); g.lineTo(cx + 3.6, -19); g.lineTo(cx + 2.8, -12); g.lineTo(cx - 2.8, -12); g.fill();
  fillEll(g, cx, -19, 3.6, 1, '#e8ecf0'); fillEll(g, cx, -19, 3, .7, '#cfe4ee');
  g.fillStyle = 'rgba(255,255,255,.7)'; g.fillRect(cx - 2.8, -18.4, .5, 5.6);
  g.save(); g.translate(cx + .6, -19); g.rotate(.32); g.fillStyle = '#2a4a2a'; g.fillRect(-1, -6, 2, 6); g.fillRect(-.45, -8.5, .9, 2.5); g.fillStyle = '#d8b04a'; g.fillRect(-.55, -9.4, 1.1, 1.6); g.fillStyle = '#f2e8d0'; g.fillRect(-1, -4.4, 2, 1.6); g.restore();
  g.fillStyle = '#fbf8f2'; g.beginPath(); g.moveTo(cx - 3.8, -19.4); g.quadraticCurveTo(cx - 5, -16, cx - 4, -14); g.lineTo(cx - 2.6, -15); g.quadraticCurveTo(cx - 3, -17.5, cx - 2, -19.6); g.fill();
}
function surfboard(g, o) { // a longboard leaning on the wall, wax on the deck, a stripe down the middle, the fin at the bottom
  const c = o.c || '#f4ecd8', s = o.c2 || '#7fa8c8'; shadow(g, 9, -1, 5, 1.4, .2);
  g.save(); g.translate(9, 0); g.rotate(-.12);
  g.fillStyle = shade(c, .78); g.beginPath(); g.ellipse(.6, -21, 4.2, 21, 0, 0, 7); g.fill();
  g.fillStyle = hgradFill(g, -4, 4, shade(c, 1.04), shade(c, .9)); g.beginPath(); g.ellipse(0, -21, 4, 21, 0, 0, 7); g.fill();
  g.fillStyle = s; g.fillRect(-.5, -40, 1, 38); g.fillStyle = rgba(s, .6); g.fillRect(-1.6, -40, .4, 38); g.fillRect(1.2, -40, .4, 38);
  g.fillStyle = 'rgba(255,255,255,.6)'; g.fillRect(-2.6, -34, .5, 22);
  g.fillStyle = shade(c, .7); g.beginPath(); g.moveTo(1, -4); g.lineTo(3.6, -2.5); g.lineTo(1, -1.5); g.fill(); g.restore();
}
function shoppingBags(g, o) { // boutique bags with rope handles and tissue spilling out, dropped by the door
  const bags = o.bags || [['#fbf8f2', '#1d1a1c'], ['#a8d4d0', '#fbf8f2'], ['#f2c6d2', '#fbf8f2']];
  shadow(g, 8, -1, 8, 1.8, .2);
  bags.forEach(([c, h], i) => { const x = 1 + i * 4.6, w = i === 1 ? 6.4 : 5.4, H = i === 1 ? 9 : 7.6, y = -1 + (i % 2) * .8;
    g.strokeStyle = h; g.lineWidth = .45; g.beginPath(); g.moveTo(x + w * .3, y - H); g.quadraticCurveTo(x + w / 2, y - H - 3.4, x + w * .7, y - H); g.stroke();
    g.fillStyle = '#f8f4f6'; g.beginPath(); g.moveTo(x + .6, y - H); g.lineTo(x + 1.6, y - H - 2.4); g.lineTo(x + 2.8, y - H - .6); g.lineTo(x + 4, y - H - 2.2); g.lineTo(x + w - .4, y - H); g.fill();
    g.fillStyle = hgradFill(g, x, x + w, shade(c, 1.03), shade(c, .86)); g.fillRect(x, y - H, w, H);
    g.fillStyle = rgba(shade(c, .6), .35); g.fillRect(x + w * .25, y - H * .55, w * .5, .4); g.fillStyle = rgba(shade(c, .7), .4); g.fillRect(x + w - .8, y - H, .8, H); });
}
function leaningArt(g, o) { // pictures taken down and leaning on the wall: one turned to the wall, one wrapped in brown paper and string
  const W = o.w * TS; shadow(g, W / 2, -1, W / 2, 1.6, .2);
  g.fillStyle = '#d8b04a'; g.save(); g.translate(2, 0); g.transform(1, 0, -.08, 1, 0, 0); g.fillRect(0, -18, 16, 18); g.fillStyle = '#c8b090'; g.fillRect(1.2, -16.8, 13.6, 15.6); g.fillStyle = '#a89070'; g.fillRect(1.2, -9.4, 13.6, .5); g.fillRect(7.6, -16.8, .5, 15.6); g.restore(); // back of a frame
  g.save(); g.translate(W - 15, 0); g.transform(1, 0, -.1, 1, 0, 0); g.fillStyle = hgradFill(g, 0, 13, '#c8a074', '#a8805a'); g.fillRect(0, -15, 13, 15); g.strokeStyle = '#f2e8d0'; g.lineWidth = .4; g.beginPath(); g.moveTo(6.5, -15); g.lineTo(6.5, 0); g.moveTo(0, -7.5); g.lineTo(13, -7.5); g.stroke(); g.fillStyle = '#fbf8f2'; g.fillRect(8.2, -13.4, 3.4, 2); g.fillStyle = 'rgba(60,40,30,.6)'; g.fillRect(8.6, -12.8, 2.4, .3); g.fillRect(8.6, -12.1, 1.8, .3); g.restore();
}

function beachBasket(g, o) { // a wicker basket by the door: rolled striped towels, a racquet, a paperback for the beach
  shadow(g, 8, -1, 7, 1.8, .2); const c = '#c8a068';
  g.save(); g.translate(13, -4); g.rotate(.35); g.fillStyle = '#e8e2d6'; g.beginPath(); g.ellipse(0, -9, 2.4, 3.2, 0, 0, 7); g.lineWidth = .6; g.strokeStyle = '#2a4a7a'; g.stroke(); g.fillStyle = '#2a4a7a'; g.fillRect(-.45, -6, .9, 6); g.restore();
  for (const [x, a, b] of [[4.5, '#2a6a9a', '#fbf8f2'], [8, '#e88a7a', '#fbf8f2'], [11, '#f2d24a', '#fbf8f2']]) { g.fillStyle = a; fillEll(g, x, -9.4, 1.9, 1.9, a); g.strokeStyle = b; g.lineWidth = .5; g.beginPath(); g.arc(x, -9.4, 1.1, 0, 7); g.stroke(); fillEll(g, x, -9.4, .4, .4, b); }
  g.fillStyle = hgradFill(g, 2, 14, shade(c, 1.1), shade(c, .82)); g.beginPath(); g.moveTo(2, -9); g.lineTo(14, -9); g.lineTo(13, 0); g.lineTo(3, 0); g.fill();
  g.strokeStyle = rgba(shade(c, .65), .55); g.lineWidth = .3; for (let y = -8; y < 0; y += 1.4) { g.beginPath(); g.moveTo(2.2, y); g.lineTo(13.8, y); g.stroke(); } for (let x = 3; x < 14; x += 1.6) { g.beginPath(); g.moveTo(x, -9); g.lineTo(x - .1, 0); g.stroke(); }
  g.fillStyle = shade(c, 1.15); g.fillRect(1.6, -9.6, 12.8, 1); }
function umbrellaStand(g, o) { // a brass-bound stand: a furled beach umbrella in stripes, a walking stick, a golf umbrella
  shadow(g, 8, -1, 4, 1.4, .2);
  g.save(); g.translate(7, -8); g.rotate(-.14); g.fillStyle = '#c8b08a'; g.fillRect(-.3, -20, .6, 20); g.fillStyle = '#e88a7a'; g.beginPath(); g.moveTo(0, -20); g.quadraticCurveTo(2.4, -12, 1.2, -4); g.lineTo(-1.2, -4); g.quadraticCurveTo(-2.4, -12, 0, -20); g.fill(); g.fillStyle = '#fbf8f2'; g.beginPath(); g.moveTo(0, -19); g.quadraticCurveTo(.9, -12, .4, -4); g.lineTo(-.4, -4); g.quadraticCurveTo(-.9, -12, 0, -19); g.fill(); g.restore();
  g.save(); g.translate(9.5, -8); g.rotate(.12); g.fillStyle = '#6a4028'; g.fillRect(-.35, -14, .7, 14); g.strokeStyle = '#6a4028'; g.lineWidth = .7; g.beginPath(); g.arc(1.2, -14, 1.2, Math.PI, 0); g.stroke(); g.restore();
  g.fillStyle = hgradFill(g, 5, 11, '#3a5a4a', '#1f3a2e'); g.fillRect(5, -9, 6, 9); g.fillStyle = '#d8b04a'; g.fillRect(4.6, -9.4, 6.8, .8); g.fillRect(4.6, -.8, 6.8, .8); }
// What you can do with a thing besides look at it. Rooms can override these per piece with `acts: [...]`.
// An act: { t: label, say: line(s), mood, energy, polish, hangover, drink (strength), time (minutes), wet, money,
//   with: true (needs someone else in the room; `alone` lines otherwise), f (how much closer it brings you),
//   day: true (only in daylight), once: true (after that, the `after` lines), fade: true (time passes on a black) }
export const ACTS = {
  champagne_bucket: [{ t: 'Pour the last of it', drink: 8, once: true, say: ['Flat, warm, and somehow perfect.', 'The last inch of the bottle. To nobody in particular.'], after: ['Empty. You finished it, apparently.'] }],
  surfboard: [{ t: 'Take it out on the water', day: true, fade: true, time: 120, mood: 14, energy: -20, hangover: 30, wet: true, say: ['Two hours past the break. Salt in your ears, nothing in your head. The best kind of quiet.', 'You catch three waves and lose the fourth spectacularly. Nobody saw. Probably.'], night: ['Not in the dark. Even you have rules.'] }],
  shopping_bags: [{ t: 'Look inside', say: ['Tissue paper, a silk something, a receipt you decide not to read.', 'Sandals, a scarf, a dress that looked different in the shop.'] }],
  leaning_art: [{ t: 'Peel back a corner of the paper', say: ['Gilt, a slice of painted sea, a signature you half recognise. You press the paper back down.'] }, { t: 'Turn the other one round', say: ['A girl in a white dress on a lawn, a hundred years ago. You turn her back to the wall, gently.'] }],
  // TIDY: `tidy` marks an act that puts the thing away for real (engine/sim/tidy.js: 'away' carries it where it goes, 'pick' picks it up)
  clutter: [{ t: 'Pick it all up', tidy: 'away', time: 10, say: ['A heel, a cardigan, a glass: folded, hung, paired, put away. It looks lonelier than the mess did.', 'Everything off the floor and where it lives. The rug turns out to have a pattern.'] }],
  clothes_pile: [{ t: 'Fold it', tidy: 'away', time: 10, say: ['Folded and put away. It will be on the floor again by midnight.'] }],
  suitcase: [{ t: 'Rummage through it', say: ['Swimsuits, a passport, a paperback, sand in the lining from some other summer.', 'Tissue paper and a pair of shoes still in their bag.'] }],
  trunk: [{ t: 'Lift the lid', say: ['Linen that smells of cedar, and a hatbox tied with ribbon.', 'Old programmes, a fan, a dance card with a name rubbed out.'] }],
  boxes: [{ t: 'Lift a lid', say: ['Tissue paper. Underneath, more tissue paper.'] }],
  beach_basket: [{ t: 'Take a towel for the beach', mood: 2, say: ['You sling a striped towel over your shoulder. Now you look like a plan.'] }],
  umbrella_stand: [{ t: 'Try the walking stick', say: ['You twirl it once and nearly take out a vase. Back it goes.'] }],
  flower_buckets: [{ t: 'Take a stem for your hair', polish: 4, mood: 2, say: ['A hydrangea behind one ear. Ridiculous. Perfect.'] }],
  sculpture: [{ t: 'Run a hand over it', say: ['Cold, and smoother than you expected.'] }],
  coat_stand: [{ t: 'Go through the pockets', say: ['A cinema stub, a lighter, a folded note in a hand you don\'t know. You put it all back.'] }],
};
export const NAMES = { ...NATURE_NAMES, /* NATURE */ champagne_bucket: 'Champagne on ice', surfboard: 'A longboard', shopping_bags: 'Shopping bags', leaning_art: 'Pictures off the walls', clutter: 'Things on the floor', clothes_pile: 'A pile of clothes', suitcase: 'A suitcase', trunk: 'A trunk', boxes: 'A stack of boxes', beach_basket: 'A beach basket', umbrella_stand: 'An umbrella stand', flower_buckets: 'Buckets of flowers', sculpture: 'A sculpture', coat_stand: 'A coat stand' };
export const DECOR = {
  hat_peg: { name: 'A straw hat on a peg', desc: 'A wide straw hat with a black band, a silk scarf through it.', acts: [{ t: 'Put on the hat', polish: 3, mood: 2, say: ['A wide brim and a little shade. Instantly more mysterious.'] }] },
};
export const FURNITURE = {
  beach_basket: { draw: beachBasket, h: 16, desc: 'Towels for the beach.' }, umbrella_stand: { draw: umbrellaStand, h: 30, desc: 'Umbrellas and a walking stick.' },
  champagne_bucket: { draw: champagneBucket, h: 24, desc: 'Champagne on ice.' }, surfboard: { draw: surfboard, h: 44, desc: 'A longboard.' },
  shopping_bags: { draw: shoppingBags, h: 14, walk: true, desc: 'Shopping, not yet unpacked.' }, leaning_art: { draw: leaningArt, h: 20, desc: 'Pictures taken down from the walls.' },
  dresser: { draw: dresser, h: 32, desc: 'A chest of drawers.', light: { y: -28, r: 34, c: [255, 214, 160], kind: 'lamp' } }, toilet: { draw: toilet, h: 18, desc: 'A toilet. Even here, a toilet.' },
  backdrop: { draw: backdrop, h: 60, desc: 'A seamless paper backdrop, scuffed where a thousand heels have stood.' },
  staircase: { draw: staircase, flat: true, walk: true, desc: 'The stairs.' },
  sculpture: { draw: sculpture, h: 28, desc: 'A piece on a plinth. Someone paid a great deal for it.' }, dress_form: { draw: dressForm, h: 30, desc: 'A dress form, pinned.' },
  flower_buckets: { draw: flowerBuckets, h: 14, desc: 'Buckets crowded with cut flowers.' }, shelves: { draw: shelves, h: 34, desc: 'Open shelves, full.' },
  coat_stand: { draw: coatStand, h: 32, desc: 'Coats, a hat, a beach bag.' }, console: { draw: consoleTable, h: 28, desc: 'A console table: a lamp, flowers, a tray of keys.', light: { y: -26, r: 34, c: [255, 220, 170], kind: 'lamp' } },
  side_table: { draw: sideTable, h: 22 }, chair: { draw: chair, use: 'sit', h: 20 }, bed_bench: { draw: bedBench, h: 10, use: 'sit', walk: true }, pendant: { draw: pendant, overhead: true, h: 60, light: { y: -40, r: 46, c: [255, 220, 170], kind: 'lamp' } },
  ceiling_fan: { draw: ceilingFan, overhead: true, h: 50 }, popcorn: { draw: popcorn, h: 24, desc: 'A popcorn machine, warm and buttery.' }, tripod: { draw: tripod, h: 24, desc: 'A camera on a tripod, pointed at the backdrop.' },
  bed: { draw: bed, use: 'bed', h: 36, desc: 'A bed, unmade or perfect, depending on whose it is.' },
  cot: { draw: cot, use: 'bed', h: 10, desc: 'A narrow cot with a grey army blanket.' },
  nightstand: { draw: nightstand, h: 28, desc: 'A nightstand with a lamp.' },
  vanity: { draw: vanity, use: 'vanity', h: 46, desc: 'A vanity: the mirror, the bottles, the little rituals.' },
  closet: { draw: closet, use: 'closet', h: 40, desc: 'The closet, its doors never quite shut.' },
  rail: { draw: rail, use: 'closet', h: 32, desc: 'A clothes rail, every hanger something.' },
  mirror_stand: { draw: mirrorStand, use: 'mirror', h: 36, desc: 'A cheval mirror.' },
  sofa: { draw: sofa, use: 'sit', h: 24, desc: 'A deep sofa you could lose an afternoon in.' },
  armchair: { draw: armchair, use: 'sit', h: 20, desc: 'An armchair, worn soft.' },
  chaise: { draw: chaise, use: 'lie', h: 20, desc: 'A velvet chaise longue.' },
  stool: { draw: stool, use: 'sit', h: 12 }, dining_table: { draw: diningTable, use: 'eat', h: 24, desc: 'A long table set for dinner.' },
  table: { draw: smallTable, use: 'eat', h: 18 }, coffee_table: { draw: coffeeTable, h: 10 }, desk: { draw: desk, use: 'write', h: 26, desc: 'A desk.' },
  bookshelf: { draw: bookshelf, use: 'read', h: 40, desc: 'Shelves of books, some of them even read.' }, trophy_shelf: { draw: trophyShelf, h: 28 },
  piano: { draw: piano, use: 'play', h: 24, desc: 'A piano.' }, fireplace: { draw: fireplace, use: 'warm', h: 32, light: { y: -6, r: 70, c: [255, 160, 80], kind: 'fire' } },
  tub: { draw: tub, use: 'bath', h: 10, desc: 'A claw-foot tub.' }, basin: { draw: basin, use: 'wash', h: 34 }, towel: { draw: towel, h: 28 },
  counter: { draw: counter, use: 'snack', h: 40 }, stove: { draw: stove, use: 'cook', h: 22 }, fridge: { draw: fridge, use: 'snack', h: 34, desc: 'A fridge with a note on it.' },
  bar: { draw: bar, use: 'drink', h: 22, desc: 'The bar.' }, bar_cart: { draw: barCart, use: 'drink', h: 22, desc: 'A brass bar cart.' },
  booth: { draw: booth, use: 'sit', h: 22 }, jukebox: { draw: jukebox, use: 'music', h: 28, light: { y: -18, r: 26, c: [255, 180, 120], kind: 'lamp', always: true } },
  record_player: { draw: recordPlayer, use: 'music', h: 22, desc: 'A record player and a stack of records.' }, radio: { draw: radio, use: 'music', h: 22 },
  rug: { draw: rug, flat: true }, plant: { draw: plant, h: 32 },
  chandelier: { draw: chandelier, overhead: true, light: { y: -40, r: 90, c: [255, 222, 160], kind: 'candle' } },
  barre: { draw: barre, use: 'train', h: 18, desc: 'A barre bolted to the wall.' }, easel: { draw: easel, use: 'paint', h: 32 },
  trunk: { draw: trunk, h: 12 }, suitcase: { draw: suitcase, h: 8 }, safe: { draw: safe, h: 16, desc: 'A safe. Locked.' },
  clutter: { draw: clutter, flat: true }, clothes_pile: { draw: clothesPile, flat: true }, boxes: { draw: boxes, h: 12 },
  bench: { draw: (g, o) => pew(g, { ...o, wood: o.wood || 'white' }), use: 'sit', h: 18 },
  dj_booth: { draw: djBooth, use: 'music', h: 24 }, pew: { draw: pew, use: 'sit', h: 18 }, pastry_case: { draw: pastryCase, use: 'snack', h: 26 },
  guitar: { draw: guitar, use: 'play', h: 24 }, hammock: { draw: hammockIn, use: 'lie', h: 20 }, studio_light: { draw: lightStudio, h: 36, light: { y: -30, r: 40, c: [255, 250, 235], kind: 'lamp', always: true } },
  secret: { draw: secretThing, flat: true, h: 10, desc: 'Something small, left where it shouldn\'t be.' }, garment_bag: { draw: garmentBag, h: 36 },
  telephone: { draw: telephone, use: 'phone', h: 20, desc: 'A telephone. Cream, with a curly cord.' }, floor_lamp: { draw: floorLamp, h: 40, light: { y: -34, r: 48, c: [255, 214, 150], kind: 'lamp' } },
  ...NATURE_FURNITURE, // NATURE: a cabin's pieces and things made by hand (furniture-nature.js)
};
// ---- COZY: the small things that make a house feel lived in. They are ordinary `things` (a home can place them by hand),
// and livedIn() below leaves a few of them about on the surfaces of a home that hasn't said otherwise. No pets, ever.
const steam = (g, x, y, h = 3.2) => { g.strokeStyle = 'rgba(255,255,255,.34)'; g.lineWidth = .32; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x - .9, y - h * .35, x, y - h * .6); g.quadraticCurveTo(x + .9, y - h * .85, x + .15, y - h); g.stroke(); };
function cupOn(g, x, y, c = '#fbf8f2', band = '#8aa6c8') { // a teacup on its saucer, tea in it
  fillEll(g, x + .2, y + .1, 1.7, .5, 'rgba(70,40,30,.14)'); fillEll(g, x, y - .15, 1.6, .5, shade(c, .88)); fillEll(g, x, y - .3, 1.35, .36, c);
  g.fillStyle = hgradFill(g, x - .9, x + .9, c, shade(c, .8)); g.beginPath(); g.moveTo(x - .95, y - 1.7); g.lineTo(x + .95, y - 1.7); g.quadraticCurveTo(x + .9, y - .35, x, y - .35); g.quadraticCurveTo(x - .9, y - .35, x - .95, y - 1.7); g.fill();
  fillEll(g, x, y - 1.7, .95, .3, '#9a5e34'); fillEll(g, x - .2, y - 1.75, .4, .1, 'rgba(255,230,190,.5)'); g.fillStyle = band; g.fillRect(x - .88, y - 1.4, 1.76, .2);
  g.strokeStyle = shade(c, .85); g.lineWidth = .28; g.beginPath(); g.arc(x + 1.05, y - 1.05, .42, -1.3, 1.3); g.stroke(); }
function teapot(g, x, y, c = '#f6f0e4', band = '#8aa6c8') { // round-bellied, a spout, a handle, a knob on the lid
  fillEll(g, x + .3, y + .1, 2.4, .6, 'rgba(70,40,30,.16)');
  g.strokeStyle = shade(c, .82); g.lineWidth = .45; g.beginPath(); g.arc(x - 2, y - 2, .95, 1.6, 4.7); g.stroke(); // handle
  g.fillStyle = shade(c, .9); g.beginPath(); g.moveTo(x + 1.4, y - 1.4); g.quadraticCurveTo(x + 2.6, y - 1.6, x + 3, y - 3.4); g.lineTo(x + 3.3, y - 3.3); g.quadraticCurveTo(x + 2.8, y - 1.1, x + 1.5, y - .7); g.fill(); // spout
  g.fillStyle = radial(g, x - .6, y - 2.6, 3, shade(c, 1.08), shade(c, .78)); g.beginPath(); g.ellipse(x, y - 1.8, 2, 1.7, 0, 0, 7); g.fill();
  g.fillStyle = band; g.fillRect(x - 1.9, y - 1.9, 3.8, .3); fillEll(g, x, y - 3.35, 1.1, .35, shade(c, .92)); fillEll(g, x, y - 3.75, .4, .3, '#d8b04a');
  fillEll(g, x - .8, y - 2.5, .45, .3, 'rgba(255,255,255,.55)'); }
function tea(g, x, y) { // the tea tray: a pot, two cups, a plate of shortbread
  fillEll(g, x + .4, y + .2, 4.6, .8, 'rgba(70,40,30,.16)'); g.fillStyle = '#9a6a42'; rrect(g, x - 4.4, y - 1, 8.8, 1.3, .6); g.fill(); g.fillStyle = '#b8865a'; rrect(g, x - 4.2, y - 1.2, 8.4, .8, .4); g.fill();
  teapot(g, x - 1.7, y - .8); cupOn(g, x + 1.5, y - .8); cupOn(g, x + 3.1, y - .35, '#fbf8f2', '#d89aa8'); steam(g, x + 1.5, y - 2.9, 2.6);
  fillEll(g, x - 3.7, y - .7, .5, .22, '#e8d2a4'); }
function teacup(g, x, y) { cupOn(g, x, y); steam(g, x, y - 2.1, 2.8); }
function mug(g, x, y) { // a big mug of something hot, a spoon left in it
  fillEll(g, x + .2, y + .05, 1.4, .4, 'rgba(70,40,30,.16)'); g.fillStyle = hgradFill(g, x - 1.1, x + 1.1, '#e8b07a', '#b8784a'); g.fillRect(x - 1.1, y - 2.4, 2.2, 2.4); fillEll(g, x, y - 2.4, 1.1, .32, '#6a3a22');
  g.strokeStyle = '#b8784a'; g.lineWidth = .4; g.beginPath(); g.arc(x + 1.25, y - 1.3, .55, -1.3, 1.3); g.stroke(); g.fillStyle = '#c9ccd2'; g.save(); g.translate(x + .4, y - 2.5); g.rotate(.5); g.fillRect(-.1, -1.4, .2, 1.4); g.restore(); steam(g, x - .2, y - 2.8, 3); }
// three church candles of different heights on a little plate; unlit here (the flames are drawn live when they're lit)
export const CANDLE_TIPS = { candles: [[-1.75, -4.1], [0, -5.9], [1.75, -3.1]], candlestick: [[0, -7.4]], candle: [[0, -4.2]], candelabra: [[-3.2, -9.6], [0, -11.3], [3.2, -9.6]] }; // ROOMLIGHT: candelabra
// ROOMLIGHT: a silver candelabra, three arms, three tall candles
function candelabra(g, x, y) {
  fillEll(g, x + .4, y + .2, 2.6, .6, 'rgba(70,40,30,.18)'); fillEll(g, x, y - .2, 1.9, .55, '#a8aeb8'); fillEll(g, x, y - .35, 1.6, .42, '#e4e6ea');
  g.fillStyle = hgradFill(g, x - .5, x + .5, '#f2f4f8', '#9aa0aa'); g.fillRect(x - .35, y - 6.4, .7, 6.1); fillEll(g, x, y - 3.2, .6, .35, '#d8dbe0');
  g.strokeStyle = '#c9ccd2'; g.lineWidth = .45; g.beginPath(); g.moveTo(x - 3.2, y - 6.9); g.quadraticCurveTo(x - 3.3, y - 4.6, x, y - 5); g.quadraticCurveTo(x + 3.3, y - 4.6, x + 3.2, y - 6.9); g.stroke();
  for (const [dx, top] of [[-3.2, -8.9], [0, -10.6], [3.2, -8.9]]) { fillEll(g, x + dx, y + top + 2.1, .75, .26, '#e8eaee'); g.fillStyle = hgradFill(g, x + dx - .35, x + dx + .35, '#fffaf0', '#e0d4c0'); g.fillRect(x + dx - .33, y + top, .66, 2.1);
    g.fillStyle = '#3a2a24'; g.fillRect(x + dx - .06, y + top - .45, .12, .45); } }
function candles(g, x, y) {
  fillEll(g, x + .3, y + .15, 3.4, .7, 'rgba(70,40,30,.16)'); fillEll(g, x, y - .2, 3.2, .7, '#c9ccd2'); fillEll(g, x, y - .35, 2.9, .55, '#e4e6ea');
  for (const [dx, h] of [[-1.75, 3.4], [0, 5.2], [1.75, 2.4]]) { const X = x + dx, top = y - .3 - h;
    g.fillStyle = hgradFill(g, X - .65, X + .65, '#fbf4e6', '#dccfb8'); g.fillRect(X - .65, top, 1.3, h); fillEll(g, X, top, .65, .22, '#f2e6cc'); fillEll(g, X - .25, top + .5, .14, .4, '#fbf4e6');
    g.fillStyle = '#3a2a24'; g.fillRect(X - .07, top - .55, .14, .55); } }
function booksStack(g, x, y) { // three novels and reading glasses on top
  const bs = [['#7a3a3a', 5.6], ['#2f4a5e', 5], ['#e2d4b4', 4.4]]; bs.forEach(([c, w], i) => { const yy = y - i * 1.05, dx = (i % 2 ? .3 : -.2);
    g.fillStyle = c; g.fillRect(x - w / 2 + dx, yy - 1.05, w, 1.05); g.fillStyle = '#f6efe0'; g.fillRect(x - w / 2 + dx + .25, yy - .85, w - .5, .65); g.fillStyle = c; g.fillRect(x - w / 2 + dx, yy - 1.05, .35, 1.05); });
  g.strokeStyle = '#2a2224'; g.lineWidth = .22; g.beginPath(); g.ellipse(x - .7, y - 3.6, .6, .32, 0, 0, 7); g.moveTo(x + 1.1, y - 3.6); g.ellipse(x + .5, y - 3.6, .6, .32, 0, 0, 7); g.moveTo(x - .1, y - 3.65); g.lineTo(x - .1, y - 3.65); g.stroke(); }
function openBook(g, x, y, c = '#7a3a3a', rot = 0) { // a book left open face down, its spine up like a little roof
  g.save(); g.translate(x, y); g.rotate(rot); fillEll(g, .3, .2, 2.6, .6, 'rgba(70,40,30,.16)');
  g.fillStyle = shade(c, 1.08); g.beginPath(); g.moveTo(-2.4, 0); g.lineTo(0, -1.3); g.lineTo(0, .1); g.lineTo(-2.3, .5); g.fill();
  g.fillStyle = shade(c, .82); g.beginPath(); g.moveTo(2.4, 0); g.lineTo(0, -1.3); g.lineTo(0, .1); g.lineTo(2.3, .5); g.fill();
  g.fillStyle = '#f6efe0'; g.fillRect(-2.2, .35, 4.4, .25); g.fillStyle = shade(c, .6); g.fillRect(-.12, -1.3, .24, 1.4); g.restore(); }
function jigsaw(g, x, y) { // a jigsaw half done: the sea and the sky coming together, loose pieces at the edge, the box lid behind
  g.fillStyle = '#f2ece0'; g.fillRect(x - 4.6, y - 3.6, 2.6, 2.4); g.fillStyle = '#7aaacc'; g.fillRect(x - 4.4, y - 3.4, 2.2, 1.1); g.fillStyle = '#e8d2a8'; g.fillRect(x - 4.4, y - 2.3, 2.2, .8);
  fillEll(g, x + .3, y + .2, 4.8, .8, 'rgba(70,40,30,.14)'); g.fillStyle = '#d8c8a8'; rrect(g, x - 4.2, y - 1.8, 8.4, 1.8, .4); g.fill();
  for (let i = 0; i < 15; i++) { const cx = i % 5, cy = Math.floor(i / 5); if (cx > 2 && hash(i, 5, 7) < .55) continue;
    g.fillStyle = cy === 0 ? ['#a8c8e0', '#bcd6ea', '#f2d8b8'][(cx + i) % 3] : cy === 1 ? ['#6a9ac0', '#7aaacc'][i % 2] : ['#e8d2a8', '#d8bc90'][i % 2]; g.fillRect(x - 4 + cx * 1.6, y - 1.6 + cy * .5, 1.55, .48); }
  for (let i = 0; i < 5; i++) { g.fillStyle = ['#6a9ac0', '#e8d2a8', '#a8c8e0', '#d8bc90'][i % 4]; g.fillRect(x + 1.2 + hash(i, 1, 9) * 2.4, y - 1.5 + hash(i, 2, 9) * 1.1, .65, .4); } }
function cutFlowers(g, x, y) { // garden flowers in a jam jar: cosmos, sweet peas, a stem of something wild
  for (const [dx, h, c] of [[-1.6, 5.4, '#f2a7bf'], [-.5, 6.6, '#ffffff'], [.6, 5.8, '#c8a0d8'], [1.5, 4.8, '#f7c6d6'], [.1, 7.2, '#e88aa8'], [-1.1, 4.4, '#f6e6a8']]) {
    g.strokeStyle = '#5a8a4a'; g.lineWidth = .22; g.beginPath(); g.moveTo(x + dx * .3, y - 1.6); g.quadraticCurveTo(x + dx * .7, y - h * .6, x + dx, y - h); g.stroke();
    fillEll(g, x + dx, y - h, .75, .6, shade(c, .86)); fillEll(g, x + dx - .15, y - h - .15, .5, .42, c); fillEll(g, x + dx, y - h, .16, .16, '#e8b84a'); }
  fillEll(g, x - 1, y - 3.6, .5, .25, '#6a9a4a'); fillEll(g, x + 1.1, y - 3.2, .5, .25, '#6a9a4a');
  g.fillStyle = 'rgba(214,232,236,.6)'; rrect(g, x - 1.15, y - 2.6, 2.3, 2.6, .5); g.fill(); g.fillStyle = 'rgba(190,214,220,.55)'; g.fillRect(x - 1, y - 1.3, 2, 1.2); g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(x - .8, y - 2.4, .25, 2); g.fillStyle = '#c8b898'; g.fillRect(x - 1.2, y - 2.8, 2.4, .35); }
function slippers(g, x, y, c = '#e8d8c8') { // a pair of slippers kicked off by the bed
  for (const [dx, dy, r] of [[0, 0, -.25], [2.6, .5, .18]]) { g.save(); g.translate(x + dx, y + dy); g.rotate(r); fillEll(g, .2, .25, 1.4, .55, 'rgba(70,40,30,.18)');
    g.fillStyle = shade(c, .8); g.beginPath(); g.ellipse(0, 0, 1.35, .6, 0, 0, 7); g.fill(); g.fillStyle = shade(c, 1.06); g.beginPath(); g.ellipse(.45, -.15, .85, .52, 0, 0, 7); g.fill(); fillEll(g, -.55, -.1, .55, .34, shade(c, .62)); g.restore(); } }
const COZY_THINGS = { tea, teacup, mug, candles, books_stack: booksStack, open_book: (g, x, y) => openBook(g, x, y - .6), jigsaw, cut_flowers: cutFlowers };
export const COZY_THING_NAMES = { tea: 'a tea tray', teacup: 'a cup of tea', mug: 'a mug of something hot', candles: 'candles', books_stack: 'a stack of novels', open_book: 'a book left open', jigsaw: 'a jigsaw, half done', cut_flowers: 'flowers from the garden' };

// Where the small things on a piece sit, as each piece lays them out (relative to its foot, like the drawing): [{ t, x, y }]
export function thingsAt(f) {
  const w = f.w || 1, d = f.d || 1, W = w * TS, D = d * TS, spread = (th, x0, x1, y) => th.map((t, i) => ({ t, x: x0 + i * ((x1 - x0) / Math.max(1, th.length - 1)), y }));
  switch (f.t) {
    case 'coffee_table': return spread(f.things || ['books', 'flowers', 'tray'], 4, W - 4, -D + 5.4);
    case 'side_table': return f.lamp ? [] : (f.things || ['glass', 'book']).map((t, i) => ({ t, x: 3 + i * 4, y: -12.6 }));
    case 'nightstand': return (f.things || []).map((t, i) => ({ t, x: 3 + i * 4, y: -15 }));
    case 'table': return spread(f.things || [], 4, W - 4, f.round ? -12 : -14);
    case 'desk': return spread(f.things || ['lamp', 'book', 'typewriter'], 4, W - 4, -18);
    case 'counter': return spread(f.things || ['coffee', 'flowers', 'croissant'], 4, W - 4, -17);
    case 'dresser': return (f.things || ['photo', 'earrings', 'perfume']).map((t, i) => ({ t, x: W - 4 - i * 4, y: -22 }));
    case 'fireplace': return spread(f.things || ['candle', 'clock', 'photo', 'candle'], 3, W - 3, -27.6).map(o => ({ ...o, t: o.t === 'candle' ? 'candlestick' : o.t }));
    case 'dining_table': { const c = W / 2; if (f.candelabra) return (W >= 64 ? [c - 15, c + 15] : [c + 11]).map(x => ({ t: 'candelabra', x, y: -D / 2 - .4 })); // ROOMLIGHT: what's lit on a dining table
      return f.candles ? [-8, 8].map(dx => ({ t: 'candlestick', x: c + dx, y: -D / 2 + .6 })) : []; }
    case 'console': { if (W <= 20) return []; const th = f.things || ['book', f.thing || 'perfume']; return th.map((t, i) => ({ t, x: W / 2 - (th.length - 2) * 4 + i * 5, y: -14 })); }
  }
  return [];
}

// Lived-in: given a piece of a home and a seeded random (the same every time for the same piece of the same home), what a
// house that is lived in would have left on or about it. Returns overrides for the piece ({ throw, book, slippers, things })
// or null. It only ever adds to a piece or swaps a drinks tray for something homelier; it never undoes what a home set by hand.
export const THROWS = ['#c8785a', '#d8b88e', '#8a9a7a', '#c89aa0', '#7a8aa8', '#e4d2b2', '#a8664e', '#b8a0c0'];
export function livedIn(f, rnd, P = {}) {
  const pick = a => a[Math.floor(rnd() * a.length) % a.length], throws = P.throws || THROWS, out = {}, n = P.rate ?? 1, r = () => rnd() / n;
  const things = (k, dflt) => f.things || dflt;
  switch (f.t) {
    case 'sofa': if (f.facing !== 'up') { if (!f.throw && r() < .7) out.throw = pick(throws); if (r() < .3) out.book = pick(BOOKC); } break;
    case 'chaise': if (!f.throw && r() < .5) out.throw = pick(throws); break;
    case 'armchair': if (f.facing !== 'up' && !f.throw && !f.cushion && r() < .45) out.throw = pick(throws); break;
    case 'bed': if (!f.messy || r() < .5) { if (r() < .55) out.slippers = pick(P.slippers || ['#e8d8c8', '#c8a0a8', '#a8b8c8', '#d8c0a0']); if (!f.tray && !f.hat && r() < .3) out.book = pick(BOOKC); } break;
    case 'coffee_table': { const th = things('', ['books', 'flowers', 'tray']), extra = pick(P.table || ['tea', 'candles', 'jigsaw', 'candles', 'tea', 'open_book']), wide = extra === 'tea' || extra === 'jigsaw';
      if (th.includes(extra) || r() > .85) break; // a drinks tray gives way to something homelier; otherwise only where there's room
      if (th.includes('tray')) out.things = th.map(t => t === 'tray' ? extra : t); else if (th.length <= (wide ? 1 : 2) || (!wide && th.length === 3 && (f.w || 1) >= 3)) out.things = [...th, extra]; break; }
    case 'side_table': if (!f.lamp && !f.things && r() < .7) out.things = pick(P.side || [['teacup', 'book'], ['candles', 'book'], ['cut_flowers', 'book'], ['mug', 'open_book']]); break;
    case 'nightstand': if (!f.things && r() < .7) out.things = pick(P.night || [['books_stack'], ['teacup'], ['cut_flowers'], ['candles'], ['open_book']]); break;
    case 'dining_table': if (!f.candles && !f.candelabra && f.set !== false && (f.w || 1) >= 3 && r() < (P.candelabra ?? .8)) out.candelabra = true; break; // ROOMLIGHT: candelabra for dinner
  }
  return Object.keys(out).length ? out : null;
}
export { thing, flowersVase };
