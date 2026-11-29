// PURPOSE, to play: the work itself, a light and satisfying little game in the GAMES frame (ui/play/frame.js). A job is a few
// phases, each one of four kinds, on a painted backdrop of its own (`look`): the atelier (a dress form, bolts of cloth, the chalk),
// the pool (lanes and a blue that moves), the shop (shelves of spines, the till), the studio (paper backdrop, lights), the
// office (a desk, a legal pad, a lamp), the booth (two decks and the crowd's lights), the barre (a mirror, the barre, the count),
// the field (grass, the posts), the dining room (candles, a long table), the screens (a trading desk at dawn), the deal (a table,
// papers, two cups). The kinds:
//  - choose: someone asks for something (a client, a customer, the photographer, the judge in your head); three or four cards;
//    the right one, a fine one, a poor one (keys 1-4, a tap or a click), a little clock on each.
//  - timing: a marker runs along a line; tap (Space, a click) as it passes the gold mark (a pin in the hem, the beat, the count,
//    the ball under the mallet, the pour to the line, the flash).
//  - spot: people in the water (or customers, or the crowd); now and then one needs you (arms up, a ring pulses): tap them,
//    quickly; tapping someone who's fine costs a little.
//  - ticker: a price moving; buy (B, the left half) and sell (S, the right half); the gap is what you made.
// Nothing here knows a world: the words, the rounds and the look come in with the job (world.shifts, sim/shifts.js).
import { PAL, ell, vignette, sunWash, label, lookOf, shade } from './frame.js';

const P2 = Math.PI * 2, clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const shuffle = (a, r = Math.random) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function wrap(g, text, w) { const out = []; let line = ''; for (const word of String(text).split(/\s+/)) { const t = line ? line + ' ' + word : word; if (g.measureText(t).width > w && line) { out.push(line); line = word; } else line = t; } if (line) out.push(line); return out; }
const rr = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };

// ================================================================ the backdrops
const LOOKS = {
  atelier(g, S) { const { W, H } = S; const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#f4ebe0'); gr.addColorStop(1, '#e6d6c4'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.fillStyle = '#d9c6ae'; g.fillRect(0, H * .72, W, H * .28); for (let i = 0; i < 9; i++) { g.fillStyle = ['#f3e8d8', '#1f6a56', '#e48aa0', '#2f3d63', '#f7f3ec', '#c9a05a', '#b0242e', '#a8c8e6', '#efe6d8'][i]; rr(g, 30 + i * 30, H * .2, 22, H * .48, 4); g.fill(); g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(30 + i * 30 + 16, H * .2, 6, H * .48); }
    const fx = W * .84, fy = H * .66; ell(g, fx, fy + 70, 26, 6, 'rgba(60,40,30,.2)'); g.fillStyle = '#5a4a3a'; g.fillRect(fx - 2, fy, 4, 70); g.fillStyle = '#f2e9dc'; g.beginPath(); g.moveTo(fx - 26, fy - 120); g.quadraticCurveTo(fx - 34, fy - 60, fx - 22, fy - 40); g.lineTo(fx - 40, fy + 6); g.lineTo(fx + 40, fy + 6); g.lineTo(fx + 22, fy - 40); g.quadraticCurveTo(fx + 34, fy - 60, fx + 26, fy - 120); g.closePath(); g.fill(); ell(g, fx, fy - 122, 18, 6, '#d8c8b0');
    g.strokeStyle = 'rgba(200,170,120,.6)'; g.lineWidth = 2; g.setLineDash([4, 5]); g.beginPath(); g.moveTo(fx - 38, fy + 2); g.quadraticCurveTo(fx, fy + 10, fx + 38, fy + 2); g.stroke(); g.setLineDash([]); },
  pool(g, S) { const { W, H } = S; const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#7cc4dc'); gr.addColorStop(1, '#3d8fae'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 30; i++) { const x = (i * 97 + S.t * 18) % (W + 60) - 30, y = (i * 61) % H; g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 16, y - 4, x + 32, y); g.stroke(); }
    for (let k = 1; k < 5; k++) { const y = H * k / 5; for (let x = 0; x < W; x += 14) ell(g, x + 7, y, 6, 3, k % 2 ? '#e0566a' : '#f6efe4'); }
    g.fillStyle = '#f2e6d0'; g.fillRect(0, H - 26, W, 26); g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(0, H - 26, W, 3); },
  shop(g, S) { const { W, H } = S; g.fillStyle = '#5a3f32'; g.fillRect(0, 0, W, H); const cs = ['#7a2f3a', '#2f4a6a', '#c9a05a', '#3f6a4a', '#e6d6c0', '#8a5a3a', '#4a3a6a'];
    for (let row = 0; row < 4; row++) { const y = 18 + row * (H * .17); g.fillStyle = '#3a2820'; g.fillRect(0, y + H * .15, W, 6); let x = 8; let k = row * 7; while (x < W - 10) { const w = 9 + (k * 7) % 13, h = H * .1 + (k * 13) % 18; g.fillStyle = cs[k % cs.length]; g.fillRect(x, y + H * .15 - h, w, h); g.fillStyle = 'rgba(255,240,200,.3)'; g.fillRect(x + 2, y + H * .15 - h + 6, w - 4, 2); x += w + 1; k++; } }
    g.fillStyle = '#8a6a4a'; g.fillRect(0, H * .74, W, H * .26); g.fillStyle = '#6a4a32'; g.fillRect(0, H * .74, W, 6); const L = g.createRadialGradient(W * .5, H * .3, 10, W * .5, H * .3, W * .7); L.addColorStop(0, 'rgba(255,220,160,.18)'); L.addColorStop(1, 'rgba(255,220,160,0)'); g.fillStyle = L; g.fillRect(0, 0, W, H); },
  studio(g, S) { const { W, H } = S; const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#efe9e2'); gr.addColorStop(.7, '#e2d8cc'); gr.addColorStop(1, '#cfc2b2'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    for (const x of [W * .1, W * .9]) { g.strokeStyle = '#2a2628'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, H); g.lineTo(x, H * .25); g.stroke(); g.fillStyle = '#f8f4ec'; g.beginPath(); g.ellipse(x, H * .22, 34, 46, 0, 0, P2); g.fill(); g.strokeStyle = 'rgba(0,0,0,.2)'; g.lineWidth = 1; g.stroke(); }
    const L = g.createRadialGradient(W * .5, H * .45, 10, W * .5, H * .45, W * .5); L.addColorStop(0, 'rgba(255,255,255,.55)'); L.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = L; g.fillRect(0, 0, W, H); },
  office(g, S) { const { W, H } = S; g.fillStyle = '#2f3a33'; g.fillRect(0, 0, W, H); g.fillStyle = '#6a4a32'; g.fillRect(0, H * .55, W, H * .45); g.fillStyle = 'rgba(255,255,255,.05)'; for (let i = 0; i < 12; i++) g.fillRect(0, H * .55 + i * 14, W, 1);
    g.save(); g.translate(W * .14, H * .62); g.rotate(-.08); g.fillStyle = '#f6e98a'; g.fillRect(0, 0, 150, 190); g.strokeStyle = 'rgba(80,120,200,.4)'; for (let i = 1; i < 12; i++) { g.beginPath(); g.moveTo(0, i * 15); g.lineTo(150, i * 15); g.stroke(); } g.strokeStyle = 'rgba(200,60,60,.5)'; g.beginPath(); g.moveTo(22, 0); g.lineTo(22, 190); g.stroke(); g.restore();
    const L = g.createRadialGradient(W * .8, H * .3, 10, W * .8, H * .3, W * .6); L.addColorStop(0, 'rgba(255,214,140,.35)'); L.addColorStop(1, 'rgba(255,214,140,0)'); g.fillStyle = L; g.fillRect(0, 0, W, H); g.fillStyle = '#c9a05a'; g.beginPath(); g.moveTo(W * .8 - 30, H * .28); g.lineTo(W * .8 + 30, H * .28); g.lineTo(W * .8 + 16, H * .2); g.lineTo(W * .8 - 16, H * .2); g.closePath(); g.fill(); },
  booth(g, S) { const { W, H } = S; g.fillStyle = '#140f1e'; g.fillRect(0, 0, W, H); for (let i = 0; i < 6; i++) { const a = S.t * .6 + i, x = W * (.1 + i * .16); const gr = g.createLinearGradient(x, 0, x + Math.sin(a) * 200, H); const c = ['255,80,160', '80,160,255', '255,200,80', '160,80,255', '80,255,200', '255,120,80'][i]; gr.addColorStop(0, `rgba(${c},.35)`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.beginPath(); g.moveTo(x - 6, 0); g.lineTo(x + 6, 0); g.lineTo(x + Math.sin(a) * 200 + 60, H); g.lineTo(x + Math.sin(a) * 200 - 60, H); g.closePath(); g.fill(); }
    for (let i = 0; i < 40; i++) { const x = (i * 53) % W, y = H * .78 + (i % 4) * 10, b = Math.abs(Math.sin(S.t * 4 + i)) * 6; ell(g, x, y - b, 7, 9, 'rgba(20,14,30,.95)'); ell(g, x, y - 12 - b, 5, 5, 'rgba(30,22,40,.95)'); } },
  barre(g, S) { const { W, H } = S; const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#ece2d4'); gr.addColorStop(1, '#d8c8b2'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(200,220,230,.35)'; g.fillRect(W * .05, H * .08, W * .9, H * .52); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 2; g.strokeRect(W * .05, H * .08, W * .9, H * .52); g.fillStyle = '#a07a52'; g.fillRect(0, H * .5, W, 8); g.fillStyle = 'rgba(0,0,0,.1)'; g.fillRect(0, H * .5 + 8, W, 3);
    g.fillStyle = '#c8a77e'; g.fillRect(0, H * .72, W, H * .28); for (let i = 0; i < 16; i++) { g.fillStyle = 'rgba(0,0,0,.06)'; g.fillRect(i * W / 16, H * .72, 1, H * .28); } },
  field(g, S) { const { W, H } = S; const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#a8d0e6'); gr.addColorStop(.3, '#e8f0e0'); gr.addColorStop(.31, '#6aa25a'); gr.addColorStop(1, '#4e8a44'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 14; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.04)'; g.fillRect(i * W / 14, H * .31, W / 14, H * .69); } for (const x of [W * .06, W * .94]) { g.fillStyle = '#f6efe2'; g.fillRect(x - 3, H * .18, 6, H * .2); } },
  dining(g, S) { const { W, H } = S; g.fillStyle = '#2a1e22'; g.fillRect(0, 0, W, H); g.fillStyle = '#f6efe2'; rr(g, W * .06, H * .42, W * .88, H * .3, 18); g.fill(); g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(W * .06, H * .66, W * .88, 6);
    for (let i = 0; i < 5; i++) { const x = W * (.18 + i * .16), y = H * .5; g.fillStyle = '#e8dcc0'; g.fillRect(x - 2, y - 26, 4, 22); const f = 1 + Math.sin(S.t * 9 + i) * .15; ell(g, x, y - 30, 3 * f, 6 * f, '#ffcf6a'); const L = g.createRadialGradient(x, y - 30, 2, x, y - 30, 60); L.addColorStop(0, 'rgba(255,200,110,.3)'); L.addColorStop(1, 'rgba(255,200,110,0)'); g.fillStyle = L; g.fillRect(x - 60, y - 90, 120, 120); } },
  screens(g, S) { const { W, H } = S; const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#f2c4a8'); gr.addColorStop(.5, '#e8d6c8'); gr.addColorStop(1, '#5a4a4a'); g.fillStyle = gr; g.fillRect(0, 0, W, H); g.fillStyle = '#2a2224'; g.fillRect(0, H * .82, W, H * .18); },
  deal(g, S) { const { W, H } = S; g.fillStyle = '#3a3036'; g.fillRect(0, 0, W, H); g.fillStyle = '#5a3a2a'; rr(g, W * .04, H * .5, W * .92, H * .46, 20); g.fill(); g.fillStyle = 'rgba(255,255,255,.04)'; for (let i = 0; i < 9; i++) g.fillRect(W * .04, H * .52 + i * 18, W * .92, 1);
    g.save(); g.translate(W * .7, H * .78); g.rotate(.1); g.fillStyle = '#f6f2ea'; g.fillRect(0, 0, 110, 80); g.fillStyle = 'rgba(0,0,0,.25)'; for (let i = 0; i < 8; i++) g.fillRect(10, 10 + i * 8, 90 - (i % 3) * 18, 2); g.restore(); ell(g, W * .2, H * .82, 16, 6, '#f6f2ea'); ell(g, W * .2, H * .81, 11, 4, '#6a4a32'); },
};

// ================================================================ the phases
function choose(G) { return {
  init(S, P) { const n = P.pick || Math.min(4, P.rounds.length); S.ph = { rounds: shuffle(P.rounds).slice(0, n).map(r => ({ ...r, opts: shuffle(r.opts) })), r: 0, t: 0, picked: null, wait: 0, q: [] }; },
  step(S, P, dt) { const ph = S.ph; if (ph.picked != null) { if ((ph.wait -= dt) <= 0) { ph.r++; ph.picked = null; ph.t = 0; } return; } ph.t += dt; if (ph.t > (P.secs || 12)) pick(S, P, -1); },
  done(S) { return S.ph.r >= S.ph.rounds.length; }, score(S) { const q = S.ph.q; return q.length ? q.reduce((a, b) => a + b, 0) / q.length : 0; },
  down(S, P, x, y) { const i = hitCard(S, x, y); if (i >= 0) pick(S, P, i); }, key(S, P, k) { const n = +String(k).replace(/\D/g, ''); if (/^(Digit|Numpad)[1-4]$/.test(k)) pick(S, P, n - 1); },
  draw(g, S, P) { const ph = S.ph, R = ph.rounds[Math.min(ph.r, ph.rounds.length - 1)]; if (!R) return; const W = S.W, port = S.portrait;
    const bw = port ? W - 40 : Math.min(640, W - 120), bx = (W - bw) / 2, by = port ? 54 : 40; g.save(); g.font = `italic ${port ? 17 : 19}px ${S.font.body}`; const lines = wrap(g, R.ask, bw - 36); const bh = 46 + lines.length * (port ? 22 : 24);
    g.fillStyle = 'rgba(255,250,242,.94)'; rr(g, bx, by, bw, bh, 16); g.fill(); g.strokeStyle = 'rgba(201,160,90,.6)'; g.lineWidth = 1.2; g.stroke();
    g.fillStyle = PAL.rose; g.font = `600 ${port ? 13 : 14}px ${S.font.display}`; g.textAlign = 'left'; g.textBaseline = 'top'; g.fillText(R.who || '', bx + 18, by + 12);
    g.fillStyle = PAL.ink; g.font = `italic ${port ? 17 : 19}px ${S.font.body}`; lines.forEach((l, i) => g.fillText(l, bx + 18, by + 34 + i * (port ? 22 : 24)));
    const left = 1 - clamp(ph.t / (P.secs || 12), 0, 1); g.fillStyle = 'rgba(201,160,90,.25)'; g.fillRect(bx + 18, by + bh - 8, bw - 36, 3); g.fillStyle = PAL.gold; g.fillRect(bx + 18, by + bh - 8, (bw - 36) * (ph.picked != null ? 0 : left), 3); g.restore();
    S.cards = layout(S, R.opts.length, by + bh + 22); R.opts.forEach((o, i) => { const c = S.cards[i], sel = ph.picked === i, q = o[1], show = ph.picked != null;
      g.save(); g.translate(c.x, c.y); g.fillStyle = show ? (q >= .9 ? '#fff6dc' : q >= .5 ? '#fbf6ec' : '#f6e6e6') : 'rgba(255,252,246,.96)'; rr(g, 0, 0, c.w, c.h, 14); g.fill(); g.strokeStyle = show && (sel || q >= .9) ? (q >= .9 ? PAL.gold : q >= .5 ? '#b8a07a' : PAL.rose) : 'rgba(150,120,90,.35)'; g.lineWidth = show && (sel || q >= .9) ? 3 : 1; g.stroke();
      if (o[2]) { ell(g, 26, c.h / 2, 14, 14, o[2]); g.strokeStyle = 'rgba(0,0,0,.15)'; g.lineWidth = 1; g.beginPath(); g.arc(26, c.h / 2, 14, 0, P2); g.stroke(); }
      g.fillStyle = PAL.ink2; g.font = `600 12px ${S.font.display}`; g.textAlign = 'right'; g.textBaseline = 'top'; g.fillText(String(i + 1), c.w - 10, 8);
      g.fillStyle = PAL.ink; g.font = `${port ? 15 : 16}px ${S.font.body}`; g.textAlign = 'left'; g.textBaseline = 'middle'; const tl = wrap(g, o[0], c.w - (o[2] ? 60 : 34)); tl.slice(0, 4).forEach((l, k) => g.fillText(l, o[2] ? 48 : 16, c.h / 2 + (k - (Math.min(4, tl.length) - 1) / 2) * 19)); g.restore(); }); } };
  function layout(S, n, y0) { const W = S.W, H = S.H; if (S.portrait) { const h = Math.min(86, (H - y0 - 20) / n - 10); return Array.from({ length: n }, (_, i) => ({ x: 20, y: y0 + i * (h + 10), w: W - 40, h })); }
    const w = Math.min(210, (W - 80 - (n - 1) * 16) / n), x0 = (W - (w * n + 16 * (n - 1))) / 2, h = Math.min(150, H - y0 - 40); return Array.from({ length: n }, (_, i) => ({ x: x0 + i * (w + 16), y: y0, w, h })); }
  function hitCard(S, x, y) { return (S.cards || []).findIndex(c => x >= c.x && x <= c.x + c.w && y >= c.y && y <= c.y + c.h); }
  function pick(S, P, i) { const ph = S.ph, R = ph.rounds[ph.r]; if (!R || ph.picked != null) return; const q = i < 0 ? .25 : R.opts[i]?.[1] ?? .3; ph.q.push(q); ph.picked = i < 0 ? -1 : i; ph.wait = 1.25;
    const w = S.ctx.words || {}; S.call(i < 0 ? w.slow || 'Too slow' : q >= .9 ? (R.yes || w.best || 'Perfect') : q >= .5 ? w.fine || 'That will do' : (R.no || w.poor || 'Hmm'), S.W / 2, S.portrait ? S.H * .93 : S.H * .8, q >= .9 ? 'great' : q >= .5 ? 'good' : 'miss'); G.sound?.ui?.(q >= .5 ? 'chime' : 'note'); } }

function timing(G) { return {
  init(S, P) { S.ph = { i: 0, x: 0, dir: 1, sp: (P.speed || 1) * (.55 + (S.ctx.level || 0) * -.01), z: Math.random() * .6 + .2, w: (P.zone || .12) * (1 + (S.ctx.level || 0) * .04), q: [], flash: 0 }; },
  step(S, P, dt) { const ph = S.ph; ph.x += ph.dir * ph.sp * dt; if (ph.x > 1) { ph.x = 1; ph.dir = -1; } if (ph.x < 0) { ph.x = 0; ph.dir = 1; } ph.flash = Math.max(0, ph.flash - dt); },
  done(S, P) { return S.ph.i >= (P.hits || 6); }, score(S) { const q = S.ph.q; return q.length ? q.reduce((a, b) => a + b, 0) / q.length : 0; },
  down(S, P) { tap(S, P); }, key(S, P, k) { if (k === 'Space' || k === 'Enter' || k === 'KeyE') tap(S, P); },
  draw(g, S, P) { const ph = S.ph, W = S.W, H = S.H, port = S.portrait, x0 = W * .1, x1 = W * .9, y = port ? H * .62 : H * .6, X = v => x0 + (x1 - x0) * v, kind = P.kind || 'line';
    g.save(); g.fillStyle = 'rgba(255,250,242,.9)'; rr(g, x0 - 24, y - 54, x1 - x0 + 48, 108, 20); g.fill(); g.strokeStyle = 'rgba(201,160,90,.4)'; g.stroke();
    // the line itself, by kind: a hem, the beat, the count, the swing, the pour
    if (kind === 'hem') { g.strokeStyle = '#1f6a56'; g.lineWidth = 10; g.beginPath(); g.moveTo(x0, y); for (let i = 0; i <= 40; i++) g.lineTo(X(i / 40), y + Math.sin(i / 40 * Math.PI) * 10); g.stroke(); for (let i = 0; i < ph.i; i++) { const v = ph.q[i] != null ? ph.pins?.[i] ?? 0 : 0; ell(g, X(v), y - 9, 2.4, 2.4, '#c9c6c2'); } }
    else if (kind === 'beat') { for (const [dx, sp] of [[-.28, 1], [.28, 1.04]]) { const cx = W / 2 + W * dx, cy = y - 120; g.fillStyle = '#2a2430'; rr(g, cx - 74, cy - 58, 148, 116, 12); g.fill(); ell(g, cx - 8, cy, 46, 46, '#111'); for (let r = 14; r < 44; r += 6) { g.strokeStyle = 'rgba(255,255,255,.06)'; g.lineWidth = 1; g.beginPath(); g.arc(cx - 8, cy, r, 0, P2); g.stroke(); } ell(g, cx - 8, cy, 12, 12, dx < 0 ? '#e0566a' : '#c9a05a'); const a = S.t * 3.4 * sp; g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 2; g.beginPath(); g.moveTo(cx - 8 + Math.cos(a) * 16, cy + Math.sin(a) * 16); g.lineTo(cx - 8 + Math.cos(a) * 40, cy + Math.sin(a) * 40); g.stroke(); g.strokeStyle = '#c9c6c2'; g.lineWidth = 3; g.beginPath(); g.moveTo(cx + 54, cy - 44); g.lineTo(cx + 40, cy + 6); g.lineTo(cx + 16, cy + 14); g.stroke(); }
      for (let i = 0; i < 16; i++) { const v = i / 15; ell(g, X(v), y, 3 + (i % 4 === 0 ? 2 : 0), 3 + (i % 4 === 0 ? 2 : 0), i % 4 === 0 ? 'rgba(160,80,255,.6)' : 'rgba(80,60,90,.35)'); } }
    else if (kind === 'count') { g.fillStyle = PAL.ink2; g.font = `italic 600 16px ${S.font.display}`; g.textAlign = 'center'; for (let i = 0; i < 8; i++) g.fillText(String(i + 1), X(i / 7), y + 30); g.strokeStyle = 'rgba(160,122,82,.7)'; g.lineWidth = 4; g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.stroke(); }
    else { g.strokeStyle = 'rgba(120,100,80,.5)'; g.lineWidth = 3; g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.stroke(); }
    // the gold mark
    const zx0 = X(ph.z - ph.w / 2), zx1 = X(ph.z + ph.w / 2); g.fillStyle = 'rgba(214,173,102,.35)'; rr(g, zx0, y - 22, zx1 - zx0, 44, 10); g.fill(); g.strokeStyle = PAL.gold; g.lineWidth = 2; g.stroke(); ell(g, X(ph.z), y, 3, 3, PAL.gold);
    // the marker: a needle, a needle on vinyl, a pointed foot, a ball, a stream
    const mx = X(ph.x); if (kind === 'hem') { g.strokeStyle = '#8a8a90'; g.lineWidth = 2; g.beginPath(); g.moveTo(mx, y - 30); g.lineTo(mx, y + 4); g.stroke(); ell(g, mx, y - 32, 4, 4, '#e0566a'); }
    else if (kind === 'swing') { ell(g, mx, y + 1, 7, 7, '#f6efe2'); ell(g, mx - 2, y - 1, 2, 2, 'rgba(255,255,255,.9)'); g.strokeStyle = '#6a4a30'; g.lineWidth = 3; g.beginPath(); g.moveTo(X(ph.z), y - 46); g.lineTo(X(ph.z) - 8, y - 8); g.stroke(); g.fillStyle = '#6a4a30'; g.fillRect(X(ph.z) - 18, y - 12, 20, 7); }
    else { g.fillStyle = kind === 'beat' ? '#a050ff' : PAL.rose; g.beginPath(); g.moveTo(mx, y - 18); g.lineTo(mx + 7, y - 6); g.lineTo(mx - 7, y - 6); g.closePath(); g.fill(); g.strokeStyle = g.fillStyle; g.lineWidth = 2; g.beginPath(); g.moveTo(mx, y - 6); g.lineTo(mx, y + 16); g.stroke(); }
    if (ph.flash > 0) { g.globalAlpha = ph.flash * 1.4; ell(g, mx, y, 30 * (1 - ph.flash) + 10, 30 * (1 - ph.flash) + 10, 'rgba(255,240,200,.5)'); g.globalAlpha = 1; }
    g.fillStyle = PAL.ink2; g.font = `italic 15px ${S.font.body}`; g.textAlign = 'center'; g.fillText(`${ph.i} / ${P.hits || 6}`, W / 2, y + 44); g.restore(); } };
  function tap(S, P) { const ph = S.ph; if (ph.i >= (P.hits || 6)) return; const d = Math.abs(ph.x - ph.z), half = ph.w / 2, q = d <= half ? 1 - d / half * .45 : clamp(.3 - (d - half) * 2, 0, .3); ph.q.push(q); (ph.pins ||= []).push(ph.x); ph.i++; ph.flash = .5;
    const w = S.ctx.words || {}; S.call(q >= .85 ? (P.great || w.great || 'Lovely') : q >= .55 ? (P.good || w.good || 'Good') : (P.miss || w.miss || 'Not quite'), S.W / 2, S.H * .4, q >= .85 ? 'great' : q >= .55 ? 'good' : 'miss'); G.sound?.ui?.(q >= .55 ? 'chime' : 'note');
    ph.z = clamp(Math.random() * .7 + .15, .12, .88); ph.sp *= 1.05; } }

function spot(G) { return {
  init(S, P) { const n = P.count || 7; S.ph = { ppl: Array.from({ length: n }, (_, i) => ({ x: .1 + (i + .5) / n * .8 + (Math.random() - .5) * .05, y: .3 + Math.random() * .45, ph: Math.random() * 6, need: 0 })), t: 0, next: 1.6, hits: 0, events: 0, wrong: 0, left: P.secs || 30, done: false }; },
  step(S, P, dt) { const ph = S.ph; ph.t += dt; ph.left -= dt; for (const p of ph.ppl) { p.ph += dt; if (p.need > 0) { p.need -= dt; if (p.need <= 0) { ph.events++; S.call((S.ctx.words || {}).late || 'Too late', S.W * p.x, S.H * p.y - 40, 'miss'); } } }
    if ((ph.next -= dt) <= 0 && ph.left > 2) { const free = ph.ppl.filter(p => p.need <= 0); const p = free[Math.floor(Math.random() * free.length)]; if (p) p.need = P.window || 2.6; ph.next = 1.4 + Math.random() * 2.2; } if (ph.left <= 0) ph.done = true; },
  done(S) { return S.ph.done; }, score(S) { const ph = S.ph; return ph.events + ph.hits ? clamp(ph.hits / Math.max(1, ph.events + ph.hits) - ph.wrong * .06, 0, 1) : .5; },
  down(S, P, x, y) { const ph = S.ph; let best = null, bd = 50; for (const p of ph.ppl) { const d = Math.hypot(p.x * S.W - x, p.y * S.H - y); if (d < bd) { bd = d; best = p; } } if (!best) return; const w = S.ctx.words || {};
    if (best.need > 0) { best.need = 0; ph.hits++; S.call(P.great || w.got || 'Got them', best.x * S.W, best.y * S.H - 40, 'great'); G.sound?.ui?.('chime'); } else { ph.wrong++; S.call(P.fine || w.fine2 || 'They\'re fine', best.x * S.W, best.y * S.H - 40, 'miss'); } },
  key(S, P, k) { if (k !== 'Space') return; const p = S.ph.ppl.find(q => q.need > 0); if (p) this.down(S, P, p.x * S.W, p.y * S.H); },
  draw(g, S, P) { const ph = S.ph, kind = P.kind || 'swim';
    for (const p of ph.ppl) { const x = p.x * S.W, y = p.y * S.H + Math.sin(p.ph * 1.6) * 3, need = p.need > 0, look = p.look || (p.look = ['#f0d2b8', '#d8a880', '#8a5a3a', '#f6dcc4'][Math.floor(p.x * 37) % 4]);
      if (need) { const k = (Math.sin(ph.t * 10) + 1) / 2; g.strokeStyle = `rgba(224,86,106,${.4 + k * .5})`; g.lineWidth = 3; g.beginPath(); g.arc(x, y - 6, 24 + k * 6, 0, P2); g.stroke(); }
      if (kind === 'swim') { ell(g, x, y + 4, 16, 5, 'rgba(255,255,255,.35)'); ell(g, x, y - 8, 7, 7, look); ell(g, x, y - 12, 7, 4, ['#3a2418', '#e8c98a', '#6a4a30'][Math.floor(p.x * 13) % 3]); if (need) { g.strokeStyle = look; g.lineWidth = 3; const a = Math.sin(ph.t * 14) * .5; g.beginPath(); g.moveTo(x - 6, y - 2); g.lineTo(x - 14 + a * 4, y - 22); g.moveTo(x + 6, y - 2); g.lineTo(x + 14 - a * 4, y - 22); g.stroke(); } }
      else { ell(g, x, y + 22, 14, 4, 'rgba(0,0,0,.15)'); g.fillStyle = ['#2f4a6a', '#e48aa0', '#3f6a4a', '#c9a05a'][Math.floor(p.x * 17) % 4]; rr(g, x - 9, y - 4, 18, 26, 6); g.fill(); ell(g, x, y - 10, 7, 7, look); if (need) { g.strokeStyle = look; g.lineWidth = 3; g.beginPath(); g.moveTo(x + 7, y); g.lineTo(x + 12, y - 24); g.stroke(); } } }
    label(g, S, `${Math.ceil(Math.max(0, ph.left))}`, S.W - 40, 30, { size: 18, halo: 4 }); } }; }

function ticker(G) { return {
  init(S, P) { const n = 220, pts = [100]; let v = 0; for (let i = 1; i < n; i++) { if (i % 30 === 0) v = (Math.random() - .5) * 1.8; pts.push(Math.max(40, pts[i - 1] + v + (Math.random() - .5) * 2.2)); } S.ph = { pts, t: 0, i: 0, hold: null, gain: 0, trades: 0, secs: P.secs || 32 }; },
  step(S, P, dt) { const ph = S.ph; ph.t += dt; ph.i = Math.min(ph.pts.length - 1, Math.floor(ph.t / ph.secs * ph.pts.length)); },
  done(S) { const ph = S.ph; if (ph.i >= ph.pts.length - 1) { if (ph.hold != null) { ph.gain += ph.pts[ph.i] - ph.hold; ph.hold = null; } return true; } return false; },
  score(S) { const ph = S.ph; let ideal = 0; for (let i = 1; i < ph.pts.length; i++) ideal += Math.max(0, ph.pts[i] - ph.pts[i - 1]); return clamp(.35 + ph.gain / Math.max(8, ideal * .35) * .65, 0, 1); },
  down(S, P, x) { trade(S, x < S.W / 2 ? 'buy' : 'sell'); }, key(S, P, k) { if (k === 'KeyB' || k === 'ArrowUp') trade(S, 'buy'); if (k === 'KeyS' || k === 'ArrowDown') trade(S, 'sell'); },
  draw(g, S) { const ph = S.ph, W = S.W, H = S.H, x0 = W * .08, x1 = W * .92, y0 = H * .14, y1 = H * .66, lo = Math.min(...ph.pts) - 4, hi = Math.max(...ph.pts) + 4, X = i => x0 + (x1 - x0) * i / (ph.pts.length - 1), Y = v => y1 - (v - lo) / (hi - lo) * (y1 - y0);
    g.fillStyle = 'rgba(20,24,30,.9)'; rr(g, x0 - 16, y0 - 16, x1 - x0 + 32, y1 - y0 + 32, 12); g.fill(); g.strokeStyle = 'rgba(120,200,160,.12)'; for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo(x0, y0 + k * (y1 - y0) / 5); g.lineTo(x1, y0 + k * (y1 - y0) / 5); g.stroke(); }
    g.strokeStyle = '#7ad6a0'; g.lineWidth = 2; g.beginPath(); for (let i = 0; i <= ph.i; i++) { const x = X(i), y = Y(ph.pts[i]); if (i) g.lineTo(x, y); else g.moveTo(x, y); } g.stroke();
    if (ph.hold != null) { g.strokeStyle = 'rgba(214,173,102,.8)'; g.setLineDash([5, 5]); g.beginPath(); g.moveTo(x0, Y(ph.hold)); g.lineTo(x1, Y(ph.hold)); g.stroke(); g.setLineDash([]); }
    ell(g, X(ph.i), Y(ph.pts[ph.i]), 5, 5, '#d6f6e0');
    for (const [t, x, on] of [['Buy', W * .3, ph.hold == null], ['Sell', W * .7, ph.hold != null]]) { g.fillStyle = on ? (t === 'Buy' ? '#3f6a4a' : '#7a2f3a') : 'rgba(80,70,70,.4)'; rr(g, x - 70, H * .74, 140, 52, 26); g.fill(); g.fillStyle = '#fff8ee'; g.font = `600 20px ${S.font.display}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x, H * .74 + 26); }
    label(g, S, `${ph.gain >= 0 ? '+' : ''}${ph.gain.toFixed(1)}`, W / 2, H * .93, { size: 18, c: ph.gain >= 0 ? '#3f6a4a' : '#7a2f3a', halo: 4 }); } };
  function trade(S, k) { const ph = S.ph, v = ph.pts[ph.i]; if (k === 'buy' && ph.hold == null) { ph.hold = v; S.call((S.ctx.words || {}).buy || 'Bought', S.W * .3, S.H * .7, 'good'); }
    else if (k === 'sell' && ph.hold != null) { const d = v - ph.hold; ph.gain += d; ph.hold = null; ph.trades++; S.call(d >= 0 ? `+${d.toFixed(1)}` : d.toFixed(1), S.W * .7, S.H * .7, d >= 0 ? 'great' : 'miss'); G.sound?.ui?.(d >= 0 ? 'chime' : 'note'); } } }

// ================================================================ the job: its phases one after another, on its backdrop
export function shiftGame(G, job) { const K = { choose: choose(G), timing: timing(G), spot: spot(G), ticker: ticker(G) };
  return { id: 'shift', W: 960, H: 560, portrait: [420, 700], title: job.n, where: job.where || '', help: job.phases[0]?.help || '',
    init(S) { S.pi = 0; S.scores = []; S.between = 0; S.look = lookOf(G.me()); K[job.phases[0].type].init(S, job.phases[0]); S.call(job.phases[0].n || '', S.W / 2, S.H * .9, 'good'); },
    step(S, dt) { if (S.between > 0) { S.between -= dt; if (S.between <= 0) { const P = job.phases[S.pi]; K[P.type].init(S, P); S.say(P.help || ''); S.call(P.n || '', S.W / 2, S.H * .9, 'good'); } return; }
      const P = job.phases[S.pi]; if (!P) return; K[P.type].step(S, P, dt); if (K[P.type].done(S, P)) { S.scores.push([K[P.type].score(S, P), P.w ?? 1]); S.pi++; if (S.pi < job.phases.length) S.between = .9; } },
    over(S) { return S.pi >= job.phases.length; },
    score(S) { const tw = S.scores.reduce((a, [, w]) => a + w, 0) || 1; return S.scores.reduce((a, [s, w]) => a + s * w, 0) / tw; },
    down(S, x, y) { const P = job.phases[S.pi]; if (P && S.between <= 0) K[P.type].down?.(S, P, x, y); },
    key(S, k, d) { if (!d) return; const P = job.phases[S.pi]; if (P && S.between <= 0) K[P.type].key?.(S, P, k); },
    draw(g, S) { (LOOKS[job.look] || LOOKS.studio)(g, S); const P = job.phases[S.pi]; if (P && S.between <= 0 && S.ph) K[P.type].draw(g, S, P);
      label(g, S, job.phases.map((p, i) => (i < S.pi ? '●' : i === S.pi ? '◉' : '○')).join(' '), 40, 24, { size: 13, c: PAL.ink2, italic: false }); sunWash(g, S.W, S.H, .08); vignette(g, S.W, S.H, .18); } }; }
