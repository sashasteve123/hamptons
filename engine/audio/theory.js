// Harmony for the generative music: chord qualities, keys, voice leading and melodic lines.
// Pitches are MIDI numbers; pitch classes 0..11 (C = 0).

export const SCALES = {
  major: [0, 2, 4, 5, 7, 9, 11], lydian: [0, 2, 4, 6, 7, 9, 11], mixolydian: [0, 2, 4, 5, 7, 9, 10],
  dorian: [0, 2, 3, 5, 7, 9, 10], minor: [0, 2, 3, 5, 7, 8, 10], harmonic: [0, 2, 3, 5, 7, 8, 11],
  pentatonic: [0, 2, 4, 7, 9], minpent: [0, 3, 5, 7, 10],
};
// intervals above the root, the most telling first (so a thin voicing keeps the colour)
export const QUAL = {
  maj: [0, 4, 7], min: [0, 3, 7], maj7: [0, 4, 11, 7], maj9: [0, 4, 11, 14, 7], '69': [0, 4, 9, 14, 7], add9: [0, 4, 14, 7], maj7s11: [0, 4, 11, 18, 14, 7],
  m7: [0, 3, 10, 7], m9: [0, 3, 10, 14, 7], m11: [0, 3, 10, 17, 14, 7], m6: [0, 3, 9, 7], mmaj7: [0, 3, 11, 7],
  7: [0, 4, 10, 7], 9: [0, 4, 10, 14, 7], 13: [0, 4, 10, 21, 14], '7b9': [0, 4, 10, 13, 7], sus: [0, 5, 10, 14, 7], m7b5: [0, 3, 10, 6], dim7: [0, 3, 9, 6],
};
export const pc = m => ((m % 12) + 12) % 12;

// a chord in a key: off = semitones above the tonic, q = quality
export function chord(key, off, q) {
  const root = pc(key + off), iv = QUAL[q] || QUAL.maj;
  return { root, q, pcs: iv.map(i => pc(root + i)), third: pc(root + (iv[1] ?? 4)), seventh: iv.length > 2 ? pc(root + iv[2]) : null };
}
export const isMinor = c => c.pcs.includes(pc(c.root + 3)) && !c.pcs.includes(pc(c.root + 4));
// the scale a chord implies, for passing notes (chord-scale theory, simplified)
export function scaleOf(c, keyPc, keyScale = SCALES.major) {
  const q = c.q;
  if (q === '7' || q === '9' || q === '13' || q === 'sus') return SCALES.mixolydian.map(i => pc(c.root + i));
  if (q === '7b9') return [0, 1, 4, 5, 7, 8, 10].map(i => pc(c.root + i));
  if (q === 'm7b5') return [0, 1, 3, 5, 6, 8, 10].map(i => pc(c.root + i));
  if (q === 'maj7s11') return SCALES.lydian.map(i => pc(c.root + i));
  if (q === 'm6' || q === 'mmaj7') return [0, 2, 3, 5, 7, 9, 11].map(i => pc(c.root + i));
  if (isMinor(c)) return SCALES.dorian.map(i => pc(c.root + i));
  const inKey = keyScale.map(i => pc(keyPc + i)); return c.pcs.every(p => inKey.includes(p)) ? inKey : SCALES.major.map(i => pc(c.root + i));
}
export const inSet = (m, set) => set.includes(pc(m));
// the nearest pitch to m (ties go up or down by `bias`) whose pitch class is in set, within [lo, hi]
export function nearest(m, set, lo = 0, hi = 127, bias = 0) {
  for (let d = 0; d < 12; d++) for (const s of bias >= 0 ? [d, -d] : [-d, d]) { const x = m + s; if (x >= lo && x <= hi && inSet(x, set)) return x; }
  return Math.max(lo, Math.min(hi, m));
}
// step through a scale: n steps up (+) or down (-) from m
export function step(m, n, set) { let x = m; const d = Math.sign(n); for (let k = 0; k < Math.abs(n); k++) { x += d; while (!inSet(x, set)) x += d; } return x; }

// Voice leading: n voices for chord c in [lo, hi], moving as little as possible from prev.
// Penalises missing colour tones, doubled notes, muddy low seconds, and drifting out of range.
export function voice(c, prev, n, lo, hi, { rootless = false, top = null } = {}) {
  let pcs = c.pcs.slice();
  if (rootless) { pcs = pcs.filter(p => p !== c.root); const ext = [pc(c.root + 2), ...(c.q.match(/^(7|9|13)$/) ? [pc(c.root + 9)] : [])]; for (const e of ext) if (pcs.length < n && !pcs.includes(e)) pcs.splice(Math.min(2, pcs.length), 0, e); }
  const want = pcs.slice(0, Math.max(n, Math.min(pcs.length, n + 1)));
  if (!prev || !prev.length) { // stack from the middle
    const out = []; let m = Math.round((lo + hi) / 2) - 6; for (let i = 0; i < n; i++) { m = nearest(m + (i ? 3 : 0), [want[i % want.length]], lo, hi, 1); while (out.includes(m)) m += 12; out.push(m); } return out.sort((a, b) => a - b);
  }
  const cands = prev.slice(0, n).map(p => { const cs = []; for (let d = -6; d <= 6; d++) { const x = p + d; if (x >= lo && x <= hi && inSet(x, want)) cs.push(x); } return cs.length ? cs : [nearest(p, want, lo, hi)]; });
  while (cands.length < n) cands.push(cands[cands.length - 1].map(x => x + 4));
  let best = null, bestS = 1e9; const cur = [];
  const centre = (lo + hi) / 2;
  (function rec(i) {
    if (i === n) {
      const s = cur.slice().sort((a, b) => a - b); let score = 0;
      for (let k = 0; k < n; k++) score += Math.abs(cur[k] - (prev[k] ?? cur[k])) * 1.0;
      const used = new Set(s.map(pc)); for (const p of want.slice(0, Math.min(n, 4))) if (!used.has(p)) score += 6;
      score += (n - used.size) * 5;
      for (let k = 1; k < n; k++) { const iv = s[k] - s[k - 1]; if (iv === 0) score += 20; else if (iv <= 2 && s[k] < 57) score += 4; else if (iv === 1) score += 1.5; }
      const mean = s.reduce((a, b) => a + b, 0) / n; score += Math.abs(mean - centre) * 0.25;
      if (top != null) score += Math.abs(s[n - 1] - top) * 0.6;
      if (score < bestS) { bestS = score; best = s; }
      return;
    }
    for (const x of cands[i]) { cur[i] = x; rec(i + 1); }
  })(0);
  return best;
}

// a melody: chord tones on the strong beats, steps between, a pull back toward the middle of the range
export function melodyNote(prev, c, scale, { strong, lo, hi, centre, leap = 0.15, R }) {
  const tones = strong ? c.pcs : scale;
  let target = prev;
  const r = R();
  if (r < leap) target = prev + (R() < 0.5 ? -1 : 1) * R.int(3, 7);
  else { const dir = prev > centre + 5 ? -1 : prev < centre - 5 ? 1 : (R() < 0.5 ? -1 : 1); target = step(prev, dir * (R() < 0.7 ? 1 : 2), scale); }
  let m = nearest(target, tones, lo, hi, target - prev);
  if (m === prev && R() < 0.6) m = nearest(prev + (R() < 0.5 ? 2 : -2), tones, lo, hi);
  return m;
}
