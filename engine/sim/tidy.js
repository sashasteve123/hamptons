// TIDY: rooms get messy from the lives lived in them, and you can put things away (G.tidy; data world.tidy; the things are
// drawn by render/mess.js). World-agnostic: who is tidy, what they leave about, who has a housekeeper and every word said
// is world data.
//
// - Every room of a home (and a hotel's guest rooms) has a mess level, 0..100, saved per `scene#room` (state.tidy.r). It
//   grows with whoever sleeps there (their tidiness, `world.tidy.people` or their natures and role), faster in a bad mood,
//   and in bursts: getting ready to go out (an outfit changed at home in the evening), a night's drinking, a hangover, a
//   party at home, a breakup or a falling-out. Neat people tidy after themselves each morning and make their beds; houses
//   with staff are done on the staff's days (but the rooms they don't go into). Old saves start each room at a level that
//   fits whoever lives there, the first time it's needed.
// - The level is shown as real things lying about (generated, saved with their tile and colour so they stay put): on free
//   floor by the pieces they'd be dropped by, or on a surface (glasses, an ashtray, a hairdryer at the vanity), never on a
//   doorway, an exit or the tile in front of anything you'd use. They are ordinary scene objects (kind 'furniture', flat,
//   use 'tidy'), so a tap, E, a long press and the hint all work as they do for anything; each is painted once (a sprite).
//   A room's own written clutter (a heap of clothes, kicked-off heels, an open suitcase) is part of it: put away, it leaves
//   the scene, and comes back as the mess builds again. A bed is unmade by whoever sleeps in it, unless they make it.
// - Putting away: a thing's menu (the `menu` hook) offers Put it away (you carry it where it goes: the closet, the
//   bathroom, the kitchen, a shelf) and Pick it up; E with nothing in front of you, a long press on bare floor, or a bed or
//   closet offers Tidy the room… (20-40 minutes by how bad it is: you walk from thing to thing, the rest behind a fade) and
//   Make the bed. Someone else's room: if they're there you ask first (or just start, and they react); if they're out,
//   they notice when they come home (a line in a bubble if you're there, else their hello next time, else a note).
// - It matters, gently: sitting in a spotless room is a little comfort, a made bed a better night; the owner's words, a
//   little closer, remembered (`tidied`), the town's view (kind, reliable). Never a nag; the room's name card says it once
//   a day ("a bit of a mess", "spotless"), only when it's worth saying.
import { TS, clamp, strHash, hash, pick, fill, dist } from '../core/util.js';
import { paintMess } from '../render/mess.js';
import { paintFurniture } from '../world/scene.js';
import { ACTS as ACTS0 } from '../render/furniture.js';

export function makeTidy(G) {
  const { world, clock } = G, D = world.tidy; if (!D) return null;
  const ui = G.ui, K = D.kinds || {}, PEOPLE = D.people || {}, LN = D.lines || {}, RT = D.rate || {}, EV = D.events || {};
  const S = () => { const s = (G.state.tidy ||= {}); s.r ||= {}; s.n ||= {}; s.ev ||= {}; s.rit ||= {}; s.st ||= {}; s.said ||= {}; return s; };
  const me = () => G.me(), now = () => G.state.time, day = () => clock.dayIndex();
  const OFF_SC = new Set(D.off?.scenes || []), OFF_RM = new Set(D.off?.rooms || []);
  const AUTH = new Set(['clutter', 'clothes_pile']), SEATS = new Set(['sofa', 'armchair', 'chaise', 'coffee_table']), BATH = new Set(['tub', 'basin', 'toilet']);
  const TOPS = { nightstand: () => -15, side_table: () => -12.6, coffee_table: f => -(f.d || 1) * TS + 5.4, table: f => (f.round ? -12 : -14), desk: () => -18, vanity: () => -14.5, dresser: () => -22, console: () => -14 };
  const keyOf = f => f._key || f.id || `${f.t}@${f.x},${f.y}`;
  const say = (lines, vars = {}) => { const l = [].concat(lines || []); if (!l.length) return; const v = { name: me()?.short || '', ...vars }; G.inner(G.voice?.pick ? G.voice.pick(l, v) : fill(pick(l), v)); };
  const them = p => (p?.def?.look?.sex === 'm' ? 'him' : 'her');

  // ---------------------------------------------------------------- who is tidy
  const tidyOf = p => { if (!p) return D.base ?? .55; const d = PEOPLE[p.id]; if (d?.tidy != null) return d.tidy; let t = D.roles?.[p.def.role] ?? D.base ?? .55; for (const tr of p.def.personality || []) t += D.traits?.[tr] || 0; return clamp(t, .03, 1); };
  const perDay = p => (RT.min ?? 4) + (RT.max ?? 32) * Math.pow(1 - tidyOf(p), RT.pow ?? 1.5);
  const band = p => { const t = tidyOf(p); return t < .4 ? 'messy' : t > .72 ? 'neat' : 'mid'; };
  const lineOf = (p, k) => { const own = PEOPLE[p.id]?.[k]; return own?.length ? own : D.react?.[band(p)]?.[k] || []; };
  const DROPS = { f: { dress: 2, heels: 2, glasses: 1, towel: 1, magazines: 1, scarf: .5, sweater: .5 }, m: { shirt: 2, trousers: 1, loafers: 2, glasses: 1, towel: 1, magazines: .5, sweater: .5 }, ...(D.drops || {}) };
  const dropsOf = p => PEOPLE[p.id]?.drops || DROPS[p.def.look?.sex === 'm' ? 'm' : 'f'];

  // ---------------------------------------------------------------- the rooms of a scene (cached per scene object; a rebuild makes a new one)
  const ROOMS = new WeakMap(); let resDay = -1, RES = null;
  function residents() { // who sleeps in which room: sceneId -> roomIdx -> [person]; recomputed once a game day (people move in, move out)
    if (RES && resDay === day()) return RES; RES = new Map(); resDay = day();
    for (const p of Object.values(G.people)) { const h = p.def.home; if (!h?.scene || !h.bed) continue; const sc = G.scene(h.scene); if (!sc?.inside) continue;
      const o = sc.objects.find(o => o.kind === 'furniture' && (o.f.id === h.bed || o.f.alias?.includes(h.bed))); if (!o) continue; const ri = sc.roomAt?.[o.f.y]?.[o.f.x]; if (ri == null || ri < 0) continue;
      let m = RES.get(sc.id); if (!m) RES.set(sc.id, m = new Map()); (m.get(ri) || m.set(ri, []).get(ri)).push(p); }
    for (const [, m] of RES) for (const [, L] of m) L.sort((a, b) => (b.core ? 1 : 0) - (a.core ? 1 : 0));
    return RES; }
  function roomsOf(sc) {
    if (!sc?.inside || !sc.rooms || OFF_SC.has(sc.id)) return null; const c = ROOMS.get(sc); if (c && c.day === resDay && resDay === day()) return c.list;
    const hh = G.household?.(sc.id), guests = D.guests?.[sc.id], res = residents().get(sc.id), list = [], furn = G.furnished?.(sc) || new Set();
    const L = sc.home?.layout || [], ch = (x, y) => (L[y] || '')[x] || ' ', doorish = (x, y) => ch(x, y) === 'd' || /[A-Z]/.test(ch(x, y));
    const spots = new Set(Object.values(sc.spots || {}).filter(Array.isArray).map(s => s[1] * 1000 + s[0]));
    for (const room of sc.rooms) { const id = room.id, key = sc.id + '#' + id; if (!room.rect || OFF_RM.has(sc.id + '#' + room.name)) continue;
      const objs = [...sc.objects, ...(STASH.get(sc)?.values() || [])].filter(o => o.kind === 'furniture' && !o.tidy && o.f && sc.roomAt[o.f.y]?.[o.f.x] === id); // (the room's own pieces put away count too)
      const beds = objs.filter(o => o.use === 'bed'), people = (res?.get(id) || []).slice(); if (room.owner && G.people[room.owner] && !people.includes(G.people[room.owner])) people.push(G.people[room.owner]);
      const kind = beds.length ? 'bed' : objs.some(o => SEATS.has(o.t)) ? 'sit' : objs.some(o => BATH.has(o.t)) ? 'bath' : null; if (!kind) continue;
      if (!people.length && !hh && !(guests && kind === 'bed')) continue; // a shop's back room, a venue's hall: not ours
      const authO = objs.filter(o => !o.f.secret && (AUTH.has(o.t) || (o.t === 'suitcase' && o.f.open))), auth = authO.map(o => ({ key: keyOf(o.f), w: o.t === 'clutter' && (o.f.n || 5) >= 4 ? 3 : o.t === 'suitcase' ? 1.5 : 1 }));
      const authTiles = new Map(); for (const o of objs) if (o.flat && o.t !== 'rug') for (let y = o.f.y; y < o.f.y + (o.f.d || 1); y++) for (let x = o.f.x; x < o.f.x + (o.f.w || 1); x++) authTiles.set(y * 1000 + x, authO.includes(o) ? keyOf(o.f) : true);
      // free floor: in this room, walkable, not furnished, not a doorway or an exit (nor next to one), not where someone stands to use something
      const floor = [], [rx, ry, rw, rh] = room.rect;
      for (let y = ry; y < ry + rh; y++) for (let x = rx; x < rx + rw; x++) { const k = y * 1000 + x;
        const under = authTiles.get(k); if (sc.roomAt[y]?.[x] !== id || sc.solid[y]?.[x] !== false || furn.has(k) || spots.has(k) || under === true) continue; // (under the room's own clutter: free once it's put away)
        let near = false; for (let dy = -1; dy <= 1 && !near; dy++) for (let dx = -1; dx <= 1 && !near; dx++) near = doorish(x + dx, y + dy) || ch(x + dx, y + dy) === ' '; if (near) continue;
        if (objs.some(o => o.t === 'staircase' && x >= o.f.x - 1 && x <= o.f.x + (o.f.w || 1) && y >= o.f.y - 1 && y <= o.f.y + (o.f.d || 1))) continue;
        const by = new Set(); for (const o of objs) { if (x >= o.f.x - 1 && x <= o.f.x + (o.f.w || 1) && y >= o.f.y - 1 && y <= o.f.y + (o.f.d || 1)) by.add(o.t); } floor.push({ x, y, by, under }); }
      const hosts = objs.filter(o => TOPS[o.t] && !(o.t === 'side_table' && o.f.lamp));
      const capN = kind === 'bath' ? 2 : clamp(Math.round(floor.length / 3), kind === 'bed' ? 3 : 2, 12);
      list.push({ id, key, name: room.name, rect: room.rect, kind, people, shared: !people.length, guests: !people.length && !hh ? guests : 0, beds, auth, floor, hosts, objs, cap: capN, hh }); }
    ROOMS.set(sc, { day: resDay, list }); return list; }
  const roomAtMe = () => { const m = me(), sc = G.scene(m?.scene); if (!sc?.inside) return null; const ri = sc.roomAt?.[Math.floor((m.y - 4) / TS)]?.[Math.floor(m.x / TS)]; return (roomsOf(sc) || []).find(R => R.id === ri) || null; };

  // ---------------------------------------------------------------- the level, over time
  const moodMul = p => ((p.mood ?? 60) < (EV.moodLow ?? 25) ? (EV.moodRate ?? 1.6) : 1);
  function rateOf(R) { let r = 0;
    if (R.people.length) for (const p of R.people) r += perDay(p) * moodMul(p);
    else if (R.guests) r = R.guests;
    else { const hp = R.hh?.people || []; r = hp.length ? hp.reduce((s, p) => s + perDay(p), 0) / hp.length * (RT.shared ?? .35) : 0; }
    return R.kind === 'bath' ? r * (RT.bath ?? .3) : r; }
  const selfClean = R => (R.people.length ? Math.min(...R.people.map(p => (p.playing ? 0 : tidyOf(p)))) : 0); // the least tidy one has the say
  function rec(sc, R) { const s = S(); let r = s.r[R.key];
    if (!r) { const t = R.people.length ? R.people.reduce((a, p) => a + tidyOf(p), 0) / R.people.length : .5, sc0 = t >= .45 ? 1 - t : 1;
      r = s.r[R.key] = { v: Math.round(clamp(rateOf(R) * 1.7 * sc0, 0, 75)), t: Math.round(now()), it: [], away: [], bed: {}, g: 1 }; }
    return r; }
  function advance(R, r) { const dt = now() - r.t; if (dt <= 0) { r.t = Math.round(now()); return; } r.v = clamp(r.v + rateOf(R) * Math.min(dt, 1440 * 3) / 1440, 0, 100); r.t = Math.round(now()); }

  // ---------------------------------------------------------------- what lies about
  const visibleAuth = (R, r) => R.auth.filter(a => !r.away.includes(a.key));
  const per = R => 100 / Math.max(2, R.cap);
  function wantN(R, r) { const w = visibleAuth(R, r).reduce((s, a) => s + a.w, 0); return Math.max(0, Math.floor(r.v / 100 * R.cap + .2 - w)); }
  function colourOf(p, k, rnd) { const KD = K[k] || {}; if (p) for (const src of KD.from || []) { const [lk, type] = src.split(':');
      const cs = []; for (const o of p.def.wardrobe || []) for (const l of o.layers || []) if (l.k === lk && (!type || l.type === type) && l.c) cs.push(l.c); if (cs.length) return cs[Math.floor(rnd() * cs.length)]; }
    const cs = KD.colors || ['#efe3d2']; return cs[Math.floor(rnd() * cs.length)]; }
  function chooseKind(sc, R, r, rnd) {
    const who = R.people.length ? R.people : (R.hh?.people || []).filter(p => p.core || p.def.home?.scene === sc.id).slice(0, 4), w = {}, se = clock.season(), hint = r.hint && r.hint.until > now() ? r.hint.k : null;
    for (const p of who.length ? who : [null]) { const dr = p ? dropsOf(p) : { ...DROPS.m, ...DROPS.f }, sex = p ? (p.def.look?.sex === 'm' ? 'm' : 'f') : null; // (a hotel room: anyone's)
      for (const [k, n] of Object.entries(dr)) { const KD = K[k]; if (!KD) continue; if (KD.sex && sex && KD.sex !== sex) continue; if (KD.season && !KD.season.includes(se)) continue;
        if (R.kind === 'bath' ? !KD.bath : R.kind === 'sit' ? !KD.shared : false) continue;
        if (KD.vanity && !R.hosts.some(o => o.t === 'vanity')) continue;
        if (KD.once && (r.it.some(i => i.k === k) || R.objs.some(o => o.t === 'suitcase'))) continue;
        w[k] = (w[k] || 0) + n * (hint?.includes(k) ? 3 : 1); } }
    const ks = Object.keys(w); if (!ks.length) return null; let t = rnd() * ks.reduce((s, k) => s + w[k], 0); for (const k of ks) { t -= w[k]; if (t <= 0) return [k, who]; } return [ks.at(-1), who]; }
  function place(sc, R, r, k, rnd) { const KD = K[k] || {}, taken = new Set(r.it.filter(i => i.x != null).map(i => i.y * 1000 + i.x));
    if (KD.vanity || (KD.surface && rnd() < .6)) { const hs = R.hosts.filter(o => (KD.vanity ? o.t === 'vanity' : o.t !== 'vanity') && !r.it.some(i => i.on === keyOf(o.f)));
      const o = hs[Math.floor(rnd() * hs.length)]; if (o) { const W = (o.f.w || 1) * TS; return { on: keyOf(o.f), dx: Math.round((KD.vanity ? W - 4 : 3 + rnd() * (W - 6)) * 10) / 10 }; }
      if (KD.vanity) return null; }
    const free = R.floor.filter(t => !taken.has(t.y * 1000 + t.x) && !(t.under && !r.away.includes(t.under))); if (!free.length) return null; // (not under the room's own heap while it's there)
    const pref = free.filter(t => (KD.near || []).some(n => t.by.has(n))), pool = pref.length && rnd() < .85 ? pref : free, t = pool[Math.floor(rnd() * pool.length)];
    return { x: t.x, y: t.y, jx: Math.round((rnd() - .5) * 50) / 10, jy: Math.round((rnd() - .5) * 30) / 10 }; }
  function addItem(sc, R, r) { let seed = strHash(R.key + ':' + (r.g++)) >>> 0; const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    const ch = chooseKind(sc, R, r, rnd); if (!ch) return false; const [k, who] = ch, at = place(sc, R, r, k, rnd); if (!at) return false;
    const owner = who[Math.floor(rnd() * who.length)] || null; r.it.push({ id: r.g, k, ...at, c: colourOf(owner, k, rnd), s: seed % 997 }); return true; }
  // bring the things lying about in line with the level (more as it grows; fewer after a housekeeper or a neat morning)
  function reconcile(sc, R, r) { let changed = false;
    while (r.away.length && r.v >= 30 + 14 * visibleAuth(R, r).length) { const k = r.away.shift(); r.it = r.it.filter(i => i.x == null || R.floor.find(t => t.x === i.x && t.y === i.y)?.under !== k); changed = true; } // the room's own clutter comes back as the mess builds
    const n = wantN(R, r); let guard = 0; while (r.it.length < n && guard++ < 14) { if (!addItem(sc, R, r)) break; changed = true; }
    while (r.it.length > n + 1) { r.it.pop(); changed = true; }
    if (r.v < 12 && R.auth.length && visibleAuth(R, r).length && r.clean) { for (const a of R.auth) if (!r.away.includes(a.key)) r.away.push(a.key); changed = true; } r.clean = 0;
    return changed; }

  // ---------------------------------------------------------------- in the scene
  const STASH = new WeakMap(); // sc -> Map(key -> the room's own piece, while it's put away)
  function hostOf(sc, key) { return sc.objects.find(o => o.kind === 'furniture' && !o.tidy && o.f && keyOf(o.f) === key); }
  function itemObj(sc, R, it) { const KD = K[it.k] || {}; let fx, fy, o;
    if (it.on) { const h = hostOf(sc, it.on); if (!h) return null; fx = h.x + it.dx; fy = h.y + TOPS[h.t](h.f);
      o = { kind: 'furniture', t: 'clutter_mess', flat: true, x: fx - 6, y: fy + 3, z: h.y + .5, f: { t: 'clutter_mess', x: h.f.x, y: h.f.y, w: .75, d: .75 } }; }
    else { o = { kind: 'furniture', t: 'clutter_mess', flat: true, x: it.x * TS, y: (it.y + 1) * TS, z: -1e6 + (it.y + 1) * TS + .5, f: { t: 'clutter_mess', x: it.x, y: it.y, w: 1, d: 1 } }; fx = o.x + 8 + (it.jx || 0); fy = o.y - 5 + (it.jy || 0); }
    Object.assign(o, { name: KD.name || 'Something left about', desc: KD.desc || '', use: 'tidy', tidy: { R, it, key: R.key } });
    o.f.acts = [{ t: 'Put it away', tidy: 'away' }, { t: 'Pick it up', tidy: 'pick' }];
    const ox = fx - o.x, oy = fy - o.y; o.paint = () => { const sp = paintMess(it.k, it.c, it.s); return { ...sp, ox: sp.ox + ox, oy: sp.oy + oy }; };
    return o; }
  function bedPaint(o, made) { if (o._tidyMade === made) return; o._tidyMade = made; const f = o.f, dr = o.dress || {}; o.paint = se => paintFurniture({ ...f, ...dr, messy: !made, tray: made ? false : f.tray, hat: made ? false : f.hat }, se); o._sp = null; }
  const madeOf = (r, o) => { const v = r.bed[keyOf(o.f)]; return v == null ? !o.f.messy : !!v; };
  function sync(sc) { const rooms = roomsOf(sc); if (!rooms) return; const s = S(); let stash = STASH.get(sc); if (!stash) STASH.set(sc, stash = new Map());
    const want = new Map(), away = new Set();
    for (const R of rooms) { const r = s.r[R.key]; if (!r) continue; for (const it of r.it) want.set(R.key + ':' + it.id, [R, it]); for (const k of r.away) away.add(k); for (const b of R.beds) bedPaint(b, madeOf(r, b));
      for (const a of R.auth) { const o = hostOf(sc, a.key) || stash.get(a.key); if (o) { o.tidyAuth = { R, key: a.key }; o.use = 'tidy'; } } } // (a use: its menu goes through the `menu` hook)
    for (let i = sc.objects.length - 1; i >= 0; i--) { const o = sc.objects[i]; if (o.tidy) { const k = o.tidy.key + ':' + o.tidy.it.id; if (want.has(k) && want.get(k)[1] === o.tidy.it) want.delete(k); else sc.objects.splice(i, 1); }
      else if (o.tidyAuth && away.has(o.tidyAuth.key)) { stash.set(o.tidyAuth.key, o); sc.objects.splice(i, 1); } }
    for (const [k, o] of stash) if (!away.has(k)) { sc.objects.push(o); stash.delete(k); }
    for (const [, [R, it]] of want) { const o = itemObj(sc, R, it); if (o) sc.objects.push(o); else { const r = s.r[R.key]; r.it = r.it.filter(x => x !== it); } } }
  // a room brought up to date: its level, its things, its scene
  function refresh(sc, R) { const r = rec(sc, R); advance(R, r); if (reconcile(sc, R, r)) dirty.add(sc); return r; }
  const dirty = new Set();
  function seeScene(sc) { const rooms = roomsOf(sc); if (!rooms) return; for (const R of rooms) refresh(sc, R); sync(sc); dirty.delete(sc); }
  function flush() { for (const sc of dirty) sync(sc); dirty.clear(); }
  // a burst of mess in someone's room (how much depends on how tidy they are), with what kind of things it brings
  function roomOfPerson(p) { const h = p?.def.home; if (!h?.scene) return null; const sc = G.scene(h.scene), m = residents().get(h.scene); if (!sc || !m) return null;
    for (const [ri, L] of m) if (L.includes(p)) { const R = (roomsOf(sc) || []).find(R => R.id === ri); if (R) return [sc, R]; } return null; }
  function burst(p, amount, kinds, sc0, R0) { const at = sc0 ? [sc0, R0] : roomOfPerson(p); if (!at) return; const [sc, R] = at, r = rec(sc, R); advance(R, r);
    r.v = clamp(r.v + amount * (p ? 1 - tidyOf(p) * .85 : 1), 0, 100); if (kinds) r.hint = { k: kinds, until: now() + 360 }; if (reconcile(sc, R, r)) dirty.add(sc); }

  // ---------------------------------------------------------------- the day: events, neat mornings, housekeepers
  let lastPoll = now(), lastT = now(), lastDay = day();
  const OUT = /night|party|formal|evening|black|cocktail|gala/;
  function poll() { const t = now(), h = clock.hour(), d = day(), s = S(), people = Object.values(G.people);
    // events: dressing to go out, drinking, a hangover (each at most once a day a person)
    for (const p of people) { const hs = p.def.home?.scene; if (!hs || !(p.core || p.playing || p.def.home.bed)) continue; const e = (s.ev[p.id] ||= {}), home = p.scene && (p.scene === hs || G.scene(p.scene)?.home?.building && G.scene(p.scene)?.home?.building === G.scene(hs)?.home?.building);
      const of = p.outfit; if (e.o !== of) { const o = G.outfitOf?.(p), out = o && (o.for || []).some(x => OUT.test(x)); if (e.o != null && home && out && (h >= 16 || h < 2) && e.r !== d) { e.r = d; burst(p, EV.ready ?? 18, ['dress', 'heels', 'hairdryer', 'shirt', 'scarf', 'loafers']); } e.o = of; }
      if ((p.peak || 0) > 45 && home && (h >= 23 || h < 6) && e.dr !== d) { e.dr = d; burst(p, EV.drunk ?? 11, ['glasses', 'bottle', 'dress', 'heels', 'shirt']); }
      if ((p.hangover || 0) > 40 && home && h >= 6 && h < 15 && e.hg !== d) { e.hg = d; burst(p, EV.hangover ?? 6, ['towel', 'glasses']); } }
    // a party at home: six or more awake in a house at night
    if (h >= 20 || h < 3) { const by = new Map(); for (const p of people) { if (!p.scene || p.pose === 'sleep') continue; const sc = G.scene(p.scene); if (!sc?.inside || !G.household?.(sc.id)) continue; (by.get(sc) || by.set(sc, []).get(sc)).push(p); }
      for (const [sc, L] of by) { if (L.length < 6 || s.ev['party:' + sc.id] === d) continue; s.ev['party:' + sc.id] = d; for (const R of roomsOf(sc) || []) { if (R.kind === 'bath') continue; const n = L.filter(p => sc.roomAt[Math.floor((p.y - 4) / TS)]?.[Math.floor(p.x / TS)] === R.id).length; if (n >= 2) burst(null, (EV.party ?? 26) * Math.min(1.4, n / 4), ['glasses', 'ashtray', 'bottle', 'heels', 'magazines'], sc, R); } } }
    // mornings: beds slept in, neat people tidying after themselves (not while you're in the house to see it vanish)
    if (s.md !== d && h >= 9.5) { const here = me()?.scene; let left = false;
      for (const key of Object.keys(s.r)) { const [sid, ri] = key.split('#'), sc = G.scene(sid); if (!sc) { delete s.r[key]; continue; } const r = s.r[key]; if (r.md === d) continue; if (sid === here && h < 14) { left = true; continue; }
        r.md = d; const R = (roomsOf(sc) || []).find(R => R.id === +ri); if (!R) continue; advance(R, r);
        const owners = R.people.filter(p => !p.playing); if (!owners.length) continue; const t = selfClean(R);
        for (const b of R.beds) { const own = R.people.find(p => p.def.home?.bed === b.f.id || b.f.owner === p.id) || R.people[0]; if (own && !own.playing) r.bed[keyOf(b.f)] = tidyOf(own) >= .55 ? 1 : 0; }
        if (t >= .45) { r.v *= (1 - t) * .9; r.clean = 1; } reconcile(sc, R, r); dirty.add(sc); }
      if (!left) s.md = d; }
    // housekeepers, on their days (every room but the ones they don't go into, the one you're standing in, and one somebody is asleep in)
    for (const st of D.staff || []) { if (st.days !== 'all' && !st.days.includes(clock.weekday())) continue; if (h < st.at || h > 18) continue;
      for (const sid of st.scenes) { if (s.st[sid] === d) continue; const sc = G.scene(sid); s.st[sid] = d; if (!sc) continue; const mine = me()?.scene === sid ? roomAtMe() : null;
        for (const R of roomsOf(sc) || []) { if ((st.skip || []).includes(R.name) || R === mine) continue; if (R.people.some(p => p.scene === sid && p.pose === 'sleep')) continue; const r = rec(sc, R); advance(R, r);
          r.v = Math.min(r.v, 2); r.it = []; for (const a of R.auth) if (!r.away.includes(a.key)) r.away.push(a.key); for (const b of R.beds) r.bed[keyOf(b.f)] = 1; r.staff = d; r.sb = st.by; }
        dirty.add(sc); } }
    // the player's own nights: slept in your bed (a jump into the morning), it's unmade now; a made bed was a better night
    lastPoll = t; flush(); }
  function woke() { const m = me(), h = clock.hour(); if (!m || h < 5 || h > 13) return; const at = roomOfPerson(m); if (!at || m.scene !== at[0].id) return; const [sc, R] = at, r = rec(sc, R);
    const b = R.beds.find(b => b.f.id === m.def.home.bed || b.f.alias?.includes(m.def.home.bed)) || R.beds[0]; if (!b) return; const made = madeOf(r, b), s = S();
    if (made && r.v < 25 && s.said.slept !== day()) { s.said.slept = day(); m.mood = clamp((m.mood ?? 60) + 5, 0, 100); setTimeout(() => say(LN.slept), 2600); }
    r.bed[keyOf(b.f)] = 0; advance(R, r); dirty.add(sc); flush(); }

  // ---------------------------------------------------------------- putting things away
  const mins = m => { G.state.time += m; };
  const wrapOf = o => ({ ...o, obj: o, x: o.x + ((o.f.w || 1) * TS) / 2, y: o.tidy && !o.tidy.it.on ? o.y - 6 : o.y }); // (a thing on the floor: you step onto its tile)
  function destFor(sc, R, k, from) { const types = D.goes?.[K[k]?.goes] || []; if (!types.length) return null;
    const cand = sc.objects.filter(o => o.kind === 'furniture' && !o.tidy && types.includes(o.t)), inRoom = cand.filter(o => sc.roomAt[o.f.y]?.[o.f.x] === R.id), L = inRoom.length ? inRoom : cand;
    return L.sort((a, b) => dist(a.x, a.y, from.x, from.y) - dist(b.x, b.y, from.x, from.y))[0] || null; }
  function ownerHere(sc, R) { const m = me(); return R.people.find(p => p !== m && !p.playing && p.scene === sc.id && p.pose !== 'sleep' && (sc.roomAt[Math.floor((p.y - 4) / TS)]?.[Math.floor(p.x / TS)] === R.id || dist(p.x, p.y, m.x, m.y) < 150)) || null; }
  const asleepHere = (sc, R) => R.people.find(p => !p.playing && p.scene === sc.id && p.pose === 'sleep') || null;
  // take one thing off the floor: a generated thing or the room's own piece (state first, then the scene)
  function take(sc, R, o) { const r = rec(sc, R);
    if (o.tidy) { r.it = r.it.filter(i => i !== o.tidy.it); r.v = Math.max(0, r.v - per(R)); }
    else if (o.tidyAuth) { if (!r.away.includes(o.tidyAuth.key)) r.away.push(o.tidyAuth.key); const a = R.auth.find(a => a.key === o.tidyAuth.key); r.v = Math.max(0, r.v - per(R) * (a?.w || 1)); }
    r.t = Math.round(now()); r.by = me()?.id; sync(sc); }
  function pickUp(o, how, ownLine) { const m = me(), sc = G.scene(m?.scene), R = (o.obj.tidy || o.obj.tidyAuth)?.R; if (!sc || !R) return;
    const k = o.obj.tidy?.it.k || (o.t === 'suitcase' ? 'suitcase' : o.obj.f?.shoes ? 'heels' : 'dress'); take(sc, R, o.obj); mins(o.t === 'suitcase' || k === 'suitcase' ? (K.suitcase?.mins || 6) : o.obj.tidyAuth ? 4 : 1);
    const owner = ownerHere(sc, R); noteDone(sc, R, owner, 1);
    if (how === 'away') { const d = destFor(sc, R, k, m), where = K[k]?.goes || 'here';
      if (d) { const w = wrapOf(d); G.goUse(w, () => { mins(2); say(ownLine || LN.away?.[where] || LN.away?.here); }); if (!G.goingTo()) say(ownLine || LN.away?.here); return; } }
    say(ownLine || (how === 'away' ? LN.away?.here : LN.pick)); }
  function makeBed(sc, R, b, quiet) { const r = rec(sc, R); if (madeOf(r, b)) { if (!quiet) say(LN.bedDone); return false; } r.bed[keyOf(b.f)] = 1; r.v = Math.max(0, r.v - 4); sync(sc); if (!quiet) { mins(4); say(LN.bed); noteDone(sc, R, ownerHere(sc, R), 1); } return true; }
  function goMakeBed(sc, R) { const b = R.beds.find(b => !madeOf(rec(sc, R), b)); if (!b) return say(LN.bedDone); G.goUse(wrapOf(b), () => makeBed(sc, R, b)); }

  // ---- Tidy the room…: ask first if it's theirs and they're here; then from thing to thing, the rest behind a fade, the bed last
  let job = null;
  function tidyRoom(sc, R, opt = {}) { if (job) return; const m = me(), r = refresh(sc, R); flush();
    const things = sc.objects.filter(o => (o.tidy && o.tidy.key === R.key) || (o.tidyAuth && o.tidyAuth.R.key === R.key && !r.away.includes(o.tidyAuth.key)));
    const beds = R.beds.filter(b => !madeOf(r, b)); if (!things.length && !beds.length) return say(LN.nothing);
    const mine = R.people.includes(m), owner = !mine ? ownerHere(sc, R) : null, sleeper = !mine && !owner ? asleepHere(sc, R) : null;
    if (owner && !opt.ok) return ask(sc, R, owner);
    if (opt.caught && owner) { G.say(owner, pick(lineOf(owner, 'caught'))); G.social?.bump?.(owner.id, m.id, PEOPLE[owner.id]?.takes ?? 1); G.emote?.(owner, (PEOPLE[owner.id]?.takes ?? 1) < 0 ? 'dots' : 'heart', 2000); }
    const total = clamp(Math.round(18 + (things.length + beds.length) * 2.6 + things.filter(o => o.t === 'suitcase' || o.tidy?.it.k === 'suitcase').length * 4), 20, 40);
    const order = [], left = things.slice(); let at = { x: m.x, y: m.y }; while (left.length) { left.sort((a, b) => dist(a.x, a.y, at.x, at.y) - dist(b.x, b.y, at.x, at.y)); const o = left.shift(); order.push(o); at = o; }
    job = { sc, R, order, beds, i: 0, shown: order.length > 6 ? 3 : order.length > 4 ? 4 : order.length, per: total / Math.max(1, order.length + beds.length), total, t0: now(), owner, ritual: !!opt.ritual, sleeper, wait: null, chat: performance.now() + 2500 };
    say(mine ? LN.start?.own : sleeper ? LN.asleep : LN.start?.other, { who: (sleeper || R.people[0])?.short || '', them: them(sleeper || R.people[0]) });
    step(); }
  const upTo = (j, m) => { const t = j.t0 + m; if (now() < t) mins(t - now()); }; // the clock catches up with the job's own time (walking about already took some)
  function step() { const j = job; if (!j) return; const o = j.order[j.i];
    if (o && j.i < j.shown) { const go = () => { if (job !== j) return; j.wait = null; take(j.sc, j.R, o); upTo(j, j.per * (j.i + 1)); j.i++; j.pause = setTimeout(() => { j.pause = null; step(); }, 380); };
      j.wait = go; G.goUse(wrapOf(o), go); if (job === j && j.wait === go && !G.goingTo()) { j.wait = null; j.skip = (j.skip || 0) + 1; j.i++; j.order.push(o); j.shown++; if (j.skip > 3) j.shown = j.i; step(); } return; } // out of reach: later, behind the fade
    const rest = j.order.slice(j.i); j.i = j.order.length;
    const bedThen = () => { if (job !== j) return; const b = j.beds[0]; if (!b) return finish(); j.wait = () => { if (job !== j) return; j.wait = null; ui.fade(() => { for (const bb of j.beds) makeBed(j.sc, j.R, bb, true); mins(2); upTo(j, j.total); }, () => finish(), 420); };
      G.goUse(wrapOf(b), j.wait); if (job === j && j.wait && !G.goingTo()) j.wait(); };
    if (rest.length) ui.fade(() => { for (const o of rest) take(j.sc, j.R, o); upTo(j, j.per * j.order.length); }, bedThen, 500); else bedThen(); }
  function finish() { const j = job; if (!j) return; job = null; upTo(j, j.total); const r = rec(j.sc, j.R); r.v = Math.min(r.v, 2); r.it = []; for (const a of j.R.auth) if (!r.away.includes(a.key)) r.away.push(a.key); for (const b of j.R.beds) r.bed[keyOf(b.f)] = 1; sync(j.sc);
    const m = me(), mine = j.R.people.includes(m), who = j.R.people.find(p => p !== m) || null;
    say(mine || !who ? LN.done?.own : LN.done?.other, { who: who?.short || '' }); noteDone(j.sc, j.R, ownerHere(j.sc, j.R), 3, j); }
  function stop() { const j = job; if (!j) return; job = null; clearTimeout(j.pause); if (j.i > 0) say(LN.stopped); }
  function ask(sc, R, p) { const m = me(), f = G.social?.rel?.(p.id, m.id)?.f ?? 0, lets = PEOPLE[p.id]?.lets ?? 15, again = (S().rit[p.id] || 0) >= 2;
    ui.choose(`${p.short} is here`, `It's ${p.def.look?.sex === 'm' ? 'his' : 'her'} room.`, [
      { t: `Ask ${p.short} first`, f: () => { const yes = f >= lets; G.say(p, pick(yes && again && lineOf(p, 'again').length ? lineOf(p, 'again') : lineOf(p, yes ? 'yes' : 'no'))); G.emote?.(p, yes ? 'heart' : 'dots', 1800);
        if (yes) setTimeout(() => tidyRoom(sc, R, { ok: true, ritual: true }), 1400); } },
      { t: 'Just start', f: () => tidyRoom(sc, R, { ok: true, caught: true }) },
      { t: 'Leave it', f: () => {} }]); }
  // what it means to them: in front of them (their words now), or later, when they come home to it
  function noteDone(sc, R, owner, weight, j) { const m = me(); if (!m) return; const s = S(), theirs = R.people.filter(p => p !== m && !p.playing); if (!theirs.length) return;
    if (owner) { if (j) { const f = (j.ritual ? 3 : 2) + (j.ritual ? Math.min(2, s.rit[owner.id] || 0) : 0), R0 = G.social?.rel?.(owner.id, m.id);
        if (j.ritual) s.rit[owner.id] = (s.rit[owner.id] || 0) + 1; G.social?.bump?.(owner.id, m.id, (PEOPLE[owner.id]?.takes ?? 1) < 0 && !j.ritual ? 0 : f, (R0?.r ?? 0) >= 25 || R0?.dating ? 1 : 0);
        setTimeout(() => { G.say(owner, pick(lineOf(owner, 'thanks'))); G.emote?.(owner, 'heart', 2200); }, 900); G.memory?.note?.(owner.id, 'tidied'); }
      else if ((s.said['pk:' + owner.id] || -1e9) < now() - 30) { s.said['pk:' + owner.id] = now(); G.say(owner, pick(lineOf(owner, 'pick'))); }
      return; }
    for (const p of theirs) { const n = s.n[p.id]; s.n[p.id] = { k: R.key, t: Math.round(now()), by: m.id, w: Math.min(6, (n?.k === R.key ? n.w : 0) + weight), stage: 0 }; } }
  function noticeTick() { const s = S(), m = me(); if (!m) return;
    for (const [id, n] of Object.entries(s.n)) { const p = G.people[id]; if (!p || p.playing) { delete s.n[id]; continue; } if (now() - n.t > 1440 * 4) { delete s.n[id]; continue; }
      const [sid] = n.k.split('#');
      if (n.stage === 0 && p.scene === sid && now() - n.t > 20) { if (n.w < 2) { delete s.n[id]; continue; } // one thing picked up: nobody notices
        if (!n.cr) { n.cr = 1; n.seen = Math.round(now()); if (m.id === n.by) { G.social?.bump?.(p.id, m.id, 2, (G.social?.rel?.(p.id, m.id)?.r ?? 0) >= 25 ? 1 : 0); G.memory?.note?.(p.id, 'tidied'); } }
        const there = m.scene === sid && p.pose !== 'sleep' && dist(p.x, p.y, m.x, m.y) < 260; // you're there: they say it to you (their room and your doing: not an interruption), as soon as nothing's in the way
        if (there && !ui.blocking() && !G.bubbles?.().some(b => b.p === p)) { G.say(p, pick(lineOf(p, 'noticed'))); G.emote?.(p, 'heart', 2400); delete s.n[id]; }
        else if (!there || now() - n.seen > 90) n.stage = 1; } // else when you next talk, or a note
      else if (n.stage === 1 && now() - n.seen > 1080 && m.id === n.by && (G.social?.rel?.(p.id, m.id)?.f ?? 0) >= 20 && G.notes?.deliver) { G.notes.deliver(m.id, { from: p.id, kind: 'note', text: `${pick(lineOf(p, 'note'))}` }); delete s.n[id]; } } }
  G.on('greet', (g, npc, o) => { const s = S(), n = s.n[npc?.id], m = me(); if (!n || o?.phone || n.stage !== 1 || !m || m.id !== n.by) return g; delete s.n[npc.id]; G.emote?.(npc, 'heart', 2400); return pick(lineOf(npc, 'noticed')) || g; }, { priority: -20, name: 'tidy' });

  // ---------------------------------------------------------------- the menus: a thing, a bed, a closet; E or a long press on bare floor
  const roomMess = (sc, R) => { const r = S().r[R.key]; if (!r) return { n: 0, bed: false }; return { n: r.it.length + visibleAuth(R, r).length, bed: R.beds.some(b => !madeOf(r, b)) }; };
  function roomItems(sc, R, exclude) { const x = roomMess(sc, R), out = []; if (x.n - (exclude ? 1 : 0) >= 2 || (x.n && x.bed)) out.push({ t: 'Tidy the room…', f: () => tidyRoom(sc, R) }); if (x.bed) out.push({ t: 'Make the bed', f: () => goMakeBed(sc, R) }); return out; }
  G.on('menu', (items, o) => { const ob = o?.obj, m = me(), sc = G.scene(m?.scene); if (!ob || !sc || job) return items;
    const T = ob.tidy || ob.tidyAuth; if (T) { // its own acts marked `tidy` do it for real (render/furniture.js ACTS, a room's own `acts`); Put it away is always first
      const acts = (ob.f?.acts || ACTS0[ob.t] || []).filter(a => a.tidy), byT = new Map(acts.map(a => [a.t, a])), own = items.filter(it => !/^Look( at|$)/.test(it.t) && !byT.has(it.t));
      const real = acts.map(a => ({ t: a.t, f: () => pickUp(o, a.tidy === 'pick' ? 'pick' : 'away', a.say ? pick([].concat(a.say)) : null) }));
      if (!acts.some(a => a.tidy === 'away')) real.unshift({ t: 'Put it away', f: () => pickUp(o, 'away') });
      return [...real, ...own, ...roomItems(sc, T.R, true)]; }
    if (ob.kind === 'furniture' && (ob.use === 'bed' || ob.use === 'closet')) { const R = (roomsOf(sc) || []).find(R => R.id === sc.roomAt[ob.f.y]?.[ob.f.x]); if (!R) return items; refresh(sc, R);
      const r = S().r[R.key], add = []; if (ob.use === 'bed' && !madeOf(r, ob)) add.push({ t: 'Make the bed', f: () => makeBed(sc, R, ob) }); if (roomMess(sc, R).n >= 2) add.push({ t: 'Tidy the room…', f: () => tidyRoom(sc, R) }); return add.length ? [...items, ...add] : items; }
    return items; }, { priority: -5, name: 'tidy' });
  G.on('hint', text => { const t = G.targetNow?.(); return text && (t?.obj?.tidy || t?.obj?.tidyAuth) && !job ? 'Put it away' : text; }, { priority: 35, name: 'tidy' });
  // E with nothing in front of you, in a room that could do with it
  G.on('act', () => { const m = me(); if (!m || job || G.targetNow?.()) return false; const fx = m.face === 'left' ? -10 : m.face === 'right' ? 10 : 0, fy = m.face === 'up' ? -12 : m.face === 'down' ? 8 : -2, px = m.x + fx, py = m.y - 6 + fy;
    if ((G.thingsHere?.() || []).some(o => { const d = o.rect ? Math.hypot(Math.max(o.rect[0] - px, 0, px - (o.rect[0] + o.rect[2])), Math.max(o.rect[1] - py, 0, py - (o.rect[1] + o.rect[3]))) : dist(o.x, o.y - 10, px, py); return d < 16; })) return false;
    const R = roomAtMe(), sc = G.scene(m.scene); if (!R) return false; refresh(sc, R); flush(); const items = roomItems(sc, R); if (!items.length) return false;
    ui.look(R.name, wordLine(R) || 'What would you like to do?', items); return true; }, { priority: 4, name: 'tidy' });
  const here = pt => { const m = me(), sc = G.scene(m?.scene); if (!sc?.inside || job) return []; const ri = sc.roomAt?.[Math.floor(pt.y / TS)]?.[Math.floor(pt.x / TS)]; const R = (roomsOf(sc) || []).find(R => R.id === ri); if (!R) return []; refresh(sc, R); flush(); return roomItems(sc, R); };
  const wordOf = R => { const r = S().r[R.key]; if (!r) return ''; const W = D.words || [], made = R.beds.every(b => madeOf(r, b)), n = r.it.length + visibleAuth(R, r).length; return n === 0 && made ? W[0] || '' : r.v < 18 && n <= 1 ? W[1] || '' : r.v < 40 ? W[2] || '' : r.v < 65 ? W[3] || '' : r.v < 88 ? W[4] || '' : W[5] || ''; };
  const wordLine = R => { const w = wordOf(R); return w ? `${R.name}: ${w}.` : ''; };

  // ---------------------------------------------------------------- comfort, the card, keeping up
  let acc = 0, accT = 0, lastScene = null, lastRoom = null, enteredAt = 0;
  function tick(dt) { const m = me(); if (!m) return; acc += dt; accT += dt;
    if (job?.wait && G.goingTo()?.then !== job.wait) stop(); // you walked off (a key, a tap elsewhere): it stops where it is
    if (acc < .5) return; acc = 0; const sc = G.scene(m.scene);
    if (sc !== lastScene) { lastScene = sc; lastRoom = null; enteredAt = performance.now(); if (sc?.inside) seeScene(sc); }
    const jump = now() - lastT; lastT = now(); if (jump > 240) { if (sc?.inside) seeScene(sc); woke(); }
    if (now() - lastPoll >= 10 || day() !== lastDay) { lastDay = day(); poll(); }
    noticeTick();
    if (sc?.inside) { const R = roomAtMe(); if (R && R !== lastRoom) { const first = !lastRoom; lastRoom = R; const w = wordOf(R), s = S(), k = 'card:' + R.key;
        if (!first && w && (w === (D.words || [])[0] || (D.words || []).indexOf(w) >= 3) && s.said[k] !== day() && performance.now() - enteredAt > 3000 && !ui.blocking()) { s.said[k] = day(); ui.banner(R.name, w); }
        const r = s.r[R.key]; if (r?.staff === day() && R.people.includes(m) && s.said['st:' + R.key] !== day() && LN.staffDone) { s.said['st:' + R.key] = day(); say(LN.staffDone, { who: r.sb || '' }); } } // your own room, done by the housekeeper today
      // a spotless room, settled in it: a little comfort (and a line, once a day)
      if (R && (m.pose === 'sit' || m.pose === 'lie') && !m.moving && wordOf(R) === (D.words || [])[0]) { const mm = Math.min(30, jump); if (mm > 0) m.mood = clamp((m.mood ?? 60) + mm * .04, 0, 100); const s = S(); if (s.said.comfort !== day() && !ui.blocking()) { s.said.comfort = day(); say(LN.comfort); } } }
    if (job?.ritual && job.owner && performance.now() > job.chat) { job.chat = performance.now() + 4800 + Math.random() * 2400; const p = job.owner; if (p.scene === job.sc.id && p.pose !== 'sleep') { const L = lineOf(p, 'ritual'); if (L.length) G.say(p, fill(pick(L), { name: m.short })); } } }
  G.on('tick', tick, { name: 'tidy' });
  G.on('rebuilt', sc => { if (!sc?.inside) return; const rooms = roomsOf(sc); if (!rooms) return; const s = S(); for (const R of rooms) { const r = s.r[R.key]; if (!r) continue; const ok = new Set(R.floor.map(t => t.y * 1000 + t.x)); r.it = r.it.filter(i => i.on ? !!hostOf(sc, i.on) : ok.has(i.y * 1000 + i.x)); } seeScene(sc); }, { name: 'tidy' });
  G.lives?.on?.((kind, a, b) => { const amt = EV[kind]; if (!amt || !['breakup', 'fallout', 'quarrel'].includes(kind)) return; for (const p of [a, b]) burst(p, amt, ['glasses', 'bottle', 'dress', 'shirt', 'towel', 'magazines']); flush(); });
  G.input?.on?.('move', () => { if (job) stop(); });
  // the memory of it, and how the town takes it
  { const M = (world.lines.memory ||= {}); for (const k in D.memory || {}) M[k] ||= D.memory[k];
    const A = world.arcs; if (A?.rep) { A.rep.memory ||= {}; for (const k in D.rep || {}) A.rep.memory[k] ||= D.rep[k]; } if (A) { A.trust ||= {}; for (const k in D.trust || {}) A.trust[k] ??= D.trust[k]; } }
  // at the start: every scene with saved rooms put back as it was
  for (const key of Object.keys(S().r)) { const sc = G.scene(key.split('#')[0]); if (sc) dirty.add(sc); } flush();

  // ---------------------------------------------------------------- for tests and the cheats
  return {
    tidyOf, wordOf, roomsOf, here, job: () => job, stop,
    room(sid, name) { const sc = G.scene(sid), R = (roomsOf(sc) || []).find(R => R.name === name || R.id === name); if (!R) return null; const r = refresh(sc, R); flush(); return { R, r, sc, word: wordOf(R), n: r.it.length + visibleAuth(R, r).length, bed: R.beds.map(b => madeOf(r, b)) }; },
    set(sid, name, v) { const x = this.room(sid, name); if (!x) return null; x.r.v = clamp(v, 0, 100); if (v < 12) { x.r.clean = 1; } reconcile(x.sc, x.R, x.r); sync(x.sc); return this.room(sid, name); },
    burst(id, n, kinds) { burst(G.people[id], n, kinds); flush(); },
    tidy(sid, name, opt) { const x = this.room(sid, name); if (x) tidyRoom(x.sc, x.R, opt); },
    items(sid) { const sc = G.scene(sid); return (sc?.objects || []).filter(o => o.tidy || o.tidyAuth).map(o => ({ name: o.name, k: o.tidy?.it.k || o.t, x: o.x, y: o.y, room: (o.tidy || o.tidyAuth).R.name, auth: !!o.tidyAuth })); },
    pending: () => S().n, poll, seeScene: sid => seeScene(G.scene(sid)),
  };
}
