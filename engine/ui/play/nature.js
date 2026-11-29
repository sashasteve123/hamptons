// NATURE's little games (in GAMES' frame, ui/play/frame.js): surfcasting off the ocean beach, crabbing off a dock, raking
// for clams, picking oysters and mussels on the flats, fishing from a rowboat on a pond, watching for birds through a pair
// of field glasses, making something at the craft bench, splitting wood. Each short, gentle and forgiving: no fail, only
// how it went. Each leaves what it got on its state (S.got: [{ id, lb, n }] from ctx.pool; S.noted: [bird ids]) for
// sim/nature.js to take home. World-agnostic: words in ctx.words (world.nature.games), what's about in ctx.pool.
import { PAL, ell, vignette, sunWash, label, figure, lookOf, shade } from './frame.js';
import { drawFish, drawFind } from '../../render/hobbies.js';
import { drawBird, drawCraft } from '../../render/nature.js';

const TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a);
const pickW = pool => { let s = 0; const w = pool.map(c => { const v = Math.pow(1 - (c.rare || 0), 1.6); s += v; return v; }); let r = Math.random() * s; for (let i = 0; i < pool.length; i++) { r -= w[i]; if (r <= 0) return pool[i]; } return pool[0]; };
const callOf = (S, game, k) => S.ctx.words?.[game]?.calls?.[k] || k;

export function natureGames(G) {
  const clock = G.clock;
  // the sky by the hour: dawn rose, noon blue, dusk gold, night ink
  function sky(g, W, H, top, bot) { const h = clock.hour(), [rise, set] = clock.sun(), dawn = Math.max(0, 1 - Math.abs(h - rise) / 1.6), dusk = Math.max(0, 1 - Math.abs(h - set) / 1.6), night = h < rise - 1 || h > set + 1;
    const c0 = night ? '#1a2440' : dawn > .2 ? '#e8c0c0' : dusk > .2 ? '#f2b878' : '#a8cce0', c1 = night ? '#2e3e62' : dawn > .2 ? '#f6dcc0' : dusk > .2 ? '#f8dca8' : '#d8ecf2';
    const s = g.createLinearGradient(0, top, 0, bot); s.addColorStop(0, c0); s.addColorStop(1, c1); g.fillStyle = s; g.fillRect(0, top, W, bot - top); return { night, warm: Math.max(dawn, dusk) }; }
  const water = (g, x, y, w, h, deep, light, t, n = 30) => { const s = g.createLinearGradient(0, y, 0, y + h); s.addColorStop(0, light); s.addColorStop(1, deep); g.fillStyle = s; g.fillRect(x, y, w, h); g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = 1.2; for (let i = 0; i < n; i++) { const xx = x + ((i * 97 + t * 14) % (w + 60)) - 30, yy = y + (i * 53) % h; g.beginPath(); g.moveTo(xx, yy); g.quadraticCurveTo(xx + 9, yy - 2, xx + 18, yy); g.stroke(); } };
  const fishCard = (g, S, c, lb, x, y) => { g.save(); g.globalAlpha = Math.min(1, S.cardT * 3); ell(g, x, y + 4, 120, 46, 'rgba(255,250,240,.85)'); if (c.crab || c.look?.claw) drawFish(g, c.look, x, y, 120); else if (c.look?.t) drawFind(g, c.look.t === 'steamer' ? { t: 'clam', c: '#ece4d6', c2: '#b8a890' } : { t: c.look.t, c: c.look.t === 'mussel' ? '#2a3a5a' : '#a8a898', c2: c.look.t === 'mussel' ? '#8aa0c8' : '#f2eee4' }, x, y, 2.2); else drawFish(g, c.look, x, y, 150); label(g, S, `${c.n}${lb ? ' · ' + lb + ' lb' : ''}`, x, y + 58, { size: 18, halo: 4 }); g.restore(); };
  const lb = (c, k = 1) => c.w ? Math.round((c.w[0] + (c.w[1] - c.w[0]) * Math.pow(Math.random(), 2.2) * k) * 10) / 10 : 0;

  // ---- surfcasting: swing back, let go; when the tip dips, set the hook; hold to reel, ease off when the line's tight ----
  const surf = () => ({ id: 'surf', W: 960, H: 560, portrait: [420, 700], secs: 50, get title() { return G.world.nature?.games?.surf?.title; }, get help() { return G.world.nature?.games?.surf?.help; },
    init(S) { S.ph = 'ready'; S.got = []; S.casts = 0; S.q = []; S.t0 = 0; S.look = lookOf(G.me(), '#5a6a7a'); },
    step(S, dt) { const now = S.t; if (S.ph === 'fly' && now - S.t0 > .9) { S.ph = 'wait'; S.t0 = now; S.biteAt = now + rnd(1.6, 4.4) * (S.ctx.pool.length ? 1 : 3); S.nib = 0; }
      if (S.ph === 'wait') { if (Math.random() < dt * .5) S.nib = now; if (now > S.biteAt) { if (!S.ctx.pool.length) { S.biteAt = now + 3; S.say('Nothing biting just now. The surf is beautiful anyway.'); } else { S.ph = 'bite'; S.t0 = now; S.sound?.('note'); } } }
      if (S.ph === 'bite' && now - S.t0 > .85 + S.ctx.level * .04) { S.ph = 'wait'; S.biteAt = now + rnd(2, 4); S.call(callOf(S, 'surf', 'late'), S.W * .6, S.H * .4, 'miss'); }
      if (S.ph === 'fight') { const pull = (Math.sin(now * 3.1 + S.seed) + 1) * .35 + (Math.random() < dt * 1.4 ? .5 : 0); S.ten = Math.max(0, S.ten + (S.pressed || S.keys.Space ? .9 : -1.2) * dt + pull * dt * .9); if (S.ten > 1) { S.ten = .55; S.prog = Math.max(0, S.prog - .18); S.call(callOf(S, 'surf', 'snap'), S.W * .5, S.H * .3, 'miss'); }
        if ((S.pressed || S.keys.Space) && S.ten < .9) S.prog += dt * (.24 + S.ctx.level * .012); if (S.prog >= 1) { const c = pickW(S.ctx.pool), w = lb(c, .5 + S.power * .7); S.got.push({ id: c.id, lb: w }); S.q.push(.5 + S.power * .3 + (S.hookQ || 0) * .2); S.ph = 'card'; S.card = { c, w }; S.cardT = 0; S.t0 = now; S.call(callOf(S, 'surf', 'land'), S.W * .5, S.H * .3, 'great'); S.sound?.('chime'); } }
      if (S.ph === 'card') { S.cardT += dt; if (now - S.t0 > 2.2) S.ph = 'ready'; } },
    down(S) { if (S.ph === 'ready') { S.ph = 'aim'; S.t0 = S.t; } else if (S.ph === 'bite') { S.ph = 'fight'; S.hookQ = 1 - (S.t - S.t0) / 1; S.ten = .3; S.prog = 0; S.seed = Math.random() * 9; S.call(callOf(S, 'surf', 'hook'), S.W * .6, S.H * .35, 'great'); } else if (S.ph === 'wait') { S.call(callOf(S, 'surf', 'early'), S.W * .6, S.H * .4, 'miss'); S.biteAt += 1.2; } },
    up(S) { if (S.ph === 'aim') { const u = ((S.t - S.t0) / 1.1) % 2; S.power = .2 + (u < 1 ? u : 2 - u) * .8; S.ph = 'fly'; S.t0 = S.t; S.casts++; if (S.power > .85) S.call(callOf(S, 'surf', 'far'), S.W * .55, S.H * .3, 'great'); } },
    key(S, k, d) { if (k === 'Space' || k === 'Enter' || k === 'KeyE') d ? this.down(S) : this.up(S); },
    score(S) { return S.got.length ? Math.min(1, S.got.length * .38 + S.q.reduce((a, b) => a + b, 0) / S.q.length * .4) : Math.min(.3, S.casts * .06); },
    draw(g, S) { const W = S.W, H = S.H, hz = H * (S.portrait ? .32 : .38), shore = H * (S.portrait ? .74 : .76), t = S.t; const L = sky(g, W, H, 0, hz);
      if (L.warm > .15 || L.night) { const sx = W * .74, R2 = g.createRadialGradient(sx, hz, 0, sx, hz, H * .5); R2.addColorStop(0, L.night ? 'rgba(240,240,255,.35)' : 'rgba(255,230,180,.9)'); R2.addColorStop(1, 'rgba(255,230,180,0)'); g.fillStyle = R2; g.fillRect(0, 0, W, hz); ell(g, sx, hz - 4, L.night ? 14 : 26, L.night ? 14 : 22, L.night ? '#f2f2ea' : '#fff2d0'); }
      water(g, 0, hz, W, shore - hz, L.night ? '#0e2236' : '#2e6a88', L.night ? '#2a3e5a' : '#6aa8c0', t, 40);
      if (L.warm > .15 || L.night) for (let i = 0; i < 40; i++) { const y = hz + 4 + i * (shore - hz) / 44, w2 = 10 + i * 2.2, a = (Math.sin(t * 3 + i * 1.7) + 1) / 2; g.fillStyle = L.night ? `rgba(230,235,255,${a * .35})` : `rgba(255,236,190,${a * .55})`; g.fillRect(W * .74 - w2 / 2 + Math.sin(t + i) * 6, y, w2, 1.6); } // the sun's road on the water
      for (let i = 0; i < 4; i++) { const gx = (i * 233 + t * 18) % (W + 60) - 30, gy = hz * (.3 + i * .12) + Math.sin(t + i) * 6; g.strokeStyle = 'rgba(60,60,70,.55)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(gx - 7, gy); g.quadraticCurveTo(gx - 3, gy - 4 - Math.sin(t * 6 + i) * 2, gx, gy); g.quadraticCurveTo(gx + 3, gy - 4 - Math.sin(t * 6 + i) * 2, gx + 7, gy); g.stroke(); } // gulls
      for (let k = 0; k < 4; k++) { const y = hz + (shore - hz) * (.35 + k * .17) + Math.sin(t * .8 + k) * 3; g.strokeStyle = `rgba(255,255,255,${.25 + k * .12})`; g.lineWidth = 2 + k; g.beginPath(); for (let x = 0; x <= W; x += 20) g.lineTo(x, y + Math.sin(x * .02 + t * 1.6 + k) * 3); g.stroke(); }
      const sg = g.createLinearGradient(0, shore, 0, H); sg.addColorStop(0, '#c8b690'); sg.addColorStop(.25, '#d8c6a0'); sg.addColorStop(1, '#ecdcba'); g.fillStyle = sg; g.fillRect(0, shore, W, H - shore);
      const fo = Math.sin(t * .9) * 8; g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.moveTo(0, shore - 4); for (let x = 0; x <= W; x += 24) g.lineTo(x, shore + fo * .5 + Math.sin(x * .03 + t) * 4); g.lineTo(W, shore + 10 + fo); for (let x = W; x >= 0; x -= 24) g.lineTo(x, shore + 8 + fo + Math.sin(x * .05 + t * 1.3) * 3); g.fill(); // the wash
      g.fillStyle = 'rgba(120,150,160,.18)'; g.fillRect(0, shore + 12 + fo, W, 10); for (let i = 0; i < 12; i++) ell(g, (i * 97) % W, shore + 40 + (i * 37) % (H - shore - 50), 4, 2.4, 'rgba(240,232,214,.8)'); // wet sand, a few shells
      const fx = W * .16, fy = H * .93; figure(g, fx, fy, S.portrait ? 2.2 : 2.6, { ...S.look, swing: S.ph === 'aim' ? -1.2 : .3 });
      // the rod and the line
      const sw = S.ph === 'aim' ? -Math.min(1, (S.t - S.t0) * 2) * .9 : S.ph === 'fight' ? .25 + Math.sin(t * 9) * .05 * S.ten : S.ph === 'bite' ? .45 : .15, rl = S.portrait ? 150 : 180, hx = fx + 14, hy = fy - 70, tx = hx + Math.cos(-1.1 + sw) * rl, ty = hy + Math.sin(-1.1 + sw) * rl;
      g.strokeStyle = '#2a2a2e'; g.lineWidth = 3; g.beginPath(); g.moveTo(hx, hy); g.lineTo(tx, ty); g.stroke();
      const dx = W * (.32 + (S.power || .5) * .55), dy = hz + (shore - hz) * .3; let bx = dx, by = dy;
      if (S.ph === 'fly') { const u = Math.min(1, (S.t - S.t0) / .9); bx = tx + (dx - tx) * u; by = ty + (dy - ty) * u - Math.sin(u * Math.PI) * 160; }
      if (S.ph === 'fight') { bx = dx - (dx - tx) * S.prog * .8; by = dy + Math.sin(t * 6) * 6; }
      if (['fly', 'wait', 'bite', 'fight'].includes(S.ph)) { g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 1; g.beginPath(); g.moveTo(tx, ty); g.quadraticCurveTo((tx + bx) / 2, Math.max(ty, by) - (S.ph === 'fight' ? 0 : 30 * (1 - (S.ten || 0))), bx, by); g.stroke(); if (S.ph !== 'fly') { const bob = S.ph === 'bite' ? 6 * Math.sin(t * 30) : S.nib && t - S.nib < .3 ? 3 : Math.sin(t * 2) * 2; ell(g, bx, by + bob, 5, 3, '#f2eee4'); ell(g, bx, by + bob - 2, 5, 2.4, '#d8283a'); } }
      if (S.ph === 'aim') { const u = ((S.t - S.t0) / 1.1) % 2, p = u < 1 ? u : 2 - u; g.strokeStyle = 'rgba(255,250,240,.5)'; g.lineWidth = 10; g.beginPath(); g.arc(fx, fy - 60, 70, -2.6, -.4); g.stroke(); g.strokeStyle = PAL.gold; g.beginPath(); g.arc(fx, fy - 60, 70, -2.6, -2.6 + p * 2.2); g.stroke(); }
      if (S.ph === 'fight') { const bw = Math.min(360, W * .7), x0 = (W - bw) / 2, y0 = H * .08; g.fillStyle = 'rgba(255,250,240,.85)'; g.fillRect(x0 - 6, y0 - 6, bw + 12, 34); g.fillStyle = 'rgba(80,160,100,.35)'; g.fillRect(x0 + bw * .3, y0, bw * .55, 10); g.fillStyle = S.ten > .85 ? '#c84a3a' : PAL.gold; g.fillRect(x0 + bw * Math.min(1, S.ten) - 3, y0 - 3, 6, 16); g.fillStyle = PAL.sea; g.fillRect(x0, y0 + 14, bw * S.prog, 6); label(g, S, 'tension · reel', W / 2, y0 + 36, { size: 13, c: PAL.ink2 }); }
      if (S.ph === 'card') fishCard(g, S, S.card.c, S.card.w, W * .6, H * .45);
      if (S.ph === 'ready') label(g, S, 'Hold, and let go to cast', W / 2, H * .12, { size: 18, halo: 4 });
      sunWash(g, W, H, L.warm * .25 + .06); vignette(g, W, H, .2); } });

  // ---- crabbing off the dock: wait for the twitch, draw the line up slowly, net it at the top ----
  const crab = () => ({ id: 'crab', W: 900, H: 560, portrait: [420, 700], secs: 45, get title() { return G.world.nature?.games?.crab?.title; }, get help() { return G.world.nature?.games?.crab?.help; },
    init(S) { S.ph = 'wait'; S.got = []; S.depth = 1; S.at = S.t + rnd(2, 4); S.grip = 1; S.cx = S.W * .5; S.tries = 0; },
    step(S, dt) { const now = S.t; if (S.ph === 'wait') { if (now > S.at && S.ctx.pool.length) { S.ph = 'on'; S.kind = pickW(S.ctx.pool); S.grip = 1; S.call(callOf(S, 'crab', 'nibble'), S.W * .5, S.H * .3); S.sound?.('note'); } }
      if (S.ph === 'on') { const hold = S.pressed || S.keys.Space || S.keys.ArrowUp; if (hold) { S.depth = Math.max(0, S.depth - dt * .32); S.grip -= dt * (.32 - S.ctx.level * .015) * (S.speed = Math.min(2, (S.speed || 0) + dt * 1.2)); } else { S.speed = Math.max(0, (S.speed || 0) - dt * 2); S.grip = Math.min(1, S.grip + dt * .22); }
        if (S.speed > 1.5 && Math.random() < dt * 3) S.call(callOf(S, 'crab', 'fast'), S.W * .5, S.H * .25, 'miss');
        if (S.grip <= 0) { S.ph = 'wait'; S.depth = 1; S.at = now + rnd(2, 4); S.tries++; S.call(callOf(S, 'crab', 'lost'), S.W * .5, S.H * .35, 'miss'); }
        else if (S.depth <= .04) { S.ph = 'top'; S.t0 = now; } }
      if (S.ph === 'top' && now - S.t0 > 1.3 + S.ctx.level * .05) { S.ph = 'wait'; S.depth = 1; S.at = now + rnd(2, 3.4); S.tries++; S.call(callOf(S, 'crab', 'miss'), S.W * .5, S.H * .35, 'miss'); }
      if (S.ph === 'card') { S.cardT += dt; if (now - S.t0 > 2) { S.ph = 'wait'; S.depth = 1; S.at = now + rnd(2.4, 4.2); } } },
    down(S) { if (S.ph === 'top') { S.got.push({ id: S.kind.id, n: 1 }); S.ph = 'card'; S.cardT = 0; S.t0 = S.t; S.call(callOf(S, 'crab', 'net'), S.W * .5, S.H * .3, 'great'); S.sound?.('chime'); } },
    key(S, k, d) { if (d && (k === 'Enter' || k === 'KeyE')) this.down(S); if (k === 'Space' && d && S.ph === 'top') this.down(S); },
    score(S) { return Math.min(1, S.got.length * .3 + (S.got.length ? .2 : 0) + Math.max(0, .1 - S.tries * .02)); },
    draw(g, S) { const W = S.W, H = S.H, t = S.t, dock = H * .8; water(g, 0, 0, W, dock, '#0e3a3a', '#3a7a6a', t, 24);
      for (let i = 0; i < 18; i++) { const x = (i * 131 + Math.sin(t * .6 + i) * 20) % W, y = (i * 71) % dock; g.fillStyle = 'rgba(200,255,220,.06)'; g.beginPath(); g.ellipse(x, y, 40, 10, .3, 0, TAU); g.fill(); } // light through the water
      for (let i = 0; i < 9; i++) { g.strokeStyle = `rgba(60,90,50,.5)`; g.lineWidth = 4; g.beginPath(); g.moveTo(40 + i * 110, dock); g.quadraticCurveTo(60 + i * 110 + Math.sin(t + i) * 14, dock - 80, 44 + i * 110, dock - 150 - (i % 3) * 30); g.stroke(); } // eelgrass
      const by = 40 + S.depth * (dock - 110), bx = S.cx + Math.sin(t * .7) * 6;
      g.strokeStyle = 'rgba(240,240,230,.8)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(S.cx, dock); g.lineTo(bx, by); g.stroke(); ell(g, bx, by, 10, 6, '#e8d0b0'); ell(g, bx + 3, by - 2, 5, 3, '#f2e4cc');
      if (S.ph === 'on' || S.ph === 'top') { const k = S.kind; g.save(); g.globalAlpha = .4 + .6 * (1 - S.depth); drawFish(g, k.look, bx, by + 16, 90 + (1 - S.depth) * 60); g.restore(); }
      else if (S.ph === 'wait' && S.at - t < 2) { const u = 1 - (S.at - t) / 2; g.save(); g.globalAlpha = u * .5; drawFish(g, (S.ctx.pool[0] || {}).look || { c: '#4a7aa8', claw: '#3a6ad0' }, bx - 120 + u * 110, by + 30, 70); g.restore(); }
      g.fillStyle = '#9a7a58'; g.fillRect(0, dock, W, H - dock); for (let x = 0; x < W; x += 60) { g.fillStyle = '#8a6a4a'; g.fillRect(x, dock, 2, H - dock); } g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(0, dock, W, 3);
      if (S.ph === 'top') { const u = Math.min(1, (t - S.t0) / .3); g.strokeStyle = '#c8c8c0'; g.lineWidth = 2; g.beginPath(); g.ellipse(S.cx + 70 * (1 - u), 70, 46, 18, 0, 0, TAU); g.stroke(); label(g, S, 'Now: the net!', W / 2, H * .5, { size: 22, halo: 5 }); }
      if (S.ph === 'on') { const bw = 200, x0 = W - bw - 30, y0 = 30; g.fillStyle = 'rgba(255,250,240,.85)'; g.fillRect(x0 - 6, y0 - 6, bw + 12, 26); g.fillStyle = S.grip > .4 ? PAL.grass : '#c8743a'; g.fillRect(x0, y0, bw * S.grip, 12); label(g, S, 'its grip', x0 + bw / 2, y0 + 30, { size: 13, c: PAL.ink2 }); }
      if (S.ph === 'card') fishCard(g, S, S.kind, 0, W * .5, H * .4); vignette(g, W, H, .3, '10,30,30'); } });

  // ---- clamming: drag the rake; the little holes bubble; tap to dig ----
  const rake = () => ({ id: 'rake', W: 900, H: 560, portrait: [420, 700], secs: 30, get title() { return G.world.nature?.games?.rake?.title; }, get help() { return G.world.nature?.games?.rake?.help; },
    init(S) { S.got = []; S.clams = []; const n = S.ctx.pool.length ? 14 : 3; for (let i = 0; i < n; i++) S.clams.push({ x: rnd(60, S.W - 60), y: rnd(S.H * .3, S.H - 50), kind: pickW(S.ctx.pool) || null, small: Math.random() < .25, dug: false, ph: Math.random() * 9 }); S.rx = S.W / 2; S.ry = S.H * .6; S.digs = []; S.miss = 0; },
    move(S, x, y, pressed) { S.rx = x; S.ry = y; if (pressed) for (const c of S.clams) if (!c.dug && Math.hypot(c.x - x, c.y - y) < 40 && !c.felt) { c.felt = S.t; S.sound?.('click'); } },
    down(S, x, y) { S.rx = x; S.ry = y; const c = S.clams.filter(c => !c.dug).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0]; S.digs.push({ x, y, t: S.t });
      if (c && Math.hypot(c.x - x, c.y - y) < 34 + S.ctx.level * 2) { c.dug = S.t; if (c.small) S.call(callOf(S, 'rake', 'small'), x, y - 30, 'miss'); else if (c.kind) { S.got.push({ id: c.kind.id, n: 1 }); S.call(callOf(S, 'rake', 'clink'), x, y - 30, 'great'); S.sound?.('note'); } } else { S.miss++; S.call(callOf(S, 'rake', 'nothing'), x, y - 30, 'miss'); } },
    key(S, k, d) { if (!d) return; const st = 30; if (k === 'ArrowLeft') S.rx -= st; if (k === 'ArrowRight') S.rx += st; if (k === 'ArrowUp') S.ry -= st; if (k === 'ArrowDown') S.ry += st; if (k === 'Space' || k === 'Enter') this.down(S, S.rx, S.ry); },
    score(S) { return Math.min(1, S.got.length / 8 + .1 - S.miss * .01); },
    draw(g, S) { const W = S.W, H = S.H, t = S.t; water(g, 0, 0, W, H * .26, '#5a8a98', '#8ab8c4', t, 12); g.fillStyle = 'rgba(255,255,255,.35)'; for (let x = 0; x < W; x += 26) g.fillRect(x, H * .26 + Math.sin(x * .05 + t) * 3, 18, 2);
      const sg = g.createLinearGradient(0, H * .26, 0, H); sg.addColorStop(0, '#8a8064'); sg.addColorStop(1, '#a89a78'); g.fillStyle = sg; g.fillRect(0, H * .27, W, H); g.fillStyle = 'rgba(255,255,255,.1)'; for (let y = H * .3; y < H; y += 18) { g.beginPath(); for (let x = 0; x <= W; x += 16) g.lineTo(x, y + Math.sin(x * .04 + y) * 3); g.lineTo(W, y + 3); g.lineTo(0, y + 3); g.fill(); } // ripples
      for (let i = 0; i < 30; i++) ell(g, (i * 137) % W, H * .3 + (i * 59) % (H * .7), 3, 2, 'rgba(240,236,224,.5)'); // broken shell
      for (const c of S.clams) { if (c.dug) { const u = Math.min(1, (t - c.dug) * 2); if (c.kind && !c.small) { g.save(); g.globalAlpha = 1 - Math.max(0, (t - c.dug - 1.2)); drawFind(g, { t: 'clam', c: c.kind.id === 'steamer' ? '#ece4d6' : '#e8e0d4', c2: '#7a4a8a' }, c.x, c.y - u * 20, 1.4); g.restore(); } continue; }
        const b = (Math.sin(t * 2 + c.ph) + 1) / 2; ell(g, c.x, c.y, 3.4, 2, '#3a3428'); if (b > .8) for (let k = 0; k < 3; k++) { g.strokeStyle = `rgba(255,255,255,${(1 - (b - .8) * 5) * .7})`; g.lineWidth = 1; g.beginPath(); g.arc(c.x + (k - 1) * 3, c.y - 4 - (b - .8) * 40 - k * 3, 2, 0, TAU); g.stroke(); }
        if (c.felt && t - c.felt < .8) { g.strokeStyle = `rgba(255,240,200,${1 - (t - c.felt) / .8})`; g.lineWidth = 2; g.beginPath(); g.arc(c.x, c.y, 12 + (t - c.felt) * 20, 0, TAU); g.stroke(); } }
      for (const d of S.digs) if (t - d.t < 1.4) { ell(g, d.x, d.y + 4, 22, 9, `rgba(60,50,36,${.5 * (1 - (t - d.t) / 1.4)})`); }
      g.save(); g.translate(S.rx, S.ry); g.strokeStyle = '#8a6a4a'; g.lineWidth = 5; g.beginPath(); g.moveTo(0, -10); g.lineTo(40, -120); g.stroke(); g.fillStyle = '#6a6e74'; g.fillRect(-26, -12, 52, 6); for (let i = -24; i <= 24; i += 6) { g.fillRect(i, -8, 2.4, 14); } g.restore();
      label(g, S, `${S.got.length} in the bucket`, W - 90, 30, { size: 16, halo: 4 }); vignette(g, W, H, .18); } });

  // ---- the flats at low tide (oysters) or the jetty rocks (mussels): tap the big ones, leave the small, mind the wave ----
  const shore = wid => ({ id: 'shore', W: 900, H: 560, portrait: [420, 700], secs: 26, get title() { return G.world.nature?.games?.shore?.title; }, get help() { return G.world.nature?.games?.shore?.help; },
    init(S) { S.got = []; S.items = []; S.wid = wid; S.wave = 0; S.waveAt = 5; S.bad = 0; const n = S.ctx.pool.length ? 20 : 4; for (let i = 0; i < n; i++) S.items.push({ x: rnd(50, S.W - 50), y: rnd(S.H * .25, S.H - 40), big: Math.random() < .6, rot: Math.random() * TAU, done: false, kind: pickW(S.ctx.pool) }); },
    step(S, dt) { if (S.t > S.waveAt) { S.wave = Math.min(1, S.wave + dt * .9); if (S.wave >= 1) { S.waveAt = S.t + rnd(4, 6); S.call(callOf(S, 'shore', 'wave'), S.W / 2, S.H * .2); } } else S.wave = Math.max(0, S.wave - dt * .6); },
    down(S, x, y) { const wy = S.H * (.15 + S.wave * .35); const c = S.items.filter(c => !c.done).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0]; if (!c || Math.hypot(c.x - x, c.y - y) > 40) return; if (c.y < wy) { S.call('Under the water', x, y - 24, 'miss'); return; }
      c.done = S.t; if (c.big && c.kind) { S.got.push({ id: c.kind.id, n: 1 }); S.call(callOf(S, 'shore', 'good'), x, y - 24, 'great'); S.sound?.('note'); } else { S.bad++; c.done = 0; c.back = S.t; S.call(callOf(S, 'shore', 'small'), x, y - 24, 'miss'); } },
    key(S, k, d) { if (d && (k === 'Space' || k === 'Enter')) { const c = S.items.find(c => !c.done && c.big); if (c) this.down(S, c.x, c.y); } },
    score(S) { return Math.min(1, S.got.length / 10 + .1 - S.bad * .03); },
    draw(g, S) { const W = S.W, H = S.H, t = S.t, mus = S.wid === 'mussel'; const sg = g.createLinearGradient(0, 0, 0, H); sg.addColorStop(0, mus ? '#6a6a64' : '#a89a78'); sg.addColorStop(1, mus ? '#8a8a80' : '#c8b896'); g.fillStyle = sg; g.fillRect(0, 0, W, H);
      if (!mus) { for (let i = 0; i < 9; i++) { const x = (i * 193 + 40) % W, y = H * .35 + (i * 89) % (H * .6), P = g.createLinearGradient(0, y - 20, 0, y + 20); P.addColorStop(0, 'rgba(190,220,232,.65)'); P.addColorStop(1, 'rgba(140,180,200,.35)'); g.fillStyle = P; g.beginPath(); g.ellipse(x, y, 70 + (i % 3) * 30, 16 + (i % 2) * 8, .1, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x - 30, y - 4, 40, 2); }
        for (let i = 0; i < 70; i++) { const x = (i * 131) % W, y = H * .3 + (i * 71) % (H * .7); g.strokeStyle = 'rgba(70,100,50,.5)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 4, y - 8, x + 2 + Math.sin(t + i) * 2, y - 14); g.stroke(); } }
      if (mus) for (let i = 0; i < 9; i++) { const x = (i * 173) % W, y = H * .3 + (i * 97) % (H * .6); ell(g, x, y, 90, 50, ['#7a7a74', '#6a6a66', '#8a8882'][i % 3]); ell(g, x - 20, y - 16, 40, 16, 'rgba(255,255,255,.12)'); for (let k = 0; k < 6; k++) ell(g, x - 50 + k * 18, y + 30, 10, 4, '#6a7a3a'); }
      else for (let i = 0; i < 40; i++) ell(g, (i * 131) % W, (i * 71) % H, 6, 3, 'rgba(70,90,50,.35)');
      for (const c of S.items) { if (c.done) continue; const s = c.big ? 2.1 : 1.2; g.save(); g.translate(c.x, c.y); g.rotate(c.rot * .3); drawFind(g, mus ? { t: 'mussel', c: '#1e2a44', c2: '#8aa0c8' } : { t: 'oyster', c: '#6e6a5c', c2: '#f2eee4' }, 0, 0, s); g.restore(); if (c.back && t - c.back < .8) { g.strokeStyle = `rgba(200,80,80,${1 - (t - c.back) / .8})`; g.lineWidth = 2; g.beginPath(); g.arc(c.x, c.y, 26, 0, TAU); g.stroke(); } }
      const wy = H * (.15 + S.wave * .35); const wg = g.createLinearGradient(0, 0, 0, wy + 20); wg.addColorStop(0, 'rgba(60,110,130,.9)'); wg.addColorStop(1, 'rgba(160,200,210,.55)'); g.fillStyle = wg; g.beginPath(); g.moveTo(0, 0); g.lineTo(W, 0); for (let x = W; x >= 0; x -= 20) g.lineTo(x, wy + Math.sin(x * .03 + t * 2) * 8); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 3; g.beginPath(); for (let x = 0; x <= W; x += 20) g.lineTo(x, wy + Math.sin(x * .03 + t * 2) * 8); g.stroke();
      label(g, S, `${S.got.length} picked`, W - 80, H - 24, { size: 16, halo: 4 }); vignette(g, W, H, .2); } });

  // ---- the rowboat on the pond: tap a rising ring to cast there; tap when the float goes under ----
  const row = () => ({ id: 'row', W: 900, H: 560, portrait: [420, 700], secs: 40, get title() { return G.world.nature?.games?.row?.title; }, get help() { return G.world.nature?.games?.row?.help; },
    init(S) { S.got = []; S.rings = []; S.nextRing = 1; S.fl = null; S.pads = Array.from({ length: 9 }, (_, i) => ({ x: rnd(40, S.W - 40), y: rnd(40, S.H * .7), r: rnd(18, 34), a: Math.random() * TAU })); S.look = lookOf(G.me(), '#c8a878'); },
    step(S, dt) { const now = S.t; if (now > S.nextRing && S.rings.length < 3) { S.rings.push({ x: rnd(80, S.W - 80), y: rnd(60, S.H * .62), t: now }); S.nextRing = now + rnd(1, 2.2); } S.rings = S.rings.filter(r => now - r.t < 2.8);
      if (S.fl) { if (S.fl.ph === 'wait' && now > S.fl.at) { if (!S.ctx.pool.length) { S.fl = null; S.say('Nothing biting. The pond is lovely anyway.'); } else { S.fl.ph = 'under'; S.fl.t = now; S.sound?.('note'); } } if (S.fl?.ph === 'under' && now - S.fl.t > .8 + S.ctx.level * .04) { S.call(callOf(S, 'row', 'late'), S.fl.x, S.fl.y - 30, 'miss'); S.fl = null; } if (S.fl?.ph === 'card' && now - S.fl.t > 2) S.fl = null; } },
    down(S, x, y) { if (S.fl?.ph === 'under') { const c = pickW(S.ctx.pool), w = lb(c, .6 + S.fl.q * .5); S.got.push({ id: c.id, lb: w }); S.fl = { ...S.fl, ph: 'card', t: S.t, c, w }; S.cardT = 0; S.call(callOf(S, 'row', 'strike'), x, y - 30, 'great'); S.sound?.('chime'); return; }
      if (S.fl?.ph === 'wait') { S.call(callOf(S, 'row', 'early'), S.fl.x, S.fl.y - 30, 'miss'); S.fl.at += 1; return; } if (S.fl) return;
      const r = S.rings.sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0], q = r ? Math.max(0, 1 - Math.hypot(r.x - x, r.y - y) / 80) : 0;
      S.fl = { x, y, ph: 'wait', at: S.t + rnd(.8, 2.6) * (q > .3 ? .7 : 1.6), q }; S.call(callOf(S, 'row', 'cast'), x, y - 20); },
    key(S, k, d) { if (d && (k === 'Space' || k === 'Enter')) { const r = S.rings[0]; this.down(S, S.fl ? S.fl.x : r ? r.x : S.W / 2, S.fl ? S.fl.y : r ? r.y : S.H / 3); } },
    score(S) { return Math.min(1, S.got.length * .3 + .1); },
    draw(g, S) { const W = S.W, H = S.H, t = S.t; const L = sky(g, W, 1, 0, 1); water(g, 0, 0, W, H, L.night ? '#0e1a24' : '#2e4a48', L.night ? '#1e2e3a' : '#5a7a6a', t, 18);
      for (let i = 0; i < 14; i++) { const x = i * 70 + (i % 3) * 14, h = 90 + (i % 4) * 30; g.fillStyle = 'rgba(16,36,26,.32)'; g.beginPath(); g.moveTo(x - 30, 0); g.lineTo(x, h); g.lineTo(x + 30, 0); g.fill(); } // the pines, upside down in the water
      const gl = g.createLinearGradient(0, 0, 0, H); gl.addColorStop(0, 'rgba(255,240,210,.0)'); gl.addColorStop(.5, 'rgba(255,240,210,.08)'); gl.addColorStop(1, 'rgba(255,240,210,0)'); g.fillStyle = gl; g.fillRect(0, 0, W, H);
      for (let i = 0; i < 26; i++) { const x = (i * 157 + t * 6) % W, y = 40 + (i * 89) % (H - 80), a = (Math.sin(t * 2 + i) + 1) / 2; g.fillStyle = `rgba(255,250,230,${a * .35})`; g.fillRect(x, y, 6 + (i % 3) * 3, 1.4); } // the light on the water
      for (const [k, p] of S.pads.entries()) { g.fillStyle = 'rgba(10,30,20,.25)'; g.beginPath(); g.arc(p.x + 3, p.y + 4, p.r, 0, TAU); g.fill(); g.fillStyle = '#4a7a3a'; g.beginPath(); g.arc(p.x, p.y, p.r, p.a + .3, p.a + TAU - .1); g.lineTo(p.x, p.y); g.fill(); g.strokeStyle = 'rgba(30,60,30,.5)'; g.lineWidth = 1; for (let j = 0; j < 6; j++) { const aa = p.a + .5 + j; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x + Math.cos(aa) * p.r * .9, p.y + Math.sin(aa) * p.r * .9); g.stroke(); }
        if (k % 2 === 0) { for (let j = 0; j < 8; j++) { const aa = j / 8 * TAU; ell(g, p.x + Math.cos(aa) * 6, p.y - 4 + Math.sin(aa) * 4, 6, 3, j % 2 ? '#fbf6f0' : '#f2dce4', aa); } ell(g, p.x, p.y - 4, 3.4, 2.6, '#f2c830'); } }
      for (const r of S.rings) { const u = (t - r.t) / 2.8; for (let k = 0; k < 3; k++) { const uu = u - k * .15; if (uu < 0) continue; g.strokeStyle = `rgba(255,255,255,${(1 - uu) * .7})`; g.lineWidth = 2; g.beginPath(); g.ellipse(r.x, r.y, 8 + uu * 50, (8 + uu * 50) * .45, 0, 0, TAU); g.stroke(); } }
      const bx = W / 2, by = H * .9; ell(g, bx + 6, by - 40, 66, 100, 'rgba(10,30,20,.3)'); g.fillStyle = '#3a6a5a'; g.beginPath(); g.ellipse(bx, by, 60, 120, 0, Math.PI, TAU); g.fill(); g.fillStyle = '#c8a878'; g.beginPath(); g.ellipse(bx, by, 50, 106, 0, Math.PI, TAU); g.fill();
      g.strokeStyle = 'rgba(120,80,40,.35)'; g.lineWidth = 1; for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(bx + k * 16, by); g.quadraticCurveTo(bx + k * 10, by - 70, bx + k * 3, by - 104); g.stroke(); } g.fillStyle = '#8a6a4a'; g.fillRect(bx - 50, by - 60, 100, 8); g.fillRect(bx - 40, by - 14, 80, 7);
      for (const sd of [-1, 1]) { g.strokeStyle = '#a88050'; g.lineWidth = 4; g.beginPath(); g.moveTo(bx + sd * 50, by - 56); g.lineTo(bx + sd * 120, by - 30); g.stroke(); ell(g, bx + sd * 128, by - 27, 14, 5, '#a88050', sd * .3); }
      figure(g, bx, by - 20, 2, { ...S.look });
      if (S.fl) { g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 1; g.beginPath(); g.moveTo(bx + 20, by - 90); g.quadraticCurveTo((bx + S.fl.x) / 2, Math.min(by - 90, S.fl.y) - 30, S.fl.x, S.fl.y); g.stroke(); const dip = S.fl.ph === 'under' ? 4 + Math.sin(t * 30) * 3 : Math.sin(t * 2) * 1.5; if (S.fl.ph !== 'under' || Math.sin(t * 20) > 0) { ell(g, S.fl.x, S.fl.y + dip, 6, 3.5, '#f2eee4'); ell(g, S.fl.x, S.fl.y + dip - 2, 6, 2.6, '#d8283a'); } if (S.fl.ph === 'card') { S.cardT = (S.cardT || 0) + .016; fishCard(g, S, S.fl.c, S.fl.w, W / 2, H * .4); } }
      sunWash(g, W, H, L.warm * .2 + .04); vignette(g, W, H, .26, '10,30,20'); } });

  // ---- field glasses: a circle of view over a wider scene; birds hop and pause; tap one that's still in the circle ----
  const birds = () => ({ id: 'birds', W: 900, H: 560, portrait: [420, 700], secs: 30, get title() { return G.world.nature?.games?.birds?.title; }, get help() { return G.world.nature?.games?.birds?.help; },
    init(S) { S.noted = []; S.vx = S.W / 2; S.vy = S.H / 2; S.birds = []; S.next = .6; S.hab = S.ctx.hab; S.R = Math.min(S.W, S.H) * (S.ctx.glasses ? .4 : .32); },
    step(S, dt) { const now = S.t; if (now > S.next && S.birds.length < 3 && S.ctx.pool.length) { const b = pickW(S.ctx.pool); S.birds.push({ b, x: rnd(60, S.W - 60), y: rnd(60, S.H - 80), tx: 0, ty: 0, still: now + rnd(.4, 1.2), go: 0, gone: 0, f: Math.random() < .5 ? 1 : -1 }); S.next = now + rnd(1.4, 3); }
      const sp = 260 * dt; if (S.keys.ArrowLeft) S.vx -= sp; if (S.keys.ArrowRight) S.vx += sp; if (S.keys.ArrowUp) S.vy -= sp; if (S.keys.ArrowDown) S.vy += sp; S.vx = Math.max(S.R * .4, Math.min(S.W - S.R * .4, S.vx)); S.vy = Math.max(S.R * .4, Math.min(S.H - S.R * .4, S.vy));
      for (const B of S.birds) { if (B.gone) continue; if (now > B.still + rnd(1.2, 2.2) && !B.go) { B.go = now; B.tx = Math.max(50, Math.min(S.W - 50, B.x + rnd(-260, 260))); B.ty = Math.max(50, Math.min(S.H - 80, B.y + rnd(-140, 140))); B.f = B.tx > B.x ? 1 : -1; if (Math.random() < .25) B.gone = now; }
        if (B.go) { B.x += (B.tx - B.x) * Math.min(1, dt * 3); B.y += (B.ty - B.y) * Math.min(1, dt * 3); if (Math.hypot(B.tx - B.x, B.ty - B.y) < 4) { B.go = 0; B.still = now; } } }
      S.birds = S.birds.filter(B => !B.gone || now - B.gone < 1); },
    move(S, x, y, pressed) { if (pressed) { S.vx += (x - (S.lx ?? x)); S.vy += (y - (S.ly ?? y)); } S.lx = x; S.ly = y; },
    down(S, x, y) { S.lx = x; S.ly = y; S.downAt = [x, y, S.t]; },
    up(S, x, y) { const d = S.downAt; if (!d || Math.hypot(x - d[0], y - d[1]) > 12 || S.t - d[2] > .5) return; const B = S.birds.filter(B => !B.gone && !B.go && Math.hypot(B.x - S.vx, B.y - S.vy) < S.R * .75).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];
      if (!B) return; if (!S.noted.includes(B.b.id)) { S.noted.push(B.b.id); S.call(G.nature?.me?.().birds?.[B.b.id] ? `${B.b.n}` : `${B.b.n} · ${callOf(S, 'birds', 'new')}`, B.x, B.y - 50, 'great'); S.sound?.('chime'); } else S.call(callOf(S, 'birds', 'noted'), B.x, B.y - 40); B.go = S.t; B.tx = B.x + 300 * B.f; B.ty = B.y - 200; B.gone = S.t; },
    key(S, k, d) { if (d && (k === 'Space' || k === 'Enter')) this.up(S, S.vx, S.vy, (S.downAt = [S.vx, S.vy, S.t])); },
    score(S) { return Math.min(1, S.noted.length * .34 + .1); },
    draw(g, S) { const W = S.W, H = S.H, t = S.t, hab = S.hab; const L = sky(g, W, H, 0, H);
      // the scene by habitat
      if (hab === 'shore') { g.fillStyle = '#4a8aa8'; g.fillRect(0, H * .45, W, H * .2); g.fillStyle = '#e2d2a8'; g.fillRect(0, H * .65, W, H * .35); for (let i = 0; i < 5; i++) ell(g, (i * 211) % W, H * .7 + (i * 37) % 60, 40, 8, 'rgba(120,110,90,.3)'); }
      else if (hab === 'pond') { g.fillStyle = '#3a6a6a'; g.fillRect(0, H * .5, W, H * .5); for (let i = 0; i < 60; i++) { const x = (i * 37) % W; g.strokeStyle = '#8a8a4a'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, H); g.lineTo(x + Math.sin(t + i) * 4, H * .55 + (i * 13) % 80); g.stroke(); } }
      else if (hab === 'meadow' || hab === 'garden') { for (let i = 0; i < 24; i++) ell(g, i * 42, H * .55, 36, 30 + (i % 3) * 10, ['#4a7a3a', '#5a8a44', '#3e6a34'][i % 3]); g.fillStyle = hab === 'garden' ? '#6a9a4a' : '#8aa85a'; g.fillRect(0, H * .55, W, H * .45); for (let i = 0; i < 90; i++) { const x = (i * 29) % W, y = H * .6 + (i * 17) % (H * .4); g.strokeStyle = '#5a7a3a'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 3, y - 18); g.stroke(); if (i % 5 === 0) ell(g, x + 3, y - 19, 3, 3, ['#f2c830', '#f4f0e6', '#b06ac8'][i % 3]); } g.fillStyle = '#7a6a50'; g.fillRect(W * .7, H * .35, 8, H * .3); }
      else { for (let i = 0; i < 7; i++) { const x = 60 + i * 130, w2 = 20 + (i % 3) * 8; g.fillStyle = i % 2 ? '#5a4a3c' : '#6a5a4a'; g.fillRect(x, 0, w2, H); g.strokeStyle = '#5a4a3a'; g.lineWidth = 5; g.beginPath(); g.moveTo(x + w2, H * (.3 + (i % 3) * .15)); g.lineTo(x + w2 + 90, H * (.25 + (i % 3) * .15)); g.stroke(); }
        for (let i = 0; i < 40; i++) ell(g, (i * 97) % W, (i * 53) % (H * .5), 40, 24, ['#3e7a34', '#5a9442', '#2e6a2e'][i % 3]); }
      for (const B of S.birds) { const a = B.gone ? Math.max(0, 1 - (t - B.gone)) : 1; g.save(); g.globalAlpha = a; g.translate(B.x, B.y); g.scale(B.f, 1); drawBird(g, B.b.look, 0, 0, S.portrait ? 1.5 : 2, B.go ? Math.sin(t * 30) : 0); g.restore(); }
      // the glasses: everything dark outside the circle, a soft rim
      const M = S.mask || (S.mask = document.createElement('canvas')); if (M.width !== W) { M.width = W; M.height = H; } const m = M.getContext('2d'); m.globalCompositeOperation = 'source-over'; m.clearRect(0, 0, W, H); m.fillStyle = 'rgba(12,14,18,.92)'; m.fillRect(0, 0, W, H);
      m.globalCompositeOperation = 'destination-out'; for (const sd of [-1, 1]) { const RG = m.createRadialGradient(S.vx + sd * S.R * .45, S.vy, S.R * .8, S.vx + sd * S.R * .45, S.vy, S.R); RG.addColorStop(0, 'rgba(0,0,0,1)'); RG.addColorStop(1, 'rgba(0,0,0,0)'); m.fillStyle = RG; m.beginPath(); m.arc(S.vx + sd * S.R * .45, S.vy, S.R, 0, TAU); m.fill(); } g.drawImage(M, 0, 0, W, H);
      g.strokeStyle = 'rgba(40,40,40,.8)'; g.lineWidth = 4; for (const sd of [-1, 1]) { g.beginPath(); g.arc(S.vx + sd * S.R * .45, S.vy, S.R, 0, TAU); g.stroke(); }
      label(g, S, `${S.noted.length} noted`, W - 70, 28, { size: 16, c: '#f6efe2' }); } });

  // ---- at the craft bench: three steps, each a gold ring closing on its mark ----
  const craft = c => ({ id: 'craft', W: 900, H: 560, portrait: [420, 700], secs: 0, ownClock: true, get title() { return c?.n || G.world.nature?.games?.craft?.title; }, get help() { return G.world.nature?.games?.craft?.help; },
    init(S) { S.i = 0; S.q = []; S.t0 = 0; S.steps = c?.steps || ['One', 'Two', 'Three']; S.cols = G.nature?.make ? null : null; S.speed = 1.6 - Math.min(.6, (S.ctx.level || 0) * .05); },
    over(S) { return S.i >= S.steps.length && S.t - S.t0 > 1.4; },
    down(S) { if (S.i >= S.steps.length) return; const u = (S.t - S.t0) / S.speed, r = 1 - u, d = Math.abs(r - .25), q = d < .06 ? 1 : d < .14 ? .75 : d < .25 ? .5 : .3; S.q.push(q); S.call(callOf(S, 'craft', q >= 1 ? 'perfect' : q >= .7 ? 'good' : 'rough'), S.W / 2, S.H * .2, q >= .7 ? 'great' : 'good'); S.sound?.(q >= .7 ? 'chime' : 'click'); S.i++; S.t0 = S.t; },
    step(S) { if (S.i < S.steps.length && (S.t - S.t0) / S.speed > 1.05) { S.q.push(.3); S.i++; S.t0 = S.t; } },
    key(S, k, d) { if (d && (k === 'Space' || k === 'Enter' || k === 'KeyE')) this.down(S); },
    score(S) { return S.q.length ? S.q.reduce((a, b) => a + b, 0) / S.q.length : .5; },
    draw(g, S) { const W = S.W, H = S.H; const wg = g.createLinearGradient(0, 0, 0, H); wg.addColorStop(0, '#c89a6a'); wg.addColorStop(1, '#a87a4a'); g.fillStyle = wg; g.fillRect(0, 0, W, H);
      g.strokeStyle = 'rgba(90,60,30,.25)'; g.lineWidth = 2; for (let y = 20; y < H; y += 46) { g.beginPath(); for (let x = 0; x <= W; x += 30) g.lineTo(x, y + Math.sin(x * .01 + y) * 4); g.stroke(); }
      ell(g, W * .14, H * .8, 50, 18, 'rgba(60,40,20,.25)'); ell(g, W * .86, H * .22, 40, 40, 'rgba(255,240,200,.15)'); // a lamp's pool of light
      // the makings round the edge of the bench: twine, shears, a jar of glass, a pressed flower, shavings
      for (let i = 0; i < 18; i++) { const a = i / 18 * TAU, x = W / 2 + Math.cos(a) * W * .38, y = H * .5 + Math.sin(a) * H * .36; if (i % 3 === 0) ell(g, x, y, 14, 4, 'rgba(240,220,180,.55)', a); else if (i % 3 === 1) ell(g, x, y, 5, 4, ['#9ad0c8', '#5a9a6a', '#eef2f0', '#a8642a'][i % 4], a); else { g.strokeStyle = 'rgba(200,170,120,.7)'; g.lineWidth = 1.4; g.beginPath(); g.arc(x, y, 6, a, a + 3); g.stroke(); } }
      const done = Math.min(S.i, S.steps.length) / S.steps.length; ell(g, W / 2, H * .53, Math.min(W, H) * .3, Math.min(W, H) * .22, 'rgba(255,244,220,.25)'); g.save(); g.globalAlpha = .55 + done * .45; drawCraft(g, c || {}, S.ctx.cols, W / 2, H * .5, S.portrait ? 3.6 : 4.6); g.restore();
      if (S.i < S.steps.length) { const u = Math.min(1, (S.t - S.t0) / S.speed), r = 1 - u, R = Math.min(W, H) * .46; g.strokeStyle = 'rgba(255,250,240,.6)'; g.lineWidth = 3; g.setLineDash([6, 8]); g.beginPath(); g.arc(W / 2, H * .5, R * .25, 0, TAU); g.stroke(); g.setLineDash([]); g.strokeStyle = PAL.gold; g.lineWidth = 5; g.beginPath(); g.arc(W / 2, H * .5, Math.max(4, R * r), 0, TAU); g.stroke();
        label(g, S, S.steps[S.i], W / 2, H * .1, { size: 22, halo: 5 }); }
      label(g, S, S.steps.map((s, i) => (i < S.i ? '✓ ' : '· ') + s).join('   '), W / 2, H - 26, { size: 14, c: '#fbf6ea', italic: true }); vignette(g, W, H, .3); } });

  // ---- splitting wood: the axe goes up; tap at the top of the swing to bring it down true ----
  const chop = () => ({ id: 'chop', W: 900, H: 560, portrait: [420, 700], secs: 24, get title() { return G.world.nature?.games?.chop?.title; }, get help() { return G.world.nature?.games?.chop?.help; },
    init(S) { S.n = 0; S.good = 0; S.t0 = 0; S.split = 0; S.look = lookOf(G.me(), '#6a5a4a'); },
    down(S) { const u = ((S.t - S.t0) / 1.2) % 1, top = Math.abs(u - .5), ok = top < .1 + (S.ctx.level || 0) * .008; S.n++; if (ok) { S.good++; S.split = S.t; S.call(callOf(S, 'chop', 'split'), S.W * .55, S.H * .3, 'great'); S.sound?.('chime'); } else S.call(callOf(S, 'chop', top < .2 ? 'glance' : 'stuck'), S.W * .55, S.H * .3, 'miss'); S.t0 = S.t; },
    key(S, k, d) { if (d && (k === 'Space' || k === 'Enter' || k === 'KeyE')) this.down(S); },
    score(S) { return S.n ? Math.min(1, S.good / 6 + S.good / S.n * .2) : .3; },
    draw(g, S) { const W = S.W, H = S.H, t = S.t; const L = sky(g, W, H, 0, H * .6); g.fillStyle = '#6a8a4a'; g.fillRect(0, H * .6, W, H * .4); for (let i = 0; i < 6; i++) { g.fillStyle = '#2e5a3a'; g.beginPath(); g.moveTo(60 + i * 160, H * .62); g.lineTo(100 + i * 160, H * .1 + (i % 2) * 40); g.lineTo(140 + i * 160, H * .62); g.fill(); }
      const bx = W * .55, by = H * .82; ell(g, bx, by + 6, 70, 14, 'rgba(40,30,20,.3)'); g.fillStyle = '#7a5a3a'; g.fillRect(bx - 50, by - 50, 100, 56); ell(g, bx, by - 50, 50, 14, '#c8a070');
      const sp = Math.max(0, 1 - (t - S.split) * 1.5); if (sp > 0) { for (const sd of [-1, 1]) { g.save(); g.translate(bx + sd * 14 * (1 + (1 - sp) * 3), by - 80); g.rotate(sd * (1 - sp) * .8); g.fillStyle = '#d8b080'; g.fillRect(-12, -30, 24, 30); g.restore(); } } else { g.fillStyle = '#b8905a'; g.fillRect(bx - 22, by - 110, 44, 60); ell(g, bx, by - 110, 22, 6, '#e8c890'); }
      const u = ((t - S.t0) / 1.2) % 1, ang = -.2 - Math.sin(u * Math.PI) * 2.2, px = W * .32, py = H * .62; figure(g, px, H * .9, 2.8, { ...S.look, swing: ang });
      g.save(); g.translate(px + 20, py); g.rotate(ang + 1.2); g.strokeStyle = '#a88050'; g.lineWidth = 8; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -150); g.stroke(); g.fillStyle = '#8a8e94'; g.beginPath(); g.moveTo(-4, -150); g.lineTo(30, -160); g.lineTo(26, -132); g.lineTo(-4, -138); g.fill(); g.restore();
      const top = Math.abs(u - .5) < .1; g.strokeStyle = top ? PAL.gold : 'rgba(255,250,240,.5)'; g.lineWidth = top ? 5 : 2; g.beginPath(); g.arc(px + 20, py, 170, -2.6, -1.8); g.stroke();
      label(g, S, `${S.good} split`, W - 70, 28, { size: 16, halo: 4 }); sunWash(g, W, H, L.warm * .2 + .05); vignette(g, W, H, .2); } });

  return { surf, crab, rake: () => rake(), shore, row, birds, craft, chop };
}
