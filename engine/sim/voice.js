// The inner voice that fits the moment (MINDS). World-agnostic: every word is world.minds.voice (see data/SCHEMA.md).
//  - Where you are, when and with whom (`ctx()`): the hour and its part of the day, indoors or out, the kind of place
//    (your home, someone else's, a restaurant, a bar, a shop, the beach, the water, the street, tonight's party), the
//    season, the weather, the dark, who is with you (a date, a friend, people who follow you, a crowd, nobody).
//  - Whether a line makes sense now (`fits`): a line that names an hour ("this morning", "tonight", "golden hour"), the
//    sun, a room, the sea, a weekday or a place is only thought when it's true; lines in the data can carry tags
//    ({ t, h, at, se, wx, with }) and a tagged line that fits is preferred to a plain one.
//  - Every inner line goes through the `inner` hook when it's queued (the place and the hour are noted) and `innerShow`
//    when its turn comes: a line that waited while you went somewhere else, or into another hour, is let go; the same line
//    isn't thought twice soon.
//  - Thoughts of its own (`think`): rarely (the Calm pace far more rarely), never two at once, never over a dialog, a
//    scene, a date or people talking near you: a word on taking someone over (`intro`), on walking into somewhere new, and
//    afterwards about what just happened (`event`: a date, a kiss, a row, a scene you saw, being stood up, a party, being
//    treated), when you're somewhere it would come back to you.
// Saved: state.voice = { said: { line: time }, ev: [{ k, who, v, t, done }], t: { kind: time }, seen: { scene: day } }.
import { pick, fill, clamp } from '../core/util.js';
import { tileOf } from '../world/path.js';

export function makeVoice(G) {
  const { world, clock, state } = G, V = world.minds?.voice || {}, now = () => performance.now();
  const S = () => { const s = (state.voice ||= {}); s.said ||= {}; s.ev ||= []; s.t ||= {}; s.seen ||= {}; return s; };
  const RX = new Map(), rx = src => { let r = RX.get(src); if (!r) RX.set(src, r = new RegExp(src, 'i')); return r; };
  const IN = (h, a, b) => (a <= b ? h >= a && h < b : h >= a || h < b);
  const PARTS = { dawn: [4.5, 8], morning: [5, 12], noon: [11.5, 14.5], afternoon: [12, 18.5], day: [7, 19], golden: [16.5, 21], evening: [17, 23.5], night: [20, 5], late: [23, 5] };

  // ---- where, when, with whom ----
  let cc = null, ccT = 0;
  function ctx() {
    if (cc && now() - ccT < 400) return cc; const me = G.me(); if (!me?.scene) return null;
    const sc = G.scene(me.scene), h = clock.hour(), dk = clock.darkness(), wx = state.weather || 'clear', inside = !!(sc && !sc.outdoor);
    const part = h >= 5 && h < 12 ? 'morning' : h >= 12 && h < 17.5 ? 'afternoon' : h >= 17.5 && h < 22 ? 'evening' : 'night';
    const d = G.venues?.here?.(), kinds = new Set([inside ? 'in' : 'out']);
    if (d) kinds.add(d.type === 'store' ? 'shop' : d.kind || 'venue'), kinds.add('venue');
    const pid = me.goal?.place; for (const [k, w] of Object.entries(V.kinds || {})) if ((w.scenes || []).includes(me.scene) || (w.places || []).includes(pid) || (w.names || []).includes(G.placeName(me))) kinds.add(k);
    const hh = inside && sc.home && !d && G.household?.(sc.id); if (hh && !(V.notHome || []).includes(sc.id)) { kinds.add('home'); kinds.add(G.atHome?.(me) ? 'own' : 'theirs'); }
    if (!inside && sc) { const g = sc.ground?.[tileOf(me.y - 4)]?.[tileOf(me.x)] || ''; if (/sand|dune/.test(g)) kinds.add('beach'); if (/ocean|bay|pond|pool|stream/.test(g)) kinds.add('water'); if (/road|path|cobble|flag|gravel|boardwalk|terrace/.test(g)) kinds.add('street'); if (/lawn|grass|meadow|field|bed/.test(g)) kinds.add('garden'); }
    const pp = G.places?.[G.partyPlace?.()], night = h >= 20 || h < 4; if (night && pp && pp.scene === me.scene && (inside || near(me, pp, 16))) kinds.add('party');
    if (G.host?.live?.() && G.atHome?.(me)) kinds.add('party');
    // company: a date, whoever came along, people you know close by, a crowd
    const date = G.romance?.live?.()?.npc || null, here = G.peopleHere().filter(p => p !== me && p.pose !== 'sleep');
    const room = roomOf(me), close = here.filter(p => !p.extra && (inside ? roomOf(p) === room : Math.hypot(p.x - me.x, p.y - me.y) < 10 * 16));
    const follow = here.filter(p => p.follow === me.id), known = close.filter(p => G.social?.rel(me.id, p.id).met || p.def.core);
    const withs = new Set([date ? 'date' : null, follow.length ? 'company' : null, known.length ? 'known' : null, close.length + (G._crowdCount || 0) > 6 ? 'crowd' : null, !follow.length && !date && close.length < 2 ? 'alone' : null].filter(Boolean));
    cc = { me, scene: me.scene, sc, h, part, dark: dk, wx, se: clock.season(), weekday: clock.weekdayName?.() || '',
      inside, kinds, place: G.placeName(me), placeId: pid, sunny: !inside && dk < .3 && ['clear', 'heat'].includes(wx), date, follow, known, close, withs };
    ccT = now(); return cc;
  }
  const near = (p, pl, r) => { const s = (pl.spots || []).find(Array.isArray); return !!s && Math.hypot(p.x / 16 - s[0], p.y / 16 - s[1]) < r; };
  const roomOf = p => { const sc = G.scene(p.scene); return sc?.roomOf?.(tileOf(p.x), tileOf(p.y - 4))?.name || ''; };

  // ---- does a line make sense here and now? ----
  let placeRx = null;
  function placeNames() { if (placeRx) return placeRx; const seen = new Set(); placeRx = [];
    const add = (name, ok) => { const n = String(name || '').replace(/^the /i, ''); if (n.length < 5 || !/^[A-Z]/.test(n) || seen.has(n) || (V.genericPlaces || []).some(g => rx(g).test(n))) return; seen.add(n); placeRx.push({ re: new RegExp('\\b' + n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b'), ok }); }; // proper names only, as written
    for (const pl of world.places || []) add(pl.name, c => c.placeId === pl.id || c.place === pl.name || (G.scene(pl.scene)?.outdoor ? near(c.me, pl, 14) : c.scene === pl.scene));
    for (const h of world.homes || []) if (h.name) add(h.name, c => c.scene === h.id || G.scene(c.scene)?.name === h.name || (G.scene(c.scene)?.home?.building && G.scene(c.scene).home.building === G.scene(h.id)?.home?.building));
    for (const z of world.map?.zones || []) add(z.name || z.n || z[0], c => c.place === (z.name || z.n || z[0]));
    return placeRx; }
  function fits(text, c = ctx(), strict = false) {
    if (!text) return false; if (!c) return true; const t = String(text), N = world.lines?.nature?.sense || {};
    for (const [re, a, b] of V.hours || []) if (rx(re).test(t) && !IN(c.h, a, b)) return false;
    for (const [re, ws] of N.weather || []) if (rx(re).test(t) && !ws.includes(c.wx)) return false;
    for (const [re, ss] of N.seasons || []) if (rx(re).test(t) && !ss.includes(c.se)) return false;
    if (V.inside && rx(V.inside).test(t) && !c.inside) return false;
    if (V.outside && rx(V.outside).test(t) && c.inside) return false;
    if (V.sun && rx(V.sun).test(t) && !c.sunny) return false;
    if (V.dark && rx(V.dark).test(t) && c.dark < .12) return false;
    if (V.light && rx(V.light).test(t) && c.dark > .45) return false;
    if (strict) { const wd = t.match(/\b(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)\b/); if (wd && wd[1] !== c.weekday) return false;
      for (const pn of placeNames()) if (pn.re.test(t) && !pn.ok(c)) return false; }
    return true;
  }
  // a tagged line: { t, h: 'evening' | [from, to], at: 'beach' | ['bar', 'restaurant'], not, se, wx, with }
  const arr = v => (v == null ? null : [].concat(v));
  function tagOk(l, c) { if (typeof l === 'string') return true;
    const h = l.h; if (h != null && !(Array.isArray(h) && typeof h[0] === 'number' ? IN(c.h, h[0], h[1]) : arr(h).some(x => (PARTS[x] ? IN(c.h, PARTS[x][0], PARTS[x][1]) : x === c.part)))) return false;
    const at = arr(l.at); if (at && !at.some(k => c.kinds.has(k))) return false; const not = arr(l.not); if (not && not.some(k => c.kinds.has(k))) return false;
    const se = arr(l.se); if (se && !se.includes(c.se)) return false; const wx = arr(l.wx); if (wx && !wx.includes(c.wx)) return false;
    const w = arr(l.with); if (w && !w.some(k => c.withs.has(k))) return false; const dd = arr(l.d); if (dd && !dd.includes(c.weekday)) return false;
    if (l.dark != null && (l.dark ? c.dark < .3 : c.dark > .5)) return false; return true; }
  const textOf = l => (typeof l === 'string' ? l : l?.t || '');
  const recent = (t, mins) => { const s = S().said[t]; return s != null && clock.time - s < mins; };
  // the best line for now: tagged ones that fit first, then plain ones that fit; none said lately; null if nothing fits
  function choose(list, vars = {}, strict = true, opts = {}) {
    const c = ctx(); const L = [].concat(list || []).filter(Boolean); if (!L.length) return null; if (!c) return fill(textOf(pick(L)), vars);
    const ok = L.map(l => ({ l, t: fill(textOf(l), vars) })).filter(x => tagOk(x.l, c) && fits(x.t, c, strict) && !recent(x.t, opts.again ?? (V.again ?? 2880)));
    if (!ok.length) return opts.any ? fill(textOf(pick(L)), vars) : null;
    const tagged = ok.filter(x => typeof x.l !== 'string'); return pick(tagged.length && Math.random() < .8 ? tagged : ok).t;
  }
  // for anyone's lines (cozy, the sea, the garden): a fitting one if there is one, else what they'd have said
  const pickFit = (list, vars = {}) => choose(list, vars, false, { any: true, again: 30 });

  // ---- the hooks on the inner voice ----
  G.on('inner', (text, it) => { const c = ctx(); it.scene = c?.scene; it.t = clock.time;
    if (it.mood && (!fits(text, c, true) || recent(text, V.again ?? 2880))) return ''; // a thought of its own that doesn't fit, or was thought lately
    if (!it.mood && recent(text, 6) && !it.story) return ''; // the same words twice in a few minutes
    return text; }, { name: 'minds' });
  G.on('innerShow', (text, it) => { const c = ctx(); if (it.story && c && ((it.scene && it.scene !== c.scene && clock.time - (it.t ?? clock.time) > 90) || clock.time - (it.t ?? clock.time) > 240)) return ''; // a story line hours and a world away (SENSE: or just hours: Monday's "the Benefit tomorrow" is not thought on Tuesday)
    if (!c || it.story) { said(text); return text; }
    const waited = now() - it.at, moved = it.scene && it.scene !== c.scene, late = clock.time - (it.t ?? clock.time);
    if (moved && (it.mood || waited > 4000 || late > 45)) return ''; // you went somewhere else while it waited (SENSE: or hours went by: the Benefit's dance floor isn't thought at home at 1am)
    if (it.mood && (waited > (it.mood === 'intro' ? 60000 : 25000) || late > 45)) return ''; // too late to think it now
    if (it.mood ? !fits(text, c, true) : late > 60 && !fits(text, c)) return ''; // the hour turned, the weather changed (an answer to what you just did is always given, unless it's gone stale)
    said(text); return text; }, { name: 'minds' });
  function said(text) { const s = S().said; s[text] = clock.time; const k = Object.keys(s); if (k.length > 160) { k.sort((a, b) => s[a] - s[b]); for (const x of k.slice(0, k.length - 120)) delete s[x]; } }

  // ---- thoughts of its own ----
  const every = () => (G.calm?.pace?.() === 'lively' ? V.every?.lively ?? 40 : V.every?.calm ?? 110);
  let lastShown = 0;
  G.on('innerShow', t => { if (t) lastShown = now(); }, { name: 'minds:last', priority: -10 });
  function quiet(c) { return !!c && !G.ui.blocking() && !G.ui.innerBusy?.() && !G.momentView?.() && !G.journey?.() && !G.romance?.live?.() && !G.drama?.live?.() && !G.bubbling?.() && now() - lastShown > 9000; }
  // a thought now, if it's quiet and it fits: kind is for the pace (one of a kind per `every` minutes, any kind per a third of it)
  function think(list, vars = {}, kind = 'thought', opts = {}) {
    const c = ctx(); if (!quiet(c) && !opts.force) return false; const s = S().t;
    if (!opts.force && (clock.time - (s[kind] ?? -1e9) < (opts.every ?? every()) || clock.time - (s.any ?? -1e9) < every() / 2)) return false;
    const t = choose(list, { name: c.me.short || c.me.name, place: c.place, day: c.weekday, who: (c.date || c.follow[0] || c.known[0])?.short || '', ...vars }); if (!t) return false;
    s[kind] = s.any = clock.time; G.ui.inner(t, { mood: kind }); return true;
  }
  // taking someone over: their own first thought if it fits (waking only in their own bed's house, in the morning), else the place's
  function intro() { const c = ctx(); if (!c) return; const me = c.me, v = me.def.voice?.inner || {}, vars = { name: me.short || me.name, place: c.place, day: c.weekday };
    const own = [].concat(v.intro || []), wake = c.kinds.has('own') && c.part === 'morning' ? [].concat(v.wake || []) : [];
    const old = c.kinds.has('home') ? [] : world.lines?.intro?.[c.part] || []; // the old lines by the hour name the place: never your own room
    const t = choose(own, vars) || choose(wake, vars) || choose(V.intro, vars) || choose(old, vars);
    if (t) { S().t.any = clock.time; G.ui.inner(t, { mood: 'intro' }); } }

  // ---- what just happened, remembered for a while, and thought about later ----
  function event(k, data = {}) { const s = S(); s.ev.unshift({ k, who: data.who || null, v: data.v || null, t: clock.time, scene: G.here(), done: 0 }); if (s.ev.length > 12) s.ev.length = 12; cc = null; }
  const lately = (k, mins = 240) => S().ev.find(e => e.k === k && clock.time - e.t < mins) || null;
  function afterThought(c) { const A = V.after || {}; for (const e of S().ev) { if (e.done || clock.time - e.t > (A[e.k]?.within ?? 360)) continue;
      const wait = A[e.k]?.wait ?? 20; if (clock.time - e.t < wait || (e.scene === c.scene && A[e.k]?.elsewhere)) continue;
      const who = G.people[e.who], lines = [].concat(A[e.k]?.[e.v] || [], A[e.k]?.lines || []);
      if (who && c.close.includes(who) && A[e.k]?.apart) continue; // about someone, not with them still beside you
      if (!lines.length) { e.done = 1; continue; } if (think(lines, { who: who?.short || '', other: who?.short || '' }, 'after', { every: 30 })) { e.done = 1; return true; } } // not yet: it keeps till it fits
    return false; }
  // walking in somewhere: the first time today, now and then, a word about the place as it is now
  function arrivedAt(c) { const s = S(), k = c.scene + (c.inside ? '' : ':' + c.place), day = clock.dayIndex?.() ?? Math.floor(clock.time / 1440); if (s.seen[k] === day) return false; s.seen[k] = day;
    const ks = Object.keys(s.seen); if (ks.length > 60) for (const x of ks.slice(0, ks.length - 40)) delete s.seen[x];
    if (c.kinds.has('party') && think(V.party || world.lines?.enterParty || [], {}, 'place', { every: every() / 2 })) return true;
    if (Math.random() < .5 && someone(c)) return true;
    return Math.random() < (G.calm?.pace?.() === 'lively' ? .6 : .35) && think(V.places || [], {}, 'place'); }
  // who is here: one of the cast, seen as you'd see them now: with a fight, a date or a kiss just behind you, that comes first;
  // otherwise your own words about them (in a room) or what they're wearing
  function someone(c) { const me = c.me, here = c.close.filter(p => p.def.core && !p.moving && p.pose !== 'sleep'); if (!here.length) return false;
    const p = pick(here), ev = S().ev.find(e => e.who === p.id && clock.time - e.t < 1440), N = V.notice || {}, o = G.outfitOf?.(p);
    const vars = { who: p.short, outfit: (o?.name || '').replace(/^(her|his) /, p.def.look?.sex === 'm' ? 'his ' : 'her ') };
    const stance = ev ? ({ fight: 'fight', kiss: 'kiss', date: ev.v === 'flat' ? 'flat' : 'date', evening: 'friends', stoodUp: 'stoodUp' })[ev.k] : G.regard?.cool?.(p.id) ? 'cool' : null;
    const own = !stance && c.inside ? me.def.voice?.inner?.about?.[p.id] : null;
    const lines = [].concat(stance ? N[stance] || [] : [], own ? [own] : [], !stance && o ? N.outfit || world.lines?.noticeOutfit || [] : []);
    return think(lines, vars, 'who'); }
  let tickT = 0, lastScene = null, arriveAt = 0, partyFrom = null;
  function tick(dt) { if ((tickT += dt) < 1.5) return; tickT = 0; const me = G.me(); if (!me?.scene) return;
    const key = me.scene + (G.scene(me.scene)?.outdoor ? ':' + G.placeName(me) : '');
    if (key !== lastScene) { // let the arrival settle (the banner, who's here); a party you were at a while is something to think about later
      if (cc?.kinds.has('party') && clock.time - (partyFrom ?? clock.time) >= 30) event('party'); partyFrom = null;
      lastScene = key; arriveAt = now() + 4200; cc = null; return; }
    if (partyFrom == null && cc?.kinds.has('party')) partyFrom = clock.time;
    if (arriveAt && now() > arriveAt) { arriveAt = 0; const c = ctx(); if (c && quiet(c) && arrivedAt(c)) return; }
    const c = ctx(); if (!quiet(c)) return;
    if (afterThought(c)) return;
    // now and then, a thought that belongs to this hour and this place
    if (Math.random() < .05) think(V.thoughts || [], {}, 'thought');
  }
  G.on('tick', dt => tick(dt), { name: 'minds:voice' });

  return { ctx, fits, choose, pick: pickFit, think, intro, event, lately, said };
}
