// Every sound that is better made once than built from oscillators each time: struck and plucked strings
// (piano, upright bass, nylon guitar), an FM electric piano, drums, birds and insects, the murmur of a crowd,
// rain, fire, glasses, bells, and the interface's clicks. Rendered in plain JS into AudioBuffers, a little at
// a time (one job per idle slice), only when something needs them.
import { TAU, mtof, clamp, white, pink, brown, filt, resonator, onePoleLP, dcBlock, normalize, normalizeRms, fade, loopify, mixInto, softClip, toBuffer, peak } from './dsp.js';

const TONE_SR = 24000, LOW_SR = 16000, NAT_SR = 22050, KIT_SR = 44100;

// ---------------------------------------------------------------- strings (additive, two-stage decay)
// Partials stretched by inharmonicity B, shaped by where the hammer or finger strikes, the higher ones dying
// faster; 2-3 slightly detuned strings per note for the slow beating that makes a piano breathe.
function stringTone(sr, f0, o, R) {
  const len = Math.floor(o.len * sr), out = new Float32Array(len), fmax = Math.min(sr * 0.45, o.fmax || 9000);
  for (let n = 1; n <= (o.maxN || 40); n++) {
    const fn = n * f0 * Math.sqrt(1 + o.B * n * n); if (fn > fmax) break;
    const a = (Math.abs(Math.sin(Math.PI * n * o.strike)) * 0.92 + 0.08) / Math.pow(n, o.roll) / (1 + Math.pow(fn / o.tilt, 2));
    if (a < 2e-4) continue;
    const tau2 = o.tau2 / (1 + (fn - f0) / o.dHz), tau1 = o.tau1 / (1 + (fn - f0) / (o.dHz * 2));
    const S = n <= (o.beatN || 0) ? (o.strings || 1) : 1;
    for (let s = 0; s < S; s++) {
      const cents = S > 1 ? (s - (S - 1) / 2) * o.beat * (0.6 + 0.8 * R()) : 0, w = TAU * fn * Math.pow(2, cents / 1200) / sr;
      const c = Math.cos(w), sn = Math.sin(w), ph = R() * TAU; let x = Math.cos(ph), y = Math.sin(ph);
      let e1 = a * o.w1 / S, e2 = a * (1 - o.w1) / S; const k1 = Math.exp(-1 / (tau1 * sr)), k2 = Math.exp(-1 / (tau2 * sr));
      for (let i = 0; i < len; i++) {
        out[i] += y * (e1 + e2);
        const xn = x * c - y * sn; y = x * sn + y * c; x = xn; e1 *= k1; e2 *= k2;
        if ((i & 1023) === 0) { if (e1 + e2 < 1.5e-5) break; const r = 1.5 - 0.5 * (x * x + y * y); x *= r; y *= r; }
      }
    }
  }
  if (o.knock) { // the hammer's felt, or the finger on the string: a short soft noise
    const n = Math.floor(0.03 * sr), k = new Float32Array(n); for (let i = 0; i < n; i++) k[i] = (R() * 2 - 1) * Math.exp(-i / (o.knockT * sr));
    onePoleLP(k, o.knockF, sr); onePoleLP(k, o.knockF, sr); mixInto(out, k, 0, o.knock);
  }
  const att = Math.max(2, Math.floor(o.attack * sr)); for (let i = 0; i < att; i++) out[i] *= Math.sin(Math.PI / 2 * i / att);
  if (o.body) for (const [f, q, g] of o.body) filt(out, 'peaking', f, q, sr, g);
  if (o.lp) filt(out, 'lowpass', o.lp, 0.6, sr);
  dcBlock(out, 20, sr); fade(out, 0, Math.floor(0.35 * sr));
  return normalize(out, o.peak || 0.85);
}

function pianoNote(m, R) {
  const f0 = mtof(m), k = 261.6 / f0, sr = pianoSR(m);
  const loud = 1 - 0.28 * clamp((m - 62) / 34) + 0.08 * clamp((50 - m) / 20);
  return stringTone(sr, f0, {
    len: clamp(5 * Math.pow(k, 0.35), 2.3, 7), B: clamp(0.00011 * Math.pow(2, (m - 48) / 18), 0.00005, 0.0012),
    strike: 0.117 + R() * 0.012, roll: 0.82, tilt: 1700 + 4 * f0, tau1: clamp(0.34 * Math.pow(k, 0.35), 0.09, 0.8), tau2: clamp(2.8 * Math.pow(k, 0.55), 0.45, 7.5),
    w1: m > 84 ? 0.55 : 0.72, dHz: 520 + f0, strings: m >= 46 ? 3 : m >= 34 ? 2 : 1, beat: 0.9, beatN: 14, maxN: m < 40 ? 34 : 40, fmax: sr === TONE_SR ? 9200 : 7000,
    attack: m < 48 ? 0.0035 : 0.0018, knock: 0.05, knockT: 0.004, knockF: Math.min(3500, f0 * 3 + 500), peak: 0.85 * loud,
    body: [[f0 < 200 ? 140 : 300, 1.2, 1.5]],
  }, R);
}
const pianoSR = m => (m < 50 ? LOW_SR : TONE_SR);
function bassNote(m, R) { // an upright, plucked with the side of the finger: round, woody, short
  const f0 = mtof(m);
  return stringTone(LOW_SR, f0, {
    len: 3.4, B: 0.00004, strike: 0.2 + R() * 0.03, roll: 1.25, tilt: 650 + 2 * f0, tau1: 0.09, tau2: clamp(1.5 * Math.pow(55 / f0, 0.3), 0.7, 2),
    w1: 0.5, dHz: 260, strings: 1, maxN: 30, fmax: 3000, attack: 0.006, knock: 0.18, knockT: 0.008, knockF: 380, body: [[110, 1.4, 3], [240, 1.6, 2.5], [900, 1, -3]], lp: 2200,
  }, R);
}
function guitarNote(m, R) { // nylon strings, plucked near the soundhole
  const f0 = mtof(m);
  return stringTone(NAT_SR, f0, {
    len: 3, B: 0.00002, strike: 0.14 + R() * 0.02, roll: 1.02, tilt: 2400, tau1: 0.16, tau2: clamp(1.7 * Math.pow(196 / f0, 0.4), 0.6, 2.6),
    w1: 0.45, dHz: 700, strings: 1, maxN: 36, fmax: 8000, attack: 0.0015, knock: 0.03, knockT: 0.002, knockF: 2500, body: [[105, 1.3, 3], [205, 1.5, 2], [2800, 1, -2]],
  }, R);
}
function epianoNote(m, R) { // FM tine piano: a bell on the attack, a warm sine-ish body
  const sr = NAT_SR, f = mtof(m), len = Math.floor(clamp(3.2 * Math.pow(261.6 / f, 0.25), 1.6, 3.6) * sr), b = new Float32Array(len), k = 261.6 / f;
  const ta = 0.45 * Math.pow(k, 0.3), tb = 2.4 * Math.pow(k, 0.5), tf = f * 14 < 9500 ? f * 14 : f * 4.2;
  for (let i = 0; i < len; i++) {
    const t = i / sr, I = 0.3 + 1.5 * Math.exp(-t / 0.28), env = (0.55 * Math.exp(-t / ta) + 0.45 * Math.exp(-t / tb)) * (1 - Math.exp(-t / 0.0015));
    b[i] = env * (Math.sin(TAU * f * t + I * Math.sin(TAU * f * t)) + 0.1 * Math.exp(-t / 0.014) * Math.sin(TAU * tf * t));
  }
  dcBlock(b, 20, sr); fade(b, 0, Math.floor(0.3 * sr)); return normalize(b, 0.8);
}
const pitchedBank = (lo, hi, step, make, sr) => ({
  jobs: (ctx, R) => { const js = []; for (let m = lo; m <= hi; m += step) js.push(() => ({ m, buf: toBuffer(ctx, make(m, R), typeof sr === 'function' ? sr(m) : sr) })); return js; },
  build: parts => ({ list: parts, at(m) { let best = parts[0], d = 1e9; for (const p of parts) { const e = Math.abs(p.m - m); if (e < d) { d = e; best = p; } } return best; } }),
});

// ---------------------------------------------------------------- drums
function kit(R, part) { // in three jobs, so no one slice of time is long
  const sr = KIT_SR, N = s => new Float32Array(Math.floor(s * sr)), K = {};
  const kick = (f1, f2, ft, at, click, len = 0.5) => { const b = N(len); let ph = 0; for (let i = 0; i < b.length; i++) { const t = i / sr, f = f2 + (f1 - f2) * Math.exp(-t / ft); ph += TAU * f / sr; b[i] = Math.sin(ph) * Math.exp(-t / at) * (1 - Math.exp(-t / 0.0012)); }
    const c = white(Math.floor(0.01 * sr), R); for (let i = 0; i < c.length; i++) c[i] *= Math.exp(-i / (0.0018 * sr)); onePoleLP(c, 2500, sr); mixInto(b, c, 0, click); softClip(b, 1.4); fade(b, 0, 2000); return normalize(dcBlock(b, 12, sr), 0.95); };
  if (part === 0) {
  K.kick = kick(105, 47, 0.04, 0.3, 0.35);
  K.kick2 = kick(90, 52, 0.032, 0.22, 0.25, 0.4);
  K.kickJ = kick(70, 50, 0.02, 0.16, 0.1, 0.35);
  const metal = (len, tau, hp) => { const b = N(len), fs = [205.3, 304.4, 369.6, 522.7, 540, 800].map(f => f * 1.6); for (let i = 0; i < b.length; i++) { const t = i / sr; let s = 0; for (const f of fs) s += Math.sin(TAU * f * t) > 0 ? 1 : -1; b[i] = s / 6 * 0.5 + (R() * 2 - 1) * 0.5; }
    filt(b, 'highpass', hp, 0.7, sr); filt(b, 'highpass', hp, 0.7, sr); filt(b, 'lowpass', 13000, 0.7, sr); for (let i = 0; i < b.length; i++) { const t = i / sr; b[i] *= Math.exp(-t / tau) * (1 - Math.exp(-t / 0.0006)); } fade(b, 0, 600); return normalize(b, 0.8); };
  K.hatC = metal(0.12, 0.022, 7000); K.hatO = metal(0.7, 0.17, 6500); K.chick = metal(0.12, 0.03, 4500);
  { const t = white(Math.floor(0.03 * sr), R); for (let i = 0; i < t.length; i++) t[i] *= Math.exp(-i / (0.006 * sr)); onePoleLP(t, 600, sr); mixInto(K.chick, t, 0, 0.6); normalize(K.chick, 0.8); }
  }
  if (part === 1) {
  { const b = N(0.16); for (let i = 0; i < b.length; i++) { const t = i / sr; b[i] = (R() * 2 - 1) * Math.min(1, t / 0.008) * Math.exp(-Math.max(0, t - 0.008) / 0.03); } filt(b, 'bandpass', 5600, 1.1, sr); filt(b, 'highpass', 3000, 0.7, sr); fade(b, 0, 800); K.shaker = normalize(b, 0.8); }
  { const b = N(0.4); for (const [at, g] of [[0, .7], [0.009, .8], [0.019, .75], [0.028, 1]]) for (let i = Math.floor(at * sr); i < b.length; i++) { const t = i / sr - at; const tail = at === 0.028 ? Math.exp(-t / 0.09) : Math.exp(-t / 0.004); b[i] += (R() * 2 - 1) * g * tail; }
    filt(b, 'bandpass', 1150, 0.9, sr); filt(b, 'highpass', 450, 0.7, sr); fade(b, 0, 2000); K.clap = normalize(b, 0.85); }
  { const b = N(0.35); for (let i = 0; i < b.length; i++) { const t = i / sr; b[i] = (R() * 2 - 1) * Math.exp(-t / 0.06) * 0.7 + Math.sin(TAU * 185 * t) * Math.exp(-t / 0.05) * 0.6 + Math.sin(TAU * 330 * t) * Math.exp(-t / 0.03) * 0.3; }
    filt(b, 'lowpass', 7000, 0.7, sr); dcBlock(b, 30, sr); fade(b, 0, 1500); K.snare = normalize(b, 0.85); }
  { const b = N(0.12); for (let i = 0; i < b.length; i++) { const t = i / sr; b[i] = (Math.sin(TAU * 1720 * t) * 0.6 + Math.sin(TAU * 820 * t) * 0.5) * Math.exp(-t / 0.011) + (R() * 2 - 1) * Math.exp(-t / 0.002) * 0.4; } fade(b, 0, 400); K.rim = normalize(dcBlock(b, 30, sr), 0.7); }
  const conga = (f0, len) => { const b = N(len); let ph = 0, ph2 = 0; for (let i = 0; i < b.length; i++) { const t = i / sr, f = f0 * (1 + 0.1 * Math.exp(-t / 0.012)); ph += TAU * f / sr; ph2 += TAU * f * 1.52 / sr; b[i] = Math.sin(ph) * Math.exp(-t / 0.13) + Math.sin(ph2) * Math.exp(-t / 0.04) * 0.25 + (R() * 2 - 1) * Math.exp(-t / 0.0025) * 0.35; }
    filt(b, 'lowpass', 5000, 0.7, sr); fade(b, 0, 1500); return normalize(dcBlock(b, 30, sr), 0.85); };
  K.congaH = conga(335, 0.5); K.congaL = conga(228, 0.6);
  // brushes: a tap (wires against the head) and a sweep (the brush circling)
  { const b = N(0.3); for (let i = 0; i < b.length; i++) { const t = i / sr; b[i] = (R() * 2 - 1) * (Math.exp(-t / 0.035) + 0.12 * Math.exp(-t / 0.14)) * (1 - Math.exp(-t / 0.0015)) + Math.sin(TAU * 190 * t) * Math.exp(-t / 0.04) * 0.12; }
    filt(b, 'bandpass', 3400, 0.55, sr); filt(b, 'lowpass', 9000, 0.7, sr); fade(b, 0, 1000); K.brush = normalize(b, 0.8); }
  { const b = N(0.9), grain = white(b.length, R); onePoleLP(grain, 35, sr); normalize(grain, 1);
    for (let i = 0; i < b.length; i++) { const t = i / b.length; b[i] = (R() * 2 - 1) * Math.pow(Math.sin(Math.PI * t), 1.6) * (0.7 + 0.3 * grain[i]); }
    filt(b, 'bandpass', 2900, 0.5, sr); filt(b, 'highpass', 900, 0.7, sr); K.sweep = normalize(b, 0.7); }
  }
  if (part === 2) {
  { const b = N(2.2), parts = []; for (let k = 0; k < 34; k++) { const f = 380 * Math.pow(24, R()); parts.push([f, Math.pow(f / 400, -0.45) * R.range(0.4, 1), 0.5 + 1.5 * Math.pow(400 / f, 0.35), R() * TAU]); }
    parts.push([2150, 0.5, 1.6, 0], [3240, 0.35, 1.3, 1]);
    for (const [f, a, tau, ph] of parts) { const w = TAU * f / sr, c = Math.cos(w), sn = Math.sin(w), k = Math.exp(-1 / (tau * sr)); let x = Math.cos(ph), y = Math.sin(ph), e = a; for (let i = 0; i < b.length; i++) { b[i] += y * e; const xn = x * c - y * sn; y = x * sn + y * c; x = xn; e *= k; } }
    const st = white(Math.floor(0.01 * sr), R); for (let i = 0; i < st.length; i++) st[i] *= Math.exp(-i / (0.0015 * sr)); filt(st, 'highpass', 4000, 0.7, sr); mixInto(b, st, 0, 1.5);
    for (let i = 0; i < 80; i++) b[i] *= i / 80; filt(b, 'highpass', 300, 0.7, sr); filt(b, 'lowpass', 11000, 0.7, sr); fade(b, 0, 9000); K.ride = normalize(b, 0.75); }
  }
  return K;
}

// ---------------------------------------------------------------- the natural world
function tone(b, sr, at, dur, fOf, amp, { h2 = 0.06, atk = 0.012, rel = 0.02, noise = 0, R } = {}) {
  let ph = 0; const i0 = Math.floor(at * sr), n = Math.floor(dur * sr);
  for (let i = 0; i < n && i0 + i < b.length; i++) { const u = i / n, t = i / sr, f = fOf(u); ph += TAU * f / sr;
    const e = Math.min(1, t / atk, (dur - t) / rel); if (e <= 0) continue;
    b[i0 + i] += amp * e * (Math.sin(ph) + h2 * Math.sin(2 * ph) + (noise ? noise * (R() * 2 - 1) : 0)); }
}
function gullCall(R) {
  const sr = NAT_SR, n = R.int(2, 6), long = R.chance(0.6), fb = R.range(760, 980), b = new Float32Array(Math.floor(3 * sr));
  let t = 0.02; const rasp = white(b.length, R); onePoleLP(rasp, 90, sr); normalize(rasp, 1);
  for (let k = 0; k < n; k++) {
    const d = k === 0 && long ? R.range(0.45, 0.65) : R.range(0.16, 0.26), f = fb * (1 - 0.035 * k), i0 = Math.floor(t * sr), N = Math.floor(d * sr); let ph = 0;
    for (let i = 0; i < N && i0 + i < b.length; i++) { const u = i / N, fr = f * (u < 0.22 ? 0.72 + 0.28 * Math.sin(u / 0.22 * Math.PI / 2) : 1 - 0.3 * Math.pow((u - 0.22) / 0.78, 1.4));
      ph += TAU * fr / sr; const e = Math.min(1, u * d / 0.018, (1 - u) * d / 0.045);
      let s = 0; for (let h = 1, a = 1; h <= 7; h++, a *= 0.62) s += a * Math.sin(h * ph);
      b[i0 + i] += e * s * (1 + 0.45 * rasp[i0 + i]) + e * 0.12 * (R() * 2 - 1); }
    t += d + R.range(0.07, 0.15);
  }
  filt(b, 'peaking', 2300, 1, sr, 6); filt(b, 'lowpass', 5200, 0.7, sr); filt(b, 'highpass', 500, 0.7, sr);
  return normalize(fade(b.slice(0, Math.floor((t + 0.1) * sr)), 50, 400), 0.8);
}
function birdSong(R, kind) {
  const sr = NAT_SR, b = new Float32Array(Math.floor(3.2 * sr)); let t = 0.02;
  if (kind === 'warble') { const n = R.int(4, 8); for (let k = 0; k < n; k++) { const d = R.range(0.06, 0.15), f1 = R.range(2100, 3700), f2 = f1 + R.range(-900, 700), vib = R.chance(0.4) ? R.range(30, 60) : 0; tone(b, sr, t, d, u => f1 + (f2 - f1) * u + (vib ? 120 * Math.sin(TAU * vib * u * d) : 0), R.range(0.5, 1), { atk: 0.008, rel: 0.015 }); t += d + R.range(0.025, 0.08); } }
  if (kind === 'whistle') { const f1 = R.range(3500, 4000); tone(b, sr, t, 0.36, u => f1 * (1 - 0.02 * u), 1, { atk: 0.03, rel: 0.05, h2: 0.02 }); t += 0.44; tone(b, sr, t, 0.32, u => f1 * 0.84 * (1 - 0.015 * u), 0.85, { atk: 0.03, rel: 0.06, h2: 0.02 }); t += 0.34; }
  if (kind === 'cardinal') { const n = R.int(3, 6), up = R.chance(0.35); for (let k = 0; k < n; k++) { const d = up ? 0.14 : 0.2; tone(b, sr, t, d, u => up ? 2000 + 1900 * u * u : 3900 - 1800 * Math.sqrt(u), 0.9, { atk: 0.01, rel: 0.03 }); t += d + 0.07; } }
  if (kind === 'trill') { const n = R.int(14, 24), rate = R.range(14, 20), f = R.range(4200, 5200); for (let k = 0; k < n; k++) { const d = 0.6 / rate; tone(b, sr, t, d, u => f * (1.08 - 0.16 * u) * (1 - 0.004 * k), Math.sin(Math.PI * (k + 0.5) / n) ** 0.5, { atk: 0.005, rel: 0.008 }); t += 1 / rate; } }
  if (kind === 'dove') { const f = R.range(480, 540); for (const [d, a, b2, g, gap] of [[0.3, 0.92, 1.08, .6, 0], [0.62, 1.08, 1.02, 1, 0.02], [0.42, 1.0, 0.92, .8, 0.32], [0.5, 0.92, 0.9, .7, 0.24], [0.52, 0.9, 0.88, .65, 0]]) { tone(b, sr, t, d, u => f * (a + (b2 - a) * u), g, { atk: 0.08, rel: 0.12, h2: 0.12 }); t += d + gap; } }
  const out = b.slice(0, Math.floor((t + 0.05) * sr)); filt(out, 'highpass', kind === 'dove' ? 250 : 1200, 0.7, sr); return normalize(fade(out, 20, 200), kind === 'dove' ? 0.5 : 0.8);
}
function cicada(R) { // a dog-day cicada: the whine swells, holds, and runs down
  const sr = NAT_SR, L = R.range(7, 10), n = Math.floor(L * sr), b = new Float32Array(n), r1 = resonator(sr), r2 = resonator(sr), fc = R.range(4300, 5000);
  let ph = 0; const wob = R.range(0.4, 0.9);
  for (let i = 0; i < n; i++) { const t = i / sr, u = t / L, end = clamp((u - 0.72) / 0.28), env = clamp(t / 2.2) ** 1.5 * (1 - end ** 1.2) * (1 + 0.12 * Math.sin(TAU * wob * t)), rate = 205 * (1 - 0.25 * end);
    ph += rate / sr; const p = ph % 1, pulse = p < 0.35 ? Math.sin(Math.PI * p / 0.35) : 0;
    if ((i & 63) === 0) { const f = fc * (1 - 0.15 * end); r1.tune(f, 6); r2.tune(f * 1.02, 5); }
    b[i] = r2.step(r1.step((R() * 2 - 1) * pulse)) * env; }
  return normalize(fade(b, 200, 2000), 0.8);
}
function cricketLoop(R, kind) {
  const sr = NAT_SR, L = 4, xf = 0.3, b = new Float32Array(Math.floor((L + xf) * sr));
  if (kind === 'field') { const f = R.range(4300, 4700), per = R.range(0.38, 0.5), pulses = R.int(3, 4); for (let t = R.range(0, .2); t < L + xf; t += per * R.range(0.95, 1.05)) for (let p = 0; p < pulses; p++) tone(b, sr, t + p * 0.036, 0.019, () => f, p === 0 ? 0.7 : 1, { atk: 0.006, rel: 0.008, h2: 0.05 }); }
  else { const f = R.range(2750, 3000), per = R.range(0.42, 0.5); for (let t = 0.05; t < L + xf; t += per) for (let p = 0; p < 7; p++) tone(b, sr, t + p * 0.022, 0.012, () => f, Math.sin(Math.PI * (p + .5) / 7), { atk: 0.004, rel: 0.005, h2: 0.03 }); }
  return normalize(loopify(b, Math.floor(xf * sr)), 0.7);
}
function peeperLoop(R) {
  const sr = NAT_SR, L = 6, xf = 0.4, b = new Float32Array(Math.floor((L + xf) * sr));
  for (let k = 0; k < 6; k++) { const f = R.range(2600, 3200), per = R.range(0.8, 1.4), g = R.range(0.3, 1); for (let t = R.range(0, per); t < L + xf; t += per * R.range(0.9, 1.1)) tone(b, sr, t, 0.13, u => f * (0.88 + 0.12 * u), g, { atk: 0.02, rel: 0.02, h2: 0.04 }); }
  return normalize(loopify(b, Math.floor(xf * sr)), 0.7);
}
function bullfrog(R) {
  const sr = LOW_SR, b = new Float32Array(Math.floor(2.2 * sr)); let t = 0.05;
  for (const d of [0.32, 0.18, 0.55].slice(0, R.int(2, 3))) { const f = R.range(95, 125), i0 = Math.floor(t * sr), n = Math.floor(d * sr); let ph = 0;
    for (let i = 0; i < n; i++) { const u = i / n; ph += f / sr; const p = ph % 1; b[i0 + i] += (p < 0.15 ? 1 : 0) * Math.min(1, u * d / 0.04, (1 - u) * d / 0.08) * (0.8 + 0.2 * Math.sin(TAU * 18 * i / sr)); }
    t += d + 0.12; }
  filt(b, 'lowpass', 520, 0.9, sr); filt(b, 'lowpass', 900, 0.7, sr); dcBlock(b, 40, sr); return normalize(b.slice(0, Math.floor((t + 0.1) * sr)), 0.8);
}

// ---------------------------------------------------------------- people: a murmur of voices
const VOWELS = [[800, 1200], [500, 1800], [320, 2300], [520, 900], [340, 800], [650, 1650], [450, 1400]];
function babbleJobs(ctx, R, voices, bright, name) { // one job per voice, then one to finish the loop
  const sr = LOW_SR, L = 9, xf = 0.8, n = Math.floor((L + xf) * sr), Lc = new Float32Array(n), Rc = new Float32Array(n), jobs = [];
  for (let v = 0; v < voices; v++) jobs.push(() => {
    const fb = R.chance(0.5) ? R.range(95, 135) : R.range(175, 235), pan = R.range(-0.8, 0.8), gain = R.range(0.35, 1), F1 = resonator(sr), F2 = resonator(sr), F3 = resonator(sr);
    F3.tune(2600, 7); let t = R.range(0, 1.5), ph = 0, last = 0, f1 = 500, f2 = 1500;
    while (t < L + xf) {
      const pl = R.range(0.7, 2.6), i0 = Math.floor(t * sr), N = Math.min(Math.floor(pl * sr), n - i0); let sylEnd = 0, tf1 = 500, tf2 = 1500, sylLen = 1, sylAt = 0, fric = 0;
      for (let i = 0; i < N; i++) {
        const u = i / N;
        if (i >= sylEnd) { sylAt = i; sylLen = Math.floor(R.range(0.1, 0.24) * sr); sylEnd = i + sylLen; const vw = R.pick(VOWELS); tf1 = vw[0] * (fb > 160 ? 1.15 : 1); tf2 = vw[1] * (fb > 160 ? 1.12 : 1); fric = R.chance(0.3) ? R.range(0.15, 0.4) : 0; }
        const s = (i - sylAt) / sylLen, se = Math.pow(Math.sin(Math.PI * Math.min(1, s)), 0.6);
        f1 += (tf1 - f1) * 0.004; f2 += (tf2 - f2) * 0.004;
        if ((i & 31) === 0) { F1.tune(f1, 5); F2.tune(f2, 9); }
        const f0 = fb * (1.12 - 0.22 * u) * (1 + 0.06 * Math.sin(TAU * 2.3 * (t + i / sr) + v));
        ph += f0 / sr; const p = ph % 1, g = p < 0.6 ? Math.pow(Math.sin(Math.PI * p / 0.6), 2) : 0, src = g - last; last = g;
        const asp = (R() * 2 - 1) * 0.04, fr = s < 0.18 && fric ? (R() * 2 - 1) * fric * (1 - s / 0.18) : 0;
        const y = (F1.step(src + asp) + 0.55 * F2.step(src + asp) + 0.25 * F3.step(src * 0.5 + fr)) * se * Math.min(1, u * pl / 0.08, (1 - u) * pl / 0.15) * gain;
        Lc[i0 + i] += y * (1 - pan) * 0.5; Rc[i0 + i] += y * (1 + pan) * 0.5;
      }
      t += pl + R.range(0.25, 1.4);
    }
    return null;
  });
  jobs.push(() => {
    for (const c of [Lc, Rc]) { filt(c, 'lowpass', bright, 0.7, sr); filt(c, 'highpass', 140, 0.7, sr); }
    const a = loopify(Lc, Math.floor(xf * sr)), b2 = loopify(Rc, Math.floor(xf * sr)); normalizeRms(a, 0.16); normalizeRms(b2, 0.16); return [name, toBuffer(ctx, [a, b2], sr)];
  });
  return jobs;
}

// ---------------------------------------------------------------- weather, fire, glass, bells
function rainLoop(R, window) {
  const sr = window ? NAT_SR : 32000, L = window ? 8 : 6, xf = 0.5, n = Math.floor((L + xf) * sr), out = [];
  for (let ch = 0; ch < 2; ch++) {
    const b = pink(n, R); filt(b, 'highpass', window ? 150 : 450, 0.7, sr); filt(b, 'lowpass', window ? 1100 : 6500, 0.7, sr); for (let i = 0; i < n; i++) b[i] *= window ? 0.5 : 0.7;
    const rate = window ? 7 : 90, drop = new Float32Array(Math.floor(0.012 * sr));
    for (let t = 0; t < L + xf; t += -Math.log(1 - R()) / rate) {
      const f = window ? R.range(2500, 6500) : R.range(1400, 5500), a = Math.min(0.6, 0.12 / Math.pow(R() + 0.05, 0.6)) * (window ? 0.35 : 0.12), tau = R.range(0.002, window ? 0.01 : 0.006);
      for (let i = 0; i < drop.length; i++) drop[i] = (Math.sin(TAU * f * i / sr) * 0.7 + (R() * 2 - 1) * 0.5) * Math.exp(-i / (tau * sr));
      mixInto(b, drop, Math.floor(t * sr), a);
    }
    if (window) { const tr = pink(n, R); filt(tr, 'bandpass', 1800, 2, sr); const mod = white(n, R); onePoleLP(mod, 3, sr); normalize(mod, 1); for (let i = 0; i < n; i++) b[i] += tr[i] * Math.max(0, mod[i]) * 0.5; }
    out.push(loopify(b, Math.floor(xf * sr)));
  }
  const pk = Math.max(...out.map(peak)); for (const c of out) for (let i = 0; i < c.length; i++) c[i] *= 0.7 / pk; // by peak: the odd fat drop must not jump out
  return { chans: out, sr };
}
function crackleLoop(R) {
  const sr = 32000, L = 8, xf = 0.4, n = Math.floor((L + xf) * sr), out = [];
  for (let ch = 0; ch < 2; ch++) {
    const b = pink(n, R); filt(b, 'bandpass', 2500, 0.6, sr); for (let i = 0; i < n; i++) b[i] *= 0.035;
    let t = 0; while (t < L + xf) { const cluster = R.chance(0.15) ? R.int(3, 8) : 1; for (let c = 0; c < cluster; c++) { const at = Math.floor((t + c * R.range(0.004, 0.02)) * sr), tau = R.range(0.0002, 0.0015) * sr, a = Math.min(0.3, 0.06 / Math.pow(R() + 0.05, 0.6)), bright = R() < 0.6;
        let y = 0; for (let i = 0; i < tau * 6 && at + i < n; i++) { const w = (R() * 2 - 1) * Math.exp(-i / tau); y = bright ? w - y * 0.2 : y * 0.7 + w * 0.3; b[at + i] += y * a; } }
      t += -Math.log(1 - R()) / R.range(6, 22); }
    filt(b, 'highpass', 300, 0.7, sr); out.push(loopify(b, Math.floor(xf * sr)));
  }
  const pk = Math.max(...out.map(peak)); for (const c of out) for (let i = 0; i < c.length; i++) c[i] *= 0.7 / pk;
  return out;
}
function partials(sr, len, list, R, { attack = 0.002, noise = 0, noiseT = 0.002, noiseF = 4000 } = {}) {
  const b = new Float32Array(Math.floor(len * sr));
  for (const [f, a, tau, beat = 0] of list) { if (f > sr * 0.45) continue; const w = TAU * f / sr, w2 = TAU * (f + beat) / sr, ph = R() * TAU; for (let i = 0; i < b.length; i++) { const e = Math.exp(-i / (tau * sr)); if (e < 1e-4) break; b[i] += a * e * (beat ? 0.5 * (Math.sin(w * i + ph) + Math.sin(w2 * i)) : Math.sin(w * i + ph)); } }
  if (noise) { const k = white(Math.floor(noiseT * 8 * sr), R); for (let i = 0; i < k.length; i++) k[i] *= Math.exp(-i / (noiseT * sr)); filt(k, 'bandpass', noiseF, 0.8, sr); mixInto(b, k, 0, noise); }
  const at = Math.floor(attack * sr); for (let i = 0; i < at; i++) b[i] *= i / at;
  return fade(b, 0, Math.floor(Math.min(0.2, len / 4) * sr));
}
function clinks(R) {
  const sr = 32000, list = [];
  for (let k = 0; k < 3; k++) { const f = R.range(2000, 3400); list.push(normalize(partials(sr, 1.2, [[f, 1, 0.45, 2], [f * 2.32, 0.5, 0.22], [f * 4.25, 0.25, 0.1]], R, { noise: 0.3 }), 0.7)); }
  for (let k = 0; k < 2; k++) { const f = R.range(3000, 4800); list.push(normalize(partials(sr, 0.3, [[f, 1, 0.07], [f * 1.47, 0.7, 0.05], [f * 2.09, 0.5, 0.04], [f * 2.56, 0.3, 0.03]], R, { noise: 0.4 }), 0.6)); }
  for (let k = 0; k < 2; k++) { const f = R.range(1300, 1900); list.push(normalize(partials(sr, 0.5, [[f, 1, 0.12], [f * 2.1, 0.5, 0.07], [f * 3.7, 0.2, 0.04]], R, { noise: 0.5, noiseF: 2500 }), 0.6)); }
  return list;
}
function bell(R) { // a church bell: hum, prime, the minor-third tierce, quint, nominal, shimmering
  const p = 196, sr = NAT_SR;
  const b = partials(sr, 7, [[p * 0.5, 0.45, 3.5, 0.35], [p, 0.5, 2.6, 0.5], [p * 1.2, 0.55, 2.2, 0.6], [p * 1.5, 0.25, 1.6], [p * 2, 0.8, 1.5, 0.8], [p * 2.5, 0.3, 0.8], [p * 2.67, 0.15, 0.7], [p * 3, 0.25, 0.6], [p * 4.2, 0.12, 0.35]], R, { attack: 0.003, noise: 0.5, noiseF: 1800, noiseT: 0.004 });
  filt(b, 'lowpass', 4000, 0.7, sr); return normalize(b, 0.8);
}
function tinks(R) { const sr = NAT_SR, list = []; for (let k = 0; k < 3; k++) { const f = R.range(900, 1500), b = partials(sr, 1.6, [[f, 1, 0.7, 1.5], [f * 2.76, 0.5, 0.3], [f * 5.4, 0.25, 0.12]], R, { noise: 0.3 }); if (R.chance(0.6)) mixInto(b, b.slice(0, b.length - 4000), Math.floor(R.range(0.12, 0.3) * sr), 0.5); list.push(normalize(b, 0.7)); } return list; }
function tick(R, f) { const sr = NAT_SR, b = partials(sr, 0.12, [[f, 1, 0.012], [f * 1.8, 0.4, 0.006]], R, { attack: 0.0005, noise: 0.6, noiseF: f * 1.4, noiseT: 0.0015 }); return normalize(b, 0.6); }
function foghorn(R) { // two notes, low and long, from somewhere out on the water
  const sr = LOW_SR, b = new Float32Array(Math.floor(5.2 * sr));
  for (const [at, d, f] of [[0.05, 1.9, 186], [2.0, 2.5, 148]]) { const i0 = Math.floor(at * sr), n = Math.floor(d * sr); let ph = 0;
    for (let i = 0; i < n; i++) { const t = i / sr; ph += f * (1 + 0.004 * Math.sin(TAU * 4.5 * t)) / sr; let s = 0; for (let h = 1; h <= 12; h++) s += Math.sin(TAU * h * ph) / h; b[i0 + i] += s * Math.min(1, t / 0.35, (d - t) / 0.5); } }
  filt(b, 'lowpass', 650, 0.8, sr); filt(b, 'peaking', 380, 1.2, sr, 5); return normalize(fade(b, 40, 2000), 0.8);
}

// ---------------------------------------------------------------- wild animals (and the Dunns' horses)
// a voiced call: a pitch contour (Hz over 0..1), harmonics through formants, a breath of noise; amplitude over 0..1
function voice(sr, len, f0, amp, R, { formants = [[1000, 4, 6]], harmonics = 16, tilt = 1, noise = 0.1, noiseF = 1500, rough = 0 } = {}) {
  const n = Math.floor(len * sr), b = new Float32Array(n); let ph = 0;
  for (let i = 0; i < n; i++) { const u = i / n, f = f0(u) * (1 + (rough ? Math.sin(TAU * 31 * i / sr) * rough * 0.02 : 0)); ph += f / sr; let v = 0;
    for (let h = 1; h <= harmonics; h++) { if (f * h > sr * 0.45) break; v += Math.sin(TAU * h * ph) / Math.pow(h, tilt); }
    b[i] = v * amp(u) * (rough ? 1 - rough * 0.5 * (0.5 + 0.5 * Math.sin(TAU * 27 * i / sr)) : 1); }
  const out = new Float32Array(n); for (const [f, q, g] of formants) { const c = b.slice(); filt(c, 'bandpass', f, q, sr); mixInto(out, c, 0, g); }
  if (noise) { const w = white(n, R); filt(w, 'bandpass', noiseF, 0.8, sr); for (let i = 0; i < n; i++) out[i] += w[i] * noise * amp(i / n); }
  dcBlock(out, 30, sr); return out;
}
const env = (a, s, r) => u => (u < a ? u / a : u > 1 - r ? Math.max(0, (1 - u) / r) : 1) * s;
function honk(R) { // a Canada goose: "ha-onk", the voice breaking upward in the middle
  const sr = NAT_SR, b = new Float32Array(Math.floor(0.7 * sr)), lo = R.range(280, 330);
  const one = (at, len, up) => mixInto(b, voice(sr, len, u => lo * (u < 0.3 ? 1 : up) * (1 - 0.08 * u), env(0.08, 1, 0.3), R, { formants: [[1100, 3, 5], [2400, 4, 3]], harmonics: 18, tilt: 0.8, noise: 0.25, noiseF: 2000, rough: 0.6 }), Math.floor(at * sr), 1);
  one(0, 0.12, 1); one(0.13, 0.22, R.range(1.25, 1.4)); if (R.chance(0.5)) one(0.42, 0.18, 1.3); return normalize(fade(b, 20, 800), 0.8);
}
function bark(R) { // a red fox: a short hoarse "wow", rising and falling, two or three in a row
  const sr = NAT_SR, b = new Float32Array(Math.floor(2.6 * sr)), k = R.int(2, 3);
  for (let j = 0; j < k; j++) { const f = R.range(520, 680); mixInto(b, voice(sr, 0.2, u => f * (1 + 0.5 * Math.sin(Math.PI * u)), env(0.1, 1, 0.45), R, { formants: [[1300, 2.5, 5], [2600, 3, 2]], harmonics: 14, tilt: 1, noise: 0.5, noiseF: 1800, rough: 0.9 }), Math.floor(j * R.range(0.7, 0.95) * sr), 1); }
  return normalize(fade(b, 20, 2000), 0.75);
}
function snort(R) { // a horse blowing out through its nose: a fluttering rush of air
  const sr = NAT_SR, n = Math.floor(0.65 * sr), b = white(n, R); filt(b, 'bandpass', R.range(500, 700), 0.7, sr); filt(b, 'lowpass', 1800, 0.7, sr);
  for (let i = 0; i < n; i++) { const u = i / n, e = u < 0.05 ? u / 0.05 : Math.exp(-(u - 0.05) * 4); b[i] *= e * (0.55 + 0.45 * Math.sin(TAU * R.range(22, 30) * i / sr)); }
  return normalize(fade(b, 10, 1500), 0.7);
}
function nicker(R) { // a low whicker: soft pulses deep in the chest
  const sr = LOW_SR; return normalize(fade(voice(sr, 0.9, u => 105 * (1 - 0.15 * u), u => (u < 0.05 ? u / 0.05 : 1 - u) * (0.5 + 0.5 * Math.max(0, Math.sin(TAU * 11 * u * 0.9))), R, { formants: [[400, 1.5, 4], [900, 2, 2]], harmonics: 20, tilt: 1.1, noise: 0.15, noiseF: 500 }), 20, 1500), 0.7);
}
function sealCall(R) { // a harbour seal: a low growling moan carried over the water
  const sr = LOW_SR, f = R.range(95, 140); return normalize(fade(voice(sr, R.range(1, 1.6), u => f * (1 + 0.25 * Math.sin(Math.PI * u) - 0.1 * u) * (1 + 0.03 * Math.sin(TAU * 6 * u)), env(0.2, 1, 0.4), R, { formants: [[350, 2, 5], [800, 3, 2]], harmonics: 22, tilt: 1, noise: 0.2, noiseF: 600, rough: 1 }), 30, 2500), 0.7);
}
function quacks(R) { // a mallard hen: "quack quack quack", each a little lower and shorter
  const sr = NAT_SR, b = new Float32Array(Math.floor(1.2 * sr)), k = R.int(2, 4);
  for (let j = 0; j < k; j++) { const f = R.range(230, 270) * (1 - j * 0.06); mixInto(b, voice(sr, 0.16 - j * 0.015, u => f * (1 - 0.15 * u), env(0.06, 1, 0.5), R, { formants: [[1200, 3, 5], [2700, 4, 2]], harmonics: 20, tilt: 0.7, noise: 0.15, noiseF: 1500, rough: 0.5 }), Math.floor(j * 0.24 * sr), 1 - j * 0.12); }
  return normalize(fade(b, 20, 1000), 0.75);
}

// ---------------------------------------------------------------- the interface
function uiSounds(R) {
  const sr = KIT_SR, S = {};
  { const b = new Float32Array(Math.floor(0.07 * sr)); let ph = 0; for (let i = 0; i < b.length; i++) { const t = i / sr, f = 560 + 320 * Math.exp(-t / 0.005); ph += TAU * f / sr; b[i] = Math.sin(ph) * Math.exp(-t / 0.014) * Math.min(1, t / 0.0025) + (R() * 2 - 1) * Math.exp(-t / 0.0015) * 0.1; }
    filt(b, 'lowpass', 2600, 0.7, sr); S.click = normalize(fade(b, 0, 400), 0.5); } // a soft, low tick (COZY: no bright snap)
  { const n = Math.floor(0.5 * sr), b = white(n, R), env = new Float32Array(n), grains = white(n, R); onePoleLP(grains, 60, sr); normalize(grains, 1);
    for (let i = 0; i < n; i++) { const u = i / n; b[i] *= Math.pow(Math.sin(Math.PI * Math.min(1, u * 1.15)), 2) * (0.55 + 0.45 * Math.abs(grains[i])); }
    for (let k = 0; k < 26; k++) { const at = Math.floor(R.range(0.03, 0.4) * sr), a = R.range(0.3, 1); for (let i = 0; i < 90 && at + i < n; i++) b[at + i] += (R() * 2 - 1) * a * Math.exp(-i / 18); }
    filt(b, 'bandpass', 2800, 0.6, sr); filt(b, 'lowpass', 7000, 0.7, sr); S.paper = normalize(fade(b, 100, 3000), 0.4); }
  { const b = new Float32Array(Math.floor(2.2 * sr)); for (const [at, f, g] of [[0, 1318.5, 1], [0.14, 1975.5, 0.8]]) mixInto(b, partials(sr, 2, [[f, 1, 1.2, 0.8], [f * 2.756, 0.22, 0.22], [f * 5.4, 0.06, 0.07], [f / 2, 0.12, 0.6]], R, { attack: 0.004 }), Math.floor(at * sr), g);
    S.chime = normalize(b, 0.45); }
  { const b = new Float32Array(Math.floor(1.1 * sr)); for (let k = 0; k < 4; k++) { const at = Math.floor((0.01 + k * 0.026) * sr), a = 1 - k * 0.15; for (let i = 0; i < 300; i++) b[at + i] += (R() * 2 - 1) * a * Math.exp(-i / 50); }
    filt(b, 'bandpass', 3800, 1, sr); const ch = partials(sr, 0.9, [[2480, 1, 0.45, 2], [3320, 0.7, 0.38, 3], [4960, 0.4, 0.25], [6600, 0.2, 0.15]], R, { attack: 0.001 }); mixInto(b, ch, Math.floor(0.14 * sr), 0.8);
    const th = white(Math.floor(0.08 * sr), R); for (let i = 0; i < th.length; i++) th[i] *= Math.exp(-i / (0.012 * sr)); onePoleLP(th, 200, sr); onePoleLP(th, 200, sr); mixInto(b, th, Math.floor(0.15 * sr), 5);
    filt(b, 'lowpass', 8500, 0.7, sr); S.buy = normalize(b, 0.45); }
  { const b = new Float32Array(Math.floor(1.5 * sr)); const bellA = partials(sr, 0.12, [[1150, 1, 0.08], [2830, 0.4, 0.04]], R), bellB = partials(sr, 0.12, [[1390, 1, 0.08], [3400, 0.4, 0.04]], R);
    for (let k = 0; k < 26; k++) mixInto(b, k % 2 ? bellB : bellA, Math.floor(k * 0.048 * sr), 1); filt(b, 'lowpass', 6000, 0.7, sr); S.ring = normalize(fade(b, 0, 4000), 0.4); }
  return S;
}

// ---------------------------------------------------------------- the bank queue
const one = (f, sr) => ({ jobs: (ctx, R) => [() => f(ctx, R)], build: p => p[0] });
const DEFS = {
  piano: pitchedBank(30, 102, 3, pianoNote, pianoSR),
  bass: pitchedBank(26, 62, 3, bassNote, LOW_SR),
  guitar: pitchedBank(40, 82, 3, guitarNote, NAT_SR),
  epiano: pitchedBank(38, 88, 3, epianoNote, NAT_SR),
  kit: { jobs: (ctx, R) => [0, 1, 2].map(part => () => Object.entries(kit(R, part)).map(([k, v]) => [k, toBuffer(ctx, v, KIT_SR)])), build: p => Object.fromEntries(p.flat()) },
  noise: { jobs: (ctx, R) => ['white', 'pink', 'brown'].map(k => () => { const sr = ctx.sampleRate, n = Math.floor(4 * sr), xf = Math.floor(0.3 * sr), g = { white, pink, brown }[k];
    const ch = [0, 1].map(() => normalizeRms(loopify(g(n + xf, R), xf), 0.2)); return [k, toBuffer(ctx, ch, sr)]; }), build: p => Object.fromEntries(p) },
  gulls: { jobs: (ctx, R) => [0, 1, 2, 3, 4].map(() => () => toBuffer(ctx, gullCall(R), NAT_SR)), build: p => p },
  birds: { jobs: (ctx, R) => ['warble', 'warble', 'whistle', 'cardinal', 'cardinal', 'trill', 'trill', 'dove'].map(k => () => ({ kind: k, buf: toBuffer(ctx, birdSong(R, k), NAT_SR) })), build: p => p },
  cicadas: { jobs: (ctx, R) => [0, 1, 2].map(() => () => toBuffer(ctx, cicada(R), NAT_SR)), build: p => p },
  crickets: { jobs: (ctx, R) => ['field', 'field', 'tree'].map(k => () => toBuffer(ctx, cricketLoop(R, k), NAT_SR)), build: p => p },
  frogs: { jobs: (ctx, R) => [() => toBuffer(ctx, peeperLoop(R), NAT_SR), () => toBuffer(ctx, bullfrog(R), LOW_SR), () => toBuffer(ctx, bullfrog(R), LOW_SR)], build: p => ({ peepers: p[0], bull: p.slice(1) }) },
  babble: { jobs: (ctx, R) => [...babbleJobs(ctx, R, 9, 1900, 'far'), ...babbleJobs(ctx, R, 8, 3200, 'near')], build: p => Object.fromEntries(p.filter(Boolean)) },
  rain: { jobs: (ctx, R) => [() => { const r = rainLoop(R, false); return toBuffer(ctx, r.chans, r.sr); }, () => { const r = rainLoop(R, true); return toBuffer(ctx, r.chans, r.sr); }], build: p => ({ open: p[0], window: p[1] }) },
  room: { jobs: (ctx, R) => [() => clinks(R).map(b => toBuffer(ctx, b, 32000)), () => toBuffer(ctx, crackleLoop(R), 32000), () => [toBuffer(ctx, tick(R, 2300), NAT_SR), toBuffer(ctx, tick(R, 1650), NAT_SR)]],
    build: p => ({ clinks: p[0], crackle: p[1], ticks: p[2] }) },
  bells: { jobs: (ctx, R) => [() => toBuffer(ctx, bell(R), NAT_SR), () => tinks(R).map(b => toBuffer(ctx, b, NAT_SR)), () => toBuffer(ctx, foghorn(R), LOW_SR)], build: p => ({ church: p[0], tinks: p[1], foghorn: p[2] }) },
  animals: { jobs: (ctx, R) => [() => [0, 1, 2].map(() => toBuffer(ctx, honk(R), NAT_SR)), () => [0, 1].map(() => toBuffer(ctx, bark(R), NAT_SR)), () => [toBuffer(ctx, snort(R), NAT_SR), toBuffer(ctx, snort(R), NAT_SR), toBuffer(ctx, nicker(R), LOW_SR)], () => [0, 1].map(() => toBuffer(ctx, sealCall(R), LOW_SR)), () => [0, 1].map(() => toBuffer(ctx, quacks(R), NAT_SR))],
    build: p => ({ geese: p[0], fox: p[1], horse: p[2], seal: p[3], mallard: p[4] }) },
  ui: one((ctx, R) => Object.fromEntries(Object.entries(uiSounds(R)).map(([k, v]) => [k, toBuffer(ctx, v, KIT_SR)]))),
};

export function makeBanks(ctx, R) {
  const banks = {}, queue = [];
  const start = name => { const d = DEFS[name], jobs = d.jobs(ctx, R), st = banks[name] = { ready: false, parts: new Array(jobs.length), left: jobs.length }; jobs.forEach((j, i) => queue.push({ name, i, j })); };
  const get = name => { const b = banks[name]; if (b?.ready) return b.value; if (!b) start(name); return null; };
  const want = names => names.every(n => get(n));
  function work(ms = 10) {
    const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now()), t0 = now();
    let first = true;
    while (queue.length && (first || now() - t0 < ms)) { first = false; const q = queue.shift(), st = banks[q.name]; st.parts[q.i] = q.j(); if (--st.left === 0) { st.value = DEFS[q.name].build(st.parts, ctx); st.ready = true; st.parts = null; } }
    return queue.length;
  }
  return { get, want, work, finish: () => work(1e9), pending: () => queue.length, names: Object.keys(DEFS) };
}
