// The mixing desk. Works the same on a live AudioContext and an OfflineAudioContext (for test renders):
// nothing here touches timers; `advance(now)` is called by whoever owns the clock.
//
//   styles/beds → [highpass, lowpass: the tone, e.g. muffled through a wall] → fade gain → master
//                                                                           ↘ reverb sends (hall, room)
//   master → 20 Hz highpass → glue compressor → limiter → make-up trim → soft knee (never past -1 dBFS) → user volume → speakers
import { rng, impulse, clamp, dbToGain } from './dsp.js';
import { makeBanks } from './samples.js';
import { makeInstruments } from './instruments.js';
import { STYLES } from './music.js';
import { RADIO } from './radio.js'; Object.assign(STYLES, RADIO); // FEEL: the car radio's stations
import { BEDS } from './ambience.js';

export const HORIZON = 0.45; // seconds scheduled ahead
const FADE = 2.4;           // seconds for a cross-fade

export function makeEngine(ctx, { seed = (Date.now() & 0xffffff) + 1, offline = false, raw = false } = {}) {
  const R = rng(seed), E = { ctx, R, offline, now: () => ctx.currentTime };
  E.banks = makeBanks(ctx, R);
  E.I = makeInstruments(E);
  const { G, lpf } = E.I;

  // ---- master ----
  // the compressors add make-up gain of their own (4.2 dB for quiet signals with these settings, per the Web Audio spec's algorithm): take it back
  const user = G(1), trim = G(dbToGain(-4.23)), hp = lpf(20, 0.6, 'highpass'), sum = G(1);
  const glue = ctx.createDynamicsCompressor(); glue.threshold.value = -14; glue.knee.value = 10; glue.ratio.value = 2; glue.attack.value = 0.02; glue.release.value = 0.3;
  const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -3; lim.knee.value = 1; lim.ratio.value = 20; lim.attack.value = 0.001; lim.release.value = 0.15;
  // last of all a soft knee: linear below -4.4 dBFS, rounding off above, and nothing ever passes -1.06 dBFS
  const safe = ctx.createWaveShaper(); safe.oversample = '2x'; safe.curve = (() => { const n = 4097, c = new Float32Array(n), K = 0.6, M = 0.885 - K; for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * 2 - 1, a = Math.abs(x); c[i] = Math.sign(x) * (a < K ? a : K + M * Math.tanh((a - K) / M)); } return c; })();
  if (raw) sum.connect(ctx.destination); // measuring: no dynamics at all
  else sum.connect(hp).connect(glue).connect(lim).connect(trim).connect(safe).connect(user).connect(ctx.destination);
  const verbs = {
    hall: (() => { const c = ctx.createConvolver(); c.normalize = false; c.buffer = impulse(ctx, { seconds: 3.4, predelay: 0.03, bright: 7000, dark: 1400, early: 10 }, R); const g = G(0.55); c.connect(g).connect(sum); return c; })(),
    room: (() => { const c = ctx.createConvolver(); c.normalize = false; c.buffer = impulse(ctx, { seconds: 1.1, predelay: 0.01, bright: 8000, dark: 2200, early: 8 }, R); const g = G(0.5); c.connect(g).connect(sum); return c; })(),
  };
  const lv = { music: 0.7, ambience: 0.8, duckMusic: 1, duckAmb: 1 };

  // ---- a channel: what every style and bed plays into ----
  function channel(sends = {}) {
    const inp = G(1), h = lpf(10, 0.5, 'highpass'), l = lpf(20000, 0.5), fade = G(0);
    inp.connect(h).connect(l).connect(fade).connect(sum);
    const sg = {}; for (const k in sends) { sg[k] = G(sends[k]); fade.connect(sg[k]).connect(verbs[k]); }
    return { inp, h, l, fade, sends: sg, kill() { if (offline) return; /* an offline render is scheduled in advance: a disconnect now would silence it from the start */ fade.disconnect(); inp.disconnect(); } };
  }
  const tones = { open: [10, 20000], wall: [10, 340], thin: [60, 1500], record: [110, 7000], radio: [320, 3200], car: [70, 7800] };
  function setTone(ch, tone, t, tau = 0.6) {
    const [a, b] = typeof tone === 'number' ? [10, tone] : tones[tone] || tones.open;
    ch.h.frequency.setTargetAtTime(a, t, tau); ch.l.frequency.setTargetAtTime(b, t, tau);
  }

  // ---- music: one style at a time, the last one fading out under it ----
  const music = new Map(); // name → { gen, ch, level, target, since, def }
  const beds = new Map();
  function musicGain(m) { return m.target * lv.music * lv.duckMusic * dbToGain(m.def.trim || 0); }
  function bedGain(b) { return b.target * lv.ambience * lv.duckAmb * dbToGain(b.def.trim || 0); }

  // mood: { music: { style, level, tone } | null, beds: { name: { level, bright, density } }, duck: { music, amb }, hour }
  E.setMood = (mood, now = ctx.currentTime) => {
    lv.duckMusic = mood.duck?.music ?? 1; lv.duckAmb = mood.duck?.amb ?? 1;
    const want = mood.music?.style && STYLES[mood.music.style] ? mood.music.style : null;
    if (want && !music.has(want)) { const def = STYLES[want], ch = channel(def.sends); music.set(want, { name: want, def, ch, gen: null, target: 0, since: now, banks: def.banks }); for (const b of def.banks) E.banks.get(b); }
    for (const m of music.values()) {
      const on = m.name === want, target = on ? mood.music.level ?? 1 : 0;
      if (target !== m.target) { m.target = target; m.since = now; }
      m.ch.fade.gain.setTargetAtTime(musicGain(m), now, on && m.gen ? FADE / 4 : on ? 0.8 : FADE / 4);
      if (on) setTone(m.ch, mood.music.tone ?? 'open', now, m.gen ? 0.5 : 0.01);
    }
    const bw = mood.beds || {};
    for (const name in bw) if (BEDS[name] && bw[name].level > 0.001 && !beds.has(name)) { const def = BEDS[name], ch = channel(def.sends || {}), ctl = { density: 1 }; beds.set(name, { name, def, ch, ctl, gen: null, target: 0, since: now }); for (const b of def.banks) E.banks.get(b); }
    for (const b of beds.values()) {
      const w = bw[b.name], target = w ? w.level : 0;
      if (Math.abs(target - b.target) > 0.002) { if ((target > 0) !== (b.target > 0)) b.since = now; b.target = target; }
      b.ch.fade.gain.setTargetAtTime(bedGain(b), now, FADE / 4);
      if (w) { setTone(b.ch, w.bright == null ? 'open' : 400 * Math.pow(2, clamp(w.bright) * 5.6), now, 0.8); b.ctl.density = w.density ?? 1; b.ctl.hour = mood.hour; }
    }
  };
  E.levels = (o, now = ctx.currentTime) => { if (o.music != null) lv.music = o.music; if (o.ambience != null) lv.ambience = o.ambience; for (const m of music.values()) m.ch.fade.gain.setTargetAtTime(musicGain(m), now, 0.1); for (const b of beds.values()) b.ch.fade.gain.setTargetAtTime(bedGain(b), now, 0.1); };
  E.master = (v, now = ctx.currentTime, tau = 0.25) => user.gain.setTargetAtTime(v, now, tau);

  // ---- the clock: keep everything scheduled a little ahead; start what's ready; let go of what's faded ----
  E.advance = (now = ctx.currentTime) => {
    const until = now + HORIZON;
    for (const [name, m] of music) {
      if (!m.gen && m.target > 0 && m.banks.every(b => E.banks.get(b))) m.gen = m.def.make(E, m.ch.inp);
      if (m.gen) m.gen.fill(until);
      if (m.target === 0 && now - m.since > FADE * 2.2) { m.ch.kill(); music.delete(name); }
    }
    for (const [name, b] of beds) {
      if (!b.gen && b.target > 0 && b.def.banks.every(k => E.banks.get(k))) b.gen = b.def.make(E, b.ch.inp, b.ctl);
      if (b.gen) b.gen.fill(until);
      if (b.target === 0 && now - b.since > FADE * 2.5) { b.gen?.stop(now); b.ch.kill(); beds.delete(name); }
    }
  };

  // ---- one-off sounds: the interface, church bells ----
  const uiOut = G(0.9), uiRoom = G(0.18); uiOut.connect(sum); uiOut.connect(uiRoom).connect(verbs.room);
  let lastUi = -1;
  E.ui = (name, now = ctx.currentTime) => {
    const S = E.banks.get('ui'); if (!S) return;
    if (name === 'click' && now - lastUi < 0.08) return; lastUi = now;
    const play = (buf, t, g = 1, rate = 1) => { const s = ctx.createBufferSource(); s.buffer = buf; s.playbackRate.value = rate; const gn = G(g); s.connect(gn).connect(uiOut); s.start(t); s.onended = () => gn.disconnect(); };
    const t = now + 0.01;
    if (name === 'click') play(S.click, t, 0.2, R.range(0.97, 1.03)); // soft: a fingertip on wood, never a snap
    else if (name === 'open') play(S.paper, t, 0.36, R.range(0.92, 1.06));
    else if (name === 'note') play(S.chime, t + 0.05, 0.42);
    else if (name === 'buy') play(S.buy, t, 0.4);
    else if (name === 'ring') { play(S.ring, t, 0.38); play(S.ring, t + 2.2, 0.38); }
  };
  const bellOut = G(1), bellLp = lpf(2400, 0.5), bellSend = G(0.5); bellLp.connect(bellOut).connect(sum); bellOut.connect(bellSend).connect(verbs.hall);
  E.bells = (count, { level = 0.4, bright = 0.5 } = {}, now = ctx.currentTime) => {
    const B = E.banks.get('bells'); if (!B) return;
    bellLp.frequency.value = 600 * Math.pow(2, clamp(bright) * 4);
    for (let k = 0; k < count; k++) { const s = ctx.createBufferSource(); s.buffer = B.church; const g = G(level * lv.ambience * lv.duckAmb); s.connect(g).connect(bellLp); s.start(now + 0.2 + k * 2.4); }
  };
  // ---- thunder: a crack if it's close, then the long roll, rumbling down; through walls only the low end ----
  const thOut = G(1), thLp = lpf(20000, 0.5), thSend = G(0.45); thLp.connect(thOut).connect(sum); thOut.connect(thSend).connect(verbs.hall);
  E.thunder = (delay, near = 0.5, { indoors = false } = {}, now = ctx.currentTime) => {
    const N = E.banks.get('noise'); if (!N) return; const t0 = now + delay, lv = lv_amb(), len = 3.5 + (1 - near) * 5 + R() * 2;
    thLp.frequency.setValueAtTime(indoors ? 320 : 20000, t0);
    const layer = (buf, type, f, q, peak, attack, dur, wobble) => { const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; const fl = lpf(f, q, type), g = G(0); s.connect(fl).connect(g).connect(thLp);
      g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(peak * lv, t0 + attack); let t = t0 + attack; // the roll: lurches of sound as it travels along the cloud
      while (t < t0 + dur) { const step = 0.15 + R() * 0.5; t += step; const k = Math.max(0, 1 - (t - t0) / dur); g.gain.linearRampToValueAtTime(peak * lv * k * (wobble ? 0.35 + R() * 0.65 : 1), t); }
      g.gain.linearRampToValueAtTime(0, t + 0.6); s.start(t0, R() * 3); s.stop(t + 0.8); s.onended = () => g.disconnect(); };
    layer(N.brown, 'lowpass', 90 + near * 60, 0.7, 2.6 * (0.35 + near * 0.65), 0.25 + (1 - near) * 0.8, len, true); // the deep roll
    layer(N.brown, 'lowpass', 300 + near * 500, 0.6, 1.3 * (0.25 + near * 0.75), 0.1 + (1 - near) * 0.6, len * 0.7, true); // the body
    if (near > 0.55 && !indoors) { const s = ctx.createBufferSource(); s.buffer = N.white; const hp = lpf(900, 0.5, 'highpass'), g = G(0); s.connect(hp).connect(g).connect(thLp); // the crack overhead
      g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(1.1 * near * lv, t0 + 0.006); g.gain.setTargetAtTime(0, t0 + 0.02, 0.09); s.start(t0, R() * 3); s.stop(t0 + 1); s.onended = () => g.disconnect(); }
  };
  // ---- an animal's call, now (geese lifting off, a mallard going up quacking, the horses) ----
  E.animal = (kind, gain = 0.6, now = ctx.currentTime) => { const A = E.banks.get('animals'); if (!A?.[kind]) return; const s = ctx.createBufferSource(); s.buffer = A[kind][Math.floor(R() * A[kind].length)]; s.playbackRate.value = 0.95 + R() * 0.1;
    const g = G(gain * 0.5 * lv_amb()), p = ctx.createStereoPanner(); p.pan.value = R() * 1.2 - 0.6; s.connect(g).connect(p).connect(sum); p.connect(verbs.hall); s.start(now + 0.05); s.onended = () => p.disconnect(); };
  // ==== FEEL ==== one-off sounds for swimming, sailing and driving: a splash, the lifeguard's whistle, radio static between
  // stations, a car door, the race horn, the anchor chain, a soft bump. Made from the noise bank and oscillators.
  const fxOut = G(1), fxSend = G(0.25); fxOut.connect(sum); fxOut.connect(fxSend).connect(verbs.hall);
  E.fx = (name, { gain = 1, pan = 0 } = {}, now = ctx.currentTime) => {
    const N = E.banks.get('noise'); if (!N) return; const t = now + 0.02, L = gain * lv_amb(), out = E.I.panned(G(1), pan); out.connect(fxOut);
    const noise = (buf, type, f, Q, a, dur, { f2, atk = 0.005, off = R() * 2 } = {}) => { const s = ctx.createBufferSource(); s.buffer = buf; const fl = lpf(f, Q, type), g = G(0); s.connect(fl).connect(g).connect(out);
      if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a * L, t + atk); g.gain.setTargetAtTime(0, t + atk, dur / 3); s.start(t, off); s.stop(t + dur * 2 + 0.2); };
    const tone = (type, f, a, dur, { f2, at = 0, vib = 0 } = {}) => { const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t + at); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + at + dur);
      if (vib) { const l = ctx.createOscillator(), lg = G(vib); l.frequency.value = 28; l.connect(lg).connect(o.frequency); l.start(t + at); l.stop(t + at + dur + 0.1); }
      const g = G(0); o.connect(g).connect(out); g.gain.setValueAtTime(0, t + at); g.gain.linearRampToValueAtTime(a * L, t + at + 0.01); g.gain.setValueAtTime(a * L, t + at + dur * 0.8); g.gain.linearRampToValueAtTime(0, t + at + dur); o.start(t + at); o.stop(t + at + dur + 0.05); };
    if (name === 'splash') { noise(N.white, 'bandpass', 2200, 0.6, 0.9, 0.5, { f2: 700 }); noise(N.pink, 'lowpass', 900, 0.5, 0.6, 0.7); for (let k = 0; k < 5; k++) tone('sine', 900 + R() * 900, 0.04, 0.05, { at: 0.08 + R() * 0.4, f2: 1800 + R() * 800 }); }
    else if (name === 'dive') { noise(N.pink, 'lowpass', 1200, 0.6, 0.7, 0.35, { f2: 300 }); noise(N.brown, 'lowpass', 300, 0.5, 0.5, 0.9); }
    else if (name === 'whistle') { tone('square', 2900, 0.05, 0.35, { vib: 90 }); tone('sine', 2900, 0.12, 0.35, { vib: 90 }); tone('sine', 2900, 0.12, 0.7, { at: 0.5, vib: 110 }); noise(N.white, 'bandpass', 3000, 2, 0.08, 0.3); }
    else if (name === 'static') noise(N.white, 'bandpass', 2400, 0.8, 0.22, 0.45, { atk: 0.02 });
    else if (name === 'door') { noise(N.brown, 'lowpass', 220, 0.8, 1.1, 0.18); noise(N.pink, 'bandpass', 1400, 1.2, 0.25, 0.08); }
    else if (name === 'engine') { tone('sawtooth', 38, 0.12, 1.2, { f2: 62 }); noise(N.brown, 'lowpass', 180, 0.7, 0.6, 1.1, { atk: 0.15 }); }
    else if (name === 'horn') { tone('sawtooth', 233, 0.08, 1.1); tone('sawtooth', 294, 0.06, 1.1); noise(N.pink, 'bandpass', 600, 1, 0.1, 1); }
    else if (name === 'anchor') { for (let k = 0; k < 9; k++) noise(N.white, 'bandpass', 3800 + R() * 1500, 3, 0.18, 0.06, { off: k }); noise(N.white, 'bandpass', 1800, 0.6, 0.5, 0.5, { f2: 600 }); }
    else if (name === 'bump') noise(N.brown, 'lowpass', 160, 0.9, 1, 0.25);
    else if (name === 'cheer') { const B = E.banks.get('babble'); if (B) { const s2 = ctx.createBufferSource(); s2.buffer = B.near; const g = G(0); s2.connect(g).connect(out); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.9 * L, t + 0.2); g.gain.setTargetAtTime(0, t + 1.2, 0.5); s2.start(t, R() * 3); s2.stop(t + 3.5); } }
    setTimeout(() => out.disconnect(), 4000);
  };
  // ==== /FEEL ====
  const lv_amb = () => lv.ambience * lv.duckAmb;
  E.preload = names => names.forEach(n => E.banks.get(n));
  // GAMES: the beat of the loudest style playing now: { style, beat (s), meter, at (audio time of the bar now under way) }
  E.pulse = (now = ctx.currentTime) => { let best = null; for (const m of music.values()) if (m.gen?.bars?.length && m.def.meter && m.target > 0 && (!best || m.target > best.target)) best = m;
    if (!best) return null; const bars = best.gen.bars; let b = null; for (const x of bars) if (x[0] <= now) b = x; b ||= bars[0]; if (!b) return null;
    return { style: best.name, beat: (b[1] - b[0]) / best.def.meter, meter: best.def.meter, at: b[0] }; };
  E.status = () => ({ music: [...music.values()].map(m => `${m.name}${m.gen ? '' : '(loading)'}:${m.target.toFixed(2)}`), beds: [...beds.values()].map(b => `${b.name}${b.gen ? '' : '(loading)'}:${b.target.toFixed(2)}`), pending: E.banks.pending() });
  return E;
}
