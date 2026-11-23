// A place of your own. Buy one that's for sale (world.venues.business.forSale), name it, set the prices and the hours,
// choose what it sells and who works there. Each day it takes money or loses it: how many come in depends on the season,
// the weather, the day of the week, the prices, the hours, the staff, its name about town, and how much time you spend
// there yourself. While you're there, it's open for real: your staff on the floor, regulars at the tables. The ledger
// keeps the last fortnight. Saved as state.biz[id] = { by, name, price, hours, staff, lines, rep, ledger, lastDay, here }.
import { clamp, pick, strHash, esc, el, fill } from '../core/util.js';

export function makeBusiness(G) {
  const { world, clock } = G, D = world.venues?.business || { forSale: {} }, V = G.venues, FS = D.forSale || {};
  const B = () => (G.state.biz ||= {});
  const ownedBy = id => B()[id] || null;
  const mineNow = () => Object.entries(B()).filter(([, b]) => b.by === G.me()?.id);
  const priceK = b => (D.prices.find(p => p[0] === b?.price) || D.prices[1])[2];
  const hoursOf = b => (D.hours.find(h => h[0] === b?.hours) || D.hours[1])[2];
  const words = D.words || {};
  // the venue a business is (its place id) -> its id
  const bizOfVenue = vid => Object.keys(FS).find(id => (FS[id].venue || id) === vid) || null;

  // ---- what the rest of the game asks ----
  G.venueHours = vid => { const id = bizOfVenue(vid), b = id && ownedBy(id); return G.hooks ? G.hooks.filter('hours', b ? hoursOf(b) : null, vid) : b ? hoursOf(b) : null; }; // HOOKS: FEEL shuts everything for a hurricane
  const nameOf = vid => { const id = bizOfVenue(vid), b = id && ownedBy(id); return b?.name || null; };
  const priceAt = vid => { const id = bizOfVenue(vid), b = id && ownedBy(id); return b ? priceK(b) : 1; };
  const busyAt = vid => { const id = bizOfVenue(vid), b = id && ownedBy(id); return b ? clamp(.5 + b.rep / 80, .4, 1.6) * (b.staff.length ? 1 : .5) : 1; };
  function sale(vid, amount, who) { const id = bizOfVenue(vid), b = id && ownedBy(id); if (!b || !amount) return; const t = today(b); t.floor = (t.floor || 0) + amount; if (who && !who.playing) { (t.who ||= []); if (!t.who.includes(who.id) && t.who.length < 8) t.who.push(who.id); } }
  const today = b => { const d = clock.dayIndex(); return ((b.days ||= {})[d] ||= {}); };

  // ---- buying, selling ----
  function offer(id) { const f = FS[id], me = G.me(), b = ownedBy(id);
    if (b) return b.by === me.id ? manage(id) : G.inner(`${G.people[b.by]?.short || 'Someone'} owns it now.`);
    G.ui.choose(f.name, `${f.seller} The asking price is ${G.price(f.price)}. Running it costs about ${G.price(f.upkeep)} a day before wages.`, [
      { t: `Buy it for ${G.price(f.price)}`, f: () => buy(id) }, { t: 'Not today', f: () => {} }]); }
  function buy(id) { const f = FS[id], me = G.me(); if (!G.state.cheats?.money && me.money < f.price) return G.toast('Not enough money', `${f.name} is ${G.price(f.price)}. You have ${G.money(me)}.`);
    if (!G.state.cheats?.money) me.money -= f.price;
    B()[id] = { by: me.id, name: f.name, price: 'fair', hours: f.hours || 'day', staff: (f.keep || []).filter(p => G.people[p]), lines: f.lines.slice(0, 4).map(l => l[0]), rep: 30, ledger: [], lastDay: clock.dayIndex(), bought: clock.dayIndex(), paid: f.price, days: {} };
    G.toast('It\'s yours', `${f.name}. The keys, a ledger, and a smell of coffee and floor polish.`); G.sound?.ui?.('chime'); me.mood = clamp(me.mood + 10, 0, 100); G.state.flags['owns_' + id] = 1;
    setTimeout(() => manage(id), 900); }
  function sell(id) { const b = ownedBy(id), f = FS[id], back = Math.round(f.price * clamp(.55 + b.rep / 400, .55, .85)); G.ui.choose(b.name, `A buyer offers ${G.price(back)}. Take it?`, [{ t: 'Sell', f: () => { G.me().money += back; delete B()[id]; G.toast('Sold', `${b.name}, for ${G.price(back)}.`); } }, { t: 'Keep it', f: () => manage(id) }]); }

  // ---- a day's trade ----
  const SEASON = { summer: 1.25, spring: .9, autumn: .8, winter: .55 };
  function settleDay(id, b, day) { const f = FS[id], owner = G.people[b.by]; if (!f || !owner) return;
    const rec = b.days?.[day] || {}, wk = ((day % 7) + 7) % 7, se = clock.seasonOn ? clock.seasonOn(day) : clock.season();
    const lines = f.lines.filter(l => b.lines.includes(l[0])), appeal = lines.reduce((a, l) => a + l[4], 0), pk = priceK(b), [h0, h1] = hoursOf(b), defH = (D.hours.find(h => h[0] === f.hours) || D.hours[1])[2];
    const staff = b.staff.map(p => G.people[p]).filter(Boolean), roleFit = p => (f.roles || []).includes(p.def.role) ? 1 : .65, quality = staff.length ? staff.reduce((a, p) => a + roleFit(p), 0) / staff.length : 0;
    const here = clamp((rec.here || 0) / 240, 0, 1), cover = clamp((staff.length + here * .8) / f.slots, .12, 1.1);
    const rnd = (strHash(id + day) % 1000) / 1000;
    const k = (SEASON[se] || 1) * (wk >= 5 ? 1.2 : 1) * Math.sqrt(clamp((h1 - h0) / (defH[1] - defH[0]), .3, 1.6)) * Math.pow(pk, -1.5) * Math.pow(cover, .75) * (.45 + b.rep / 90) * clamp(appeal / 3.2, .25, 1.4) * (.85 + rnd * .3);
    const cust = Math.round(f.footfall * k), avg = lines.length ? lines.reduce((a, l) => a + l[3] * l[4], 0) / appeal : 0, takings = Math.round(cust * avg * pk) + (rec.floor || 0);
    const goods = Math.round(cust * (lines.length ? lines.reduce((a, l) => a + l[2] * l[4], 0) / appeal : 0)), wages = staff.reduce((a, p) => a + wageOf(p, f), 0), cost = goods + wages + f.upkeep, net = takings - cost;
    owner.money += net; G.skills?.practise?.('business', 1 + here * 2, owner, true);
    const value = pk <= 1 ? 2 : -4 * (pk - 1) * 2.5, want = 40 + quality * 25 + here * 15 + Math.min(appeal, 4) * 4 + value;
    b.rep = clamp(b.rep + (want - b.rep) * .12 + (cust > f.footfall * .9 ? 1 : 0), 0, 100);
    const reg = (rec.who || []).filter(x => G.people[x]); const note = reg.length ? fill(pick(words.regular || ['{who} came in.']), { who: G.people[pick(reg)].short }) : cust > f.footfall ? words.busy : cust < f.footfall * .25 ? words.quiet : '';
    b.ledger.push({ day, cust, takings, goods, wages, upkeep: f.upkeep, net, note }); while (b.ledger.length > 14) b.ledger.shift(); }
  const wageOf = (p, f) => (f.roles || []).includes(p.def.role) ? 110 : 80;
  function settle() { const d0 = clock.dayIndex(); for (const [id, b] of Object.entries(B())) { let n = 0; while (b.lastDay < d0 && n++ < 28) { settleDay(id, b, b.lastDay); b.lastDay++; }
      if (b.lastDay < d0) b.lastDay = d0; for (const k in b.days || {}) if (+k < d0 - 2) delete b.days[k];
      const last = b.ledger[b.ledger.length - 1]; if (n && last && b.by === G.me()?.id && b._toldDay !== last.day) { b._toldDay = last.day; G.toast(fill(words.day || 'A day at {name}', { name: b.name }), `${last.cust} came in · ${last.net >= 0 ? 'made' : 'lost'} ${G.price(Math.abs(last.net))}`); } } }

  // ---- while you're there: your staff on the floor, people coming in ----
  let tickT = 0;
  function tick(dt) { const me = G.me(); if (!me) return; if ((tickT += dt) < 1) return; const step = tickT; tickT = 0; settle();
    for (const [id, b] of Object.entries(B())) { const f = FS[id], d = V.byId[f.venue || id]; if (!d) continue; const inHere = V.inside(d, me);
      if (inHere && b.by === me.id) { const t = today(b); t.here = (t.here || 0) + step * 1440 / ((G.state.settings.dayMinutes || 30) * 60); }
      if (me.scene !== d.scene || !V.openAt(d)) continue;
      for (const pid of b.staff) { const p = G.people[pid]; if (!p || p.playing || p.follow || (p.hold && p.hold !== 'venue') || /sleep/.test(G.routineNow(p).act)) continue; p._vstaff = d.id;
        if (p.scene !== d.scene) { const ent = G.entranceTo(d.scene); if (!ent) continue; p.scene = d.scene; p.x = ent[0] * 16 + 8; p.y = ent[1] * 16 + 12; p.route = null; p.path = null; p.transitUntil = 0; }
        if (!p.hold && !p.moving) { const st = V.passTile(d) || G.entranceTo(d.scene); if (st) V.walk(p, st, () => {}, d); } } } }

  // ---- the book: running it ----
  const repWord = r => (words.rep || [])[Math.min(4, Math.floor(r / 20))] || '';
  function manage(id) { const b = ownedBy(id), f = FS[id]; if (!b) return offer(id); const body = el('div', '');
    const draw = () => { const L = b.ledger.slice(-7), tot = L.reduce((a, x) => a + x.net, 0), cust = L.reduce((a, x) => a + x.cust, 0), staff = b.staff.map(p => G.people[p]).filter(Boolean);
      const taken = new Set([...Object.values(world.venues?.jobs || {}).map(j => j.boss), ...Object.values(world.venues?.stores || {}).flatMap(st => st.keeper?.ids || []), ...Object.values(B()).flatMap(x => x.staff)]);
      const cands = Object.values(G.people).filter(p => !p.core && !p.playing && !taken.has(p.id) && !/owner|runs |owns /i.test(p.def.title || '') && (p.def.age || 30) >= 16 && (f.roles || []).includes(p.def.role)).slice(0, 8);
      body.innerHTML = `<p style="margin:0 0 6px"><input class="name" value="${esc(b.name)}" aria-label="Its name" maxlength="40"></p>
        <div class="stat"><div><b>${esc(repWord(b.rep))}</b><small>its name about town</small></div><div><b class="${tot < 0 ? 'neg' : ''}">${tot < 0 ? '−' : ''}${G.price(Math.abs(tot))}</b><small>this week</small></div><div><b>${cust}</b><small>came in this week</small></div></div>
        <h3>Prices</h3><div class="vn-chips" data-g="price">${D.prices.map(p => `<button type="button" data-v="${p[0]}" class="${b.price === p[0] ? 'on' : ''}">${esc(p[1])}</button>`).join('')}</div>
        <h3>Hours</h3><div class="vn-chips" data-g="hours">${D.hours.map(h => `<button type="button" data-v="${h[0]}" class="${b.hours === h[0] ? 'on' : ''}">${esc(h[1])}</button>`).join('')}</div>
        <h3>What it sells</h3><div class="vn-chips" data-g="lines">${f.lines.map(l => `<button type="button" data-v="${l[0]}" class="${b.lines.includes(l[0]) ? 'on' : ''}">${esc(l[1])} · ${G.price(l[3] * priceK(b))}</button>`).join('')}</div>
        <h3>Staff <small style="font:italic 14px var(--f-body)">(${staff.length} of ${f.slots})</small></h3><div class="vn-chips" data-g="staff">${staff.map(p => `<button type="button" data-v="${p.id}" class="on" title="Let go">${esc(p.short)} · ${G.price(wageOf(p, f))} a day ✕</button>`).join('')}${staff.length < f.slots ? cands.map(p => `<button type="button" data-hire="${p.id}">Hire ${esc(p.short)}, ${esc(p.def.title || p.def.role)}</button>`).join('') : ''}</div>
        <h3>The ledger</h3>${L.length ? `<table class="ledger"><tr><th>Day</th><th>In</th><th>Takings</th><th>Costs</th><th>Wages</th><th>Net</th></tr>${L.map(x => `<tr><td>${esc(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'][((x.day % 7) + 7) % 7])}${x.note ? `<br><small style="color:var(--ink2);font-style:italic">${esc(x.note)}</small>` : ''}</td><td>${x.cust}</td><td>${G.price(x.takings)}</td><td>${G.price(x.goods + x.upkeep)}</td><td>${G.price(x.wages)}</td><td class="${x.net < 0 ? 'neg' : ''}">${x.net < 0 ? '−' : ''}${G.price(Math.abs(x.net))}</td></tr>`).join('')}</table>` : '<p class="sub">The first day\'s takings come in tomorrow morning. Spend time here and it does better.</p>'}
        <p style="margin-top:14px;display:flex;gap:8px;flex-wrap:wrap"><button class="btn" type="button" data-sell>Sell it</button></p>`;
      body.querySelector('.name').addEventListener('change', e => { b.name = (e.target.value || f.name).trim().slice(0, 40) || f.name; });
      body.querySelectorAll('[data-g="price"] [data-v]').forEach(x => x.addEventListener('click', () => { b.price = x.dataset.v; draw(); }));
      body.querySelectorAll('[data-g="hours"] [data-v]').forEach(x => x.addEventListener('click', () => { b.hours = x.dataset.v; draw(); }));
      body.querySelectorAll('[data-g="lines"] [data-v]').forEach(x => x.addEventListener('click', () => { const v = x.dataset.v; if (b.lines.includes(v)) { if (b.lines.length > 1) b.lines = b.lines.filter(q => q !== v); } else b.lines.push(v); draw(); }));
      body.querySelectorAll('[data-g="staff"] [data-v]').forEach(x => x.addEventListener('click', () => { b.staff = b.staff.filter(q => q !== x.dataset.v); const p = G.people[x.dataset.v]; if (p) { p._vstaff = null; V.release(p); G.social.bump(p.id, G.me().id, -3); } draw(); }));
      body.querySelectorAll('[data-hire]').forEach(x => x.addEventListener('click', () => { const p = G.people[x.dataset.hire]; if (b.staff.length < f.slots) { b.staff.push(p.id); G.social.bump(p.id, G.me().id, 4); G.toast('Hired', `${p.short} starts tomorrow. Or today, if you're there.`); } draw(); }));
      body.querySelector('[data-sell]').addEventListener('click', () => sell(id)); };
    draw(); const since = clock.dayIndex() - b.bought; G.venueUI.panel(b.name, `Yours ${since <= 0 ? 'since this morning' : since === 1 ? 'since yesterday' : since < 7 ? 'since ' + ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'][((b.bought % 7) + 7) % 7] : 'for ' + Math.round(since / 7) + ' week' + (since >= 14 ? 's' : '')} · bought for ${G.price(b.paid)}`, body); }

  // ---- the chip, at a place that's for sale or yours ----
  G.venueUI?.providers.push(d => { if (!d) return null; const id = bizOfVenue(d.id); if (!id) return null; const b = ownedBy(id), me = G.me();
    if (b && b.by === me.id) return { acts: [{ t: 'Run the place', f: () => manage(id) }] };
    if (!b) return { acts: [{ t: 'For sale…', f: () => offer(id) }] }; return null; });
  // ---- the diary: what's yours ----
  function diary(pane) { const list = mineNow(); if (!list.length) return; const box = el('div', ''); box.innerHTML = `<h3>What's yours</h3><div class="list">${list.map(([id, b]) => { const L = b.ledger.slice(-7), t = L.reduce((a, x) => a + x.net, 0); return `<button class="row" type="button" data-b="${id}"><span><b>${esc(b.name)}</b><br><small>${esc(repWord(b.rep))} · ${t < 0 ? 'lost' : 'made'} ${G.price(Math.abs(t))} this week</small></span><small>The ledger</small></button>`; }).join('')}</div>`;
    box.querySelectorAll('[data-b]').forEach(x => x.addEventListener('click', () => manage(x.dataset.b))); pane.appendChild(box); }
  return { forSale: FS, owned: ownedBy, mine: mineNow, offer, buy, sell, manage, settle, tick, nameOf, priceAt, busyAt, sale, diary, settleDay };
}
