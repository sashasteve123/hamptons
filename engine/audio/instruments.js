// The players: sampled strings (piano, bass, guitar, e-piano) and drums, plus live voices for whatever has
// to sustain (bowed strings, pipe organ, pads, synth bass, chord stabs, a soft lead). Every voice ramps in
// and out (no clicks) and stops its sources when it's done.
import { mtof, clamp } from './dsp.js';

export function makeInstruments(E) {
  const { ctx, R } = E;
  const G = v => { const g = ctx.createGain(); g.gain.value = v; return g; };
  const osc = (type, f, t) => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; o.start(t); return o; };
  const lpf = (f, Q = 0.7, type = 'lowpass') => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = Q; return b; };
  const panned = (node, pan) => { if (!pan) return node; const p = ctx.createStereoPanner(); p.pan.value = clamp(pan, -1, 1); node.connect(p); return p; };
  const waves = {};
  const wave = (name, harm) => waves[name] || (waves[name] = ctx.createPeriodicWave(new Float32Array(harm.length), Float32Array.from(harm), { disableNormalization: false }));
  // a short white-noise burst for organ chiff and breath (made here so it never waits on a bank)
  const chiffBuf = (() => { const n = Math.floor(0.12 * ctx.sampleRate), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (R() * 2 - 1); return b; })();

  // ---- sampled ----
  function sample(bank, out, t, m, vel, end, { pan = 0, bright = 1, rel = 0.1, gain = 1, tone = 1 } = {}) {
    const B = E.banks.get(bank); if (!B) return null;
    const s = B.at(m), src = ctx.createBufferSource(); src.buffer = s.buf; src.playbackRate.value = Math.pow(2, (m - s.m) / 12);
    const f0 = mtof(m), lp = lpf(Math.min(15000, (f0 * (2.2 + 14 * vel * vel) + 900) * bright), 0.45);
    const amp = gain * (0.06 + 0.94 * Math.pow(clamp(vel), 1.6)) * tone, g = G(amp);
    src.connect(lp).connect(g); const o = panned(g, pan); o.connect(out);
    src.start(t);
    const len = s.buf.duration / src.playbackRate.value;
    if (end != null && end < t + len) { g.gain.setValueAtTime(amp, end); g.gain.setTargetAtTime(0, end, rel); src.stop(end + rel * 6.5); }
    src.onended = () => o.disconnect();
    return src;
  }
  const piano = (out, t, m, vel, end, o = {}) => sample('piano', out, t, m, vel, end, { rel: 0.09, pan: o.pan ?? clamp((m - 64) / 60, -0.35, 0.35), ...o });
  const bass = (out, t, m, vel, end, o = {}) => sample('bass', out, t, m, vel, end, { rel: 0.05, bright: 1.6, ...o });
  const guitar = (out, t, m, vel, end, o = {}) => sample('guitar', out, t, m, vel, end, { rel: 0.08, bright: 1.3, ...o });
  const epiano = (out, t, m, vel, end, o = {}) => sample('epiano', out, t, m, vel, end, { rel: 0.12, bright: 1.2, ...o });

  function hit(out, name, t, vel = 1, { rate = 1, pan = 0, gain = 1, lp = 0 } = {}) {
    const K = E.banks.get('kit'); if (!K || !K[name]) return;
    const src = ctx.createBufferSource(); src.buffer = K[name]; src.playbackRate.value = rate * (1 + (R() - 0.5) * 0.02);
    const g = G(gain * Math.pow(clamp(vel), 1.5)); let n = src;
    if (lp) { const f = lpf(lp, 0.5); src.connect(f); n = f; }
    n.connect(g); const o = panned(g, pan); o.connect(out); src.start(t); src.onended = () => o.disconnect();
  }

  // ---- bowed strings: two detuned saws, a delayed vibrato, a soft filter that opens with the bow ----
  function strings(out, t, m, vel, dur, { atk = 0.09, rel = 0.25, bright = 1, pan = 0, vib = 14, gain = 1 } = {}) {
    const f = mtof(m), d = R.range(3, 6), o1 = osc('sawtooth', f, t), o2 = osc('sawtooth', f, t); o1.detune.value = -d; o2.detune.value = d;
    const lfo = osc('sine', R.range(4.9, 5.8), t), lg = G(0); lfo.connect(lg); lg.connect(o1.detune); lg.connect(o2.detune);
    lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(0, t + Math.min(0.25, dur * 0.4)); lg.gain.linearRampToValueAtTime(vib, t + Math.min(0.7, dur * 0.8) + 0.01);
    const cut = (1100 + 1.7 * f) * bright * (0.6 + 0.5 * vel), lp = lpf(cut * 0.55, 0.6); lp.frequency.setValueAtTime(cut * 0.55, t); lp.frequency.linearRampToValueAtTime(cut, t + atk * 1.5);
    const amp = gain * 0.16 * (0.25 + 0.75 * vel), g = G(0);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(amp, t + atk); g.gain.setValueAtTime(amp, t + Math.max(atk, dur)); g.gain.setTargetAtTime(0, t + Math.max(atk, dur), rel / 3);
    o1.connect(lp); o2.connect(lp); lp.connect(g); const o = panned(g, pan); o.connect(out);
    const end = t + Math.max(atk, dur) + rel * 2.5; o1.stop(end); o2.stop(end); lfo.stop(end); o1.onended = () => o.disconnect();
  }

  // ---- a pipe organ: principal ranks 8' 4' 2', a celeste rank a breath sharp, chiff as each pipe speaks ----
  const STOPS = { principal: [0, 1, 0.55, 0.28, 0.32, 0.1, 0.12, 0.04, 0.09], flute: [0, 1, 0.12, 0.08, 0.03], pedal: [0, 1, 0.65, 0.22, 0.12, 0.05] };
  function organ(out, t, m, vel, dur, { stop = 'principal', pan = 0, gain = 1, chiff = 0.12 } = {}) {
    const f = mtof(m), w = wave(stop, STOPS[stop]), o1 = osc('sine', f, t), o2 = osc('sine', f, t); o1.setPeriodicWave(w); o2.setPeriodicWave(w); o2.detune.value = 3.5;
    const g2 = G(0.45), amp = gain * 0.13 * (0.6 + 0.4 * vel), g = G(0), lp = lpf(Math.min(10000, 3000 + f * 5), 0.5);
    o1.connect(lp); o2.connect(g2).connect(lp); lp.connect(g);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(amp, t + 0.07); g.gain.setValueAtTime(amp, t + dur); g.gain.setTargetAtTime(0, t + dur, 0.07);
    const o = panned(g, pan); o.connect(out);
    if (chiff) { const n = ctx.createBufferSource(); n.buffer = chiffBuf; const bp = lpf(Math.min(8000, f * 3), 3, 'bandpass'), ng = G(0); n.connect(bp).connect(ng).connect(g);
      ng.gain.setValueAtTime(0, t); ng.gain.linearRampToValueAtTime(chiff * 6, t + 0.012); ng.gain.setTargetAtTime(0, t + 0.015, 0.02); n.start(t); n.stop(t + 0.12); }
    const end = t + dur + 0.6; o1.stop(end); o2.stop(end); o1.onended = () => o.disconnect();
  }

  // ---- pads, synth bass, stabs, a lead ----
  function pad(out, t, ms, dur, { cut = 900, atk = 0.8, rel = 1.4, gain = 1, pan = 0 } = {}) {
    const lp = lpf(cut, 0.5), g = G(0), amp = gain * 0.08 / Math.sqrt(ms.length), os = [];
    for (const m of ms) for (const d of [-7, 7]) { const o = osc('sawtooth', mtof(m), t); o.detune.value = d + R.range(-2, 2); o.connect(lp); os.push(o); }
    lp.connect(g); const o = panned(g, pan); o.connect(out);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(amp, t + atk); g.gain.setValueAtTime(amp, t + Math.max(atk, dur)); g.gain.setTargetAtTime(0, t + Math.max(atk, dur), rel / 3);
    const end = t + Math.max(atk, dur) + rel * 2.5; os.forEach(x => x.stop(end)); os[0].onended = () => o.disconnect();
  }
  function synthBass(out, t, m, vel, dur, { kind = 'sub', gain = 1 } = {}) {
    const f = mtof(m), s = osc('sine', f, t), h = osc(kind === 'disco' ? 'sawtooth' : 'triangle', f, t), lp = lpf(kind === 'disco' ? 1400 : 420, kind === 'disco' ? 2.2 : 0.8);
    const lo = kind === 'disco' ? 260 : 160; lp.frequency.setValueAtTime(lp.frequency.value * (0.5 + 0.5 * vel), t); lp.frequency.setTargetAtTime(lo, t + 0.005, kind === 'disco' ? 0.07 : 0.12);
    const hg = G(kind === 'disco' ? 0.8 : 0.9), sg = G(0.45), g = G(0), amp = gain * 0.3 * (0.4 + 0.6 * vel);
    h.connect(hg).connect(lp); s.connect(sg).connect(g); lp.connect(g); g.connect(out);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(amp, t + 0.006); g.gain.setTargetAtTime(amp * 0.72, t + 0.01, 0.15); g.gain.setTargetAtTime(0, t + dur, 0.025);
    const end = t + dur + 0.2; s.stop(end); h.stop(end); s.onended = () => g.disconnect();
  }
  function stab(out, t, ms, vel, dur, { cut = 2200, gain = 1, pan = 0 } = {}) {
    const lp = lpf(cut, 1.1), g = G(0), amp = gain * 0.11 * (0.4 + 0.6 * vel) / Math.sqrt(ms.length), os = [];
    for (const m of ms) for (const d of [-6, 6]) { const o = osc('sawtooth', mtof(m), t); o.detune.value = d; o.connect(lp); os.push(o); }
    lp.frequency.setValueAtTime(cut, t); lp.frequency.setTargetAtTime(cut * 0.3, t + 0.01, dur * 0.6);
    lp.connect(g); const o = panned(g, pan); o.connect(out);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(amp, t + 0.006); g.gain.setTargetAtTime(amp * 0.6, t + 0.01, dur * 0.5); g.gain.setTargetAtTime(0, t + dur, 0.06);
    const end = t + dur + 0.5; os.forEach(x => x.stop(end)); os[0].onended = () => o.disconnect();
  }
  function lead(out, t, m, vel, dur, { gain = 1, pan = 0 } = {}) {
    const f = mtof(m), a = osc('triangle', f, t), b = osc('sine', f * 2, t), lfo = osc('sine', 5.2, t), lg = G(0), lp = lpf(2600, 0.6), g = G(0), bg = G(0.18);
    lfo.connect(lg); lg.connect(a.detune); lg.connect(b.detune); lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(0, t + 0.2); lg.gain.linearRampToValueAtTime(16, t + 0.6);
    a.connect(lp); b.connect(bg).connect(lp); lp.connect(g); const o = panned(g, pan); o.connect(out);
    const amp = gain * 0.12 * (0.4 + 0.6 * vel);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(amp, t + 0.05); g.gain.setValueAtTime(amp, t + dur); g.gain.setTargetAtTime(0, t + dur, 0.08);
    const end = t + dur + 0.6; a.stop(end); b.stop(end); lfo.stop(end); a.onended = () => o.disconnect();
  }
  // a delay line for dub echoes (one per style instance)
  function echo(out, time, feedback = 0.35, cut = 2500) {
    const inp = G(1), d = ctx.createDelay(2); d.delayTime.value = time; const fb = G(feedback), lp = lpf(cut, 0.5), hp = lpf(250, 0.5, 'highpass');
    inp.connect(d); d.connect(lp).connect(hp).connect(fb).connect(d); hp.connect(out); return inp;
  }
  return { piano, bass, guitar, epiano, hit, strings, organ, pad, synthBass, stab, lead, echo, G, lpf, panned };
}
