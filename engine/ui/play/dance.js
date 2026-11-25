// Dancing in time (GAMES), to the beat of whatever is playing (sound.pulse(): the bars the music has planned), or, if
// the sound is off, to the tempo of the style the place calls for. Steps drift in from four sides toward the ring round
// the two of you and reach it on the beat; press that arrow (or tap that side of the floor) as they do. A good run
// opens the floor up: the light swells, the two of you move bigger. It forgives: a missed step is just a missed step.
import { PAL, ell, vignette, label, figure, lookOf, shade } from './frame.js';

const DIRS = { left: [-1, 0, '←'], right: [1, 0, '→'], up: [0, -1, '↑'], down: [0, 1, '↓'] };
const KEYS = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down' };
export function dance(G) {
  const D = () => G.world.games?.dance || {};
  // the beat: from the music, or the style's own tempo
  function beatNow(S) { const P = G.sound?.pulse?.(); if (P && P.beat > .2 && P.beat < 1.2) { S.live = true; return { beat: P.beat * (P.beat < .36 ? 2 : 1), t0: P.t0 }; }
    const bpm = D().bpm?.[S.ctx.style] || 112, beat = 60 / bpm; S.live = false; return { beat: beat * (beat < .36 ? 2 : 1), t0: S.t00 }; }
  return {
    id: 'dance', W: 960, H: 600, portrait: [420, 680], secs: 30,
    get title() { return D().title; }, get help() { return D().help; }, get where() { return ''; },
    init(S) { S.t00 = performance.now(); S.steps = []; S.made = 0; S.n = 0; S.sum = 0; S.streak = 0; S.best = 0; S.glow = 0; S.lastBeat = -1; S.flash = {};
      S.look = lookOf(G.me()); S.lookP = S.ctx.partner ? lookOf(S.ctx.partner) : null; S.mood = S.ctx.mood || 'club'; S.travel = 1.5; },
    step(S, dt) {
      const { beat, t0 } = beatNow(S), now = performance.now(), bms = beat * 1000;
      S.beat = beat; S.phase = (((now - t0) / bms) % 1 + 1) % 1;
      // plan steps a beat or two ahead of their travel, landing on the music's beats (re-found on its grid each bar); more of
      // them the better you dance, and none in the first or last moments
      const L = S.ctx.level || 0, horizon = now + S.travel * 1000 + bms;
      let next = t0 + Math.ceil((Math.max(now, (S.lastAt || 0) + bms * .5) - t0) / bms) * bms;
      while (next <= horizon) { S.lastAt = next; const j = Math.round((next - S.t00) / bms), sec = (next - S.t00) / 1000, every = L >= 6 ? 1 : L >= 3 ? (j % 8 < 4 ? 1 : 2) : 2;
        if (sec > 1.6 && sec < this.secs - 1.2 && !(j % every) && !(j % 2 && Math.random() < .35)) { const prev = S.steps[S.steps.length - 1], dirs = Object.keys(DIRS).filter(d => d !== prev?.d || Math.random() < .25); S.steps.push({ at: next, d: dirs[Math.floor(Math.random() * dirs.length)], hit: null }); }
        next += bms; }
      // steps that went by unanswered
      for (const s of S.steps) if (!s.hit && now - s.at > 260 + L * 8) { s.hit = 'miss'; S.n++; S.streak = 0; if (Math.random() < .5) S.call(pick(D().calls?.miss), S.W / 2, S.H * .2, 'miss'); }
      S.steps = S.steps.filter(s => now - s.at < 900);
      S.glow += ((Math.min(1, S.streak / 8)) - S.glow) * Math.min(1, dt * 3);
      for (const d in S.flash) S.flash[d] = Math.max(0, S.flash[d] - dt * 3);
    },
    key(S, k, down) { if (down && KEYS[k]) press(S, KEYS[k]); },
    down(S, x, y) { const dx = x - S.W / 2, dy = y - S.H * .5; press(S, Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down')); },
    score(S) { return S.n ? Math.min(1, S.sum / S.n + Math.min(.08, S.best * .01)) : .4; },
    draw(g, S) { floor(g, S); },
  };
  function press(S, d) {
    const now = performance.now(), L = S.ctx.level || 0, perfect = 75 + L * 6, good = 165 + L * 9; S.flash[d] = 1;
    let best = null; for (const s of S.steps) if (!s.hit && s.d === d && Math.abs(now - s.at) < good + 90 && (!best || Math.abs(now - s.at) < Math.abs(now - best.at))) best = s;
    if (!best) return; const e = Math.abs(now - best.at); S.n++;
    if (e <= perfect) { best.hit = 'perfect'; S.sum += 1; S.streak++; if (S.streak % 6 === 0) S.call(pick(D().calls?.streak), S.W / 2, S.H * .18, 'great'); else if (Math.random() < .4) S.call(pick(D().calls?.perfect), S.W / 2 + DIRS[d][0] * 90, S.H * .5 + DIRS[d][1] * 90, 'great'); }
    else if (e <= good) { best.hit = 'good'; S.sum += .65; S.streak++; }
    else { best.hit = 'miss'; S.sum += .2; S.streak = 0; }
    S.best = Math.max(S.best, S.streak); G.sound?.ui?.('click');
  }
  function floor(g, S) {
    const W = S.W, H = S.H, cx = W / 2, cy = H * .5, t = performance.now() / 1000, pulse = Math.pow(1 - (S.phase || 0), 3), mood = S.mood;
    // the room: Saint's dark and its beams; a party's candlelight; a garden at dusk
    const bg = g.createRadialGradient(cx, cy, 20, cx, cy, Math.max(W, H) * .75);
    if (mood === 'club') { bg.addColorStop(0, '#3a2440'); bg.addColorStop(1, '#120c16'); } else if (mood === 'garden') { bg.addColorStop(0, '#3e4a5e'); bg.addColorStop(1, '#161c2a'); } else { bg.addColorStop(0, '#5a3a2a'); bg.addColorStop(1, '#1e120e'); }
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    // the floor: parquet in the warm, a lit grid at the club
    g.save(); g.globalAlpha = .28; for (let x = -W; x < W * 2; x += 46) { g.strokeStyle = mood === 'club' ? '#c070c8' : '#d8a060'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, H); g.lineTo(cx + (x - cx) * .35, H * .3); g.stroke(); } for (let k = 0; k < 9; k++) { const y = H * .3 + Math.pow(k / 8, 1.6) * H * .7; g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); } g.restore();
    if (mood === 'club') for (let k = 0; k < 4; k++) { const a = Math.sin(t * .6 + k * 1.7) * .5, c = ['255,110,190', '120,170,255', '255,200,120', '170,120,255'][k]; g.save(); g.globalCompositeOperation = 'lighter'; const L2 = g.createLinearGradient(W * (.15 + k * .23), 0, cx, cy); L2.addColorStop(0, `rgba(${c},${.16 + pulse * .12 + S.glow * .1})`); L2.addColorStop(1, `rgba(${c},0)`); g.fillStyle = L2; g.beginPath(); g.moveTo(W * (.15 + k * .23) - 6, 0); g.lineTo(cx + a * 240 - 70, H); g.lineTo(cx + a * 240 + 70, H); g.lineTo(W * (.15 + k * .23) + 6, 0); g.fill(); g.restore(); }
    else for (let k = 0; k < 7; k++) { const x = W * (.08 + k * .14), y = H * (.12 + (k % 2) * .05); g.save(); g.globalCompositeOperation = 'lighter'; const G2 = g.createRadialGradient(x, y, 0, x, y, 60 + pulse * 10); G2.addColorStop(0, `rgba(255,210,140,${.32 + S.glow * .2})`); G2.addColorStop(1, 'rgba(255,200,140,0)'); g.fillStyle = G2; g.fillRect(x - 80, y - 80, 160, 160); g.restore(); ell(g, x, y, 2.4, 2.4, '#fff4d8'); }
    // the two of you, swaying on the beat, bigger as the floor opens up
    const sw = Math.sin((S.phase || 0) * Math.PI * 2) * (1 + S.glow * 1.4), bounce = pulse * (3 + S.glow * 5), sc = S.W < 600 ? 2.1 : 2.6;
    g.save(); g.globalCompositeOperation = 'lighter'; const halo = g.createRadialGradient(cx, cy + 10, 10, cx, cy + 10, 150 + S.glow * 60); halo.addColorStop(0, `rgba(255,220,170,${.18 + S.glow * .22})`); halo.addColorStop(1, 'rgba(255,220,170,0)'); g.fillStyle = halo; g.fillRect(cx - 220, cy - 220, 440, 440); g.restore();
    figure(g, cx + (S.lookP ? -24 : 0) + sw * 4, cy + 50 - bounce, sc, { ...S.look, body: S.ctx.dress || '#e8c4d0', swing: -1 + sw * .9, step: (S.phase || 0) * Math.PI * 2 });
    if (S.lookP) figure(g, cx + 24 - sw * 4, cy + 50 - bounce * .8, sc, { ...S.lookP, body: '#2a2a34', swing: -1 - sw * .9, step: -(S.phase || 0) * Math.PI * 2 });
    // the ring, breathing with the beat
    const R0 = S.W < 600 ? 78 : 96; g.strokeStyle = `rgba(232,196,120,${.55 + pulse * .4})`; g.lineWidth = 2 + pulse * 2.5; g.beginPath(); g.arc(cx, cy, R0, 0, 7); g.stroke();
    for (const [d, [dx, dy, ch]] of Object.entries(DIRS)) { const x = cx + dx * R0, y = cy + dy * R0, f = S.flash[d] || 0; ell(g, x, y, 17 + f * 5, 17 + f * 5, `rgba(255,240,210,${.14 + f * .4})`); label(g, S, ch, x, y + 1, { size: 20, c: `rgba(255,236,200,${.55 + f * .45})`, italic: false }); }
    // the steps coming in: petals of light, gold when they land
    const now = performance.now(), far = Math.max(W, H) * .55;
    for (const s of S.steps) { const [dx, dy, ch] = DIRS[s.d], u = (s.at - now) / 1000 / S.travel; if (u > 1.05) continue; const r = R0 + Math.max(-.15, u) * (far - R0), x = cx + dx * r, y = cy + dy * r;
      const c = s.hit === 'perfect' ? '255,214,120' : s.hit === 'good' ? '255,236,200' : s.hit === 'miss' ? '200,150,170' : '255,190,215', a = s.hit ? Math.max(0, 1 - (now - s.at) / 600) : Math.min(1, (1.05 - u) * 3);
      g.save(); g.globalAlpha = a; g.globalCompositeOperation = 'lighter'; const G3 = g.createRadialGradient(x, y, 0, x, y, 26); G3.addColorStop(0, `rgba(${c},.85)`); G3.addColorStop(1, `rgba(${c},0)`); g.fillStyle = G3; g.fillRect(x - 28, y - 28, 56, 56); g.restore();
      g.save(); g.globalAlpha = a; label(g, S, ch, x, y + 1, { size: 22, c: '#fffaf0', italic: false }); g.restore(); }
    vignette(g, W, H, .4, '10,4,12');
    label(g, S, S.streak > 2 ? `× ${S.streak}` : '', W - 56, 28, { size: 18, c: '#f8e4b8' });
    label(g, S, S.live ? '♪ in time with the music' : '♪', 70, 26, { size: 13, c: 'rgba(255,236,210,.7)', weight: 400 });
  }
}
const pick = L => (L && L.length ? L[Math.floor(Math.random() * L.length)] : '');
