// Behind the bar (GAMES): the back bar with its bottles under a soft mirror, the marble, the jigger, the tin, the glass.
// Choose a drink from the cards (or the order you were given), take each bottle it asks for (the next one glows), hold to
// pour to the gold line in the jigger and let go, then shake (tap fast, or wiggle) or stir (hold and circle), strain,
// top it, garnish it. A generous pour is never a failure, only a stronger drink. World data: world.games.cocktail.
import { PAL, ell, vignette, label, shade } from './frame.js';

let LAST = null;
export const lastRecipe = () => LAST;
export function cocktail(G) {
  const D = () => G.world.games?.cocktail || {};
  const B = id => D().bottles?.[id] || { n: id, c: '#eeeeee', glass: '#dddddd', label: '#888888' };
  function layout(S) { const W = S.W, H = S.H, P = S.portrait, ids = S.shelf;
    const per = P ? Math.ceil(ids.length / 2) : ids.length, bw = P ? (W - 40) / per : Math.min(96, (W * .64) / per);
    S.bot = ids.map((id, i) => { const row = P ? Math.floor(i / per) : 0, col = P ? i % per : i; return { id, x: (P ? 20 : 34) + bw * (col + .5), y: P ? 120 + row * 120 : 170, w: bw * .62 }; });
    S.jig = P ? { x: W * .3, y: 400 } : { x: 330, y: 390 }; S.tin = P ? { x: W * .62, y: 400 } : { x: 480, y: 380 }; S.glass = P ? { x: W * .84, y: 420 } : { x: 600, y: 410 };
    S.card = P ? { x: 16, y: 500, w: W - 32, h: H - 516 } : { x: 690, y: 214, w: 250, h: 360 }; }
  return {
    id: 'cocktail', W: 960, H: 600, portrait: [420, 720], secs: 70, ownClock: false,
    get title() { return D().title; }, get help() { return D().help; }, get where() { return ''; },
    init(S) { S.phase = S.ctx.recipe ? 'pick' : 'choose'; S.recipe = S.ctx.recipe || null; S.sel = 0; S.i = 0; S.pours = []; S.wrong = 0; S.frost = 0; S.fill = 0; S.tinFill = 0; S.glassFill = 0; S.garnish = false; S.anim = 0; S.tilt = 0;
      if (S.recipe) prep(S); else { S.shelf = Object.keys(D().bottles || {}).slice(0, 8); layout(S); } },
    step(S, dt) {
      S.anim = Math.max(0, S.anim - dt); const part = S.recipe?.parts?.[S.i];
      if (S.phase === 'pour') { const tgt = part[1], max = Math.max(75, tgt * 1.6); S.tilt += ((S.pressed || S.keys.Space || S.keys.Enter) ? 1 - S.tilt : -S.tilt) * Math.min(1, dt * 9); if (S.tilt > .6) { S.fill = Math.min(max, S.fill + dt * tgt / 1.35 * (S.tilt)); if (S.fill >= max) release(S); } }
      if (S.phase === 'shake') { S.frost = Math.max(0, S.frost - dt * .05); if (S.frost >= 1) { S.phase = 'strain'; S.anim = 1; S.call(pick(D().calls?.shaken), S.tin.x, S.tin.y - 110, 'great'); } }
      if (S.phase === 'stir') { if (S.pressed || S.keys.Space || S.keys.Enter) S.frost = Math.min(1, S.frost + dt * .42); if (S.frost >= 1) { S.phase = 'strain'; S.anim = 1; S.call(pick(D().calls?.stirred), S.tin.x, S.tin.y - 110, 'great'); } }
      if (S.phase === 'strain' && S.anim <= 0) { S.glassFill = S.tinFill; S.tinFill = 0; const tops = S.recipe.parts.filter(([id]) => B(id).top); S.phase = S.i < S.recipe.parts.length ? 'pick' : 'garnish'; }
      if (S.phase === 'served' && S.anim <= 0) S.end();
    },
    down(S, x, y) {
      if (S.phase === 'choose') { const k = cardAt(S, x, y); if (k != null) choose(S, k); return; }
      if (S.phase === 'pick') { const b = S.bot.find(b => Math.abs(x - b.x) < b.w * .8 && y > b.y - 110 && y < b.y + 20); if (b) take(S, b.id); return; }
      if (S.phase === 'shake') { S.frost = Math.min(1, S.frost + .085); S.anim = .12; G.sound?.ui?.('click'); }
      if (S.phase === 'garnish') garnish(S);
    },
    move(S, x, y, pressed) { if (S.phase === 'shake' && pressed) { S.frost = Math.min(1, S.frost + Math.min(.04, Math.abs(y - (S.lastY ?? y)) * .0016)); } if (S.phase === 'stir' && pressed) S.frost = Math.min(1, S.frost + Math.min(.03, Math.hypot(x - (S.lastX ?? x), y - (S.lastY ?? y)) * .0009)); S.lastX = x; S.lastY = y; },
    up(S) { if (S.phase === 'pour') release(S); },
    key(S, k, down) {
      if (S.phase === 'choose' && down) { const n = (D().recipes || []).length, cols = S.portrait ? 2 : 3; if (k === 'ArrowRight') S.sel = (S.sel + 1) % n; if (k === 'ArrowLeft') S.sel = (S.sel + n - 1) % n; if (k === 'ArrowDown') S.sel = Math.min(n - 1, S.sel + cols); if (k === 'ArrowUp') S.sel = Math.max(0, S.sel - cols); if (k === 'Space' || k === 'Enter') choose(S, S.sel); return; }
      if (!(k === 'Space' || k === 'Enter' || k === 'KeyE')) return;
      if (S.phase === 'pick' && down) take(S, S.recipe.parts[S.i][0]);
      else if (S.phase === 'pour' && !down) release(S);
      else if (S.phase === 'shake' && down) { S.frost = Math.min(1, S.frost + .085); S.anim = .12; }
      else if (S.phase === 'garnish' && down) garnish(S);
    },
    score(S) { const pr = S.pours.length ? S.pours.reduce((a, b) => a + b, 0) / S.pours.length : .4; return Math.max(0, Math.min(1, pr * .7 + (S.phase === 'served' || S.garnish ? .12 : 0) + (S.frost >= 1 || S.recipe?.method === 'build' ? .18 : S.frost * .15) - S.wrong * .06)); },
    close(S) { LAST = S.recipe; },
    draw(g, S) { bar(g, S); },
  };
  function prep(S) { const R = S.recipe, need = R.parts.map(p => p[0]), all = Object.keys(D().bottles || {}).filter(id => !need.includes(id));
    S.shelf = [...need, ...all.sort(() => Math.random() - .5)].slice(0, Math.max(6, need.length + 3)).sort(() => Math.random() - .5); layout(S); LAST = R; }
  function choose(S, k) { const R = (D().recipes || [])[k]; if (!R) return; S.recipe = R; prep(S); S.phase = 'pick'; S.say(R.desc || ''); G.sound?.ui?.('click'); }
  function take(S, id) { const part = S.recipe.parts[S.i]; if (!part) return; if (id !== part[0]) { S.wrong++; S.call(pick(D().calls?.wrong), S.W / 2, S.H * .44, 'miss'); return; }
    S.cur = id; S.fill = 0; S.tilt = 0; S.phase = 'pour'; G.sound?.ui?.('click'); }
  function release(S) { if (S.phase !== 'pour') return; const part = S.recipe.parts[S.i], tgt = part[1], e = (S.fill - tgt) / tgt, a = Math.abs(e);
    if (S.fill < 2) { S.tilt = 0; return; } // a little nudge, not a pour
    const q = a < .1 ? 1 : a < .25 ? .78 : a < .5 ? .5 : .32; S.pours.push(q);
    S.call(pick(a < .1 ? D().calls?.perfect : a < .25 ? D().calls?.good : e > 0 ? D().calls?.over : D().calls?.under), S.jig.x, S.jig.y - 120, a < .1 ? 'great' : 'good');
    const top = B(part[0]).top; if (top) S.glassFill += S.fill; else S.tinFill += S.fill; S.fill = 0; S.tilt = 0; S.i++; S.cur = null; G.sound?.ui?.('click');
    const nxt = S.recipe.parts[S.i];
    if (!nxt || B(nxt[0]).top && S.phase !== 'topping') { if (S.tinFill > 0 && !S.mixed) { S.mixed = true; S.phase = S.recipe.method === 'shake' ? 'shake' : S.recipe.method === 'stir' ? 'stir' : 'strain'; S.frost = 0; S.anim = S.phase === 'strain' ? .8 : 0; if (S.phase !== 'strain') S.say(S.phase === 'shake' ? 'Shake it: tap fast, press Space, or wiggle.' : 'Stir: hold and circle, or hold Space.'); return; } }
    S.phase = nxt ? 'pick' : 'garnish'; }
  function garnish(S) { S.garnish = true; S.phase = 'served'; S.anim = 1.6; G.sound?.ui?.('chime'); S.call(D().garnish?.[S.recipe.garnish] || '', S.glass.x, S.glass.y - 130, 'great'); }
  function cards(S) { const R = D().recipes || [], cols = S.portrait ? 2 : 3, w = S.portrait ? (S.W - 48) / 2 : 250, h = S.portrait ? 112 : 118, x0 = S.portrait ? 16 : (S.W - cols * w - (cols - 1) * 16) / 2, y0 = S.portrait ? 40 : 60;
    return R.map((r, i) => ({ r, i, x: x0 + (i % cols) * (w + 16), y: y0 + Math.floor(i / cols) * (h + 14), w, h })); }
  const cardAt = (S, x, y) => cards(S).find(c => x > c.x && x < c.x + c.w && y > c.y && y < c.y + c.h)?.i ?? null;
  function glassShape(g, kind, x, y, s, liquid, fill) { g.save(); g.translate(x, y); g.scale(s, s); const gl = 'rgba(225,238,244,.42)', edge = 'rgba(255,255,255,.85)'; g.lineWidth = 1.6; g.strokeStyle = edge;
    const F = Math.max(0, Math.min(1, fill));
    if (kind === 'martini' || kind === 'coupe') { const cup = kind === 'coupe' ? p => { g.beginPath(); g.moveTo(-34, -70); g.quadraticCurveTo(-30, -38, 0, -36); g.quadraticCurveTo(30, -38, 34, -70); p && g.closePath(); } : p => { g.beginPath(); g.moveTo(-36, -74); g.lineTo(0, -34); g.lineTo(36, -74); p && g.closePath(); };
      if (F > 0) { g.save(); cup(true); g.clip(); g.fillStyle = liquid; g.fillRect(-40, -36 - 38 * F, 80, 40); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(-40, -36 - 38 * F, 80, 2); g.restore(); }
      cup(false); g.fillStyle = gl; g.fill(); g.stroke(); g.beginPath(); g.moveTo(0, -36); g.lineTo(0, -4); g.stroke(); ell(g, 0, -2, 16, 3.4, gl); g.stroke(); }
    else { const [w, h] = kind === 'flute' ? [11, 70] : kind === 'highball' ? [20, 80] : [26, 44], top = kind === 'flute' ? -96 : -h - 2, bot = kind === 'flute' ? -26 : -2;
      if (F > 0) { g.fillStyle = liquid; g.fillRect(-w + 2, bot - (bot - top) * .92 * F, w * 2 - 4, (bot - top) * .92 * F); g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(-w + 2, bot - (bot - top) * .92 * F, w * 2 - 4, 2);
        if (kind === 'flute' || kind === 'highball') for (let k = 0; k < 6; k++) ell(g, -w * .6 + (k * 7.3 % (w * 1.2)), bot - ((performance.now() / 18 + k * 23) % ((bot - top) * .9 * F)), 1.2, 1.2, 'rgba(255,255,255,.7)'); }
      if (kind !== 'flute') for (let k = 0; k < (kind === 'rocks' ? 3 : 4); k++) { const iy = bot - 12 - k * (kind === 'rocks' ? 11 : 15), ix = -w * .45 + (k % 2) * w * .5; g.fillStyle = 'rgba(240,248,252,.55)'; g.fillRect(ix, iy, w * .55, 10); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = .8; g.strokeRect(ix, iy, w * .55, 10); } // ice
      g.fillStyle = gl; g.fillRect(-w, top, w * 2, bot - top); g.lineWidth = 1.6; g.strokeStyle = edge; g.strokeRect(-w, top, w * 2, bot - top); g.fillStyle = 'rgba(255,255,255,.45)'; g.fillRect(-w + 3, top + 4, 3, bot - top - 8); g.fillStyle = 'rgba(255,255,255,.75)'; g.fillRect(-w, bot - 3, w * 2, 3); if (kind === 'flute') { g.beginPath(); g.moveTo(0, -26); g.lineTo(0, -4); g.stroke(); ell(g, 0, -2, 14, 3, gl); g.stroke(); } }
    g.restore(); }
  function bottle(g, b, x, y, s, glow, tilt = 0) { g.save(); g.translate(x, y); g.rotate(tilt); g.scale(s, s); const c = b.glass;
    if (glow) { const G2 = g.createRadialGradient(0, -50, 4, 0, -50, 70); G2.addColorStop(0, 'rgba(255,214,130,.55)'); G2.addColorStop(1, 'rgba(255,214,130,0)'); g.fillStyle = G2; g.fillRect(-70, -120, 140, 140); }
    if (b.fruit) { ell(g, 0, -18, 22, 18, b.c); ell(g, -6, -24, 7, 4, 'rgba(255,255,255,.35)'); g.fillStyle = shade(b.c, .7); g.fillRect(-1, -38, 2, 6); g.restore(); return; }
    const Gb = g.createLinearGradient(-16, 0, 16, 0); Gb.addColorStop(0, shade(c, .7)); Gb.addColorStop(.4, shade(c, 1.15)); Gb.addColorStop(1, shade(c, .6)); g.fillStyle = Gb;
    g.beginPath(); g.moveTo(-15, 0); g.lineTo(-15, -58); g.quadraticCurveTo(-15, -70, -5, -76); g.lineTo(-5, -96); g.lineTo(5, -96); g.lineTo(5, -76); g.quadraticCurveTo(15, -70, 15, -58); g.lineTo(15, 0); g.closePath(); g.fill();
    g.fillStyle = b.label; g.fillRect(-14, -46, 28, 24); g.fillStyle = 'rgba(255,250,240,.85)'; g.fillRect(-11, -40, 22, 2); g.fillRect(-8, -34, 16, 1.4); g.fillStyle = '#d8b04a'; g.fillRect(-5, -100, 10, 6);
    g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(-11, -66, 4, 58); g.restore(); }
  function bar(g, S) {
    const W = S.W, H = S.H, t = performance.now() / 1000;
    // the back bar: a smoky mirror, warm light, a shelf
    const M = g.createLinearGradient(0, 0, 0, H * .55); M.addColorStop(0, '#3e2a26'); M.addColorStop(1, '#5a3e32'); g.fillStyle = M; g.fillRect(0, 0, W, H);
    for (let k = 0; k < 5; k++) { const x = W * (.1 + k * .2); g.save(); g.globalCompositeOperation = 'lighter'; const L = g.createRadialGradient(x, 30, 0, x, 30, 160); L.addColorStop(0, 'rgba(255,200,130,.22)'); L.addColorStop(1, 'rgba(255,200,130,0)'); g.fillStyle = L; g.fillRect(x - 160, 0, 320, 220); g.restore(); }
    g.fillStyle = 'rgba(255,240,220,.05)'; for (let k = 0; k < 8; k++) g.fillRect(k * W / 8 + 4, 8, 2, S.portrait ? 360 : 190);
    const shelfYs = S.portrait ? [124, 244] : [174, 262]; if (!S.portrait) for (let k = 0; k < 16; k++) { g.save(); g.globalAlpha = .55; glassShape(g, k % 3 ? 'coupe' : 'flute', 40 + k * 58, 262, .42, '#000', 0); g.restore(); } /* a row of glasses, catching the light */ for (const y of shelfYs) { g.fillStyle = '#7a5236'; g.fillRect(0, y, W, 8); g.fillStyle = '#5a3a26'; g.fillRect(0, y + 8, W, 4); }
    // the counter: marble, with a gold edge
    const cy = S.portrait ? 372 : 330, Mb = g.createLinearGradient(0, cy, 0, H); Mb.addColorStop(0, '#f2ece4'); Mb.addColorStop(1, '#e0d6c8'); g.fillStyle = Mb; g.fillRect(0, cy, W, H - cy);
    g.strokeStyle = 'rgba(160,150,140,.25)'; g.lineWidth = 1; for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo(k * 190 - 40, cy); g.bezierCurveTo(k * 190 + 40, cy + 60, k * 190 + 10, cy + 120, k * 190 + 90, H); g.stroke(); }
    g.fillStyle = PAL.gold; g.fillRect(0, cy - 3, W, 3);
    if (S.phase === 'choose') { // the cards
      g.fillStyle = 'rgba(20,10,8,.45)'; g.fillRect(0, 0, W, H);
      for (const c of cards(S)) { const on = c.i === S.sel; g.fillStyle = on ? '#fffdf6' : '#f8f0e2'; g.strokeStyle = on ? PAL.gold : 'rgba(201,160,90,.5)'; g.lineWidth = on ? 2.4 : 1; g.beginPath(); g.roundRect(c.x, c.y, c.w, c.h, 12); g.fill(); g.stroke();
        glassShape(g, c.r.glass, c.x + 34, c.y + c.h - 10, .62, c.r.colour, .8); label(g, S, c.r.n.replace(/^an? /i, ''), c.x + 66, c.y + 26, { size: 15, align: 'left' }); label(g, S, c.r.parts.map(p => B(p[0]).n).join(', '), c.x + 66, c.y + 50, { size: 12.5, align: 'left', body: true, weight: 400, c: PAL.ink2 });
        label(g, S, c.r.method === 'shake' ? 'shaken' : c.r.method === 'stir' ? 'stirred' : 'built', c.x + 66, c.y + 72, { size: 12, align: 'left', body: true, weight: 400, c: PAL.rose }); }
      label(g, S, 'What will it be?', W / 2, S.portrait ? 20 : 30, { size: 20, c: '#fbf0dc' }); return; }
    const need = S.phase === 'pick' ? S.recipe.parts[S.i]?.[0] : null;
    for (const b of S.bot) if (b.id !== S.cur) bottle(g, B(b.id), b.x, b.y, S.portrait ? .7 : .85, b.id === need);
    // the jigger, with the gold line
    const part = S.recipe.parts[S.i], tgt = part?.[1] || 30, max = Math.max(75, tgt * 1.6), J = S.jig;
    g.save(); g.translate(J.x, J.y); const jh = 70, jw = 26; g.fillStyle = '#d8d4cc'; g.beginPath(); g.moveTo(-jw, -jh); g.lineTo(jw, -jh); g.lineTo(9, 0); g.lineTo(-9, 0); g.fill(); const fy = -jh * Math.min(1, S.fill / max);
    if (S.fill > 0) { g.save(); g.beginPath(); g.moveTo(-jw + 2, -jh); g.lineTo(jw - 2, -jh); g.lineTo(8, -1); g.lineTo(-8, -1); g.clip(); g.fillStyle = B(S.cur || part?.[0]).c; g.fillRect(-jw, fy, jw * 2, -fy); g.restore(); }
    const ly = -jh * tgt / max; g.strokeStyle = PAL.gold; g.lineWidth = 2.4; g.beginPath(); g.moveTo(-jw - 6, ly); g.lineTo(jw + 6, ly); g.stroke(); g.fillStyle = '#c0bab0'; g.beginPath(); g.moveTo(-9, 0); g.lineTo(9, 0); g.lineTo(jw, jh * .5); g.lineTo(-jw, jh * .5); g.fill();
    g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(-jw + 6, -jh + 4, 4, jh - 8); g.restore();
    if (S.phase === 'pour' && S.cur) { const b = S.bot.find(x => x.id === S.cur); bottle(g, B(S.cur), J.x + 40 - S.tilt * 10, J.y - 110 + S.tilt * 6, S.portrait ? .7 : .85, false, -.3 - S.tilt * 1.6);
      if (S.tilt > .6) { g.strokeStyle = B(S.cur).c; g.lineWidth = 3; g.beginPath(); g.moveTo(J.x + 8, J.y - 118); g.quadraticCurveTo(J.x + 2, J.y - 100, J.x, J.y - 70 - fy * 0); g.stroke(); } }
    // the tin, shaking; frost on it
    const T = S.tin, shk = (S.phase === 'shake' && S.anim > 0) ? Math.sin(t * 60) * 6 : 0;
    g.save(); g.translate(T.x + shk, T.y + (S.phase === 'stir' ? 0 : shk * .4)); const Tg = g.createLinearGradient(-30, 0, 30, 0); Tg.addColorStop(0, '#a8a8a8'); Tg.addColorStop(.45, '#f2f2f0'); Tg.addColorStop(1, '#909090'); g.fillStyle = Tg;
    g.beginPath(); g.moveTo(-28, -96); g.lineTo(28, -96); g.lineTo(22, 0); g.lineTo(-22, 0); g.closePath(); g.fill(); if (S.frost > 0) { g.fillStyle = `rgba(255,255,255,${S.frost * .55})`; g.fill(); for (let k = 0; k < 24 * S.frost; k++) ell(g, -20 + (k * 13.7 % 40), -88 + (k * 31.3 % 84), 1.2, 1.6, 'rgba(255,255,255,.8)'); }
    if (S.phase === 'stir') { g.strokeStyle = '#c9a05a'; g.lineWidth = 2; const a = t * 6; g.beginPath(); g.moveTo(Math.cos(a) * 10, -40); g.lineTo(Math.cos(a) * 4 + 8, -140); g.stroke(); }
    g.restore();
    if (S.phase === 'shake' || S.phase === 'stir') { g.fillStyle = 'rgba(70,52,52,.15)'; g.fillRect(T.x - 40, T.y + 16, 80, 6); g.fillStyle = PAL.gold; g.fillRect(T.x - 40, T.y + 16, 80 * S.frost, 6); }
    // the glass
    const total = S.recipe.parts.reduce((a, p) => a + p[1], 0), gf = (S.glassFill + (S.phase === 'strain' ? S.tinFill * (1 - S.anim) : 0)) / total;
    glassShape(g, S.recipe.glass, S.glass.x, S.glass.y, S.portrait ? .9 : 1.15, S.recipe.colour, gf);
    if (S.garnish) { const gx = S.glass.x + 24, gy = S.glass.y - (S.recipe.glass === 'flute' ? 110 : S.recipe.glass === 'highball' ? 96 : 76); const k2 = S.recipe.garnish;
      if (k2 === 'olive') { g.strokeStyle = '#d8b04a'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(gx - 26, gy - 16); g.lineTo(gx - 6, gy + 20); g.stroke(); ell(g, gx - 14, gy + 4, 6, 5, '#6a8a3a'); ell(g, gx - 13, gy + 4, 2, 2, '#c8402a'); }
      else if (k2 === 'salt') { g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 4; g.beginPath(); g.moveTo(S.glass.x - 38, gy + 2); g.lineTo(S.glass.x + 38, gy + 2); g.stroke(); }
      else if (k2 === 'mint' || k2 === 'rosemary') { for (let k = 0; k < 4; k++) ell(g, gx - 4 + k * 3, gy - 6 - k * 5, 6, 3, '#4f8a3e', -.6 + k * .3); }
      else { const c = k2 === 'lime' ? '#a8d050' : k2 === 'cherry' ? '#b8102a' : k2 === 'orange' ? '#f0902a' : '#f2d040'; if (k2 === 'cherry') ell(g, gx - 8, gy, 6, 6, c); else { g.strokeStyle = c; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.arc(gx - 6, gy, 9, Math.PI * .9, Math.PI * 2.1); g.stroke(); } } }
    // the card: what it is, what's next
    const C = { ...S.card, h: Math.min(S.card.h, 128 + S.recipe.parts.length * (S.portrait ? 22 : 26)) }; g.fillStyle = 'rgba(255,252,244,.96)'; g.strokeStyle = 'rgba(201,160,90,.6)'; g.lineWidth = 1; g.beginPath(); g.roundRect(C.x, C.y, C.w, C.h, 14); g.fill(); g.stroke();
    label(g, S, S.recipe.n, C.x + 16, C.y + 26, { size: 18, align: 'left' });
    S.recipe.parts.forEach(([id, ml], k) => { const done = k < S.i, now2 = k === S.i && (S.phase === 'pick' || S.phase === 'pour'); label(g, S, `${done ? '✓' : now2 ? '›' : '○'}  ${B(id).n}${B(id).top ? ', to top' : ''}`, C.x + 16, C.y + 58 + k * (S.portrait ? 22 : 26), { size: 14.5, align: 'left', body: true, weight: now2 ? 700 : 400, c: done ? '#4f7f3f' : now2 ? PAL.ink : PAL.ink2 });
      label(g, S, `${ml} ml`, C.x + C.w - 16, C.y + 58 + k * (S.portrait ? 22 : 26), { size: 13, align: 'right', body: true, weight: 400, c: PAL.ink2 }); });
    const ny = C.y + 70 + S.recipe.parts.length * (S.portrait ? 22 : 26), m = S.recipe.method;
    label(g, S, `${S.phase === 'shake' || S.phase === 'stir' ? '›' : S.mixed ? '✓' : '○'}  ${m === 'shake' ? 'Shake hard' : m === 'stir' ? 'Stir till cold' : 'Build over ice'}`, C.x + 16, ny, { size: 14.5, align: 'left', body: true, weight: 400, c: PAL.ink2 });
    label(g, S, `${S.garnish ? '✓' : S.phase === 'garnish' ? '›' : '○'}  ${D().garnish?.[S.recipe.garnish] || 'Garnish'}`, C.x + 16, ny + (S.portrait ? 22 : 26), { size: 14.5, align: 'left', body: true, weight: S.phase === 'garnish' ? 700 : 400, c: S.phase === 'garnish' ? PAL.ink : PAL.ink2 });
    const hint = { pick: `Take the ${B(need || '').n}`, pour: 'Hold to pour, let go at the line', shake: 'Shake!', stir: 'Stir…', strain: 'Strain…', garnish: 'Tap to garnish', served: '' }[S.phase] || '';
    label(g, S, hint, W / 2 - (S.portrait ? 0 : 120), S.portrait ? 470 : 560, { size: 17, c: PAL.ink, halo: 3 });
    vignette(g, W, H, .2);
  }
}
const pick = L => (L && L.length ? L[Math.floor(Math.random() * L.length)] : '');
