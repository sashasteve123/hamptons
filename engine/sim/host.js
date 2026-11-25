// Throwing your own party, at home: choose the kind, the day and hour, the guests, the food, the drinks, the music and
// the dressing of the rooms (engine/ui/skills.js draws the card). Invitations go out as cards; each guest answers by
// note, yes or no, from how they feel about you, who they are, what else they have on, and your name as a host. At the
// hour they come, dressed for it, and the evening runs in phases (arriving, mingling, dinner at the table, dancing, a
// swim, the cake); the drama's scenes can happen at it; you can give a toast. Afterwards it's judged (the food, the
// drinks, the music, the rooms, who came, how they feel, any scene) and becomes gossip, memories and a reputation that
// makes the next invitations land. All words are world data (world.hosting).
// Saved: state.host = { rep, id, events: [...], past: [...] } (events are let go once judged; the past keeps eight).
import { clamp, pick, fill, chance, dist, strHash, TS } from '../core/util.js';
import { addProp } from '../world/scene.js';
import { tileOf, centre } from '../world/path.js';

export function makeHost(G, { dress }) {
  const { world, state, clock } = G, D = world.hosting || { kinds: [] }, L = D.lines || {};
  const H = () => (state.host ||= { rep: 0, id: 0, events: [], past: [] });
  const me = () => G.me(), P = id => G.people[id];
  const now = () => clock.time;
  const kindOf = id => (D.kinds || []).find(k => k.id === id);
  const RT = new Map(), rt = ev => { let r = RT.get(ev.id); if (!r) RT.set(ev.id, r = {}); return r; }; // what lives only while the game runs (never saved)
  const sk = (id, p = me()) => G.skills?.level(p, id) || 0;

  // ---- where: the main floor of your house (the one with the front door), or the garden outside it ----
  function homeOf(p = me()) {
    const id = p?.def?.home?.scene, h0 = G.scene(id)?.home; if (!h0) return null;
    const floors = world.homes.filter(h => h.id === id || (h0.building && h.building === h0.building)).map(h => h.id);
    const main = floors.find(f => G.outdoor.doors.some(d => d.to === f)) || id, door = G.outdoor.doors.find(d => d.to === main);
    return { main, floors, door: door ? [door.x, door.y] : null };
  }
  const OUTDOOR_OK = new Set(['lawn', 'grass', 'terrace', 'gravel', 'meadow', 'path', 'boardwalk', 'sand', 'dune']);
  function outdoorTiles(door, r, want) { const sc = G.outdoor, out = []; if (!door) return out;
    for (let y = door[1] - r; y <= door[1] + r; y++) for (let x = door[0] - r; x <= door[0] + r; x++) { if (y <= door[1] || Math.hypot(x - door[0], (y - door[1]) * 1.3) > r) continue; const g = sc.ground[y]?.[x]; if (!g || sc.solid[y]?.[x] !== false) continue; if (want(g)) out.push([x, y]); }
    return out; }
  function kinds(p = me()) { // what you could give here, now
    const se = clock.season(), hm = homeOf(p); if (!hm) return [];
    return (D.kinds || []).filter(k => (!k.seasons || k.seasons.includes(se)) && (!k.holiday || k.holiday === se) && (k.where === 'in' || (k.where === 'pool' ? outdoorTiles(hm.door, 14, g => g === 'pool').length >= 6 : outdoorTiles(hm.door, 9, g => ['lawn', 'grass', 'terrace', 'meadow'].includes(g)).length >= 16)));
  }
  // the next few days at the kind's hours (at least two hours away, so the cards can land)
  function times(kind) { const out = [], d0 = clock.day(), days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
    for (let dd = 0; dd < 5; dd++) for (const h of kind.hours) { const at = clock.at(d0 + dd, h); if (at < now() + 120) continue; const hh = Math.floor(h), t = `${((hh + 11) % 12) + 1}${h % 1 ? ':30' : ''}${hh < 12 ? 'am' : 'pm'}`;
      out.push({ at, label: `${dd === 0 ? 'Today' : dd === 1 ? 'Tomorrow' : days[(clock.dayIndex() + dd) % 7]}, ${t}` }); }
    return out.slice(0, 7); }
  // who you could ask: everyone you've met, the people who like you first
  function invitable(p = me()) { const R = q => G.social.rel(q.id, p.id), Rm = q => G.social.rel(p.id, q.id);
    return Object.values(G.people).filter(q => q !== p && !q.extra && (R(q).met || Rm(q).met) && (q.def.age || 30) >= 16).sort((a, b) => (b.core - a.core) || (R(b).f + R(b).r) - (R(a).f + R(a).r)); }
  const cost = (o, n) => { const disc = 1 - sk('business') * .03, drinks = (D.drinks || []).find(d => d[0] === o.drinks)?.[2] || 0, decor = (o.decor || []).reduce((s, k) => s + ((D.decor || []).find(d => d[0] === k)?.[2] || 0), 0);
    return Math.round((drinks + decor + (o.food === 'caterers' ? (D.catererPerGuest || 85) * Math.max(4, n + 1) : 0)) * disc); };

  // ---- will they come? ----
  function routineAt(p, t) { const s = state.time; state.time = t; const r = G.routineNow(p); state.time = s; return r; }
  function answer(q, kind, at) {
    const m = me(), R = G.social.rel(q.id, m.id), tr = q.def.traits || [], act = routineAt(q, at).act || '';
    const busy = /work|train|lifeguard|shoot|study/.test(act), clash = (state.plans || []).some(pl => !pl.done && pl.comes !== false && (pl.with === q.id || pl.by === q.id) && Math.abs(pl.at - at) < 150)
      || H().events.some(e => e.state !== 'done' && e.host !== m.id && e.guests.some(g => g.id === q.id && g.yes) && Math.abs(e.at - at) < 200);
    const social = ['warm', 'impulsive', 'charming', 'funny', 'reckless', 'free-spirited', 'generous', 'falls-fast', 'hustler'].some(t => tr.includes(t)) ? .1 : 0;
    const shy = ['private', 'guarded', 'lonely', 'shy', 'cold', 'disciplined'].some(t => tr.includes(t)) ? -.07 : 0;
    const proper = (kind.seated && ['proper', 'polite', 'dutiful', 'perfectionist'].some(t => tr.includes(t))) ? .06 : 0;
    let p = .32 + R.f / 110 + R.r / 170 + ((q.mood ?? 60) - 50) / 260 + H().rep / 260 + sk('charm') * .012 + social + shy + proper - (busy ? .35 : 0) - (clash ? .55 : 0);
    const rival = R.f <= -25; if (rival) p = chance(.18) ? .9 : .05; // a rival comes now and then, to make a point
    const yes = chance(clamp(p, .04, .96)), late = tr.includes('late') || tr.includes('careless');
    return { id: q.id, yes, comes: yes && chance(late ? .84 : .95), rival: rival && yes, why: busy ? 'busy' : clash ? 'clash' : '' };
  }
  function replyAfter(q) { const act = G.routineNow(q).act, h = clock.hour(), R = G.social.rel(q.id, me().id);
    if (act === 'sleep') return (h < 9 ? 9 - h : 24 - h + 9) * 60 + Math.random() * 60;
    return clamp(70 - R.f * .5, 10, 110) * (.5 + Math.random() * .8); }

  // ---- send the cards ----
  function plan(o) { // o: { kind, at, guests: [ids], food, drinks, music, decor: [], forWho }
    const m = me(), kind = kindOf(o.kind), hm = homeOf(m); if (!kind || !hm || !o.guests?.length) return null;
    const price = cost(o, o.guests.length); if (!state.cheats.money && m.money < price) { G.ui.toast('Not enough money', `It all comes to ${G.price(price)}. You have ${G.money(m)}.`); return null; }
    if (!state.cheats.money) m.money -= price;
    const h = H(), ev = { id: ++h.id, host: m.id, kind: kind.id, n: kind.n, at: o.at, until: o.at + kind.mins, scene: hm.main, where: kind.where, dress: kind.dress, music: o.music || kind.music,
      food: o.food || (kind.food ? 'cook' : 'none'), drinks: o.drinks || 'cart', decor: o.decor || [], dishes: [], forWho: o.forWho || null, state: 'planned', present: 0, live: 0, scenes: [], moments: [], toast: null, served: 0, mixed: 0, cost: price, guests: [] };
    for (const id of o.guests.slice(0, kind.guests?.[1] || 16)) { const q = P(id); if (!q) continue; const a = answer(q, kind, o.at), tr = q.def.traits || [];
      a.replyAt = Math.round(now() + replyAfter(q)); a.arriveAt = Math.round(o.at + 4 + (strHash(q.id + ev.id) % 32) + (tr.includes('late') ? 25 : 0) - (tr.includes('perfectionist') || tr.includes('proper') ? 4 : 0));
      ev.guests.push(a);
      const own = D.rsvp?.[q.id], text = a.yes ? (a.rival ? pick(L.rivalYes || ['I\'ll come.']) : own?.yes || pick(L.yes)) : (own?.no || pick(L.no));
      state.outbox ||= []; state.outbox.push({ due: a.replyAt, to: m.id, n: { from: q.id, kind: 'note', mood: a.yes ? 'warm' : 'cool', text: `${text}\n— ${q.short}`, rsvp: ev.id } });
      G.social.rel(q.id, m.id).met = 1; }
    h.events.push(ev); prune();
    G.ui.toast('Invitations sent', pick(L.sent || ['The cards go out.']));
    return ev;
  }
  function prune() { const h = H(); h.events = h.events.filter(e => e.state !== 'done').slice(-6); if (h.past.length > 8) h.past = h.past.slice(-8); }

  // ---- what's on ----
  const live = () => H().events.find(e => e.state === 'live') || null;
  const next = () => H().events.filter(e => e.state === 'planned').sort((a, b) => a.at - b.at)[0] || null;
  const coming = ev => ev.guests.filter(g => g.yes);
  const replied = ev => ev.guests.filter(g => g.replyAt <= now());
  const phaseOf = ev => { const k = kindOf(ev.kind), t = now() - ev.at; let ph = 'arrive'; for (const [m, w] of k?.phases || []) if (t >= m) ph = w; return ph; };
  const atVenue = (ev, p = P(ev.host)) => { if (!p?.scene) return false; if (ev.where === 'in') { const hm = homeOf(P(ev.host)); return !!hm && hm.floors.includes(p.scene); }
    const hm = homeOf(P(ev.host)); return p.scene === world.map.id && hm?.door && Math.hypot(p.x / TS - hm.door[0], p.y / TS - hm.door[1]) < 16 || (hm?.floors || []).includes(p.scene); };
  const inParty = (ev, p) => ev.where === 'in' ? p.scene === ev.scene : p.scene === world.map.id && atVenue(ev, p);

  // ---- the rooms: where everyone stands, sits, eats, dances ----
  const SKIP = /bath|laund|maid|closet|pantry|bed|nursery|dressing|cellar|garage|staff|study|office/i;
  function layout(ev) {
    if (rt(ev).lay) return rt(ev).lay;
    const lay = { mingle: [], seats: [], table: [], dance: [], swim: [], cake: null };
    if (ev.where === 'in') {
      const sc = G.scene(ev.scene); if (!sc) return lay;
      const rooms = (sc.rooms || []).filter(r => r.rect && !SKIP.test(r.name || '') && r.rect[2] * r.rect[3] >= 12).sort((a, b) => b.rect[2] * b.rect[3] - a.rect[2] * a.rect[3]);
      const exits = Object.values(sc.exits || {}).flat(), nearExit = (x, y) => exits.some(e => Math.abs(e[0] - x) + Math.abs(e[1] - y) <= 2), doorway = new Set((sc.doorway || []).map(d => d.join(',')));
      const ok = (x, y) => sc.solid[y]?.[x] === false && !doorway.has(x + ',' + y) && !nearExit(x, y);
      const floor = []; for (const r of rooms) { const [rx, ry, rw, rh] = r.rect; for (let y = ry + 1; y < ry + rh; y++) for (let x = rx; x < rx + rw; x++) if (ok(x, y) && sc.roomAt?.[y]?.[x] === r.id) floor.push([x, y]); }
      lay.mingle = clusters(floor, ev.id);
      const roomIds = new Set(rooms.map(r => r.id));
      for (const [id, s] of Object.entries(sc.spots)) if (Array.isArray(s) && s[2] === 'sit' && roomIds.has(sc.roomAt?.[s[1]]?.[s[0]]) && (s[3] || sc.solid[s[1]]?.[s[0]] === false)) lay.seats.push([s[0], s[1], s[3] || 'down', id]);
      for (const o of sc.objects) if (o.kind === 'furniture' && o.t === 'dining_table' && roomIds.has(sc.roomAt?.[o.f.y]?.[o.f.x])) { const f = o.f, w = f.w || 1, d = f.d || 1;
        // the near side first (on the chairs along the table's edge), then the two ends, then the far side
        for (let x = f.x; x < f.x + w; x++) if (sc.solid[f.y + d]?.[x] === false) lay.table.push([x, f.y + d, 'up']); // GAMES: on the near chairs, backs to the room (people.js seatFit: face 'up'), not standing before them
        for (let y = f.y + d - 1; y >= f.y; y--) { if (sc.solid[y]?.[f.x - 1] === false) lay.table.push([f.x - 1, y, 'right']); if (sc.solid[y]?.[f.x + w] === false) lay.table.push([f.x + w, y, 'left']); }
        for (let x = f.x; x < f.x + w; x++) if (sc.solid[f.y - 1]?.[x] === false) lay.table.push([x, f.y - 1, 'down', 'far']);
        lay.cake ||= [f.x + w / 2, f.y + d / 2]; }
      const big = rooms[0]; if (big) { const [rx, ry, rw, rh] = big.rect, cx = rx + rw / 2, cy = ry + rh / 2 + .5; lay.dance = floor.filter(([x, y]) => sc.roomAt[y][x] === big.id).sort((a, b) => Math.hypot(a[0] - cx, a[1] - cy) - Math.hypot(b[0] - cx, b[1] - cy)).slice(0, 24); lay.cake ||= [cx, cy]; lay.room = big.rect; }
      lay.rooms = rooms.map(r => r.rect);
    } else {
      const hm = homeOf(P(ev.host)); const land = outdoorTiles(hm?.door, ev.where === 'pool' ? 12 : 9, g => OUTDOOR_OK.has(g));
      lay.mingle = clusters(land.sort((a, b) => Math.hypot(a[0] - hm.door[0], a[1] - hm.door[1]) - Math.hypot(b[0] - hm.door[0], b[1] - hm.door[1])).slice(0, 90), ev.id);
      if (ev.where === 'pool') lay.swim = outdoorTiles(hm?.door, 14, g => g === 'pool').filter((t, i) => i % 2 === 0);
      lay.cake = hm?.door ? [hm.door[0] + .5, hm.door[1] + 3] : null;
    }
    return (rt(ev).lay = lay);
  }
  // little groups of two or three on free floor, spread through the rooms, so people stand together and talk
  function clusters(tiles, seed) {
    const has = new Set(tiles.map(t => t.join(','))), used = new Set(), centres = [], out = [];
    const order = tiles.slice().sort((a, b) => strHash(a.join(',') + ':' + seed) - strHash(b.join(',') + ':' + seed));
    for (const [x, y] of order) { if (used.has(x + ',' + y) || centres.some(([cx, cy]) => Math.max(Math.abs(cx - x), Math.abs(cy - y)) < 3)) continue; centres.push([x, y]);
      const grp = [[x, y]]; for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [1, 1]]) { const k = (x + dx) + ',' + (y + dy); if (grp.length < 3 && has.has(k) && !used.has(k)) grp.push([x + dx, y + dy]); }
      for (const t of grp) { used.add(t.join(',')); out.push(t); } }
    return out;
  }
  // one guest's place in this phase
  function slotFor(ev, p) {
    const lay = layout(ev), list = coming(ev).filter(g => g.came || g.arriving).map(g => g.id), i = Math.max(0, list.indexOf(p.id)), ph = phaseOf(ev), k = kindOf(ev.kind), n = list.length;
    const pickT = (arr, j) => arr.length ? arr[j % arr.length] : null, seed = strHash(p.id + ev.id);
    const danceable = (D.danceable || []).includes(ev.music);
    const seat = G.games?.seatOf?.(ev, p.id, lay.table.length); /* GAMES: your seating plan */ if ((ph === 'dinner' || ph === 'lunch') && ev.where === 'in' && lay.table.length && (seat != null || i < lay.table.length)) { const t = lay.table[seat ?? i]; return { x: t[0], y: t[1], pose: 'sit', face: t[2], act: 'eat', far: !!t[3] }; }
    if ((ph === 'dinner' || ph === 'lunch') && ev.where !== 'in' && i < (lay.blankets || []).length) { const t = lay.blankets[i]; return { x: t[0], y: t[1], pose: 'sit', face: t[2] || 'down', act: 'eat' }; }
    if (ph === 'cake' && lay.cake) { const a = i / Math.max(1, n) * 6.283, r = 2 + (i % 2); const x = Math.round(lay.cake[0] + Math.cos(a) * r), y = Math.round(lay.cake[1] + Math.sin(a) * r * .7); const sc = G.scene(ev.where === 'in' ? ev.scene : world.map.id);
      if (sc?.solid[y]?.[x] === false) return { x, y, pose: 'stand', face: Math.abs(x - lay.cake[0]) > Math.abs(y - lay.cake[1]) ? (x > lay.cake[0] ? 'left' : 'right') : (y > lay.cake[1] ? 'up' : 'down'), act: 'drink' }; }
    if (ph === 'dance' && danceable && lay.dance.length && seed % 10 < 7) { const t = pickT(lay.dance, i); return { x: t[0], y: t[1], pose: 'dance', act: 'dance' }; }
    if (ph === 'swim' && lay.swim.length && seed % 10 < 5) { const t = pickT(lay.swim, i); return { x: t[0], y: t[1], pose: 'swim', act: 'swim' }; }
    if (ph !== 'arrive' && lay.seats.length && seed % 10 < 3) { const t = pickT(lay.seats, seed % 7); const taken = coming(ev).some(g => g.id !== p.id && P(g.id)?.goal?.x === t[0] && P(g.id)?.goal?.y === t[1]); if (!taken) return { x: t[0], y: t[1], pose: 'sit', face: t[2], act: 'drink' }; }
    const t = pickT(lay.mingle, i + (ph === 'arrive' ? 0 : 3 * Math.floor(n / 3 + 1))); return t ? { x: t[0], y: t[1], pose: 'stand', act: 'drink' } : null;
  }
  // guests at the party go where the party puts them (called before anyone's own day)
  function steer(p, force) {
    const ev = live(); if (!ev || p.playing || p.hold || p.follow || (p.approach && p.approach > performance.now())) return false;
    const g = ev.guests.find(x => x.id === p.id); if (!g || !g.comes || g.left || now() < g.arriveAt) return false;
    if (!g.arriving) g.arriving = 1;
    const s = slotFor(ev, p); if (!s) return false;
    const scId = ev.where === 'in' ? ev.scene : world.map.id, key = `host:${ev.id}:${phaseOf(ev)}:${s.x},${s.y}`;
    if (!force && p.goalKey === key && p.goal) return true;
    p.goalKey = key; p.goal = { scene: scId, x: s.x, y: s.y, pose: s.pose, face: s.face, act: s.act, place: 'host', far: s.far };
    if (p._hostDressed !== ev.id && !p.dressedByPlayer) { p._hostDressed = ev.id; p.occasion = ev.dress; dress(p, ev.dress === 'beach' && s.pose === 'swim' ? 'swim' : ev.dress, clock.season()); }
    if (s.pose === 'swim') p.wet = true;
    if (p.scene !== scId) {
      if (p.scene && p.scene === G.here()) { const route = G.routeTo?.(p.scene, scId); if (route?.length) { p.route = route; p.path = null; p.pose = 'stand'; return true; } }
      // arriving where you can see it: in by the front door, then across the room
      const e = scId === G.here() && ev.where === 'in' ? (G.edges[scId] || []).find(x => x.to === world.map.id) : null;
      if (e) { p.scene = scId; p.x = centre(e.tile[0]); p.y = centre(e.tile[1]) + 4; p.path = null; p.route = null; p.moving = false; p.transitUntil = 0; greet(ev, p); }
      else { p.scene = null; p.transitUntil = now() + 3 + (strHash(p.id) % 9); }
    } else p.path = null;
    if (!g.came) { g.came = 1; if (p.scene === G.here()) greet(ev, p); }
    return true;
  }
  function greet(ev, p) { if (p._greetEv === ev.id) return; p._greetEv = ev.id; setTimeout(() => { if (p.scene === G.here()) G.say(p, fill(pick(L.arrive || ['Hello!']), { name: me().short })); }, 1600 + Math.random() * 1500); }

  // ---- the rooms dressed for it: string lights, flowers, candles (and the dust sheet off the chandelier) ----
  function decorate(ev) {
    if (rt(ev).dec) return; const D2 = rt(ev).dec = { objs: [], lights: [], things: [], sheets: [] };
    const want = new Set(ev.decor || []);
    if (ev.where === 'in') {
      const sc = G.scene(ev.scene), lay = layout(ev); if (!sc) return;
      for (const o of sc.objects) { if (o.kind !== 'furniture') continue;
        if (o.t === 'chandelier' && o.f.sheet) { D2.sheets.push(o); o.f.sheet = false; o._sp = null; }
        const table = ['dining_table', 'coffee_table', 'side_table', 'console', 'table'].includes(o.t) && lay.rooms?.some(r => o.f.x >= r[0] && o.f.x < r[0] + r[2] && o.f.y >= r[1] && o.f.y < r[1] + r[3]);
        if (!table || o.f.lamp) continue; const add = [];
        if (want.has('flowers') && !(o.f.things || []).includes('flowers') && !o.f.flowers) add.push('flowers');
        if (want.has('candles') && ['dining_table', 'coffee_table', 'table', 'console'].includes(o.t)) add.push('candlestick');
        if (!add.length) continue; D2.things.push([o, o.f.things]); o.f.things = [...(o.f.things || []).slice(0, o.t === 'dining_table' ? 3 : 2), ...add]; o._sp = null;
        if (add.includes('candlestick')) { const Lt = { x: o.x + (o.f.w || 1) * TS / 2, y: o.y - 18, r: 30, c: [255, 196, 120], kind: 'candle' }; sc.lights.push(Lt); D2.lights.push([sc, Lt]); } }
      if (want.has('lights')) for (const r of lay.rooms || []) for (let x = r[0] + 1; x < r[0] + r[2]; x += 3) { const Lt = { x: x * TS, y: r[1] * TS - 6, r: 26, c: [255, 210, 150], kind: 'lamp', always: true }; sc.lights.push(Lt); D2.lights.push([sc, Lt]); }
    } else {
      const sc = G.outdoor, hm = homeOf(P(ev.host)), lay = layout(ev); if (!hm?.door) return;
      const put = p => { const o = addProp(sc, p); if (o) { D2.objs.push(o); const Lt = sc.lights[sc.lights.length - 1]; if (Lt && PROPLIGHT.has(p.t)) D2.lights.push([sc, Lt]); } return o; };
      if (want.has('lights')) { put({ t: 'string_lights', x: hm.door[0] - 4, y: hm.door[1] + 3, w: 8 }); put({ t: 'string_lights', x: hm.door[0] - 3, y: hm.door[1] + 7, w: 6 }); }
      if (want.has('candles')) for (const dx of [-5, 5]) put({ t: 'lantern', x: hm.door[0] + dx, y: hm.door[1] + 4 });
      if (want.has('flowers')) put({ t: 'urn', x: hm.door[0] + 2, y: hm.door[1] + 1 });
      if (ev.where === 'garden' || kindOf(ev.kind)?.seated) { lay.blankets = []; const spots = lay.mingle.slice(4, 40); for (let i = 0; i < Math.min(5, Math.ceil(coming(ev).length / 2)) && spots[i * 5]; i++) { const [x, y] = spots[i * 5]; put({ t: 'blanket', x, y }); lay.blankets.push([x, y, 'down'], [x + 1, y, 'down']); } }
      if (ev.where === 'pool') for (let i = 0; i < 3 && lay.swim[i * 4]; i++) { const [x, y] = lay.swim[i * 4 + 1] || lay.swim[i * 4]; put({ t: 'pool_float', x, y, c: ['#f2a0b8', '#f6e08a', '#9ad0e8'][i] }); }
    }
  }
  const PROPLIGHT = new Set(['string_lights', 'lantern']);
  function undecorate(ev) { const D2 = rt(ev).dec; if (!D2) return; rt(ev).dec = null;
    for (const o of D2.sheets) { o.f.sheet = true; o._sp = null; } for (const [o, th] of D2.things) { o.f.things = th; o._sp = null; }
    for (const [sc, Lt] of D2.lights) { const i = sc.lights.indexOf(Lt); if (i >= 0) sc.lights.splice(i, 1); }
    for (const o of D2.objs) { const sc = G.outdoor, i = sc.objects.indexOf(o); if (i >= 0) sc.objects.splice(i, 1); for (const k of Object.keys(sc.spots)) if (k.startsWith(o.t + '@') && k === `${o.t}@${o.p.x},${o.p.y}`) delete sc.spots[k]; } }
  // string lights along the walls, drawn crisp over the room (indoors; outdoors they're real props)
  function overlay(ctx, time, sc) {
    const ev = live(); if (!ev || ev.where !== 'in' || sc.id !== ev.scene || !(ev.decor || []).includes('lights')) return;
    const dk = clock.darkness(), t = time / 1000, lay = layout(ev);
    for (const r of lay.rooms || []) { const x0 = r[0] * TS + 4, x1 = (r[0] + r[2]) * TS - 4, y0 = r[1] * TS - 9, seg = 3 * TS;
      ctx.save(); ctx.strokeStyle = 'rgba(60,46,40,.55)'; ctx.lineWidth = .5; ctx.beginPath();
      for (let x = x0; x < x1; x += seg) { const xe = Math.min(x1, x + seg); ctx.moveTo(x, y0); ctx.quadraticCurveTo((x + xe) / 2, y0 + 6, xe, y0); } ctx.stroke();
      for (let x = x0; x < x1; x += seg) { const xe = Math.min(x1, x + seg); for (let k = 1; k < 6; k++) { const u = k / 6, bx = x + (xe - x) * u, by = y0 + 12 * u * (1 - u);
        const tw = .75 + Math.sin(t * 2.2 + bx * .7) * .25, a = (.55 + dk * .45) * tw; ctx.globalCompositeOperation = 'lighter';
        const G2 = ctx.createRadialGradient(bx, by + 1, 0, bx, by + 1, 4 + dk * 3); G2.addColorStop(0, `rgba(255,220,160,${.55 * a})`); G2.addColorStop(1, 'rgba(255,200,140,0)'); ctx.fillStyle = G2; ctx.fillRect(bx - 8, by - 7, 16, 16);
        ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = `rgba(255,240,205,${.75 + .25 * tw})`; ctx.beginPath(); ctx.arc(bx, by + 1, .9, 0, 7); ctx.fill(); } }
      ctx.restore(); }
  }

  // ---- the evening itself ----
  let last = state.time;
  function tick() {
    const m = me(); if (!m) return; const dm = state.time - last; if (dm >= 0 && dm < .5) return; last = state.time;
    for (const ev of H().events.slice()) {
      if (ev.state === 'done') continue; const k = kindOf(ev.kind) || {}, t = now(), mine = ev.host === m.id, vars = { what: lowerA(ev.n), name: m.short, time: G.when(ev.at).replace(/^today at /, '') };
      if (ev.state === 'planned') {
        if (mine && !ev.nudged && k.food && ev.food === 'cook' && !ev.dishes.length && t >= ev.at - 180 && t < ev.at) { ev.nudged = 1; G.ui.inner(fill(L.cookNudge || '', vars)); }
        if (mine && !ev.reminded && t >= ev.at - 60 && t < ev.at) { ev.reminded = 1; G.ui.toast(fill(pick(L.reminder || ['Your party is in an hour.']), vars), atVenue(ev) ? `${coming(ev).length} said yes.` : fill(L.notHome || '', vars)); }
        if (t >= ev.at) { if (t > ev.until) { finish(ev); continue; } ev.state = 'live'; rt(ev).lay = null; decorate(ev); if (mine && atVenue(ev)) G.ui.banner(ev.n, 'The first guests are on their way.'); for (const g of coming(ev)) { const p = P(g.id); if (p && !p.playing) p.goalKey = null; } }
        continue;
      }
      // live
      const ph = phaseOf(ev), present = atVenue(ev); if (present) ev.present += Math.max(0, Math.min(dm, 30)); ev.live += Math.max(0, Math.min(dm, 30));
      if (!rt(ev).dec) decorate(ev);
      if (ev.ph !== ph) { ev.ph = ph; onPhase(ev, ph, present && mine); }
      // nobody came home to host it: they wait an hour, then go
      if (!ev.present && t > ev.at + 75) { ev.noshow = 1; finish(ev); continue; }
      // the mood of the room drifts with the food, the drinks, the music, the dressing
      if (dm > 0) { const lift = (score(ev, true) - .5) * dm * .08; for (const g of coming(ev)) { const p = P(g.id); if (p && g.came && inParty(ev, p)) p.mood = clamp((p.mood ?? 60) + lift, 0, 100); } }
      // seated at the table: on the chairs (the far side mostly hidden behind it, as it would be)
      for (const g of coming(ev)) { const p = P(g.id), go = p?.goal; if (!p || p.moving || go?.place !== 'host' || p.pose !== 'sit' || p.scene !== go.scene || tileOf(p.x) !== go.x || tileOf(p.y - 4) !== go.y) continue;
        const want = centre(go.y) + 4 + (go.far ? 5 : go.face === 'left' || go.face === 'right' ? -3 : 0); if (Math.abs(p.y - want) > .5) p.y = want; }
      if (t >= ev.until || (ev.endNow && t >= ev.endNow)) finish(ev);
    }
  }
  function onPhase(ev, ph, show) {
    const here = coming(ev).map(g => P(g.id)).filter(p => p && inParty(ev, p) && !p.playing);
    for (const g of coming(ev)) { const p = P(g.id); if (p && !p.playing) p.goalKey = null; }
    if ((ph === 'dinner' || ph === 'lunch') && !ev.served) serve(ev, show, here);
    if (ph === 'mingle' && !ev.served && ev.food !== 'none' && now() - ev.at > 50) serve(ev, show, here);
    if (ph === 'cake' && show) cake(ev, here);
    if (ph === 'dance' && show && (D.danceable || []).includes(ev.music)) G.ui.inner(pick(['Somebody rolls back the rug. The floor fills.', 'The music comes up and the room starts to move.']));
    if (ph === 'swim' && show) G.ui.inner('Somebody goes in with their clothes on. Then everyone does.');
  }
  // the food comes out: what it's like, and what they say about it
  function foodQ(ev) { const n = Math.max(1, coming(ev).filter(g => g.came).length);
    if (ev.food === 'caterers') return D.catererQuality || .72; if (ev.food === 'none') return kindOf(ev.kind)?.food ? .1 : .5;
    if (!ev.dishes.length) return .12; const q = ev.dishes.reduce((s, d) => s + d.q, 0) / ev.dishes.length, enough = Math.min(1, ev.dishes.length * 4 / (n + 1)); return clamp(q * (.55 + .45 * enough), 0, 1); }
  function serve(ev, show, here) {
    ev.served = 1; const q = foodQ(ev), Lf = L.food || {}, m = me(); if (!show) return;
    if (ev.food !== 'none' && ev.dishes.length) G.ui.banner(kindOf(ev.kind)?.seated ? 'Dinner is served' : 'The food comes out', ev.dishes.map(d => d.name).slice(0, 3).join(' · '));
    else if (ev.food === 'caterers') G.ui.banner('The caterers bring it out', 'Silver trays, white jackets');
    const say = q > .68 ? Lf.good : q > .4 ? Lf.ok : ev.food === 'none' || !ev.dishes.length && ev.food === 'cook' ? Lf.none : Lf.bad;
    here.slice(0, 3).forEach((p, i) => setTimeout(() => { if (p.scene === G.here()) { G.say(p, fill(pick(say || ['Mm.']), { name: m.short })); if (q > .68) G.emote(p, 'heart', 2200); else if (q < .3) G.emote(p, 'dots', 2200); } }, 4000 + i * 4200));
  }
  function cake(ev, here) { ev.cake = 1; const lay = layout(ev); if (lay.cake) G.moment(centre(Math.floor(lay.cake[0])), centre(Math.floor(lay.cake[1])), 9000, 1.5);
    G.ui.banner('The cake', ev.forWho && P(ev.forWho) ? `Happy birthday, ${P(ev.forWho).short}` : 'Candles, everyone singing');
    here.forEach((p, i) => setTimeout(() => { if (i < 3) G.say(p, pick(L.cake || ['Happy birthday!'])); G.emote(p, 'heart', 2400); }, 1500 + i * 900));
    if (ev.forWho && P(ev.forWho) && !P(ev.forWho).playing) { G.social.bump(ev.forWho, ev.host, 10); G.memory?.note(ev.forWho, 'came', { place: 'the birthday you gave them' }); } }

  // ---- what the host can do during it (E, when nobody is in front of you) ----
  function hostMenu() {
    const ev = live(), m = me(); if (!ev || ev.host !== m.id || !atVenue(ev)) return false; const k = kindOf(ev.kind), opts = [];
    if (!ev.toast) opts.push({ t: 'Give a toast', f: () => toast(ev) });
    if (!ev.served && ev.food !== 'none') opts.push({ t: ev.dishes.length ? 'Bring out the food' : ev.food === 'caterers' ? 'Have the caterers bring it out' : 'Bring out… whatever there is', f: () => serve(ev, true, here(ev)) });
    if (k?.cake && !ev.cake) opts.push({ t: 'Bring out the cake', f: () => cake(ev, here(ev)) });
    if (G.danceHere?.() || (D.danceable || []).includes(ev.music)) opts.push({ t: 'Dance', f: () => G.danceNow?.() });
    opts.push({ t: 'Change the music…', f: () => G.ui.choose('The music', 'What should be playing?', (D.music || []).map(([id, n]) => ({ t: n + (id === ev.music ? ' (on now)' : ''), f: () => { ev.music = id; G.ui.inner(pick(['The needle drops.', 'The room changes key.'])); for (const g of coming(ev)) if (P(g.id) && !P(g.id).playing) P(g.id).goalKey = null; } }))) });
    opts.push({ t: 'Call it a night', f: () => { ev.endNow = now(); G.ui.inner('You turn up the lights. The universal signal.'); } });
    opts.push({ t: 'Never mind', f: () => {} });
    G.ui.choose(ev.n, `${here(ev).length} here · ${pickPhase(ev)}`, opts); return true;
  }
  const here = ev => coming(ev).map(g => P(g.id)).filter(p => p && inParty(ev, p) && !p.playing);
  const pickPhase = ev => ({ arrive: 'people are arriving', mingle: 'everyone is talking', dinner: 'everyone is at the table', lunch: 'everyone is at lunch', dance: 'the floor is full', swim: 'half of them are in the water', cake: 'the cake' }[phaseOf(ev)] || '');
  function toast(ev) {
    const m = me(), guests = here(ev), Lt = L.toast || {}, ch = sk('charm'), drunkish = m.drunk > 60, good = chance(clamp(.35 + ch * .065 - (drunkish ? .25 : 0) + (ev.present > 30 ? .05 : 0), .05, .97));
    ev.toast = good ? 'good' : 'ok'; m.pose = 'stand'; G.moment(m.x, m.y - 10, 7500, 1.75);
    G.say(m, pick(good ? Lt.good : Lt.ok)); practise('charm', 3);
    const near = guests.sort((a, b) => dist(a.x, a.y, m.x, m.y) - dist(b.x, b.y, m.x, m.y));
    setTimeout(() => { if (near[0]) G.pair(m, near[0], 'toast', 2800); near.slice(1, 4).forEach((p, i) => setTimeout(() => G.say(p, pick(Lt.heard || ['Cheers!'])), 300 + i * 700)); for (const p of near) { G.emote(p, good ? 'heart' : 'note', 2400); if (good) { G.social.bump(p.id, m.id, 3); p.mood = clamp((p.mood ?? 60) + 6, 0, 100); } } }, 2600);
    setTimeout(() => G.ui.inner(good ? 'Glasses up all round the room. Somebody wipes their eyes.' : 'A ripple of glasses. It\'ll do.'), 5200);
  }
  const practise = (id, n) => G.skills?.practise(id, n);

  // ---- the verdict ----
  function score(ev, during) {
    const k = kindOf(ev.kind) || {}, inv = ev.guests.length || 1, came = ev.guests.filter(g => g.came).length;
    const food = foodQ(ev), drinks = Math.min(1, ((D.drinks || []).find(d => d[0] === ev.drinks)?.[3] ?? .45) + (ev.drinks === 'cart' ? ev.mixed * .06 : ev.mixed * .02));
    const music = ev.music === k.music ? 1 : (D.danceable || []).includes(ev.music) === (D.danceable || []).includes(k.music) ? .78 : .5;
    const decor = .45 + (ev.decor || []).length * .18, moods = coming(ev).filter(g => g.came).map(g => P(g.id)?.mood ?? 60), mood = moods.length ? moods.reduce((a, b) => a + b, 0) / moods.length / 100 : .5;
    let s = (k.food ? food * .3 : food * .14) + drinks * .14 + music * .1 + decor * .1 + mood * (k.food ? .16 : .3) + Math.min(1, came / Math.max(3, inv * .8)) * .2;
    if (during) return s; // the room's mood, as it goes
    if (ev.toast === 'good') s += .06; if (ev.toast === 'ok') s += .01;
    s += Math.min(.08, ev.moments.length * .03) + Math.min(.06, ev.scenes.filter(x => x !== 'quarrel').length * .03) - ev.scenes.filter(x => x === 'quarrel').length * .03;
    s += G.games?.hostBonus?.(ev) || 0; // GAMES: the table you set, the seating plan
    s *= clamp(.35 + ev.present / Math.max(30, (ev.live || 1)) * .7, .35, 1);
    return clamp(s, 0, 1);
  }
  function finish(ev) {
    if (ev.state === 'done') return; ev.state = 'done'; undecorate(ev);
    const m = P(ev.host), k = kindOf(ev.kind) || {}, came = ev.guests.filter(g => g.came), s = ev.noshow ? 0 : score(ev), band = ev.noshow ? 'flop' : s < .38 ? 'flop' : s < .56 ? 'fine' : s < .74 ? 'lovely' : 'triumph';
    const what = lowerA(ev.n).replace(/^an? /, ''), vars = { name: m.short, what };
    for (const g of ev.guests) { const p = P(g.id); if (!p) continue; if (g.came && !p.playing) { p.goalKey = null; if (p.scene === G.here() && chance(.4)) G.say(p, pick(band === 'flop' ? L.leaveBad : L.leave)); } }
    for (const g of came) { G.social.bump(g.id, m.id, ev.noshow ? -6 : 1 + s * 9); G.memory?.note(g.id, ev.noshow ? 'stood_up' : 'came', { place: `your ${what}` }); }
    // the gossip: about the host, known to everyone who came (and it goes on from there)
    const gk = ev.noshow ? 'noshow' : ev.scenes.length && chance(.5) ? 'scene' : band;
    if (came.length) G.social.rumour(fill(pick(L.gossip?.[gk] || L.gossip?.[band] || ['{name} had people over']), vars), [m.id], came.map(g => g.id));
    // a name as a host
    const h = H(), drift = ev.noshow ? -8 : (s - .45) * 34 * Math.min(1, came.length / 4); h.rep = clamp(Math.round((h.rep + drift) * 10) / 10, 0, 100);
    h.past.push({ at: ev.at, n: ev.n, kind: ev.kind, band, s: Math.round(s * 100), came: came.length, asked: ev.guests.length }); prune();
    // a thank-you note in the morning, from whoever enjoyed it most
    const best = came.map(g => P(g.id)).filter(p => p && !p.playing).sort((a, b) => (b.mood ?? 0) - (a.mood ?? 0))[0];
    if (best && !ev.noshow && s >= .5) { const bestThing = ev.dishes[0]?.name?.replace(/^(a|an|the) /i, '').toLowerCase() || (ev.decor.includes('lights') ? 'lights' : 'music'); state.outbox ||= [];
      state.outbox.push({ due: clock.at(clock.day() + (clock.hour() >= 6 ? 1 : 0), 10 + Math.random()), to: m.id, n: { from: best.id, kind: 'note', mood: 'warm', text: `${fill(pick(L.thanks || ['Thank you for last night.']), { best: bestThing })}\n— ${best.short}` } }); }
    ev.result = { band, s, came: came.map(g => g.id), asked: ev.guests.length, food: foodQ(ev), rep: h.rep };
    G.state.flags['hosted_' + ev.kind] = 1; G.state.flags.hosted = (G.state.flags.hosted || 0) + 1;
    if (ev.host === me().id) setTimeout(() => G.hostVerdict?.(ev), atVenue(ev) ? 2200 : 300);
  }
  const lowerA = n => n.charAt(0).toLowerCase() + n.slice(1);
  const repWord = (p = me()) => { const r = H().rep, T = p?.sex === 'm' ? L.repM || L.rep : L.rep; let w = ''; for (const [v, t] of T || []) if (r >= v) w = t; return w; };

  // ---- the kitchen: what you cook on the day goes on the table ----
  const forParty = () => { const ev = live() || next(); if (!ev || ev.host !== me().id || ev.food !== 'cook' && ev.food !== 'none') return null; if (!live() && ev.at - now() > 600) return null; const hm = homeOf(me()); return hm?.floors.includes(G.here()) ? ev : null; };
  function addDish(d) { const ev = forParty(); if (!ev) return false; if (ev.food === 'none') ev.food = 'cook'; ev.dishes.push({ name: d.name, q: clamp(d.q, 0, 1) }); if (ev.dishes.length > 8) ev.dishes.shift(); G.ui.toast('Set aside for the party', `${d.name} · ${ev.dishes.length} dish${ev.dishes.length > 1 ? 'es' : ''} so far`); return true; }

  // ---- the music at your own party, whatever you put on ----
  function soundState(s) { const ev = live(); if (!ev || !atVenue(ev, me())) return s; return { ...s, hostMusic: ev.music }; }
  for (const [id] of D.music || []) (world.sound ||= {}).music?.unshift({ when: { hostMusic: id }, style: id, level: .9 });

  // a scene between two people at your party, or a moment (the piano, the dance floor): part of the night's story
  const onScene = v => { const ev = live(); if (ev && atVenue(ev)) ev.scenes.push(v?.kind || 'scene'); };
  const noteMoment = k => { const ev = live(); if (ev && atVenue(ev)) ev.moments.push(k); };
  const noteDrinks = () => { const ev = live(); if (ev && atVenue(ev)) ev.mixed = Math.min(4, (ev.mixed || 0) + 1); };

  return { kinds, times, invitable, cost, plan, live, next, coming, replied, phaseOf, atVenue, steer, overlay, tick, hostMenu, addDish, forParty, soundState, onScene, noteMoment, noteDrinks, repWord, rep: () => H().rep, past: () => H().past, kindOf, homeOf, H, finish, layout }; // layout: GAMES (the seating plan)
}
