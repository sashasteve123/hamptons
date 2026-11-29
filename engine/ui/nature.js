// NATURE, the paper side: the field book (what you've gathered, pressed, caught, seen, tracked and made; the pantry; living
// off the land), the little card when you find something, the craft bench, putting up preserves, selling your basket, the
// tide table, asking friends to stay at the cabin, and the bag's extra choices for what you made (send it home, wear it,
// a jar back to the pantry). World-agnostic: words from world.nature.
import { esc, el, pick, fill, clamp } from '../core/util.js';
import { drawCluster, drawBird, drawTracks, drawJar, drawMat, drawCraft } from '../render/nature.js';
import { drawFish } from '../render/hobbies.js';

const CSS = `
.nat-find{position:absolute;left:50%;bottom:calc(86px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);display:flex;gap:12px;align-items:center;background:linear-gradient(180deg,#fffaf2,var(--paper));border:1px solid var(--line2);border-radius:18px;padding:10px 18px 10px 10px;box-shadow:var(--shadow);max-width:min(460px,92vw);cursor:pointer;animation:natIn .5s cubic-bezier(.2,.7,.3,1);z-index:5}
.nat-find canvas{width:76px;height:64px;flex:0 0 auto}.nat-find b{font:600 17px var(--f-display);display:block}.nat-find small{color:var(--ink2);font-style:italic;display:block;line-height:1.25}.nat-find i{font:600 11px var(--f-display);color:var(--gold);letter-spacing:.08em;text-transform:uppercase;font-style:normal}
.nat-find.out{opacity:0;transform:translate(-50%,10px);transition:opacity .6s,transform .6s}
@keyframes natIn{from{opacity:0;transform:translate(-50%,14px)}to{opacity:1;transform:translate(-50%,0)}}
.nat{--leaf:#5a7a4a}.nat .ntabs{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px}
.nat .book{background:linear-gradient(90deg,#efe4cc 0,#fbf5e8 6%,#fbf5e8 94%,#efe4cc 100%);border:1px solid #d8c8a8;border-radius:6px 14px 14px 6px;box-shadow:inset 8px 0 14px -10px rgba(90,60,30,.4),0 6px 18px rgba(70,40,20,.12);padding:14px 16px 16px}
.nat .nnote{color:var(--ink2);font-style:italic;margin:2px 2px 12px;line-height:1.35}.nat h3{font:600 18px var(--f-display);margin:14px 0 8px;color:#4a3a2a}
.nat .ngrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(148px,1fr));gap:10px}
.nat .ncard{background:#fffdf8;border:1px solid #eadfcb;border-radius:12px;padding:8px 10px 10px;display:flex;flex-direction:column;gap:3px;position:relative;box-shadow:0 1px 0 rgba(255,255,255,.8) inset,0 2px 6px rgba(90,60,30,.06)}
.nat .ncard canvas{width:100%;height:auto;align-self:center;max-width:170px}.nat .ncard b{font:600 15.5px var(--f-display);line-height:1.15}.nat .ncard small{color:var(--ink2);font-style:italic;line-height:1.25}
.nat .ncard .nn{position:absolute;top:7px;right:9px;font:600 12px var(--f-display);color:var(--gold)}.nat .ncard.no{background:rgba(255,253,248,.5)}.nat .ncard.no canvas{opacity:.55;filter:grayscale(1)}.nat .ncard.no b{color:var(--ink2)}
.nat .ncard.pressed{background:#fdf9ef;border-color:#e2d4b4}.nat .ncard.pressed canvas{transform:rotate(-2deg)}
.nat .nrow{display:flex;align-items:center;gap:10px;padding:8px 4px;border-bottom:1px dashed #e0d2b6}.nat .nrow b{font:600 15.5px var(--f-display)}.nat .nrow small{display:block;color:var(--ink2);font-style:italic}.nat .nrow .sp{flex:1}
.nat .nrow canvas{width:54px;height:54px;flex:0 0 auto}.nat .nrow.off{opacity:.55}
.nat .nstat{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px;margin:6px 0 10px}.nat .nstat div{background:#fffdf8;border:1px solid #eadfcb;border-radius:12px;padding:8px 12px}.nat .nstat b{display:block;font:600 22px var(--f-display);color:#5a4a2a}.nat .nstat small{color:var(--ink2)}
.nat .qty{display:flex;align-items:center;gap:4px}.nat .qty button{min-width:28px;padding:2px 8px}.nat .tot{font:600 18px var(--f-display);text-align:right;margin:10px 4px}
.nat .tide{height:80px;width:100%;background:#f6f0e2;border-radius:10px}
`;

export function makeNatureUI(G, ui, root, N) {
  if (!document.getElementById('nat-css')) { const st = document.createElement('style'); st.id = 'nat-css'; st.textContent = CSS; document.head.appendChild(st); }
  const D = G.world.nature || {}, clock = G.clock, cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const btn = (t, f, cls = 'btn') => { const b = el('button', cls, esc(t)); b.type = 'button'; b.addEventListener('click', f); return b; };
  const low = s => String(s || '').replace(/^(A|An|The) /, m => m.toLowerCase());
  const WD = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'], dayWords = d => `a ${WD[((d % 7) + 7) % 7]} in ${clock.seasonOn?.(d) || ''}`;
  const pic = (w, h, f) => { const c = cv(w * 2, h * 2), g = c.getContext('2d'); g.scale(2, 2); f(g); c.style.width = w + 'px'; return c; };

  // ---- a find: a little card with its picture ----
  let findEl = null, findT = 0;
  function found(f) { findEl?.remove(); clearTimeout(findT); const d = el('div', 'nat-find', `<div class="pic"></div><span>${f.first ? '<i>New in your field book</i>' : ''}<b>${esc(f.n)}${f.count ? ` <small style="display:inline;font-style:normal;color:var(--gold)">×${f.count}</small>` : ''}</b><small>${esc(f.line || '')}</small></span>`);
    d.querySelector('.pic').appendChild(pic(76, 64, g => { g.translate(38, 52); g.scale(2.6, 2.6); drawCluster(g, f.k.look, 7, clock.season()); })); d.addEventListener('click', () => { d.remove(); book(f.k.track ? 'tracks' : f.k.give?.mat === 'wildflowers' ? 'flowers' : 'gather'); });
    root.appendChild(d); findEl = d; findT = setTimeout(() => { d.classList.add('out'); setTimeout(() => d.remove(), 700); }, f.first ? 6500 : 4200); }

  // ---- the field book ----
  let tabNow = 'gather';
  function book(tab = tabNow) { tabNow = tab; findEl?.remove(); const m = N.me(), body = el('div', 'nat'), tabs = el('div', 'ntabs');
    for (const [k, t] of D.book?.tabs || []) tabs.appendChild(btn(t, () => book(k), 'chip' + (k === tab ? ' on' : '')));
    const strip = ui.thingsStrip?.('field'); if (strip) body.appendChild(strip); body.appendChild(tabs); const pg = el('div', 'book'); body.appendChild(pg);
    ({ gather, flowers, catchLog, birds, tracks, made, pantry, land })[{ catch: 'catchLog' }[tab] || tab]?.(pg, m);
    ui.panel(D.book?.title || 'The field book', `${G.me().short}'s: ${D.book?.sub || ''}`, body, true); }
  const card = (draw, title, sub, n, off, cls = '') => { const c = el('div', 'ncard' + (off ? ' no' : '') + (cls ? ' ' + cls : '')); c.appendChild(pic(150, 100, draw)); c.appendChild(el('b', '', esc(title))); if (sub) c.appendChild(el('small', '', esc(sub))); if (n) c.appendChild(el('span', 'nn', esc(n))); return c; };
  function gather(pg, m) { const K = (D.forage || []).filter(k => !k.lookalike), got = K.filter(k => m.finds[k.id]?.n), se = clock.season();
    pg.appendChild(el('p', 'nnote', `${got.length} of ${K.length} found. Finds come in their seasons, some only after rain; each place gives again after a few days. Never from somebody's garden.`));
    if (G.me().scene === G.world.map.id) pg.appendChild(btn(D.book?.watch || 'Watch for birds here…', () => N.watch(), 'btn'));
    const grid = el('div', 'ngrid'); for (const k of K) { const r = m.finds[k.id]; grid.appendChild(card(g => { g.translate(75, 86); g.scale(4, 4); drawCluster(g, k.look, 7, r ? se : 'summer'); }, r ? k.n : 'Not yet found', r ? (k.lines?.[0] || '') : `${k.seasons ? 'In ' + k.seasons.join(' and ') : 'All year'}${k.rain ? ', after rain' : ''}.`, r ? '×' + r.n : '', !r)); }
    pg.appendChild(grid); const look = (D.forage || []).filter(k => k.lookalike && m.finds[k.id]); if (look.length) { pg.appendChild(el('h3', '', 'Look-alikes you know to leave')); pg.appendChild(el('p', 'nnote', look.map(k => esc(k.n)).join(' · '))); }
    const hol = Object.entries(m.finds).filter(([k]) => k.startsWith('hollow_')); if (hol.length) { pg.appendChild(el('h3', '', 'In the hollow oak')); for (const [, r] of hol) pg.appendChild(el('p', 'nnote', esc(r.line))); }
    materials(pg, m); }
  function materials(pg, m) { const L = Object.entries(D.mats || {}).map(([id, x]) => [id, x, N.make.have(id)]).filter(x => x[2] > 0); pg.appendChild(el('h3', '', 'In your satchel'));
    if (!L.length) { pg.appendChild(el('p', 'nnote', 'Nothing yet: driftwood, feathers, pinecones, reeds, clay, wildflowers for the press.')); return; }
    const grid = el('div', 'ngrid'); for (const [id, x, n] of L) grid.appendChild(card(g => drawMat(g, id, x.c, 75, 55, 1.6, id === 'wildflowers' ? m.flowerCols : null), x.n, '', '×' + n)); pg.appendChild(grid);
    const gear = Object.keys(m.gear || {}).filter(id => m.gear[id] != null).map(id => (D.water?.gear || []).find(g => g.id === id)?.n).filter(Boolean); if (gear.length || N.water.permitOk()) pg.appendChild(el('p', 'nnote', 'Gear: ' + [...gear, N.water.permitOk() ? 'a shellfish permit' : ''].filter(Boolean).map(esc).join(', ') + '.')); }
  function flowers(pg, m) { const all = (D.forage || []).filter(k => k.give?.mat === 'wildflowers').flatMap(k => k.kinds || []), got = all.filter(x => m.flowers[x[0]]);
    pg.appendChild(el('p', 'nnote', `${got.length} of ${all.length} pressed. Wildflowers from the meadows and the dunes, flattened in the book's pages; the craft bench makes them into cards and frames.`));
    const grid = el('div', 'ngrid'); for (const [id, n, c, se] of all) { const r = m.flowers[id]; grid.appendChild(card(g => { g.fillStyle = '#f6efdc'; g.fillRect(20, 6, 110, 88); g.translate(75, 80); g.scale(3.2, 3.2); drawCluster(g, { t: 'flowers', c: [c, c, '#f6f4ea'] }, id.length * 7); }, r ? n : 'Not yet pressed', r ? `First pressed ${dayWords(r.first)}.` : `In ${(se || ['summer']).join(' and ')}.`, r ? '×' + r.n : '', !r, 'pressed')); }
    pg.appendChild(grid); }
  function catchLog(pg, m) { const C = D.catches || [], hob = G.hobbies?.me?.().fish || {}, FI = G.world.hobbies?.fishing?.fish || [];
    const t = N.water.tideState(); pg.appendChild(el('p', 'nnote', `${C.filter(c => m.catch[c.id]).length} of ${C.length} caught off the beach, the flats and the ponds; ${FI.filter(f => hob[f.id]).length} of ${FI.length} off the docks. The tide is ${t}; ${fill(D.book?.lowAt || 'low water at {low}', { low: N.water.hhmm(N.water.nextTide('low')) })}.`));
    pg.appendChild(btn('The tide table', () => tideCard(), 'btn'));
    const grid = el('div', 'ngrid'); for (const c of C) { const r = m.catch[c.id]; grid.appendChild(card(g => { if (c.look?.t) { g.translate(75, 50); g.scale(2.4, 2.4); drawCluster(g, { t: c.look.t === 'mussel' ? 'weed' : 'puff', c: c.look.t === 'mussel' ? ['#2a3a5a', '#3a4a6a'] : ['#e8e0d4', '#b8a890'], small: true }, 3); } else drawFish(g, c.look, 75, 50, 120); }, r ? c.n : 'Not yet caught', r ? `${c.count ? `${r.n} in all` : `The best: ${r.best} lb`} · ${r.where || ''}` : `${(c.when || []).join(' or ')}${c.seasons ? ', in ' + c.seasons.join(' and ') : ''}.`, r ? '×' + r.n : '', !r)); }
    for (const f of FI) { const r = hob[f.id]; if (!r) continue; grid.appendChild(card(g => drawFish(g, f.look, 75, 50, 120), f.n, f.crab ? 'off the dock' : `The best: ${r.best} lb · off the dock`, '×' + r.n)); }
    pg.appendChild(grid); }
  function birds(pg, m) { const B = D.birds || [], got = B.filter(b => m.birds[b.id]), hab = N.birds.habitatAt(), now = hab ? N.birds.pool(hab) : [];
    pg.appendChild(el('p', 'nnote', `${got.length} of ${B.length} seen. ${hab ? `Here (${hab}), about now: ${now.length ? now.map(b => esc(b.n)).join(', ') : 'nothing much'}.` : 'Outdoors, the woods, the shore, the ponds and the meadows each have their own.'}`));
    if (hab) pg.appendChild(btn(D.book?.watch || 'Watch for birds here…', () => N.watch(), 'btn primary'));
    const grid = el('div', 'ngrid'); for (const b of B) { const r = m.birds[b.id]; grid.appendChild(card(g => { g.fillStyle = r ? '#eef2e6' : '#f2eee6'; g.beginPath(); g.ellipse(75, 52, 64, 44, 0, 0, 7); g.fill(); drawBird(g, b.look, 70, 50, 1.8); }, r ? b.n : 'Not yet seen', r ? `“${b.song}”. ${b.lines?.[0] || ''}` : `${b.at.join(', ')}; ${(b.hours || []).join(' or ')}${b.seasons ? ', in ' + b.seasons.join(' and ') : ''}.`, r ? '×' + r.n : '', !r)); }
    pg.appendChild(grid); }
  function tracks(pg, m) { const T = D.tracks || [], got = T.filter(t => m.tracks[t.id]); pg.appendChild(el('p', 'nnote', `${got.length} of ${T.length} read. After rain, in the soft ground by the streams, the ponds and the edges of the woods.`));
    const grid = el('div', 'ngrid'); for (const t of T) { const r = m.tracks[t.id]; grid.appendChild(card(g => drawTracks(g, t.id, 75, 50, 1.5), r ? t.n : 'Not yet found', r ? t.line : 'In the mud after rain.', r ? '×' + r.n : '', !r)); } pg.appendChild(grid); }
  function made(pg, m) { const C = (D.crafts || []).filter(c => c.as !== 'mat'), done = C.filter(c => m.made[c.id]);
    pg.appendChild(el('p', 'nnote', `${done.length} of ${C.length} made. Things you know how to make: ${C.filter(c => N.make.knows(c)).length}. You find out how by holding everything a thing needs, or by being shown: ${Object.keys(D.teach || {}).map(id => esc(G.people[id]?.short || id)).join(', ')}.`));
    const grid = el('div', 'ngrid'); for (const c of C) { const r = m.made[c.id], k = N.make.knows(c); grid.appendChild(card(g => drawCraft(g, c, null, 75, 54, 1.8), r || k ? c.n : 'Not yet known', r ? c.line : k ? `Needs ${Object.entries(c.need).map(([id, n]) => `${n} ${String(D.mats?.[id]?.n || id.replace(/^k_/, '')).toLowerCase()}`).join(', ')}.` : c.teach ? `Someone could show you.` : 'Find what it needs.', r ? '×' + r : '', !r)); }
    pg.appendChild(grid); }
  function pantry(pg, m) { const bk = G.hobbies?.recipes?.basket?.() || {}, P = D.preserves || [], ING = G.world.cooking?.ingredients || {};
    pg.appendChild(el('p', 'nnote', 'Your basket and your jars: what you grew, caught and gathered, and what you put up. The kitchen\'s "Your basket" shelf is this.'));
    const jars = P.filter(p => bk[p.makes]); if (jars.length) { pg.appendChild(el('h3', '', 'On the pantry shelf')); const grid = el('div', 'ngrid'); for (const p of jars) { const c = card(g => drawJar(g, p.c, p.n, 75, 50, 1.8, p.makes === 'cordial' ? 'bottle' : 'jar'), p.n, p.line.split('.')[0] + '.', '×' + bk[p.makes]); c.appendChild(btn('Take a jar to give', () => { N.make.jarOut(p.makes); ui.toast('In your bag', p.jar); book('pantry'); }, 'chip')); grid.appendChild(c); } pg.appendChild(grid); }
    const rest = Object.entries(bk).filter(([k, n]) => n && !P.some(p => p.makes === k)); pg.appendChild(el('h3', '', 'In your basket'));
    if (!rest.length) pg.appendChild(el('p', 'nnote', 'Empty. The garden, the woods, the water.'));
    for (const [k, n] of rest) { const row = el('div', 'nrow', `<span class="sp"><b>${esc(ING[k]?.n || k)}</b><small>×${n}</small></span>`); if (['berries', 'round', 'cherries'].includes(ING[k]?.s)) row.appendChild(btn('Eat a handful', () => { N.live.eatOwn(k); book('pantry'); }, 'chip')); pg.appendChild(row); }
    if (P.length) { pg.appendChild(el('h3', '', 'Preserves you know')); pg.appendChild(el('p', 'nnote', P.filter(p => N.make.knowsPre(p)).map(p => esc(p.n)).join(' · ') + '. At any stove: "Put up preserves…".')); } }
  function land(pg, m) { const L = m.land || {}, r = N.live.day(), LV = D.live?.lines || {};
    pg.appendChild(el('p', 'nnote', LV.none || '')); const st = el('div', 'nstat');
    st.innerHTML = `<div><small>Today</small><b>${r.own >= 1 && !r.bought ? '✓' : r.bought ? '—' : '·'}</b><small>${r.own} own ${r.own === 1 ? 'meal' : 'meals'}, ${r.bought ? r.bought + ' bought' : 'nothing bought'}</small></div><div><small>Days in a row</small><b>${L.streak || 0}</b><small>${fill(LV.best || '', { n: L.best || 0 })}</small></div><div><small>Days off the land</small><b>${L.total || 0}</b><small>in all</small></div><div><small>Sold</small><b>${G.price(m.sold?.total || 0)}</b><small>at the stand, the market, the gallery</small></div>`;
    pg.appendChild(st); if ((L.streak || 0) >= 7) pg.appendChild(el('p', 'nnote', esc(LV.week || ''))); const sk = D.skills || {}; pg.appendChild(el('p', 'nnote', ['forage', 'fish', 'craft'].map(k => `${G.skills?.by?.[sk[k]]?.n || k}: ${G.skills?.level?.(G.me(), sk[k]) || 0}`).join(' · '))); }

  // ---- the tide table: today's curve and the next low and high ----
  function tideCard() { const body = el('div', 'nat'), c = cv(720, 160); c.className = 'tide'; const g = c.getContext('2d'), t0 = Math.floor(G.state.time / 1440) * 1440;
    g.fillStyle = '#f6f0e2'; g.fillRect(0, 0, 720, 160); g.strokeStyle = 'rgba(90,70,50,.2)'; for (let h = 0; h <= 24; h += 3) { g.beginPath(); g.moveTo(h * 30, 0); g.lineTo(h * 30, 160); g.stroke(); }
    g.fillStyle = 'rgba(60,120,150,.35)'; g.beginPath(); g.moveTo(0, 160); for (let x = 0; x <= 720; x += 6) g.lineTo(x, 80 - N.water.tide(t0 + x * 2) * 55); g.lineTo(720, 160); g.fill(); g.strokeStyle = '#3d7fae'; g.lineWidth = 2; g.beginPath(); for (let x = 0; x <= 720; x += 6) g.lineTo(x, 80 - N.water.tide(t0 + x * 2) * 55); g.stroke();
    const nx = (G.state.time - t0) / 2; g.fillStyle = '#c9a05a'; g.beginPath(); g.arc(nx, 80 - N.water.tide() * 55, 7, 0, 7); g.fill();
    body.appendChild(c); body.appendChild(el('p', 'nnote', `Now: ${N.water.tideState()} water. Next low tide at ${N.water.hhmm(N.water.nextTide('low'))}; high at ${N.water.hhmm(N.water.nextTide('high'))}. Oysters only at low water; clams and mussels at anything but high.`));
    ui.panel('The tide table', 'Sag Harbor and the bay', body); }

  // ---- the craft bench ----
  function bench() { const body = el('div', 'nat'), pg = el('div', 'book'), m = N.me(); body.appendChild(pg); const C = D.crafts || [];
    pg.appendChild(el('p', 'nnote', 'What you know how to make, and what you have for it. Things you make go in your bag: send them home to hang or place, wear them, give them, sell them.'));
    for (const c of C) { const k = N.make.knows(c), ok = k && N.make.canMake(c); const row = el('div', 'nrow' + (ok ? '' : ' off')); row.appendChild(pic(54, 54, g => drawCraft(g, c, null, 27, 30, .55)));
      row.appendChild(el('span', 'sp', `<b>${esc(k ? c.n : '?')}</b><small>${k ? esc(Object.entries(c.need).map(([id, n]) => `${String(D.mats?.[id]?.n || ({ dye: 'a dye', k_blueberries: 'blueberries', k_beachplums: 'beach plums', k_onion: 'onions' })[id] || id).toLowerCase()} ${N.make.have(id)}/${n}`).join(' · ')) : c.teach ? `${esc(G.people[c.teach]?.short || 'Someone')} could show you` : 'Find what it needs, and you\'ll see it'}</small>`));
      if (ok) row.appendChild(btn('Make it', () => N.make.make(c), 'btn primary')); pg.appendChild(row); }
    materials(pg, m); ui.panel('The craft bench', 'Things found and things made', body, true); }

  // ---- preserves, at the stove ----
  function preserves() { const body = el('div', 'nat'), pg = el('div', 'book'); body.appendChild(pg); const bk = G.hobbies?.recipes?.basket?.() || {};
    pg.appendChild(el('p', 'nnote', 'Jars for the pantry, from your basket. They keep for ever, go into your cooking, and make the best presents there are.'));
    for (const p of D.preserves || []) { const k = N.make.knowsPre(p), h = N.make.preHave(p), row = el('div', 'nrow' + (k && h >= p.n2 ? '' : ' off')); row.appendChild(pic(54, 54, g => drawJar(g, p.c, '', 27, 26, .95, p.makes === 'cordial' ? 'bottle' : 'jar')));
      row.appendChild(el('span', 'sp', `<b>${esc(k ? p.n : p.n + ' (someone could show you)')}</b><small>${esc(p.from.map(f => G.world.cooking?.ingredients?.[f]?.n || f).slice(0, 3).join(' or '))}: ${h}/${p.n2} · ${p.jars} jars · ${bk[p.makes] ? 'on the shelf ×' + bk[p.makes] : 'none yet'}</small>`));
      if (k && h >= p.n2) row.appendChild(btn('Put it up', () => { ui.close(); N.make.putUp(p); }, 'btn primary')); pg.appendChild(row); }
    ui.panel('Putting up', 'Jams, jellies, pickles, cordial, dried herbs, smoked fish', body); }

  // ---- selling your basket ----
  function sell(kind) { const rows = N.sell.sellables(kind), body = el('div', 'nat'), pg = el('div', 'book'); body.appendChild(pg); const SE = D.sell || {};
    if (!rows.length) { ui.look(kind === 'gallery' ? 'The gallery' : kind === 'farm' ? 'The farm stand' : 'The market', SE.lines?.none || 'Nothing to sell.', []); return; }
    pg.appendChild(el('p', 'nnote', kind === 'farm' ? 'Walt takes produce and jars, cash from the tin.' : kind === 'gallery' ? 'Things you made, at gallery prices.' : 'Everything goes at the market.')); const tot = el('div', 'tot');
    const upd = () => { tot.textContent = 'Total: ' + G.price(rows.reduce((a, r) => a + (r.take || 0) * r.unit, 0)); };
    for (const r of rows) { r.take = r.from === 'basket' ? Math.max(0, r.n - (r.jar ? 1 : 2)) : 0; const row = el('div', 'nrow'), q = el('span', 'qty'), v = el('b', '', String(r.take));
      q.appendChild(btn('−', () => { r.take = Math.max(0, r.take - 1); v.textContent = r.take; upd(); }, 'chip')); q.appendChild(v); q.appendChild(btn('+', () => { r.take = Math.min(r.n, r.take + 1); v.textContent = r.take; upd(); }, 'chip'));
      row.appendChild(el('span', 'sp', `<b>${esc(r.name)}</b><small>${G.price(r.unit)} each · you have ${r.n}</small>`)); row.appendChild(q); pg.appendChild(row); }
    upd(); pg.appendChild(tot); pg.appendChild(btn('Sell', () => { const n = N.sell.sell(kind, rows); ui.close(); if (n) { ui.toast('Sold', `${G.price(n)} for things you grew, caught and made.`); ui.inner(SE.lines?.[kind] || ''); } }, 'btn primary'));
    ui.panel(kind === 'gallery' ? 'Show what you\'ve made' : 'Sell your basket', kind === 'farm' ? 'The farm stand' : kind === 'gallery' ? 'The Vanderhalte Gallery' : 'The market', body); }

  // ---- friends to stay at the cabin ----
  function askToStay() { const me = G.me(), CL = D.cabin?.lines || {}, ppl = Object.values(G.people).filter(p => p !== me && !p.extra && G.social.rel(p.id, me.id).met && (G.social.rel(p.id, me.id).f || 0) >= 0).sort((a, b) => (G.social.rel(b.id, me.id).f || 0) - (G.social.rel(a.id, me.id).f || 0)).slice(0, 12);
    if (!ppl.length) return ui.look(CL.guests || 'Friends to stay', 'You don\'t know anyone well enough yet to ask them up to the woods.', []);
    const body = el('div', 'nat'), pg = el('div', 'book'), chosen = new Set(); body.appendChild(pg); pg.appendChild(el('p', 'nnote', CL.inviteWho || 'Who?'));
    for (const p of ppl) { const row = el('div', 'nrow'), b = btn('Ask', () => { if (chosen.has(p.id)) chosen.delete(p.id); else if (chosen.size < 4) chosen.add(p.id); b.textContent = chosen.has(p.id) ? '✓ Asked' : 'Ask'; b.classList.toggle('primary', chosen.has(p.id)); }, 'btn'); row.appendChild(el('span', 'sp', `<b>${esc(p.short || p.name)}</b><small>${esc(G.social.status?.(p.id, me.id) || '')}</small>`)); row.appendChild(b); pg.appendChild(row); }
    const go = weekend => { if (!chosen.size) return; ui.close(); const r = N.cabin.askToStay([...chosen], weekend); ui.toast('Notes sent', `${r.length} ${r.length === 1 ? 'note' : 'notes'} up the lane. The answers will come.`); };
    pg.appendChild(btn(CL.night || 'Tonight', () => go(false), 'btn primary')); pg.appendChild(btn(CL.weekend || 'The weekend', () => go(true), 'btn'));
    ui.panel(CL.guests || 'Friends to stay', 'The cabin at Cedar Pond', body); }

  // ---- the bag: what you made can go home, be worn, go back to the pantry ----
  function decorate(node) { if (!(node instanceof HTMLElement) || node.closest?.('.bar,.needs,.hint,.inner,.toasts,.clock')) return; const inv = node.classList?.contains('inv') ? node : node.querySelector?.('.inv'); if (!inv) return; const bag = G.bag();
    inv.querySelectorAll('[data-i]').forEach(row => { const it = bag[+row.dataset.i], acts = row.querySelector('.acts'); if (!it || !acts || acts.querySelector('[data-nat]')) return;
      const add = (t, f) => { const b = el('button', 'chip', esc(t)); b.type = 'button'; b.dataset.nat = '1'; b.addEventListener('click', e => { e.stopPropagation(); f(); ui.close(); }); acts.insertBefore(b, acts.firstChild); };
      if (it.decor) add('Send it home', () => N.make.sendHome(it)); if (it.wear) add('Wear it', () => N.make.wear(it)); if (it.jar) add('Back to the pantry', () => N.make.jarIn(it)); }); }
  new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1 && !n.classList?.contains('nat-find') && n.className !== 'toast') decorate(n); }).observe(root, { childList: true, subtree: true });

  return { found, book, bench, preserves, sell, askToStay, tideCard };
}
