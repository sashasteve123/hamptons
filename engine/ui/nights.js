// NIGHTS on paper: the Benefit's catalogue (every lot with its little picture, its estimate, and who bought it), and the
// bidding card for a lot (the lot on its easel, the auctioneer's patter, the current bid and whose it is, your paddle: raise it,
// jump, or let it go; rivals bid with their own money and their own limits, "going once, going twice", sold). Plain DOM in the
// game's paper style; pictures drawn once on small canvases. World-agnostic (the words are world.nights).
import { esc, el, pick, fill } from '../core/util.js';
import { drawEasel } from '../render/nights.js';

const CSS = `
.nt-lot{display:grid;grid-template-columns:minmax(180px,250px) 1fr;gap:18px;align-items:start}
.nt-lot canvas{width:100%;aspect-ratio:5/6;border-radius:14px;background:linear-gradient(180deg,#5a1c26,#3a1218);box-shadow:inset 0 0 40px rgba(0,0,0,.35),0 6px 18px rgba(70,38,28,.16)}
.nt-lot h3{font:600 21px/1.2 var(--f-display);margin:2px 0 4px}
.nt-lot .d{font:italic 17px/1.35 var(--f-body);color:var(--ink2);margin:0 0 6px}
.nt-lot .est{font:13px var(--f-display);letter-spacing:.06em;text-transform:uppercase;color:var(--ink2)}
.nt-bid{margin:12px 0 8px;padding:12px 14px;border:1px solid var(--line2);border-radius:14px;background:linear-gradient(180deg,#fffdf8,#fbf3e6)}
.nt-bid b{font:600 30px/1 var(--f-display);color:#7a2a3a}.nt-bid small{display:block;font:15px var(--f-body);color:var(--ink2);margin-top:4px}
.nt-say{font:italic 18px/1.35 var(--f-body);min-height:48px;margin:6px 0 10px;color:var(--ink)}
.nt-acts{display:flex;flex-wrap:wrap;gap:8px}.nt-acts .btn.primary{background:#7a2a3a;border-color:#7a2a3a}
.nt-cat{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:12px}
.nt-cat div{border:1px solid var(--line2);border-radius:14px;overflow:hidden;background:var(--card)}
.nt-cat canvas{width:100%;aspect-ratio:4/3;display:block;background:linear-gradient(180deg,#5a1c26,#3a1218)}
.nt-cat b{display:block;font:600 14px/1.25 var(--f-display);padding:8px 10px 0}.nt-cat small{display:block;color:var(--ink2);font-size:14px;padding:2px 10px 10px}
.nt-cat .sold{color:#7a2a3a;font-style:italic}
@media (max-width:640px){.nt-lot{grid-template-columns:1fr}.nt-lot canvas{max-width:220px;margin:0 auto;display:block}}
`;

export function makeNightsUI(G, { N_ }) {
  if (!document.getElementById('nt-css')) { const st = document.createElement('style'); st.id = 'nt-css'; st.textContent = CSS; document.head.appendChild(st); }
  const ui = G.ui, me = () => G.me(), P = id => G.people[id], who = id => (id === me()?.id ? 'you' : P(id)?.short || 'someone');
  const paint = (cv, look, sold) => { const g = cv.getContext('2d'), w = cv.width, h = cv.height, k = Math.min(w / 22, h / 30); g.save(); g.translate(w / 2, h * .92); g.scale(k, k); drawEasel(g, 0, 0, { ...(look || {}), sold }, 0); g.restore(); };

  function catalogue(L) {
    const s = N_(L.key), body = el('div', ''), grid = el('div', 'nt-cat'); body.appendChild(grid);
    L.n.lots.forEach((lot, i) => { const r = s.lots?.[lot.id], c = el('div', ''), cv = document.createElement('canvas'); cv.width = 320; cv.height = 240; c.appendChild(cv); paint(cv, lot.look, !!r);
      c.appendChild(el('b', '', `${i + 1}. ${esc(lot.n)}`)); c.appendChild(el('small', '', esc(`Estimate ${G.price(lot.est[0])} to ${G.price(lot.est[1])}. Given by ${P(lot.donor)?.name || lot.donor}.`)));
      if (r) c.appendChild(el('small', 'sold', esc(r.by ? `Sold to ${r.by === me().id ? 'you' : P(r.by)?.name || 'someone'}, ${G.price(r.price)}` : 'No bids. It goes back to the donor.')));
      else { const at = L.n.lotsAt?.[i]; if (at != null) c.appendChild(el('small', '', `Comes up at ${((Math.floor(at) + 11) % 12) + 1}:${String(Math.round((at % 1) * 60)).padStart(2, '0')}`)); }
      grid.appendChild(c); });
    ui.panel('The catalogue', L.e.name, body, true);
  }

  // the bidding: done(result) with { by, price, bidders }
  function lot(L, lot, i, done) {
    const T = L.n.patter || {}, A = P(L.n.auctioneer), s = N_(L.key), m = me(), free = () => !!G.state.cheats?.money, money = () => (free() ? Infinity : m.money);
    const rivals = (lot.bidders || []).map(([id, max]) => ({ id, max: Math.min(max, Math.max(0, P(id)?.money ?? max)), p: P(id) })).filter(r => r.p && !r.p.playing && r.p.scene === L.scene && r.max >= lot.start);
    let cur = lot.start, by = null, ended = false; const bidders = new Set(), vars = () => ({ n: i + 1, lot: lot.n, donor: P(lot.donor)?.name || lot.donor, price: G.price(cur), who: by ? who(by) : '', name: m.short });
    const body = el('div', 'nt-lot'), cv = document.createElement('canvas'); cv.width = 300; cv.height = 360; paint(cv, lot.look, false);
    const right = el('div', ''); body.append(cv, right);
    right.innerHTML = `<span class="est">Lot ${i + 1} · estimate ${esc(G.price(lot.est[0]))}–${esc(G.price(lot.est[1]))}</span><h3>${esc(lot.n)}</h3><p class="d">${esc(lot.d)}</p><div class="nt-bid"><b></b><small></small></div><p class="nt-say"></p><div class="nt-acts"></div>`;
    const bidEl = right.querySelector('.nt-bid b'), whoEl = right.querySelector('.nt-bid small'), sayEl = right.querySelector('.nt-say'), acts = right.querySelector('.nt-acts');
    const say = t => { sayEl.textContent = fill(t || '', vars()); if (A) G.say?.(A, sayEl.textContent); };
    const show = () => { bidEl.textContent = G.price(cur); whoEl.textContent = by ? (by === m.id ? 'Your bid' : `${P(by)?.name || ''} holds it`) : 'No bid yet'; };
    const btns = list => { acts.innerHTML = ''; for (const b of list) { const x = el('button', 'btn' + (b.primary ? ' primary' : ''), esc(b.t)); x.type = 'button'; x.disabled = !!b.off; x.addEventListener('click', b.f); acts.appendChild(x); } };
    const panelEl = ui.panel(`${(L.n.name || '').replace(/^the /i, '').replace(/^./, c => c.toUpperCase())} · lot ${i + 1}`, `${A?.name || 'The auctioneer'} at the lectern. Paddle ${s.paddle || '—'}.`, body, true);
    const alive = () => !ended && body.isConnected;
    const next = () => Math.round((cur + (by ? lot.step : 0)) / lot.step) * lot.step;
    function yourTurn() { if (!alive()) return finish(); const n = by ? cur + lot.step : cur, j = (by ? cur : cur - lot.step) + lot.step * 4, mn = money();
      btns([{ t: `Raise your paddle · ${G.price(n)}`, primary: true, off: n > mn || by === m.id, f: () => yourBid(n) }, { t: `A bold jump · ${G.price(j)}`, off: j > mn || by === m.id, f: () => yourBid(j, true) }, { t: 'Let it go', f: letGo }]);
      if (!free() && n > mn) whoEl.textContent += ` · you have ${G.price(m.money)}`; }
    let seq = 0, out = false; // seq: each bid starts the count again; out: you've let it go
    function yourBid(n, jump) { if (!alive()) return; seq++; cur = n; by = m.id; bidders.add(m.id); if (!s.paddle) s.paddle = 100 + (Math.abs(m.id.length * 37) % 180); G.nights_bidFlash?.('me', s.paddle); show(); say(pick(jump ? T.jump : T.you)); btns([]); const k = seq; setTimeout(() => k === seq && rivalsAnswer(), 1300); }
    // the rivals: the keenest still under their limit bids (a big jump puts the half-hearted off); nobody: going once, twice, sold
    function rivalsAnswer() { if (!alive()) return finish();
      const can = rivals.filter(r => r.id !== by && r.max >= cur + lot.step).sort((a, b) => b.max - a.max);
      const r = can.find(x => Math.random() < (x.max >= cur + lot.step * 3 ? .9 : .6)) || null;
      if (r) { seq++; cur = by ? cur + lot.step : cur; by = r.id; bidders.add(r.id); G.nights_bidFlash?.(r.id, 100 + (Math.abs(r.id.length * 53) % 180)); show(); say(pick(T.bid)); const k = seq; setTimeout(() => k === seq && (out ? rivalsAnswer() : yourTurn()), out ? 800 : 500); return; }
      if (!by) { say(pick(T.noBid)); return setTimeout(() => close({ by: null, price: cur }), 1600); }
      const k = seq; say(pick(T.once)); if (!out && by !== m.id) yourTurn();
      setTimeout(() => { if (k !== seq || !alive()) return; say(pick(T.twice));
        setTimeout(() => { if (k !== seq || !alive()) return; say(pick(T.sold)); btns([]); setTimeout(() => close({ by, price: cur, bidders: [...bidders] }), 1500); }, 1300); }, 1300); }
    function letGo() { out = true; seq++; btns([]); say('You lower your paddle. Somebody behind you exhales.'); setTimeout(rivalsAnswer, 700); }
    function finish() { if (ended) return; const res = { by, price: cur, bidders: [...bidders] }; if (by === m.id && !free() && m.money < cur) res.by = null; close(res); }
    function close(res) { if (ended) return; ended = true; if (res.by === m.id && !G.venues?.pay?.(res.price)) res.by = rivals[0]?.id || null; if (body.isConnected) ui.close(); done(res); }
    // the opening: the auctioneer starts it; a rival may open, and then it's yours to answer
    show(); say(pick(T.open)); btns([]);
    setTimeout(() => { if (!alive()) return finish(); const opener = rivals.find(r => Math.random() < .8); if (opener) { by = opener.id; bidders.add(opener.id); G.nights_bidFlash?.(opener.id, 100 + (Math.abs(opener.id.length * 53) % 180)); show(); say(pick(T.bid)); } yourTurn(); }, 1800);
    // closing the card any other way lets the lot go to the room
    const watch = setInterval(() => { if (ended) return clearInterval(watch); if (!body.isConnected) { clearInterval(watch); if (by === m.id) { ended = true; const res = { by, price: cur, bidders: [...bidders] }; if (!G.venues?.pay?.(cur)) res.by = null; done(res); } else { ended = true; let c = cur, b = by; for (const r of rivals.sort((a, x) => x.max - a.max)) if (r.id !== b && r.max >= c + lot.step) { c += lot.step; b = r.id; bidders.add(r.id); } done({ by: b, price: c, bidders: [...bidders] }); } } }, 400);
    void next; void panelEl;
  }
  return { catalogue, lot };
}
