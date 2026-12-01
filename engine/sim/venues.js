// Places that work. Restaurants, cafés and bars seat you, a waiter (a real member of staff, if one is on) walks to your
// table, takes your order, goes to the kitchen and comes back with the plates, which sit on the table in front of you
// until they're eaten and cleared; then the bill. Anyone else who sits down to eat is served the same way, and shops
// keep their stock on the rails and shelves you can browse. World data: world.venues.menus (the cards, who serves),
// world.venues.stores (what's on each rail). The DOM side is engine/ui/venue.js.
//
// For other systems (hungry people, hosting): G.venues.seatFor(p, placeId) gives a seat goal at an open place (or null),
// G.venues.order(p) has someone who's sitting there order now (off screen it just feeds them and takes their money),
// G.venues.isOpen(placeId), G.venues.menuOf(placeId), G.venues.eateries(), G.venues.dining(p).
import { TS, clamp, pick, strHash, dist, fill } from '../core/util.js';
import { findPath, tileOf, centre } from '../world/path.js';
import { drawDish } from '../ui/plating.js';
import { dress } from './people.js';

const SURFACES = new Set(['dining_table', 'table', 'booth', 'bar', 'counter', 'pastry_case']);
const CHAIRS = new Set(['chair', 'stool', 'armchair']);
const BOWLED = new Set(['soup', 'salad', 'mound', 'bowl', 'drink', 'sundae', 'ice', 'cocktail', 'dip', 'pasta']);
const R3 = 3; // device pixels per world unit, for the little table-top pictures

export function makeVenues(G) {
  const { world, clock } = G, VD = world.venues || {}, MENUS = VD.menus || {}, STORES = VD.stores || {};
  const S = () => (G.state.venues ||= { sold: {} });
  const now = () => performance.now();
  // merge the table's memories into the lines people use to remember things
  if (VD.memory) { const L = world.lines.memory ||= {}; for (const k in VD.memory) L[k] ||= VD.memory[k]; }

  // ---- the places: restaurants and shops, wherever they are ----
  const defs = [];
  for (const [id, d] of Object.entries(MENUS)) { const pl = G.places[id]; defs.push({ id, type: 'menu', ...d, place: pl, scene: d.scene || pl?.scene, name: d.name || pl?.name || id }); }
  for (const [id, d] of Object.entries(STORES)) { const pl = G.places[d.place || id]; defs.push({ id, type: 'store', ...d, place: pl, scene: d.scene || pl?.scene || id, name: d.name || pl?.name || G.scene(d.scene || id)?.name || id }); }
  for (const d of defs) { const sc = G.scene(d.scene); if (!sc) continue;
    if (!d.room && !d.near && !sc.outdoor) { const names = (sc.rooms || []).map(r => r.name); d.room = names.includes(d.place?.name) ? d.place.name : names.includes(sc.name) ? sc.name : null; }
    if (!d.near && sc.outdoor && d.place) { const s = d.place.spots.find(Array.isArray); if (s) d.near = [s[0], s[1], 5]; } }
  const byId = Object.fromEntries(defs.map(d => [d.id, d]));
  const hoursOf = d => d.open || d.place?.open || G.venueHours?.(d.id) || null;
  const openAt = (d, h = clock.hour()) => { const o = G.venueHours?.(d.id) || hoursOf(d); if (!o) return true; return (h >= o[0] && h < o[1]) || (o[1] > 24 && h < o[1] - 24); };
  const roomName = (sc, x, y) => sc.roomOf?.(tileOf(x), tileOf(y - 4))?.name;
  const inside = (d, p) => { if (!p || p.scene !== d.scene) return false; const sc = G.scene(d.scene); if (!sc) return false;
    if (d.near) return Math.hypot(p.x / TS - d.near[0] - .5, p.y / TS - d.near[1] - .5) < d.near[2]; if (d.room) return roomName(sc, p.x, p.y) === d.room; return true; };
  const venueOf = p => defs.find(d => (d.room || d.near) && inside(d, p)) || defs.find(d => !d.room && !d.near && inside(d, p)) || null;
  let hereC = null, hereT = 0;
  const here = () => { if (now() - hereT > 200) { hereT = now(); hereC = venueOf(G.me()); } return hereC; };

  // ---- seats: where a person sits at a table, which way they face, and where their plate goes ----
  const seatCache = new WeakMap();
  const free = (sc, x, y) => sc.solid[y]?.[x] === false;
  function approachOf(sc, tx, ty) { if (free(sc, tx, ty)) return [tx, ty]; for (let r = 1; r < 4; r++) { let best = null, bd = 99; for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { if (Math.max(Math.abs(dx), Math.abs(dy)) !== r || !free(sc, tx + dx, ty + dy)) continue; const d = Math.abs(dx) + Math.abs(dy) + (dy < 0 ? .5 : 0); if (d < bd) { bd = d; best = [tx + dx, ty + dy]; } } if (best) return best; } return null; }
  function seatsOf(d) {
    const sc = G.scene(d.scene); if (!sc) return [];
    let c = seatCache.get(sc); if (!c) seatCache.set(sc, c = {}); if (c[d.id]) return c[d.id];
    const inArea = o => { const cx = o.x + (o.f?.w || 1) * TS / 2, cy = o.y - 2; return d.near ? Math.hypot(cx / TS - d.near[0] - .5, cy / TS - d.near[1] - .5) < d.near[2] + 2 : !d.room || roomName(sc, cx, cy + 4) === d.room || roomName(sc, cx, cy + 20) === d.room; };
    const furn = sc.objects.filter(o => o.kind === 'furniture' && inArea(o)), tables = furn.filter(o => SURFACES.has(o.t)), out = [];
    const add = (s, tbl) => { s.tx = tileOf(s.px); s.ty = tileOf(s.py - 4); s.key = `${d.id}:${Math.round(s.px)},${Math.round(s.py)}`; s.table = tbl; s.ap = approachOf(sc, s.tx, s.ty); if (s.ap && !out.some(q => Math.abs(q.px - s.px) < 6 && Math.abs(q.py - s.py) < 6)) out.push(s); };
    for (const o of tables) { const f = o.f, w = f.w || 1, D = (f.d || 1) * TS, ax = o.x, ay = o.y;
      if (o.t === 'dining_table') for (let x = 6; x < w * TS - 4; x += 12) { const px = ax + x; // LIVES: on its own chairs (where furniture.js draws them), the far side just inside its edge (people.js seatFit sits them behind it)
        if (free(sc, tileOf(px), f.y + (f.d || 1))) add({ px, py: ay + 11, face: 'up', dish: [px, ay - 9] }, o); add({ px, py: ay - D + 11, face: 'down', dish: [px, ay - D + 10], top: true }, o); }
      else if (o.t === 'booth') { add({ px: ax + 5, py: ay - 1, face: 'right', dish: [ax + 12, ay - 13.5] }, o); add({ px: ax + w * TS - 5, py: ay - 1, face: 'left', dish: [ax + w * TS - 12, ay - 13.5] }, o); }
      else if (o.t === 'bar' || o.t === 'counter' || o.t === 'pastry_case') { // stools in front (a row or two out), or simply standing at the bar
        const stools = furn.filter(s => CHAIRS.has(s.t) && s.t !== 'armchair' /* LIVES: a club chair by the bar isn't a bar stool */ && s.f.y > f.y && s.f.y <= f.y + 2 && s.f.x >= f.x - .5 && s.f.x < f.x + w);
        for (const s of stools) add({ px: s.x + 8, py: s.y - 3, face: 'up', dish: [s.x + 8, ay - (o.t === 'bar' ? 18 : 17)], stool: true }, o);
        if (o.t === 'bar' && !stools.length) for (let i = 0; i < w; i += 2) if (free(sc, f.x + i, f.y + 1)) add({ px: ax + i * TS + 8, py: ay + 8, face: 'up', dish: [ax + i * TS + 8, ay - 18], standing: true, pose: 'stand' }, o); }
      else if (o.t === 'table') { const W = w * TS, round = !!f.round;
        const near = furn.filter(s => CHAIRS.has(s.t) && s.f.x >= f.x - 1 && s.f.x <= f.x + w && s.f.y >= f.y - 1 && s.f.y <= f.y + 1 && !(s.f.y === f.y && s.f.x >= f.x && s.f.x < f.x + w));
        for (const s of near) { const sx = s.x + 8, top = ay - (round ? 12 : 14);
          if (s.f.y < f.y) add({ px: sx, py: s.y + 6, face: 'down', dish: [clamp(sx, ax + 4, ax + W - 4), top - 1.2] }, o);
          else if (s.f.y > f.y) add({ px: sx, py: s.y - 8, face: 'up', dish: [clamp(sx, ax + 4, ax + W - 4), top + 1.6] }, o);
          else { const left = s.f.x < f.x; add({ px: sx + (left ? 2 : -2), py: s.y - 3, face: left ? 'right' : 'left', dish: [left ? ax + 4 : ax + W - 4, top] }, o); } } } }
    if (d.near && d.place) for (const s0 of d.place.spots) { const s = typeof s0 === 'string' ? sc.spots[s0] : s0; if (!s || !['lie', 'sit'].includes(s[2] === 'eat' ? 'sit' : s[2])) continue; // daybeds on the sand: the tray beside you
      const px = centre(s[0]), py = centre(s[1]) + 4; add({ px, py, face: 'down', dish: [px + 11, py - 1], tray: true, pose: s[2] === 'lie' ? 'lie' : 'sit' }, null); }
    return (c[d.id] = out);
  }

  // ---- everyone at a table, in the scene you're in ----
  // live: per seat key { seat, who, items: [{ it, eaten }], phase: 'waiting'|'ordered'|'served'|'eaten'|'done', until, venue }
  let live = {}, liveScene = null, tasks = [], walkers = new Map();
  const occupant = (d, s) => live[s.key]?.who || Object.values(G.people).find(p => p.scene === d.scene && !p.moving && Math.abs(p.x - s.px) < 7 && Math.abs(p.y - s.py) < 9 && ['sit', 'lie', 'stand'].includes(p.pose)) || null;
  const reserved = {}; // seat key -> { id, until } (seatFor)
  function freeSeats(d) { const t = clock.time; return seatsOf(d).filter(s => !occupant(d, s) && !(reserved[s.key] && reserved[s.key].until > t)); }
  // a table for a party of n: an empty one (strangers don't share), the first facing out into the room, the next across
  function pickSeats(d, n = 1) { const free = freeSeats(d).filter(s => !s.standing), all = seatsOf(d), groups = new Map();
    for (const s of free) { const k = s.table || s; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(s); }
    const empty = [...groups.entries()].filter(([t, ss]) => all.filter(q => (q.table || q) === t).every(q => ss.includes(q)) && ss.length >= n);
    const pool = empty.length ? empty : [...groups.entries()].filter(([, ss]) => ss.length >= n); if (!pool.length) return free.slice(0, n);
    const [, ss] = pool[Math.floor(Math.random() * pool.length)], first = ss.find(q => q.top) || ss.find(q => q.face !== 'up') || ss[0];
    const rest = ss.filter(q => q !== first).sort((a, b) => Math.abs(a.px - first.px) + (a.top === first.top ? 40 : 0) - Math.abs(b.px - first.px) - (b.top === first.top ? 40 : 0));
    return [first, ...rest].slice(0, n); }
  function seatNear(d, p, r = 14) { const mine = seatsOf(d).find(s => reserved[s.key]?.id === p.id && !live[s.key] && Math.hypot(s.px - p.x, s.py - p.y) < 48); if (mine) return mine; let best = null, bd = r; for (const s of seatsOf(d)) { const dd = Math.hypot(s.px - p.x, s.py - p.y); if (dd < bd && (!live[s.key] || live[s.key].who === p) && !(reserved[s.key] && reserved[s.key].id !== p.id && reserved[s.key].until > clock.time)) { bd = dd; best = s; } } return best; } // MINDS: not a seat kept for someone on their way to it
  const holdBy = p => p.hold === 'venue';
  const hold = p => { if (!p.hold) { p.hold = 'venue'; p._vheld = G.state.time; } p.path = null; p.route = null; };
  const release = p => { unperch(p); if (!holdBy(p)) return; if (p._vdressed) { p._vdressed = null; p.occasion = null; p.dressKey = null; } /* DINING: back in what the day asks of them */ p.hold = null; p.goalKey = null; p.moving = false; p._vwalk = null; walkers.delete(p); if (!p.playing) G.life?.decide(p, true); };
  function seatPerson(p, s) { p.x = s.px; p.y = s.py; p.face = s.face; p.pose = s.pose || 'sit'; p.moving = false; p.path = null; if (p.playing) p.sitting = true; }
  const unperch = p => { if (p._vgoal) { if (p.goal?.dine) p.goal = p._vgoal.goal; p._vgoal = null; } }; // (older saves' perched sitters)

  // the menu: every item, flattened, by section
  const items = d => (d.menu || []).flatMap(sec => sec.items.map(it => ({ ...it, sec: sec.s, drinkSec: !!sec.drinks })));
  const isDrink = it => !!it.glass;
  // what someone would order: by the hour, how hungry they are and what they can afford
  function choose(d, p, opts = {}) { const all = items(d).filter(it => it.p <= Math.max(20, (p.money || 0) * .4) || p.playing), h = clock.hour();
    const food = all.filter(it => !isDrink(it) && !(it.day && h >= 15)), drink = all.filter(it => isDrink(it) && (it.drink ? (p.def?.age || 30) >= 21 && h >= 11 : true));
    const r = (k) => (strHash(p.id + clock.dayIndex() + k) % 1000) / 1000;
    const out = []; if (d.kind !== 'bar' || r('f') < .25) { const f = food.length ? food[Math.floor(r('a') * food.length)] : null; if (f && !opts.drinkOnly) out.push(f); }
    if (drink.length && (d.kind === 'bar' || r('d') < .8)) out.push(drink[Math.floor(r('b') * drink.length)]); return out.length ? out : all.slice(0, 1); }

  // ---- staff: whoever is on at this place now ----
  function staffOf(d) { const places = new Set([...(d.staff || []), d.id]), roles = new Set(d.roles || []);
    return Object.values(G.people).filter(p => !p.playing && p.scene === d.scene && (!p.hold || holdBy(p)) && !p.follow && (p.pose !== 'sleep') && (() => { const r = G.routineNow(p); return (places.has(r.place) && /work|cook/.test(r.act)) || (places.has(p.goal?.place) && /work|cook/.test(p.goal?.act || '')) || (p._vstaff === d.id) || (p._vcover === d.id && p.goal?.place === (d.place?.id || d.id)); })() && (!roles.size || roles.has(p.def.role) || p._vstaff === d.id || p._vcover === d.id)); }
  const waiterOf = d => { if (G.work?.servingAt?.(d.id)) return null; const st = staffOf(d); const idle = st.find(p => !walkers.has(p) && !p._vserving); if (idle) return idle;
    const r = st.find(p => p._vserving?.rounds); if (r) { walkers.delete(r); r._vserving = null; return r; } return null; };
  const hostOf = d => staffOf(d)[0] || null;

  // ---- walking someone myself (waiters, guests to their seats): a held person on a path ----
  function walk(p, tile, then, d) { const sc = G.scene(p.scene); if (!sc) return then?.(); hold(p);
    const path = findPath(sc, tileOf(p.x), tileOf(p.y - 4), tile[0], tile[1], { toSolid: true }); if (!path) { p.x = centre(tile[0]); p.y = centre(tile[1]) + 4; return then?.(); }
    path.shift(); walkers.set(p, { path, then, d }); p.pose = 'stand'; }
  function stepWalkers(dt) { for (const [p, w] of walkers) { if (w.pause) { if ((w.pause -= dt) > 0) continue; w.pause = 0; const f = w.after; w.after = null; f?.(); continue; }
    if (!w.path.length) { p.moving = false; walkers.delete(p); w.then?.(); continue; }
    const [nx, ny] = w.path[0], gx = centre(nx), gy = centre(ny) + 4, dx = gx - p.x, dy = gy - p.y, dd = Math.hypot(dx, dy), sp = 46 * dt * (p._vserving ? 1.3 : 1); /* STAFF: a waiter walks briskly */
    p.moving = true; p.pose = 'stand'; p.step = (p.step || 0) + dt * 7; p.face = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
    if (dd <= sp) { p.x = gx; p.y = gy; w.path.shift(); } else { p.x += dx / dd * sp; p.y += dy / dd * sp; } } }
  const wait = (p, secs, after) => { walkers.set(p, { path: [], pause: secs, after }); p.moving = false; };
  const passTile = d => { const sc = G.scene(d.scene); if (!sc || !d.pass) return null; return approachOf(sc, d.pass[0], d.pass[1]); };
  const faceTo = (p, x, y) => { const dx = x - p.x, dy = y - p.y; p.face = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up'; };

  // STAFF: a stool at a counter or a place at the bar is served across it, from behind (the tile behind the counter in line with
  // the seat, or the nearest free one along it), not by walking round to the customer's side; a table is served at its side
  function serveTile(T, w) { const s = T.seat, o = s.table; if (!(s.stool || s.standing) || !o?.f) return s.ap; const sc = G.scene(T.venue.scene), f = o.f, y = f.y - 1, x0 = tileOf(s.px);
    for (const dx of [0, -1, 1, -2, 2]) { const x = x0 + dx; if (x >= f.x && x < f.x + (f.w || 1) && free(sc, x, y) && (!w || findPath(sc, tileOf(w.x), tileOf(w.y - 4), x, y, { toSolid: true }))) return [x, y]; } return s.ap; } // (only if they can get there from where they are)
  // ---- service: take the order, fetch from the pass, bring it, clear it ----
  function serve(T) { // one table's whole round, by a waiter or (no one on) by the house
    const d = T.venue, waiter = T.who.playing && G.work?.servingAt?.(d.id) ? null : waiterOf(d);
    const done = () => { T.phase = 'served'; T.servedAt = clock.time; T.until = clock.time + (T.minutes || 35 + strHash(T.who.id) % 25); T.carry = null; T.onServed?.(T); };
    const takeOrder = () => { if (!T.items.length) T.items = choose(d, T.who).map(it => ({ it })); T.phase = 'ordered'; T.onTaken?.(T); };
    if (G.work?.servingAt?.(d.id)) { T.awaitPlayer = true; return; } // you're the one on shift here: the tables wait for you
    if (!waiter && staffOf(d).length && (T.tries = (T.tries || 0) + 1) < (T.who.playing ? 60 : 12)) { setTimeout(() => { if (live[T.seat.key] === T) tasks.push(() => serve(T)); }, T.who.playing ? 400 : 1500); return; } // they're all busy: in a moment
    if (!waiter) { setTimeout(() => { if (live[T.seat.key] !== T) return; if (!T.items.length && !T.asked) { T.asked = 1; return T.onArrive ? T.onArrive(T, () => { takeOrder(); setTimeout(() => live[T.seat.key] === T && done(), 7000); }) : (takeOrder(), setTimeout(() => live[T.seat.key] === T && done(), 7000)); } setTimeout(() => live[T.seat.key] === T && done(), 6000); }, 2200); return; }
    if (T.npc && !T.who.playing && d.kind === 'counter' && !T.items.length && !T.onArrive) { takeOrder(); setTimeout(() => { if (live[T.seat.key] === T) tasks.push(() => deliver(T)); }, 6000 + strHash(T.who.id) % 6000); return; } // STAFF: at a counter they order at the counter; the plate comes out to them
    T.waiter = waiter; waiter._vserving = T;
    const toTable = then => walk(waiter, serveTile(T, waiter), () => { faceTo(waiter, T.seat.px, T.seat.py); wait(waiter, .9, then); }, d);
    const toPass = then => { const pt = passTile(d), k = d.tier >= 3 ? 5 : 3; if (!pt) return wait(waiter, k, then); walk(waiter, pt, () => wait(waiter, k, then), d); };
    const bring = () => toPass(() => { T.carry = waiter; toTable(() => { done(); waiter._vserving = null; release(waiter); }); });
    // STAFF: someone else's table: the order taken, back behind the counter while the kitchen makes it, then out with the plates
    // (two short trips, not one long round on the floor); your own table is served straight through as before
    const later = () => { waiter._vserving = null; release(waiter); setTimeout(() => { if (live[T.seat.key] !== T) return; T.items.length ? tasks.push(() => deliver(T)) : done(); }, 9000 + strHash(T.who.id) % 9000); };
    toTable(() => { if (T.items.length) return bring(); if (T.onArrive) { T.asked = 1; wait(waiter, 60, null); return T.onArrive(T, () => { takeOrder(); bring(); }); } takeOrder(); if (T.npc && !T.who.playing) later(); else bring(); });
  }
  function deliver(T) { const d = T.venue, waiter = waiterOf(d); if (live[T.seat.key] !== T) return;
    if (!waiter) { if (staffOf(d).length && (T.dtries = (T.dtries || 0) + 1) < 20) return setTimeout(() => live[T.seat.key] === T && tasks.push(() => deliver(T)), 1500); T.phase = 'served'; T.servedAt = clock.time; T.until = clock.time + (T.minutes || 40); return; }
    T.waiter = waiter; waiter._vserving = T; const pt = passTile(d);
    const toTable = () => walk(waiter, serveTile(T, waiter), () => { faceTo(waiter, T.seat.px, T.seat.py); wait(waiter, .9, () => { T.phase = 'served'; T.servedAt = clock.time; T.until = clock.time + (T.minutes || 35 + strHash(T.who.id) % 25); T.carry = null; T.onServed?.(T); waiter._vserving = null; release(waiter); }); }, d);
    const k = d.tier >= 3 ? 3 : 2; if (pt) walk(waiter, pt, () => wait(waiter, k, () => { T.carry = waiter; toTable(); }), d); else wait(waiter, k, () => { T.carry = waiter; toTable(); });
  }
  function clearTable(T) { const d = T.venue; if (T.npc && !T.who.playing && (d.kind === 'diner' || d.kind === 'counter')) { delete live[T.seat.key]; T.onCleared?.(T); return; } // STAFF: at a diner or a counter the plates go with them (bussed on the next pass), not a trip of their own
    const waiter = waiterOf(d); if (!waiter && staffOf(d).length && (T.ctries = (T.ctries || 0) + 1) < 12) return setTimeout(() => clearTable(T), 1500); const go = () => { delete live[T.seat.key]; T.onCleared?.(T); };
    if (!waiter) return setTimeout(go, 3000); waiter._vserving = T;
    walk(waiter, serveTile(T, waiter), () => { faceTo(waiter, T.seat.px, T.seat.py); wait(waiter, .8, () => { T.items = []; T.carry = waiter; T.plates = true; const pt = passTile(d); const fin = () => { waiter._vserving = null; release(waiter); }; if (pt) walk(waiter, pt, () => { T.carry = null; go(); fin(); }, d); else { go(); fin(); } }); }, d); }

  // someone sits down: a table of their own
  // DINING: whoever sits down to eat at a table with linen on it is dressed for a meal (day or evening), not for the golf course, the sail or the sand they were headed to
  function dressForTable(p, d) { if (p.playing || p.dressedByPlayer || (d.tier || 1) < 2 || d.kind === 'counter' || p._vdressed === d.id) return; const want = clock.hour() >= 18.5 || clock.hour() < 4 ? 'night' : 'day';
    p._vdressed = d.id; p.occasion = want; p.dressKey = want; dress(p, want, clock.season(), { place: d.id, act: 'eat', day: clock.day(), weather: G.state?.weather }); }
  function sitDown(p, d, s, opts = {}) { const T = { seat: s, who: p, venue: d, items: (opts.items || []).map(it => ({ it })), phase: 'waiting', since: clock.time, ...opts.cb }; live[s.key] = T; delete reserved[s.key]; dressForTable(p, d); return T; }

  // ---- the people who eat here (not you): sit them, serve them, let them go ----
  function adoptDiners(d) { if (!openAt(d) || d.type !== 'menu') return;
    for (const p of Object.values(G.people)) { if (p.playing || p.scene !== d.scene || p.moving || (p.hold && !holdBy(p)) || p.follow || p._vserving || walkers.has(p)) continue;
      if (Object.values(live).some(T => T.who === p)) continue; if (staffOf(d).includes(p)) continue;
      const act = p.goal?.act || ''; if (!['sit', 'lie', 'eat', 'drink'].includes(p.pose === 'sit' || p.pose === 'lie' ? (act === 'drink' || act === 'eat' ? act : p.pose) : '')) continue;
      if (!inside(d, p)) continue; const s = seatNear(d, p); if (!s || live[s.key]) continue;
      hold(p); seatPerson(p, s); const T = sitDown(p, d, s); T.npc = true; T.minutes = d.kind === 'bar' ? 25 + strHash(p.id) % 30 : 35 + strHash(p.id) % 30;
      // STAFF: someone already sitting there when you walk in has been there a while: most are mid-meal, a few still waiting to
      // order, a few finished (as bring's instant guests are); not the whole room ordering at once, the waiter out on the floor
      const r = strHash(p.id + ':' + Math.floor(clock.time / 30)) % 6;
      if (r < 1) tasks.push(() => serve(T)); else { T.items = choose(d, p).map(it => ({ it })); T.phase = 'served'; T.servedAt = clock.time; T.until = clock.time + 5 + strHash(p.id) % Math.max(6, T.minutes);
        if (r === 5) { T.phase = 'eaten'; T.items.forEach(x => { if (!x.it.glass) x.eaten = true; }); T.clearAt = clock.time + 6 + strHash(p.id) % 12; } } } }
  // a guest brought in for the shift or the owner's café: in at the door, to a seat
  // already there when you walk in: tables at every stage of their meal
  function arriveFill() { for (const d of defs) { if (d.scene !== G.here() || d.type !== 'menu' || !openAt(d) || !(d.seatAll || d === here())) continue; if (G.work?.servingAt?.(d.id)) continue;
    adoptDiners(d); if (d.seatAll) keepRoom(d); const n = Object.values(live).filter(T => T.venue === d).length; bring(d, Math.max(0, busyFor(d) - n - 1), null, true); } }
  function bring(d, n = 1, filter, instant) { const sc = G.scene(d.scene); if (!sc || !openAt(d) || n <= 0) return 0; const ent = G.entranceTo(d.scene); if (!ent) return 0; let k = 0;
    const cands = Object.values(G.people).filter(p => !p.core && !p.playing && !p.hold && !p.follow && p.scene !== G.here() && !staffOf(d).includes(p) && (p.def.age || 30) >= 16 && !/sleep|work|cook/.test(G.routineNow(p).act) && !['sleep', 'swim', 'beach'].includes(p.occasion) && !/sleep|nap|bath|swim/.test(p.goal?.act || '') && (!filter || filter(p))) // SENSE: not someone on their way to bed (in their night things) or to the sea
      .sort((a, b) => strHash(a.id + clock.time) - strHash(b.id + clock.time));
    let party = [];
    for (const p of cands) { if (k >= n) break; if (!party.length) party = pickSeats(d, Math.min(2, n - k)); const s = party.shift(); if (!s) break;
      p.scene = d.scene; p.x = centre(ent[0]); p.y = centre(ent[1]) + 4; p.route = null; p.path = null; p.transitUntil = 0; hold(p); reserved[s.key] = { id: p.id, until: clock.time + 60 };
      if (p.occasion !== 'night' && clock.hour() >= 18.5 && d.tier >= 2) { p.occasion = 'night'; if (!p.dressedByPlayer) dress(p, 'night', clock.season()); }
      if (instant) { seatPerson(p, s); const T = sitDown(p, d, s, { items: choose(d, p) }); T.npc = true; T.guest = true; const r = strHash(p.id + clock.time) % 6; T.minutes = 20 + strHash(p.id) % 30; // STAFF: one in six still waiting to order, as with those already seated
        if (r === 0) tasks.push(() => serve(T)); else { T.phase = 'served'; T.servedAt = clock.time; T.until = clock.time + T.minutes; if (r === 5) { T.phase = 'eaten'; T.items.forEach(x => { if (!x.it.glass) x.eaten = true; }); T.clearAt = clock.time + 4 + strHash(p.id) % 10; } } k++; continue; }
      const go = () => walk(p, s.ap, () => { seatPerson(p, s); const T = sitDown(p, d, s); T.npc = true; T.guest = true; T.minutes = 30 + strHash(p.id) % 25; tasks.push(() => serve(T)); }, d);
      const i = k % 2; if (d.kind === 'counter' && d.counter) queueUp(d, p, go); else if (d.kind === 'restaurant' && staffOf(d).length) hostWait(d, p, go, i, s); else if (i) wait(p, .8, go); else go(); k++; } // MINDS: a queue at the counter; the host seats you
    return k; }
  // ==== MINDS ==== waiting to be seated (just inside the door, the host turning to them) and queueing at a counter (a line
  // that steps up as the one in front is served), so a busy room fills a party at a time rather than all at once
  const waitCache = {}, queues = new Map();
  const roomTile = (sc, d, x, y) => sc.solid[y]?.[x] === false && (!d.room || sc.roomOf?.(x, y)?.name === d.room) && !G.furnished?.(sc)?.has(y * 1000 + x);
  function waitSpots(d, s) { if (waitCache[d.id]) return waitCache[d.id]; const sc = G.scene(d.scene), ent = G.entranceTo(d.scene); if (!sc || !ent || !s?.ap) return [];
    const path = findPath(sc, ent[0], ent[1], s.ap[0], s.ap[1], { toSolid: true }) || [], first = path.find(([x, y]) => roomTile(sc, d, x, y)); if (!first) return (waitCache[d.id] = []);
    const out = [first]; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [1, 1], [-1, 1], [2, 0], [-2, 0]]) { const x = first[0] + dx, y = first[1] + dy; if (roomTile(sc, d, x, y)) out.push([x, y]); if (out.length >= 4) break; }
    return (waitCache[d.id] = out); }
  const waiting = new Map(); // venue id -> the spot index each guest waiting to be seated stands on
  function hostWait(d, p, then, i, s) { const sps = waitSpots(d, s), W = waiting.get(d.id) || waiting.set(d.id, new Map()).get(d.id), taken = new Set(W.values());
    const k = sps.findIndex((_, j) => !taken.has(j)); if (k < 0) return wait(p, 2 + i, () => hostWait(d, p, then, i, s)); // the door is full: a moment outside it
    W.set(p, k); const go = () => { W.delete(p); then(); };
    walk(p, sps[k], () => { const h = hostOf(d); if (h && !walkers.has(h)) faceTo(h, p.x, p.y); faceTo(p, centre(s.tx), centre(s.ty)); wait(p, 2.4 + i * .8 + Math.random() * 2.2, go); }, d); }
  function queueSpots(d) { if (waitCache['q:' + d.id]) return waitCache['q:' + d.id]; const sc = G.scene(d.scene), o = sc?.objects.find(o => o.f?.id === d.counter); if (!o) return (waitCache['q:' + d.id] = []);
    const f = o.f, w = f.w || 1, y0 = f.y + (f.d || 1), out = []; let start = null; for (let i = 0; i < w && !start; i++) if (roomTile(sc, d, f.x + i, y0)) start = [f.x + i, y0];
    if (!start) return (waitCache['q:' + d.id] = []); out.push(start); let [x, y] = start;
    for (let n = 0; n < 4; n++) { const nxt = [[x, y + 1], [x + 1, y], [x - 1, y]].find(([a, b]) => roomTile(sc, d, a, b) && !out.some(q => q[0] === a && q[1] === b)); if (!nxt) break; out.push(nxt); [x, y] = nxt; }
    out.at = [o.x + w * TS / 2, o.y - 6]; return (waitCache['q:' + d.id] = out); }
  function queueUp(d, p, then) { let q = queues.get(d.id); if (!q) queues.set(d.id, q = []); if (q.length >= queueSpots(d).length) return then(); q.push({ p, then }); hold(p); advance(d); }
  function advance(d) { const q = queues.get(d.id); if (!q) return; const spots = queueSpots(d);
    for (const x of q.slice()) { const i = q.indexOf(x); if (i < 0 || walkers.has(x.p) || x.p.scene !== d.scene) continue; const sp = spots[i];
      if (!sp) { q.splice(i, 1); x.then(); continue; }
      if (tileOf(x.p.x) !== sp[0] || tileOf(x.p.y - 4) !== sp[1]) { walk(x.p, sp, () => advance(d), d); continue; }
      faceTo(x.p, spots.at[0], spots.at[1]);
      if (i === 0 && !x.ordering) { x.ordering = true; wait(x.p, 3 + Math.random() * 2.5, () => { const k = q.indexOf(x); if (k >= 0) q.splice(k, 1); x.then(); advance(d); }); } } }
  // ==== /MINDS ====

  // ---- each frame (only the scene you're in is acted out; elsewhere it all happens off stage) ----
  let tickT = 0, lastScene = null, liveT = 0, fillT = 0;
  function endScene() { for (const T of Object.values(live)) { if (T.who.playing) T.onAbandon?.(T); } for (const p of Object.values(G.people)) if (holdBy(p)) release(p); live = {}; tasks = []; walkers.clear(); queues.clear(); waiting.clear(); }
  function tick(dt) { const me = G.me(); if (!me) return; try { coverTick(); } catch (e) { console.warn('cover', e); }
    if (me.scene !== lastScene) { endScene(); lastScene = me.scene; hereT = 0; G.venueUI?.chip?.(); arriveFill(); }
    stepWalkers(dt); while (tasks.length) tasks.shift()();
    for (const T of Object.values(live)) { const p = T.who; if (walkers.has(p) || p.moving || (p.playing && !p.sitting)) continue; if (p.face !== T.seat.face) p.face = T.seat.face; if (!p.playing && (p.x !== T.seat.px || p.y !== T.seat.py)) { p.x = T.seat.px; p.y = T.seat.py; p.pose = T.seat.pose || 'sit'; } }
    if ((tickT += dt) < .5) return; tickT = 0;
    for (const p of Object.values(G.people)) if (holdBy(p) && !p.playing && (G.state.time - (p._vheld ?? G.state.time) > 100 || (!p._vserving && !walkers.has(p) && !/work|cook/.test(p.goal?.act || '') && G.own?.mustNow?.(p)))) letGo(p); /* DUTIES: and a shift they must keep (the booth at ten) gets them up from the table */ // DUTIES: never held at a counter for hours (a skip, an order nobody served): their day goes on
    const d = here(); for (const dd of defs) if (dd.scene === me.scene && dd.type === 'menu') { adoptDiners(dd); if (dd.seatAll) keepRoom(dd); rounds(dd, .5); }
    // the meal runs its course: eaten, the plates cleared, then off they go
    for (const T of Object.values(live)) { if (T.who.playing) continue;
      if (T.who.scene !== me.scene) { delete live[T.seat.key]; release(T.who); continue; }
      if (T.phase === 'served' && !T.late && T.npc && !openAt(T.venue, (clock.hour() + .6) % 24)) { T.late = 1; T.until = Math.min(T.until, clock.time + 4 + strHash(T.who.id) % 40); } // MINDS: closing time: they finish up, one table at a time
      if (T.phase === 'served' && clock.time > T.until + (T.npc && !T.who.playing ? Math.round((T.minutes || 40) * .8) : 0)) { /* STAFF: others linger over a meal (an hour, not half of one): fewer trips to the floor */ T.phase = 'eaten'; for (const x of T.items) x.eaten = true; G.feed?.(T.who, 40); T.who.mood = clamp((T.who.mood ?? 60) + 6, 0, 100); if (T.npc) { const tot = T.items.reduce((a, x) => a + (x.it.p || 0), 0); T.who.money = Math.max(0, (T.who.money || 0) - tot); G.business?.sale?.(T.venue.id, tot, T.who); } T.clearAt = clock.time + 8; }
      else if (T.phase === 'eaten' && clock.time > T.clearAt && !T.clearing) { T.clearing = true; const who = T.who; T.onCleared = () => release(who); tasks.push(() => clearTable(T)); } }
    // a dining room at its hours fills with real people, seated and served (in at the door, a few at a time)
    for (const dd of defs) if (dd.scene === me.scene && dd.type === 'menu' && openAt(dd) && (dd === d || dd.seatAll)) { if ((dd._fillT = (dd._fillT ?? 0) - .5) > 0) continue; dd._fillT = 9 + Math.random() * 8;
      const want = busyFor(dd), n = Object.values(live).filter(T => T.venue === dd && !T.who.playing).length; if (n < want && !G.work?.servingAt?.(dd.id)) bring(dd, want - n > 1 && Math.random() < .6 ? 2 : 1); }
    G.venueUI?.chip?.(); }
  // how many tables should be taken now: lunch and dinner are busy, the hours between quiet
  function busyFor(d) { const h = clock.hour(), seats = seatsOf(d).filter(s => !s.standing).length, cap = Math.min(10, Math.round(seats * .45)); if (!openAt(d, (h + .75) % 24)) return 0; // MINDS: nobody new in the last hour before closing
    const meal = d.kind === 'bar' ? (h >= 18 || h < 1 ? 1 : .3) : d.id === 'dots_diner' ? ((h >= 7 && h < 10) || (h >= 12 && h < 14) || (h >= 22 || h < 2) ? .8 : .3) : (h >= 7.5 && h < 10) ? (d.kind === 'counter' ? .9 : .3) : (h >= 12 && h < 14.5) ? .9 : (h >= 19 && h < 22.5) ? 1 : .25;
    return Math.round(cap * meal * (G.business?.busyAt?.(d.id) ?? 1)); }
  // a dining room is for sitting: anyone standing about who isn't staff takes a free table, or (full, or closed) goes
  function keepRoom(d) { const open = openAt(d), st = staffOf(d);
    for (const p of Object.values(G.people)) { if (p.playing || p.scene !== d.scene || p.follow || walkers.has(p) || st.includes(p) || p._vserving || (p.hold && !holdBy(p))) continue;
      if (Object.values(live).some(T => T.who === p)) continue; if (p.moving && p.goal && p.goal.scene === d.scene && inside(d, { scene: d.scene, x: centre(p.goal.x), y: centre(p.goal.y) + 4 }) && open) continue; // on the way to a seat
      if (!inside(d, p)) continue; if (/work|cook/.test(G.routineNow(p).act) && st.length === 0 && (d.staff || []).includes(G.routineNow(p).place)) continue;
      const s = open ? pickSeats(d, 1)[0] : null;
      if (s) { reserved[s.key] = { id: p.id, until: clock.time + 30 }; walk(p, s.ap, () => { seatPerson(p, s); const T = sitDown(p, d, s); T.npc = true; T.minutes = 35 + strHash(p.id) % 25; tasks.push(() => serve(T)); }, d); continue; }
      const ent = G.entranceTo(d.scene); if (!ent) continue; // nowhere to sit: out they go, for an hour or so
      walk(p, ent, () => { release(p); p.scene = null; p.transitUntil = clock.time + 45 + strHash(p.id) % 50; p.route = null; p.path = null; }, d); } }
  // staff are seen working: between the tables and the kitchen, laying places, even before the doors open (table service only:
  // behind a counter or a bar they stay at their post, and step out only to serve; `rounds: true` on a menu asks for it anyway)
  function rounds(d, dt) { if (!(d.rounds ?? (d.kind === 'restaurant' || d.kind === 'diner'))) return; if ((d._roundT = (d._roundT ?? 8) - dt) > 0) return; d._roundT = 18 + Math.random() * 20; const tables = seatsOf(d); if (!tables.length || Object.values(live).some(T => T.venue === d && T.phase !== 'done')) return; // only in a quiet room: with tables to serve, they serve them and go back behind the counter
    const w = staffOf(d).find(p => !walkers.has(p) && !p._vserving && !p.moving); if (!w || G.work?.servingAt?.(d.id)) return;
    const s = tables[Math.floor(Math.random() * tables.length)]; w._vserving = { rounds: true };
    walk(w, s.ap, () => { faceTo(w, s.px, s.py); wait(w, 1.6, () => { const pt = passTile(d); const fin = () => { w._vserving = null; release(w); }; if (pt && Math.random() < .7) walk(w, pt, () => wait(w, 1.2, fin), d); else fin(); }); }, d); }

  // ---- the little things on the tables: plates, glasses, trays ----
  const pics = new Map();
  function picOf(it, eaten) { const key = (it.n || '') + (eaten ? '|e' : ''); let c = pics.get(key); if (c) return c;
    c = document.createElement('canvas'); const g = c.getContext('2d');
    if (it.glass) { c.width = 8 * R3; c.height = 12 * R3; g.scale(R3, R3); glassPic(g, it, eaten); }
    else { c.width = 12 * R3; c.height = 9 * R3; g.scale(R3, R3); g.translate(6, 4.6);
      const bowl = BOWLED.has(it.plate?.style);
      if (!bowl || eaten) { g.fillStyle = 'rgba(60,40,30,.3)'; g.beginPath(); g.ellipse(.5, 1, 5.7, 3, 0, 0, 7); g.fill(); g.fillStyle = '#d8d2c8'; g.beginPath(); g.ellipse(0, .25, 5.5, 2.85, 0, 0, 7); g.fill(); g.fillStyle = '#f4f1ea'; g.beginPath(); g.ellipse(0, 0, 5.4, 2.8, 0, 0, 7); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(0, -.2, 4.1, 2, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(200,170,110,.7)'; g.lineWidth = .25; g.beginPath(); g.ellipse(0, 0, 4.8, 2.45, 0, 0, 7); g.stroke(); }
      if (eaten) { g.fillStyle = 'rgba(150,110,70,.55)'; for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(-2 + (k * 1.7) % 4, -.6 + (k % 2) * .9, .28, 0, 7); g.fill(); } g.strokeStyle = '#b8b8bc'; g.lineWidth = .35; g.beginPath(); g.moveTo(-2.6, .9); g.lineTo(2.2, -1.1); g.moveTo(-2.2, 1.2); g.lineTo(2.6, -.8); g.stroke(); }
      else { g.save(); g.scale(1, .62); drawDish(g, it.plate, 0, 0, bowl ? .07 : .058); g.restore(); } }
    pics.set(key, c); return c; }
  function glassPic(g, it, eaten) { const x = 4, base = 11.4, gl = 'rgba(226,240,248,.62)', edge = 'rgba(255,255,255,.85)', liq = it.c || ({ flute: '#f2dc90', coupe: '#f4a0b4', martini: '#eef2e4', wine: it.n && /rosé|frozé/i.test(it.n) ? '#f4b8b4' : '#f0e2a8', tumbler: '#d8883a', beer: '#e8b040', mug: '#4a2a1a', soda: '#5a3424', highball: '#f2ecd0', cone: '#f6ecd0' })[it.glass] || '#f2e2c0';
    const lv = eaten ? .15 : 1; g.fillStyle = 'rgba(40,30,30,.16)'; g.beginPath(); g.ellipse(x, base + .2, 2.2, .6, 0, 0, 7); g.fill();
    if (it.glass === 'mug') { g.fillStyle = '#f4f1ea'; g.fillRect(x - 1.9, base - 3.6, 3.8, 3.6); g.strokeStyle = '#f4f1ea'; g.lineWidth = .6; g.beginPath(); g.arc(x + 2.2, base - 1.8, .9, -1.4, 1.4); g.stroke(); g.fillStyle = '#3a6aa8'; g.fillRect(x - 1.9, base - 2.6, 3.8, .4); if (!eaten) { g.fillStyle = liq; g.beginPath(); g.ellipse(x, base - 3.6, 1.8, .45, 0, 0, 7); g.fill(); } g.fillStyle = '#f4f1ea'; g.beginPath(); g.ellipse(x, base, 2.4, .6, 0, 0, 7); g.fill(); return; }
    if (it.glass === 'cone') { g.fillStyle = '#d8a050'; g.beginPath(); g.moveTo(x - 1.5, base - 4); g.lineTo(x + 1.5, base - 4); g.lineTo(x, base); g.fill(); if (!eaten) { g.fillStyle = liq; g.beginPath(); g.arc(x, base - 4.6, 1.7, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.arc(x - .6, base - 5.2, .5, 0, 7); g.fill(); } return; }
    if (it.glass === 'flute' || it.glass === 'coupe' || it.glass === 'martini' || it.glass === 'wine') { const top = { flute: 4.6, coupe: 6.8, martini: 6.2, wine: 5.6 }[it.glass], bowlH = { flute: 4.6, coupe: 1.6, martini: 2.6, wine: 2.8 }[it.glass], w = { flute: .9, coupe: 2.2, martini: 2.4, wine: 1.6 }[it.glass];
      g.strokeStyle = 'rgba(200,214,222,.9)'; g.lineWidth = .32; g.beginPath(); g.moveTo(x, base); g.lineTo(x, base - top + bowlH); g.stroke(); g.beginPath(); g.ellipse(x, base, 1.4, .35, 0, 0, 7); g.stroke();
      const y0 = base - top, path = () => { g.beginPath(); if (it.glass === 'martini') { g.moveTo(x - w, y0); g.lineTo(x + w, y0); g.lineTo(x, y0 + bowlH); } else if (it.glass === 'coupe') { g.moveTo(x - w, y0); g.quadraticCurveTo(x, y0 + bowlH * 2, x + w, y0); } else { g.moveTo(x - w, y0); g.lineTo(x + w, y0); g.quadraticCurveTo(x + w, y0 + bowlH, x, y0 + bowlH); g.quadraticCurveTo(x - w, y0 + bowlH, x - w, y0); } g.closePath(); };
      g.fillStyle = gl; path(); g.fill(); if (!eaten) { g.save(); path(); g.clip(); g.fillStyle = liq; g.fillRect(x - w, y0 + bowlH * (1 - lv * .8), w * 2, bowlH); g.restore(); if (it.glass === 'martini') { g.fillStyle = '#6a8a3a'; g.beginPath(); g.arc(x + .4, y0 + 1, .45, 0, 7); g.fill(); } }
      g.strokeStyle = edge; g.lineWidth = .2; path(); g.stroke(); return; }
    const h = { tumbler: 2.8, beer: 5.4, soda: 5.2, highball: 5 }[it.glass] || 4, w = { tumbler: 1.6, beer: 1.1, soda: 1.4, highball: 1.2 }[it.glass] || 1.3;
    if (it.glass === 'beer') { g.fillStyle = '#5a7a3a'; g.beginPath(); g.roundRect(x - w, base - h + 1.6, w * 2, h - 1.6, .5); g.fill(); g.fillRect(x - .4, base - h, .8, 1.8); g.fillStyle = '#f2e8c8'; g.fillRect(x - w, base - h + 2.6, w * 2, 1.2); return; }
    g.fillStyle = gl; g.beginPath(); g.roundRect(x - w, base - h, w * 2, h, .4); g.fill(); if (!eaten) { g.fillStyle = liq; g.fillRect(x - w + .25, base - h * lv * .85, w * 2 - .5, h * lv * .85 - .2); if (it.glass === 'soda') { g.fillStyle = '#fbf6ec'; g.beginPath(); g.ellipse(x, base - h * .85, w, .6, 0, 0, 7); g.fill(); g.strokeStyle = '#e8505a'; g.lineWidth = .3; g.beginPath(); g.moveTo(x + .3, base - h * .8); g.lineTo(x + 1.2, base - h - 1.2); g.stroke(); } if (it.glass === 'highball' || it.glass === 'tumbler') { g.fillStyle = 'rgba(255,255,255,.65)'; g.fillRect(x - .6, base - h * .7, .9, .9); g.fillRect(x + .1, base - h * .45, .8, .8); } }
    g.fillStyle = edge; g.fillRect(x - w + .2, base - h + .3, .25, h - .6); }
  function tray(ctx, x, y, full) { ctx.fillStyle = 'rgba(40,30,30,.18)'; ctx.beginPath(); ctx.ellipse(x, y + .8, 4.6, 1.2, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#d8d6d2'; ctx.beginPath(); ctx.ellipse(x, y, 4.6, 1.3, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#f4f2ee'; ctx.beginPath(); ctx.ellipse(x, y - .2, 3.9, 1, 0, 0, 7); ctx.fill();
    if (full) { ctx.fillStyle = '#e8e6e2'; ctx.beginPath(); ctx.arc(x - 1, y - .4, 1.9, Math.PI, 0); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.fillRect(x - 1.8, y - 1.6, .6, .6); ctx.fillStyle = '#c8c6c2'; ctx.fillRect(x - 1.2, y - 2.5, .4, .5); ctx.fillStyle = '#f0e0a8'; ctx.fillRect(x + 1.6, y - 2.6, .9, 2.2); } }
  const drawers = []; // other systems add their own table-top things and markers here (work.js)
  function drawables(sc, list) { if (!sc || sc.id !== G.here()) return;
    for (const T of Object.values(live)) { const s = T.seat, xs = T.items;
      xs.forEach((x, i) => { if (T.phase !== 'served' && T.phase !== 'eaten') return; const c = picOf(x.it, x.eaten), w = c.width / R3, h = c.height / R3, glass = !!x.it.glass;
        const n = xs.filter(q => !!q.it.glass === glass).indexOf(x), side = s.face === 'left' ? -1 : 1, ox = glass ? 5.2 * side + n * 2.4 * side : n * 3.4, oy = glass ? -1.2 : n * -.6;
        const px = s.dish[0] + ox, py = s.dish[1] + oy + (glass ? 1.6 : 2.4);
        list.push({ x: px, y: py, z: (s.table ? s.table.y : s.py) + .5 + i * .01, drawPerson: ctx => { if (s.tray && !glass && i === 0) tray(ctx, px, py - 2, false); ctx.drawImage(c, px - w / 2, py - h, w, h); } }); }); }
    for (const [p] of walkers) { const T = p._vserving; if (!T || T.carry !== p) continue; list.push({ x: p.x, y: p.y, z: p.y + .3, drawPerson: ctx => tray(ctx, p.x + (p.face === 'left' ? -4 : 4), p.y - 15, !T.plates) }); }
    for (const T of Object.values(live)) if (T.carry && !walkers.has(T.carry)) { const p = T.carry; list.push({ x: p.x, y: p.y, z: p.y + .3, drawPerson: ctx => tray(ctx, p.x + 4, p.y - 15, !T.plates) }); }
    for (const f of drawers) f(sc, list); }
  G.on('draw', (list, sc) => { try { drawables(sc, list); } catch (e) { console.error(e); } }, { name: 'venues' }); // plates, glasses and trays join the depth-sorted list

  // ---- shops: stock that changes with the season and comes in every week ----
  const week = () => Math.floor(clock.dayIndex() / 7);
  const soldOf = id => { const s = S().sold; if (!s[id] || s[id].wk !== week()) s[id] = { wk: week(), n: {} }; for (const k in s) if (s[k].wk < week() - 1) delete s[k]; return s[id].n; };
  const keyOf = (st, it) => st.id + ':' + it.n;
  function stockOf(st, section) { const se = clock.season(), me = G.me();
    return (section ? [section] : st.sections).flatMap(sec => sec.items.map(it => ({ ...it, sec: sec.name })))
      .filter(it => !it.season || [].concat(it.season).includes(se) || it.k === 'outfit' && (it.season === 'all' || it.outfit?.season === 'all'))
      .filter(it => it.k !== 'outfit' || !it.season || it.season === 'all' || it.season === se)
      .filter(it => !it.sex || it.sex === me.sex)
      .map(it => ({ ...it, left: Math.max(0, (it.stock ?? 3) - (soldOf(st.id)[it.n] || 0)), price: Math.round(it.p * (G.business?.priceAt?.(st.id) || 1)) })); }
  function sectionAt(st, o) { const name = o.name || o.obj?.f?.name, id = o.obj?.f?.id || o.id; return st.sections.find(s => s.at === id || s.at === name) || null; }
  const keeperOf = st => { const k = st.keeper || {}, sc = st.scene; const ps = Object.values(G.people).filter(p => p.scene === sc && !p.playing && p.pose !== 'sleep' && (!st.near || Math.hypot(p.x / TS - st.near[0], p.y / TS - st.near[1]) < st.near[2] + 4));
    return ps.find(p => (k.ids || []).includes(p.id)) || ps.find(p => (k.roles || []).includes(p.def.role) && /work/.test(G.routineNow(p).act)) || ps.find(p => p.goal && p.goal.place === (st.place?.id || st.id) && WORKACT.test(p.goal.act || '')) /* COVER: anyone on a shift here (Luke at the farm stand on a Sunday) */ || ps.find(p => p._vstaff === st.id) || ps.find(p => p._vcover === st.id && p.goal?.place === (st.place?.id || st.id)) || null; };
  // buying: outfits into your closet, gifts and flowers into your bag, books to read, furniture to your house's store room
  function owned(p) { const o = (G.state.owned ||= {}); return (o[p.id] ||= []); }
  function addOutfit(p, outfit) { const list = owned(p); list.push(outfit); while (list.length > 30) { const i = list.findIndex(x => x.id !== p.outfit); list.splice(i < 0 ? 0 : i, 1); } syncWardrobe(p); }
  function syncWardrobe(p) { const w = p.def.wardrobe ||= []; for (const o of owned(p)) if (!w.some(x => x.id === o.id)) w.push(o); }
  for (const id in (G.state.owned || {})) if (G.people[id]) syncWardrobe(G.people[id]);
  const pay = n => { const me = G.me(); if (G.state.cheats?.money) return true; if (me.money < n) { G.toast('Not enough money', `That's ${G.price(n)}. You have ${G.money(me)}.`); return false; } me.money -= n; return true; };
  function homeStore(p) { const sc = G.scene(p.def.home?.scene); if (!sc?.home) return null; const k = sc.home.building || sc.home.id; return { list: ((G.state.stash ||= {})[k] ||= []), name: G.household?.(sc.id)?.title || sc.name }; }
  function buy(st, it, opts = {}) { if (!it.left) { G.toast('Sold out', 'More comes in next week.'); return false; } if (!pay(it.price)) return false; const me = G.me(); soldOf(st.id)[it.n] = (soldOf(st.id)[it.n] || 0) + 1;
    G.sound?.ui?.('chime'); G.business?.sale?.(st.id, it.price, me);
    if (it.k === 'outfit') { const o = { ...it.outfit, id: 'own_' + strHash(it.n + me.id).toString(36) + '_' + (owned(me).length), bought: st.name }; addOutfit(me, o); if (opts.wear) { me.outfit = o.id; me.dressedByPlayer = true; G.pcacheClear?.(); } G.toast(opts.wear ? 'Wearing it out of the shop' : 'In your closet', it.n); }
    else if (it.k === 'furniture' || it.k === 'art') { const H = homeStore(me); if (!H) { G.toast('Nowhere to send it', 'You don\'t have a house of your own here.'); me.money += it.price; return false; } H.list.push({ ...it.piece, price: it.price }); G.toast(`Delivered to ${H.name}`, `${it.n}: in Storage, when you redecorate.`); }
    else if (it.k === 'treat') { G.feed?.(me, it.food || 8); me.mood = clamp(me.mood + (it.mood || 5), 0, 100); if (it.hangover) me.hangover = Math.max(0, me.hangover - it.hangover); G.inner?.(it.say || pick(['A small, perfect pleasure.', 'Gone before you reach the door.'])); }
    else { G.bag().push({ id: it.k === 'book' ? 'book' : it.k === 'flowers' ? 'flowers' : (it.id || 'gift'), name: it.n, desc: it.d, kind: 'gift', romantic: !!it.romantic, book: it.k === 'book' ? { read: it.read, mood: it.mood } : undefined, flowers: it.k === 'flowers' || undefined }); if (!opts.quiet) G.toast('In your bag', it.n); }
    G.memory?.note?.(keeperOf(st)?.id, 'came'); return true; }
  function readBook(it, item) { const me = G.me(); G.inventory?.hold('book', it.n || it.name || 'A book', item); G.ui.fade(() => { G.state.time += 45; me.mood = clamp(me.mood + (it.mood || 6), 0, 100); }, () => G.inner(pick(it.read || ['You lose an hour and don\'t miss it.']))); }

  // ---- what tapping something does in a place that works ----
  const claimers = [];
  function use(o) { const me = G.me(); if (!me || o.door) return false;
    for (const f of claimers) if (f(o)) return true;
    const d = here(); if (!d || o.isPerson) return false;
    if (d.type === 'store') { const sec = sectionAt(d, o); if (!sec && !(d.near && o.kind === 'prop')) return false; if (!openAt(d)) { G.inner(`Closed. ${d.name} opens at ${hh(hoursOf(d)[0])}.`); return true; } G.venueUI.store(d, sec); return true; }
    const obj = o.obj || o; if (o.kind !== 'furniture' && !d.near) return false;
    if (!(SURFACES.has(obj.t) || CHAIRS.has(obj.t) || (d.near && ['daybed', 'lounger', 'towel'].includes(obj.t)))) return false;
    if (!openAt(d)) { G.inner(d.words?.closed || `${d.name} is closed.`); return true; }
    if (G.work?.servingAt?.(d.id)) return false;
    return G.dining?.tapSeat?.(d, o) || false; }
  function label(o) { const d = here(); if (!d || o.isPerson || o.door) return null; for (const f of claimers) { const l = f(o, true); if (l) return l; }
    if (d.type === 'store') { const sec = sectionAt(d, o); return sec ? (openAt(d) ? `Browse ${sec.name.replace(/^The /, 'the ')}` : 'Closed') : null; }
    const obj = o.obj || o; if (!(SURFACES.has(obj.t) || CHAIRS.has(obj.t))) return null; if (!openAt(d)) return 'Closed'; if (G.work?.servingAt?.(d.id)) return null;
    return G.dining?.labelFor?.(d, o) || null; }
  const hh = h => `${((Math.floor(h % 24) + 11) % 12) + 1}${h % 1 ? ':30' : ''}${h % 24 < 12 ? 'am' : 'pm'}`;

  // ==== COVER ====
  // Every venue and shop is staffed for every open hour, every day: when nobody who is meant to be there is (a sick day, a
  // plan or a party that took them, a day off), someone suitable covers the shift (a routine filter: they work there, dressed
  // for it, until the regular is back). Roles first (a shop's own people, then its roles), then any background adult at a loose end.
  const cover = {}; let coverNext = 0; const WORKACT = /work|cook/;
  const dKey = d => d.type + ':' + d.id, placesOf = d => new Set([d.id, ...(d.staff || []), ...(d.place?.id ? [d.place.id] : [])]);
  const coverRoles = d => d.type === 'store' ? (d.keeper?.roles || []) : (d.roles || []);
  const onShift = (p, d) => { if (p.playing || p.pose === 'sleep' || p._vcover === d.id) return false; const g = p.goal, pl = placesOf(d); return g ? pl.has(g.place) && WORKACT.test(g.act || '') : (() => { const r = G.routineNow(p); return pl.has(r.place) && WORKACT.test(r.act); })(); };
  const coverList = d => VD.cover?.[d.type];
  // data: only people whose own life is working in town may cover (never a resident or a guest)
  const canCover = (p, d, busy) => !p.playing && !(VD.cover?.never || []).includes(p.id) && (VD.cover ? (coverList(d) || []).includes(p.def.role) || (d.keeper?.ids || []).includes(p.id) : true) && !p.extra && !p.core && !p.follow && !p.hold && p.pose !== 'sleep' && !p._vstaff && !p._vcover && !busy.has(p.id) && (p.def.age || 30) >= 16 && (p.def.age || 30) <= 68
    && !G.wants?.sick?.(p) && !G.own?.onDuty?.(p) && !G.planFor?.(p.id) && !(p.goal && WORKACT.test(p.goal.act || '')) && !/work|cook|sleep|shoot|lifeguard/.test(G.routineNow(p).act) && !['sleep', 'swim'].includes(p.occasion);
  function coverTick(force) {
    if (G.state.noCover) { for (const k of Object.keys(cover)) end(k, []); return []; } const t = clock.time; if (!force && t < coverNext) return []; coverNext = t + 10; const h = clock.hour(), moved = [], busy = new Set(Object.values(cover).map(c => c.pid)); const all = Object.values(G.people);
    for (const d of defs) { const k = dKey(d), c = cover[k]; if (!G.scene(d.scene)) continue;
      if (!(openAt(d) || openAt(d, (h + .3) % 24))) { if (c) end(k, moved); continue; }
      if (G.work?.servingAt?.(d.id)) continue;
      if (all.some(p => onShift(p, d))) { if (c) end(k, moved); continue; } // the regulars are on
      const pid = d.place?.id || d.id, cp = c && G.people[c.pid]; if (cp && !cp.playing && !G.wants?.sick?.(cp) && cp.pose !== 'sleep' && (!cp.goal || cp.goal.place === pid)) continue; // still covering
      if (c) end(k, moved);
      const ids = d.keeper?.ids || [], roles = coverRoles(d), rank = p => (ids.includes(p.id) ? 0 : roles.includes(p.def.role) ? 1 : 3) * 1000 + strHash(p.id + k + clock.dayIndex()) % 1000;
      for (const p1 of all.filter(p => canCover(p, d, busy)).sort((a, b) => rank(a) - rank(b)).slice(0, 8)) { // whoever a claim (a family lunch, a plan, a night) hasn't already taken
        p1._vcover = d.id; G.wants?.force?.(p1, pid, 'work', 240, { kind: 'job' });
        if (p1.goal && p1.goal.place !== pid) { p1._vcover = null; p1.mind = null; p1.goalKey = null; G.life?.decide?.(p1, true); continue; }
        cover[k] = { pid: p1.id }; busy.add(p1.id); moved.push(p1); break; } }
    return moved; }
  function end(k, moved) { const c = cover[k]; delete cover[k]; const p = c && G.people[c.pid]; if (!p) return; p._vcover = null; p.mind = null; p.goalKey = null; G.life?.decide?.(p, true); moved.push(p); }
  G.on('routine', (r, p) => { if (!p?._vcover) return; const d = byId[p._vcover]; if (!d) return; return { place: d.place?.id || d.id, act: 'work' }; }, { name: 'venues:cover', priority: 5 });
  // ==== UNIFORM ==== on shift, dressed for it: someone working a place who owns nothing for work this season (a surfer on the
  // night shift at the diner, whoever covers a gap) wears the place's `uniform` (or the world's: venues.uniform), { f, m }: outfit
  // ids from the kits (the first that suits the season) or outfits; it is added to their wardrobe and dropped again by their day
  const KITS = world.roles?.kits || {}, kitOutfit = (id, sex) => { for (const k of Object.values(KITS)) { const o = (k[sex] || []).find(o => o.id === id); if (o) return o; } return null; };
  const seasonOk = (o, se) => !o.season || o.season === 'all' || o.season === se || (se !== 'winter' && o.season !== 'winter');
  function uniformOf(d, p) { const sex = (p.def.look?.sex || p.sex) === 'm' ? 'm' : 'f', U = d.uniform || VD.uniform, se = clock.season(); if (!U?.[sex]) return null;
    const o = [].concat(U[sex]).map(x => typeof x === 'string' ? kitOutfit(x, sex) : x).filter(Boolean).find(o => seasonOk(o, se)); return o ? { ...o, id: 'uniform_' + d.id + '_' + o.id, for: ['work'], uniform: true } : null; }
  G.on('decided', p => { try { if (p.playing || p.dressedByPlayer || p.extra || !/^(work|cook)$/.test(p.goal?.act || '')) return; const pid = p.goal.place, d = defs.find(d => placesOf(d).has(pid)); if (!d) return;
    const w = G.wardrobe(p), se = clock.season(); if (!w || w.some(o => !o.uniform && (o.for || []).includes('work') && seasonOk(o, se) && !(o.for || []).some(f => f === 'swim' || f === 'beach'))) return;
    const u = uniformOf(d, p); if (!u) return; if (!w.some(o => o.id === u.id)) w.push(u); if (p.outfit !== u.id) { p.outfit = u.id; p.wet = false; G.pcacheClear?.(); }
  } catch (e) { console.warn('venues uniform', e); } }, { name: 'venues:uniform' });
  // ==== /UNIFORM ====
  // ==== /COVER ====
  // ---- the public face ----
  function letGo(p) { for (const k in live) if (live[k].who === p) delete live[k]; release(p); } // DUTIES: held at a counter while hours went by (a skip): their day goes on
  // DUTIES: a place someone works a shift in (a venue's staff places, a shop's place): a shift there holds like a duty (needs.js)
  const STAFFED = new Set(defs.flatMap(d => [d.id, ...(d.staff || []), ...(d.place ? [d.place] : [])]));
  const api = { letGo, isStaffPlace: pid => STAFFED.has(pid),
    coverNow() { for (const p of coverTick(true)) { const g = p.goal; if (!g) continue; p.scene = g.scene; p.x = centre(g.x); p.y = centre(g.y) + 4; p.pose = g.pose; p.route = null; p.path = null; p.transitUntil = 0; p.moving = false; } }, // COVER: after a skip, whoever covers a gap is already there
    cover: () => ({ ...cover }),
    defs, byId, here, inside, openAt, hoursOf, seatsOf, freeSeats, pickSeats, seatNear, sitDown, serve, clearTable, live: () => live, staffOf, hostOf, keeperOf, waiterOf, items, choose, isDrink,
    walk, wait, hold, release, seatPerson, unperch, bring, tick, use, label, claimers, drawers, picOf, tray, stockOf, buy, readBook, sectionAt, addOutfit, owned, syncWardrobe, hh, pay, passTile, endScene,
    // SENSE: hours went by (a skip, a sleep, the cheats): whoever sat down well before it has finished and gone; their table is let go
    afterSkip() { const t = clock.time; for (const [k, T] of Object.entries(live)) { if (T.who.playing || t - (T.since ?? t) < 45) continue; delete live[k]; walkers.delete(T.who); if (T.waiter) { T.waiter._vserving = null; walkers.delete(T.waiter); release(T.waiter); } release(T.who); } for (const d of defs) d._fillT = 0; },
    reserve(p, s, mins = 90) { reserved[s.key] = { id: p.id, until: clock.time + mins }; }, // LIVES: keep a seat (pickSeats) for someone on their way (sim/outings.js: one table for two)
    // other systems: a seat for someone hungry, at an open place (a goal to walk to), or null
    seatFor(p, placeId) { const d = byId[placeId]; if (!d || d.type !== 'menu' || !openAt(d)) return null; const goalAt = s => Object.values(G.people).some(o => o !== p && !o.playing && o.goal?.scene === d.scene && Math.abs(centre(o.goal.x) - s.px) < 9 && Math.abs(centre(o.goal.y) + 4 - s.py) < 9); // SENSE: nor a seat someone is already on their way to
      const s = freeSeats(d).find(s => !s.standing && !goalAt(s)) || null; if (!s) return null; reserved[s.key] = { id: p.id, until: clock.time + 90 };
      return { scene: d.scene, x: (s.px - 8) / TS, y: (s.py - 12) / TS, pose: s.pose || 'sit', face: s.face, place: placeId, act: d.kind === 'bar' ? 'drink' : 'eat' }; }, // SENSE: on the chair itself (walked to through its approach), not three diners sitting on the floor at one shared approach tile
    // someone at a table orders now; off stage they're simply fed and pay
    order(p, what) { const d = Object.values(byId).find(d => d.type === 'menu' && inside(d, p)) || null; if (!d) return null; const pick1 = what ? items(d).filter(it => it.n === what) : choose(d, p);
      if (p.scene === G.here()) { if (Object.values(live).some(T => T.who === p)) return pick1; const s = seatNear(d, p, 20); if (!s) return null; hold(p); seatPerson(p, s); const T = sitDown(p, d, s, { items: pick1 }); T.npc = true; T.minutes = 35; tasks.push(() => serve(T)); return pick1; }
      const tot = pick1.reduce((a, it) => a + it.p, 0); G.feed?.(p, pick1.reduce((a, it) => a + (it.food || 0), 0)); p.money = Math.max(0, (p.money || 0) - tot); G.business?.sale?.(d.id, tot, p); return pick1; },
    isOpen: id => { const d = byId[id]; return d ? openAt(d) : !!G.places[id]; },
    menuOf: id => byId[id]?.menu || null,
    eateries: () => defs.filter(d => d.type === 'menu' && openAt(d)).map(d => d.id),
    dining: p => Object.values(live).find(T => T.who === p) || null,
  };
  return api;
}
