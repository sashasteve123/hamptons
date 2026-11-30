// More outdoor props: beach life (a beach bar, folding chairs, coolers, picnic blankets, bonfires, a volleyball
// net, a surfboard rack, life rings, driftwood, windbreaks), gardens and estates (a gazebo, statues, stone urns,
// a garden table under its umbrella, pool floats, a tennis court, lanterns) and the town and harbour (a
// lighthouse, a flower cart, an ice-cream cart, a motor yacht at her mooring, lobster traps, bunting, a
// hydrant). Same conventions as props.js: drawn about the anchor (base centre, or bottom-left for 'left'),
// y up is negative, in world units. Merged into PROPS there.
import { hash, shade } from '../core/util.js';
import { rrect, ell, fillEll, shadow, vgradFill, hgradFill } from './paint.js';
import { mix } from '../core/util.js'; // MAP

const stripes = (g, x, y, w, h, a, b, n) => { for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? b : a; g.fillRect(x + i * w / n, y, w / n + .05, h); } };
const post = (g, x, y0, y1, c = '#b89a70', w = 1.6) => { g.fillStyle = c; g.fillRect(x - w / 2, y1, w, y0 - y1); };

// ---------- beach ----------
function beachBar(g, o) { // a weathered shack on a little deck: striped valance, bottles behind, stools in front
  const c = o.c || '#1f3a62', W = 30;
  shadow(g, 2, 2, 40, 7, .2); g.fillStyle = '#c8b090'; g.fillRect(-W - 4, -6, W * 2 + 8, 7); g.fillStyle = 'rgba(120,90,60,.35)'; for (let x = -W - 4; x < W + 4; x += 5) g.fillRect(x, -6, .5, 7);
  g.fillStyle = '#e8e0d0'; g.fillRect(-W, -46, W * 2, 30); g.fillStyle = 'rgba(150,130,110,.25)'; for (let x = -W; x < W; x += 3.2) g.fillRect(x, -46, .4, 30); // the back wall, white shingle
  g.fillStyle = '#9a7a58'; g.fillRect(-W + 4, -38, W * 2 - 8, 1.4); g.fillRect(-W + 4, -29, W * 2 - 8, 1.4);
  for (let i = 0; i < 16; i++) { const x = -W + 6 + i * 3.4, sh = i % 2 ? -38 : -29; g.fillStyle = ['#2f6a3a', '#c8a040', '#7a2a2a', '#d8e8f0', '#3a5a2a', '#f2e8c8'][i % 6]; rrect(g, x, sh - 5 - (i % 3), 1.8, 5 + (i % 3), .6); g.fill(); }
  g.fillStyle = '#f4f0e6'; g.fillRect(-W - 2, -18, W * 2 + 4, 13); g.fillStyle = 'rgba(160,140,120,.3)'; for (let x = -W - 2; x < W + 2; x += 4) g.fillRect(x, -18, .5, 13);
  g.fillStyle = '#b8946a'; g.fillRect(-W - 3, -20, W * 2 + 6, 2.4); // the counter top
  for (const [x, cc] of [[-18, '#f2d040'], [-6, '#f4f0e6'], [8, '#e8506a']]) { g.fillStyle = 'rgba(220,240,250,.7)'; g.fillRect(x, -24, 2.4, 4); g.fillStyle = cc; g.fillRect(x + .3, -22.6, 1.8, 2.4); }
  g.fillStyle = '#7a5a3a'; g.fillRect(-W - 1, -62, 1.6, 44); g.fillRect(W - .6, -62, 1.6, 44);
  stripes(g, -W - 4, -60, W * 2 + 8, 8, c, '#f4f0e6', 16); g.fillStyle = shade(c, .8); for (let i = 0; i < 16; i++) { g.beginPath(); const x = -W - 4 + i * (W * 2 + 8) / 16; g.moveTo(x, -52); g.lineTo(x + (W * 2 + 8) / 32, -49.5); g.lineTo(x + (W * 2 + 8) / 16, -52); g.fill(); }
  g.fillStyle = '#f4f0e6'; rrect(g, -12, -66, 24, 6, 1.5); g.fill(); g.fillStyle = c; g.font = 'italic 600 4.2px Georgia, serif'; g.textAlign = 'center'; g.fillText(o.label || 'The Shack', 0, -61.6);
  for (const x of [-20, -8, 4, 16]) { g.fillStyle = '#8a6a48'; g.fillRect(x - .5, -9, 1, 9); g.fillRect(x + 2.5, -9, 1, 9); fillEll(g, x + 1.5, -9.5, 3.2, 1.5, '#d8c8a8'); }
}
function beachChair(g, o) { // a low folding beach chair, canvas sling in stripes
  const c = o.c || '#3d8fae'; shadow(g, 1, 1, 7, 2, .2); g.strokeStyle = '#c8a878'; g.lineWidth = 1; g.beginPath(); g.moveTo(-5, 0); g.lineTo(-4, -12); g.moveTo(5, 0); g.lineTo(4, -12); g.moveTo(-5, -5); g.lineTo(5, -5); g.stroke();
  for (let i = 0; i < 5; i++) { g.fillStyle = i % 2 ? '#f4f0e6' : c; g.beginPath(); g.moveTo(-4 + i * 1.6, -12); g.lineTo(-4 + (i + 1) * 1.6, -12); g.lineTo(-4.4 + (i + 1) * 1.76, -4); g.lineTo(-4.4 + i * 1.76, -4); g.fill(); }
}
function cooler(g, o) { shadow(g, 1, 1, 6, 2, .2); g.fillStyle = o.c || '#3d7fb6'; rrect(g, -5, -7, 10, 7, 1.2); g.fill(); g.fillStyle = '#f4f0e6'; rrect(g, -5.4, -9, 10.8, 2.6, 1); g.fill(); g.fillStyle = 'rgba(0,0,0,.15)'; g.fillRect(-4, -3, 8, .5); g.strokeStyle = '#d8d8d8'; g.lineWidth = .6; g.beginPath(); g.arc(0, -9, 3, Math.PI, 0); g.stroke(); }
function blanket(g, o) { // a picnic blanket: gingham, a basket, a bottle in the shade, two glasses
  const c = o.c || '#c8505a'; g.save(); g.rotate(o.rot || -.06); fillEll(g, 1, 1, 15, 3, 'rgba(60,40,30,.08)');
  g.fillStyle = '#fbf6ec'; g.fillRect(-13, -20, 26, 20); g.fillStyle = c; g.globalAlpha = .55; for (let i = 0; i < 6; i++) { g.fillRect(-13 + i * 4.4, -20, 2.2, 20); g.fillRect(-13, -20 + i * 3.4, 26, 1.7); } g.globalAlpha = 1;
  g.fillStyle = '#c8945a'; rrect(g, 3, -17, 8, 5.5, 1); g.fill(); g.strokeStyle = '#8a5a30'; g.lineWidth = .6; g.beginPath(); g.arc(7, -17, 3, Math.PI, 0); g.stroke(); g.fillStyle = 'rgba(120,70,30,.3)'; g.fillRect(3, -14.5, 8, .5);
  g.fillStyle = '#2f5a3a'; g.fillRect(-8, -16, 1.6, 5); g.fillRect(-7.7, -18, 1, 2); fillEll(g, -2, -7, 1.3, 1.3, 'rgba(230,240,245,.9)'); fillEll(g, 1, -6, 1.3, 1.3, 'rgba(230,240,245,.9)'); fillEll(g, -2, -7, .8, .8, '#f2d888'); g.restore();
}
function bonfire(g, o) { // stones round a teepee of driftwood (lit after dark: the flames are drawn live)
  shadow(g, 1, 1, 12, 3, .18); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28; fillEll(g, Math.cos(a) * 9, -2.5 + Math.sin(a) * 3.2, 2.2, 1.5, ['#8a8478', '#a09a8c', '#7a7468'][i % 3]); }
  fillEll(g, 0, -2.5, 7, 2.4, '#3a2c26'); g.strokeStyle = '#b8a48a'; g.lineWidth = 1.6; g.lineCap = 'round'; for (const [a, b] of [[-6, 4], [6, -3], [-2, 6], [3, -6]]) { g.beginPath(); g.moveTo(a, -1.5); g.lineTo(b * .2, -12); g.stroke(); }
  g.strokeStyle = '#d8c8a8'; g.lineWidth = 2; g.beginPath(); g.moveTo(12, 1); g.lineTo(20, -1); g.stroke(); g.beginPath(); g.moveTo(-12, 2); g.lineTo(-19, 0); g.stroke();
}
function volleyNet(g, o) { const W = (o.w || 5) * 16; shadow(g, W / 2, 1, W / 2, 2, .12); post(g, 0, 0, -24, '#e8e4dc', 1.4); post(g, W, 0, -24, '#e8e4dc', 1.4);
  g.strokeStyle = 'rgba(40,40,40,.5)'; g.lineWidth = .3; for (let x = 0; x <= W; x += 2) { g.beginPath(); g.moveTo(x, -22); g.lineTo(x, -15); g.stroke(); } for (let y = -22; y <= -15; y += 2) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
  g.fillStyle = '#ffffff'; g.fillRect(0, -23, W, 1.4); g.strokeStyle = 'rgba(120,110,100,.5)'; g.lineWidth = .3; g.beginPath(); g.moveTo(0, -24); g.lineTo(-5, 0); g.moveTo(W, -24); g.lineTo(W + 5, 0); g.stroke();
  fillEll(g, W * .3, -1.8, 2.2, 2.2, '#f8f4e8'); g.strokeStyle = '#3d8fae'; g.lineWidth = .5; g.beginPath(); g.arc(W * .3, -1.8, 2.2, .3, 2.2); g.stroke(); g.strokeStyle = '#f2d040'; g.beginPath(); g.arc(W * .3, -1.8, 2.2, 2.6, 4.4); g.stroke(); }
function surfRack(g, o) { shadow(g, 1, 1, 14, 3, .2); const cols = o.cols || ['#f2d040', '#f4f0e6', '#3d8fae', '#e8506a'];
  cols.forEach((c, i) => { const x = -10 + i * 6.6; g.save(); g.translate(x, -1); g.rotate(-.12); fillEll(g, 0, -14, 2.6, 15, c); g.fillStyle = shade(c, .8); g.fillRect(-.3, -28, .6, 27); g.restore(); });
  g.fillStyle = '#8a6a48'; g.fillRect(-14, -12, 28, 1.6); g.fillRect(-14, -3, 28, 1.6); g.fillRect(-14, -14, 1.6, 14); g.fillRect(12.4, -14, 1.6, 14); }
function lifeRing(g) { shadow(g, 1, 1, 4, 1.4, .2); post(g, 0, 0, -24, '#b89a70', 2); g.fillStyle = '#9a7a58'; g.fillRect(-3, -24, 6, 1.4);
  g.lineWidth = 2.4; for (let i = 0; i < 8; i++) { g.strokeStyle = i % 2 ? '#f4f0e6' : '#e8502a'; g.beginPath(); g.arc(0, -15, 4.6, i * .785, (i + 1) * .785); g.stroke(); } }
function driftwood(g, o) { g.save(); g.rotate(o.rot || .08); fillEll(g, 0, 1, 14, 2, 'rgba(60,40,30,.12)'); g.strokeStyle = '#c8b8a0'; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(-13, 0); g.quadraticCurveTo(0, -2.5, 12, -1); g.stroke(); g.lineWidth = 1.4; g.beginPath(); g.moveTo(-4, -1.4); g.lineTo(-8, -5); g.moveTo(6, -1.6); g.lineTo(9, -4.4); g.stroke(); g.strokeStyle = 'rgba(120,100,80,.4)'; g.lineWidth = .4; g.beginPath(); g.moveTo(-10, -.6); g.lineTo(8, -1.4); g.stroke(); g.restore(); }
function windbreak(g, o) { const W = (o.w || 3) * 16, c = o.c || '#3d8fae'; shadow(g, W / 2, 1, W / 2, 2, .14); stripes(g, 0, -12, W, 11, c, '#f4f0e6', Math.round(W / 4));
  g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(0, -2.5, W, 1.5); for (let x = 0; x <= W; x += W / Math.round(W / 14)) post(g, x, 1, -14, '#a8885e', 1.2); }

// ---------- gardens and estates ----------
function gazebo(g, o) { // a white octagonal gazebo with a shingled roof and a finial
  shadow(g, 2, 2, 30, 7, .2); fillEll(g, 0, -4, 26, 6, '#e8e2d6'); fillEll(g, 0, -5, 24, 5, '#f2ece2');
  g.fillStyle = 'rgba(70,50,40,.12)'; fillEll(g, 0, -6, 20, 4, 'rgba(70,50,40,.12)');
  for (const x of [-23, -12, 0, 12, 23]) { g.fillStyle = '#fbf8f2'; g.fillRect(x - 1.2, -36 + Math.abs(x) * .1, 2.4, 31 - Math.abs(x) * .1); }
  g.strokeStyle = '#fbf8f2'; g.lineWidth = 1; g.beginPath(); g.moveTo(-23, -14); g.lineTo(-12, -13); g.moveTo(12, -13); g.lineTo(23, -14); g.stroke(); for (let x = -22; x < -12; x += 2.2) { g.beginPath(); g.moveTo(x, -14); g.lineTo(x, -7); g.stroke(); } for (let x = 13; x < 23; x += 2.2) { g.beginPath(); g.moveTo(x, -14); g.lineTo(x, -7); g.stroke(); }
  g.fillStyle = '#fbf8f2'; g.fillRect(-27, -40, 54, 4); g.fillStyle = 'rgba(0,0,0,.06)'; g.fillRect(-27, -37, 54, 1);
  g.fillStyle = vgradFill(g, -62, -40, '#7a8a96', '#5a6a76'); g.beginPath(); g.moveTo(-30, -40); g.quadraticCurveTo(-14, -48, -3, -60); g.lineTo(3, -60); g.quadraticCurveTo(14, -48, 30, -40); g.closePath(); g.fill();
  g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = .5; for (let k = 1; k < 5; k++) { g.beginPath(); g.moveTo(-30 + k * 5, -40 - k * 3.6); g.lineTo(30 - k * 5, -40 - k * 3.6); g.stroke(); } for (const x of [-15, 0, 15]) { g.beginPath(); g.moveTo(x * .2, -60); g.lineTo(x * 1.9, -40); g.stroke(); }
  g.fillStyle = '#fbf8f2'; g.fillRect(-1.2, -66, 2.4, 6); fillEll(g, 0, -67, 2, 2, '#c8a040');
}
function statue(g, o) { // a classical figure on a plinth, weathered marble
  shadow(g, 2, 1, 8, 2.4, .22); g.fillStyle = vgradFill(g, -14, 0, '#e8e2d6', '#c8c0b2'); g.fillRect(-6, -14, 12, 14); g.fillStyle = '#f0eadf'; g.fillRect(-7, -15.6, 14, 2.2); g.fillRect(-7, -1.6, 14, 1.6);
  g.fillStyle = hgradFill(g, -5, 5, '#f4f0ea', '#c8c2b8'); g.beginPath(); g.moveTo(-4, -16); g.quadraticCurveTo(-5, -26, -3, -30); g.lineTo(3, -30); g.quadraticCurveTo(5, -24, 4, -16); g.closePath(); g.fill(); // the drapery
  g.strokeStyle = 'rgba(140,130,120,.4)'; g.lineWidth = .4; for (const x of [-2, 0, 2]) { g.beginPath(); g.moveTo(x, -29); g.quadraticCurveTo(x + .8, -22, x - .4, -16.5); g.stroke(); }
  g.strokeStyle = '#e8e2d8'; g.lineWidth = 1.6; g.lineCap = 'round'; g.beginPath(); g.moveTo(3, -29); g.quadraticCurveTo(7, -32, 5, -36); g.stroke(); // an arm raised
  fillEll(g, 0, -33, 2.4, 2.8, '#efe9e0'); fillEll(g, -.6, -34.4, 2.4, 1.6, '#ddd6ca'); g.fillStyle = 'rgba(120,140,110,.25)'; g.fillRect(-6, -6, 12, 6);
}
function urn(g, o) { const fl = o.color === 'white' ? ['#fbfaf6', '#eef0e8'] : o.color === 'blue' ? ['#7d9ce6', '#a9bff2'] : ['#e88aa8', '#f2a9c0'];
  shadow(g, 1, 1, 7, 2, .22); g.fillStyle = '#d8d0c2'; g.fillRect(-4, -8, 8, 8); g.fillStyle = '#e6dfd2'; g.fillRect(-5, -9.4, 10, 1.6);
  g.fillStyle = vgradFill(g, -20, -10, '#e8e2d6', '#c0b8aa'); g.beginPath(); g.moveTo(-3, -10); g.quadraticCurveTo(-9, -12, -8, -18); g.lineTo(8, -18); g.quadraticCurveTo(9, -12, 3, -10); g.fill(); g.fillStyle = '#efe8dc'; g.fillRect(-9, -19.4, 18, 2);
  for (let i = 0; i < 14; i++) { const x = (hash(i, 3) - .5) * 16, y = -21 - hash(i, 4) * 6; fillEll(g, x, y, 2.4, 2, i % 3 ? '#4a7a3a' : '#3a6a2e'); } for (let i = 0; i < 12; i++) fillEll(g, (hash(i, 5) - .5) * 15, -22 - hash(i, 6) * 6, 1.5, 1.3, fl[i % 2]);
  g.strokeStyle = '#4a7a3a'; g.lineWidth = .8; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 8, -18); g.quadraticCurveTo(s * 11, -12, s * 9.5, -6); g.stroke(); fillEll(g, s * 9.5, -6, 1.2, 1, fl[0]); }
}
function gardenSet(g, o) { // a round iron table, chairs, and a big square market umbrella over it
  const c = o.c || '#f4f0e6'; shadow(g, 2, 1, 18, 5, .18); fillEll(g, 0, -2, 20, 5, 'rgba(40,30,30,.08)');
  for (const [x, y, f] of [[-12, -3, 1], [12, -3, -1], [0, 2, 0]]) { g.fillStyle = '#f2efe8'; if (f) { g.fillRect(x - 3, -10 + y, 6, 1.4); g.fillRect(x + f * 2.4 - .6, -16 + y, 1.2, 7); g.fillRect(x - 2.6, -10 + y, .9, 7); g.fillRect(x + 1.7, -10 + y, .9, 7); } else { g.fillRect(x - 3.4, -8 + y, 6.8, 1.4); g.fillRect(x - 3, -8 + y, .9, 6); g.fillRect(x + 2.1, -8 + y, .9, 6); } }
  fillEll(g, 0, -11, 9, 3, '#f6f4ee'); g.fillStyle = '#e8e4da'; g.fillRect(-.7, -11, 1.4, 10); fillEll(g, -2, -11.6, 1.2, 1.2, 'rgba(230,240,245,.9)'); fillEll(g, 3, -11.4, 1.4, 1, '#e88aa8');
  g.fillStyle = '#d8d2c6'; g.fillRect(-.6, -42, 1.2, 31);
  g.fillStyle = c; g.beginPath(); g.moveTo(-24, -34); g.lineTo(0, -46); g.lineTo(24, -34); g.closePath(); g.fill(); g.fillStyle = shade(c, .88); g.beginPath(); g.moveTo(0, -46); g.lineTo(24, -34); g.lineTo(6, -34); g.fill();
  g.fillStyle = shade(c, .92); for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(-24 + i * 6, -34); g.lineTo(-21 + i * 6, -31.6); g.lineTo(-18 + i * 6, -34); g.fill(); }
}
function poolFloat(g, o) { if (o.kind === 'donut') { fillEll(g, 1, 1.5, 9, 3.4, 'rgba(20,60,80,.18)'); fillEll(g, 0, -1, 9, 4, '#f2a0b8'); fillEll(g, 0, -1.2, 3.4, 1.5, '#7cc6d8'); for (let i = 0; i < 8; i++) { g.fillStyle = ['#f2d040', '#fbfaf6', '#7ac6e8'][i % 3]; g.fillRect(Math.cos(i * .8) * 6.4 - .6, -1 + Math.sin(i * .8) * 2.6 - .3, 1.2, .5); } return; }
  fillEll(g, 1, 1.5, 9, 3, 'rgba(20,60,80,.18)'); fillEll(g, 0, -1, 9, 3.6, '#f28aa8'); fillEll(g, 0, -1.3, 3.6, 1.4, '#7cc6d8'); // a flamingo: the ring, the neck, the head
  g.strokeStyle = '#f28aa8'; g.lineWidth = 2.2; g.lineCap = 'round'; g.beginPath(); g.moveTo(6, -2); g.quadraticCurveTo(11, -8, 8, -13); g.stroke(); fillEll(g, 7, -14, 2.2, 1.8, '#f28aa8'); g.fillStyle = '#2a2020'; g.fillRect(4.4, -14.4, 1.6, 1); fillEll(g, -7, -3, 3, 2, '#f6a8c0'); }
function tennisCourt(g, o) { // flat: a green hard court in its surround, white lines, the net across the middle of the long side
  const W = o.w * 16, D = o.d * 16, m = 8; g.fillStyle = '#5a8a5a'; g.fillRect(0, -D, W, D); g.fillStyle = o.c || '#4a7a8a'; g.fillRect(m, -D + m, W - m * 2, D - m * 2);
  g.save(); if (W > D) { g.translate(0, -D); } else { g.translate(0, 0); g.rotate(-Math.PI / 2); } // draw along the long axis, net across it
  const L = Math.max(W, D) - m * 2, S = Math.min(W, D) - m * 2; g.translate(m, m);
  g.strokeStyle = '#f4f2ec'; g.lineWidth = 1; g.strokeRect(0, 0, L, S); const al = S * .12, sv = L * .27; g.beginPath();
  g.moveTo(0, al); g.lineTo(L, al); g.moveTo(0, S - al); g.lineTo(L, S - al); g.moveTo(L / 2 - sv, al); g.lineTo(L / 2 - sv, S - al); g.moveTo(L / 2 + sv, al); g.lineTo(L / 2 + sv, S - al); g.moveTo(L / 2 - sv, S / 2); g.lineTo(L / 2 + sv, S / 2); g.stroke();
  g.fillStyle = 'rgba(30,30,30,.3)'; g.fillRect(L / 2 + .6, -3, 2, S + 6); g.fillStyle = '#f4f2ec'; g.fillRect(L / 2 - .5, -3, 1, S + 6); g.fillStyle = '#3a3a3a'; g.fillRect(L / 2 - 1, -4.4, 2, 2); g.fillRect(L / 2 - 1, S + 2.4, 2, 2);
  fillEll(g, L * .3, S * .7, 1.2, 1.2, '#d8f040'); fillEll(g, L * .76, S * .25, 1.2, 1.2, '#d8f040'); g.restore(); }
function lantern(g) { shadow(g, 1, 1, 4, 1.4, .2); g.fillStyle = '#2a2a2e'; g.fillRect(-.7, -20, 1.4, 20); g.fillRect(-2, -1.4, 4, 1.4); g.fillStyle = '#3a3a40'; rrect(g, -2.8, -27, 5.6, 7, 1); g.fill(); g.fillStyle = '#ffe6a8'; g.fillRect(-1.8, -25.6, 3.6, 4.4); g.fillStyle = '#2a2a2e'; g.beginPath(); g.moveTo(-3.6, -27); g.lineTo(0, -29.6); g.lineTo(3.6, -27); g.fill(); }

// ---------- town and harbour ----------
function lighthouse(g) { // a white tower, a red band, the black lantern room and its gallery
  shadow(g, 3, 2, 18, 4, .24); g.fillStyle = '#e8e2d6'; g.fillRect(-16, -8, 32, 8); g.fillStyle = '#d8d0c2'; g.fillRect(-16, -2, 32, 2);
  g.fillStyle = hgradFill(g, -10, 10, '#fbf9f4', '#d8d2c8'); g.beginPath(); g.moveTo(-11, -8); g.lineTo(-7, -96); g.lineTo(7, -96); g.lineTo(11, -8); g.closePath(); g.fill();
  g.fillStyle = hgradFill(g, -10, 10, '#d0383a', '#9a2228'); g.beginPath(); g.moveTo(-9.4, -44); g.lineTo(-8.6, -62); g.lineTo(8.6, -62); g.lineTo(9.4, -44); g.closePath(); g.fill();
  for (const y of [-26, -74]) { g.fillStyle = '#2a3440'; rrect(g, -1.4, y, 2.8, 4.4, 1.2); g.fill(); }
  g.fillStyle = '#2a2a30'; g.fillRect(-11, -98, 22, 2.4); g.strokeStyle = '#2a2a30'; g.lineWidth = .4; for (let x = -10; x <= 10; x += 2) { g.beginPath(); g.moveTo(x, -98); g.lineTo(x, -102); g.stroke(); } g.fillRect(-11, -102.6, 22, .8);
  g.fillStyle = '#ffe6a8'; g.fillRect(-5, -110, 10, 10); g.strokeStyle = '#2a2a30'; g.lineWidth = .6; g.strokeRect(-5, -110, 10, 10); g.beginPath(); g.moveTo(0, -110); g.lineTo(0, -100); g.stroke();
  g.fillStyle = '#2a2a30'; g.beginPath(); g.moveTo(-7, -110); g.quadraticCurveTo(0, -120, 7, -110); g.fill(); g.fillRect(-.5, -122, 1, 4); fillEll(g, 0, -122.5, 1.2, 1.2, '#2a2a30');
  g.fillStyle = '#f4f0e6'; g.fillRect(14, -16, 12, 16); g.fillStyle = '#9a3a3a'; g.beginPath(); g.moveTo(12, -16); g.lineTo(20, -24); g.lineTo(28, -16); g.fill(); g.fillStyle = '#2a3440'; g.fillRect(18, -10, 3, 4); // the keeper's shed
}
function flowerCart(g, o) { shadow(g, 2, 2, 18, 3, .2); g.fillStyle = '#7a5a3a'; g.fillRect(-16, -12, 32, 2); g.fillStyle = o.c || '#2f5a3a'; g.fillRect(-15, -10, 30, 7);
  for (const x of [-10, 10]) { fillEll(g, x, -2.5, 4, 4, '#2a2420'); fillEll(g, x, -2.5, 2.6, 2.6, '#c8a878'); } g.strokeStyle = '#7a5a3a'; g.lineWidth = 1; g.beginPath(); g.moveTo(16, -10); g.lineTo(24, -6); g.stroke();
  const B = [['#f2a0b8', '#fbfaf6'], ['#f2d040', '#f8e890'], ['#7d9ce6', '#fbfaf6'], ['#e85a6a', '#f2a0b8'], ['#fbfaf6', '#c8a8e8']];
  B.forEach((cs, i) => { const x = -12 + i * 6; g.fillStyle = '#b8bcc0'; g.fillRect(x - 2.4, -16, 4.8, 4.4); for (let k = 0; k < 7; k++) { fillEll(g, x + (hash(i, k) - .5) * 5, -18 - hash(k, i) * 5, 1.8, 1.5, k % 3 ? cs[0] : cs[1]); } for (let k = 0; k < 3; k++) fillEll(g, x + (k - 1) * 2, -16.6, 1.4, .9, '#4a7a3a'); });
  g.fillStyle = '#fbf6ec'; g.fillRect(-6, -9, 12, 4); g.fillStyle = '#3b2a2e'; g.font = 'italic 3px Georgia, serif'; g.textAlign = 'center'; g.fillText('Flowers', 0, -6.2); }
function iceCreamCart(g, o) { const c = o.c || '#e8a0b0'; shadow(g, 1, 2, 12, 3, .2); g.fillStyle = '#fbfaf6'; rrect(g, -10, -14, 20, 11, 2); g.fill(); g.fillStyle = c; g.fillRect(-10, -9, 20, 2);
  for (const x of [-6, 6]) { fillEll(g, x, -2.6, 2.6, 2.6, '#2a2420'); fillEll(g, x, -2.6, 1.4, 1.4, '#d8d8d8'); } g.fillStyle = '#c8c8c8'; g.fillRect(-.5, -36, 1, 22);
  g.fillStyle = c; g.beginPath(); g.moveTo(-15, -30); g.quadraticCurveTo(0, -42, 15, -30); g.closePath(); g.fill(); g.fillStyle = '#fbfaf6'; for (let i = 0; i < 6; i += 2) { g.beginPath(); g.moveTo(0, -38.6); g.lineTo(-15 + i * 5, -30); g.lineTo(-10 + i * 5, -30); g.closePath(); g.fill(); }
  for (const [x, s] of [[-4, '#f8f0d8'], [0, '#f2a0b8'], [4, '#8a5a3a']]) fillEll(g, x, -15, 1.8, 1.4, s); g.fillStyle = '#3b2a2e'; g.font = 'italic 2.8px Georgia, serif'; g.textAlign = 'center'; g.fillText('Ices', 0, -5); }
function yachtMoored(g, o) { const c = o.c || '#fbfaf6'; fillEll(g, 0, 1.5, 44, 5, 'rgba(20,40,60,.22)');
  g.fillStyle = c; g.beginPath(); g.moveTo(-40, -11); g.lineTo(-40, -2); g.quadraticCurveTo(-38, 0, -32, 0); g.lineTo(32, 0); g.quadraticCurveTo(42, -3, 46, -12); g.closePath(); g.fill(); g.fillStyle = o.band || '#1f3a62'; g.fillRect(-38, -4, 78, 1.4);
  g.fillStyle = '#f4f2ec'; rrect(g, -28, -21, 48, 10, 2); g.fill(); rrect(g, -20, -28, 28, 8, 2); g.fill(); g.fillStyle = '#2a3440'; g.fillRect(-24, -18, 40, 3.2); g.fillRect(-16, -26, 20, 2.6);
  g.fillStyle = '#c8c8c8'; g.fillRect(-4, -36, 1, 8); g.fillStyle = '#b8864a'; g.fillRect(-40, -12, 10, 1.4); g.fillStyle = '#1f3a62'; g.font = 'italic 3px Georgia, serif'; g.textAlign = 'left'; g.fillText(o.label || 'Wind Song', 22, -6); }
function lobsterTraps(g) { shadow(g, 1, 1, 13, 3, .2); const trap = (x, y, c) => { g.fillStyle = c; g.fillRect(x - 7, y - 7, 14, 7); g.strokeStyle = 'rgba(40,40,40,.4)'; g.lineWidth = .3; for (let k = x - 6; k < x + 7; k += 1.6) { g.beginPath(); g.moveTo(k, y - 7); g.lineTo(k, y); g.stroke(); } g.fillStyle = '#8a6a48'; g.fillRect(x - 7, y - 7.6, 14, 1); };
  trap(-6, 0, '#5a8a6a'); trap(7, 0, '#c8a868'); trap(0, -7.4, '#3a6a7a'); for (const [x, c] of [[-14, '#e8502a'], [14, '#f2d040']]) { g.fillStyle = '#e8e0d0'; g.fillRect(x - .3, -14, .6, 6); fillEll(g, x, -6, 2, 3, c); g.fillStyle = '#f4f0e6'; g.fillRect(x - 2, -6.4, 4, 1); } }
function bunting(g, o) { const W = (o.w || 6) * 16, cs = o.cols || ['#c8283a', '#f4f0e6', '#1f3a62']; post(g, 0, 0, -28, '#e8e2d6', 1.4); post(g, W, 0, -28, '#e8e2d6', 1.4);
  g.strokeStyle = 'rgba(60,50,50,.5)'; g.lineWidth = .3; g.beginPath(); g.moveTo(0, -27); g.quadraticCurveTo(W / 2, -19, W, -27); g.stroke(); const n = Math.round(W / 5);
  for (let i = 1; i < n; i++) { const x = i * W / n, u = x / W, y = -27 + 4 * (1 - (2 * u - 1) ** 2) * 2; g.fillStyle = cs[i % cs.length]; g.beginPath(); g.moveTo(x - 1.6, y); g.lineTo(x + 1.6, y); g.lineTo(x, y + 4); g.fill(); } }
function hydrant(g) { shadow(g, 1, 1, 3, 1, .2); g.fillStyle = '#c8283a'; rrect(g, -2, -8, 4, 8, 1); g.fill(); fillEll(g, 0, -8, 2.2, 1.4, '#d8383a'); g.fillRect(-3.4, -5.6, 6.8, 1.6); fillEll(g, 0, -9.4, .8, .8, '#e8e0d0'); }

// ==== MAP ==== -------------------------------------------------------------------------------------------------
// The forest's trees (beech, birch, tall pine, an old oak with a swing, dogwood, spruce: each through the seasons),
// a fallen log to sit on, a mossy boulder and a stump; and the town's small things: a lemonade stand, market stalls,
// crates of books and fruit, a chalkboard, a coin telescope, a barrel of flowers, a busker's open case, a bike rack,
// a picnic table, a garden gate and a rose arbour, a hand-painted signpost.
const leaf = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, r, r * .86, 0, 0, 7); g.fill(); };
function crown(g, cx, cy, rx, ry, cols, seed, n = 22, holes = 0) { // a leafy mass: dark under, clumps lit from the upper left, flecks
  leaf(g, cx + 2, cy + 2.5, Math.max(rx, ry) * .2, cols[0]); g.save(); g.translate(cx, cy); g.scale(1, ry / rx); leaf(g, 1.6, 2, rx * .92, shade(cols[0], .82)); g.restore();
  for (let i = 0; i < n; i++) { const a = hash(i, seed, 1) * 6.283, d = Math.sqrt(hash(i, seed, 2)), x = cx + Math.cos(a) * rx * d * .8, y = cy + Math.sin(a) * ry * d * .8, r = rx * (.22 + hash(i, seed, 3) * .14);
    const lit = Math.max(0, Math.min(1, .55 - (x - cx) / rx * .5 - (y - cy) / ry * .5)); if (holes && hash(i, seed, 4) < holes) continue;
    leaf(g, x, y, r, mix(cols[0], cols[2], lit)); leaf(g, x - r * .25, y - r * .3, r * .55, mix(cols[1], cols[3], lit * .9)); }
  for (let i = 0; i < n * 1.5; i++) { const a = hash(i, seed, 7) * 7, d = Math.sqrt(hash(i, seed, 8)), x = cx + Math.cos(a) * rx * d * .85, y = cy + Math.sin(a) * ry * d * .85; if (x - cx + y - cy < rx * .1) { g.fillStyle = cols[3]; g.globalAlpha = .7; g.fillRect(x, y, 1, 1); g.globalAlpha = 1; } }
}
function limbs(g, x, y, a, len, w, depth, seed, c, max = 5) { if (depth > max || len < 2) return; const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len;
  g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo((x + x2) / 2 + Math.sin(depth + seed) * len * .1, (y + y2) / 2, x2, y2); g.stroke();
  limbs(g, x2, y2, a - .38 - hash(depth, len | 0, seed) * .3, len * .74, w * .64, depth + 1, seed + 1, c, max); limbs(g, x2, y2, a + .34 + hash(len | 0, depth, seed) * .3, len * .7, w * .6, depth + 1, seed + 2, c, max); }
const SEASON_LEAF = {
  beech: { spring: ['#5e9a3a', '#82bc4e', '#a6d468', '#d2ec96'], summer: ['#2f6a2e', '#407e36', '#5a9a44', '#86bc5a'], autumn: ['#8a4a1e', '#b8682a', '#d8923a', '#f0bc5a'] },
  birch: { spring: ['#7aae4a', '#9ac85e', '#bce07a', '#e0f2a8'], summer: ['#4a8a3a', '#64a448', '#86be5a', '#b0d878'], autumn: ['#a88a1e', '#d0b030', '#ecd050', '#fbec8a'] },
  old_oak: { spring: ['#4e8a34', '#6aa444', '#8cc058', '#b8dc7c'], summer: ['#28562a', '#386e30', '#4e883a', '#76a650'], autumn: ['#6a3a1a', '#9a4a22', '#c0682a', '#d89a44'] },
  dogwood: { spring: ['#e8e0e6', '#f4eef2', '#fbf8fb', '#ffffff'], summer: ['#3f7a36', '#55923f', '#6fae47', '#94c75c'], autumn: ['#7a1e22', '#a82a2a', '#c8463a', '#e07a5a'] },
};
function woodTree(g, o, se) {
  const k = o.kind || 'beech', s = o.scale || 1, seed = o.seed || 3, winter = se === 'winter';
  if (k === 'tall_pine' || k === 'spruce') { const h = (k === 'spruce' ? 12 : 44) * s; shadow(g, 10 * s, 2, 22 * s, 6 * s, .26);
    if (k === 'tall_pine') { g.fillStyle = hgradFill(g, -2.4 * s, 2.4 * s, '#a8684a', '#5a3428'); g.beginPath(); g.moveTo(-2.6 * s, 0); g.lineTo(-1.4 * s, -h - 10 * s); g.lineTo(1.4 * s, -h - 10 * s); g.lineTo(2.6 * s, 0); g.fill(); g.fillStyle = 'rgba(40,20,10,.35)'; for (let y = -4; y > -h; y -= 3.4) g.fillRect(-1.5 * s, y, 1.4 * s, .6);
      const cols = winter ? ['#24423a', '#2e5444', '#3e6a52', '#5a8466'] : ['#1f4232', '#2a5840', '#3a6e4e', '#5a9068'];
      limbs(g, 0, -h * .7, -2.4, 9 * s, 1.2, 3, seed, '#5a3a2a', 3); limbs(g, 0, -h * .8, -.7, 9 * s, 1.2, 3, seed + 3, '#5a3a2a', 3);
      [[-7, -h - 2, 12, 7], [7, -h - 6, 11, 7], [-2, -h - 13, 13, 8], [3, -h - 21, 9, 6], [-8, -h - 9, 7, 5]].forEach(([x, y, rx, ry], i) => crown(g, x * s, y * s / s, rx * s, ry * s, cols, seed + i, 9));
      if (winter) for (const [x, y] of [[-7, -h - 6], [7, -h - 10], [-2, -h - 18]]) fillEll(g, x * s, y, 6 * s, 1.6, 'rgba(250,252,255,.9)'); return; }
    // a spruce: a dark cone in tiers
    g.fillStyle = '#5a3a2a'; g.fillRect(-1.6 * s, -h, 3.2 * s, h); const cols = ['#183a2e', '#22483a', '#2f5e48', '#4e7e62'];
    for (let t = 0; t < 7; t++) { const y = -h - t * 7 * s, w = (17 - t * 2.2) * s; g.fillStyle = mix(cols[0], cols[2], t / 8); g.beginPath(); g.moveTo(-w, y); g.lineTo(0, y - 10 * s); g.lineTo(w, y); g.quadraticCurveTo(0, y + 3, -w, y); g.fill(); g.fillStyle = cols[3]; g.globalAlpha = .5; g.beginPath(); g.moveTo(-w * .7, y - 1); g.lineTo(-w * .1, y - 8 * s); g.lineTo(0, y - 2); g.fill(); g.globalAlpha = 1; if (winter) { g.fillStyle = 'rgba(250,252,255,.9)'; g.beginPath(); g.moveTo(-w * .8, y - 1.5); g.lineTo(0, y - 9 * s); g.lineTo(w * .5, y - 3); g.fill(); } }
    return; }
  const T = { beech: [30, 25, 26, 3.2, '#9a9a96'], birch: [16, 20, 30, 1.6, '#f2efe8'], old_oak: [42, 30, 22, 6, '#6a5240'], dogwood: [17, 13, 14, 1.8, '#6a5444'] }[k] || [26, 22, 24, 3, '#6b5240'];
  const [rx0, ry0, h0, tw0, bark] = T, rx = rx0 * s, ry = ry0 * s, h = h0 * s, tw = tw0 * s, cy = -h - ry * .5;
  shadow(g, rx * .35, 2, rx * 1.05, ry * .4, .3);
  // the trunk (birches: two or three white stems with dark marks)
  const stems = k === 'birch' ? [[-3, -.12], [2.5, .1], ...(seed % 2 ? [[0, 0]] : [])] : [[0, 0]];
  for (const [dx, lean] of stems) { g.save(); g.translate(dx * s, 0); g.rotate(lean); const TH = k === 'birch' ? h + ry * .9 : h + 4;
    g.fillStyle = hgradFill(g, -tw, tw, shade(bark, 1.12), shade(bark, k === 'birch' ? .82 : .66)); g.beginPath(); g.moveTo(-tw * (k === 'old_oak' ? 1.6 : 1.15), 0); g.quadraticCurveTo(-tw * .7, -TH * .5, -tw * .55, -TH); g.lineTo(tw * .55, -TH); g.quadraticCurveTo(tw * .7, -TH * .5, tw * (k === 'old_oak' ? 1.6 : 1.15), 0); g.closePath(); g.fill();
    if (k === 'birch') { g.fillStyle = '#2a2a2a'; for (let y = -3; y > -TH; y -= 3 + hash(y | 0, seed, 5) * 3) g.fillRect(-tw * .6 + hash(y | 0, seed, 6) * tw * .4, y, tw * (.4 + hash(y | 0, seed, 7) * .5), .55); }
    if (k === 'old_oak') { g.strokeStyle = 'rgba(30,20,10,.35)'; g.lineWidth = .5; for (let i = 0; i < 6; i++) { const x = -tw + i * tw * .4; g.beginPath(); g.moveTo(x, 0); g.quadraticCurveTo(x + 1, -h * .5, x * .5, -h); g.stroke(); } if (!winter) fillEll(g, -tw * .5, -h * .3, tw * .5, h * .18, 'rgba(110,140,60,.55)'); /* moss on the north side */ }
    g.restore(); }
  const L = SEASON_LEAF[k] || SEASON_LEAF.beech;
  if (k === 'dogwood' && se === 'spring') { // in flower before its leaves: fine grey branches starred with white blossom, a haze of new green
    limbs(g, 0, -h + 2, -Math.PI / 2, ry * .8, tw * .8, 0, seed, '#7a6a5e', 5); limbs(g, 0, -h * .9, -2.4, rx * .55, tw * .6, 1, seed + 3, '#7a6a5e', 4); limbs(g, 0, -h * .9, -.7, rx * .55, tw * .6, 1, seed + 5, '#7a6a5e', 4);
    for (let i = 0; i < 26; i++) { const a = hash(i, seed, 40) * 6.283, d = Math.sqrt(hash(i, seed, 41)), x = Math.cos(a) * rx * d, y = cy + Math.sin(a) * ry * d; fillEll(g, x, y, 1.4, 1, 'rgba(150,196,110,.45)'); }
    for (let i = 0; i < 58; i++) { const a = hash(i, seed, 20) * 6.283, d = Math.sqrt(hash(i, seed, 21)), x = Math.cos(a) * rx * d * .95, y = cy + Math.sin(a) * ry * d * .95, r = .9 + hash(i, seed, 22) * .5, tint = hash(i, seed, 23) > .8 ? '#f6dce6' : '#fbfaf6';
      g.fillStyle = 'rgba(60,50,40,.18)'; g.beginPath(); g.ellipse(x + .4, y + .5, r * 1.3, r * .8, 0, 0, 7); g.fill(); g.fillStyle = tint; for (let p = 0; p < 4; p++) { g.beginPath(); g.ellipse(x + Math.cos(p * 1.571 + .4) * r * .8, y + Math.sin(p * 1.571 + .4) * r * .7, r * .62, r * .42, p * 1.571 + .4, 0, 7); g.fill(); } g.fillStyle = '#b8c060'; g.fillRect(x - .25, y - .25, .5, .5); }
    return; }
  if (winter) { limbs(g, 0, -h + 2, -Math.PI / 2, ry * .7, tw * .9, 0, seed, shade(bark, .8), 5); if (k === 'old_oak') { limbs(g, 0, -h * .8, -2.5, rx * .5, tw * .7, 1, seed + 5, shade(bark, .8), 4); limbs(g, 0, -h * .85, -.6, rx * .5, tw * .7, 1, seed + 7, shade(bark, .8), 4); }
    for (let i = 0; i < 10; i++) fillEll(g, (hash(i, seed, 9) - .5) * rx * 1.3, cy - ry * .3 + (hash(i, seed, 10) - .5) * ry, 2.4 + hash(i, seed, 11) * 2.4, .9, 'rgba(250,252,255,.85)'); }
  else {
    if (k === 'old_oak') { limbs(g, 0, -h * .9, -2.6, rx * .45, tw * .7, 1, seed + 5, shade(bark, .85), 2); limbs(g, 0, -h * .9, -.55, rx * .45, tw * .7, 1, seed + 7, shade(bark, .85), 2); }
    const cols = L[se] || L.summer; crown(g, 0, cy, rx, ry, cols, seed, k === 'old_oak' ? 34 : k === 'birch' ? 16 : 26, k === 'birch' ? .25 : 0);
    if (k === 'old_oak' || k === 'beech') { crown(g, -rx * .55, cy + ry * .35, rx * .45, ry * .4, cols, seed + 11, 10); crown(g, rx * .55, cy + ry * .3, rx * .45, ry * .42, cols, seed + 13, 10); }
    if (k === 'dogwood' && se === 'spring') for (let i = 0; i < 26; i++) { const a = hash(i, seed, 20) * 6.283, d = Math.sqrt(hash(i, seed, 21)), x = Math.cos(a) * rx * d * .9, y = cy + Math.sin(a) * ry * d * .9; g.fillStyle = '#ffffff'; for (let p = 0; p < 4; p++) { g.beginPath(); g.ellipse(x + Math.cos(p * 1.57) * .9, y + Math.sin(p * 1.57) * .9, .8, .55, p * 1.57, 0, 7); g.fill(); } g.fillStyle = '#c8d070'; g.fillRect(x - .3, y - .3, .6, .6); }
    if (se === 'autumn') for (let i = 0; i < 8; i++) fillEll(g, (hash(i, seed, 30) - .5) * rx * 2.2, 1 + hash(i, seed, 31) * 6 - 2, 1.2, .6, L.autumn[i % 4]); /* fallen leaves round the foot */ }
  // a swing hung from a low branch: a wooden seat on two ropes, or one rope with a knot (over the water at the pond)
  if (o.swing) { const bx = rx * .55, by = cy + ry * .45; g.strokeStyle = shade(bark, .8); g.lineWidth = tw * .6; g.beginPath(); g.moveTo(tw * .3, -h * .9); g.quadraticCurveTo(bx * .5, by - 6, bx + 6, by); g.stroke();
    const sway = (seed % 5) * .4; g.strokeStyle = '#d8c8a0'; g.lineWidth = .6;
    if (o.swing === 'rope') { g.beginPath(); g.moveTo(bx + 2, by); g.quadraticCurveTo(bx + 3 + sway, by + 20, bx + 2 + sway, -6); g.stroke(); fillEll(g, bx + 2 + sway, -7, 1.6, 2, '#c8b088'); }
    else { g.beginPath(); g.moveTo(bx - 3, by); g.lineTo(bx - 3 + sway, -9); g.moveTo(bx + 4, by); g.lineTo(bx + 4 + sway, -9); g.stroke(); g.fillStyle = 'rgba(40,30,30,.2)'; g.fillRect(bx - 3, -1, 9, 1.4); g.fillStyle = '#9a6a42'; g.fillRect(bx - 4.5 + sway, -10, 10, 2); g.fillStyle = '#b8845a'; g.fillRect(bx - 4.5 + sway, -10, 10, .7); } }
}
function fallenLog(g, o, se) { const L = (o.len || 2.6) * 16, r = 4.2; shadow(g, 2, 1.5, L * .55, 3, .25);
  g.fillStyle = vgradFill(g, -r * 2, 0, '#8a6a4e', '#4e3a2c'); g.beginPath(); g.moveTo(-L / 2, -r * 2 + .5); g.lineTo(L / 2, -r * 2 + 1); g.lineTo(L / 2, 0); g.lineTo(-L / 2, -.5); g.closePath(); g.fill();
  g.strokeStyle = 'rgba(30,20,14,.35)'; g.lineWidth = .4; for (let i = 0; i < 9; i++) { const y = -r * 2 + 1 + i * .9; g.beginPath(); g.moveTo(-L / 2 + 2, y); g.lineTo(L / 2 - 3, y + hash(i, 3, 4) * .6); g.stroke(); }
  fillEll(g, L / 2, -r, 2.2, r, '#c8a478'); g.strokeStyle = '#a88458'; g.lineWidth = .35; for (const q of [1.6, 1, .5]) { g.beginPath(); g.ellipse(L / 2, -r, 2.2 * q, r * q, 0, 0, 7); g.stroke(); }
  if (se !== 'winter') { fillEll(g, -L * .2, -r * 2 + .8, L * .22, 1.4, 'rgba(110,150,60,.85)'); fillEll(g, -L * .26, -r * 2 + .4, L * .1, .9, 'rgba(150,190,80,.8)'); fillEll(g, L * .2, -r * 2 + 1, 4, 1, 'rgba(110,150,60,.7)'); }
  else fillEll(g, 0, -r * 2 + .6, L * .45, 1.2, 'rgba(250,252,255,.92)');
  if (se === 'autumn') for (let i = 0; i < 4; i++) { const x = -L * .3 + i * 3.2, y = -r * 2 + 1; g.fillStyle = '#efe6d2'; g.fillRect(x - .25, y - 1.2, .5, 1.2); g.fillStyle = ['#c89a5a', '#a8784a', '#e2c896', '#b86a3a'][i]; g.beginPath(); g.ellipse(x, y - 1.2, 1.2, .8, 0, Math.PI, 0); g.fill(); } }
function boulder(g, o, se) { const s = o.scale || 1; shadow(g, 3, 1, 10 * s, 3 * s, .25); g.fillStyle = vgradFill(g, -12 * s, 0, '#b0aaa0', '#7a746c'); g.beginPath(); g.moveTo(-9 * s, 0); g.quadraticCurveTo(-10 * s, -9 * s, -2 * s, -11 * s); g.quadraticCurveTo(8 * s, -10 * s, 9 * s, -2 * s); g.lineTo(8 * s, 0); g.closePath(); g.fill();
  fillEll(g, -3 * s, -8 * s, 4 * s, 2 * s, 'rgba(255,250,240,.22)'); if (se !== 'winter') { fillEll(g, -4 * s, -10 * s, 4 * s, 1.4 * s, 'rgba(100,140,60,.8)'); fillEll(g, 3 * s, -9.6 * s, 3 * s, 1.1 * s, 'rgba(130,170,70,.7)'); } else fillEll(g, 0, -10.4 * s, 7 * s, 1.6 * s, 'rgba(250,252,255,.92)'); }
function stump(g, o, se) { shadow(g, 2, 1, 6, 2, .25); g.fillStyle = hgradFill(g, -4, 4, '#8a6a4e', '#4e3a2c'); g.fillRect(-4, -6, 8, 6); fillEll(g, 0, -6, 4, 1.8, '#c8a478'); g.strokeStyle = '#a88458'; g.lineWidth = .3; for (const q of [.7, .4]) { g.beginPath(); g.ellipse(0, -6, 4 * q, 1.8 * q, 0, 0, 7); g.stroke(); } if (se === 'autumn') { g.fillStyle = '#d8a050'; g.beginPath(); g.ellipse(-4.5, -3, 2, 1, -.3, Math.PI, 0); g.fill(); } }
function lemonade(g, o) { shadow(g, 2, 1.5, 14, 3, .2); g.fillStyle = '#c8a070'; g.fillRect(-12, -11, 24, 2); stripes(g, -12, -9, 24, 9, '#f6e27a', '#fbf8ee', 8); g.fillStyle = '#9a7650'; g.fillRect(-11, -9, 1.2, 9); g.fillRect(9.8, -9, 1.2, 9);
  g.fillStyle = 'rgba(240,250,250,.75)'; rrect(g, -7, -18, 5, 7, 1); g.fill(); g.fillStyle = '#f6e27a'; g.fillRect(-6.4, -16, 3.8, 4.6); for (const x of [0, 3, 6]) { g.fillStyle = 'rgba(250,250,250,.9)'; g.fillRect(x, -14, 2, 3); g.fillStyle = '#f6e27a'; g.fillRect(x + .2, -13, 1.6, 1.8); }
  g.fillStyle = 'rgba(220,240,250,.7)'; g.fillRect(8, -15, 3, 4); g.fillStyle = '#c8a040'; g.fillRect(8.6, -12.4, 1.8, .9);
  g.fillStyle = '#8a6a48'; g.fillRect(-14, -30, 1, 30); g.fillStyle = '#fbf8ee'; rrect(g, -21, -34, 16, 7, 1); g.fill(); g.fillStyle = '#c8283a'; g.font = 'bold 3px Georgia, serif'; g.textAlign = 'center'; g.fillText(o.label || 'LEMONADE', -13, -31.6); g.fillStyle = '#2f5a8a'; g.font = 'italic 2.4px Georgia, serif'; g.fillText(o.price || '25¢ · ice cold', -13, -28.6); }
const GOODS = { fruit: ['#e8402a', '#f2a030', '#f6d24a', '#c8283a', '#8ac040'], veg: ['#3f8a3a', '#e85a2a', '#8a3a6a', '#f2d040', '#6aa040'], flowers: ['#f4a0b8', '#ffffff', '#e8506a', '#c86ad8', '#f6d26a'], fish: ['#b8c4cc', '#8a9aa6', '#d8e0e4', '#e88a6a'], bread: ['#d8a060', '#c08040', '#e8c080', '#a86a3a'], honey: ['#e8a828', '#f2c04a', '#c8881a', '#f6dc8a'], books: ['#8a2a2a', '#2a4a7a', '#d8c08a', '#3a6a4a', '#e8d8c0'], pies: ['#c8783a', '#e8b06a', '#8a3a4a', '#f2d8a8'] };
function crateRow(g, x, y, w, goods, seed) { const C = GOODS[goods] || GOODS.fruit; g.fillStyle = '#a88458'; g.fillRect(x, y - 4, w, 4); g.fillStyle = '#8a6a48'; g.fillRect(x, y - 2.2, w, .5);
  for (let i = 0; i < w / 1.8; i++) { const cx = x + 1 + i * 1.8 + (hash(i, seed, 1) - .5) * .5, cy = y - 4.4 - hash(i, seed, 2) * 1.2; if (goods === 'books') { g.fillStyle = C[i % C.length]; g.fillRect(cx - .7, y - 7 - (i % 3), 1.4, 3 + (i % 3)); } else fillEll(g, cx, cy, 1.1, .95, C[Math.floor(hash(i, seed, 3) * C.length)]); } }
function marketStall(g, o, se) { const W = (o.w || 3) * 16, c = o.c || '#2f6a8a'; shadow(g, 3, 1.5, W * .55, 3.5, .22);
  g.fillStyle = '#8a6a48'; g.fillRect(-W / 2 + 1, -26, 1.4, 26); g.fillRect(W / 2 - 2.4, -26, 1.4, 26);
  g.fillStyle = '#c8a878'; g.fillRect(-W / 2, -11, W, 2); g.fillStyle = '#efe6d2'; g.fillRect(-W / 2, -9, W, 9); g.fillStyle = 'rgba(160,140,110,.35)'; g.fillRect(-W / 2, -9, W, .6);
  crateRow(g, -W / 2 + 2, -11, W * .45, o.goods || 'fruit', o.seed || 1); crateRow(g, 1, -11, W * .45 - 2, o.goods2 || o.goods || 'veg', (o.seed || 1) + 7);
  stripes(g, -W / 2 - 3, -32, W + 6, 6, c, '#fbf8ee', Math.round(W / 4)); g.fillStyle = shade(c, .8); for (let i = 0; i < Math.round(W / 4); i++) { const x = -W / 2 - 3 + i * (W + 6) / Math.round(W / 4); g.beginPath(); g.moveTo(x, -26); g.quadraticCurveTo(x + 2, -23.4, x + (W + 6) / Math.round(W / 4), -26); g.fill(); }
  if (o.label) { g.fillStyle = '#fbf8ee'; rrect(g, -W / 4, -38, W / 2, 5, 1); g.fill(); g.fillStyle = shade(c, .7); g.font = 'italic 600 3.2px Georgia, serif'; g.textAlign = 'center'; g.fillText(o.label, 0, -34.6); } }
function crates(g, o) { shadow(g, 2, 1, 9, 2.4, .2); const gd = o.goods || 'fruit'; g.fillStyle = '#b08a5e'; g.fillRect(-8, -6, 16, 6); g.strokeStyle = 'rgba(60,40,24,.4)'; g.lineWidth = .4; g.strokeRect(-8, -6, 8, 6); g.strokeRect(0, -6, 8, 6); crateRow(g, -8, -6, 7.6, gd, 3); crateRow(g, .2, -6, 7.6, o.goods2 || gd, 9); if (o.top) { g.fillStyle = '#9a7650'; g.fillRect(-5, -12, 10, 5); crateRow(g, -5, -12, 9.6, o.top, 5); } }
function chalkboard(g, o) { shadow(g, 2, 1, 6, 1.6, .2); g.fillStyle = '#6a4a30'; g.beginPath(); g.moveTo(-6, 0); g.lineTo(-4, -16); g.lineTo(4, -16); g.lineTo(6, 0); g.lineTo(4.6, 0); g.lineTo(3, -14.6); g.lineTo(-3, -14.6); g.lineTo(-4.6, 0); g.fill(); g.fillStyle = '#2a2e2c'; g.fillRect(-3.4, -14.6, 6.8, 12);
  g.fillStyle = 'rgba(240,240,232,.85)'; g.font = 'italic 2.2px Georgia, serif'; g.textAlign = 'center'; (o.lines || ['Today', 'chowder', 'pie']).slice(0, 4).forEach((l, i) => g.fillText(l, 0, -12 + i * 2.8)); g.fillStyle = '#e8a0b0'; g.fillRect(-2.6, -3.6, 1.2, 1.2); g.fillStyle = '#9ad0e8'; g.fillRect(1.6, -3.4, 1, 1); }
function telescope(g) { shadow(g, 2, 1, 4, 1.4, .25); g.fillStyle = '#2f4a3a'; g.fillRect(-1, -14, 2, 14); g.fillRect(-3, -1.4, 6, 1.4); g.fillStyle = '#3a5a48'; rrect(g, -4.6, -19, 9.2, 5, 1.5); g.fill(); g.fillStyle = '#c8a040'; g.fillRect(-4.6, -17, 9.2, .8); fillEll(g, -5, -16.5, 1.2, 1.6, '#1d1a1c'); fillEll(g, 5, -16.5, 1.2, 1.6, '#1d1a1c'); g.fillStyle = '#e8d8a8'; g.fillRect(-1, -11, 2, 1.4); }
function barrel(g, o, se) { shadow(g, 2, 1, 6, 2, .22); g.fillStyle = hgradFill(g, -5, 5, '#a8784a', '#6a4a2e'); g.beginPath(); g.moveTo(-4.6, 0); g.quadraticCurveTo(-5.6, -5, -4.6, -10); g.lineTo(4.6, -10); g.quadraticCurveTo(5.6, -5, 4.6, 0); g.fill(); g.fillStyle = '#3a3634'; g.fillRect(-5.2, -8.2, 10.4, .8); g.fillRect(-5.2, -2.4, 10.4, .8);
  if (se !== 'winter') { const C = ['#e8506a', '#f4a0b8', '#ffffff', '#c86ad8', '#f6d26a']; fillEll(g, 0, -11, 5.6, 2.6, '#3f7a36'); for (let i = 0; i < 9; i++) fillEll(g, -4 + hash(i, o.seed || 2, 1) * 8, -11.6 - hash(i, o.seed || 2, 2) * 3, 1.2, 1.1, o.bloom || C[i % 5]); } else fillEll(g, 0, -10.6, 4.8, 1.6, '#f4f6fa'); }
function guitarCase(g, o) { shadow(g, 1, 1, 8, 2, .18); g.fillStyle = '#2a2224'; g.beginPath(); g.ellipse(-3, -1.4, 5, 2.6, 0, 0, 7); g.fill(); g.fillRect(-3, -3, 9, 3.2); g.fillStyle = '#8a2a3a'; g.beginPath(); g.ellipse(-3, -1.6, 4, 1.9, 0, 0, 7); g.fill(); g.fillRect(-3, -2.6, 8, 2.2);
  for (let i = 0; i < 5; i++) fillEll(g, -5 + hash(i, 4, 1) * 7, -2 + hash(i, 4, 2) * 1.4, .6, .4, i % 2 ? '#d8c070' : '#c8ccd0'); if (o.hat) { fillEll(g, 8, -1, 3, 1.2, '#3a3028'); fillEll(g, 8, -2.2, 1.8, 1.4, '#4a4036'); } }
function bikeRack(g, o) { const n = o.n || 3, C = o.cols || ['#7fb6c8', '#e8a0b0', '#f2e8d0', '#c8283a', '#2f5a3a']; shadow(g, 2, 1, n * 6, 2, .2); g.strokeStyle = '#4a4a50'; g.lineWidth = .8; for (let i = 0; i < n + 1; i++) { const x = -n * 5 + i * 10; g.beginPath(); g.moveTo(x - 2, 0); g.lineTo(x - 2, -6); g.quadraticCurveTo(x, -8, x + 2, -6); g.lineTo(x + 2, 0); g.stroke(); }
  for (let i = 0; i < n; i++) { g.save(); g.translate(-n * 5 + 5 + i * 10, 0); g.scale(.82, .82); bike(g, C[(i + (o.seed || 0)) % C.length]); g.restore(); } }
function bike(g, c) { g.strokeStyle = c; g.lineWidth = .9; [[-6, -4], [6, -4]].forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 4, 0, 7); g.stroke(); }); g.beginPath(); g.moveTo(-6, -4); g.lineTo(-1, -10); g.lineTo(5, -10); g.lineTo(6, -4); g.moveTo(-1, -10); g.lineTo(0, -4); g.lineTo(-6, -4); g.stroke(); g.fillStyle = '#3a3030'; g.fillRect(-2.4, -11.4, 3, 1); }
function picnicTable(g, o, se) { shadow(g, 3, 1.5, 15, 3.4, .22); const c = o.c || '#a8845a'; g.fillStyle = shade(c, .8); g.fillRect(-12, -4, 24, 2); g.fillRect(-12, -15, 24, 2); g.fillStyle = shade(c, .7); g.fillRect(-8, -11, 1.4, 9); g.fillRect(6.6, -11, 1.4, 9); g.fillStyle = c; g.fillRect(-13, -12, 26, 4); g.fillStyle = shade(c, 1.15); g.fillRect(-13, -12, 26, .8); g.fillStyle = 'rgba(60,40,24,.4)'; for (const x of [-6.5, 0, 6.5]) g.fillRect(x, -12, .4, 4);
  if (o.cloth && se !== 'winter') { g.fillStyle = o.cloth; g.fillRect(-9, -12.4, 18, 3.6); g.fillStyle = '#fbf8ee'; for (let x = -9; x < 9; x += 2.4) for (let y = 0; y < 2; y++) if ((x / 2.4 + y | 0) % 2) g.fillRect(x, -12.4 + y * 1.8, 1.2, 1.8); } }
function gardenGate(g, o) { const c = o.c || '#f6f2ea', w = (o.w || 1) * 16; for (const x of [-1, w - 1]) { g.fillStyle = 'rgba(30,20,30,.2)'; g.fillRect(x + 1.4, -13, 2, 13); g.fillStyle = shade(c, .9); g.fillRect(x - 1.4, -14, 2.8, 14); fillEll(g, x, -14.6, 1.8, 1.2, c); }
  g.save(); g.translate(w - 1, 0); g.transform(.35, -.12, 0, 1, 0, 0); g.fillStyle = c; for (let i = 0; i < 6; i++) g.fillRect(-w + 2 + i * (w - 3) / 6, -10, 1, 9); g.fillRect(-w + 2, -8, w - 3, 1); g.fillRect(-w + 2, -3.6, w - 3, 1); g.restore(); }
function arbour(g, o, se) { const w = (o.w || 2) * 16, c = o.c || '#f6f2ea'; for (const x of [1, w - 2]) { g.fillStyle = 'rgba(30,20,30,.2)'; g.fillRect(x + 1.5, -26, 1.6, 26); g.fillStyle = c; g.fillRect(x - .9, -28, 1.8, 28); }
  g.strokeStyle = c; g.lineWidth = 1.8; g.beginPath(); g.moveTo(0, -27); g.quadraticCurveTo(w / 2, -40, w - 1, -27); g.stroke(); g.lineWidth = .8; g.beginPath(); g.moveTo(1, -23); g.quadraticCurveTo(w / 2, -35, w - 2, -23); g.stroke();
  if (se !== 'winter') for (let i = 0; i < 40; i++) { const u = hash(i, o.seed || 3, 1), side = i % 3, x = side === 0 ? 1 + hash(i, 2, 2) * 2 : side === 1 ? w - 3 + hash(i, 2, 2) * 2 : u * w, y = side === 2 ? -27 - Math.sin(u * Math.PI) * 11 - hash(i, 3, 3) * 3 : -4 - hash(i, 4, 4) * 22;
    fillEll(g, x, y, 1.7, 1.3, i % 4 ? '#3d7a3a' : '#4e8c44'); if (se !== 'spring' || i % 3 === 0) if (hash(i, 5, 5) > .45) fillEll(g, x + .4, y - .3, 1.1, .9, o.rose || '#f4a0b8'); } }
function signpost(g, o) { shadow(g, 2, 1, 4, 1.4, .22); g.fillStyle = '#8a6a48'; g.fillRect(-1, -30, 2, 30); g.fillStyle = '#a8845a'; g.fillRect(-1, -30, .7, 30);
  (o.arms || [['To the beach', 1]]).slice(0, 4).forEach(([t, dir], i) => { const y = -28 + i * 5.4, w = Math.max(16, t.length * 1.9 + 5), x0 = dir > 0 ? 0 : -w; g.fillStyle = 'rgba(30,20,20,.2)'; g.fillRect(x0 + .6, y + .7, w, 4); g.fillStyle = ['#f4efe2', '#e8dcc0', '#f4efe2', '#dfe8e4'][i % 4];
    g.beginPath(); if (dir > 0) { g.moveTo(0, y); g.lineTo(w - 2, y); g.lineTo(w, y + 2); g.lineTo(w - 2, y + 4); g.lineTo(0, y + 4); } else { g.moveTo(0, y); g.lineTo(-w + 2, y); g.lineTo(-w, y + 2); g.lineTo(-w + 2, y + 4); g.lineTo(0, y + 4); } g.fill();
    g.fillStyle = '#3a3a52'; g.font = 'italic 2.6px Georgia, serif'; g.textAlign = 'center'; g.fillText(t, x0 + w / 2 + (dir > 0 ? -1 : 1), y + 3); }); }
// a round hay bale, wrapped tight, a little loose hay at its foot; a stile over a stone wall (a step up, a step down)
function haybale(g, o, se) { const s = o.scale || 1; shadow(g, 4, 1.5, 11 * s, 3.4 * s, .26); const c = se === 'winter' ? '#c8b890' : '#dcc27a';
  g.fillStyle = vgradFill(g, -16 * s, 0, shade(c, 1.08), shade(c, .78)); g.beginPath(); g.ellipse(0, -7 * s, 9 * s, 7 * s, 0, 0, 7); g.fill(); g.fillStyle = shade(c, 1.02); g.beginPath(); g.ellipse(-4 * s, -7 * s, 4.4 * s, 6.4 * s, 0, 0, 7); g.fill();
  g.strokeStyle = shade(c, .72); g.lineWidth = .35; for (let r = 1.2; r < 4.2; r += 1) { g.beginPath(); g.ellipse(-4 * s, -7 * s, r * s, r * 1.45 * s, 0, 0, 7); g.stroke(); } for (let i = 0; i < 12; i++) { g.beginPath(); const x = -2 + hash(i, 3, 1) * 10; g.moveTo(x * s, -13.6 * s); g.lineTo((x + 1.4) * s, -.6 * s); g.stroke(); }
  g.strokeStyle = shade(c, 1.15); g.lineWidth = .4; for (let i = 0; i < 7; i++) { const x = -10 + hash(i, 4, 2) * 20; g.beginPath(); g.moveTo(x * s, 0); g.lineTo((x + 1.6) * s, -1.6 * s); g.stroke(); }
  if (se === 'winter') fillEll(g, 1, -13 * s, 6 * s, 1.6 * s, 'rgba(250,252,255,.92)'); }
function stile(g, o) { shadow(g, 2, 1, 8, 2, .22); const c = '#8a6a4a'; g.fillStyle = shade(c, .8); g.fillRect(-7, -14, 1.8, 14); g.fillRect(5.2, -14, 1.8, 14);
  for (const [y, w] of [[-4.6, 15], [-9.4, 15]]) { g.fillStyle = c; g.fillRect(-w / 2, y - 1.6, w, 2.2); g.fillStyle = shade(c, 1.2); g.fillRect(-w / 2, y - 1.6, w, .6); } g.fillStyle = shade(c, .9); g.fillRect(-1, -17, 2, 17); g.fillStyle = shade(c, 1.15); g.fillRect(-1, -17, .7, 17); }
// a kiosk that serves through a hatch (no way in): the fish shack, the bike & surf rental, the bakery window
function kiosk(g, o, se) { const W = (o.w || 3) * 16, k = o.kind || 'fish', snow = se === 'winter';
  const S = { fish: { wall: '#9a958c', roof: '#5e5a5c', trim: '#ece6da', aw: null, sign: 'FISH · CLAMS · LOBSTER', sbg: '#2f4a5a' }, surf: { wall: '#e8eef2', roof: '#3a5a7a', trim: '#ffffff', aw: '#2f7fb6', sign: 'BIKES & BOARDS', sbg: '#2f7fb6' }, bakery: { wall: '#fbf8f2', roof: '#7a6a64', trim: '#ffffff', aw: '#e88aa8', sign: 'BAKERY', sbg: '#c8607a' } }[k] || {};
  const H = 26, D = 14; shadow(g, 6, 2, W * .6, 5, .25);
  // the roof, gable end on, running back
  g.fillStyle = shade(S.roof, .8); g.beginPath(); g.moveTo(-W / 2 - 3, -H); g.lineTo(0, -H - 13); g.lineTo(0, -H - 13 - D); g.lineTo(-W / 2 - 3, -H - D); g.fill();
  g.fillStyle = shade(S.roof, .62); g.beginPath(); g.moveTo(W / 2 + 3, -H); g.lineTo(0, -H - 13); g.lineTo(0, -H - 13 - D); g.lineTo(W / 2 + 3, -H - D); g.fill();
  for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(20,14,24,.25)'; const y = -H - D + i * 4; g.fillRect(-W / 2 - 3, y, W + 6, .5); }
  if (snow) { g.fillStyle = 'rgba(250,252,255,.9)'; g.beginPath(); g.moveTo(-W / 2 - 2, -H - D + 1); g.lineTo(0, -H - 13 - D + 1); g.lineTo(W / 2 + 2, -H - D + 1); g.lineTo(W / 2 + 2, -H - 3); g.lineTo(0, -H - 15); g.lineTo(-W / 2 - 2, -H - 3); g.fill(); }
  // the front wall and its pediment
  g.fillStyle = S.wall; g.fillRect(-W / 2, -H, W, H); g.beginPath(); g.moveTo(-W / 2, -H); g.lineTo(0, -H - 12); g.lineTo(W / 2, -H); g.fill();
  if (k === 'fish') { for (let x = -W / 2; x < W / 2; x += 3.2) { g.fillStyle = shade(S.wall, .88 + hash(x | 0, 3, 7) * .16); g.fillRect(x, -H, 2.8, H); } }
  else for (let y = -H; y < 0; y += 2.6) { g.fillStyle = 'rgba(0,0,0,.06)'; g.fillRect(-W / 2, y + 2.1, W, .5); }
  g.strokeStyle = S.trim; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-W / 2 - 3, -H + 1); g.lineTo(0, -H - 13); g.lineTo(W / 2 + 3, -H + 1); g.stroke();
  g.fillStyle = S.trim; g.fillRect(-W / 2, -H, 1.6, H); g.fillRect(W / 2 - 1.6, -H, 1.6, H);
  // the hatch with its counter, the goods inside, the awning
  const hx = -W / 2 + 5, hw = W - 10, hy = -H + 7, hh = 10; g.fillStyle = '#2a2420'; g.fillRect(hx, hy, hw, hh); g.fillStyle = 'rgba(255,220,160,.25)'; g.fillRect(hx, hy, hw, hh);
  if (k === 'fish') for (let i = 0; i < hw / 4; i++) { fillEll(g, hx + 2 + i * 4, hy + hh - 3, 1.6, .8, ['#b8c4cc', '#e88a6a', '#8a9aa6'][i % 3]); }
  if (k === 'bakery') for (let i = 0; i < hw / 3.4; i++) { fillEll(g, hx + 2 + i * 3.4, hy + hh - 3, 1.5, 1, ['#d8a060', '#c08040', '#e8c080'][i % 3]); fillEll(g, hx + 2 + i * 3.4, hy + 3, 1.3, .9, ['#e8b06a', '#f2d8a8'][i % 2]); }
  if (k === 'surf') { for (let i = 0; i < 3; i++) { g.fillStyle = ['#f2d040', '#e8506a', '#3d8fae'][i]; g.fillRect(hx + 3 + i * 5, hy + 1, 2, hh - 2); } }
  g.fillStyle = '#b8946a'; g.fillRect(hx - 2, hy + hh, hw + 4, 2); g.fillStyle = 'rgba(0,0,0,.15)'; g.fillRect(hx - 2, hy + hh + 2, hw + 4, 1);
  if (S.aw) stripes(g, hx - 3, hy - 5, hw + 6, 5, S.aw, '#fbf8ee', Math.round(hw / 3));
  else { g.fillStyle = shade(S.roof, .9); g.fillRect(hx - 3, hy - 3, hw + 6, 2.4); }
  // the sign in the pediment
  g.fillStyle = S.sbg; rrect(g, -W * .32, -H - 7.4, W * .64, 5, 1); g.fill(); g.fillStyle = '#fbf3e0'; g.font = 'bold 2.8px Georgia, serif'; g.textAlign = 'center'; g.fillText(o.label || S.sign, 0, -H - 3.8);
  // and what's about it
  if (k === 'fish') { for (let i = 0; i < 4; i++) { const x = -W / 2 + 4 + i * (W - 8) / 3, y = -H + 3; fillEll(g, x, y + 2.6, 1.6, 2.4, ['#e8502a', '#f2d040', '#f4f0e6', '#3d8fae'][i]); g.fillStyle = '#f4f0e6'; g.fillRect(x - 1.6, y + 2, 3.2, .8); }
    g.fillStyle = '#5a8a6a'; g.fillRect(W / 2 - 2, -8, 10, 8); g.strokeStyle = 'rgba(40,40,40,.4)'; g.lineWidth = .3; for (let x = W / 2 - 1; x < W / 2 + 8; x += 1.6) { g.beginPath(); g.moveTo(x, -8); g.lineTo(x, 0); g.stroke(); } }
  if (k === 'surf') { for (let i = 0; i < 3; i++) { const x = W / 2 + 2 + i * 3.2; g.save(); g.translate(x, 0); g.rotate(.12); fillEll(g, 0, -12, 1.8, 12, ['#f4f0e6', '#f2d040', '#2f7fb6'][i]); g.restore(); }
    for (let i = 0; i < 2; i++) { g.save(); g.translate(-W / 2 - 8 + i * 6, 0); g.scale(.8, .8); bike(g, ['#7fb6c8', '#e8a0b0'][i]); g.restore(); } }
  if (k === 'bakery') { g.fillStyle = '#fbf8ee'; rrect(g, W / 2 + 1, -14, 8, 14, 1); g.fill(); g.fillStyle = '#2a2e2c'; g.fillRect(W / 2 + 2, -13, 6, 9); g.fillStyle = 'rgba(240,240,232,.85)'; g.font = 'italic 1.8px Georgia, serif'; g.fillText('buns', W / 2 + 5, -10); g.fillText('pie', W / 2 + 5, -7.6); }
}
// ==== /MAP ====

// DRIVE (fixes): a bascule drawbridge's lifting gear, at the hinge end of the deck: a steel tower either side of it (painted
// harbour green, riveted), the overhead beam between their tops with the counterweight hung from it, the lifting cables down
// to the deck's far end. Anchored on one tower's foot; o.dx, o.dy (units) the other tower's foot. Plus the gate arms.
function bridgeGear(g, o) { const dx = o.dx || 0, dy = o.dy || -50, H = 46, c = '#3e5a4e', hi = shade(c, 1.35), lo = shade(c, .7);
  const tower = (x, y) => { shadow(g, x + 4, y + 1, 7, 2, .25); g.fillStyle = '#8a8478'; g.fillRect(x - 6, y - 4, 12, 4); // the concrete pier
    for (const sx of [-4, 3]) { g.fillStyle = c; g.fillRect(x + sx, y - H, 2.2, H - 4); g.fillStyle = hi; g.fillRect(x + sx, y - H, .6, H - 4); }
    g.strokeStyle = lo; g.lineWidth = .7; g.beginPath(); for (let k = 0; k < 5; k++) { const y0 = y - 6 - k * 8; g.moveTo(x - 3.4, y0); g.lineTo(x + 3.6, y0 - 8); g.moveTo(x + 3.6, y0); g.lineTo(x - 3.4, y0 - 8); } g.stroke(); // the lattice
    g.fillStyle = shade(c, .85); g.fillRect(x - 5, y - H - 3, 10, 3); g.fillStyle = '#d8b04a'; g.beginPath(); g.arc(x, y - H - 4, 1.2, 0, 7); g.fill(); }; // the cap and its lamp
  const far = [dx, dy];
  // the farther tower first (it's behind), the beam and the counterweight, then the near one
  const back = dy < 0 ? far : [0, 0], front = dy < 0 ? [0, 0] : far; tower(...back);
  const ax = 0, ay = -H - 2, bx = dx, by = dy - H - 2; g.fillStyle = shade(c, .9); g.beginPath(); g.moveTo(ax, ay - 2.4); g.lineTo(bx, by - 2.4); g.lineTo(bx, by + 2); g.lineTo(ax, ay + 2); g.closePath(); g.fill(); // the beam
  g.strokeStyle = hi; g.lineWidth = .5; g.beginPath(); g.moveTo(ax, ay - 2.4); g.lineTo(bx, by - 2.4); g.stroke();
  const mx = (ax + bx) / 2, my = (ay + by) / 2; g.strokeStyle = '#2a2a2a'; g.lineWidth = .5; g.beginPath(); g.moveTo(mx - 4, my); g.lineTo(mx - 4, my + 9); g.moveTo(mx + 4, my); g.lineTo(mx + 4, my + 9); g.stroke();
  g.fillStyle = '#6a6660'; g.fillRect(mx - 7, my + 9, 14, 9); g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(mx - 7, my + 9, 14, 1.4); // the counterweight
  g.fillStyle = '#c8283a'; for (let i = 0; i < 4; i++) g.fillRect(mx - 7 + i * 4, my + 16, 2, 2); // its warning band
  tower(...front); }
// a gate arm at the end of a drawbridge: a striped post, the arm raised (the bridge is down)
function bridgeGate(g, o) { const d = o.dir || 1; shadow(g, 1, 1, 4, 1.4, .22); g.fillStyle = '#e8e2d6'; g.fillRect(-1.6, -12, 3.2, 12); g.fillStyle = '#c8283a'; g.fillRect(-1.6, -9, 3.2, 2); g.fillRect(-1.6, -4, 3.2, 2);
  g.fillStyle = '#3a3a3a'; g.fillRect(-2.4, -14, 4.8, 3); g.save(); g.translate(0, -12.5); g.rotate(-Math.PI / 2 + d * .12); for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#c8283a' : '#f6f2ea'; g.fillRect(i * 3, -.8, 3, 1.6); } g.restore();
  g.fillStyle = '#ffb030'; g.beginPath(); g.arc(0, -15.6, 1, 0, 7); g.fill(); }
export const OUTDOOR_PROPS = {
  bridge_gear: { draw: bridgeGear, foot: [1, 1], box: o => [Math.abs(o.dx || 0) * 2 + 40, Math.abs(o.dy ?? -50) + 84] }, // (anchored on the nearer tower: dy < 0)
  bridge_gate: { draw: bridgeGate, foot: [1, 1], box: () => [30, 40] },
  haybale: { draw: haybale, foot: [1, 1], seat: 'sit', seatH: 8, box: o => [28 * (o.scale || 1), 22 * (o.scale || 1)] }, // MAP
  stile: { draw: stile, foot: null, box: () => [20, 22] }, // MAP
  kiosk: { draw: kiosk, foot: o => [o.w || 3, 1], deep: 2, box: o => [(o.w || 3) * 16 + 34, 60] }, // MAP
  // ==== MAP ====
  wood_tree: { draw: woodTree, foot: [1, 1], tall: true, share: o => o.swing || o.name ? null : `${o.kind}|${Math.round((o.scale || 1) * 10)}|${(o.seed || 3) % 5}`, box: o => { const s = o.scale || 1, k = o.kind; return k === 'tall_pine' ? [76 * s, 120 * s] : k === 'old_oak' ? [124 * s, 112 * s] : k === 'spruce' ? [44 * s, 80 * s] : k === 'birch' ? [56 * s, 86 * s] : [92 * s, 96 * s]; } },
  log: { draw: fallenLog, foot: o => [Math.round(o.len || 3), 1], seat: 'sit', seatH: 5, box: o => [(o.len || 2.6) * 16 + 12, 22] },
  boulder: { draw: boulder, foot: [1, 1], box: o => [26 * (o.scale || 1), 18 * (o.scale || 1)] },
  stump: { draw: stump, foot: [1, 1], seat: 'sit', seatH: 5, box: () => [16, 14] },
  lemonade: { draw: lemonade, foot: [2, 1], box: () => [44, 40] },
  market_stall: { draw: marketStall, foot: o => [o.w || 3, 1], box: o => [(o.w || 3) * 16 + 10, 46] },
  crates: { draw: crates, foot: null, box: () => [20, 18] },
  chalkboard: { draw: chalkboard, foot: null, box: () => [14, 20] },
  telescope: { draw: telescope, foot: null, box: () => [14, 24] },
  barrel: { draw: barrel, foot: [1, 1], box: () => [14, 20] },
  guitar_case: { draw: guitarCase, foot: null, flat: true, box: () => [24, 8] },
  bike_rack: { draw: bikeRack, foot: null, box: o => [(o.n || 3) * 10 + 14, 20] },
  picnic_table: { draw: picnicTable, foot: [2, 1], seat: 'sit', seatH: 7, box: () => [32, 22] },
  garden_gate: { draw: gardenGate, foot: null, anchor: 'left', box: o => [(o.w || 1) * 16 + 6, 20] },
  arbour: { draw: arbour, foot: null, anchor: 'left', box: o => [(o.w || 2) * 16 + 6, 46] },
  signpost: { draw: signpost, foot: null, box: o => [64, 38] },
  // ==== /MAP ====
  beach_bar: { draw: beachBar, foot: [4, 1], light: { y: -40, r: 70, c: [255, 210, 150] }, box: () => [80, 74] },
  beach_chair: { draw: beachChair, foot: null, seat: 'sit', seatH: 4, box: () => [16, 20] },
  cooler: { draw: cooler, foot: null, box: () => [14, 14] },
  blanket: { draw: blanket, foot: null, flat: true, seat: 'sit', seatH: 0, box: () => [32, 26] },
  bonfire: { draw: bonfire, foot: [1, 1], light: { y: -6, r: 90, c: [255, 150, 70], kind: 'fire' }, box: () => [44, 20] },
  volley_net: { draw: volleyNet, foot: null, anchor: 'left', box: o => [(o.w || 5) * 16 + 16, 34] },
  surf_rack: { draw: surfRack, foot: [2, 1], box: () => [32, 36] },
  life_ring: { draw: lifeRing, foot: null, box: () => [14, 30] },
  driftwood: { draw: driftwood, foot: null, box: () => [32, 12] },
  windbreak: { draw: windbreak, foot: null, anchor: 'left', box: o => [(o.w || 3) * 16 + 6, 22] },
  gazebo: { draw: gazebo, foot: [4, 2], box: () => [64, 76] },
  statue: { draw: statue, foot: [1, 1], box: () => [20, 42] },
  urn: { draw: urn, foot: [1, 1], box: () => [26, 32] },
  garden_set: { draw: gardenSet, foot: [2, 1], seat: 'sit', seatH: 8, box: () => [52, 52] },
  pool_float: { draw: poolFloat, foot: null, flat: true, water: true, box: () => [22, 20] },
  tennis_court: { draw: tennisCourt, foot: o => [o.w, o.d], flat: true, anchor: 'bottom', box: o => [o.w * 16 + 16, o.d * 16 + 8] },
  lantern: { draw: lantern, foot: null, light: { y: -24, r: 34, c: [255, 214, 150] }, box: () => [10, 32] },
  lighthouse: { draw: lighthouse, foot: [2, 2], light: { y: -105, r: 110, c: [255, 236, 180] }, box: () => [60, 130] },
  flower_cart: { draw: flowerCart, foot: [2, 1], box: () => [52, 28] },
  ice_cream_cart: { draw: iceCreamCart, foot: [1, 1], box: () => [32, 44] },
  yacht: { draw: yachtMoored, foot: null, water: true, box: () => [96, 44] },
  lobster_traps: { draw: lobsterTraps, foot: [2, 1], box: () => [32, 20] },
  bunting: { draw: bunting, foot: null, anchor: 'left', box: o => [(o.w || 6) * 16 + 4, 34] },
  hydrant: { draw: hydrant, foot: null, box: () => [8, 12] },
};
