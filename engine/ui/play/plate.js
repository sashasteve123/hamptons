// Plating (GAMES), building on ui/plating.js and the cook's counter: the dish you made, on a white plate with a blue
// band and a gold line, on linen. Set the food where it sits best (drag it), draw one sweep of sauce, tap to place a
// garnish (three or five look right), and wipe any drips off the rim. Judged gently: balance, a clean rim, restraint.
import { PAL, ell, vignette, sunWash, label, shade } from './frame.js';

export function plate(G) {
  const D = () => G.world.games?.plate || {};
  const STEPS = ['place', 'sauce', 'garnish', 'rim'];
  return {
    id: 'plate', W: 760, H: 560, portrait: [420, 600], secs: 60,
    get title() { return D().title; }, get help() { return D().help; }, get where() { return ''; },
    init(S) { const W = S.W, H = S.H; S.cx = W / 2; S.cy = H * (S.portrait ? .45 : .5); S.R = Math.min(W, H) * (S.portrait ? .4 : .38);
      S.food = { x: S.cx + (Math.random() - .5) * S.R * .5, y: S.cy + (Math.random() - .5) * S.R * .4 }; S.step = 0; S.sauce = []; S.stroke = null; S.garn = []; S.kind = 0;
      S.drips = Array.from({ length: 3 + Math.floor(Math.random() * 3) }, () => { const a = Math.random() * 6.283; return { a, on: true }; });
      S.dish = S.ctx.dish || {}; const lv = S.ctx.level || 0; S.kinds = (D().garnishes || []).filter(k => !k[3] || lv >= k[3]);
      const n = S.dish.sauce && D().sauces?.[S.dish.sauce] ? S.dish.sauce : 'default'; S.sauceC = D().sauces?.[n] || '#b8402a';
      S.btn = S.ctl(D().steps?.sauce ? `Next: ${D().steps.sauce}` : 'Next', b => next(S, b), true);
      S.kbtns = S.kinds.map((k, i) => { const b = S.ctl(k[1], () => { S.kind = i; S.kbtns.forEach((x, j) => x.classList.toggle('primary', j === i)); }); b.hidden = true; return b; });
      S.say(`${D().steps?.place || 'Set the food'}: drag it where it sits best.`); },
    step() {},
    down(S, x, y) { const st = STEPS[S.step];
      if (st === 'place' && Math.hypot(x - S.food.x, y - S.food.y) < S.R * .55) S.drag = [x - S.food.x, y - S.food.y];
      if (st === 'sauce' && !S.sauce.length) S.stroke = [[x, y]];
      if (st === 'garnish') { if (Math.hypot(x - S.cx, y - S.cy) < S.R * .98 && S.garn.length < 9) { S.garn.push({ x, y, k: S.kind, r: Math.random() * 6 }); G.sound?.ui?.('click'); if (S.garn.length === 3 || S.garn.length === 5) S.call(pick(D().calls?.garnish), x, y - 26); if (S.garn.length === 7) S.call(pick(D().calls?.busy), x, y - 26, 'miss'); } }
      if (st === 'rim') wipe(S, x, y); },
    move(S, x, y, pressed) { const st = STEPS[S.step]; if (!pressed) return;
      if (st === 'place' && S.drag) { S.food.x = clampR(S, x - S.drag[0], y - S.drag[1]).x; S.food.y = clampR(S, x - S.drag[0], y - S.drag[1]).y; }
      if (st === 'sauce' && S.stroke) { const l = S.stroke[S.stroke.length - 1]; if (Math.hypot(x - l[0], y - l[1]) > 4) S.stroke.push([x, y]); }
      if (st === 'rim') wipe(S, x, y); },
    up(S) { const st = STEPS[S.step]; S.drag = null; if (st === 'sauce' && S.stroke) { if (S.stroke.length > 3) { S.sauce = S.stroke; S.call(pick(D().calls?.sauce), S.stroke[S.stroke.length - 1][0], S.stroke[S.stroke.length - 1][1] - 24); } S.stroke = null; } },
    key(S, k, down) { if (!down) return; if (k === 'Space' || k === 'Enter') next(S, S.btn); const st = STEPS[S.step];
      if (st === 'place') { const d = 12; if (k === 'ArrowLeft') S.food.x -= d; if (k === 'ArrowRight') S.food.x += d; if (k === 'ArrowUp') S.food.y -= d; if (k === 'ArrowDown') S.food.y += d; Object.assign(S.food, clampR(S, S.food.x, S.food.y)); }
      if (st === 'sauce' && k === 'KeyE' && !S.sauce.length) { const a = Math.random() * 6.283, r = S.R * .55; S.sauce = Array.from({ length: 16 }, (_, i) => [S.cx + Math.cos(a + i * .09) * r, S.cy + Math.sin(a + i * .09) * r * .9]); }
      if (st === 'garnish' && k === 'KeyE' && S.garn.length < 5) { const a = S.garn.length * 2.4 + 1, r = S.R * .3; S.garn.push({ x: S.food.x + Math.cos(a) * r, y: S.food.y + Math.sin(a) * r * .8, k: S.kind, r: a }); }
      if (st === 'rim' && k === 'KeyE') for (const d of S.drips) d.on = false; },
    score(S) { // balance (food near the middle, a little off is fine), one sauce sweep of a good length, 3 or 5 garnishes off the rim, a clean rim
      const off = Math.hypot(S.food.x - S.cx, S.food.y - S.cy) / S.R, place = off < .12 ? 1 : off < .3 ? .85 : off < .5 ? .6 : .35;
      let len = 0; for (let i = 1; i < S.sauce.length; i++) len += Math.hypot(S.sauce[i][0] - S.sauce[i - 1][0], S.sauce[i][1] - S.sauce[i - 1][1]); const L = len / S.R, sauce = !S.sauce.length ? .45 : L > .6 && L < 2.6 ? 1 : L <= .6 ? .7 : .55;
      const n = S.garn.length, inner = S.garn.filter(g => Math.hypot(g.x - S.cx, g.y - S.cy) < S.R * .72).length, garn = (n === 3 || n === 5 ? 1 : n === 4 || n === 2 ? .75 : n === 0 ? .45 : n <= 7 ? .6 : .35) * (n ? .6 + .4 * inner / n : 1);
      const rim = 1 - S.drips.filter(d => d.on).length / Math.max(1, S.drips.length) * .7;
      return Math.min(1, place * .25 + sauce * .25 + garn * .25 + rim * .25 + (S.ctx.level || 0) * .008); },
    draw(g, S) { table(g, S); },
  };
  function clampR(S, x, y) { const dx = x - S.cx, dy = y - S.cy, d = Math.hypot(dx, dy), m = S.R * .5; return d > m ? { x: S.cx + dx / d * m, y: S.cy + dy / d * m } : { x, y }; }
  function wipe(S, x, y) { for (const d of S.drips) if (d.on) { const px = S.cx + Math.cos(d.a) * S.R * .9, py = S.cy + Math.sin(d.a) * S.R * .9 * .92; if (Math.hypot(x - px, y - py) < 26) { d.on = false; G.sound?.ui?.('click'); if (!S.drips.some(q => q.on)) S.call(pick(D().calls?.rim), px, py - 20, 'great'); } } }
  function next(S, b) { if (S.step >= STEPS.length - 1) { S.end(); return; } S.step++; const st = STEPS[S.step], w = D().steps || {};
    S.say({ sauce: `${w.sauce || 'Sauce'}: draw one sweep across the plate.`, garnish: `${w.garnish || 'Garnish'}: tap to place it. Three or five.`, rim: `${w.rim || 'The rim'}: wipe the drips away.` }[st]);
    S.kbtns.forEach(x => { x.hidden = st !== 'garnish'; }); if (st === 'garnish') S.kbtns[0]?.classList.add('primary');
    b.textContent = S.step >= STEPS.length - 1 ? (G.world.games?.plate?.send || 'Send it out') : `Next: ${w[STEPS[S.step + 1]] || ''}`; }
  function table(g, S) {
    const W = S.W, H = S.H, t = performance.now() / 1000;
    // linen on the pass, the warm kitchen light
    g.fillStyle = '#efe6d6'; g.fillRect(0, 0, W, H); g.strokeStyle = 'rgba(122,150,190,.28)'; g.lineWidth = 2; for (let k = 10; k < W; k += 22) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, H); g.stroke(); } for (let k = 10; k < H; k += 22) { g.beginPath(); g.moveTo(0, k); g.lineTo(W, k); g.stroke(); }
    const { cx, cy, R } = S;
    ell(g, cx + 8, cy + 12, R * 1.04, R * .96, 'rgba(60,40,30,.16)');
    const pg = g.createRadialGradient(cx - R * .3, cy - R * .35, 10, cx, cy, R); pg.addColorStop(0, '#ffffff'); pg.addColorStop(1, '#ebe6dd'); g.fillStyle = pg; g.beginPath(); g.ellipse(cx, cy, R, R * .92, 0, 0, 7); g.fill();
    g.strokeStyle = '#2e4a82'; g.lineWidth = 5; g.beginPath(); g.ellipse(cx, cy, R * .91, R * .91 * .92, 0, 0, 7); g.stroke(); g.strokeStyle = '#d8b04a'; g.lineWidth = 1.6; g.beginPath(); g.ellipse(cx, cy, R * .85, R * .85 * .92, 0, 0, 7); g.stroke();
    ell(g, cx, cy, R * .72, R * .66, 'rgba(240,236,228,.6)');
    // drips on the rim
    for (const d of S.drips) if (d.on) { const px = cx + Math.cos(d.a) * R * .9, py = cy + Math.sin(d.a) * R * .9 * .92; ell(g, px, py, 5, 3.6, S.sauceC, d.a); ell(g, px + 2, py + 2, 2.4, 1.8, S.sauceC); }
    // the sauce: a brushstroke, thick at the start, tapering
    const sw = S.stroke || S.sauce; if (sw.length > 1) { g.save(); g.lineCap = 'round'; g.lineJoin = 'round'; for (let i = 1; i < sw.length; i++) { const u = i / sw.length; g.strokeStyle = S.sauceC; g.lineWidth = (S.W < 600 ? 14 : 18) * (1 - u * .82) + 2; g.beginPath(); g.moveTo(sw[i - 1][0], sw[i - 1][1]); g.lineTo(sw[i][0], sw[i][1]); g.stroke(); }
      g.globalAlpha = .35; g.strokeStyle = '#ffffff'; g.lineWidth = 2; g.beginPath(); g.moveTo(sw[0][0] - 2, sw[0][1] - 4); for (let i = 1; i < sw.length * .6; i++) g.lineTo(sw[i][0] - 2, sw[i][1] - 4); g.stroke(); g.restore(); }
    // the food itself (the cook's own drawing of what you made)
    if (S.dish.draw) { g.save(); try { S.dish.draw(g, S.food.x, S.food.y, R / 100 * .82); } catch (e) { /* a dish that can't draw itself just doesn't */ } g.restore(); }
    else { ell(g, S.food.x, S.food.y, R * .3, R * .24, '#d8a060'); ell(g, S.food.x - R * .08, S.food.y - R * .08, R * .1, R * .06, 'rgba(255,255,255,.3)'); }
    if (STEPS[S.step] === 'place') { g.save(); g.globalAlpha = .35 + Math.sin(t * 3) * .15; g.strokeStyle = PAL.gold; g.setLineDash([4, 6]); g.lineWidth = 2; g.beginPath(); g.ellipse(S.food.x, S.food.y, R * .42, R * .36, 0, 0, 7); g.stroke(); g.restore(); }
    // the garnish
    for (const q of S.garn) { const k = S.kinds[q.k] || ['herb', '', '#5f9a4a'];
      if (k[0] === 'herb') { for (let j = 0; j < 3; j++) ell(g, q.x + Math.cos(q.r + j * 2.1) * 4, q.y + Math.sin(q.r + j * 2.1) * 3, 4.6, 2.2, j ? '#6aa84f' : '#4f8a3e', q.r + j * 2.1); ell(g, q.x, q.y, 1.4, 1.4, '#8ac060'); }
      else if (k[0] === 'flower') { for (let j = 0; j < 5; j++) ell(g, q.x + Math.cos(q.r + j * 1.256) * 3.6, q.y + Math.sin(q.r + j * 1.256) * 3.2, 3.4, 2.4, j % 2 ? '#f0a0bc' : '#e88aa8', q.r + j * 1.256); ell(g, q.x, q.y, 1.8, 1.8, '#f6d860'); }
      else if (k[0] === 'oil') { ell(g, q.x, q.y, 4.4, 3.4, 'rgba(200,176,64,.85)'); ell(g, q.x - 1.2, q.y - 1, 1.4, 1, 'rgba(255,255,255,.7)'); }
      else { g.fillStyle = '#e0b84a'; g.beginPath(); g.moveTo(q.x - 5, q.y - 2); g.lineTo(q.x + 3, q.y - 5); g.lineTo(q.x + 6, q.y + 2); g.lineTo(q.x - 2, q.y + 5); g.closePath(); g.fill(); g.fillStyle = 'rgba(255,250,220,.8)'; g.fillRect(q.x - 1, q.y - 2, 2, 1); } }
    sunWash(g, W, H, .14); vignette(g, W, H, .18);
    label(g, S, S.dish.name || '', W / 2, S.portrait ? H - 28 : 30, { size: 18 });
    STEPS.forEach((st, i) => label(g, S, `${i < S.step ? '✓' : i === S.step ? '›' : '○'} ${D().steps?.[st] || st}`, S.portrait ? 18 + i * 100 : 24, S.portrait ? 22 : 80 + i * 28, { size: S.portrait ? 12 : 14, align: 'left', body: true, weight: i === S.step ? 700 : 400, c: i <= S.step ? PAL.ink : PAL.ink2 }));
  }
}
const pick = L => (L && L.length ? L[Math.floor(Math.random() * L.length)] : '');
