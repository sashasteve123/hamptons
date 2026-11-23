// The car radio (FEEL): three more styles of music for the stations a world names (data: world.feel.drive.stations), next to
// the jazz and ballads in music.js. Each is a little composer like the others: it plans a bar at a time.
//   softrock   a seventies AM soft-rock song: verse and chorus, kick and snare, a bass guitar, Rhodes chords, a picked
//              guitar in the chorus and a singing lead line
//   girlgroup  a sixties girl-group record: the "boom, ba-boom, CRACK" beat, tambourine and castanets, pounding piano
//              triads, strings, "ooh" backing voices and a lead over the doo-wop changes (I vi IV V)
//   tide       late-night, slow: Rhodes chords ringing out through an echo, a soft sub bass, guitar harmonics, a pad.
//              (The station puts the recorded sea under it: a bed, not music.)
import { sequencer, lyric } from './music.js';
import { chord, voice, nearest, SCALES, pc } from './theory.js';

const hum = (R, s = 0.01) => (R() - 0.5) * 2 * s;

// ---------------------------------------------------------------- soft rock
const ROCK_PROGS = [
  { v: [[0, 'maj'], [7, 'maj'], [9, 'min'], [5, 'maj']], c: [[5, 'maj'], [0, 'maj'], [7, 'maj'], [7, 'sus']] },
  { v: [[0, 'maj7'], [4, 'm7'], [5, 'maj7'], [7, 'maj']], c: [[9, 'min'], [5, 'maj'], [0, 'maj'], [7, 'maj']] },
  { v: [[9, 'm7'], [5, 'maj7'], [0, 'add9'], [7, 'maj']], c: [[5, 'maj'], [7, 'maj'], [9, 'min'], [0, 'maj']] },
  { v: [[0, 'add9'], [5, 'maj7'], [0, 'add9'], [5, 'maj7']], c: [[2, 'm7'], [7, 'maj'], [0, 'maj'], [9, 'min']] },
];
function softrockStyle(E, out) {
  const { R, I } = E;
  const drums = I.G(0.9), keys = I.G(1), gtr = I.panned(I.G(1), -0.35), bassBus = I.G(1), lead = I.panned(I.G(1), 0.08);
  drums.connect(out); keys.connect(out); gtr.connect(out); bassBus.connect(out); lead.connect(out);
  let bpm = R.range(86, 98), beat = 60 / bpm, s8 = beat / 2, key = R.pick([0, 2, 5, 7, 9, 4]), song = null, bar = 0, voiced = null;
  const dly = I.echo(out, beat * 0.75, 0.22, 2600), ds = I.G(0.22); lead.connect(ds).connect(dly);
  function newSong() { const P = R.pick(ROCK_PROGS), mk = L => L.map(([o, q]) => chord(key, o, q)), sc = SCALES.major.map(i => pc(key + i));
    const pool = [[[0, 1], [1, 1], [2, 2]], [[0, 1.5], [1.5, 0.5], [2, 2]], [[1, 1], [2, 1], [3, 1]], [[0, 3]], [[0, 0.5], [0.5, 0.5], [1, 1], [2, 2]], [[2, 2]]];
    const verse = mk(P.v), chorus = mk(P.c);
    song = { verse, chorus, mv: lyric(R, [...verse, ...verse].map(c => ({ c, sc })), pool, [[0, 3]], { lo: 64, hi: 79, centre: 71, start: 71, vel: 0.5 }),
      mc: lyric(R, [...chorus, ...chorus].map(c => ({ c, sc })), pool, [[0, 3.5]], { lo: 67, hi: 83, centre: 75, start: 76, vel: 0.58 }), len: 32 }; }
  function plan(t) {
    if (!song || bar >= song.len) { if (song && R.chance(0.5)) { key = pc(key + R.pick([2, 5, -2])); bpm = R.range(86, 98); beat = 60 / bpm; s8 = beat / 2; } song = null; newSong(); bar = 0; }
    const sec = bar < 8 ? 'verse' : bar < 16 ? 'chorus' : bar < 24 ? 'verse' : 'chorus', i = bar % 8, prog = sec === 'verse' ? song.verse : song.chorus, c = prog[i % 4];
    const at = b => t + b * beat + hum(R, 0.006), last = bar === song.len - 1;
    // drums: a lazy backbeat, a fill into the chorus
    if (!(bar === 0 && R.chance(0.5))) for (const b of [0, 2]) seq.at(at(b), tt => I.hit(drums, 'kick2', tt, 0.75, { gain: 0.5 }));
    if (R.chance(0.35)) seq.at(at(2.5), tt => I.hit(drums, 'kick2', tt, 0.5, { gain: 0.4 }));
    for (const b of [1, 3]) seq.at(at(b), tt => I.hit(drums, 'snare', tt, 0.62, { gain: 0.42, lp: 6000 }));
    for (let k = 0; k < 8; k++) seq.at(at(k / 2), tt => I.hit(drums, sec === 'chorus' && k % 2 ? 'hatO' : 'hatC', tt, (k % 2 ? 0.42 : 0.3), { gain: 0.26, pan: 0.25 }));
    if (i === 7 && !last) for (const b of [3, 3.25, 3.5, 3.75]) seq.at(at(b), tt => I.hit(drums, 'snare', tt, 0.4 + (b - 3), { gain: 0.32, rate: 1.05 }));
    // bass guitar: the root, the fifth, a step into the next chord
    const nx = prog[(i + 1) % 4], r = nearest(40, [c.root], 33, 45);
    for (const [b, m, d] of [[0, r, 1.4], [1.5, r, 0.45], [2, r + 7, 0.9], [3, r, 0.5], [3.5, nearest(r, [pc(nx.root + (R.chance(0.5) ? -1 : 2))], 31, 47), 0.45]]) seq.at(at(b), tt => I.bass(bassBus, tt, m, 0.7, tt + beat * d, { gain: 0.8 }));
    // Rhodes: half notes in the verse, pushed eighths in the chorus
    voiced = voice(c, voiced, 4, 55, 72); const v = voiced.slice();
    const hits = sec === 'verse' ? [[0, 1.8], [2, 1.8]] : [[0, 0.9], [1.5, 0.9], [2.5, 0.9], [3.5, 0.45]];
    for (const [b, d] of hits) seq.at(at(b), tt => v.forEach(m => I.epiano(keys, tt, m, 0.42, tt + beat * d, { gain: 1.1, bright: 1.2 })));
    // a picked guitar in the chorus
    if (sec === 'chorus') { const ns = [nearest(55, [c.root], 50, 62), ...v.slice(1, 4).map(m => m + 12)]; for (let k = 0; k < 8; k++) seq.at(at(k / 2), tt => I.guitar(gtr, tt, ns[[0, 2, 1, 3, 2, 1, 3, 2][k]], 0.45, tt + s8 * 2.5, { gain: 1.2, bright: 1.3 })); }
    if (sec === 'chorus' && i % 4 === 0) seq.at(t, tt => I.pad(keys, tt, v.map(m => m + 12), beat * 15, { cut: 1500, gain: 0.55, atk: 1.2 }));
    // the singer
    const mel = (sec === 'verse' ? song.mv : song.mc).filter(n => n.bar === i);
    for (const n of mel) seq.at(t + n.beat * beat + 0.012, tt => I.lead(lead, tt, n.m, n.vel, n.dur * beat * 0.92, { gain: 1.25 }));
    bar++; return t + beat * 4 + (last ? beat * 2 : 0);
  }
  const seq = sequencer(E, plan); return seq;
}

// ---------------------------------------------------------------- the girl group
const DOOWOP = [[[0, 'maj'], [9, 'min'], [5, 'maj'], [7, 'maj']], [[0, 'maj'], [9, 'min'], [2, 'm7'], [7, '7']], [[0, 'maj'], [4, 'min'], [5, 'maj'], [7, 'maj']]];
function girlgroupStyle(E, out) {
  const { R, I } = E;
  const drums = I.G(0.95), wall = I.G(1), strings = I.panned(I.G(1), 0.3), bassBus = I.G(1), lead = I.G(1), oohs = I.panned(I.G(1), -0.25);
  for (const n of [drums, wall, strings, bassBus, lead, oohs]) n.connect(out);
  const dly = I.echo(out, 0.11, 0.25, 3000), slap = I.G(0.35); lead.connect(slap).connect(dly); drums.connect(I.G(0.25)).connect(dly); // the room sound: a slapback on everything
  let bpm = R.range(124, 134), beat = 60 / bpm, key = R.pick([0, 2, 7, 9, 4]), prog = null, bar = 0, mel = null;
  function plan(t) {
    if (bar % 16 === 0) { if (bar && R.chance(0.4)) key = pc(key + 1); prog = R.pick(DOOWOP).map(([o, q]) => chord(key, o, q)); const sc = SCALES.major.map(i => pc(key + i));
      mel = lyric(R, [...prog, ...prog].map(c => ({ c, sc })), [[[0, 1], [1, 1], [2, 2]], [[0, 0.5], [0.5, 0.5], [1, 1], [2, 1.5]], [[1, 1], [2, 2]], [[0, 2], [2, 2]], [[0, 3]]], [[0, 3]], { lo: 67, hi: 84, centre: 75, start: 76, vel: 0.6 }); }
    const i = bar % 16, c = prog[i % 4], chorus = i >= 8, at = b => t + b * beat + hum(R, 0.005);
    // BOOM, ba-BOOM, CRACK
    for (const b of [0, 1.5, 2]) seq.at(at(b), tt => I.hit(drums, 'kick', tt, b ? 0.7 : 0.9, { gain: 0.5 }));
    seq.at(at(3), tt => { I.hit(drums, 'snare', tt, 0.85, { gain: 0.55 }); I.hit(drums, 'clap', tt, 0.4, { gain: 0.2 }); });
    if (chorus) seq.at(at(1), tt => I.hit(drums, 'snare', tt, 0.5, { gain: 0.35 }));
    for (let k = 0; k < 8; k++) seq.at(at(k / 2), tt => { I.hit(drums, 'shaker', tt, k % 2 ? 0.55 : 0.35, { gain: 0.42, pan: 0.4 }); if (k % 2) I.hit(drums, 'hatC', tt, 0.4, { gain: 0.2, pan: 0.4, rate: 1.3 }); }); // the tambourine
    for (const b of [0.5, 1.5, 2.5, 3.5, 3.75]) if (R.chance(0.8)) seq.at(at(b), tt => I.hit(drums, 'rim', tt, 0.35, { gain: 0.25, pan: -0.45, rate: 1.4 })); // castanets
    // pounding piano: eighth-note triads, octave in the bass
    const tri = voice(c, null, 3, 60, 74), lo = nearest(48, [c.root], 43, 55);
    for (let k = 0; k < 8; k++) seq.at(at(k / 2), tt => { tri.forEach(m => I.piano(wall, tt, m, k % 2 ? 0.45 : 0.6, tt + beat * 0.4, { gain: 0.7 })); I.piano(wall, tt, lo, 0.5, tt + beat * 0.4, { gain: 0.6 }); });
    const r = nearest(40, [c.root], 33, 45);
    for (const [b, m] of [[0, r], [1, r + 12], [1.5, r], [2, r + 7], [3, r]]) seq.at(at(b), tt => I.bass(bassBus, tt, m, 0.75, tt + beat * 0.8, { gain: 0.85 }));
    // strings sustain the chord; the girls sing "ooh" under the lead
    if (chorus || i % 2 === 0) { const sv = voice(c, null, 3, 64, 81); sv.forEach((m, k) => seq.at(t, tt => I.strings(strings, tt, m, 0.5, beat * (chorus ? 3.8 : 7.6), { atk: 0.25, gain: 0.8, pan: (k - 1) * 0.3 }))); }
    seq.at(t, tt => I.pad(oohs, tt, voice(c, null, 3, 62, 76), beat * 3.6, { cut: 1300, gain: 1.1, atk: 0.35, rel: 0.5 }));
    for (const n of mel.filter(n => n.bar === (i % 8))) seq.at(t + n.beat * beat + 0.01, tt => I.lead(lead, tt, n.m, n.vel, n.dur * beat * 0.9, { gain: 1.35 }));
    bar++; return t + beat * 4;
  }
  const seq = sequencer(E, plan); return seq;
}

// ---------------------------------------------------------------- night tide
const TIDE = [[[0, 'maj9'], [9, 'm9'], [5, 'maj9'], [7, 'sus']], [[2, 'm9'], [7, 'sus'], [0, 'maj9'], [5, 'maj7s11']], [[9, 'm9'], [5, 'maj9'], [0, '69'], [4, 'm7']]];
function tideStyle(E, out) {
  const { R, I } = E;
  const keys = I.G(1), low = I.G(1), air = I.G(1); keys.connect(out); low.connect(out); air.connect(out);
  const bpm = R.range(62, 70), beat = 60 / bpm, dly = I.echo(out, beat * 1.5, 0.45, 2000), ds = I.G(0.45); keys.connect(ds).connect(dly); air.connect(I.G(0.6)).connect(dly);
  let key = R.pick([2, 5, 9, 0, 3]), prog = null, bar = 0, voiced = null;
  function plan(t) {
    if (bar % 16 === 0) { if (bar && R.chance(0.5)) key = pc(key + R.pick([5, 7, -2])); prog = R.pick(TIDE).map(([o, q]) => chord(key, o, q)); }
    const c = prog[Math.floor(bar / 2) % 4], newC = bar % 2 === 0, at = b => t + b * beat + hum(R, 0.02);
    if (newC) { voiced = voice(c, voiced, 4, 55, 74, { rootless: true }); const v = voiced.slice();
      v.forEach((m, k) => seq.at(at(k * 0.07), tt => I.epiano(keys, tt, m, 0.35 + (k === v.length - 1 ? 0.08 : 0), tt + beat * 7, { gain: 1.2, bright: 0.9 }))); // rolled, ringing
      seq.at(t, tt => I.pad(keys, tt, v.map(m => m - 12), beat * 8, { cut: 700, gain: 0.7, atk: 2 }));
      seq.at(at(0), tt => I.synthBass(low, tt, nearest(36, [c.root], 31, 43), 0.6, beat * 6, { kind: 'sub', gain: 0.45 })); }
    if (R.chance(0.45)) { const m = nearest(R.pick([79, 83, 86]), c.pcs, 76, 91); seq.at(at(R.pick([1, 2.5, 3])), tt => I.guitar(air, tt, m, 0.3, tt + beat * 4, { gain: 0.8, bright: 2 })); } // a harmonic, far off
    if (bar % 4 === 3 && R.chance(0.6)) seq.at(at(3), tt => I.hit(low, 'rim', tt, 0.18, { gain: 0.15, lp: 2500 }));
    bar++; return t + beat * 4;
  }
  const seq = sequencer(E, plan); return seq;
}

// name → { make, banks, sends, trim } (merged into STYLES by the engine)
export const RADIO = {
  softrock: { make: (E, o) => softrockStyle(E, o), banks: ['kit', 'bass', 'epiano', 'guitar'], sends: { room: 0.18 }, trim: 1.5 },
  girlgroup: { make: (E, o) => girlgroupStyle(E, o), banks: ['kit', 'bass', 'piano'], sends: { room: 0.3 }, trim: 0.5 },
  tide: { make: (E, o) => tideStyle(E, o), banks: ['epiano', 'guitar', 'kit'], sends: { hall: 0.45 }, trim: 6 },
};
