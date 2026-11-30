// People: who they are (data), what they wear today, where their day takes them, and how they're
// drawn. Everyone runs on the same rules; the one you play is moved by you instead of their routine.
import { TS, hash, strHash, clamp, pick } from '../core/util.js';
import { findPath, routeScenes, tileOf, centre } from '../world/path.js';
import { outfitColours, SEAT_FB } from '../render/restyle.js';
import { outfitSpec, hatsOff } from '../render/dress.js';
import { drawPerson as drawVector, FIG_W } from '../render/people.js';
import { footShadow } from '../render/shade.js'; // LOOK
import { GROUND } from '../render/ground.js'; // SENSE: standing ground, not the water you can swim in

const STAFF_ROLES = new Set(['staff_hotel', 'housekeeper', 'waitress', 'night_manager', 'bartender', 'chef']);

// SPEECH: a background person's voice is their role's lines: a role's `greet` may be a list (said to anyone) or by who you are to
// them ({ first, neutral, warm, cool, ... }, as a character's); every other key (life, compliment, outfit, gossip, hungover...)
// is taken as it is, and their own `lines` come first in chat
function roleVoice(L, own) { const { greet, chat, ...rest } = L, g = Array.isArray(greet) ? { warm: greet, cool: greet, neutral: greet } : greet || {};
  return { ...rest, greet: g, chat: [...(own || []), ...(chat || [])] }; }
export function buildPeople(world) {
  const people = {}, kits = world.roles.kits || {}, roles = world.roles.roles || {};
  for (const c of world.characters) people[c.id] = person(c, true);
  for (const b of world.background) {
    const role0 = roles[b.role] || {}, sex = b.look?.sex === 'm' ? 'm' : 'f';
    const role = b.workAt && role0.routine ? { ...role0, routine: atWork(role0.routine, b.workAt) } : role0; // SENSE: their own shop, not the role's street
    const kit = (kits[b.style] || kits[role.kit] || kits.local || {})[sex] || [];
    const own = b.wardrobe || kit, beachKit = (kits.beach?.[sex] || []).filter(o => (o.for || []).some(f => f === 'swim' || f === 'beach') && o.season === 'summer'); // DRESS: whoever goes to the sand or the water has something to wear there (their kit made no swimwear): the beach kit's, never a work shirt on a towel
    const wardrobe = own.some(o => (o.for || []).some(f => f === 'swim' || f === 'beach')) ? own : [...own, ...beachKit];
    people[b.id] = person({ ...b, wardrobe: wardrobe.map(o => varyOutfit(o, b.id, world.roles.vary)), routine: b.routine || (STAFF_ROLES.has(b.role) ? vary(role.routine, b.id, {}, { dayOff: world.dayOff, offAlts: world.routineVariety }) : vary(role.routine, b.id, world.routineVariety, { evening: world.eveningOut })), voice: b.voice || roleVoice(role.lines || {}, b.lines) }, false);
  }
  // who each one is painted from
  const pool = world.cast.pool, src = world.cast.sources;
  for (const p of Object.values(people)) {
    if (world.cast.core[p.id]) p.src = world.cast.core[p.id];
    else {
      const old = (p.def.age || 30) >= (p.sex === 'm' ? 45 : 60), /* only two older women's paintings: under 60 she draws from the wider pool */ staff = STAFF_ROLES.has(p.def.role), sex = p.sex;
      const list = sex === 'm' ? (old ? pool.m_older : pool.m_young) : staff && pool.f_staff ? pool.f_staff : old ? pool.f_older : pool.f_young;
      // a painting whose hair is near theirs in lightness (portraits keep the painting's own depth of colour), then by hash
      const tone = world.cast.tones, h = p.def.look?.hair; let L = list;
      if (tone && /^#[0-9a-f]{6}$/i.test(h || '')) { const n = parseInt(h.slice(1), 16), want = .299 * (n >> 16) + .587 * (n >> 8 & 255) + .114 * (n & 255), off = x => Math.abs((tone[x] ?? 80) - want), best = Math.min(...list.map(off)); L = list.filter(x => off(x) <= best + 45); }
      p.src = L[strHash(p.id) % L.length];
    }
    p.keepHair = !!src[p.src]?.keepHair;
  }
  return people;
}

// SENSE: a background person's own workplace (`workAt`: a place id): the role's working hours are spent there (the florist
// in the florist's, the ice cream girl at the stand), not at the role's generic place (out on Main Street)
const atWork = (R, at) => Object.fromEntries(Object.entries(R).map(([d, L]) => [d, L.map(([h, pl, act]) => [h, act === 'work' ? at : pl, act])]));
function person(def, core) {
  const sex = def.look?.sex === 'm' ? 'm' : 'f';
  return { id: def.id, def, core, sex, name: def.name, short: def.short || def.name.split(' ')[0],
    scene: null, x: 0, y: 0, face: 'down', step: 0, moving: false, pose: 'stand', path: null, route: null, goal: null,
    outfit: null, makeup: { ...(def.makeup || (sex === 'm' ? { lips: 'bare', eyes: 'bare', blush: false } : { lips: 'nude', eyes: 'mascara', blush: true })) },
    wet: false, drunk: 0, peak: 0, hangover: 0, energy: 80, mood: 65, polish: 30, money: 0, z: 0 };
}

// ---- clothes ----
// WARDROBE: a kit's outfit made someone's own: each layer may choose, by the person, a colour from a palette (`vary`: a name in
// world.roles.vary.palettes, or a list), a print (`pats`, null for plain; its colour from `patVary`), a cut (`cuts`), a kind
// (`types`), a length (`lens`), something at the waist (`waists`), whether it's worn at all (`opt`: how likely), or the colour
// and print of another layer (`same`: its k: trousers to match a jacket). The same person always makes the same choices.
const VARY_KEYS = ['vary', 'pats', 'patVary', 'cuts', 'types', 'lens', 'waists', 'opt', 'same'];
export function varyOutfit(o, id, V = {}) {
  if (!o?.layers?.some(l => VARY_KEYS.some(k => l[k] != null))) return o;
  const P = V.palettes || {}, h = strHash(id + ':' + o.id), pick = (arr, k) => arr[Math.floor(hash(h % 9973, k, 31) * arr.length) % arr.length], layers = [];
  o.layers.forEach((l, i) => { const k = i * 7 + 3;
    if (l.opt != null && hash(h % 9973, k, 41) > l.opt) return;
    const n = {}; for (const [key, v] of Object.entries(l)) if (!VARY_KEYS.includes(key) && v != null) n[key] = v;
    const pal = Array.isArray(l.vary) ? l.vary : P[l.vary]; if (pal?.length) n.c = pick(pal, k + 1);
    if (l.cuts) n.cut = pick(l.cuts, k + 2); if (l.types) n.type = pick(l.types, k + 3); if (l.lens) n.len = pick(l.lens, k + 4);
    if (l.pats) { const pt = pick(l.pats, k + 5); if (pt) { n.pat = pt; if (!l.patC) { const pc = Array.isArray(l.patVary) ? l.patVary : P[l.patVary || 'print'] || ['#fbf6ec']; n.patC = pick(pc.filter(c => c !== n.c), k + 6) || '#fbf6ec'; } } }
    if (l.waists) { const w = pick(l.waists, k + 7); if (w) n.waist = w; }
    if (l.same) { const m = layers.find(x => x.k === l.same); if (m) { n.c = m.c; if (m.pat) { n.pat = m.pat; n.patC = m.patC; } else delete n.pat; } }
    layers.push(n); });
  return { ...o, layers };
}
export const wardrobeOf = p => p.def.wardrobe || [];
// WARDROBE: from a wardrobe of twenty, what fits: the occasion and the season first; then, among those, what is made for where
// they're going (an outfit's `at`: place ids, its `acts`: what they'll do there: tennis whites at the courts, the sailing kit at
// the marina, the barre things at the studio), the weather (something with a coat over it in rain, wind or snow; nothing heavy in
// a heatwave), and a different one most days (ctx.day, the game's day, turns the choice; each occasion turns on its own).
const COATS = new Set(['coat', 'trench', 'overcoat', 'polo_coat', 'peacoat', 'fur', 'shearling', 'puffer', 'quilted', 'barn_jacket', 'sailing_jacket', 'duster', 'cape', 'leather_jacket', 'denim_jacket']);
export function outfitFor(p, occasion, season, ctx = {}) {
  const w = wardrobeOf(p), winter = season === 'winter', cold = winter || season === 'autumn';
  const fits = o => (o.for || []).includes(occasion), seasonOk = o => o.season === 'all' || !o.season || (winter ? o.season === 'winter' : o.season !== 'winter' || (cold && occasion !== 'swim'));
  if (occasion === 'swim' && !w.some(fits)) occasion = 'beach'; else if (occasion === 'beach' && !w.some(fits)) occasion = 'swim';
  else if (occasion === 'formal' && !w.some(o => fits(o) && seasonOk(o))) occasion = 'night';
  const best = w.filter(o => fits(o) && seasonOk(o)), any_ = w.filter(fits), dayish = w.filter(o => (o.for || []).includes('day') && seasonOk(o));
  const wx = ctx.weather || '', wet = /rain|storm|snow|wind|fog/.test(wx), hot = wx === 'heat';
  const coat = o => (o.layers || []).some(l => l.k === 'outer' && COATS.has(l.type)), heavy = o => (o.layers || []).some(l => l.k === 'outer' && ['fur', 'shearling', 'puffer', 'overcoat'].includes(l.type));
  const score = o => (o.at ? (ctx.place && o.at.includes(ctx.place) ? 4 : -2) : 0) + (o.acts ? (ctx.act && o.acts.includes(ctx.act) ? 3 : -1.5) : 0) + (wet && coat(o) && occasion !== 'sleep' && occasion !== 'swim' ? 2 : 0) + (hot && heavy(o) ? -3 : 0) + ((o.for || [])[0] === occasion ? .4 : 0) + ((occasion === 'beach' || occasion === 'swim') && (o.layers || []).some(l => l.k === 'bottom' && /trousers|chinos|jeans|slacks|pants/.test(l.type || '')) ? -6 : 0) + poolish(o); // DRESS: nobody lies on a towel in long trousers when they own trunks
  const poolish = o => occasion === 'work' && (o.for || []).some(f => f === 'swim' || f === 'beach') && !(o.at && ctx.place && o.at.includes(ctx.place)) ? -3 : 0; // a pool attendant's kit isn't what you wear to serve at a diner
  const pickFrom = list => { if (!list.length) return null; let top = -1e9; for (const o of list) top = Math.max(top, score(o)); const L = list.filter(o => score(o) >= top - .45), day = ctx.day ?? Math.floor(Date.now() / 8.64e7); return L[(strHash(p.id + occasion) + day * 7 + (day >> 2)) % L.length]; };
  return pickFrom(best) || pickFrom(any_) || pickFrom(dayish) || w[0];
}
export function occasionFor(act, place, hour) {
  if (act === 'sleep') return 'sleep';
  if (act === 'swim' || act === 'lifeguard' || act === 'bath') return 'swim';
  if (place?.party || act === 'dance' || ((act === 'drink' || act === 'eat') && hour >= 19)) return 'night';
  if (act === 'work' && !place?.party && ['beach', 'le_bleu', 'dune_club_pool', 'grand_dune_pool', 'glass_house_pool'].includes(place?.id)) return 'work'; // staff dress for the shift, not the sand: the bartender at Le Bleu, the pool attendant
  if (['beach', 'le_bleu', 'dune_club_pool', 'grand_dune_pool', 'glass_house_pool', 'beach_swim'].includes(place?.id) || place?.beach) /* data: a place flagged `beach` (a hollow in the dunes) is dressed for like the sand */ return place.id === 'beach_swim' ? 'swim' : 'beach';
  if (act === 'train' || act === 'play' || act === 'sail' || act === 'run') return 'sport';
  if (act === 'work' || act === 'shoot' || act === 'study') return 'work';
  return hour >= 20 || hour < 4 ? 'night' : 'day';
}
export function dress(p, occasion, season, ctx) { const o = outfitFor(p, occasion, season, ctx); if (o) { p.outfit = o.id; p.wet = occasion === 'swim' ? p.wet : false; } return o; }
export const currentOutfit = p => wardrobeOf(p).find(o => o.id === p.outfit) || wardrobeOf(p)[0];

// ---- where the day takes them ----
// People who share a role kit shouldn't move as a flock: each one keeps the shape of the role's day
// but leaves a little earlier or later, and picks their own shop, court or lunch spot from the
// world's alternatives (world.routineVariety: { placeId: [alternatives] }).
// Each day of the week is its own: the picks and the timings change day to day (the same person isn't at the
// same shop every morning), an evening in becomes a night out now and then (world.eveningOut: [[place, act]]),
// and staff get a day off of their own (world.dayOff).
const WEEK = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
function vary(routine, id, alts = {}, extra = {}) {
  if (!routine) return routine; const out = {};
  const day = (base, d, opts0) => { const h = strHash(id + ':' + d);
    const r = base.map(([hr, place, act], i) => { const shift = i === 0 ? 0 : ((h >>> (i % 8)) % 5 - 2) * .25, opts = act === 'work' ? null : opts0[place];
      return [Math.max(0, hr + shift), opts ? opts[(h >>> (3 + i)) % opts.length] : place, act]; });
    if (extra.evening && h % 7 < 2) { const k = r.findIndex(([hr, pl, act]) => hr >= 18 && hr <= 21.5 && pl === 'home' && !['sleep', 'dress'].includes(act)); if (k >= 0) { const [pl, act] = extra.evening[(h >>> 5) % extra.evening.length]; r[k] = [r[k][0], pl, act]; } }
    return r; };
  for (const d of WEEK) { const base = routine[d] || (d === 'sat' || d === 'sun' ? routine.weekend : routine.weekday) || routine.weekday; if (base) out[d] = day(base, d, alts); }
  if (extra.dayOff) { const off = WEEK[strHash(id) % 6]; out[off] = day(extra.dayOff, off, extra.offAlts || {}); } // never the same day for everyone; staff rarely get Sunday
  return out;
}
export function routineNow(p, clock) {
  const R = p.def.routine || {}, day = clock.weekday(), list = R[day] || (clock.isWeekend() ? R.weekend : R.weekday) || R.weekday || [[0, 'home', 'sleep'], [9, 'main_street', 'stroll'], [18, 'home', 'sit'], [23, 'home', 'sleep']];
  const h = clock.hour(); let cur = list[0];
  for (const e of list) if (e[0] <= h) cur = e;
  // after midnight, yesterday's late entries still hold until the first entry of today
  if (list[0][0] > h) { const yd = R[WEEK[(clock.dayIndex() + 6) % 7]] || R.weekday || list; cur = yd[yd.length - 1]; }
  return { place: cur[1], act: cur[2] || 'sit' };
}

// per-frame budgets (a "frame" here is any 8 ms window): how many new paths may be searched (new sprite sheets: restyle.js pump)
const budget = (n) => { let t = 0, k = 0; return () => { const now = performance.now(); if (now - t > 8) { t = now; k = 0; } return k++ < n; }; };
const pathBudget = budget(4);
export function makeLife(G) {
  const { world, clock } = G, places = Object.fromEntries(world.places.map(p => [p.id, p])), occupied = {};
  const homeScene = p => p.def.home?.scene, bedId = p => p.def.home?.bed;
  function partyPlace() { const sp = (world.events.special || []).find(s => s.dayOfSeason === clock.dayOfSeason() && (!s.season || s.season === clock.season()) && clock.hour() >= (s.from || 19)); return sp ? sp.place : world.events.parties[clock.weekday()] || 'saint'; }
  function spotFor(p, placeId, act) {
    let pid = placeId;
    if (pid === 'party') pid = partyPlace();
    if (typeof pid === 'string' && pid.startsWith('visit:')) { // round at someone else's: their sitting room, near the door they came in by
      const host = G.people[pid.slice(6)], scId = host?.def.home?.scene, sc = G.scene(scId); if (!sc) return null;
      const ex = Object.values(sc.exits || {})[0]?.[0], hb = sc.spots[host.def.home.bed], room = (hb && sc.roomOf(hb[0], hb[1])?.rect) || null;
      const base = ex ? [ex[0], ex[1] - 2] : room ? [room[0] + 2, room[1] + 2] : [3, 3], [x, y] = freeNear(sc, base);
      return { scene: scId, x, y, pose: 'stand', place: 'visit' };
    }
    if (pid === 'home' || pid === 'spare' || !places[pid]) {
      const scId = homeScene(p), sc = G.scene(scId); if (!sc) return null;
      const bed = sc.spots[bedId(p)];
      if ((act === 'sleep' || act === 'nap') && bed) { const sh = p.def.home?.shared ? 1 : 0, at = inBed(sc, scId, bedId(p), p); if (at) return { scene: scId, x: at[0], y: at[1], pose: 'sleep', place: 'home', bed: bedId(p) };
        return { scene: scId, x: bed[0] + sh, y: bed[1] - 1, pose: 'sleep', place: 'home', bed: bedId(p) }; } // a nap is in their own bed too; moved in with someone: their side of it
      const room = bed ? sc.roomOf(bed[0], bed[1]) : null, r = room?.rect;
      if (r) { const k = strHash(p.id + act), x = r[0] + 1 + (k % Math.max(1, r[2] - 2)), y = r[1] + 2 + ((k >> 4) % Math.max(1, r[3] - 3)); if (!sc.solid[y]?.[x]) return { scene: scId, x, y, pose: act === 'dress' ? 'stand' : 'stand', place: 'home' }; }
      if (bed) return { scene: scId, x: bed[0], y: bed[1], pose: 'stand', place: 'home' };
      const ex = Object.values(sc.exits || {})[0]?.[0]; return ex ? { scene: scId, x: ex[0], y: ex[1] - 2, pose: 'stand', place: 'home' } : null;
    }
    const pl = places[pid], sc = G.scene(pl.scene); if (!sc) return null;
    const occ = (occupied[pid] ||= {}), n = pl.spots.length, start = strHash(p.id) % n;
    // SENSE: a place's 'work' spots (behind the counter, at the ticket stand) are for whoever works there, first; everyone else takes the rest
    // STATION: a spot `[x, y, pose, face, [acts]]` is for those acts (the barre for a class, a stool for a drink) and last for everyone else
    const isWork = s => (Array.isArray(s) ? s[2] : sc.spots[s]?.[2]) === 'work', forActs = s => (Array.isArray(s) && Array.isArray(s[4]) ? s[4] : null), order = [...Array(n).keys()].map(i => (start + i) % n);
    const rankOf = s => isWork(s) ? (act === 'work' ? -2 : 2) : forActs(s) ? (forActs(s).includes(act) ? -2 : 2) : 0;
    if (pl.spots.some(s => isWork(s) || forActs(s))) order.sort((a, b) => rankOf(pl.spots[a]) - rankOf(pl.spots[b]));
    const hasWork = pl.spots.some(isWork), taken = (x, y) => Object.values(G.people || {}).some(o => o !== p && !o.playing && o.goal?.scene === pl.scene && Math.abs(o.goal.x - x) < .6 && Math.abs(o.goal.y - y) < .6);
    for (let i = 0; i < n; i++) {
      const idx = order[i]; if (occ[idx] && occ[idx] !== p.id && G.people[occ[idx]]?.goal?.place === pid) continue; // a seat is only taken while its sitter is still here
      if (act === 'work' && hasWork && !isWork(pl.spots[idx])) break; // STAFF: a second one on shift doesn't take a customer's seat (below: beside the first, behind the counter)
      let s = pl.spots[idx]; if (typeof s === 'string') { const sp = sc.spots[s]; if (!sp) continue; s = [sp[0], sp[1], poseOfUse(sp[2]), sp[3]]; } else s = freeNear(sc, s);
      if (Object.values(G.people || {}).some(o => o !== p && !o.playing && o.goal?.scene === pl.scene && Math.abs(o.goal.x - s[0]) < .6 && Math.abs(o.goal.y - s[1]) < .6)) continue; // SENSE: a night, a plan or a scene already put someone on that very seat
      for (const k in occ) if (occ[k] === p.id) delete occ[k];
      occ[idx] = p.id;
      return { scene: pl.scene, x: s[0], y: s[1], pose: s[2] || 'stand', face: s[3], place: pid, swim: pl.swim };
    }
    // STAFF: every work spot taken: stand beside one, along the same side of the counter (its row first), never out on the floor
    if (act === 'work' && hasWork) for (const s0 of pl.spots.filter(isWork)) { const w = typeof s0 === 'string' ? sc.spots[s0] : s0; if (!w) continue; const room = sc.roomOf?.(w[0], w[1]);
      for (const [dx, dy] of [[1, 0], [-1, 0], [2, 0], [-2, 0], [3, 0], [-3, 0], [1, -1], [-1, -1], [0, -1]]) { const x = w[0] + dx, y = w[1] + dy;
        if (sc.solid[y]?.[x] !== false || taken(x, y) || (room && sc.roomOf?.(x, y) !== room)) continue;
        for (const k in occ) if (occ[k] === p.id) delete occ[k]; return { scene: pl.scene, x, y, pose: 'work', face: w[3], place: pid }; } }
    // every spot taken: find some floor of their own in the same room (a crowd fills a room, it doesn't stack)
    const s = pl.spots[start]; const sp = typeof s === 'string' ? sc.spots[s] : s; if (!sp) return null;
    const room = sc.roomOf?.(sp[0], sp[1])?.rect || [sp[0] - 5, sp[1] - 3, 11, 7], k = strHash(p.id);
    const dry = (x, y) => pl.swim || !sc.outdoor || !GROUND[sc.ground[y]?.[x]]?.water; // SENSE: a crowd at the marina stands on the docks, not in the harbour beside them
    for (let t = 0; t < 40; t++) { const x = room[0] + 1 + ((k >>> (t % 16)) + t * 7) % Math.max(1, room[2] - 2), y = room[1] + 2 + ((k >>> ((t + 5) % 16)) + t * 3) % Math.max(1, room[3] - 3);
      if (sc.solid[y]?.[x] === false && dry(x, y) && !Object.values(G.people || {}).some(o => o !== p && o.goal?.scene === pl.scene && o.goal.x === x && o.goal.y === y)) return { scene: pl.scene, x, y, pose: pl.party || pid === partyPlace() ? 'dance' : 'stand', place: pid }; }
    return { scene: pl.scene, x: sp[0], y: sp[1] + 1, pose: 'stand', place: pid };
  }
  // SENSE: where a sleeper's head goes: on the bed itself (its foot row), not on the tile you'd walk up to it from (a cot
  // against the wall had them asleep on the floor beside it); two in one bed (a couple's double, or someone moved in) one each side
  function inBed(sc, scId, id, p) { const o = sc.objects?.find(o => o.f && (o.f.id === id || (o.f.alias || []).includes(id))); if (!o) return null;
    const f = o.f, w = f.w || 1, d = f.d || 1, names = [f.id, ...(f.alias || [])].filter(Boolean);
    const two = names.length > 1 || Object.values(G.people || {}).some(q => q !== p && q.def.home?.scene === scId && names.includes(q.def.home?.bed));
    if (!two || w < 2) return [f.x + Math.floor(w / 2), f.y + d - 1];
    const side = (Math.max(0, names.indexOf(id)) + (p.def.home?.shared ? 1 : 0)) % 2; return [f.x + Math.floor((w - 1) / 2) + side, f.y + d - 1]; }
  // a spot written as a coordinate should never land someone inside a lifeguard chair or a hedge
  function freeNear(sc, s) {
    const [x, y] = s, wetOk = s[2] === 'swim' || !sc.outdoor, ok = (x, y) => sc.solid[y] && sc.solid[y][x] === false && (wetOk || !GROUND[sc.ground[y]?.[x]]?.water); // SENSE: and not in the water, unless they're swimming
    if (ok(x, y)) return s;
    for (let r = 1; r < 5; r++) for (const [dx, dy] of [[0, r], [-r, 0], [r, 0], [0, -r], [r, r], [-r, r], [r, -r], [-r, -r]]) if (ok(x + dx, y + dy)) return [x + dx, y + dy, s[2]];
    return s;
  }
  const poseOfUse = u => ({ sit: 'sit', eat: 'sit', write: 'sit', lie: 'lie', bed: 'lie', read: 'sit', play: 'stand', train: 'stand', music: 'stand' }[u] || 'stand');

  // set where each person should be right now (plans beat routines; the one you play is free)
  function decide(p, force) {
    if (p.playing || p.hold || (p.approach && p.approach > performance.now())) return; // held: in a scene; or coming over to you
    if (p.follow) { // came along with someone: stay a step behind them, through every door
      const L = G.people[p.follow];
      if (L && L.scene) { const sc = G.scene(L.scene), lx = tileOf(L.x), ly = tileOf(L.y - 4), k = Object.values(G.people).filter(q => q.follow === p.follow).indexOf(p), off = [[1, 1], [-1, 1], [0, 2]][k % 3];
        const [x, y] = sc ? freeNear(sc, [lx + off[0], ly + off[1]]) : [lx, ly];
        p.goalKey = 'follow'; p.goal = { scene: L.scene, x, y, pose: 'stand', place: L.goal?.place || 'with', act: 'follow' };
        if (p.scene !== L.scene) { p.scene = L.scene; p.x = L.x + off[0] * 10; p.y = L.y + 4; p.route = null; p.path = null; p.transitUntil = 0; p.moving = false; }
        return; }
      p.follow = null;
    }
    const plan = G.planFor?.(p.id);
    // a plan made with someone beats everything; otherwise what they need and want, or the habit of the hour (sim/needs.js)
    const r = plan ? { place: plan.place, act: plan.act || 'sit' } : (G.wants?.choose(p) || (G.routineNow ? G.routineNow(p) : routineNow(p, clock)));
    const key = r.place + ':' + r.act + (r.place === 'party' ? partyPlace() : '');
    if (!force && p.goalKey === key && p.goal) return;
    p.goalKey = key;
    let g = spotFor(p, r.place, r.act); if (!g) return;
    g = G.wants?.useWorld(p, g, r) || g; // where they are, they use what's there: the piano, the stove, an armchair, the pool
    p.goal = { ...g, act: g.act || r.act };
    const occ = occasionFor(r.act, places[g.place], clock.hour()), dk = occ === 'sport' ? occ + ':' + g.place : occ; if (occ !== p.occasion || dk !== p.dressKey) { p.occasion = occ; p.dressKey = dk; const ctx = { place: g.place, act: r.act, day: clock.day(), weather: G.state?.weather };
      p._dressLater = null; if (!p.dressedByPlayer) { const bld = id => { const S = G.scene(id); return S?.home?.building || id; }, atHome = p.scene && p.def.home?.scene && bld(p.scene) === bld(p.def.home.scene);
        if ((occ === 'sleep' || r.act === 'bath') && p.scene && p.scene !== g.scene) p._dressLater = [occ, ctx, 'scene'];
        else if ((occ === 'swim' || occ === 'beach') && !atHome) p._dressLater = [occ, ctx, 'spot'];
        else dress(p, occ, clock.season(), ctx); } } // SENSE: night things (or a bath) once they're home, swimwear once they're on the sand: not across town
    if (g.pose === 'swim') p.wet = true;
    // somewhere else entirely: leave on foot if you can be seen, otherwise be on the way
    if (p.scene !== g.scene) {
      if (p.scene && p.scene === G.here()) { const route = routeScenes(G.edges, p.scene, g.scene); if (route && route.length) { p.route = route; p.path = null; p.pose = 'stand'; return; } }
      p.scene = null; p.transitUntil = clock.time + travelMinutes(p, g);
    } else { p.path = null; }
  }
  function travelMinutes(p, g) { return 6 + (strHash(p.id + g.place) % 18); }

  // arrive (off screen) or walk (on screen)
  function update(p, dt) {
    if (p.playing || p.hold) return;
    if (p._dressLater && p.scene && p.goal && p.scene === p.goal.scene && (p._dressLater[2] !== 'spot' || (!p.moving && Math.abs(p.x - centre(p.goal.x)) < 12 && Math.abs(p.y - centre(p.goal.y) - 4) < 12))) { if (!p.dressedByPlayer && p.occasion === p._dressLater[0]) dress(p, p._dressLater[0], clock.season(), p._dressLater[1]); p._dressLater = null; } // SENSE: home now (into night things), or there now (into the swimsuit)
    const here = G.here();
    if (!p.scene) {
      if (clock.time < (p.transitUntil || 0) || !p.goal) return;
      p.scene = p.goal.scene;
      if (p.scene === here && G.seenArrive) { const e = G.entranceTo(p.scene, p.goal); if (e) { p.x = centre(e[0]); p.y = centre(e[1]) + 4; p.path = null; p.pose = 'stand'; return; } } // SENSE: in at the door on their feet (not still lying as they were when they left)
      p.x = centre(p.goal.x); p.y = centre(p.goal.y) + 4; p.pose = p.goal.pose; p.face = p.goal.face || 'down'; return;
    }
    if (p.scene !== here) { if (p.goal && p.scene === p.goal.scene) { p.x = centre(p.goal.x); p.y = centre(p.goal.y) + 4; p.pose = p.goal.pose; } else if (p.goal) { p.route = null; p.path = null; p.moving = false; p.scene = null; p.transitUntil = clock.time + travelMinutes(p, p.goal); } return; } // left mid-walk when you went elsewhere: finish the trip off screen
    // on screen: follow the route through doors, then the path to the spot
    const sc = G.scene(p.scene);
    let tx, ty;
    if (p.route && p.route.length) { const e = p.route[0]; tx = e.tile[0]; ty = e.tile[1]; }
    else if (p.goal && p.goal.scene === p.scene) { tx = Math.floor(p.goal.x + .5); ty = Math.floor(p.goal.y + .5); } /* a spot between two tiles (x.5) is walked to by the tile its centre falls in, then stood on exactly */
    else return;
    const ptx = tileOf(p.x), pty = tileOf(p.y - 4);
    if (ptx === tx && pty === ty) {
      p.path = null; p.moving = false; if (!(p.route && p.route.length) && p.goal && (p.goal.x % 1 || p.goal.y % 1)) { p.x = centre(p.goal.x); p.y = centre(p.goal.y) + 4; }
      if (p.route && p.route.length) { const e = p.route.shift(); p.scene = null; p.transitUntil = clock.time + 4; return; }
      p.pose = p.goal.pose; if (p.pose === 'sit' || p.pose === 'lie' || p.pose === 'sleep' || p.goal.use) p.face = p.goal.face || 'down'; return;
    }
    if (!p.path || !p.path.length || p.pathFor !== tx + ',' + ty) { if (!pathBudget()) return; /* a few searches a frame; the rest wait a frame */ p.path = findPath(sc, ptx, pty, tx, ty, { toSolid: true }) || []; p.pathFor = tx + ',' + ty; p.path.shift(); if (!p.path.length) { p.x = centre(tx); p.y = centre(ty) + 4; return; } }
    const [nx, ny] = p.path[0], gx = centre(nx), gy = centre(ny) + 4, dx = gx - p.x, dy = gy - p.y, d = Math.hypot(dx, dy), sp = 42 * dt * (p._pace || 1); /* LIVES: a mood in the walk (sim/moods.js) */
    p.pose = 'stand'; p.moving = true; p.step += dt * 6.5 * (p._pace || 1);
    if (Math.abs(dx) > Math.abs(dy)) p.face = dx > 0 ? 'right' : 'left'; else p.face = dy > 0 ? 'down' : 'up';
    if (d <= sp) { p.x = gx; p.y = gy; p.path.shift(); } else { p.x += dx / d * sp; p.y += dy / d * sp; }
  }
  // HOOKS: 'decide' handlers may take someone's next move first (a party you host, a hurricane, the fair); 'decided' after it's chosen
  return { decide: (p, force) => { if (G.hooks?.claim('decide', p, force)) return; decide(p, force); G.hooks?.emit('decided', p, force); }, update, spotFor, partyPlace, places };
}

// ---- drawing a person: the restyled painted figure, or the vector one while it loads ----
export function makeDrawer(G) {
  const frameMaps = new Map();
  const frames = src => { let m = frameMaps.get(src.name); const n = src.meta.walk.frames.length; if (!m || m._n !== n) { m = {}; for (const f of src.meta.walk.frames) m[f.key] = f; Object.defineProperty(m, '_n', { value: n }); frameMaps.set(src.name, m); } return m; }; // DEEP: rebuilt when restyle.js lays out the sheet's own cells (seat:*, gait:*...), which it adds to the frames after a first draw may have cached them: a seated-from-the-front figure was drawn as the stand-in (legs and all) for ever
  return function draw(ctx, p, time) {
    const o = currentOutfit(p), src = G.srcs.get(p.src), ready = src && src.ready;
    if (!ready) { if (src === undefined) G.loadSource(p.src); drawVector(ctx, { look: p.def.look, layers: o?.layers || [], hairStyle: p.def.look?.hairStyle, makeup: p.makeup, wet: p.wet }, p.x, p.y, p.face, p.step, p.moving, p.pose === 'sleep' ? 'lie' : p.pose, { time }); return; }
    const col = outfitColours(p.def.look, hatsOff(o?.layers || [], p.scene && !G.scene(p.scene)?.outdoor), p.wet, p.keepHair); // a sun hat comes off indoors
    // SMOOTH: a new outfit's sheet is baked a few cells a frame (restyle.js pump), the nearest first; on the first frame somewhere
    // new (behind the fade) everyone in view is baked at once. Until it's ready they aren't drawn; the walk follows the standing.
    const me = G.me(), sdir = p.face === 'up' ? 'back' : p.face === 'down' ? 'front' : 'side';
    const sheet = G.restyle.sheet(src.data, col, { pri: me ? Math.hypot(p.x - me.x, p.y - me.y) : 0, dir: p.moving ? sdir : null, now: G._bakeNow || !G._inFrame }), F = frames(src.data);
    if (!sheet) return;
    const night = o && ((o.for || []).includes('night') || (o.for || []).includes('formal')) && o.layers.some(l => l.k === 'dress');
    const pre = night && F['stand+eve:front:0'] ? 'stand+eve' : 'stand';
    let lx = 0; // swimming lengths: up and down the pool, turning at each end
    if (p.pose === 'swim' && p.goal?.act === 'laps' && p.goal.lap && !p.moving) { const [a, b] = p.goal.lap, ph = time / 1000 * .16 + (strHash(p.id) % 97) / 15; lx = (a + b) / 2 + (b - a) / 2 * Math.sin(ph); p.face = Math.cos(ph) > 0 ? 'right' : 'left'; }
    const dir = p.face === 'up' ? 'back' : p.face === 'down' ? 'front' : 'side', flip = p.face === 'left';
    const stepI = p.moving ? [0, 1, 0, -1][Math.floor(p.step) % 4] : 0;
    let f = F[`${pre}:${dir}:${stepI}`] || F[`stand:${dir}:${stepI}`] || F['stand:front:0'];
    const GN = src.data.meta.walk._gait || 8; let walking = false;
    if (p.moving) { const gk = F[`gait:${dir}:${Math.floor(((p.step % 4) + 4) % 4 / 4 * GN) % GN}`]; if (gk && sheet.width >= gk.x + gk.w && (!sheet._gait || sheet._gait[dir])) { f = gk; walking = true; } } // the smooth walk: poses round a stride (they rise and fall on their own)
    const base = F['stand:front:0'], H = (p.sex === 'm' ? 40 : 37.5) * ({ petite: .93, slight: .96, tall: 1.02, broad: 1.01 }[p.def.look?.build] || 1), k = H / base.oy;
    const pose = p.pose;
    ctx.save();
    if (pose === 'sleep') { // in bed: just a head on the pillow, the covers drawn over
      const fr = F['stand:front:0'], headH = fr.oy * .17; ctx.translate(p.x, p.y - 26);
      ctx.drawImage(sheet, fr.x, 0, fr.w, headH, -fr.ox * k, -headH * k, fr.w * k, headH * k); ctx.restore(); return; }
    if (pose === 'sit' && F[`sit:${dir === 'back' ? 'back' : dir}:0`]) f = F[`sit:${dir}:0`];
    if (pose === 'lie') { // on a towel, a lounger or a daybed, face up, head toward the top: seen from above, a little foreshortened
      const fr = F['stand:front:0'], ky = k * .74; ctx.translate(p.x, p.y + 4);
      ctx.fillStyle = 'rgba(40,24,40,.14)'; ctx.beginPath(); ctx.ellipse(1, -fr.oy * ky * .5, 6, fr.oy * ky * .5, 0, 0, 7); ctx.fill();
      ctx.drawImage(sheet, fr.x, 0, fr.w, fr.h, -fr.ox * k * .96, -fr.oy * ky, fr.w * k * .96, fr.h * ky);
      if (G.sun && G.sun.a > .2 && !p.wet) { const ey = -fr.oy * ky * .905; ctx.fillStyle = 'rgba(20,16,20,.88)'; ctx.beginPath(); ctx.ellipse(-1.15, ey, 1.05, .62, 0, 0, 7); ctx.ellipse(1.15, ey, 1.05, .62, 0, 0, 7); ctx.fill(); ctx.fillRect(-.3, ey - .2, .6, .35); } // sunglasses for sunbathing
      ctx.restore(); return; }
    const t = time / 1000, seed = p._seed ??= (strHash(p.id || 'x') % 997) / 997 * 6.283, act = p.playing ? ({ book: 'read', sketch: 'sketch', drink: 'drink', flowers: 'flowers', dish: 'dish', gift: 'gift', bags: 'shop', tea: 'tea' })[p.held?.k] : (LOOK_ACT[p.goal?.look] || p.goal?.act), idle = !p.moving && (!pose || pose === 'stand');
    // something in the hand: a pose with that hand up (a glass, a cup, a book, flowers, the phone), standing or seated
    const pr0 = p.pair && p.pair.until > time ? p.pair : null, holding = !p.moving && dir !== 'back' && (pose === 'stand' || !pose || pose === 'sit') && (HOLD.has(pr0?.kind === 'toast' ? 'toast' : act) || onPhone(p, act, t, seed));
    if (holding && pose !== 'sit') { const hf = F[`hold:${dir}`]; if (hf && sheet.width >= hf.x + hf.w) f = hf; }
    const ml = p.playing ? null : p._ml; // LIVES: how they feel shows (sim/moods.js): arms folded, a hand to the head, the head up or down, sunglasses
    if (ml && !holding && !p.moving && (pose === 'stand' || !pose) && dir !== 'back' && (ml.fold || (ml.hand && dir === 'front'))) { const mf = F[(ml.fold ? 'fold:' : 'hold:') + dir]; if (mf && sheet.width >= mf.x + mf.w) f = mf; }
    let rot = 0, bob = 0;
    if (pose === 'dance') { const beat = t * 2 * Math.PI * 2 + seed; bob = -Math.abs(Math.sin(beat / 2)) * 2.2; rot = Math.sin(beat / 4) * .07; f = F[`${pre}:${['front', 'side', 'front', 'side'][Math.floor(time / 600 + p.x) % 4]}:${[0, 1, 0, -1][Math.floor(time / 160) % 4]}`] || f; }
    else if ((pose === 'use' && act === 'barre') || (p.goal?.look === 'barre' && !p.moving && pose !== 'sit')) bob = -Math.abs(Math.sin(t * 1.1 + seed)) * 1.6; // pliés at the barre
    else if (p.goal?.look === 'decks' && !p.moving) { const beat = t * 2 * Math.PI * 2.1 + seed; bob = -Math.abs(Math.sin(beat / 2)) * 1.1; rot = Math.sin(beat / 4) * .035; } // DUTIES: nodding to the beat in the booth
    else if (p.goal?.look === 'flash' && !p.moving) rot = Math.sin(Math.floor(t / 2.6 + seed) * 2.3) * .05; // DUTIES: a new pose for every frame of film
    else if (pose === 'use' && act === 'music') rot = Math.sin(t * 1.9 + seed) * .04; // swaying to the record
    else if (idle) { rot = Math.sin(t * (.5 + (seed % 1) * .4) + seed) * .018; if (p.chatting) { bob = -Math.max(0, Math.sin(t * 3.1 + seed)) * .5; rot += Math.sin(t * .9 + seed) * .02; } } // weight shifting; a nod and a lean when talking
    const perched = pose === 'sit' && dir === 'back' && (act === 'piano' || act === 'write' || ((act === 'work' || act === 'study') && p.goal?.use !== 'sofa')); // on a piano bench or a desk chair, seen from behind
    const fit = pose === 'sit' && !perched ? seatFit(G, p, H) : null; // LIVES: worked out first (the shadow and a table's cut follow it)
    if (fit?.behind != null) { ctx.beginPath(); ctx.rect(p.x - 40, fit.behind - 90, 80, 90); ctx.clip(); } // behind a dining table: the cloth hides the lap
    if (pose !== 'swim' && !perched) { // a soft contact shadow, and outdoors the sun's: longer in the morning and the golden hour
      if (G.sun && G.sun.a > .02 && pose !== 'sit') { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(G.sun.ang); const L = G.sun.len * (H / 38), gr = ctx.createLinearGradient(0, 0, L, 0); gr.addColorStop(0, `rgba(40,26,50,${.3 * G.sun.a})`); gr.addColorStop(1, 'rgba(40,26,50,0)'); ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(L * .45, 0, L * .55, 3.2, 0, 0, 7); ctx.fill(); ctx.restore(); }
      if (!footShadow(ctx, p.x + .5 + (fit?.dx || 0), p.y + (fit && !fit.ground ? fit.dy + 2 : 0) - .2, H / 38)) { ctx.fillStyle = 'rgba(40,24,40,.22)'; ctx.beginPath(); ctx.ellipse(p.x + 1 + (fit?.dx || 0), p.y + (fit && !fit.ground ? fit.dy + 2 : 0), 6.5, 2.2, 0, 0, 7); ctx.fill(); } } // LOOK: grounded (render/shade.js)
    // two people in a moment together: they close the gap and lean in (a hug, a kiss, a slow dance, a toast), or one recoils (a slap)
    const pr = p.pair && p.pair.until > time ? p.pair : null; let px = 0;
    if (pr) { const q = pr.with, d = Math.sign(q.x - p.x) || 1, k = { hug: 4.2, kiss: 5, dance: 3.2, toast: 1.6, slap: pr.lead ? 2.4 : -1.2 }[pr.kind] || 0, ph = Math.min(1, (time - pr.from) / 500);
      px = d * k * ph; rot += d * ({ hug: .05, kiss: .085, dance: .03 + Math.sin(t * 1.4 + seed) * .04, toast: .02, slap: pr.lead ? .06 : -.12 * Math.max(0, 1 - (time - pr.from) / 900) }[pr.kind] || 0) * ph;
      if (pr.kind === 'dance') bob -= Math.abs(Math.sin(t * 1.3 + seed)) * .5; }
    else if (p.moving && pose !== 'swim' && !walking) bob -= Math.abs(Math.sin((p.step || 0) * Math.PI)) * .7; // a light step
    if (ml?.bounce && p.moving && pose !== 'swim') bob -= Math.abs(Math.sin((p.step || 0) * Math.PI)) * .55; // LIVES: happy, in love: a lighter step (sim/moods.js)
    const bath = pose === 'swim' && act === 'bath' && !p.moving, bx = bath ? p.goal.ox || 0 : lx, byy = bath ? -13 : 0; // in the tub: just behind the tile in front of it
    // SEATED: the seat cell (legs and all) and how much lower than standing its head is; facing you from a chair, sofa or bench
    // behind the spot (the spot is in front of it), the hips go back onto its seat
    const seatC = fit ? (fit.ground && F[`ground:${dir}`]) || (holding && F[`seathold:${dir}`]) || F[`seat:${dir}`] : null, seatOk = seatC && sheet.width >= seatC.x + seatC.w, seatDrop = seatOk ? H - seatC.oy * k : 0;
    const sdy = seatOk ? fit.dy : 0, sdx = seatOk ? fit.dx || 0 : 0;
    ctx.translate(p.x + px + bx + sdx, p.y + bob + byy + sdy); if (rot) ctx.rotate(rot);
    if (flip) ctx.scale(-1, 1);
    if (pose === 'swim') return feelSwim(ctx, G, p, { F, sheet, f, k, H, time, lx, bath, bx }); // FEEL: wading, swimming, floating, diving, splashing (and the tub, and lengths)
    if (p.def.look?.glow) { const gy = -H * .55 + seatDrop, G2 = ctx.createRadialGradient(0, gy, 2, 0, gy, H * .8); G2.addColorStop(0, 'rgba(255,240,200,.32)'); G2.addColorStop(1, 'rgba(255,240,200,0)'); ctx.fillStyle = G2; ctx.fillRect(-H, gy - H * .85, H * 2, H * 1.6); }
    const sy = pose === 'sit' ? 2 : 0;
    if (perched) { // the back and shoulders above the seat, the rest hidden by it
      const cut = f.oy * .56; ctx.drawImage(sheet, f.x, 0, f.w, cut, -f.ox * k, -f.oy * k - 3, f.w * k, cut * k); doing(ctx, p, act, H + 3, dir, t, seed, -3, G); ctx.restore(); return; }
    if (pose === 'sit') { // seated: the body from the hips up, lowered onto the seat; legs bent in front (seen from behind, hidden by the body and the table)
      const fs = F[`${pre}:${dir}:0`] || F[`stand:${dir}:0`] || f, cut = fs.oy * .56, seat = H * .3, drop = fs.oy * k - cut * k - seat;
      const sc = seatC;
      if (seatOk) { // drawn seated, legs and all, the hands in the lap (or one up, holding something)
        if (fit.shin && dir === 'front') seatShin(ctx, sheet, sc, F, k, -sc.ox * k, -sc.oy * k, fit.shin); else figImg(ctx, sheet, sc, k, -sc.ox * k, -sc.oy * k, ml); if (ml?.glasses && dir !== 'back') shades(ctx, sc, F, k, dir, 0, ml); // LIVES: the head (sim/moods.js)
        if (dir !== 'back') inHand(ctx, pr?.kind === 'toast' ? 'toast' : act, p, H, dir, t, seed, seatDrop, handAt(sc, k), !!sc.hold);
        ctx.restore(); if (p.emote && p.emote.until > time) emote(ctx, p.emote, p.x + px, p.y + sdy - H - EMOTE_Y + seatDrop, time); return; }
      if (dir !== 'back') sitLegs(ctx, dir, H, seat, outfitSpec(o?.layers || []), p.def.look?.skin || '#e8c4a8');
      ctx.drawImage(sheet, fs.x, 0, fs.w, cut, -fs.ox * k, -seat - cut * k, fs.w * k, cut * k);
      if (dir !== 'back') inHand(ctx, pr?.kind === 'toast' ? 'toast' : act, p, H, dir, t, seed, drop);
      ctx.restore(); if (p.emote && p.emote.until > time) emote(ctx, p.emote, p.x + px, p.y - H - EMOTE_Y + drop, time); return; }
    figImg(ctx, sheet, f, k, -f.ox * k, -f.oy * k + sy, ml); if (ml?.glasses && dir !== 'back' && pose !== 'dance') shades(ctx, f, F, k, dir, sy, ml); // LIVES: the head up or down, sunglasses (sim/moods.js)
    if (dir !== 'back') inHand(ctx, pr?.kind === 'toast' ? 'toast' : act, p, H, dir, t, seed, sy, pose === 'dance' ? null : handAt(f, k, sy), !!f.hold);
    doing(ctx, p, act, H, dir, t, seed, sy, G);
    feelGlisten(ctx, G, p, H, time); // FEEL: just out of the sea: skin glistening, drips
    ctx.restore();
    if (pr?.kind === 'toast' && pr.lead && time - pr.from > 500 && time - pr.from < 1400) { const x = (p.x + pr.with.x) / 2, y = p.y - H * .62, a = 1 - (time - pr.from - 500) / 900; ctx.fillStyle = `rgba(255,250,220,${a})`; for (let i = 0; i < 6; i++) { const an = i / 6 * 6.28; ctx.fillRect(x + Math.cos(an) * 3 * (1.2 - a) - .4, y + Math.sin(an) * 3 * (1.2 - a) - .4, .8, .8); } } // the clink
    if (p.emote && p.emote.until > time) emote(ctx, p.emote, p.x + px, p.y - H - EMOTE_Y + bob, time);
  };
}

// SEATED: a seat's spot is the tile in front of it (scene.js addFurniture), so someone facing you from a chair, a sofa,
// an armchair, a bench or a stool is drawn that much further back, with the hips on its seat and the feet before it.
// (Remembered per place; a dining table's own chairs stand in its spot already.)
// Outdoors a seat can be low (a stump, a beach chair, the café's little chairs: its `seatH`, in world units) and the figure
// sinks a little onto it; or the ground itself (a blanket: seatH 0), sat on with the legs out in front (the ground:* cells).
// LIVES: the anchor goes where the floor under the seat really is (SEAT_FLOOR above the piece's front edge), and narrow pieces
// (drawn from their left edge, not centred in the tile: SEAT_CX) put the hips over the middle of the seat. Seen from behind on a
// chair turned away, the hips are on its seat. At a dining table the far side sits *behind* it: drawn after the table (its own
// far chairs are in its picture, behind them) and cut off at the cloth, so the table hides the lap and the chair backs don't
// hide them; the near side sits on the near chairs, backs to you. `fit.z` is where they sort (game.js), `fit.behind` the cut.
// seatTop: how high a piece's seat is drawn over its front edge (furniture.js): the hips go there, the feet just in front of it
const DEEP = new Set(['sofa', 'armchair', 'chaise']); // upholstered: you sink into it, the knees come up, the feet tuck in (fit.shin: the shins drawn that much shorter)
const SEAT_TOP = { chair: 9.5, stool: 10.6, armchair: 11.6, chaise: 11, bench: 9, pew: 9 }, seatTop = o => o.t === 'sofa' ? Math.min((o.f.d || 1) * TS, 18) - 3.6 : SEAT_TOP[o.t] ?? 9.5;
const SEAT_FLOOR = 2, SEAT_CX = { chair: 5, stool: 4, armchair: 7 }, SURF_SEATS = new Set(['dining_table']);
const chairXs = (o) => { const W = (o.f.w || 1) * TS, xs = []; for (let x = 6; x < W - 4; x += 12) xs.push(o.x + x); return xs; }; // where a dining table draws its own chairs
const nearestChair = (o, x) => chairXs(o).reduce((b, c) => Math.abs(c - x) < Math.abs(b - x) ? c : b, x);
function seatFit(G, p, H) {
  const tx = Math.floor(p.x / TS), ty = Math.floor((p.y - 4) / TS), key = p.scene + '|' + tx + '|' + ty + '|' + p.face + '|' + Math.round(p.x) + '|' + Math.round(p.y); if (p._seatAt === key) return p._seatFit;
  const sc = G.scene?.(p.scene), side = p.face === 'left' || p.face === 'right', hipH = H * ((side ? .74 : SEAT_FB) - .475); let fit = { dy: 0, ground: false };
  if (sc) for (const o of sc.objects) {
    if (o.kind === 'furniture') { const f = o.f; if (!f) continue; const w = f.w || 1, d = f.d || 1, inX = tx >= f.x && tx < f.x + w;
      if (!inX) continue;
      if (SURF_SEATS.has(o.t) && !side) { // at a dining table: behind it facing you, or on its near chairs with your back to the room
        if (p.face === 'down' && ((ty >= f.y && ty < f.y + d) || (ty === f.y - 1 && p.goal?.far && !p.playing))) { /* DEEP: walked to the floor behind it (a goal can't be inside the table), seated at its far edge */ const x = nearestChair(o, p.x); fit = { on: 1, dx: Math.abs(x - p.x) < 7 ? x - p.x : 0, dy: (o.y - d * TS + 11) - p.y, behind: o.y - d * TS + 3, z: o.y + .3 }; break; }
        if (p.face === 'up' && ty === f.y + d) { const x = nearestChair(o, p.x); fit = { on: 1, dx: Math.abs(x - p.x) < 7 ? x - p.x : 0, dy: (o.y + 11) - p.y }; break; }
        continue; }
      if (o.t === 'bar' && f.stools !== false && p.face === 'up' && ty === f.y + d) { let x = p.x; for (let sx = 8; sx < w * TS - 4; sx += 14) if (Math.abs(o.x + sx - p.x) < Math.abs(x - p.x) || x === p.x) x = o.x + sx; // on one of the stools a bar draws along its front, facing it
        fit = { on: 1, dx: Math.abs(x - p.x) < 9 ? x - p.x : 0, dy: (o.y + 8) - p.y, ground: false }; break; }
      if (o.use !== 'sit') continue; const cx = w === 1 && SEAT_CX[o.t] != null ? o.x + SEAT_CX[o.t] - p.x : 0;
      if (p.face === 'down' && (!f.facing || f.facing === 'down') && ty === f.y + d) { const deep = DEEP.has(o.t); fit = { on: 1, dx: cx, dy: (o.y - seatTop(o) + (deep ? 2.4 : 0) + hipH) - p.y, ground: false, shin: deep && !side ? .5 : 0 }; break; } // facing you, the spot in front of it: the hips on its seat (a sofa's cushions are higher and deeper than a chair's)
      if (p.face === 'up' && f.facing === 'up' && ty === f.y + d - 1) { fit = { on: 1, dx: cx, dy: (o.y - 2.5) - p.y, ground: false }; break; } } // turned away, on it
    else if (o.kind === 'prop' && o.perch && p.face === 'down' && Math.abs(o.x - p.x) < TS * .75 && p.y - o.y >= 0 && p.y - o.y < TS * 1.6) { fit = { on: 1, dy: (o.y - o.perch + hipH) - p.y, ground: false, z: o.y + .5, perch: 1 }; break; } // DUTIES: up in a lifeguard's chair (a prop's `perch`: how high its seat is)
    else if (o.kind === 'prop' && o.seatH != null && Math.abs(o.x - p.x) < (o.p?.w || 1.2) * TS && Math.abs(o.y - p.y) < TS) {
      fit = o.seatH < 2.5 ? { on: 1, dy: 0, ground: true } : { on: 1, dy: clamp(hipH - o.seatH, -3, 4), ground: false }; break; } }
  if (sc?.outdoor && !fit.on && !sc.objects.some(o => (o.kind === 'prop' || o.kind === 'furniture') && o.seatH == null && (o.p?.seat || o.use === 'sit') && Math.abs(o.x - p.x) < 2 * TS && Math.abs(o.y - p.y) < TS))
    fit = { dy: 0, ground: true }; // outdoors with nothing to sit on: on the sand, the grass, the steps, not on a chair that isn't there
  if (sc && !sc.outdoor && !fit.on && !sc.objects.some(o => o.kind === 'furniture' && o.f && !o.flat && Math.abs(o.x + (o.f.w || 1) * TS / 2 - p.x) < ((o.f.w || 1) / 2 + 1.2) * TS && o.y > p.y - (o.f.d || 1) * TS - 20 && o.y < p.y + 20))
    fit = { dy: 0, ground: true }; // LIVES: indoors with nothing at all to sit on (a studio floor): on the floor, not on air
  if (fit.dy && Math.abs(fit.dy) > 18 && !fit.perch) fit.dy = clamp(fit.dy, -18, 18); // (never wildly off its spot)
  p._seatAt = key; p._seatFit = fit; p._seatZ = fit.z != null ? { x: p.x, y: p.y, z: fit.z } : null; return fit;
}
// What's in their hands: a glass when they're drinking, a book or a sketchbook, a cigarette (smoke curling),
// shopping bags, and now and then a phone (lit up at night). Drawn in the figure's own frame (feet at 0,0).
// hand: where the drawn hand is in this frame (world units, from the feet), if the sheet knows; held: that hand is up, holding.
const HOLD = new Set(['drink', 'toast', 'tea', 'flowers', 'read', 'study', 'write', 'sketch', 'smoke', 'gift', 'dish']);
// DUTIES: a duty's `look` (world.own duties, set on the goal by sim/own.js) as what's in the hand: a glass behind the bar, papers,
// a portfolio at a casting, a sketchbook; the rest are drawn in doing() (decks, a camera's flash) or by the pose (the barre)
const LOOK_ACT = { glass: 'drink', papers: 'study', portfolio: 'study', sketch: 'sketch', book: 'read' };
// LIVES: a mood in the head (sim/moods.js, p._ml.head): the cell is cut at the neck and the painted head drawn a little lower
// and shorter (head down: sad, heartbroken, the morning after) or a touch higher (chin up: happy, in love); and sunglasses
// over the eyes, the morning after, indoors and all. Only for the few people who feel something: everyone else is one copy.
const headDy = hd => (hd < 0 ? 1.25 * -hd : -.5 * hd);
function figImg(g, sheet, f, k, x, y, ml) {
  const hd = ml?.head || 0, c = f._ny ? Math.round(f._ny) - 1 : 0;
  if (!hd || c < 8 || c >= f.h) return g.drawImage(sheet, f.x, 0, f.w, f.h, x, y, f.w * k, f.h * k);
  const b0 = hd > 0 ? c - 2 : c; g.drawImage(sheet, f.x, b0, f.w, f.h - b0, x, y + b0 * k, f.w * k, (f.h - b0) * k);
  const sy = hd < 0 ? 1 - .08 * -hd : 1; g.drawImage(sheet, f.x, 0, f.w, c, x, y + headDy(hd) + c * k * (1 - sy), f.w * k, c * k * sy); }
// LIVES: sunk into a sofa or an armchair, seen from the front: the cell is cut at the knees and the shins drawn shorter (the
// knees come up, the feet tuck in under the seat's edge), so the lap sits on the cushions and the feet just before the base
function seatShin(g, sheet, f, F, k, x, y, s) {
  const B0 = F['stand:front:0'], kn = Math.round((f._ny || B0.oy * .19) + B0.oy * .395); if (kn <= 0 || kn >= f.h) return g.drawImage(sheet, f.x, 0, f.w, f.h, x, y, f.w * k, f.h * k);
  g.drawImage(sheet, f.x, kn, f.w, f.h - kn, x, y + kn * k, f.w * k, (f.h - kn) * k * s); g.drawImage(sheet, f.x, 0, f.w, kn, x, y, f.w * k, kn * k); }
function shades(g, f, F, k, dir, sy, ml) {
  const B0 = F['stand:front:0'], ey = -f.oy * k + (B0.oy * .1 + (f._bob || 0)) * k + sy + (ml?.head < 0 ? headDy(ml.head) * .9 : 0);
  const lens = (x, w, h) => { const r = Math.min(w, h) * .55; g.moveTo(x - w + r, ey - h); g.lineTo(x + w - r, ey - h); g.quadraticCurveTo(x + w, ey - h, x + w, ey - h + r); g.lineTo(x + w, ey + h - r);
    g.quadraticCurveTo(x + w, ey + h, x + w - r, ey + h); g.lineTo(x - w + r, ey + h); g.quadraticCurveTo(x - w, ey + h, x - w, ey + h - r); g.lineTo(x - w, ey - h + r); g.quadraticCurveTo(x - w, ey - h, x - w + r, ey - h); g.closePath(); };
  const LG = g.createLinearGradient(0, ey - .9, 0, ey + .9); LG.addColorStop(0, 'rgba(20,12,10,.96)'); LG.addColorStop(1, 'rgba(84,52,36,.92)'); g.fillStyle = LG; g.beginPath(); // big dark glasses, rounded-square
  if (dir === 'side') { lens(1.5, 1.2, .88); g.fill(); g.fillStyle = '#4a2a18'; g.fillRect(-1.3, ey - .55, 2.2, .3); }
  else { lens(-1.22, 1.16, .86); lens(1.22, 1.16, .86); g.fill(); g.fillStyle = '#4a2a18'; g.fillRect(-.3, ey - .6, .6, .32); }
  g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(dir === 'side' ? 1.2 : -1.5, ey - .35, .5, .22); }
const onPhone = (p, act, t, seed) => !p.moving && (seed % 1) > .82 && (!act || ['sit', 'lounge', 'stroll', 'stand'].includes(act)) && Math.sin(t * .12 + seed * 7) > .2;
const handAt = (f, k, sy = 0) => f?.hand ? [(f.hand[0] - f.x - f.ox) * k, (f.hand[1] - f.oy) * k + sy] : null;
function inHand(g, act, p, H, dir, t, seed, sy, hand, held) {
  const side = dir === 'side', hx = hand ? hand[0] : side ? 2.4 : 5.2; let hy = hand ? hand[1] : -H * .43 + sy;
  if (act === 'toast') { act = 'drink'; if (!held) hy = -H * .62 + sy; } // glasses raised
  if (act === 'drink' || act === 'dance' && (seed % 1) > .45) { // a coupe, a flute or a tumbler, catching the light
    const kind = Math.floor(seed * 3) % 3, x = hand ? hx : hx + .3, y = (hand ? hy - 1.1 : hy - .6) - Math.max(0, Math.sin(t * .7 + seed)) * (act === 'drink' ? (hand ? .6 : 4) : 1);
    g.fillStyle = 'rgba(235,245,250,.85)'; g.fillRect(x - .18, y, .36, 2.6);
    if (kind === 0) { g.beginPath(); g.moveTo(x - 1, y - 3.2); g.lineTo(x + 1, y - 3.2); g.lineTo(x + .45, y); g.lineTo(x - .45, y); g.closePath(); g.fill(); g.fillStyle = '#f2d88a'; g.fillRect(x - .7, y - 2.6, 1.4, 2.2); }
    else if (kind === 1) { g.beginPath(); g.moveTo(x - 1.6, y - 1.6); g.quadraticCurveTo(x, y + .4, x + 1.6, y - 1.6); g.fill(); g.fillStyle = '#e87a8a'; g.beginPath(); g.moveTo(x - 1.3, y - 1.5); g.quadraticCurveTo(x, y, x + 1.3, y - 1.5); g.fill(); }
    else { g.fillRect(x - 1.1, y - 2.6, 2.2, 2.8); g.fillStyle = '#c8843a'; g.fillRect(x - .9, y - 1.4, 1.8, 1.5); }
    g.fillStyle = 'rgba(255,255,255,.9)'; g.fillRect(x - .9, y - 3, .3, 1.4); return; }
  if (act === 'smoke') { const x = hx, y = held ? hy - .3 : hy - 1; g.fillStyle = '#f4f0e6'; g.fillRect(x - .2, y - 1.8, .4, 1.8); g.fillStyle = '#ff7a3a'; g.fillRect(x - .25, y - 2.1, .5, .4);
    g.strokeStyle = 'rgba(230,230,235,.35)'; g.lineWidth = .5; for (let i = 0; i < 3; i++) { const ph = (t * .35 + i / 3) % 1; g.globalAlpha = 1 - ph; g.beginPath(); g.moveTo(x, y - 2.2 - ph * 10); g.quadraticCurveTo(x + Math.sin(t + i * 2) * 2, y - 4 - ph * 10, x + Math.sin(t * 1.3 + i) * 1.5, y - 6 - ph * 12); g.stroke(); } g.globalAlpha = 1; return; }
  if (['read', 'study', 'write', 'sketch'].includes(act)) { const x = held ? hx - (side ? 0 : 1.2) : side ? 3 : 0, y = held ? hy - .3 : -H * .5 + sy; g.fillStyle = act === 'sketch' ? '#f4f0e6' : ['#7a2a2a', '#2f4a6a', '#3a5a3a'][Math.floor(seed) % 3]; g.fillRect(x - 2.2, y - 1.6, 4.4, 3.2); g.fillStyle = '#fbf8f0'; g.fillRect(x - 1.9, y - 1.3, 3.8, 2.6); g.fillStyle = 'rgba(60,40,40,.4)'; g.fillRect(x - .1, y - 1.3, .2, 2.6); return; }
  if (act === 'flowers') { const x = hx - .4, y = hy - 1.4 + sy * 0; g.fillStyle = '#4a7a3a'; g.fillRect(x - .25, y, .5, 4.2); g.fillStyle = '#f4ece0'; g.beginPath(); g.moveTo(x - 2, y - .2); g.lineTo(x + 2, y - .2); g.lineTo(x + .5, y + 2.4); g.lineTo(x - .5, y + 2.4); g.closePath(); g.fill();
    for (const [dx, dy, c] of [[-1.2, -1, '#e8a0b0'], [1.1, -1.2, '#f4f0e6'], [0, -2, '#d84a6a'], [-.3, -.6, '#f2d0a0'], [1.4, -.2, '#e8a0b0']]) { g.fillStyle = c; g.beginPath(); g.arc(x + dx, y + dy, .95, 0, 7); g.fill(); } return; }
  if (act === 'tea') { const x = held ? hx : side ? 2.6 : 3.8, y = hy - .9 - Math.max(0, Math.sin(t * .6 + seed)) * (held ? .5 : 2.5); g.fillStyle = '#f4efe6'; g.beginPath(); g.ellipse(x, y + 1.7, 2, .55, 0, 0, 7); g.fill(); /* the saucer */
    g.fillStyle = '#fbf8f2'; g.beginPath(); g.moveTo(x - 1.2, y - .2); g.lineTo(x + 1.2, y - .2); g.lineTo(x + .9, y + 1.5); g.lineTo(x - .9, y + 1.5); g.closePath(); g.fill(); g.fillStyle = '#b8743a'; g.fillRect(x - 1.05, y - .25, 2.1, .4);
    g.strokeStyle = '#e8e0d4'; g.lineWidth = .3; g.beginPath(); g.arc(x + 1.35, y + .55, .5, -1.2, 1.2); g.stroke();
    g.strokeStyle = 'rgba(245,245,250,.45)'; g.lineWidth = .35; for (let i = 0; i < 2; i++) { const ph = (t * .45 + i / 2) % 1; g.globalAlpha = .8 * (1 - ph); g.beginPath(); g.moveTo(x - .4 + i * .8, y - .6 - ph * 4); g.quadraticCurveTo(x + Math.sin(t * 1.6 + i) * .9, y - 1.6 - ph * 5, x - .2 + i * .6, y - 2.6 - ph * 6); g.stroke(); } g.globalAlpha = 1; return; }
  if (act === 'dish') { const x = held ? hx : side ? 2.6 : 3.6, y = hy - .8; g.fillStyle = 'rgba(40,30,30,.18)'; g.beginPath(); g.ellipse(x, y + .6, 3, .9, 0, 0, 7); g.fill(); g.fillStyle = '#f7f4ee'; g.beginPath(); g.ellipse(x, y, 3, 1, 0, 0, 7); g.fill(); g.strokeStyle = '#3e5a8e'; g.lineWidth = .25; g.stroke(); g.fillStyle = '#d8945a'; g.beginPath(); g.ellipse(x - .3, y - .4, 1.6, .8, 0, 0, 7); g.fill(); g.fillStyle = '#5aa04a'; g.fillRect(x + .5, y - .9, .7, .5); return; }
  if (act === 'gift') { const x = hx + .2, y = hy - .6; g.fillStyle = '#f2ece2'; g.fillRect(x - 1.6, y - 1.8, 3.2, 3); g.fillStyle = '#c8303a'; g.fillRect(x - .25, y - 1.8, .5, 3); g.fillRect(x - 1.6, y - .5, 3.2, .45); g.beginPath(); g.ellipse(x - .6, y - 2.1, .7, .4, -.4, 0, 7); g.ellipse(x + .6, y - 2.1, .7, .4, .4, 0, 7); g.fill(); return; }
  if (act === 'shop') { const x = hx + .5, y = hand ? hy + .3 : -H * .3 + sy; g.fillStyle = ['#f4e8d8', '#1d1a1c', '#e8a0b0'][Math.floor(seed) % 3]; g.fillRect(x - 1.6, y, 3.2, 3.6); g.strokeStyle = '#8a7a6a'; g.lineWidth = .3; g.beginPath(); g.arc(x, y, 1, Math.PI, 0); g.stroke(); return; }
  if (onPhone(p, act, t, seed)) { // on the phone, now and then (looking at it, in the raised hand)
    const x = held ? hx : side ? 2.6 : 3.4, y = held ? hy - .6 : -H * .74 + sy; g.fillStyle = '#1d1a1c'; g.fillRect(x - .7, y - 1.2, 1.4, 2.4); g.fillStyle = G_phoneGlow; g.fillRect(x - .5, y - 1, 1, 2); }
}
const G_phoneGlow = 'rgba(190,220,255,.85)';

// What they're doing with the world around them, seen from any side: steam off the stove, a tune rising from the
// piano or the record, a palette at the easel, the receiver at their ear, an ice cream, and outdoors in the rain or
// snow an umbrella over them. Drawn in the figure's own frame.
const UMBRELLAS = [['#1d1a1c', null], ['#a8243a', null], ['#f2ece2', '#2f4a6a'], ['#2f4a6a', '#f2ece2'], ['#e8b8c0', '#f7f3ec'], ['#3a5a3a', null]];
function doing(g, p, act, H, dir, t, seed, sy, G) {
  const pose = p.pose;
  if (pose === 'use' && act === 'cook') { g.strokeStyle = 'rgba(245,245,250,.5)'; g.lineWidth = .7; for (let i = 0; i < 3; i++) { const ph = (t * .4 + i / 3) % 1; g.globalAlpha = .8 * (1 - ph); g.beginPath(); g.moveTo(-3 + i * 3, -H * .95 - ph * 9); g.quadraticCurveTo(-2 + i * 3 + Math.sin(t * 1.5 + i) * 2, -H * 1.05 - ph * 12, -3 + i * 3 + Math.sin(t + i) * 1.5, -H * 1.15 - ph * 14); g.stroke(); } g.globalAlpha = 1; }
  if ((act === 'piano' && pose === 'sit') || (act === 'music' && pose === 'use')) { g.fillStyle = '#5a4a8e'; for (let i = 0; i < 2; i++) { const ph = (t * .32 + i * .5 + seed) % 1, x = (i ? 6 : -6) + Math.sin(t * 1.3 + i * 2) * 2, y = -H * .95 - ph * 12; g.globalAlpha = Math.min(1, (1 - ph) * 1.6) * .85;
    g.beginPath(); g.ellipse(x, y, 1.05, .75, -.4, 0, 7); g.fill(); g.fillRect(x + .75, y - 3.2, .45, 3.2); g.fillRect(x + .75, y - 3.2, 1.6, .5); } g.globalAlpha = 1; }
  const look = p.goal?.look; // DUTIES
  if (look === 'decks' && !p.moving) { const hy = -H * .86 + sy; g.strokeStyle = '#1d1a1c'; g.lineWidth = .9; g.beginPath(); g.arc(0, hy, 4.1, Math.PI * 1.08, Math.PI * 1.92); g.stroke(); // headphones over the head
    g.fillStyle = '#1d1a1c'; if (dir !== 'side') { g.beginPath(); g.ellipse(-4, hy + .4, 1.1, 1.6, 0, 0, 7); g.ellipse(4, hy + .4, 1.1, 1.6, 0, 0, 7); g.fill(); } else { g.beginPath(); g.ellipse(-.6, hy + .6, 1.3, 1.7, 0, 0, 7); g.fill(); }
    g.fillStyle = '#e8508a'; for (let i = 0; i < 2; i++) { const ph = (t * .45 + i * .5 + seed) % 1, x = (i ? 7 : -7) + Math.sin(t * 1.7 + i * 2) * 2, y = -H * .9 - ph * 12; g.globalAlpha = Math.min(1, (1 - ph) * 1.6) * .8; g.beginPath(); g.ellipse(x, y, 1, .7, -.4, 0, 7); g.fill(); g.fillRect(x + .7, y - 3, .4, 3); } g.globalAlpha = 1; }
  if (look === 'flash' && !p.moving) { const ph = (t / 2.6 + seed) % 1; if (ph < .07) { const a = 1 - ph / .07, R = H * .75, gr = g.createRadialGradient(-6, -H * .6, 1, -6, -H * .6, R); gr.addColorStop(0, `rgba(255,255,250,${.55 * a})`); gr.addColorStop(1, 'rgba(255,255,250,0)'); g.fillStyle = gr; g.fillRect(-R - 6, -H * .6 - R, R * 2, R * 2); } } // a camera's flash, every few seconds
  if (pose === 'use' && act === 'paint') { const x = -5.2, y = -H * .45 + sy; g.fillStyle = '#d8b88a'; g.beginPath(); g.ellipse(x, y, 2.6, 1.7, -.3, 0, 7); g.fill(); for (const [dx, dy, c] of [[-1.2, -.4, '#c8303a'], [0, -.9, '#2f6ab8'], [1.1, -.3, '#e8c040'], [-.3, .5, '#3a8a4a']]) { g.fillStyle = c; g.fillRect(x + dx - .35, y + dy - .35, .7, .7); }
    g.strokeStyle = '#5a3a2a'; g.lineWidth = .4; g.beginPath(); g.moveTo(4.6, -H * .5 + sy); g.lineTo(5.6 + Math.sin(t * 2) * .6, -H * .72 + sy); g.stroke(); }
  if (pose === 'use' && act === 'phone') { const x = dir === 'side' ? 2.2 : 3.6, y = -H * .83; g.fillStyle = '#1d1a1c'; g.beginPath(); g.roundRect(x - .7, y - 1.8, 1.4, 3.6, .6); g.fill(); g.strokeStyle = 'rgba(29,26,28,.7)'; g.lineWidth = .3; g.beginPath(); g.moveTo(x, y + 1.8); for (let i = 0; i < 6; i++) g.quadraticCurveTo(x + (i % 2 ? 1 : -1), y + 2.6 + i * 1.3, x, y + 3.2 + i * 1.3); g.stroke(); }
  if (act === 'treat' && dir !== 'back' && pose !== 'swim') { const x = (dir === 'side' ? 2.4 : 5.2), y = -H * .5 + sy - Math.max(0, Math.sin(t * .8 + seed)) * 3; g.fillStyle = '#d8a860'; g.beginPath(); g.moveTo(x - 1.1, y); g.lineTo(x + 1.1, y); g.lineTo(x, y + 3); g.fill(); g.fillStyle = ['#f4d0d8', '#f7efe0', '#8a5a3a'][Math.floor(seed * 7) % 3]; g.beginPath(); g.arc(x, y - .3, 1.3, 0, 7); g.fill(); }
  // an umbrella, outdoors in the rain (most people) or the snow (some)
  const w = G.state?.weather, wet = w === 'rain' || w === 'storm' || w === 'snow';
  if (wet && !p.playing && (pose === 'stand' || pose === 'use' || !pose) && (seed % 1) < (w === 'snow' ? .35 : .85)) { /* never over the face of the one you play */ const sc = G.scene(p.scene || G.here()); if (sc?.outdoor) {
    const [c, s2] = UMBRELLAS[Math.floor(seed * 13) % UMBRELLAS.length], hx = dir === 'side' ? 2.2 : 4.4, cy = -H * 1.24, R = 12, tilt = w === 'storm' ? Math.sin(t * 2.3 + seed) * .12 : Math.sin(t * .7 + seed) * .03;
    g.save(); g.translate(hx * .4, 0); g.rotate(tilt);
    g.strokeStyle = '#3a2e2a'; g.lineWidth = .55; g.beginPath(); g.moveTo(0, cy); g.lineTo(0, -H * .44); g.quadraticCurveTo(0, -H * .4, 1.2, -H * .41); g.stroke(); // the shaft and the crook
    g.fillStyle = 'rgba(30,24,40,.14)'; g.beginPath(); g.ellipse(0, cy + 2.2, R * .95, 2, 0, 0, 7); g.fill();
    g.fillStyle = c; g.beginPath(); g.moveTo(-R, cy + 1); g.quadraticCurveTo(-R * .9, cy - R * .62, 0, cy - R * .66); g.quadraticCurveTo(R * .9, cy - R * .62, R, cy + 1);
    for (let i = 4; i > 0; i--) { const x0 = -R + i * R / 2, x1 = x0 - R / 2; g.quadraticCurveTo((x0 + x1) / 2, cy - 1.4, x1, cy + 1); } g.closePath(); g.fill();
    if (s2) { g.save(); g.clip(); g.fillStyle = s2; for (let i = -2; i < 2; i++) { g.beginPath(); g.moveTo(0, cy - R * .66); g.lineTo(i * R / 2 + R / 8, cy + 2); g.lineTo(i * R / 2 + R * .35, cy + 2); g.closePath(); g.fill(); } g.restore(); }
    g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = .3; for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(0, cy - R * .66); g.quadraticCurveTo(i * R * .3, cy - R * .3, i * R / 2, cy + .4); g.stroke(); }
    g.fillStyle = 'rgba(255,255,255,.28)'; g.beginPath(); g.ellipse(-R * .38, cy - R * .38, R * .3, R * .12, -.5, 0, 7); g.fill(); // a gloss
    g.fillStyle = '#3a2e2a'; g.fillRect(-.35, cy - R * .66 - 1.4, .7, 1.5); g.restore(); } }
}

// A feeling, over someone's head for a moment: a heart, a cross little puff, a jolt, an awkward pause, a tear, a tune
const EMOTE_Y = 3; // CHILL: the icon sits just above the head (was 7)
function emote(g, e, x, y, time) {
  const age = time - e.from, life = e.until - e.from, a = Math.min(1, age / 220, (e.until - time) / 380), up = Math.min(1, age / 300) * 2.5;
  g.save(); g.globalAlpha = Math.max(0, a); g.translate(x, y - up); const k = e.k;
  if (k !== 'dots' && k !== 'tear') { g.fillStyle = 'rgba(251,245,236,.92)'; g.beginPath(); g.arc(0, 0, 4.2, 0, 7); g.fill(); g.beginPath(); g.moveTo(-1.2, 3.6); g.lineTo(1.2, 3.6); g.lineTo(0, 5.4); g.fill(); }
  if (k === 'heart') { const s = 1 + Math.sin(age / 140) * .08; g.scale(s, s); g.fillStyle = '#d8405a'; g.beginPath(); g.moveTo(0, 2.2); g.bezierCurveTo(-3.6, -.6, -1.6, -3.4, 0, -1.2); g.bezierCurveTo(1.6, -3.4, 3.6, -.6, 0, 2.2); g.fill(); }
  else if (k === 'cross') { g.strokeStyle = '#c8303a'; g.lineWidth = .9; g.lineCap = 'round'; for (const [ax, ay] of [[-1.4, -1.4], [1.4, -1.4], [-1.4, 1.4], [1.4, 1.4]]) { g.beginPath(); g.moveTo(ax * .45, ay * .45); g.lineTo(ax, ay); g.stroke(); } }
  else if (k === 'bang') { g.fillStyle = '#c8303a'; g.fillRect(-.55, -2.8, 1.1, 3.6); g.beginPath(); g.arc(0, 2.2, .7, 0, 7); g.fill(); }
  else if (k === 'dots') { g.fillStyle = 'rgba(251,245,236,.9)'; g.beginPath(); g.roundRect(-5, -2.6, 10, 5.2, 2.6); g.fill(); g.fillStyle = '#5a4a4e'; for (let i = -1; i <= 1; i++) { const b = Math.sin(age / 160 - i) > 0 ? -.4 : 0; g.beginPath(); g.arc(i * 2.4, b, .7, 0, 7); g.fill(); } }
  else if (k === 'tear') { g.fillStyle = '#7ab8e8'; const ty = 4 + (age % 1400) / 1400 * 5; g.beginPath(); g.moveTo(1.6, ty - 1.8); g.quadraticCurveTo(2.7, ty, 1.6, ty + .9); g.quadraticCurveTo(.5, ty, 1.6, ty - 1.8); g.fill(); }
  else if (k === 'note') { g.fillStyle = '#5a4a8e'; g.beginPath(); g.ellipse(-.8, 1.4, 1.2, .9, -.4, 0, 7); g.fill(); g.fillRect(.2, -2.6, .6, 4); g.fillRect(.2, -2.6, 2, .7); }
  // MINDS: a small wave (a hand, rocking), and a smile
  else if (k === 'wave') { g.rotate(Math.sin(age / 120) * .35); g.fillStyle = '#e8b894'; g.beginPath(); g.ellipse(0, .6, 1.7, 1.9, 0, 0, 7); g.fill(); for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse(-1.35 + i * .9, -1.7, .38, 1.1, (i - 1.5) * .12, 0, 7); g.fill(); } g.beginPath(); g.ellipse(2, .1, .4, 1, -.7, 0, 7); g.fill(); }
  // CHILL: a laugh: eyes shut in two little arcs, the mouth open, a tear of laughter at the side
  else if (k === 'laugh') { const s = 1 + Math.abs(Math.sin(age / 110)) * .07; g.scale(s, s); g.strokeStyle = '#5a4a4e'; g.lineWidth = .55; g.lineCap = 'round';
    for (const ex of [-1.2, 1.2]) { g.beginPath(); g.arc(ex, -1, .55, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }
    g.fillStyle = '#b8586a'; g.beginPath(); g.moveTo(-1.7, .2); g.lineTo(1.7, .2); g.quadraticCurveTo(1.5, 2.6, 0, 2.6); g.quadraticCurveTo(-1.5, 2.6, -1.7, .2); g.fill();
    g.fillStyle = '#7ab8e8'; g.beginPath(); g.ellipse(2.5, -.4, .32, .5, 0, 0, 7); g.fill(); }
  else if (k === 'smile') { g.strokeStyle = '#b8586a'; g.lineWidth = .8; g.lineCap = 'round'; g.beginPath(); g.arc(0, -.4, 2.1, .35, Math.PI - .35); g.stroke(); g.fillStyle = '#5a4a4e'; g.beginPath(); g.arc(-1.1, -1.3, .4, 0, 7); g.arc(1.1, -1.3, .4, 0, 7); g.fill(); }
  g.restore();
}

// Legs bent at the knee for someone sitting, in their own clothes: from the front the thighs come toward you (short)
// and the shins go down to the floor; in profile the thighs go forward along the seat and the shins drop from the knee.
function sitLegs(g, dir, H, seat, spec, skin) {
  const lo = spec.lower || {}, long = lo.kind === 'trousers' || (lo.kind === 'skirt' && (lo.hem || 0) > .75), thighC = ['trousers', 'skirt', 'shorts', 'trunks'].includes(lo.kind) ? lo.c : skin;
  const shinC = long ? lo.c : skin, shoeC = spec.shoes?.c || (spec.shoes?.type === 'barefoot' ? skin : '#2a2226'), tw = H * .04, sw = H * .028, knee = seat - H * .02;
  const limb = (x1, y1, x2, y2, w1, w2, c) => { g.fillStyle = c; g.beginPath(); const a = Math.atan2(y2 - y1, x2 - x1), nx = -Math.sin(a), ny = Math.cos(a);
    g.moveTo(x1 + nx * w1, y1 + ny * w1); g.lineTo(x2 + nx * w2, y2 + ny * w2); g.arc(x2, y2, w2, a + Math.PI / 2, a - Math.PI / 2, true); g.lineTo(x1 - nx * w1, y1 - ny * w1); g.arc(x1, y1, w1, a - Math.PI / 2, a + Math.PI / 2, true); g.fill();
    g.strokeStyle = 'rgba(40,24,30,.25)'; g.lineWidth = .35; g.stroke(); };
  if (dir === 'side') { // thighs along the seat, shins down
    for (const dz of [-.6, .6]) { limb(H * .02, -seat, H * .19, -knee + dz * .3, tw, tw * .85, thighC); limb(H * .19, -knee + dz * .3, H * .2, -H * .03, sw, sw * .8, shinC);
      g.fillStyle = shoeC; g.beginPath(); g.ellipse(H * .23, -H * .015, H * .05, H * .02, 0, 0, 7); g.fill(); }
    return; }
  for (const s of [-1, 1]) { const x = s * H * .038; // from the front: short foreshortened thighs, then the shins
    limb(x, -seat, x * 1.05, -knee + H * .03, tw, tw * .95, thighC); limb(x * 1.05, -knee + H * .03, x * 1.1, -H * .03, sw, sw * .8, shinC);
    g.fillStyle = shoeC; g.beginPath(); g.ellipse(x * 1.1, -H * .015, H * .035, H * .02, 0, 0, 7); g.fill(); }
}

// ==== FEEL ==== in the water and out of it, and people seen in a car or a boat (head and shoulders, the hair blowing).
// feelSwim draws anyone in the swim pose (called from the drawer with its transform in place; it restores it once):
//   the tub and lengths of the pool as before; in the sea, by how deep it is where they stand (G.feel.depth, tiles):
//   wading (the figure sunk to the knees, the hips, the waist, the legs a pale shape under the water), swimming (head and
//   shoulders, strokes as they go, treading water), floating on the back, diving under (gone, a ring, bubbles, then up
//   with a splash) and splashing. The one you play does these when chosen (p.swim = { mode, at }); everyone else drifts
//   through them on their own clock. feelGlisten: wet skin catching the light for a while after, and drips.
const SKIN = p => p.def?.look?.skin || '#e8c4a8';
function swimMode(p, time, depth) {
  if (p.swim && p.swim.mode) { const dur = { dive: 1700, splash: 1500, float: 1e9 }[p.swim.mode] || 1500; if (time - p.swim.at < dur) return [p.swim.mode, (time - p.swim.at) / dur]; p.swim.mode = null; }
  if (p.playing || p.moving || !(depth >= 1.5)) return [null, 0];
  const seed = (strHash(p.id || 'x') % 997) / 997, s = (time / 1000 + seed * 41) % 40;
  if (s > 20 && s < 30) return ['float', (s - 20) / 10]; if (s > 31 && s < 32.7) return ['dive', (s - 31) / 1.7]; if (seed > .5 && s > 35 && s < 36.5) return ['splash', (s - 35) / 1.5];
  return [null, 0];
}
export function feelSwim(ctx, G, p, d) {
  const { F, sheet, k, H, time, lx, bath, bx } = d, fr = F['stand:front:0'], t = time / 1000; p._lastSwimT = time;
  const sc = G.scene?.(p.scene), depth = bath || lx || !sc?.outdoor ? 9 : (G.feel?.depth?.(p) ?? 9), [mode, u] = bath || lx ? [null, 0] : swimMode(p, time, depth);
  if (depth < 1.45 && !mode) { // wading: the waterline climbs the body as the sea deepens
    const f = d.f || fr, wl = .1 + Math.max(0, depth) / 1.45 * .44, sink = H * wl, img = () => ctx.drawImage(sheet, f.x, 0, f.w, f.h, -f.ox * k, -f.oy * k + sink, f.w * k, f.h * k);
    ctx.save(); ctx.beginPath(); ctx.rect(-40, -80, 80, 80); ctx.clip(); img(); ctx.restore();
    ctx.save(); ctx.beginPath(); ctx.rect(-40, 0, 80, 40); ctx.clip(); ctx.globalAlpha = .22; ctx.translate(Math.sin(t * 3) * .5, 0); img(); ctx.restore();
    ctx.restore();
    const r = 5.5 + wl * 4; ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = .7; ctx.beginPath(); ctx.ellipse(p.x, p.y, r + Math.sin(t * 3.3) * .8, r * .3, 0, 0, 7); ctx.stroke();
    if (p.moving) { ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.beginPath(); ctx.ellipse(p.x, p.y + 1, r + 4 + (t * 8 % 4), r * .38, 0, 0, 7); ctx.stroke(); }
    return;
  }
  if (mode === 'float') { // on the back, ears under, arms out, the swell lifting and letting go
    ctx.restore(); const ky = k * .72, bob = Math.sin(t * 1.1) * .9, a = Math.sin(t * .4 + (p._seed || 0)) * .08;
    ctx.save(); ctx.translate(p.x, p.y + 4 + bob); ctx.rotate(a); ctx.globalAlpha = .92; ctx.drawImage(sheet, fr.x, 0, fr.w, fr.h, -fr.ox * k, -fr.oy * ky, fr.w * k, fr.h * ky); ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(70,150,180,.3)'; ctx.beginPath(); ctx.ellipse(0, -fr.oy * ky * .35, 7.5, fr.oy * ky * .38, 0, 0, 7); ctx.fill(); // the water over the body
    ctx.restore(); ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = .5; for (let i = 0; i < 2; i++) { const g2 = (t * .35 + i * .5) % 1; ctx.globalAlpha = (1 - g2) * .55; ctx.beginPath(); ctx.ellipse(p.x, p.y - 9 + bob, 6.5 + g2 * 6, 13 + g2 * 3, 0, 0, 7); ctx.stroke(); } ctx.globalAlpha = 1;
    return;
  }
  const cut = fr.oy * .3; let dy = 6, vis = 1;
  if (mode === 'dive') { vis = u < .15 ? 1 - u / .15 : u > .75 ? (u - .75) / .25 : 0; dy = 6 + (1 - vis) * cut * k; }
  const tread = p.moving ? 0 : Math.sin(t * 2.2 + (p._seed || 0)) * .6;
  if (vis > 0) { const c2 = cut * vis; ctx.drawImage(sheet, fr.x, 0, fr.w, c2, -fr.ox * k, -c2 * k + dy + tread, fr.w * k, c2 * k); }
  // arms: a stroke as they swim, both up and flinging water in a splash
  const sk = SKIN(p); ctx.strokeStyle = sk; ctx.lineCap = 'round'; ctx.lineWidth = 1.5;
  if (p.moving && vis > .5) { const ph = t * 5.5; for (const s2 of [-1, 1]) { const a = Math.sin(ph + (s2 > 0 ? 0 : Math.PI)); if (a < 0) continue; ctx.beginPath(); ctx.moveTo(s2 * 3.6, 4 + tread); ctx.quadraticCurveTo(s2 * 6, -2 - a * 4, s2 * 3 + 2, 2 - a * 3); ctx.stroke(); } }
  if (mode === 'splash') { const a = Math.sin(u * Math.PI); for (const s2 of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s2 * 3.6, 3); ctx.lineTo(s2 * (5 + a * 3), -4 - a * 4); ctx.stroke(); } }
  ctx.restore();
  // the water round them
  const X = p.x + lx, Y = p.y + 6;
  if (bath) { ctx.fillStyle = 'rgba(255,255,255,.88)'; for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + Math.sin(time / 900 + i) * .2; ctx.beginPath(); ctx.arc(p.x + bx + Math.cos(a) * 7.5, p.y - 7 + Math.sin(a) * 2, 1.3 + (i % 3) * .4, 0, 7); ctx.fill(); } return; } // foam
  ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = .8; if (vis > .2) { ctx.beginPath(); ctx.ellipse(X, Y, 8 + Math.sin(time / 300) * 1.2, 2.4, 0, 0, 7); ctx.stroke(); }
  if (lx) { const dd = p.face === 'right' ? -1 : 1; ctx.beginPath(); ctx.moveTo(X + dd * 8, Y); ctx.lineTo(X + dd * 16, Y - 1.5); ctx.moveTo(X + dd * 8, Y + .5); ctx.lineTo(X + dd * 15, Y + 2); ctx.stroke(); } // a wake behind
  else if (p.moving) { const fx = p.face === 'left' ? 1 : p.face === 'right' ? -1 : 0, fy = p.face === 'up' ? 1 : p.face === 'down' ? -1 : 0; ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.moveTo(X + fx * 6 - fy * 4, Y + fy * 2 + fx * 1.5); ctx.lineTo(X + fx * 15 - fy * 8, Y + fy * 6 + fx * 3); ctx.moveTo(X + fx * 6 + fy * 4, Y + fy * 2 - fx * 1.5); ctx.lineTo(X + fx * 15 + fy * 8, Y + fy * 6 - fx * 3); ctx.stroke(); }
  if (mode === 'dive') { // gone under: a ring spreading, bubbles; then up, in a burst of spray
    const g2 = Math.min(1, u * 1.6); ctx.strokeStyle = `rgba(255,255,255,${.8 * (1 - g2)})`; ctx.lineWidth = .9; ctx.beginPath(); ctx.ellipse(X, Y, 4 + g2 * 16, 1.4 + g2 * 4.5, 0, 0, 7); ctx.stroke();
    if (u > .2 && u < .75) { ctx.fillStyle = 'rgba(255,255,255,.8)'; for (let i = 0; i < 5; i++) { const q = (u * 4 + i * .23) % 1; ctx.beginPath(); ctx.arc(X + Math.sin(i * 2.4) * 4, Y - 1 + Math.cos(i * 1.7) * 1.5, .5 + q * .7, 0, 7); ctx.fill(); } }
    if (u > .1 && u < .45 && depth > 1.5) { const w = (u - .1) / .35, a = Math.sin(w * Math.PI), yy = Y + 14 - w * 26; ctx.strokeStyle = `rgba(230,248,250,${.3 * a})`; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(X - 30, yy + 3); ctx.quadraticCurveTo(X, yy - 4, X + 30, yy + 3); ctx.stroke(); ctx.fillStyle = `rgba(255,255,255,${.85 * a})`; for (let i = -6; i <= 6; i++) { const xx = X + i * 4.6, y2 = yy + 3 - (1 - (i / 6) ** 2) * 7 + Math.sin(i * 2.1 + t * 9) * .8; ctx.beginPath(); ctx.arc(xx, y2, 1.1 + (i & 1) * .5, 0, 7); ctx.fill(); } } // the wave going over: a curling line of white
    if (u > .75) spray(ctx, X, Y - 4, (u - .75) / .25, 12);
  }
  if (mode === 'splash') spray(ctx, X, Y - 6, u, 16);
}
function spray(ctx, x, y, u, n) { ctx.fillStyle = `rgba(240,252,255,${.9 * (1 - u)})`; for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (i / (n - 1) - .5) * 2.6, v = 10 + (i * 7 % 5) * 2.4, px = x + Math.cos(a) * v * u, py = y + Math.sin(a) * v * u + 22 * u * u; ctx.beginPath(); ctx.arc(px, py, .55 + (i % 3) * .25, 0, 7); ctx.fill(); } }
export function feelGlisten(ctx, G, p, H, time) {
  if (p._lastSwimT && time - p._lastSwimT < 700) p._outT = G.state?.time; // just walked out of the water
  if (!p.wet || p._outT == null) return; const age = (G.state?.time ?? 0) - p._outT, k = 1 - age / 40; if (k <= 0) { p._outT = null; return; }
  const sun = G.sun ? Math.max(.25, G.sun.a) : .35, t = time / 1000, seed = p._seed || 0;
  for (let i = 0; i < 9; i++) { const tw = Math.sin(t * (2.3 + i * .37) + i * 1.9 + seed); if (tw < .55) continue; const a = (tw - .55) / .45 * k * sun, x = Math.sin(i * 2.7 + seed) * H * .13, y = -H * (.18 + ((i * .37) % 1) * .58);
    ctx.fillStyle = `rgba(255,255,250,${a})`; ctx.fillRect(x - .8 * a, y - .12, 1.6 * a, .24); ctx.fillRect(x - .12, y - .8 * a, .24, 1.6 * a); }
  if (age < 6) { ctx.fillStyle = `rgba(220,240,255,${.75 * (1 - age / 6)})`; for (let i = 0; i < 3; i++) { const q = (t * 1.3 + i * .37) % 1, x = (i - 1) * H * .11, y = -H * (i === 1 ? .7 : .45) + q * H * .4; ctx.fillRect(x - .25, y, .5, 1.2); } }
}
// head and shoulders at (x, y) (the shoulders' line), facing the way `h` (radians) points; o.wind 0..1 streams the hair back
const bustFrames = new Map();
export function drawBust(G, ctx, p, x, y, h, time, o = {}) {
  const src = G.srcs?.get(p.src), look = p.def?.look || {};
  const dx = Math.cos(h), dy = Math.sin(h), dir = Math.abs(dx) > .55 ? 'side' : dy > 0 ? 'front' : 'back', flip = dir === 'side' && dx < 0, t = time / 1000;
  ctx.save(); ctx.translate(x, y);
  if (!src?.ready) { if (src === undefined) G.loadSource?.(p.src); ctx.fillStyle = SKIN(p); ctx.beginPath(); ctx.arc(0, -7, 3, 0, 7); ctx.fill(); ctx.fillStyle = look.hair || '#6a4a30'; ctx.beginPath(); ctx.arc(0, -8.3, 3.1, Math.PI, 0); ctx.fill(); ctx.restore(); return; }
  let F = bustFrames.get(src.data); if (!F) { F = {}; for (const f of src.data.meta.walk.frames) F[f.key] = f; bustFrames.set(src.data, F); }
  const o2 = p.outfit && (p.def.wardrobe || []).find(w => w.id === p.outfit), col = outfitColours(look, hatsOff(o2?.layers || [], p.scene && !G.scene(p.scene)?.outdoor), p.wet, p.keepHair), sheet = G.restyle.sheet(src.data, col, { now: true }); // SMOOTH: the standing cells are enough here
  const base = F['stand:front:0'], fr = F[`stand:${dir}:0`] || base, Hh = (p.sex === 'm' ? 40 : 37.5) * ({ petite: .93, slight: .96, tall: 1.02, broad: 1.01 }[look.build] || 1), k = Hh / base.oy, cut = fr.oy * .34;
  if (flip) ctx.scale(-1, 1);
  const w = o.wind || 0, len = { long: 9, medium: 5.5, short: 2 }[look.hairLength] ?? (p.sex === 'm' ? 1.5 : 5.5);
  const hair = (front) => { if (w < .05 || len < 1) return; const hx = dir === 'side' ? -2.2 : 0, hy = -cut * k * .78, back = dir === 'side' ? [-1, 0] : dir === 'front' ? [0, -.25] : [0, .5];
    ctx.strokeStyle = look.hair || '#6a4a30'; ctx.lineCap = 'round';
    for (let i = 0; i < 9; i++) { if ((i % 3 === 0) !== front) continue; const L = len * (.65 + (i % 4) * .14) * (.6 + w * .5), ph = t * (7 + i) + i, sx = hx + (i - 4) * .45, sy = hy + (i % 3) * 1.1;
      ctx.globalAlpha = .78; ctx.lineWidth = .85 - (i % 3) * .15; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.quadraticCurveTo(sx + back[0] * L * .5 + Math.sin(ph) * 1.2, sy + back[1] * L * .5 - 1 + Math.cos(ph) * .8, sx + back[0] * L + Math.sin(ph * 1.3) * 1.8, sy + back[1] * L + 1.5 + Math.sin(ph) * 1.4); ctx.stroke(); }
    ctx.globalAlpha = 1; };
  hair(false);
  ctx.drawImage(sheet, fr.x, 0, fr.w, cut, -fr.ox * k, -cut * k, fr.w * k, cut * k);
  hair(true);
  if (o.wave) { ctx.strokeStyle = SKIN(p); ctx.lineWidth = 1.4; ctx.lineCap = 'round'; const a = Math.sin(t * 8) * .4; ctx.beginPath(); ctx.moveTo(2.5, -3); ctx.lineTo(4.5 + a * 2, -11); ctx.stroke(); } // an arm up: waving, or the wind through the fingers
  ctx.restore();
}
// ==== /FEEL ====
