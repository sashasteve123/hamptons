// LOOPS: the pictures for the cozy pastimes. Garden beds and what grows in them (every stage, every season, over and
// resting), shells and sea glass for the collection book, fish, a vase of flowers and a dish of shells for a table at
// home, rosettes, a bait bucket on the dock, the fair's stalls and sandcastles. World-agnostic: every colour and
// shape comes from the data (world.hobbies). Drawn in world units (1 tile = 16), y up is negative, painted once into
// cached sprites (render/paint.js `sprite`) and redrawn only when something changes.
import { shade, mix, rgba, hash } from '../core/util.js';
import { sprite, rrect, fillEll, shadow } from './paint.js';

const TAU = Math.PI * 2;
const rnd = seed => { let a = (seed >>> 0) || 1; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const leaf = (g, x, y, len, ang, w, c) => { g.save(); g.translate(x, y); g.rotate(ang); g.fillStyle = c; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(len * .5, -w, len, 0); g.quadraticCurveTo(len * .5, w, 0, 0); g.fill(); g.restore(); };
const stem = (g, x0, y0, x1, y1, c, w = .5, bend = 0) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo((x0 + x1) / 2 + bend, (y0 + y1) / 2, x1, y1); g.stroke(); };
const dot = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, Math.max(.05, r), 0, TAU); g.fill(); };
const DRY = ['#9a7a4a', '#8a6a3a', '#b0905a', '#7a5a34'];

// ---- a bloom, by kind ----
function bloom(g, x, y, r, c, look, k = 0) {
  if (look.face) { for (let i = 0; i < 5; i++) { const a = i / 5 * TAU - Math.PI / 2; fillEll(g, x + Math.cos(a) * r * .5, y + Math.sin(a) * r * .5, r * .55, r * .45, i < 2 ? shade(c, .8) : c, a); } dot(g, x, y + r * .1, r * .32, '#2a1a3a'); dot(g, x, y, r * .14, '#f2d040'); return; }
  if (look.dahlia) { for (let ring = 0; ring < 3; ring++) { const rr = r * (1 - ring * .28), n = 10 - ring * 2; for (let i = 0; i < n; i++) { const a = i / n * TAU + ring * .3; fillEll(g, x + Math.cos(a) * rr * .55, y + Math.sin(a) * rr * .45, rr * .38, rr * .2, ring ? shade(c, 1.1 + ring * .06) : shade(c, .9), a); } } dot(g, x, y, r * .2, shade(c, 1.35)); return; }
  if (look.big) { fillEll(g, x, y + r * .2, r * 1.05, r * .85, shade(c, .86)); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; fillEll(g, x + Math.cos(a) * r * .45, y + Math.sin(a) * r * .35, r * .5, r * .42, shade(c, .95 + (i % 3) * .05)); } fillEll(g, x - r * .1, y - r * .15, r * .45, r * .36, shade(c, 1.12)); return; }
  if (look.t === 'shrub') { fillEll(g, x, y, r, r * .82, shade(c, .88)); g.strokeStyle = shade(c, .72); g.lineWidth = .3; g.beginPath(); g.arc(x, y, r * .55, .3, 4.6); g.stroke(); g.beginPath(); g.arc(x + r * .1, y - r * .05, r * .28, 2, 6); g.stroke(); fillEll(g, x - r * .3, y - r * .35, r * .3, r * .2, rgba('#ffffff', .35)); return; }
  const n = look.airy ? 8 : 6;
  for (let i = 0; i < n; i++) { const a = i / n * TAU + k; fillEll(g, x + Math.cos(a) * r * .55, y + Math.sin(a) * r * .48, r * .5, r * .3, i % 2 ? c : shade(c, 1.08), a); }
  dot(g, x, y, r * .3, look.airy ? '#f2c840' : shade(c, .55));
}

// ---- one plant, standing at (x, y) ----
// st: { s: 0..4, over, rest, ripe (it may bloom/ripen now) } · look from the data
export function plant(g, look, st, x, y, seed) {
  const R = rnd(seed), s = st.s, t = look.t, lf = st.over ? DRY[seed % 4] : look.leaf || '#5a9a44', dk = shade(lf, .72), lt = shade(lf, 1.18), C = look.c || ['#e84a6a'];
  if (s === 0 && !st.over) { // just sown: a drill in the soil and a little label on a stick
    g.strokeStyle = 'rgba(40,24,14,.35)'; g.lineWidth = .5; g.beginPath(); g.moveTo(x - 2.5, y + .3); g.lineTo(x + 2.5, y + .3); g.stroke(); return; }
  if (st.rest) { // a perennial resting: cut back, a few stalks, a little green at the base
    for (let i = 0; i < 4; i++) stem(g, x - 1.5 + i, y, x - 2 + i * 1.3, y - 2.5 - R() * 2, '#8a6a48', .45);
    fillEll(g, x, y - .3, 2.2, .9, shade(look.leaf || '#5a8a44', .8)); return; }
  const k = st.over ? .85 : [0, .3, .55, .82, 1][s], ripe = !st.over && s >= 4, bud = !st.over && s === 3;
  g.save(); if (st.over) { g.translate(x, y); g.transform(1, 0, .35, .8, 0, 0); g.translate(-x, -y); }
  switch (t) {
    case 'tall': {
      const h = (look.corn ? 20 : 24) * k;
      stem(g, x, y, x + .4, y - h, st.over ? '#8a7a4a' : shade(lf, .85), look.corn ? .9 : .75);
      for (let i = 1; i < 5; i++) { const yy = y - h * i / 5.5, sd = i % 2 ? 1 : -1; leaf(g, x, yy, (look.corn ? 6 : 4) * k + 1, sd > 0 ? -.35 : Math.PI + .35, (look.corn ? .9 : 1.6) * k + .3, i % 2 ? lf : dk); }
      if (look.corn) { if (s >= 3 || st.over) { stem(g, x + .4, y - h, x + 1.6, y - h - 3, st.over ? '#c8a860' : '#d8c070', .4); stem(g, x + .4, y - h, x - 1, y - h - 2.6, st.over ? '#c8a860' : '#d8c070', .4); }
        if (ripe || st.over) { fillEll(g, x + 1.3, y - h * .55, 1.1, 2.8, st.over ? '#b8a060' : '#8ab44a', .35); if (ripe) { fillEll(g, x + 1.6, y - h * .55 - 1.6, .7, 1.2, C[0], .35); stem(g, x + 1.9, y - h * .55 - 2.8, x + 2.5, y - h * .55 - 4, '#c88a40', .25); } } }
      else if (s >= 2) { const r = ripe ? 3.2 : bud ? 1.5 : 1; const hx = x + .4, hy = y - h - r * .4;
        if (st.over) { dot(g, hx + 1, hy + 1.5, 2, '#5a3a1a'); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; fillEll(g, hx + 1 + Math.cos(a) * 2.3, hy + 1.5 + Math.sin(a) * 2, .9, .4, '#8a6a2a', a); } }
        else if (ripe) { for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; fillEll(g, hx + Math.cos(a) * r * .78, hy + Math.sin(a) * r * .7, r * .42, r * .17, i % 2 ? C[0] : C[1] || C[0], a); } dot(g, hx, hy, r * .5, look.eye || '#5a3a1a'); dot(g, hx - r * .15, hy - r * .15, r * .2, shade(look.eye || '#5a3a1a', 1.3)); }
        else { fillEll(g, hx, hy, r, r * .8, bud ? '#7aa04a' : lt); if (bud) for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; fillEll(g, hx + Math.cos(a) * r * .8, hy + Math.sin(a) * r * .7, .5, .25, C[0], a); } } }
      break; }
    case 'vine': { // up a teepee of canes, tied at the top
      const h = 18, top = y - h;
      g.strokeStyle = '#a8895a'; g.lineWidth = .5; for (const dx of [-3, 0, 3]) { g.beginPath(); g.moveTo(x + dx, y + .5); g.lineTo(x + dx * .15, top); g.stroke(); }
      g.strokeStyle = '#d8c8a0'; g.lineWidth = .3; g.beginPath(); g.moveTo(x - .8, top + 1.2); g.lineTo(x + .8, top + 1.2); g.stroke();
      const grow = h * k * .95;
      for (const dx of [-3, 0, 3]) { const x1 = x + dx * (1 - grow / h * .85); stem(g, x + dx, y, x1, y - grow, st.over ? '#8a7048' : dk, .4, .6);
        for (let i = 0; i < 6 * k + 1; i++) { const u = (i + .5) / (6 * k + 1), xx = x + dx + (x1 - x - dx) * u, yy = y - grow * u; leaf(g, xx, yy, 2.2 * Math.min(1, k + .3), (i + dx) % 2 ? -.6 : Math.PI + .6, .9, i % 3 ? lf : lt); } }
      if (look.fruit) { // tomatoes: green, then coloured
        if (s >= 3 || st.over) for (let i = 0; i < 7; i++) { const xx = x - 3.2 + R() * 6.4, yy = y - 3 - R() * grow * .8, c = st.over ? '#6a4a2a' : ripe ? C[i % C.length] : '#8ab44a';
          dot(g, xx, yy, ripe ? 1.15 : .85, c); if (!st.over) { dot(g, xx - .35, yy - .35, .3, 'rgba(255,255,255,.45)'); dot(g, xx, yy - (ripe ? 1.1 : .85), .25, '#4a7a3a'); } } }
      else if (s >= 3 && !st.over) for (let i = 0; i < (ripe ? 16 : 7); i++) { const xx = x - 3.4 + R() * 6.8, yy = y - 2 - R() * grow * .9, c = C[i % C.length];
        if (ripe) { fillEll(g, xx, yy, 1, .7, c, R()); fillEll(g, xx + .3, yy + .5, .6, .45, shade(c, .88)); } else dot(g, xx, yy, .45, shade(c, 1.1)); }
      break; }
    case 'bulb': {
      for (let i = 0; i < 4; i++) leaf(g, x + (i - 1.5) * .8, y, 5 * k + 1, -Math.PI / 2 + (i - 1.5) * .35, .9, i % 2 ? lf : lt);
      if (s >= 2 || st.over) for (let i = 0; i < 3; i++) { const xx = x - 2 + i * 2, h = (7 + (i % 2) * 2) * k; stem(g, xx, y, xx + (i - 1) * .4, y - h, st.over ? '#9a8a5a' : lf, .4);
        const hx = xx + (i - 1) * .4, hy = y - h - 1, c = C[(seed + i) % C.length];
        if (st.over) { fillEll(g, hx + .6, hy + .8, .8, .5, '#7a5a3a', .6); }
        else if (ripe) { g.fillStyle = c; g.beginPath(); g.moveTo(hx - 1.4, hy - 1.8); g.quadraticCurveTo(hx - 1.6, hy + 1.2, hx, hy + 1.3); g.quadraticCurveTo(hx + 1.6, hy + 1.2, hx + 1.4, hy - 1.8); g.lineTo(hx + .7, hy - .8); g.lineTo(hx, hy - 2); g.lineTo(hx - .7, hy - .8); g.closePath(); g.fill(); fillEll(g, hx - .5, hy - .2, .35, 1, 'rgba(255,255,255,.3)'); }
        else if (s >= 3) fillEll(g, hx, hy, .7, 1.2, mix(c, '#6a9a5a', .55)); }
      break; }
    case 'shrub': { // roses, peonies, dahlias: a leafy mound; buds, then blooms
      const r = 5.4 * k + .6;
      for (let i = 0; i < 16; i++) { const a = R() * TAU, d = R() * r * .8; leaf(g, x + Math.cos(a) * d, y - r * .8 + Math.sin(a) * d * .7, 2.4, a, 1.1, i % 3 ? lf : i % 2 ? dk : lt); }
      if (look.c && !look.big && !look.dahlia && !st.over) { g.strokeStyle = dk; g.lineWidth = .35; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(x - 2 + i * 2, y); g.quadraticCurveTo(x - 4 + i * 4, y - r * 1.6, x - 1 + i, y - r * 2); g.stroke(); } }
      if (bud || ripe) for (let i = 0; i < (ripe ? (look.big ? 4 : 6) : 5); i++) { const a = R() * TAU, d = R() * r * .75, c = C[i % C.length], bx = x + Math.cos(a) * d, by = y - r * .9 + Math.sin(a) * d * .55;
        if (ripe) bloom(g, bx, by, look.big ? 2.1 : look.dahlia ? 2 : 1.4, c, look); else { fillEll(g, bx, by, .7, .8, mix(c, '#5a8a44', .45)); dot(g, bx, by - .5, .35, c); } }
      if (st.over) for (let i = 0; i < 3; i++) fillEll(g, x - 2 + i * 2, y - r + R(), 1, .6, '#7a4a3a');
      break; }
    case 'leafy': {
      const n = look.fine ? 10 : 7, h = (look.tall ? 7 : 4.5) * k + 1;
      for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (i - (n - 1) / 2) * (look.tall ? .22 : .38), c = C[i % C.length] || lf;
        if (look.fine) { stem(g, x, y, x + Math.cos(a) * h, y + Math.sin(a) * h, st.over ? '#8a7a4a' : c, .35); for (let j = 1; j < 4; j++) leaf(g, x + Math.cos(a) * h * j / 4, y + Math.sin(a) * h * j / 4, 1.1, a + (j % 2 ? .9 : -.9), .45, st.over ? '#9a8a5a' : c); }
        else { leaf(g, x, y, h, a, look.tall ? 1 : 1.8, st.over ? DRY[i % 4] : c); if (look.tall && !st.over) { g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = .2; for (let j = 1; j < 5; j++) { const px = x + Math.cos(a) * h * j / 5, py = y + Math.sin(a) * h * j / 5; g.beginPath(); g.arc(px, py, .4, 0, Math.PI); g.stroke(); } } } }
      if (!look.fine && !look.tall) fillEll(g, x, y - h * .45, h * .28, h * .38, st.over ? '#a8905a' : shade(C[1] || lf, 1.12));
      break; }
    case 'root': {
      const h = (look.bushy ? 6 : look.spiky ? 7 : 4) * k + 1;
      if (ripe && !look.bushy) for (let i = -1; i <= 1; i++) { const c = C[0]; fillEll(g, x + i * 1.6, y - .3, 1.05, .8, c); if (look.spiky) fillEll(g, x + i * 1.6, y - .6, .7, .45, '#fbf8f0'); else dot(g, x + i * 1.6 - .3, y - .6, .3, 'rgba(255,255,255,.5)'); }
      const n = look.bushy ? 9 : 6;
      for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (i - (n - 1) / 2) * (look.spiky ? .16 : .34);
        if (look.spiky) stem(g, x, y, x + Math.cos(a) * h, y + Math.sin(a) * h, st.over ? '#b8a060' : i % 2 ? lf : lt, .55, (i - n / 2) * .4);
        else leaf(g, x, y - (look.bushy ? 1 : 0), h * (.7 + (i % 3) * .15), a, look.bushy ? 1.5 : 1.1, st.over ? DRY[i % 4] : i % 2 ? lf : dk); }
      if (look.bushy && (bud || ripe)) for (let i = 0; i < 4; i++) { const xx = x - 2 + R() * 4, yy = y - h * .8 - R() * 1.5; dot(g, xx, yy, .5, look.flower || '#fbf4ea'); dot(g, xx, yy, .18, '#f2c040'); }
      break; }
    case 'squash': {
      const r = (look.big ? 3.6 : 3) * k + .6;
      if ((ripe || st.over) && look.big) { fillEll(g, x + 1, y - 1.2, 3.4, 2.4, st.over ? '#a86a2a' : C[0]); g.strokeStyle = st.over ? 'rgba(80,40,10,.4)' : rgba(shade(C[0], .7), .7); g.lineWidth = .3; for (const dx of [-1.6, 0, 1.6]) { g.beginPath(); g.ellipse(x + 1 + dx * .6, y - 1.2, 1.2, 2.3, 0, 0, TAU); g.stroke(); } fillEll(g, x + .2, y - 2.2, 1.1, .6, 'rgba(255,255,255,.25)'); stem(g, x + 1, y - 3.5, x + 1.4, y - 4.4, '#6a7a3a', .5); }
      for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i - 2) * .6, xx = x + Math.cos(a) * r * .9, yy = y - r * .5 + Math.sin(a) * r * .4;
        stem(g, x, y, xx, yy, st.over ? '#8a7a4a' : dk, .35); fillEll(g, xx, yy, r * .55, r * .45, st.over ? DRY[i % 4] : i % 2 ? lf : shade(lf, 1.08), a); if (!st.over) { g.strokeStyle = rgba('#ffffff', .2); g.lineWidth = .2; g.beginPath(); g.moveTo(xx, yy); g.lineTo(xx + Math.cos(a) * r * .4, yy + Math.sin(a) * r * .3); g.stroke(); } }
      if (bud || ripe) for (let i = 0; i < 2; i++) { const xx = x - 1.5 + i * 3, yy = y - r * .9 - i * .5; for (let j = 0; j < 5; j++) { const a = j / 5 * TAU; fillEll(g, xx + Math.cos(a) * .6, yy + Math.sin(a) * .5, .55, .3, look.flower || '#f2c030', a); } }
      if (ripe && !look.big) for (let i = 0; i < 2; i++) { g.save(); g.translate(x - 2 + i * 3.6, y - .6); g.rotate(-.3 + i * .5); fillEll(g, 0, 0, 2.6, .85, C[0]); g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(-2, -.5, 3.6, .25); dot(g, -2.5, 0, .4, '#f2c030'); g.restore(); }
      break; }
    case 'berry': {
      const r = 3 * k + .6;
      for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * .5; for (let j = 0; j < 3; j++) fillEll(g, x + Math.cos(a) * r * .8 + (j - 1) * .5, y - r * .45 + Math.sin(a) * r * .35, .8, .55, st.over ? DRY[(i + j) % 4] : (i + j) % 2 ? lf : dk, a + j); }
      if (bud) for (let i = 0; i < 3; i++) { dot(g, x - 2 + i * 2, y - r * .9, .55, look.flower || '#fbfaf2'); dot(g, x - 2 + i * 2, y - r * .9, .2, '#f2c040'); }
      if (ripe) for (let i = 0; i < 4; i++) { const xx = x - 2.4 + i * 1.6, yy = y - .4 - (i % 2) * .5; g.fillStyle = C[0]; g.beginPath(); g.moveTo(xx - .7, yy - .6); g.quadraticCurveTo(xx, yy + 1.4, xx + .7, yy - .6); g.closePath(); g.fill(); dot(g, xx, yy - .7, .35, '#4a7a3a'); dot(g, xx - .2, yy - .2, .12, '#f2e8a0'); }
      break; }
    case 'herb': {
      const r = (look.tiny ? 2.6 : 3.2) * k + .5;
      if (look.feathery) { // dill: a few tall hollow stems, clouds of fine fronds, yellow umbels at the top
        for (let i = 0; i < 4; i++) { const xx = x - 2.4 + i * 1.6 + (R() - .5), h = r * (1.6 + R() * .9), lean = (R() - .5) * 2; stem(g, x + (i - 1.5) * .4, y, xx + lean, y - h, st.over ? '#9a8a5a' : shade(lf, .9), .3, lean * .5);
          for (let j = 0; j < 9; j++) { const u = .25 + j / 12, px = x + (xx + lean - x) * u + (R() - .5) * 2.6, py = y - h * u + (R() - .5) * 1.2; g.globalAlpha = .75; dot(g, px, py, .55 + R() * .35, st.over ? '#b0a070' : j % 2 ? lt : lf); g.globalAlpha = 1; }
          if ((bud || ripe) && look.flower) { const ux = xx + lean, uy = y - h - .3; for (let j = 0; j < 7; j++) { const a2 = -Math.PI + j / 6 * Math.PI; stem(g, ux, uy + .8, ux + Math.cos(a2) * 1.3, uy + Math.sin(a2) * .7, shade(lf, .9), .15); dot(g, ux + Math.cos(a2) * 1.3, uy + Math.sin(a2) * .7, ripe ? .32 : .22, look.flower); } } }
        break; }
      for (let i = 0; i < (look.tiny ? 26 : 14); i++) { const a = R() * Math.PI, d = Math.sqrt(R()) * r, xx = x + Math.cos(a) * d * 1.2, yy = y - .2 - Math.sin(a) * d * 1.1, c = st.over ? DRY[i % 4] : i % 3 ? lf : i % 2 ? lt : dk;
        if (look.tiny) dot(g, xx, yy, .45, c); else if (look.frilly) { for (let j = 0; j < 3; j++) dot(g, xx + (j - 1) * .45, yy - Math.abs(j - 1) * .2, .5, c); } else { fillEll(g, xx, yy, 1.05, .7, c, a); if (look.glossy && !st.over) dot(g, xx - .3, yy - .25, .22, 'rgba(255,255,255,.4)'); } }
      if ((bud || ripe) && look.flower) for (let i = 0; i < 6; i++) dot(g, x - r + R() * r * 2, y - r * .9 - R() * r * .5, .35, look.flower);
      break; }
    case 'spike': { // lavender, chives, rosemary
      const h = (look.grass ? 6 : 7) * k + 1;
      if (look.grass) { for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i - 4.5) * .09; stem(g, x + (i - 4.5) * .3, y, x + Math.cos(a) * h + (i - 4.5) * .3, y + Math.sin(a) * h, st.over ? '#a89a5a' : i % 2 ? lf : lt, .35); }
        if (ripe) for (let i = 0; i < 3; i++) { const xx = x - 1.5 + i * 1.5, yy = y - h - .6; dot(g, xx, yy, .85, C[0]); dot(g, xx - .25, yy - .25, .35, shade(C[0], 1.25)); } }
      else if (look.needles) { // rosemary: upright woody sprigs set with needles, a few pale blue flowers
        for (let i = 0; i < 7; i++) { const bx = x - 2.8 + i * .95, hh = h * (.55 + R() * .45), lean = (R() - .5) * 1.6, tx = bx + lean, ty = y - hh; stem(g, bx, y, tx, ty, st.over ? '#8a7a5a' : '#6a5a48', .35);
          for (let j = 1; j < 7; j++) { const u = j / 7, px = bx + lean * u, py = y - hh * u, c = st.over ? '#a89a6a' : j % 2 ? lf : shade(lf, 1.15); const nl = .35 + k * .6; stem(g, px, py, px + nl, py - nl * .6, c, .26); stem(g, px, py, px - nl, py - nl * .6, c, .26); }
          if ((ripe || bud) && i % 2) dot(g, tx + .4, ty + 1.2, .42, ripe ? C[0] : mix(C[0], lf, .5)); } }
      else { // lavender: a grey-green cushion, slender stems arching out of it, a spike of flowers on each
        for (let i = 0; i < 18; i++) { const a = Math.PI + R() * Math.PI, d = Math.sqrt(R()) * 2.8; stem(g, x + Math.cos(a) * d * .6, y - .2, x + Math.cos(a) * d * 1.3, y - .8 + Math.sin(a) * d * .9, st.over ? '#a8a080' : i % 2 ? lf : shade(lf, 1.12), .3); }
        if (s >= 2 || st.over) for (let i = 0; i < 9; i++) { const a = -Math.PI / 2 + (i - 4) * .17 + (R() - .5) * .08, hh = h * (.85 + R() * .4), tx = x + Math.cos(a) * hh, ty = y - 1 + Math.sin(a) * hh;
          stem(g, x + (i - 4) * .15, y - 1, tx, ty, st.over ? '#9a8a6a' : shade(lf, .95), .22, (i - 4) * .15);
          if (ripe || bud) for (let j = 0; j < 5; j++) { const u = j / 5; fillEll(g, tx - Math.cos(a) * u * 2.4, ty - Math.sin(a) * u * 2.4, ripe ? .42 : .28, ripe ? .55 : .4, ripe ? C[j % C.length] : mix(C[0], lf, .55), a + Math.PI / 2); } } }
      break; }
    default: { // 'cottage': a mound of leaves and stems, blooms on top
      const r = (look.low ? 2.8 : 4) * k + .6, h = (look.airy ? 9 : look.low ? 3 : 6) * k;
      for (let i = 0; i < 12; i++) { const a = R() * Math.PI, d = Math.sqrt(R()) * r; leaf(g, x + Math.cos(a) * d * 1.1, y - Math.sin(a) * d * .7, 1.8, -a + R(), .8, i % 3 ? lf : i % 2 ? dk : lt); }
      if (s >= 2 || st.over) for (let i = 0; i < (look.airy ? 7 : 5); i++) { const xx = x - r + (i + .5) * 2 * r / (look.airy ? 7 : 5), yy = y - h - R() * 2, c = C[(seed + i) % C.length];
        stem(g, x + (xx - x) * .3, y - 1, xx, yy + (look.nod ? 1.5 : 0), st.over ? '#8a7a4a' : dk, .3, look.nod ? 1.5 : 0);
        if (st.over) dot(g, xx, yy + 1, .7, '#7a5a3a');
        else if (ripe) bloom(g, xx + (look.nod ? 1.4 : 0), yy + (look.nod ? 2 : 0), look.low ? 1.1 : look.airy ? 1.25 : 1.35, c, look, i);
        else if (bud) dot(g, xx, yy, .55, mix(c, lf, .4)); }
      break; }
  }
  g.restore();
}

// ---- a garden bed with what's growing in it ----
// kind 'bed' (raised cedar on a lawn), 'trough' (a stone planter on a terrace), 'barrel' (a half-barrel). w in tiles.
// plants: [{ look, st }] (null: empty). wet: watered today. Anchor bottom-left; returns a sprite.
export function bedSprite(kind, w, plants, wet, seed, season) {
  const W = w * 16, top = 46;
  return sprite(W + 8, top + 8, g => { g.translate(4, top + 2); paintBed(g, kind, W, plants, wet, seed, season); }, -4, -top - 2);
}
function paintBed(g, kind, W, plants, wet, seed, season) {
  const soil = wet ? '#3e2a1e' : '#5e4230', soil2 = wet ? '#2e1e14' : '#4a3222', snow = season === 'winter';
  if (kind === 'barrel') { // a half whisky barrel
    shadow(g, W / 2, -1, W * .5, 3, .25); const cx = W / 2, rx = W * .42;
    g.fillStyle = '#7a5434'; g.beginPath(); g.moveTo(cx - rx, -9); g.lineTo(cx - rx * .9, -1); g.quadraticCurveTo(cx, 1.4, cx + rx * .9, -1); g.lineTo(cx + rx, -9); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(40,20,10,.35)'; g.lineWidth = .3; for (let i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(cx + i * rx / 3.6, -9); g.lineTo(cx + i * rx / 4, 0); g.stroke(); }
    for (const y of [-7.5, -2.8]) { g.fillStyle = '#4a4a50'; g.fillRect(cx - rx * (y < -5 ? .99 : .93), y, rx * 2 * (y < -5 ? .99 : .93), .9); }
    fillEll(g, cx, -9, rx, 2.6, '#8a6040'); fillEll(g, cx, -9, rx * .86, 2.1, soil); fillEll(g, cx - 1, -9.4, rx * .5, .8, soil2);
    for (const p of plants) if (p) { g.save(); g.translate(cx, -9.5); g.scale(1.35, 1.35); plant(g, p.look, p.st, 0, 0, seed); g.restore(); }
    if (snow) fillEll(g, cx, -9.4, rx * .8, 1.4, 'rgba(250,252,255,.55)');
    return; }
  const stone = kind === 'trough', H = stone ? 6 : 4, D = 10; // front face height, depth of the soil seen from above
  shadow(g, W / 2, 0, W * .55, 2.6, .22);
  // the box: the far rim, the soil, the near face
  g.fillStyle = stone ? '#d8d0c0' : '#8a6040'; rrect(g, 0, -H - D - 1.2, W, D + 2.4, 1); g.fill();
  g.fillStyle = soil; g.fillRect(1.2, -H - D, W - 2.4, D); // soil
  for (let i = 0; i < W * 1.6; i++) { const h1 = hash(i, seed, 3), h2 = hash(i, seed, 7); g.fillStyle = h1 > .5 ? soil2 : shade(soil, 1.2); g.fillRect(1.5 + h1 * (W - 3), -H - D + .3 + h2 * (D - .8), .6, .4); }
  if (wet) { g.fillStyle = 'rgba(255,255,255,.12)'; for (let i = 0; i < W / 3; i++) fillEll(g, 2 + hash(i, seed, 11) * (W - 4), -H - D + 1 + hash(i, seed, 13) * (D - 2), .8, .3, 'rgba(200,220,240,.25)'); }
  if (stone) { g.fillStyle = '#e8e2d4'; g.fillRect(0, -H, W, H); g.fillStyle = '#f4f0e6'; g.fillRect(0, -H - 1.2, W, 1.4); g.fillStyle = 'rgba(120,110,90,.18)'; g.fillRect(0, -1.2, W, 1.2);
    g.strokeStyle = 'rgba(140,130,110,.35)'; g.lineWidth = .25; g.strokeRect(2, -H + 1.4, W - 4, H - 3); }
  else { g.fillStyle = '#9a6e48'; g.fillRect(0, -H, W, H); g.fillStyle = '#b8885a'; g.fillRect(0, -H - 1.2, W, 1.5); // cedar boards
    g.strokeStyle = 'rgba(60,34,18,.35)'; g.lineWidth = .25; g.beginPath(); g.moveTo(0, -H / 2); g.lineTo(W, -H / 2); g.stroke(); for (let x = 7; x < W; x += 11) { g.beginPath(); g.moveTo(x, -H); g.lineTo(x + 2, -H / 2); g.stroke(); }
    g.fillStyle = '#6a4630'; g.fillRect(0, -H - 1.2, 1.3, H + 1.2); g.fillRect(W - 1.3, -H - 1.2, 1.3, H + 1.2); }
  if (snow) { // snow lying on the soil and along the rims, under whatever is hardy enough to be up
    for (let i = 0; i < W / 2.2; i++) fillEll(g, 2 + hash(i, seed, 21) * (W - 4), -H - D + 1.5 + hash(i, seed, 22) * (D - 2.5), 1.6 + hash(i, seed, 23) * 1.4, .8, 'rgba(250,252,255,.85)');
    g.fillStyle = 'rgba(252,253,255,.95)'; rrect(g, -.3, -H - 1.9, W + .6, 1.3, .6); g.fill(); rrect(g, .4, -H - D - 1.6, W - .8, 1, .5); g.fill(); }
  // what's growing: in a row (big things fewer), the back row a little higher
  const list = plants.filter(Boolean), n = list.length;
  const two = n > W / 10, sc = { tall: 1, vine: 1, shrub: 1.25, squash: 1.3 }[list[0]?.look.t] || 1.45; // small things in two staggered rows, drawn back to front
  const at = list.map((p, i) => two ? { p, i, x: ((i >> 1) + (i % 2 ? .95 : .45)) * W / Math.ceil(n / 2) + (hash(i, seed, 5) - .5) * 1.4, y: -H - D * (i % 2 ? .3 : .68) } : { p, i, x: (i + .5) * W / n + (hash(i, seed, 5) - .5) * 1.5, y: -H - D * .45 + (i % 2 ? -1 : .6) });
  at.sort((a, b) => a.y - b.y).forEach(({ p, i, x, y }) => { g.save(); g.translate(x, y); g.scale(sc, sc); plant(g, p.look, p.st, 0, 0, seed + i * 31); g.restore(); });
  if (list.length && list.every(p => p.st.s === 0)) { // a label on a stick
    g.fillStyle = '#c8b08a'; g.fillRect(W - 4, -H - D * .5 - 4, .5, 5); g.fillStyle = '#fbf8f0'; rrect(g, W - 5.4, -H - D * .5 - 6, 3.4, 2.4, .4); g.fill(); g.fillStyle = 'rgba(60,60,80,.5)'; g.fillRect(W - 4.8, -H - D * .5 - 5, 2.2, .3); }
}
// how many plants a bed of this many tiles holds, by shape
export const perBed = (look, w, kind) => kind === 'barrel' ? 1 : Math.max(1, Math.round(w * ({ tall: 1.5, vine: 1, squash: 1, shrub: 1, bulb: 3 }[look.t] || 3)));

// ---- shells and sea glass: the collection book (about 60 px across) and the little glint on the sand ----
export function drawFind(g, look, x, y, s = 1) {
  const c = look.c, c2 = look.c2 || shade(c, .8); g.save(); g.translate(x, y); g.scale(s, s);
  fillEll(g, 2, 14, 20, 5, 'rgba(70,50,40,.12)');
  switch (look.t) {
    case 'jingle': { g.fillStyle = c; g.beginPath(); g.ellipse(0, 0, 14, 12, -.2, 0, TAU); g.fill(); const G2 = g.createRadialGradient(-5, -5, 1, 0, 0, 15); G2.addColorStop(0, 'rgba(255,250,220,.9)'); G2.addColorStop(.5, rgba(c2, .3)); G2.addColorStop(1, rgba(shade(c2, .8), .5)); g.fillStyle = G2; g.fill();
      fillEll(g, -4, -5, 5, 2.5, 'rgba(255,255,255,.45)', -.5); break; }
    case 'slipper': { g.fillStyle = c; g.beginPath(); g.ellipse(0, 0, 15, 11, .3, 0, TAU); g.fill(); g.fillStyle = shade(c, 1.12); g.beginPath(); g.ellipse(3, 2, 10, 6, .3, 0, TAU); g.fill(); g.strokeStyle = rgba(c2, .7); g.lineWidth = 1.2; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(-12, -6, 6 + i * 4, .1, 1.3); g.stroke(); } break; }
    case 'mussel': { g.save(); g.rotate(-.5); g.fillStyle = c; g.beginPath(); g.moveTo(-16, 0); g.quadraticCurveTo(-6, -11, 16, -6); g.quadraticCurveTo(18, 4, 4, 9); g.quadraticCurveTo(-10, 8, -16, 0); g.fill(); g.strokeStyle = rgba(c2, .5); g.lineWidth = .8; for (let i = 1; i < 5; i++) { g.beginPath(); g.ellipse(-14, 0, i * 7, i * 2.4, 0, -.7, .9); g.stroke(); } fillEll(g, 2, -4, 9, 2, rgba(c2, .45)); g.restore(); break; }
    case 'clam': { g.fillStyle = c; g.beginPath(); g.moveTo(-15, 4); g.quadraticCurveTo(-14, -12, 0, -13); g.quadraticCurveTo(14, -12, 15, 4); g.quadraticCurveTo(0, 12, -15, 4); g.fill(); g.strokeStyle = 'rgba(120,100,80,.35)'; g.lineWidth = .8; for (let i = 1; i < 6; i++) { g.beginPath(); g.ellipse(0, 2, 15 - i * 2.4, 10 - i * 2, 0, Math.PI * 1.05, Math.PI * 1.95); g.stroke(); }
      fillEll(g, 0, 5, 8, 3, rgba(c2, .7)); fillEll(g, 0, -12, 3, 1.6, shade(c, .8)); break; }
    case 'scallop': { // a fan with a scalloped edge, ribs from the hinge, little wings at the hinge
      g.fillStyle = c; g.beginPath(); g.moveTo(0, 9); const N = 12; for (let i = 0; i <= N; i++) { const a0 = Math.PI * (1.1 + i / N * .8), a1 = Math.PI * (1.1 + (i + .5) / N * .8), r = 16;
        if (i === 0) g.lineTo(Math.cos(a0) * r, 9 + Math.sin(a0) * r); if (i < N) g.quadraticCurveTo(Math.cos(a1) * (r + 2.2), 9 + Math.sin(a1) * (r + 2.2), Math.cos(a0 + Math.PI * .8 / N) * r, 9 + Math.sin(a0 + Math.PI * .8 / N) * r); }
      g.closePath(); g.fill(); const G2 = g.createRadialGradient(-3, -2, 1, 0, 6, 18); G2.addColorStop(0, 'rgba(255,245,230,.55)'); G2.addColorStop(1, 'rgba(255,245,230,0)'); g.fillStyle = G2; g.fill();
      g.strokeStyle = rgba(c2, .75); g.lineWidth = .9; for (let i = 0; i < N; i++) { const a = Math.PI * (1.1 + (i + .5) / N * .8); g.beginPath(); g.moveTo(Math.cos(a) * 3, 9 + Math.sin(a) * 3); g.lineTo(Math.cos(a) * 16.5, 9 + Math.sin(a) * 16.5); g.stroke(); }
      g.strokeStyle = 'rgba(255,255,255,.3)'; g.lineWidth = .6; for (let i = 1; i < 4; i++) { g.beginPath(); g.arc(0, 9, i * 4.2, Math.PI * 1.12, Math.PI * 1.88); g.stroke(); }
      g.fillStyle = shade(c, .82); g.beginPath(); g.moveTo(-8, 7); g.lineTo(8, 7); g.lineTo(5.5, 11.5); g.lineTo(-5.5, 11.5); g.closePath(); g.fill(); break; }
    case 'razor': { g.save(); g.rotate(-.35); g.fillStyle = c; rrect(g, -20, -3.6, 40, 7.2, 3.4); g.fill(); g.fillStyle = rgba(c2, .45); g.fillRect(-18, -2.6, 36, 2); g.strokeStyle = 'rgba(120,90,120,.35)'; g.lineWidth = .6; for (let i = -16; i < 18; i += 4) { g.beginPath(); g.moveTo(i, -3.4); g.quadraticCurveTo(i + 2, 0, i, 3.4); g.stroke(); } g.restore(); break; }
    case 'moon': { const G2 = g.createRadialGradient(-4, -5, 1, 0, 0, 15); G2.addColorStop(0, shade(c, 1.25)); G2.addColorStop(1, shade(c, .82)); g.fillStyle = G2; g.beginPath(); g.arc(0, 0, 14, 0, TAU); g.fill();
      g.strokeStyle = rgba(c2, .7); g.lineWidth = 1.2; g.beginPath(); for (let a = 0; a < TAU * 2.1; a += .1) { const r = 1.5 + a * .9; g.lineTo(1 + Math.cos(a) * r * .9, 1 + Math.sin(a) * r * .8); } g.stroke(); fillEll(g, 1, 1, 3, 2.6, '#6a7a9a'); fillEll(g, -5, -6, 4, 2, 'rgba(255,255,255,.4)', -.6); break; }
    case 'oyster': { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, r = (i % 2 ? 13 : 15) * (a > 3 && a < 5 ? 1.1 : .9); g.lineTo(Math.cos(a) * r * 1.1, Math.sin(a) * r * .75); } g.closePath(); g.fill();
      g.fillStyle = c2; g.beginPath(); g.ellipse(1, 1, 10, 6.5, .2, 0, TAU); g.fill(); fillEll(g, 2, 2, 4, 2.5, 'rgba(160,140,180,.35)'); fillEll(g, -2, -1, 5, 2, 'rgba(255,255,255,.6)', .2); break; }
    case 'whelk': { g.save(); g.rotate(-.6); g.fillStyle = c; g.beginPath(); g.moveTo(-20, 0); g.quadraticCurveTo(-8, -12, 8, -9); g.quadraticCurveTo(18, -6, 16, 2); g.quadraticCurveTo(6, 11, -6, 7); g.quadraticCurveTo(-14, 4, -20, 0); g.fill();
      g.fillStyle = c2; g.beginPath(); g.ellipse(2, 2, 9, 4.5, .1, 0, TAU); g.fill(); for (let i = 0; i < 6; i++) dot(g, -6 + i * 3.6, -9 + Math.abs(i - 3) * .8, 1.6, shade(c, 1.12)); g.strokeStyle = 'rgba(120,90,60,.35)'; g.lineWidth = .7; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(12 - i * 4, -2, 4 + i, -1.4, 1.2); g.stroke(); } g.restore(); break; }
    case 'egg_case': { g.strokeStyle = shade(c2, .8); g.lineWidth = 1.2; g.beginPath(); g.moveTo(-20, 8); g.bezierCurveTo(-10, -14, 10, 14, 20, -8); g.stroke(); for (let i = 0; i < 11; i++) { const u = i / 10, xx = -20 + u * 40, yy = 8 * (1 - u) - 8 * u + Math.sin(u * Math.PI * 2) * -6;
        fillEll(g, xx, yy, 3.6, 3, i % 2 ? c : shade(c, 1.08), .6); g.strokeStyle = rgba(c2, .7); g.lineWidth = .4; g.beginPath(); g.ellipse(xx, yy, 3.6, 3, .6, 0, TAU); g.stroke(); } break; }
    case 'purse': { g.fillStyle = c; rrect(g, -10, -7, 20, 14, 3); g.fill(); g.strokeStyle = c; g.lineWidth = 1.6; g.lineCap = 'round'; for (const [x0, y0, x1, y1] of [[-9, -6, -16, -13], [9, -6, 16, -13], [-9, 6, -15, 12], [9, 6, 15, 12]]) { g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(x1, y0, x1, y1); g.stroke(); }
      fillEll(g, -3, -3, 5, 2, rgba(c2, .7)); break; }
    case 'horseshoe': { g.fillStyle = c; g.beginPath(); g.arc(0, 0, 14, Math.PI, 0); g.quadraticCurveTo(14, 6, 8, 7); g.lineTo(-8, 7); g.quadraticCurveTo(-14, 6, -14, 0); g.fill(); g.fillStyle = shade(c, .85); g.beginPath(); g.moveTo(-8, 7); g.lineTo(8, 7); g.lineTo(4, 15); g.lineTo(-4, 15); g.closePath(); g.fill();
      g.strokeStyle = c2; g.lineWidth = 1.4; g.beginPath(); g.moveTo(0, 15); g.lineTo(0, 30); g.stroke(); fillEll(g, -6, -4, 1.4, 1, '#2a1a10'); fillEll(g, 6, -4, 1.4, 1, '#2a1a10'); fillEll(g, -3, -8, 6, 2.5, 'rgba(255,240,200,.25)'); break; }
    case 'dollar': { fillEll(g, 0, 0, 15, 14, c); g.fillStyle = rgba(c2, .8); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU - Math.PI / 2; g.save(); g.translate(Math.cos(a) * 5, Math.sin(a) * 5); g.rotate(a + Math.PI / 2); g.beginPath(); g.ellipse(0, 0, 1.4, 4, 0, 0, TAU); g.fill(); g.restore(); } dot(g, 0, 0, 1.2, shade(c2, .8)); fillEll(g, -5, -6, 5, 2.4, 'rgba(255,255,255,.5)', -.4); break; }
    case 'pottery': { g.fillStyle = c; g.beginPath(); g.moveTo(-12, -6); g.lineTo(6, -11); g.quadraticCurveTo(14, -2, 11, 8); g.lineTo(-4, 10); g.quadraticCurveTo(-14, 4, -12, -6); g.fill(); g.strokeStyle = c2; g.lineWidth = 1; g.beginPath(); g.moveTo(-8, 4); g.quadraticCurveTo(-2, -6, 6, -2); g.stroke();
      for (const [px, py] of [[-6, -4], [2, 5], [7, -5]]) { fillEll(g, px, py, 2, 1, c2, .4); } g.strokeStyle = rgba(c2, .5); g.lineWidth = .6; g.beginPath(); g.moveTo(-11, -4); g.lineTo(5, -9); g.stroke(); fillEll(g, -4, -5, 5, 1.5, 'rgba(255,255,255,.5)', -.3); break; }
    default: { // sea glass: a soft, frosted, rounded pebble of colour, each its own shape
      let h0 = 0; for (const ch of c) h0 = (h0 * 31 + ch.charCodeAt(0)) >>> 0; const pts = [], N = 7;
      for (let i = 0; i < N; i++) { const a = i / N * TAU + (hash(h0, i, 1) - .5) * .5, r = 9 + hash(h0, i, 2) * 6; pts.push([Math.cos(a) * r * 1.2, Math.sin(a) * r * .8]); }
      g.fillStyle = c; g.globalAlpha = .92; g.beginPath(); for (let i = 0; i < N; i++) { const p = pts[i], q = pts[(i + 1) % N], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; if (!i) { const z = pts[N - 1]; g.moveTo((z[0] + p[0]) / 2, (z[1] + p[1]) / 2); } g.quadraticCurveTo(p[0], p[1], m[0], m[1]); } g.closePath(); g.fill(); g.globalAlpha = 1;
      const G2 = g.createRadialGradient(-4, -4, 1, 0, 0, 15); G2.addColorStop(0, rgba(c2, .85)); G2.addColorStop(.6, rgba(c2, .2)); G2.addColorStop(1, rgba('#ffffff', .15)); g.fillStyle = G2; g.fill();
      g.save(); g.clip(); for (let i = 0; i < 40; i++) dot(g, (hash(i * 7 + 1, h0 % 997, 3) - .5) * 26, (hash(h0 % 991, i * 13 + 5, 4) - .5) * 18, .5, 'rgba(255,255,255,.28)'); g.restore(); break; }
  }
  g.restore();
}
// a glint on the sand, live (cheap: a few arcs): the shell's colour and a twinkle that comes and goes
export function drawGlint(g, x, y, look, t, k = 1) {
  const tw = Math.max(0, Math.sin(t / 420 + x * .37) * .8 + Math.sin(t / 170 + y) * .3);
  fillEll(g, x, y + .4, 1.6, .55, 'rgba(70,50,30,.18)'); fillEll(g, x, y, 1.3, .8, look.c); fillEll(g, x - .35, y - .25, .5, .3, 'rgba(255,255,255,.7)');
  if (tw > .3) { const a = (tw - .3) * 1.4 * k, r = 1.2 + tw * 2.4; g.strokeStyle = `rgba(255,255,240,${Math.min(.95, a)})`; g.lineWidth = .35; g.beginPath(); g.moveTo(x - r, y - 1.2); g.lineTo(x + r, y - 1.2); g.moveTo(x, y - 1.2 - r); g.lineTo(x, y - 1.2 + r); g.stroke(); dot(g, x, y - 1.2, .45, `rgba(255,255,255,${Math.min(1, a)})`); }
}

// ---- fish: about 120 px long, nose to the right ----
export function drawFish(g, look, x, y, len = 120) {
  const c = look.c, c2 = look.c2 || '#f0ece4', k = len / 120; g.save(); g.translate(x, y); g.scale(k, k);
  fillEll(g, 4, 30, 54, 6, 'rgba(60,50,40,.12)');
  if (look.claw) { // a blue crab
    g.fillStyle = c; g.beginPath(); g.moveTo(-44, 0); g.quadraticCurveTo(0, -30, 44, 0); g.quadraticCurveTo(0, 16, -44, 0); g.fill(); fillEll(g, -10, -8, 22, 5, rgba('#ffffff', .2));
    g.strokeStyle = shade(c, .85); g.lineWidth = 3; g.lineCap = 'round'; for (let i = 0; i < 4; i++) for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(sd * (12 + i * 7), 4); g.quadraticCurveTo(sd * (24 + i * 8), 16 + i * 2, sd * (30 + i * 7), 20 + i * 3); g.stroke(); }
    for (const sd of [-1, 1]) { g.strokeStyle = look.claw; g.lineWidth = 4; g.beginPath(); g.moveTo(sd * 20, -6); g.quadraticCurveTo(sd * 38, -26, sd * 48, -22); g.stroke(); fillEll(g, sd * 52, -24, 9, 5, look.claw, sd * .3); fillEll(g, sd * 57, -26, 3, 2, '#e8603a'); }
    dot(g, -5, -10, 2, '#1a1a1a'); dot(g, 5, -10, 2, '#1a1a1a'); g.restore(); return; }
  const flat = look.shape === 'flat', deep = look.shape === 'deep', slim = look.shape === 'slim', robin = look.shape === 'robin';
  const bh = flat ? 30 : deep ? 26 : slim ? 13 : 17, bl = flat ? 50 : 54;
  // tail and fins
  g.fillStyle = shade(c, .85); g.beginPath(); g.moveTo(-bl + 6, 0); g.lineTo(-bl - 14, -bh * .7); g.quadraticCurveTo(-bl - 6, 0, -bl - 14, bh * .7); g.closePath(); g.fill();
  g.fillStyle = rgba(look.fin || shade(c, .8), .85); g.beginPath(); g.moveTo(-20, -bh * .8); g.quadraticCurveTo(0, -bh * 1.5, 22, -bh * .85); g.lineTo(0, -bh * .7); g.closePath(); g.fill();
  if (robin) { g.fillStyle = rgba(look.wing, .8); g.beginPath(); g.moveTo(10, 4); g.quadraticCurveTo(-10, 40, -30, 26); g.quadraticCurveTo(-10, 18, 10, 4); g.fill(); g.strokeStyle = rgba('#2a4a6a', .4); g.lineWidth = .8; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(10, 4); g.lineTo(-30 + i * 6, 26 + i); g.stroke(); } }
  // the body: dark back, pale belly
  const G2 = g.createLinearGradient(0, -bh, 0, bh); G2.addColorStop(0, shade(c, .82)); G2.addColorStop(.45, c); G2.addColorStop(.62, mix(c, c2, .6)); G2.addColorStop(1, c2);
  g.fillStyle = G2; g.beginPath(); g.moveTo(bl, 0); g.bezierCurveTo(bl - 8, -bh * 1.1, -bl * .5, -bh * 1.05, -bl + 4, 0); g.bezierCurveTo(-bl * .5, bh * 1.05, bl - 8, bh * 1.1, bl, 0); g.fill(); g.save(); g.clip(); // markings stay on the fish
  if (look.stripes) { g.strokeStyle = rgba(look.stripes, .75); g.lineWidth = 1.6; for (let i = 0; i < 6; i++) { const yy = -bh * .55 + i * bh * .2; g.beginPath(); g.moveTo(bl * .62, yy * .8); g.quadraticCurveTo(0, yy * 1.05, -bl + 10, yy * .55); g.stroke(); } }
  if (look.bars) { g.strokeStyle = rgba(look.bars, .7); g.lineWidth = 1.4; for (let i = 0; i < 9; i++) { const xx = -bl + 14 + i * 9; g.beginPath(); g.moveTo(xx, -bh * .85); g.quadraticCurveTo(xx + 4, -bh * .4, xx, -bh * .05); g.stroke(); } }
  if (look.spots) for (let i = 0; i < 18; i++) dot(g, -bl + 12 + hash(i, 3) * (bl * 1.6), (hash(i, 4) - .7) * bh * 1.2, 1.4 + hash(i, 5) * 1.2, rgba(look.spots, .55));
  if (look.mottle) for (let i = 0; i < 14; i++) fillEll(g, -bl + 12 + hash(i, 6) * bl * 1.6, (hash(i, 7) - .5) * bh * 1.2, 4, 2.5, rgba(shade(c, 1.3), .35), hash(i, 8) * 3);
  if (look.blush) { const B = g.createRadialGradient(6, 4, 2, 6, 4, 26); B.addColorStop(0, rgba(look.blush, .4)); B.addColorStop(1, rgba(look.blush, 0)); g.fillStyle = B; g.fillRect(-bl, -bh, bl * 2, bh * 2); }
  fillEll(g, 0, -bh * .45, bl * .7, bh * .16, 'rgba(255,255,255,.28)'); g.restore();
  // gill, eye, mouth
  g.strokeStyle = rgba(shade(c, .6), .6); g.lineWidth = 1; g.beginPath(); g.arc(bl - 20, 0, bh * .55, -1.2, 1.2); g.stroke();
  dot(g, bl - 11, -bh * .28, 3.2, '#f6f0e0'); dot(g, bl - 10.6, -bh * .28, 2, '#1a1a1a'); dot(g, bl - 11.4, -bh * .36, .7, '#ffffff');
  g.strokeStyle = shade(c, .55); g.lineWidth = 1; g.beginPath(); g.moveTo(bl - 1, 2); g.lineTo(bl - 7, 3); g.stroke();
  if (look.barbel) { g.beginPath(); g.moveTo(bl - 6, 5); g.lineTo(bl - 8, 11); g.stroke(); }
  g.fillStyle = rgba(look.fin || shade(c, .85), .7); g.beginPath(); g.moveTo(10, bh * .5); g.quadraticCurveTo(0, bh * 1.2, -8, bh * .8); g.closePath(); g.fill();
  g.restore();
}

// ---- for a table at home: a vase of flowers, a dish of shells, a rosette (sprites ~14 units wide) ----
export function vaseSprite(look, age) {
  return sprite(18, 26, g => { g.translate(9, 24);
    const wilt = age >= 3, C = look.c || ['#f2a8c8'], lf = look.leaf || '#5a9a44';
    shadow(g, 0, 0, 5, 1.2, .25);
    // stems and blooms above the glass
    const n = look.t === 'tall' ? 3 : look.big ? 4 : 7, R = rnd(n * 7 + C.length);
    for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (i - (n - 1) / 2) * (wilt ? .38 : .26), L = (look.t === 'tall' ? 15 : 11) + R() * 3, x1 = Math.cos(a) * L * .55, y1 = -8 + Math.sin(a) * L * (wilt ? .7 : 1);
      stem(g, 0, -6, x1, y1, wilt ? '#8a8a4a' : shade(lf, .85), .35, wilt ? 2 : 0); leaf(g, x1 * .5, -8 + (y1 + 8) * .5, 2, a + (i % 2 ? .8 : -.8), .7, wilt ? '#9a9a5a' : lf);
      const c = C[i % C.length], hx = x1 + (wilt ? 1.4 : 0), hy = y1 + (wilt ? 2 : 0);
      if (look.t === 'tall') { for (let j = 0; j < 10; j++) { const b = j / 10 * TAU; fillEll(g, hx + Math.cos(b) * 2, hy + Math.sin(b) * 1.8, 1.1, .45, wilt ? '#b8902a' : c, b); } dot(g, hx, hy, 1.2, look.eye || '#5a3a1a'); }
      else if (look.t === 'spike') { for (let j = 0; j < 4; j++) dot(g, hx - Math.cos(a) * j * .7, hy - Math.sin(a) * j * .7, .5, wilt ? '#8a7a9a' : c); }
      else if (look.t === 'bulb') { g.fillStyle = wilt ? shade(c, .75) : c; g.beginPath(); g.moveTo(hx - 1.2, hy - 1.5); g.quadraticCurveTo(hx - 1.3, hy + 1, hx, hy + 1.1); g.quadraticCurveTo(hx + 1.3, hy + 1, hx + 1.2, hy - 1.5); g.lineTo(hx, hy - .6); g.closePath(); g.fill(); }
      else bloom(g, hx, hy, look.big ? 2.1 : 1.35, wilt ? mix(c, '#a08060', .4) : c, look, i); }
    if (wilt) for (let i = 0; i < 3; i++) fillEll(g, -4 + i * 4, -.4, .8, .35, mix(C[i % C.length], '#c0a080', .3), i);
    // the glass: a clear bulb, water and stems inside
    g.fillStyle = 'rgba(220,236,244,.55)'; g.beginPath(); g.moveTo(-2.2, -8.4); g.quadraticCurveTo(-4.6, -4, -3.2, -.5); g.lineTo(3.2, -.5); g.quadraticCurveTo(4.6, -4, 2.2, -8.4); g.closePath(); g.fill();
    g.fillStyle = 'rgba(160,200,210,.35)'; g.fillRect(-3.3, -4.4, 6.6, 3.8); g.strokeStyle = 'rgba(80,110,90,.5)'; g.lineWidth = .25; for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(i * 1.2, -.8); g.lineTo(i * .6, -8); g.stroke(); }
    g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = .35; g.beginPath(); g.moveTo(-2.6, -6.6); g.quadraticCurveTo(-3.6, -4, -2.6, -1.6); g.stroke(); fillEll(g, 0, -8.4, 2.3, .5, 'rgba(240,248,252,.7)'); }, -9, -24);
}
export function dishSprite(looks) {
  return sprite(18, 12, g => { g.translate(9, 10); shadow(g, 0, 0, 6.5, 1.6, .22);
    fillEll(g, 0, -1.4, 6.4, 2.4, '#e8eef0'); fillEll(g, 0, -1.9, 5.6, 1.9, '#f8fbfc'); g.strokeStyle = 'rgba(90,120,160,.55)'; g.lineWidth = .3; g.beginPath(); g.ellipse(0, -1.4, 6.2, 2.3, 0, 0, TAU); g.stroke();
    const n = Math.min(9, looks.length); for (let i = 0; i < n; i++) { const L = looks[i], x = -3.8 + (i % 4) * 2.5 + (i > 3 ? 1.2 : 0), y = -2.2 - Math.floor(i / 4) * .9;
      g.save(); g.translate(x, y); g.scale(.11, .11); drawFind(g, L, 0, 0, 1); g.restore(); } }, -9, -10);
}
export function rosetteSprite(colour, label) {
  return sprite(14, 16, g => { g.translate(7, 13); shadow(g, 0, 0, 4, 1, .2);
    g.fillStyle = shade(colour, .85); g.beginPath(); g.moveTo(-2, -5); g.lineTo(-3.2, 0); g.lineTo(-2, -1); g.lineTo(-1, .2); g.lineTo(0, -5); g.fill(); g.beginPath(); g.moveTo(2, -5); g.lineTo(3.2, 0); g.lineTo(2, -1); g.lineTo(1, .2); g.lineTo(0, -5); g.fill();
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; fillEll(g, Math.cos(a) * 3, -7 + Math.sin(a) * 2.2, 1.4, .7, i % 2 ? colour : shade(colour, 1.15), a); }
    dot(g, 0, -7, 1.8, '#f2d890'); dot(g, 0, -7, 1.3, '#d8b04a'); g.fillStyle = '#7a5a20'; g.font = '600 1.3px Georgia'; g.textAlign = 'center'; g.fillText(label || '1', 0, -6.6); }, -7, -13);
}
// a rosette for a card (about 60 px)
export function drawRosette(g, x, y, colour, text, s = 1) {
  g.save(); g.translate(x, y); g.scale(s, s);
  g.fillStyle = shade(colour, .85); for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(sd * 4, 6); g.lineTo(sd * 13, 40); g.lineTo(sd * 7, 34); g.lineTo(sd * 3, 42); g.lineTo(0, 6); g.fill(); }
  fillEll(g, .6, 1.4, 19, 18.5, 'rgba(110,80,50,.22)'); // a shadow under the petals, so a white one reads on cream
  for (let ring = 0; ring < 2; ring++) for (let i = 0; i < 22; i++) { const a = i / 22 * TAU, r = ring ? 12 : 18; fillEll(g, Math.cos(a) * r * .8, Math.sin(a) * r * .8, ring ? 4 : 6, ring ? 2.2 : 3, ring ? shade(colour, 1.18) : (i % 2 ? colour : shade(colour, .9)), a); }
  dot(g, 0, 0, 9, '#f6e4a8'); dot(g, 0, 0, 7.5, '#d8b04a'); g.fillStyle = '#5a3a10'; g.font = 'italic 600 10px Georgia'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text || '', 0, .8);
  g.restore();
}

// ---- the bait bucket and rod rest at a fishing spot ----
export function tackleSprite() {
  return sprite(20, 18, g => { g.translate(10, 15); shadow(g, 0, 0, 7, 1.6, .2);
    g.fillStyle = '#4a7aa0'; g.beginPath(); g.moveTo(-6.5, -6); g.lineTo(-5.6, 0); g.lineTo(-1.6, 0); g.lineTo(-.8, -6); g.closePath(); g.fill(); fillEll(g, -3.7, -6, 2.9, .9, '#6a9ac0'); fillEll(g, -3.7, -6, 2.3, .6, '#2a4a5a');
    g.strokeStyle = '#c8c8c0'; g.lineWidth = .3; g.beginPath(); g.arc(-3.7, -6, 2.8, Math.PI, 0); g.stroke();
    g.fillStyle = '#8a6a48'; g.fillRect(3, -8, .9, 8); g.fillRect(6, -8, .9, 8); g.fillRect(2.6, -8.4, 4.6, .8); // a rod rest
    g.strokeStyle = '#3a2a1a'; g.lineWidth = .45; g.beginPath(); g.moveTo(4, -2); g.lineTo(9, -13); g.stroke(); fillEll(g, 4.4, -2.6, .9, .6, '#5a5a60'); }, -10, -15);
}

// ---- the fair: a striped stall with a sign and its goods ----
const STALL = { pie: ['#c8283a', '#fbf6ec'], lemonade: ['#f2c840', '#fbf6ec'], flowers: ['#3a8a5a', '#fbf6ec'], jam: ['#7a3a6a', '#fbf6ec'], games: ['#2a4ab0', '#fbf6ec'], ice: ['#e88aa8', '#fbf6ec'] };
export function stallSprite(kind, label) {
  const [a, b] = STALL[kind] || STALL.pie, W = 30;
  return sprite(40, 52, g => { g.translate(20, 48); shadow(g, 0, 0, 18, 3, .22);
    g.fillStyle = '#e8e0d0'; for (const x of [-W / 2, W / 2 - 1.2]) g.fillRect(x, -32, 1.2, 32); // posts
    g.fillStyle = '#fbf8f2'; g.fillRect(-W / 2 - 1, -12, W + 2, 12); g.fillStyle = rgba(a, .18); for (let x = -W / 2; x < W / 2; x += 4) g.fillRect(x, -12, 2, 12); // the cloth on the trestle
    g.fillStyle = '#b8946a'; g.fillRect(-W / 2 - 1.5, -13.2, W + 3, 1.6);
    // the goods on the counter
    const R = rnd(kind.length * 13);
    for (let i = 0; i < 5; i++) { const x = -W / 2 + 4 + i * 5.6, y = -13.6;
      if (kind === 'pie') { fillEll(g, x, y - .6, 2.4, 1.1, '#d8a058'); fillEll(g, x, y - .9, 1.8, .7, ['#3a3a7a', '#a8202e', '#f0a060', '#e8c878', '#7a2a5a'][i]); g.strokeStyle = '#c88a40'; g.lineWidth = .25; g.beginPath(); g.moveTo(x - 1.5, y - .9); g.lineTo(x + 1.5, y - .9); g.stroke(); }
      else if (kind === 'lemonade') { if (i === 2) { g.fillStyle = 'rgba(230,240,245,.8)'; g.fillRect(x - 1.6, y - 5, 3.2, 5); g.fillStyle = '#f8f0a8'; g.fillRect(x - 1.4, y - 3.8, 2.8, 3.6); } else { g.fillStyle = 'rgba(230,240,245,.75)'; g.fillRect(x - .8, y - 2.6, 1.6, 2.6); g.fillStyle = '#f2e070'; g.fillRect(x - .7, y - 1.9, 1.4, 1.8); dot(g, x + .8, y - 2.5, .5, '#f2d040'); } }
      else if (kind === 'flowers') { g.fillStyle = '#8a9aa8'; g.fillRect(x - 1.5, y - 2.4, 3, 2.4); for (let j = 0; j < 5; j++) dot(g, x - 1.4 + R() * 2.8, y - 3 - R() * 2.4, .75, ['#f2a8c8', '#f2d040', '#fbf4f0', '#c8a8e8', '#e8405a'][(i + j) % 5]); }
      else if (kind === 'jam') { for (let j = 0; j < 2; j++) { const xx = x - 1 + j * 2; g.fillStyle = ['#a8202e', '#e8a040', '#7a2a5a', '#d8b04a'][(i + j) % 4]; g.fillRect(xx - .8, y - 2.2, 1.6, 2.2); g.fillStyle = '#f2ece0'; g.fillRect(xx - .9, y - 2.8, 1.8, .7); } }
      else if (kind === 'games') { g.fillStyle = ['#3a8a5a', '#a8642a', '#3a8a5a', '#d8e0e8', '#3a8a5a'][i]; g.fillRect(x - .6, y - 3.4, 1.2, 3.4); g.fillRect(x - .3, y - 4.4, .6, 1.2); if (i % 2) { g.strokeStyle = '#c8283a'; g.lineWidth = .35; g.beginPath(); g.ellipse(x, y - 1.2, 1.4, .5, 0, 0, TAU); g.stroke(); } }
      else { fillEll(g, x, y - 1.2, 1.8, 1.2, ['#fbf4e4', '#f2b8c8', '#a8642a', '#c8e8a0', '#fbf4e4'][i]); fillEll(g, x - .4, y - 1.7, .6, .35, 'rgba(255,255,255,.5)'); } }
    // the canopy: stripes and a scalloped valance
    g.fillStyle = shade(a, .85); g.beginPath(); g.moveTo(-W / 2 - 3, -32); g.lineTo(0, -39); g.lineTo(W / 2 + 3, -32); g.closePath(); g.fill();
    for (let i = 0; i < 10; i++) { g.fillStyle = i % 2 ? b : a; g.beginPath(); const x0 = -W / 2 - 3 + i * (W + 6) / 10, x1 = x0 + (W + 6) / 10; g.moveTo(x0, -32); g.lineTo(x1, -32); g.lineTo(x1 * .2, -38.6); g.lineTo(x0 * .2, -38.6); g.closePath(); g.fill(); }
    for (let i = 0; i < 10; i++) { const x0 = -W / 2 - 3 + i * (W + 6) / 10, w = (W + 6) / 10; g.fillStyle = i % 2 ? b : a; g.fillRect(x0, -32, w, 2.6); g.beginPath(); g.arc(x0 + w / 2, -29.4, w / 2, 0, Math.PI); g.fill(); }
    // the sign
    g.fillStyle = '#fbf6ea'; rrect(g, -11, -46, 22, 6, 1.4); g.fill(); g.strokeStyle = rgba(a, .6); g.lineWidth = .35; g.stroke();
    g.fillStyle = shade(a, .7); g.font = 'italic 600 3.4px Georgia, serif'; g.textAlign = 'center'; g.fillText(label || '', 0, -41.8);
    g.fillStyle = '#c8b090'; g.fillRect(-.4, -40, .8, 1.4); }, -20, -48);
}

// ---- sandcastles: pieces in three-quarter view; used by the builder (big) and on the beach (small) ----
export const SAND_PIECES = ['tower', 'keep', 'wall', 'moat', 'shell', 'flag', 'seaweed', 'bridge', 'glass'];
export function drawSandPiece(g, p, s, looks) { // p: { k, x, y, c? } in sand units (the plot is 100 x 60); s: px per unit
  const x = p.x * s, y = p.y * s, sand = '#e2c48e', lit = '#f2dcaa', dk = '#b8955e';
  switch (p.k) {
    case 'moat': { fillEll(g, x, y, 9 * s, 3.8 * s, '#c8a878'); fillEll(g, x, y + .3 * s, 8 * s, 3 * s, '#7ab0c0'); fillEll(g, x - 2 * s, y - .6 * s, 3 * s, .8 * s, 'rgba(255,255,255,.45)'); break; }
    case 'tower': { const r = 4.2 * s, h = 9 * s; fillEll(g, x + s, y + .6 * s, r * 1.15, r * .45, 'rgba(120,90,50,.25)'); g.fillStyle = sand; g.fillRect(x - r, y - h, r * 2, h); fillEll(g, x, y, r, r * .4, sand);
      g.fillStyle = dk; g.fillRect(x + r * .45, y - h, r * .55, h); g.fillStyle = 'rgba(120,90,50,.25)'; for (let i = 1; i < 4; i++) g.fillRect(x - r, y - h * i / 4, r * 2, .5 * s);
      fillEll(g, x, y - h, r, r * .4, lit); for (let i = 0; i < 5; i++) { const a = Math.PI + i / 4 * Math.PI; g.fillStyle = i % 2 ? sand : lit; g.fillRect(x + Math.cos(a) * r * .85 - .8 * s, y - h + Math.sin(a) * r * .35 - 1.6 * s, 1.6 * s, 1.6 * s); }
      g.fillStyle = '#5a4428'; g.fillRect(x - .8 * s, y - h * .55, 1.6 * s, 2.2 * s); break; }
    case 'keep': { const w = 7 * s, h = 13 * s; fillEll(g, x + s, y + .8 * s, w * 1.1, 2 * s, 'rgba(120,90,50,.25)'); g.fillStyle = sand; g.fillRect(x - w, y - h, w * 2, h); g.fillStyle = dk; g.fillRect(x + w * .55, y - h, w * .45, h); g.fillStyle = lit; g.fillRect(x - w, y - h - 1.6 * s, w * 2, 1.8 * s);
      for (let i = 0; i < 5; i++) { g.fillStyle = i % 2 ? sand : lit; g.fillRect(x - w + i * w * .45, y - h - 3.4 * s, w * .3, 1.8 * s); } g.fillStyle = '#5a4428'; g.beginPath(); g.arc(x, y - 2.6 * s, 2 * s, Math.PI, 0); g.fill(); g.fillRect(x - 2 * s, y - 2.6 * s, 4 * s, 2.6 * s);
      for (const dx of [-4, 4]) g.fillRect(x + dx * s - .5 * s, y - h * .7, s, 1.6 * s); break; }
    case 'wall': { const w = 8 * s, h = 4.5 * s; g.fillStyle = sand; g.fillRect(x - w, y - h, w * 2, h); g.fillStyle = dk; g.fillRect(x - w, y - h * .35, w * 2, h * .35); g.fillStyle = lit; g.fillRect(x - w, y - h - .8 * s, w * 2, .9 * s);
      for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? sand : lit; g.fillRect(x - w + i * w / 3, y - h - 2 * s, w / 5, 1.3 * s); } break; }
    case 'bridge': { g.fillStyle = '#9a7a58'; g.fillRect(x - 6 * s, y - 1.4 * s, 12 * s, 2.4 * s); g.strokeStyle = 'rgba(60,40,20,.5)'; g.lineWidth = .3 * s; for (let i = -5; i < 6; i += 2) { g.beginPath(); g.moveTo(x + i * s, y - 1.4 * s); g.lineTo(x + i * s, y + s); g.stroke(); } break; }
    case 'flag': { g.fillStyle = '#e8e0d0'; g.fillRect(x - .3 * s, y - 12 * s, .6 * s, 12 * s); g.fillStyle = p.c || '#c8283a'; g.beginPath(); g.moveTo(x, y - 12 * s); g.lineTo(x + 5 * s, y - 10.6 * s); g.lineTo(x, y - 9 * s); g.closePath(); g.fill(); break; }
    case 'seaweed': { g.strokeStyle = '#4a6a3a'; g.lineWidth = .9 * s; g.lineCap = 'round'; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(x - 3 * s + i * 2 * s, y); g.quadraticCurveTo(x - 4 * s + i * 2.6 * s, y - 2 * s, x - 2 * s + i * 2 * s, y - 3.4 * s); g.stroke(); } break; }
    case 'shell': case 'glass': { const L = (looks && looks[p.c]) || { t: p.k === 'glass' ? 'glass' : 'scallop', c: p.k === 'glass' ? '#9ad0c8' : '#f2c0a0' }; g.save(); g.translate(x, y - s); g.scale(s * .13, s * .13); drawFind(g, L, 0, 0, 1); g.restore(); break; }
  }
}
export function drawSandPlot(g, W, H, t = 0) { // the patch of wet sand in the builder
  const G2 = g.createLinearGradient(0, 0, 0, H); G2.addColorStop(0, '#d8b880'); G2.addColorStop(.25, '#e8cc98'); G2.addColorStop(1, '#f2dcae'); g.fillStyle = G2; g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(90,150,170,.55)'; g.beginPath(); g.moveTo(0, 0); for (let x = 0; x <= W; x += 12) g.lineTo(x, H * .09 + Math.sin(x * .03 + t / 900) * 5); g.lineTo(W, 0); g.closePath(); g.fill();
  g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 2; g.beginPath(); for (let x = 0; x <= W; x += 12) g.lineTo(x, H * .09 + Math.sin(x * .03 + t / 900) * 5); g.stroke();
  for (let i = 0; i < 160; i++) dot(g, hash(i, 9) * W, H * .12 + hash(i, 10) * H * .88, .8 + hash(i, 11), hash(i, 12) > .5 ? 'rgba(160,120,70,.25)' : 'rgba(255,250,235,.45)');
}
export function castleSprite(pieces, looks, flag) { // a finished castle on the beach (plot 100 x 60 sand units at .3 world units each)
  const s = .32; return sprite(36, 26, g => { g.translate(2, 4); fillEll(g, 16, 16, 17, 6, 'rgba(232,206,150,.55)');
    [...pieces].sort((a, b) => a.y - b.y).forEach(p => drawSandPiece(g, p, s, looks)); if (flag) drawSandPiece(g, { k: 'flag', x: 3, y: 56, c: flag }, s * .7, looks); }, -18, -24);
}
