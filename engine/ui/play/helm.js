// At the helm (GAMES): a little brass-and-paper card in the corner while you sail. A compass with the wind's arrow and
// your bow, two telltales that stream when the sail is trimmed right and flutter when it isn't, the sheet (Q in, Z out, or
// the slider), and what the crew calls: a header, a lift, a clean tack, the mark. "Let the crew trim" is the quick way.
// Drawn only while sailing, a few times a second.
import { el, esc } from '../../core/util.js';

const CSS = `
.helm{position:absolute;left:max(10px,env(safe-area-inset-left,0px));bottom:calc(66px + env(safe-area-inset-bottom,0px));z-index:6;width:228px;background:rgba(252,246,236,.9);border:1px solid rgba(201,160,90,.55);border-radius:18px;padding:8px 10px 9px;box-shadow:var(--soft);font:13px var(--f-body);color:var(--ink);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);animation:gmIn .4s ease}
.helm header{display:flex;align-items:center;justify-content:space-between;gap:6px}.helm header b{font:italic 600 14px var(--f-display)}.helm header button{all:unset;cursor:pointer;font:600 11px var(--f-display);color:var(--ink2);padding:2px 6px;border-radius:8px}.helm header button:hover{color:var(--ink);background:rgba(201,160,90,.15)}
.helm .row{display:flex;align-items:center;gap:8px}.helm canvas{width:92px;height:92px;flex:0 0 auto}
.helm .sheet{display:flex;flex-direction:column;gap:3px;flex:1;min-width:0}.helm .sheet small{font:italic 12px var(--f-body);color:var(--ink2)}
.helm input[type=range]{width:100%;accent-color:#c9a05a;margin:2px 0}.helm .keys{display:flex;gap:4px}.helm .keys button{all:unset;white-space:nowrap;cursor:pointer;font:600 11px var(--f-display);border:1px solid var(--line);border-radius:8px;padding:2px 7px;background:#fffdf8}
.helm .call{font:italic 13.5px/1.25 var(--f-body);color:#8a5a3a;min-height:17px;margin-top:4px}
.helm .auto{all:unset;cursor:pointer;font:600 11.5px var(--f-display);color:var(--ink2);border-bottom:1px dotted var(--ink2);margin-top:3px;align-self:flex-start}
.helm.fold .row,.helm.fold .call,.helm.fold .auto{display:none}
@media (max-width:600px){.helm{width:176px;bottom:calc(62px + env(safe-area-inset-bottom,0px))}.helm canvas{width:74px;height:74px}}
`;
export function makeHelm(G, root) {
  if (!document.getElementById('helm-css')) { const st = document.createElement('style'); st.id = 'helm-css'; st.textContent = CSS; document.head.appendChild(st); }
  const D = () => G.world.games?.helm || {};
  let box = null, last = 0, fold = false;
  function show(on) { if (!on) { box?.remove(); box = null; return; } if (box) return;
    box = el('div', 'helm', `<header><b>The helm</b><button type="button" data-f>${fold ? 'Show' : 'Hide'}</button></header><div class="row"><canvas width="184" height="184"></canvas><div class="sheet"><small>The sheet</small><input type="range" min="0" max="100" value="50" aria-label="The sheet: in to out"><div class="keys"><button type="button" data-q>Q in</button><button type="button" data-z>Z out</button></div></div></div><div class="call"></div><button class="auto" type="button" data-a></button>`);
    if (fold) box.classList.add('fold'); root.appendChild(box);
    box.querySelector('[data-f]').addEventListener('click', e => { fold = !fold; box.classList.toggle('fold', fold); e.target.textContent = fold ? 'Show' : 'Hide'; });
    box.querySelector('input').addEventListener('input', e => G.games.helm.trim(e.target.value / 100));
    box.querySelector('[data-q]').addEventListener('click', () => G.games.helm.nudge(-.08)); box.querySelector('[data-z]').addEventListener('click', () => G.games.helm.nudge(.08));
    box.querySelector('[data-a]').addEventListener('click', () => { const H = G.games.helm.state(); G.games.helm.auto(!H?.auto); });
    for (const b of box.querySelectorAll('button,input')) { b.addEventListener('pointerdown', e => e.stopPropagation()); b.addEventListener('keydown', e => { if (e.code !== 'Tab') e.preventDefault(); }); } }
  function update(H, B) { if (!box) show(true); const now = performance.now(); if (now - last < 120) return; last = now;
    const inp = box.querySelector('input'); if (document.activeElement !== inp) inp.value = Math.round(H.trim * 100);
    box.querySelector('[data-a]').textContent = H.auto ? (D().mine || 'Trim it yourself') : (D().auto || 'Let the crew trim');
    const c = box.querySelector('.call'); if (c.textContent !== H.call) c.textContent = H.call || '';
    if (fold) return; const g = box.querySelector('canvas').getContext('2d'), s = 184, r = s / 2 - 10, cx = s / 2, cy = s / 2, t = now / 1000; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, s, s);
    // the rose: paper, a gold ring, the points
    const bg = g.createRadialGradient(cx, cy, 10, cx, cy, r); bg.addColorStop(0, '#fffdf6'); bg.addColorStop(1, '#efe4d0'); g.fillStyle = bg; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill(); g.strokeStyle = '#c9a05a'; g.lineWidth = 3; g.stroke();
    g.fillStyle = '#8a7270'; g.font = `600 15px ${G.world.fonts?.display || 'serif'}`; g.textAlign = 'center'; g.textBaseline = 'middle'; [['N', 0, -1], ['E', 1, 0], ['S', 0, 1], ['W', -1, 0]].forEach(([l, x, y]) => g.fillText(l, cx + x * (r - 14), cy + y * (r - 14)));
    // no-go zone (head to wind), softly shaded
    const wf = H.wind; g.fillStyle = 'rgba(196,110,128,.16)'; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, r - 4, wf - .62, wf + .62); g.closePath(); g.fill();
    // the wind's arrow, coming from wf
    g.save(); g.translate(cx, cy); g.rotate(wf); g.strokeStyle = '#3d8fae'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(r - 6, 0); g.lineTo(18, 0); g.stroke(); g.fillStyle = '#3d8fae'; g.beginPath(); g.moveTo(14, 0); g.lineTo(26, -8); g.lineTo(26, 8); g.closePath(); g.fill(); g.restore();
    // your bow, and the sail at its trim
    g.save(); g.translate(cx, cy); g.rotate(B.h); g.fillStyle = '#f6f0e4'; g.strokeStyle = '#4a3434'; g.lineWidth = 2; g.beginPath(); g.moveTo(30, 0); g.quadraticCurveTo(6, 13, -24, 9); g.lineTo(-24, -9); g.quadraticCurveTo(6, -13, 30, 0); g.fill(); g.stroke();
    const side = Math.sign(Math.sin(B.h - wf)) || 1, boom = (.12 + H.trim * 1.25) * -side; g.rotate(Math.PI + boom); g.strokeStyle = '#c9a05a'; g.lineWidth = 3.4; g.beginPath(); g.moveTo(-4, 0); g.lineTo(30, 0); g.stroke();
    // telltales: streaming (good), lifting or fluttering (off)
    const err = H.err ?? .3, ok = err < .18; for (const k of [-1, 1]) { g.strokeStyle = k > 0 ? '#c0283a' : '#2e7a3a'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(14, k * 3); for (let j = 1; j <= 5; j++) g.lineTo(14 + j * 3.4, k * 3 + (ok ? Math.sin(t * 14 + j) * .5 : Math.sin(t * 9 + j * 1.6 + k) * (3 + err * 10))); g.stroke(); }
    g.restore();
    // speed in the trim: a little arc of gold
    g.strokeStyle = (H.k || 1) >= .99 ? '#c9a05a' : 'rgba(138,114,112,.5)'; g.lineWidth = 5; g.beginPath(); g.arc(cx, cy, r + 4, Math.PI * .8, Math.PI * .8 + Math.PI * 1.4 * Math.max(0, Math.min(1, ((H.k || .9) - .74) / .32))); g.stroke(); }
  return { show, update };
}
