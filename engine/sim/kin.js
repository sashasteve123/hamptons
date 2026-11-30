// Families and the people back home. World-agnostic: every name and word is world.kin (see the world's SCHEMA.md, "kin.js").
//  - Visits: a parent or a sibling comes to see one of the cast for an afternoon or a weekend. They come in by the door, walk
//    the house (a room, a window, a chair), sit with whoever they came for, say a word or two if you're there, and go (or
//    sleep in the spare bed, for a weekend). If you are the one they came to see and you're out, they leave a note.
//  - Family dinners: on their days the family sits down at its own table; at the hour, if you're in the room, the dinner plays
//    as a scene (G.drama.stage), seated, with the tension that family has, and a moment to step in. You can sit in: a guest
//    asked by a friend (a note the morning of), or the son or daughter of the house (then it's your family, and the moment
//    is yours: keep quiet, answer back, be useful). Missing your own family's dinner is noticed.
//  - Letters and calls: whoever you play hears from home, in the family's own voices: a father in Paris, a mother on the
//    same road who writes rather than walks over, an aunt down south. Letters from away come from someone who isn't on the
//    East End (`away`: a name, not a person); some ask for an answer (a few lines back, money sent home).
//  - Opinions: family members form a first impression of you when you meet (their taste against who you are and what the
//    town says of you), and it matters a little: a mother who can't stand you cools her child's romance with you, a day at a
//    time; a father who likes you warms it. Said aloud by the child, now and then.
// Joins through hooks only: decide (priority 9: visitors and diners), tick, talk (47, never claims), talkMenu (7), diary, now.
// Saved in state.kin = { met, ap, din, sent, post, left, miss, force, seen }, created when first needed (old saves have none).
import { TS, pick, fill, clamp, strHash, esc } from '../core/util.js';
import { dress, occasionFor } from './people.js'; // DUTIES: dressed for the table (a dinner at eight is an evening; a committee at four is the day)

export function makeKin(G) {
  const { world, clock } = G, D = world.kin; if (!D) return null;
  const PACE = D.pace || {};
  const S = () => { const s = (G.state.kin ||= {}); for (const k of ['met', 'ap', 'din', 'sent', 'post', 'left', 'miss', 'force', 'seen']) s[k] ||= {}; return s; };
  const P = id => G.people[id], me = () => G.me(), rel = (a, b) => G.social.rel(a, b);
  const IN = (h, a, b) => (a <= b ? h >= a && h < b : h >= a || h < b);
  const day = () => clock.dayIndex(), week = () => Math.floor(clock.dayIndex() / 7);
  const perf = () => performance.now();
  const fillV = (t, v) => fill(String(t || ''), v || {});
  const firstDay = () => G.state.born != null && day() === Math.floor(G.state.born / 1440);
  const free = p => p && !p.playing && !p.hold && !p.follow && !(p.approach > perf()) && !G.planFor?.(p.id);

  // ---- who belongs to whom ----
  const FAM = D.families || [];
  const famOf = id => FAM.filter(f => (f.members || []).includes(id) || (f.children || []).includes(id));
  const kinOf = (a, b) => famOf(a).some(f => (f.members || []).includes(b) || (f.children || []).includes(b));
  const headsOf = child => FAM.filter(f => (f.children || []).includes(child)).flatMap(f => f.heads || f.members || []);
  const childrenOf = id => FAM.filter(f => (f.members || []).includes(id)).flatMap(f => f.children || []);

  // ---- a sender who isn't on the East End (a letter from away): a name, not a person ----
  function sender(n) { const a = n?.away && D.away?.[n.away]; if (!a) return null;
    return { away: true, anon: false, id: null, short: a.short || a.name, name: a.name || a.short, def: { color: a.color || '#7a6a5a', title: a.title || '' } }; }

  // ---- what a family sees in you: their taste against who you are and what the town says ----
  const repVal = dim => { const r = G.arcs?.repOf?.(me()?.id); if (!r) return 0; const cs = Object.values(r.c || {}); return cs.length ? cs.reduce((s, c) => s + (c[dim] || 0), 0) / cs.length : 0; };
  function impression(member, m = me()) {
    const T = D.people?.[member]?.taste || {}, tags = [].concat(D.standing?.[m.id] || D.standing?.[m.def?.role] || []);
    let s = (T.base || 0);
    for (const t of tags) s += (T[t] || 0) * 4;
    for (const d of ['kind', 'wild', 'glam', 'heart', 'reliable', 'gossip', 'generous', 'snob']) if (T[d]) s += T[d] * repVal(d) / 12;
    if (T.polish) s += T.polish * ((m.polish ?? 50) - 50) / 25;
    s -= ((m.drunk || 0) / 20) * (T.sober ?? 1);
    return clamp(Math.round(s), -30, 32);
  }
  const metKey = (id, m = me()) => id + '|' + m.id;
  function meet(member, opts = {}) { // the first time: their impression of you, once
    const m = me(); if (!m || !D.people?.[member] || S().met[metKey(member, m)] || kinOf(member, m.id) || member === m.id) return null;
    const R = rel(member, m.id); S().met[metKey(member, m)] = day() + 1;
    if (R.met && Math.abs(R.f || 0) >= 10) return R.f; // the story already says what they think of you
    const f0 = impression(member, m);
    R.f = clamp(Math.round((R.f || 0) * .4 + f0), -100, 100); R.met = 1; rel(m.id, member).met = 1;
    const p = P(member); if (p && p.scene === G.here() && opts.say !== false) { const L = D.people[member].first || {}, t = pick(f0 >= 8 ? L.warm || [] : f0 <= -8 ? L.cool || [] : L.mild || L.warm || []);
      if (t) setTimeout(() => { if (p.scene === G.here()) G.sayKeep(p, fillV(t, { name: m.short })); }, opts.delay ?? 2600);
      if (f0 >= 14) G.emote?.(p, 'smile', 2200); else if (f0 <= -14) G.emote?.(p, 'dots', 2200); }
    return f0;
  }

  // ---- visits ----
  const VIS = D.visits || [];
  const forced = id => (S().force[id] || 0) > clock.time;
  function visitOn(v) { if (forced(v.id)) return true; const h = clock.hour(), wd = clock.weekday(); return (v.when || []).some(([d, a, b]) => d === wd && IN(h, a, b)); }
  const asleepNow = v => v.stay && IN(clock.hour(), v.sleep?.[0] ?? 23.5, v.sleep?.[1] ?? 8.5);
  const visitOf = id => VIS.find(v => v.who.includes(id) && visitOn(v)) || null;
  const visitHosting = id => VIS.find(v => v.host === id && visitOn(v)) || null;
  // the house, tile by tile: floor in its rooms (not a doorway), and its seats
  const FLOOR = new Map();
  function floorOf(scId) { if (FLOOR.has(scId)) return FLOOR.get(scId); const sc = G.scene(scId); if (!sc) return null;
    const doorway = new Set((sc.doorway || []).map(d => d.join(','))), exits = Object.values(sc.exits || {}).flat(), nearExit = (x, y) => exits.some(e => Math.abs(e[0] - x) + Math.abs(e[1] - y) <= 1);
    const tiles = [], seats = [];
    for (let y = 1; y < sc.h - 1; y++) for (let x = 1; x < sc.w - 1; x++) if (sc.solid[y]?.[x] === false && sc.roomAt?.[y]?.[x] != null && !doorway.has(x + ',' + y) && !nearExit(x, y) && sc.solid[y - 1]?.[x] === false) tiles.push([x, y]);
    for (const s of Object.values(sc.spots || {})) if (Array.isArray(s) && s[2] === 'sit' && s[3]) seats.push(s);
    const r = { tiles, seats }; FLOOR.set(scId, r); return r; }
  const spareBed = scId => { const sc = G.scene(scId); if (!sc) return null; const bld = sc.home?.building;
    const homes = Array.isArray(world.homes) ? world.homes : Object.values(world.homes || {});
    for (const s2 of [sc, ...(bld ? homes.map(h => G.scene(h.id)).filter(x => x && x !== sc && x.home?.building === bld) : [])]) { const o = s2.objects.find(q => q.kind === 'furniture' && q.f?.spare && s2.spots?.[q.f.id]); if (o) { const b = s2.spots[o.f.id]; return { scene: s2.id, x: b[0], y: b[1] - 1, pose: 'sleep', place: 'visit', bed: o.f.id }; } }
    return null; };
  function visitGoal(v, p) {
    const scId = v.scene || P(v.host)?.def.home?.scene; if (!scId) return null;
    if (asleepNow(v)) { const b = spareBed(scId); if (b) return { ...b, key: `kin:v:${v.id}:sleep` }; }
    const F = floorOf(scId); if (!F || !F.tiles.length) return null;
    const slot = Math.floor(clock.time / (v.every || 28)), k = strHash(p.id + ':' + slot + v.id);
    const host = P(v.host);
    if (host && host.scene === scId && host.pose === 'sit' && k % 3 === 0 && p.id !== v.host) { // sitting with whoever they came to see
      const near = F.seats.filter(s => Math.hypot(s[0] - host.x / TS, s[1] - host.y / TS) < 4 && !Object.values(G.people).some(q => q !== p && q.goal?.scene === scId && q.goal.x === s[0] && q.goal.y === s[1]));
      if (near.length) { const s = near[k % near.length]; return { scene: scId, x: s[0], y: s[1], pose: 'sit', face: s[3], place: 'visit', act: 'sit', key: `kin:v:${v.id}:${slot}:s` }; } }
    if (F.seats.length && k % 3 === 1) { const s = F.seats[(k >>> 3) % F.seats.length]; if (!Object.values(G.people).some(q => q !== p && q.goal?.scene === scId && q.goal.x === s[0] && q.goal.y === s[1])) return { scene: scId, x: s[0], y: s[1], pose: 'sit', face: s[3], place: 'visit', act: 'sit', key: `kin:v:${v.id}:${slot}:s` }; }
    const t = F.tiles[(k >>> 2) % F.tiles.length]; return { scene: scId, x: t[0], y: t[1], pose: 'stand', place: 'visit', act: 'look', key: `kin:v:${v.id}:${slot}` };
  }

  // ---- family dinners ----
  const DIN = D.dinners || [];
  const offToday = d => !!(d.notOnAnniversary && G.under?.isAnniv?.()) || !!(d.notOnNights && G.nights?.clash?.(d.at - 1, d.until)); // a day the family doesn't sit down (DUTIES: nor a committee on the day of a set piece at that hour)
  function dinnerOn(d) { if (forced('din:' + d.id)) return true; const h = clock.hour(); if (offToday(d)) return false; return (d.days || []).includes(clock.weekday()) && IN(h, d.at - (d.early ?? .35), d.until); }
  const dinKey = d => `${d.id}:${day()}`;
  const TABLES = new Map();
  function seatsOf(d) { const k = d.scene + '#' + (d.table || ''); if (TABLES.has(k)) return TABLES.get(k); const sc = G.scene(d.scene); if (!sc) return [];
    const o = sc.objects.filter(q => q.kind === 'furniture' && q.t === 'dining_table' && (!d.table || q.f.id === d.table)).sort((a, b) => (b.f.w || 1) - (a.f.w || 1))[0]; if (!o) { TABLES.set(k, []); return []; }
    // only the chairs the table really has: its far side (facing the room, and you) and its near side; nobody at the ends
    // (a dining table draws no end chairs), the middle of each side first, so the head of the family sits at the centre
    const f = o.f, w = f.w || 1, dd = f.d || 1, out = [], ok = (x, y) => sc.solid[y]?.[x] === false, mid = f.x + (w - 1) / 2;
    const side = (y, face, far) => { const xs = []; for (let x = f.x; x < f.x + w; x++) if (ok(x, y)) xs.push(x); xs.sort((a, b) => Math.abs(a - mid) - Math.abs(b - mid) || a - b); for (const x of xs) out.push({ x, y, face, far }); };
    side(f.y - 1, 'down', true); side(f.y + dd, 'up', false);
    const r = out.map(s => ({ ...s, obj: o })); r.obj = o; TABLES.set(k, r); return r; }
  // who sits down tonight: the family that's here on the East End, the sons and daughters, and this week's guests, as many as
  // there are chairs (one kept free for you; guests are the first to go when it's a small table)
  function dinersOf(d) { const wk = week(), m = me();
    const g = (d.guests || []).filter(id => strHash(id + ':' + wk + d.id) % 10 < (d.guestOdds ?? 6));
    const all = [...(d.family || []), ...(d.host || []), ...g].map(P).filter(p => p && p !== m);
    return all.slice(0, Math.max(0, seatsOf(d).length - 1)); }
  // the table is the family's tonight: anyone else whose day would put them at it goes somewhere else (staff to the walls)
  const STAFF = new Set(D.staffRoles || ['housekeeper', 'staff_hotel', 'waitress', 'chef', 'bartender', 'worker']);
  function clearTable(p) {
    if (p.playing || p.hold || p.follow || !p.goal || p.goal.place === 'kin') return;
    for (const d of DIN) { if (!dinnerOn(d) || p.goal.scene !== d.scene || dinersOf(d).includes(p)) continue;
      const o = seatsOf(d).obj; if (!o) continue; const f = o.f, gx = p.goal.x, gy = p.goal.y;
      if (gx < f.x - 2 || gx > f.x + (f.w || 1) + 1 || gy < f.y - 2 || gy > f.y + (f.d || 1) + 1) continue; // nowhere near the table: their own business
      let g = null;
      if (STAFF.has(p.def.role)) { const F = floorOf(d.scene), room = G.scene(d.scene)?.roomAt?.[f.y]?.[f.x], sc = G.scene(d.scene);
        const wall = F?.tiles.filter(([x, y]) => sc.roomAt?.[y]?.[x] === room && (x < f.x - 2 || x > f.x + (f.w || 1) + 1 || y < f.y - 2 || y > f.y + (f.d || 1) + 1) && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => sc.solid[y + dy]?.[x + dx] !== false));
        if (wall?.length) { const t = wall[strHash(p.id) % wall.length]; g = { scene: d.scene, x: t[0], y: t[1], pose: 'stand', place: 'kin_wall', act: 'wait' }; } }
      if (!g) g = G.life.spotFor(p, 'home', 'sit');
      if (g) { p.goal = { ...g, act: g.act || 'sit' }; p.goalKey = 'kin:away:' + d.id; go(p, g, 'kin:away:' + d.id); }
      return; }
  }
  G.on('decided', p => { try { clearTable(p); } catch (e) { console.warn('kin', e); } }, { name: 'kin:table' });
  function dinnerSeat(d, p) { const list = dinersOf(d), i = list.indexOf(p); if (i < 0) return null; const seats = seatsOf(d); return seats[i] || null; }
  const dinnerFor = id => DIN.find(d => dinnerOn(d) && dinersOf(d).some(p => p.id === id)) || null;

  // ---- steering: dinners first, then visits (only people with nothing better to do: no plan with you, not held) ----
  // on their way to a goal: walk out by the door if you can see them go, else be on the way (and arrive by the door you're watching)
  function go(p, g, key) {
    if (p.scene !== g.scene) {
      if (p.scene && p.scene === G.here()) { const route = G.routeTo?.(p.scene, g.scene); if (route?.length) { p.route = route; p.path = null; p.pose = 'stand'; return; } }
      if (g.scene === G.here()) { const e = G.entranceTo?.(g.scene); if (e) { p.scene = g.scene; p.x = (e[0] + .5) * TS; p.y = (e[1] + .5) * TS + 4; p.pose = 'stand'; p.path = null; p.route = null; p.moving = false; p.transitUntil = 0; return; } }
      p.scene = null; p.route = null; p.path = null; p.transitUntil = clock.time + 4 + strHash(p.id + key) % 12;
    } else { p.path = null; if (p.pose === 'sit' && g.pose !== 'sit') p.pose = 'stand'; }
  }
  function steer(p, force) {
    if (!free(p)) return false;
    if (p.goalKey?.startsWith('kin:away:') && p.goal) { const d0 = DIN.find(x => 'kin:away:' + x.id === p.goalKey); if (d0 && dinnerOn(d0)) return true; } // sent away from the family's table: stays away until dinner's over
    let g = null;
    const d = dinnerFor(p.id); if (d && !S().din[dinKey(d) + ':done']) { const s = dinnerSeat(d, p); if (s) g = { scene: d.scene, x: s.x, y: s.y, pose: 'sit', face: s.face, act: d.act || 'eat', place: 'kin', where: d.where || d.name, mind: d.mind, far: !!s.far, key: `kin:d:${d.id}:${s.x},${s.y}` }; }
    if (!g) { const v = visitOf(p.id) || visitHosting(p.id); if (v && !(v.host === p.id && G.work?.onShift?.(p))) { g = visitGoal(v, p); if (g) g.where = v.where || G.household?.(g.scene) || ''; } }
    if (!g) return false;
    const key = g.key; if (!force && p.goalKey === key && p.goal) return true;
    p.goalKey = key; p.goal = { scene: g.scene, x: g.x, y: g.y, pose: g.pose, face: g.face, act: g.act || 'sit', place: g.place, far: g.far, bed: g.bed };
    if (!p.dressedByPlayer && !p.playing) { const occ = occasionFor(g.place === 'kin' ? g.act : 'sit', null, clock.hour()); /* a visitor comes dressed for the house, not the beach */ if (occ !== p.occasion) { p.occasion = occ; p.dressKey = occ; dress(p, occ, clock.season(), { day: clock.day(), weather: G.state.weather }); } } // DUTIES: dressed for the table, not in yesterday's swimsuit
    p.mind = { r: { place: 'kin', act: g.act }, why: { kind: g.mind || 'family', place: g.where || 'home' }, key, hk: '', wx: G.state.weather, at: clock.time, until: clock.time + 30, s: 99 };
    go(p, g, key);
    return true;
  }
  G.on('decide', (p, force) => steer(p, force), { priority: 9, name: 'kin' });

  // ---- the dinner as a scene, when you're in the room ----
  const sayOk = (who, m) => who === 'inner' || (P(who) && P(who) !== m && P(who).scene === G.here());
  const resolveWho = (who, d) => (who === 'host' ? (d.host || []).map(P).find(p => p && !p.playing && p.scene === G.here())?.id || null : who);
  function effects(o, d, ctx) {
    const m = me(); if (!o) return;
    for (const [id0, n] of Object.entries(o.f || {})) { const id = resolveWho(id0, d); if (id && P(id)) G.social.bump(id, m.id, n); }
    for (const [id0, k] of Object.entries(o.mem || {})) { const id = resolveWho(id0, d); if (id && P(id)) G.memory?.note(id, k, { place: d.short || d.name }); }
    if (o.rep) G.arcs?.repAdd?.(o.rep, { who: (d.family || []).concat(d.host || []) });
    if (o.trust) for (const [id, n] of Object.entries(o.trust)) G.arcs?.addTrust?.(id, n);
    if (o.flag) G.state.flags[o.flag] = 1;
    if (o.mood) m.mood = clamp((m.mood ?? 60) + o.mood, 0, 100);
    G.own?.note?.('dinner_' + (o.k || 'step'), { place: d.short || d.name, who: (d.host || []).find(id => id !== m.id) || null, diary: o.diary || '' });
    ctx.chosen = o;
  }
  function seatMe(d) { const m = me(), sc = G.scene(d.scene), seats = seatsOf(d); if (!sc || !seats.obj) return false;
    const taken = s => Object.values(G.people).some(q => q !== m && q.scene === d.scene && q.goal?.x === s.x && q.goal?.y === s.y && q.goal?.place === 'kin');
    const s = seats.find(x => !taken(x) && !x.far) || seats.find(x => !taken(x)); if (!s) return false;
    const o = seats.obj, ax = o.x, ay = o.y, D2 = (o.f.d || 1) * TS;
    const px = s.face === 'up' || s.face === 'down' ? (s.x + .5) * TS : s.face === 'right' ? (s.x + .5) * TS + 2 : (s.x + .5) * TS - 2;
    const py = s.face === 'up' ? ay + 11 : s.face === 'down' ? ay - D2 + 11 : (s.y + .5) * TS + 5;
    m.x = clamp(px, ax - TS, ax + (o.f.w || 1) * TS + TS); m.y = py; m.face = s.face; m.pose = 'sit'; m.sitting = true; m.moving = false; m.path = null; return true; }
  function play(d) {
    const m = me(), mine = (d.host || []).includes(m.id) || (d.family || []).includes(m.id), A = mine ? d.as?.[m.id] : null;
    const here = dinersOf(d).filter(p => p.scene === G.here() && !p.playing && !p.follow);
    if (here.length < 2) return false;
    const vars = { name: m.short, host: P((d.host || []).find(id => id !== m.id))?.short || '' };
    const variants = A?.beats || d.beats || [], wk = week(), lines = variants.length ? variants[wk % variants.length] : [];
    const beats = [];
    if (!m.sitting && m.pose !== 'sit') beats.push({ choose: () => ({ title: d.name, text: fillV(mine ? d.sitMine || 'Your place is set. It always is.' : d.sitText || 'They\'re sitting down to dinner.', vars),
      options: [{ t: fillV(mine ? d.takeMine || 'Take your place' : d.take || 'Sit down with them', vars), f: () => { seatMe(d); } }, { t: d.stand || 'Stay where you are', f: () => {} }] }) });
    for (const b of lines) { const who = resolveWho(b[0], d); if (who && sayOk(who, m)) beats.push([who, b[1]]); }
    const step = A?.step || (!mine ? d.step : null);
    const ctx = {};
    if (step) beats.push({ choose: () => ({ title: fillV(step.title || d.name, vars), text: fillV(step.text || '', vars), options: step.options.map(o => ({ t: fillV(o.t, vars), f: live => { effects(o, d, ctx); const s = o.say && resolveWho(o.say[0], d); if (s && sayOk(s, m)) { live.v.beats.splice(live.i + 1, 0, [s, o.say[1]]); } if (o.inner) live.v.beats.splice(live.i + (s ? 2 : 1), 0, ['inner', o.inner]); } })) }), auto: () => {} });
    if (d.after) for (const b of [].concat(d.after)) { const who = resolveWho(b[0], d); if (who && sayOk(who, m)) beats.push([who, b[1]]); }
    if (beats.length < 2) return false;
    for (const p of here) if (D.people?.[p.id]) meet(p.id, { say: false });
    const cast = here.slice(0, 10);
    const v = { kind: 'family', who: cast.map(p => p.id), beats: beats.map(b => (Array.isArray(b) ? [b[0], fillV(b[1], vars)] : b)), noChoice: true,
      poses: cast.map(() => 'sit'), faces: cast.map(p => p.goal?.face || p.face),
      onEnd: ({ watched }) => { S().din[dinKey(d)] = 1; if (watched) { G.own?.note?.('dinner', { place: d.short || d.name, who: (d.host || []).find(id => id !== m.id) || null }); for (const id of d.host || []) if (id !== m.id && P(id)) G.memory?.note(id, 'sat_in', { place: d.short || d.name }); if (!ctx.chosen && d.inner) setTimeout(() => G.ui.inner(fillV(d.inner, vars)), 1500); } } };
    const seats = seatsOf(d), o = seats.obj; const at = o ? [o.f.x + Math.floor((o.f.w || 1) / 2), o.f.y + (o.f.d || 1)] : null;
    // the camera takes in the whole table, both rows of chairs and every head (narrower screens: further out)
    if (o) v.frame = () => { const W = (o.f.w || 1) * TS, D2 = (o.f.d || 1) * TS, vw = G.view?.VW || 360;
      return { x: o.x + W / 2, y: o.y - D2 / 2 - 8, zoom: clamp(Math.min(vw / (W + 2.5 * TS), 225 * .78 / (D2 + 70)), .8, 1.75) }; };
    // everyone to their own chair first (someone may have been drawn off to say hello), then the scene, seated where they are
    for (const p of cast) if (p.goal?.place !== 'kin') { p.approach = 0; p.goalKey = null; steer(p, true); }
    const seatOf = cast.map(p => dinnerSeat(d, p));
    const ok = G.drama.stage(v, { at: at || undefined, targets: cast.map((p, i) => seatOf[i] ? [seatOf[i].x, seatOf[i].y] : [Math.round(p.x / TS), Math.round(p.y / TS)]) });
    if (ok) { S().din[dinKey(d)] = 1; G.calm?.did?.('scene', 20000); cast.forEach((p, i) => { if (seatOf[i] && p.goal) { p.goal.far = !!seatOf[i].far; p.goal.face = seatOf[i].face; } }); }
    return ok;
  }
  function dinnerTick() {
    const m = me(); if (!m || G.ui.blocking() || G.drama.live?.()) return;
    for (const d of DIN) { if (!dinnerOn(d) || S().din[dinKey(d)]) continue;
      if (G.here() !== d.scene) continue;
      G.calm?.did?.('scene', 2500); // the family sitting down: no other scene or knock breaks in on it while you're in the room
      const f = forced('din:' + d.id), since = f ? clock.time - (S().force['din:' + d.id + ':at'] ?? clock.time) : (clock.hour() - d.at) * 60;
      if (since < (d.settle ?? 9)) continue; // a few minutes for them to come in and sit down
      const all = dinersOf(d), seated = all.filter(p => p.scene === G.here() && p.pose === 'sit').length;
      if (seated < Math.min(all.length, d.quorum ?? 3) && since < 25) continue; // most of the table, or it starts without the stragglers
      play(d); return; }
  }
  // your own family's dinner, missed (you play the son or daughter, and you weren't at the table)
  function missTick() {
    const m = me(); if (!m) return;
    for (const d of DIN) { if (!(d.host || []).includes(m.id) || !d.missed || !(d.days || []).includes(clock.weekday()) || offToday(d)) continue;
      const k = dinKey(d); if (clock.hour() < d.until || S().miss[k] || S().din[k]) continue; S().miss[k] = 1;
      if (G.state.born != null && clock.time - G.state.born < 600) continue; // a new game doesn't begin in disgrace
      const from = d.missed.from, p = P(from); if (!p) continue;
      for (const id of d.family || []) if (P(id)) G.social.bump(id, m.id, -(d.missed.f ?? 2));
      setTimeout(() => G.notes.deliver(m.id, { from, kind: 'note', mood: 'cool', text: `${fillV(pick([].concat(d.missed.text)), { name: m.short })}\n— ${p.short}` }), 400);
      G.own?.note?.('dinner_missed', { place: d.short || d.name }); }
  }
  // asked to sit in: a note the morning of, from a friend whose family it is
  function inviteTick() {
    const m = me(), h = clock.hour(); if (!m || firstDay()) return;
    for (const d of DIN) { if (!d.invite || offToday(d) || !(d.days || []).includes(clock.weekday()) || h < (d.invite.hour ?? 10) || h > d.at - 1) continue;
      const k = 'inv:' + dinKey(d) + ':' + m.id; if (S().sent[k] || (d.host || []).includes(m.id) || (d.family || []).includes(m.id)) continue;
      const from = (d.host || []).map(P).find(p => p && !p.playing && (rel(p.id, m.id).f >= (d.invite.f ?? 40) || rel(p.id, m.id).r >= (d.invite.r ?? 30))); S().sent[k] = from ? from.id : '-';
      if (!from || (S().sent['inv:' + day() + ':' + m.id] && !forced('din:' + d.id))) continue; S().sent['inv:' + day() + ':' + m.id] = 1;
      const txt = (d.invite.by?.[from.id]) || d.invite.text; G.notes.deliver(m.id, { from: from.id, kind: 'note', mood: 'warm', text: `${fillV(pick([].concat(txt)), { name: m.short })}\n— ${from.short}` }); }
  }
  const askedTo = d => { const v = S().sent['inv:' + dinKey(d) + ':' + me()?.id]; return v && v !== '-' ? v : null; };

  // ---- visits, as you see them: arriving, a word or two, a note if you were out ----
  function visitTick() {
    const m = me(); if (!m) return;
    for (const v of VIS) { const on = visitOn(v), k = `${v.id}:${day()}`;
      if (!on) { if (S().seen[k] && !S().seen[k + ':bye']) S().seen[k + ':bye'] = 1; continue; }
      const scId = v.scene || P(v.host)?.def.home?.scene; const vis = v.who.map(P).filter(Boolean);
      // you are the one they came to see, and you're out: a note on the hall table, once
      if (v.host === m.id && v.left && G.here() !== scId && !S().left[k] && clock.hour() >= (v.leftAt ?? (v.when[0]?.[1] ?? 12) + 1.5)) { S().left[k] = 1; const p = vis[0];
        if (p) G.notes.deliver(m.id, { from: p.id, kind: 'note', mood: 'warm', text: `${fillV(pick([].concat(v.left)), { name: m.short })}\n— ${p.short}` }); }
      if (G.here() !== scId) continue;
      const there = vis.filter(p => p.scene === scId && !p.playing); if (!there.length) continue;
      if (!S().seen[k]) { S().seen[k] = clock.time; G.calm?.did?.('knock', 15000); /* family in the house: no other knock on top of it */ G.own?.note?.('visit', { who: there[0].id, host: v.host }); if (v.arrive && (G.calm?.free?.('overheard') ?? true)) setTimeout(() => G.ui.inner(fillV(pick([].concat(v.arrive)), { name: m.short, host: P(v.host)?.short || '' })), 1800); continue; }
      const last = S().seen[k + ':l'] ?? S().seen[k]; if (clock.time - last < (v.talkEvery ?? 35) || G.drama.live?.() || G.ui.blocking() || asleepNow(v)) continue;
      const pool = (v.lines || []).filter(b => { const who = b[0] === 'host' ? v.host : b[0]; const p = P(who); return p && p !== m && p.scene === scId && Math.hypot(p.x - m.x, p.y - m.y) < 12 * TS; });
      if (!pool.length || !(G.calm?.free?.('overheard') ?? true)) continue;
      const i = (S().seen[k + ':i'] || 0) % pool.length; S().seen[k + ':i'] = i + 1; S().seen[k + ':l'] = clock.time; G.calm?.did?.('overheard', 6000);
      const b = pool[i], who = P(b[0] === 'host' ? v.host : b[0]); G.sayKeep(who, fillV(b[1], { name: m.short, host: P(v.host)?.short || '' }));
      if (b[2]) { const w2 = P(b[2][0] === 'host' ? v.host : b[2][0]); if (w2 && w2 !== m && w2.scene === scId) setTimeout(() => G.sayKeep(w2, fillV(b[2][1], { name: m.short })), 3400); } }
  }
  // meeting the family through someone you know: they introduce you
  // grew up together: the four girls, the Summer Set... know each other's parents already (no introduction, just their view of you)
  const CIRCLES = (world.relations?.groups || []).filter(g => !g.kin).map(g => g.members || []);
  const sameCircle = (a, b) => CIRCLES.some(c => c.includes(a) && c.includes(b));
  const knownAlready = (member, m) => rel(member, m.id).met || childrenOf(member).some(c => sameCircle(c, m.id));
  function introTick() {
    const m = me(); if (!m || G.ui.blocking() || G.drama.live?.()) return;
    const here = G.peopleHere().filter(p => p !== m && !p.extra && p.pose !== 'sleep');
    for (const k of here) { if (!D.people?.[k.id] || S().met[metKey(k.id, m)] || kinOf(k.id, m.id) || Math.hypot(k.x - m.x, k.y - m.y) > 9 * TS) continue;
      if (knownAlready(k.id, m)) { meet(k.id, { say: false }); continue; }
      const by = here.find(c => c.def.core && c !== k && kinOf(c.id, k.id) && rel(c.id, m.id).met && rel(c.id, m.id).f >= 0 && Math.hypot(c.x - m.x, c.y - m.y) < 10 * TS);
      if (!by) continue; if (!(G.calm?.free?.('glance') ?? true)) return; G.calm?.did?.('glance', 6000);
      const L = D.intro?.[by.id]?.[k.id] || D.intro?._ || ['{kin}, this is {name}.'];
      const sx = m.def?.look?.sex, P = sx === 'f' ? { they: 'she', them: 'her', their: 'her', Theyre: 'She\'s', Theyve: 'She\'s' } : sx === 'm' ? { they: 'he', them: 'him', their: 'his', Theyre: 'He\'s', Theyve: 'He\'s' } : { they: 'they', them: 'them', their: 'their', Theyre: 'They\'re', Theyve: 'They\'ve' }; // you, in the right words
      G.sayKeep(by, fillV(pick([].concat(L)), { kin: k.short, name: m.short, kinName: k.name, ...P }));
      meet(k.id, { delay: 2800 }); G.own?.note?.('met_family', { who: k.id, by: by.id }); return; }
  }
  // your own family doesn't ask after your family: a hello in their voice instead (the general greetings are for strangers)
  const ASKS = new RegExp(D.familyAsk || 'your (mother|father|family|parents|mum|mom|dad|people)', 'i');
  G.on('greet', (g, npc, o) => { try { const m = me(); if (!m || !npc || o?.phone || !kinOf(npc.id, m.id) || (npc.def.core && !ASKS.test(String(g || '')))) return g; // the cast's own hellos stand; a background parent's stranger-hello doesn't
    const L = D.home?.[npc.id]?.[m.id] || D.home?.[npc.id]?._ || D.home?._ || ['{name}. There you are.']; return fillV(pick([].concat(L)), { name: m.short }); } catch (e) { return g; } }, { priority: -20, name: 'kin:greet' });
  // the first word with someone's family, if nobody introduced you
  G.on('talk', npc => { try { if (npc && D.people?.[npc.id]) meet(npc.id, { say: false }); } catch (e) { console.warn('kin', e); } return false; }, { priority: 47, name: 'kin:meet' });

  // ---- their opinion of you, felt in their child's romance (a little, once a day) ----
  function approvalTick() {
    const m = me(); if (!m || clock.hour() < (PACE.approvalHour ?? 9)) return; const k = 'ap:' + day(); if (S().sent[k]) return; S().sent[k] = 1;
    for (const c of Object.values(G.people)) { if (!c.def.core || c === m || kinOf(c.id, m.id)) continue; const R = rel(c.id, m.id); if ((R.r || 0) < (PACE.romance ?? 15)) continue;
      for (const h of headsOf(c.id)) { if (!S().met[metKey(h, m)]) continue; const f = rel(h, m.id).f;
        if (f <= (PACE.cool ?? -20)) { R.r = clamp(R.r - (PACE.coolBy ?? 1.5), 0, 100); if (!S().ap[c.id] || day() - S().ap[c.id].day >= 3) S().ap[c.id] = { k: 'cool', h, day: day() }; }
        else if (f >= (PACE.warm ?? 30)) { R.r = clamp(R.r + (PACE.warmBy ?? 1), 0, 100); if (!S().ap[c.id] || day() - S().ap[c.id].day >= 4) S().ap[c.id] = { k: 'warm', h, day: day() }; } } }
  }
  G.on('talkMenu', c => { try { const npc = c.npc, m = me(); if (!npc || npc.playing || !m || G.state.callWith === npc.id) return; const a = S().ap[npc.id]; if (!a || a.said || day() - a.day > 3) return;
    const h = P(a.h); if (!h || (G.voice?.room && !G.voice.room(c))) return; a.said = 1; /* SPEECH: at a hello with room for it */ const own = D.approval?.[npc.id]?.[a.k], L = own || D.approval?.[a.k] || [];
    const t = pick([].concat(L)); if (t) c.lines = [...(c.lines || []), fillV(t, { kin: h.short, name: m.short, they: h.def.look?.sex === 'm' ? 'he' : 'she', them: h.def.look?.sex === 'm' ? 'him' : 'her' })]; } catch (e) { console.warn('kin', e); } }, { priority: 7, name: 'kin:approval' });

  // ---- letters and calls from home, to whoever you play ----
  function postTick() {
    const m = me(), L = D.letters?.[m?.id]; if (!m || !L?.length || ((firstDay() || G.ui.blocking()) && !forced('post:' + m.id))) return;
    const h = clock.hour(), s = (S().post[m.id] ||= { i: 0, day: day() - (PACE.letterGap ?? 2) + 1 }); // the first letter comes the day after you begin to play them
    if (day() - s.day < (PACE.letterGap ?? 2) && !forced('post:' + m.id)) return;
    const fits = x => (!x.days || x.days.includes(clock.weekday())) && (!x.season || x.season === clock.season()) && h >= (x.hour ?? 10) && h <= (x.until ?? 21);
    let i = s.i % L.length; if (!forced('post:' + m.id)) { let j = 0; while (j < L.length && !fits(L[(s.i + j) % L.length])) j++; if (j >= L.length) return; i = (s.i + j) % L.length; s.i += j; }
    const l = L[i];
    const who = l.from && !l.from.startsWith('away:') ? P(l.from) : null, away = l.from?.startsWith('away:') ? l.from.slice(5) : null;
    if (!who && !away) { s.i++; return; }
    if (l.call && who && G.atHome() && h < 22 && G.ui.ring && G.calm?.ok?.('call')) { s.i++; s.day = day(); delete S().force['post:' + m.id]; G.ui.ring(who, 'warm', fillV(l.call === true ? l.text : l.call, { name: m.short })); G.own?.note?.('call', { who: who.id }); return; }
    if (l.call && !l.text) return; // a call that waits until you're home
    s.i++; s.day = day(); delete S().force['post:' + m.id];
    const sig = who ? who.short : D.away?.[away]?.sign || D.away?.[away]?.short || '';
    const text = fillV(l.text, { name: m.short }) + (sig && !/\n— /.test(l.text) ? `\n— ${sig}` : '');
    if (l.money && !G.state.cheats?.money) m.money += l.money;
    G.notes.deliver(m.id, { from: who ? who.id : null, away: away || undefined, kind: 'note', mood: l.mood || 'warm', text: l.call && who ? `${who.short} telephoned. "${fillV(l.text, { name: m.short })}"` : text, phone: l.call ? true : undefined, kin: { c: m.id, i } }); // a call you weren't home for is a message
    G.own?.note?.('letter', { who: who?.id || null, away, money: l.money || 0 });
  }
  // the answer to a letter (its own choices, from data): a few lines back, money sent home, or not yet
  function replies(n) { const l = n?.kin && D.letters?.[n.kin.c]?.[n.kin.i]; if (!l || n.replied) return []; return (l.replies || (n.away ? D.reply : null) || []).map(o => ({ ...o })); }
  function reply(n, o) { const m = me(); if (!m || n.replied) return; const cost = o.money || 0;
    if (cost && !G.state.cheats?.money && m.money < cost) { G.ui.toast('Not enough', `You have ${G.money?.(m) ?? m.money}.`, { pri: 1 }); return false; }
    if (cost && !G.state.cheats?.money) m.money -= cost; n.replied = o.t;
    if (o.mood) m.mood = clamp((m.mood ?? 60) + o.mood, 0, 100);
    for (const [id, f] of Object.entries(o.f || {})) if (P(id)) G.social.bump(id, m.id, f);
    G.own?.note?.('wrote_home', { away: n.away || null, who: n.from || null, diary: o.diary || '', money: cost });
    G.ui.toast(o.toast || 'Letter sent', fillV(o.say || (cost ? `${G.price?.(cost) ?? cost} goes with it.` : 'It goes in the post in the morning.'), { name: m.short }), { pri: 0 }); return true; }
  // a marked edit in ui.js asks for these (only letters with choices of their own; the rest write back as ever)
  function replyButtons(n, btn, done) { for (const o of replies(n)) btn(o.t, () => { if (reply(n, o) !== false) done?.(); }); return !!n?.away; }

  // ---- the diary and the Now card: dinners you're asked to or expected at, visits today ----
  const hh = h => `${((Math.floor(h) + 11) % 12) + 1}${h % 1 ? ':' + String(Math.round(h % 1 * 60)).padStart(2, '0') : ''}${h % 24 < 12 ? 'am' : 'pm'}`;
  function todays() { const m = me(), wd = clock.weekday(), out = []; if (!m) return out;
    for (const d of DIN) { if (!(d.days || []).includes(wd) || offToday(d) || d.quiet) continue; const mine = (d.host || []).includes(m.id) || (d.family || []).includes(m.id), by = askedTo(d);
      if (mine || by) out.push({ h: d.at, until: d.until, mine, t: d.short ? cap(d.short) : d.name, s: mine ? fillV(d.expected || D.words?.expected || 'Your family expects you', {}) : fillV(D.words?.asked || '{who} asked you', { who: P(by)?.short || '' }), scene: d.scene, d }); }
    for (const v of VIS) for (const [d0, a] of v.when || []) if (d0 === wd && v.host === m.id) out.push({ h: a, t: fillV(v.title || '{who} is coming over', { who: v.who.map(P).filter(Boolean).map(p => p.short).join(' and ') }), s: v.sub || '', scene: v.scene || m.def.home?.scene });
    return out.sort((a, b) => a.h - b.h); }
  G.on('diary', pane => { try { const L = todays(); if (!L.length) return; const sec = document.createElement('div');
    sec.innerHTML = `<h3>${esc(D.words?.family || 'Family')}</h3><div class="list">${L.map((e, i) => `<div class="row"><span><b>${esc(e.t)}</b><br><small>${esc(e.s)}</small></span><span style="display:flex;gap:8px;align-items:center"><small>${esc(hh(e.h))}</small><button class="btn" type="button" data-kin="${i}">Go</button></span></div>`).join('')}</div>`;
    sec.querySelectorAll('[data-kin]').forEach(b => b.addEventListener('click', () => { const e = L[+b.dataset.kin]; G.ui.close?.(); document.querySelector('.layer .panel .x')?.click(); G.goTo(e.scene); }));
    const first = pane.querySelector('h3'); if (first) pane.insertBefore(sec, first); else pane.appendChild(sec); } catch (e) { console.warn('kin diary', e); } }, { name: 'kin' });
  G.on('now', x => { try { const h = clock.hour(); for (const e of todays()) { if (!e.d || G.here() === e.scene || h < e.h - 1.5 || h > e.h + .4) continue;
      x.add(e.mine ? 62 : 48, { k: 'kin' + e.d.id, t: fillV(D.words?.now || '{what} at {time}', { what: e.t, time: hh(e.h) }), s: e.s, a: 'Go', f: () => G.goTo(e.scene) }); } } catch (e) { console.warn('kin now', e); } }, { name: 'kin' });
  const cap = s => (s ? s[0].toUpperCase() + s.slice(1) : s);

  // memory lines for what's new (merged, never replacing the world's own)
  if (D.memory && world.lines) { world.lines.memory ||= {}; for (const [k, v] of Object.entries(D.memory)) world.lines.memory[k] ||= v; }
  if (D.mind && world.lines) { const N = ((world.lines.nature ||= {}).mind ||= {}); for (const [k, v] of Object.entries(D.mind)) N[k] ||= v; } // what their card says they're doing

  let acc = 0, acc2 = 0;
  G.on('tick', dt => { acc += dt; acc2 += dt; if (acc < .8) return; acc = 0;
    try { dinnerTick(); visitTick(); introTick(); } catch (e) { console.warn('kin', e); }
    if (acc2 < 3) return; acc2 = 0; try { missTick(); inviteTick(); approvalTick(); postTick(); prune(); } catch (e) { console.warn('kin', e); } }, { name: 'kin' });
  // keys carry their day; let go of anything a fortnight old
  let pruned = -1; function prune() { if (pruned === day()) return; pruned = day(); const s = S();
    for (const k of ['din', 'sent', 'seen', 'left', 'miss']) for (const key of Object.keys(s[k])) { const n = key.split(':').find(x => /^\d+$/.test(x)); if (n != null && +n < day() - 14) delete s[k][key]; }
    for (const key of Object.keys(s.force)) if (s.force[key] < clock.time - 1440) delete s.force[key]; }

  return {
    sender, replies, reply, replyButtons, impression, meet, kinOf, famOf, headsOf, childrenOf, todays, visitOn, dinnerOn,
    debug: {
      visit: (id, mins = 120) => { const v = VIS.find(x => x.id === id); if (!v) return null; S().force[id] = clock.time + mins; for (const p of v.who.concat(v.host).map(P)) if (p && !p.playing) G.life.decide(p, true); return v; },
      dinner: (id, mins = 90) => { const d = DIN.find(x => x.id === id); if (!d) return null; S().force['din:' + id] = clock.time + mins; S().force['din:' + id + ':at'] = clock.time; delete S().din[dinKey(d)]; for (const p of dinersOf(d)) if (!p.playing) G.life.decide(p, true); return dinersOf(d).map(p => p.id); },
      letter: id => { S().force['post:' + (id || me().id)] = clock.time + 30; const s = (S().post[id || me().id] ||= { i: 0, day: -9 }); s.day = -9; postTick(); return s.i; },
      approve: () => { delete S().sent['ap:' + day()]; approvalTick(); return { ...S().ap }; },
      seats: id => seatsOf(DIN.find(x => x.id === id)).map(s => [s.x, s.y, s.face]),
      diners: id => dinersOf(DIN.find(x => x.id === id)).map(p => p.id),
      state: () => S(), play: id => play(DIN.find(x => x.id === id)),
    },
  };
}
