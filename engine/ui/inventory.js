// What you carry: what's in your hands, what's in your bag, your wallet, your closet and what's waiting at home. Open
// it with I or the Bag button. A thing in your hands stays there until you put it away (or hand it over). A dish can
// be set down on the nearest table, where it stays, on a plate, for anyone to eat: you later, or whoever comes past
// hungry. World-agnostic: items are whatever the shops, the larder and the story put in the bag.
import { TS, clamp, pick, esc, el, dist, strHash } from '../core/util.js';
import { drawDish } from './plating.js';

// things you can set a plate on, and how high their top is above the object's foot (world px)
const TOPS = { dining_table: 9, table: 13, coffee_table: 6, side_table: 14, desk: 18, counter: 17, bar: 18, booth: 13.5, island: 17, kitchen_island: 17, pastry_case: 17 };
// what each kind of thing looks like in your hands (the figure draws these)
export const HELD_ACT = { book: 'read', sketch: 'sketch', drink: 'drink', flowers: 'flowers', dish: 'dish', gift: 'gift', bags: 'shop', tea: 'tea' };

export function makeInventory(G, ui, root) {
  const S = G.state, me = () => G.me(), plates = () => (S.plates ||= []);
  const kindOf = it => it.kind === 'dish' ? 'dish' : it.flowers || it.id === 'flowers' ? 'flowers' : it.id === 'book' || it.book ? 'book' : 'gift';

  // ---- in your hands ----
  const hold = (k, name, item, mins) => { const p = me(); if (!p) return; p.held = { k, name, item: item || null, until: mins ? S.time + mins : 0 }; };
  const putAway = (quiet) => { const p = me(), h = p?.held; if (!h) return false; p.held = null;
    if (h.item && !G.bag().includes(h.item)) G.bag().push(h.item); /* it goes back in the bag */
    if (!quiet) ui.toast(h.item ? 'Back in your bag' : 'Put away', h.name); return true; };
  const take = it => { putAway(true); G.takeFromBag(it); hold(kindOf(it), it.name, it); ui.toast('In your hands', it.name); };

  // ---- a plate on a table ----
  function tableNear(p, r = 40) { const sc = G.scene(p.scene); if (!sc) return null; let best = null, bd = r;
    for (const o of sc.objects) { if (o.kind !== 'furniture' || TOPS[o.t] == null) continue; const w = (o.f.w || 1) * TS, d = (o.f.d || 1) * TS;
      const dx = Math.max(o.x - p.x, 0, p.x - (o.x + w)), dy = Math.max(o.y - d - (p.y - 6), 0, (p.y - 6) - o.y), dd = Math.hypot(dx, dy); if (dd < bd) { bd = dd; best = o; } }
    return best; }
  function approach(sc, o) { const f = o.f, w = f.w || 1, d = f.d || 1, free = (x, y) => x >= 0 && y >= 0 && x < sc.w && y < sc.h && !sc.solid[y][x];
    for (let i = 0; i < w; i++) for (const [x, y] of [[f.x + i, f.y + d], [f.x + i, f.y - 1]]) if (free(x, y)) return [x, y];
    for (let j = 0; j < d; j++) for (const [x, y] of [[f.x - 1, f.y + j], [f.x + w, f.y + j]]) if (free(x, y)) return [x, y]; return null; }
  function setOnTable(dish, quiet) { const p = me(), o = tableNear(p); if (!o) { if (!quiet) ui.toast('No table here', 'Find a table, a counter or a desk to set it on.'); return false; }
    const w = (o.f.w || 1) * TS, same = plates().filter(q => q.scene === p.scene && Math.abs(q.ty - o.y) < 1 && q.x >= o.x && q.x <= o.x + w);
    let x = clamp(p.x, o.x + 6, o.x + w - 6); for (let k = 0; k < 6 && same.some(q => Math.abs(q.x - x) < 9); k++) x = clamp(x + (k % 2 ? -1 : 1) * 10 * (k + 1), o.x + 6, o.x + w - 6);
    const sc = G.scene(p.scene), rid = String(dish.id || '').startsWith('dish:') ? dish.id.slice(5) : null;
    plates().push({ id: 'pl' + Date.now().toString(36) + Math.floor(Math.random() * 99), scene: p.scene, x, y: o.y - TOPS[o.t], ty: o.y, ap: approach(sc, o), name: dish.name, rid, food: dish.food || 40, q: dish.q ?? .5, by: p.id, at: S.time, drink: dish.drink || 0 });
    if (p.held?.item === dish) p.held = null; G.takeFromBag(dish); G.sound?.ui?.('chime');
    if (!quiet) ui.toast('On the table', `${dish.name}. It'll keep; anyone can have it.`); return true; }
  const plateLabel = pl => pl.name.replace(/^(a|an|the) /i, m => m.toLowerCase());
  function eatPlate(pl, p) { const i = plates().indexOf(pl); if (i < 0) return; plates().splice(i, 1); const cook = G.people[pl.by], mine = p.playing;
    G.feed?.(p, pl.food); if (!mine) p.food = clamp((p.food ?? 60) + pl.food, 0, 100); p.mood = clamp((p.mood ?? 60) + 4 + Math.round(pl.q * 6), 0, 100);
    if (mine) { S.time += 20; ui.inner(pl.by === p.id ? pick(['Still good. Better, maybe.', 'You eat it standing up, the way leftovers want to be eaten.']) : `${cap(plateLabel(pl))}${cook ? `, made by ${cook.short}` : ''}. ${pick(['Generous of them.', 'You eat every bite.'])}`); return; }
    if (cook && cook !== p) { G.social?.bump?.(p.id, cook.id, Math.round(2 + pl.q * 5)); G.memory?.note?.(p.id, 'fed'); }
    if (p.scene === G.here()) { G.emote?.(p, pl.q > .6 ? 'heart' : 'note', 2200); G.say?.(p, cook?.playing ? pick([`${cook.short}, did you make this?`, 'Whoever made this: thank you.', 'Oh, this is good.']) : pick(['Don\'t mind if I do.', 'Who left this here? Lucky me.', 'Mm.'])); } }
  const cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;

  // hungry people come over to a plate that's going spare; plates nobody touches go cold and are cleared after a day
  let acc = 0;
  function tick(dt) { acc += dt; if (acc < 1) return; acc = 0; { const p = me(); if (p?.held?.until && S.time > p.held.until) p.held = null; } /* a drink or a cup is finished */ const L = plates(); if (!L.length) return; const here = G.here(), now = performance.now();
    for (const pl of L.slice()) {
      if (S.time - pl.at > 26 * 60) { L.splice(L.indexOf(pl), 1); continue; }
      const sc = G.scene(pl.scene); if (!sc) continue;
      const ppl = Object.values(G.people).filter(p => p.scene === pl.scene && !p.playing && !p.extra && !p.hold && !p.follow && p.pose !== 'sleep' && !/work|sleep/.test(p.goal?.act || ''));
      const at = ppl.find(p => dist(p.x, p.y - 6, pl.x, pl.y) < 30 && (!p.moving || p._plate === pl.id)); if (at) { at._plate = null; at.approach = 0; eatPlate(pl, at); continue; }
      if (pl.scene !== here) { if (S.time - pl.at > 90 && ppl.length && Math.random() < .02) eatPlate(pl, pick(ppl)); continue; } /* off-screen: somebody gets to it eventually */
      if (S.time - pl.at < 12 || !pl.ap || ppl.some(p => p._plate === pl.id && p.approach > now)) continue; /* give it a moment, and one at a time */
      const hungry = ppl.filter(p => !p._plate && (p.food ?? 60) < 62 && dist(p.x, p.y, pl.x, pl.y) < 260).sort((a, b) => (a.food ?? 60) - (b.food ?? 60))[0];
      if (hungry && Math.random() < .25) { hungry._plate = pl.id; hungry.goal = { scene: pl.scene, x: pl.ap[0], y: pl.ap[1], pose: 'stand', act: 'eat', place: hungry.goal?.place, face: pl.ap[1] * TS > pl.ty ? 'up' : 'down' }; hungry.path = null; hungry.approach = now + 25000; } }
  }

  // drawing: a small plate with the dish on it, at the table's height (cached per dish)
  const pics = new Map();
  function pic(pl) { const k = (pl.rid || 'own') + ':' + strHash(pl.name) % 7; let c = pics.get(k); if (c) return c;
    c = document.createElement('canvas'); c.width = 72; c.height = 48; const g = c.getContext('2d');
    g.fillStyle = 'rgba(60,40,30,.22)'; g.beginPath(); g.ellipse(36, 28, 33, 17, 0, 0, 7); g.fill();
    const pg = g.createRadialGradient(30, 20, 2, 36, 25, 32); pg.addColorStop(0, '#ffffff'); pg.addColorStop(1, '#e8e2d8'); g.fillStyle = pg; g.beginPath(); g.ellipse(36, 25, 32, 17, 0, 0, 7); g.fill();
    g.strokeStyle = '#3e5a8e'; g.lineWidth = 1.6; g.beginPath(); g.ellipse(36, 25, 29, 15, 0, 0, 7); g.stroke();
    const r = pl.rid && (G.world.cooking?.recipes || []).find(x => x.id === pl.rid);
    g.save(); g.translate(36, 24); g.scale(1, .62); if (!(r?.plate && drawDish(g, r.plate, 0, 0, .3))) { const hue = strHash(pl.name) % 360;
      for (let i = 0; i < 4; i++) { g.fillStyle = `hsl(${(hue + i * 40) % 360},${45 + i * 8}%,${48 + i * 6}%)`; g.beginPath(); g.arc(-8 + i * 5, -2 + (i % 2) * 5, 9 - i, 0, 7); g.fill(); } }
    g.restore(); pics.set(k, c); return c; }
  G.venues?.drawers?.push((sc, list) => { for (const pl of plates()) if (pl.scene === sc.id) { const c = pic(pl); list.push({ x: pl.x, y: pl.ty, z: pl.ty + .7, drawPerson: ctx => ctx.drawImage(c, pl.x - 6, pl.y - 4.4, 12, 8) }); } });
  // tapping a table with a plate on it: eat it, or take it back
  G.venues?.claimers?.push((o, labelOnly) => { if (o.kind !== 'furniture' || TOPS[o.t] == null) return false; const w = (o.f?.w || 1) * TS;
    const pl = plates().find(q => q.scene === G.here() && q.ty === o.y && q.x >= o.x - 1 && q.x <= o.x + w + 1); if (!pl) return false;
    if (labelOnly) return `${cap(plateLabel(pl))} (on the table)`;
    ui.choose(cap(plateLabel(pl)), pl.by === me()?.id ? 'You left it here.' : `${G.people[pl.by]?.short || 'Somebody'} left it here.`, [
      { t: 'Eat it', f: () => eatPlate(pl, me()) },
      { t: 'Take it with you', f: () => { plates().splice(plates().indexOf(pl), 1); G.bag().push({ id: 'dish:' + (pl.rid || 'own'), name: pl.name, kind: 'dish', food: pl.food, q: pl.q, drink: pl.drink, desc: 'Off a plate on a table.' }); ui.toast('In your bag', pl.name); } },
      { t: 'Leave it', f: () => {} }]); return true; });

  // ---- the panel ----
  const CSS = `<style>
    .inv h3{display:flex;justify-content:space-between;align-items:baseline}
    .inv h3 small{font:italic 14px var(--f-body);color:var(--ink2)}
    .inv .hands{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 14px;border:1px solid var(--line);border-radius:14px;background:rgba(255,250,242,.7)}
    .inv .it{display:grid;grid-template-columns:1fr auto;gap:4px 12px;align-items:center;padding:9px 4px;border-bottom:1px solid var(--line)}
    .inv .it b{font:600 16px var(--f-display)} .inv .it small{display:block;color:var(--ink2);font-style:italic}
    .inv .acts{display:flex;flex-wrap:wrap;gap:6px;justify-content:flex-end}
    .inv .acts .chip{font-size:13px;padding:4px 11px}
    .inv .facts{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px}
    .inv .fact{padding:10px 12px;border:1px solid var(--line);border-radius:12px;background:rgba(255,255,255,.6)}
    .inv .fact b{display:block;font:600 18px var(--f-display)} .inv .fact small{color:var(--ink2)}
    .inv .empty{color:var(--ink2);font-style:italic;margin:6px 2px}
  </style>`;
  const ICON = { tea: '☕', book: '📖', flowers: '💐', dish: '🍽', gift: '🎁', drink: '🥂', sketch: '✎', bags: '🛍' };
  function nearby() { const p = me(); return G.peopleHere().filter(q => q !== p && !q.extra && q.def && dist(q.x, q.y, p.x, p.y) < 110).sort((a, b) => dist(a.x, a.y, p.x, p.y) - dist(b.x, b.y, p.x, p.y)); }
  function giveTo(it) { const ps = nearby(); if (!ps.length) return ui.toast('Nobody close enough', 'Walk up to someone first.');
    ui.choose(`Give ${it.name.replace(/^(A|An) /, m => m.toLowerCase())}`, 'To whom?', ps.slice(0, 6).map(q => ({ t: q.short || q.name, f: () => { if (me().held?.item === it) me().held = null; G.takeFromBag(it); G.social.giveGift(q, it); } })).concat([{ t: 'Not now', f: () => open() }])); }
  function readIt(it) { const p = me(); putAway(true); G.takeFromBag(it); hold('book', it.name, it); ui.close(); ui.fade(() => { S.time += 45; p.mood = clamp(p.mood + (it.book?.mood || 6), 0, 100); }, () => ui.inner(pick(it.book?.read || ['You lose an hour and don\'t miss it.', 'You read until the light changes.']))); }
  function eatIt(it) { const p = me(); if (p.held?.item === it) p.held = null; G.takeFromBag(it); ui.close();
    ui.fade(() => { S.time += 20; G.feed?.(p, it.food || 40); p.mood = clamp(p.mood + 6, 0, 100); if (it.drink) { p.drunk = Math.min(100, (p.drunk || 0) + it.drink); p.peak = Math.max(p.peak || 0, p.drunk); } }, () => ui.inner(`${it.name}. ${it.drink ? 'Down it goes.' : 'Made by hand, and better for it.'}`)); }
  function open() { const p = me(); if (!p) return; const body = el('div', 'inv'), bag = G.bag(), h = p.held;
    const table = tableNear(p), here = plates().filter(q => q.scene === p.scene && dist(q.x, q.y, p.x, p.y) < 90);
    const owned = (S.owned?.[p.id] || []).length, sc = G.scene(p.def.home?.scene), key = sc?.home ? (sc.home.building || sc.home.id) : null, stash = key ? (S.stash?.[key] || []).length : 0;
    const acts = (k, it) => { const L = [];
      if (k === 'book') L.push(['read', 'Read it'], ['hold', 'Hold it']);
      if (k === 'dish') L.push(['eat', it.drink ? 'Drink it' : 'Eat it'], ...(table ? [['table', 'Set it on the table']] : []), ['hold', 'Carry it']);
      if (k === 'flowers' || k === 'gift') L.push(['hold', k === 'flowers' ? 'Hold them' : 'Hold it']);
      L.push(['give', 'Give…'], ['drop', 'Leave it']); return L.map(([a, t]) => `<button class="chip" type="button" data-a2="${a}">${t}</button>`).join(''); };
    body.innerHTML = CSS + `<div class="hands">${h ? `<span>${ICON[h.k] || '•'} In your hands: <b>${esc(h.name)}</b></span><span class="acts">${h.item ? `<button class="chip" type="button" data-h="give">Give…</button>` : ''}${h.item?.kind === 'dish' && table ? `<button class="chip" type="button" data-h="table">Set it down</button>` : ''}<button class="chip" type="button" data-h="away">Put it away</button></span>` : `<span class="empty">Your hands are free.</span>`}</div>
      <h3>In your bag <small>${bag.length ? bag.length + (bag.length === 1 ? ' thing' : ' things') : 'empty'}</small></h3>
      <div class="bagl">${bag.length ? bag.map((it, i) => `<div class="it" data-i="${i}"><span>${ICON[kindOf(it)] || '•'} <b>${esc(it.name)}</b>${it.desc ? `<small>${esc(it.desc)}</small>` : ''}</span><span class="acts">${acts(kindOf(it), it)}</span></div>`).join('') : '<p class="empty">Nothing yet. Shops, the bookshop, the florist and your own kitchen will fill it.</p>'}</div>
      ${here.length ? `<h3>On the table here</h3>${here.map((q, i) => `<div class="it" data-pl="${i}"><span>🍽 <b>${esc(q.name)}</b><small>${q.by === p.id ? 'You left it here' : `Left by ${esc(G.people[q.by]?.short || 'somebody')}`}</small></span><span class="acts"><button class="chip" type="button" data-p2="eat">Eat it</button><button class="chip" type="button" data-p2="take">Take it</button></span></div>`).join('')}` : ''}
      <h3>Everything else</h3><div class="facts">
        <div class="fact"><small>Wallet</small><b>${esc(G.money ? G.money(p) : '$' + p.money)}</b></div>
        <div class="fact"><small>Closet</small><b>${owned} bought</b><small>${p.def.wardrobe?.length || 0} outfits in all</small></div>
        ${key ? `<div class="fact"><small>Waiting at home</small><b>${stash} ${stash === 1 ? 'piece' : 'pieces'}</b><small>in storage, for redecorating</small></div>` : ''}
      </div>`;
    ui.panel(`${p.short}'s things`, 'What you carry, and what you have.', body);
    body.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.h) { const a = b.dataset.h; if (a === 'away') { putAway(); open(); } else if (a === 'give') { const it = h.item; p.held = null; if (!bag.includes(it)) bag.push(it); giveTo(it); } else if (a === 'table') { const it = h.item; p.held = null; if (!bag.includes(it)) bag.push(it); setOnTable(it); open(); } return; }
      if (b.dataset.p2) { const pl = here[+b.closest('[data-pl]').dataset.pl]; if (b.dataset.p2 === 'eat') { ui.close(); eatPlate(pl, p); } else { plates().splice(plates().indexOf(pl), 1); bag.push({ id: 'dish:' + (pl.rid || 'own'), name: pl.name, kind: 'dish', food: pl.food, q: pl.q, drink: pl.drink, desc: 'Off a plate on a table.' }); open(); } return; }
      const row = b.closest('[data-i]'); if (!row) return; const it = bag[+row.dataset.i], a = b.dataset.a2; if (!it) return;
      if (a === 'read') readIt(it); else if (a === 'hold') { take(it); open(); } else if (a === 'eat') eatIt(it); else if (a === 'table') { setOnTable(it); open(); } else if (a === 'give') giveTo(it);
      else if (a === 'drop') ui.choose(`Leave ${it.name.replace(/^(A|An) /, m => m.toLowerCase())}?`, 'It\'s gone once you do.', [{ t: 'Leave it', f: () => { G.takeFromBag(it); ui.toast('Left behind', it.name); open(); } }, { t: 'Keep it', f: () => open() }]); });
  }

  // a Bag button beside the others, and I to open it
  { const btns = root.querySelector?.('.btns'); if (btns && !btns.querySelector('[data-inv]')) { const b = el('button', 'btn', 'Bag'); b.type = 'button'; b.dataset.inv = '1'; b.title = 'Your bag (I)'; b.addEventListener('click', () => open()); btns.insertBefore(b, btns.querySelector('[data-a="pause"]')); } }
  addEventListener('keydown', e => { if (e.code !== 'KeyI' || e.target?.closest?.('input,textarea,select') || e.ctrlKey || e.metaKey) return; if (ui.blocking()) { if (root.querySelector?.('.inv')) { e.preventDefault(); ui.close(); } return; } if (G.paused || G.build?.active?.()) return; e.preventDefault(); open(); });

  return { open, hold, putAway, take, setOnTable, tableNear, plates, tick, eatPlate };
}
