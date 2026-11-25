// Setting the table, and the seating plan (GAMES): for a seated party at home (a dinner, a lunch, a harvest supper), the
// cloth, the china, the candles, the flowers and the music, chosen on a painted table seen from above; then the guests who
// said yes, as name cards, dragged (or tapped) onto its chairs. Between neighbours the plan shows only what you could
// know (G.relations.link: friends, rivals, a crush, a couple, exes, family); the rest is a guess, as it would be. The
// evening plays it out (engine/sim/games.js). Real money for candles and flowers; the cheats make them free.
import { el, esc, fill } from '../../core/util.js';
import { PAL, ell, label, shade } from './frame.js';

const CSS = `
.tbl .tset{display:grid;grid-template-columns:auto 1fr;gap:4px 10px;align-items:center;margin:2px 0 8px}.tbl .tset b{font:600 13px var(--f-display);color:var(--ink2);white-space:nowrap}
.tbl .tset .chips{display:flex;flex-wrap:wrap;gap:4px;min-width:0}.tbl .tset .chip small{font:italic 11.5px var(--f-body);opacity:.75;margin-left:4px}
.tbl .mid{display:grid;grid-template-columns:minmax(0,1fr) 210px;gap:12px;align-items:start}.tbl .side .names{margin-top:0}.tbl .tset .chip{padding:3px 10px;font-size:12.5px;min-height:0}
@media (max-width:760px){.tbl .mid{grid-template-columns:1fr}.tbl .side{order:-1}}
.tbl .names{display:flex;flex-wrap:wrap;gap:5px;margin-top:8px}.tbl .nm{all:unset;box-sizing:border-box;display:flex;align-items:center;gap:6px;padding:3px 10px 3px 3px;border:1px solid var(--line);border-radius:999px;background:#fff;cursor:grab;font:600 13px var(--f-display);touch-action:none;user-select:none}
.tbl .nm canvas{width:26px;height:26px;border-radius:50%;border:1px solid var(--line)}.tbl .nm.on{background:var(--ink);color:var(--paper)}.tbl .nm.sat{opacity:.45}.tbl .nm:focus-visible{outline:2px solid var(--gold)}
.tbl .known{font:italic 14px/1.35 var(--f-body);color:var(--ink2);margin-top:6px;min-height:18px}.tbl .known span{display:inline-block;margin-right:12px}
.tbl-ghost{position:fixed;z-index:99;pointer-events:none;transform:translate(-50%,-60%);font:600 13px var(--f-display);background:var(--ink);color:var(--paper);border-radius:999px;padding:4px 12px;box-shadow:var(--shadow)}
@media (max-width:760px){.tbl .tset .chips{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;padding-bottom:2px}.tbl .tset .chips::-webkit-scrollbar{display:none}.tbl .tset .chip{white-space:nowrap}.tbl .tset b{font-size:12px}.tbl header small{font-size:13px}.tbl .nm{font-size:12px}.tbl .nm canvas{width:22px;height:22px}}
`;
const SYM = { love: ['♥', '#c46e80'], crush: ['♡', '#c46e80'], friends: ['✦', '#c9a05a'], rivals: ['✕', '#b8303a'], ex: ['~', '#8a6aa8'], family: ['❦', '#4f7f3f'] };
const WORD = { love: 'together', crush: 'a crush', friends: 'friends', rivals: 'rivals', ex: 'they used to be together', family: 'family' };
export function makeTable(G, ui, root) {
  if (!document.getElementById('tbl-css')) { const st = document.createElement('style'); st.id = 'tbl-css'; st.textContent = CSS; document.head.appendChild(st); }
  const TB = () => G.world.games?.table || {}, HD = () => G.world.hosting || {};
  let box = null;
  const thumbs = new Map();
  function thumb(p) { let c = thumbs.get(p.id); if (c) return c.cloneNode ? copy(c) : c; c = document.createElement('canvas'); c.width = c.height = 52; const pc = G.portrait(p, 'smile', 1); if (pc) c.getContext('2d').drawImage(pc, pc.width * .2, pc.height * .08, pc.width * .6, pc.width * .6, 0, 0, 52, 52); thumbs.set(p.id, c); return copy(c); }
  const copy = c => { const d = document.createElement('canvas'); d.width = c.width; d.height = c.height; d.getContext('2d').drawImage(c, 0, 0); return d; };
  function close() { box?.remove(); box = null; }
  function open(ev) {
    close(); G.ui.close?.(); const T = G.games.tableOf(ev), D = TB(), k = G.host.kindOf(ev.kind), se = G.clock.season();
    T.cloth ||= (D.cloths || [])[0]?.[0]; T.china ||= (D.china || [])[0]?.[0];
    const yes = ev.guests.filter(g => g.yes && g.replyAt <= G.clock.time).map(g => G.people[g.id]).filter(Boolean), wait = ev.guests.filter(g => g.replyAt > G.clock.time).length;
    const { seats, tables } = G.games.chairs(ev); const pend = { candles: T.candles, flowers: T.flowers, music: ev.music };
    box = el('div', 'gm tbl', `<header><h3>${esc(D.title || 'Set the table')}<small>${esc(fill(D.sub || '', { what: ev.n.replace(/^./, c => c.toLowerCase()), when: G.when(ev.at) }))}</small></h3><button class="btn" data-x type="button">Close</button></header>
      <div class="tset"></div><div class="mid"><div class="stage"><canvas></canvas></div><div class="side"><div class="names"></div><div class="known"></div></div></div><p class="help">${esc(D.help || '')}${wait ? ` ${wait} still to answer.` : ''}</p><div class="ctl"></div>`);
    root.appendChild(box); box.addEventListener('keydown', e => { e.stopPropagation(); if (e.code === 'Escape') close(); });
    box.querySelector('[data-x]').addEventListener('click', close);
    const P = innerWidth < innerHeight * .85, W = P ? 400 : 760, H = P ? 440 : 380, cv = box.querySelector('canvas'), g = cv.getContext('2d'); cv.style.aspectRatio = `${W} / ${H}`;
    const fit = () => { const st = cv.parentElement, top = st.getBoundingClientRect().top, dw = Math.min(st.clientWidth, Math.max(220, innerHeight - Math.max(0, top) - 110) * W / H); cv.style.width = Math.round(dw) + 'px'; const kk = Math.min(2, (devicePixelRatio || 1) * Math.max(.4, dw / W)); cv.width = Math.round(W * kk); cv.height = Math.round(H * kk); S.k = kk; draw(); };
    const S = { sel: null, drag: null, k: 1, hover: null };
    // where the chairs are on the canvas: the table's tiles fitted to it
    const xs = seats.map(s => s[0]).concat(...tables.map(t => [t.x, t.x + (t.w || 1) - 1])), ys = seats.map(s => s[1]).concat(...tables.map(t => [t.y, t.y + (t.d || 1) - 1]));
    const x0 = Math.min(...xs) - .6, x1 = Math.max(...xs) + 1.6, y0 = Math.min(...ys) - .6, y1 = Math.max(...ys) + 1.6, sc = Math.min((W - 60) / (x1 - x0), (H - 70) / (y1 - y0), 120);
    const ox = (W - (x1 - x0) * sc) / 2 - x0 * sc, oy = (H - (y1 - y0) * sc) / 2 - y0 * sc + 6, at = (x, y) => [ox + (x + .5) * sc, oy + (y + .5) * sc];
    const chair = i => { const [x, y, f, far] = seats[i]; const [cx, cy] = at(x, y), push = sc * .16; return [cx + (f === 'left' ? push : f === 'right' ? -push : 0), cy + (far ? -push : (f === 'down' || f === 'up') && !far ? push : 0)]; };
    const who = i => { const id = T.seats[i]; return id ? G.people[id] : null; };
    const seatOfId = id => { for (const [k2, v] of Object.entries(T.seats)) if (v === id) return +k2; return null; };
    function place(id, i) { const was = seatOfId(id), there = T.seats[i]; if (was != null) delete T.seats[was]; if (there && there !== id && was != null) T.seats[was] = there; T.seats[i] = id; G.sound?.ui?.('click'); S.sel = null; refresh(); }
    function unseat(id) { const i = seatOfId(id); if (i != null) delete T.seats[i]; refresh(); }
    // ---- the choices ----
    function chips() { const box2 = box.querySelector('.tset'); box2.innerHTML = ''; const row = (title, list, cur, set, price) => { box2.appendChild(el('b', '', esc(title))); const c = el('div', 'chips');
        for (const x of list) { const b = el('button', 'chip' + (x[0] === cur ? ' on' : ''), `${esc(x[1])}${price && x[2] ? `<small>${G.price(x[2])}</small>` : ''}`); b.type = 'button'; b.addEventListener('click', () => { set(x[0]); chips(); draw(); }); c.appendChild(b); } box2.appendChild(c); };
      row('The cloth', D.cloths || [], T.cloth, v => { T.cloth = v; });
      row('The china', D.china || [], T.china, v => { T.china = v; });
      row('Candles', D.candles || [], pend.candles, v => { pend.candles = v; }, true);
      row('Flowers', (D.flowers || []).filter(f => !f[4] || f[4].includes(se)), pend.flowers, v => { pend.flowers = v; }, true);
      row('The music', (HD().music || []).map(([id, n]) => [id, n + (id === k?.music ? ' ♪' : '')]), pend.music, v => { pend.music = v; }); }
    // ---- the name cards ----
    function names() { const nb = box.querySelector('.names'); nb.innerHTML = '';
      for (const p of yes) { const b = el('button', 'nm' + (S.sel === p.id ? ' on' : '') + (seatOfId(p.id) != null ? ' sat' : ''), `<span>${esc(p.short)}</span>`); b.type = 'button'; b.prepend(thumb(p)); b.dataset.id = p.id;
        b.addEventListener('pointerdown', e => startDrag(e, p.id)); b.addEventListener('keydown', e => { if (e.code === 'Enter' || e.code === 'Space') { e.preventDefault(); S.sel = S.sel === p.id ? null : p.id; refresh(); } }); nb.appendChild(b); }
      if (!yes.length) nb.appendChild(el('span', 'help', 'Nobody has said yes yet.')); }
    function known() { const kb = box.querySelector('.known'), out = [];
      for (const [i, j] of G.games.neighbours(seats)) { const a = who(i), b = who(j); if (!a || !b) continue; const L = G.relations?.link?.(a, b); if (L && WORD[L.kind]) out.push(`<span>${esc(a.short)} &amp; ${esc(b.short)}: ${esc(D.knownWords?.[L.kind] || WORD[L.kind])}</span>`); }
      kb.innerHTML = out.length ? out.join('') : Object.keys(T.seats).length > 1 ? `<span>${esc(D.unknown || '')}</span>` : ''; }
    function refresh() { names(); known(); draw(); }
    // ---- drag (or tap) a card to a chair ----
    function startDrag(e, id) { e.preventDefault(); const x0 = e.clientX, y0 = e.clientY; let ghost = null; const pid = e.pointerId;
      const mv = ev2 => { if (ev2.pointerId !== pid) return; if (!ghost && Math.hypot(ev2.clientX - x0, ev2.clientY - y0) > 6) { ghost = el('div', 'tbl-ghost', esc(G.people[id].short)); document.body.appendChild(ghost); } if (ghost) { ghost.style.left = ev2.clientX + 'px'; ghost.style.top = ev2.clientY + 'px'; S.hover = chairAtClient(ev2.clientX, ev2.clientY); draw(); } };
      const upf = ev2 => { if (ev2.pointerId !== pid) return; removeEventListener('pointermove', mv); removeEventListener('pointerup', upf); removeEventListener('pointercancel', upf); S.hover = null;
        if (ghost) { ghost.remove(); const i = chairAtClient(ev2.clientX, ev2.clientY); if (i != null) place(id, i); else if (!cv.contains(document.elementFromPoint(ev2.clientX, ev2.clientY))) unseat(id); else draw(); }
        else { S.sel = S.sel === id ? null : id; refresh(); } };
      addEventListener('pointermove', mv); addEventListener('pointerup', upf); addEventListener('pointercancel', upf); }
    function chairAtClient(cx, cy) { const r = cv.getBoundingClientRect(); if (cx < r.left || cx > r.right || cy < r.top || cy > r.bottom) return null; return chairAt((cx - r.left) / r.width * W, (cy - r.top) / r.height * H); }
    function chairAt(x, y) { let best = null, bd = sc * .55; seats.forEach((_, i) => { const [cx, cy] = chair(i), d = Math.hypot(x - cx, y - cy); if (d < bd) { bd = d; best = i; } }); return best; }
    cv.addEventListener('pointerdown', e => { const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * W, y = (e.clientY - r.top) / r.height * H, i = chairAt(x, y); if (i == null) return;
      if (S.sel) { place(S.sel, i); return; } const p = who(i); if (p) startDrag(e, p.id); });
    // ---- the quick way: seat them from what you know (friends together, rivals apart), and done ----
    function guess() { T.seats = {}; const order = yes.slice(), placed = []; const n = seats.length, nb = G.games.neighbours(seats);
      const val = (a, b) => { const L = G.relations?.link?.(a, b); return !L ? 0 : L.kind === 'rivals' || L.kind === 'ex' ? -2 : L.kind === 'love' || L.kind === 'friends' || L.kind === 'family' ? 1.2 : L.kind === 'crush' ? .8 : 0; };
      for (let i = 0; i < n && order.length; i++) { let best = 0, bv = -1e9; order.forEach((p, k) => { let v = 0; for (const [a, b] of nb) { const o = a === i ? b : b === i ? a : null; if (o != null && who(o)) v += val(p, who(o)); } if (v > bv) { bv = v; best = k; } }); T.seats[i] = order.splice(best, 1)[0].id; placed.push(i); }
      refresh(); }
    const ctl = box.querySelector('.ctl'), btn = (t, f, pr) => { const b = el('button', 'btn' + (pr ? ' primary' : ''), esc(t)); b.type = 'button'; b.addEventListener('click', f); ctl.appendChild(b); return b; };
    btn('Seat them for me', guess); btn('Clear the chairs', () => { T.seats = {}; refresh(); });
    btn('That\'s the table', () => { // pay for candles and flowers (once), the music, the rooms dressed to match
      const m = G.me(), cost = id => [...(D.candles || []), ...(D.flowers || [])].find(x => x[0] === id)?.[2] || 0; const due = (pend.candles !== T.candles ? cost(pend.candles) : 0) + (pend.flowers !== T.flowers ? cost(pend.flowers) : 0);
      if (due && !G.state.cheats.money && m.money < due) { ui.toast('Not enough money', `The candles and flowers come to ${G.price(due)}.`); return; }
      if (due && !G.state.cheats.money) m.money -= due; T.candles = pend.candles; T.flowers = pend.flowers; if (pend.music) ev.music = pend.music;
      const dec = new Set(ev.decor || []); if (T.flowers && T.flowers !== 'none') dec.add('flowers'); if (T.candles && T.candles !== 'none') dec.add('candles'); ev.decor = [...dec];
      close(); G.ui.inner(pick(TB().inner?.seated || [''])); if (due) ui.toast('The table is set', `${G.price(due)} for candles and flowers.`, { pri: 0 }); }, true);
    // ---- the painted table ----
    function draw() { if (!box) return; g.setTransform(S.k, 0, 0, S.k, 0, 0); const cloth = (D.cloths || []).find(x => x[0] === T.cloth), china = (D.china || []).find(x => x[0] === T.china), cand = (D.candles || []).find(x => x[0] === pend.candles), flw = (D.flowers || []).find(x => x[0] === pend.flowers);
      const fl = g.createLinearGradient(0, 0, 0, H); fl.addColorStop(0, '#c8a47a'); fl.addColorStop(1, '#b08a60'); g.fillStyle = fl; g.fillRect(0, 0, W, H); for (let y = 0; y < H; y += 18) { g.fillStyle = (y / 18) % 2 ? 'rgba(80,50,30,.06)' : 'rgba(255,240,210,.05)'; g.fillRect(0, y, W, 18); }
      g.fillStyle = 'rgba(150,64,60,.22)'; g.beginPath(); g.roundRect(W * .06, H * .08, W * .88, H * .84, 18); g.fill(); g.strokeStyle = 'rgba(232,204,160,.45)'; g.lineWidth = 3; g.beginPath(); g.roundRect(W * .08, H * .11, W * .84, H * .78, 14); g.stroke(); g.strokeStyle = 'rgba(90,40,40,.25)'; g.lineWidth = 1; g.beginPath(); g.roundRect(W * .1, H * .14, W * .8, H * .72, 12); g.stroke(); // a rug under the table
      // chairs
      seats.forEach((s, i) => { const [cx, cy] = chair(i), on = S.hover === i; ell(g, cx + 3, cy + 4, sc * .3, sc * .26, 'rgba(50,30,20,.2)'); g.fillStyle = on ? '#e8d4a8' : '#8a5a3a'; g.beginPath(); g.roundRect(cx - sc * .28, cy - sc * .26, sc * .56, sc * .52, 6); g.fill(); g.fillStyle = on ? '#fff4d8' : '#c8a878'; g.beginPath(); g.roundRect(cx - sc * .22, cy - sc * .2, sc * .44, sc * .4, 5); g.fill(); });
      // the table, the cloth
      for (const table of tables) { const [tx, ty] = at(table.x - .5, table.y - .5), tw = (table.w || 1) * sc, td = (table.d || 1) * sc, cc = cloth?.[2] || '#f6f1e6';
        ell(g, tx + tw / 2 + 6, ty + td / 2 + 8, tw / 2 + 10, td / 2 + 10, 'rgba(40,24,16,.25)');
        g.fillStyle = shade(cc, .9); g.beginPath(); g.roundRect(tx - 6, ty - 6, tw + 12, td + 12, 10); g.fill(); g.fillStyle = cc; g.beginPath(); g.roundRect(tx - 3, ty - 3, tw + 6, td + 6, 9); g.fill();
        if (T.cloth === 'gingham') { g.fillStyle = 'rgba(46,74,130,.16)'; for (let x = tx; x < tx + tw; x += 12) g.fillRect(x, ty - 3, 6, td + 6); for (let y = ty; y < ty + td; y += 12) g.fillRect(tx - 3, y, tw + 6, 6); }
        if (T.cloth === 'damask') { g.strokeStyle = 'rgba(255,255,255,.3)'; g.lineWidth = 1; for (let x = tx + 10; x < tx + tw; x += 26) for (let y = ty + 10; y < ty + td; y += 26) { g.beginPath(); g.arc(x, y, 6, 0, 7); g.stroke(); } }
        if (T.cloth === 'oak') { g.strokeStyle = 'rgba(80,50,20,.25)'; for (let y = ty + 6; y < ty + td; y += 9) { g.beginPath(); g.moveTo(tx, y); g.lineTo(tx + tw, y + 2); g.stroke(); } g.fillStyle = '#f2ebdc'; g.fillRect(tx + tw * .08, ty + td / 2 - td * .14, tw * .84, td * .28); }
        // the centre: flowers and candles along the middle
        const long = tw >= td, n = Math.max(1, Math.round((long ? tw : td) / sc / 1.6));
        for (let k2 = 0; k2 < n; k2++) { const u = (k2 + .5) / n, x = long ? tx + tw * u : tx + tw / 2, y = long ? ty + td / 2 : ty + td * u;
          if (flw && flw[5] && k2 % 2 === 0) { for (let j = 0; j < 9; j++) ell(g, x + Math.cos(j * 2.4) * sc * .14, y + Math.sin(j * 2.4) * sc * .1, sc * .08, sc * .07, j % 3 ? flw[5] : shade(flw[5], .85)); for (let j = 0; j < 4; j++) ell(g, x + Math.cos(j * 1.6 + .4) * sc * .2, y + Math.sin(j * 1.6 + .4) * sc * .14, sc * .07, sc * .03, '#5f8a4a', j); }
          if (cand && cand[0] !== 'none' && (k2 % 2 === 1 || !flw?.[5])) { const t = performance.now() / 1000, gl = g.createRadialGradient(x, y, 0, x, y, sc * .5); gl.addColorStop(0, 'rgba(255,214,140,.5)'); gl.addColorStop(1, 'rgba(255,214,140,0)'); g.fillStyle = gl; g.fillRect(x - sc * .5, y - sc * .5, sc, sc);
            if (cand[0] === 'hurricanes') { ell(g, x, y, sc * .12, sc * .12, 'rgba(230,240,245,.6)'); } for (const dx2 of cand[0] === 'tapers' ? [-sc * .12, sc * .12] : [0]) { if (cand[0] === 'tapers') { g.fillStyle = '#cfd2d6'; g.beginPath(); g.arc(x + dx2, y, sc * .07, 0, 7); g.fill(); } ell(g, x + dx2, y, sc * .045, sc * .045, '#fffbea'); ell(g, x + dx2, y - 1, sc * .022, sc * .034, '#ffb84a'); } } } } // each table
        // a place setting at every chair: the plate in the china, a glass
        seats.forEach((s, i) => { const [cx, cy] = at(s[0], s[1]), dx = s[2] === 'left' ? -1 : s[2] === 'right' ? 1 : 0, dy = s[3] ? 1 : s[2] === 'down' || s[2] === 'up' ? -1 : 0, px = cx + dx * sc * .62, py = cy + dy * sc * .62;
          ell(g, px + 1, py + 2, sc * .22, sc * .2, 'rgba(40,24,16,.12)'); ell(g, px, py, sc * .22, sc * .2, '#fffdf8'); g.strokeStyle = china?.[2] || '#2e4a82'; g.lineWidth = T.china === 'vintage' ? 2.5 : 2; if (T.china === 'majolica') { ell(g, px, py, sc * .2, sc * .18, 'rgba(95,138,90,.4)'); } g.beginPath(); g.ellipse(px, py, sc * .17, sc * .15, 0, 0, 7); g.stroke();
          ell(g, px + sc * .28, py - sc * .12, sc * .06, sc * .06, 'rgba(220,235,245,.8)'); g.fillStyle = '#c0c0c0'; g.fillRect(px - sc * .3, py - sc * .1, 2, sc * .2); g.fillRect(px + sc * .27, py - sc * .02, 2, sc * .16); });
      // what you know between neighbours
      for (const [i, j] of G.games.neighbours(seats)) { const a = who(i), b = who(j); if (!a || !b) continue; const L = G.relations?.link?.(a, b), sy = L && SYM[L.kind]; if (!sy) continue; const [x1, y1] = chair(i), [x2, y2] = chair(j), mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
        g.strokeStyle = sy[1]; g.globalAlpha = .55; g.lineWidth = 2; g.setLineDash([3, 4]); g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); g.setLineDash([]); g.globalAlpha = 1; ell(g, mx, my, 11, 11, '#fffaf0'); label(g, { font: G.world.fonts }, sy[0], mx, my + 1, { size: 14, c: sy[1], italic: false }); }
      // the name cards on the chairs
      seats.forEach((s, i) => { const p = who(i); const [cx, cy] = chair(i); if (!p) { label(g, { font: G.world.fonts }, String(i + 1), cx, cy, { size: 12, c: 'rgba(90,60,40,.55)', italic: false }); return; }
        const tc = thumbs.get(p.id) || thumb(p) && thumbs.get(p.id), r = sc * .2; g.save(); g.beginPath(); g.arc(cx, cy - 4, r, 0, 7); g.clip(); if (tc) g.drawImage(tc, cx - r, cy - 4 - r, r * 2, r * 2); g.restore(); g.strokeStyle = PAL.gold; g.lineWidth = 1.5; g.beginPath(); g.arc(cx, cy - 4, r, 0, 7); g.stroke();
        label(g, { font: G.world.fonts }, p.short, cx, cy + r + 6, { size: 11.5, c: PAL.ink, halo: 3 }); });
      if (!seats.length) label(g, { font: G.world.fonts }, 'No dining table in these rooms.', W / 2, H / 2, { size: 16 }); }
    chips(); names(); known(); requestAnimationFrame(fit);
    // the candles flicker a little while it's open
    const flick = () => { if (!box) return; draw(); setTimeout(() => requestAnimationFrame(flick), 140); }; flick();
    return box;
  }
  // the diary: "Set the table…" by your seated party
  G.on('diary', pane => { const ev = G.games?.myParty?.(); if (!ev) return; const b = el('button', 'btn', esc(TB().diary || 'Set the table…')); b.type = 'button'; b.style.margin = '0 0 8px 8px'; b.addEventListener('click', () => { ui.close(); open(ev); });
    const h = [...pane.querySelectorAll('h3')].find(x => /Your parties/.test(x.textContent)); if (h) h.appendChild(b); else pane.prepend(b); }, { name: 'games:table' });
  return { open, close, isOpen: () => !!box };
}
const pick = L => (L && L.length ? L[Math.floor(Math.random() * L.length)] : '');
