// NATURE: indoor pieces for a cabin and for things you make with your own hands. A craft bench, a cast-iron cookstove,
// a beam of herbs drying, a butter churn, a basket of logs, a window seat with a quilt, lanterns, crates of apples, a
// windowsill herb pot; a fieldstone hearth (render/furniture.js's fireplace with `stone: true`); and the crafts that end up
// in a home: a driftwood stool, a clay pot, a reed basket, candles, a sea-glass mobile; on the walls a pressed-flower frame,
// a shell mirror, a driftwood frame, a pinecone wreath, a dried bundle, a watercolour, a quilt on a rod, a driftwood shelf.
// Joined into FURNITURE, wallDecor and the things on surfaces by three marked lines in render/furniture.js. Same rules as
// there: origin at the footprint's bottom-left, drawing up; wall pieces stay inside the wall face. Colours from the data
// (`cols`: a crafted piece keeps the colours of what it was made from).
import { TS, hash, shade, mix, rgba } from '../core/util.js';
import { rrect, fillEll, vgradFill, hgradFill, radial, shadow } from './paint.js';

const TAU = Math.PI * 2, FACE = 26;
const dot = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, Math.max(.05, r), 0, TAU); g.fill(); };
const line = (g, x0, y0, x1, y1, c, w) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
const box = (g, x, y, w, h, top, front, depth) => { g.fillStyle = vgradFill(g, y, y + h, shade(front, 1.06), shade(front, .8)); g.fillRect(x, y, w, h); g.fillStyle = top; g.fillRect(x, y - depth, w, depth); g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(x, y - depth, w, .6); g.strokeStyle = rgba(shade(front, .5), .5); g.lineWidth = .35; g.strokeRect(x, y - depth, w, h + depth); };
const PRESSED = ['#e88aa8', '#f2d040', '#8a78c8', '#f4f0e6', '#e8743a', '#c83a5a'];

// ---- small things on surfaces (render/furniture.js thing()) ----
export const NATURE_THINGS = {
  jam_jars(g, x, y) { for (const [dx, c] of [[-1.6, '#7a1a3a'], [0, '#c8402a'], [1.6, '#5a2a6a']]) { g.fillStyle = c; rrect(g, x + dx - .7, y - 2.2, 1.4, 2.2, .3); g.fill(); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x + dx - .45, y - 1.9, .25, 1.4); g.fillStyle = dx ? '#f2e8d0' : '#e88a8a'; g.fillRect(x + dx - .75, y - 2.6, 1.5, .5); } },
  pickles(g, x, y) { g.fillStyle = 'rgba(220,236,210,.7)'; rrect(g, x - 1.2, y - 3.4, 2.4, 3.4, .5); g.fill(); for (let i = 0; i < 4; i++) fillEll(g, x - .5 + (i % 2), y - .8 - i * .7, .4, .7, '#5a8a3a'); g.fillStyle = '#c8a040'; g.fillRect(x - 1.25, y - 3.8, 2.5, .5); },
  honey(g, x, y) { g.fillStyle = '#e8a828'; rrect(g, x - 1, y - 2.6, 2, 2.6, .6); g.fill(); g.fillStyle = 'rgba(255,240,200,.5)'; g.fillRect(x - .6, y - 2.2, .3, 1.6); g.fillStyle = '#f2ece0'; fillEll(g, x, y - 2.7, 1.1, .4, '#f2ece0'); },
  bread(g, x, y) { fillEll(g, x, y - .3, 2.6, .5, 'rgba(70,40,20,.18)'); fillEll(g, x, y - 1.1, 2.4, 1.2, '#b87a3a'); fillEll(g, x - .3, y - 1.5, 1.8, .7, '#d8a058'); line(g, x - 1, y - 1.5, x - .4, y - 1.1, '#f2d8a8', .2); line(g, x + .2, y - 1.6, x + .8, y - 1.2, '#f2d8a8', .2); },
  herb_bunch(g, x, y) { line(g, x - 1.6, y - .3, x + 1.6, y - .6, '#5a7a3a', .3); for (let i = 0; i < 6; i++) fillEll(g, x - 1.4 + i * .5, y - .8 - (i % 2) * .3, .5, .35, ['#5a9a4a', '#7aa85a', '#4a8a3a'][i % 3]); g.fillStyle = '#c8a878'; g.fillRect(x + 1, y - .9, .5, .5); },
  eggs(g, x, y) { fillEll(g, x, y - .5, 2.2, .9, '#c8a068'); for (const [dx, c] of [[-.8, '#f2e4cc'], [.4, '#c88a5a'], [.9, '#f4ecd8'], [-.1, '#d8b088']]) fillEll(g, x + dx, y - 1.2, .55, .7, c); },
  candles_bees(g, x, y) { for (const [dx, h] of [[-1, 3.2], [0, 4.2], [1, 2.6]]) { g.fillStyle = '#e8c868'; g.fillRect(x + dx - .4, y - h, .8, h); g.fillStyle = 'rgba(160,110,30,.3)'; for (let k = .5; k < h; k += .7) g.fillRect(x + dx - .4, y - k, .8, .15); fillEll(g, x + dx, y - h - .5, .25, .5, '#ffd070'); } },
  pressed_book(g, x, y) { g.fillStyle = '#6a4a3a'; g.fillRect(x - 2, y - 1.2, 4, 1.2); g.fillStyle = '#f2ead8'; g.fillRect(x - 1.8, y - 1.5, 3.6, .4); dot(g, x - .6, y - 1.6, .35, '#e88aa8'); dot(g, x + .5, y - 1.6, .3, '#f2d040'); },
  sea_glass_jar(g, x, y) { g.fillStyle = 'rgba(220,236,240,.55)'; rrect(g, x - 1.2, y - 3.2, 2.4, 3.2, .6); g.fill(); for (let i = 0; i < 7; i++) dot(g, x - .7 + (i % 3) * .7, y - .5 - Math.floor(i / 3) * .7, .35, ['#5a9a6a', '#9ad0c8', '#a8642a', '#eef2f0', '#2a4ab0'][i % 5]); },
  twine(g, x, y) { fillEll(g, x, y - .9, 1.1, 1, '#c8a878'); g.strokeStyle = 'rgba(120,90,50,.5)'; g.lineWidth = .15; for (let k = 0; k < 4; k++) { g.beginPath(); g.ellipse(x, y - .9, 1.1, .4 + k * .15, 0, 0, TAU); g.stroke(); } },
};

// ---- a fieldstone hearth (FURNITURE.fireplace with `stone: true`): rough stones, an oak beam for a mantel, an iron crane
// and a kettle, firewood stacked in the alcove. Lit as render/furniture.js decides ----
export function stoneHearth(g, o, se, lit) {
  const W = o.w * TS; shadow(g, W / 2, 0, W / 2 + 4, 2.6, .3);
  const stones = []; for (let y = -34; y < 0; y += 2.6) for (let x = -1 + ((y / 2.6) % 2 ? 1.6 : 0); x < W + 1; x += 3.4 + hash(x | 0, y | 0, 3)) stones.push([x, y]);
  g.fillStyle = '#6a625a'; g.fillRect(-1, -34, W + 2, 34);
  for (const [x, y] of stones) { const c = ['#a89a88', '#9a8e7e', '#b8aa96', '#8a8070', '#c0b4a0'][Math.floor(hash(x | 0, y | 0, 5) * 5)]; g.fillStyle = c; rrect(g, x, y + .2, 3 + hash(x | 0, y | 0, 6) * .8, 2.2, .9); g.fill(); g.fillStyle = 'rgba(255,255,255,.14)'; g.fillRect(x + .4, y + .4, 2, .4); }
  // the oak beam mantel and what's on it
  g.fillStyle = vgradFill(g, -22, -18.6, '#8a5e3a', '#5a3a22'); g.fillRect(-2.6, -22, W + 5.2, 3.4); g.fillStyle = 'rgba(255,220,170,.18)'; g.fillRect(-2.6, -22, W + 5.2, .6);
  for (const [i, t] of (o.things || ['jam_jars', 'candles_bees', 'bread']).entries()) (NATURE_THINGS[t] || NATURE_THINGS.jam_jars)(g, 4 + i * (W - 8) / 2, -22);
  // the firebox: a wide low opening, sooty, the fire on the dogs, the crane with the kettle
  const fx = 4, fw = W - 8; g.fillStyle = '#1e1612'; g.beginPath(); g.moveTo(fx, 0); g.lineTo(fx, -13); g.quadraticCurveTo(W / 2, -16, fx + fw, -13); g.lineTo(fx + fw, 0); g.closePath(); g.fill();
  g.fillStyle = 'rgba(60,40,30,.6)'; g.fillRect(fx + 1, -12, fw - 2, 2);
  if (lit) { g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = radial(g, W / 2, -4, 12, 'rgba(255,140,60,.55)', 'rgba(255,100,40,0)'); g.fillRect(fx, -14, fw, 14); g.restore();
    for (const [dx, w2] of [[-3, 6], [3, 6], [0, 7]]) { g.fillStyle = '#4a2e1a'; rrect(g, W / 2 + dx - w2 / 2, -2.4, w2, 1.6, .7); g.fill(); }
    fillEll(g, W / 2, -3.4, 7, 2.6, '#ff7a20'); fillEll(g, W / 2 - 2, -6.4, 3, 4.6, '#ffa040'); fillEll(g, W / 2 + 2.2, -5.6, 2.6, 3.8, '#ffc050'); fillEll(g, W / 2, -7.2, 1.6, 3.2, '#fff0c0'); }
  else for (const [dx, w2] of [[-3, 6], [3, 6], [0, 7]]) { g.fillStyle = '#7a5a3a'; rrect(g, W / 2 + dx - w2 / 2, -2.4, w2, 1.6, .7); g.fill(); fillEll(g, W / 2 + dx + w2 / 2 - .4, -1.6, .6, .7, '#c8a070'); }
  line(g, fx + 2, -12, fx + 2, -2, '#2a2a2a', .6); line(g, fx + 2, -11, W / 2 - 1, -11, '#2a2a2a', .5); line(g, W / 2 - 1, -11, W / 2 - 1, -9.4, '#2a2a2a', .3);
  fillEll(g, W / 2 - 1, -8, 2, 1.6, '#2e2e30'); g.fillStyle = '#2e2e30'; g.fillRect(W / 2 + .6, -9, 1.6, .5); fillEll(g, W / 2 - 1.4, -8.6, .8, .4, 'rgba(255,255,255,.2)');
  // a stack of split logs in the alcove beside it and a hearth stone across the front
  g.fillStyle = '#8a8070'; g.fillRect(-2, -1, W + 4, 1.4);
}

// ---- floor pieces ----
function craftBench(g, o) { // a sturdy bench under a pegboard of tools: a vise, jars of sea glass, a press, twine, the lamp
  const W = o.w * TS; shadow(g, W / 2, 0, W / 2 + 3, 2.4, .26);
  g.fillStyle = '#c8b090'; g.fillRect(1, -36, W - 2, 14); g.fillStyle = 'rgba(90,60,40,.4)'; for (let x = 3; x < W - 2; x += 2.4) for (let y = -34; y < -23; y += 2.4) g.fillRect(x, y, .4, .4); // the pegboard
  const tools = [[4, -33, 'saw'], [10, -33, 'shears'], [15, -34, 'brush'], [20, -33, 'chisel'], [26, -34, 'hammer'], [34, -33, 'pliers'], [40, -33, 'brush']];
  for (const [x, y, t] of tools) { if (x > W - 3) continue; if (t === 'saw') { g.fillStyle = '#c8ccd2'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 4, y + 1); g.lineTo(x + 4, y + 3); g.lineTo(x, y + 6); g.fill(); g.fillStyle = '#8a5a3a'; g.fillRect(x - 1.4, y, 1.6, 3); }
    else if (t === 'hammer') { line(g, x, y + 1, x, y + 8, '#a07040', .7); g.fillStyle = '#5a5a60'; g.fillRect(x - 1.6, y, 3.2, 1.4); }
    else if (t === 'shears') { line(g, x - 1, y, x + .8, y + 7, '#9aa0a8', .5); line(g, x + 1, y, x - .8, y + 7, '#9aa0a8', .5); g.strokeStyle = '#c8303a'; g.lineWidth = .5; g.beginPath(); g.arc(x - 1.2, y + .2, .9, 0, TAU); g.arc(x + 1.2, y + .2, .9, 0, TAU); g.stroke(); }
    else if (t === 'brush') { line(g, x, y + 1, x, y + 7, '#c8a070', .5); fillEll(g, x, y + 7.6, .6, 1, '#3a2a20'); }
    else { line(g, x, y, x, y + 6, t === 'pliers' ? '#3a6a9a' : '#a07040', .7); g.fillStyle = '#9aa0a8'; g.fillRect(x - .3, y + 6, .6, 2); } }
  // the bench: a thick top, an apron, a lower shelf with baskets
  box(g, 0, -14, W, 3, '#c89a6a', '#a87a4a', 5); for (const x of [1, W - 3]) { g.fillStyle = '#8a6040'; g.fillRect(x, -11, 2, 11); }
  g.fillStyle = '#9a7048'; g.fillRect(1, -4, W - 2, 1.4);
  for (let i = 0; i < 3; i++) { const x = 5 + i * (W - 12) / 2; g.fillStyle = hgradFill(g, x - 3, x + 3, '#d8b07a', '#a87a4a'); g.fillRect(x - 3, -8.6, 6, 4.6); g.strokeStyle = 'rgba(110,70,30,.35)'; g.lineWidth = .2; for (let y = -8; y < -4; y += 1) { g.beginPath(); g.moveTo(x - 3, y); g.lineTo(x + 3, y); g.stroke(); } }
  // on top: a flower press, sea glass in a jar, twine, a half-made wreath, a vise on the end
  const top = -19; g.fillStyle = '#8a5a3a'; g.fillRect(3, top - 1.6, 6, 1.6); g.fillStyle = '#f2ead8'; g.fillRect(3.4, top - 2.6, 5.2, 1); dot(g, 5, top - 2.8, .5, '#e88aa8'); dot(g, 7, top - 2.8, .4, '#8a78c8');
  NATURE_THINGS.sea_glass_jar(g, 13, top); NATURE_THINGS.twine(g, 17, top);
  if (W > 36) { g.strokeStyle = '#6a5a3a'; g.lineWidth = 1.6; g.beginPath(); g.ellipse(26, top - 1.4, 4.6, 1.6, 0, 0, TAU); g.stroke(); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; fillEll(g, 26 + Math.cos(a) * 4.6, top - 1.4 + Math.sin(a) * 1.6, .8, .6, i % 2 ? '#7a5a3a' : '#5a7a4a'); } }
  g.fillStyle = '#4a4e56'; g.fillRect(W - 5, top - 3, 4, 3); g.fillRect(W - 4.4, top - 4, 2.8, 1); line(g, W - 6, top - 1.4, W - 1, top - 1.4, '#9aa0a8', .4);
  // a little lamp on an arm
  line(g, W - 9, top, W - 9, top - 9, '#2a2a2a', .5); line(g, W - 9, top - 9, W - 13, top - 11, '#2a2a2a', .5); g.fillStyle = '#2f5a3a'; g.beginPath(); g.moveTo(W - 15, top - 9.6); g.lineTo(W - 11.6, top - 12.2); g.lineTo(W - 11, top - 9.4); g.closePath(); g.fill();
}
function woodStove(g, o, se) { // a black cast-iron cookstove on legs, a pipe going up, a kettle on the plate, the firebox glowing in the cold months
  const W = o.w * TS, lit = o.lit ?? (se === 'winter' || se === 'autumn'); shadow(g, W / 2, 0, W / 2 + 2, 2.2, .3);
  g.fillStyle = '#8a8070'; g.fillRect(-1, -1.2, W + 2, 1.2); // a slate hearth under it
  for (const x of [2, W - 4]) { g.fillStyle = '#1e1e20'; g.fillRect(x, -4, 2, 4); }
  box(g, 0, -15, W, 11, '#3a3a3e', '#26262a', 6); g.fillStyle = '#c8ccd2'; g.fillRect(0, -15.4, W, .6);
  g.fillStyle = '#18181a'; rrect(g, 3, -13, W * .42, 7, 1); g.fill(); if (lit) { g.fillStyle = radial(g, 3 + W * .21, -9.5, 5, 'rgba(255,170,70,.95)', 'rgba(220,80,20,.2)'); rrect(g, 3.6, -12.4, W * .42 - 1.2, 5.8, .8); g.fill(); }
  g.strokeStyle = '#6a6a70'; g.lineWidth = .3; for (let x = 4; x < 3 + W * .42; x += 1.2) { g.beginPath(); g.moveTo(x, -13); g.lineTo(x, -6); g.stroke(); }
  g.fillStyle = '#18181a'; rrect(g, W * .55, -13, W * .38, 7, 1); g.fill(); g.fillStyle = '#c8a040'; g.fillRect(W * .55 + 2, -10, W * .38 - 4, .6); // the oven
  fillEll(g, W * .3, -18, 3, 1, '#1a1a1c'); fillEll(g, W * .7, -18, 3, 1, '#1a1a1c');
  g.fillStyle = '#6a6e74'; fillEll(g, W * .7, -19.6, 2.4, 1.6, '#7a7e84'); g.fillRect(W * .7 - 2.4, -21, 4.8, 1.6); fillEll(g, W * .7, -21, 2.4, .8, '#9aa0a6'); line(g, W * .7 + 2.4, -20, W * .7 + 4, -22, '#7a7e84', .7);
  if (lit) for (let i = 0; i < 3; i++) { g.strokeStyle = `rgba(255,255,255,${.3 - i * .08})`; g.lineWidth = .4; g.beginPath(); g.moveTo(W * .7 + 4.2, -22.4 - i * 2); g.quadraticCurveTo(W * .7 + 5.4, -24 - i * 2, W * .7 + 4.6, -25.6 - i * 2); g.stroke(); }
  g.fillStyle = hgradFill(g, W * .2 - 2, W * .2 + 2, '#3a3a3e', '#1e1e22'); g.fillRect(W * .2 - 1.8, -58, 3.6, 38); g.fillStyle = '#4a4a4e'; g.fillRect(W * .2 - 2.3, -32, 4.6, 1.2);
}
function herbRack(g, o) { // a ladder of old wood hung from the beams on chains, bunches of herbs and flowers drying head down
  const W = o.w * TS, y0 = -(o.hang || 46); line(g, 2, y0 - 34, 2, y0, 'rgba(120,100,70,.7)', .4); line(g, W - 2, y0 - 34, W - 2, y0, 'rgba(120,100,70,.7)', .4);
  g.fillStyle = '#8a6a48'; g.fillRect(0, y0, W, 1.6); g.fillRect(0, y0 + 3.4, W, 1.2);
  const C = [['#6a8a4a', '#8aa86a'], ['#a08ac8', '#8a78c8'], ['#5a7a3a', '#c8b040'], ['#c86a5a', '#e8c070'], ['#7a9a6a', '#f2f0e0']];
  for (let i = 0; i < Math.floor(W / 3.4); i++) { const x = 2 + i * 3.4, [a, b] = C[i % C.length], L = 6 + hash(i, 3, 7) * 4; line(g, x, y0 + 1.6, x, y0 + 3, '#c8a878', .4);
    for (let k = 0; k < 7; k++) line(g, x, y0 + 3, x + (k - 3) * .35, y0 + 3 + L * (.6 + hash(i, k, 2) * .4), shade(a, .8), .3);
    for (let k = 0; k < 6; k++) fillEll(g, x + (hash(i, k, 4) - .5) * 2.6, y0 + 4 + L * hash(i, k, 5), .6, .9, k % 2 ? a : b); }
}
function butterChurn(g) { shadow(g, 7, 0, 5, 1.4, .24); g.fillStyle = hgradFill(g, 3, 11, '#e8dcc4', '#b8a888'); g.beginPath(); g.moveTo(3.4, 0); g.lineTo(3, -13); g.lineTo(11, -13); g.lineTo(10.6, 0); g.closePath(); g.fill();
  g.fillStyle = '#5a6a8a'; g.fillRect(3.2, -9, 7.8, 1.2); g.fillRect(3.3, -3, 7.6, 1); fillEll(g, 7, -13, 4, 1.1, '#8a6a4a'); line(g, 7, -13, 7, -22, '#a07850', .9); fillEll(g, 7, -22, 1.2, .6, '#8a6a4a'); }
function logBasket(g) { shadow(g, 8, 0, 7, 1.6, .22); for (let i = 0; i < 6; i++) { const x = 3.4 + (i % 3) * 3.6, y = -7.4 - Math.floor(i / 3) * 2.4; fillEll(g, x, y, 1.6, 1.4, '#7a5636'); fillEll(g, x + .2, y, 1.2, 1.1, '#d8b080'); }
  g.fillStyle = hgradFill(g, 1, 15, '#b8905a', '#8a6838'); g.beginPath(); g.moveTo(1, -7); g.lineTo(15, -7); g.lineTo(14, 0); g.lineTo(2, 0); g.fill(); g.strokeStyle = 'rgba(90,60,30,.45)'; g.lineWidth = .25; for (let y = -6; y < 0; y += 1.2) { g.beginPath(); g.moveTo(1.4, y); g.lineTo(14.6, y); g.stroke(); } }
function windowSeat(g, o) { const W = o.w * TS; shadow(g, W / 2, 0, W / 2 + 2, 2, .2); box(g, 0, -9, W, 9, '#e8dcc4', '#c8b490', 7);
  g.fillStyle = '#c86a5a'; rrect(g, .6, -14.4, W - 1.2, 3.6, 1.4); g.fill(); const Q = ['#e8c070', '#6a8ab0', '#f2e8d8', '#7a9a6a', '#c86a5a']; for (let i = 0; i < Math.floor(W / 2.4); i++) { g.fillStyle = Q[i % 5]; g.fillRect(1 + i * 2.4, -14, 2.2, 1.6); g.fillStyle = Q[(i + 2) % 5]; g.fillRect(1 + i * 2.4, -12.4, 2.2, 1.5); }
  for (const [x, c] of [[2.4, '#f2e8d8'], [W - 6.4, '#a8c0d8']]) { g.fillStyle = c; rrect(g, x, -19.4, 4.4, 5, 1.8); g.fill(); } NATURE_THINGS.pressed_book(g, W / 2, -14.6); }
function lantern(g, o) { fillEll(g, 6, 0, 3, .8, 'rgba(40,30,20,.2)'); g.fillStyle = '#2a2a2c'; g.fillRect(3.4, -1.2, 5.2, 1.2); g.fillStyle = 'rgba(255,220,150,.65)'; g.fillRect(4, -7, 4, 5.8); fillEll(g, 6, -4, 1, 1.6, '#ffe8a0');
  g.strokeStyle = '#2a2a2c'; g.lineWidth = .4; g.strokeRect(4, -7, 4, 5.8); g.fillStyle = '#2a2a2c'; g.beginPath(); g.moveTo(3.4, -7); g.lineTo(8.6, -7); g.lineTo(6, -9); g.closePath(); g.fill(); g.beginPath(); g.arc(6, -9.6, 1, Math.PI, 0); g.stroke(); }
function appleCrate(g, o, se) { shadow(g, 8, 0, 7, 1.6, .22); box(g, 1, -6, 14, 6, '#c8a070', '#a8804c', 4); const C = { apples: ['#c8302a', '#d8a030', '#e04a32'], squash: ['#e8862a', '#d8c060', '#5a8a3a'], potatoes: ['#c8a468', '#b8945a'] }[o.goods || 'apples'];
  for (let i = 0; i < 9; i++) dot(g, 3 + (i % 5) * 2.6, -10 - Math.floor(i / 5) * 1.4, 1.3, C[i % C.length]); g.fillStyle = 'rgba(80,50,20,.4)'; g.font = '600 2px Georgia'; g.textAlign = 'center'; g.fillText(o.label || 'DUNN', 8, -2.4); }
function herbPot(g, o) { shadow(g, 8, 0, 6, 1.4, .2); g.fillStyle = '#8a6a4a'; g.fillRect(2, -10, 12, 1.4); g.fillRect(3, -9, 1, 9); g.fillRect(12, -9, 1, 9); // a little stand under the window
  const kinds = o.herbs || ['#4a9a44', '#5aaa60', '#6a8a5a'];
  kinds.forEach((c, i) => { const x = 4 + i * 4; g.fillStyle = hgradFill(g, x - 1.6, x + 1.6, '#d87a4a', '#a85a32'); g.beginPath(); g.moveTo(x - 1.8, -14.6); g.lineTo(x + 1.8, -14.6); g.lineTo(x + 1.3, -11.4); g.lineTo(x - 1.3, -11.4); g.fill();
    for (let k = 0; k < 7; k++) fillEll(g, x + (hash(i, k, 3) - .5) * 3.2, -15.6 - hash(i, k, 4) * 3.4, 1, .7, k % 2 ? c : shade(c, 1.2)); }); }
// what you make: a three-legged driftwood stool, a clay pot, a reed basket, a tray of candles, a sea-glass mobile
function driftwoodStool(g, o) { shadow(g, 8, 0, 6, 1.6, .22); for (const [x0, x1] of [[4, 2], [12, 14], [8, 8.4]]) line(g, x0, -9, x1, 0, '#a8a094', 1.3); fillEll(g, 8, -9.6, 6, 2.4, '#8a8478'); fillEll(g, 8, -10.2, 5.6, 2.1, '#c8c0b2'); g.strokeStyle = 'rgba(120,110,95,.5)'; g.lineWidth = .2; for (let k = 1; k < 4; k++) { g.beginPath(); g.ellipse(8.4, -10.2, k * 1.3, k * .5, .1, 0, TAU); g.stroke(); } }
function clayPot(g, o) { const c = o.c || '#b8704a'; shadow(g, 8, 0, 5, 1.4, .22); g.fillStyle = hgradFill(g, 3, 13, shade(c, 1.1), shade(c, .72)); g.beginPath(); g.moveTo(5, 0); g.quadraticCurveTo(1.6, -6, 4.6, -11); g.lineTo(11.4, -11); g.quadraticCurveTo(14.4, -6, 11, 0); g.closePath(); g.fill();
  fillEll(g, 8, -11, 3.6, .9, shade(c, .6)); g.strokeStyle = rgba(shade(c, .6), .5); g.lineWidth = .3; for (const y of [-8, -5]) { g.beginPath(); g.moveTo(3.6, y); g.quadraticCurveTo(8, y + 1, 12.4, y); g.stroke(); }
  if (o.glaze) { g.fillStyle = rgba(o.glaze, .6); g.beginPath(); g.moveTo(4.6, -11); g.lineTo(11.4, -11); g.quadraticCurveTo(13, -9, 12.6, -7.4); g.quadraticCurveTo(8, -6, 3.4, -7.4); g.quadraticCurveTo(3, -9, 4.6, -11); g.fill(); }
  const fill = o.fill || 'grasses'; if (fill === 'grasses') for (let i = 0; i < 9; i++) { const a = -Math.PI / 2 + (i - 4) * .16; line(g, 8, -11, 8 + Math.cos(a) * 9, -11 + Math.sin(a) * 9, ['#d8c890', '#c8b478', '#e8dca8'][i % 3], .3); fillEll(g, 8 + Math.cos(a) * 9, -11 + Math.sin(a) * 9, .5, 1.3, '#e8dcb0', a + Math.PI / 2); }
  else for (let i = 0; i < 6; i++) fillEll(g, 6 + (i % 3) * 2, -12.6 - Math.floor(i / 3) * 1.6, 1.6, 1.1, ['#4a8a3a', '#5a9a44'][i % 2]); }
function reedBasket(g, o) { shadow(g, 8, 0, 6, 1.4, .2); const c = o.c || '#c8a868'; g.fillStyle = hgradFill(g, 2, 14, shade(c, 1.08), shade(c, .78)); g.beginPath(); g.moveTo(2.4, -7); g.lineTo(13.6, -7); g.lineTo(12.4, 0); g.lineTo(3.6, 0); g.closePath(); g.fill();
  g.strokeStyle = rgba(shade(c, .6), .55); g.lineWidth = .3; for (let y = -6.4; y < 0; y += 1.1) { g.beginPath(); g.moveTo(2.6, y); g.lineTo(13.4, y); g.stroke(); } for (let x = 3.4; x < 13; x += 1.4) { g.beginPath(); g.moveTo(x, -7); g.lineTo(x + .3, 0); g.stroke(); }
  fillEll(g, 8, -7, 5.6, 1.1, shade(c, .7)); g.strokeStyle = shade(c, .85); g.lineWidth = .7; g.beginPath(); g.moveTo(3, -7); g.quadraticCurveTo(8, -15, 13, -7); g.stroke();
  if (o.fill === 'pinecones') for (let i = 0; i < 4; i++) fillEll(g, 5.4 + i * 1.8, -7.6, .8, 1, '#7a5432'); else if (o.fill === 'eggs') for (let i = 0; i < 4; i++) fillEll(g, 5.4 + i * 1.8, -7.6, .7, .9, ['#f2e4cc', '#c88a5a'][i % 2]); }
function candleSet(g, o, se) { shadow(g, 8, 0, 5, 1.2, .2); g.fillStyle = '#8a6a4a'; rrect(g, 2.4, -6.2, 11.2, 1.4, .5); g.fill(); g.fillRect(4, -5, 1, 5); g.fillRect(11, -5, 1, 5);
  const c = o.c || '#e8c868'; for (const [x, h] of [[4.6, 6], [8, 8], [11.4, 5]]) { g.fillStyle = hgradFill(g, x - 1, x + 1, shade(c, 1.1), shade(c, .82)); g.fillRect(x - 1, -6.2 - h, 2, h); fillEll(g, x, -6.4 - h, .35, .8, '#ffd070'); fillEll(g, x, -6.6 - h, .9, 1.4, 'rgba(255,210,120,.25)'); } }
function seaglassMobile(g, o) { const W = TS, y0 = -(o.hang || 40), C = o.cols || ['#9ad0c8', '#5a9a6a', '#eef2f0', '#a8642a', '#2a4ab0'];
  line(g, W / 2, y0 - 30, W / 2, y0, 'rgba(160,150,130,.7)', .3); g.fillStyle = '#b8b0a2'; g.save(); g.translate(W / 2, y0); g.rotate(.06); rrect(g, -9, -.8, 18, 1.6, .8); g.fill(); g.restore();
  for (let i = 0; i < 6; i++) { const x = W / 2 - 8 + i * 3.2; line(g, x, y0 + .6, x, y0 + 6 + (i % 3) * 3, 'rgba(230,230,220,.6)', .15); for (let k = 0; k < 3; k++) { const yy = y0 + 2.4 + k * 2.4 + (i % 3) * 1.2; fillEll(g, x, yy, .9, .7, rgba(C[(i + k) % C.length], .85)); dot(g, x - .3, yy - .2, .25, 'rgba(255,255,255,.7)'); } } }

// ---- on the wall (wallDecor): pieces inside the wall face, X the left edge of the tile ----
const cy = (floorY, H, d) => Math.min(floorY - 4 - H, Math.max(floorY - FACE + 1.5, floorY - (d.h ?? 13) - H));
export const NATURE_WALL = {
  pressed_frame(g, d, X, floorY) { const W = 10, H = 12, x = X + (d.w || 1) * TS / 2 - W / 2, y = cy(floorY, H, d); g.fillStyle = 'rgba(30,20,30,.22)'; g.fillRect(x + 1, y + 1, W, H);
    g.fillStyle = '#c8a070'; g.fillRect(x, y, W, H); g.fillStyle = '#fbf6ea'; g.fillRect(x + 1.2, y + 1.2, W - 2.4, H - 2.4); const C = d.cols || PRESSED;
    for (let i = 0; i < 5; i++) { const fx = x + 3 + (i % 2) * 4, fy = y + 3 + Math.floor(i / 2) * 3; line(g, fx, fy + 2.6, fx + .4, fy + .4, '#7a9a5a', .2); for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; fillEll(g, fx + Math.cos(a) * .7, fy + Math.sin(a) * .7, .55, .35, C[i % C.length], a); } dot(g, fx, fy, .3, '#f2d040'); } },
  shell_mirror(g, d, X, floorY) { const r = 6.4, x = X + (d.w || 1) * TS / 2, y = cy(floorY, r * 2, d) + r; fillEll(g, x + 1, y + 1, r + 1, r + 1, 'rgba(30,20,30,.2)');
    g.fillStyle = vgradFill(g, y - r, y + r, '#e4ecf0', '#9ab0be'); g.beginPath(); g.arc(x, y, r - 1.4, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(x - 2.4, y - 3, .8, 5);
    const C = d.cols || ['#f2d690', '#e8a080', '#e8e0d4', '#c8b8b0']; for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; fillEll(g, x + Math.cos(a) * r, y + Math.sin(a) * r, 1.4, 1.1, C[i % C.length], a); dot(g, x + Math.cos(a) * r - .3, y + Math.sin(a) * r - .3, .35, 'rgba(255,255,255,.5)'); } },
  driftwood_frame(g, d, X, floorY) { const W = 13, H = 11, x = X + (d.w || 1) * TS / 2 - W / 2, y = cy(floorY, H, d); g.fillStyle = 'rgba(30,20,30,.2)'; g.fillRect(x + 1, y + 1, W, H);
    const C = d.cols || ['#9ac0d8', '#f2e8d0', '#6a9a7a']; g.fillStyle = vgradFill(g, y, y + H, C[0], C[1]); g.fillRect(x + 1.5, y + 1.5, W - 3, H - 3); g.fillStyle = C[2]; g.beginPath(); g.moveTo(x + 1.5, y + H - 1.5); g.quadraticCurveTo(x + W / 2, y + H * .4, x + W - 1.5, y + H * .65); g.lineTo(x + W - 1.5, y + H - 1.5); g.fill();
    for (const [x0, y0, x1, y1] of [[x - 1, y + .6, x + W + 1.4, y + .2], [x - .6, y + H - .6, x + W + 1, y + H - .2], [x + .6, y - 1, x + .2, y + H + 1], [x + W - .6, y - .6, x + W - .2, y + H + 1.2]]) line(g, x0, y0, x1, y1, '#b0a898', 1.5); },
  wreath(g, d, X, floorY) { const r = 6, x = X + (d.w || 1) * TS / 2, y = cy(floorY, r * 2, d) + r; fillEll(g, x + 1, y + 1, r + 1.4, r + 1.4, 'rgba(30,20,30,.16)'); const dry = d.kind === 'dried';
    for (let i = 0; i < 26; i++) { const a = i / 26 * TAU, rr = r + (hash(i, 2, 3) - .5) * 1.4; fillEll(g, x + Math.cos(a) * rr, y + Math.sin(a) * rr, 1.6, 1.1, dry ? ['#c8a878', '#b8906a', '#d8c098'][i % 3] : ['#3e6a3a', '#5a7a4a', '#2e5a32'][i % 3], a); }
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + .2; if (dry) fillEll(g, x + Math.cos(a) * r, y + Math.sin(a) * r, 1, 1, (d.cols || PRESSED)[i % 6]); else { fillEll(g, x + Math.cos(a) * r, y + Math.sin(a) * r, .9, 1.4, '#7a5432', a); fillEll(g, x + Math.cos(a) * r - .2, y + Math.sin(a) * r - .3, .5, .7, '#9a7048', a); } }
    g.fillStyle = d.bow || '#a8283a'; g.beginPath(); g.moveTo(x, y + r); g.lineTo(x - 2.4, y + r - 1.4); g.lineTo(x - 2.4, y + r + 1.4); g.closePath(); g.moveTo(x, y + r); g.lineTo(x + 2.4, y + r - 1.4); g.lineTo(x + 2.4, y + r + 1.4); g.closePath(); g.fill(); },
  dried_bundle(g, d, X, floorY) { const x = X + (d.w || 1) * TS / 2, y = floorY - FACE + 3; dot(g, x, y, .4, '#5a5a5a'); line(g, x, y, x, y + 2, '#c8a878', .3); const C = d.cols || ['#8a78c8', '#c8a878', '#e8c070', '#a85a6a'];
    for (let i = 0; i < 9; i++) { const a = Math.PI / 2 + (i - 4) * .1; line(g, x, y + 2, x + Math.cos(a) * 11, y + 2 + Math.sin(a) * 11, '#8a8a5a', .25); fillEll(g, x + Math.cos(a) * 11, y + 2 + Math.sin(a) * 11, .9, 1.4, C[i % C.length], a); } g.fillStyle = '#c8a878'; g.fillRect(x - 1, y + 2.6, 2, 1); },
  watercolour(g, d, X, floorY) { const W = 13, H = 10, x = X + (d.w || 1) * TS / 2 - W / 2, y = cy(floorY, H, d); g.fillStyle = 'rgba(30,20,30,.2)'; g.fillRect(x + 1, y + 1, W, H); g.fillStyle = '#e8dcc0'; g.fillRect(x, y, W, H); g.fillStyle = '#fdfaf2'; g.fillRect(x + 1, y + 1, W - 2, H - 2);
    const C = d.cols || ['#a8c8e0', '#d8b8d0', '#7aa86a']; g.globalAlpha = .7; g.fillStyle = C[0]; g.fillRect(x + 1.6, y + 1.6, W - 3.2, 3.6); g.fillStyle = C[1]; fillEll(g, x + W * .6, y + 4.4, 3.4, 1.4, C[1]); g.fillStyle = C[2]; g.beginPath(); g.moveTo(x + 1.6, y + H - 1.6); g.quadraticCurveTo(x + W * .4, y + 4.6, x + W - 1.6, y + 6); g.lineTo(x + W - 1.6, y + H - 1.6); g.fill(); g.globalAlpha = 1; },
  quilt_hang(g, d, X, floorY) { const W = (d.w || 2) * TS - 4, H = 18, x = X + 2, y = floorY - FACE + 2; line(g, x - 1, y, x + W + 1, y, '#8a6a4a', .9); const Q = d.cols || ['#c86a5a', '#e8c070', '#6a8ab0', '#f2e8d8', '#7a9a6a', '#d8a8b8'];
    for (let r = 0; r < 6; r++) for (let c = 0; c < Math.floor(W / 3); c++) { g.fillStyle = Q[(r * 3 + c * 2 + (r % 2)) % Q.length]; g.fillRect(x + c * 3, y + .8 + r * 2.9, 3, 2.9); if ((r + c) % 3 === 0) { g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.moveTo(x + c * 3, y + .8 + r * 2.9); g.lineTo(x + c * 3 + 3, y + .8 + r * 2.9 + 2.9); g.lineTo(x + c * 3, y + .8 + r * 2.9 + 2.9); g.fill(); } }
    g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = .15; g.strokeRect(x, y + .8, Math.floor(W / 3) * 3, 17.4); },
  driftwood_shelf(g, d, X, floorY) { const W = (d.w || 2) * TS - 3, x = X + 1.5, y = floorY - 13; g.fillStyle = 'rgba(30,20,30,.2)'; g.fillRect(x + 1, y + 1, W, 2); g.fillStyle = vgradFill(g, y, y + 2.2, '#d0c8b8', '#9a9284'); rrect(g, x, y, W, 2.2, 1); g.fill();
    for (const [k, t] of (d.things || ['sea_glass_jar', 'candles_bees', 'jam_jars']).entries()) (NATURE_THINGS[t] || NATURE_THINGS.jam_jars)(g, x + 3 + k * (W - 6) / 2, y); },
};

export const NATURE_FURNITURE = {
  craft_bench: { draw: craftBench, h: 40, desc: 'A workbench under a pegboard of tools: a flower press, sea glass in a jar, twine, a little lamp. Things get made here.' },
  wood_stove: { draw: woodStove, use: 'cook', h: 60, desc: 'A black cast-iron cookstove, a kettle always on the plate.', light: { y: -10, r: 40, c: [255, 160, 80], kind: 'fire' } },
  herb_rack: { draw: herbRack, overhead: true, h: 60, desc: 'Herbs and flowers drying head down from the beams.' },
  butter_churn: { draw: butterChurn, h: 22, desc: 'A stoneware butter churn, the dasher worn smooth.' },
  log_basket: { draw: logBasket, h: 12, desc: 'Split logs for the fire.' },
  window_seat: { draw: windowSeat, use: 'sit', h: 18, desc: 'A window seat with a patchwork quilt and two cushions.' },
  lantern: { draw: lantern, h: 12, light: { y: -5, r: 30, c: [255, 210, 140], kind: 'candle' }, desc: 'A storm lantern.' },
  apple_crate: { draw: appleCrate, h: 12, desc: 'A crate from the orchard.' },
  herb_pot: { draw: herbPot, h: 20, desc: 'Herbs in pots on a little stand by the window: basil, mint, thyme.' },
  driftwood_stool: { draw: driftwoodStool, use: 'sit', h: 12, desc: 'A three-legged stool of driftwood, made by hand.' },
  clay_pot: { draw: clayPot, h: 22, desc: 'A pot of stream-bank clay, fired by hand.' },
  reed_basket: { draw: reedBasket, h: 16, desc: 'A basket woven from reeds.' },
  candle_set: { draw: candleSet, h: 16, light: { y: -14, r: 26, c: [255, 210, 140], kind: 'candle' }, desc: 'Candles poured by hand.' },
  seaglass_mobile: { draw: seaglassMobile, overhead: true, h: 60, desc: 'Sea glass on threads from a piece of driftwood, turning in the draught.' },
};
export const NATURE_NAMES = { craft_bench: 'The craft bench', wood_stove: 'The cookstove', herb_rack: 'Herbs drying', butter_churn: 'A butter churn', log_basket: 'A log basket', window_seat: 'The window seat', lantern: 'A lantern', apple_crate: 'A crate of apples', herb_pot: 'Herbs on the windowsill',
  driftwood_stool: 'A driftwood stool', clay_pot: 'A clay pot', reed_basket: 'A reed basket', candle_set: 'Candles', seaglass_mobile: 'A sea-glass mobile' };
export const NATURE_DECOR_NAMES = { pressed_frame: 'Pressed flowers, framed', shell_mirror: 'A shell mirror', driftwood_frame: 'A driftwood frame', wreath: 'A wreath', dried_bundle: 'A dried bundle', watercolour: 'A watercolour', quilt_hang: 'A quilt', driftwood_shelf: 'A driftwood shelf' };
