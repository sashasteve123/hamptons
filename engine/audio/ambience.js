// The world's own sound: the sea, the wind, birds and insects, rain, voices, glasses, a fire, a clock.
// Each bed is a small generator with the same shape as a music style (a sequencer of events), plus
// looping sources it must stop when it's let go. `ctl` is live: ctl.density (0..1+) is updated by the engine.
import { clamp } from './dsp.js';

function bedBase(E, plan) {
  const q = [], loops = []; let next = null;
  return {
    loops,
    at(t, f) { q.push([t, f]); },
    loop(buf, t, { rate = 1, gain = 1, out, pan = 0, lp = 0, hp = 0 }) {
      const { ctx, I } = E, s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.playbackRate.value = rate;
      let n = s; if (lp) { const f = I.lpf(lp, 0.5); n.connect(f); n = f; } if (hp) { const f = I.lpf(hp, 0.5, 'highpass'); n.connect(f); n = f; }
      const g = I.G(gain); n.connect(g); const o = I.panned(g, pan); o.connect(out); s.start(t, E.R() * buf.duration); loops.push(s); return { src: s, gain: g, filter: n === s ? null : n };
    },
    fill(until) {
      const now = E.now();
      if (next == null || next < now - 1) next = now + 0.05;
      let guard = 0; while (plan && next < until + 0.3 && guard++ < 64) next = plan(next);
      q.sort((a, b) => a[0] - b[0]); let k = 0; while (k < q.length && q[k][0] < until) k++;
      for (const [t, f] of q.splice(0, k)) if (t > now - 0.05) try { f(Math.max(t, now + 0.005)); } catch (e) { console.warn('sound', e); }
    },
    stop(t) { for (const s of loops) try { s.stop(t); } catch (e) { /* already stopped */ } loops.length = 0; q.length = 0; },
  };
}
function oneShot(E, out, buf, t, { rate = 1, gain = 1, pan = 0, lp = 0 } = {}) {
  const { ctx, I } = E, s = ctx.createBufferSource(); s.buffer = buf; s.playbackRate.value = rate;
  let n = s; if (lp) { const f = I.lpf(lp, 0.6); s.connect(f); n = f; }
  const g = I.G(gain); n.connect(g); const o = I.panned(g, pan); o.connect(out); s.start(t); s.onended = () => o.disconnect();
}
const exp = (R, mean) => -Math.log(1 - R()) * mean;

// ---- the sea: a low roar, then wave after wave: the swell, the break, the fizz of the wash, the backwash ----
function surf(E, out) {
  const { R, I, ctx } = E, N = E.banks.get('noise');
  const roar = I.G(0.3), b = bedBase(E, plan); roar.connect(out);
  const r = b.loop(N.brown, E.now(), { out: roar, lp: 420, gain: 1 });
  function plan(t) {
    const size = R.range(0.5, 1) * (R.chance(0.12) ? 1.3 : 1), pan = R.range(-0.55, 0.55), p = ctx.createStereoPanner(); p.pan.value = pan; p.connect(out);
    b.at(t, tt => {
      const mk = (buf, type, f, Q) => { const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; const fl = I.lpf(f, Q, type), g = I.G(0); s.connect(fl).connect(g).connect(p); s.start(tt, R() * buf.duration); s.stop(tt + 11); return [fl, g]; };
      const [f1, g1] = mk(N.pink, 'lowpass', 250, 0.5);
      f1.frequency.setValueAtTime(220, tt); f1.frequency.exponentialRampToValueAtTime(3400, tt + 1.95); f1.frequency.exponentialRampToValueAtTime(600, tt + 5.5);
      g1.gain.setValueAtTime(0, tt); g1.gain.linearRampToValueAtTime(0.2 * size, tt + 1.3); g1.gain.linearRampToValueAtTime(1.3 * size, tt + 2.0); g1.gain.setTargetAtTime(0, tt + 2.1, 1.1);
      const [, g2] = mk(N.white, 'highpass', 2600, 0.5);
      g2.gain.setValueAtTime(0, tt + 1.9); g2.gain.linearRampToValueAtTime(0.5 * size, tt + 2.5); g2.gain.setTargetAtTime(0, tt + 2.6, 1.6);
      const [, g3] = mk(N.pink, 'bandpass', 1300, 0.6);
      g3.gain.setValueAtTime(0, tt + 4.6); g3.gain.linearRampToValueAtTime(0.22 * size, tt + 5.9); g3.gain.setTargetAtTime(0, tt + 6, 1.2);
      roar.gain.setTargetAtTime(0.35 + 0.45 * size, tt + 1.5, 0.6); roar.gain.setTargetAtTime(0.26, tt + 3.6, 1.6);
      setTimeoutSafe(E, () => p.disconnect(), tt + 12);
    });
    return t + R.range(5, 9.5);
  }
  void r; return b;
}
// disconnect a node some time later (in offline renders there's no point; the render simply ends)
function setTimeoutSafe(E, f, at) { if (E.offline) return; setTimeout(f, Math.max(0, (at - E.now()) * 1000)); }

// ---- small water: the harbour slapping at pilings (and halyards ringing on masts), or a pond ----
function water(E, out, { rigging = false, soft = false } = {}) {
  const { R, I, ctx } = E, N = E.banks.get('noise'), B = E.banks.get('bells'), b = bedBase(E, plan);
  b.loop(N.brown, E.now(), { out, lp: 300, gain: 0.35 });
  let tink = E.now() + R.range(2, 8);
  function plan(t) {
    const d = R.range(0.35, 0.9), f = R.range(soft ? 250 : 320, soft ? 600 : 950), a = R.range(0.3, 1) * (soft ? 0.6 : 1), pan = R.range(-0.7, 0.7);
    b.at(t, tt => { const s = ctx.createBufferSource(); s.buffer = N.pink; const fl = I.lpf(f, 1.3, 'bandpass'), g = I.G(0), o = I.panned(g, pan); s.connect(fl).connect(g); o.connect(out);
      g.gain.setValueAtTime(0, tt); g.gain.linearRampToValueAtTime(a, tt + d * 0.25); g.gain.setTargetAtTime(0, tt + d * 0.3, d * 0.3); s.start(tt, R() * 3); s.stop(tt + d * 2.5); s.onended = () => o.disconnect(); });
    if (rigging && B && t > tink) { tink = t + R.range(3, 12); b.at(t + 0.1, tt => oneShot(E, out, R.pick(B.tinks), tt, { rate: R.range(0.9, 1.1), gain: R.range(0.08, 0.2), pan: R.range(-0.8, 0.8), lp: 5000 })); }
    return t + R.range(0.3, 1.3);
  }
  return b;
}

// ---- wind: a low moving band; dune grass hissing in the gusts; leaves ----
function wind(E, out, { kind = 'wind' } = {}) {
  const { R, N = E.banks.get('noise') } = { R: E.R }, b = bedBase(E, plan);
  const cfg = { wind: [N.brown, 'bandpass', 520, 0.5, 0.9], grass: [N.white, 'bandpass', 4800, 0.55, 0.32], leaves: [N.pink, 'bandpass', 2300, 0.7, 0.45] }[kind];
  const src = b.loop(cfg[0], E.now(), { out, gain: 0 }), fl = E.I.lpf(cfg[2], cfg[3], cfg[1]);
  src.src.disconnect(); src.src.connect(fl).connect(src.gain);
  let gust = 0.5;
  function plan(t) {
    gust = clamp(gust + (R() - 0.5) * (kind === 'leaves' ? 0.5 : 0.35) + (R.chance(0.05) ? 0.6 : 0) + (0.45 - gust) * 0.12, 0.05, 1.2);
    const g = cfg[4] * (kind === 'wind' ? 0.35 + gust * 0.65 : Math.pow(gust, 1.6)), tau = kind === 'leaves' ? 0.25 : R.range(0.5, 1.2);
    b.at(t, tt => { src.gain.gain.setTargetAtTime(g, tt, tau); fl.frequency.setTargetAtTime(cfg[2] * (0.7 + gust * 0.6), tt, tau); });
    return t + (kind === 'leaves' ? R.range(0.2, 0.6) : R.range(0.5, 1.4));
  }
  return b;
}

// ---- birds and insects ----
function gulls(E, out, ctl) {
  const { R } = E, B = E.banks.get('gulls'), b = bedBase(E, t => { b.at(t, tt => oneShot(E, out, R.pick(B), tt, { rate: R.range(0.93, 1.07), gain: R.range(0.25, 1), pan: R.range(-0.85, 0.85), lp: R.range(1800, 7000) })); return t + exp(R, 7 / (0.4 + (ctl.density ?? 1))) + 1.5; });
  return b;
}
function songbirds(E, out, ctl) {
  const { R } = E, B = E.banks.get('birds'), b = bedBase(E, t => {
    const morning = ctl.hour != null && ctl.hour < 10, pick = R.chance(morning ? 0.18 : 0.06) ? B.find(x => x.kind === 'dove') : R.pick(B.filter(x => x.kind !== 'dove'));
    b.at(t, tt => oneShot(E, out, pick.buf, tt, { rate: R.range(0.94, 1.06), gain: R.range(0.2, 0.8), pan: R.range(-0.9, 0.9), lp: R.range(4500, 9000) }));
    return t + exp(R, 2.6 / (0.3 + (ctl.density ?? 1))) + 0.4; });
  return b;
}
function cicadas(E, out) { const { R } = E, B = E.banks.get('cicadas'), b = bedBase(E, t => { b.at(t, tt => oneShot(E, out, R.pick(B), tt, { rate: R.range(0.96, 1.04), gain: R.range(0.35, 1), pan: R.range(-0.8, 0.8) })); return t + R.range(2.5, 7.5); }); return b; }
function crickets(E, out) {
  const { R } = E, B = E.banks.get('crickets'), b = bedBase(E, null), t = E.now();
  b.loop(B[0], t, { out, pan: -0.55, rate: R.range(0.98, 1.02), gain: 0.55 }); b.loop(B[1], t, { out, pan: 0.5, rate: R.range(0.97, 1.03), gain: 0.4 }); b.loop(B[2], t, { out, pan: 0.1, rate: R.range(0.98, 1.02), gain: 0.3, lp: 5000 });
  return b;
}
function frogs(E, out) {
  const { R } = E, B = E.banks.get('frogs'), b = bedBase(E, t => { b.at(t, tt => oneShot(E, out, R.pick(B.bull), tt, { gain: R.range(0.3, 0.7), pan: R.range(-0.6, 0.6), rate: R.range(0.92, 1.08) })); return t + R.range(5, 16); });
  b.loop(B.peepers, E.now(), { out, gain: 0.5 }); return b;
}

// ---- rain: in the open, and against glass ----
function rain(E, out) { const B = E.banks.get('rain'), b = bedBase(E, null), t = E.now(); b.loop(B.open, t, { out, gain: 0.8 }); b.loop(B.open, t, { out, gain: 0.5, rate: 0.93, lp: 3500 }); return b; }
function rainWindow(E, out) { const B = E.banks.get('rain'), b = bedBase(E, null); b.loop(B.window, E.now(), { out, gain: 0.9 }); return b; }

// ---- a storm: rain hammering down, a roar under it, surging as the squalls come through ----
function storm(E, out) {
  const { R, I } = E, B = E.banks.get('rain'), N = E.banks.get('noise'), t = E.now(), b = bedBase(E, plan);
  b.loop(B.open, t, { out, gain: 0.9 }); b.loop(B.open, t, { out, gain: 0.7, rate: 0.86, lp: 2600 }); b.loop(B.window, t, { out, gain: 0.35, rate: 1.1 });
  const roar = b.loop(N.pink, t, { out, lp: 900, gain: 0.25 });
  function plan(tt) { const g = R.range(0.15, 0.55); b.at(tt, x => roar.gain.gain.setTargetAtTime(g, x, R.range(0.8, 2))); return tt + R.range(2, 6); }
  void I; return b;
}
// ---- a hard wind: deep gusts that build and fall away, and a thin whistle round the corners ----
function gusts(E, out) {
  const { R, I } = E, N = E.banks.get('noise'), b = bedBase(E, plan), t = E.now();
  const body = b.loop(N.brown, t, { out, gain: 0 }), bf = I.lpf(420, 0.6, 'bandpass'); body.src.disconnect(); body.src.connect(bf).connect(body.gain);
  const wh = b.loop(N.pink, t, { out, gain: 0 }), wf = I.lpf(900, 9, 'bandpass'); wh.src.disconnect(); wh.src.connect(wf).connect(wh.gain);
  function plan(tt) { const s = R.range(0.25, 1.15), up = R.range(0.8, 2.4), f = R.range(700, 1500);
    b.at(tt, x => { body.gain.gain.setTargetAtTime(0.25 + s * 0.85, x, up * 0.5); bf.frequency.setTargetAtTime(280 + s * 380, x, up * 0.6); wh.gain.gain.setTargetAtTime(s > 0.8 ? 0.06 * s : 0.008, x, up * 0.4); wf.frequency.setTargetAtTime(f, x, 0.8);
      body.gain.gain.setTargetAtTime(0.18, x + up, 1.2); wh.gain.gain.setTargetAtTime(0, x + up, 0.8); });
    return tt + up + R.range(0.6, 3.5); }
  return b;
}
// ---- animals: calls now and then from somewhere about (the bank holds each kind's calls) ----
function calls(E, out, ctl, kind, gap, { lp = 6000, spread = 0.8, burst = 0 } = {}) {
  const { R } = E, A = E.banks.get('animals'); let first = true;
  const b = bedBase(E, t => { if (first) { first = false; return t + R.range(1, gap[0]); } const L = A[kind], n = burst && R.chance(0.5) ? R.int(2, burst) : 1;
    for (let k = 0; k < n; k++) b.at(t + k * R.range(0.25, 0.7), tt => oneShot(E, out, R.pick(L), tt, { rate: R.range(0.94, 1.06), gain: R.range(0.35, 1), pan: R.range(-spread, spread), lp: R.range(lp * 0.5, lp) }));
    return t + R.range(gap[0], gap[1]) / Math.max(0.3, ctl.density ?? 1); });
  return b;
}

// ---- people: a town's murmur, a room's chatter, glasses and cutlery, passing cars ----
function town(E, out) { const B = E.banks.get('babble'), b = bedBase(E, null); b.loop(B.far, E.now(), { out, gain: 0.8, lp: 1600 }); return b; }
function crowd(E, out) { const B = E.banks.get('babble'), b = bedBase(E, null), t = E.now(); b.loop(B.near, t, { out, gain: 0.7 }); b.loop(B.far, t, { out, gain: 0.5, rate: 1.04 }); return b; }
function clinks(E, out, ctl) {
  const { R } = E, B = E.banks.get('room'), b = bedBase(E, t => {
    const n = R.chance(0.2) ? 2 : 1; for (let k = 0; k < n; k++) b.at(t + k * R.range(0.05, 0.15), tt => oneShot(E, out, R.pick(B.clinks), tt, { rate: R.range(0.92, 1.1), gain: R.range(0.15, 0.6), pan: R.range(-0.8, 0.8), lp: R.range(5000, 11000) }));
    return t + exp(R, 2.2 / (0.25 + (ctl.density ?? 1))) + 0.15; });
  return b;
}
function traffic(E, out) {
  const { R, I, ctx } = E, N = E.banks.get('noise'), b = bedBase(E, t => {
    const d = R.range(3.5, 6), dir = R.chance(0.5) ? 1 : -1, a = R.range(0.4, 1);
    b.at(t, tt => { const s = ctx.createBufferSource(); s.buffer = N.brown; const fl = I.lpf(300, 0.7), g = I.G(0), p = ctx.createStereoPanner(), hum = ctx.createOscillator(), hg = I.G(0.04);
      hum.type = 'sawtooth'; hum.frequency.setValueAtTime(R.range(62, 85), tt); hum.frequency.linearRampToValueAtTime(hum.frequency.value * 0.93, tt + d);
      s.connect(fl); hum.connect(hg).connect(fl); fl.connect(g).connect(p).connect(out);
      fl.frequency.setValueAtTime(250, tt); fl.frequency.linearRampToValueAtTime(900, tt + d * 0.5); fl.frequency.linearRampToValueAtTime(250, tt + d);
      g.gain.setValueAtTime(0, tt); g.gain.linearRampToValueAtTime(a, tt + d * 0.5); g.gain.linearRampToValueAtTime(0, tt + d);
      p.pan.setValueAtTime(-0.8 * dir, tt); p.pan.linearRampToValueAtTime(0.8 * dir, tt + d);
      s.start(tt, R() * 3); s.stop(tt + d + 0.1); hum.start(tt); hum.stop(tt + d + 0.1); s.onended = () => p.disconnect(); });
    return t + d + R.range(3, 16); });
  return b;
}

// ---- indoors: a fire, the room itself, a clock ----
function fire(E, out) {
  const { R } = E, B = E.banks.get('room'), N = E.banks.get('noise'), b = bedBase(E, t => { b.at(t, tt => roar.gain.gain.setTargetAtTime(R.range(0.35, 0.8), tt, 0.3)); return t + R.range(0.3, 1.2); });
  b.loop(B.crackle, E.now(), { out, gain: 0.8 }); const roar = b.loop(N.brown, E.now(), { out, lp: 220, gain: 0.5 }); return b;
}
function roomtone(E, out) { const N = E.banks.get('noise'), b = bedBase(E, null), t = E.now(); b.loop(N.brown, t, { out, lp: 170, gain: 0.6 }); b.loop(N.pink, t, { out, lp: 1200, hp: 300, gain: 0.05 }); return b; }
function clock(E, out) { const { R } = E, B = E.banks.get('room'); let k = 0; const b = bedBase(E, t => { const i = k++ % 2; b.at(t, tt => oneShot(E, out, B.ticks[i], tt, { gain: 0.5, pan: 0.3, rate: R.range(0.99, 1.01) })); return t + 1; }); return b; }
function foghorn(E, out) { const { R } = E, B = E.banks.get('bells'); let first = true; const b = bedBase(E, t => { if (first) { first = false; return t + R.range(2, 7); } b.at(t, tt => oneShot(E, out, B.foghorn, tt, { gain: 1, lp: 700, pan: R.range(-0.4, 0.4) })); return t + R.range(26, 44); }); return b; }

// ---- fireworks: a whistle going up, the boom (felt more than heard), a crackle of stars coming down ----
function fireworks(E, out) {
  const { R, I, ctx } = E, N = E.banks.get('noise'), B = E.banks.get('room');
  const b = bedBase(E, t => {
    const pan = R.range(-0.7, 0.7), near = R.range(0.45, 1), up = R.range(1.1, 1.8);
    if (R.chance(0.55)) b.at(t, tt => { const o = ctx.createOscillator(), g = I.G(0), p = I.panned(g, pan * 0.6); o.frequency.setValueAtTime(R.range(700, 1000), tt); o.frequency.exponentialRampToValueAtTime(R.range(2200, 3000), tt + up);
      o.connect(g); p.connect(out); g.gain.setValueAtTime(0, tt); g.gain.linearRampToValueAtTime(0.035 * near, tt + 0.2); g.gain.linearRampToValueAtTime(0, tt + up); o.start(tt); o.stop(tt + up + 0.05); o.onended = () => p.disconnect(); });
    b.at(t + up, tt => {
      const s = ctx.createBufferSource(); s.buffer = N.brown; const lp = I.lpf(220, 0.7), g = I.G(0), p = I.panned(g, pan); s.connect(lp).connect(g); p.connect(out);
      lp.frequency.setValueAtTime(260, tt); lp.frequency.exponentialRampToValueAtTime(55, tt + 1.4); g.gain.setValueAtTime(0, tt); g.gain.linearRampToValueAtTime(1.6 * near, tt + 0.008); g.gain.setTargetAtTime(0, tt + 0.02, 0.45);
      const c = ctx.createBufferSource(); c.buffer = N.pink; const bp = I.lpf(R.range(700, 1300), 0.8, 'bandpass'), cg = I.G(0); c.connect(bp).connect(cg).connect(p);
      cg.gain.setValueAtTime(0, tt); cg.gain.linearRampToValueAtTime(0.7 * near, tt + 0.004); cg.gain.setTargetAtTime(0, tt + 0.01, 0.08);
      s.start(tt, R() * 3); s.stop(tt + 3); c.start(tt, R() * 3); c.stop(tt + 1); s.onended = () => p.disconnect();
      if (R.chance(0.65)) { const k = ctx.createBufferSource(); k.buffer = B.crackle; const hp = I.lpf(2200, 0.6, 'highpass'), kg = I.G(0), kp = I.panned(kg, pan); k.connect(hp).connect(kg); kp.connect(out); const at = tt + R.range(0.35, 0.7);
        kg.gain.setValueAtTime(0, at); kg.gain.linearRampToValueAtTime(0.9 * near, at + 0.15); kg.gain.setTargetAtTime(0, at + 0.3, 0.7); k.start(at, R() * 6); k.stop(at + 3.5); k.onended = () => kp.disconnect(); }
    });
    return t + (R.chance(0.2) ? R.range(0.25, 0.6) : R.range(1, 3.2)); // now and then a volley
  });
  return b;
}

// name → { make, banks, reverb sends, trim (dB) }
// ==== FEEL ==== on the move: the convertible (engine, tyres, the wind rushing over the open top: ctl.density is the speed),
// a sailboat (water chuckling along the hull, the odd creak of the rigging, the sail stirring), and a hurricane's howl.
function road(E, out, ctl) {
  const { R, I, ctx } = E, N = E.banks.get('noise'), b = bedBase(E, plan), t = E.now();
  const tyre = b.loop(N.pink, t, { out, gain: 0, lp: 900, hp: 120 }), rush = b.loop(N.white, t, { out, gain: 0, lp: 3200, hp: 700 });
  const eng = ctx.createOscillator(), e2 = ctx.createOscillator(), ef = I.lpf(260, 1.2), eg = I.G(0); eng.type = 'sawtooth'; e2.type = 'triangle'; eng.frequency.value = 42; e2.frequency.value = 84;
  eng.connect(ef); e2.connect(ef); ef.connect(eg).connect(out); eng.start(t); e2.start(t); b.loops.push(eng, e2);
  function plan(tt) { const v = clamp(ctl.density ?? 0, 0, 1.4), w = R.range(0.85, 1.15);
    b.at(tt, x => { tyre.gain.gain.setTargetAtTime(0.25 + v * 0.5, x, 0.4); rush.gain.gain.setTargetAtTime(v * v * 0.32 * w, x, 0.5); eg.gain.setTargetAtTime(0.08 + v * 0.05, x, 0.3);
      eng.frequency.setTargetAtTime(38 + v * 46, x, 0.6); e2.frequency.setTargetAtTime(76 + v * 92, x, 0.6); ef.frequency.setTargetAtTime(180 + v * 260, x, 0.5); });
    return tt + R.range(0.3, 0.7); }
  return b;
}
function hull(E, out, ctl) {
  const { R, I, ctx } = E, N = E.banks.get('noise'), B = E.banks.get('bells'), b = bedBase(E, plan); b.loop(N.brown, E.now(), { out, lp: 380, gain: 0.3 });
  const hiss = b.loop(N.pink, E.now(), { out, gain: 0, lp: 2400, hp: 600 });
  function plan(t) { const v = clamp(ctl.density ?? 0.3, 0, 1.3), d = R.range(0.2, 0.6), f = R.range(380, 1100), a = R.range(0.25, 0.8) * (0.4 + v * 0.6), pan = R.range(-0.6, 0.6);
    b.at(t, tt => { hiss.gain.gain.setTargetAtTime(v * 0.22, tt, 0.6);
      const s = ctx.createBufferSource(); s.buffer = N.pink; const fl = I.lpf(f, 2, 'bandpass'), g = I.G(0), o = I.panned(g, pan); s.connect(fl).connect(g); o.connect(out);
      g.gain.setValueAtTime(0, tt); g.gain.linearRampToValueAtTime(a, tt + d * 0.3); g.gain.setTargetAtTime(0, tt + d * 0.35, d * 0.35); s.start(tt, R() * 3); s.stop(tt + d * 3); s.onended = () => o.disconnect(); });
    if (R.chance(0.06)) b.at(t + 0.1, tt => { const o = ctx.createOscillator(), g = I.G(0), fl = I.lpf(700, 6, 'bandpass'); o.type = 'sawtooth'; o.frequency.setValueAtTime(R.range(90, 140), tt); o.frequency.linearRampToValueAtTime(R.range(70, 110), tt + 0.5); // a creak
      o.connect(fl).connect(g).connect(out); g.gain.setValueAtTime(0, tt); g.gain.linearRampToValueAtTime(0.05, tt + 0.08); g.gain.linearRampToValueAtTime(0, tt + 0.55); o.start(tt); o.stop(tt + 0.6); o.onended = () => g.disconnect(); });
    if (B && R.chance(0.04)) b.at(t, tt => oneShot(E, out, R.pick(B.tinks), tt, { rate: R.range(0.9, 1.1), gain: 0.08, pan: R.range(-0.5, 0.5), lp: 5000 }));
    return t + R.range(0.25, 0.8) / (0.6 + v * 0.5); }
  return b;
}
function gale(E, out) {
  const { R, I } = E, N = E.banks.get('noise'), b = bedBase(E, plan), t = E.now();
  const moan = b.loop(N.brown, t, { out, gain: 0 }), mf = I.lpf(260, 3, 'bandpass'); moan.src.disconnect(); moan.src.connect(mf).connect(moan.gain);
  const howl = b.loop(N.pink, t, { out, gain: 0 }), hf = I.lpf(700, 14, 'bandpass'); howl.src.disconnect(); howl.src.connect(hf).connect(howl.gain);
  const roar = b.loop(N.pink, t, { out, gain: 0.35, lp: 1400 });
  function plan(tt) { const s = R.range(0.4, 1.2), up = R.range(1.2, 3.2);
    b.at(tt, x => { moan.gain.gain.setTargetAtTime(0.4 + s * 0.6, x, up * 0.4); mf.frequency.setTargetAtTime(160 + s * 220, x, up * 0.5); howl.gain.gain.setTargetAtTime(0.05 + s * 0.07, x, up * 0.4); hf.frequency.setTargetAtTime(R.range(480, 1100), x, up * 0.6);
      roar.gain.gain.setTargetAtTime(0.25 + s * 0.3, x, 0.8); });
    return tt + up + R.range(0.2, 1.5); }
  return b;
}
// ==== /FEEL ====
export const BEDS = {
  surf: { make: (E, o) => surf(E, o), banks: ['noise'], trim: 0.5 },
  harbour: { make: (E, o) => water(E, o, { rigging: true }), banks: ['noise', 'bells'], sends: { hall: 0.1 }, trim: -2 },
  pond: { make: (E, o) => water(E, o, { soft: true }), banks: ['noise', 'bells'], trim: -4.7 },
  wind: { make: (E, o) => wind(E, o, { kind: 'wind' }), banks: ['noise'], trim: -6 },
  grass: { make: (E, o) => wind(E, o, { kind: 'grass' }), banks: ['noise'], trim: 1.6 },
  leaves: { make: (E, o) => wind(E, o, { kind: 'leaves' }), banks: ['noise'], trim: 1.5 },
  gulls: { make: (E, o, c) => gulls(E, o, c), banks: ['gulls'], sends: { hall: 0.12 }, trim: 0 },
  songbirds: { make: (E, o, c) => songbirds(E, o, c), banks: ['birds'], sends: { hall: 0.1 }, trim: -7.2 },
  cicadas: { make: (E, o) => cicadas(E, o), banks: ['cicadas'], trim: -1.4 },
  crickets: { make: (E, o) => crickets(E, o), banks: ['crickets'], trim: -3.8 },
  frogs: { make: (E, o) => frogs(E, o), banks: ['frogs'], sends: { hall: 0.1 }, trim: -5.6 },
  rain: { make: (E, o) => rain(E, o), banks: ['rain'], trim: -5.5 },
  rainwindow: { make: (E, o) => rainWindow(E, o), banks: ['rain'], trim: -7.7 },
  town: { make: (E, o) => town(E, o), banks: ['babble'], trim: -10.6 },
  crowd: { make: (E, o) => crowd(E, o), banks: ['babble'], sends: { room: 0.15 }, trim: -6.8 },
  clinks: { make: (E, o, c) => clinks(E, o, c), banks: ['room'], sends: { room: 0.3 }, trim: 0 },
  traffic: { make: (E, o) => traffic(E, o), banks: ['noise'], trim: -1.3 },
  fire: { make: (E, o) => fire(E, o), banks: ['room', 'noise'], sends: { room: 0.1 }, trim: -8 },
  roomtone: { make: (E, o) => roomtone(E, o), banks: ['noise'], trim: -22.4 },
  clock: { make: (E, o) => clock(E, o), banks: ['room'], sends: { room: 0.35 }, trim: 0 },
  foghorn: { make: (E, o) => foghorn(E, o), banks: ['bells'], sends: { hall: 0.6 }, trim: -5 },
  fireworks: { make: (E, o) => fireworks(E, o), banks: ['noise', 'room'], sends: { hall: 0.4 }, trim: -3 },
  storm: { make: (E, o) => storm(E, o), banks: ['rain', 'noise'], trim: -4 },
  gusts: { make: (E, o) => gusts(E, o), banks: ['noise'], trim: -5 },
  geese: { make: (E, o, c) => calls(E, o, c, 'geese', [4, 14], { burst: 4, lp: 7000 }), banks: ['animals'], sends: { hall: 0.15 }, trim: -6 },
  fox: { make: (E, o, c) => calls(E, o, c, 'fox', [25, 70], { lp: 5000 }), banks: ['animals'], sends: { hall: 0.3 }, trim: -9 },
  horses: { make: (E, o, c) => calls(E, o, c, 'horse', [14, 40], { lp: 4000, spread: 0.5 }), banks: ['animals'], sends: { room: 0.1 }, trim: -8 },
  seals: { make: (E, o, c) => calls(E, o, c, 'seal', [14, 40], { lp: 2500 }), banks: ['animals'], sends: { hall: 0.35 }, trim: -6 },
  road: { make: (E, o, c) => road(E, o, c), banks: ['noise'], trim: -3 }, hull: { make: (E, o, c) => hull(E, o, c), banks: ['noise', 'bells'], trim: -2 }, gale: { make: (E, o) => gale(E, o), banks: ['noise'], trim: -3 }, // FEEL
  ducks: { make: (E, o, c) => calls(E, o, c, 'mallard', [8, 26], { lp: 6000 }), banks: ['animals'], sends: { hall: 0.1 }, trim: -9 },
};
