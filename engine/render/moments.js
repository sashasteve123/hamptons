// PURPOSE: what the little surprises of a day look like in the world (sim/moments.js stages them). World-agnostic, drawn
// in world units with the painted look's palette: an ice-cream van at the kerb with its bunting and a cone on the roof, a
// kite caught in a crown of leaves with its tail hanging, a parasol over a deckchair, a guitar and its open case with coins
// in it, a table with a cake and balloons on strings, a straw hat tumbling over the sand, a camera's flash, a lost thing
// glinting, and (over everything, faint and wide) a double rainbow. Each is a few paths, drawn only while its moment is on.
const P2 = Math.PI * 2;
const ell = (g, x, y, rx, ry, c, a = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, Math.max(.1, rx), Math.max(.1, ry), a, 0, P2); g.fill(); };
const shadow = (g, x, y, rx, ry = rx * .32) => ell(g, x, y, rx, ry, 'rgba(40,30,40,.18)');

// an ice-cream van, side on, facing f (1 right, -1 left), its tune in little notes rising from the speaker
export function van(g, x, y, f = 1, t = 0, o = {}) { g.save(); g.translate(x, y); g.scale(f, 1);
  shadow(g, 0, 1, 30, 5);
  const body = o.c || '#f6efe4', trim = o.trim || '#e89ab0';
  g.fillStyle = body; g.beginPath(); g.moveTo(-28, -3); g.lineTo(-28, -27); g.quadraticCurveTo(-28, -30, -25, -30); g.lineTo(14, -30); g.lineTo(22, -19); g.lineTo(28, -17); g.quadraticCurveTo(30, -16, 30, -12); g.lineTo(30, -3); g.closePath(); g.fill();
  g.fillStyle = trim; g.fillRect(-28, -10, 58, 3.4); g.fillRect(-28, -27.5, 42, 2.2);
  g.fillStyle = '#9fc6d8'; g.beginPath(); g.moveTo(15, -28); g.lineTo(21, -19.5); g.lineTo(15, -19.5); g.closePath(); g.fill(); // windscreen
  g.fillStyle = '#5a3f3c'; g.fillRect(-20, -24, 26, 11); g.fillStyle = '#fbe3c4'; g.fillRect(-19, -23, 24, 9); // the serving hatch, lit
  g.fillStyle = trim; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(-20 + i * 4.4, -24); g.lineTo(-17.8 + i * 4.4, -21); g.lineTo(-15.6 + i * 4.4, -24); g.fill(); } // the awning's scallops
  g.fillStyle = '#e9b8a0'; g.beginPath(); g.moveTo(-6, -30); g.lineTo(-2, -41); g.lineTo(2, -30); g.closePath(); g.fill(); ell(g, -2, -42, 4, 3.4, '#f7d6e2'); ell(g, -2.5, -44.5, 2.6, 2.2, '#fff4f0'); // the cone on the roof
  for (const wx of [-17, 19]) { ell(g, wx, -2, 5.4, 5.4, '#2e2a2c'); ell(g, wx, -2, 2.4, 2.4, '#bdb6ae'); }
  g.restore();
  if (o.tune) for (let i = 0; i < 3; i++) { const k = ((t * .6 + i / 3) % 1), nx = x + f * (6 + k * 10) + Math.sin(t * 3 + i) * 3, ny = y - 34 - k * 26; g.save(); g.globalAlpha = (1 - k) * .85; g.fillStyle = '#7a5a6a'; g.font = '7px Georgia'; g.fillText(i % 2 ? '♪' : '♫', nx, ny); g.restore(); } }

// a kite caught in a tree's crown at (x, y) (the tree's foot), its tail hanging and stirring
export function kite(g, x, y, h = 30, t = 0, c = ['#e0566a', '#f2c34a']) { const kx = x + 6, ky = y - h * .92;
  g.save(); g.translate(kx, ky); g.rotate(.5 + Math.sin(t * 2) * .05);
  g.fillStyle = c[0]; g.beginPath(); g.moveTo(0, -7); g.lineTo(5, 0); g.lineTo(0, 9); g.lineTo(-5, 0); g.closePath(); g.fill();
  g.fillStyle = c[1]; g.beginPath(); g.moveTo(0, -7); g.lineTo(5, 0); g.lineTo(0, 1); g.closePath(); g.fill(); g.beginPath(); g.moveTo(0, 9); g.lineTo(-5, 0); g.lineTo(0, 1); g.closePath(); g.fill();
  g.strokeStyle = 'rgba(60,40,40,.6)'; g.lineWidth = .5; g.beginPath(); g.moveTo(0, -7); g.lineTo(0, 9); g.moveTo(-5, 0); g.lineTo(5, 0); g.stroke(); g.restore();
  g.strokeStyle = 'rgba(80,60,60,.55)'; g.lineWidth = .5; g.beginPath(); g.moveTo(kx, ky + 8); for (let i = 1; i <= 8; i++) g.lineTo(kx - 1 + Math.sin(t * 2.4 + i) * 1.6, ky + 8 + i * 2.6); g.stroke();
  for (let i = 0; i < 3; i++) ell(g, kx - 1 + Math.sin(t * 2.4 + 3 + i * 2) * 1.6, ky + 14 + i * 6, 1.2, .7, i % 2 ? c[1] : c[0]); }

// a parasol (striped) over someone lounging, and a little table with a drink
export function parasol(g, x, y, t = 0, c = ['#f4ece0', '#2f4a6a']) { g.strokeStyle = '#6a5a4a'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 34); g.stroke();
  for (let i = 0; i < 8; i++) { const a0 = Math.PI + i / 8 * Math.PI, a1 = Math.PI + (i + 1) / 8 * Math.PI; g.fillStyle = c[i % 2]; g.beginPath(); g.moveTo(x, y - 40); g.lineTo(x + Math.cos(a0) * 20, y - 32 + Math.sin(a0) * 4 + Math.sin(t + i) * .3); g.lineTo(x + Math.cos(a1) * 20, y - 32 + Math.sin(a1) * 4); g.closePath(); g.fill(); }
  ell(g, x, y - 41, 1.4, 1.4, '#6a5a4a'); }
// a camera's flash, a soft white burst that fades
export function flash(g, x, y, k) { if (k <= 0) return; const R = g.createRadialGradient(x, y, 0, x, y, 26); R.addColorStop(0, `rgba(255,255,255,${.95 * k})`); R.addColorStop(.3, `rgba(255,250,235,${.45 * k})`); R.addColorStop(1, 'rgba(255,250,235,0)'); g.fillStyle = R; g.fillRect(x - 26, y - 26, 52, 52); }

// a guitar in someone's hands (at their hip) and its open case on the ground before them, with a few coins in it
export function guitar(g, x, y, f = 1, t = 0, strum = 0) { g.save(); g.translate(x, y - 13); g.scale(f, 1); g.rotate(-.5 + Math.sin(strum) * .03);
  ell(g, 0, 0, 4.4, 3.6, '#b8743a'); ell(g, 3.4, -.4, 3.2, 2.8, '#b8743a'); ell(g, 1.2, 0, 1.1, 1.1, '#3a2418'); g.fillStyle = '#5a3a22'; g.fillRect(5, -1, 9, 1.6); g.fillRect(13.4, -1.6, 2.4, 2.8); g.restore(); }
export function guitarCase(g, x, y, coins = 3) { shadow(g, x, y + 1, 9, 2.2); g.fillStyle = '#2a2224'; g.beginPath(); g.ellipse(x - 3, y - 1, 5.4, 3, 0, 0, P2); g.ellipse(x + 3.6, y - 1, 3.8, 2.4, 0, 0, P2); g.fill(); g.fillStyle = '#8a2a3a'; g.beginPath(); g.ellipse(x - 3, y - 1.4, 4.4, 2.2, 0, 0, P2); g.ellipse(x + 3.6, y - 1.4, 2.8, 1.6, 0, 0, P2); g.fill();
  for (let i = 0; i < Math.min(9, coins); i++) ell(g, x - 5 + (i * 2.7) % 9, y - 2 + (i % 2) * 1, .9, .6, i % 3 ? '#e6c56a' : '#d8d4cc'); }
// music rising (the busker, the van)
export function notes(g, x, y, t, c = '#6a4a5a') { for (let i = 0; i < 2; i++) { const k = (t * .5 + i / 2) % 1; g.save(); g.globalAlpha = (1 - k) * .8; g.fillStyle = c; g.font = '7px Georgia'; g.fillText(i ? '♪' : '♫', x + 4 + k * 8 + Math.sin(t * 2 + i) * 2, y - 30 - k * 20); g.restore(); } }

// a party on the grass: a cloth-covered table with a cake (candles lit, or a mortarboard on top for a graduation), balloons on strings
export function partyTable(g, x, y, t = 0, o = {}) { shadow(g, x, y + 1, 15, 3.4);
  g.fillStyle = '#efe6d8'; g.fillRect(x - 13, y - 9, 26, 3); g.fillStyle = '#fbf6ec'; g.beginPath(); g.moveTo(x - 14, y - 9); g.lineTo(x + 14, y - 9); g.lineTo(x + 15, y); g.lineTo(x - 15, y); g.closePath(); g.fill();
  g.fillStyle = 'rgba(200,180,150,.5)'; for (let i = 0; i < 5; i++) g.fillRect(x - 13 + i * 6.4, y - 6, .6, 6);
  ell(g, x, y - 10, 6, 2, '#f2e2d0'); g.fillStyle = '#f6d6dc'; g.fillRect(x - 5.5, y - 15, 11, 5); ell(g, x, y - 15, 5.5, 1.8, '#fff4f2');
  if (o.grad) { g.fillStyle = '#1e1c24'; g.beginPath(); g.moveTo(x - 4, y - 18); g.lineTo(x, y - 19.6); g.lineTo(x + 4, y - 18); g.lineTo(x, y - 16.6); g.closePath(); g.fill(); g.strokeStyle = '#d8b04a'; g.lineWidth = .5; g.beginPath(); g.moveTo(x, y - 18); g.lineTo(x + 3, y - 15); g.stroke(); }
  else for (let i = 0; i < 4; i++) { g.fillStyle = '#f6efe0'; g.fillRect(x - 3.6 + i * 2.4, y - 18, .7, 3); ell(g, x - 3.3 + i * 2.4, y - 18.6 + Math.sin(t * 9 + i) * .2, .6, 1, '#ffcf6a'); }
  for (const [dx, plate] of [[-9, 1], [9, 1]]) if (plate) ell(g, x + dx, y - 9.6, 2.4, .8, '#ffffff');
  const cs = o.colours || ['#f2a6b4', '#a8c8e6', '#f6d66a', '#b8e0c0', '#d8b8e8'];
  for (let i = 0; i < 5; i++) { const bx = x + 12 + (i - 2) * 3.2 + Math.sin(t * 1.2 + i) * 1.4, by = y - 34 - (i % 3) * 5 + Math.sin(t * 1.6 + i * 2) * 1;
    g.strokeStyle = 'rgba(90,80,80,.45)'; g.lineWidth = .4; g.beginPath(); g.moveTo(x + 13, y - 9); g.quadraticCurveTo(bx - 1, (by + y) / 2, bx, by + 4); g.stroke();
    ell(g, bx, by, 3.2, 3.8, cs[i % cs.length]); ell(g, bx - 1, by - 1.4, .9, 1.2, 'rgba(255,255,255,.6)'); } }

// a straw hat on the sand (or tumbling: a turn and a bounce), its ribbon trailing
export function hat(g, x, y, rot = 0, lift = 0, c = '#e8d4a0', rib = '#2f4a6a') { shadow(g, x, y + 1, 6 - lift * .1, 1.8);
  g.save(); g.translate(x, y - 2 - lift); g.rotate(rot); ell(g, 0, 0, 7, 2.4, c); ell(g, 0, -1.6, 3.6, 2.4, c); g.fillStyle = rib; g.fillRect(-3.6, -1.6, 7.2, 1); g.strokeStyle = rib; g.lineWidth = .6; g.beginPath(); g.moveTo(3.4, -1); g.quadraticCurveTo(7, 1, 9, 0); g.stroke(); g.restore(); }

// a double rainbow over everything, wide and faint, low over the far side of the view; k 0..1 (it comes and goes)
const BANDS = ['255,80,80', '255,160,70', '255,230,90', '120,210,110', '90,160,230', '150,110,220'];
export function rainbow(g, cx, cy, vw, vh, k) { if (k <= 0) return; const ox = cx + vw * .62, oy = cy + vh * 1.05, R = Math.max(vw, vh) * .82, w = R * .012;
  g.save(); g.globalCompositeOperation = 'screen';
  for (const [r0, a0, rev] of [[R, .16, false], [R * 1.12, .07, true]]) BANDS.forEach((c, i) => { const r = r0 + (rev ? i : (BANDS.length - 1 - i)) * w; g.strokeStyle = `rgba(${c},${(a0 * k).toFixed(3)})`; g.lineWidth = w * 1.15; g.beginPath(); g.arc(ox, oy, r, Math.PI * 1.08, Math.PI * 1.72); g.stroke(); });
  g.restore(); }
