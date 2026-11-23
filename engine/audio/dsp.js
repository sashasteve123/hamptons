// Small DSP kit for the sound engine: a seeded random source, noise, JS biquads for shaping samples
// before they become AudioBuffers, loop seams, and a generated reverb impulse response.
// Everything here is plain math on Float32Arrays: no AudioContext needed except in toBuffer/impulse.

export function rng(seed = 1) {
  let a = (seed >>> 0) || 1;
  const r = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  r.range = (lo, hi) => lo + r() * (hi - lo);
  r.int = (lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
  r.pick = arr => arr[Math.floor(r() * arr.length)];
  r.chance = p => r() < p;
  r.weighted = pairs => { let s = 0; for (const p of pairs) s += p[1]; let x = r() * s; for (const p of pairs) { x -= p[1]; if (x <= 0) return p[0]; } return pairs[pairs.length - 1][0]; };
  r.gauss = () => { let s = 0; for (let i = 0; i < 4; i++) s += r(); return (s - 2) / 0.577; };
  return r;
}

export const TAU = Math.PI * 2;
export const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
export const clamp = (v, lo = 0, hi = 1) => (v < lo ? lo : v > hi ? hi : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const dbToGain = db => Math.pow(10, db / 20);

// ---- noise ----
export function white(n, R) { const b = new Float32Array(n); for (let i = 0; i < n; i++) b[i] = R() * 2 - 1; return b; }
export function pink(n, R) { // Paul Kellet's economy filter
  const b = new Float32Array(n); let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
  for (let i = 0; i < n; i++) { const w = R() * 2 - 1; b0 = .99886 * b0 + w * .0555179; b1 = .99332 * b1 + w * .0750759; b2 = .969 * b2 + w * .153852; b3 = .8665 * b3 + w * .3104856; b4 = .55 * b4 + w * .5329522; b5 = -.7616 * b5 - w * .016898; b[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * .5362) * .11; b6 = w * .115926; }
  return dcBlock(b, 10, 44100);
}
export function brown(n, R) {
  const b = new Float32Array(n); let x = 0;
  for (let i = 0; i < n; i++) { x = (x + 0.02 * (R() * 2 - 1)) / 1.02; b[i] = x * 3.5; }
  return dcBlock(b, 10, 44100);
}

// ---- filters (RBJ cookbook), run in place ----
export function coeffs(type, f, Q, sr, gainDb = 0) {
  const w = TAU * Math.min(f, sr * 0.49) / sr, cs = Math.cos(w), sn = Math.sin(w), al = sn / (2 * Q), A = Math.pow(10, gainDb / 40);
  let b0, b1, b2, a0, a1, a2;
  if (type === 'lowpass') { b0 = (1 - cs) / 2; b1 = 1 - cs; b2 = b0; a0 = 1 + al; a1 = -2 * cs; a2 = 1 - al; }
  else if (type === 'highpass') { b0 = (1 + cs) / 2; b1 = -(1 + cs); b2 = b0; a0 = 1 + al; a1 = -2 * cs; a2 = 1 - al; }
  else if (type === 'bandpass') { b0 = al; b1 = 0; b2 = -al; a0 = 1 + al; a1 = -2 * cs; a2 = 1 - al; }
  else if (type === 'peaking') { b0 = 1 + al * A; b1 = -2 * cs; b2 = 1 - al * A; a0 = 1 + al / A; a1 = -2 * cs; a2 = 1 - al / A; }
  else throw new Error('filter ' + type);
  return [b0 / a0, b1 / a0, b2 / a0, a1 / a0, a2 / a0];
}
export function filt(buf, type, f, Q, sr, gainDb) {
  const [b0, b1, b2, a1, a2] = coeffs(type, f, Q, sr, gainDb); let z1 = 0, z2 = 0;
  for (let i = 0; i < buf.length; i++) { const x = buf[i], y = b0 * x + z1; z1 = b1 * x - a1 * y + z2; z2 = b2 * x - a2 * y; buf[i] = y; }
  return buf;
}
// a resonator whose centre can move (for formants, chirps): call step(x) per sample, retune every few samples
export function resonator(sr) {
  let c = [0, 0, 0, 0, 0], z1 = 0, z2 = 0;
  return { tune(f, Q) { c = coeffs('bandpass', f, Q, sr); }, step(x) { const y = c[0] * x + z1; z1 = c[1] * x - c[3] * y + z2; z2 = c[2] * x - c[4] * y; return y; } };
}
export function onePoleLP(buf, f, sr) { const a = Math.exp(-TAU * f / sr); let y = 0; for (let i = 0; i < buf.length; i++) { y = buf[i] * (1 - a) + y * a; buf[i] = y; } return buf; }
export function dcBlock(buf, f = 15, sr = 44100) { const R = Math.exp(-TAU * f / sr); let x1 = 0, y1 = 0; for (let i = 0; i < buf.length; i++) { const x = buf[i], y = x - x1 + R * y1; x1 = x; y1 = y; buf[i] = y; } return buf; }

// ---- shaping ----
export function peak(buf) { let m = 0; for (let i = 0; i < buf.length; i++) { const v = Math.abs(buf[i]); if (v > m) m = v; } return m; }
export function normalize(buf, to = 0.9) { const m = peak(buf); if (m > 0) { const k = to / m; for (let i = 0; i < buf.length; i++) buf[i] *= k; } return buf; }
export function normalizeRms(buf, rms) { let s = 0; for (let i = 0; i < buf.length; i++) s += buf[i] * buf[i]; const r = Math.sqrt(s / buf.length); if (r > 0) { const k = rms / r; for (let i = 0; i < buf.length; i++) buf[i] *= k; } return buf; }
export function fade(buf, inS, outS) {
  const n = buf.length; inS = Math.min(inS, n >> 1); outS = Math.min(outS, n >> 1);
  for (let i = 0; i < inS; i++) buf[i] *= 0.5 - 0.5 * Math.cos(Math.PI * i / inS);
  for (let i = 0; i < outS; i++) buf[n - 1 - i] *= 0.5 - 0.5 * Math.cos(Math.PI * i / outS);
  return buf;
}
// a seamless loop: render len + xf samples, then fold the tail over the head with an equal-power crossfade
export function loopify(buf, xf) {
  const n = buf.length - xf, out = buf.slice(0, n);
  for (let i = 0; i < xf; i++) { const t = i / xf; out[i] = buf[i] * Math.sin(t * Math.PI / 2) + buf[n + i] * Math.cos(t * Math.PI / 2); }
  return out;
}
export function mixInto(dst, src, at = 0, gain = 1) { const n = Math.min(src.length, dst.length - at); for (let i = Math.max(0, -at); i < n; i++) dst[at + i] += src[i] * gain; return dst; }
export function softClip(buf, drive = 1) { const k = Math.tanh(drive); for (let i = 0; i < buf.length; i++) buf[i] = Math.tanh(buf[i] * drive) / k; return buf; }

export function toBuffer(ctx, chans, sr) {
  const list = Array.isArray(chans) ? chans : [chans];
  const b = ctx.createBuffer(list.length, list[0].length, sr || ctx.sampleRate);
  list.forEach((c, i) => b.copyToChannel(c, i));
  return b;
}

// A room or a hall: early reflections, then a diffuse tail that darkens as it dies.
// seconds: T60. Energy-normalised per channel so a send of 1 is roughly as loud as the dry signal.
export function impulse(ctx, { seconds = 2.5, predelay = 0.018, bright = 9000, dark = 1600, early = 8, width = 1 }, R) {
  const sr = ctx.sampleRate, n = Math.floor((seconds + predelay + 0.1) * sr), pre = Math.floor(predelay * sr), chans = [];
  for (let ch = 0; ch < 2; ch++) {
    const b = new Float32Array(n), tau = seconds / 6.9;
    let y = 0;
    for (let i = pre; i < n; i++) {
      const t = (i - pre) / sr, fc = dark + (bright - dark) * Math.exp(-t / (seconds * 0.35)), a = Math.exp(-TAU * fc / sr);
      y = (R() * 2 - 1) * (1 - a) + y * a;
      const env = Math.exp(-t / tau) * (1 - Math.exp(-t / 0.012));
      b[i] = y * env;
    }
    for (let k = 0; k < early; k++) { // a few discrete reflections, different in each ear
      const at = pre + Math.floor(R.range(0.004, 0.075) * sr), g = R.range(0.25, 0.7) * Math.exp(-k * 0.18) * (R() < .5 ? -1 : 1);
      for (let j = 0; j < 24 && at + j < n; j++) b[at + j] += g * Math.exp(-j / 4) * 0.4;
    }
    chans.push(b);
  }
  if (width < 1) { const [l, r] = chans; for (let i = 0; i < n; i++) { const m = (l[i] + r[i]) / 2; l[i] = m + (l[i] - m) * width; r[i] = m + (r[i] - m) * width; } }
  for (const b of chans) { let e = 0; for (let i = 0; i < n; i++) e += b[i] * b[i]; const k = 1 / Math.sqrt(e || 1); for (let i = 0; i < n; i++) b[i] *= k; }
  return toBuffer(ctx, chans, sr);
}
