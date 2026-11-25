// The music. Each style is a little composer that plans a phrase (or a bar) at a time into a queue of
// events, and the engine's look-ahead clock plays whatever falls inside its horizon. Styles:
//   piano     soft impressionist solo piano by day (Satie, Debussy): gymnopédie, rolled chords, arpeggios, chorales, a drifting modal line
//   nocturne  the same hands at night: a few bars, then a long silence
//   jazz      a piano trio: walking upright bass, brushes, rootless comping, a head, a solo, an ending, then the next tune
//   house     deep house at ~120: soft kick, offbeat hats, warm minor-ninth stabs through a dub echo, sub bass, a pad that breathes with the kick
//   disco     nu-disco: octave bass, e-piano offbeats, strings, claps;  balearic: nylon guitar, congas, a soft flute-ish lead
//   waltz     a string quartet: cello on one, inner voices on two and three, a first violin that sings
//   organ     a chorale on a pipe organ in a stone church
import { clamp } from './dsp.js';
import { chord, scaleOf, nearest, step, voice, melodyNote, SCALES, pc } from './theory.js';

export function sequencer(E, plan) { // (exported for the radio, radio.js)
  const q = []; let next = null;
  const seq = { bars: [], // GAMES: [start, end] of the bars planned lately (audio clock)
    at(t, f) { q.push([t, f]); },
    fill(until) {
      const now = E.now();
      if (next == null || next < now - 1) next = now + 0.12; // the first bar, or back in time after a long stall
      let guard = 0; while (next < until + 0.4 && guard++ < 64) { const t0 = next; next = plan(next); seq.bars.push([t0, next]); if (seq.bars.length > 12) seq.bars.shift(); } // GAMES: where the bars fall (dancing in time)
      q.sort((a, b) => a[0] - b[0]);
      let k = 0; while (k < q.length && q[k][0] < until) k++;
      // anything already late is dropped, not played in a heap (a stalled main thread must not make a cluster of notes)
      for (const [t, f] of q.splice(0, k)) if (t > now - 0.03) try { f(Math.max(t, now + 0.005)); } catch (e) { console.warn('sound', e); }
    },
  };
  return seq;
}
const hum = (R, s = 0.012) => (R() - 0.5) * 2 * s;

// a melody over a list of bars: rhythm motifs come back in the second half, so it sounds composed
export function lyric(R, bars, pool, finalR, { lo, hi, centre, start, vel = 0.55, motif = true, cadence = true }) {
  const n = bars.length, half = Math.floor(n / 2), rh = [], iv = [], out = []; let m = start;
  for (let b = 0; b < n; b++) rh[b] = motif && b >= half && b < n - 1 && rh[b - half] ? rh[b - half] : R.pick(pool);
  if (cadence) rh[n - 1] = finalR;
  for (let b = 0; b < n; b++) {
    const { c, sc } = bars[b]; iv[b] = [];
    rh[b].forEach(([beat, dur], k) => {
      const strong = beat === 0 || dur >= 1.5; let nx;
      const echo = motif && b >= half && b < n - 1 ? iv[b - half]?.[k] : null;
      if (echo != null) nx = nearest(m + echo, strong ? c.pcs : sc, lo, hi, echo);
      else nx = melodyNote(m, c, sc, { strong, lo, hi, centre, R });
      if (cadence && b === n - 1) nx = nearest(nx, [c.root, c.third, c.pcs[c.pcs.length - 1]], lo, hi);
      iv[b][k] = nx - m; m = nx;
      out.push({ bar: b, beat, dur, m, vel: vel * (0.85 + 0.25 * Math.sin(Math.PI * (b + beat / 4) / n)) + (R() - 0.5) * 0.06 });
    });
  }
  return out;
}

// ---------------------------------------------------------------- solo piano
const PIANO_PROGS = [
  [[0, 'maj7'], [5, 'maj7'], [0, 'maj7'], [5, 'maj7']],
  [[0, 'maj9'], [9, 'm9'], [5, 'maj7s11'], [7, 'sus']],
  [[0, 'maj7'], [4, 'm7'], [5, 'maj7'], [5, 'm6']],
  [[2, 'm9'], [7, 'sus'], [0, 'maj9'], [5, 'maj7s11']],
  [[0, 'add9'], [10, 'maj7'], [5, 'maj7'], [0, 'maj7']],
  [[9, 'm9'], [5, 'maj9'], [0, '69'], [7, 'sus']],
  [[0, 'maj7'], [2, '9'], [0, 'maj7'], [2, '9']],
  [[4, 'm7'], [9, 'm9'], [2, 'm9'], [7, 'sus']],
  [[5, 'maj7s11'], [4, 'm7'], [2, 'm9'], [1, 'maj7']],
  [[0, 'maj9'], [8, 'maj7'], [5, 'm6'], [0, 'maj9']],
  [[5, 'maj9'], [7, 'sus'], [4, 'm7'], [9, 'm9']],
];
function pianoStyle(E, out, { sparse = false } = {}) {
  const { R, I } = E;
  let key = R.pick([2, 7, 5, 3, 9, 0, 8, 10]), phrases = 0, prevV = null, bassPrev = 43, mel = 74;
  const V = v => clamp(v * (sparse ? 0.62 : 1) + (R() - 0.5) * 0.05, 0.04, 0.95);
  const P = (t, m, vel, end) => seq.at(t, tt => I.piano(out, tt, m, V(vel), end + (tt - t)));
  const textures = sparse ? [['rolled', 3], ['drift', 2], ['hymn', 1]] : [['gymno', 3], ['rolled', 2], ['arpeggio', 2], ['hymn', 1.2], ['drift', 1.5]];
  function plan(t0) {
    if (phrases && phrases % R.pick([2, 3]) === 0 && R.chance(0.6)) key = pc(key + R.pick([5, 7, -5, 3, 8, -3]));
    phrases++;
    const tex = R.weighted(textures), prog = R.pick(PIANO_PROGS).map(([o, q]) => chord(key, o, q));
    const scale = SCALES[R.weighted([['major', 3], ['lydian', 1]])].map(i => pc(key + i));
    let t = t0, end;
    if (tex === 'gymno') end = gymno(t, prog, scale);
    else if (tex === 'rolled') end = rolled(t, prog);
    else if (tex === 'arpeggio') end = arpeggio(t, prog);
    else if (tex === 'hymn') end = hymn(t, prog);
    else end = drift(t, prog);
    const rest = sparse ? R.range(14, 34) : R.chance(0.25) ? R.range(5, 10) : R.range(0.4, 2.2);
    return end + rest;
  }
  const bassFor = c => (bassPrev = nearest(bassPrev + (bassPrev > 47 ? -4 : bassPrev < 39 ? 4 : 0), [c.root], 33, 52));
  function gymno(t, prog, scale) { // three-four, a low note, a chord on two, a long melody above
    const bpm = sparse ? 58 : R.range(64, 72), beat = 60 / bpm, bar = 3 * beat, chords = [...prog, ...prog], n = chords.length;
    const bars = chords.map(c => ({ c, sc: scaleOf(c, key, SCALES.major) }));
    const pool = [[[0, 3]], [[0, 2], [2, 1]], [[1, 2]], [[0, 1], [1, 2]], [[1, 1], [2, 1]], [[0, 1.5], [1.5, 1.5]]];
    const tune = lyric(R, bars, pool, [[0, 3]], { lo: 66, hi: 83, centre: 74, start: nearest(mel, chords[0].pcs, 66, 83), vel: 0.46 });
    const times = []; let x = t; for (let b = 0; b < n; b++) { times.push(x); x += bar * (b === n - 1 ? 1.25 : b === n - 2 ? 1.1 : 1); }
    chords.forEach((c, b) => { const bt = times[b], nb = (times[b + 1] ?? x) + 0.05, bt2 = bt + (times[b + 1] ? (times[b + 1] - bt) / 3 : beat);
      P(bt + hum(R), bassFor(c), 0.4, nb); prevV = voice(c, prevV, 3, 52, 68, { rootless: R.chance(0.5) }); prevV.forEach((m, k) => P(bt2 + k * 0.012 + hum(R, 0.008), m, 0.27, nb)); });
    for (const nt of tune) { const bt = times[nt.bar], bl = (times[nt.bar + 1] ?? x) - bt; P(bt + nt.beat * bl / 3 + hum(R), nt.m, nt.vel, bt + (nt.beat + nt.dur) * bl / 3 + 0.3); mel = nt.m; }
    return x;
  }
  function spread(c, lo = 55, hi = 77) { const b = bassFor(c), up = voice(c, prevV, 4, lo, hi, { rootless: true }); prevV = up; const fifth = b + (R.chance(0.6) ? 7 : 12); return [b, fifth, ...up.filter(m => m > fifth + 2)]; }
  function rolled(t, prog) { // one chord a bar, rolled up from the bass, a high note left hanging
    const beat = 60 / (sparse ? R.range(46, 52) : R.range(52, 60)), per = R.chance(0.4) ? 2 : 1; let x = t;
    prog.forEach((c, i) => { const len = beat * 4 * per * (i === prog.length - 1 ? 1.2 : 1), ns = spread(c), gap = R.range(0.07, 0.12), e = x + len + 0.05;
      ns.forEach((m, k) => P(x + k * gap * (1 - k * 0.06) + hum(R, 0.006), m, 0.3 + 0.03 * k + (k === ns.length - 1 ? 0.06 : 0), e));
      if (R.chance(sparse ? 0.4 : 0.65)) { const top = nearest(ns[ns.length - 1] + R.int(3, 8), [...c.pcs], 72, 88); P(x + beat * R.pick([2, 2.5, 3]), top, 0.36, e); if (R.chance(0.4)) P(x + beat * 3.5, step(top, -1, scaleOf(c, key)), 0.3, e); }
      x += len; });
    return x;
  }
  function arpeggio(t, prog) { // broken chords in quavers, up and back, very soft
    const beat = 60 / R.range(62, 72), e8 = beat / 2; let x = t;
    prog.forEach((c, i) => { const ns = spread(c, 55, 79), seqn = [...ns, ...ns.slice(1, -1).reverse()].slice(0, 8), e = x + beat * 4 + 0.05;
      seqn.forEach((m, k) => P(x + k * e8 * (k % 2 ? 1.04 : 1) + hum(R, 0.01), m, 0.24 + (k === 0 ? 0.1 : 0) + 0.04 * Math.sin(k / 7 * Math.PI), e));
      if (R.chance(0.5)) P(x + 0.01, nearest(ns[ns.length - 1] + 5, c.pcs, 74, 88), 0.38, e);
      x += beat * 4 * (i === prog.length - 1 ? 1.15 : 1); });
    return x;
  }
  function hymn(t, prog) { // a quiet chorale: four voices moving by step, half notes
    const beat = 60 / R.range(54, 62); let x = t; const all = [...prog, ...prog.slice().reverse().slice(1), prog[0]];
    all.forEach((c, i) => { const len = beat * 2 * (i === all.length - 1 ? 2 : 1), e = x + len + 0.04; prevV = voice(c, prevV, 4, 53, 76);
      P(x + hum(R), bassFor(c), 0.34, e); prevV.forEach((m, k) => P(x + hum(R, 0.008), m, 0.27 + (k === 3 ? 0.06 : 0), e)); x += len; });
    return x;
  }
  function drift(t, prog) { // a Gnossienne: an open fifth in the bass, a modal line wandering over it
    const beat = 60 / (sparse ? 48 : 56), mode = R.pick(['dorian', 'lydian', 'minor', 'mixolydian']), tonic = prog[0].root;
    const [q1, o2, q2] = { dorian: ['m9', 5, '9'], lydian: ['maj7', 2, '9'], minor: ['m9', 8, 'maj7'], mixolydian: ['add9', 10, 'maj7'] }[mode];
    const c1 = chord(tonic, 0, q1), c2 = chord(tonic, o2, q2), sc = SCALES[mode].map(i => pc(tonic + i)); let x = t, m = nearest(mel, sc, 64, 80);
    for (let b = 0; b < 8; b++) { const c = b % 4 < 2 ? c1 : c2, e = x + beat * 4 * 2 + 0.05;
      if (b % 2 === 0) { const r = nearest(bassPrev, [c.root], 33, 48); bassPrev = r; P(x, r, 0.32, e); P(x + 0.05, r + 7, 0.24, e); }
      let beatPos = 0; while (beatPos < 4) { const d = R.pick([1, 1, 2, 1.5, 0.5, 3]); if (beatPos + d > 4) break;
        if (R.chance(0.82)) { const nx = melodyNote(m, c, sc, { strong: beatPos === 0, lo: 64, hi: 82, centre: 72, R }); if (R.chance(0.2)) P(x + beatPos * beat - 0.08, step(nx, 1, sc), 0.2, x + beatPos * beat + 0.1); P(x + beatPos * beat + hum(R), nx, 0.4, x + (beatPos + d) * beat + 0.2); m = nx; }
        beatPos += d; }
      x += beat * 4 * (b === 7 ? 1.3 : 1); }
    mel = m; return x;
  }
  const seq = sequencer(E, plan);
  return seq;
}

// ---------------------------------------------------------------- the jazz trio
const SW = 0.66;
const A_SECTIONS = [
  [[[0, 'maj7']], [[9, 'm7']], [[2, 'm7']], [[7, '7']], [[4, 'm7']], [[9, '7']], [[2, 'm7']], [[7, '7']]],
  [[[0, 'maj7']], [[5, 'maj7']], [[4, 'm7'], [9, '7']], [[2, 'm7'], [7, '7']], [[0, 'maj7']], [[10, '7']], [[4, 'm7'], [9, '7']], [[2, 'm7'], [7, '7']]],
  [[[2, 'm7']], [[7, '7']], [[0, 'maj7']], [[0, 'maj7']], [[7, 'm7'], [0, '7']], [[5, 'maj7']], [[5, 'm7'], [10, '7']], [[4, 'm7'], [9, '7']]],
  [[[0, 'maj7']], [[6, 'm7b5'], [11, '7']], [[4, 'm7']], [[9, '7']], [[2, 'm7']], [[7, '7']], [[0, 'maj7'], [9, '7']], [[2, 'm7'], [7, '7']]],
];
const B_SECTIONS = [
  [[[0, '7']], [[0, '7']], [[5, 'maj7']], [[5, 'maj7']], [[2, '7']], [[2, '7']], [[2, 'm7']], [[7, '7']]],
  [[[4, 'm7']], [[9, '7']], [[2, 'm7']], [[7, '7']], [[6, 'm7b5']], [[11, '7']], [[4, 'm7']], [[2, 'm7'], [7, '7']]],
  [[[7, 'm7'], [0, '7']], [[5, 'maj7']], [[10, '7']], [[4, 'm7'], [9, '7']], [[3, 'm7'], [8, '7']], [[1, 'maj7']], [[2, 'm7']], [[7, '7']]],
];
const COMP = [[[0, 1.2]], [[0, 0.5], [1 + SW, 0.5]], [[1 + SW, 0.4], [3, 0.6]], [[1, 0.5], [3, 0.5]], [[SW, 0.5], [2 + SW, 0.5]], [[2, 1.5]], [[3 + SW, 1.4, 1]], [[1, 0.4], [2 + SW, 0.4], [3 + SW, 1, 1]], [], [[0, 0.4], [2 + SW, 1, 0]]];
function jazzStyle(E, out, { tempo = [104, 126] } = {}) {
  const { R, I } = E;
  const bassBus = I.panned(I.G(1), -0.18), pianoBus = I.panned(I.G(1), 0.12), drumBus = I.G(1);
  bassBus.connect(out); pianoBus.connect(out); drumBus.connect(out);
  let tune = null, bassPrev = 40, compV = null, solo = { m: 72, dir: 1, left: 0, rest: 2 };
  function newTune() {
    const key = R.pick([5, 10, 3, 7, 0, 8, 2]), bpm = R.range(tempo[0], tempo[1]);
    const A = R.pick(A_SECTIONS).map(bar => bar.map(([o, q]) => { if (o === 7 && q === '7' && R.chance(0.15)) return [1, '7']; if (o === 9 && q === '7' && R.chance(0.35)) return [9, '7b9']; return [o, q]; }));
    const B = R.pick(B_SECTIONS);
    const colour = (o, q) => chord(key, o, q === 'maj7' ? R.pick(['maj7', 'maj9', '69']) : q === 'm7' ? R.pick(['m7', 'm9']) : q === '7' ? R.pick(['9', '13', '7']) : q);
    const sec = s => s.map(bar => bar.map(([o, q]) => colour(o, q)));
    const As = sec(A), Bs = sec(B), form = [...As, ...As, ...Bs, ...As], n = R.int(3, 4);
    const choruses = ['head', ...Array.from({ length: n - 2 }, () => 'solo'), 'head'];
    const mkBars = bars => bars.map(b => ({ c: b[0], sc: scaleOf(b[0], key) }));
    const pool = [[[0, 3]], [[0, 2], [2, 1], [3, 1]], [[0, 1], [1, 1], [2, 2]], [[SW, 1.34], [2, 2]], [[0, 1.5], [1 + SW, 0.34], [2, 2]], [[1, 1], [2, 1], [3, 1]], [[2 + SW, 1.34]], [[0, 1], [1 + SW, 2.34]]];
    const headA = lyric(R, mkBars(As), pool, [[0, 3.5]], { lo: 65, hi: 82, centre: 73, start: 72, vel: 0.62 }), headB = lyric(R, mkBars(Bs), pool, [[0, 2], [2 + SW, 1]], { lo: 65, hi: 84, centre: 74, start: 74, vel: 0.64, cadence: false });
    tune = { key, beat: 60 / bpm, form, choruses, c: 0, b: 0, mel: [headA, headA, headB, headA], ended: false };
  }
  function plan(t) {
    if (!tune) newTune();
    const T = tune, beat = T.beat, kind = T.choruses[T.c], bi = T.b, chords = T.form[bi], last = T.c === T.choruses.length - 1 && bi === T.form.length - 1;
    const nextChord = last ? chord(T.key, 0, 'maj7') : T.form[(bi + 1) % T.form.length][0];
    const at = p => t + p * beat + hum(R, 0.008), chordAt = p => (chords.length > 1 && p >= 2 ? chords[1] : chords[0]);
    if (last) return ending(t, T);
    // bass: a walking line, landing on each root and leaning into the next
    const segs = chords.length === 1 ? [[chords[0], 4, 0]] : [[chords[0], 2, 0], [chords[1], 2, 2]];
    segs.forEach(([c, beats, off], si) => {
      const next = si < segs.length - 1 ? segs[si + 1][0] : nextChord, sc = scaleOf(c, T.key), lo = 31, hi = 52;
      const p1 = nearest(bassPrev + (bassPrev > 46 ? -3 : bassPrev < 36 ? 3 : 0), R.chance(0.1) && off === 0 ? [c.third] : [c.root], lo, hi);
      const tgt = nearest(p1 + (p1 > 44 ? -2 : p1 < 37 ? 2 : 0), [next.root], lo, hi), line = [p1];
      if (beats === 4) {
        if (Math.abs(tgt - p1) >= 4) { const d = tgt - p1; line.push(nearest(p1 + Math.round(d / 3), sc, lo, hi, d), nearest(p1 + Math.round(2 * d / 3), c.pcs, lo, hi, d)); }
        else { const dir = p1 > 42 ? -1 : 1; line.push(nearest(p1 + dir * 3.5, [c.third], lo, hi, dir), nearest(p1 + dir * 7, [c.pcs[c.pcs.length - 1]], lo, hi, dir)); }
        for (let k = 1; k < line.length; k++) if (line[k] === line[k - 1]) line[k] = step(line[k], line[k] < tgt ? 1 : -1, sc);
      }
      const lst = line[line.length - 1], r = R(), from = lst > tgt ? 1 : -1;
      let a = r < 0.6 ? tgt + from : r < 0.82 ? step(tgt, from, sc) : [tgt + 7, tgt - 5].sort((x, y) => Math.abs(x - lst) - Math.abs(y - lst))[0];
      if (a === lst) a = tgt - from; line.push(a);
      line.forEach((m, k) => { const p = off + k; seq.at(at(p), tt => I.bass(bassBus, tt, m, 0.72 + (p % 2 ? 0.06 : 0) + (R() - 0.5) * 0.1, tt + beat * 0.92, { gain: 0.75 })); });
      if (R.chance(0.08)) seq.at(at(off + beats - 1 + SW), tt => I.bass(bassBus, tt, a + (tgt > a ? 1 : -1) * 0, 0.3, tt + beat * 0.22, { gain: 0.75 }));
      bassPrev = a;
    });
    // brushes: the sweep circling, taps in the ride rhythm, hi-hat on two and four
    const ride = kind === 'solo' && T.c > 1;
    for (const p of [0, 2]) seq.at(t + p * beat, tt => I.hit(drumBus, 'sweep', tt, R.range(0.45, 0.6), { rate: 0.9 / (2.1 * beat), pan: -0.15, gain: 0.5 }));
    const taps = [[0, .5], [1, .78], [1 + SW, .4], [2, .5], [3, .8], [3 + SW, .42]].filter(([p]) => !(p % 1) || R.chance(0.85));
    for (const [p, v] of taps) seq.at(at(p), tt => I.hit(drumBus, ride ? 'ride' : 'brush', tt, v * R.range(0.85, 1.05), { pan: ride ? 0.3 : 0.1, gain: ride ? 0.22 : 0.4 }));
    for (const p of [1, 3]) seq.at(at(p), tt => I.hit(drumBus, 'chick', tt, 0.5, { pan: 0.2, gain: 0.35 }));
    for (const p of [0, 2]) seq.at(at(p), tt => I.hit(drumBus, 'kickJ', tt, 0.35, { gain: 0.5 }));
    if (bi % 8 === 7 && R.chance(0.6)) for (let k = 0; k < 6; k++) seq.at(at(2 + k / 3), tt => I.hit(drumBus, 'brush', tt, 0.3 + k * 0.08, { pan: -0.05, gain: 0.4 }));
    // piano: rootless voicings in a comping rhythm; anticipations push into the next bar
    const pat = R.pick(kind === 'head' ? COMP.slice(0, 9) : COMP);
    for (const [p, d, ant] of pat) { const c = ant ? nextChord : chordAt(p); compV = voice(c, compV, 4, 50, 69, { rootless: true });
      const v = compV.slice(), vel = R.range(0.3, 0.42) * (kind === 'head' ? 0.85 : 1); seq.at(at(p), tt => v.forEach((m, k) => I.piano(pianoBus, tt + k * 0.004, m, vel, tt + d * beat, { pan: 0.05 }))); }
    // the right hand: the tune, or a solo line in swung quavers
    if (kind === 'head') { const sec = Math.floor(bi / 8), mel = T.mel[sec].filter(n => n.bar === bi % 8);
      for (const n of mel) seq.at(at(n.beat) + 0.012, tt => I.piano(pianoBus, tt, n.m, n.vel, tt + n.dur * beat * 0.95, { pan: 0.15 })); }
    else for (let s = 0; s < 8; s++) {
      const p = Math.floor(s / 2) + (s % 2 ? SW : 0), c = chordAt(p), sc = scaleOf(c, T.key);
      if (solo.left <= 0) { if (solo.rest > 0) { solo.rest--; continue; } solo.left = R.int(3, 12); solo.dir = R.chance(0.5) ? 1 : -1; }
      let m = s % 2 === 0 ? nearest(step(solo.m, solo.dir, sc), c.pcs, 60, 86, solo.dir) : step(solo.m, solo.dir, sc);
      if (m > 84 || m < 62) { solo.dir *= -1; m = step(solo.m, solo.dir, sc); } if (R.chance(0.18)) solo.dir *= -1; if (s % 2 === 1 && R.chance(0.15)) m = solo.m + solo.dir;
      solo.m = m; solo.left--; const lastNote = solo.left === 0; if (lastNote) solo.rest = R.int(2, 7);
      const vel = (s % 2 ? 0.56 : 0.48) + (R() - 0.5) * 0.08; seq.at(at(p) + 0.01, tt => I.piano(pianoBus, tt, m, vel, tt + beat * (lastNote ? 1 : 0.55), { pan: 0.18 }));
    }
    T.b++; if (T.b >= T.form.length) { T.b = 0; T.c++; }
    return t + beat * 4;
  }
  function ending(t, T) { // the last chord, rolled, the bass on the root, a cymbal left ringing, then a pause
    const beat = T.beat, c = chord(T.key, 0, '69'), v = voice(c, compV, 5, 52, 76, { rootless: true }), root = nearest(bassPrev, [c.root], 31, 43);
    seq.at(t, tt => I.bass(bassBus, tt, root, 0.8, tt + beat * 6));
    v.forEach((m, k) => seq.at(t + k * 0.06, tt => I.piano(pianoBus, tt, m, 0.42 + k * 0.03, t + beat * 7)));
    seq.at(t + 0.08, tt => I.piano(pianoBus, tt, nearest(84, c.pcs, 80, 90), 0.4, t + beat * 7));
    seq.at(t, tt => I.hit(drumBus, 'ride', tt, 0.55, { pan: 0.3, gain: 0.25 }));
    tune = null; compV = null; return t + beat * 8 + R.range(4, 9);
  }
  const seq = sequencer(E, plan);
  return seq;
}

// ---------------------------------------------------------------- deep house
const HOUSE_PROGS = [
  [[0, 'm9'], [0, 'm9'], [5, 'm9'], [5, 'm9']],
  [[0, 'm9'], [8, 'maj7'], [10, '69'], [7, 'm7']],
  [[0, 'm11'], [3, 'maj7'], [8, 'maj9'], [7, 'm9']],
  [[0, 'm9'], [10, 'sus'], [8, 'maj7'], [10, 'sus']],
  [[5, 'm9'], [3, 'maj9'], [0, 'm9'], [0, 'm11']],
];
function houseStyle(E, out) {
  const { R, I } = E;
  const drums = I.G(1), music = I.G(1), pump = I.G(1), bassBus = I.G(1);
  drums.connect(out); bassBus.connect(out); music.connect(pump); pump.connect(out);
  const bpm = R.range(118, 122), beat = 60 / bpm, s16 = beat / 4, swing = 0.55;
  const dly = I.echo(out, beat * 0.75, 0.38, 2200), dSend = I.G(0.3); music.connect(dSend).connect(dly);
  let key = R.pick([9, 5, 2, 3, 0]), prog = null, bar = 0, voiced = null, stabPat = null, bassPat = null, riff = null;
  const STABS = [[3, 6, 10], [2, 7, 10, 14], [0, 3, 6], [3, 10], [6, 11, 14], [2, 5, 10, 13]];
  const BASS = [[2, 6, 10, 14], [3, 6, 10, 11, 14], [0, 6, 10, 14], [2, 7, 10, 15], [3, 10, 14]];
  const pos = s => s * s16 + (s % 2 ? (swing - 0.5) * 2 * s16 : 0);
  function plan(t) {
    const cyc = bar % 64, section = cyc < 8 ? 'intro' : cyc < 24 ? 'groove' : cyc < 32 ? 'break' : cyc < 48 ? 'drop' : 'groove';
    if (bar % 32 === 0) { if (bar && R.chance(0.4)) key = pc(key + R.pick([5, 7, -2, 3])); prog = R.pick(HOUSE_PROGS).map(([o, q]) => chord(key, o, q)); }
    if (bar % 8 === 0) { stabPat = R.pick(STABS); bassPat = R.pick(BASS); }
    const c = prog[Math.floor(cyc / 2) % 4], newChord = cyc % 2 === 0;
    const at = s => t + pos(s) + hum(R, 0.004);
    if (section !== 'break') for (let b = 0; b < 4; b++) { seq.at(t + b * beat, tt => I.hit(drums, 'kick', tt, 0.95, { gain: 0.42 }));
      seq.at(t + b * beat, tt => { pump.gain.setValueAtTime(0.5, tt); pump.gain.setTargetAtTime(1, tt + 0.02, 0.1); }); }
    if (section === 'groove' || section === 'drop') for (const s of [4, 12]) seq.at(at(s), tt => I.hit(drums, 'clap', tt, 0.6, { gain: 0.5, pan: 0.05 }));
    if (section !== 'break' && !(section === 'intro' && cyc < 4)) for (const s of [2, 6, 10, 14]) seq.at(at(s), tt => I.hit(drums, 'hatO', tt, 0.55, { gain: 0.42, pan: 0.2 }));
    if (section === 'groove' || section === 'drop') for (let s = 0; s < 16; s++) if (s % 4 !== 2) seq.at(at(s), tt => I.hit(drums, 'hatC', tt, (s % 2 ? 0.45 : 0.3) * R.range(0.8, 1.1), { gain: 0.38, pan: -0.25 }));
    if (section === 'drop' || section === 'break') for (let s = 0; s < 16; s++) seq.at(at(s), tt => I.hit(drums, 'shaker', tt, (s % 4 === 2 ? 0.5 : 0.3), { gain: 0.3, pan: 0.35 }));
    if (section !== 'intro' && R.chance(0.5)) for (const s of [7, 15]) seq.at(at(s), tt => I.hit(drums, R.chance(0.5) ? 'rim' : 'congaH', tt, 0.4, { gain: 0.25, pan: -0.3 }));
    if (newChord) voiced = voice(c, voiced, 4, 55, 72, { rootless: true });
    const cut = section === 'intro' ? 450 + 1500 * (cyc / 8) : section === 'break' ? 2800 : section === 'drop' ? 2300 : 1800, v = voiced.slice();
    for (const s of stabPat) seq.at(at(s), tt => I.stab(music, tt, v, R.range(0.6, 0.8), s16 * 2.2, { cut, gain: 2.4 }));
    if ((section === 'break' || section === 'drop') && newChord) seq.at(t, tt => I.pad(music, tt, v.map(m => m - 12).concat(v[1]), beat * 8, { cut: section === 'break' ? 1600 : 1100, gain: 1.6, atk: 1 }));
    if (section === 'groove' || section === 'drop' || (section === 'intro' && cyc >= 4)) {
      for (let k = 0; k < bassPat.length; k++) { const s = bassPat[k], lastB = k === bassPat.length - 1, nxt = prog[Math.floor(((cyc + 1) % 64) / 2) % 4];
        const m = lastB && cyc % 2 === 1 && R.chance(0.5) ? nearest(36, [pc(nxt.root + R.pick([-1, 2, 7]))], 31, 45) : nearest(36, [c.root], 31, 43) + (R.chance(0.12) ? 12 : 0);
        seq.at(at(s), tt => I.synthBass(bassBus, tt, m, 0.85, s16 * (k === 0 ? 2.5 : 1.6), { kind: 'sub', gain: 0.55 })); } }
    if (section === 'drop') { if (cyc % 16 === 0 || !riff) { const sc = SCALES.minpent.map(i => pc(key + i)); let m = nearest(72, sc, 67, 84); riff = Array.from({ length: R.int(3, 5) }, () => { m = step(m, R.pick([-2, -1, 1, 2]), sc); return [R.pick([0, 3, 6, 8, 10, 12, 14, 19, 22, 27]), m]; }); }
      if (cyc % 2 === 0) for (const [s, m] of riff) seq.at(t + pos(s % 16) + (s >= 16 ? beat * 4 : 0), tt => I.epiano(music, tt, m, 0.62, tt + s16 * 3, { pan: 0.25, gain: 1.6, bright: 2 })); }
    bar++; return t + beat * 4;
  }
  const seq = sequencer(E, plan); return seq;
}

// ---------------------------------------------------------------- nu-disco and balearic
const DISCO_PROGS = [
  [[0, 'maj9'], [5, 'maj7'], [9, 'm9'], [7, 'sus']],
  [[2, 'm9'], [7, '9'], [0, 'maj9'], [9, 'm9']],
  [[0, 'maj7'], [4, 'm7'], [5, 'maj7'], [7, 'sus']],
  [[5, 'maj9'], [4, 'm7'], [2, 'm9'], [0, '69']],
  [[9, 'm9'], [5, 'maj9'], [0, 'maj9'], [7, 'sus']],
];
function discoStyle(E, out, { flavor = 'disco' } = {}) {
  const { R, I } = E, bal = flavor === 'balearic';
  const drums = I.G(1), music = I.G(1), bassBus = I.G(1); drums.connect(out); music.connect(out); bassBus.connect(out);
  const bpm = bal ? R.range(104, 110) : R.range(114, 118), beat = 60 / bpm, s16 = beat / 4;
  const dly = I.echo(out, beat * 0.75, 0.3, 2800), dSend = I.G(bal ? 0.3 : 0.18); music.connect(dSend).connect(dly);
  let key = R.pick([2, 3, 5, 9, 7, 10]), prog = null, bar = 0, voiced = null, melody = null, lead = 76;
  function plan(t) {
    const cyc = bar % 32, chorus = cyc >= 16, at = s => t + s * s16 + (s % 2 ? s16 * 0.08 : 0) + hum(R, 0.004);
    if (bar % 32 === 0) { if (bar && R.chance(0.5)) key = pc(key + R.pick([5, 7, 2, -3])); prog = R.pick(DISCO_PROGS).map(([o, q]) => chord(key, o, q)); melody = null; }
    const c = prog[cyc % 4], nxt = prog[(cyc + 1) % 4]; voiced = voice(c, voiced, 4, 57, 74, { rootless: true }); const v = voiced.slice();
    for (let b = 0; b < 4; b++) seq.at(t + b * beat, tt => I.hit(drums, 'kick2', tt, bal ? 0.75 : 0.85, { gain: 0.42 }));
    for (const s of [4, 12]) seq.at(at(s), tt => { I.hit(drums, bal ? 'snare' : 'clap', tt, 0.6, { gain: bal ? 0.4 : 0.55 }); if (!bal) I.hit(drums, 'snare', tt, 0.4, { gain: 0.25 }); });
    if (!bal) for (const s of [2, 6, 10, 14]) seq.at(at(s), tt => I.hit(drums, 'hatO', tt, 0.55, { gain: 0.4, pan: 0.2 }));
    for (let s = 0; s < 16; s++) seq.at(at(s), tt => I.hit(drums, bal ? 'shaker' : 'hatC', tt, (s % 2 ? 0.45 : 0.3) * R.range(0.85, 1.1), { gain: bal ? 0.36 : 0.32, pan: -0.25 }));
    if (bal) for (const [s, n] of [[3, 'congaH'], [6, 'congaL'], [7, 'congaH'], [10, 'congaH'], [14, 'congaL']]) if (R.chance(0.85)) seq.at(at(s), tt => I.hit(drums, n, tt, R.range(0.4, 0.6), { gain: 0.5, pan: 0.35 }));
    // bass: disco octaves, or a rounder balearic line
    const root = nearest(38, [c.root], 33, 45), lineD = [[0, root], [2, root + 12], [3, root], [6, root + 12], [8, root], [10, root + 12], [11, root], [14, R.chance(0.5) ? root + 12 : nearest(root, [pc(nxt.root + 1), pc(nxt.root - 1)], 31, 47)]];
    const lineB = [[0, root], [3, root + 7], [6, root + 12], [10, root], [12, root + 10], [14, nearest(root, [pc(nxt.root - 2)], 31, 47)]];
    for (const [s, m] of bal ? lineB : lineD) seq.at(at(s), tt => I.synthBass(bassBus, tt, m, s % 4 === 0 ? 0.9 : 0.7, s16 * (bal ? 2.6 : 1.4), { kind: 'disco', gain: 0.5 }));
    // harmony
    if (bal) { const arp = [0, 2, 3, 1, 2, 3, 0, 2]; const ns = [nearest(52, [c.root], 45, 57), ...v.slice(0, 3)];
      for (let k = 0; k < 8; k++) seq.at(at(k * 2), tt => I.guitar(music, tt, ns[arp[k]], 0.6 + (k % 4 === 0 ? 0.15 : 0), tt + s16 * 5, { pan: -0.3, gain: 1.5, bright: 1.8 }));
      if (cyc % 2 === 0) seq.at(t, tt => I.pad(music, tt, v, beat * 8, { cut: 1400, gain: 1, atk: 1.2 })); }
    else { for (const s of [2, 6, 10, 14]) seq.at(at(s), tt => v.forEach(m => I.epiano(music, tt, m, 0.5, tt + s16 * 1.5, { pan: -0.2, gain: 1.4, bright: 2 })));
      if (chorus) seq.at(t, tt => I.pad(music, tt, v.map(m => m + 12), beat * 4, { cut: 2600, gain: 0.9, atk: 0.3, rel: 0.6 }));
      else if (cyc % 4 === 0) seq.at(t, tt => I.pad(music, tt, v, beat * 15, { cut: 1600, gain: 0.9, atk: 1.5 })); }
    // a lead in the chorus: a short motif, answered
    if (chorus) { if (!melody) { const sc = SCALES.pentatonic.map(i => pc(key + i)); const pool = [[[0, 1.5], [1.5, 0.5], [2, 2]], [[0, 3]], [[1, 1], [2, 2]], [[0, 1], [1, 1], [2, 1], [3, 1]], [[2, 2]]];
        melody = lyric(R, prog.concat(prog).map(cc => ({ c: cc, sc })), pool, [[0, 3]], { lo: 69, hi: 86, centre: 77, start: lead, vel: 0.6 }); }
      for (const n of melody.filter(n => n.bar === (cyc - 16) % 8)) seq.at(t + n.beat * beat + 0.01, tt => I.lead(music, tt, n.m, n.vel, n.dur * beat * 0.95, { gain: bal ? 1.6 : 1.3, pan: 0.15 })); }
    bar++; return t + beat * 4;
  }
  const seq = sequencer(E, plan); return seq;
}

// ---------------------------------------------------------------- a waltz for strings
const WALTZ = {
  ant: [[[0, 'maj'], [0, 'maj'], [5, 'maj'], [0, 'maj'], [2, 'm7'], [7, '7'], [7, '7'], [7, '7']], [[0, 'maj'], [9, 'min'], [2, 'm7'], [7, '7'], [0, 'maj'], [9, 'min'], [2, '7'], [7, '7']], [[0, 'maj'], [4, 'min'], [5, 'maj'], [0, 'maj'], [9, 'min'], [2, '7'], [7, 'maj'], [7, '7']]],
  con: [[[0, 'maj'], [0, 'maj'], [5, 'maj'], [5, 'm6'], [0, 'maj'], [7, '7'], [0, 'maj'], [0, 'maj']], [[0, 'maj'], [9, 'min'], [2, 'm7'], [7, '7'], [4, 'min'], [9, '7'], [2, 'm7'], [0, 'maj']], [[5, 'maj'], [4, 'min'], [2, 'm7'], [7, '7'], [0, 'maj'], [5, 'maj'], [7, '7'], [0, 'maj']]],
  B: [[[5, 'maj'], [5, 'maj'], [0, 'maj'], [0, 'maj'], [2, '7'], [2, '7'], [7, 'maj'], [7, '7']], [[9, 'min'], [9, 'min'], [4, '7'], [4, '7'], [9, 'min'], [2, '7'], [7, 'maj'], [7, '7']]],
};
function waltzStyle(E, out) {
  const { R, I } = E;
  const bpm = R.range(138, 152), beat = 60 / bpm;
  let piece = null, mel = 79, inner = null, celloPrev = 43;
  function newPiece() {
    const key = R.pick([2, 7, 9, 5, 10, 0]), A1 = R.pick(WALTZ.ant), C1 = R.pick(WALTZ.con), B = R.pick(WALTZ.B), C2 = R.pick(WALTZ.con);
    const toBars = list => list.map(([o, q]) => { const c = chord(key, o, q); return { c, sc: scaleOf(c, key) }; });
    const pool = [[[0, 3]], [[0, 2], [2, 1]], [[0, 1], [1, 1], [2, 1]], [[0, 1.5], [1.5, 0.5], [2, 1]], [[1, 2]], [[0, 1], [1, 2]]];
    const a = toBars(A1), c = toBars(C1), b = toBars(B), c2 = toBars(C2);
    const mA = lyric(R, a, pool, [[0, 2], [2, 1]], { lo: 69, hi: 88, centre: 78, start: nearest(mel, a[0].c.pcs, 69, 88), vel: 0.62, cadence: false });
    // the consequent opens like the antecedent (a parallel period), then cadences home
    const mC = mA.filter(n => n.bar < 4).map(n => ({ ...n, m: nearest(n.m, c[n.bar].c.pcs.concat(c[n.bar].sc), 69, 88) })).concat(lyric(R, c.slice(4), pool, [[0, 3]], { lo: 69, hi: 86, centre: 76, start: 76, vel: 0.6 }).map(n => ({ ...n, bar: n.bar + 4 })));
    const mB = lyric(R, b, pool, [[0, 2], [2, 1]], { lo: 71, hi: 90, centre: 80, start: 81, vel: 0.68, cadence: false });
    const mC2 = lyric(R, c2, pool, [[0, 3]], { lo: 69, hi: 86, centre: 76, start: 78, vel: 0.6 });
    piece = { secs: [[a, mA], [c, mC], [a, mA], [c, mC], [b, mB], [c2, mC2]], s: 0, b: 0 };
  }
  function plan(t) {
    if (!piece) newPiece();
    const [bars, melody] = piece.secs[piece.s], { c } = bars[piece.b], phraseEnd = piece.b === 7, finalBar = phraseEnd && piece.s === piece.secs.length - 1;
    const lilt = [0, 0.94, 2.02], bt = k => t + lilt[k] * beat + hum(R, 0.006), arc = 0.8 + 0.3 * Math.sin(Math.PI * (piece.b + 0.5) / 8);
    const cello = nearest(celloPrev, [c.root], 36, 52); celloPrev = cello;
    seq.at(bt(0), tt => I.strings(out, tt, cello, 0.75 * arc, beat * (finalBar ? 3 : 1.1), { atk: 0.04, rel: 0.25, bright: 0.7, pan: -0.35, vib: 10 }));
    inner = voice(c, inner, 3, 55, 71); const iv = inner.slice();
    if (!finalBar) for (const k of [1, 2]) seq.at(bt(k), tt => iv.forEach((m, j) => I.strings(out, tt, m, 0.42 * arc, beat * 0.42, { atk: 0.025, rel: 0.12, bright: 0.8, pan: j === 2 ? 0.1 : -0.1, vib: 6, gain: 0.8 })));
    else seq.at(bt(0), tt => iv.forEach((m, j) => I.strings(out, tt, m, 0.45, beat * 3, { atk: 0.08, rel: 0.4, pan: j === 2 ? 0.1 : -0.1 })));
    for (const n of melody.filter(n => n.bar === piece.b)) seq.at(t + n.beat * beat * (n.beat === 1 ? 0.97 : 1) + 0.01, tt => I.strings(out, tt, n.m, n.vel * arc, n.dur * beat * 0.97, { atk: n.dur > 1.5 ? 0.12 : 0.06, rel: 0.3, bright: 1.05, pan: 0.3, vib: 18, gain: 1.15 }));
    mel = melody.length ? melody[melody.length - 1].m : mel;
    piece.b++; if (piece.b > 7) { piece.b = 0; piece.s++; }
    const len = beat * 3 * (phraseEnd ? 1.12 : 1);
    if (finalBar) { piece = null; return t + len + beat * 3 + R.range(3, 6); }
    return t + len;
  }
  const seq = sequencer(E, plan); return seq;
}

// ---------------------------------------------------------------- a chorale on the organ
const ORGAN_NEXT = { 0: [[5, 3], [7, 3], [9, 2], [2, 2], [4, 1]], 2: [[7, 4], [11, 1]], 4: [[9, 3], [5, 2]], 5: [[7, 3], [0, 2], [2, 2]], 7: [[0, 4], [9, 2]], 9: [[2, 3], [5, 3]], 11: [[0, 1]] };
const ORGAN_Q = { 0: 'maj', 2: 'min', 4: 'min', 5: 'maj', 7: 'maj', 9: 'min', 11: 'min' };
function organStyle(E, out) {
  const { R, I } = E;
  let key = R.pick([5, 7, 2, 3, 0, 10]), upper = null, bassPrev = 43, deg = 0, phrases = 0;
  function plan(t) {
    phrases++; if (phrases % 4 === 0) key = pc(key + R.pick([7, 5, -3]));
    const beat = 60 / R.range(54, 60), n = R.pick([6, 8]), degs = [deg === 0 ? 0 : deg];
    for (let k = 1; k < n - 2; k++) degs.push(R.weighted(ORGAN_NEXT[degs[k - 1]] || [[0, 1]]));
    const half = phrases % 2 === 1 && R.chance(0.6); degs.push(half ? 2 : 5, half ? 7 : 0); if (!half && R.chance(0.3)) degs.splice(-2, 1, 7);
    let x = t;
    degs.forEach((d, i) => { const c = chord(key, d, ORGAN_Q[d] || 'maj'), last = i === degs.length - 1, len = beat * (last ? 4 : R.chance(0.2) ? 1 : 2);
      const sus = last && !half && R.chance(0.4);
      upper = voice(c, upper, 3, 55, 74); const bass = nearest(bassPrev, [i > 0 && R.chance(0.15) ? c.third : c.root], 38, 54); bassPrev = bass;
      const up = upper.slice(), xx = x;
      seq.at(xx, tt => { I.organ(out, tt, bass, 0.7, len - 0.03, { stop: 'principal', pan: -0.1 }); I.organ(out, tt, bass - 12, 0.7, len - 0.03, { stop: 'pedal', gain: 0.8, chiff: 0.05 });
        up.forEach((m, k) => { if (sus && k === up.length - 1) { I.organ(out, tt, step(m, 1, c.pcs.concat(pc(c.root + 5))), 0.6, len * 0.5, { pan: 0.15 }); I.organ(out, tt + len * 0.5, m, 0.6, len * 0.5 - 0.03, { pan: 0.15, chiff: 0 }); }
          else I.organ(out, tt, m, 0.65, len - 0.03, { pan: (k - 1) * 0.15 }); }); });
      x += len; });
    deg = degs[degs.length - 1] === 0 ? 0 : 0;
    return x + beat * (R.chance(0.5) ? 1 : 2);
  }
  const seq = sequencer(E, plan); return seq;
}

// name → { make, banks it needs, reverb sends, a level trim (dB) found by measuring renders }
export const STYLES = {
  piano: { make: (E, o) => pianoStyle(E, o), banks: ['piano'], sends: { hall: 0.42 }, trim: 13.5 },
  nocturne: { make: (E, o) => pianoStyle(E, o, { sparse: true }), banks: ['piano'], sends: { hall: 0.5 }, trim: 12.0 },
  jazz: { make: (E, o) => jazzStyle(E, o), banks: ['piano', 'bass', 'kit'], sends: { room: 0.22 }, trim: 4.2, meter: 4 },
  ballad: { make: (E, o) => jazzStyle(E, o, { tempo: [84, 96] }), banks: ['piano', 'bass', 'kit'], sends: { room: 0.25 }, trim: 4.6, meter: 4 },
  house: { make: (E, o) => houseStyle(E, o), banks: ['kit', 'epiano'], sends: { room: 0.16 }, trim: 0.0, meter: 4 }, // meter: beats in a planned bar (GAMES: dancing in time)
  disco: { make: (E, o) => discoStyle(E, o), banks: ['kit', 'epiano'], sends: { room: 0.18 }, trim: -2.0, meter: 4 },
  balearic: { make: (E, o) => discoStyle(E, o, { flavor: 'balearic' }), banks: ['kit', 'guitar'], sends: { room: 0.2 }, trim: -2.2, meter: 4 },
  waltz: { make: (E, o) => waltzStyle(E, o), banks: [], sends: { hall: 0.38 }, trim: 5.0, meter: 3 },
  organ: { make: (E, o) => organStyle(E, o), banks: [], sends: { hall: 0.75 }, trim: 0.1 },
};
