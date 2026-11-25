// NIGHTS: what the big summer nights put on the ground and in the air (engine/sim/nights.js draws these through the
// `draw` and `overlay` hooks): hats on heads, picnic blankets, lantern strings, the champagne tower, the auctioneer's lectern
// and the lot on its easel, paddles going up, the photographer's tripod and flash, polo ponies at the gallop with their
// riders, the ball, the goal posts, divots, the milliner's table and the bar under the tent, the regatta committee's table.
// World units (1 tile = 16); everything is drawn at (x, y) = where it stands on the ground. World-agnostic.
const P2 = 6.283;
const ell = (g, x, y, rx, ry, c, r = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, Math.max(.01, rx), Math.max(.01, ry), r, 0, P2); g.fill(); };
const line = (g, x0, y0, x1, y1, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
const shade = (c, k) => { const n = parseInt(String(c).slice(1), 16); if (isNaN(n)) return c; const f = v => Math.round(Math.max(0, Math.min(255, k >= 1 ? v + (255 - v) * (k - 1) : v * k))); return `rgb(${f(n >> 16 & 255)},${f(n >> 8 & 255)},${f(n & 255)})`; };

// ---- a hat, on the top of a head at (x, y) (y: the crown), facing 'down' | 'up' | 'left' | 'right' ----
export function drawHat(g, x, y, kind, c, face = 'down') {
  g.save(); g.translate(x, y); if (face === 'left') g.scale(-1, 1);
  const side = face === 'left' || face === 'right', band = kind === 'boater' ? '#1f2a4a' : kind === 'panama' ? '#1d1a1c' : shade(c, .72);
  if (kind === 'fascinator') { // a little disc tilted over one eye, a feather and a curl of net
    ell(g, 2.2, 1.2, 2.6, 1.2, shade(c, .85), -.3); ell(g, 2.2, .8, 2.4, 1, c, -.3);
    g.strokeStyle = shade(c, .7); g.lineWidth = .5; g.beginPath(); g.moveTo(2.4, .6); g.quadraticCurveTo(5.5, -3.5, 3, -6); g.stroke();
    g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.moveTo(2.4, .4); g.quadraticCurveTo(6, -3, 3.2, -6.2); g.quadraticCurveTo(4.4, -2.6, 2.4, .4); g.fill();
    g.restore(); return; }
  const brim = kind === 'wide' ? 7.6 : kind === 'cloche' ? 4.2 : 5.6, crownW = kind === 'cloche' ? 3.6 : 3.3, crownH = kind === 'cloche' ? 3.2 : kind === 'boater' ? 2.2 : 2.8;
  ell(g, .4, 1.9, brim + .2, side ? 1.2 : 2.1, 'rgba(40,24,30,.18)'); // the brim's shade on the hair
  ell(g, 0, 1.4, brim, side ? 1.05 : 2, c); ell(g, 0, 1.1, brim - .6, side ? .8 : 1.5, shade(c, 1.07));
  if (kind === 'wide' || kind === 'boater' || kind === 'panama') { g.strokeStyle = shade(c, .82); g.lineWidth = .18; for (let k = 1; k < 4; k++) { g.beginPath(); g.ellipse(0, 1.2, brim - k * 1.3, (side ? .9 : 1.8) - k * .25, 0, 0, P2); g.stroke(); } } // the straw
  g.fillStyle = shade(c, .96); g.beginPath(); g.moveTo(-crownW, 1.1); g.lineTo(-crownW + .2, 1.1 - crownH); g.quadraticCurveTo(0, 1.1 - crownH - (kind === 'boater' ? .2 : 1.2), crownW - .2, 1.1 - crownH); g.lineTo(crownW, 1.1); g.closePath(); g.fill();
  ell(g, -crownW * .35, 1.1 - crownH * .55, crownW * .35, crownH * .4, 'rgba(255,255,255,.25)');
  g.fillStyle = band; g.fillRect(-crownW, .1, crownW * 2, kind === 'boater' ? .9 : .7);
  if (kind === 'wide') { ell(g, crownW - .3, .4, .9, .7, '#f4e8ea'); ell(g, crownW + .6, .7, .7, .55, '#e8b8c0'); } // a silk rose on the band
  g.restore();
}

// ---- a picnic blanket on the sand: gingham or stripes, a basket, a bottle, maybe a little flag ----
export function drawBlanket(g, x, y, c1, c2, seed = 1, o = {}) {
  g.save(); const w = 30, h = 20, x0 = x - w / 2, y0 = y - h + 6, r = ((seed * 9301 + 49297) % 233280) / 233280;
  g.translate(x, y - 4); g.rotate((r - .5) * .12); g.translate(-x, -(y - 4));
  g.fillStyle = 'rgba(70,50,30,.16)'; g.fillRect(x0 + 1.5, y0 + 2, w, h);
  g.fillStyle = c1; g.fillRect(x0, y0, w, h);
  g.fillStyle = c2; g.globalAlpha = .42; if (seed % 2) { for (let i = 0; i < w; i += 5) g.fillRect(x0 + i, y0, 2.4, h); for (let j = 0; j < h; j += 5) g.fillRect(x0, y0 + j, w, 2.4); } else for (let i = 0; i < w; i += 6) g.fillRect(x0 + i, y0, 3, h);
  g.globalAlpha = 1; g.strokeStyle = shade(c2, .8); g.lineWidth = .3; g.strokeRect(x0 + .5, y0 + .5, w - 1, h - 1);
  if (o.basket !== false) { g.fillStyle = '#b8874f'; g.fillRect(x0 + w - 8, y0 + 1, 7, 5); g.strokeStyle = '#8a6238'; g.lineWidth = .7; g.beginPath(); g.arc(x0 + w - 4.5, y0 + 1, 3, Math.PI, 0); g.stroke(); g.fillStyle = 'rgba(255,255,255,.6)'; g.fillRect(x0 + w - 7.4, y0 + 1, 6, 1.2); }
  if (o.bottle) { g.fillStyle = '#2f5a3a'; g.fillRect(x0 + 4, y0 + h - 8, 2, 5); g.fillRect(x0 + 4.5, y0 + h - 10, 1, 2); g.fillStyle = '#d8b04a'; g.fillRect(x0 + 4.4, y0 + h - 10.4, 1.2, .8); }
  if (o.flag) { line(g, x0 + 2, y0 + 4, x0 + 2, y0 - 8, .5, '#8a7a6a'); for (let k = 0; k < 5; k++) { g.fillStyle = k % 2 ? '#f4f0e6' : '#c8283a'; g.fillRect(x0 + 2.2, y0 - 8 + k * .9, 5, .9); } g.fillStyle = '#2a4ab0'; g.fillRect(x0 + 2.2, y0 - 8, 2.2, 2.2); }
  g.restore();
}

// ---- a string of paper lanterns from a to b, sagging; lit at night (the glow is drawn in the overlay) ----
export function lanternPoints(ax, ay, bx, by, n) { const out = []; for (let i = 0; i <= n; i++) { const u = i / n; out.push([ax + (bx - ax) * u, ay + (by - ay) * u + Math.sin(u * Math.PI) * 5]); } return out; }
export function drawLanterns(g, pts, t, lit, cols = ['#f4c060', '#f08a6a', '#f4efe4', '#e8a0b0']) {
  g.save(); g.strokeStyle = 'rgba(60,40,30,.55)'; g.lineWidth = .35; g.beginPath(); g.moveTo(pts[0][0], pts[0][1] - 14); for (const [x, y] of pts) g.lineTo(x, y - 14); g.stroke();
  pts.forEach(([x, y], i) => { if (i % 2) return; const sw = Math.sin(t * 1.4 + i) * .6, c = cols[(i / 2) % cols.length]; ell(g, x + sw, y - 11.5, 1.8, 2.3, lit ? shade(c, 1.18) : c); if (lit) ell(g, x + sw, y - 11.8, .9, 1.2, '#fffbe8'); line(g, x + sw, y - 14, x + sw, y - 13.6, .4, '#3a2a2a'); });
  g.restore();
}
export function glowLanterns(g, pts, a = 1) { for (let i = 0; i < pts.length; i += 2) { const [x, y] = pts[i], gr = g.createRadialGradient(x, y - 11.5, 0, x, y - 11.5, 16); gr.addColorStop(0, `rgba(255,214,150,${.5 * a})`); gr.addColorStop(1, 'rgba(255,214,150,0)'); g.fillStyle = gr; g.fillRect(x - 16, y - 28, 32, 32); } }

// ---- the champagne tower: a round table in white linen, coupes stacked in tiers, full once it's been poured ----
export function drawTower(g, x, y, poured, t) {
  g.save(); ell(g, x + 1, y + .5, 13, 4, 'rgba(40,30,40,.2)');
  g.fillStyle = '#f6f2ea'; g.beginPath(); g.moveTo(x - 11, y - 9); g.lineTo(x - 12, y); g.quadraticCurveTo(x, y + 3, x + 12, y); g.lineTo(x + 11, y - 9); g.closePath(); g.fill(); // the cloth to the ground
  g.strokeStyle = 'rgba(180,170,160,.5)'; g.lineWidth = .3; for (let k = -8; k <= 8; k += 4) { g.beginPath(); g.moveTo(x + k, y - 8.5); g.lineTo(x + k * 1.08, y + .6); g.stroke(); }
  ell(g, x, y - 9, 11, 3, '#fbf8f2');
  const rows = [5, 4, 3, 2, 1]; let gy = y - 10;
  rows.forEach((n, r) => { for (let i = 0; i < n; i++) { const gx = x + (i - (n - 1) / 2) * 4.1;
    g.fillStyle = 'rgba(230,240,245,.75)'; g.beginPath(); g.moveTo(gx - 2, gy - 2.6); g.quadraticCurveTo(gx, gy - .6, gx + 2, gy - 2.6); g.closePath(); g.fill(); // the bowl
    if (poured) { g.fillStyle = '#f2d88a'; g.beginPath(); g.moveTo(gx - 1.7, gy - 2.4); g.quadraticCurveTo(gx, gy - .9, gx + 1.7, gy - 2.4); g.closePath(); g.fill(); }
    line(g, gx, gy - 1, gx, gy + .4, .3, 'rgba(220,230,235,.9)'); line(g, gx - .8, gy + .5, gx + .8, gy + .5, .3, 'rgba(220,230,235,.9)');
    if (((t * 2 + i * 1.7 + r) % 3) < .25) { g.fillStyle = 'rgba(255,255,255,.95)'; g.fillRect(gx + .8, gy - 2.6, .5, .5); } } gy -= 3.1; });
  if (poured) { g.globalAlpha = .55; g.fillStyle = '#f6e0a0'; for (let k = 0; k < 5; k++) { const sx = x + Math.sin(t * 3 + k) * 6; g.fillRect(sx, y - 24 + ((t * 20 + k * 6) % 14), .4, 1.6); } g.globalAlpha = 1; }
  g.restore();
}

// ---- the auction: a lectern, and the lot on an easel (a little picture of it) ----
export function drawLectern(g, x, y) {
  g.save(); ell(g, x + 1, y + .5, 7, 2, 'rgba(30,20,20,.25)');
  g.fillStyle = '#5a3a2a'; g.beginPath(); g.moveTo(x - 6, y); g.lineTo(x - 5, y - 15); g.lineTo(x + 5, y - 15); g.lineTo(x + 6, y); g.closePath(); g.fill();
  g.fillStyle = '#6e4a34'; g.fillRect(x - 6.6, y - 17.5, 13.2, 3); g.fillStyle = '#c9a05a'; g.fillRect(x - 3, y - 11, 6, 3.2); g.fillStyle = '#2a1c18'; g.font = '2px serif'; g.fillText('RNLB', x - 2.4, y - 8.8);
  g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(x - 4.6, y - 14.5, 1.2, 13);
  g.restore();
}
export function drawEasel(g, x, y, look = {}, t = 0) {
  g.save(); line(g, x - 5, y, x - 1, y - 26, .9, '#7a5a3a'); line(g, x + 5, y, x + 1, y - 26, .9, '#7a5a3a'); line(g, x, y - 2, x, y - 24, .8, '#6a4a2a'); line(g, x - 6, y - 9, x + 6, y - 9, .9, '#7a5a3a');
  const fx = x - 7, fy = y - 24, w = 14, h = 14; g.fillStyle = '#c9a05a'; g.fillRect(fx - 1, fy - 1, w + 2, h + 2); g.fillStyle = '#f6f0e4'; g.fillRect(fx, fy, w, h);
  const k = look.k;
  if (k === 'painting') { const [a, b, c] = look.colors || ['#e8c890', '#c8a8c8', '#f2ece2']; g.fillStyle = b; g.fillRect(fx, fy, w, h * .55); g.fillStyle = a; g.beginPath(); g.moveTo(fx, fy + h * .75); g.quadraticCurveTo(fx + w * .4, fy + h * .45, fx + w, fy + h * .7); g.lineTo(fx + w, fy + h); g.lineTo(fx, fy + h); g.fill(); g.fillStyle = c; g.fillRect(fx, fy + h * .55, w, .8); ell(g, fx + w * .7, fy + h * .3, 1.6, 1.6, '#f8e8c0'); }
  else if (k === 'pearl') { g.fillStyle = '#1f2a4a'; g.fillRect(fx, fy, w, h); g.strokeStyle = '#d8b04a'; g.lineWidth = .3; g.beginPath(); g.arc(x, fy + 3, 4.5, .3, Math.PI - .3); g.stroke(); ell(g, x, fy + 8.6, 1.7, 1.9, '#f4ece6'); ell(g, x - .5, fy + 8, .6, .6, '#fff'); }
  else if (k === 'gown') { g.fillStyle = '#e8dcc8'; g.fillRect(fx, fy, w, h); g.fillStyle = look.c || '#f2ece2'; g.beginPath(); g.moveTo(x - 1.6, fy + 2); g.lineTo(x + 1.6, fy + 2); g.lineTo(x + 2, fy + 5); g.lineTo(x + 4.6, fy + h - .5); g.lineTo(x - 4.6, fy + h - .5); g.lineTo(x - 2, fy + 5); g.closePath(); g.fill(); g.strokeStyle = 'rgba(160,140,120,.5)'; g.lineWidth = .2; g.stroke(); }
  else if (k === 'bottles') { g.fillStyle = '#d8c8a8'; g.fillRect(fx, fy + 6, w, h - 6); for (let i = 0; i < 4; i++) { const bx = fx + 2 + i * 3.2; g.fillStyle = '#2f4a2a'; g.fillRect(bx, fy + 3, 2.2, 8); g.fillRect(bx + .6, fy + 1, 1, 2); g.fillStyle = '#e8d8a8'; g.fillRect(bx, fy + 6, 2.2, 2); } }
  else if (k === 'book') { g.fillStyle = '#1f3a5a'; g.fillRect(fx + 3, fy + 2, w - 6, h - 4); g.fillStyle = '#2f7a6a'; g.fillRect(fx + 3, fy + 2, w - 6, 3); ell(g, x, fy + 7.4, 2.6, 1.4, '#e8c060'); ell(g, x - 1, fy + 7.2, .5, .4, '#1d1a1c'); ell(g, x + 1, fy + 7.2, .5, .4, '#1d1a1c'); }
  if (look.sold) { g.save(); g.translate(x, fy + h / 2); g.rotate(-.25); g.fillStyle = 'rgba(200,40,58,.9)'; g.fillRect(-6, -1.8, 12, 3.6); g.fillStyle = '#fff'; g.font = 'bold 2.6px serif'; g.textAlign = 'center'; g.fillText('SOLD', 0, 1); g.restore(); }
  g.restore();
}
// a bidding paddle held up over someone (x, y: their hand, high)
export function drawPaddle(g, x, y, n, a = 1) {
  g.save(); g.globalAlpha = a; line(g, x, y + 7, x, y + 1, .8, '#7a5a3a'); ell(g, x, y - 1.5, 3.4, 3.4, '#fbf8f0'); g.strokeStyle = '#1f2a4a'; g.lineWidth = .35; g.beginPath(); g.arc(x, y - 1.5, 3.4, 0, P2); g.stroke();
  g.fillStyle = '#1f2a4a'; g.font = 'bold 3px serif'; g.textAlign = 'center'; g.fillText(String(n), x, y - .4); g.restore();
}

// ---- the photographer's tripod, and the flash ----
export function drawTripod(g, x, y) { g.save(); line(g, x, y - 12, x - 4, y, .6, '#2a2420'); line(g, x, y - 12, x + 4, y, .6, '#2a2420'); line(g, x, y - 12, x + .5, y + .5, .6, '#2a2420'); g.fillStyle = '#1d1a1c'; g.fillRect(x - 3, y - 16, 6, 4); ell(g, x, y - 14, 1.4, 1.4, '#4a5a6a'); g.fillStyle = '#c8c8c8'; g.fillRect(x + 1.4, y - 18, 2.2, 1.6); g.restore(); }
export function drawFlash(g, x, y, k) { if (k <= 0) return; const gr = g.createRadialGradient(x, y, 0, x, y, 60); gr.addColorStop(0, `rgba(255,255,255,${.9 * k})`); gr.addColorStop(.3, `rgba(255,252,240,${.35 * k})`); gr.addColorStop(1, 'rgba(255,252,240,0)'); g.fillStyle = gr; g.fillRect(x - 60, y - 60, 120, 120); }

// ---- polo: a pony at the gallop with its rider, the ball, the goal posts, a divot ----
const PONY = [{ c: '#6e3e22', mane: '#1e1614' }, { c: '#a8582a', mane: '#3a2418' }, { c: '#3a2a22', mane: '#120c0a' }, { c: '#cfcac0', mane: '#8a8680' }, { c: '#8a5a32', mane: '#2a1c14' }];
export function drawPony(g, x, y, f, ph, look, team, swing) {
  const L = PONY[look % PONY.length], c = L.c, by = -18; g.save(); g.translate(x, y); g.scale(f, 1);
  ell(g, 0, .5, 17, 3, 'rgba(40,30,20,.25)'); // the shadow under the gallop
  const s = Math.sin(ph), s2 = Math.sin(ph + 1.3), wrap = team.c;
  const legsOf = near => { const k = near ? 1 : .72, lc = shade(c, .8 * k);
    const front = [[10, by + 4, 14 + s * 7, -7, 16 + s * 9, -1], [9, by + 4, 12 - s * 6, -8, 10 - s * 8, -1]], back = [[-10, by + 4, -12 + s2 * 6, -9, -15 + s2 * 8, -1], [-9, by + 4, -7 - s2 * 7, -9, -5 - s2 * 9, -1]];
    for (const [x0, y0, kx, ky, x1, y1] of [near ? front[0] : front[1], near ? back[0] : back[1]]) { g.strokeStyle = lc; g.lineWidth = 2.6; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(kx, ky); g.lineTo(x1, y1); g.stroke(); g.strokeStyle = wrap; g.lineWidth = 2.2; g.beginPath(); g.moveTo(kx + (x1 - kx) * .3, ky + (y1 - ky) * .3); g.lineTo(kx + (x1 - kx) * .85, ky + (y1 - ky) * .85); g.stroke(); } };
  legsOf(false);
  g.strokeStyle = L.mane; g.lineWidth = 2.4; g.lineCap = 'round'; g.beginPath(); g.moveTo(-14, by - 2); g.quadraticCurveTo(-21, by - 3 + s * 1.5, -25, by + 1 + s * 2); g.stroke(); // the tail, streaming (polo ponies' tails are tied up; this one is a short stream)
  ell(g, 0, by, 15, 6.2, c); ell(g, -8.5, by - .6, 6.4, 5.8, c); ell(g, 8, by - .4, 7, 6, c); ell(g, -1, by - 3.6, 10.5, 1.8, shade(c, 1.15)); ell(g, 0, by + 4.2, 9.5, 1.5, shade(c, .8));
  legsOf(true);
  // the neck stretched out, the head low and forward at the gallop
  const hx = 23, hy = by - 8 + s * 1.2; g.fillStyle = c; g.beginPath(); g.moveTo(6, by - 5); g.quadraticCurveTo(hx - 6, hy - 5, hx, hy - 1); g.lineTo(hx + 1, hy + 3); g.quadraticCurveTo(hx - 5, hy + 4, 11, by + 3); g.closePath(); g.fill();
  g.strokeStyle = L.mane; g.lineWidth = 2; g.beginPath(); g.moveTo(6, by - 5.4); g.quadraticCurveTo(hx - 7, hy - 5.6, hx - 3, hy - 2.4); g.stroke();
  g.save(); g.translate(hx, hy); g.rotate(.35); ell(g, 2.4, 1.6, 5, 2.4, c); ell(g, 4.6, 2.6, 1.8, 1.6, shade(c, .7)); g.fillStyle = '#121010'; g.fillRect(1, .2, 1, 1); g.restore();
  // the saddle cloth and the rider: white breeches, the team shirt, a helmet, the mallet swinging
  g.fillStyle = team.c; g.fillRect(-5, by - 6.2, 9, 5); g.fillStyle = '#f4efe4'; ell(g, -1, by - 6.6, 4.2, 2.6, '#f4efe4'); line(g, -1, by - 5, 1, by + 3, 2.2, '#f4efe4'); line(g, 1, by + 3, 0, by + 6, 1.8, '#3a2418'); // thigh, boot
  g.fillStyle = team.c; g.beginPath(); g.moveTo(-3.6, by - 7); g.lineTo(-1.6, by - 19); g.lineTo(3.2, by - 19); g.lineTo(2.6, by - 7); g.closePath(); g.fill();
  g.fillStyle = team.c2; g.fillRect(-1.1, by - 16, 3, 1.2); g.font = 'bold 3px sans-serif'; g.fillStyle = team.c2; g.fillText(String(team.n || ''), -1, by - 10.4);
  ell(g, .8, by - 21.2, 2.4, 2.4, '#e8c0a0'); ell(g, .6, by - 22.4, 2.9, 2, team.helmet || '#1f2a4a'); line(g, -1.8, by - 21.6, 3.4, by - 21.6, .6, team.helmet || '#1f2a4a');
  const a = -1.1 + Math.sin(swing) * 1.25, ax = 2.6, ay = by - 16, ex = ax + Math.cos(a) * 6, ey = ay + Math.sin(a) * 6; line(g, ax, ay, ex, ey, 1.2, '#e8c0a0');
  const mx = ex + Math.cos(a + .2) * 17, my = ey + Math.sin(a + .2) * 17; line(g, ex, ey, mx, my, .55, '#c9a878'); line(g, mx - Math.sin(a) * 2.2, my + Math.cos(a) * 2.2, mx + Math.sin(a) * 2.2, my - Math.cos(a) * 2.2, 1.4, '#8a6a4a');
  g.restore();
}
export function drawBall(g, x, y, lift = 0) { ell(g, x + .6, y + .4, 1.6, .6, 'rgba(30,30,20,.25)'); ell(g, x, y - lift - .9, 1.1, 1.1, '#fbfaf4'); }
export function drawGoalPost(g, x, y, c = '#f4efe4') { g.save(); ell(g, x + 1, y + .4, 2, .8, 'rgba(30,30,20,.2)'); g.fillStyle = c; g.fillRect(x - 1, y - 16, 2, 16); g.fillStyle = '#c8283a'; g.fillRect(x - 1, y - 13, 2, 2); g.fillRect(x - 1, y - 8, 2, 2); ell(g, x, y - 16, 1, .5, shade(c, 1.1)); g.restore(); }
export function drawDivot(g, x, y, seed, done) { if (done) { ell(g, x, y, 2.6, 1.2, 'rgba(70,110,50,.35)'); return; } ell(g, x + .5, y + .3, 3.2, 1.4, 'rgba(50,40,20,.25)'); ell(g, x, y - .3, 3, 1.5, '#6a4a2a'); ell(g, x - .6, y - .9, 2.2, .9, '#5a8a3a'); for (let k = 0; k < 4; k++) line(g, x - 1.8 + k * 1.2, y - 1, x - 1.6 + k * 1.2 + (seed % 3 - 1) * .4, y - 2.6, .3, '#6a9a4a'); }
export function drawPuff(g, x, y, k) { if (k <= 0) return; g.fillStyle = `rgba(150,120,80,${.35 * k})`; for (let i = 0; i < 5; i++) { const a = i / 5 * P2; ell(g, x + Math.cos(a) * (5 - 3 * k), y - 1 + Math.sin(a) * (2 - k), 1.6 * k + .4, 1 * k + .3, `rgba(150,120,80,${.35 * k})`); } }

// ---- the tables: the bar under the tent (a silver tub of ice and glasses), the milliner's hats, the race committee ----
export function drawBar(g, x, y) { g.save(); ell(g, x + 1, y + .5, 12, 2.4, 'rgba(40,30,30,.2)'); g.fillStyle = '#f6f2ea'; g.fillRect(x - 11, y - 9, 22, 9); g.fillStyle = 'rgba(200,190,180,.5)'; g.fillRect(x - 11, y - 9, 22, 1);
  ell(g, x - 5, y - 10.5, 3.6, 1.6, '#c8ccd0'); g.fillStyle = '#b8bcc0'; g.fillRect(x - 8.6, y - 10.6, 7.2, 3); for (const dx of [-6.4, -4.6, -3.2]) { g.fillStyle = '#2f4a2a'; g.fillRect(x + dx, y - 15, 1.4, 5); g.fillStyle = '#d8b04a'; g.fillRect(x + dx, y - 15.6, 1.4, .8); }
  for (let i = 0; i < 5; i++) { const gx = x + 1 + i * 2; line(g, gx, y - 10, gx, y - 11.4, .3, 'rgba(220,230,235,.9)'); g.fillStyle = 'rgba(240,220,150,.85)'; g.fillRect(gx - .6, y - 13.6, 1.2, 2.2); } g.restore(); }
export function drawMilliner(g, x, y, list) { g.save(); ell(g, x + 1, y + .5, 11, 2.2, 'rgba(40,30,30,.2)'); g.fillStyle = '#e8dcc8'; g.fillRect(x - 10, y - 8, 20, 8); g.fillStyle = 'rgba(160,130,100,.35)'; g.fillRect(x - 10, y - 8, 20, .8);
  (list || []).slice(0, 4).forEach((h, i) => { const hx = x - 7 + i * 4.6; line(g, hx, y - 8, hx, y - 12, .5, '#8a7a6a'); drawHat(g, hx, y - 13.4, h[2], h[3], 'down'); }); g.restore(); }
export function drawCommittee(g, x, y, t) { g.save(); ell(g, x + 1, y + .5, 10, 2, 'rgba(30,30,40,.2)'); g.fillStyle = '#f4efe4'; g.fillRect(x - 9, y - 7, 18, 7); g.fillStyle = '#1f3a62'; g.fillRect(x - 9, y - 7, 18, 1.4);
  line(g, x + 7, y - 7, x + 7, y - 26, .6, '#d8d0c0'); [['#c8283a', 0], ['#f2c040', 4], ['#1f3a62', 8], ['#f4efe4', 12]].forEach(([c, dy]) => { const w = Math.sin(t * 3 + dy) * 1.2; g.fillStyle = c; g.beginPath(); g.moveTo(x + 7, y - 26 + dy); g.lineTo(x + 13, y - 24.5 + dy + w); g.lineTo(x + 7, y - 23 + dy); g.fill(); });
  g.fillStyle = '#2a2420'; g.fillRect(x - 6, y - 9.6, 3.4, 2.6); ell(g, x - 4.3, y - 9.6, 1.7, .6, '#3a3430'); g.fillStyle = '#c9a05a'; g.fillRect(x, y - 9, 4, 2); g.restore(); }
// a face mask (a soft green clay, or rose), drawn over a face: x, y the middle of the face, w its width
export function drawMask(g, x, y, w, c = '#b8d8b0') { g.save(); g.globalAlpha = .82; ell(g, x, y, w * .42, w * .5, c); g.globalAlpha = 1; ell(g, x - w * .16, y - w * .08, w * .1, w * .08, '#f4f0e8'); ell(g, x + w * .16, y - w * .08, w * .1, w * .08, '#f4f0e8'); g.restore(); }
