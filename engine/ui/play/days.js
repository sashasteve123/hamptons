// DAYS, to play (in the GAMES frame, ui/play/frame.js): little side-on pictures, each a moment that is fun to get right and
// gentle to get wrong. `wave`: wait for the set and pop up as the crest reaches you, then hold to climb the face and stay in
// the pocket. `balance`: stand on the paddleboard, or hold a yoga pose, against the wind and the wobble (left and right).
// `swing`: three holes; the backswing to the gold mark, then through on the line; a putt. `stroke`: paddle left, right,
// left on the beat through the reeds. `rally`: get under the ball and bump, set, spike. `post`: rise to the trot on the
// beat, sit the canter, and see the log coming. Mouse, keys and touch; a phone gets a taller stage. Nothing here knows a
// world: the words and whoever is with you come in the context.
import { PAL, ell, vignette, sunWash, label, lookOf, shade } from './frame.js';

const P2 = Math.PI * 2, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), pickA = a => a[Math.floor(Math.random() * a.length)];
// the sky and the light, by the hour (morning pale gold, noon blue, the golden hour amber, dusk rose)
function skyCols(h) { if (h < 7.5) return ['#f6d8c8', '#f8ead8', '#a8c8d8']; if (h < 16.5) return ['#8ec4e2', '#d8ecf4', '#4a9ac0']; if (h < 19.2) return ['#f2b890', '#fbe0b0', '#6a8ab0']; return ['#8a7aa8', '#f0a8a0', '#4a5a8a']; }
function sky(g, S, hz) { const [a, b, sea] = skyCols(S.ctx.hour ?? 12), gr = g.createLinearGradient(0, 0, 0, hz); gr.addColorStop(0, a); gr.addColorStop(1, b); g.fillStyle = gr; g.fillRect(0, 0, S.W, hz);
  const h = S.ctx.hour ?? 12, sx = S.W * (h < 12 ? .82 : h > 17 ? .18 : .5), sy = hz * (h > 17 || h < 8 ? .7 : .25); const R = g.createRadialGradient(sx, sy, 0, sx, sy, 110); R.addColorStop(0, 'rgba(255,248,220,.9)'); R.addColorStop(.18, 'rgba(255,236,190,.5)'); R.addColorStop(1, 'rgba(255,230,190,0)'); g.fillStyle = R; g.fillRect(0, 0, S.W, hz);
  g.fillStyle = 'rgba(255,255,255,.55)'; for (let i = 0; i < 4; i++) { const cx = ((i * 260 + S.t * 8) % (S.W + 200)) - 100, cy = hz * (.18 + (i % 3) * .14); ell(g, cx, cy, 48, 9, 'rgba(255,255,255,.5)'); ell(g, cx + 26, cy - 5, 30, 8, 'rgba(255,255,255,.45)'); }
  return sea; }
// a little person in profile, from their own look: hair, skin, what they wear (a top and a bottom colour)
function person(g, x, y, s, look, o = {}) { g.save(); g.translate(x, y); g.scale(s * (o.f || 1), s); g.rotate(o.rot || 0);
  const skin = look.skin, top = o.top || look.body || '#f4efe4', bot = o.bot || shade(top, .7), crouch = o.crouch || 0;
  g.strokeStyle = skin; g.lineCap = 'round'; g.lineWidth = 3.2; const kx = 2 + crouch * 4, ky = -10 + crouch * 3;
  if (!o.sit) { g.strokeStyle = bot; g.lineWidth = 3.4; g.beginPath(); g.moveTo(-1, -18 + crouch * 5); g.lineTo(kx - 3, ky); g.lineTo(-3, 0); g.moveTo(1, -18 + crouch * 5); g.lineTo(kx + 2, ky + 1); g.lineTo(3, 0); g.stroke(); }
  else { g.strokeStyle = bot; g.lineWidth = 3.4; g.beginPath(); g.moveTo(0, -18); g.lineTo(7, -17); g.lineTo(6, -8); g.stroke(); }
  const by = -18 + crouch * 5; g.fillStyle = top; g.beginPath(); g.moveTo(-3.6, by); g.lineTo(-3, by - 13); g.lineTo(3.4, by - 13); g.lineTo(3.6, by); g.closePath(); g.fill();
  const a1 = o.arm ?? .6, a2 = o.arm2 ?? -.4; g.strokeStyle = skin; g.lineWidth = 2.2; g.beginPath(); g.moveTo(1.5, by - 11); g.lineTo(1.5 + Math.cos(a1) * 9, by - 11 + Math.sin(a1) * 9); g.moveTo(-1, by - 11); g.lineTo(-1 + Math.cos(Math.PI - a2) * 9, by - 11 + Math.sin(Math.PI - a2) * 9); g.stroke();
  ell(g, .6, by - 17, 3.6, 4, skin); g.fillStyle = look.hair; g.beginPath(); g.arc(0, by - 18, 4, Math.PI * .9, Math.PI * 2.15); g.fill(); if (look.long) { ell(g, -2.6, by - 13, 2, 5, look.hair); }
  if (o.hat) { ell(g, 0, by - 21, 5.4, 1.4, o.hat); ell(g, 0, by - 22.4, 3.4, 2, o.hat); }
  g.restore(); }
// you, as you are (your own figure, in what you're wearing): h tall, the bottom of what's drawn at (x, y); top: how much of
// you shows from the head down (.55: the hips up, sitting in a kayak or on a horse), rot: a lean
function sprite(g, S, x, y, h, o = {}) { const c = S.fig; if (!c) return false; const top = o.top || 1, k = h / c.height, w = c.width * k;
  g.save(); g.translate(x, y); if (o.rot) g.rotate(o.rot); if (o.flip) g.scale(-1, 1); if (top >= 1) ell(g, 0, 2, w * .3, 4, 'rgba(30,30,40,.18)');
  g.drawImage(c, 0, 0, c.width, c.height * top, -w / 2, -h * top, w, h * top); g.restore(); return true; }
const figOf = G => { try { return G.figure?.(G.me(), G.outfitOf?.(G.me()), 2) || null; } catch (e) { return null; } };
const L = S => S.ctx.words || {};
const tapCode = k => k === 'Space' || k === 'Enter' || k === 'KeyE';

// ======================================== wave ========================================
export function wave(G) { return {
  id: 'wave', W: 960, H: 540, portrait: [420, 640], secs: 40, get title() { return 'Catch a wave'; },
  help: 'Wait for the set. Tap as the crest reaches the ring to pop up, then hold to climb the face and stay in the gold pocket.',
  init(S) { S.look = lookOf(G.me()); S.fig = figOf(G); S.waves = 0; S.sum = 0; S.n = 0; S.w = null; S.wait = 1.2; S.mode = 'wait'; S.y = 0; S.vy = 0; S.inPocket = 0; S.rideT = 0; S.sea = S.H * .56; },
  step(S, dt) { if (S.mode === 'wait') { if (!S.w && (S.wait -= dt) <= 0) S.w = { x: S.W + 120, sp: 150 + Math.random() * 60, h: 70 + Math.random() * 40 }; if (S.w) { S.w.x -= S.w.sp * dt; const ring = S.W * .4; if (S.w.x < ring - 70) { S.call('Too late', ring, S.H * .3, 'miss'); S.n++; S.w = null; S.wait = 1.4; } } }
    else if (S.mode === 'ride') { S.rideT += dt; const target = .45 + Math.sin(S.rideT * 1.6 + S.phase) * .28; S.target = target; S.vy += (S.pressed || S.keys.Space || S.keys.ArrowUp ? -1.9 : 1.6) * dt; S.vy *= Math.pow(.25, dt); S.y = clamp(S.y + S.vy * dt, 0, 1); if (Math.abs(S.y - target) < .13) S.inPocket += dt;
      if (S.rideT > 3.4) { const q = clamp(S.inPocket / 3.4 + .15, 0, 1) * S.pop; S.sum += q; S.n++; S.waves++; S.call(q > .7 ? 'What a wave!' : q > .4 ? 'Nice ride' : 'Off the back', S.W / 2, S.H * .3, q > .7 ? 'great' : q > .4 ? 'good' : 'miss'); S.mode = 'wait'; S.w = null; S.wait = 1.6; } } },
  down(S) { pop(S); }, key(S, k, d) { if (d && tapCode(k)) pop(S); },
  score(S) { return S.n ? S.sum / Math.max(3, S.n) * 1.05 : .3; },
  draw(g, S) { const sea = sky(g, S, S.sea); const gr = g.createLinearGradient(0, S.sea, 0, S.H); gr.addColorStop(0, sea); gr.addColorStop(1, shade(sea, .6)); g.fillStyle = gr; g.fillRect(0, S.sea, S.W, S.H - S.sea);
    g.fillStyle = '#ecd8a8'; g.beginPath(); g.moveTo(0, S.sea - 6); g.quadraticCurveTo(S.W * .1, S.sea - 4, S.W * .16, S.sea + 10); g.quadraticCurveTo(S.W * .2, S.sea + 80, S.W * .13, S.H); g.lineTo(0, S.H); g.fill(); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 3; g.beginPath(); g.moveTo(S.W * .16 + Math.sin(S.t) * 4, S.sea + 10); g.quadraticCurveTo(S.W * .2 + Math.sin(S.t) * 6, S.sea + 80, S.W * .13 + Math.sin(S.t) * 4, S.H); g.stroke(); // the beach, left, and its swash
    for (let i = 0; i < 9; i++) { g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect((i * 131 + S.t * 30) % S.W, S.sea + 16 + (i % 4) * 24, 40, 1.6); }
    const ring = S.W * .4; let wy = S.sea, wx = S.mode === 'ride' ? ring : null;
    if (S.w || S.mode === 'ride') { const cx = S.mode === 'ride' ? ring + 30 : S.w.x, h = S.mode === 'ride' ? 100 : S.w.h; g.fillStyle = shade(sea, .85); g.beginPath(); g.moveTo(cx - 260, S.sea); g.bezierCurveTo(cx - 120, S.sea, cx - 40, S.sea - h, cx + 10, S.sea - h); g.bezierCurveTo(cx + 40, S.sea - h * .9, cx + 30, S.sea - h * .3, cx + 120, S.sea); g.closePath(); g.fill();
      g.fillStyle = 'rgba(120,200,210,.35)'; g.beginPath(); g.moveTo(cx - 160, S.sea); g.bezierCurveTo(cx - 80, S.sea - h * .3, cx - 30, S.sea - h * .8, cx + 6, S.sea - h * .95); g.lineTo(cx + 10, S.sea - h * .7); g.bezierCurveTo(cx - 30, S.sea - h * .5, cx - 80, S.sea - h * .1, cx - 160, S.sea); g.fill();
      for (let i = 0; i < 12; i++) ell(g, cx + 6 + Math.sin(S.t * 6 + i) * 4 + i * 3, S.sea - h + 2 + i * 3, 6 - i * .3, 3, 'rgba(255,255,255,.8)');
      if (S.mode === 'ride') { const k = S.y; wy = S.sea - h * (.15 + k * .75); wx = cx - 60 - k * 40; const tg = S.target ?? .5; g.strokeStyle = 'rgba(214,173,102,.7)'; g.lineWidth = 3; g.setLineDash([6, 6]); g.beginPath(); g.arc(cx - 60 - tg * 40, S.sea - h * (.15 + tg * .75), 22, 0, P2); g.stroke(); g.setLineDash([]); } }
    if (S.mode === 'wait') { const d = S.w ? Math.abs(S.w.x - ring) : 999, k = clamp(1 - d / 160, 0, 1); g.strokeStyle = `rgba(201,160,90,${.35 + k * .6})`; g.lineWidth = 3 + k * 3; g.beginPath(); g.arc(ring, S.sea - 8, 34 - k * 14, 0, P2); g.stroke(); }
    const bx = wx ?? ring, by = S.mode === 'ride' ? wy : S.sea - 2 + Math.sin(S.t * 2) * 2;
    g.save(); g.translate(bx, by); g.rotate(S.mode === 'ride' ? -.25 : 0); ell(g, 0, 0, 38, 4.4, '#f2d040'); ell(g, -2, -1, 34, 2.6, '#f8e070'); g.restore();
    if (S.mode === 'ride') { if (!sprite(g, S, bx, by - 1, 104, { rot: -.2 })) person(g, bx, by - 3, 1.6, S.look, { f: -1, crouch: .5, arm: -.3, arm2: .3, rot: -.18 }); } else if (!sprite(g, S, bx, by + 1, 104, { top: .55 })) person(g, bx, by + 6, 1.6, S.look, { f: -1, sit: true, arm: 1.2 });
    label(g, S, `${S.waves} ${S.waves === 1 ? 'wave' : 'waves'}`, S.W - 70, 30, { size: 18, halo: 4 }); sunWash(g, S.W, S.H, .14); vignette(g, S.W, S.H, .2); } };
  function pop(S) { if (S.mode !== 'wait' || !S.w) return; const ring = S.W * .4, d = Math.abs(S.w.x - ring); if (d < 70) { S.pop = d < 18 ? 1 : d < 40 ? .8 : .55; S.call(d < 18 ? 'Perfect take-off' : d < 40 ? 'Up!' : 'Late, but up', ring, S.H * .28, d < 18 ? 'great' : 'good'); S.mode = 'ride'; S.rideT = 0; S.inPocket = 0; S.y = .2; S.vy = 0; S.phase = Math.random() * 3; G.sound?.ui?.('chime'); } else if (!(S.t - (S.said || -9) < 1)) { S.said = S.t; S.call('Wait for it…', ring, S.H * .3, 'miss'); } }
}

// ======================================== balance (a paddleboard; a yoga pose) ========================================
export function balance(G) { return {
  id: 'balance', W: 900, H: 540, portrait: [420, 620], secs: 30, get title() { return this._yoga ? 'Hold the pose' : 'Stand up on the board'; },
  help: 'Keep it level against the wobble: left and right (or press either side). Stay in the gold.',
  init(S) { S.yoga = S.ctx.act?.rig === 'yoga' || S.ctx.kind === 'yoga'; S.look = lookOf(G.me()); S.tilt = 0; S.v = 0; S.inT = 0; S.gust = 0; S.pose = 0; S.poseT = 0; S.fig = G.figure?.(G.me(), G.outfitOf?.(G.me()), 2) || null;
    S.poses = ['Mountain', 'Tree', 'Warrior', 'Dancer']; S.say(S.yoga ? 'Breathe. Keep it level: left and right, or press either side. Stay in the gold.' : this.help); },
  step(S, dt) { const lv = S.ctx.level ?? 3; S.gust += (Math.random() - .5) * dt * 3; S.gust *= Math.pow(.6, dt); const push = (S.keys.ArrowLeft || S.keys.KeyA || S.side < 0 ? -1 : 0) + (S.keys.ArrowRight || S.keys.KeyD || S.side > 0 ? 1 : 0);
    S.v += (S.tilt * 1.3 + S.gust * (1.4 - lv * .06) - push * 2.6) * dt; S.v *= Math.pow(.35, dt); S.tilt = clamp(S.tilt + S.v * dt, -1, 1); if (Math.abs(S.tilt) < .22) S.inT += dt;
    if (Math.abs(S.tilt) >= 1) { S.call(S.yoga ? 'Wobble…' : 'Splash!', S.W / 2, S.H * .3, 'miss'); S.tilt = 0; S.v = 0; }
    if (S.yoga && (S.poseT += dt) > 7.5) { S.poseT = 0; S.pose = (S.pose + 1) % S.poses.length; S.call(S.poses[S.pose], S.W / 2, S.H * .2, 'good'); } },
  down(S, x) { S.side = x < S.W / 2 ? -1 : 1; }, up(S) { S.side = 0; }, move(S, x, y, pr) { if (pr) S.side = x < S.W / 2 ? -1 : 1; },
  score(S) { return clamp(S.inT / (S.t || 1) * 1.1, 0, 1); },
  draw(g, S) { const hz = S.H * .5, sea = sky(g, S, hz), yoga = S.yoga;
    if (yoga) { g.fillStyle = shade(sea, .9); g.fillRect(0, hz, S.W, S.H * .14); g.fillStyle = '#ecd8a8'; g.fillRect(0, hz + S.H * .14, S.W, S.H); for (let i = 0; i < 30; i++) ell(g, (i * 97) % S.W, hz + S.H * .2 + (i * 53) % (S.H * .3), 2, .8, 'rgba(160,120,70,.25)'); g.fillStyle = '#7a9a8a'; g.fillRect(S.W / 2 - 70, S.H * .84, 140, 14); }
    else { const gr = g.createLinearGradient(0, hz, 0, S.H); gr.addColorStop(0, sea); gr.addColorStop(1, shade(sea, .7)); g.fillStyle = gr; g.fillRect(0, hz, S.W, S.H - hz); for (let i = 0; i < 12; i++) { g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect((i * 113 - S.t * 20) % S.W + S.W * .0, hz + 20 + (i % 5) * 34, 50, 1.4); } }
    const cx = S.W / 2, base = yoga ? S.H * .84 : S.H * .76; g.save(); g.translate(cx, base); g.rotate(S.tilt * .5);
    if (!yoga) { ell(g, 0, 4, 150, 9, 'rgba(20,50,70,.25)'); ell(g, 0, 0, 150, 10, '#f4f0e6'); ell(g, 0, -2, 140, 6, '#7ac0c8'); }
    if (S.fig) { const w = S.fig.width / 2, h = S.fig.height / 2, k = (yoga ? 150 : 140) / h; g.drawImage(S.fig, -w * k / 2, -h * k + 4, w * k, h * k); if (yoga && S.pose === 1) { const top = -h * k + 4, sh = top + h * k * .19; g.strokeStyle = S.look.skin; g.lineWidth = 3.6; g.lineCap = 'round'; g.beginPath(); g.moveTo(-9, sh); g.quadraticCurveTo(-16, top - 4, -2, top - 18); g.moveTo(9, sh); g.quadraticCurveTo(16, top - 4, 2, top - 18); g.stroke(); ell(g, 0, top - 19, 4, 5, S.look.skin); } }
    else person(g, 0, 0, 4.6, S.look, { arm: yoga ? -1.3 : .2, arm2: yoga ? -1.3 : .2, crouch: yoga ? 0 : .3 });
    if (!yoga) { g.strokeStyle = '#d8d0c0'; g.lineWidth = 3; g.beginPath(); g.moveTo(30, -90); g.lineTo(60 + Math.sin(S.t * 2) * 12, 6); g.stroke(); ell(g, 60 + Math.sin(S.t * 2) * 12, 10, 8, 14, '#2a5a6a'); }
    g.restore();
    const mx = S.W / 2, my = 40; g.fillStyle = 'rgba(74,52,52,.12)'; g.beginPath(); g.roundRect(mx - 160, my - 9, 320, 18, 9); g.fill(); g.fillStyle = 'rgba(214,173,102,.55)'; g.beginPath(); g.roundRect(mx - 35, my - 9, 70, 18, 9); g.fill(); ell(g, mx + S.tilt * 155, my, 10, 10, '#fffdf8'); g.strokeStyle = PAL.gold; g.lineWidth = 2; g.beginPath(); g.arc(mx + S.tilt * 155, my, 10, 0, P2); g.stroke();
    if (yoga) label(g, S, S.poses[S.pose], S.W / 2, 76, { size: 20, halo: 4 }); sunWash(g, S.W, S.H, .16); vignette(g, S.W, S.H, .2); } }; }

// ======================================== swing (three holes and a putt) ========================================
export function swing(G) { return {
  id: 'swing', W: 960, H: 560, portrait: [420, 660], secs: 0, ownClock: true, get title() { return 'Three holes'; },
  help: 'Tap to start the backswing, tap again at the gold mark for power, and once more as the needle crosses the line.',
  init(S) { S.look = lookOf(G.me()); S.fig = figOf(G); S.hole = 0; S.holes = [{ n: 'The first', par: 4, want: .82 }, { n: 'The ninth, by the water', par: 3, want: .6 }, { n: 'The eighteenth', par: 4, want: .9 }]; S.ph = 'ready'; S.pow = 0; S.acc = 0; S.sum = 0; S.ball = null; S.res = []; },
  step(S, dt) { if (S.ph === 'back') { S.pow = Math.min(1.1, S.pow + dt * .9); if (S.pow >= 1.1) tap(S); } else if (S.ph === 'down') { S.acc -= dt * 1.6; if (S.acc < -.5) tap(S); } else if (S.ph === 'fly') { S.ball.t += dt; if (S.ball.t > 1.8) { S.ph = 'putt'; S.pt = 0; S.say('The putt: tap as the gold bar is full in the cup.'); } } else if (S.ph === 'putt') { S.pt += dt * 1.4; } else if (S.ph === 'rolled') { if ((S.wait -= dt) <= 0) { S.hole++; if (S.hole >= 3) S.end(); else { S.ph = 'ready'; S.say(this.help); } } } },
  down(S) { tap(S); }, key(S, k, d) { if (d && tapCode(k)) tap(S); },
  score(S) { return S.res.length ? S.res.reduce((a, b) => a + b, 0) / S.res.length : .3; },
  draw(g, S) { const hz = S.H * .42, sea = sky(g, S, hz); g.fillStyle = shade(sea, .9); g.fillRect(0, hz, S.W, 16);
    const gr = g.createLinearGradient(0, hz + 16, 0, S.H); gr.addColorStop(0, '#7ab060'); gr.addColorStop(1, '#4e8a40'); g.fillStyle = gr; g.fillRect(0, hz + 16, S.W, S.H);
    g.fillStyle = 'rgba(255,255,255,.06)'; for (let x = -200; x < S.W + 200; x += 90) { g.beginPath(); g.moveTo(S.W / 2 + (x - S.W / 2) * .2, hz + 16); g.lineTo(x, S.H); g.lineTo(x + 45, S.H); g.lineTo(S.W / 2 + (x + 45 - S.W / 2) * .2, hz + 16); g.fill(); }
    for (const [x, s] of [[S.W * .08, 1.2], [S.W * .9, 1.4], [S.W * .74, .7], [S.W * .2, .6]]) { ell(g, x, hz + 10, 40 * s, 34 * s, '#3a6a3a'); ell(g, x - 10 * s, hz - 4, 26 * s, 22 * s, '#4a7a44'); }
    const pin = { x: S.W * .6, y: hz + 40 }; ell(g, pin.x, pin.y + 4, 70, 12, '#8ac868'); g.strokeStyle = '#fbfaf6'; g.lineWidth = 2; g.beginPath(); g.moveTo(pin.x, pin.y); g.lineTo(pin.x, pin.y - 50); g.stroke(); g.fillStyle = '#c8283a'; g.beginPath(); g.moveTo(pin.x, pin.y - 50); g.lineTo(pin.x + 22, pin.y - 44 + Math.sin(S.t * 3) * 2); g.lineTo(pin.x, pin.y - 38); g.fill();
    if (S.hole === 1) { g.fillStyle = 'rgba(70,140,170,.8)'; g.beginPath(); g.ellipse(S.W * .45, hz + 70, 110, 22, 0, 0, P2); g.fill(); }
    const tx = S.W * .3, ty = S.H * .86, back = S.ph === 'back' ? S.pow : S.ph === 'down' ? Math.max(0, S.acc) : 0; const hy = S.fig ? ty - 62 : ty - 70; if (!sprite(g, S, tx, ty, 124)) person(g, tx, ty, 3.4, S.look, { f: 1, arm: -1.6 * back + .6, arm2: -1.6 * back + .6, hat: '#fbfaf6' });
    const ca = .9 - back * 3.2; g.strokeStyle = '#c8c8c8'; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(tx + 6, hy); g.lineTo(tx + 6 + Math.cos(ca) * 66, hy + Math.sin(ca) * 66); g.stroke(); ell(g, tx + 6 + Math.cos(ca) * 68, hy + Math.sin(ca) * 68, 6, 3.4, '#3a3a3a', ca); ell(g, tx + 6, hy, 5, 5, S.look.skin);
    if (S.ball && S.ph !== 'ready') { const b = S.ball, u = clamp(b.t / 1.6, 0, 1), x = tx + 24 + (b.x - tx - 24) * u, y = ty + (b.y - ty) * u - Math.sin(u * Math.PI) * 140 * b.k; ell(g, x, y, 4.4 - u * 1.6, 4.4 - u * 1.6, '#fbfaf6'); }
    if (S.ph === 'ready' || S.ph === 'back' || S.ph === 'down') ell(g, tx + 24, ty - 2, 4.4, 4.4, '#fbfaf6');
    // the meter: power up to the gold mark, then back down through the line
    const mx = S.W * .86, my0 = S.H * .82, mh = S.H * .6, want = S.holes[S.hole]?.want || .8; g.fillStyle = 'rgba(255,250,240,.94)'; g.beginPath(); g.roundRect(mx - 16, my0 - mh - 6, 32, mh + 12, 12); g.fill();
    g.fillStyle = 'rgba(214,173,102,.8)'; g.fillRect(mx - 14, my0 - mh * want - 6, 28, 12); g.fillStyle = '#4a3434'; g.fillRect(mx - 14, my0 - 1, 28, 2);
    const nv = S.ph === 'back' ? S.pow : S.ph === 'down' ? S.acc : S.ph === 'putt' ? (Math.sin(S.pt) + 1) / 2 : 0; g.fillStyle = '#c46e80'; g.fillRect(mx - 18, my0 - mh * clamp(nv, -.1, 1.1) - 2, 36, 4);
    if (S.ph === 'putt') { const px = S.W * .5, py = S.H * .2; g.fillStyle = 'rgba(255,250,240,.85)'; g.beginPath(); g.roundRect(px - 150, py - 14, 300, 28, 14); g.fill(); const k = (Math.sin(S.pt) + 1) / 2; g.fillStyle = 'rgba(214,173,102,.9)'; g.fillRect(px + 70, py - 12, 30, 24); g.fillStyle = '#4a8a40'; g.fillRect(px - 146, py - 10, 290 * k, 20); }
    label(g, S, S.holes[Math.min(2, S.hole)].n, S.W * .5, 34, { size: 22, halo: 4 }); label(g, S, `Par ${S.holes[Math.min(2, S.hole)].par}`, S.W * .5, 60, { size: 15, body: true, halo: 3 });
    sunWash(g, S.W, S.H, .14); vignette(g, S.W, S.H, .2); } };
  function tap(S) { const want = S.holes[S.hole]?.want || .8;
    if (S.ph === 'ready') { S.ph = 'back'; S.pow = 0; G.sound?.ui?.('click'); return; }
    if (S.ph === 'back') { S.powQ = 1 - clamp(Math.abs(S.pow - want) * 2.6, 0, 1); S.ph = 'down'; S.acc = S.pow; return; }
    if (S.ph === 'down') { S.accQ = 1 - clamp(Math.abs(S.acc) * 3.2, 0, 1); const q = S.powQ * .55 + S.accQ * .45; S.q1 = q; S.ph = 'fly'; S.ball = { t: 0, x: S.W * .6 + (1 - S.accQ) * (S.acc > 0 ? -120 : 120), y: S.H * .42 + 44 + (1 - S.powQ) * 60, k: .6 + S.pow * .5 };
      S.call(q > .8 ? 'On the green!' : q > .55 ? 'Good strike' : S.hole === 1 && q < .35 ? 'In the water…' : 'In the rough', S.W * .5, S.H * .3, q > .55 ? 'great' : q > .35 ? 'good' : 'miss'); G.sound?.ui?.(q > .55 ? 'chime' : 'note'); return; }
    if (S.ph === 'putt') { const k = (Math.sin(S.pt) + 1) / 2, pq = 1 - clamp(Math.abs(k - .74) * 4, 0, 1); const q = S.q1 * .6 + pq * .4; S.res.push(q); S.call(pq > .75 ? 'In the cup!' : pq > .4 ? 'Lipped out' : 'Three-putt', S.W * .5, S.H * .32, pq > .75 ? 'great' : 'good'); S.ph = 'rolled'; S.wait = 1.4; } }
}

// ======================================== stroke (paddling in rhythm) ========================================
export function stroke(G) { return {
  id: 'stroke', W: 960, H: 520, portrait: [420, 640], secs: 26, get title() { return 'Through the reeds'; },
  help: 'Paddle on the beat: left, right, left. Arrows, A and D, or tap the left and right of the water.',
  init(S) { S.look = lookOf(G.me()); S.fig = figOf(G); S.next = -1; S.beat = 0; S.bpm = 64 + (S.ctx.level ?? 3) * 2; S.hits = 0; S.n = 0; S.speed = .4; S.x = 0; S.ph = 0; S.combo = 0; },
  step(S, dt) { S.beat += dt * S.bpm / 60; S.x += S.speed * dt * 120; S.speed = Math.max(.25, S.speed - dt * .1); S.ph += dt * S.speed * 6; const b = Math.floor(S.beat); if (b !== S.lastB) { if (S.lastB != null && !S.hitThis) { S.n++; S.combo = 0; } S.lastB = b; S.hitThis = false; } },
  down(S, x) { hit(S, x < S.W / 2 ? -1 : 1); }, key(S, k, d) { if (!d) return; if (k === 'ArrowLeft' || k === 'KeyA') hit(S, -1); if (k === 'ArrowRight' || k === 'KeyD') hit(S, 1); if (tapCode(k)) hit(S, (Math.floor(S.beat) % 2) ? 1 : -1); },
  score(S) { return S.n ? clamp(S.hits / S.n * 1.05, 0, 1) : .3; },
  draw(g, S) { const hz = S.H * .36, sea = sky(g, S, hz); g.fillStyle = '#5a8a5a'; g.beginPath(); g.moveTo(0, hz); for (let x = 0; x <= S.W; x += 30) g.lineTo(x, hz - 18 - Math.sin(x * .02 + 1) * 10 - ((x * 7) % 13)); g.lineTo(S.W, hz); g.fill();
    const gr = g.createLinearGradient(0, hz, 0, S.H); gr.addColorStop(0, shade(sea, 1.05)); gr.addColorStop(1, shade(sea, .75)); g.fillStyle = gr; g.fillRect(0, hz, S.W, S.H - hz);
    for (let i = 0; i < 40; i++) { const x = ((i * 83 - S.x * (.6 + (i % 3) * .3)) % (S.W + 60) + S.W + 60) % (S.W + 60) - 30, y = i % 2 ? hz + 14 + (i % 5) * 6 : S.H - 30 - (i % 4) * 10; g.strokeStyle = '#6a8a4a'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 4, y - 30, x + 2 + Math.sin(S.t + i) * 3, y - 54); g.stroke(); ell(g, x + 2 + Math.sin(S.t + i) * 3, y - 58, 3, 8, '#8a6a3a'); }
    for (let i = 0; i < 8; i++) { g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(((i * 150 - S.x * 2) % S.W + S.W) % S.W, hz + 40 + (i % 4) * 40, 60, 1.6); }
    const kx = S.W * .45, ky = S.H * .62; ell(g, kx, ky + 6, 130, 12, 'rgba(20,40,40,.25)'); g.fillStyle = '#e8743a'; g.beginPath(); g.moveTo(kx - 140, ky); g.quadraticCurveTo(kx, ky + 22, kx + 140, ky - 4); g.quadraticCurveTo(kx, ky - 12, kx - 140, ky); g.fill();
    if (!sprite(g, S, kx, ky - 2, 150, { top: .55 })) person(g, kx, ky + 2, 3, S.look, { sit: true, f: 1, arm: .2, arm2: .2 }); const a = Math.sin(S.ph) * .5; g.strokeStyle = '#d8c8a8'; g.lineWidth = 4; g.beginPath(); g.moveTo(kx - Math.cos(a) * 90, ky - 40 - Math.sin(a) * 40); g.lineTo(kx + Math.cos(a) * 90, ky - 40 + Math.sin(a) * 40); g.stroke(); ell(g, kx - Math.cos(a) * 92, ky - 40 - Math.sin(a) * 42, 8, 16, '#3a5a6a', a); ell(g, kx + Math.cos(a) * 92, ky - 40 + Math.sin(a) * 42, 8, 16, '#3a5a6a', a);
    const side = (Math.floor(S.beat) % 2) ? 1 : -1, u = S.beat % 1, rx = side < 0 ? S.W * .18 : S.W * .82, ry = S.H * .8; g.strokeStyle = `rgba(201,160,90,${.4 + (1 - u) * .5})`; g.lineWidth = 4; g.beginPath(); g.arc(rx, ry, 14 + (1 - u) * 34, 0, P2); g.stroke(); ell(g, rx, ry, 14, 14, 'rgba(214,173,102,.75)'); label(g, S, side < 0 ? 'Left' : 'Right', rx, ry + 52, { size: 16, halo: 3 });
    if (S.combo > 3) label(g, S, `${S.combo} in rhythm`, S.W / 2, 34, { size: 18, halo: 4 }); sunWash(g, S.W, S.H, .14); vignette(g, S.W, S.H, .2); } };
  function hit(S, side) { const u = S.beat % 1, want = (Math.floor(S.beat) % 2) ? 1 : -1, off = Math.min(u, 1 - u); if (S.hitThis) return; S.hitThis = true; S.n++;
    if (side === want && off < .22) { S.hits++; S.combo++; S.speed = Math.min(1.4, S.speed + .18); S.call(off < .1 ? 'Smooth' : 'Good', side < 0 ? S.W * .2 : S.W * .8, S.H * .55, off < .1 ? 'great' : 'good'); } else { S.combo = 0; S.call(side !== want ? 'Other side' : 'Off the beat', S.W / 2, S.H * .5, 'miss'); } }
}

// ======================================== rally (beach volleyball) ========================================
export function rally(G) { return {
  id: 'rally', W: 960, H: 560, portrait: [420, 660], secs: 32, get title() { return 'At the net'; },
  help: 'Get under the ball (left and right, or point) and tap as it drops into the ring: bump, set, and spike.',
  init(S) { S.look = lookOf(G.me()); S.fig = figOf(G); S.p = S.W * .4; S.touch = 0; S.ball = null; S.wait = .8; S.n = 0; S.sum = 0; S.pts = [0, 0]; S.pl = S.ctx.who ? lookOf(S.ctx.who) : null; },
  step(S, dt) { if (S.keys.ArrowLeft || S.keys.KeyA) S.p -= dt * 420; if (S.keys.ArrowRight || S.keys.KeyD) S.p += dt * 420; if (S.aimX != null) S.p += (S.aimX - S.p) * Math.min(1, dt * 7); S.p = clamp(S.p, 60, S.W * .46);
    if (!S.ball) { if ((S.wait -= dt) <= 0) serve(S); return; } const B = S.ball; B.t += dt / B.T; if (B.t >= 1) { if (B.over) { if (Math.random() < .55 - S.touchQ * .35) { S.pts[0]++; S.call('Point!', S.W * .72, S.H * .3, 'great'); S.ball = null; S.wait = 1; } else serve(S); } else { S.n++; S.pts[1]++; S.call('Down', B.x1, S.H * .7, 'miss'); S.ball = null; S.wait = 1.2; S.touch = 0; } } },
  down(S, x) { S.aimX = x; hit(S); }, move(S, x) { S.aimX = x; }, key(S, k, d) { if (d && tapCode(k)) hit(S); },
  score(S) { return S.n ? clamp(S.sum / S.n * .9 + S.pts[0] * .03, 0, 1) : .3; },
  draw(g, S) { const hz = S.H * .4, sea = sky(g, S, hz); g.fillStyle = sea; g.fillRect(0, hz, S.W, 26); g.fillStyle = '#efd8a8'; g.fillRect(0, hz + 26, S.W, S.H); for (let i = 0; i < 40; i++) ell(g, (i * 79) % S.W, hz + 40 + (i * 47) % (S.H * .5), 2.4, 1, 'rgba(170,130,80,.25)');
    const nx = S.W / 2; g.fillStyle = '#e8e4dc'; g.fillRect(nx - 3, S.H * .38, 6, S.H * .5); g.strokeStyle = 'rgba(40,40,40,.45)'; g.lineWidth = 1; for (let y = S.H * .4; y < S.H * .55; y += 8) { g.beginPath(); g.moveTo(nx - 2, y); g.lineTo(nx + 2, y); g.stroke(); } g.fillStyle = '#fff'; g.fillRect(nx - 4, S.H * .38, 8, 5);
    if (S.pl) person(g, S.W * .2, S.H * .86, 3.2, S.pl, { f: 1, arm: -.8 }); person(g, S.W * .74, S.H * .86, 3.2, { skin: '#d8b090', hair: '#3a2a20', body: '#e8506a' }, { f: -1, arm: -.6 }); person(g, S.W * .86, S.H * .8, 3, { skin: '#f0d0b0', hair: '#c8a060', body: '#3d8fae', long: true }, { f: -1, arm: -.6 });
    const B = S.ball; if (B && !B.over) { ell(g, B.x1, S.H * .88, 26, 6, 'rgba(120,80,40,.25)'); const k = clamp((B.t - .6) / .4, 0, 1); g.strokeStyle = `rgba(201,160,90,${.3 + k * .7})`; g.lineWidth = 3; g.beginPath(); g.arc(B.x1, S.H * .72, 40 - k * 22, 0, P2); g.stroke(); }
    if (!sprite(g, S, S.p, S.H * .88 - (S.swing > .5 ? 10 : 0), 140)) person(g, S.p, S.H * .88, 3.4, S.look, { f: 1, arm: S.swing > 0 ? -1.4 : .4, arm2: S.swing > 0 ? -1.4 : .4 }); S.swing = Math.max(0, (S.swing || 0) - .05);
    if (B) { const x = B.x0 + (B.x1 - B.x0) * B.t, y = B.y0 + (B.y1 - B.y0) * B.t - Math.sin(B.t * Math.PI) * B.h; ell(g, x + 4, S.H * .88, 9, 3, 'rgba(120,80,40,.2)'); ell(g, x, y, 11, 11, '#f8f4e8'); g.strokeStyle = '#3d8fae'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 11, .3, 2.2); g.stroke(); g.strokeStyle = '#f2d040'; g.beginPath(); g.arc(x, y, 11, 2.6, 4.4); g.stroke(); }
    label(g, S, `${S.pts[0]} – ${S.pts[1]}`, S.W / 2, 30, { size: 22, halo: 4 }); label(g, S, ['Bump', 'Set', 'Spike!'][Math.min(2, S.touch)], S.W * .25, 60, { size: 16, halo: 3 }); sunWash(g, S.W, S.H, .14); vignette(g, S.W, S.H, .2); } };
  function serve(S) { S.touch = 0; S.ball = { x0: S.W * .8, y0: S.H * .6, x1: S.W * (.14 + Math.random() * .3), y1: S.H * .72, t: 0, T: 1.4 - (S.ctx.level ?? 3) * .02, h: 220 }; }
  function hit(S) { const B = S.ball; S.swing = 1; if (!B || B.over || B.t < .55) return; const d = Math.abs(S.p - B.x1), tq = 1 - clamp(Math.abs(B.t - .92) * 5, 0, 1), q = clamp(1 - d / 90, 0, 1) * (.4 + tq * .6); if (q < .15) return;
    S.n++; S.sum += q; S.touchQ = q; G.sound?.ui?.('click'); const word = ['Bump', 'Set', 'Spike!'][S.touch]; S.call(q > .7 ? word + '!' : word, S.p, S.H * .5, q > .7 ? 'great' : 'good');
    if (S.touch >= 2) { S.ball = { x0: S.p, y0: S.H * .6, x1: S.W * (.6 + Math.random() * .3), y1: S.H * .78, t: 0, T: .55, h: 40, over: true }; S.touch = 0; }
    else { S.touch++; S.ball = { x0: S.p, y0: S.H * .72, x1: clamp(S.p + (Math.random() - .5) * 160, 70, S.W * .44), y1: S.H * .72, t: 0, T: .9, h: 160 + S.touch * 40 }; } }
}

// ======================================== post (the rising trot, the canter, the log) ========================================
export function post(G) { return {
  id: 'post', W: 960, H: 540, portrait: [420, 640], secs: 30, get title() { return 'Heels down'; },
  help: 'Rise on the beat of the trot (tap with each hoofbeat), then sit the canter, and tap at the gold mark to jump the log.',
  init(S) { S.look = lookOf(G.me()); S.fig = figOf(G); S.hc = S.ctx.horse?.c || '#8a5232'; S.mane = S.ctx.horse?.mane || '#2a1810'; S.beat = 0; S.n = 0; S.hits = 0; S.x = 0; S.phase = 'trot'; S.logX = null; S.jump = 0; },
  step(S, dt) { const bpm = S.phase === 'trot' ? 76 : 96; S.beat += dt * bpm / 60; S.x += dt * (S.phase === 'trot' ? 140 : 240); const b = Math.floor(S.beat); if (b !== S.lastB) { if (S.lastB != null && !S.hitThis && S.phase === 'trot') S.n++; S.lastB = b; S.hitThis = false; }
    if (S.t > 14 && S.phase === 'trot') { S.phase = 'canter'; S.call('Canter on', S.W / 2, S.H * .22, 'good'); S.logX = S.W + 300; }
    if (S.logX != null) { S.logX -= dt * 240; if (S.logX < S.W * .2 && !S.jumped) { S.jumped = true; S.n++; S.call('Knocked it', S.W * .3, S.H * .4, 'miss'); } if (S.logX < -100) { S.logX = S.W + 600; S.jumped = false; } }
    S.jump = Math.max(0, S.jump - dt * 1.4); },
  down(S) { tap(S); }, key(S, k, d) { if (d && tapCode(k)) tap(S); },
  score(S) { return S.n ? clamp(S.hits / S.n * 1.05, 0, 1) : .3; },
  draw(g, S) { const hz = S.H * .48, sea = sky(g, S, hz); g.fillStyle = '#7aa860'; g.beginPath(); g.moveTo(0, hz); for (let x = 0; x <= S.W; x += 40) g.lineTo(x, hz - 14 - Math.sin(x * .01 + 2) * 12); g.lineTo(S.W, hz); g.fill();
    const gr = g.createLinearGradient(0, hz, 0, S.H); gr.addColorStop(0, '#8ab868'); gr.addColorStop(1, '#5e9a4a'); g.fillStyle = gr; g.fillRect(0, hz, S.W, S.H);
    g.strokeStyle = '#f4efe4'; g.lineWidth = 4; for (let k = -1; k < 8; k++) { const x = ((k * 160 - S.x * .5) % (S.W + 160) + S.W + 160) % (S.W + 160) - 80; g.beginPath(); g.moveTo(x, hz + 20); g.lineTo(x, hz + 60); g.stroke(); } g.beginPath(); g.moveTo(0, hz + 30); g.lineTo(S.W, hz + 30); g.moveTo(0, hz + 48); g.lineTo(S.W, hz + 48); g.stroke(); // the paddock rail
    if (S.logX != null) { ell(g, S.logX, S.H * .86, 46, 9, '#7a5a3a'); ell(g, S.logX + 40, S.H * .86, 9, 9, '#c8a878'); g.fillStyle = 'rgba(214,173,102,.6)'; g.fillRect(S.logX - 140, S.H * .9, 6, 20); }
    const hx = S.W * .38, hy = S.H * .9 - S.jump * 90, ph = S.beat * Math.PI, c = S.hc; g.save(); g.translate(hx, hy); g.scale(3, 3);
    const leg = (x, a, near) => { g.strokeStyle = near ? c : shade(c, .75); g.lineWidth = near ? 3.4 : 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, -18); g.lineTo(x + Math.sin(a) * 5, -9); g.lineTo(x + Math.sin(a) * 7, 0); g.stroke(); };
    leg(-11, ph, false); leg(10, ph + Math.PI, false); ell(g, 0, -22, 16, 7, c); ell(g, -11, -23, 8, 7, c); ell(g, 10, -22, 8, 7, c); g.fillStyle = c; g.beginPath(); g.moveTo(10, -26); g.quadraticCurveTo(18, -36, 23, -34); g.lineTo(25, -30); g.quadraticCurveTo(18, -26, 15, -18); g.fill(); ell(g, 25, -32, 5, 3, c, .5);
    g.strokeStyle = S.mane; g.lineWidth = 2.4; g.beginPath(); g.moveTo(9, -28); g.quadraticCurveTo(17, -36, 22, -36); g.stroke(); g.beginPath(); g.moveTo(-17, -24); g.quadraticCurveTo(-22, -18, -20, -8); g.stroke();
    leg(-12, ph + Math.PI, true); leg(11, ph, true); g.fillStyle = '#5a3018'; g.fillRect(-5, -30, 10, 4); g.restore();
    const rise = S.phase === 'trot' ? Math.max(0, Math.sin(ph)) * 8 : 2; if (!sprite(g, S, hx - 4, hy - 84 - rise, 150, { top: .55 })) person(g, hx - 2, hy - 84 - rise, 2.6, S.look, { f: 1, sit: true, arm: .5, arm2: .5, hat: '#1d1a1c' }); g.strokeStyle = S.look.body ? shade(S.look.body, .7) : '#e6dac0'; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.moveTo(hx - 6, hy - 86 - rise); g.lineTo(hx + 8, hy - 60); g.lineTo(hx + 2, hy - 38); g.stroke(); ell(g, hx + 5, hy - 34, 8, 4, '#2a1c14');
    const u = S.beat % 1, k = S.phase === 'trot' ? 1 - Math.min(u, 1 - u) * 2 : 0; if (S.phase === 'trot') { g.strokeStyle = `rgba(201,160,90,${.3 + k * .7})`; g.lineWidth = 3; g.beginPath(); g.arc(S.W * .78, S.H * .3, 16 + (1 - u) * 26, 0, P2); g.stroke(); ell(g, S.W * .78, S.H * .3, 14, 14, 'rgba(214,173,102,.7)'); label(g, S, 'Rise', S.W * .78, S.H * .3 + 48, { size: 16, halo: 3 }); }
    sunWash(g, S.W, S.H, .14); vignette(g, S.W, S.H, .2); } };
  function tap(S) { if (S.phase === 'trot') { if (S.hitThis) return; S.hitThis = true; S.n++; const u = S.beat % 1, off = Math.min(u, 1 - u); if (off < .2) { S.hits++; S.call(off < .1 ? 'Up, down' : 'Rising', S.W * .78, S.H * .18, off < .1 ? 'great' : 'good'); } else S.call('Bump', S.W * .78, S.H * .18, 'miss'); return; }
    if (S.logX != null && !S.jumped) { const d = S.logX - S.W * .5; if (d > -40 && d < 90) { S.jumped = true; S.n++; S.hits++; S.jump = 1; S.call(d < 30 ? 'Clear!' : 'Over', S.W * .4, S.H * .3, 'great'); G.sound?.ui?.('chime'); } } }
}

export function dayGames(G) { const b = balance(G), y = { ...b, _yoga: true, title: 'Sunrise yoga', help: 'Breathe, and hold each pose level: left and right, or press either side. Stay in the gold.' }; return { wave: wave(G), balance: b, yoga: y, swing: swing(G), stroke: stroke(G), rally: rally(G), post: post(G) }; }
