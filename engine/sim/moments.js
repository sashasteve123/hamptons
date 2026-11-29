// PURPOSE: spontaneous moments, little surprises through the day, rare enough to delight. World-agnostic: which moments there
// are, where they happen, who is in them and every word is world.moments (see the world's SCHEMA.md); this file knows how each
// kind is staged and drawn (render/moments.js), and what a choice can do.
//  - Kinds: `wave` (someone you like waves you over from their table), `shower` (a sudden summer shower: everyone outdoors runs
//    for the nearest door or awning), `truck` (the ice-cream van's tune, the van at the kerb), `lost` (something glinting on the
//    path: whose is it?), `sighting` (someone famous under a parasol, the photographer not far off), `kite` (a kite caught in a
//    tree, its owner looking up), `busker` (a guitar on the street and its open case), `rainbow` (a double one, after the rain),
//    `hat` (someone's hat blowing away down the beach, and them after it), `party` (a birthday or a graduation on the green, the
//    photograph being taken). Each makes sense where it happens (the place, the hour, the season, the weather), is drawn and
//    staged where you are, and has a small choice with a consequence (mood, money, warmth, a memory, a Polaroid, the town's view).
//  - Rare: a few game hours apart at least, a few a day at most, never during a scene, a dialog, a game, a skip or the night, and
//    each one not again for days. People in a moment are held still for it and let go after.
// Hooks: tick, draw 4, overlay 20 (the rainbow), talkMenu 8 (give back what you found), act 6 / hint 6 (pick it up).
// Saved in state.mom = { last, n: { day: count }, seen: { id: day }, found: [...] } (bounded).
import { TS, pick, fill, clamp, strHash, hash } from '../core/util.js';
import * as R from '../render/moments.js';
import { atPlaceOf } from './favours.js';
import { findPath } from '../world/path.js';
import { dress } from './people.js';

export function makeMoments(G) {
  const { world, clock } = G, D = world.moments; if (!D) return null;
  const W = D.words || {}, PACE = D.pace || {}, LIST = D.list || [];
  const me = () => G.me(), P = id => G.people[id], rel = (a, b) => G.social.rel(a, b), day = () => clock.dayIndex(), hr = () => clock.hour();
  const S = () => { const s = (G.state.mom ||= {}); s.n ||= {}; s.seen ||= {}; s.found ||= []; return s; };
  const pnow = () => performance.now();
  const fem = p => (p?.def?.look?.sex || p?.sex) === 'f';
  const pron = p => (fem(p) ? { they: 'she', them: 'her', their: 'her', They: 'She', Their: 'Her' } : { they: 'he', them: 'him', their: 'his', They: 'He', Their: 'His' });
  const met = (a, b) => !!(rel(a.id, b.id).met || rel(b.id, a.id).met);
  const out = () => G.scene(me()?.scene)?.outdoor;
  const wx = () => G.weatherNow || {};
  const pay = n => { const m = me(); if (!n || G.state.cheats?.money) return true; if ((m.money || 0) < n) return false; m.money -= n; return true; };
  const bump = (p, k, v) => { if (p && v) p[k] = clamp((p[k] ?? 60) + v, 0, 100); };
  let RUN = null, BOW = null;
  if (world.own) (world.own.more ||= []).push('moment');
  // walking you somewhere, the way a tap on the ground does
  const walkTo = (tx, ty) => { const m = me(), sc = G.scene(m?.scene); if (!sc) return; const p = findPath(sc, Math.floor(m.x / TS), Math.floor((m.y - 4) / TS), tx, ty); if (p?.length) { m.path = p.slice(1); m.sitting = false; if (m.pose !== 'swim') m.pose = 'stand'; } };

  // ================================================================ where you are
  const zoneHas = (m, names) => { if (!names) return true; const sc = G.scene(m.scene); if (!sc?.outdoor) return false; const tx = m.x / TS, ty = (m.y - 4) / TS;
    return (sc.zones || []).some(z => [].concat(names).includes(z.name) && tx >= z.x && tx < z.x + z.w && ty >= z.y && ty < z.y + z.h); };
  const atPlace = (m, ids) => [].concat(ids || []).some(id => atPlaceOf(G, m, id, G.scene(m.scene)?.outdoor ? D.near ?? 12 : undefined));
  const free = (sc, x, y) => x > 0 && y > 0 && x < sc.w - 1 && y < sc.h - 1 && sc.solid?.[y]?.[x] === false;
  const ground = (sc, x, y) => sc.ground?.[y]?.[x];
  // a free tile near (tx, ty), out from it in rings
  function nearFree(sc, tx, ty, r0 = 0, r1 = 6, test) { for (let r = r0; r <= r1; r++) for (let k = 0; k < 8 * Math.max(1, r); k++) { const a = k / (8 * Math.max(1, r)) * 6.283, x = Math.round(tx + Math.cos(a) * r), y = Math.round(ty + Math.sin(a) * r * .7); if (free(sc, x, y) && (!test || test(x, y))) return [x, y]; } return null; }
  const awake = p => p.pose !== 'sleep' && !/sleep|nap/.test(p.goal?.act || '') && p.occasion !== 'sleep';
  const idle = p => p && !p.playing && !p.extra && !p.hold && !p.follow && !(p.approach > pnow()) && awake(p) && !p._day && !/work|shoot|lifeguard|train|study/.test(p.goal?.act || '');
  // whoever the moment needs: one of its own (ids), free and awake, not you; brought in from out of sight if they're elsewhere
  const firstOf = ids => [].concat(ids || []).map(P).find(p => p && !p.playing && p !== me() && awake(p) && !p.hold && !p.follow && !p._day && !(p.approach > pnow())) || null;
  // dressed for where they're brought (the beach for the sand, day clothes rather than night things or a dinner jacket at noon)
  function dressFor(p, sc, x, y) { if (p.dressedByPlayer) return; const occ = /sand|dune/.test(ground(sc, x, y) || '') && clock.season() === 'summer' ? 'beach' : 'day'; if (p.occasion === occ) return; p.occasion = occ; p.dressKey = occ; dress(p, occ, clock.season(), { day: clock.day(), weather: G.state.weather }); }
  function bringTo(p, sc, x, y, pose = 'stand', face) { const m = me(); dressFor(p, sc, x, y); if (p.scene !== sc.id || Math.hypot(p.x - (x + .5) * TS, p.y - (y + .5) * TS) > 16 * TS) { const e = outOfSight(sc, x, y, m); G.place(p, sc.id, e[0], e[1]); }
    p.goal = { scene: sc.id, x, y, pose, act: 'chat', face }; p.path = null; p.greeted = true; p.approach = pnow() + 90000; p.mind = null; p._mom = 1; }
  function outOfSight(sc, x, y, m) { let best = null, bd = 1e9; for (let k = 0; k < 40; k++) { const a = k / 40 * 6.283, tx = Math.round(m.x / TS + Math.cos(a) * 15), ty = Math.round(m.y / TS + Math.sin(a) * 10);
      if (!free(sc, tx, ty)) continue; const d = Math.hypot(tx - x, ty - y); if (d < bd) { bd = d; best = [tx, ty]; } } return best || [x, y]; }
  const letGo = p => { if (!p || p.playing) return; p.hold = null; p.approach = 0; p._mom = 0; p.goalKey = null; p.mind = null; G.life?.decide?.(p, true); };
  const nearest = (m, test, r = 9) => G.peopleHere().filter(p => p !== m && !p.extra && !p.playing && awake(p) && (!test || test(p)) && Math.hypot(p.x - m.x, p.y - m.y) < r * TS).sort((a, b) => Math.hypot(a.x - m.x, a.y - m.y) - Math.hypot(b.x - m.x, b.y - m.y))[0] || null;

  // ================================================================ may it happen now?
  function ok(d, m, force) {
    if (!force) { if (d.seasons && !d.seasons.includes(clock.season())) return false; if (d.days && !d.days.includes(clock.weekday())) return false;
      const h = hr(), H = d.hours || [10, 18]; if (h < H[0] || h >= H[1]) return false;
      if (d.weather && !d.weather.includes(G.state.weather || 'clear')) return false; if (d.notWeather && d.notWeather.includes(G.state.weather || 'clear')) return false; if ((S().seen[d.id] ?? -99) > day() - (d.every ?? 4)) return false; }
    if (d.outdoor !== false && d.kind !== 'wave' && !out()) return false;
    if (d.zones && !zoneHas(m, d.zones)) return false; if (d.places && !d.places.some(id => atPlace(m, [id]))) return false;
    if (d.notAt && atPlace(m, d.notAt)) return false;
    return true; }
  function canAny() { const m = me(); if (!m?.scene || RUN || G.ui.blocking() || G.drama?.live?.() || G.momentView?.() || G.calmScreen?.running?.() || G.journey?.() || G.feel?.driving?.() || G.feel?.sailing?.() || G.days?.run?.() || G.days?.trip?.() || G.gamesUI?.isOpen?.()) return false;
    if (m.moving && Math.random() < .5) return false; if ((m.drunk || 0) > 60 || m.pose === 'sleep' || clock.darkness?.() > .35) return false;
    if ((S().n[day()] || 0) >= (PACE.perDay ?? 3)) return false; if (clock.time - (S().last ?? -1e9) < (G.calm?.scale?.(PACE.gap ?? 150) ?? PACE.gap ?? 150)) return false;
    if (G.calm && !G.calm.free('scene')) return false; return true; }
  function tryOne() { if (!canAny()) return; const m = me(); const L = LIST.filter(d => ok(d, m)); if (!L.length) return; const d = pick(L); if (Math.random() > (d.chance ?? 1)) return; start(d.id); }

  // ================================================================ running one
  function start(id, o = {}) { const d = LIST.find(x => x.id === id), m = me(); if (!d || RUN || !m) return false; if (!o.force && !ok(d, m)) return false; if (o.force && !ok(d, m, true)) return false;
    const K = KINDS[d.kind]; if (!K) return false; const run = { d, id, kind: d.kind, t0: pnow(), t: 0, ppl: {}, sc: G.scene(m.scene), v: { name: m.short }, phase: 'on', force: !!o.force };
    let set; try { set = K.set(run, m); } catch (e) { console.warn('moment', e); set = false; } if (!set) { for (const p of Object.values(run.ppl)) letGo(p); return false; }
    RUN = run; S().last = clock.time; S().n[day()] = (S().n[day()] || 0) + 1; S().seen[id] = day(); for (const k of Object.keys(S().n)) if (+k < day() - 7) delete S().n[k];
    G.calm?.did?.('scene'); if (d.notice && !run.wait && !run.arrive) setTimeout(() => { if (RUN === run) G.ui.inner(say(d.notice, run)); }, run.noticeIn ?? 400);
    if (run.askIn != null) setTimeout(() => { if (RUN === run && !run.asked) ask(run); }, run.askIn); return true; }
  const vars = run => { const v = { ...run.v }; for (const [k, p] of Object.entries(run.ppl)) if (p) { v[k] = p.short; if (k === 'who') Object.assign(v, pron(p)); } return v; };
  const say = (lines, run, extra) => fill(pick([].concat(lines || []).filter(Boolean)) || '', { ...vars(run), ...extra });
  // the choice: the moment's words, its options (kept to what you can do right now)
  function ask(run) { if (RUN !== run || run.asked) return; if (G.ui.blocking()) { setTimeout(() => ask(run), 1200); return; } run.asked = true; const d = run.d;
    const opts = (d.choices || []).filter(c => !c.if || KINDS[d.kind].can?.(run, c) !== false).map(c => ({ t: say(c.t, run, { price: c.money ? G.price(c.money * (c.each ? (run.many?.length || 1) : 1)) : '' }), f: () => choose(run, c) }));
    if (!opts.length) return end(run); G.ui.choose(say(d.title, run), say(d.text, run), opts); }
  function choose(run, c) { const m = me(), d = run.d, K = KINDS[d.kind], who = run.ppl.who; run.choice = c.act || 'leave';
    const cost = (c.money || 0) * (c.each ? (run.many?.length || 1) : 1); if (cost && !pay(cost)) { G.ui.inner(say(W.broke || ['Not enough in your purse for that.'], run)); return end(run, 3000); }
    let res = true; try { res = K.act?.(run, c, m) ?? true; } catch (e) { console.warn('moment act', e); }
    if (res === 'wait') return; effects(run, c, m); }
  function effects(run, c, m, good = true) { const who = run.ppl.who, d = run.d;
    bump(m, 'mood', c.mood || 0); bump(m, 'food', c.food || 0); bump(m, 'energy', c.energy || 0); if (c.wet) m.wet = 1;
    if (c.skill && G.skills) G.skills.practise(c.skill[0], c.skill[1] ?? 1, m, false);
    if (c.rep) G.arcs?.repAdd?.(c.rep, {});
    if (who && c.f) { G.social.bump(who.id, m.id, c.f, 0); rel(who.id, m.id).met = rel(m.id, who.id).met = true; }
    for (const p of run.many || []) if (c.fEach) G.social.bump(p.id, m.id, c.fEach, 0);
    if (who && c.memory) G.memory?.note?.(who.id, c.memory, { place: G.placeName() });
    if (c.item) { G.bag().push({ id: c.item.id || 'keepsake', name: say(c.item.name, run), desc: say(c.item.desc || '', run), kind: c.item.kind || 'gift' }); G.ui.toast(W.inBag || 'In your bag', say(c.item.name, run), { pri: 0 }); }
    if (c.rumour && who) G.social.rumour(say(c.rumour, run), [who.id], G.peopleHere().filter(p => p !== who).map(p => p.id));
    const sayer = c.sayBy ? run.ppl[c.sayBy] : who; if (c.say && sayer) setTimeout(() => { if (sayer.scene === m.scene) G.say(sayer, say(c.say, run)); if (c.emote) G.emote(sayer, c.emote, 2200); }, c.sayIn ?? 700);
    if (c.line) setTimeout(() => G.ui.inner(say(c.line, run)), c.lineIn ?? 2200);
    if (c.mins) G.ui.fade(() => { G.state.time += c.mins; }, null);
    G.own?.note?.('moment', { who: who?.id || null, diary: say(c.diary || d.diary || '', run) || '' });
    end(run, c.hold ?? run.d.hold ?? 6000); }
  function end(run, ms = 0) { if (RUN !== run || run.ending) return; run.ending = true; setTimeout(() => { if (RUN !== run) return; try { KINDS[run.kind].stop?.(run); } catch (e) { console.warn(e); } for (const p of Object.values(run.ppl)) letGo(p); for (const p of run.many || []) letGo(p); RUN = null; }, ms); }

  // ================================================================ the kinds: how each is set up, what it does, how it looks
  const tileOfP = p => [Math.round(p.x / TS - .5), Math.round((p.y - 4) / TS - .5)];
  const KINDS = {
    // someone you like, at a table nearby, waves you over
    wave: { set(run, m) { const p = nearest(m, q => idle(q) && met(q, m) && rel(q.id, m.id).f >= (run.d.need ?? 25) && (q.pose === 'sit' || q.sitting) && Math.hypot(q.x - m.x, q.y - m.y) > 3 * TS, 14); if (!p) return false;
        run.ppl.who = p; p.approach = pnow() + 40000; p.face = p.x < m.x ? 'right' : 'left'; G.say(p, say(run.d.call, run)); G.emote(p, 'heart', 1800); run.askIn = 1700; return true; },
      act(run, c, m) { if (c.act === 'join') { const p = run.ppl.who; p.approach = pnow() + 60000; setTimeout(() => G.ease?.tapOn?.(p), 300); } else if (c.act === 'wave') G.emote(m, 'note', 1600); return true; } },
    // a sudden shower: everyone outdoors near you runs for the nearest door or awning; you choose
    shower: { set(run, m) { if ((wx().rain || 0) > .05 || (wx().cloud || 0) > .5) return false; G.wx?.shower?.(run.d.hours2 ?? .45, run.d.rain ?? .62);
        const sc = run.sc, doors = (G.outdoor.doors || []).map(d => [d.x, d.y + 1]).filter(([x, y]) => free(sc, x, y)); run.doors = doors;
        const near = G.peopleHere().filter(p => p !== m && !p.extra && !p.playing && !p.hold && !p.follow && awake(p) && !p._day && Math.hypot(p.x - m.x, p.y - m.y) < 14 * TS && !/swim/.test(p.pose || '')).slice(0, 6);
        run.many = near; for (const p of near) { const d = doors.sort((a, b) => Math.hypot(a[0] - p.x / TS, a[1] - p.y / TS) - Math.hypot(b[0] - p.x / TS, b[1] - p.y / TS))[0]; if (!d) continue; const t = nearFree(sc, d[0], d[1], 0, 2) || d; p.goal = { scene: sc.id, x: t[0], y: t[1], pose: 'stand', act: 'shelter', face: 'down' }; p.path = null; p.approach = pnow() + 50000; p.sitting = false; p.pose = 'stand'; }
        setTimeout(() => { const q = near[0]; if (q && RUN === run) { G.say(q, say(run.d.cry, run)); G.emote(q, 'bang', 1400); } }, 900); run.askIn = 2400; run.noticeIn = 200; return true; },
      act(run, c, m) { if (c.act === 'shelter') { const sc = run.sc, d = run.doors.sort((a, b) => Math.hypot(a[0] - m.x / TS, a[1] - m.y / TS) - Math.hypot(b[0] - m.x / TS, b[1] - m.y / TS))[0]; if (d) { const t = nearFree(sc, d[0], d[1], 0, 2) || d; walkTo(t[0], t[1]); }
          const q = (run.many || []).find(p => met(p, m)) || run.many?.[0]; if (q) { run.ppl.who = q; } }
        if (c.act === 'dance') { m.pose = 'dance'; setTimeout(() => { if (m.pose === 'dance') m.pose = 'stand'; }, 5200); } return true; } },
    // the ice-cream van's tune; the van at the kerb
    truck: { set(run, m) { const sc = run.sc, [tx, ty] = tileOfP(m); let at = null;
        for (let r = 2; r <= 12 && !at; r++) for (let dx = -r; dx <= r && !at; dx++) for (const dy of [-r, r, 0]) { const x = tx + dx, y = ty + dy; if (/road/.test(ground(sc, x, y) || '') && free(sc, x, y) && free(sc, x + 2, y) && free(sc, x - 2, y)) { at = [x, y]; break; } }
        if (!at) return false; run.van = { x: (at[0] + .5) * TS, y: (at[1] + .5) * TS + 6, f: at[0] < tx ? 1 : -1, come: 0 };
        run.many = G.peopleHere().filter(p => p !== m && !p.extra && !p.playing && met(p, m) && rel(p.id, m.id).f >= 10 && Math.hypot(p.x - m.x, p.y - m.y) < 8 * TS).slice(0, 4);
        for (let i = 0; i < 4; i++) setTimeout(() => { if (RUN === run) G.sound?.ui?.(i % 2 ? 'chime' : 'note'); }, i * 420); run.askIn = 2600; return true; },
      can(run, c) { return c.act !== 'all' || (run.many?.length || 0) > 0; },
      act(run, c, m) { if (c.act === 'all') for (const p of run.many) { bump(p, 'mood', 6); G.emote(p, 'heart', 2000); } run.van.leave = pnow() + 5000; return true; },
      stop(run) {} },
    // something glinting on the path: whose is it?
    lost: { set(run, m) { const sc = run.sc, [tx, ty] = tileOfP(m), f = m.face === 'left' ? -1 : m.face === 'right' ? 1 : 0, fy = m.face === 'up' ? -1 : m.face === 'down' ? 1 : 0;
        const things = (run.d.things || []).filter(t => { const o = P(t.owner); return o && o !== m && !o.playing && !S().found.some(x => x.k === t.id); }); const it = things[strHash(String(day()) + m.id) % Math.max(1, things.length)]; if (!it) return false;
        const at = nearFree(sc, tx + f * 3 + (fy ? 0 : 0), ty + fy * 3, 1, 4); if (!at) return false; run.thing = it; run.at = at; run.ppl.who = null; run.owner = P(it.owner); run.noticeIn = 300; return true; },
      stop(run) {} },
    // someone famous under a parasol, and the photographer
    sighting: { set(run, m) { const star = firstOf(run.d.star); if (!star) return false; const sc = run.sc, [tx, ty] = tileOfP(m), at = nearFree(sc, tx + 5, ty - 1, 3, 7, (x, y) => /sand|dune/.test(ground(sc, x, y) || '')); if (!at) return false;
        run.ppl.who = star; bringTo(star, sc, at[0], at[1], 'sit', 'down'); run.parasol = at; const ph = firstOf(run.d.photographer); if (ph) { const a2 = nearFree(sc, at[0] - 3, at[1] + 1, 0, 3); if (a2) { run.ppl.ph = ph; bringTo(ph, sc, a2[0], a2[1], 'stand', 'right'); } }
        run.arrive = [star, run.ppl.ph].filter(Boolean); return true; },
      act(run, c, m) { if (c.act === 'photo') run.flashAt = pnow() + 600; return true; } },
    // a kite caught in a tree, its owner looking up
    kite: { set(run, m) { if ((wx().wind || 0) < (run.d.wind ?? .12)) return false; const sc = run.sc; const trees = sc.objects.filter(o => o.kind === 'prop' && /tree|elm|oak|maple|linden/.test(o.t) && Math.hypot(o.x - m.x, o.y - m.y) < 13 * TS && Math.hypot(o.x - m.x, o.y - m.y) > 2 * TS); const tr = trees.sort((a, b) => Math.hypot(a.x - m.x, a.y - m.y) - Math.hypot(b.x - m.x, b.y - m.y))[0]; if (!tr) return false;
        const ow = firstOf(run.d.owner); if (!ow) return false; const ft = nearFree(sc, Math.round(tr.x / TS), Math.round(tr.y / TS) + 1, 0, 3); if (!ft) return false;
        run.tree = tr; run.ppl.who = ow; bringTo(ow, sc, ft[0], ft[1], 'stand', 'up'); run.kite = { down: 0 }; run.arrive = [ow]; run.onArrive = () => G.say(ow, say(run.d.cry, run)); return true; },
      act(run, c, m) { const lvl = G.skills?.level?.(m, 'fitness') ?? 2; if (c.act === 'climb') { run.won = Math.random() < (.42 + lvl * .07); if (run.won) run.kite.down = pnow(); else setTimeout(() => { if (run.kite) run.kite.down = pnow(); }, 3200); const o = run.won ? c.yes : c.no; if (o) effects(run, { ...o, act: 'climb' }, m); return 'wait'; }
        if (c.act === 'branch') { run.kite.down = pnow() + 1200; } return true; } },
    // a guitar on the street, and its open case
    busker: { set(run, m) { const b = firstOf(run.d.busker); if (!b) return false; const sc = run.sc, [tx, ty] = tileOfP(m), at = nearFree(sc, tx + (m.face === 'left' ? -4 : 4), ty - 1, 2, 6); if (!at) return false;
        run.ppl.who = b; bringTo(b, sc, at[0], at[1], 'stand', 'down'); run.case = 3 + (strHash(b.id) % 4); run.arrive = [b]; run.onArrive = () => G.say(b, say(run.d.song, run)); return true; },
      act(run, c, m) { if (c.act === 'coins' || c.act === 'request') run.case += c.act === 'request' ? 3 : 1; if (c.act === 'dance') { m.pose = 'dance'; setTimeout(() => { if (m.pose === 'dance') m.pose = 'stand'; }, 6000); } return true; } },
    // a double rainbow, after the rain
    rainbow: { set(run, m) { const w = wx(); if (!(w.washed > (run.d.washed ?? .2) || run.force) || (w.rain || 0) > .04 || clock.darkness?.() > .15) return false; run.bow = BOW = { from: pnow() }; run.ppl.who = nearest(m, q => met(q, m), 8); run.askIn = 3400; run.noticeIn = 1400; return true; },
      can(run, c) { return c.act !== 'point' || !!run.ppl.who; },
      stop(run) { run.bow && (run.bow.to = pnow()); } },
    // someone's hat, blowing away down the beach, and them after it
    hat: { set(run, m) { const ow = firstOf(run.d.owner); if (!ow) return false; const sc = run.sc, [tx, ty] = tileOfP(m), f = Math.random() < .5 ? -1 : 1, at = nearFree(sc, tx - f * 5, ty - 1, 1, 4, (x, y) => /sand/.test(ground(sc, x, y) || '')); if (!at) return false;
        const land = nearFree(sc, at[0] + f * 11, at[1] + 2, 0, 4, (x, y) => /sand/.test(ground(sc, x, y) || '')) || [at[0] + f * 9, at[1]];
        run.ppl.who = ow; bringTo(ow, sc, at[0], at[1], 'stand', f > 0 ? 'right' : 'left');
        run.hat = { x0: (at[0] + .5) * TS, y0: (at[1] + .5) * TS - 30, x1: (land[0] + .5) * TS, y1: (land[1] + .5) * TS + 4, t0: null, dur: 6.5, land, at, f }; run.wait = true; return true; },
      tick(run) { const h = run.hat, ow = run.ppl.who; if (h.t0 || !ow) return; if (ow.scene === run.sc.id && Math.hypot(ow.x - h.x0, ow.y - h.y0 - 30) < 22 || pnow() - run.t0 > 25000) { h.t0 = pnow(); h.x0 = ow.x; h.y0 = ow.y;
          G.say(ow, say(run.d.cry, run)); G.emote(ow, 'bang', 1400); if (run.d.notice) G.ui.inner(say(run.d.notice, run)); setTimeout(() => { if (RUN === run) ask(run); }, 500);
          setTimeout(() => { if (RUN === run && ow.scene === run.sc.id) { ow.goal = { scene: run.sc.id, x: h.land[0] - h.f, y: h.land[1], pose: 'stand', act: 'chat' }; ow.path = null; } }, 1400); } },
      act(run, c, m) { if (c.act === 'chase') { walkTo(run.hat.land[0], run.hat.land[1]); run.chase = 1; run.chaseT = pnow(); return 'wait'; } else if (c.act === 'call') { run.hat.slow = 1; } else run.hat.sea = 1; return true; } },
    // a party on the green: a birthday or a graduation, the photograph being taken
    party: { set(run, m) { const sc = run.sc, vs = (run.d.groups || []).filter(gq => gq.who.every(id => { const p = P(id); return p && !p.playing && p !== m && awake(p) && !p.hold && !p.follow && !p._day; })); const gq = vs[strHash(String(day())) % Math.max(1, vs.length)]; if (!gq) return false;
        const [tx, ty] = tileOfP(m), base = nearFree(sc, tx + 3, ty - 3, 2, 6, (x, y) => [0, 1, 2, 3].every(i => free(sc, x + i, y))); if (!base) return false;
        run.group = gq; run.v.what = gq.what || ''; run.v.honour = P(gq.who[0])?.short || ''; run.many = gq.who.map(P); run.ppl.who = run.many[0];
        run.many.forEach((p, i) => bringTo(p, sc, base[0] + i, base[1], 'stand', 'down')); run.table = [base[0] + gq.who.length + .5, base[1]];
        const ph = firstOf(gq.photographer); if (ph) { const a2 = nearFree(sc, base[0] + 1, base[1] + 3, 0, 2); if (a2) { run.ppl.ph = ph; bringTo(ph, sc, a2[0], a2[1], 'stand', 'up'); } }
        run.arrive = [...run.many, run.ppl.ph].filter(Boolean); run.onArrive = () => G.say(run.ppl.ph || run.many[1] || run.many[0], say(gq.call || run.d.call, run)); return true; },
      act(run, c, m) { if (c.act === 'photo') { run.flashAt = pnow() + 900; for (const p of run.many) G.emote(p, 'heart', 2200); } return true; } },
  };

  // ================================================================ the lost thing, picked up and given back
  const lostHere = () => { const m = me(); if (!RUN || RUN.kind !== 'lost' || !RUN.at || RUN.taken || !m) return null; return Math.hypot((RUN.at[0] + .5) * TS - m.x, (RUN.at[1] + .5) * TS + 4 - m.y) < 1.7 * TS ? RUN : null; };
  function pickLost(run) { run.taken = true; const it = run.thing, o = run.owner; run.ppl.who = null; G.sound?.ui?.('chime'); run.v.owner = o.short; run.v.thing = it.n;
    G.ui.choose(say(it.n.replace(/^./, c => c.toUpperCase()), run), say(it.whose, run), (run.d.choices || []).map(c => ({ t: say(c.t, run), f: () => {
      if (c.act === 'keep') { const k = { k: it.id, owner: o.id, n: it.n, t: clock.time }; S().found.push(k); S().found = S().found.slice(-6); G.bag().push({ id: 'found:' + it.id, name: say(it.bagName || it.n, run), desc: say(it.desc || '', run), kind: 'errand', found: it.id }); G.ui.toast(W.inBag || 'In your bag', say(it.bagName || it.n, run), { pri: 0 }); }
      if (c.act === 'hand') { setTimeout(() => G.notes.deliver(me().id, { from: o.id, kind: 'note', mood: 'hello', text: `${say(it.handed || W.handed || ['Someone handed in my {thing}. They said it was you. Thank you.'], run)}\n— ${o.short}` }), 60000 * .2); G.social.bump(o.id, me().id, 3, 0); }
      if (c.line) setTimeout(() => G.ui.inner(say(c.line, run)), 600); G.own?.note?.('moment', { who: o.id, diary: say(c.diary || '', run) || '' }); end(run, 300); } }))); }
  G.on('act', () => { const r = lostHere(); if (!r || G.ui.blocking()) return false; pickLost(r); return true; }, { priority: 21, name: 'moments' }); // before the sea: it's at your feet
  G.on('hint', text => { const r = lostHere(); return r ? fill(W.pickHint || 'Pick it up', {}) : text; }, { priority: -21, name: 'moments' });
  G.input?.on?.('tap', pt => { const m = me(); if (!RUN || RUN.kind !== 'lost' || RUN.taken || !m) return; const x = (RUN.at[0] + .5) * TS, y = (RUN.at[1] + .5) * TS + 4; if (Math.hypot(pt.x - x, pt.y - y) < 12 && Math.hypot(m.x - x, m.y - y) < 3 * TS) pickLost(RUN); });
  G.on('talkMenu', c => { try { const npc = c.npc; if (!npc || npc.playing || !(c.choices || []).some(x => x.t === 'Goodbye')) return; const k = S().found.find(x => x.owner === npc.id && G.bag().some(i => i.found === x.k)); if (!k) return;
    const L = LIST.find(d => d.kind === 'lost'), it = (L?.things || []).find(t => t.id === k.k) || {};
    c.choices = [{ t: fill(pick([].concat(W.giveBack || ['I found this. Is it yours?'])), { thing: k.n }), _k: 'favour', _g: 'together', f: () => { G.ui.close(); const m = me(); const b = G.bag().find(i => i.found === k.k); if (b) G.takeFromBag(b); S().found = S().found.filter(x => x !== k);
      G.social.bump(npc.id, m.id, it.f ?? 7, 0); G.memory?.note?.(npc.id, 'found', { place: G.placeName() }); bump(m, 'mood', 5); G.emote(npc, 'heart', 2400); G.say(npc, fill(pick([].concat(it.thanks || W.thanks || ['Oh! I thought it was gone for ever.'])), { name: m.short, thing: k.n })); G.sound?.ui?.('chime');
      G.own?.note?.('moment', { who: npc.id, diary: fill(pick([].concat(W.diaryFound || [])), { who: npc.short, thing: k.n }) || '' }); } }, ...c.choices]; } catch (e) { console.warn('moments menu', e); } }, { priority: 8, name: 'moments' });
  G.on('now', x => { try { for (const k of S().found) { const o = P(k.owner); if (!o || !G.bag().some(i => i.found === k.k)) continue; x.add(46, { k: 'found' + k.k, t: fill(W.nowFound || 'Give {who} back {thing}', { who: o.short, thing: k.n }), s: G.whereIs(o), a: o.scene === x.me.scene ? (W.talk || 'Talk') : (W.go || 'Go'), f: () => G.ease?.goToPerson?.(o) }); } } catch (e) { console.warn('moments now', e); } }, { name: 'moments' });

  // ================================================================ the tick, and drawing
  let acc = 0;
  G.on('tick', dt => { try { const r = RUN; if (r) { r.t += dt; const m = me();
        if (!m || m.scene !== r.sc.id) { end(r); }
        else if (r.kind === 'lost' && !r.taken && pnow() - r.t0 > (r.d.keep ?? 150000)) end(r);
        else if (!r.asked && r.askIn == null && r.kind !== 'lost' && pnow() - r.t0 > 40000) end(r);
        else if (r.asked && !r.ending && pnow() - r.t0 > 120000) end(r);
        KINDS[r.kind].tick?.(r, dt);
        if (r.arrive && !r.arrived) { const there = p => p.scene === r.sc.id && p.goal && Math.hypot(p.x - (p.goal.x + .5) * TS, p.y - (p.goal.y + .5) * TS - 4) < 20, late = pnow() - r.t0 > 20000;
          if (r.arrive.every(there) || late) { r.arrived = true; if (late) for (const p of r.arrive) if (!there(p) && p.goal) G.place(p, r.sc.id, p.goal.x, p.goal.y); for (const p of r.arrive) if (p.goal?.pose) p.pose = p.goal.pose;
            try { r.onArrive?.(); } catch (e) { console.warn(e); } if (r.d.notice) setTimeout(() => { if (RUN === r) G.ui.inner(say(r.d.notice, r)); }, 500); setTimeout(() => { if (RUN === r && !r.asked) ask(r); }, r.askAfter ?? 2600); } }
        if (r.kind === 'hat' && r.chase && !r.caught && Math.hypot((r.hat.land[0] + .5) * TS - m.x, (r.hat.land[1] + .5) * TS - m.y) < 1.6 * TS) { r.caught = true; const c = (r.d.choices || []).find(x => x.act === 'chase'); if (c?.yes) effects(r, c.yes, m); }
        if (r.kind === 'hat' && r.chase && !r.caught && pnow() - r.chaseT > 14000) { r.caught = true; const c = (r.d.choices || []).find(x => x.act === 'chase'); if (c?.no) effects(r, c.no, m); } } }
    catch (e) { console.warn('moments', e); RUN = null; }
    acc += dt; if (acc < (PACE.check ?? 4)) return; acc = 0; if (Math.random() < (PACE.chance ?? .12)) tryOne(); }, { name: 'moments' });
  G.on('draw', (list, sc) => { const r = RUN; if (!r || sc?.id !== r.sc.id) return list; const t = pnow() / 1000, add = o => list.push(o);
    if (r.van) { const v = r.van, k = clamp((pnow() - r.t0) / 2200, 0, 1), go = v.leave ? clamp((pnow() - v.leave) / 3000, 0, 1) : 0, x = v.x - v.f * (1 - k) * 90 + v.f * go * go * 140; add({ x, y: v.y, z: v.y, drawPerson: g => R.van(g, x, v.y, v.f, t, { tune: go < .5 }) }); }
    if (r.kind === 'lost' && !r.taken) { const x = (r.at[0] + .5) * TS, y = (r.at[1] + .5) * TS + 4; add({ x, y, z: y - 6, drawPerson: g => glint(g, x, y, t) }); }
    if (r.parasol) { const x = (r.parasol[0] + .5) * TS - 6, y = (r.parasol[1] + .5) * TS + 6; add({ x, y, z: y + 1, drawPerson: g => R.parasol(g, x, y, t) }); }
    if (r.tree && r.kite) { const tr = r.tree, h = (tr.scale || 1) * 30, dn = r.kite.down ? clamp((pnow() - r.kite.down) / 1400, 0, 1) : 0, ow = r.ppl.who;
      if (dn < 1) add({ x: tr.x, y: tr.y + 2, z: tr.y + 2, drawPerson: g => { g.save(); g.translate(0, dn * h * .8); R.kite(g, tr.x, tr.y, h, t); g.restore(); } });
      else if (ow) add({ x: ow.x, y: ow.y, z: ow.y + 1, drawPerson: g => R.kite(g, ow.x - 4, ow.y + 18, 18, t) }); }
    if (r.kind === 'busker') { const b = r.ppl.who; if (b && b.scene === sc.id && !b.moving) { add({ x: b.x, y: b.y + 1, z: b.y + 1, drawPerson: g => { R.guitar(g, b.x + 1, b.y, 1, t, t * 6); R.notes(g, b.x, b.y, t); } }); add({ x: b.x, y: b.y + 9, z: b.y + 9, drawPerson: g => R.guitarCase(g, b.x, b.y + 9, r.case) }); } }
    if (r.table) { const x = (r.table[0] + .5) * TS, y = (r.table[1] + .5) * TS + 6; add({ x, y, z: y, drawPerson: g => R.partyTable(g, x, y, t, { grad: r.group?.grad }) }); }
    if (r.hat && r.hat.t0 && !r.caught) { const h = r.hat, u = clamp((pnow() - h.t0) / 1000 / (h.slow ? h.dur * 1.4 : h.dur), 0, 1), e = 1 - Math.pow(1 - u, 2), x = h.x0 + (h.x1 - h.x0) * e + (h.sea ? 0 : 0), y = h.y0 + (h.y1 - h.y0) * e + (h.sea ? u * 30 : 0), lift = u < 1 ? Math.abs(Math.sin(u * 14)) * 7 * (1 - u) + (u < .05 ? 18 * (1 - u / .05) : 0) : 0;
      add({ x, y, z: y, drawPerson: g => R.hat(g, x, y, u < 1 ? u * 18 * h.f : .3, lift) }); }
    if (r.flashAt) { const ph = r.ppl.ph || r.ppl.who, k = 1 - Math.abs(pnow() - r.flashAt) / 260; if (ph && k > 0) add({ x: ph.x, y: ph.y + 1, z: ph.y + 50, drawPerson: g => R.flash(g, ph.x + 3, ph.y - 18, k) }); }
    return list; }, { priority: 4, name: 'moments' });
  G.on('overlay', ctx => { const r = { bow: BOW }; if (!r.bow) return; const T = ctx.getTransform(), k = T.a || 1, cx = -T.e / k, cy = -T.f / k, vw = ctx.canvas.width / k, vh = ctx.canvas.height / k;
    const a = clamp((pnow() - r.bow.from) / 4000, 0, 1) * (r.bow.to ? 1 - clamp((pnow() - r.bow.to) / 3000, 0, 1) : 1); R.rainbow(ctx, cx, cy, vw, vh, a); if (r.bow.to && a <= 0) BOW = null; }, { priority: 20, name: 'moments:rainbow' });

  return { start, run: () => RUN, list: LIST, data: D, end: () => RUN && end(RUN), ok: (id, force) => ok(LIST.find(d => d.id === id), me(), force),
    debug: { start: (id, force = true) => { S().last = -1e9; delete S().n[day()]; S().seen = {}; return start(id, { force }); }, state: () => S(), ask: () => RUN && ask(RUN), pick: () => RUN && RUN.kind === 'lost' && pickLost(RUN), found: () => S().found } };
}
function glint(g, x, y, t) { const k = .55 + .45 * Math.sin(t * 3.1 + x), r = 3.2 + k * 2.6;
  g.save(); g.fillStyle = 'rgba(255,240,200,.35)'; g.beginPath(); g.ellipse(x, y, 4.6, 2.2, 0, 0, 7); g.fill(); g.fillStyle = '#fff6d8'; g.beginPath(); g.arc(x, y - .6, 1.3, 0, 7); g.fill();
  g.strokeStyle = `rgba(255,250,230,${.5 + k * .5})`; g.lineWidth = .7; g.beginPath(); g.moveTo(x - r, y - .6); g.lineTo(x + r, y - .6); g.moveTo(x, y - .6 - r); g.lineTo(x, y - .6 + r * .6); g.stroke(); g.restore(); }
