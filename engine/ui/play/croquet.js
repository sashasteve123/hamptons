// Croquet on the lawn (GAMES): seen from above, the grass mown in stripes, white hoops in order and the striped peg.
// Drag back from your ball (a slingshot: the further, the harder), let go; or arrows to aim and hold Space for strength.
// Run the hoops in order; hit their ball (a roquet) for another stroke. They play their own ball between your turns.
// Ten strokes, a minute; the guide line is longer the better you play. Nothing is lost by a wide one.
import { PAL, ell, vignette, sunWash, label, figure, lookOf, shade } from './frame.js';

export function croquet(G) {
  const D = () => G.world.games?.croquet || {};
  const R = 9, FRICTION = 1.9;
  return {
    id: 'croquet', W: 960, H: 600, portrait: [420, 700], secs: 62,
    get title() { return D().title; }, get where() { return D().where; }, get help() { return D().help; },
    init(S) {
      const W = S.W, H = S.H, P = S.portrait, n = Math.max(3, Math.min(5, D().hoops || 4));
      // the course: hoops in a gentle loop, then the peg
      const pts = P ? [[.3, .72], [.7, .55], [.32, .36], [.68, .2], [.5, .5]] : [[.28, .66], [.5, .34], [.72, .66], [.86, .3], [.5, .52]];
      S.hoops = pts.slice(0, n).map(([x, y], i) => { const nx = pts[i + 1] || pts[0], a = Math.atan2(nx[1] * H - y * H, nx[0] * W - x * W); return { x: x * W, y: y * H, a: i === 0 ? -Math.PI / 2 : a, w: 44, done: false, them: false }; });
      S.peg = { x: W * (P ? .5 : .5), y: H * (P ? .1 : .14) };
      S.me = { x: W * (P ? .3 : .14), y: H * (P ? .86 : .86), vx: 0, vy: 0, c: '#2e5a9a', next: 0, prev: null };
      S.them = { x: W * (P ? .55 : .2), y: H * (P ? .9 : .9), vx: 0, vy: 0, c: '#c0283a', next: 0, prev: null };
      S.turn = 'me'; S.strokes = 0; S.max = D().strokes || 10; S.hooped = 0; S.roquets = 0; S.pegged = false; S.aimA = -Math.PI / 2; S.power = 0; S.charging = false; S.wait = 0; S.extra = 0;
      S.look = lookOf(G.me()); S.lookThem = S.ctx.partner ? lookOf(S.ctx.partner) : null; },
    step(S, dt) {
      const moving = [S.me, S.them].some(b => Math.hypot(b.vx, b.vy) > 2);
      for (const b of [S.me, S.them]) roll(S, b, dt);
      if (S.charging) { S.power = (S.power + dt * .9) % 2; }
      if (S.keys.ArrowLeft || S.keys.KeyA) S.aimA -= dt * 1.6; if (S.keys.ArrowRight || S.keys.KeyD) S.aimA += dt * 1.6;
      if (moving) return;
      if (S.turn === 'rolling') { S.turn = S.after; S.wait = .5; }
      if (S.turn === 'them' && (S.wait -= dt) <= 0) theirStroke(S);
    },
    over(S) { return S.pegged || (S.turn === 'me' && S.strokes >= S.max) || (S.turn === 'me' && S.me.next > S.hoops.length && S.pegged); },
    down(S, x, y) { if (S.turn !== 'me') return; S.drag = { x, y }; },
    move(S, x, y, pressed) { if (S.turn !== 'me') return; if (S.drag && pressed) { const dx = S.me.x - x, dy = S.me.y - y; S.aimA = Math.atan2(dy, dx); S.power = Math.min(1, Math.hypot(dx, dy) / (S.W < 600 ? 150 : 190)); } },
    up(S, x, y) { if (S.turn !== 'me' || !S.drag) return; const d = Math.hypot(S.me.x - x, S.me.y - y); S.drag = null; if (d < 12) { S.aimA = Math.atan2(y - S.me.y, x - S.me.x); return; } strike(S, S.aimA, S.power); },
    key(S, k, down) { if (S.turn !== 'me') return; if (k === 'Space' || k === 'Enter' || k === 'KeyE') { if (down) { S.charging = true; S.power = 0; } else if (S.charging) { S.charging = false; const p = S.power > 1 ? 2 - S.power : S.power; strike(S, S.aimA, Math.max(.08, p)); } } },
    score(S) { const n = S.hoops.length + 1, made = S.me.next + (S.pegged ? 1 : 0); return Math.min(1, made / n * .85 + S.roquets * .06 + (S.pegged ? .1 : 0) + Math.max(0, (S.max - S.strokes) / S.max) * .1 * (S.pegged ? 1 : 0)); },
    draw(g, S) { lawn(g, S); },
  };
  function strike(S, a, p) { if (p < .03) return; const sp = 40 + p * (S.W < 600 ? 600 : 720); /* a gentle tap is possible too */ S.me.vx = Math.cos(a) * sp; S.me.vy = Math.sin(a) * sp; S.strokes++; S.turn = 'rolling'; S.after = 'them'; S.hit = { at: S.t, a }; S.power = 0; G.sound?.ui?.('click'); S.extra = 0; }
  function theirStroke(S) { const b = S.them, tgt = b.next < S.hoops.length ? S.hoops[b.next] : S.peg; if (!S.ctx.partner && !S.solo) { S.turn = 'me'; return; }
    const lv = S.ctx.plevel ?? 4, fx = tgt.a != null ? Math.cos(tgt.a) : 0, fy = tgt.a != null ? Math.sin(tgt.a) : 0, along = (b.x - tgt.x) * fx + (b.y - tgt.y) * fy, lat = (b.x - tgt.x) * -fy + (b.y - tgt.y) * fx, round = tgt.a != null && (Math.abs(lat) > 13 || along > -12); // line up in front of the hoop, then through it
    const ax = round ? tgt.x - fx * 50 : tgt.x + fx * 34, ay = round ? tgt.y - fy * 50 : tgt.y + fy * 34, a = Math.atan2(ay - b.y, ax - b.x) + (Math.random() - .5) * (.45 - lv * .035), d = Math.hypot(ax - b.x, ay - b.y), sp = Math.min(760, d * FRICTION * (.9 + Math.random() * .25));
    b.vx = Math.cos(a) * sp; b.vy = Math.sin(a) * sp; S.turn = 'rolling'; S.after = 'me'; S.theirHit = S.t; G.sound?.ui?.('click'); }
  function roll(S, b, dt) {
    const sp = Math.hypot(b.vx, b.vy); if (sp < 2) { b.vx = b.vy = 0; return; }
    const nx = b.x + b.vx * dt, ny = b.y + b.vy * dt;
    // hoops: the posts are solid; the gap between them is the hoop
    for (const h of S.hoops) { const px = Math.cos(h.a + Math.PI / 2) * h.w / 2, py = Math.sin(h.a + Math.PI / 2) * h.w / 2;
      for (const [qx, qy] of [[h.x + px, h.y + py], [h.x - px, h.y - py]]) { const d = Math.hypot(nx - qx, ny - qy); if (d < R + 1.5) { const ux = (nx - qx) / d, uy = (ny - qy) / d, dot = b.vx * ux + b.vy * uy; if (dot < 0) { b.vx -= 2 * dot * ux * .8; b.vy -= 2 * dot * uy * .8; G.sound?.ui?.('click'); } } }
      // through it: crossing the hoop's line between the posts, the right way
      const i = S.hoops.indexOf(h);
      if (b.next === i && b === S.me) { const fx0 = Math.cos(h.a), fy0 = Math.sin(h.a), along = (b.x - h.x) * fx0 + (b.y - h.y) * fy0, lat0 = (b.x - h.x) * -fy0 + (b.y - h.y) * fx0, fwd = b.vx * fx0 + b.vy * fy0; // forgiving: a ball running at its hoop is drawn gently into it
        if (along > -60 && along < 0 && Math.abs(lat0) < h.w * .9 && fwd > 25) { const k = (5 + (S.ctx.level || 0) * .4) * dt * lat0; b.vx -= -fy0 * k * 3; b.vy -= fx0 * k * 3; } }
      if (b.next === i) { const fx = Math.cos(h.a), fy = Math.sin(h.a), s0 = (b.x - h.x) * fx + (b.y - h.y) * fy, s1 = (nx - h.x) * fx + (ny - h.y) * fy, lat = Math.abs((nx - h.x) * -fy + (ny - h.y) * fx);
        if (s0 < 0 && s1 >= 0 && lat < h.w / 2 - 2) { b.next++; if (b === S.me) { S.hooped++; S.extra++; S.call(pick(D().calls?.hoop), h.x, h.y - 30, 'great'); G.sound?.ui?.('chime'); S.after = 'me'; S.strokes = Math.max(0, S.strokes - 1); } else S.call(pick(D().calls?.theirs), h.x, h.y - 30); } } }
    // the peg, once the hoops are done
    { const d = Math.hypot(nx - S.peg.x, ny - S.peg.y); if (d < R + 8) { const ux = (nx - S.peg.x) / d, uy = (ny - S.peg.y) / d, dot = b.vx * ux + b.vy * uy; if (dot < 0) { b.vx -= 2 * dot * ux * .7; b.vy -= 2 * dot * uy * .7; } if (b === S.me && b.next >= S.hoops.length && !S.pegged) { S.pegged = true; S.call(pick(D().calls?.peg), S.peg.x, S.peg.y - 34, 'great'); G.sound?.ui?.('chime'); } } }
    // the other ball: a roquet
    const o = b === S.me ? S.them : S.me, d = Math.hypot(nx - o.x, ny - o.y); if (d < R * 2) { const ux = (o.x - nx) / d, uy = (o.y - ny) / d, dot = b.vx * ux + b.vy * uy; if (dot > 0) { o.vx += dot * ux * .9; o.vy += dot * uy * .9; b.vx -= dot * ux * .9; b.vy -= dot * uy * .9; G.sound?.ui?.('click');
      if (b === S.me && !S.roqThis) { S.roqThis = true; S.roquets++; S.call(pick(D().calls?.roquet), o.x, o.y - 30, 'great'); S.after = 'me'; S.strokes = Math.max(0, S.strokes - 1); } } }
    b.x = Math.max(R, Math.min(S.W - R, nx)); b.y = Math.max(R, Math.min(S.H - R, ny)); if (b.x === R || b.x === S.W - R) b.vx *= -.6; if (b.y === R || b.y === S.H - R) b.vy *= -.6;
    const k = Math.exp(-FRICTION * dt); b.vx *= k; b.vy *= k; if (Math.hypot(b.vx, b.vy) < 6) { b.vx = b.vy = 0; if (b === S.me) S.roqThis = false; }
  }
  function lawn(g, S) {
    const W = S.W, H = S.H, t = performance.now() / 1000;
    const L = g.createLinearGradient(0, 0, 0, H); L.addColorStop(0, '#5e9a50'); L.addColorStop(1, '#6fae5c'); g.fillStyle = L; g.fillRect(0, 0, W, H);
    for (let k = 0; k < W; k += 64) { g.fillStyle = (k / 64) % 2 ? 'rgba(255,255,220,.07)' : 'rgba(30,60,20,.04)'; g.fillRect(k, 0, 64, H); }
    for (let k = 0; k < 120; k++) { const x = (k * 97.3) % W, y = (k * 57.1) % H; g.fillStyle = k % 3 ? 'rgba(40,80,30,.12)' : 'rgba(255,255,220,.1)'; g.fillRect(x, y, 1.4, 3); }
    // the border: a box hedge and white benches, a parasol's shade at a corner
    g.strokeStyle = 'rgba(255,255,250,.55)'; g.lineWidth = 2; g.strokeRect(14, 14, W - 28, H - 28);
    ell(g, W - 60, 60, 70, 46, 'rgba(30,50,25,.14)'); g.strokeStyle = '#3f6c3c'; g.lineWidth = 12; g.beginPath(); g.roundRect(0, 0, W, H, 14); g.stroke(); // a box hedge round the lawn, hydrangeas in its corners
    for (const [cx, cy] of [[16, 16], [W - 16, 16], [16, H - 16], [W - 16, H - 16]]) for (let j = 0; j < 9; j++) ell(g, cx + Math.cos(j * 2.4) * 9, cy + Math.sin(j * 2.4) * 7, 6, 5, j % 3 ? '#9ab8e8' : '#c4d4f0');
    // hoops (the next one ringed in gold), the peg
    S.hoops.forEach((h, i) => { const px = Math.cos(h.a + Math.PI / 2) * h.w / 2, py = Math.sin(h.a + Math.PI / 2) * h.w / 2, nextMe = S.me.next === i;
      if (nextMe) { g.save(); g.globalAlpha = .45 + Math.sin(t * 3) * .15; g.strokeStyle = PAL.gold; g.lineWidth = 2; g.beginPath(); g.arc(h.x, h.y, h.w * .9, 0, 7); g.stroke(); const fx = Math.cos(h.a), fy = Math.sin(h.a); g.setLineDash([4, 6]); g.beginPath(); g.moveTo(h.x - fx * 56, h.y - fy * 56); g.lineTo(h.x + fx * 30, h.y + fy * 30); g.stroke(); g.setLineDash([]); g.fillStyle = PAL.gold; g.beginPath(); g.moveTo(h.x + fx * 38, h.y + fy * 38); g.lineTo(h.x + fx * 28 - fy * 6, h.y + fy * 28 + fx * 6); g.lineTo(h.x + fx * 28 + fy * 6, h.y + fy * 28 - fx * 6); g.closePath(); g.fill(); g.restore(); } // which way to run it
      ell(g, h.x + 3, h.y + 4, h.w / 2 + 3, 5, 'rgba(20,40,10,.18)');
      g.strokeStyle = '#fffdf6'; g.lineWidth = 3.2; g.lineCap = 'round'; g.beginPath(); g.moveTo(h.x + px, h.y + py); g.quadraticCurveTo(h.x - Math.cos(h.a) * 4, h.y - Math.sin(h.a) * 4 - 14, h.x - px, h.y - py); g.stroke();
      label(g, S, String(i + 1), h.x - Math.cos(h.a) * 22, h.y - Math.sin(h.a) * 22, { size: 12, c: 'rgba(255,255,240,.75)' }); });
    ell(g, S.peg.x + 2, S.peg.y + 3, 6, 3, 'rgba(20,40,10,.2)'); ['#2e5a9a', '#c0283a', '#1d1a1c', '#e8c040'].forEach((c, k) => { g.fillStyle = c; g.fillRect(S.peg.x - 3, S.peg.y - 18 + k * 4.5, 6, 4.5); }); g.fillStyle = '#fffdf6'; g.fillRect(S.peg.x - 3, S.peg.y - 22, 6, 4);
    // the aim: a dotted guide, longer with skill
    if (S.turn === 'me') { const p = S.charging ? (S.power > 1 ? 2 - S.power : S.power) : S.power, len = 40 + (S.ctx.level || 0) * 14 + p * 140;
      g.save(); g.setLineDash([3, 7]); g.lineCap = 'round'; g.strokeStyle = 'rgba(255,250,235,.8)'; g.lineWidth = 2; g.beginPath(); g.moveTo(S.me.x, S.me.y); g.lineTo(S.me.x + Math.cos(S.aimA) * len, S.me.y + Math.sin(S.aimA) * len); g.stroke(); g.restore();
      if (p > .02) { g.fillStyle = 'rgba(70,52,52,.15)'; g.fillRect(S.me.x - 26, S.me.y + 18, 52, 5); g.fillStyle = PAL.gold; g.fillRect(S.me.x - 26, S.me.y + 18, 52 * p, 5); } }
    // the players: you by your ball, them by theirs, mallets in hand
    if (S.turn === 'me') figure(g, S.me.x - Math.cos(S.aimA) * 12 + Math.sin(S.aimA) * 24, S.me.y - Math.sin(S.aimA) * 12 - Math.cos(S.aimA) * 24 + 8, 1.25, { ...S.look, mallet: true, swing: S.hit && S.t - S.hit.at < .4 ? 1 : 0 });
    if (S.lookThem) figure(g, S.them.x + 24, S.them.y + 10, 1.2, { ...S.lookThem, mallet: true, swing: S.theirHit && S.t - S.theirHit < .4 ? 1 : 0 });
    for (const b of [S.them, S.me]) { ell(g, b.x + 3, b.y + 4, R, R * .6, 'rgba(20,40,10,.25)'); const Gr = g.createRadialGradient(b.x - 3, b.y - 3, 1, b.x, b.y, R); Gr.addColorStop(0, shade(b.c, 1.5)); Gr.addColorStop(1, b.c); g.fillStyle = Gr; g.beginPath(); g.arc(b.x, b.y, R, 0, 7); g.fill(); }
    sunWash(g, W, H, .2); vignette(g, W, H, .22);
    label(g, S, `${Math.max(0, S.max - S.strokes)} strokes · hoop ${Math.min(S.me.next + 1, S.hoops.length)}${S.me.next >= S.hoops.length ? ' · the peg' : ''}`, W / 2, H - 22, { size: 15, c: '#fffaf0', halo: 3, haloC: 'rgba(30,50,20,.35)' });
  }
}
const pick = L => (L && L.length ? L[Math.floor(Math.random() * L.length)] : '');
