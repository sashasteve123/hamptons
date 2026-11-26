// Things to actually play (GAMES), where they belong, each one optional (the quick way is always still there), short,
// forgiving and scored softly: a rally on a grass court (a 'tennis_court' prop), croquet (a 'croquet' prop), dancing in
// time on any dance floor (to the beat of what's playing: sound.pulse()), a cocktail at the bar cart or behind a bar you
// work at, the helm of the sailboat (trim, wind shifts, tacks, the mark: FEEL's boat and NIGHTS' race), plating a dish
// (the cook's counter, or a shift in a restaurant kitchen: a job whose loop is 'plate'). What it gives: the skill, your
// mood, the person with you (warmer, a line in their own voice, a memory when it was lovely), a word in the town, tips.
// And a party at home: set the table (cloth, china, candles, flowers, the music) and seat the guests; over dinner the
// neighbours you chose warm to each other or spark a scene (drama.stage, seated where they are), the table is noticed,
// and the verdict hears about it (host.js asks hostBonus; ui/skills.js asks verdictRows).
// World data: world.games (worlds/hamptons/data/games.js). Saved: state.games = { n: { id: plays }, best: { id: 0..1 } };
// a party's table and seating live on the party (state.host.events[].table).
import { clamp, pick, fill, chance, dist, esc, TS } from '../core/util.js';
import { tileOf } from '../world/path.js';

export function makeGames(G, U) {
  const { world, clock } = G, D = world.games || {}, st = () => G.state, me = () => G.me(), P = id => G.people[id];
  const S = () => (st().games ||= { n: {}, best: {} });
  { const M = (world.lines.memory ||= {}); for (const k in D.memory || {}) M[k] ||= D.memory[k]; }
  const band = s => (s >= .72 ? 'lovely' : s >= .45 ? 'good' : 'gentle');
  const day = () => { const h = clock.hour(); return h >= 6.5 && h < 19.75 && (G.weatherNow?.rain ?? 0) < .5; };
  const sk = (id, p = me()) => G.skills?.level(p, id) || 0;
  const bump0 = (p, k, v) => { p[k] = clamp((p[k] ?? 70) + v, 0, 100); };
  const free = p => p && !p.playing && !p.extra && !p.hold && p.pose !== 'sleep' && !/work|sleep|lifeguard|shoot|study/.test(p.goal?.act || '');

  // ---- who you're with: whoever follows you, or someone you know close by ----
  function company(r = 6 * TS, n = 3) { const m = me(); if (!m) return [];
    const fol = G.peopleHere().filter(p => p.follow === m.id && !p.extra);
    const near = G.peopleHere().filter(p => p !== m && p.follow !== m.id && free(p) && dist(p.x, p.y, m.x, m.y) < r && G.social.rel(p.id, m.id).met && G.social.rel(p.id, m.id).f > -20).sort((a, b) => dist(a.x, a.y, m.x, m.y) - dist(b.x, b.y, m.x, m.y));
    return [...fol, ...near].slice(0, n); }

  // ---- what the person with you says: their own words for this game, then for any, then the town's ----
  function reactLine(p, id, b) { const R = D.react || {}, v = p && R.voices?.[p.id]; const L = v?.[id]?.[b] || v?.any?.[b] || R.generic?.[id]?.[b]; return L ? fill(pick(L), { name: me().short, who: p?.short || '' }) : ''; }

  // ---- after a game: what it gives, and the end card ----
  function reward(id, res, ctx = {}) {
    const g = D[id] || {}, m = me(); if (!m) return null;
    if (res.skipped) { try { ctx.quick?.(); } catch (e) { console.warn(e); } return null; }
    const s = clamp(res.score ?? 0, 0, 1), b = band(s), p = ctx.partner || null, grew = [], skill = ctx.skill || g.skill;
    const s0 = S(); s0.n[id] = (s0.n[id] || 0) + 1; s0.best[id] = Math.max(s0.best[id] || 0, Math.round(s * 100) / 100);
    if (skill && G.skills) { const L0 = sk(skill); G.skills.practise(skill, (ctx.practise ?? 3) * (.55 + s)); grew.push(fill(D.grew?.skill || '{skill}', { skill: G.skills.by[skill]?.n || skill }) + (sk(skill) > L0 ? ' ✦' : '')); }
    for (const [k, n] of Object.entries(g.also || {})) G.skills?.practise(k, n * (.5 + s), m, true);
    bump0(m, 'mood', 3 + s * 9); if (!ctx.noTime && g.mins) st().time += Math.round(g.mins * (ctx.minsK ?? 1));
    if (g.energy) bump0(m, 'energy', -g.energy);
    let say = '';
    if (p && !p.playing && P(p.id)) {
      const R = G.social.rel(p.id, m.id), romantic = R.r >= 15 || R.dating;
      G.social.bump(p.id, m.id, 2 + s * 5 + (b === 'lovely' ? 2 : 0), romantic ? 1 + s * 2 : 0); bump0(p, 'mood', 3 + s * 6);
      grew.push(fill(romantic && s > .5 ? D.grew?.closer || '{who}' : D.grew?.warmer || '{who}', { who: p.short }));
      if (b === 'lovely') G.memory?.note(p.id, 'played', { place: G.placeName() });
      if (ctx.practisePartner && skill) G.skills?.practise(skill, 1.5, p, true);
      say = ctx.say || reactLine(p, ctx.react || id, b);
      if (say && p.scene === m.scene) setTimeout(() => { G.say(p, say); G.emote(p, b === 'lovely' ? 'heart' : b === 'good' ? 'smile' : 'note', 2400); }, 600);
      G.friends?.shared?.(p, id, b !== 'lovely'); // FRIENDS: a thing done together
    }
    if (b === 'lovely' && g.rep && G.arcs?.repAdd) { const watch = G.peopleHere().filter(q => q !== m && !q.extra && dist(q.x, q.y, m.x, m.y) < 10 * TS); if (watch.length >= 2 || p) { G.arcs.repAdd(g.rep, { who: [p?.id, ...watch.map(q => q.id)].filter(Boolean) }); grew.push(D.grew?.rep || 'Noticed'); } }
    if (ctx.tips) grew.push(fill(D.grew?.tips || 'Tips · {money}', { money: G.price(ctx.tips) }));
    if (s > .55) grew.push(D.grew?.mood || 'Your mood · lifted');
    try { ctx.after?.(s, b); } catch (e) { console.warn(e); }
    return { band: b, title: D.bands?.[b] || b, line: ctx.line || g.end?.[b] || '', who: p, say, grew, done: D.done, again: ctx.again === false ? null : () => play(id, ctx), againText: D.again };
  }

  // ---- open a game ----
  function play(id, ctx = {}) {
    const g = D[id]; if (!g || !U?.games?.[id]) return false; G.ui.close?.();
    const c = { ...ctx, where: ctx.where || g.where || G.placeName(), skipText: D.skip || 'Skip', level: sk(ctx.skill || g.skill), plevel: ctx.partner ? sk(ctx.skill || g.skill, ctx.partner) : null, data: g, words: D };
    if (c.partner && !c.partner.playing) { c.partner.approach = performance.now() + 120000; c.partner.greeted = true; const m = me(); c.partner.face = c.partner.x > m.x ? 'left' : 'right'; }
    U.open(U.games[id], c, res => { if (c.partner) c.partner.approach = 0; return reward(id, res, c); });
    return true;
  }

  // ---- the quick ways (Skip does the thing the old way) ----
  const restQ = (mins, fx, line) => G.ui.fade(() => { st().time += mins; fx?.(me()); }, () => line && G.ui.inner(line));
  const courtQuick = (o, p) => () => { const items = G.skills?.menu?.(o, []) || []; const it = p ? items.find(x => x.t.includes(p.short)) : items.find(x => /serve/i.test(x.t)); it?.f(); };

  // ---- the things' menus: the court, the hoops, the bar cart ----
  G.on('menu', (items, o) => {
    const m = me(); if (!m || !o) return; const out = [...(items || [])];
    if ((D.tennis?.props || []).includes(o.t)) { const w = D.tennis.menu || {};
      const ps = company(9 * TS, 2); for (const p of ps) out.unshift({ t: fill(w.with || 'Rally with {who}…', { who: p.short }), f: () => day() ? play('tennis', { partner: p, quick: courtQuick(o, p), practisePartner: true }) : G.ui.inner(D.tennis.dark || 'Too dark.') });
      if (!ps.length) out.unshift({ t: w.alone || 'Hit a few…', f: () => day() ? play('tennis', { partner: null, pro: D.tennis.pro, quick: courtQuick(o, null) }) : G.ui.inner(D.tennis.dark || 'Too dark.') });
      return out; }
    if ((D.croquet?.props || []).includes(o.t)) { const w = D.croquet.menu || {}, ps = company(10 * TS, 2);
      const quick = p => () => restQ(45, m2 => { bump0(m2, 'mood', 6); if (p) G.social.bump(p.id, m2.id, 3); G.skills?.practise('fitness', 1); }, p ? `An hour on the lawn with ${p.short}, the click of the balls, tea after.` : 'You knock a ball round the hoops in the long light. Very calming.');
      for (const p of ps) out.unshift({ t: fill(w.with || 'Croquet with {who}…', { who: p.short }), f: () => day() ? play('croquet', { partner: p, quick: quick(p), practisePartner: true }) : G.ui.inner(D.tennis?.dark || 'Too dark.') });
      if (!ps.length) out.unshift({ t: w.alone || 'Croquet…', f: () => day() ? play('croquet', { partner: null, quick: quick(null) }) : G.ui.inner(D.tennis?.dark || 'Too dark.') });
      return out; }
    if (o.use === 'drink' && !G.venueHere?.() && D.cocktail) { const ps = company(5 * TS, 1), p = ps[0], w = D.cocktail.menu || {};
      out.splice(1, 0, { t: p ? fill(w.for || 'Mix something for {who}…', { who: p.short }) : w.home || 'Mix a cocktail…', f: () => cocktail({ partner: p || null }) });
      return out; }
    if (o.t === 'dining_table' && G.host && D.table) { const ev = myParty(); if (ev && U?.table) { out.unshift({ t: D.table.menu || 'Set the table…', f: () => U.table(ev) }); return out; } }
  }, { name: 'games' });
  function cocktail(ctx) { const m = me(); return play('cocktail', { ...ctx, quick: () => G.drinkThis?.({ name: 'a glass of something from the bar cart', strength: 14 }),
    after: (s, b) => { const r = ctx.recipe || U.lastRecipe?.(); const strength = Math.round((r?.strength || 12) * (.8 + s * .3)); if (ctx.partner && !ctx.partner.playing) { const p = ctx.partner; p.drunk = clamp((p.drunk || 0) + strength * .8, 0, 100); p.peak = Math.max(p.peak || 0, p.drunk); }
      if (!ctx.work) G.drinkThis?.({ name: (r?.n || 'a cocktail').replace(/^an? /i, w => w.toLowerCase()), strength }); if (G.host?.live?.()?.host === m.id) G.host.noteDrinks?.(sk('mixology')); } }); }

  // ---- the dance floor: E there just dances (no game); E again while dancing offers the game. Talking to someone there:
  // "Ask them to dance" (social.js) just dances with them, and "Dance in time with {who}…" is the game ----
  const idleHere = () => { const t = G.targetNow?.(); return !t || t.decor || t.obj?.overhead; };
  function danceMenu(partner) { const m = me(), w = D.dance?.menu || {}, style = G.sound?.style?.() || null, sw = D.dance?.styles?.[style] || 'playing';
    G.ui.choose(w.title || 'The floor', fill(w.text || 'Dance?', { style: sw }), [
      { t: w.keep || 'Keep dancing', f: () => {} },
      { t: partner ? fill(w.withGame || 'Dance in time with {who}…', { who: partner.short }) : w.play || 'Dance in time…', f: () => dance(partner) },
      { t: w.stop || 'Stop dancing', f: () => { m.pose = 'stand'; } }]); }
  // just dance, with someone if you like: no game
  function danceWith(npc) { const m = me(); if (!m) return; G.danceNow?.(); m.pose = 'dance'; m.sitting = false;
    if (npc && !npc.playing && npc.pose !== 'sleep') { npc.pose = 'dance'; npc.sitting = false; G.pair?.(m, npc, 'dance', 7000); G.romance?.seen?.(npc, 'dance'); G.social?.bump?.(npc.id, m.id, 1.5); } }
  function dance(partner) { const m = me(), style = G.sound?.style?.() || null, hostEv = G.host?.live?.(), partyHere = !!G.partyPlace?.() && G.places[G.partyPlace()]?.scene === m.scene;
    const mood = G.scene(m.scene)?.outdoor ? 'garden' : hostEv?.host === m.id && G.host.atVenue(hostEv) ? 'home' : partyHere ? 'party' : 'club';
    return play('dance', { partner: partner || company(4 * TS, 1).find(p => p.pose === 'dance' || p.follow === m.id) || null, style, mood, quick: () => G.danceNow?.(),
      after: (s) => { m.pose = 'dance'; m.sitting = false; if (partner && !partner.playing) { partner.pose = 'dance'; G.pair?.(m, partner, 'dance', 6000); G.romance?.seen?.(partner, 'dance'); } if (s >= .72) G.host?.noteMoment?.('dance', 8); } }); }
  G.on('act', () => { const m = me(); if (!m || !D.dance || !idleHere() || m.pose === 'swim' || m.sitting || G.feel?.sailing?.() || G.feel?.driving?.()) return false;
    const ev = G.host?.live?.(); if (ev && ev.host === m.id && G.host.atVenue(ev)) return false; // your own party: its menu first
    if (!G.danceHere?.()) return false; if (m.pose === 'dance') danceMenu(null); else danceWith(null); return true; }, { priority: 11, name: 'games:dance' });
  G.on('hint', text => { const m = me(); return !text && D.dance && m?.pose === 'dance' && !m.moving && !G.ui.blocking() && G.danceHere?.() ? (D.dance.menu?.play || 'Dance in time…') : text; }, { priority: 9, name: 'games:dance-hint' }); // dancing already: E for the game
  G.on('talkMenu', c => { const npc = c.npc, m = me(); if (!npc || npc.extra || !D.dance || !G.danceHere?.() || npc.pose === 'sleep' || npc.scene !== m?.scene || dist(npc.x, npc.y, m.x, m.y) > 6 * TS) return; // face to face, not down the line
    (c.choices ||= []).splice(Math.max(0, c.choices.length - 1), 0, { t: fill(D.dance.menu?.withGame || 'Dance in time with {who}…', { who: npc.short }), f: () => { G.ui.close(); dance(npc); } }); }, { priority: 2, name: 'games:dance' });

  // ---- work: behind the bar, in the kitchen ----
  const jobGame = () => { const s = G.work?.current?.(); return s && D.work?.[s.id] ? { s, id: D.work[s.id] } : null; };
  G.venueUI?.providers.push(() => { const J = jobGame(); if (!J) return null; const { s, id } = J;
    if (id === 'cocktail') return { acts: [{ t: D.cocktail?.menu?.work || 'Mix the next order…', p: 1, f: () => workCocktail(s) }] };
    if (id === 'plate') return { acts: [{ t: D.plate?.work?.next || 'Plate the next order…', p: 1, f: () => workPlate(s) }] };
    return null; });
  function workCocktail(s) { const R = D.cocktail.recipes || [], r = pick(R);
    play('cocktail', { work: s, recipe: r, again: false, noTime: true, quick: () => { s.done++; }, after: (sc) => { s.done++; const [lo, hi] = D.cocktail.tips || [3, 15], tip = Math.round(lo + (hi - lo) * sc * sc); s.tips = (s.tips || 0) + tip; } }); }
  function workPlate(s) { const W2 = D.plate?.work || {}; G.ui.inner(pick(W2.orders || ['An order.']));
    plate({ work: s, name: pick(G.venues?.menuOf?.(s.j.venue)?.filter?.(i => i.kind !== 'drink')?.map?.(i => i.n) || []) || 'The order', done: sc => { s.done++; if (sc >= .7) G.social.bump(s.j.boss, me().id, 1); setTimeout(() => G.ui.inner(W2.done || ''), 900); } }); }
  if (G.work?.LOOPS) G.work.LOOPS.plate = { // a kitchen shift: orders, each plated by you (or "work the rest of the shift")
    start(s) { s.goal = Math.min(s.goal, 4); setTimeout(() => G.ui.toast(D.plate?.title || 'Plating', D.plate?.work?.next || ''), 1500); },
    tick(s) { if (s.done >= s.goal && !s.offered) { s.offered = 1; G.ui.choose(s.j.name, 'The tickets slow down. The rest of the shift is wiping down and the staff meal.', [{ t: 'Work the rest of the shift', f: () => G.work.finish(true) }, { t: 'Keep going a while', f: () => { s.goal += 2; s.offered = 0; } }]); } },
    draw() {}, label: s => `${s.done} of ${s.goal} orders plated` };

  // ---- plating: from the cook's counter (ui/cook.js), or a kitchen shift ----
  function plate(o) { // o: { name, draw(g, x, y, s), sauce, done(boost or score), work }
    return play('plate', { partner: o.work ? null : company(5 * TS, 1)[0] || null, dish: o, noTime: !!o.work, again: false, quick: () => o.done?.(0),
      after: (s) => { o.done?.(o.work ? s : Math.round(s * .16 * 100) / 100); } }); }

  // ================================================================ the helm
  const HE = D.helm || {}; let H = null, shift = 0, shiftTo = 0, shiftT = 0;
  const wrap = a => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
  function helmTick(dt) {
    const B = G.feel?.sailing?.(); if (!B) { if (H) helmEnd(); shift += (0 - shift) * Math.min(1, dt); return; }
    if (!H) { H = { B, t: 0, trim: .5, auto: true, manual: 0, good: 0, tacks: 0, goodTacks: 0, marks: 0, tight: 0, said: {}, side: 0, tackT: 0, next: G.feel.racing?.()?.me?.next ?? 0, race: !!G.feel.racing?.(), call: '', callT: 0 }; shiftT = 12 + Math.random() * 10; U?.helm?.show(true); }
    H.t += dt; const wf = (B.windTo ?? 0) - Math.PI, th = Math.abs(wrap(B.h - wf)), ideal = clamp((th - .62) / (Math.PI - .62), 0, 1);
    H.ideal = ideal; H.th = th; H.wind = wf;
    if (H.auto) H.trim += (clamp(ideal * .85 + .06, 0, 1) - H.trim) * Math.min(1, dt * 1.2);
    const err = Math.abs(H.trim - ideal), k = H.auto ? .95 : .74 + .32 * Math.max(0, 1 - err * 2.4); B.trimK = B.anchored ? 1 : k; H.k = k; H.err = err;
    if (!H.auto && !B.anchored && B.v > 4) { H.manual += dt; if (k >= .98) H.good += dt; }
    // the wind shifts now and then: a header or a lift
    if (!B.anchored && (shiftT -= dt) <= 0) { const [a, b] = HE.shiftEvery || [24, 46], [lo, hi] = HE.shift || [10, 24]; shiftT = a + Math.random() * (b - a); const was = shiftTo; shiftTo = (Math.random() < .5 ? -1 : 1) * (lo + Math.random() * (hi - lo)); if (Math.abs(shiftTo - was) < 6) shiftTo = -shiftTo;
      const nwf = wf + (shiftTo - shift) * Math.PI / 180, nth = Math.abs(wrap(B.h - nwf)); call(nth < th ? 'header' : 'lift'); }
    shift += (shiftTo - shift) * Math.min(1, dt * .5);
    // tacks: the bow through the wind
    const side = Math.sign(wrap(B.h - wf)) || 1; if (H.side && side !== H.side && th < 1.3) { H.tacks++; H.tackT = H.t; H.tackV = B.v; } H.side = side;
    if (H.tackT && H.t - H.tackT > 3.5) { H.tackT = 0; if (B.v > 24) { H.goodTacks++; call('tack'); } else call('slow'); }
    if (!H.auto && B.v > 8 && H.t - (H.trimSaid || 0) > 14) { if (err > .42) { H.trimSaid = H.t; call(H.trim < ideal ? 'stall' : 'luff'); } else if (k > 1.02 && !H.said.trim) { H.said.trim = 1; call('trim'); } }
    // the mark
    const R = G.feel.racing?.(); if (R) { H.race = true; const nx = R.me?.next ?? 0; if (nx > H.next) { const mk = R.marks?.[nx - 1]; const d = mk ? Math.hypot(B.x - mk[0], B.y - mk[1]) : 99; H.marks++; if (d < 28) { H.tight++; call('mark'); } else call('wide'); H.next = nx; } if (R.done && H.rank == null) { const rk = R.finish?.indexOf?.(me()); H.rank = rk >= 0 ? rk + 1 : null; H.of = (R.boats?.length || 0) + 1; } }
    if (H.callT && H.t > H.callT) { H.call = ''; H.callT = 0; }
    U?.helm?.update(H, B);
  }
  function call(k) { const L = HE.calls?.[k]; if (!L || !H) return; H.call = pick(L); H.callT = H.t + 4.5; G.sound?.ui?.(k === 'header' || k === 'lift' ? 'note' : 'click'); }
  function helmEnd() { const h = H; H = null; shift = 0; shiftTo = 0; U?.helm?.show(false); if (!h || (h.manual < 15 && !h.race)) return; // a sail trimmed by hand for a while, or a race
    const trimS = h.manual > 0 ? h.good / h.manual : .6, tackS = h.tacks ? h.goodTacks / h.tacks : .6, raceS = h.rank ? 1 - (h.rank - 1) / Math.max(1, (h.of || 4) - 1) : null, markS = h.marks ? h.tight / h.marks : .5;
    const s = raceS != null ? raceS * .45 + trimS * .25 + tackS * .15 + markS * .15 : trimS * .55 + tackS * .3 + (h.manual > 60 ? .15 : .05);
    const crew = (h.B?.crew || []).map(c => c.p).filter(p => p && p !== me())[0] || null, b = band(s);
    const line = crew ? fill(pick(HE.crew?.[b] || ['']), { who: crew.short }) : '';
    setTimeout(() => { if (G.ui.blocking()) return; U.card(D.helm?.title || 'At the helm', { band: b, title: D.bands?.[b], line: (HE.end?.[b] || '') + (line ? ' ' + line : '') }, () => reward('helm', { score: s }, { partner: crew, skill: 'sailing', noTime: true, again: false, practise: 3 })); }, 1800); }
  const helm = { trim: v => { if (!H) return; H.auto = false; H.trim = clamp(v, 0, 1); }, nudge: d => { if (!H) return; H.auto = false; H.trim = clamp(H.trim + d, 0, 1); }, auto: on => { if (H) H.auto = on; }, state: () => H };
  addEventListener('keydown', e => { if (!H || G.ui.blocking() || e.repeat && false) return; if (e.code === 'KeyQ') helm.nudge(-.06); else if (e.code === 'KeyZ') helm.nudge(.06); });

  // ================================================================ the table and the seating (a party at home)
  const TB = D.table || {};
  const myParty = () => { const H2 = G.host; if (!H2) return null; const m = me(), ev = (H2.live() || H2.next()); if (!ev || ev.host !== m.id) return null; const k = H2.kindOf(ev.kind); if (!k?.seated || ev.where !== 'in') return null; if (!H2.live() && ev.at - clock.time > 60 * 30) return null; return ev; };
  const coming = ev => ev.guests.filter(g => g.yes && (g.replyAt <= clock.time || G.host.live() === ev)).map(g => g.id);
  const tableOf = ev => (ev.table ||= { cloth: null, china: null, candles: null, flowers: null, seats: {} });
  function seatOf(ev, id, n) { const T = ev.table; if (!T?.seats || !Object.keys(T.seats).length) return null; const taken = new Set();
    for (const [k, v] of Object.entries(T.seats)) { if (+k < n) taken.add(+k); if (v === id && +k < n) return +k; }
    const rest = ev.guests.filter(g => g.comes && g.yes && !Object.values(T.seats).includes(g.id)).map(g => g.id), j = rest.indexOf(id); if (j < 0) return null;
    let c = -1; for (let k = 0; k < n; k++) { if (taken.has(k)) continue; if (++c === j) return k; } return null; }
  // the table drawn by ui/play/table.js reads its chairs from host.layout: [x, y, face, far]
  function chairs(ev) { const seats = G.host.layout?.(ev)?.table || [], sc = G.scene(ev.scene); // the tables whose chairs these are
    const tables = (sc?.objects || []).filter(o => o.kind === 'furniture' && o.t === 'dining_table' && seats.some(s => s[0] >= o.f.x - 1 && s[0] <= o.f.x + (o.f.w || 1) && s[1] >= o.f.y - 1 && s[1] <= o.f.y + (o.f.d || 1))).map(o => o.f);
    return { seats, table: tables[0] || null, tables }; }
  // how two people would get on at a table, from what's true (not what you know: the UI shows only what you know)
  function chem(a, b) { const A = G.social.rel(a.id, b.id), B = G.social.rel(b.id, a.id), f = (A.f + B.f) / 2, lo = Math.min(A.f, B.f), c = G.lives?.compat?.(a, b) || 0;
    const ex = G.relations?.link?.(a, b)?.kind === 'ex', love = A.dating || B.dating || A.lovers || (A.r >= 40 && B.r >= 40), crush = !love && (A.r >= 25 || B.r >= 25);
    let k = lo <= -20 ? 'rivals' : ex ? 'exes' : love ? 'love' : crush ? 'crush' : f >= 30 ? 'friends' : f + c * 30 >= 5 ? 'warm' : 'cool';
    let v = k === 'rivals' ? -1 : k === 'exes' ? -.7 : k === 'love' ? .9 : k === 'crush' ? .7 : k === 'friends' ? .8 : k === 'warm' ? .45 + c * .3 : -.1 + c * .3;
    return { k, v, f, c }; }
  function neighbours(seats) { const out = []; for (let i = 0; i < seats.length; i++) for (let j = i + 1; j < seats.length; j++) { const [x1, y1, f1] = seats[i], [x2, y2, f2] = seats[j];
      const side = y1 === y2 && Math.abs(x1 - x2) === 1, across = x1 === x2 && Math.abs(y1 - y2) >= 1 && f1 !== f2 && Math.abs(y1 - y2) <= 4 && (f1 === 'down' || f2 === 'down'), corner = Math.abs(x1 - x2) === 1 && Math.abs(y1 - y2) === 1 && f1 !== f2;
      if (side || corner) out.push([i, j, 1]); else if (across) out.push([i, j, .5]); } return out; }
  function setting(ev) { const T = tableOf(ev), k = G.host.kindOf(ev.kind), want = TB.suits?.[ev.kind] || TB.suits?.dinner || [];
    const picks = [['cloths', T.cloth], ['china', T.china], ['candles', T.candles], ['flowers', T.flowers]].map(([list, id]) => (TB[list] || []).find(x => x[0] === id)).filter(Boolean);
    const feel = {}; for (const x of picks) if (x[0] !== 'none') feel[x[3]] = (feel[x[3]] || 0) + 1; // each choice's feel: grand, romantic, cozy, fresh
    const top = Object.entries(feel).sort((a, b) => b[1] - a[1])[0], harmony = top ? top[1] / 4 : 0, suits = top && want.includes(top[0]) ? 1 : 0;
    const music = ev.music === k?.music ? 1 : .5;
    return { n: picks.length, harmony, suits, feel: top?.[0] || null, music, flowers: T.flowers && T.flowers !== 'none' }; }
  function hostBonus(ev) { const T = ev.table; if (!T) return 0; const st2 = setting(ev), R = T.res || {};
    let s = st2.n / 4 * .025 + st2.harmony * .03 + st2.suits * .02; if (R.n) s += clamp(R.sum / R.n, -1, 1) * .07; return clamp(s, -.08, .14); }
  function verdictRows(ev) { const T = ev.table; if (!T) return ''; const nm = (list, id) => (TB[list] || []).find(x => x[0] === id)?.[1]; const st2 = setting(ev), R = T.res || {};
    const set = [nm('cloths', T.cloth), nm('china', T.china), nm('candles', T.candles), nm('flowers', T.flowers)].filter(Boolean).join(', ');
    const sb = R.n ? (R.sum / R.n > .45 ? 'lovely' : R.sum / R.n > .05 ? 'good' : 'gentle') : 'none', best = R.best ? ` ${R.best}` : '', worst = R.worst ? ` ${R.worst}` : '';
    return `${set ? `<dt>The table</dt><dd>${esc(set)}${st2.harmony >= .75 ? ', and it all went together' : ''}</dd>` : ''}${Object.keys(T.seats || {}).length ? `<dt>The seating</dt><dd>${esc((TB.verdict?.[sb] || '') + best + worst)}</dd>` : ''}`; }

  // over dinner: what the table does, staged while you're there (and quietly if you're not)
  let dinner = null;
  function tableTick() {
    const H2 = G.host, ev = H2?.live?.(); if (!ev || !ev.table || ev.host !== me().id) { dinner = null; return; }
    const ph = H2.phaseOf(ev); if (ph !== 'dinner' && ph !== 'lunch') return; const T = ev.table;
    if (!dinner || dinner.ev !== ev) { if (T.played) return; T.dinnerAt ??= clock.time; const n = chairs(ev).seats.length, came = ev.guests.filter(g => g.came).map(g => P(g.id)).filter(Boolean), seated = came.filter(p => p.pose === 'sit' && p.scene === ev.scene);
      if (seated.length < Math.max(1, Math.ceil(came.length * .6)) && clock.time - T.dinnerAt < 12) return; // everyone in their chairs, or near enough
      T.played = 1; dinner = { ev, q: plan(ev, n), t: performance.now() + 2500 }; }
    const here = H2.atVenue(ev) && me().scene === ev.scene;
    while (dinner.q.length && (performance.now() >= dinner.t || !here)) { const step = dinner.q.shift(); try { step.f(here); } catch (e) { console.warn('games', e); } dinner.t = performance.now() + (here ? step.ms || 5000 : 0); }
  }
  function plan(ev, n) { // the evening's beats at the table
    const T = tableOf(ev), q = [], seatsN = chairs(ev).seats, who = i => { const id = Object.entries(T.seats).find(([k]) => +k === i)?.[1] ?? null; return id ? P(id) : null; };
    const at = new Map(); for (const g of ev.guests) { if (!g.came) continue; const i = seatOf(ev, g.id, seatsN.length); if (i != null) at.set(i, P(g.id)); }
    const pairs = neighbours(seatsN).map(([i, j, w]) => [at.get(i), at.get(j), w]).filter(([a, b]) => a && b && a.scene === ev.scene);
    const res = { sum: 0, n: 0 }; let worst = null, best = null;
    const st2 = setting(ev), guests = [...at.values()].filter(p => p.scene === ev.scene);
    // the table is noticed
    q.push({ ms: 4800, f: here => { const p = pick(guests); if (!p) return; const tag = st2.n === 0 ? 'plain' : st2.flowers && chance(.4) ? 'flowers' : st2.feel || 'plain', line = pick(TB.noticed?.[tag] || TB.noticed?.plain || ['']);
      if (here && line) { G.say(p, line); if (st2.n >= 3) G.emote(p, 'heart', 2200); } for (const g of guests) bump0(g, 'mood', st2.n * 1.2 + st2.harmony * 4 + st2.suits * 2); if (st2.n >= 3 && st2.harmony >= .5) G.host.noteMoment?.('table'); } });
    q.push({ ms: 4200, f: here => { const p = pick(guests); const right = st2.music >= 1; if (here && p && chance(.6)) G.say(p, pick(TB.music?.[right ? 'right' : 'wrong'] || [''])); } });
    for (const [a, b, w] of pairs.sort(() => Math.random() - .5)) { const c = chem(a, b); res.sum += c.v * w; res.n += w;
      const nmA = a.short, nmB = b.short; if (!best || c.v > best.v) best = { v: c.v, a, b, k: c.k }; if (!worst || c.v < worst.v) worst = { v: c.v, a, b, k: c.k };
      if (c.v >= .4) q.push({ ms: 6200, f: here => { G.social.bump(a.id, b.id, 2 + c.v * 4, c.k === 'crush' || c.k === 'love' ? 2 : 0); G.social.bump(b.id, a.id, 2 + c.v * 4, c.k === 'crush' || c.k === 'love' ? 2 : 0); bump0(a, 'mood', 4); bump0(b, 'mood', 4);
        if (!here) return; const L = TB.pairs?.[c.k] || TB.pairs?.warm || []; L.forEach(([s, t], k) => setTimeout(() => G.say(s === 'a' ? a : b, fill(t, { a: nmA, b: nmB })), k * 2600)); setTimeout(() => G.emote(chance(.5) ? a : b, c.k === 'love' || c.k === 'crush' ? 'heart' : 'smile', 2200), 1400);
        if (c.k === 'crush' && chance(.3)) G.romance?.seen?.(b, 'flirt'); } });
      else if (c.v <= -.5) q.push({ ms: 1500, bad: true, f: here => { G.social.bump(a.id, b.id, -3); G.social.bump(b.id, a.id, -3); bump0(a, 'mood', -5); bump0(b, 'mood', -5); if (!here) { G.host.onScene?.({ kind: 'quarrel' }); return; } scene(a, b, c.k); } });
    }
    // a jealous partner: someone's partner sat beside someone else who wants them
    for (const p of guests) { const pt = G.social.partnerOf?.(p.id); if (!pt || !at.size) continue; for (const [a, b] of pairs) { const o = a === p ? b : b === p ? a : null; if (!o || o.id === pt) continue; const R = G.social.rel(o.id, p.id); if (R.r >= 25 && P(pt) && guests.includes(P(pt)) && !res.jealous) { res.jealous = 1; res.sum -= .5; res.n += .5; q.push({ ms: 1500, bad: true, f: here => { G.social.bump(pt, p.id, -3); if (here) scene(P(pt), o, 'jealous'); } }); } } }
    // only one scene a dinner: the worst
    const bads = q.filter(x => x.bad); if (bads.length > 1) for (const x of bads.slice(1)) q.splice(q.indexOf(x), 1);
    q.push({ ms: 1000, f: here => { const avg = res.n ? res.sum / res.n : 0; if (here && res.n) G.ui.inner(pick(TB.inner?.[avg >= .2 ? 'good' : 'bad'] || [''])); for (const p of guests) { const mine = pairs.filter(([a, b]) => a === p || b === p).map(([a, b]) => chem(a, b).v); if (!mine.length) continue; const v = mine.reduce((x, y) => x + y, 0) / mine.length;
      if (v >= .6) G.memory?.note(p.id, 'seated_well', { place: 'your table' }); else if (v <= -.5) G.memory?.note(p.id, 'seated_badly', { place: 'your table' }); G.social.bump(p.id, me().id, v * 3); } } });
    T.res = { ...res, best: best && best.v >= .5 ? `${best.a.short} and ${best.b.short} ${best.k === 'love' || best.k === 'crush' ? 'only had eyes for each other' : best.k === 'friends' ? 'never stopped talking' : 'got on famously'}.` : '', worst: worst && worst.v <= -.5 ? ` ${worst.a.short} and ${worst.b.short} did not.` : '' };
    return q;
  }
  function scene(a, b, kind) { const L = TB.scenes?.[kind === 'exes' ? 'exes' : kind === 'jealous' ? 'jealous' : 'rivals']; if (!L || !a || !b) return;
    const beats = pick(L).map(([s, t]) => [s === 'inner' ? 'inner' : (s === 'a' ? a : b).id, fill(t, { a: a.short, b: b.short })]);
    const ok = G.drama?.stage?.({ kind: 'quarrel', who: [a.id, b.id], beats, poses: [a.pose, b.pose], faces: [a.face, b.face], rel: [[a.id, b.id, -3, 0], [b.id, a.id, -3, 0]], rumour: null }, { targets: [[tileOf(a.x), tileOf(a.y - 4)], [tileOf(b.x), tileOf(b.y - 4)]] });
    if (!ok) G.host.onScene?.({ kind: 'quarrel' }); }

  // the croquet hoops (and anything else the world names) become things you can use
  function nameProps() { for (const o of G.outdoor?.objects || []) { const n = D.props?.[o.t]; if (n && o.kind === 'prop' && !o.p.name) { o.p.name = n.name; o.p.desc = n.desc; o.name = n.name; o.desc = n.desc; } } }
  let named = false;
  G.on('tick', dt => { if (!named) { named = true; nameProps(); } helmTick(dt); tableTick(); }, { name: 'games' });

  return { play, reward, plate, dance, cocktail, helm, windShift: () => (H ? shift : 0), seatOf, hostBonus, verdictRows, chairs, chem, neighbours, setting, tableOf, myParty, company, debug: { helm: () => H, dinner: () => dinner, band } };
}
