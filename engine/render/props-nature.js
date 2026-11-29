// NATURE: outdoor pieces for a place in the woods and a life lived off the land: fruit trees through the year (blossom,
// green fruit, ripe fruit, leaves turning, bare and snowy), berry bushes, beehives, a greenhouse, a herb spiral, a compost
// heap, a cold frame, a woodpile with its chopping block and axe, rocking chairs and a swing for a porch, an honour box, a
// swimming ladder off a dock, a wheelbarrow, and a bay constable's hut. Registered into PROPS (render/props.js, one line),
// so the map data can stand them anywhere. Drawn in world units (1 tile = 16), origin at the foot, y up is negative.
// A prop may carry live state the sim sets on its data (`_fruit` 0..1: how much fruit is left on it), then clears the
// object's cached sprite to have it repainted. World-agnostic: kinds and colours come in with the data.
import { shade, mix, rgba, hash } from '../core/util.js';
import { rrect, fillEll, shadow, vgradFill, hgradFill, radial } from './paint.js';

const TAU = Math.PI * 2;
const dot = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, Math.max(.05, r), 0, TAU); g.fill(); };
const line = (g, x0, y0, x1, y1, c, w) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };

// ---- fruit trees: what each looks like, and when ----
export const FRUIT = {
  apple: { fruit: ['#c8302a', '#e04a32', '#d8a030'], when: ['autumn'], blossom: ['#fbf2f2', '#f6d6dc'], leaf: ['#3e7a34', '#5a9442', '#7cb052'], fall: ['#b8a030', '#d0902a', '#a86a24'], r: 1.15 },
  pear: { fruit: ['#c8c050', '#b8b048', '#d8c868'], when: ['autumn'], blossom: ['#ffffff', '#f4f2ea'], leaf: ['#3a7034', '#4e8a3e', '#6aa24c'], fall: ['#c8302a', '#e0702a', '#a8402a'], r: 1.2, pear: true },
  peach: { fruit: ['#f2a060', '#e87a5a', '#f6c070'], when: ['summer'], blossom: ['#f4a0b8', '#f8c4d2'], leaf: ['#4a8a3a', '#62a04a', '#86b85a'], fall: ['#d8b040', '#c89030', '#e8c858'], r: 1.15 },
  plum: { fruit: ['#5a2a5a', '#6a3a7a', '#7a4a8a'], when: ['summer', 'autumn'], blossom: ['#fbf6f6', '#f2e2ea'], leaf: ['#3a6a3a', '#4e7e44', '#6a9452'], fall: ['#c86a2a', '#a8402a', '#d8a040'], r: 1 },
  cherry: { fruit: ['#a8142a', '#c8203a', '#8a1022'], when: ['spring', 'summer'], ripe: 'summer', blossom: ['#f8c8d8', '#fbe2ea', '#f2a8c0'], leaf: ['#3e7034', '#548a40', '#70a450'], fall: ['#c84a2a', '#e08a2a', '#a8302a'], r: .85 },
};
export const BERRY = {
  blueberry: { c: ['#3a4a8a', '#4a5aa0', '#2a3a6a'], when: ['summer'], leaf: ['#3e6a3a', '#56824a'], fall: ['#b8302a', '#d84a32'] },
  blackberry: { c: ['#1a1222', '#2a1a2a', '#5a1a2a'], when: ['summer', 'autumn'], leaf: ['#2e5a2e', '#467040'], fall: ['#7a3a2a', '#9a5a2a'] },
  raspberry: { c: ['#d0304a', '#e04a5a', '#b82a40'], when: ['summer'], leaf: ['#4a7a3a', '#62904a'], fall: ['#a87a2a', '#c89a3a'] },
  currant: { c: ['#e0202a', '#f03a3a', '#c8101a'], when: ['summer'], leaf: ['#4a8240', '#64985a'], fall: ['#c8a03a', '#d8b850'] },
};
const ripeNow = (F, se) => (F.ripe ? F.ripe === se : F.when.includes(se));

function fruitTree(g, o, se) {
  const F = FRUIT[o.kind] || FRUIT.apple, s = o.scale || 1, seed = o.seed || 3, k = o._fruit ?? 1;
  shadow(g, 4, 1, 16 * s, 5 * s, .26);
  // the trunk and a few low limbs, the bark a little silvered
  g.fillStyle = vgradFill(g, -16 * s, 0, '#6a5444', '#4a3a2e'); g.beginPath(); g.moveTo(-1.8, 0); g.quadraticCurveTo(-1.2, -8 * s, -2.6, -15 * s); g.lineTo(2.2, -15 * s); g.quadraticCurveTo(1.2, -8 * s, 2, 0); g.fill();
  g.fillStyle = 'rgba(255,240,220,.18)'; g.fillRect(-1, -14 * s, .6, 13 * s);
  const limbs = [[-2, -12, -9, -19], [1.6, -13, 9, -20], [0, -14, -2, -24], [-1, -13, -12, -14], [1, -13, 12, -15]];
  for (const [x0, y0, x1, y1] of limbs) line(g, x0, y0 * s, x1 * s, y1 * s, '#5a4636', 1.3);
  if (se === 'winter') { // bare: twigs, a line of snow along the limbs
    for (let i = 0; i < 26; i++) { const a = -Math.PI / 2 + (hash(i, seed, 1) - .5) * 2.6, r = (7 + hash(i, seed, 2) * 7) * s, x0 = Math.cos(a) * r * .5, y0 = -16 * s + Math.sin(a) * r * .4; line(g, x0, y0, x0 + Math.cos(a) * 4 * s, y0 + Math.sin(a) * 3.4 * s, '#6a5848', .45); }
    for (const [x0, y0, x1, y1] of limbs) line(g, x0, y0 * s - .7, x1 * s, y1 * s - .7, 'rgba(250,252,255,.9)', .6);
    return;
  }
  // the crown: overlapping rounds of leaves (or blossom), lit from the upper left
  const L = se === 'autumn' ? F.fall : se === 'spring' ? [mix(F.leaf[1], '#a8d070', .4), F.leaf[2], mix(F.leaf[2], '#d8f0a0', .3)] : F.leaf;
  const blobs = []; for (let i = 0; i < 13; i++) { const a = hash(i, seed, 3) * TAU, r = hash(i, seed, 4) * 8 * s; blobs.push([Math.cos(a) * r * 1.3, -21 * s + Math.sin(a) * r * .8, (5.4 + hash(i, seed, 5) * 2.6) * s]); }
  blobs.sort((a, b) => a[1] - b[1]);
  for (const [x, y, r] of blobs) fillEll(g, x + .8, y + 1.2, r, r * .86, shade(L[0], .72));
  for (const [x, y, r] of blobs) { fillEll(g, x, y, r, r * .86, L[0]); fillEll(g, x - r * .25, y - r * .25, r * .7, r * .6, L[1]); fillEll(g, x - r * .4, y - r * .45, r * .35, r * .3, L[2]); }
  for (let i = 0; i < 40; i++) { const x = (hash(i, seed, 6) - .5) * 26 * s, y = -21 * s + (hash(i, seed, 7) - .5) * 15 * s; if (Math.hypot(x / 1.3, y + 21 * s) > 10 * s) continue; dot(g, x, y, .55, rgba(shade(L[2], 1.15), .7)); }
  if (se === 'spring') { const B = F.blossom; for (let i = 0; i < 70; i++) { const x = (hash(i, seed, 8) - .5) * 26 * s, y = -21 * s + (hash(i, seed, 9) - .5) * 16 * s; if (Math.hypot(x / 1.3, y + 21 * s) > 10.5 * s) continue; dot(g, x, y, .75 + hash(i, seed, 10) * .5, B[i % B.length]); dot(g, x - .2, y - .2, .3, '#ffffff'); }
    for (let i = 0; i < 8; i++) dot(g, (hash(i, seed, 11) - .5) * 30 * s, -1 + hash(i, seed, 12) * 3, .5, F.blossom[0]); } // petals on the grass
  if (F.when.includes(se) && k > 0) { const ripe = ripeNow(F, se), n = Math.round(22 * k);
    for (let i = 0; i < n; i++) { const x = (hash(i, seed, 13) - .5) * 24 * s, y = -20 * s + (hash(i, seed, 14) - .3) * 13 * s; if (Math.hypot(x / 1.3, y + 21 * s) > 10.5 * s) continue;
      const c = ripe ? F.fruit[i % F.fruit.length] : mix(F.leaf[2], F.fruit[0], .25), r = F.r * (ripe ? 1 : .75);
      if (F.pear) { fillEll(g, x, y + .5, r * .9, r * 1.1, c); fillEll(g, x, y - .5, r * .6, r * .7, c); } else dot(g, x, y, r, c);
      dot(g, x - r * .35, y - r * .35, r * .32, 'rgba(255,255,255,.55)'); }
    if (ripe && o.kind !== 'cherry') for (let i = 0; i < Math.round(3 * k); i++) dot(g, (hash(i, seed, 15) - .5) * 22 * s, -.4 + hash(i, seed, 16) * 2, F.r * .9, F.fruit[i % 2]); } // windfalls in the grass
}

function berryBush(g, o, se) {
  const B = BERRY[o.kind] || BERRY.blueberry, seed = o.seed || 5, k = o._fruit ?? 1;
  shadow(g, 2, 0, 11, 3, .24);
  if (se === 'winter') { for (let i = 0; i < 18; i++) { const a = -Math.PI / 2 + (hash(i, seed, 1) - .5) * 2.4, r = 7 + hash(i, seed, 2) * 4; line(g, (hash(i, seed, 3) - .5) * 6, 0, Math.cos(a) * r, -3 + Math.sin(a) * r * .8, o.kind === 'blueberry' ? '#8a3a2a' : '#6a4a3a', .5); } fillEll(g, 0, -5, 7, 2, 'rgba(250,252,255,.7)'); return; }
  const L = se === 'autumn' ? B.fall : B.leaf;
  if (o.kind === 'raspberry' || o.kind === 'blackberry') for (let i = 0; i < 9; i++) { const x = -7 + i * 1.8, bend = (hash(i, seed, 4) - .5) * 6; g.strokeStyle = shade(L[0], .7); g.lineWidth = .6; g.beginPath(); g.moveTo(x, 0); g.quadraticCurveTo(x + bend, -9, x + bend * 1.6, -12 + hash(i, seed, 5) * 4); g.stroke(); }
  for (let i = 0; i < 16; i++) { const x = (hash(i, seed, 6) - .5) * 15, y = -4 - hash(i, seed, 7) * 7; fillEll(g, x + .4, y + .6, 3.4, 2.6, shade(L[0], .75)); }
  for (let i = 0; i < 16; i++) { const x = (hash(i, seed, 6) - .5) * 15, y = -4 - hash(i, seed, 7) * 7; fillEll(g, x, y, 3.4, 2.6, L[i % 2]); fillEll(g, x - .9, y - .8, 1.5, 1, rgba(shade(L[1], 1.2), .6)); }
  if (B.when.includes(se) && k > 0) for (let i = 0; i < Math.round(30 * k); i++) { const x = (hash(i, seed, 8) - .5) * 14, y = -3.5 - hash(i, seed, 9) * 7.5, c = B.c[i % B.c.length];
    if (o.kind === 'currant') { for (let j = 0; j < 3; j++) dot(g, x + j * .3, y + j * .9, .55, c); } else if (o.kind === 'blackberry' || o.kind === 'raspberry') { for (const [dx, dy] of [[0, 0], [.5, .3], [-.5, .3], [0, .7]]) dot(g, x + dx, y + dy, .42, c); } else { dot(g, x, y, .62, c); dot(g, x - .2, y - .2, .22, 'rgba(220,230,255,.6)'); } }
  else if (se === 'spring') for (let i = 0; i < 18; i++) dot(g, (hash(i, seed, 10) - .5) * 13, -4 - hash(i, seed, 11) * 7, .45, '#fbf6f0');
}

function beehive(g, o, se) {
  const c = o.c || '#f4f0e6'; shadow(g, 2, 0, 8, 2.4, .26);
  g.fillStyle = '#8a8a86'; g.fillRect(-5, -2.4, 3, 2.4); g.fillRect(2.4, -2.4, 3, 2.4); // cinder blocks
  for (let i = 0; i < 3; i++) { const y = -2.6 - (i + 1) * 4.4; g.fillStyle = vgradFill(g, y, y + 4.4, shade(c, 1.04), shade(c, .86)); g.fillRect(-6, y, 12, 4.2); g.fillStyle = rgba(shade(c, .6), .4); g.fillRect(-6, y + 4, 12, .4); g.fillRect(-5, y + 1.4, 1.6, .5); g.fillRect(3.4, y + 1.4, 1.6, .5); }
  g.fillStyle = '#4a3a2e'; g.fillRect(-3.4, -3.6, 6.8, .9); // the entrance
  g.fillStyle = vgradFill(g, -17, -15, '#7a7a76', '#5a5a56'); g.beginPath(); g.moveTo(-7, -15.6); g.lineTo(7, -15.6); g.lineTo(6.4, -17.4); g.lineTo(-6.4, -17.4); g.closePath(); g.fill();
  if (se === 'winter') fillEll(g, 0, -17.6, 6.8, 1.2, 'rgba(250,252,255,.92)');
  else { g.fillStyle = '#a8442a'; g.fillRect(-2, -18.6, 4, 1.2); for (let i = 0; i < 7; i++) { const x = (hash(i, 7, o.seed || 1) - .5) * 14, y = -6 - hash(i, 9, 2) * 14; dot(g, x, y, .35, '#3a2a10'); dot(g, x + .2, y - .25, .3, 'rgba(255,255,255,.55)'); } }
}

function greenhouse(g, o, se) {
  const W = 40, H = 22, D = 9; shadow(g, W / 2 + 2, 0, W / 2 + 3, 3.4, .22);
  g.save(); g.translate(0, 0);
  // the back roof slope and the far wall, then plants inside, then the front glass over everything
  g.fillStyle = 'rgba(200,226,224,.55)'; g.beginPath(); g.moveTo(0, -H); g.lineTo(W / 2, -H - D); g.lineTo(W, -H); g.closePath(); g.fill();
  g.fillStyle = '#9a7a5a'; g.fillRect(0, -3, W, 3); // the brick sill
  const leafs = se === 'winter' ? ['#4a7a4a', '#5e9058'] : ['#3e7a34', '#5a9a44', '#7ab858'];
  for (let i = 0; i < 9; i++) { const x = 4 + i * 4, h = 6 + hash(i, 3, 1) * 8; line(g, x, -3, x, -3 - h, '#5a7a3a', .4); fillEll(g, x, -3 - h, 2.2, 1.8, leafs[i % leafs.length]); fillEll(g, x - .6, -3 - h * .6, 1.6, 1.2, leafs[(i + 1) % leafs.length]); if (se !== 'winter' && i % 2) dot(g, x + .8, -3 - h + 1, .7, '#d8402a'); }
  g.fillStyle = 'rgba(214,236,236,.38)'; g.fillRect(0, -H, W, H - 3);
  const sky = g.createLinearGradient(0, -H, W, -3); sky.addColorStop(0, 'rgba(255,255,255,.4)'); sky.addColorStop(.5, 'rgba(255,255,255,.05)'); sky.addColorStop(.7, 'rgba(255,255,255,.28)'); sky.addColorStop(1, 'rgba(255,255,255,.04)'); g.fillStyle = sky; g.fillRect(0, -H, W, H - 3);
  g.strokeStyle = '#f2ece0'; g.lineWidth = .8; g.strokeRect(0, -H, W, H - 3); for (let x = 5; x < W; x += 5) line(g, x, -H, x, -3, '#f2ece0', .5); line(g, 0, -H / 2 - 1, W, -H / 2 - 1, '#f2ece0', .45);
  g.fillStyle = 'rgba(214,236,236,.42)'; g.beginPath(); g.moveTo(0, -H); g.lineTo(W / 2, -H - D); g.lineTo(W, -H); g.closePath(); g.fill(); line(g, 0, -H, W / 2, -H - D, '#f2ece0', .8); line(g, W / 2, -H - D, W, -H, '#f2ece0', .8);
  if (se === 'winter') { g.fillStyle = 'rgba(250,252,255,.85)'; g.beginPath(); g.moveTo(2, -H - 1); g.lineTo(W / 2, -H - D - .6); g.lineTo(W - 2, -H - 1); g.lineTo(W / 2, -H - D + 2); g.closePath(); g.fill(); }
  g.fillStyle = '#3e5a3a'; g.fillRect(W / 2 - 3, -14, 6, 11); g.fillStyle = 'rgba(214,236,236,.5)'; g.fillRect(W / 2 - 2.2, -13.2, 4.4, 9.4); // the door
  g.restore();
}

function herbSpiral(g, o, se) {
  shadow(g, 1, 0, 11, 3.4, .22); const stones = [];
  for (let i = 0; i < 46; i++) { const a = i / 46 * TAU * 2.1, r = 10 - i * .17, h = i * .16; stones.push([Math.cos(a) * r, Math.sin(a) * r * .4 - h, h]); }
  fillEll(g, 0, -2, 9, 3.4, '#5a4230'); fillEll(g, 0, -5, 5.6, 2.2, '#4e3a2a');
  const herbs = se === 'winter' ? ['#5a7a5a', '#6a8a6a'] : ['#5a9a4a', '#7a9a6a', '#4a8a5a', '#8aa86a'];
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU * 2, r = 8 - i * .4; fillEll(g, Math.cos(a) * r * .9, Math.sin(a) * r * .36 - 2 - i * .3, 1.7, 1.3, herbs[i % herbs.length]); if (se === 'summer' && i % 4 === 1) dot(g, Math.cos(a) * r * .9, Math.sin(a) * r * .36 - 3 - i * .3, .5, '#b89ad8'); }
  stones.sort((a, b) => a[1] + a[2] - b[1] - b[2]);
  for (const [x, y] of stones) { fillEll(g, x, y, 1.5, 1, '#a8a090'); fillEll(g, x - .3, y - .3, .9, .5, '#c8c0b0'); }
  if (se === 'winter') fillEll(g, 0, -6, 6, 1.6, 'rgba(250,252,255,.7)');
}

function compost(g, o, se) {
  shadow(g, 9, 0, 13, 2.6, .22);
  for (let b = 0; b < 3; b++) { const x = b * 8; g.fillStyle = ['#3a2a1a', '#4a3420', '#2a1e14'][b]; fillEll(g, x + 4, -5, 3.4, 2, g.fillStyle);
    if (b === 0 && se !== 'winter') { for (let i = 0; i < 6; i++) fillEll(g, x + 2 + hash(i, 1, 2) * 4, -5.6 - hash(i, 2, 3) * 1.4, .9, .5, ['#6a9a4a', '#c8a04a', '#e8803a'][i % 3]); }
    g.fillStyle = '#8a6a4a'; for (let s = 0; s < 3; s++) g.fillRect(x, -1.4 - s * 2.2, 8, 1.4); g.fillStyle = '#6a4e34'; g.fillRect(x, -7.6, .9, 7.6); }
  g.fillStyle = '#6a4e34'; g.fillRect(23.2, -7.6, .9, 7.6); line(g, 22, -2, 27, -10, '#8a6a4a', .6); fillEll(g, 27.2, -10.4, .9, .6, '#8a8a8a'); // a fork leaning on it
  if (se === 'winter') for (let b = 0; b < 3; b++) fillEll(g, b * 8 + 4, -7.6, 4, .8, 'rgba(250,252,255,.85)');
}

function coldFrame(g, o, se) {
  shadow(g, 9, 0, 11, 2.4, .2); g.fillStyle = vgradFill(g, -6, 0, '#a07850', '#7a5a3a'); g.fillRect(0, -5, 18, 5); g.fillStyle = '#4a3424'; g.fillRect(1, -7, 16, 2.4);
  for (let i = 0; i < 5; i++) fillEll(g, 2.8 + i * 3.1, -6.6, 1.5, 1, se === 'winter' ? '#6a9a5a' : '#7ab858');
  g.save(); g.translate(0, -7); g.transform(1, 0, 0, 1, 0, 0); g.fillStyle = 'rgba(214,236,240,.5)'; g.beginPath(); g.moveTo(0, 0); g.lineTo(18, 0); g.lineTo(18, -6); g.lineTo(0, -3); g.closePath(); g.fill();
  line(g, 0, 0, 0, -3, '#f2ece0', .6); line(g, 18, 0, 18, -6, '#f2ece0', .6); line(g, 0, -3, 18, -6, '#f2ece0', .6); line(g, 9, -1.5, 9, -4.5, '#f2ece0', .4); g.restore();
  line(g, 15, -5, 15.6, -12.4, '#8a6a4a', .5);
  if (se === 'winter') { g.fillStyle = 'rgba(250,252,255,.8)'; g.beginPath(); g.moveTo(1, -10.2); g.lineTo(17, -13.2); g.lineTo(17, -12.4); g.lineTo(1, -9.4); g.fill(); }
}

function woodpile(g, o, se) {
  shadow(g, 10, 0, 14, 3, .24);
  g.fillStyle = '#5a4434'; g.fillRect(0, -16, 1.2, 16); g.fillRect(20, -16, 1.2, 16);
  for (let r = 0; r < 5; r++) for (let i = 0; i < 9; i++) { const x = 2 + i * 2.1 + (r % 2) * 1, y = -1.6 - r * 2.5; if (x > 19.5) continue; const c = ['#c8a070', '#b88a58', '#d8b080', '#a87a4a'][Math.floor(hash(i, r, 3) * 4)];
    fillEll(g, x, y, 1.15, 1.15, shade(c, .7)); fillEll(g, x, y, .95, .95, c); g.strokeStyle = rgba(shade(c, .6), .6); g.lineWidth = .15; g.beginPath(); g.arc(x, y, .5, 0, TAU); g.stroke(); }
  g.fillStyle = vgradFill(g, -19, -15, '#5a6a5a', '#3e4a40'); g.beginPath(); g.moveTo(-1.5, -15.4); g.lineTo(22.5, -15.4); g.lineTo(21.5, -18.4); g.lineTo(-.5, -18.4); g.closePath(); g.fill();
  if (se === 'winter') fillEll(g, 10.5, -18.6, 11, 1.1, 'rgba(250,252,255,.92)');
  // the chopping block and the axe sunk in it, a few split pieces
  const bx = 26; fillEll(g, bx, -.4, 4, 1.4, 'rgba(40,30,20,.2)'); g.fillStyle = vgradFill(g, -5, 0, '#8a6a4a', '#6a4e34'); g.fillRect(bx - 3, -5, 6, 5); fillEll(g, bx, -5, 3, 1.2, '#c8a070'); g.strokeStyle = 'rgba(120,80,40,.5)'; g.lineWidth = .15; for (let k = 1; k < 3; k++) { g.beginPath(); g.ellipse(bx, -5, k, k * .4, 0, 0, TAU); g.stroke(); }
  line(g, bx - .4, -5.6, bx - 5.4, -13, '#a88050', .8); g.fillStyle = '#8a8e94'; g.beginPath(); g.moveTo(bx - 1.6, -5.2); g.lineTo(bx + 1.8, -6.4); g.lineTo(bx + .8, -4.2); g.closePath(); g.fill();
  for (const [x, a] of [[bx + 5, .3], [bx + 6.6, -.4]]) { g.save(); g.translate(x, -.8); g.rotate(a); g.fillStyle = '#d8b080'; g.fillRect(-2, -.7, 4, 1.4); g.restore(); }
}

function rocker(g, o) {
  const c = o.c || '#7a5a3a'; fillEll(g, 0, .2, 5, 1.2, 'rgba(40,30,20,.18)');
  g.strokeStyle = shade(c, .8); g.lineWidth = .7; g.beginPath(); g.arc(0, -10, 10, Math.PI * .36, Math.PI * .64); g.stroke(); // the rockers
  g.fillStyle = c; g.fillRect(-3.6, -7, 7.2, 1.4); g.fillRect(-3.6, -7, .8, 6); g.fillRect(2.8, -7, .8, 6);
  g.fillStyle = shade(c, 1.1); g.fillRect(-3.4, -16, 6.8, 1); for (let x = -3; x <= 2.6; x += 1.4) g.fillRect(x, -15.6, .7, 8.6); g.fillRect(-3.4, -16.4, .9, 9.4); g.fillRect(2.5, -16.4, .9, 9.4);
  g.fillStyle = shade(c, .9); g.fillRect(-4.6, -10, 1.4, .8); g.fillRect(3.2, -10, 1.4, .8);
  g.fillStyle = o.c ? '#c8786a' : '#e8d8b0'; rrect(g, -3.2, -8.4, 6.4, 1.8, .6); g.fill(); g.fillStyle = 'rgba(90,60,40,.25)'; g.fillRect(-1, -8.4, .3, 1.8); g.fillRect(1, -8.4, .3, 1.8);
}

function porchSwing(g, o) {
  const W = 16; line(g, -W / 2 + 1, -26, -W / 2 + 1, -11, '#6a6a6a', .3); line(g, W / 2 - 1, -26, W / 2 - 1, -11, '#6a6a6a', .3);
  fillEll(g, 0, .3, 8, 1.2, 'rgba(40,30,20,.14)');
  g.fillStyle = '#e8dcc0'; g.fillRect(-W / 2, -15.6, W, 1); for (let x = -W / 2 + .6; x < W / 2; x += 1.6) g.fillRect(x, -15, .8, 4.6); g.fillStyle = '#d8c8a8'; g.fillRect(-W / 2, -10.8, W, 1.6);
  g.fillStyle = '#e8d8b8'; g.fillRect(-W / 2 - .4, -12.4, 1, 3.4); g.fillRect(W / 2 - .6, -12.4, 1, 3.4);
  const Q = ['#c86a5a', '#e8c070', '#6a8ab0', '#f2e8d8', '#7a9a6a']; for (let i = 0; i < 6; i++) { g.fillStyle = Q[i % Q.length]; g.fillRect(-1 + i * 1.4, -11.6, 1.4, 1.6); g.fillRect(-1 + i * 1.4, -10, 1.4, 1.2); }
}

function honourBox(g, o) {
  fillEll(g, 0, .2, 2.4, .7, 'rgba(40,30,20,.18)'); g.fillStyle = '#8a6a4a'; g.fillRect(-.6, -9, 1.2, 9);
  g.fillStyle = vgradFill(g, -13, -8, '#5a7a8a', '#3a5a6a'); rrect(g, -2.6, -13, 5.2, 4.6, .5); g.fill(); g.fillStyle = '#2a3a44'; g.fillRect(-1.4, -12.4, 2.8, .4);
  g.fillStyle = '#fbf6ea'; g.fillRect(-1.8, -11.4, 3.6, 2.2); g.fillStyle = 'rgba(60,50,60,.5)'; for (let i = 0; i < 3; i++) g.fillRect(-1.4, -11 + i * .6, 2.8 - i * .5, .2);
}

function swimLadder(g) {
  for (const x of [-2, 2]) { g.strokeStyle = '#9aa0a8'; g.lineWidth = .6; g.beginPath(); g.moveTo(x, 3); g.lineTo(x, -4); g.quadraticCurveTo(x, -7, x - 2.4, -6); g.stroke(); }
  for (let i = 0; i < 3; i++) line(g, -2, 1.6 - i * 2, 2, 1.6 - i * 2, '#b8bec4', .5); fillEll(g, 0, 3.4, 3.6, .9, 'rgba(255,255,255,.2)');
}

function wheelbarrow(g, o, se) {
  fillEll(g, 0, .2, 7, 1.4, 'rgba(40,30,20,.18)'); line(g, -2, -3, -9, -1, '#8a6a4a', .7); line(g, 2, -3, -7, -1.6, '#8a6a4a', .7);
  g.fillStyle = vgradFill(g, -7, -2, '#c8443a', '#9a2e2a'); g.beginPath(); g.moveTo(-5, -6.4); g.lineTo(6, -6.4); g.lineTo(4, -2.4); g.lineTo(-3.4, -2.4); g.closePath(); g.fill();
  if (se !== 'winter') for (let i = 0; i < 7; i++) fillEll(g, -3.4 + i * 1.4, -6.8 - hash(i, 3, 4) * 1, 1.3, .9, ['#5a9a44', '#7ab858', '#c8a04a'][i % 3]);
  fillEll(g, 5, -1.6, 1.8, 1.8, '#3a3a3a'); fillEll(g, 5, -1.6, .7, .7, '#8a8a8a');
}

function trustees(g, o, se) {
  const W = 20; shadow(g, W / 2 + 2, 0, W / 2 + 3, 2.6, .24);
  g.fillStyle = vgradFill(g, -22, 0, '#f6f2ea', '#dcd6ca'); g.fillRect(0, -22, W, 22); g.strokeStyle = 'rgba(120,110,100,.25)'; g.lineWidth = .3; for (let y = -21; y < 0; y += 2) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
  g.fillStyle = '#5a6068'; g.beginPath(); g.moveTo(-2, -22); g.lineTo(W / 2, -30); g.lineTo(W + 2, -22); g.closePath(); g.fill(); if (se === 'winter') { g.fillStyle = 'rgba(250,252,255,.9)'; g.beginPath(); g.moveTo(-1, -22.6); g.lineTo(W / 2, -29.6); g.lineTo(W + 1, -22.6); g.lineTo(W / 2, -27.6); g.fill(); }
  g.fillStyle = '#2f4a6a'; g.fillRect(2, -20.6, W - 4, 3.6); g.fillStyle = '#f4ecd4'; g.font = '600 2.2px Georgia'; g.textAlign = 'center'; g.fillText('TOWN TRUSTEES', W / 2, -18.2);
  g.fillStyle = '#ffffff'; g.fillRect(3, -15, 9, 7); g.fillStyle = 'rgba(160,200,220,.55)'; g.fillRect(3.6, -14.4, 3.8, 5.8); g.fillStyle = '#e8eef0'; g.fillRect(7.6, -14.4, 3.8, 5.8);
  g.fillStyle = '#8a6a4a'; g.fillRect(2.4, -8.4, 10.2, 1);
  g.fillStyle = '#2f4a6a'; g.fillRect(14, -16, 4.4, 16); g.fillStyle = '#d8b04a'; dot(g, 17.4, -8, .4, '#d8b04a');
  g.fillStyle = '#fbf6ea'; g.fillRect(14.6, -14.6, 3.2, 4); g.fillStyle = 'rgba(40,60,90,.55)'; for (let i = 0; i < 4; i++) g.fillRect(15, -14 + i * .9, 2.4, .25); // the tide table pinned to the door
}

export const NATURE_PROPS = {
  fruit_tree: { draw: fruitTree, foot: [1, 1], tall: true, box: o => [64 * (o.scale || 1), 72 * (o.scale || 1)] },
  berry_bush: { draw: berryBush, foot: [1, 1], box: () => [34, 24] },
  beehive: { draw: beehive, foot: [1, 1], box: () => [20, 26] },
  greenhouse: { draw: greenhouse, foot: [3, 2], anchor: 'left', box: () => [52, 44] },
  herb_spiral: { draw: herbSpiral, foot: [1, 1], box: () => [28, 18] },
  compost: { draw: compost, foot: [2, 1], anchor: 'left', box: () => [44, 20] },
  cold_frame: { draw: coldFrame, foot: [1, 1], anchor: 'left', box: () => [28, 20] },
  woodpile: { draw: woodpile, foot: [2, 1], anchor: 'left', box: o => [52, 30] },
  rocker: { draw: rocker, foot: null, seat: 'sit', seatH: 7, box: () => [16, 24] },
  porch_swing: { draw: porchSwing, foot: null, seat: 'sit', seatH: 11, box: () => [24, 34] },
  honour_box: { draw: honourBox, foot: null, box: () => [10, 20] },
  swim_ladder: { draw: swimLadder, foot: null, water: true, box: () => [12, 16] },
  wheelbarrow: { draw: wheelbarrow, foot: null, box: () => [26, 16] },
  trustees: { draw: trustees, foot: [2, 1], anchor: 'left', box: () => [30, 38] },
};
