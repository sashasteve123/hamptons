// NATURE: the pictures for living off the land. Little clusters to find on the ground (berries on their shrubs, mushrooms in
// the moss, mint by the water, wildflowers, driftwood, a feather, pinecones, a curl of birch bark, a bank of clay, reeds),
// the marks of a fishing place (a sand spike, a crab basket, a clam rake in its bucket), the hollow oak, mist on still water;
// and for the field book: birds in their colours, tracks in the mud, materials, jars from the pantry and the things you make.
// World-agnostic: shapes and colours come in with the data. World units for the map (1 tile = 16, y up negative); the book
// draws the same pictures bigger.
import { shade, mix, rgba, hash } from '../core/util.js';
import { sprite, rrect, fillEll, shadow, vgradFill, hgradFill, radial } from './paint.js';
import { NATURE_WALL, NATURE_FURNITURE, NATURE_THINGS } from './furniture-nature.js';

const TAU = Math.PI * 2;
const dot = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, Math.max(.05, r), 0, TAU); g.fill(); };
const line = (g, x0, y0, x1, y1, c, w) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
const leaf = (g, x, y, len, ang, w, c) => { g.save(); g.translate(x, y); g.rotate(ang); g.fillStyle = c; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(len * .5, -w, len, 0); g.quadraticCurveTo(len * .5, w, 0, 0); g.fill(); g.restore(); };

// ---- a cluster to find, at its foot (0, 0), about 14 units across ----
export function drawCluster(g, L, seed = 1, se = 'summer') {
  const C = L.c || ['#c8283a'], lf = L.leaf || '#4a7a3a', R = (i, k) => hash(i, seed, k);
  fillEll(g, 0, .4, 7, 2, 'rgba(40,30,20,.16)');
  switch (L.t) {
    case 'shrub': case 'low': case 'bramble': case 'elder': { const big = L.big ? 1.15 : L.small ? .8 : 1, low = L.t === 'low' ? .55 : 1;
      if (L.t === 'bramble') for (let i = 0; i < 6; i++) { g.strokeStyle = shade(lf, .7); g.lineWidth = .45; g.beginPath(); g.moveTo(-5 + i * 2, 0); g.quadraticCurveTo(-6 + i * 2.4, -9, -3 + i * 1.6, -11 + R(i, 1) * 3); g.stroke(); }
      for (let i = 0; i < 14; i++) { const x = (R(i, 2) - .5) * 13 * big, y = (-2 - R(i, 3) * 8 * low) * big; fillEll(g, x + .3, y + .4, 2.6 * big, 1.9 * big, shade(lf, .72)); }
      for (let i = 0; i < 14; i++) { const x = (R(i, 2) - .5) * 13 * big, y = (-2 - R(i, 3) * 8 * low) * big; fillEll(g, x, y, 2.6 * big, 1.9 * big, i % 2 ? lf : shade(lf, 1.12)); leaf(g, x, y, 2, R(i, 4) * TAU, .7, rgba(shade(lf, 1.3), .5)); }
      if (L.t === 'elder') for (let i = 0; i < 6; i++) { const x = (R(i, 5) - .5) * 11, y = -5 - R(i, 6) * 6; for (let k = 0; k < 14; k++) dot(g, x + (hash(k, i, 7) - .5) * 3.4, y + (hash(k, i, 8) - .5) * 1.6, .45, C[k % C.length]); }
      else { const n = L.mat ? 16 : 20; for (let i = 0; i < n; i++) { const x = (R(i, 9) - .5) * 12 * big, y = (-1.6 - R(i, 10) * 8 * low) * big, c = C[i % C.length], r = L.t === 'low' ? .65 : .85 * big;
        if (L.t === 'bramble') { for (const [dx, dy] of [[0, 0], [.5, .35], [-.5, .35], [0, .7]]) dot(g, x + dx, y + dy, .45, i % 5 === 0 ? C[2] : c); }
        else { dot(g, x, y, r, c); if (L.bloom) dot(g, x, y, r, 'rgba(220,220,240,.28)'); dot(g, x - r * .35, y - r * .35, r * .32, 'rgba(255,255,255,.6)'); } } }
      break; }
    case 'mushrooms': { const n = L.cluster ? 7 : 5; for (let i = 0; i < 6; i++) fillEll(g, (R(i, 1) - .5) * 12, -.6 - R(i, 2), 2.2, .9, i % 2 ? '#5a7a3a' : '#7a9a4a'); // moss
      for (let i = 0; i < n; i++) { const x = (R(i, 3) - .5) * (L.cluster ? 6 : 11), h = 2 + R(i, 4) * 2.6, r = 1.4 + R(i, 5) * 1.2;
        g.fillStyle = shade(C[0], 1.15); g.beginPath(); g.moveTo(x - .5, 0); g.lineTo(x - .3, -h); g.lineTo(x + .3, -h); g.lineTo(x + .5, 0); g.fill();
        g.fillStyle = C[i % C.length]; g.beginPath(); g.moveTo(x - r, -h); g.quadraticCurveTo(x, -h - r * (L.gills ? .4 : .9), x + r, -h); g.quadraticCurveTo(x, -h + r * (L.gills ? .9 : .4), x - r, -h); g.fill();
        if (L.gills) { g.strokeStyle = rgba(shade(C[0], .75), .6); g.lineWidth = .15; for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(x + k * .4, -h + .2); g.lineTo(x + k * .25, -h + 1.4); g.stroke(); } }
        dot(g, x - r * .35, -h - r * .25, r * .28, 'rgba(255,255,255,.5)'); } break; }
    case 'hen': for (let i = 0; i < 16; i++) { const a = R(i, 1) * Math.PI, r = 2 + R(i, 2) * 4, x = Math.cos(a) * r * 1.3 - 0, y = -2 - Math.sin(a) * r * .7; fillEll(g, x, y, 2.2, 1, C[i % 2], (a - Math.PI / 2) * .6); fillEll(g, x, y - .3, 1.6, .5, shade(C[0], 1.25), (a - Math.PI / 2) * .6); } break;
    case 'puff': { const n = L.small ? 3 : 1; for (let i = 0; i < n; i++) { const x = n > 1 ? (i - 1) * 3.4 : 0, r = L.small ? 1.7 : 4.4; g.fillStyle = radial(g, x - r * .3, -r * .9, r * 1.4, shade(C[0], 1.05), C[1]); g.beginPath(); g.ellipse(x, -r * .75, r, r * .78, 0, 0, TAU); g.fill();
      if (L.scaly) for (let k = 0; k < 8; k++) dot(g, x + (hash(k, i, 3) - .5) * r * 1.4, -r * .75 + (hash(k, i, 4) - .5) * r, .3, shade(C[1], .7)); else dot(g, x - r * .3, -r, r * .3, 'rgba(255,255,255,.6)'); } break; }
    case 'morel': for (let i = 0; i < 3; i++) { const x = (i - 1) * 3.4, h = 2 + R(i, 1) * 1.6; g.fillStyle = '#f2e8d4'; g.fillRect(x - .6, -h, 1.2, h); g.fillStyle = C[i % C.length]; g.beginPath(); g.ellipse(x, -h - 2.4, 1.6, 2.8, 0, 0, TAU); g.fill();
      g.strokeStyle = rgba(shade(C[0], .55), .8); g.lineWidth = .25; if (L.brain) { for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(x - 1.4, -h - 1 - k * 1.1); g.quadraticCurveTo(x, -h - .2 - k * 1.3, x + 1.4, -h - 1.2 - k * 1.1); g.stroke(); } }
      else for (let k = 0; k < 6; k++) { g.strokeRect(x - 1.1 + (k % 2) * 1.1, -h - 4.6 + Math.floor(k / 2) * 1.5, .9, 1.1); } } break;
    case 'herb': for (let i = 0; i < 12; i++) { const x = (R(i, 1) - .5) * 9, h = 2 + R(i, 2) * 6; line(g, x, 0, x + (R(i, 3) - .5), -h, shade(C[0], .8), .3);
      if (L.mitten) { g.fillStyle = C[0]; g.beginPath(); g.ellipse(x, -h, 1.5, 1.1, 0, 0, TAU); g.ellipse(x + 1.1, -h - .7, .6, .7, 0, 0, TAU); g.fill(); }
      else { leaf(g, x, -h, 1.8, -1.2, .8, C[0]); leaf(g, x, -h, 1.8, Math.PI + 1.2, .8, shade(C[0], 1.15)); leaf(g, x, -h + 1.4, 1.6, -.6, .7, shade(C[0], .9)); } } break;
    case 'flowers': for (let i = 0; i < 12; i++) { const x = (R(i, 1) - .5) * 12, h = 3 + R(i, 2) * 6; line(g, x, 0, x, -h, '#6a9a4a', .3); leaf(g, x, -h * .4, 1.6, -.6, .5, '#7aaa5a');
      const c = C[i % C.length]; for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; fillEll(g, x + Math.cos(a) * .8, -h + Math.sin(a) * .7, .7, .45, c, a); } dot(g, x, -h, .35, c === '#f6f4ea' || c === '#f2f0e6' ? '#e8c830' : shade(c, .6)); } break;
    case 'wood': { g.save(); g.rotate(-.12 + (R(0, 1) - .5) * .3); g.fillStyle = vgradFill(g, -3, 0, shade(C[0], 1.1), C[1]); g.beginPath(); g.moveTo(-8, -1.2); g.quadraticCurveTo(0, -3.2, 8, -1.8); g.lineTo(8.4, -.2); g.quadraticCurveTo(0, .6, -8, .2); g.closePath(); g.fill();
      line(g, 3, -1.8, 6, -4.6, C[1], .8); g.strokeStyle = 'rgba(255,255,255,.3)'; g.lineWidth = .2; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(-7, -1 + k * .5); g.quadraticCurveTo(0, -2.6 + k * .5, 7.6, -1.4 + k * .5); g.stroke(); } g.restore(); break; }
    case 'weed': for (let i = 0; i < 9; i++) { const x = (R(i, 1) - .5) * 11; g.fillStyle = C[i % C.length]; g.beginPath(); g.moveTo(x - 2, 0); g.quadraticCurveTo(x - 1 + R(i, 2) * 2, -3 - R(i, 3) * 2, x + 2.4, -.4); g.closePath(); g.fill(); for (let k = 0; k < 2; k++) dot(g, x - .5 + k, -1.2, .45, shade(C[0], 1.2)); }
      g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(-5, -.6, 10, .3); break;
    case 'beans': for (let i = 0; i < 10; i++) { const x = (R(i, 1) - .5) * 10, h = 3 + R(i, 2) * 3; for (let k = 0; k < 4; k++) { g.fillStyle = k % 2 ? C[0] : C[1]; rrect(g, x - .45, -h + k * h / 4, .9, h / 4, .4); g.fill(); } } break;
    case 'feather': { g.save(); g.rotate(-.5 + (R(0, 1) - .5)); g.fillStyle = C[0]; g.beginPath(); g.moveTo(-5, 0); g.quadraticCurveTo(-1, -2.4, 5, -.4); g.quadraticCurveTo(-1, 1.6, -5, 0); g.fill(); line(g, -6, .1, 5, -.3, shade(C[0], .7), .2); if (C[1]) { g.fillStyle = C[1]; g.beginPath(); g.moveTo(2, -.9); g.quadraticCurveTo(4, -.9, 5, -.4); g.quadraticCurveTo(4, .4, 2, .4); g.fill(); } g.restore(); break; }
    case 'cones': for (let i = 0; i < 9; i++) line(g, (R(i, 5) - .5) * 12, -.2, (R(i, 5) - .5) * 12 + 2, -1, '#8a6a3a', .2);
      for (let i = 0; i < 4; i++) { const x = (i - 1.5) * 3.2 + (R(i, 1) - .5), y = -1.4; g.save(); g.translate(x, y); g.rotate((R(i, 2) - .5) * 2); for (let k = 0; k < 4; k++) for (let j = -1; j <= 1; j++) fillEll(g, j * .7, -1.8 + k * .9, .7, .5, k % 2 ? C[0] : C[1]); g.restore(); } break;
    case 'bark': { g.fillStyle = C[0]; g.beginPath(); g.moveTo(-5, 0); g.quadraticCurveTo(-5, -4, -1, -4.4); g.quadraticCurveTo(4, -4, 5, -1); g.quadraticCurveTo(1, -2.2, -5, 0); g.fill(); for (let k = 0; k < 5; k++) { g.fillStyle = C[1]; g.fillRect(-3.6 + k * 1.7, -3.6 + (k % 2), 1, .25); }
      fillEll(g, 0, -1.6, 3.6, .8, '#e8dcc8'); break; }
    case 'clay': { fillEll(g, 0, -1, 7, 2.4, '#6a5a44'); fillEll(g, 0, -1.4, 5.6, 1.8, C[0]); fillEll(g, -1.6, -1.8, 2.4, .7, C[1]); fillEll(g, 2, -1.2, 1.2, .5, 'rgba(255,255,255,.4)'); g.strokeStyle = 'rgba(60,70,80,.4)'; g.lineWidth = .2; g.beginPath(); g.arc(1, -1.4, 1, 0, TAU); g.stroke(); break; }
    case 'reeds': case 'grass': for (let i = 0; i < 14; i++) { const x = (R(i, 1) - .5) * 9, h = (L.t === 'grass' ? 4 : 7) + R(i, 2) * 5, bend = (R(i, 3) - .5) * 3; g.strokeStyle = C[i % C.length]; g.lineWidth = .4; g.beginPath(); g.moveTo(x, 0); g.quadraticCurveTo(x + bend * .4, -h * .6, x + bend, -h); g.stroke();
      if (L.t === 'reeds' && i % 3 === 0) fillEll(g, x + bend, -h - 1, .5, 1.4, '#6a4a2a'); } break;
    case 'nuts': for (let i = 0; i < 5; i++) { const x = (i - 2) * 2.4 + (R(i, 1) - .5), c = i % 2 ? C[0] : C[1]; fillEll(g, x, -1.3, 1.3, 1.2, c); dot(g, x - .4, -1.7, .35, 'rgba(255,255,255,.35)'); } break;
    case 'tracks': for (let i = 0; i < 4; i++) { const x = -5 + i * 3.2, y = -1 + (i % 2) * 1.6; fillEll(g, x, y, .9, 1.2, 'rgba(60,40,24,.55)'); fillEll(g, x + .5, y - .2, .7, 1, 'rgba(60,40,24,.4)'); } break;
    default: dot(g, 0, -2, 2, C[0]);
  }
  if (se === 'winter' && !['wood', 'feather', 'weed', 'clay', 'tracks'].includes(L.t)) for (let i = 0; i < 6; i++) fillEll(g, (hash(i, seed, 30) - .5) * 10, -3 - hash(i, seed, 31) * 5, 1.4, .5, 'rgba(250,252,255,.8)');
}
// on the map: a touch bigger than life, on a soft patch of light so the eye finds it among the grass
export const clusterSprite = (L, seed, se) => sprite(30, 30, g => { g.translate(15, 24); const G2 = g.createRadialGradient(0, -1, 0, 0, -1, 12); G2.addColorStop(0, 'rgba(255,248,214,.38)'); G2.addColorStop(1, 'rgba(255,248,214,0)'); g.fillStyle = G2; g.save(); g.scale(1, .5); g.beginPath(); g.arc(0, -2, 12, 0, TAU); g.fill(); g.restore(); g.scale(1.35, 1.35); drawCluster(g, L, seed, se); }, -15, -24);

// ---- the marks of a fishing place: a sand spike and rod, a crab basket, a rake in a bucket ----
export function markSprite(kind) {
  return sprite(22, 32, g => { g.translate(11, 28); shadow(g, 0, 0, 7, 1.8, .2);
    if (kind === 'surf') { line(g, 0, 0, 0, -6, '#9aa0a8', .8); line(g, -.2, -6, 6, -26, '#2a2a2e', .6); fillEll(g, .6, -8, 1.2, 1.2, '#8a8e94'); line(g, 6, -26, 9, -2, 'rgba(240,240,240,.5)', .15); fillEll(g, -4, -.6, 2.6, 1.6, '#e8e0d0'); g.fillStyle = '#c8303a'; g.fillRect(-5.4, -2.6, 2.8, 2); }
    else if (kind === 'crab') { g.fillStyle = hgradFill(g, -5, 5, '#c8a068', '#9a7848'); g.beginPath(); g.moveTo(-5, -5); g.lineTo(5, -5); g.lineTo(4, 0); g.lineTo(-4, 0); g.fill(); g.strokeStyle = 'rgba(90,60,30,.5)'; g.lineWidth = .2; for (let y = -4.4; y < 0; y += 1) { g.beginPath(); g.moveTo(-4.8, y); g.lineTo(4.8, y); g.stroke(); }
      g.strokeStyle = '#e8e0c8'; g.lineWidth = .3; g.beginPath(); g.ellipse(6.4, -.8, 2.4, .9, 0, 0, TAU); g.stroke(); line(g, -4, -5, -9, -16, '#8a6a4a', .5); g.strokeStyle = 'rgba(220,220,210,.8)'; g.lineWidth = .2; g.beginPath(); g.ellipse(-10, -17.2, 2.4, 1.6, -.4, 0, TAU); g.stroke(); }
    else if (kind === 'clam' || kind === 'oyster') { g.fillStyle = vgradFill(g, -6, 0, '#c8ccd2', '#8a8e94'); g.beginPath(); g.moveTo(-4, -6); g.lineTo(4, -6); g.lineTo(3.2, 0); g.lineTo(-3.2, 0); g.fill(); fillEll(g, 0, -6, 4, 1, '#5a5e64');
      if (kind === 'clam') { line(g, 2, -6, 8, -24, '#8a6a4a', .7); g.fillStyle = '#6a6e74'; g.fillRect(5.6, -25.6, 6, 1); for (let i = 0; i < 6; i++) line(g, 6 + i, -24.8, 6 + i, -22.6, '#6a6e74', .3); }
      for (let i = 0; i < 3; i++) fillEll(g, -1.6 + i * 1.6, -6.4, .9, .5, kind === 'clam' ? '#e8e0d4' : '#a8a898'); }
  }, -11, -28);
}

// ---- the hollow oak: a great trunk with a hole worn smooth at shoulder height ----
export function hollowSprite(se) {
  return sprite(70, 96, g => { g.translate(35, 90); shadow(g, 10, 2, 26, 6, .3); const W = se === 'winter';
    g.fillStyle = vgradFill(g, -60, 0, '#6a5a4c', '#4a3c30'); g.beginPath(); g.moveTo(-8, 0); g.quadraticCurveTo(-11, -4, -7, -10); g.lineTo(-6, -40); g.quadraticCurveTo(-14, -52, -20, -60); g.lineTo(-15, -62); g.quadraticCurveTo(-4, -52, 0, -48); g.quadraticCurveTo(6, -56, 16, -64); g.lineTo(19, -61); g.quadraticCurveTo(9, -50, 6, -40); g.lineTo(7, -10); g.quadraticCurveTo(11, -4, 9, 0); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(30,24,20,.4)'; g.lineWidth = .4; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(-5 + i * 2, -2); g.quadraticCurveTo(-6 + i * 2.2, -20, -4.6 + i * 1.8, -38); g.stroke(); }
    g.fillStyle = '#1e1612'; g.beginPath(); g.ellipse(0, -24, 3, 4.6, 0, 0, TAU); g.fill(); g.strokeStyle = '#8a7060'; g.lineWidth = .8; g.beginPath(); g.ellipse(0, -24, 3.4, 5, 0, 0, TAU); g.stroke();
    fillEll(g, -5, -6, 3, 1.4, '#5a7a3a'); fillEll(g, 4, -14, 2, 1, '#6a8a44'); // moss
    if (!W) { const Lc = se === 'autumn' ? ['#b8682a', '#d8923a', '#8a4a1e'] : se === 'spring' ? ['#82bc4e', '#a6d468', '#5e9a3a'] : ['#2f6a2e', '#407e36', '#5a9a44'];
      for (let i = 0; i < 26; i++) { const a = hash(i, 4, 7) * TAU, r = hash(i, 5, 7) * 22; fillEll(g, Math.cos(a) * r * 1.3, -66 + Math.sin(a) * r * .55, 7, 5.4, Lc[i % 3]); } }
    else for (let i = 0; i < 4; i++) fillEll(g, (i - 1.5) * 8, -60 - i % 2 * 3, 4, 1, 'rgba(250,252,255,.9)');
  }, -35, -90);
}

// ---- birds, side on, facing right: about 60 px long at s = 1 ----
export function drawBird(g, L, x, y, s = 1, flap = 0) {
  g.save(); g.translate(x, y); g.scale(s, s); const sh = L.shape || 'song', k = L.small ? .8 : L.big ? 1.25 : 1; g.scale(k, k);
  fillEll(g, 0, 22, 22, 3, 'rgba(60,50,40,.12)');
  const legs = c => { line(g, -2, 10, -3, 21, c, 1.2); line(g, 3, 10, 4, 21, c, 1.2); };
  if (sh === 'heron') { line(g, 0, 6, -2, 30, L.feet || '#6a6a5a', 1.4); line(g, 3, 6, 4, 30, L.feet || '#6a6a5a', 1.4); fillEll(g, 0, 0, 13, 7, L.b, -.25); fillEll(g, -2, 1, 11, 5, L.w, -.2);
    g.strokeStyle = L.b; g.lineWidth = 3; g.beginPath(); g.moveTo(10, -3); g.quadraticCurveTo(18, -6, 13, -18); g.quadraticCurveTo(10, -24, 15, -28); g.stroke(); fillEll(g, 15, -29, 3.2, 2.4, L.u); if (L.cap) { line(g, 13, -30, 8, -31, L.cap, 1.2); } g.fillStyle = L.beak || '#e8b030'; g.beginPath(); g.moveTo(17, -30); g.lineTo(30, -28); g.lineTo(17, -27.6); g.fill(); dot(g, 15.6, -29.4, .8, '#f2c830'); dot(g, 15.8, -29.4, .4, '#1a1a1a'); g.restore(); return; }
  if (sh === 'duck' || sh === 'swan') { const sw = sh === 'swan'; g.fillStyle = 'rgba(120,160,190,.25)'; g.fillRect(-26, 8, 52, 1.4); fillEll(g, 0, 2, 18, 8, L.b); fillEll(g, -2, 0, 14, 6, L.w); if (L.checks) for (let i = 0; i < 12; i++) dot(g, -10 + (i % 6) * 3, -2 + Math.floor(i / 6) * 2.4, .6, '#f2f2ee');
    if (sw) { g.strokeStyle = L.b; g.lineWidth = 4; g.beginPath(); g.moveTo(12, -2); g.quadraticCurveTo(20, -10, 14, -20); g.quadraticCurveTo(12, -26, 17, -26); g.stroke(); fillEll(g, 18, -25, 3.4, 2.4, L.b); g.fillStyle = L.beak; g.beginPath(); g.moveTo(20, -26); g.lineTo(26, -23); g.lineTo(20, -23); g.fill(); dot(g, 18, -25.6, .7, '#1a1a1a'); }
    else { fillEll(g, 14, -6, 6, 5.4, L.cap || L.b); fillEll(g, 13, -4, 4, 3, L.cap || L.b); g.fillStyle = L.beak || '#e8c030'; g.beginPath(); g.moveTo(18, -6); g.quadraticCurveTo(25, -5, 24, -3); g.lineTo(18, -3.4); g.fill(); dot(g, 15.6, -7.4, .9, '#1a1a1a'); dot(g, 15.3, -7.7, .3, '#ffffff'); if (L.cap && L.cap !== L.b) { g.fillStyle = '#f4f4f2'; g.fillRect(9, -1.6, 4, 1); } }
    g.restore(); return; }
  if (sh === 'owl') { fillEll(g, 0, 0, 11, 15, L.b); fillEll(g, 0, 3, 8, 11, L.u); for (let i = 0; i < 10; i++) line(g, -5 + (i % 5) * 2.4, -2 + Math.floor(i / 5) * 6, -4 + (i % 5) * 2.4, -1 + Math.floor(i / 5) * 6, shade(L.b, .6), .5); fillEll(g, 0, -11, 9, 7.4, L.b);
    if (L.tufts) for (const sd of [-1, 1]) { g.fillStyle = L.b; g.beginPath(); g.moveTo(sd * 5, -16); g.lineTo(sd * 8, -23); g.lineTo(sd * 8.4, -15); g.fill(); }
    for (const sd of [-1, 1]) { fillEll(g, sd * 3.6, -11, 3.2, 3.2, shade(L.u, 1.1)); dot(g, sd * 3.6, -11, 2, L.eye || '#f2c830'); dot(g, sd * 3.6, -11, 1, '#1a1a1a'); dot(g, sd * 3.2, -11.5, .4, '#ffffff'); } g.fillStyle = '#3a2a1a'; g.beginPath(); g.moveTo(-1, -9); g.lineTo(1, -9); g.lineTo(0, -6); g.fill();
    line(g, -3, 14, -3, 17, '#6a5a3a', 1.2); line(g, 3, 14, 3, 17, '#6a5a3a', 1.2); g.restore(); return; }
  if (sh === 'hummer') { const fw = Math.sin(flap * 40) * .6; fillEll(g, 0, 0, 8, 4, L.b); fillEll(g, 1, 2, 6, 2.6, L.u); fillEll(g, 6, -1.6, 3.6, 3.2, L.b); if (L.throat) fillEll(g, 6.4, .6, 2.6, 1.6, L.throat); line(g, 9, -2, 20, -1.2, '#1a1a1a', .8); dot(g, 7.4, -2.4, .7, '#1a1a1a');
    g.fillStyle = 'rgba(200,210,220,.55)'; g.beginPath(); g.ellipse(-2, -6, 9, 3, -.9 + fw, 0, TAU); g.fill(); g.fillStyle = L.w; g.beginPath(); g.moveTo(-6, 0); g.lineTo(-14, -2); g.lineTo(-13, 2); g.fill(); g.restore(); return; }
  // perching birds and the rest: a body, a wing, a tail, a head, a beak
  const big = sh === 'gull' || sh === 'hawk' || sh === 'tern' || sh === 'jay', bl = big ? 16 : sh === 'plover' ? 10 : 11, bh = big ? 9 : 7.4;
  if (sh === 'plover' || sh === 'gull' || sh === 'tern') legs(L.feet || (sh === 'plover' ? '#e8a868' : '#e8a060')); else { line(g, -1, 8, -2, 13, '#5a4a3a', .9); line(g, 2, 8, 2.6, 13, '#5a4a3a', .9); line(g, -12, 13, 14, 13.4, '#6a4a30', 1.6); }
  g.fillStyle = L.tail ? L.tail : shade(L.w, .9); g.beginPath(); g.moveTo(-bl + 3, -1); g.lineTo(-bl - (sh === 'tern' ? 14 : 9), sh === 'woodpecker' ? 8 : 2); g.lineTo(-bl - 6, sh === 'tern' ? -3 : 5); g.closePath(); g.fill();
  fillEll(g, 0, 0, bl, bh, L.b); fillEll(g, 1.4, 2.6, bl * .78, bh * .62, L.u);
  if (L.spots) for (let i = 0; i < 12; i++) dot(g, -4 + (i % 4) * 3, 1 + Math.floor(i / 4) * 2, .7, sh === 'woodpecker' ? '#1a1a1a' : '#6a4a2a');
  if (L.flank) fillEll(g, -2, 3, 4, 2.4, rgba(L.flank, .7));
  g.fillStyle = L.w; g.beginPath(); g.moveTo(-bl * .9, -1); g.quadraticCurveTo(-2, -bh * 1.1 - flap * 6, bl * .6, -bh * .3); g.quadraticCurveTo(0, bh * .4, -bl * .9, -1); g.fill();
  if (L.patch) fillEll(g, bl * .2, -bh * .45, 2.6, 1.6, L.patch); if (L.bar) fillEll(g, bl * .1, -bh * .1, 2.6, .9, L.bar);
  if (L.spots && sh === 'woodpecker') for (let i = 0; i < 6; i++) dot(g, -6 + i * 2, -bh * .5, .5, '#f2f2ee');
  if (L.tip) { g.fillStyle = L.tip; g.beginPath(); g.moveTo(-bl * .95, -1); g.lineTo(-bl - 4, 0); g.lineTo(-bl * .8, 2); g.fill(); }
  const hx = bl * .8, hy = -bh * .7, hr = big ? 6 : 5;
  fillEll(g, hx, hy, hr, hr * .92, L.b); if (L.cap) { g.fillStyle = L.cap; g.beginPath(); g.ellipse(hx, hy - 1, hr, hr * .7, 0, Math.PI, TAU); g.fill(); }
  if (L.crest) { g.fillStyle = L.cap || L.b; g.beginPath(); g.moveTo(hx - 4, hy - 3); g.lineTo(hx - 6, hy - 10); g.lineTo(hx + 1, hy - 4); g.fill(); }
  if (L.bib) fillEll(g, hx + 1, hy + 4, 3, 2, '#1a1a1a'); if (L.mask) fillEll(g, hx + 2, hy, 3.2, 1.6, sh === 'hawk' ? '#3a2a1a' : '#1a1a1a'); if (L.throat) fillEll(g, hx + 2, hy + 4, 2.6, 2, L.throat);
  if (L.necklace) { g.strokeStyle = '#1a1a1a'; g.lineWidth = .9; g.beginPath(); g.arc(hx, hy + 1, hr * .9, .3, 2.6); g.stroke(); }
  if (L.patch && sh === 'woodpecker') fillEll(g, hx - 3, hy - 2, 1.6, 1.2, L.patch);
  const bk = L.beak || (sh === 'hawk' ? '#3a3a3a' : '#3a3030'); g.fillStyle = bk;
  if (sh === 'hawk') { g.beginPath(); g.moveTo(hx + hr - 1, hy - 1.6); g.quadraticCurveTo(hx + hr + 4, hy - 1, hx + hr + 1.6, hy + 2.4); g.lineTo(hx + hr - 1, hy + 1); g.fill(); }
  else { const bl2 = sh === 'woodpecker' ? 7 : sh === 'tern' || sh === 'gull' ? 7 : sh === 'plover' ? (L.big ? 9 : 3.4) : 3.4; g.beginPath(); g.moveTo(hx + hr - 1, hy - 1.2); g.lineTo(hx + hr - 1 + bl2, hy + .2); g.lineTo(hx + hr - 1, hy + 1.2); g.fill(); if (sh === 'gull') dot(g, hx + hr + 4.4, hy + .8, .7, '#d8302a'); }
  dot(g, hx + 1.6, hy - .8, 1.2, L.eye || '#1a1a1a'); if (L.eye) dot(g, hx + 1.6, hy - .8, .55, '#1a1a1a'); dot(g, hx + 1.2, hy - 1.2, .4, '#ffffff');
  g.restore();
}

// ---- tracks in the mud, for the book (about 80 px across at s = 1) ----
export function drawTracks(g, id, x, y, s = 1) {
  g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = 'rgba(122,96,70,.25)'; rrect(g, -40, -22, 80, 44, 14); g.fill();
  const ink = 'rgba(70,46,28,.75)', P = (px, py, a, f) => { g.save(); g.translate(px, py); g.rotate(a); f(); g.restore(); };
  for (let i = 0; i < 4; i++) { const px = -28 + i * 18, py = i % 2 ? 6 : -6;
    P(px, py, Math.PI / 2, () => {
      if (id === 'deer') { for (const sd of [-1, 1]) { g.fillStyle = ink; g.beginPath(); g.moveTo(sd * .6, 4); g.quadraticCurveTo(sd * 3.4, 0, sd * 1.4, -5); g.quadraticCurveTo(sd * .4, -1, sd * .6, 4); g.fill(); } }
      else if (id === 'heron' || id === 'turkey') { for (const a of [-.5, 0, .5]) line(g, 0, 0, Math.sin(a) * 6, -Math.cos(a) * 6, ink, 1); line(g, 0, 0, 0, id === 'heron' ? 4 : 2, ink, 1); }
      else if (id === 'raccoon') { fillEll(g, 0, 1, 2.4, 2, ink); for (let k = 0; k < 5; k++) line(g, (k - 2) * 1.1, -1, (k - 2) * 1.9, -5, ink, .7); }
      else if (id === 'rabbit') { fillEll(g, -1.6, 2, 1.2, 2.6, ink); fillEll(g, 1.6, -2, 1, 1.4, ink); }
      else if (id === 'otter') { fillEll(g, 0, 1, 2.4, 2, ink); for (let k = 0; k < 5; k++) dot(g, (k - 2) * 1.2, -2.6, .7, ink); g.strokeStyle = 'rgba(70,46,28,.3)'; g.lineWidth = .4; g.beginPath(); g.arc(0, -1, 3.4, Math.PI, TAU); g.stroke(); }
      else { fillEll(g, 0, 1, 1.8, 1.6, ink); for (const [dx, dy] of [[-1.5, -2.2], [-.5, -3], [.5, -3], [1.5, -2.2]]) fillEll(g, dx, dy, .6, .8, ink); } }); }
  g.restore();
}

// ---- a jar from the pantry: glass, the colour of what's in it, a gingham top, a label in your own hand ----
export function drawJar(g, c, label, x, y, s = 1, kind = 'jar') {
  g.save(); g.translate(x, y); g.scale(s, s); fillEll(g, 0, 18, 13, 3, 'rgba(60,40,30,.14)');
  if (kind === 'bottle') { g.fillStyle = rgba(c, .85); rrect(g, -8, -10, 16, 28, 4); g.fill(); g.fillStyle = 'rgba(230,240,240,.4)'; g.fillRect(-3, -20, 6, 10); g.fillStyle = '#8a6a4a'; g.fillRect(-3.4, -24, 6.8, 4.6); }
  else { g.fillStyle = rgba(c, .92); rrect(g, -11, -8, 22, 26, 4); g.fill(); g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(-8, -5, 2.4, 19); g.fillStyle = '#d8d4cc'; g.fillRect(-11.6, -11, 23.2, 3.4);
    g.fillStyle = '#f4ece0'; g.beginPath(); g.moveTo(-14, -10); g.quadraticCurveTo(0, -18, 14, -10); g.lineTo(11, -7); g.lineTo(-11, -7); g.fill(); g.fillStyle = 'rgba(200,60,60,.55)'; for (let i = -12; i < 12; i += 3) for (let j = 0; j < 2; j++) g.fillRect(i + j * 1.5, -13 + j * 2.4, 1.4, 1.4); line(g, -11, -8, 11, -8, '#c8a878', .8); }
  if (label) { g.fillStyle = '#fbf6ea'; rrect(g, -8.4, 1, 16.8, 8, 1); g.fill(); g.fillStyle = '#5a3a2e'; g.font = 'italic 4.2px Georgia'; g.textAlign = 'center'; g.fillText(label.slice(0, 14), 0, 6.4); }
  g.restore();
}

// ---- a material, for the book and the bench (about 40 px) ----
export function drawMat(g, id, c, x, y, s = 1, cols) {
  g.save(); g.translate(x, y); g.scale(s, s);
  const looks = { driftwood: { t: 'wood', c: ['#c8c0b0', '#a8a094'] }, feather: { t: 'feather', c: ['#e8e8e4', '#7a8aa8'] }, pinecones: { t: 'cones', c: ['#7a5432', '#9a7048'] }, birch_bark: { t: 'bark', c: ['#f2eee6', '#2a2a2a'] },
    clay: { t: 'clay', c: ['#8a9aa0', '#a8b4b8'] }, reeds: { t: 'reeds', c: ['#a8a060', '#8a8a4a'] }, beach_grass: { t: 'grass', c: ['#d8c890', '#c8b478'] }, wildflowers: { t: 'flowers', c: cols || ['#e88aa8', '#f2c830', '#7a6ac8', '#f6f4ea'] },
    bayberry: { t: 'low', c: ['#c8ccc0', '#b8bcb0'], leaf: '#4a6a4a' }, walnuts: { t: 'nuts', c: ['#7a8a3a', '#3a2a1a'] } };
  if (looks[id]) { g.scale(2.2, 2.2); g.translate(0, 6); drawCluster(g, looks[id], 7); }
  else if (id === 'beeswax') { g.fillStyle = vgradFill(g, -6, 6, '#f2d070', '#c89a30'); rrect(g, -9, -5, 18, 11, 2); g.fill(); g.strokeStyle = 'rgba(160,110,30,.5)'; g.lineWidth = .5; for (let i = -6; i < 9; i += 3) { g.beginPath(); g.moveTo(i, -5); g.lineTo(i - 2, 6); g.stroke(); } }
  else if (id === 'firewood') { for (let i = 0; i < 5; i++) { const xx = -8 + (i % 3) * 7 + (i > 2 ? 3.5 : 0), yy = i > 2 ? -5 : 2; fillEll(g, xx, yy, 4, 3.6, '#7a5636'); fillEll(g, xx, yy, 3.2, 2.9, '#d8b080'); } }
  else if (id === 'pigment') { for (const [i, cc] of ['#6a4a2a', '#8a9aa8', '#a8303a', '#4a5a9a'].entries()) { const xx = -10 + i * 7; fillEll(g, xx, 2, 4, 2.4, '#e8dcc8'); fillEll(g, xx, 1.6, 3, 1.6, cc); } }
  else if (id.startsWith('dye')) { g.fillStyle = '#6a6a6e'; rrect(g, -9, -4, 18, 12, 3); g.fill(); fillEll(g, 0, -4, 9, 2.4, c); fillEll(g, -2, -4.6, 3, .8, 'rgba(255,255,255,.35)'); line(g, 4, -4, 10, -12, '#a88050', 1.2); }
  else if (id === 'sea_glass' || id === 'shells') { const C = cols || (id === 'sea_glass' ? ['#9ad0c8', '#5a9a6a', '#eef2f0', '#a8642a'] : ['#f2d690', '#e8a080', '#e8e0d4', '#c8b8b0']); for (let i = 0; i < 5; i++) { const xx = -9 + (i % 3) * 8, yy = -2 + Math.floor(i / 3) * 7; fillEll(g, xx, yy, 3.4, 2.6, rgba(C[i % C.length], id === 'sea_glass' ? .85 : 1), i); dot(g, xx - 1, yy - 1, .8, 'rgba(255,255,255,.6)'); } }
  else dot(g, 0, 0, 6, c || '#c8a878');
  g.restore();
}

// ---- something made by hand, for its card (about 90 px) ----
export function drawCraft(g, cr, cols, x, y, s = 1) {
  g.save(); g.translate(x, y); g.scale(s, s);
  if (cr.as === 'wall' && NATURE_WALL[cr.t]) { g.fillStyle = '#e8dcc4'; rrect(g, -22, -28, 44, 36, 4); g.fill(); g.fillStyle = 'rgba(120,90,60,.15)'; for (let i = -20; i < 22; i += 4) g.fillRect(i, -28, .4, 36); g.scale(1.8, 1.8); NATURE_WALL[cr.t](g, { t: cr.t, w: cr.w || 1, cols, kind: cr.kind, h: 10 }, -8 * (cr.w || 1), 4); }
  else if ((cr.as === 'floor' || cr.as === 'over') && NATURE_FURNITURE[cr.t]) { g.scale(2.2, 2.2); g.translate(-8, cr.as === 'over' ? 28 : 6); NATURE_FURNITURE[cr.t].draw(g, { t: cr.t, w: 1, d: 1, c: cr.c, cols, hang: 26, fill: 'grasses' }, 'summer'); }
  else if (cr.as === 'wear') { const C = cols || ['#9ad0c8', '#5a9a6a', '#eef2f0'];
    if (cr.layer?.k === 'neck' && cr.layer.type === 'scarf') { const c = (cols || ['#4a5a9a'])[0]; g.fillStyle = c; g.beginPath(); g.moveTo(-22, -10); g.quadraticCurveTo(0, 10, 22, -10); g.lineTo(18, -4); g.quadraticCurveTo(0, 14, -18, -4); g.fill(); g.beginPath(); g.moveTo(-4, 6); g.lineTo(-10, 26); g.lineTo(-4, 26); g.lineTo(2, 8); g.fill(); g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(-6, 10, 3, 14); }
    else if (cr.layer?.k === 'head') { for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, xx = Math.cos(a) * 18, yy = Math.sin(a) * 7; fillEll(g, xx, yy, 2.6, 1.4, '#6a9a4a', a); const c = ['#f6f4ea', '#f2c830', '#e88aa8', '#8a78c8'][i % 4]; for (let k = 0; k < 5; k++) fillEll(g, xx + Math.cos(k * 1.26) * 1.5, yy - 1.4 + Math.sin(k * 1.26) * 1.2, 1.3, .8, c, k * 1.26); dot(g, xx, yy - 1.4, .7, '#e8b830'); } }
    else { const n = cr.layer?.k === 'earrings' ? 2 : 4; if (n === 4) { g.strokeStyle = '#8a7a6a'; g.lineWidth = .8; g.beginPath(); g.moveTo(-22, -14); g.quadraticCurveTo(0, 18, 22, -14); g.stroke(); }
      for (let i = 0; i < n; i++) { const xx = n === 2 ? (i ? 10 : -10) : -12 + i * 8, yy = n === 2 ? 0 : 2 + Math.sin((i + .5) / n * Math.PI) * 8; if (n === 2) { g.strokeStyle = '#c8ccd2'; g.lineWidth = .8; g.beginPath(); g.arc(xx, yy - 9, 3, Math.PI, TAU * .9); g.stroke(); }
        fillEll(g, xx, yy, 4, 5, rgba(C[i % C.length], .85)); g.strokeStyle = '#d8dce0'; g.lineWidth = .6; g.beginPath(); g.moveTo(xx - 3, yy - 3); g.lineTo(xx + 3, yy + 2); g.stroke(); dot(g, xx - 1.4, yy - 2, 1, 'rgba(255,255,255,.7)'); } } }
  else if (cr.id === 'pressed_card') { g.fillStyle = 'rgba(60,40,30,.15)'; g.fillRect(-14, -18, 30, 40); g.fillStyle = '#fbf6ea'; g.fillRect(-16, -20, 30, 40); const C = cols || ['#7a5ac8', '#f6f4ea', '#f2d030']; for (let i = 0; i < 3; i++) { const fx = -6 + i * 6, fy = -6 + (i % 2) * 6; line(g, fx, fy + 9, fx, fy, '#7a9a5a', .5); for (let k = 0; k < 5; k++) fillEll(g, fx + Math.cos(k * 1.26) * 1.8, fy + Math.sin(k * 1.26) * 1.6, 1.4, .9, C[i % C.length], k * 1.26); } }
  else if (cr.id === 'birch_notebook') { g.fillStyle = '#f2eee6'; rrect(g, -14, -20, 28, 38, 2); g.fill(); for (let i = 0; i < 7; i++) { g.fillStyle = '#2a2a2a'; g.fillRect(-10 + (i * 5) % 22, -16 + i * 5, 4 + (i % 3), .8); } g.fillStyle = '#8a6a4a'; g.fillRect(-14, -20, 2.4, 38); for (let i = 0; i < 6; i++) line(g, -14, -16 + i * 6, -11, -16 + i * 6, '#c8a878', .7); }
  else if (cr.id === 'feather_quill') { g.rotate(-.7); g.fillStyle = '#e8e8e4'; g.beginPath(); g.moveTo(-20, 0); g.quadraticCurveTo(-2, -7, 20, 0); g.quadraticCurveTo(-2, 5, -20, 0); g.fill(); line(g, -24, 0, 22, 0, '#a8a8a0', .7); g.fillStyle = '#3a3a3a'; g.beginPath(); g.moveTo(-24, -.6); g.lineTo(-28, 0); g.lineTo(-24, .6); g.fill(); }
  else if (cr.id === 'dyed_linen') { const c = (cols || ['#4a5a9a'])[0]; for (let i = 0; i < 3; i++) { g.fillStyle = shade(c, .9 + i * .1); rrect(g, -16 + i * 3, -4 - i * 7, 30, 10, 1.4); g.fill(); g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(-14 + i * 3, -3 - i * 7, 26, 1); } }
  else if (cr.as === 'mat') drawMat(g, cr.mat, '#8a6a4a', 0, 0, 1.4);
  else dot(g, 0, 0, 12, '#c8a878');
  g.restore();
}

// ---- mist lying on still water at dawn: soft bands drawn over the map (cheap: a few gradients) ----
export function drawMist(g, x, y, w, h, t, a) {
  if (a <= .02) return; g.save(); g.globalAlpha = a;
  for (let i = 0; i < 6; i++) { const cx = x + ((i * 0.37 + t * .00002 * (1 + i % 3)) % 1) * w, cy = y + (i + .5) / 6 * h, rx = w * .32, ry = h * .14;
    const G = g.createRadialGradient(cx, cy, 0, cx, cy, rx); G.addColorStop(0, 'rgba(240,244,248,.55)'); G.addColorStop(1, 'rgba(240,244,248,0)'); g.fillStyle = G; g.save(); g.translate(cx, cy); g.scale(1, ry / rx); g.translate(-cx, -cy); g.fillRect(cx - rx, cy - rx, rx * 2, rx * 2); g.restore(); }
  g.restore();
}
export { NATURE_THINGS };
