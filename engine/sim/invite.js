// INVITE: asking people to come to where you are, or to meet you where you're going. World-agnostic; the words and the
// places are world.invite (see the world's SCHEMA.md, "Asking people to join you").
// - Where you are (`where()`): a named place where company makes sense (world.invite.here), a venue, your own home, or
//   someone else's (ask the host first: ui/invite.js).
// - Who'd come (`assess(p, dest)`): how they feel about you, romance (a partner comes more readily), the hour, what they're
//   doing (work, asleep, plans, out with someone), whether they like that kind of place (world.invite.taste, and the places
//   they go anyway), whether someone they're avoiding is there, and rivals (no, and they mean it). In words, never numbers.
// - Sending (`send(ids, dest, kind, o)`): with REACH (sim/reach.js) by phone: a call answered on the line (`o.how` 'phone',
//   `o.live`: the answer at once, shown in the call, not in a notice) or a text answered when they see it (`how` 'text': soon
//   if they're free; after work; in the morning); a note carried by hand only when the phone found no one (`how` 'note').
//   Without REACH: by telephone if you're indoors, else by note. Each answers in their own voice after a realistic delay. A
//   jealous partner may ask who else is there first. `o.decide(a, p)` may settle the answer (a later time offered on the line).
// - Coming: they dress for the place (people.js outfits), leave when they're ready, travel by their usual means (car,
//   bicycle, on foot), walk in at the door (outdoors, from out of sight), find you and join you: they come along with you
//   (`follow`), sit near you when you sit (a seat at your venue's table: they order their own), dance when you dance, and
//   stay a couple of hours. One quiet notice when they arrive (several at once share it; a venue's door says how they got in).
// - Meeting you there: they aim to arrive when you do. Go somewhere else and they get a "Change of plan" note.
// - At your own home with your party on, a yes joins the party as a late guest (sim/host.js steers them).
// Saved: state.invite = { out: [ { id, who, by, kind, dest, how, at, replyAt, ans, stage, leaveAt, arriveAt, until, … } ], n, asked }.
import { clamp, pick, fill, chance, strHash, TS } from '../core/util.js';
import { tileOf, centre, findPath } from '../world/path.js';
import { dress, occasionFor } from './people.js';

export function makeInvite(G) {
  const { world, state, clock } = G, D = world.invite || {}, L = D.lines || {};
  const S = () => { const s = (state.invite ||= {}); s.out ||= []; s.n ||= 0; s.asked ||= {}; return s; };
  const me = () => G.me(), P = id => G.people[id], now = () => clock.time;
  const rel = (a, b) => G.social.rel(a, b);
  const HERE = new Set((D.here || []).filter(id => G.places[id]));
  const MAX = D.max || 4;
  const traitsOf = p => [...(p.def.traits || []), ...(p.def.personality || [])];
  const pron = p => { const s = p?.def?.look?.sex; return s === 'm' ? { they: 'he', them: 'him', their: 'his', They: 'He' } : s === 'f' ? { they: 'she', them: 'her', their: 'her', They: 'She' } : { they: 'they', them: 'them', their: 'their', They: 'They' }; };
  const together = (a, b) => { const R = rel(a, b), M = rel(b, a); return !!(R.dating || R.lovers || R.engaged || M.dating || M.lovers || M.engaged); };
  const hh = t => { const h = ((t % 1440) + 1440) % 1440 / 60, H = Math.floor(h), mm = Math.round((h - H) * 60); return `${((H + 11) % 12) + 1}${mm ? ':' + String(mm).padStart(2, '0') : ''}${H < 12 ? 'am' : 'pm'}`; };
  const names = list => list.length <= 1 ? (list[0] || '') : list.slice(0, -1).join(', ') + ' and ' + list.at(-1);
  // a line from their own voice, else the shared pool; only ones that make sense now (TALK's sensible)
  function say(p, k, vars = {}) {
    const v = { name: me()?.short || '', who: p?.short || '', ...pron(p), ...vars }, own = [].concat(D.voices?.[p?.id]?.[k] || []), all = [].concat(L[k] || []);
    const ok = list => list.filter(t => !G.social?.sensible || G.social.sensible(fill(t, v), p, { places: false }));
    const t = pick(ok(own)) || pick(ok(all)) || pick(own) || pick(all) || ''; // their own words if they fit the hour, else anyone's that do
    return fill(t, v);
  }

  // ======================= where you are, and where you're going =======================
  const sameHouse = (a, b) => { const A = G.scene(a)?.home, B = G.scene(b)?.home; return !!A && !!B && (A === B || (!!A.building && A.building === B.building)); };
  const isHouse = scId => !!G.scene(scId)?.home && (sameHouse(scId, me()?.def.home?.scene) || !!G.household?.(scId));
  const resolve = (sc, s0) => (typeof s0 === 'string' ? sc?.spots?.[s0] : s0);
  const openAt = (id, h = clock.hour()) => { const d = G.venues?.byId?.[id]; if (d && G.venues.openAt) return G.venues.openAt(d, h); const o = G.places[id]?.open; if (!o) return true; return (h >= o[0] && h < o[1]) || (o[1] > 24 && h < o[1] - 24); };
  const placeDest = id => { const pl = G.places[id]; return pl ? { kind: 'place', place: id, scene: pl.scene, name: pl.name } : null; };
  function homeDest(scId, m = me()) { const hh0 = G.household?.(scId), mine = sameHouse(scId, m.def.home?.scene);
    const hosts = Object.values(G.people).filter(p => p !== m && !p.extra && sameHouse(p.def.home?.scene, scId));
    const owner = mine ? m : hosts.find(p => p.core) || hosts[0] || null;
    return { kind: 'home', mine, scene: scId, place: owner ? `visit:${owner.id}` : null, host: owner?.id || null, name: mine ? 'home' : (hh0?.title || G.scene(scId)?.name || 'the house') }; }
  // the named place you're at (or null)
  function where(m = me()) {
    if (!m?.scene) return null; const sc = G.scene(m.scene); if (!sc) return null;
    const d = G.venues?.here?.(); if (d && HERE.has(d.id) && G.places[d.id]?.scene === m.scene) return placeDest(d.id);
    const isPlace = [...HERE].some(id => G.places[id].scene === m.scene); // a club or a restaurant is built like a house: a place first
    if (!sc.outdoor && !isPlace) return isHouse(m.scene) ? homeDest(m.scene, m) : null;
    let best = null, bd = sc.outdoor ? 9 : 16;
    for (const id of HERE) { const pl = G.places[id]; if (pl.scene !== m.scene) continue; for (const s0 of pl.spots || []) { const s = resolve(sc, s0); if (!s) continue; const dd = Math.hypot(s[0] + .5 - m.x / TS, s[1] + .5 - (m.y - 4) / TS); if (dd < bd) { bd = dd; best = id; } } }
    return best ? placeDest(best) : null;
  }
  // where a trip is going (a map pin, a door), as a destination
  function destOf(pl) {
    if (!pl) return null; if (pl.id && HERE.has(pl.id)) return placeDest(pl.id);
    if (pl.door) { const d = G.outdoor.doors.find(d => d.x === pl.door[0] && d.y === pl.door[1]); const sc = d && G.scene(d.to); if (!sc) return null;
      const ids = [...HERE].filter(id => G.places[id].scene === d.to); if (ids.length) return placeDest(ids[0]);
      if (isHouse(d.to)) { const h = homeDest(d.to); return h.mine ? h : null; } return null; } // your own home, or a public place (not someone else's house)
    const t = pl.tile || [pl.x, pl.y]; let best = null, bd = 8; const sc = G.outdoor;
    for (const id of HERE) { const p0 = G.places[id]; if (p0.scene !== sc.id) continue; for (const s0 of p0.spots || []) { const s = resolve(sc, s0); if (!s) continue; const dd = Math.hypot(s[0] - t[0], s[1] - t[1]); if (dd < bd) { bd = dd; best = id; } } }
    return best ? placeDest(best) : null;
  }
  const sameDest = (a, b) => !!a && !!b && (a.place && a.place === b.place || (a.kind === 'home' && b.kind === 'home' && sameHouse(a.scene, b.scene)) || (a.scene === b.scene && !G.scene(a.scene)?.outdoor && a.kind === b.kind));
  // a point on the open map for a destination (its door, or its first spot)
  function destPt(dest) { const sc = G.scene(dest.scene); if (sc?.outdoor) { const pl = G.places[dest.place], s = (pl?.spots || []).map(s0 => resolve(sc, s0)).find(Boolean); return s ? [s[0], s[1]] : null; }
    const d = G.outdoor.doors.find(d => d.to === dest.scene) || G.outdoor.doors.find(d => sameHouse(d.to, dest.scene)); return d ? [d.x, d.y] : null; }
  const cats = dest => dest.kind === 'home' ? ['home'] : [].concat(world.where?.of?.[dest.place] || world.where?.of?.[G.places[dest.place]?.name] || []).concat(G.places[dest.place]?.party ? ['night'] : []);
  // may you ask people here? (open, and a place where it makes sense)
  function canHere(m = me()) { const w = where(m); if (!w) return null; if (w.kind === 'place' && !openAt(w.place)) return { ...w, closed: true }; return w; }

  // ======================= who'd come =======================
  function routineAt(p, t) { const s = state.time; state.time = t; try { return G.routineNow(p); } finally { state.time = s; } }
  const BUSY = /work|train|lifeguard|shoot|study|cook/;
  function freeAt(p, sleepToo) { const a0 = routineAt(p, now()).act; for (let k = 1; k <= 64; k++) { const t = now() + k * 15, a = routineAt(p, t).act; if (BUSY.test(a0) ? !BUSY.test(a) : a !== a0 && (!sleepToo || a !== 'sleep')) return Math.ceil(t / 15) * 15; } return null; } // on the quarter hour ("until 1pm", not 1:01)
  // who is there: where you are (here), or at the place you're going (meet: indoors, everyone in it; outdoors, those near it)
  function peopleAt(dest, m) { if (!dest || (m.scene && (dest.scene === m.scene || sameHouse(dest.scene, m.scene)))) return G.peopleHere();
    const pt = G.scene(dest.scene)?.outdoor ? destPt(dest) : null; return Object.values(G.people).filter(q => q.scene === dest.scene && (!pt || Math.hypot(q.x / TS - pt[0], q.y / TS - pt[1]) < 12)); }
  const minded = (p, m, dest) => peopleAt(dest, m).filter(q => q !== m && q !== p && !q.extra && q.pose !== 'sleep' && (rel(q.id, m.id).r >= 30 || rel(m.id, q.id).r >= 30 || rel(m.id, q.id).lx || rel(q.id, m.id).lx) && !together(q.id, m.id));
  function avoidHere(p, m, dest) { const feud = new Set(G.outings?.feudWith?.(p.id) || []); return peopleAt(dest, m).find(q => q !== m && q !== p && !q.extra && q.pose !== 'sleep' && (feud.has(q.id) || rel(p.id, q.id).f <= -40 || rel(p.id, q.id).lx)) || null; }
  function taste(p, dest) { const T = D.taste || {}, cs = cats(dest), h = clock.hour(), late = h >= 23 || h < 5; let d = 0;
    for (const t of traitsOf(p)) { const x = T[t]; if (!x) continue; d += x.all || 0; for (const c of cs) d += x[c] || 0; if (late) d += x.late || 0; if (x.places?.[dest.place]) d += x.places[dest.place]; }
    // the places they go anyway
    if (dest.place && Object.values(p.def.routine || {}).some(day => Array.isArray(day) && day.some(e => e[1] === dest.place))) d += .15;
    return d; }
  const hostFor = (dest, m = me()) => dest?.kind === 'home' && dest.mine && G.host?.live?.()?.host === m.id && sameHouse(G.host.live().scene, dest.scene) ? G.host.live() : null;
  // what they'd likely say, and why, in words: { p, word, status, why, until, other, ok }
  function assess(p, dest, m = me()) {
    const R = rel(p.id, m.id), partner = together(p.id, m.id), tr = traitsOf(p), h = clock.hour(), act = G.routineNow(p).act;
    const asleep = p.pose === 'sleep' || (act === 'sleep' && !p.scene) || (act === 'sleep' && p.goal?.pose === 'sleep');
    const busy = !asleep && (BUSY.test(act) || /work|shoot|lifeguard/.test(p.goal?.act || ''));
    const plan = (state.plans || []).find(pl => !pl.done && pl.comes !== false && (pl.with === p.id || pl.by === p.id) && pl.with !== m.id && pl.by !== m.id && pl.at < now() + 90 && pl.until > now());
    const out = G.outings?.live?.(p.id), outWith = out ? (out.who || []).filter(x => x !== p.id).map(x => P(x)?.short).filter(Boolean)[0] : null;
    const other = avoidHere(p, m, dest), rival = R.f <= -25 && !partner;
    const dislike = taste(p, dest), lateNight = h >= 1 && h < 7;
    let pr = .2 + R.f / 95 + R.r / 160 + ((p.mood ?? 60) - 50) / 250 + dislike + (partner ? .4 : 0) + (p.core ? 0 : -.04);
    if (lateNight) pr -= tr.includes('night_owl') || tr.includes('party_animal') ? .1 : .4; if (h >= 22.5 && tr.includes('early_riser')) pr -= .15;
    if (plan) pr -= partner ? .25 : .5; if (out) pr -= .15; if (other) pr -= .6; if (p.drunk > 70) pr -= .2;
    if (dest.kind === 'home' && !dest.mine) pr -= .05;
    pr = clamp(pr, .03, .97);
    const until = busy ? freeAt(p) : asleep ? freeAt(p, true) : null, soon = busy && until && until - now() <= 75;
    const where0 = p.scene ? (G.atHome?.(p) ? 'at home' : G.whereIs(p)) : 'out';
    let why = '', word, status;
    if (asleep) { why = 'asleep'; status = 'Asleep'; word = partner && h < 1.5 ? 'asleep, but might wake' : 'asleep'; }
    else if (busy) { why = 'busy'; status = `${/shoot/.test(act) ? 'On a shoot' : /train|study/.test(act) ? 'Busy' : 'Working'}${until ? ' until ' + hh(until) : ''}`; word = soon ? `after ${hh(until)}, maybe` : until ? `busy until ${hh(until)}` : 'busy'; }
    else if (rival) { why = 'rival'; status = cap(where0); word = 'no chance'; }
    else if (other) { why = 'avoid'; status = cap(where0); word = `not with ${other.short} there`; }
    else if (plan) { why = 'plans'; status = 'Has plans'; word = pr >= .45 ? 'maybe' : 'has plans'; }
    else { status = outWith ? `Out with ${outWith}` : cap(where0); word = pr >= .7 ? 'probably yes' : pr >= .45 ? 'maybe' : pr >= .22 ? 'probably not' : 'unlikely'; if (lateNight && pr < .45) word = 'it\'s late for them'; }
    return { p: pr, word, status, why, until, other, partner, rival, soon, free: !asleep && !busy, dislike };
  }
  // everyone you could ask, best first (here: not those already with you)
  function candidates(dest, mode = 'here', m = me()) {
    const s = S(), out = [];
    for (const p of Object.values(G.people)) { if (p === m || p.extra || p.playing || (p.def.age || 30) < 16) continue; const R = rel(p.id, m.id), M = rel(m.id, p.id); if (!R.met && !M.met) continue;
      if (p.scene && p.scene === m.scene && mode === 'here') continue; // already here
      const a = assess(p, dest, m), pend = live(p.id), recent = s.asked[p.id] && now() - s.asked[p.id] < (D.again || 90);
      out.push({ p, a, pend: !!pend, recent: !!recent, score: a.p + (p.core ? .08 : 0) + (a.free ? .3 : 0) + (a.partner ? .3 : 0) + Math.max(R.f, M.f) / 400 - (a.rival ? 1 : 0) - (pend || recent ? 2 : 0) }); }
    out.sort((x, y) => y.score - x.score); return out.filter((x, i) => i < 40 || x.p.core); // the cast always listed (a rival too, at the end), then the best of everyone else
  }

  // ======================= asking =======================
  const live = id => S().out.find(g => g.who === id && !['done', 'no', 'off'].includes(g.stage)) || null;
  const pending = () => S().out.filter(g => g.by === me()?.id && !['done', 'no', 'off'].includes(g.stage));
  // how long until they answer: a telephone at home is quick; a message, or a note carried across town, takes a while
  function replyIn(p, how, a) {
    const m = me(), h = clock.hour(), R = rel(p.id, m.id);
    if (a.why === 'asleep' && !(a.partner && h < 1.5)) return (h < 9 ? 9 - h : 24 - h + 9) * 60 + 20 + Math.random() * 60; // in the morning
    let mins;
    if (how === 'text' && G.reach) return clamp(G.reach.textDelay(p) - Math.max(0, R.f) / 40, 1.5, 24 * 60);
    if (how === 'call') mins = G.atHome?.(p) ? 2 + Math.random() * 3 : G.scene(p.scene)?.inside ? 7 + Math.random() * 8 : 14 + Math.random() * 14; // home: they pick up; out: a message finds them
    else { const a0 = G.outdoorPos(p), b0 = G.outdoorPos(m), d = a0 && b0 ? Math.hypot(a0[0] - b0[0], a0[1] - b0[1]) : 60; mins = 8 + d / 7 + Math.random() * 8; }
    if (a.why === 'busy') mins += 8; return clamp(mins - R.f / 25, 2, 45);
  }
  function tripOf(p, dest) { const a0 = G.outdoorPos(p) || (() => { const d = G.outdoor.doors.find(d => d.to === p.def.home?.scene); return d ? [d.x, d.y] : null; })(), b0 = destPt(dest);
    const d = a0 && b0 ? Math.hypot(a0[0] - b0[0], a0[1] - b0[1]) : 40, walk = 3 + d / 3, ride = G.ride?.(p) || 'bicycle';
    if (p.scene === dest.scene || sameHouse(p.scene, dest.scene)) return { mode: 'walk', mins: 1 };
    if (walk <= 10) return { mode: 'walk', mins: Math.round(walk) }; return { mode: ride === 'car' ? 'car' : 'bicycle', mins: Math.round(4 + d / (ride === 'car' ? 9 : 5)) }; }
  const actAt = dest => dest.kind === 'home' ? 'sit' : D.act?.[dest.place] || 'sit';
  const occFor = (dest, at) => { const h = ((at % 1440) / 60); return dest.kind === 'home' ? (h >= 19 || h < 4 ? 'night' : 'day') : occasionFor(actAt(dest), G.places[dest.place], h); };
  // dest: where; kind 'here' (come to me) or 'meet' (meet me there, aiming for `at`); returns the records
  function send(ids, dest, kind = 'here', o = {}) {
    const m = me(), s = S(); if (!m || !dest) return [];
    const how = o.how || (G.reach ? 'text' : G.notes?.canCall?.() ? 'call' : 'note'), batch = ++s.n, out = [], party = hostFor(dest, m);
    for (const id of ids.slice(0, MAX)) { const p = P(id); if (!p || live(id)) continue;
      const a = assess(p, dest, m), replyAt = o.live ? now() : now() + (G.state.cheats?.comeAlways ? 1.5 + Math.random() * 3 : replyIn(p, how, a)); let ans = 'no', pool = 'no', leave = null;
      if (a.rival) { ans = chance(.03) ? 'yes' : 'no'; pool = ans === 'yes' ? 'yes' : 'rival'; }
      else if (a.why === 'asleep') { if (a.partner && clock.hour() < 1.5 && how !== 'text' && how !== 'note' && chance(.3)) { ans = 'yes'; pool = 'yesPartner'; } else pool = 'asleep'; }
      else if (a.why === 'busy' && !(how === 'text' && a.until && replyAt >= a.until)) { /* a text read after work is answered as from someone free: never "working till" */ if (a.soon && chance(clamp(a.p + .15, 0, .95))) { ans = 'yes'; pool = 'yesLater'; leave = a.until; } else pool = 'busy'; }
      else if (a.why === 'avoid') pool = 'avoid';
      else if (a.why === 'plans' && !chance(a.p)) pool = 'plans';
      else if (kind === 'here' && dest.kind === 'place' && !openAt(dest.place, (clock.hour() + .75) % 24)) pool = 'closed';
      else if (chance(a.p)) { ans = 'yes'; pool = a.partner ? 'partner' : 'yes'; }
      else pool = a.dislike <= -.15 ? 'dislike' : clock.hour() >= 1 && clock.hour() < 7 ? 'late' : 'no';
      const dd = o.decide?.(a, p); if (dd) ({ ans, pool, leave = null } = dd); // REACH: settled on the line (come after work, or insisted)
      else if (G.state.cheats?.comeAlways) { ans = 'yes'; pool = a.partner ? 'partner' : 'yes'; leave = null; } // REACH's cheat: they simply come
      // a jealous partner asks who else is there first
      if (ans === 'yes' && !o.insist && !G.state.cheats?.comeAlways && a.partner && traitsOf(p).includes('jealous') && minded(p, m, dest).length) { ans = 'ask'; pool = 'jealousAsk'; }
      const g = { id: `${batch}.${id}`, batch, who: id, by: m.id, kind, dest, how, at: now(), replyAt: Math.round(replyAt), ans, pool, leave, stage: 'asked', target: o.at || null, origin: m.scene, party: party?.id || null, other: a.other?.short || null, until0: a.until || null, quiet: o.live || undefined, insist: o.insist || undefined, wear: o.wear || undefined };
      s.out.push(g); out.push(g); s.asked[id] = now(); rel(p.id, m.id).met = 1; }
    if (o.live) for (const g of out) answerDue(g); // REACH: answered on the line, now
    if (s.out.length > 40) s.out = s.out.filter(g => !['done', 'no', 'off'].includes(g.stage)).concat(s.out.filter(g => ['done', 'no', 'off'].includes(g.stage)).slice(-12));
    return out;
  }
  // the time they'd set off and get there (a 'meet' aims at your arrival)
  function schedule(g, p) {
    const dest = g.dest, ready = g.replyAt + (needsChange(p, dest, g.target || g.replyAt, g) ? 12 + (strHash(p.id) % 10) + (traitsOf(p).includes('vain') ? 8 : 0) : 3), t = tripOf(p, dest), slow = traitsOf(p).some(x => x === 'late' || x === 'careless') ? 10 : 0;
    let leave = Math.max(ready, g.leave || 0), arrive = leave + t.mins + slow;
    if (g.kind === 'meet' && g.target) { const want = g.target + ((strHash(p.id + g.batch) % 13) - 4); if (want - t.mins > leave) { leave = want - t.mins - slow; arrive = want; } }
    g.leaveAt = Math.round(leave); g.arriveAt = Math.round(arrive); g.ride = t.mode; }
  const needsChange = (p, dest, at, g) => !p.dressedByPlayer && !g?.wear && occFor(dest, at) !== p.occasion; // (no changing when made to come in what they slept in)

  // ======================= answers come back =======================
  let answered = [], arrivals = [], flushT = 0, asking = null;
  function answerDue(g) {
    const p = P(g.who), m = P(g.by); if (!p || !m) { g.stage = 'off'; return; }
    const vars = { place: g.dest.name, other: g.other || '', until: g.until0 ? hh(g.until0) : '' };
    if (g.ans === 'ask') { g.stage = 'ask'; g.line = say(p, 'jealousAsk', vars); return; }
    g.line = say(p, g.pool === 'partner' ? 'partner' : g.pool, vars) || say(p, g.pool === 'partner' ? 'yesPartner' : g.ans === 'yes' ? 'yes' : 'no', vars);
    if (g.ans === 'yes') { g.stage = 'coming'; schedule(g, p); if (g.party) joinParty(g, p); }
    else { g.stage = 'no'; if (g.pool === 'rival') G.social.bump(p.id, m.id, -1); }
    keep(p, g); if (m === me() && !g.quiet) answered.push(g); // REACH: an answer heard on the line needs no notice
  }
  // the answer goes into your notes (read: the notice says it), so the journal has it
  function keep(p, g) { const N = G.notes; if (!N || g.how === 'phone') return; const box = N.box(g.by); box.unshift({ id: ++state.noteId, read: true, at: now(), from: p.id, kind: g.how === 'text' ? 'text' : 'note', phone: g.how === 'call' || g.how === 'text' || undefined, ans: g.ans === 'yes' || g.ans === 'ask' ? 'yes' : 'no', mood: g.ans === 'yes' ? 'warm' : 'cool', text: `${g.line}\n— ${p.short}` }); if (box.length > 40) box.pop(); } // REACH: a text answered is kept as a text; a call is heard, not kept
  function flushAnswers() {
    if (!answered.length) return; const A = answered; answered = [];
    const yes = A.filter(g => g.stage === 'coming' || g.party), no = A.filter(g => g.stage === 'no'), q = A.filter(g => g.stage === 'ask');
    for (const g of q) askJealous(g);
    if (!yes.length && !no.length) return;
    const nm = g => P(g.who)?.short || '', first = yes[0] || no[0], soon = yes.length ? Math.max(1, Math.round(Math.min(...yes.map(g => g.arriveAt)) - now())) : 0;
    const title = yes.length ? `${names(yes.map(nm))} ${yes.length > 1 ? 'are' : 'is'} coming${no.length ? ` · ${names(no.map(nm))} can't` : ''}` : `${names(no.map(nm))} can't come`;
    const sub = `${nm(first)}: "${first.line}"${yes.length ? ` ${first.kind === 'meet' ? `They'll meet you at ${first.dest.name === 'home' ? 'yours' : first.dest.name}.` : soon < 50 ? `About ${soon < 8 ? 'a few' : Math.round(soon / 5) * 5} minutes.` : `By ${hh(Math.min(...yes.map(g => g.arriveAt)))}.`}` : ''}`;
    G.toast(title, sub, { pri: yes.length ? 2 : 1, key: 'inv-ans-' + first.id });
  }
  // "Who else is there?": tell the truth, or don't
  function askJealous(g, now0) { // now0: on the line (REACH), at once
    const p = P(g.who), m = me(); if (!p || !m || m.id !== g.by) { g.stage = 'off'; return; }
    if (!now0 && (G.ui.blocking() || G.momentView?.())) { asking = g; return; } asking = null;
    const who = minded(p, m, g.dest).map(q => q.short), vars = { place: g.dest.name };
    G.ui.choose(p.short, `${p.short}: "${g.line}"`, [
      { t: who.length ? `Tell the truth: ${names(who)}` : 'Tell the truth', f: () => { g.line = say(p, 'jealousHonest', vars); go(g, p, false); } },
      { t: 'Just a few people', f: () => { g.line = say(p, 'jealousFine', vars); go(g, p, true); } },
      { t: 'Tell them not to come', f: () => { g.stage = 'no'; G.social.bump(p.id, m.id, -1); } }]);
    const go = (g, p, fib) => { g.ans = 'yes'; g.fib = fib ? who : null; g.replyAt = now(); g.stage = 'coming'; schedule(g, p); keep(p, g); G.toast(`${p.short} is coming`, `"${g.line}"`, { pri: 2, key: 'inv-ans-' + g.batch }); };
  }
  // your party at home: they join it as a late guest
  function joinParty(g, p) { const ev = G.host?.live?.(); if (!ev || ev.id !== g.party) return; if (!ev.guests.some(x => x.id === p.id)) ev.guests.push({ id: p.id, yes: true, comes: true, replyAt: g.replyAt, arriveAt: g.arriveAt, late: 1 }); else { const x = ev.guests.find(x => x.id === p.id); x.yes = true; x.comes = true; x.arriveAt = g.arriveAt; }
    g.stage = 'party'; p.goalKey = null; }

  // ======================= coming, arriving, joining =======================
  function dressFor(p, g) { const occ = g.wear || occFor(g.dest, g.arriveAt); /* REACH: woken and made to come: in their night things */ if (occ !== p.occasion && !p.dressedByPlayer) { p.occasion = occ; dress(p, occ, clock.season()); } }
  // a tile where someone can appear unseen: indoors the door, outdoors a little way off, out of sight
  function entrance(scId, m) { const sc = G.scene(scId); if (!sc) return null;
    if (!sc.outdoor) { const e = G.entranceTo(scId); return e ? [e[0], e[1]] : null; }
    const ref = m && m.scene === scId ? [tileOf(m.x), tileOf(m.y - 4)] : destPt({ scene: scId, place: null }) || [Math.floor(sc.w / 2), Math.floor(sc.h / 2)], seed = strHash(scId + now());
    for (let r = 14; r >= 9; r -= 2) for (let k = 0; k < 16; k++) { const a = (k / 16 + (seed % 16) / 16) * Math.PI * 2, x = Math.round(ref[0] + Math.cos(a) * r), y = Math.round(ref[1] + Math.sin(a) * r * .8);
      if (sc.solid[y]?.[x] !== false) continue; const path = findPath(sc, x, y, ref[0], ref[1], { toSolid: true }); if (path && path.length < r * 3) return [x, y]; }
    return ref; }
  const free = (sc, x, y, p) => sc.solid[y]?.[x] === false && !Object.values(G.people).some(q => q !== p && q.scene === sc.id && ((q.goal?.scene === sc.id && q.goal.x === x && q.goal.y === y) || (tileOf(q.x) === x && tileOf(q.y - 4) === y && !q.moving)));
  function beside(p, m, pose = 'stand') { const sc = G.scene(m.scene), tx = tileOf(m.x), ty = tileOf(m.y - 4), k = strHash(p.id) % 4;
    const ring = [[1, 0], [-1, 0], [1, 1], [-1, 1], [0, 1], [2, 0], [-2, 0], [1, -1], [-1, -1], [2, 1], [-2, 1]], order = [...ring.slice(k), ...ring.slice(0, k)];
    for (const [dx, dy] of order) if (free(sc, tx + dx, ty + dy, p)) return { scene: m.scene, x: tx + dx, y: ty + dy, pose, face: dx > 0 ? 'left' : dx < 0 ? 'right' : 'up', act: pose === 'dance' ? 'dance' : 'chat' };
    return null; }
  // a seat near you: a free one at your venue (they sit down at it and order), else a chair, sofa or towel nearby
  function seatNear(p, m) { const sc = G.scene(m.scene); if (!sc) return null; const V = G.venues, d = V?.here?.();
    if (d && d.type === 'menu' && V.openAt(d) && V.freeSeats) { const s = V.freeSeats(d).filter(s => !s.standing).map(s => ({ s, d: Math.hypot(s.px - m.x, s.py - m.y) })).filter(x => x.d < 3.6 * TS && x.d > 4).sort((a, b) => a.d - b.d)[0]?.s; if (s) return { venue: d, seat: s }; }
    const lie = m.pose === 'lie', want = lie ? ['lie', 'sit'] : ['sit'], taken = (x, y) => !free(sc, x, y, p); let best = null, bd = 4.5 * TS;
    const tryS = q => { if (!q || !want.includes(q[2] === 'eat' ? 'sit' : q[2]) || taken(q[0], q[1])) return; const dd = Math.hypot(centre(q[0]) - m.x, centre(q[1]) + 4 - m.y); if (dd < bd && dd > 6) { bd = dd; best = q; } };
    for (const o of sc.objects || []) if (o.kind === 'furniture' && o.f?.id && o.t !== 'bed') tryS(sc.spots?.[o.f.id]);
    const w = where(m); if (w?.place && G.places[w.place]) for (const s0 of G.places[w.place].spots || []) tryS(resolve(sc, s0));
    return best ? { spot: best } : null; }
  const seated = m => m.sitting || m.pose === 'sit' || m.pose === 'lie';
  let dancedAt = -1e9; const dancing = m => m.pose === 'dance' || (performance.now() - dancedAt < 40000 && !m.moving && !seated(m)); // a dance lasts a song; a friend who joins you keeps dancing a while
  function steer(p, force) {
    const g = live(p.id); if (!g || p.playing || p.hold || g.stage === 'party') return false; const m = me(); if (!m || g.by !== m.id) return false;
    if (g.stage === 'coming' || g.stage === 'there' || g.stage === 'waiting') {
      if (now() < g.leaveAt) return false; // still getting ready: their own evening, for now
      if (!g.dressed) { g.dressed = 1; dressFor(p, g); }
      const dsc = m.scene && (g.dest.scene === m.scene || (g.dest.kind === 'home' && sameHouse(g.dest.scene, m.scene))) ? m.scene : g.dest.scene;
      if (p.scene !== dsc) { const key = `inv:${g.id}:go:${dsc}`; if (p.goalKey === key && p.goal) return true;
        const e = entrance(dsc, m) || [1, 1]; p.goalKey = key; p.goal = { scene: dsc, x: e[0], y: e[1], pose: 'stand', act: 'stroll', place: g.dest.place || 'visit' };
        if (p.scene && p.scene === G.here()) { const r = G.routeTo?.(p.scene, dsc); if (r?.length) { p.route = r; p.path = null; p.pose = 'stand'; return true; } }
        p.scene = null; p.route = null; p.path = null; p.moving = false; p.transitUntil = Math.max(now() + 2, g.arriveAt); return true; }
      if (m.scene === dsc) { const s = beside(p, m); if (!s) return false; const key = `inv:${g.id}:to:${s.x},${s.y}`; if (!force && p.goalKey === key && p.goal) return true; p.goalKey = key; p.goal = { ...s, place: g.dest.place || 'visit' }; p.path = null; return true; }
      // there before you: wait at the place itself
      const key = `inv:${g.id}:wait`; if (!force && p.goalKey === key && p.goal) return true; const sp = g.dest.place ? G.life.spotFor(p, g.dest.place, actAt(g.dest)) : null; if (!sp) return false;
      p.goalKey = key; p.goal = { ...sp, act: sp.act || actAt(g.dest) }; p.path = null; return true; }
    if (g.stage === 'with') {
      if (p.follow !== m.id || p.scene !== m.scene) return false; // the follow brings them along
      let s = null;
      if (dancing(m)) s = beside(p, m, 'dance');
      else if (seated(m)) { const q = seatNear(p, m);
        if (q?.venue) { const V = G.venues; p.goalKey = 'inv:seat'; V.walk(p, q.seat.ap, () => { V.seatPerson(p, q.seat); const T = V.sitDown(p, q.venue, q.seat); T.npc = true; T.minutes = 45 + strHash(p.id) % 25; V.serve(T); }, q.venue); return true; }
        if (q?.spot) s = { scene: m.scene, x: q.spot[0], y: q.spot[1], pose: q.spot[2] === 'lie' ? 'lie' : 'sit', face: q.spot[3] || 'down', act: 'sit' }; }
      if (!s) return false; const key = `inv:with:${s.x},${s.y},${s.pose}`; if (!force && p.goalKey === key && p.goal) return true; p.goalKey = key; p.goal = { ...s, place: g.dest.place || 'visit' }; p.path = null; return true; }
    return false;
  }
  const near = (p, m, r) => p.scene === m.scene && Math.hypot(p.x - m.x, p.y - m.y) < r;
  function joined(g, p, m) {
    g.stage = 'with'; g.joinedAt = now(); const [a, b] = D.stay || [140, 210]; g.until = now() + a + (strHash(p.id + g.batch) % Math.max(1, b - a));
    p.follow = m.id; p.goalKey = null; p.face = p.x < m.x ? 'right' : 'left';
    const caught = g.fib && minded(p, m, g.dest).length; if (caught) { G.social.bump(p.id, m.id, -4, -2); G.emote?.(p, 'cross', 2400); }
    const ins = g.insist && !G.state.cheats?.comeAlways ? g.insist : null; if (ins) G.emote?.(p, ins === 'woken' ? 'dots' : 'cross', 2600); // REACH: made to come: they say so
    setTimeout(() => G.say(p, caught ? say(p, 'jealousCaught') : ins ? (G.reach?.arriveLine?.(p, ins) || say(p, 'hello')) : say(p, g.dest.kind === 'home' || !together(p.id, m.id) ? 'hello' : 'helloPartner', { place: g.dest.name })), 500);
    if (together(p.id, m.id) && !ins) G.emote?.(p, 'heart', 2600); if (!ins) G.social.bump(p.id, m.id, 2); G.memory?.note?.(p.id, 'visited');
    arrivals.push(g); }
  function flushArrivals() { if (!arrivals.length) return; const A = arrivals; arrivals = []; const ps = A.map(g => P(g.who)).filter(Boolean); if (!ps.length) return;
    const g = A[0], p = ps[0], vars = { who: p.short, ...pron(p) }, door = D.door?.[g.dest.place], ride = D.ride?.[g.ride];
    const sub = fill(pick(door || ride || ['']) || '', vars);
    G.toast(`${names(ps.map(q => q.short))} ${ps.length > 1 ? 'are' : 'is'} here`, sub, { pri: 2, key: 'inv-here-' + g.id }); }
  function unseat(p) { const V = G.venues; if (!V) return; const Ls = V.live?.() || {}; for (const k of Object.keys(Ls)) if (Ls[k].who === p) delete Ls[k]; V.release?.(p); p.goalKey = null; } // up from their own table (it's cleared at once: nobody seats them back)
  function bye(g, p, quiet) { g.stage = 'done'; if (p.follow === g.by) p.follow = null; p.goalKey = null; if (!quiet && p.scene === G.here() && !G.ui.blocking()) G.say(p, say(p, 'bye')); }
  // you went elsewhere: a short note to everyone still coming or waiting
  function changed(newDest, why) {
    const m = me(), list = pending().filter(g => ['asked', 'coming', 'there', 'waiting', 'ask'].includes(g.stage) && !sameDest(g.dest, newDest)); if (!list.length) return;
    for (const g of list) { const p = P(g.who); if (!p) continue; const set = g.stage !== 'asked' && now() >= (g.leaveAt || 1e12); g.stage = 'off'; p.goalKey = null; if (set) G.social.bump(p.id, m.id, -2);
      (state.sent ||= []).unshift({ to: p.id, text: fill(pick(L.changeNote || ['Change of plan.']), { place: newDest?.name || 'somewhere else', there: g.dest.name }), at: now() }); }
    G.toast('Change of plan', `${G.reach ? 'A text to' : 'A note goes to'} ${names(list.map(g => P(g.who)?.short).filter(Boolean))}${why ? ': ' + why : ''}.`, { pri: 1, key: 'inv-change' }); }
  let lastScene = null, tickT = 0;
  function tick(dt) {
    const m = me(); if (!m) return; const s = S(), t = now(); if (m.pose === 'dance') dancedAt = performance.now();
    for (const g of s.out) { if (['done', 'no', 'off'].includes(g.stage)) continue; const p = P(g.who); if (!p) { g.stage = 'off'; continue; }
      if (g.by !== m.id) { if (g.stage === 'with' && p.follow === g.by) p.follow = null; g.stage = 'off'; p.goalKey = null; continue; } // you're someone else now: they go on with their night
      if (p.playing) { g.stage = 'off'; continue; }
      if (g.stage === 'asked' && t >= g.replyAt) answerDue(g);
      else if (g.stage === 'coming' || g.stage === 'there' || g.stage === 'waiting') {
        if (t >= g.leaveAt && p.hold === 'venue') unseat(p); // at a table of their own (the bar downstairs): they get up and come
        if (t >= g.leaveAt && p.goalKey?.startsWith?.('inv:') !== true && !p.hold) { p.goalKey = null; G.life.decide(p, true); }
        if (p.scene && p.scene === m.scene && (g.dest.scene === m.scene || sameHouse(g.dest.scene, m.scene))) { g.stage = 'there'; if (near(p, m, 2.6 * TS) && !p.hold) joined(g, p, m); else if (!p.moving && !p.path?.length && performance.now() - (g._nudge || 0) > 2500) { g._nudge = performance.now(); G.life.decide(p, true); } }
        else if (p.scene && p.scene === g.dest.scene) { g.stage = 'waiting'; g.waitFrom ||= t; if (t - g.waitFrom > 50) { G.notes?.deliver(m.id, { from: p.id, kind: G.reach ? 'text' : 'note', phone: G.reach ? true : undefined, gone: 1, mood: 'cool', text: `${fill(pick(L.goneNote || ['I came. You\'d gone.']), { place: g.dest.name })}\n— ${p.short}` }); G.social.bump(p.id, m.id, -3); bye(g, p, true); } } }
      else if (g.stage === 'with') { if (t >= g.until) bye(g, p); else if (p.follow !== m.id && p.hold !== 'venue') g.stage = 'done';
        else if (p.hold === 'venue' && (p.scene !== m.scene || Math.hypot(p.x - m.x, p.y - m.y) > 8 * TS)) unseat(p); } // you got up and went: they leave the table and come too
      else if (g.stage === 'party') { const ev = G.host?.live?.(); if (!ev || ev.id !== g.party) g.stage = 'done'; }
      else if (g.stage === 'ask' && asking !== g) { if (!asking) asking = g; } }
    if (asking && !G.ui.blocking() && !G.momentView?.()) { const g = asking; asking = null; if (g.stage === 'ask') askJealous(g); }
    if ((flushT += dt) > 1.2) { flushT = 0; flushAnswers(); flushArrivals(); }
    // walked into somewhere else (not on the way): a change of plan
    if ((tickT += dt) > 1) { tickT = 0; if (m.scene !== lastScene) { const sc = G.scene(m.scene), prev = lastScene; lastScene = m.scene;
        if (prev && sc && !sc.outdoor && !G.journey?.()) { const w = where(m) || (isHouse(m.scene) ? homeDest(m.scene, m) : { kind: 'other', scene: m.scene, name: sc.name }); const list = pending().filter(g => ['asked', 'coming', 'there', 'waiting', 'ask'].includes(g.stage) && !sameDest(g.dest, w) && m.scene !== g.origin && !sameHouse(m.scene, g.origin) && !(g.dest.kind === 'home' && sameHouse(m.scene, g.dest.scene)));
          if (list.length) changed(w); } } }
  }
  // every trip past 'beforeTravel': going somewhere other than where they're coming to is a change of plan
  G.on('beforeTravel', t => { try { const P0 = pending().filter(g => ['asked', 'coming', 'there', 'waiting', 'ask'].includes(g.stage)); if (!P0.length || !t.pl) return; const d = destOf(t.pl);
    if (d && P0.every(g => sameDest(g.dest, d))) return;
    if (!d) { const pt = t.pl.tile || [t.pl.x, t.pl.y]; if (P0.every(g => { const q = destPt(g.dest); return q && Math.hypot(q[0] - pt[0], q[1] - pt[1]) < 10; })) return; } // a pin beside where they're going: the same place
    changed(d || { name: t.pl.label || t.pl.name || 'somewhere else' }); } catch (e) { console.warn('invite travel', e); } }, { priority: -5, name: 'invite' });
  G.on('decide', (p, force) => steer(p, force), { priority: 18, name: 'invite' });
  G.on('tick', tick, { name: 'invite' });

  // ---- for the UI ----
  const onWay = () => pending().filter(g => g.stage === 'coming' || g.stage === 'there' || g.stage === 'waiting');
  const withMe = () => pending().filter(g => g.stage === 'with');
  const waiting = () => pending().filter(g => (g.stage === 'asked' && g.replyAt - g.at < 120) || g.stage === 'ask');
  return { where, canHere, destOf, assess, candidates, send, live, pending, onWay, withMe, waiting, sameDest, hostFor, MAX, say, askJealous, freeAt, data: D, debug: { S, schedule, answerDue, tripOf } };
}
const cap = s => (s ? s[0].toUpperCase() + s.slice(1) : s);
