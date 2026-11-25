// A rally on the grass (GAMES): the court from behind your own baseline, mown in stripes, the net, the hedges and the
// late sun. The ball comes over; a gold ring closes on it where you'll meet it; swing as it closes (tap, click, Space).
// Left and right (or where you tap) place your reply. The better your timing, the better the shot; a good shot past
// them is a winner. Misses are gentle: another ball comes. Your skill widens the window; theirs makes them steadier.
import { PAL, ell, vignette, sunWash, label, figure, lookOf, shade } from './frame.js';

export function tennis(G) {
  const D = () => G.world.games?.tennis || {};
  const proj = (S, u, v, z = 0) => { const top = S.H * .2, bot = S.H * .93, y = top + (bot - top) * v, w = S.W * (S.portrait ? .3 : .19) + (S.W * (S.portrait ? .46 : .36) - S.W * (S.portrait ? .3 : .19)) * v, k = .45 + .75 * v; return [S.W / 2 + u * w, y - z * k * 62, k]; };
  function serveBall(S, from) { // a ball from them to you
    const lv = S.ctx.plevel ?? 4, pace = 1.55 - Math.min(.45, (lv * .035 + S.rally * .025)), u0 = from ?? (S.them.u), u1 = Math.max(-.82, Math.min(.82, (Math.random() - .5) * (1.1 + lv * .05)));
    S.ball = { dir: 1, u0, u1, v0: .05, v1: .95, t: 0, T: pace, bounce: .72, h: .7 + Math.random() * .35 }; S.ring = null; S.swung = false; }
  function returnBall(S, q, aim) { // your reply, from where you met it
    const u1 = Math.max(-.85, Math.min(.85, aim * .75 + (Math.random() - .5) * (1 - q) * .6));
    S.ball = { dir: -1, u0: S.me.u, u1, v0: .95, v1: .06, t: 0, T: 1.25 - q * .3, bounce: .3, h: .65 + q * .25, q }; }
  return {
    id: 'tennis', W: 960, H: 600, portrait: [420, 680], secs: 36,
    get title() { return D().title; }, get where() { return D().where; }, get help() { return D().help; },
    init(S) { S.me = { u: 0, sw: 0, swT: 0 }; S.them = { u: 0, sw: 0 }; S.rally = 0; S.n = 0; S.sum = 0; S.winners = 0; S.best = 0; S.aim = 0; S.wait = .9; S.ball = null;
      const p = S.ctx.partner; S.lookMe = lookOf(G.me()); S.lookThem = p ? lookOf(p) : { skin: '#e8c4a4', hair: '#c8c8c0', body: '#fbf8f0' }; },
    step(S, dt) {
      const L = S.ctx.level || 0, win = { perfect: .075 + L * .007, good: .17 + L * .012 };
      S.me.swT = Math.max(0, S.me.swT - dt); S.them.swT = Math.max(0, (S.them.swT || 0) - dt);
      if (S.keys.ArrowLeft || S.keys.KeyA) S.aim = Math.max(-1, S.aim - dt * 3); else if (S.keys.ArrowRight || S.keys.KeyD) S.aim = Math.min(1, S.aim + dt * 3); else S.aim *= Math.pow(.2, dt);
      if (!S.ball) { if ((S.wait -= dt) <= 0) serveBall(S); return; }
      const B = S.ball; B.t += dt; const s = B.t / B.T;
      if (B.dir === 1) { // coming to you: run to it; the ring closes as it comes
        S.me.u += (B.u1 - S.me.u) * Math.min(1, dt * 4.2);
        if (!S.swung && B.t > B.T + win.good + .05) { S.swung = true; S.n++; S.rally = 0; S.call(pick(D().calls?.miss), S.W / 2, S.H * .58, 'miss'); S.ball = null; S.wait = 1; }
      } else { // going back: they run to it
        S.them.u += (B.u1 - S.them.u) * Math.min(1, dt * (2.4 + (S.ctx.plevel ?? 4) * .2));
        if (s >= 1) { const lv = S.ctx.plevel ?? 4, keep = Math.max(.35, Math.min(.96, .9 + lv * .015 - (B.q || .5) * .32 - Math.abs(B.u1) * .12));
          if (Math.random() < keep) { S.them.swT = .3; serveBall(S, B.u1); } else { S.winners++; S.rally++; S.call(pick(Math.random() < .5 ? D().calls?.winner : D().calls?.theirs), S.W / 2, S.H * .3, 'great'); S.ball = null; S.wait = 1.3; G.sound?.ui?.('chime'); } }
      }
    },
    down(S, x) { swing(S, x); }, key(S, k, down) { if (down && (k === 'Space' || k === 'Enter' || k === 'KeyE')) swing(S, null); },
    score(S) { if (!S.n) return .35; return Math.min(1, S.sum / S.n * .85 + Math.min(.2, S.winners * .05)); },
    draw(g, S) { court(g, S); },
  };
  function swing(S, x) {
    const B = S.ball; S.me.swT = .32; if (x != null) S.aim = Math.max(-1, Math.min(1, (x - S.W / 2) / (S.W * .3)));
    if (!B || B.dir !== 1 || S.swung) return; const L = S.ctx.level || 0, dtm = B.t - B.T, a = Math.abs(dtm), win = { perfect: .075 + L * .007, good: .17 + L * .012 };
    S.swung = true; S.n++; G.sound?.ui?.('click');
    if (a <= win.perfect) { S.sum += 1; S.rally++; S.call(pick(D().calls?.perfect), S.W / 2, S.H * .6, 'great'); returnBall(S, 1, S.aim); }
    else if (a <= win.good) { S.sum += .72; S.rally++; S.call(pick(D().calls?.good), S.W / 2, S.H * .6); returnBall(S, .62, S.aim); }
    else if (a <= win.good + .14 && dtm > -.4) { S.sum += .35; S.call(pick(dtm < 0 ? D().calls?.early : D().calls?.late), S.W / 2, S.H * .6); if (Math.random() < .6) returnBall(S, .25, S.aim * .5); else { S.call(pick(D().calls?.miss), S.W / 2, S.H * .52, 'miss'); S.ball = null; S.wait = 1; S.rally = 0; } }
    else { S.swung = false; S.n--; } // far too early: not a swing yet
    S.best = Math.max(S.best, S.rally);
  }
  function court(g, S) {
    const W = S.W, H = S.H, t = performance.now() / 1000;
    // the lawn round it, mown in stripes, and the hedges with the evening on them
    const sky = g.createLinearGradient(0, 0, 0, H * .2); sky.addColorStop(0, '#2f5a3a'); sky.addColorStop(1, '#3f6e44'); g.fillStyle = sky; g.fillRect(0, 0, W, H * .2);
    for (let k = 0; k < 9; k++) { ell(g, W * (k / 8), H * .16, W * .09, H * .07, k % 2 ? '#365f3c' : '#2e5534'); }
    for (let k = 0; k < 4; k++) { const x = W * (.12 + k * .26), c = ['#9ab8e8', '#f4c0d0', '#f8f4ee', '#c4b0e8'][k]; for (let j = 0; j < 7; j++) ell(g, x + Math.cos(j * 2.4) * 14, H * .17 + Math.sin(j * 1.7) * 6, 7, 5, j % 2 ? c : shade(c, .9)); }
    const lawn = g.createLinearGradient(0, H * .2, 0, H); lawn.addColorStop(0, '#5f9a50'); lawn.addColorStop(1, '#78b064'); g.fillStyle = lawn; g.fillRect(0, H * .19, W, H * .81);
    for (let k = 0; k < 14; k++) { const v0 = k / 14, v1 = (k + 1) / 14, [xa, ya] = proj(S, -2, v0), [xb, yb] = proj(S, -2, v1), [xc] = proj(S, 2, v1), [xd] = proj(S, 2, v0); if (k % 2) { g.fillStyle = 'rgba(255,255,230,.06)'; g.beginPath(); g.moveTo(xa, ya); g.lineTo(xd, ya); g.lineTo(xc, yb); g.lineTo(xb, yb); g.fill(); } }
    // the lines
    g.strokeStyle = 'rgba(255,255,250,.92)'; g.lineWidth = 2.2; const L = (u0, v0, u1, v1) => { const [a, b] = proj(S, u0, v0), [c, d] = proj(S, u1, v1); g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); };
    L(-1, 0, 1, 0); L(-1, 1, 1, 1); L(-1, 0, -1, 1); L(1, 0, 1, 1); L(-.78, 0, -.78, 1); L(.78, 0, .78, 1); L(-.78, .25, .78, .25); L(-.78, .75, .78, .75); L(0, .25, 0, .75);
    // them, beyond the net
    const them = proj(S, S.them.u, .04); figure(g, them[0], them[1], 1.15 * (S.portrait ? .9 : 1), { ...S.lookThem, racquet: true, swing: S.them.swT > 0 ? -1.6 + (.3 - S.them.swT) * 8 : -.4, hat: S.ctx.partner ? null : '#f4f0e6', step: t * 9 * (Math.abs(S.ball?.u1 - S.them.u) > .05 ? 1 : 0) });
    // the net
    const [nl, ny] = proj(S, -1.08, .5), [nr] = proj(S, 1.08, .5); g.fillStyle = 'rgba(30,40,30,.32)'; g.fillRect(nl, ny - 30, nr - nl, 30); g.strokeStyle = 'rgba(40,50,40,.25)'; g.lineWidth = .8; for (let x = nl; x < nr; x += 5) { g.beginPath(); g.moveTo(x, ny - 30); g.lineTo(x, ny); g.stroke(); } for (let y = ny - 30; y < ny; y += 5) { g.beginPath(); g.moveTo(nl, y); g.lineTo(nr, y); g.stroke(); }
    g.fillStyle = '#fffdf6'; g.fillRect(nl, ny - 32, nr - nl, 3.4); g.fillStyle = '#5a4a3a'; g.fillRect(nl - 3, ny - 34, 4, 36); g.fillRect(nr - 1, ny - 34, 4, 36); ell(g, (nl + nr) / 2, ny + 3, (nr - nl) / 2, 4, 'rgba(30,40,20,.12)');
    // the ball (and its shadow, and the ring that closes where you'll meet it)
    const B = S.ball; if (B) { const s = Math.min(1.25, B.t / B.T), v = B.v0 + (B.v1 - B.v0) * s, u = B.u0 + (B.u1 - B.u0) * s;
      const z = s < B.bounce ? B.h * Math.sin(Math.PI * s / B.bounce) * (1 - s * .3) + (B.dir === -1 && s < .1 ? .3 : 0) : .45 * Math.sin(Math.PI * Math.min(1, (s - B.bounce) / (1 - B.bounce + .12)));
      const [sx, sy, k] = proj(S, u, v), [bx, by] = proj(S, u, v, z);
      ell(g, sx, sy, 5 * k, 2.2 * k, 'rgba(30,40,20,.25)');
      if (B.dir === 1) { const [hx, hy, hk] = proj(S, B.u1, .95, .45), rem = Math.max(0, B.T - B.t), r = 8 * hk + rem * 70 * hk; g.save(); g.globalAlpha = Math.min(1, .25 + (1 - rem / B.T)); g.strokeStyle = '#e8c070'; g.lineWidth = 2.6; g.beginPath(); g.arc(hx, hy, Math.max(7 * hk, r), 0, 7); g.stroke(); g.strokeStyle = 'rgba(255,248,226,.7)'; g.lineWidth = 1; g.beginPath(); g.arc(hx, hy, 7 * hk, 0, 7); g.stroke(); g.restore(); }
      const G2 = g.createRadialGradient(bx - 2 * k, by - 2 * k, 1, bx, by, 6 * k); G2.addColorStop(0, '#fbffd8'); G2.addColorStop(1, '#d8e060'); g.fillStyle = G2; g.beginPath(); g.arc(bx, by, 5.2 * k, 0, 7); g.fill(); }
    // you, from behind
    const me = proj(S, S.me.u, 1.0); figure(g, me[0], me[1] + 6, 2.3 * (S.portrait ? .85 : 1), { ...S.lookMe, racquet: true, swing: S.me.swT > 0 ? 1.4 - (.32 - S.me.swT) * 9 : .5, step: Math.abs((S.ball?.u1 ?? S.me.u) - S.me.u) > .04 ? t * 10 : 0 });
    // the aim, a soft gold arrow
    if (Math.abs(S.aim) > .08) { g.save(); g.globalAlpha = .7; g.strokeStyle = PAL.gold; g.lineWidth = 2.4; g.beginPath(); g.moveTo(me[0], me[1] - 70); g.lineTo(me[0] + S.aim * 60, me[1] - 110); g.stroke(); g.restore(); }
    sunWash(g, W, H, .22); vignette(g, W, H, .26);
    label(g, S, S.rally > 1 ? `Rally ${S.rally}` : '', W - 70, 26, { size: 17, c: '#fffaf0', halo: 3, haloC: 'rgba(40,50,30,.35)' });
  }
}
const pick = L => (L && L.length ? L[Math.floor(Math.random() * L.length)] : '');
