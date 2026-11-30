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
    const pid = me.goal?.place, kinds = kindsFor(me);
    // company: a date, whoever came along, people you know close by, a crowd
    const date = G.romance?.live?.()?.npc || null, here = G.peopleHere().filter(p => p !== me && p.pose !== 'sleep');
    const room = roomOf(me), close = here.filter(p => !p.extra && (inside ? roomOf(p) === room : Math.hypot(p.x - me.x, p.y - me.y) < 10 * 16));
    const follow = here.filter(p => p.follow === me.id), known = close.filter(p => G.social?.rel(me.id, p.id).met || p.def.core);
    const withs = new Set([date ? 'date' : null, follow.length ? 'company' : null, known.length ? 'known' : null, close.length + (G._crowdCount || 0) > 6 ? 'crowd' : null, !follow.length && !date && close.length < 2 ? 'alone' : null].filter(Boolean));
    cc = { me, scene: me.scene, sc, h, part, dark: dk, wx, se: clock.season(), weekday: clock.weekdayName?.() || '',
      inside, kinds, place: G.placeName(me), placeId: pid, sunny: !inside && dk < .3 && ['clear', 'heat'].includes(wx), date, follow, known, close, withs };
    ccT = now(); return cc;
  }
  // the kinds of place someone is in (for `at`): in or out, a venue's kind, a home (their own or someone else's), the ground
  // under them (the beach, the water, the street, a garden), tonight's party, and the world's own kinds
  function kindsFor(p) {
    const sc = G.scene(p.scene), h = clock.hour(), inside = !!(sc && !sc.outdoor), kinds = new Set([inside ? 'in' : 'out']), m = G.me();
    const d = p.scene === m?.scene ? G.venues?.here?.() : null; // a venue is known where you are (and whoever talks to you is there too)
    if (d) kinds.add(d.type === 'store' ? 'shop' : d.kind || 'venue'), kinds.add('venue');
    const pid = p.goal?.place; for (const [k, w] of Object.entries(V.kinds || {})) if ((w.scenes || []).includes(p.scene) || (w.places || []).includes(pid) || (w.names || []).includes(G.placeName(p))) kinds.add(k);
    const hh = inside && sc.home && !d && G.household?.(sc.id); if (hh && !(V.notHome || []).includes(sc.id)) { kinds.add('home'); kinds.add(G.atHome?.(p) ? 'own' : 'theirs'); }
    if (!inside && sc) { const g = sc.ground?.[tileOf(p.y - 4)]?.[tileOf(p.x)] || ''; if (/sand|dune/.test(g)) kinds.add('beach'); if (/ocean|bay|pond|pool|stream/.test(g)) kinds.add('water'); if (/road|path|cobble|flag|gravel|boardwalk|terrace/.test(g)) kinds.add('street'); if (/lawn|grass|meadow|field|bed/.test(g)) kinds.add('garden'); }
    const pp = G.places?.[G.partyPlace?.()], night = h >= 20 || h < 4; if (night && pp && pp.scene === p.scene && (inside || near(p, pp, 16))) kinds.add('party');
    if (G.host?.live?.() && G.atHome?.(p)) kinds.add('party');
    return kinds;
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

  // ==== SPEECH ==== what people say to you, as well as what you think: a hello that fits who you are to each other, lines that
  // fit what the speaker is doing, where and when, one thing at a time, and not the same words again soon. Every word and rule
  // is world.minds.speech (see SCHEMA.md, "minds.js"):
  //  - `sctx(p)`: the speaker's moment: the hour, where they are (the kinds above, for them), sitting or standing, what they're
  //    doing (their act), on the telephone, alone with you or not, how long since you last spoke, and who you are to each other
  //    (`rel`: new, met, kin, partner, crush, rival, cool, close, friend, warm, years, neutral).
  //  - `speak(p, list, vars)`: the line for now from a pool: tagged lines ({ t, h, at, not, pose, act, rel, notRel, phone, with,
  //    since, or }) are said only when they fit, and any line whose words need a moment (`cues`: "sit", "come in", "paint on my
  //    hands", "look at you" on the telephone, "your mother" to your own child) only in that moment; the one spoken to is never
  //    named as if they weren't there; the freshest line wins (not said to you lately, not by them to anyone just now, not by
  //    anyone near just now), so pools rotate.
  //  - `hello(p, o)`: the greeting for who you are to each other (greet.first only on a real first meeting; kin, love, rival,
  //    cool, dear, old (known for years), crush, warm, neutral, again, phone), falling back through the pools.
  //  - `beat(p, greet, cands)`: at most one more thing after a hello (a memory, a rumour about you, thanks for a gift, your
  //    reputation, your clothes, what they want, their mood), only when it flows: never after a question, never what a first
  //    meeting can't know, never the same subject twice.
  //  - `room(c)`: for a feature that adds a line to the opening of a talk (the 'talkMenu' hook): true (once) when the hello still
  //    has room for one more beat; nothing is tacked onto a reply.
  //  - Every line said to you is remembered (the 'talkMenu' hook, last): state.voice.spoke / by / any.
  const SP = world.minds?.speech || {};
  const SS = () => { const s = S(); s.spoke ||= {}; s.by ||= {}; s.any ||= {}; s.met ||= {}; return s; };
  const pairK = (a, b) => a + '|' + b;
  const keyOf = t => String(t || '').toLowerCase().replace(/["“”'’]/g, '').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 100);
  const cues = (SP.cues || []).map(([re, tags]) => [new RegExp(re, 'i'), tags]);
  function stance(p, m, o = {}) {
    const R = G.social.rel(p.id, m.id), Q = G.social.rel(m.id, p.id), s = new Set(), tie = G.social.tie?.(p.id, m.id) || '';
    s.add(o.first ?? !R.met ? 'new' : 'met');
    if (G.kin?.kinOf?.(p.id, m.id) || G.kin?.kinOf?.(m.id, p.id) || (SP.kinTie && new RegExp(SP.kinTie, 'i').test(tie))) s.add('kin');
    if (R.dating || R.lovers || R.engaged) s.add('partner'); else if (R.r >= 20) s.add('crush');
    if (R.f <= -20) s.add('rival'); else if (R.f < -5) s.add('cool');
    if (R.f >= 60 || (G.friends?.stage?.(p, m) || 0) >= 3) s.add('close'); if (R.f >= 30) s.add('friend'); if (R.f >= 15) s.add('warm');
    if (R.years || Q.years) s.add('years');
    if (!['warm', 'cool', 'rival', 'partner', 'crush', 'kin'].some(k => s.has(k))) s.add('neutral');
    return s;
  }
  const since = (p, m) => { const t = SS().met[pairK(p.id, m.id)]; return t == null ? Infinity : clock.time - t; };
  const touch = (p, m) => { const s = SS().met; s[pairK(p.id, m.id)] = clock.time; const k = Object.keys(s); if (k.length > 200) { k.sort((a, b) => s[a] - s[b]); for (const x of k.slice(0, 50)) delete s[x]; } };
  // the speaker's moment (cached for a moment per speaker)
  const scc = new Map();
  function sctx(p, m = G.me(), o = {}) {
    const ck = p.id + '|' + (o.phone ? 1 : 0) + '|' + (o.first ? 1 : 0), hit = scc.get(ck); if (hit && now() - hit.at < 250 && !o.fresh) return hit.c;
    const h = clock.hour(), sc = G.scene(p.scene), inside = !!(sc && !sc.outdoor), wx = state.weather || 'clear', dk = clock.darkness();
    const kinds = p.scene ? kindsFor(p) : new Set(); if (o.phone) kinds.add('phone');
    const others = o.phone ? [] : G.peopleHere().filter(x => x !== p && x !== m && x.scene === p.scene && x.pose !== 'sleep' && Math.hypot(x.x - p.x, x.y - p.y) < 8 * 16);
    const withs = new Set([others.filter(x => !x.extra).length ? 'company' : 'alone', others.length + (G._crowdCount || 0) > 6 ? 'crowd' : null].filter(Boolean));
    const part = h >= 5 && h < 12 ? 'morning' : h >= 12 && h < 17.5 ? 'afternoon' : h >= 17.5 && h < 22 ? 'evening' : 'night';
    const c = { me: m, p, h, part, dark: dk, wx, se: clock.season(), weekday: clock.weekdayName?.() || '', inside, kinds, withs, phone: !!o.phone,
      pose: o.phone ? 'phone' : p.pose === 'lie' ? 'lie' : p.pose === 'sit' ? 'sit' : p.pose === 'swim' ? 'swim' : 'stand', act: p.goal?.act || '',
      st: stance(p, m, o), since: since(p, m), sunny: !inside && dk < .3 && ['clear', 'heat'].includes(wx) };
    scc.set(ck, { at: now(), c }); return c;
  }
  // a tagged line for someone speaking: the inner voice's tags, and the speaker's own
  function sayOk(l, c) {
    if (!l || typeof l !== 'object') return true; if (l.or) return [].concat(l.or).some(x => sayOk(x, c));
    if (!tagOk(l, c)) return false;
    const has = (k, v) => arr(v).some(x => (k === 'pose' ? c.pose === x || (x === 'seated' && ['sit', 'lie'].includes(c.pose)) : k === 'act' ? c.act === x : c.st.has(x)));
    if (l.pose != null && !has('pose', l.pose)) return false; if (l.act != null && !has('act', l.act)) return false;
    if (l.rel != null && !has('rel', l.rel)) return false; if (l.notRel != null && has('rel', l.notRel)) return false;
    if (l.phone != null && !!l.phone !== c.phone) return false; if (l.to != null && !arr(l.to).includes(c.me?.id)) return false; if (l.notTo != null && arr(l.notTo).includes(c.me?.id)) return false;
    if (l.since != null) { const [a, b] = Array.isArray(l.since) ? l.since : [l.since, Infinity]; if (!(c.since >= a && c.since < b)) return false; }
    return true; }
  const cueOk = (t, c) => cues.every(([re, tags]) => !re.test(t) || sayOk(tags, c));
  // the one spoken to, named as if they weren't there ("Alix is…", said to Alix), isn't said; nor their own words given to someone else
  const esc = s => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  function nameOk(raw, t, m, p) { const n = m?.short;
    if (p?.short && p !== m) { const me = esc(p.short); // their own name only as an introduction ("Max. Delacroix.", "I'm Theo"), never as a third person
      const rest = String(raw).replace(new RegExp('^\\s*["“]?' + me + '\\b|\\b(?:I\'m|I am|call me|it\'s|this is) ' + me + '\\b', 'g'), ''); if (new RegExp('\\b' + me + '\\b').test(rest)) return false; }
    if (!n) return true; const nn = esc(n), re = new RegExp('\\b' + nn + '\\b');
    const bare = String(raw).replace(new RegExp('(^|[.!?]\\s+)["“]?' + nn + '(?:\\s+[A-Z]\\w+)?[,.!?]|,\\s*' + nn + '[,.!?]', 'g'), '$1'); // "Celeste." "Hi, Celeste." is to her
    if (re.test(bare)) return false; // written with the name in it: it's about them, not to them
    if (re.test(t) && !/\{name\}/.test(raw) && new RegExp('\\b' + nn + '(?:\'s|\\s+(?:is|was|has|had|and|says|said|never|always|would|will|doesn\'t|can\'t|knows|thinks))\\b').test(t)) return false;
    return true; }
  // how stale a line is (1 or more: fresh) for this speaker and listener
  function staleness(p, m, t) { const s = SS(), k = keyOf(t), W = SP.recent || {}, a = s.spoke[pairK(p.id, m.id)]?.[k], b = s.by[p.id]?.[k], c = s.any[k];
    const r = x => (x == null ? Infinity : clock.time - x);
    return Math.min(r(a) / (W.pair ?? 2880), r(b) / (W.by ?? 240), c && c[1] !== p.id ? r(c[0]) / (W.any ?? 60) : Infinity); }
  function freshest(p, m, pool) { if (pool.length < 2) return pool[0]; const sc = pool.map(x => [x, staleness(p, m, x.t)]), fresh = sc.filter(([, v]) => v >= 1);
    if (fresh.length) return pick(fresh)[0]; sc.sort((a, b) => b[1] - a[1]); return sc[0][0]; }
  function speak(p, list, vars = {}, o = {}) {
    const m = o.to || G.me(); const L0 = [].concat(list || []).filter(Boolean); if (!p || !m || !L0.length) return null;
    const c = o.c || sctx(p, m, o), ok = [];
    for (const l of L0) { const raw = textOf(l); if (!raw) continue; const t = fill(raw, vars); const sense = o.sense === undefined ? (x => G.social?.sensible?.(x, p) ?? true) : o.sense; if (!sayOk(l, c) || !cueOk(t, c) || !nameOk(raw, t, m, p) || (sense && !sense(t))) continue; ok.push({ l, t }); }
    if (!ok.length) return null;
    // the freshest first (not said lately); among those, a line written for this moment (tagged for where, when, what, whom) is preferred
    const sc = ok.map(x => [x, staleness(p, m, x.t)]), fresh = sc.filter(([, v]) => v >= 1).map(([x]) => x);
    if (!fresh.length) { sc.sort((a, b) => b[1] - a[1]); return sc[0][0].t; }
    const tg = fresh.filter(x => typeof x.l === 'object' && ['to', 'act', 'pose', 'at', 'h', 'rel', 'since', 'with', 'wx'].some(k => x.l[k] != null));
    return pick(tg.length && Math.random() < (SP.tagged ?? .7) ? tg : fresh).t;
  }
  // a line someone said to you: remembered, so it isn't said again soon
  function heard(p, m, text) { if (!p || !m || !text || p === m) return; const s = SS(), k = keyOf(text); if (k.length < 6) return; const t = clock.time;
    const put = (o, cap) => { o[k] = t; const ks = Object.keys(o); if (ks.length > cap) { ks.sort((a, b) => (o[a]?.[0] ?? o[a]) - (o[b]?.[0] ?? o[b])); for (const x of ks.slice(0, ks.length - cap)) delete o[x]; } };
    put(s.spoke[pairK(p.id, m.id)] ||= {}, 40); put(s.by[p.id] ||= {}, 40); s.any[k] = [t, p.id]; const ks = Object.keys(s.any); if (ks.length > 120) { ks.sort((a, b) => s.any[a][0] - s.any[b][0]); for (const x of ks.slice(0, 30)) delete s.any[x]; }
    const ps = Object.keys(s.spoke); if (ps.length > 160) for (const x of ps.slice(0, 40)) delete s.spoke[x]; }
  // the hello: their own pool for who you are to each other, then the world's, then anything that fits
  function hello(p, o = {}) {
    const m = G.me(), v = p.def.voice?.greet || {}, L = world.lines || {}, g = SP.greet || {}, c = sctx(p, m, { ...o, fresh: true }), st = c.st, vars = o.vars || {};
    const tryP = (...pools) => { for (const pl of pools) { const t = pl && speak(p, pl, vars, { c, sense: o.sense }); if (t) return t; } return null; };
    const coin = x => (Math.random() < x ? 1 : 0);
    let t = null;
    if (o.again) t = tryP(v.again, g.again, L.greetAgain);
    else if (st.has('new')) t = tryP(v.first, g.first, L.bgFirst);
    else {
      const order = st.has('kin') ? [v.kin, v.warm, v.neutral, g.kin]
        : st.has('partner') ? [v.love, v.warm, L.greetLove]
        : st.has('rival') ? [v.rival, v.cool, L.greetCold, g.cool]
        : st.has('cool') ? [v.cool, v.neutral, g.cool]
        : st.has('close') ? [coin(.35) && st.has('years') ? v.old : null, coin(.5) ? v.dear : null, v.warm, v.dear, L.greetDear]
        : st.has('crush') ? [coin(.5) ? v.crush : null, v.warm, v.crush, v.neutral]
        : st.has('warm') ? [st.has('years') && coin(.4) ? v.old : null, v.warm, v.neutral, g.warm]
        : st.has('years') ? [v.old, v.neutral, g.old, v.warm]
        : [v.neutral, g.neutral, R0(p, m) >= 5 ? v.warm : v.cool, L.bgGreet];
      if (o.phone) order.unshift(coin(.6) ? v.phone : null, coin(.4) ? g.phone : null);
      t = tryP(...order);
    }
    return t || tryP(v.neutral, g.neutral, L.bgGreet, o.again ? null : v.warm) || null;
  }
  const R0 = (p, m) => G.social.rel(p.id, m.id).f;
  // one more beat after the hello, if one flows from it
  function beat(p, greet, cands = [], o = {}) {
    if (o.again || !greet || !cands.length) return null; const m = G.me(), c = sctx(p, m, o), st = c.st;
    if (/\?["”’]?\s*$/.test(String(greet).trim())) return null; // a question waits for its answer
    const order = SP.beats || ['memory', 'heard', 'thanks', 'rep', 'outfit', 'want', 'mood'], first = st.has('new'), T = SP.topics || {};
    const notFirst = SP.notFirst || ['memory', 'heard', 'thanks', 'rep'], phoneOk = SP.phoneBeats || ['memory', 'heard', 'thanks', 'mood'];
    const pool = cands.filter(x => x && x.t && !(first && notFirst.includes(x.k)) && (!o.phone || phoneOk.includes(x.k)) && cueOk(x.t, c) && nameOk(x.raw || x.t, x.t, m, p) && keyOf(x.t) !== keyOf(greet) && !(T[x.k] && new RegExp(T[x.k], 'i').test(greet)))
      .sort((a, b) => order.indexOf(a.k) - order.indexOf(b.k));
    const x = pool[0]; if (!x) return null;
    if ((SP.light || ['outfit', 'want', 'mood']).includes(x.k) && Math.random() > (SP.extra ?? .5)) return null;
    return x;
  }
  // a feature's word for the hello (a 'greet' hook: ARCS' reputation), offered as its own beat instead of glued on
  const ASIDE = new Map();
  const aside = (p, t, k = 'rep') => { if (p && t) ASIDE.set(p.id, [...(ASIDE.get(p.id) || []), { k, t }]); };
  const asides = p => { const a = ASIDE.get(p?.id) || []; ASIDE.delete(p?.id); return a; };
  function room(c, o = {}) { if (!c?.open) return false; if (o.must) { c.lines = (c.lines || []).slice(0, 1); c.full = 1; return true; } if (c.full) return false; /* must: a question that matters (their own secret, asked) takes the beat from anything else */ const ls = (c.lines || []).filter(l => !Array.isArray(l) || l[0] !== 1); if (ls.length > 1) return false;
    const g = String(Array.isArray(ls[0]) ? ls[0][1] : ls[0] || '').trim(); if (/\?["”’]?$/.test(g)) return false; c.full = 1; return true; }
  // last on the talk box: the opening's spare beat if nothing else took its place; every line of theirs remembered
  G.on('talkMenu', c => { const p = c.npc, m = G.me(); if (!p || !m || p.playing) return;
    if (c.open && !c.full && c.spare?.t) { c.lines = [...(c.lines || []), c.spare.t]; c.spare.do?.(); }
    const small = t => (typeof t === 'string' ? t.replace(/([a-z,;:] )The (?=[a-z])/g, '$1the ') : t); // a place's name dropped mid-sentence: "at the end of the wharf", not "at The end"
    if (Array.isArray(c.lines)) c.lines = c.lines.map(l => (Array.isArray(l) ? [l[0], small(l[1])] : small(l)));
    if (Array.isArray(c.lines)) { const out = []; for (const l of c.lines) { const t = Array.isArray(l) ? l[1] : l, prev = out.at(-1); if (prev && (Array.isArray(prev) ? prev[1] : prev) === t) continue; out.push(l); } c.lines = out; // the same words twice in a row: once
      for (const l of out) if (!Array.isArray(l) || l[0] !== 1) heard(p, m, Array.isArray(l) ? l[1] : l?.shown ? l.quote : l); } // CHILL: a shown beat is remembered by its quote
  }, { priority: -40, name: 'minds:speech' });

  return { ctx, fits, choose, pick: pickFit, think, intro, event, lately, said,
    sctx, speak, hello, beat, room, aside, asides, heard, touch, since, stance, fresh: (p, t, m = G.me()) => staleness(p, m, t) >= 1, says: (p, raw, vars = {}, o = {}) => { const c = sctx(p, G.me(), o), t = fill(textOf(raw), vars); return sayOk(raw, c) && cueOk(t, c) && nameOk(textOf(raw), t, G.me(), p); }, cueOk: (t, p, o) => cueOk(t, sctx(p, G.me(), o || {})), nameOk };
}
