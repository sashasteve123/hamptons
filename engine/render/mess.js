// TIDY: the things a lived-in room collects, drawn small and flat in the 3/4 view: a dress dropped where it came off,
// a shirt, a sweater, trousers, heels kicked off, loafers, a bikini, a damp towel, two glasses (one tipped), an ashtray,
// magazines fanned out, a hairdryer with its cord, an open suitcase spilling, a champagne bottle, records out of their
// sleeves, crumpled drafts. World-agnostic: what a thing is and whose colours it wears is world data (world.tidy.kinds);
// here are only the painters. Each is drawn about its foot (0, 0), a little rotated, and baked once into a sprite (the
// view copies it pixel for pixel like any piece of furniture), so a messy room costs nothing per frame.
import { hash, shade, rgba } from '../core/util.js';
import { sprite, ink, rrect, fillEll, vgradFill, hgradFill } from './paint.js';

const soft = (g, x, y, rx, ry, a = .16) => fillEll(g, x, y, rx, ry, `rgba(60,40,40,${a})`); // the little shade under a thing on the floor
function cloth(g, c, path, a = .55) { // a soft fabric shape: a shade under it, a gentle top-lit gradient, a seam
  g.save(); g.translate(.7, 1); g.fillStyle = 'rgba(60,40,40,.13)'; path(); g.fill(); g.restore();
  g.fillStyle = vgradFill(g, -6, 6, shade(c, 1.1), shade(c, .82)); path(); g.fill();
  g.strokeStyle = rgba(shade(c, .6), a); g.lineWidth = .35; path(); g.stroke(); }
function creases(g, c, lines, a = .45) { g.strokeStyle = rgba(shade(c, .66), a); g.lineWidth = .3; for (const [x0, y0, cx, cy, x1, y1] of lines) { g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(cx, cy, x1, y1); g.stroke(); } }

export const DRAW = {
  dress(g, c) { // laid flat where it was stepped out of: straps, bodice, a skirt in a soft heap
    cloth(g, c, () => { g.beginPath(); g.moveTo(-1.9, -5); g.lineTo(-1.3, -2.8); g.quadraticCurveTo(-2.6, -.4, -5.6, 3.4); g.quadraticCurveTo(-2, 5.2, .6, 4.2); g.quadraticCurveTo(3.4, 5.4, 5.8, 3); g.quadraticCurveTo(2.6, -.4, 1.3, -2.8); g.lineTo(1.9, -5); g.lineTo(1.1, -5); g.lineTo(.4, -3.1); g.lineTo(-.4, -3.1); g.lineTo(-1.1, -5); g.closePath(); });
    creases(g, c, [[-.4, -1.2, -1, 1.4, -2.2, 3.8], [.8, -.8, 1.6, 1.6, 2.8, 3.8], [-3.4, 3, -1.4, 2.6, .2, 3.6]]);
    g.fillStyle = 'rgba(255,255,255,.28)'; g.beginPath(); g.moveTo(-.9, -2.6); g.quadraticCurveTo(-1.8, 0, -3.6, 2.6); g.lineTo(-3, 2.8); g.quadraticCurveTo(-1.3, .2, -.5, -2.6); g.fill(); },
  shirt(g, c) { // a shirt shrugged off: the collar, a placket of buttons, both sleeves flung
    cloth(g, c, () => { g.beginPath(); g.moveTo(-3, -3); g.quadraticCurveTo(0, -4, 3, -3); g.lineTo(6.6, -1); g.lineTo(5.8, .8); g.lineTo(3.2, -.6); g.lineTo(3.4, 3.4); g.quadraticCurveTo(0, 4.2, -3.4, 3.4); g.lineTo(-3.2, -.4); g.lineTo(-5.4, 2.4); g.lineTo(-6.6, 1.2); g.closePath(); });
    g.fillStyle = shade(c, 1.12); g.beginPath(); g.moveTo(-1.6, -3.5); g.lineTo(0, -2.2); g.lineTo(1.6, -3.5); g.lineTo(.9, -3.9); g.lineTo(0, -3.1); g.lineTo(-.9, -3.9); g.fill();
    g.strokeStyle = rgba(shade(c, .6), .5); g.lineWidth = .3; g.beginPath(); g.moveTo(0, -2.2); g.lineTo(.2, 3.8); g.stroke(); for (let k = 0; k < 3; k++) fillEll(g, .5, -1.2 + k * 1.6, .22, .22, shade(c, .7)); },
  sweater(g, c) { // knitted, crumpled, one sleeve out
    cloth(g, c, () => { g.beginPath(); g.moveTo(-3.6, -2.6); g.quadraticCurveTo(0, -3.8, 3.6, -2.6); g.quadraticCurveTo(4.4, .4, 3.6, 3); g.quadraticCurveTo(0, 4, -3.6, 3); g.quadraticCurveTo(-4.4, .4, -3.6, -2.6); g.closePath(); g.moveTo(3.4, -2); g.quadraticCurveTo(6.8, -1.4, 7.4, 2); g.lineTo(6, 2.4); g.quadraticCurveTo(5.4, .2, 3.6, .4); });
    g.strokeStyle = rgba(shade(c, .72), .4); g.lineWidth = .25; for (let y = -2; y < 3; y += .9) { g.beginPath(); g.moveTo(-3.2, y); g.quadraticCurveTo(0, y + .5, 3.2, y); g.stroke(); }
    g.fillStyle = shade(c, .86); g.beginPath(); g.ellipse(0, -2.8, 1.6, .55, 0, 0, 7); g.fill(); },
  trousers(g, c) { // trousers stepped out of: two legs folded over at the knee
    cloth(g, c, () => { g.beginPath(); g.moveTo(-2.8, -4); g.lineTo(2.6, -4); g.lineTo(3, -.4); g.lineTo(5.8, 2.6); g.lineTo(4.4, 3.8); g.lineTo(.9, .6); g.lineTo(-.4, 4.4); g.lineTo(-2.4, 4.4); g.lineTo(-2.9, -.2); g.closePath(); });
    g.fillStyle = shade(c, .78); g.fillRect(-2.8, -4, 5.4, .8); g.strokeStyle = rgba(shade(c, .6), .5); g.lineWidth = .3; g.beginPath(); g.moveTo(0, -3.2); g.lineTo(.1, -.4); g.stroke(); },
  heels(g, c) { // a pair of stilettos, one fallen over
    for (const [dx, dy, r, down] of [[-1.8, 0, -.1, 0], [2, 1, .7, 1]]) { g.save(); g.translate(dx, dy); g.rotate(r); soft(g, .2, 1.3, 3, .7, .14);
      g.fillStyle = vgradFill(g, -1.4, 1, shade(c, 1.15), shade(c, .8)); g.beginPath(); g.moveTo(-2.8, .5); g.quadraticCurveTo(-2.9, -1.4, -1.1, -1.4); g.lineTo(2.3, -.3); g.quadraticCurveTo(3, .4, 2.3, .7); g.closePath(); g.fill();
      g.fillStyle = shade(c, .55); g.fillRect(-2.7, .5, .45, down ? .9 : 2); g.fillStyle = 'rgba(255,255,255,.45)'; g.fillRect(-1.3, -1.05, 2.2, .3); g.fillStyle = shade(c, .4); g.beginPath(); g.ellipse(-.6, -.9, 1.1, .35, 0, 0, 7); g.fill(); g.restore(); } },
  loafers(g, c) { // loafers or sneakers, toed off where he stood
    for (const [dx, dy, r] of [[-1.8, 0, -.25], [2, .9, .35]]) { g.save(); g.translate(dx, dy); g.rotate(r); soft(g, .3, .8, 2.8, .8, .15);
      g.fillStyle = vgradFill(g, -1.6, 1.2, shade(c, 1.12), shade(c, .76)); rrect(g, -2.6, -1.4, 5.2, 2.6, 1.2); g.fill(); g.fillStyle = shade(c, .5); g.beginPath(); g.ellipse(-.6, -.2, 1.4, .7, 0, 0, 7); g.fill();
      g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(-1.6, -1.2, 3, .3); g.restore(); } },
  bikini(g, c) { // a damp bikini: two triangles on a string, the bottom beside it
    g.strokeStyle = shade(c, .7); g.lineWidth = .3; g.beginPath(); g.moveTo(-4.2, -1.6); g.quadraticCurveTo(0, -.6, 4.2, -1.8); g.stroke();
    for (const sx of [-1.8, 1.8]) cloth(g, c, () => { g.beginPath(); g.moveTo(sx - 1.6, -1.2); g.lineTo(sx, -3.6); g.lineTo(sx + 1.6, -1.2); g.closePath(); }, .4);
    cloth(g, c, () => { g.beginPath(); g.moveTo(-2.6, 1.4); g.quadraticCurveTo(0, 2, 2.6, 1.4); g.lineTo(.4, 4); g.lineTo(-.4, 4); g.closePath(); }, .4);
    fillEll(g, 1.2, 3.4, 2.4, .5, 'rgba(160,190,210,.18)'); }, // still wet
  towel(g, c) { // a bath towel dropped in a heap, its striped hem showing
    cloth(g, c, () => { g.beginPath(); g.moveTo(-5.4, -2); g.quadraticCurveTo(-1, -4.4, 4.4, -2.6); g.quadraticCurveTo(6.4, .6, 4.8, 3.4); g.quadraticCurveTo(0, 4.6, -4.8, 3.2); g.quadraticCurveTo(-6.6, .6, -5.4, -2); g.closePath(); }, .35);
    creases(g, c, [[-3.6, -1.4, -1, 0, -2.4, 2.6], [1, -2.6, 2.4, 0, 1.2, 3], [-4.4, 1.4, 0, 2, 3.8, .8]], .5);
    g.fillStyle = shade(c, .72); g.beginPath(); g.moveTo(-4.8, 2.6); g.quadraticCurveTo(0, 3.8, 4.8, 2.8); g.lineTo(4.7, 3.3); g.quadraticCurveTo(0, 4.4, -4.8, 3.1); g.fill(); },
  glasses(g) { // two glasses, one with the last of something in it, one tipped over
    soft(g, .4, .7, 3.6, .8, .12);
    g.fillStyle = 'rgba(230,240,245,.8)'; g.beginPath(); g.moveTo(-3.2, -3.6); g.lineTo(-1.2, -3.6); g.lineTo(-1.8, -1.4); g.lineTo(-2.6, -1.4); g.fill(); g.fillStyle = 'rgba(230,190,120,.85)'; g.fillRect(-2.9, -3, 1.4, .8);
    g.fillStyle = 'rgba(230,240,245,.85)'; g.fillRect(-2.35, -1.4, .3, 1.3); g.fillRect(-3, -.2, 1.6, .35);
    g.save(); g.translate(2.2, -.3); g.rotate(1.35); g.fillStyle = 'rgba(230,240,245,.8)'; g.beginPath(); g.moveTo(-1, -2.4); g.lineTo(1, -2.4); g.lineTo(.4, -.4); g.lineTo(-.4, -.4); g.fill(); g.fillRect(-.15, -.4, .3, 1.2); g.fillRect(-.8, .7, 1.6, .3); g.restore();
    fillEll(g, 3.6, .6, 1.8, .45, 'rgba(200,150,90,.25)'); }, // a little spilt
  ashtray(g) { // a heavy glass ashtray, three ends in it, ash
    soft(g, .3, .5, 2.8, .7, .14); fillEll(g, 0, 0, 2.6, 1.1, 'rgba(200,214,220,.85)'); fillEll(g, 0, -.15, 1.8, .7, '#8a8a8e'); fillEll(g, 0, -.15, 1.5, .55, '#a8a49e');
    g.fillStyle = 'rgba(255,255,255,.6)'; g.fillRect(-2, -.7, 1.4, .25);
    for (const [x, r] of [[-.8, -.4], [.4, .3], [1.2, -.9]]) { g.save(); g.translate(x, -.2); g.rotate(r); g.fillStyle = '#f4f0e6'; g.fillRect(-.2, -1.6, .4, 1.6); g.fillStyle = '#d8a060'; g.fillRect(-.2, -1.6, .4, .4); g.restore(); } },
  magazines(g, c) { // three glossy magazines fanned out, a face on the top one
    const cs = [c || '#e8708e', '#f2ece2', '#2a4a7a'];
    cs.forEach((cc, i) => { g.save(); g.translate(-1.4 + i * 1.4, i * .4); g.rotate(-.5 + i * .45); soft(g, .4, .6, 3, .6, .1); g.fillStyle = vgradFill(g, -3, 3, shade(cc, 1.1), shade(cc, .86)); g.fillRect(-2.6, -3.2, 5.2, 6.4);
      g.fillStyle = 'rgba(255,255,255,.75)'; g.fillRect(-2.2, -2.8, 4.4, .8); if (i === 2) { fillEll(g, 0, .4, 1.4, 1.7, '#e8c4a8'); fillEll(g, 0, -.6, 1.6, 1, '#6a4028'); g.fillStyle = '#c8283a'; g.fillRect(-.4, 1.2, .8, .3); } g.restore(); }); },
  hairdryer(g, c) { // a hairdryer put down mid-blow-dry, its cord trailing off the edge
    g.strokeStyle = '#2a2628'; g.lineWidth = .35; g.beginPath(); g.moveTo(-1.6, .6); g.bezierCurveTo(-4, 1.6, -3, 4, -6, 4.6); g.stroke();
    g.fillStyle = vgradFill(g, -2.6, .6, shade(c, 1.2), shade(c, .78)); rrect(g, -1.4, -2.6, 5.6, 2.6, 1.2); g.fill();
    fillEll(g, 4.2, -1.3, .9, 1.3, shade(c, .6)); fillEll(g, 4.3, -1.3, .5, .9, '#3a3436');
    g.fillStyle = shade(c, .85); g.beginPath(); g.moveTo(-.6, -.2); g.lineTo(.8, -.2); g.lineTo(.2, 1.8); g.lineTo(-1, 1.8); g.fill(); g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(-.6, -2.3, 3.6, .35); },
  suitcase(g, c) { // open on the floor, lid thrown back, things spilling over the side
    soft(g, 0, 1.4, 8, 1.4, .18);
    g.fillStyle = shade(c, .8); rrect(g, -6.6, -10, 13.2, 6, 1); g.fill(); g.fillStyle = '#e8dcc8'; g.fillRect(-5.8, -9.3, 11.6, 4.6); g.fillStyle = rgba(shade(c, .55), .5); g.fillRect(-5.8, -7, 11.6, .35);
    g.fillStyle = vgradFill(g, -4.6, 1, shade(c, 1.08), shade(c, .8)); rrect(g, -7, -4.6, 14, 5.6, 1); g.fill(); g.fillStyle = '#efe6d6'; g.fillRect(-6.2, -4.2, 12.4, 1.8);
    ['#f7f3ec', '#cfdcea', '#e8c8d0', '#1d1a1c'].forEach((cc, i) => { g.fillStyle = cc; const x = -6 + i * 3.1; g.beginPath(); g.moveTo(x, -4.2); g.quadraticCurveTo(x + 1.8, -6.2 + (i % 2), x + 3.6, -4.2); g.lineTo(x + 3.2, -3); g.lineTo(x + .4, -3); g.fill(); });
    g.fillStyle = '#e8c8d0'; g.beginPath(); g.moveTo(6.4, -3.4); g.quadraticCurveTo(9.6, -2, 9, 1.6); g.lineTo(7.2, 1.8); g.quadraticCurveTo(7.4, -1, 5.8, -2); g.fill();
    g.fillStyle = shade(c, .6); g.fillRect(-7, .3, 14, .5); fillEll(g, 0, -10.2, 1.2, .4, '#d8b04a'); },
  bottle(g) { // a champagne bottle on its side, foil peeled, empty
    g.save(); g.rotate(-.2); soft(g, 0, 1, 5, .9, .14); g.fillStyle = hgradFill(g, -5, 5, '#2f4a32', '#1a2a1c'); rrect(g, -4.6, -1.3, 7, 2.6, 1.2); g.fill(); g.fillRect(2.2, -.7, 2.6, 1.4);
    g.fillStyle = '#d8b04a'; g.fillRect(3.6, -.85, 1.6, 1.7); g.fillStyle = '#f2ece2'; g.fillRect(-3, -1.1, 3, 2.2); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(-4.2, -1, 6, .35); g.restore(); },
  records(g) { // two records out of their sleeves, a sleeve face up
    g.save(); g.rotate(.2); soft(g, 0, .6, 6, .9, .12); g.fillStyle = '#e8c070'; g.fillRect(-6.4, -3.6, 6, 6); g.fillStyle = '#c8283a'; g.fillRect(-5.6, -2.8, 4.4, 2); g.fillStyle = '#1d1a1c'; g.fillRect(-5.6, -.4, 4.4, 1.4); g.restore();
    for (const [x, y] of [[1.6, -.6], [3.6, 1.2]]) { fillEll(g, x, y, 3, 1.4, '#141214'); g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = .2; g.beginPath(); g.ellipse(x, y, 2.2, 1, 0, 0, 7); g.stroke(); fillEll(g, x, y, .9, .4, '#e88a7a'); } },
  papers(g) { // drafts, crumpled and not: balls of paper and a page with three lines crossed out
    soft(g, 0, .8, 5, .8, .1); g.save(); g.rotate(-.3); g.fillStyle = '#f8f4e8'; g.fillRect(-4.6, -2.6, 4.4, 5.6); g.strokeStyle = 'rgba(40,40,60,.5)'; g.lineWidth = .2; for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(-4, -1.8 + k * 1.2); g.lineTo(-1, -1.8 + k * 1.2); g.stroke(); } g.beginPath(); g.moveTo(-4.2, -2); g.lineTo(-1, 1); g.stroke(); g.restore();
    for (const [x, y, r] of [[2, -.6, 1.4], [4, 1.2, 1.1], [1.2, 2, 1]]) { fillEll(g, x, y, r, r * .8, '#f2ece0'); g.strokeStyle = 'rgba(120,110,90,.5)'; g.lineWidth = .2; g.beginPath(); g.moveTo(x - r * .6, y); g.lineTo(x + r * .3, y - r * .4); g.moveTo(x, y + r * .4); g.lineTo(x + r * .5, y); g.stroke(); } },
  scarf(g, c) { // a silk scarf in a loose figure of eight
    g.strokeStyle = shade(c, .85); g.lineWidth = 1.6; g.lineCap = 'round'; g.beginPath(); g.moveTo(-5.4, 1); g.bezierCurveTo(-3, -3.6, 0, 3.6, 2, -1); g.bezierCurveTo(3.4, -3.6, 6, -1, 5, 2); g.stroke();
    g.strokeStyle = shade(c, 1.12); g.lineWidth = .8; g.beginPath(); g.moveTo(-5.2, .6); g.bezierCurveTo(-3, -3.4, 0, 3.2, 2, -1.3); g.stroke(); g.lineCap = 'butt'; },
};

// a sprite for one thing (kind, colours, seed for its turn): about 26 x 20 units, anchored at its foot; inked like furniture
export function paintMess(kind, c, seed = 1) {
  const f = DRAW[kind] || DRAW.dress, rot = kind === 'suitcase' ? (hash(seed, 3) - .5) * .12 : (hash(seed, 3) - .5) * 1.1, mirror = hash(seed, 7) < .5 ? -1 : 1, big = kind === 'suitcase';
  const sp = sprite(28, big ? 24 : 18, g => { g.translate(14, big ? 18 : 12); g.rotate(rot); if (kind !== 'magazines' && kind !== 'suitcase') g.scale(mirror, 1); f(g, c || '#efe3d2', seed); }, -14, big ? -18 : -12);
  ink(sp.c, { threshold: 200 }); return sp;
}
