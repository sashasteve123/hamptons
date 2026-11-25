// FRIENDS on paper: the card for each thing friends do, with a little painted picture (a long lunch under an umbrella, the
// vanity's bulbs, a night in by the television's glow with two faces in masks, the sea at dawn), the best-friends card with
// both your faces, and a closet to borrow from or lend out of (each outfit drawn on the figure). Plain DOM in the game's paper
// style; pictures drawn once on small canvases. World-agnostic.
import { esc, el, cap } from '../core/util.js';
import { drawMask } from '../render/nights.js';

const CSS = `
.fr-card{display:flex;flex-direction:column;gap:10px}
.fr-card canvas.pic{width:100%;max-width:560px;margin:0 auto;aspect-ratio:2/1;border-radius:16px;display:block;box-shadow:0 6px 20px rgba(70,38,28,.14)}
.fr-card p{font:italic 19px/1.4 var(--f-body);margin:2px 4px 4px;color:var(--ink)}
.fr-card .acts{display:flex;flex-wrap:wrap;gap:8px}.fr-card .acts .btn.primary{background:#6a7a4a;border-color:#6a7a4a}
.fr-best{text-align:center}.fr-best .pair{display:flex;justify-content:center;align-items:center;gap:14px;margin:4px 0 8px}
.fr-best .pair canvas{width:118px;height:142px;border-radius:60px 60px 18px 18px;border:1px solid var(--line);background:linear-gradient(180deg,#f8efe4,#e8d3be);box-shadow:0 6px 20px rgba(70,38,28,.14)}
.fr-best .pair i{font-style:normal;color:#c9a05a;font-size:26px}
.fr-best h3{font:italic 600 34px/1.1 var(--f-display);color:#8a6a2a;margin:4px 0}.fr-best p{font:italic 19px/1.35 var(--f-body);margin:4px auto 12px;max-width:520px}
.fr-closet{display:grid;grid-template-columns:repeat(auto-fill,minmax(128px,1fr));gap:10px;margin-top:8px}
.fr-closet button{display:flex;flex-direction:column;align-items:center;gap:4px;padding:8px 6px 10px;border:1px solid var(--line2);border-radius:14px;background:var(--card);cursor:pointer;font:inherit;color:var(--ink)}
.fr-closet button:hover,.fr-closet button:focus-visible{border-color:var(--gold);outline:none}
.fr-closet canvas{width:72px;height:120px}.fr-closet small{font:14px/1.2 var(--f-body);text-align:center}
@media (max-width:600px){.fr-best .pair canvas{width:96px;height:116px}.fr-closet{grid-template-columns:repeat(auto-fill,minmax(104px,1fr))}}
`;

export function makeFriendsUI(G) {
  if (!document.getElementById('fr-css')) { const st = document.createElement('style'); st.id = 'fr-css'; st.textContent = CSS; document.head.appendChild(st); }
  const ui = G.ui, P2 = 6.283;
  const ell = (g, x, y, rx, ry, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, P2); g.fill(); };
  const grad = (g, y0, y1, stops) => { const gr = g.createLinearGradient(0, y0, 0, y1); stops.forEach(([o, c]) => gr.addColorStop(o, c)); return gr; };
  // ---- the pictures ----
  const PAINT = {
    lunch(g, W, H) { g.fillStyle = grad(g, 0, H, [[0, '#bfe0ee'], [.45, '#e8f2f0'], [.46, '#5aa6c4'], [.62, '#86c0d4'], [.63, '#efe4cc'], [1, '#e6d6b8']]); g.fillRect(0, 0, W, H);
      g.fillStyle = 'rgba(255,255,255,.5)'; for (let i = 0; i < 9; i++) g.fillRect(40 + i * 55, H * .52 + (i % 3) * 6, 26, 1.5);
      for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#f6f0e4' : '#2f7fb6'; g.beginPath(); g.moveTo(W / 2, 18); g.lineTo(W / 2 - 200 + i * 50, 86); g.lineTo(W / 2 - 150 + i * 50, 86); g.closePath(); g.fill(); }
      g.fillStyle = '#c9b48a'; g.fillRect(W / 2 - 3, 20, 6, H); ell(g, W / 2, H * .9, 210, 34, '#fbf8f0'); ell(g, W / 2, H * .9, 196, 28, '#f6f0e4');
      for (const [x, s] of [[W / 2 - 90, 1], [W / 2 + 90, -1]]) { ell(g, x, H * .9, 40, 13, '#ffffff'); ell(g, x, H * .9, 28, 8, '#e8e2d6'); ell(g, x - 8, H * .9 - 1, 9, 4, '#f08a6a'); ell(g, x + 8, H * .9, 7, 3, '#8ab860'); g.strokeStyle = 'rgba(220,230,235,.95)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x + s * 50, H * .9 - 30); g.lineTo(x + s * 50, H * .9 - 8); g.stroke(); ell(g, x + s * 50, H * .9 - 36, 9, 9, 'rgba(240,226,170,.8)'); }
      g.fillStyle = '#2f5a3a'; g.fillRect(W / 2 - 6, H * .9 - 44, 12, 34); g.fillRect(W / 2 - 3, H * .9 - 56, 6, 12); g.fillStyle = '#f4ece0'; g.fillRect(W / 2 - 6, H * .9 - 32, 12, 10); },
    ready(g, W, H) { g.fillStyle = grad(g, 0, H, [[0, '#f6e6e0'], [1, '#e8cfc6']]); g.fillRect(0, 0, W, H);
      g.fillStyle = '#e0c4b8'; g.fillRect(0, H * .72, W, H); g.fillStyle = '#d8b4a4'; g.fillRect(0, H * .72, W, 4);
      g.fillStyle = '#f4ece6'; g.fillRect(W / 2 - 120, 22, 240, H * .6); g.fillStyle = grad(g, 30, H * .6, [[0, '#cfe0e6'], [1, '#eef4f4']]); g.fillRect(W / 2 - 108, 32, 216, H * .6 - 20);
      for (let i = 0; i < 6; i++) { for (const x of [W / 2 - 114, W / 2 + 114]) { const y = 34 + i * (H * .6 - 24) / 5; const gr = g.createRadialGradient(x, y, 0, x, y, 14); gr.addColorStop(0, 'rgba(255,240,200,.95)'); gr.addColorStop(1, 'rgba(255,240,200,0)'); g.fillStyle = gr; g.fillRect(x - 14, y - 14, 28, 28); ell(g, x, y, 5, 5, '#fffbe8'); } }
      ell(g, W / 2 - 30, H * .4, 26, 30, 'rgba(255,255,255,.25)');
      const bottles = [['#e8a0b0', 14, 30], ['#c9a05a', 10, 22], ['#f4ece0', 12, 26], ['#c84a5a', 6, 18], ['#b04a66', 6, 18], ['#d8b8e0', 12, 24]]; bottles.forEach(([c, w, h], i) => { const x = W / 2 - 150 + i * 56, y = H * .74; g.fillStyle = c; g.fillRect(x, y - h, w, h); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x + 2, y - h + 3, 2, h - 6); g.fillStyle = '#c9a05a'; g.fillRect(x + w / 2 - 2, y - h - 6, 4, 6); }); },
    nightIn(g, W, H, L) { g.fillStyle = grad(g, 0, H, [[0, '#1e1a2c'], [1, '#2a2236']]); g.fillRect(0, 0, W, H);
      const tv = g.createRadialGradient(W / 2, H * .2, 10, W / 2, H * .2, W * .7); tv.addColorStop(0, 'rgba(170,200,255,.5)'); tv.addColorStop(1, 'rgba(170,200,255,0)'); g.fillStyle = tv; g.fillRect(0, 0, W, H);
      g.fillStyle = '#8a4a5a'; g.beginPath(); g.moveTo(40, H); g.lineTo(60, H * .58); g.quadraticCurveTo(W / 2, H * .5, W - 60, H * .58); g.lineTo(W - 40, H); g.fill(); g.fillStyle = '#9a5a6a'; g.fillRect(60, H * .66, W - 120, H * .34);
      g.fillStyle = '#c8b8a0'; g.beginPath(); g.moveTo(70, H); g.quadraticCurveTo(W / 2, H * .72, W - 70, H); g.fill(); // the blanket
      for (const [x, c, hair] of [[W / 2 - 70, '#b8d8b0', '#d6b075'], [W / 2 + 70, '#f0c8c8', '#5a3a2a']]) { ell(g, x, H * .62, 44, 36, hair); ell(g, x, H * .66, 30, 36, '#f0d4c0'); drawMask(g, x, H * .66, 60, c); ell(g, x, H * .66 + 18, 8, 3, '#c87a7a'); }
      ell(g, W / 2, H * .9, 34, 14, '#e8dcc8'); for (let i = 0; i < 14; i++) ell(g, W / 2 - 24 + (i * 37 % 48), H * .86 + (i * 13 % 8), 4, 3, '#fbf4e0'); },
    dawn(g, W, H) { g.fillStyle = grad(g, 0, H, [[0, '#f8c8b8'], [.35, '#fbe4c8'], [.5, '#f4b8a8'], [.51, '#e8a8a0'], [1, '#6a90b0']]); g.fillRect(0, 0, W, H);
      const sun = g.createRadialGradient(W * .62, H * .5, 4, W * .62, H * .5, 90); sun.addColorStop(0, 'rgba(255,240,200,1)'); sun.addColorStop(.3, 'rgba(255,220,170,.6)'); sun.addColorStop(1, 'rgba(255,220,170,0)'); g.fillStyle = sun; g.fillRect(0, 0, W, H); ell(g, W * .62, H * .5, 22, 18, '#fff4dc');
      g.fillStyle = 'rgba(255,240,220,.6)'; for (let i = 0; i < 14; i++) g.fillRect(W * .62 - 40 + (i % 5) * 18, H * .56 + i * 6, 24 - (i % 3) * 6, 2);
      for (const [x, hair] of [[W * .36, '#d6b075'], [W * .46, '#5a3a2a']]) { ell(g, x, H * .76, 16, 6, 'rgba(255,255,255,.35)'); ell(g, x, H * .72, 11, 12, hair); ell(g, x, H * .735, 8, 8, '#f0d4c0'); } },
    borrow(g, W, H) { g.fillStyle = grad(g, 0, H, [[0, '#f4ece0'], [1, '#e8dcc8']]); g.fillRect(0, 0, W, H); g.fillStyle = '#c9a05a'; g.fillRect(30, 40, W - 60, 5);
      ['#f2ece2', '#1d1a1c', '#c84a5a', '#9ac0d8', '#e8c890', '#f4c8d0', '#2f4a6a'].forEach((c, i) => { const x = 60 + i * (W - 120) / 6; g.strokeStyle = '#8a7a6a'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, 44); g.lineTo(x, 54); g.stroke(); g.fillStyle = c; g.beginPath(); g.moveTo(x - 12, 56); g.lineTo(x + 12, 56); g.lineTo(x + 26, H - 30); g.lineTo(x - 26, H - 30); g.closePath(); g.fill(); g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(x - 6, 60, 4, H - 96); }); },
  };
  function picture(kind, L) { const cv = document.createElement('canvas'); cv.className = 'pic'; cv.width = 640; cv.height = 320; const g = cv.getContext('2d'); try { (PAINT[kind] || PAINT.lunch)(g, cv.width, cv.height, L); } catch (e) { /* a blank card */ } return cv; }
  const pics = new Map(); // the same picture across the cards of one activity
  function card(kind, L, text, choices) {
    const body = el('div', 'fr-card'); let pic = L && pics.get(L); if (!pic) { pic = picture(kind, L); if (L) { pics.clear(); pics.set(L, pic); } } body.appendChild(pic);
    body.appendChild(el('p', '', esc(text))); const acts = el('div', 'acts'); body.appendChild(acts);
    choices.forEach((c, i) => { const b = el('button', 'btn' + (i === 0 ? ' primary' : ''), esc(c.t)); b.type = 'button'; b.addEventListener('click', () => { ui.close(); c.f(); }); acts.appendChild(b); });
    const pel = ui.panel(L?.A?.title ? (kind === 'nightIn' && (L.npc.def.look?.sex || L.npc.sex) === 'f' && (G.me().def.look?.sex || G.me().sex) === 'f' ? L.A.girlsTitle || L.A.title : L.A.title) : cap(kind), L?.npc ? `With ${L.npc.short}` : '', body, true);
    pel?.querySelector?.('.x')?.remove(); if (L) { L.card = body; L.gapAt = 0; } acts.querySelector('button')?.focus({ preventScroll: true });
  }
  function best(npc, line, inner) { const m = G.me(), body = el('div', 'fr-best'), pair = el('div', 'pair'); const a = document.createElement('canvas'), b = document.createElement('canvas'); a.width = b.width = 236; a.height = b.height = 284;
    pair.append(a, el('i', '', '✦'), b); body.appendChild(pair); for (const [cv, p] of [[a, m], [b, npc]]) { try { const pc = G.portrait(p, 'smile', 2.5); if (pc) cv.getContext('2d').drawImage(pc, 0, 0, cv.width, cv.height); } catch (e) { /* the initial stays */ } }
    body.appendChild(el('h3', '', esc(G.friends?.data?.bestFriend?.title || 'Best friends'))); body.appendChild(el('p', '', esc(`“${line}”`))); if (inner) body.appendChild(el('p', '', esc(inner)));
    const go = el('button', 'btn primary', 'Best friends'); go.type = 'button'; go.addEventListener('click', () => ui.close()); body.appendChild(go); ui.panel('Best friends', `${m.short} and ${npc.short}`, body, true); }
  function closet(title, text, owner, list, onPick, back) { const body = el('div', ''); body.appendChild(el('p', 'sub', esc(text))); const grid = el('div', 'fr-closet'); body.appendChild(grid);
    for (const o of list) { const b = el('button', ''); b.type = 'button'; const cv = document.createElement('canvas'); cv.width = 144; cv.height = 240; b.appendChild(cv); b.appendChild(el('small', '', esc(cap((o.name || '').replace(/^(her|his) /, ''))))); grid.appendChild(b);
      requestAnimationFrame(() => { try { const fc = G.figure?.(owner, o, 3); if (fc) { const g = cv.getContext('2d'), k = Math.min(cv.width / fc.width, cv.height / fc.height); g.drawImage(fc, (cv.width - fc.width * k) / 2, cv.height - fc.height * k, fc.width * k, fc.height * k); } } catch (e) { /* no picture */ } });
      b.addEventListener('click', () => { ui.close(); onPick(o); }); }
    const nb = el('button', 'btn', 'Not now'); nb.type = 'button'; nb.style.marginTop = '12px'; nb.addEventListener('click', () => { ui.close(); back?.(); }); body.appendChild(nb); ui.panel(title, '', body, true); }
  return { card, best, closet, picture };
}
