// DAYS, drawn: the props that say what a place is for (a kayak rack by the pond, paddleboards on the bay beach, the first tee
// and a putting green at the club, a mounting block in the stable yard), and the rigs people use by day, drawn about their
// feet in world units (y up is negative): a horse at the walk, trot or canter; a bicycle with its cranks going round; a
// surfboard (sitting out the back, riding a wave in, wiping out), a paddleboard, a kayak and its double paddle; a golf club
// in the swing and the ball's flight; a volleyball in the air; a picnic blanket with its hamper; yoga mats; a sandcastle;
// show jumps. World-agnostic: colours and names come in with the data. The figure itself is the game's own (the caller
// draws it between the rig's parts: sim/days.js), so riders and paddlers are the real people, not stand-ins.
import { shade } from '../core/util.js';
import { rrect, fillEll, shadow } from './paint.js';

const P2 = Math.PI * 2;
const line = (g, x0, y0, x1, y1, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
const leg2 = (g, x0, y0, kx, ky, x1, y1, w0, w1, c) => { g.strokeStyle = c; g.lineCap = 'round'; g.lineJoin = 'round'; g.lineWidth = w0; g.beginPath(); g.moveTo(x0, y0); g.lineTo(kx, ky); g.stroke(); g.lineWidth = w1; g.beginPath(); g.moveTo(kx, ky); g.lineTo(x1, y1); g.stroke(); };

// ======================================== props ========================================
function kayakRack(g, o) { // an A-frame rack on the bank, three kayaks across it, paddles leaning, a hand-painted sign
  shadow(g, 2, 1, 24, 4, .2); const cols = o.cols || ['#e8743a', '#f2c84a', '#3d8fae'];
  for (const x of [-15, 15]) { line(g, x - 3, 0, x, -16, 1.4, '#8a6a48'); line(g, x + 3, 0, x, -16, 1.4, '#7a5a3a'); }
  line(g, -18, -9, 18, -9, 1.2, '#8a6a48'); line(g, -18, -15, 18, -15, 1.2, '#8a6a48');
  cols.forEach((c, i) => { const y = -6 - i * 5.2; g.save(); g.translate(0, y); fillEll(g, 0, 0, 22, 2.6, shade(c, .8)); fillEll(g, 0, -.6, 21, 2.1, c); fillEll(g, -2, -.9, 5, 1.1, 'rgba(30,30,30,.55)'); fillEll(g, 6, -1.2, 10, .5, 'rgba(255,255,255,.35)'); g.restore(); });
  for (const [x, r] of [[21, .25], [24, .32]]) { g.save(); g.translate(x, 0); g.rotate(r); line(g, 0, 0, 0, -22, .8, '#d8c8a8'); fillEll(g, 0, -1, 1.4, 3, '#3a5a6a'); fillEll(g, 0, -22, 1.4, 3, '#3a5a6a'); g.restore(); }
  if (o.sign !== false) { line(g, -24, 0, -24, -12, 1, '#7a5a3a'); g.fillStyle = '#f4ecd8'; rrect(g, -30, -17, 12, 6, 1); g.fill(); g.fillStyle = '#3a5a6a'; g.font = 'italic 2.4px Georgia, serif'; g.textAlign = 'center'; g.fillText(o.label || 'Kayaks', -24, -13); }
}
function supRack(g, o) { // paddleboards standing in a rack on the sand, paddles beside
  shadow(g, 1, 1, 18, 3, .2); const cols = o.cols || ['#f4f0e6', '#7ac0c8', '#f2a0a8'];
  cols.forEach((c, i) => { const x = -10 + i * 9; g.save(); g.translate(x, -1); g.rotate(-.08 + i * .03); fillEll(g, 0, -20, 3.6, 20, shade(c, .85)); fillEll(g, -.5, -20.4, 3, 19.4, c); g.fillStyle = 'rgba(60,40,30,.25)'; g.fillRect(-2.4, -26, 4.8, 6); g.restore(); });
  g.fillStyle = '#8a6a48'; g.fillRect(-16, -10, 32, 1.6); g.fillRect(-16, -3, 32, 1.4); g.fillRect(-16, -12, 1.6, 12); g.fillRect(14.4, -12, 1.6, 12);
  for (const x of [18, 20.5]) { line(g, x, 0, x + 1.6, -30, .7, '#3a3a40'); fillEll(g, x + 1.7, -31, 1.6, 3.4, '#2a5a6a'); }
}
function teeBox(g, o) { // the first tee: two white markers, a ball washer, a wooden sign, a bag on its stand, a bench
  shadow(g, 4, 1, 26, 4, .16);
  g.fillStyle = 'rgba(120,170,90,.55)'; rrect(g, -24, -6, 40, 7, 2); g.fill(); g.fillStyle = 'rgba(255,255,255,.08)'; for (let x = -24; x < 16; x += 4) g.fillRect(x, -6, 2, 7);
  for (const x of [-16, 8]) { fillEll(g, x, -1.6, 1.8, 1.6, '#fbfaf6'); fillEll(g, x - .5, -2.2, .7, .5, '#ffffff'); }
  line(g, 20, 0, 20, -12, 1, '#2f4a3a'); g.fillStyle = '#2f4a3a'; rrect(g, 17.4, -16, 5.2, 4.4, 1); g.fill(); g.fillStyle = '#f4ecd8'; g.fillRect(18.4, -15.2, 3.2, 2.6);
  line(g, -28, 0, -28, -14, 1.1, '#7a5a3a'); g.fillStyle = '#2f4a3a'; rrect(g, -35, -20, 14, 8, 1.2); g.fill(); g.fillStyle = '#f4ecd8'; g.font = 'italic 600 3.2px Georgia, serif'; g.textAlign = 'center'; g.fillText(o.label || '1st', -28, -15.2); g.font = 'italic 1.8px Georgia, serif'; g.fillText(o.sub || '412 yds · par 4', -28, -13);
  g.save(); g.translate(28, 0); line(g, -2, 0, 1, -8, .6, '#4a4a4a'); line(g, 2, 0, 1, -8, .6, '#4a4a4a'); g.rotate(-.18); fillEll(g, 0, -9, 2.6, 8, '#1f3a62'); g.fillStyle = '#c9a05a'; g.fillRect(-2.6, -12, 5.2, 1); for (let i = 0; i < 4; i++) { line(g, -1.4 + i, -16, -1.8 + i * 1.2, -21 - (i % 2), .5, '#c8c8c8'); fillEll(g, -1.8 + i * 1.2, -21.6 - (i % 2), .9, .7, i ? '#2a2a2a' : '#8a6a3a'); } g.restore();
}
function puttingGreen(g, o) { // a practice green: smooth, stripes from the mower, the fringe, a cup and its flag
  const w = (o.w || 3) * 16 / 2, h = (o.d || 2) * 16 / 2;
  fillEll(g, 0, -h, w + 3, h + 2.4, '#6aa252'); fillEll(g, 0, -h, w, h, '#86c064');
  g.save(); g.beginPath(); g.ellipse(0, -h, w, h, 0, 0, P2); g.clip(); g.fillStyle = 'rgba(255,255,255,.07)'; for (let x = -w; x < w; x += 6) g.fillRect(x, -h * 2, 3, h * 2); g.restore();
  const cx = w * .35, cy = -h * 1.1; fillEll(g, cx, cy, 1.4, .8, '#2a3a24'); line(g, cx, cy, cx, cy - 18, .6, '#f4f2ec');
  const t = (o._t || 0); g.fillStyle = o.flag || '#c8283a'; g.beginPath(); g.moveTo(cx, cy - 18); g.quadraticCurveTo(cx + 3, cy - 17 + Math.sin(t) * .4, cx + 6, cy - 16.4); g.lineTo(cx, cy - 14.6); g.closePath(); g.fill();
  for (const [x, y] of [[-w * .4, -h * .7], [-w * .1, -h * 1.4], [w * .1, -h * .5]]) fillEll(g, x, y, .9, .7, '#fbfaf6');
}
function mountingBlock(g, o) { // the stable yard: a three-step block, a saddle on its rack, a bucket, a hay net on the post
  shadow(g, 2, 1, 16, 3, .2);
  g.fillStyle = '#9a7a58'; g.fillRect(-12, -3, 12, 3); g.fillRect(-12, -6, 8, 3); g.fillRect(-12, -9, 4, 3); g.fillStyle = 'rgba(255,240,210,.2)'; g.fillRect(-12, -3, 12, .6); g.fillRect(-12, -6, 8, .6); g.fillRect(-12, -9, 4, .6);
  line(g, 6, 0, 6, -10, 1.2, '#6a4a30'); line(g, 14, 0, 14, -10, 1.2, '#6a4a30'); line(g, 4, -10, 16, -10, 1.6, '#7a5a3a');
  g.fillStyle = '#6a3a1e'; g.beginPath(); g.moveTo(5, -10); g.quadraticCurveTo(10, -15, 15, -10); g.quadraticCurveTo(10, -12.4, 5, -10); g.fill(); g.fillStyle = '#4a2814'; g.fillRect(9.5, -10, 1, 6); fillEll(g, 10, -3.6, 1.4, .8, '#a8a8a8');
  g.fillStyle = '#4a6a8a'; g.beginPath(); g.moveTo(18, -6); g.lineTo(24, -6); g.lineTo(23, 0); g.lineTo(19, 0); g.closePath(); g.fill(); fillEll(g, 21, -6, 3, .9, '#2a4a6a');
  line(g, 28, 0, 28, -18, 1.4, '#7a5a3a'); g.fillStyle = 'rgba(214,190,120,.9)'; fillEll(g, 28, -12, 3.4, 4.4, 'rgba(214,190,120,.95)'); g.strokeStyle = 'rgba(120,90,50,.5)'; g.lineWidth = .3; for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(25 + i, -16); g.lineTo(31 + i, -8); g.stroke(); }
}
export const DAY_PROPS = {
  kayak_rack: { draw: kayakRack, foot: [2, 1], box: () => [64, 30] },
  sup_rack: { draw: supRack, foot: [2, 1], box: () => [50, 44] },
  tee_box: { draw: teeBox, foot: null, box: () => [76, 30] },
  putting_green: { draw: puttingGreen, foot: null, flat: true, box: o => [(o.w || 3) * 16 + 12, (o.d || 2) * 16 + 24] },
  mounting_block: { draw: mountingBlock, foot: [1, 1], box: () => [50, 26] },
};

// ======================================== the rigs ========================================
// a horse in profile, f = 1 facing right; ph: the stride (radians); gait: walk | trot | canter | stand; o.head: 'drink'
// lowers the head to the water. Returns where the saddle is (the rider's hips), so the caller can seat the figure there.
export function drawHorse(g, x, y, f, ph, gait, look = {}, o = {}) {
  const c = look.c || '#8a5232', mane = look.mane || '#2a1810', dark = shade(c, .72), lite = shade(c, 1.18);
  const amp = { stand: 0, walk: .32, trot: .5, canter: .62 }[gait] ?? .3, bob = gait === 'trot' ? Math.abs(Math.sin(ph)) * 1.4 : gait === 'canter' ? Math.sin(ph) * 1.8 : gait === 'walk' ? Math.sin(ph * 2) * .4 : 0;
  const by = -24 - bob; g.save(); g.translate(x, y);
  fillEll(g, 0, .6, 21, 3.2, 'rgba(40,30,20,.22)'); g.scale(f, 1);
  // legs: [hip x, phase offset]: hind legs at -13, fore at 12; far pair first, darker
  const L = gait === 'canter' ? [[-13, 0], [-11, .35], [11, .55], [13, .8]] : gait === 'trot' ? [[-13, 0], [13, 0], [-11, .5], [11, .5]] : [[-13, 0], [12, .25], [-11, .5], [10, .75]];
  const legOf = (hx, off, near) => { const a = Math.sin((ph + off * P2)) * amp, lift = Math.max(0, Math.cos(ph + off * P2)) * amp * 6, fore = hx > 0, top = by + 4;
    const kx = hx + Math.sin(a) * 6 + (fore ? .8 : -1.2), ky = top + 9 - lift * .4, fx = hx + Math.sin(a) * 9.5 + (fore ? 0 : -1.4), fy = -lift * .8;
    const col = near ? c : dark; leg2(g, hx, top, kx, ky, fx, fy - 1.2, near ? 4.2 : 3.6, near ? 2.2 : 2, col);
    if (look.socks && ((near && look.socks > 1) || (!near && fore))) line(g, kx + (fx - kx) * .55, ky + (fy - ky) * .55, fx, fy - 1.4, 2.1, '#f4efe4');
    fillEll(g, fx + .4, fy - .6, 1.6, 1, '#1e1614'); };
  for (const [hx, off] of L.filter((_, i) => i % 2)) legOf(hx, off, false);
  // the tail
  const sw = Math.sin(ph * .7 + 1) * (gait === 'canter' ? 2.4 : 1.2); g.strokeStyle = mane; g.lineWidth = 3.2; g.lineCap = 'round'; g.beginPath(); g.moveTo(-18, by - 3); g.quadraticCurveTo(-24, by + 2 + sw * .5, -22 + sw, by + 15); g.stroke(); g.lineWidth = 1.4; g.strokeStyle = shade(mane, 1.3); g.beginPath(); g.moveTo(-18.4, by - 2); g.quadraticCurveTo(-23, by + 3, -21 + sw, by + 14); g.stroke();
  // the body: barrel, quarters, shoulder; light along the back, shade under the belly
  fillEll(g, 0, by, 16.5, 7.4, c); fillEll(g, -11, by - 1, 8.2, 7.4, c); fillEll(g, 10, by - .4, 8, 7.2, c);
  fillEll(g, -2, by - 4.6, 13, 2.2, lite); fillEll(g, 0, by + 5, 12, 2, dark); fillEll(g, -12.4, by - 3, 4, 3, 'rgba(255,255,255,.08)');
  // neck and head
  const down = o.head === 'drink' ? 1 : 0, nx = 21, ny = by - 13 + down * 16 + (gait === 'canter' ? Math.sin(ph) * 1.4 : 0);
  g.fillStyle = c; g.beginPath(); g.moveTo(8, by - 6.4); g.quadraticCurveTo(nx - 6, ny - 3, nx - 1, ny - 2); g.lineTo(nx + 2.4, ny + 3); g.quadraticCurveTo(nx - 4, ny + 4, 14, by + 3.6); g.closePath(); g.fill();
  g.strokeStyle = mane; g.lineWidth = 2.4; g.beginPath(); g.moveTo(7.6, by - 6.6); g.quadraticCurveTo(nx - 7, ny - 4.4, nx - 1.6, ny - 3.2); g.stroke();
  g.save(); g.translate(nx + .6, ny); g.rotate(.62 + down * .7); fillEll(g, 3.6, 0, 6.2, 2.9, c); fillEll(g, 7.8, .6, 2.6, 2.2, shade(c, .82)); fillEll(g, 9.2, 1, .7, .5, '#1a1210');
  if (look.blaze) { g.fillStyle = '#f4efe4'; g.beginPath(); g.ellipse(4.6, -1.8, 4, .9, .05, 0, P2); g.fill(); }
  fillEll(g, 1.6, -1.2, .8, .7, '#120c0a'); g.fillStyle = c; g.beginPath(); g.moveTo(-.6, -2.4); g.lineTo(.4, -5.4); g.lineTo(1.6, -2.4); g.fill(); // eye, ear
  if (o.tack !== false) { g.strokeStyle = '#3a2418'; g.lineWidth = .6; g.beginPath(); g.moveTo(1, -2.6); g.lineTo(1.4, 2.4); g.moveTo(1.4, -1); g.lineTo(8.6, .2); g.stroke(); }
  g.restore();
  // the saddle: cloth, leather, girth; the reins up to where the rider's hands would be
  const sx = -1.6, sy = by - 6.8;
  if (o.tack !== false) {
    g.fillStyle = o.cloth || '#f4efe4'; rrect(g, sx - 7, sy - .6, 13, 7.4, 2.4); g.fill();
    g.fillStyle = '#5a3018'; g.beginPath(); g.moveTo(sx - 6, sy + .4); g.quadraticCurveTo(sx - 5, sy - 2.6, sx - 3, sy - 1.6); g.lineTo(sx + 2, sy - 1.6); g.quadraticCurveTo(sx + 4.6, sy - 3, sx + 5, sy + .4); g.quadraticCurveTo(sx, sy + 1.6, sx - 6, sy + .4); g.fill();
    line(g, sx, sy + 1, sx + .6, by + 6.6, 1.2, '#4a2814');
    if (!o.rider) { line(g, sx - .6, sy + 1.6, sx - .4, by + 4, .5, '#8a8a8a'); fillEll(g, sx - .4, by + 4.4, 1.2, .6, '#a8a8a8'); } // the stirrup, hanging
    if (o.rider) { g.strokeStyle = '#3a2418'; g.lineWidth = .55; g.beginPath(); g.moveTo(nx + 3.4, ny + 2.4); g.quadraticCurveTo(nx - 6, ny + 2, sx + 6.4, sy - 6.4); g.stroke(); }
  }
  for (const [hx, off] of L.filter((_, i) => i % 2 === 0)) legOf(hx, off, true);
  g.restore();
  return { x: x + sx * f, y: y + sy, hands: { x: x + (sx + 6.6) * f, y: y + sy - 6.4 }, bob };
}
// the rider's near leg down the horse's side: thigh forward from the hips, the shin back to the stirrup, the boot
export function drawRiderLeg(g, hipX, hipY, f, col, boot = '#2a1c14', post = 0) {
  const kx = hipX + 4.4 * f, ky = hipY + 6.4 - post * 2, ax = hipX + 1.6 * f, ay = hipY + 13 - post * 1.4;
  leg2(g, hipX, hipY + post * -1, kx, ky, ax, ay, 3.6, 3, col); line(g, ax - .4 * f, ay - 3.2, ax + .2 * f, ay + .2, 3, boot); fillEll(g, ax + 1.2 * f, ay + .6, 2, .9, boot);
  line(g, ax, ay + 1, ax + .2 * f, ay + 2, .5, '#9a9a9a');
}

// a bicycle in profile (f = 1 riding right), cranks at ph; returns the saddle and the pedals
export function drawBike(g, x, y, f, ph, c = '#7fb6c8', o = {}) {
  g.save(); g.translate(x, y); fillEll(g, 0, .4, 15, 2, 'rgba(40,30,30,.2)'); g.scale(f, 1);
  const R = 6.6, wy = -R, rx = -10, fx = 10.4;
  for (const wx of [rx, fx]) { g.strokeStyle = '#2a2628'; g.lineWidth = 1.5; g.beginPath(); g.arc(wx, wy, R, 0, P2); g.stroke(); g.strokeStyle = 'rgba(220,220,220,.55)'; g.lineWidth = .25; for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI + ph * .5; g.beginPath(); g.moveTo(wx - Math.cos(a) * R, wy - Math.sin(a) * R); g.lineTo(wx + Math.cos(a) * R, wy + Math.sin(a) * R); g.stroke(); } fillEll(g, wx, wy, .8, .8, '#c8c8c8'); }
  const bx = -1.4, byy = wy - .4, sx = -3.2, sy = -19.2, hx = 8.4, hy = -21; // bottom bracket, saddle, bars
  g.strokeStyle = c; g.lineWidth = 1.5; g.lineJoin = 'round'; g.beginPath(); g.moveTo(rx, wy); g.lineTo(bx, byy); g.lineTo(sx + .6, sy + 1.6); g.moveTo(rx, wy); g.lineTo(sx + .4, sy + 2.4); g.moveTo(bx, byy); g.quadraticCurveTo(2, -12, hx - 1.4, hy + 4); g.lineTo(fx, wy); g.stroke();
  g.strokeStyle = shade(c, .75); g.lineWidth = .8; g.beginPath(); g.moveTo(hx - 1.4, hy + 4); g.lineTo(hx - .8, hy); g.quadraticCurveTo(hx + 1.6, hy - 1.2, hx - 2.4, hy - 1.4); g.stroke();
  g.fillStyle = '#4a3428'; rrect(g, sx - 2.6, sy - .6, 5.6, 1.8, .8); g.fill();
  fillEll(g, fx - 3.6, wy - 3.6, 4.6, .9, 'rgba(0,0,0,.15)'); fillEll(g, rx, wy - R - .2, 6.4, .8, shade(c, .8)); // mudguards
  if (o.basket !== false) { g.fillStyle = '#c8945a'; g.beginPath(); g.moveTo(hx + .6, hy + 1); g.lineTo(hx + 7.6, hy + 1); g.lineTo(hx + 6.6, hy + 6.4); g.lineTo(hx + 1.4, hy + 6.4); g.closePath(); g.fill(); g.strokeStyle = 'rgba(110,70,30,.5)'; g.lineWidth = .3; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(hx + .8, hy + 2.4 + k * 1.4); g.lineTo(hx + 7.4, hy + 2.4 + k * 1.4); g.stroke(); }
    if (o.load) { fillEll(g, hx + 3, hy, 1.8, 1.6, o.load); fillEll(g, hx + 5.2, hy + .4, 1.5, 1.4, shade(o.load, 1.2)); } }
  const pr = 3.2, p1 = [bx + Math.cos(ph) * pr, byy + Math.sin(ph) * pr], p2 = [bx - Math.cos(ph) * pr, byy - Math.sin(ph) * pr];
  line(g, p1[0], p1[1], p2[0], p2[1], .7, '#4a4a4a'); fillEll(g, bx, byy, 1.4, 1.4, '#6a6a6a');
  g.restore();
  const X = v => x + v * f; return { saddle: { x: X(sx), y: y + sy }, bars: { x: X(hx - 2), y: y + hy - 1 }, near: { x: X(p1[0]), y: y + p1[1] }, far: { x: X(p2[0]), y: y + p2[1] } };
}
// a cyclist's leg from the hip to a pedal (the knee bends forward)
export function drawCyclistLeg(g, hx, hy, px, py, f, col, shoe = '#3a2a22', far) {
  const d = Math.hypot(px - hx, py - hy), L = 7.6, k = Math.sqrt(Math.max(0, L * L - (d / 2) * (d / 2))), mx = (hx + px) / 2, my = (hy + py) / 2, nx = -(py - hy) / (d || 1), ny = (px - hx) / (d || 1);
  const kx = mx + nx * k * f * -1, ky = my + ny * k * f * -1; leg2(g, hx, hy, kx, ky, px, py - 1, far ? 3 : 3.4, far ? 2.4 : 2.8, far ? shade(col, .78) : col); fillEll(g, px + 1 * f, py - .4, 1.8, .8, shoe);
}

// water: a board seen from above and a little behind (it's a top-down world), the wake and spray when it runs
export function drawBoard(g, x, y, f, len, c, o = {}) {
  g.save(); g.translate(x, y); g.rotate((o.tilt || 0) * f);
  if (o.wake) { g.globalAlpha = Math.min(1, o.wake); for (let k = 0; k < 6; k++) { const wx = -f * (len * .5 + k * 5), a = .42 - k * .06; fillEll(g, wx, 1 + k * .4, 4 + k * 2.4, 1.2 + k * .5, `rgba(255,255,255,${a})`); } g.globalAlpha = 1; }
  fillEll(g, 0, 1.2, len * .52, 2.4, 'rgba(20,50,70,.25)'); fillEll(g, 0, 0, len * .5, 2.6, shade(c, .82)); fillEll(g, -f * .4, -.5, len * .48, 2, c);
  g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(-len * .38, -.7, len * .76, .5); line(g, -f * len * .44, .2, -f * len * .48, 2.4, .9, shade(c, .6));
  if (o.ripple) { g.strokeStyle = `rgba(255,255,255,${.35 * o.ripple})`; g.lineWidth = .5; for (let k = 0; k < 2; k++) { g.beginPath(); g.ellipse(0, .8, len * .55 + k * 4 + o.ripple * 3, 3 + k * 1.4, 0, 0, P2); g.stroke(); } }
  g.restore();
}
export function drawSpray(g, x, y, k, f = 1, t = 0) { if (k <= 0) return; for (let i = 0; i < 14; i++) { const a = -Math.PI / 2 - f * (.3 + (i % 7) * .14), r = 4 + (i * 37 % 11) * k, px = x + Math.cos(a) * r - f * 6, py = y + Math.sin(a) * r * .8 + (1 - k) * 4; fillEll(g, px, py, .9 + (i % 3) * .4, .8 + (i % 2) * .4, `rgba(255,255,255,${.75 * k})`); } }
// a breaking wave's line across the water: foam on its lip, a darker face below (w: its length, k: how steep)
export function drawCrest(g, x, y, w, k, t) {
  g.save(); g.translate(x, y); const n = Math.max(6, Math.round(w / 4));
  g.fillStyle = `rgba(30,90,110,${.22 * k})`; g.beginPath(); g.moveTo(-w / 2, 2); for (let i = 0; i <= n; i++) { const u = i / n, xx = -w / 2 + u * w; g.lineTo(xx, -1.4 * k + Math.sin(u * 9 + t * 2) * .6); } g.lineTo(w / 2, 3.4); g.closePath(); g.fill();
  g.strokeStyle = `rgba(255,255,255,${.85 * k})`; g.lineWidth = 1.6; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i <= n; i++) { const u = i / n, xx = -w / 2 + u * w, yy = -1.6 * k + Math.sin(u * 9 + t * 2) * .6; if (i) g.lineTo(xx, yy); else g.moveTo(xx, yy); } g.stroke();
  for (let i = 0; i < n; i++) fillEll(g, -w / 2 + (i + .5) * w / n, -2.2 * k + Math.sin(i * 3 + t * 3) * .5, 2.2, 1, `rgba(255,255,255,${.5 * k})`);
  g.restore();
}
// a kayak (one seat, or two), the hull's light and shade; the paddle is the caller's (it goes over the paddler)
export function drawKayak(g, x, y, f, c, o = {}) {
  const len = o.two ? 30 : 24; g.save(); g.translate(x, y);
  if (o.wake) { for (let k = 0; k < 5; k++) fillEll(g, -f * (len * .5 + k * 4.4), .8, 3 + k * 2, 1 + k * .4, `rgba(255,255,255,${(.3 - k * .05) * o.wake})`); }
  fillEll(g, 0, 1.4, len * .55, 2.8, 'rgba(20,50,70,.22)');
  g.fillStyle = shade(c, .78); g.beginPath(); g.moveTo(-len / 2, 0); g.quadraticCurveTo(0, 4.2, len / 2, 0); g.quadraticCurveTo(0, -2.6, -len / 2, 0); g.fill();
  g.fillStyle = c; g.beginPath(); g.moveTo(-len / 2, -.2); g.quadraticCurveTo(0, 2.6, len / 2, -.2); g.quadraticCurveTo(0, -3.4, -len / 2, -.2); g.fill();
  g.fillStyle = 'rgba(255,255,255,.3)'; g.beginPath(); g.ellipse(f * len * .18, -1.2, len * .2, .5, 0, 0, P2); g.fill();
  for (const sx of o.two ? [-6, 6] : [0]) fillEll(g, sx * f, -.4, 3.2, 1.4, '#2a2a2e');
  g.restore();
}
export function drawPaddle(g, x, y, ph, f, len = 26, double = true, c = '#3a5a6a') { // a double paddle across the body, dipping left and right
  const a = Math.sin(ph) * .55, dx = Math.cos(a) * len / 2, dy = Math.sin(a) * len * .14;
  line(g, x - dx, y - dy, x + dx, y + dy, .7, '#d8c8a8'); if (double) fillEll(g, x - dx, y - dy, 2.4, 1, c, a); fillEll(g, x + dx, y + dy, 2.4, 1, c, a);
  const dip = Math.sin(ph) > 0 ? [x + dx, y + dy] : [x - dx, y - dy]; if (Math.abs(Math.sin(ph)) > .7) for (let k = 0; k < 3; k++) fillEll(g, dip[0] + (k - 1) * 1.6, dip[1] + 3 + k * .3, 1, .5, 'rgba(255,255,255,.6)');
}
// a paddleboarder's single paddle: from the hands down into the water on one side, swapping sides
export function drawSupPaddle(g, hx, hy, ph, f, wy) {
  const side = Math.sin(ph * .5) > 0 ? 1 : -1, reach = Math.sin(ph) * 6, bx = hx + reach * f, by = wy + 1.4;
  line(g, hx + side * .8, hy - 4, bx + side * 1.2, by, .7, '#d8d0c0'); fillEll(g, bx + side * 1.2, by + .6, 1.5, 2.8, '#2a5a6a'); line(g, hx + side * .8 - .6, hy - 4.6, hx + side * .8 + .8, hy - 4.6, .9, '#2a2a2a');
  if (Math.cos(ph) > .3) fillEll(g, bx + side * 1.2, by + 1.6, 2.6, .8, 'rgba(255,255,255,.45)');
}

// golf: the club as it swings (k 0 address .. .45 the top of the backswing .. 1 the finish), the ball on its tee or flying
export function drawClub(g, hx, hy, f, k) {
  const a = k < .45 ? lerpA(1.35, -2.1, k / .45) : lerpA(-2.1, 2.9, Math.min(1, (k - .45) / .4)), len = 15;
  const ex = hx + Math.cos(a) * len * f, ey = hy + Math.sin(a) * len; line(g, hx, hy, ex, ey, .55, '#c8c8c8'); line(g, hx - Math.cos(a) * 1.6 * f, hy - Math.sin(a) * 1.6, hx + Math.cos(a) * 2 * f, hy + Math.sin(a) * 2, 1.2, '#2a2a2a');
  fillEll(g, ex + 1 * f, ey + .4, 1.6, .8, '#3a3a3a');
}
const lerpA = (a, b, t) => a + (b - a) * t;
export function drawGolfBall(g, x, y, lift = 0, tee = false) { if (tee) line(g, x, y, x, y - 1.6, .6, '#f4f0e6'); fillEll(g, x + lift * .5 + .6, y + .4, 1.1 * Math.max(.4, 1 - lift / 40), .5, 'rgba(30,40,20,.22)'); fillEll(g, x, y - lift - (tee ? 2.2 : .9), .95, .95, '#fbfaf6'); }
export function drawFlag(g, x, y, t, c = '#c8283a') { fillEll(g, x, y, 1.6, .8, '#2a3a24'); line(g, x, y, x, y - 18, .6, '#f4f2ec'); g.fillStyle = c; g.beginPath(); g.moveTo(x, y - 18); g.quadraticCurveTo(x + 3, y - 17 + Math.sin(t * 3) * .5, x + 6, y - 16.4 + Math.sin(t * 3 + 1) * .4); g.lineTo(x, y - 14.6); g.closePath(); g.fill(); }
export function drawGolfBag(g, x, y, c = '#1f3a62') { g.save(); g.translate(x, y); fillEll(g, 1, .4, 3.6, 1.2, 'rgba(30,30,20,.2)'); g.rotate(-.16); fillEll(g, 0, -6.4, 2.4, 6.6, c); g.fillStyle = '#c9a05a'; g.fillRect(-2.4, -9, 4.8, .8); for (let i = 0; i < 4; i++) { line(g, -1.4 + i * .9, -12.4, -1.6 + i * 1.1, -16 - (i % 2), .45, '#bdbdbd'); fillEll(g, -1.6 + i * 1.1, -16.6 - (i % 2), .8, .6, i ? '#2a2a2a' : '#7a5a3a'); } g.restore(); }

// a volleyball: white with blue and yellow panels, its shadow on the sand
export function drawVolleyball(g, x, y, lift) { fillEll(g, x + lift * .25, y + .4, 2.2 * Math.max(.5, 1 - lift / 60), .9, 'rgba(60,40,20,.2)'); const by = y - lift; fillEll(g, x, by, 2.2, 2.2, '#f8f4e8'); g.strokeStyle = '#3d8fae'; g.lineWidth = .5; g.beginPath(); g.arc(x, by, 2.2, .3, 2.2); g.stroke(); g.strokeStyle = '#f2d040'; g.beginPath(); g.arc(x, by, 2.2, 2.6, 4.4); g.stroke(); }

// a picnic: a big gingham blanket, the hamper open, a bottle in the shade, bread, peaches, two glasses
export function drawPicnic(g, x, y, c = '#c8505a', t = 0, eaten = 0) {
  g.save(); g.translate(x, y); g.rotate(-.04); fillEll(g, 0, 1.6, 26, 4, 'rgba(60,40,30,.1)');
  g.fillStyle = '#fbf6ec'; g.fillRect(-24, -14, 48, 18); g.fillStyle = c; g.globalAlpha = .5; for (let i = 0; i < 11; i++) g.fillRect(-24 + i * 4.4, -14, 2.2, 18); for (let i = 0; i < 5; i++) g.fillRect(-24, -14 + i * 3.6, 48, 1.8); g.globalAlpha = 1;
  g.fillStyle = 'rgba(0,0,0,.06)'; g.fillRect(-24, 2.6, 48, 1.4);
  g.fillStyle = '#c8945a'; rrect(g, 10, -13, 10, 6.4, 1); g.fill(); g.fillStyle = '#b07a44'; g.fillRect(10, -13, 10, 1.4); g.fillStyle = 'rgba(120,70,30,.35)'; for (let k = 0; k < 3; k++) g.fillRect(10, -11 + k * 1.6, 10, .4); g.fillStyle = '#d8a870'; g.save(); g.translate(10, -13); g.rotate(-.5); g.fillRect(0, -5, 10, 5); g.restore();
  line(g, -14, -10, -14, -4, 2, '#2f5a3a'); line(g, -14, -11.6, -14, -10, 1, '#2f5a3a'); fillEll(g, -14, -12, .8, .5, '#c8a040');
  if (eaten < .9) { fillEll(g, -4, -6, 5, 2, '#e8c890'); g.strokeStyle = 'rgba(150,100,50,.5)'; g.lineWidth = .4; for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(-4 + k * 1.8, -7.6); g.lineTo(-3.4 + k * 1.8, -4.4); g.stroke(); } }
  fillEll(g, 3, -5, 6, 2.4, '#fbfaf6'); for (let k = 0; k < Math.round(3 * (1 - eaten)); k++) fillEll(g, 1 + k * 2.2, -5.4, 1.2, 1.1, ['#f2a060', '#f08a50', '#f4b070'][k]); fillEll(g, 5, -4.4, 1.6, .8, '#f4ecc8');
  for (const [gx, gy] of [[-9, -3], [-7, -1.4]]) { fillEll(g, gx, gy, 1.2, .5, 'rgba(230,240,245,.85)'); line(g, gx, gy, gx, gy - 2.4, .4, 'rgba(230,240,245,.9)'); fillEll(g, gx, gy - 3, 1.1, 1, 'rgba(240,200,190,.7)'); }
  g.restore();
}
// a yoga mat on the sand, rolled out
export function drawMat(g, x, y, c = '#7a9a8a') { g.save(); g.translate(x, y); fillEll(g, .6, .6, 7, 2.4, 'rgba(60,40,30,.1)'); g.fillStyle = shade(c, .82); rrect(g, -5.6, -26, 11.2, 26.6, 1.2); g.fill(); g.fillStyle = c; rrect(g, -5.6, -26.4, 11.2, 26.2, 1.2); g.fill(); g.fillStyle = 'rgba(255,255,255,.14)'; g.fillRect(-5.6, -26.4, 11.2, .8); g.fillStyle = 'rgba(0,0,0,.06)'; for (let k = 1; k < 6; k++) g.fillRect(-5.6, -26.4 + k * 4.4, 11.2, .4); g.restore(); } // a mat lying toward you, the person standing on its far end
// a sandcastle at k (0 a heap .. 1 done): the mound, towers, the keep, a moat, a paper flag
export function drawCastle(g, x, y, k, seed = 1, flag = '#c8283a') {
  g.save(); g.translate(x, y); const s = '#e2c48a', d = '#c8a46a', h = Math.min(1, k);
  fillEll(g, 0, 1.4, 14, 3.2, 'rgba(110,80,40,.18)'); if (h > .5) { g.strokeStyle = 'rgba(70,130,160,.6)'; g.lineWidth = 1.2; g.beginPath(); g.ellipse(0, -1, 13, 3.6, 0, 0, P2); g.stroke(); }
  fillEll(g, 0, -1.6, 10, 3.4 + h * 1.4, s); fillEll(g, 0, -2.6, 8, 2.2, shade(s, 1.08));
  const tw = Math.floor(h * 4), sp = [-6, 6, -3, 3]; for (let i = 0; i < tw; i++) { const tx = sp[(i + seed) % 4], th = 4 + ((seed * 7 + i * 3) % 4); g.fillStyle = d; g.fillRect(tx - 1.8, -4 - th, 3.6, th); g.fillStyle = s; g.fillRect(tx - 1.8, -4 - th, 3.6, th - .6); g.fillStyle = shade(s, 1.1); for (let j = 0; j < 3; j++) g.fillRect(tx - 1.8 + j * 1.4, -5 - th, .8, 1); }
  if (h > .7) { g.fillStyle = d; g.fillRect(-2.6, -12, 5.2, 8); g.fillStyle = s; g.fillRect(-2.6, -12, 5.2, 7.4); g.fillStyle = 'rgba(80,60,40,.45)'; g.fillRect(-.6, -7, 1.2, 2.2); }
  if (h > .9) { line(g, 0, -12, 0, -17, .4, '#8a6a4a'); g.fillStyle = flag; g.beginPath(); g.moveTo(0, -17); g.lineTo(3.4, -16); g.lineTo(0, -15); g.fill(); }
  g.restore();
}
// a show jump: two striped wings and a pole across (k: knocked)
export function drawJump(g, x, y, c = '#c8283a', knocked = 0) { g.save(); g.translate(x, y); fillEll(g, 0, .6, 10, 1.6, 'rgba(40,40,20,.16)');
  for (const wx of [-8, 8]) { g.fillStyle = '#f4efe4'; g.fillRect(wx - 1, -11, 2, 11); g.fillStyle = c; for (let j = 0; j < 3; j++) g.fillRect(wx - 1, -10 + j * 3.4, 2, 1.6); }
  if (knocked) { g.save(); g.translate(-6, 0); g.rotate(.06); g.fillStyle = '#f4efe4'; g.fillRect(0, -1.4, 14, 1.4); g.restore(); } else { g.fillStyle = '#f4efe4'; g.fillRect(-7, -8.4, 14, 1.4); g.fillStyle = c; for (let j = 0; j < 4; j++) g.fillRect(-7 + j * 3.6, -8.4, 1.8, 1.4); }
  g.restore(); }
// a little sign on a stake (a contest's plot number, a class's "this way")
export function drawStake(g, x, y, text, c = '#f4ecd8') { line(g, x, y, x, y - 9, .7, '#8a6a4a'); g.fillStyle = c; rrect(g, x - 4, y - 13, 8, 4.4, .8); g.fill(); g.fillStyle = '#4a3434'; g.font = 'italic 2.6px Georgia, serif'; g.textAlign = 'center'; g.fillText(text, x, y - 9.9); }
