// Other people's plans with each other: lunch, a sail, drinks, a night out (world data: world.outings). World-agnostic.
// Every morning a few people who like each other make a plan (from the world's pairs and kinds, or anyone close enough, by
// what suits them both), for an hour when they're both free. At that hour they really go there together: one table at a
// restaurant (G.venues seats and serves them), side by side on the wharf, out on the water for a sail; they dress for it and
// talk in bubbles if you're there. Afterwards they're closer, or now and then it goes wrong (a row: they fall out and keep away
// from each other until they make it up, a day or two later); a romance the world allows moves on (never further than a
// kiss, which is offscreen or a moment you happen to see, then fade to black). You hear about it: overheard where people
// gather (town.js reads the events in state.life.ev), from a friend in conversation, on the Now card (the `now` hook in
// ui/ease.js), in what they think of each other (feelings both ways), and in how they feel (G.moods).
// Joins through hooks only: tick, decide (claim, priority 8), talkMenu, now. Saved as state.outings (bounded).
import { strHash, clamp, fill, pick, TS } from '../core/util.js';
import { dress, occasionFor } from './people.js';
import { centre, tileOf } from '../world/path.js';

const WEEK = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
export function makeOutings(G) {
  const { world, clock } = G, D = world.outings; if (!D) return null;
  const S = () => { const s = (G.state.outings ||= {}); s.list ||= []; s.log ||= []; s.told ||= {}; s.feud ||= {}; s.mend ||= []; s.hearts ||= {}; s.last ||= {}; return s; };
  const P = id => G.people[id], rel = (a, b) => G.social.rel(a, b), pk = (a, b) => (a < b ? a + '|' + b : b + '|' + a);
  const PACE = { planAt: 7, perDay: 3, gap: 80, rowGap: 3, chanceGap: 2, feudDays: 3, ...(D.pace || {}) };
  const BUSY = new RegExp(D.busy || 'work|sleep'), K = D.kinds || {}, cap = s => (s ? s[0].toUpperCase() + s.slice(1) : s);
  const seeded = {}; for (const p of world.relations?.pairs || []) { seeded[p.a + '>' + p.b] = p.f ?? 0; if (!p.oneWay) seeded[p.b + '>' + p.a] = p.f ?? 0; }
  const HEART = {}; for (const h of D.hearts || []) HEART[pk(...h.who)] = h;
  const ROW = {}; for (const r of D.rows || []) ROW[pk(...r.who)] = r;
  const RIVAL = new Set((D.rivals || []).map(w => pk(...w)));
  // the world's overheard lines and what they're doing, merged in once
  { const O = world.town?.overheard; if (O && D.overheard) { O.news ||= {}; for (const k in D.overheard) O.news[k] ||= D.overheard[k]; }
    const N = (world.lines.nature ||= {}); N.mind ||= {}; if (D.mind) N.mind.outing ||= D.mind; }

  // ---- when someone is free: their routine at an hour of today (an hour past midnight is tomorrow's small hours) ----
  function routineAt(p, h) { const R = p.def.routine || {}, di = clock.dayIndex() + (h >= 24 ? 1 : 0), hh = h % 24, wd = WEEK[di % 7], we = wd === 'sat' || wd === 'sun';
    const list = R[wd] || (we ? R.weekend : R.weekday) || R.weekday; if (!list?.length) return { place: 'home', act: 'sit' };
    let cur = list[0]; for (const e of list) if (e[0] <= hh) cur = e; if (list[0][0] > hh) { const y = WEEK[(di + 6) % 7], yl = R[y] || R.weekday || list; cur = yl[yl.length - 1]; }
    return { place: cur[1], act: cur[2] || 'sit' }; }
  const tAt = h => clock.at(clock.day(), h % 24) + (h >= 24 ? 1440 : 0);
  const openAt = (id, h) => { const o = G.places[id]?.open; if (!o) return true; const x = h % 24; return (x >= o[0] && x < o[1]) || (o[1] > 24 && x < o[1] - 24) || (h >= 24 && h < o[1]); };
  const age = p => p.def.age || 30;
  const mine = (id, a) => S().list.some(o => o.who.includes(id) && o.state !== 'done' && o.state !== 'off' && Math.abs(o.at - a) < 180 + (K[o.k]?.mins || 60));
  const withPlayer = (id, a, b) => (G.state.plans || []).some(pl => !pl.done && (pl.by === id || pl.with === id) && pl.at < b + 30 && (pl.until || pl.at + 120) > a - 30);
  function free(p, h, k) { if (!p || p.playing || p.extra) return false; const d = K[k] || {}, a = tAt(h), b = a + (d.mins || 60);
    if (d.adult && age(p) < 21) return false; if (D.curfew?.[p.id] != null && h + (d.mins || 60) / 60 > D.curfew[p.id]) return false;
    for (const x of [h, h + (d.mins || 60) / 120]) if (BUSY.test(routineAt(p, x).act)) return false;
    if (mine(p.id, a) || withPlayer(p.id, a, b)) return false; return true; }
  const placeOk = (pl, who) => !who.some(id => (D.refused?.[pl] || []).includes(id) || (D.never?.[id] || []).includes(pl));
  const fond = (a, b) => Math.min(rel(a, b).f, rel(b, a).f);
  const kin = (a, b) => G.lives?.kin?.(a, b);

  // ---- the day's plans ----
  function rnd(seed) { let x = strHash(seed) || 1; return () => { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return ((x >>> 0) % 100000) / 100000; }; }
  function candidates(r) {
    const out = [], seen = new Set();
    for (const c of D.pairs || []) { const ppl = c.who.map(P).filter(Boolean); if (ppl.length < 2) continue; seen.add(pk(c.who[0], c.who[1])); out.push({ who: c.who, kinds: c.kinds, w: c.w || 1, need: c.need || c.who.length }); }
    // anyone else close enough, now and then, with a kind that suits them both (the cast, and the people they know)
    const cast = Object.values(G.people).filter(p => p.core && !p.playing);
    for (let i = 0; i < cast.length; i++) for (let j = i + 1; j < cast.length; j++) { const a = cast[i], b = cast[j]; if (seen.has(pk(a.id, b.id)) || kin(a.id, b.id) || fond(a.id, b.id) < 35) continue;
      const tr = new Set([...(a.def.personality || []), ...(b.def.personality || [])]), ks = [...new Set([...tr].flatMap(t => D.suits?.[t] || []))]; out.push({ who: [a.id, b.id], kinds: ks.length ? ks : D.suits?._ || ['coffee'], w: .5, need: 2 }); }
    const lately = new Set(S().log.filter(e => clock.time - e.t < 1.6 * 1440).map(e => pk(e.a, e.b))); // the same two again tomorrow: less likely
    return out.map(c => ({ ...c, s: r() * c.w * (1 + fond(c.who[0], c.who[1]) / 100) * (lately.has(pk(c.who[0], c.who[1])) ? .35 : 1) })).sort((a, b) => b.s - a.s); }
  function planDay() {
    const s = S(), d = clock.dayIndex(), r = rnd('out' + d + (G.state.seed || '')), now = clock.hour(), used = new Set(), starts = [];
    s.day = d; s.list = s.list.filter(o => o.state === 'on' || clock.time - o.until < 60); // what's still going on from last night stays
    for (const o of s.list) for (const id of o.who) used.add(id);
    let n = 0; const want = PACE.perDay;
    for (const c of candidates(r)) { if (n >= want) break; const ks = c.kinds.slice().sort(() => r() - .5);
      for (const k of ks) { const d0 = K[k]; if (!d0) continue; if (d0.seasons && !d0.seasons.includes(clock.season())) continue;
        const [h0, h1] = d0.hours, h = Math.round((h0 + r() * (h1 - h0)) * 4) / 4; if (h < now + .5) continue;
        if (starts.some(x => Math.abs(x - h) * 60 < PACE.gap)) continue;
        const who = c.who.filter(id => !used.has(id) && free(P(id), h, k)); if (who.length < Math.min(c.need, c.who.length) || who.length < 2) continue;
        const place = (d0.places || []).find(pl => G.places[pl] && openAt(pl, h) && placeOk(pl, who)); if (!place) continue;
        const at = tAt(h); s.list.push({ id: d + ':' + n + ':' + k, k, who, place, at, until: at + (d0.mins || 60), state: 'plan' }); for (const id of who) used.add(id); starts.push(h); n++; break; } }
    // a feud a day or two old is made up over coffee or a drink (if they're both free)
    for (const m of s.mend.filter(m => m.day <= d && !m.planned)) { const k = ['coffee', 'drinks', 'icecream'].find(k => K[k]); if (!k) continue; const d0 = K[k], h = Math.max(now + 1, d0.hours[0]); if (h > d0.hours[1]) continue;
      const who = m.who.filter(id => !used.has(id) && free(P(id), h, k)); if (who.length < 2) continue; const place = d0.places.find(pl => G.places[pl] && openAt(pl, h)); if (!place) continue;
      const at = tAt(Math.round(h * 4) / 4); s.list.push({ id: d + ':m:' + m.who.join(':'), k, who, place, at, until: at + d0.mins, state: 'plan', mend: 1 }); m.planned = 1; for (const id of who) used.add(id); }
  }

  // ---- where each of them goes: one table, or side by side ----
  const spotsOf = (pl) => { const sc = G.scene(pl.scene); return (pl.spots || []).map(q => typeof q === 'string' ? (sc?.spots[q] ? [sc.spots[q][0], sc.spots[q][1], ({ sit: 'sit', eat: 'sit', lie: 'lie' })[sc.spots[q][2]] || 'stand', sc.spots[q][3]] : null) : q).filter(Boolean); };
  function goalsFor(o) {
    const d0 = K[o.k] || {}, pl = G.places[o.place], ppl = o.who.map(P).filter(Boolean), out = {}; if (!pl) return out;
    const V = G.venues, vd = d0.venue && V?.byId?.[o.place];
    if (vd && V.openAt(vd)) { const ss = V.pickSeats(vd, ppl.length); if (ss.length >= Math.min(2, ppl.length)) { ppl.forEach((p, i) => { const s = ss[i]; if (!s) return; V.reserve?.(p, s, (o.until - clock.time) + 30);
        out[p.id] = { scene: vd.scene, x: s.ap[0], y: s.ap[1], pose: 'sit', face: s.face, place: o.place, act: vd.kind === 'bar' ? 'drink' : d0.act || 'eat' }; }); return out; } }
    // side by side: the first at a spot of the place, the others at the nearest free spots (or tiles) beside them
    const sc = G.scene(pl.scene), all = spotsOf(pl), taken = new Set(), busy = (x, y) => taken.has(x + ',' + y) || Object.values(G.people).some(q => !o.who.includes(q.id) && q.goal?.scene === pl.scene && Math.round(q.goal.x) === x && Math.round(q.goal.y) === y);
    const freeT = (x, y) => sc && sc.solid[y]?.[x] === false && !busy(x, y);
    const base = all.find(s => !busy(s[0], s[1]) && (d0.act !== 'sit' || s[2] === 'sit')) || all.find(s => !busy(s[0], s[1])) || all[0]; if (!base) return out;
    ppl.forEach((p, i) => { let s = null;
      if (i === 0) s = base; else { const near = all.filter(q => !busy(q[0], q[1]) && Math.hypot(q[0] - base[0], q[1] - base[1]) <= 2.5 && q[2] === base[2]).sort((a, b) => Math.hypot(a[0] - base[0], a[1] - base[1]) - Math.hypot(b[0] - base[0], b[1] - base[1]))[0];
        if (near) s = near; else for (const [dx, dy] of [[1, 0], [-1, 0], [2, 0], [-2, 0], [0, 1], [1, 1], [-1, 1]]) if (freeT(base[0] + dx, base[1] + dy)) { s = [base[0] + dx, base[1] + dy, base[2] === 'lie' || base[2] === 'dance' ? base[2] : 'stand']; break; } }
      if (!s) s = [base[0], base[1] + 1, 'stand']; taken.add(s[0] + ',' + s[1]);
      out[p.id] = { scene: pl.scene, x: s[0], y: s[1], pose: s[2] || 'stand', face: s[3], place: o.place, act: d0.act || 'sit' }; });
    // two standing or sitting side by side face each other (a group: toward the first)
    const ids = Object.keys(out); if (ids.length >= 2) for (const id of ids) { const g = out[id]; if (g.pose === 'lie' || g.face) continue; const c = out[ids[0] === id ? ids[1] : ids[0]], dx = c.x - g.x, dy = c.y - g.y;
      g.face = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up'; if (g.pose === 'sit' && (g.face === 'left' || g.face === 'right') && !sitsSide(sc, g)) g.face = 'down'; }
    return out; }
  const sitsSide = (sc, g) => sc?.outdoor; // outdoors a bench or the wharf's edge can be sat on sideways; indoors chairs face their way

  // ---- the decide claim: on an outing, that's where they are ----
  const live = id => S().list.find(o => o.state === 'on' && o.who.includes(id));
  function steer(p, force) {
    if (p.playing || p.hold || p.follow || (p.approach && p.approach > performance.now())) return false;
    const o = live(p.id); if (!o) return false; if (G.planFor?.(p.id)) return false; // a plan with you comes first
    if (G.own?.mustNow?.(p)) return false; // DUTIES: and a shift they must keep (the booth at Saint at ten): the outing goes on without them
    const d0 = K[o.k] || {}, away = d0.away && clock.time >= o.at + d0.away && clock.time < o.until - 10, g0 = (o.goals ||= goalsFor(o))[p.id]; if (!g0) return false;
    const key = `out:${o.id}:${away ? 'away' : 'there'}`; if (!force && p.goalKey === key && p.goal) return true;
    p.goalKey = key; p.goal = { ...g0, out: o.id };
    p.mind = { r: { place: o.place, act: g0.act }, why: { kind: 'outing', who: o.who.find(x => x !== p.id), place: o.place }, key: 'out:' + o.id, hk: '', wx: G.state.weather, at: clock.time, until: o.until, s: 99 };
    const occ = occasionFor(g0.act, G.places[o.place], clock.hour()); if (occ !== p.occasion) { p.occasion = occ; if (!p.dressedByPlayer) dress(p, occ, clock.season(), { place: o.place, act: g0.act, day: clock.day(), weather: G.state?.weather }); }
    if (away) { if (p.scene === G.here() && p.scene) { p.pose = 'stand'; } p.scene = null; p.route = null; p.path = null; p.moving = false; p.transitUntil = o.until - 8; return true; } // out on the water
    if (p.scene !== g0.scene) { if (p.scene && p.scene === G.here()) { const route = G.routeTo?.(p.scene, g0.scene); if (route?.length) { p.route = route; p.path = null; p.pose = 'stand'; return true; } }
      p.scene = null; p.transitUntil = clock.time + 4 + strHash(p.id + o.id) % 10; }
    else p.path = null;
    return true; }

  // ---- how it went ----
  const lim = (k, v) => { const s = seeded[k]; return s == null ? clamp(v, -100, 100) : clamp(v, s - 25, s + 25); }; // the story's own ties drift, within reason
  const traits = p => new Set(p.def.personality || []);
  function closer(a, b, n) { const R = rel(a.id, b.id), Q = rel(b.id, a.id); R.met = Q.met = 1; R.f = lim(a.id + '>' + b.id, R.f + n); Q.f = lim(b.id + '>' + a.id, Q.f + n * .9); }
  function finish(o) {
    o.state = 'done'; const s = S(), ppl = o.who.map(P).filter(p => p && !p.playing); if (ppl.length < 2) return;
    const [a, b] = ppl, d0 = K[o.k] || {}, r = rnd('fin' + o.id), row = ROW[pk(a.id, b.id)], c = G.lives?.compat?.(a, b) || 0, night = clock.hour() >= 21 || clock.hour() < 4;
    if (o.mend) { endFeud(a, b, o); return; }
    // a row: the pairs who can, now and then, more often hot-headed, jealous or late at night; never twice within a few days
    const rowOdds = row ? row.odds + (traits(a).has('hothead') || traits(b).has('hothead') ? .05 : 0) + (traits(a).has('jealous') || traits(b).has('jealous') ? .03 : 0) + (night ? .03 : 0) : 0;
    if (row && r() < rowOdds && clock.dayIndex() - (s.last['row:' + pk(a.id, b.id)] ?? -99) >= PACE.rowGap) return fallOut(a, b, o, row, r);
    for (let i = 0; i < ppl.length; i++) for (let j = i + 1; j < ppl.length; j++) closer(ppl[i], ppl[j], 2 + c * 2 + r() * 2);
    for (const p of ppl) { p.mood = clamp((p.mood ?? 60) + 8, 0, 100); G.moods?.feel(p.id, 'happy', 3, o.who.find(x => x !== p.id)); }
    // a romance the world allows
    const H = HEART[pk(a.id, b.id)]; let kissed = false; if (H) kissed = heart(H, o, r);
    o.out = kissed ? 'kiss' : 'good'; logIt(o, kissed ? 'kiss' : 'outing');
    if (!kissed && D.rumours?.[o.k] && r() < .45) G.social.rumour(fill(pick(D.rumours[o.k]), { a: a.short, b: b.short, place: G.places[o.place]?.name }), [a.id, b.id], seenBy(o));
  }
  function heart(H, o, r) { const s = S(), key = pk(...H.who), st = (s.hearts[key] ||= { n: 0 }), [x, y] = H.who.map(P), R = rel(x.id, y.id), Q = rel(y.id, x.id), [cx, cy] = H.cap || [100, 100];
    st.n++; R.r = clamp(R.r + H.grow[0], 0, cx); if (H.oneWay) Q.f = clamp(Q.f + 1.5, -100, 100); else Q.r = clamp(Q.r + H.grow[1], 0, cy); if (H.oneWay) Q.r = clamp(Q.r + (H.grow[1] || 0) * .5, 0, cy);
    for (const p of [x, y]) G.moods?.feel(p.id, 'love', 20, p === x ? y.id : x.id);
    if (H.to === 'dating' && !R.dating && R.r >= 55 && Q.r >= 45 && st.n >= 2 && !G.social.partnerOf(x.id) && !G.social.partnerOf(y.id)) { R.dating = Q.dating = 1; R.since = Q.since = clock.dayIndex(); G.lives?.tell?.('dating', x, y, o.place, !!H.secret); }
    const k = H.kiss, h = clock.hour() < 5 ? clock.hour() + 24 : clock.hour();
    if (k && (H.to === 'dating' ? R.dating : R.r >= 50 && Q.r >= 30) && !(H.once && st.kissed) && k.places.includes(o.place) && h >= k.hours[0] && h <= k.hours[1]) { st.kissed = clock.time; R.kissed = Q.kissed = 1; o.kiss = 1; return true; }
    return false; }
  function fallOut(a, b, o, row, r) { const s = S(), key = pk(a.id, b.id); s.last['row:' + key] = clock.dayIndex();
    closer(a, b, -12); const R = rel(a.id, b.id), Q = rel(b.id, a.id); if (R.dating) { R.f -= 4; Q.f -= 4; }
    s.feud[key] = { t: clock.time, until: clock.time + PACE.feudDays * 1440 }; const [m0, m1] = row.makeup || [1, 2], due = clock.time + (m0 + r() * (m1 - m0)) * 1440;
    s.mend.push({ who: [a.id, b.id], day: Math.floor(due / 1440), due }); if (s.mend.length > 12) s.mend.shift();
    for (const p of [a, b]) { p.mood = clamp((p.mood ?? 60) - 14, 0, 100); G.moods?.feel(p.id, 'angry', 6, p === a ? b.id : a.id); }
    o.out = 'row'; o.over = pick(row.over || ['nothing at all']); logIt(o, 'row');
    G.lives?.tell?.(R.dating ? 'quarrel' : 'fallout', a, b, o.place, false); }
  function endFeud(a, b, o) { const s = S(), key = pk(a.id, b.id); delete s.feud[key]; s.mend = s.mend.filter(m => pk(...m.who) !== key); closer(a, b, 10);
    for (const p of [a, b]) { G.moods?.clear(p.id, 'angry'); G.moods?.feel(p.id, 'happy', 3, p === a ? b.id : a.id); }
    o.out = 'makeup'; logIt(o, 'makeup'); G.lives?.tell?.('makeup', a, b, o.place, false); }
  // rivals who meet by chance: a cold word, and a wide berth for a while
  function chance(sc) { const s = S(), here = Object.values(G.people).filter(p => p.scene === sc && !p.playing && !p.moving && !p.extra);
    for (let i = 0; i < here.length; i++) for (let j = i + 1; j < here.length; j++) { const a = here[i], b = here[j], key = pk(a.id, b.id); if (!RIVAL.has(key) || Math.hypot(a.x - b.x, a.y - b.y) > 8 * TS) continue;
      if (clock.time - (s.last['clash:' + key] ?? -1e9) < PACE.chanceGap * 1440) continue; s.last['clash:' + key] = clock.time;
      closer(a, b, -3); s.feud[key] = { t: clock.time, until: clock.time + 1440 }; for (const p of [a, b]) G.moods?.feel(p.id, 'angry', 3, p === a ? b.id : a.id);
      if (sc === G.here()) say([a, b], pick(D.clash || [])); return; } }
  const seenBy = o => Object.values(G.people).filter(p => p.scene && G.places[o.place]?.scene === p.scene && !o.who.includes(p.id) && !p.playing).map(p => p.id).slice(0, 6);
  function logIt(o, k) { const s = S(), [a, b] = o.who; const e = { t: Math.round(clock.time), k, o: o.k, a, b, p: o.place, over: o.over || null }; s.log.push(e); if (s.log.length > 40) s.log.shift();
    // town.js overhears this week's news from state.life.ev (lives.js keeps its own budget apart from these: `o`)
    if (k === 'outing' && !['dinner', 'saint', 'lunch', 'sail'].includes(o.k)) return; if (k === 'kiss') return; // a kiss is never small talk
    const L = (G.state.life ||= {}), ev = (L.ev ||= []); ev.push({ t: e.t, k: k === 'row' ? 'row' : k === 'makeup' ? 'makeup' : 'outing', a, b, p: o.place, o: 1 }); if (ev.length > 30) ev.splice(0, ev.length - 30); }

  // ---- if you're there: they talk, they kiss (a moment), they row ----
  let lines = [], lineT = 0;
  function say(ppl, pair) { if (!pair || ppl.length < 2) return; lines = [[ppl[0], pair[0]], [ppl[1], pair[1]]]; lineT = performance.now(); }
  function talkStep() { if (!lines.length || performance.now() < lineT) return; const [p, t] = lines.shift(); if (p.scene === G.here()) G.say(p, t); lineT = performance.now() + 2400; }
  const near = (p, m = G.me()) => p.scene && p.scene === m?.scene && Math.hypot(p.x - m.x, p.y - m.y) < 11 * TS;
  function chatter(o) { const ppl = o.who.map(P).filter(p => p && near(p) && !p.moving); if (ppl.length < 2 || lines.length || G.bubbling?.() || G.ui?.innerBusy?.()) return;
    if (performance.now() < (o.nextTalk || 0)) return; o.nextTalk = performance.now() + 45000 + Math.random() * 40000; if (!G.calm?.ok('chatter', 5000)) return;
    const key = pk(ppl[0].id, ppl[1].id), own = D.talkPairs?.[key], [x, y] = own && key.split('|')[0] !== ppl[0].id ? [ppl[1], ppl[0]] : [ppl[0], ppl[1]];
    const pool = (own && Math.random() < .6 ? own : null) || D.talk?.[o.k] || own; if (!pool?.length) return;
    const pair = pick(pool.filter(l => G.social.sensible(l[0], x) && G.social.sensible(l[1], y))); if (pair) say([x, y], pair); }
  function moment(o) { const ppl = o.who.map(P).filter(Boolean); if (!ppl.every(p => near(p))) return;
    if (o.out === 'kiss' && G.calm?.ok('scene', 6000)) { G.pair(ppl[0], ppl[1], 'kiss', 2800); for (const p of ppl) G.emote(p, 'heart', 3200); if (!HEART[pk(ppl[0].id, ppl[1].id)]?.secret || true) { const H = HEART[pk(ppl[0].id, ppl[1].id)]; if (H && !H.secret) G.social.rumour(fill(pick(D.rumours?.kiss || ['{a} and {b}']), { a: ppl[0].short, b: ppl[1].short, place: G.places[o.place]?.name }), o.who, [G.me().id, ...seenBy(o)]); }
      G.ui?.inner?.(fill(pick(D.seenKiss || ['{a} and {b}. You look away, smiling, and let them have it.']), { a: ppl[0].short, b: ppl[1].short }), { story: true }); }
    else if (o.out === 'row') { for (const p of ppl) G.emote(p, 'cross', 2600); say(ppl, pick(D.row || [])); setTimeout(() => { const p = ppl[1]; if (p && !p.playing) { p.goalKey = null; G.moods?.storm?.(p); } }, 5200); }
    else if (o.out === 'makeup') { G.pair(ppl[0], ppl[1], 'hug', 2400); say(ppl, pick(D.makeup || [])); } }

  // ---- the clock ----
  let acc = 0, slow = 0;
  function tick(dt) {
    talkStep(); if ((acc += dt) < .5) return; acc = 0; const s = S(), h = clock.hour(), d = clock.dayIndex();
    if (s.day !== d && h >= PACE.planAt) planDay();
    for (const o of s.list) {
      if (o.state === 'plan' && clock.time >= o.at) { // it's time: whoever's still free goes (you, if you're one of them, are your own)
        const ok = o.who.filter(id => P(id) && !P(id).playing && !P(id).hold); const w = G.state.weather, d0 = K[o.k] || {};
        if (ok.length < 2 || (d0.weather && !d0.weather.includes(w))) { o.state = 'off'; continue; }
        o.who = ok; o.state = 'on'; o.goals = null; if (clock.time > o.until - 15) { finish(o); continue; } // slept through: it happened without you
        for (const id of ok) { const p = P(id); p.goalKey = null; G.life?.decide(p, true); } }
      else if (o.state === 'on') { if (clock.time >= o.until) { finish(o); for (const id of o.who) { const p = P(id); if (p && !p.playing) { p.mind = null; p.goalKey = null; } } if (o.who.some(id => near(P(id)))) moment(o); else if (o.out === 'kiss') o.out = 'kiss:offscreen'; }
        else chatter(o); } }
    if (++slow % 6 === 0) { const here = G.here(); if (here) chance(here); for (const [k, f] of Object.entries(s.feud)) if (clock.time > f.until) delete s.feud[k]; } // every few seconds: rivals in the room you're in
    if (s.list.length > 24) s.list = s.list.filter(o => o.state === 'plan' || o.state === 'on' || clock.time - o.until < 1440);
  }

  // ---- in conversation: they tell you about it (theirs, or a friend's), now and then ----
  function told(c) { const npc = c.npc, m = G.me(); if (!npc || npc.extra || G.state.callWith || Math.random() > .3 || (G.converse && !G.converse.isMain(c.choices))) return; /* TALK: not in the middle of a conversation */ const s = S();
    const ev = s.log.filter(e => clock.time - e.t < 2 * 1440 && e.a !== m.id && e.b !== m.id && !(s.told[npc.id] || []).includes(e.t + e.a)).reverse();
    for (const e of ev) { const T = D.told || {}, inIt = e.a === npc.id || e.b === npc.id, other = inIt ? (e.a === npc.id ? e.b : e.a) : null;
      if (e.k === 'kiss') continue; // never told: it's theirs
      if (!inIt && !(fond(npc.id, e.a) >= 35 || fond(npc.id, e.b) >= 35)) continue;
      const pool = e.k === 'row' ? (inIt ? T.rowMine : T.row) : e.k === 'makeup' ? T.makeup : inIt ? T.mine : T.heard; if (!pool?.length) continue;
      const what = K[e.o]?.what || e.o, vars = { a: P(e.a)?.short, b: P(inIt ? other : e.b)?.short, what, What: cap(what), place: G.places[e.p]?.name || '', when: G.memory?.when?.(e.t) || 'lately', name: m.short };
      if (inIt) vars.a = npc.short; const t = fill(pick(pool), vars); if (!G.social.sensible(t, npc)) continue;
      if (G.voice?.room && !G.voice.room(c)) return; // SPEECH: their news at a hello with room for it, never tacked onto a reply
      (s.told[npc.id] ||= []).push(e.t + e.a); if (s.told[npc.id].length > 12) s.told[npc.id].shift(); c.lines = [...c.lines, t]; return; } }

  // ---- the Now card: someone you like is out with someone ----
  function nowLines(x) { const m = G.me(); if (!m) return; for (const o of S().list) { if (o.state !== 'on') continue; const ppl = o.who.map(P).filter(Boolean); const pl = G.places[o.place]; if (!pl || pl.scene === G.here()) continue;
      const liked = ppl.filter(p => p !== m && ((rel(p.id, m.id).f >= 35 || rel(m.id, p.id).f >= 35) || rel(m.id, p.id).r >= 25 || rel(p.id, m.id).r >= 25)).sort((a, b) => rel(m.id, b.id).f + rel(m.id, b.id).r - rel(m.id, a.id).f - rel(m.id, a.id).r);
      if (!liked.length || ppl.some(p => p.playing)) continue; const a = liked[0], b = ppl.find(p => p !== a), what = K[o.k]?.what || o.k, love = rel(m.id, a.id).r >= 25;
      for (let i = x.out.length - 1; i >= 0; i--) if (x.out[i].k === 'far' + a.id || x.out[i].k === 'far' + b.id) x.out.splice(i, 1);
      x.add(36, { k: 'out' + o.id, cls: love ? 'love' : '', t: fill(D.now?.line || '{a} is at {place} with {b}', { a: a.short, b: b.short, place: pl.name }), s: fill(D.now?.sub || '{What}', { What: cap(what), what }), a: D.now?.go || 'Go', f: () => G.goTo(pl.scene, pl.id) }); return; } }

  G.on('decide', (p, force) => steer(p, force), { priority: 8, name: 'outings' });
  G.on('tick', dt => { try { tick(dt); } catch (e) { console.warn('outings', e); } }, { name: 'outings' });
  G.on('talkMenu', c => { try { told(c); } catch (e) { console.warn(e); } }, { priority: 14, name: 'outings:told' });
  G.on('now', x => { try { nowLines(x); } catch (e) { console.warn(e); } }, { name: 'outings' });

  const feudWith = id => Object.keys(S().feud).filter(k => k.split('|').includes(id)).map(k => k.split('|').find(x => x !== id));
  // for tests and the cheats
  const debug = { plan: planDay, list: () => S().list, log: () => S().log,
    force(k, who, inMins = 0) { const d0 = K[k]; if (!d0) return null; const at = clock.time + inMins, h = clock.hour() + inMins / 60, place = (d0.places || []).find(pl => G.places[pl] && openAt(pl, h)) || d0.places[0];
      const o = { id: 'f' + Math.round(clock.time) + ':' + k, k, who, place, at, until: at + (d0.mins || 60), state: 'plan' }; S().list.push(o); return o; },
    row(a, b) { const o = { id: 'r' + Math.round(clock.time), k: 'drinks', who: [a, b], place: 'dune_club_bar', at: clock.time, until: clock.time, state: 'on' }; S().list.push(o); fallOut(P(a), P(b), o, ROW[pk(a, b)] || { over: ['nothing'], makeup: [1, 1] }, Math.random); o.state = 'done'; return o; },
    finish: o => finish(o) };
  return { tick, live, feudWith, debug, routineAt, kinds: K };
}
