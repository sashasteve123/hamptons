// NIGHTS: the big summer nights as events, not only things to watch. The set pieces stay drama.js's calendar (the
// invitation the morning before, the dress code, the arrival lines, the beats); this gives each of them, from world.nights:
//  - a build-up: a card days ahead, who's going with whom as gossip, people talking about it, "Go together?" in conversation,
//    and the afternoon's thought about what to wear (GLAM's "Change first?" still stops you at the door)
//  - the cast arriving in character, at their own hours, with their companions, standing where they would (`decide` hook),
//    and a crowd of the town at the right hours; phases move everyone (into the pews, onto the field for the divots, the dance)
//  - things to do there: E with nothing in front of you opens the night's own menu, and the night's things can be tapped
//    (the bar, the milliner's table, the race committee, the champagne tower, the photographer, the lectern)
//  - the polo (ponies at the gallop, a ball, half-time divots, hats and the hat contest, standing with someone), the regatta
//    (boats round the course in the afternoon, crewing for a skipper you know through G.feel.race, watching from the wharf and
//    cheering a boat, lanterns and the pier after dark), the Benefit (lots on an easel, real bidding against rivals with their
//    own money, what you win delivered home or to your bag, and everyone noticing), the White Party (the champagne tower, the
//    photographer), the Fourth (a picnic spot claimed before dark, your blanket, sparklers, the fireworks with someone, the sea)
//  - being noticed: who you came with and who you stood beside become rumours, memories, a smile or a closed face
// Joins through hooks only (decide, decided, tick, draw, overlay, act, hint via G.nights.label, use, talkMenu). World-agnostic.
// Saved in state.nights = { go: { key: id }, sent: { tag: 1 }, n: { key: {...the night's own...} }, hat: { personId: hat } }.
import { TS, clamp, pick, fill, strHash, hash, chance } from '../core/util.js';
import { centre } from '../world/path.js';
import { dress, outfitFor } from './people.js';
import * as R from '../render/nights.js';
import { drawSailboat, drawMark } from '../render/vehicles.js';
import { makeNightsUI } from '../ui/nights.js';

export function makeNights(G) {
  const { world, state, clock } = G, NT = world.nights || {}, DR = world.drama || {}, OUT = world.map.id, ui = G.ui, pnow = () => performance.now();
  const S = () => { const s = (state.nights ||= {}); s.go ||= {}; s.sent ||= {}; s.n ||= {}; s.hat ||= {}; return s; };
  const P = id => G.people[id], me = () => G.me(), rel = (a, b) => G.social.rel(a, b);
  const cal = (DR.calendar || []).filter(e => NT[e.id]);
  const placeOf = e => G.places[e.place], sceneOf = e => placeOf(e)?.scene, outdoor = e => !!G.scene(sceneOf(e))?.outdoor;
  const dayIdx = () => clock.dayIndex(), seasonIdx = d => Math.floor(d / clock.seasonLength);
  const keyOf = (e, d) => `${clock.seasonOn(d)}:${e.id}:${seasonIdx(d)}`;
  const isDay = (e, d) => (!e.season || clock.seasonOn(d) === e.season) && (d % clock.seasonLength) + 1 === e.day && !state.seasonOverride;
  const startOf = e => NT[e.id].early ?? e.from ?? 19;
  const N_ = key => (S().n[key] ||= {});
  const vars0 = () => ({ name: me()?.short || '' });
  const sayIn = (t, o) => t && ui.inner(fill(t, vars0()), o);
  const hh = h => { const H = Math.floor(h % 24), m = Math.round((h % 1) * 60); return `${((H + 11) % 12) + 1}${m ? ':' + String(m).padStart(2, '0') : ''}${H < 12 ? 'am' : 'pm'}`; };

  // ---- what's on now: the night whose window holds this hour (a night past midnight is still that night's) ----
  let liveC = null, liveT = -1;
  function live() {
    const t = Math.floor(clock.time); if (t === liveT) return liveC; liveT = t; liveC = null;
    const h0 = clock.hour(), late = h0 < 6, d = dayIdx() - (late ? 1 : 0), h = late ? h0 + 24 : h0;
    for (const e of cal) { if (!isDay(e, d)) continue; const n = NT[e.id]; if (h < startOf(e) || h > (e.to ?? 27)) continue;
      liveC = { e, n, id: e.id, kind: n.kind || e.id, key: keyOf(e, d), d, h, scene: sceneOf(e), out: outdoor(e) }; break; }
    return liveC;
  }
  // being there: indoors, the scene; outdoors, near the place (its `near` [x, y, r], else its spots)
  const nearOf = e => { const n = NT[e.id]; if (n?.near) return n.near; const sp = (placeOf(e)?.spots || []).filter(Array.isArray); if (!sp.length) return null; const x = sp.reduce((a, s) => a + s[0], 0) / sp.length, y = sp.reduce((a, s) => a + s[1], 0) / sp.length; return [x, y, 16]; };
  function near(e, p = me()) { if (!p || p.scene !== sceneOf(e)) return false; if (!G.scene(p.scene)?.outdoor) return true; const n = nearOf(e); if (!n) return true; return Math.hypot(p.x / TS - n[0], p.y / TS - n[1]) <= n[2]; }
  const there = L => !!L && near(L.e);
  const sheltering = L => L?.out && G.drama?.shelter?.();

  // ---- the daytime set pieces aren't tonight's party: once the polo is over, the evening's party takes the place ----
  for (const e of cal) { if (!NT[e.id].day) continue; const sp = (world.events.special || []).find(s => s.name === e.name); if (!sp) continue;
    Object.defineProperty(sp, 'dayOfSeason', { enumerable: true, configurable: true, get: () => (clock.dayOfSeason() === e.day && (!e.season || clock.season() === e.season) && clock.hour() >= (e.to ?? 18) ? -1 : e.day) }); }
  // the memories the nights leave, in people's words
  { const M = (world.lines.memory ||= {}); for (const n of Object.values(NT)) for (const k in n.memory || {}) M[k] ||= n.memory[k]; }

  // =====================================================================================================================
  // WHO COMES, WHEN, WHERE THEY STAND
  // =====================================================================================================================
  const zoneTiles = new Map(); // key+zone -> [[x, y, pose, face]] (checked against the scene: never inside anything solid)
  function tilesOf(L, zone) {
    const k = L.scene + ':' + L.id + ':' + zone; let t = zoneTiles.get(k); if (t) return t; const sc = G.scene(L.scene), raw = L.n.zones?.[zone] || [];
    t = raw.map(s => (typeof s === 'string' ? sc?.spots?.[s] : s)).filter(Boolean).map(([x, y, pose, face]) => { const [fx, fy] = free(sc, x, y, pose === 'sit'); return [fx, fy, pose || 'stand', face]; });
    zoneTiles.set(k, t); return t; }
  function free(sc, x, y, sit) { if (!sc) return [x, y]; const ok = (a, b) => sc.solid[Math.floor(b)]?.[Math.floor(a)] === false; if (sit || ok(x, y)) return [x, y];
    for (let r = 1; r < 4; r++) for (const [dx, dy] of [[0, r], [-r, 0], [r, 0], [0, -r], [r, r], [-r, r]]) if (ok(x + dx, y + dy)) return [x + dx, y + dy]; return [x, y]; }
  // the roster: the night's guests (with their companions) and a crowd from the town
  const rosters = new Map();
  function roster(L) {
    let r = rosters.get(L.key); if (r) return r; r = new Map(); const n = L.n;
    for (const g of n.guests || []) { if (g.at == null) continue; r.set(g.id, { ...g, lead: null }); (g.with || []).forEach((w, i) => { if (!r.has(w)) r.set(w, { ...g, id: w, role: null, lead: g.id, i: i + 1, hat: (n.guests.find(x => x.id === w && x.at == null) || {}).hat }); }); }
    for (const g of n.guests || []) if (g.at == null && r.has(g.id) && g.hat) r.get(g.id).hat = g.hat; // a hat given on its own line
    for (const b of n.blankets || []) b.who.forEach((id, i) => { if (!r.has(id)) r.set(id, { id, at: b.at, leave: (L.e.to ?? 26) - .3, zone: 'blankets', lead: null, i }); }); // the Fourth: the cast on their own blankets
    const C = n.crowd; if (C) for (const p of Object.values(G.people)) { if (p.core || r.has(p.id) || p.extra || !(C.roles || []).includes(p.def.role) || (p.def.age || 30) < 18) continue; const u = hash(strHash(p.id), seasonIdx(L.d), 7); if (u > (C.share ?? .3)) continue;
      const at = startOf(L.e) + hash(strHash(p.id), 3, seasonIdx(L.d)) * 1.4, stay = 1.6 + hash(strHash(p.id), 5, 2) * 2.6; r.set(p.id, { id: p.id, at, leave: Math.min((L.e.to ?? 26) - .1, at + stay), zone: C.zone || firstZone(n), crowd: true, hat: C.hat && p.def.look?.sex === 'f' && u < .2 ? ['wide', ['#efe3c8', '#f4f0e6', '#e8c0c8', '#c8d8e8'][strHash(p.id) % 4]] : C.hat && u < .12 ? ['panama', '#efe6d2'] : null }); }
    rosters.set(L.key, r); if (rosters.size > 6) rosters.delete(rosters.keys().next().value); return r; }
  const firstZone = n => Object.keys(n.zones || {})[0];
  const phaseOf = L => (L.n.phases || []).find(ph => L.h >= ph.from && L.h < ph.to) || null;
  // a slot in a zone: a stable tile per person, not one somebody else has; companions stand beside their lead
  const taken = new Map(); // key:zone -> Map(tileIndex -> id)
  function slot(L, zone, id, near0) {
    const tiles = tilesOf(L, zone); if (!tiles.length) return null; const k = L.key + ':' + zone, m = taken.get(k) || new Map(); taken.set(k, m);
    for (const [i, who] of m) if (who === id) return tiles[i];
    for (const [i, who] of [...m]) { const q = P(who); if (!q || ((q.goalKey?.indexOf('night:') !== 0 || !q.goalKey.includes(':' + zone + ':')) && q.nightSlot !== k)) m.delete(i); } // let go of slots nobody stands in
    let start = near0 != null ? near0 : strHash(id + L.key) % tiles.length;
    for (let j = 0; j < tiles.length; j++) { const i = (start + j) % tiles.length; if (!m.has(i) && !sitsThere(L, id, tiles[i])) { m.set(i, id); return tiles[i]; } }
    const t = tiles[strHash(id) % tiles.length], sc = G.scene(L.scene), [x, y] = free(sc, t[0] + (strHash(id) % 3) - 1, t[1] + ((strHash(id) >> 3) % 2)); return [x, y, t[2] === 'sit' ? 'stand' : t[2], t[3]]; // a crowd fills round it
  }
  // SENSE: someone not on the list (come by their own routine) already has that tile
  const sitsThere = (L, id, t) => Object.values(G.people).some(q => q.id !== id && !q.playing && q.goal?.scene === L.scene && Math.abs(q.goal.x - t[0]) < .6 && Math.abs(q.goal.y - t[1]) < .6); // (or is on the way to it)
  // SENSE: a companion sits beside their lead: that seat (or the other side) claimed like any slot, else a slot of their own
  function besideLead(L, zone, id, lt, dx) { const tiles = tilesOf(L, zone), k = L.key + ':' + zone, m = taken.get(k) || new Map(); taken.set(k, m);
    for (const [i, who] of m) if (who === id) return tiles[i];
    for (const d of [dx, -dx]) { const i = tiles.findIndex(q => q[0] === lt[0] + d && q[1] === lt[1]); if (i >= 0 && !m.has(i) && !sitsThere(L, id, tiles[i])) { m.set(i, id); return tiles[i]; } }
    return null; }
  function goalFor(L, p, g) {
    const n = L.n, ph = phaseOf(L), h = L.h; let zone = g.zone, pose = null, face = null, act = 'chat';
    if (g.role === 'photographer') zone = g.zone;
    else if (g.role === 'auctioneer' && ph?.zone === 'pews') zone = 'lectern';
    else if (g.role === 'host' && ph?.zone === 'pews') zone = g.seat || 'front';
    else if (g.role === 'player' && L.kind === 'polo') zone = h >= (n.chukkas?.at(-1)?.[1] ?? 17) + .05 ? g.after || 'tent' : 'lines';
    else if (g.role === 'skipper' && L.kind === 'regatta' && h < (n.finish ?? 17.5) + .2) zone = 'slip';
    else if (ph?.all || (ph && ph.zone !== 'blankets' && ['pews', 'field', 'stage', 'dance', 'docks', 'water', 'tent'].includes(ph.zone))) zone = ph.zone;
    if (ph?.zone === 'water' && hash(strHash(p.id), 9, 1) > .35) zone = g.zone; // only some run into the sea
    if (L.kind === 'garden' && g.role === 'host' && h >= (n.tower?.pourAt ?? 21.4) - .15 && h < (n.tower?.pourAt ?? 21.4) + .4) zone = 'tower';
    if (ph?.act) act = ph.act;
    // the Fourth: everyone on their own blanket
    if (L.kind === 'picnic' && (zone === 'blankets' || zone === 'sand' || !ph || ph.zone === 'blankets')) { const b = blanketOf(L, p.id); if (b) { const off = [[-.6, -.2], [.6, -.2], [0, .45], [-.9, .4]][b.k % 4]; return { x: b.at[0] + off[0], y: b.at[1] + off[1], pose: 'sit', face: 'down', zone: 'blanket' + b.i, act: 'chat' }; } zone = 'sand'; }
    if (n.zones?.[zone] == null) zone = firstZone(n);
    let t; if (g.lead && P(g.lead)) { const lt = slot(L, zone, g.lead); if (lt) { const sc = G.scene(L.scene), dx = g.i % 2 ? 1 : -1;
      if (lt[2] === 'sit') t = besideLead(L, zone, p.id, lt, dx); // SENSE: the seat beside their lead, if it is free (two never share a seat)
      else { const [x, y] = free(sc, lt[0] + dx, lt[1]); t = [x, y, lt[2], lt[3]]; } } }
    t ||= slot(L, zone, p.id); if (!t) return null;
    pose = t[2] || 'stand'; face = t[3] || null;
    if (!face && L.n.face) face = L.n.face; if (!face) face = L.kind === 'polo' ? 'up' : L.kind === 'regatta' ? 'up' : null;
    return { x: t[0], y: t[1], pose, face, zone, act };
  }
  function steer(p, force) {
    const L = live(); if (!L || p.playing || p.hold || p.follow || (p.approach && p.approach > pnow()) || G.planFor?.(p.id) || sheltering(L)) return false;
    if (G.host?.live?.()?.guests?.some(g => g.id === p.id && g.comes)) return false;
    const g = roster(L).get(p.id); if (!g) { const s = S().n[L.key]; if (s?.onBlanket?.includes(p.id) && L.kind === 'picnic') return steerOn(L, p, { id: p.id, zone: 'sand', at: 0, leave: 99 }); return false; }
    if (L.h < g.at || L.h > g.leave) return false;
    if (g.crowd) { const r = G.routineNow(p); if (/work|lifeguard|sleep|shoot/.test(r.act)) return false; }
    // the cast on the list come: an afternoon off for the polo is part of the summer
    // the regatta: a skipper is out on the water for the race (aboard, off the map), and back at the dock after
    if (g.role === 'skipper' && L.h >= (L.n.start ?? 16.25) - .05 && L.h < (L.n.finish ?? 17.5) + .1) { if (p.scene) { p.scene = null; p.path = null; p.moving = false; } p.transitUntil = clock.time + Math.max(5, ((L.n.finish ?? 17.5) + .1 - L.h) * 60); const gl = goalFor(L, p, { ...g, zone: 'docks', role: null }); if (gl) { p.goal = { scene: L.scene, x: gl.x, y: gl.y, pose: 'stand', face: 'up', act: 'chat', place: L.e.place }; p.goalKey = 'night:race'; } return true; }
    return steerOn(L, p, g, force);
  }
  function steerOn(L, p, g, force) {
    const gl = goalFor(L, p, g); if (!gl) return false; const key = `night:${L.id}:${gl.zone}:${gl.x},${gl.y}`;
    // dressed for it: the night's code (white for the White Party), else the evening or the day
    const want = L.e.dress === 'white' ? 'white' : L.e.dress || (L.n.day ? 'day' : L.h >= 19 ? 'night' : 'day');
    if (!p.dressedByPlayer && p.nightDress !== L.key) { p.nightDress = L.key; dressFor(p, want); }
    if (!force && p.goalKey === key && p.goal) return true;
    p.goalKey = key; p.goal = { scene: L.scene, x: gl.x, y: gl.y, pose: gl.pose, face: gl.face, act: gl.act, place: L.e.place };
    if (p.scene !== L.scene) { if (p.scene && p.scene === G.here()) { const route = G.routeTo?.(p.scene, L.scene); if (route?.length) { p.route = route; p.path = null; p.pose = 'stand'; return true; } }
      p.scene = null; p.transitUntil = clock.time + 4 + (strHash(p.id + L.key) % 10) + (g.i || 0) * .2; // companions arrive together
      if (g.lead) { const lp = P(g.lead); if (lp && !lp.scene) p.transitUntil = lp.transitUntil; } }
    else p.path = null;
    return true;
  }
  const lum = c => { const n = parseInt(String(c).slice(1), 16); return isNaN(n) ? 0 : ((n >> 16 & 255) * .3 + (n >> 8 & 255) * .59 + (n & 255) * .11) / 255; };
  const isWhite = o => (o?.layers || []).filter(l => l.c && !['shoes', 'face', 'neck', 'earrings', 'wrist', 'hand'].includes(l.k)).every(l => lum(l.c) > .78);
  function dressFor(p, want) { const se = clock.season();
    if (want === 'white') { const w = (G.wardrobe(p) || []).filter(o => isWhite(o) && !(o.for || []).includes('swim') && !(o.for || []).includes('sleep')); const best = w.find(o => (o.for || []).some(t => t === 'night' || t === 'formal')) || w[0]; if (best) { p.outfit = best.id; p.occasion = 'night'; return; } want = 'night'; }
    if (want === 'formal') { const ok = o => !o.season || o.season === 'all' || o.season === se || (se !== 'winter' && o.season !== 'winter'), w = (G.wardrobe(p) || []).filter(o => (o.for || []).includes('formal') && (o.for || []).includes('night') && ok(o)); // black tie at night: not the seersucker
      if (w.length) { p.outfit = w[strHash(p.id) % w.length].id; p.occasion = 'formal'; p.wet = false; return; } }
    const has = w => (G.wardrobe(p) || []).some(o => (o.for || []).includes(w)); // black tie, else the best they have for an evening
    for (const w of want === 'formal' ? ['formal', 'night'] : [want]) if (has(w) && outfitFor(p, w, se)) { p.occasion = w; dress(p, w, se); return; } }

  // =====================================================================================================================
  // THE BUILD-UP: a card days ahead, who's going with whom, talk, "go together?", what to wear
  // =====================================================================================================================
  function upcoming(maxDays) { const out = [], d0 = dayIdx(); for (let k = 0; k <= maxDays; k++) for (const e of cal) if (isDay(e, d0 + k)) out.push({ e, n: NT[e.id], d: d0 + k, key: keyOf(e, d0 + k), inDays: k }); return out; }
  // a card whose day came before the game began (a new game starts the day before the night): it comes on the first day,
  // before the night's own invitation (drama.js waits for it: `cardFirst`). Old saves have no `born`, and never miss one.
  const bornDay = () => (state.born == null ? null : Math.floor(state.born / 1440));
  const missed = u => { const b = bornDay(); return b != null && dayIdx() === b && !!u.n.ahead && u.inDays >= 1 && u.inDays < u.n.ahead.days && u.d - u.n.ahead.days < b; };
  const cardFirst = id => upcoming(3).some(u => u.e.id === id && missed(u) && !S().sent['ahead:' + u.key]);
  function buildUp() {
    const s = S(), m = me(), h = clock.hour(); if (!m) return;
    for (const u of upcoming(3)) { const { e, n, key, inDays } = u;
      if (n.ahead && (inDays === n.ahead.days || missed(u)) && h >= 10 && !s.sent['ahead:' + key] && !G.drama?.postWaits?.()) { s.sent['ahead:' + key] = 1; G.notes?.deliver(m.id, { from: n.ahead.from || null, kind: 'note', text: fill(n.ahead.text, vars0()), anon: !n.ahead.from }); }
      if (inDays <= 2 && inDays >= 1 && h >= 9 && !s.sent['pairs:' + key] && n.buzz?.pairs) { s.sent['pairs:' + key] = 1; // who's going with whom, as gossip
        for (const g of (n.guests || []).filter(g => g.with?.length && g.at != null).slice(0, 4)) { const a = P(g.id), b = P(g.with[0]); if (!a || !b) continue; const knows = (world.characters || []).map(c => c.id).filter(id => id !== a.id && id !== b.id && strHash(id + key) % 3 === 0);
          G.social.rumour(fill(pick(n.buzz.pairs), { a: a.short, b: b.short, night: n.name }), [a.id, b.id], knows); } }
    }
    // the afternoon's thought, at home, a few hours before: what to wear
    const L0 = upcoming(0).find(u => u.n.wear && !s.sent['wear:' + u.key]); if (L0 && G.atHome?.(m) && h >= startOf(L0.e) - 4 && h < startOf(L0.e) - .4 && !ui.blocking() && (!G.calm || G.calm.ok('overheard', 3000))) { s.sent['wear:' + L0.key] = 1; sayIn(L0.n.wear.text); }
    // going together: they find you there; if you never come, they mind
    for (const key in s.go) { const [se, id] = key.split(':'), e = cal.find(x => x.id === id), L = live(); if (!e) { delete s.go[key]; continue; }
      if (L?.key === key && there(L)) { const p = P(s.go[key]); if (p && (!p.follow || p.follow === m.id) && !p.playing && p.scene === m.scene && !s.sent['met:' + key]) { s.sent['met:' + key] = 1; p.follow = m.id; p.goalKey = null; G.emote(p, 'heart', 2200); sayIn(fill(pick(NT_T().found || ['{who} finds you.']), { who: p.short })); noticed(p, 'came', L); } }
      else if (L?.key === key && L.h > startOf(e) + 1.6 && !s.sent['met:' + key] && !there(L) && !s.sent['stood:' + key]) { s.sent['stood:' + key] = 1; const p = P(s.go[key]); if (p) { G.social.bump(p.id, m.id, -6, -2); G.memory?.note(p.id, 'stood_up', { place: NT[id].name }); G.notes?.deliver(m.id, { from: p.id, kind: 'note', mood: 'cool', text: `${fill(NT_T().stoodUp || '', { night: NT[id].name, name: m.short })}\n— ${p.short}` }); } }
      if (!L && !upcoming(3).some(u => u.key === key)) { const p = P(s.go[key]); if (p && p.follow === m.id && s.sent['met:' + key]) p.follow = null; delete s.go[key]; } }
  }
  const NT_T = () => NT.together || {};
  // conversation: the coming night comes up, and you can ask them to go with you
  G.on('talkMenu', c => {
    const { npc } = c, ch = c.choices || []; if (!npc || npc.playing || npc.extra) return; const main = ch.some(x => x.t === 'Goodbye') && ch.some(x => x.t === 'Chat') && !ch.some(x => x.t === 'Hang up'); if (!main) return;
    const m = me(), s = S(), next = upcoming(3).find(u => u.inDays > 0 || clock.hour() < startOf(u.e)); if (!next) return;
    // their word about it, now and then, once a night each
    const bk = 'buzz:' + next.key + ':' + npc.id; if (!s.sent[bk] && npc.def.core && chance(.3) && next.n.buzz?.lines?.length && (!G.voice?.room || G.voice.room(c))) { /* SPEECH: at a hello with room for it */ s.sent[bk] = 1; const w = roster0(next).get(npc.id), wth = w?.with?.[0] ? P(w.with[0])?.short : w?.lead ? P(w.lead)?.short : null;
      const line = wth && chance(.5) ? fill(pick(['I\'m going with {with}. Don\'t make a face.', '{with} and I are going together. It was decided for us, I think.', 'I\'m going. With {with}. You\'ll be there?']), { with: wth }) : fill(pick(next.n.buzz.lines), { name: m.short }); c.lines = [...(c.lines || []), line]; }
    if (s.go[next.key] || (npc.def.age || 30) < 18) return;
    const i = ch.findIndex(x => x.t === 'Make a plan…'); if (i < 0) return;
    const ask = fill(NT_T().ask || 'Go to {night} together?', { night: next.n.name });
    c.choices = [...ch.slice(0, i + 1), { t: ask, f: () => goTogether(npc, next) }, ...ch.slice(i + 1)];
  }, { priority: 12, name: 'nights:talk' });
  const roster0 = u => { const r = new Map(); for (const g of u.n.guests || []) { if (g.at == null) continue; r.set(g.id, g); (g.with || []).forEach(w => r.set(w, { ...g, id: w, with: [], lead: g.id })); } return r; };
  function goTogether(npc, u) {
    const m = me(), R = rel(npc.id, m.id), T = NT_T(), g = roster0(u).get(npc.id), other = g?.with?.[0] || g?.lead, wth = other && other !== m.id ? P(other) : null;
    if (wth && R.r < 45) return G.ui.converse(npc, 'smile', [fill(pick(T.taken || ['I\'m going with {with}.']), { with: wth.short })], [{ t: 'Another time', f: () => G.ui.close() }]);
    if (R.f + R.r < 20) return G.ui.converse(npc, 'neutral', [pick(T.no || ['Not this one.'])], [{ t: 'Never mind', f: () => G.ui.close() }]);
    S().go[u.key] = npc.id; G.social.bump(npc.id, m.id, 3, R.r >= 20 ? 2 : 0); G.emote(npc, 'heart', 2200);
    G.social.rumour(fill(T.rumour || '{a} is going to {night} with {b}', { a: m.short, b: npc.short, night: u.n.name }), [m.id, npc.id], G.peopleHere().filter(p => p !== m && p !== npc).map(p => p.id).concat(npc.id));
    G.friends?.shared?.(npc, 'plan', true);
    G.ui.converse(npc, 'smile', [pick(T.yes || ['Yes.'])], [{ t: 'It\'s a date. Of sorts', f: () => G.ui.close() }]);
  }

  // =====================================================================================================================
  // BEING NOTICED: who you came with, who you stood beside
  // =====================================================================================================================
  function noticed(other, kind, L) {
    const m = me(), T = NT.noticed || {}, night = L?.n?.name || 'the party', witnesses = G.peopleHere().filter(p => p !== m && p !== other && !p.extra && Math.hypot(p.x - m.x, p.y - m.y) < 12 * TS);
    G.social.bump(other.id, m.id, 3, 0); G.memory?.note(other.id, 'evening', { place: night });
    G.social.rumour(fill(pick(T[kind] || T.stood || ['{a} and {b} at {night}']), { a: m.short, b: other.short, night }), [m.id, other.id], witnesses.map(p => p.id).concat(other.id));
    let k = 0; for (const w of witnesses) { if (k >= 2) break; const A = rel(w.id, other.id), B = rel(w.id, m.id);
      if (A.f <= -20 || (G.social.partnerOf?.(w.id) === other.id && kind === 'came')) { G.emote(w, 'cross', 2200); G.social.bump(w.id, m.id, -2, 0); if (!k) setTimeout(() => sayIn(fill(pick(T.minds || ['']), { who: w.short, their: w.def.look?.sex === 'm' ? 'his' : 'her' })), 1800); k++; }
      else if (A.f >= 40 && B.f >= 40) { G.emote(w, 'heart', 2200); if (!k) setTimeout(() => sayIn(fill(pick(T.pleased || ['']), { who: w.short })), 1800); k++; } }
    if (rel(other.id, m.id).r >= 20 || rel(m.id, other.id).r >= 20) G.romance?.seen?.(other, kind === 'came' ? 'date' : 'walk');
    G.friends?.shared?.(other, kind === 'came' ? 'night' : 'stood');
  }
  const cap1 = s => (s ? s[0].toUpperCase() + s.slice(1) : s);

  // =====================================================================================================================
  // THINGS ON THE GROUND (tappable, drawn by the draw hook), AND THE NIGHT'S OWN MENU
  // =====================================================================================================================
  let laid = null, objs = [];
  function lay(L) {
    const want = L && (L.scene === G.here()) ? L.key + ':' + L.scene : null; if (laid === want) return; unlay(); laid = want; if (!want) return; const sc = G.scene(L.scene), n = L.n;
    const put = (x, y, name, kind, extra = {}) => { const o = { kind: 'prop', t: 'nights', hidden: true, p: { name, desc: extra.desc || '' }, name, desc: extra.desc || '', x: x * TS, y: y * TS, z: y * TS, nights: kind, _sc: L.scene, ...extra }; sc.objects.push(o); objs.push(o); return o; };
    if (L.kind === 'polo') { put(54.5, 68.6, 'The bar under the tent', 'bar'); put(57.6, 68.6, n.hats?.shop || 'The milliner\'s table', 'milliner'); }
    if (L.kind === 'regatta') put(53.5, 3.4, 'The race committee', 'committee');
    if (L.kind === 'auction') { put(8.5, 5.0, 'The auctioneer\'s lectern', 'lectern'); put(11.5, 4.0, 'The lot on the easel', 'easel'); }
    if (L.kind === 'garden' && n.tower) { put(n.tower.at[0], n.tower.at[1], n.tower.name, 'tower', { desc: n.tower.desc }); const ph = (n.zones?.photo || [])[0]; if (ph) put(ph[0] + 1.4, ph[1] + .9, 'The photographer', 'photo'); }
  }
  function unlay() { for (const o of objs) { const sc = G.scene(o._sc), i = sc ? sc.objects.indexOf(o) : -1; if (i >= 0) sc.objects.splice(i, 1); } objs = []; laid = null; }
  const U = makeNightsUI(G, { live, S, N_, near });
  // a tap on one of them
  function claim(o, labelOnly) { const k = o.nights || o.obj?.nights; if (!k) return false; const L = live(); if (!L) return false; if (labelOnly) return labelOf(L, k);
    if (k === 'bar') act.drink(L); else if (k === 'milliner') act.hat(L); else if (k === 'committee') act.regatta(L); else if (k === 'lectern' || k === 'easel') act.catalogue(L); else if (k === 'tower') act.tower(L); else if (k === 'photo') act.photo(L); return true; }
  function labelOf(L, k) { const a = L.n.acts || {}; return { bar: a.drink, milliner: a.hat, committee: L.kind === 'regatta' ? (L.h < (L.n.start ?? 16.25) ? a.crew?.replace(' for {who}', '') || 'The race committee' : a.results) : null, lectern: a.lots, easel: a.lots, tower: L.n.tower?.acts?.take, photo: L.n.photo?.say?.ask }[k] || null; }
  G.on('use', o => claim(o), { priority: 5, name: 'nights' });
  // E with nothing in front of you, at a night: its own menu
  G.on('act', () => { const L = live(), m = me(); if (!L || !there(L) || !m || m.moving || !idle()) return false; if (G.feel?.sailing?.() || G.feel?.driving?.()) return false; menu(L); return true; }, { priority: 12, name: 'nights' });
  const idle = () => { const t = G.targetNow?.(); return !t || t.decor || t.obj?.overhead; };
  G.on('hint', text => { const L = live(), m = me(); if (!L || !m || m.moving || ui.blocking() || !there(L) || !idle()) return text; return L.n.acts?.menu || text; }, { priority: 5, name: 'nights' });

  const act = {}; // each night's things to do
  function menu(L) {
    const a = L.n.acts || {}, items = [], m = me(), h = L.h, dark = clock.darkness() > .3;
    if (L.kind === 'polo') { const play = chukka(L), ht = halftime(L); if (play) items.push({ t: a.watch, f: () => act.watch(L) }); if (ht) items.push({ t: a.stomp, f: () => act.stomp(L) });
      items.push({ t: a.drink, f: () => act.drink(L) }); if (!S().hat[m.id]?.on) items.push({ t: a.hat, f: () => act.hat(L) }); else items.push({ t: 'Take your hat off', f: () => { S().hat[m.id].on = false; sayIn(L.n.hats?.off); } });
      items.push({ t: a.stand, f: () => act.stand(L) }); if (h >= L.n.contest.at - .4 && h < L.n.contest.at + .4 && !N_(L.key).contest) items.push({ t: a.contest, f: () => act.contest(L) }); }
    if (L.kind === 'regatta') { if (h < (L.n.start ?? 16.25)) for (const sk of skippers(L)) items.push({ t: fill(a.crew, { who: sk.short }), f: () => act.crew(L, sk) });
      if (h < (L.n.finish ?? 17.5) && !N_(L.key).crewed) items.push({ t: a.watch, f: () => act.watch(L) }); if (h >= (L.n.finish ?? 17.5)) items.push({ t: a.results, f: () => act.results(L) });
      if (dark) { items.push({ t: a.drink, f: () => act.drink(L) }); items.push({ t: a.dance, f: () => act.dance(L) }); items.push({ t: a.pier, f: () => act.pier(L) }); } }
    if (L.kind === 'auction') { const ph = phaseOf(L); items.push({ t: a.lots, f: () => act.catalogue(L) }); if (!N_(L.key).paddle) items.push({ t: a.paddle, f: () => act.paddle(L) }); if (ph?.zone === 'lobby') items.push({ t: a.drink, f: () => act.drink(L) }); if (ph?.zone === 'pews' && !m.sitting) items.push({ t: a.seat, f: () => act.seat(L) }); if (ph?.zone === 'stage') items.push({ t: a.dance, f: () => act.dance(L) }); }
    if (L.kind === 'garden') { items.push({ t: L.n.tower.acts.take, f: () => act.tower(L) }); items.push({ t: L.n.photo.say.ask, f: () => act.photo(L) }); items.push({ t: a.drink, f: () => act.drink(L) }); items.push({ t: a.oysters, f: () => act.oysters(L) }); if (h >= 21.5) items.push({ t: a.dance, f: () => act.dance(L) }); }
    if (L.kind === 'picnic') { const s = N_(L.key); if (s.blanket == null) items.push({ t: a.claim, f: () => act.claim(L) }); else { if (!m.sitting) items.push({ t: a.sit, f: () => act.sit(L) }); items.push({ t: a.invite, f: () => act.invite(L) }); }
      if (dark) items.push({ t: a.sparkler, f: () => act.sparkler(L) }); if (h >= 21.9 && h < 23.4) items.push({ t: a.watch, f: () => act.fireworks(L) }); if (h >= 23.5 && h < 24.4) items.push({ t: a.sea, f: () => act.sea(L) }); }
    if (L.kind === 'ball' && h >= 20) items.push({ t: 'Dance', f: () => act.dance(L) });
    if (!items.length) return; ui.look(cap1(L.n.name), L.e.name, items);
  }

  // ---- shared little acts ----
  function sip(L, name, strength, line) { const m = me(); m.drunk = clamp(m.drunk + strength, 0, 100); m.peak = Math.max(m.peak, m.drunk); m.mood = clamp(m.mood + 5, 0, 100); state.time += 10; G.inventory?.hold?.('drink', name, null, 25); sayIn(line); }
  act.drink = L => { const a = L.n.acts || {}; sip(L, L.kind === 'regatta' ? 'Champagne in a paper cup' : 'A glass of champagne', 11, pick(a.drinkSay || ['Cold and gold.'])); };
  act.dance = () => { if (G.skills?.dance) G.skills.dance(); else { me().pose = 'dance'; } };
  act.oysters = L => { const m = me(); G.feed?.(m, 12); m.mood = clamp(m.mood + 4, 0, 100); state.time += 10; sayIn(pick(L.n.acts.oystersSay || ['Oysters.'])); };
  // someone here you know, chosen from a list (the nearest first)
  function chooseSomeone(title, text, f, filter = () => true) { const m = me(), here = G.peopleHere().filter(p => p !== m && !p.extra && !p.hold && p.pose !== 'sleep' && (rel(m.id, p.id).met || rel(p.id, m.id).met) && (p.def.age || 30) >= 16 && filter(p)).sort((a, b) => Math.hypot(a.x - m.x, a.y - m.y) - Math.hypot(b.x - m.x, b.y - m.y)).slice(0, 7);
    if (!here.length) { sayIn('Nobody here you know well enough. Yet.'); return; } ui.choose(title, text, here.map(p => ({ t: p.name, f: () => f(p) })).concat([{ t: 'Never mind', f: () => {} }])); }
  // bring someone to stand (or sit) beside you
  function besideMe(p, pose = 'stand', ms = 9e5) { const m = me(), sc = G.scene(m.scene), tx = Math.floor(m.x / TS) + (p.x < m.x ? -1 : 1), ty = Math.floor((m.y - 4) / TS), [x, y] = free(sc, tx, ty);
    p.goal = { scene: m.scene, x, y, pose, face: m.face, act: 'chat', place: p.goal?.place }; p.goalKey = 'night:beside'; p.path = null; p.approach = pnow() + ms; }

  // =====================================================================================================================
  // THE POLO
  // =====================================================================================================================
  const chukka = L => (L.n.chukkas || []).find(([a, b]) => L.h >= a && L.h < b);
  const halftime = L => { const c = L.n.chukkas || []; return c.length > 1 && L.h >= c[0][1] && L.h < c[1][0]; };
  act.watch = L => { if (L.kind === 'regatta') return regattaWatch(L); const a = L.n.acts, f = L.n.field, sc = G.scene(L.scene);
    if (!chukka(L)) return sayIn('Between chukkas: the ponies are walked and watered, and everyone pretends to know who\'s winning.');
    ui.fade(() => { const m = me(), t = slot(L, 'rail', m.id + ':me') || [58, 66]; const [x, y] = free(sc, t[0], t[1]); m.x = centre(x); m.y = centre(y) + 4; m.face = 'up'; m.sitting = false; m.pose = 'stand'; state.time += 20; m.mood = clamp(m.mood + 6, 0, 100); },
      () => { G.moment(((f.x0 + f.x1) / 2) * TS, ((f.y0 + f.y1) / 2) * TS, 6500, 1.25); sayIn(pick(a.watchSay)); }); };
  act.hat = L => { const H = L.n.hats, m = me(), sex = m.def.look?.sex || m.sex, list = H.list.filter(h => !h[5] || h[5] === sex);
    ui.choose(H.shop, 'Straw and silk on little wooden stands. A woman with pins in her mouth looks you over and reaches for one before you\'ve said a word.', list.map(h => ({ t: `${cap1(h[1])} · ${G.price(h[4])}`, f: () => { if (!G.venues?.pay?.(h[4])) return; S().hat[m.id] = { k: h[2], c: h[3], name: h[1], on: true, price: h[4] }; G.bag().push({ id: 'hat_' + h[0], name: cap1(h[1]), desc: 'From the milliner\'s table at the polo.', kind: 'gift', hat: { k: h[2], c: h[3] } }); m.polish = clamp(m.polish + 8, 0, 100); sayIn(fill(H.bought, { hat: h[1] })); } })).concat([{ t: 'Not today', f: () => {} }])); };
  act.stand = L => { const a = L.n.acts; chooseSomeone(a.standWho, '', p => { besideMe(p, 'stand', 6e5); p.face = 'up'; me().face = 'up'; setTimeout(() => sayIn(fill(a.standSay, { who: p.short })), 1500); noticed(p, 'stood', L); }); };
  act.stomp = L => { const sc = G.scene(L.scene), m = me(), t = slot(L, 'field', m.id + ':me'); if (!t) return; m.path = null; ui.fade(() => { const [x, y] = free(sc, t[0], t[1]); m.x = centre(x); m.y = centre(y) + 4; m.sitting = false; m.pose = 'stand'; }, () => sayIn('Divots everywhere, little clods of turf turned over by the hooves. Walk over them to tread them back in.')); };
  act.contest = L => { const C = L.n.contest, m = me(), s = N_(L.key), hat = S().hat[m.id]; if (s.contest) return; if (!hat?.on) return sayIn(C.say.noHat);
    s.contest = 1; ui.fade(() => { state.time += 15; }, () => { sayIn(C.say.walk);
      const mine = clamp((m.polish || 30) / 100 * .45 + (G.skills?.level?.(m, 'style') || 0) / 10 * .3 + (hat.price || 90) / 140 * .15 + hash(strHash(m.id), seasonIdx(L.d), 4) * .2, 0, 1.2);
      const list = (C.entrants || []).filter(([id]) => P(id) && P(id).scene === L.scene).map(([id, q]) => ({ id, q: q + hash(strHash(id), seasonIdx(L.d), 3) * .15 })); list.push({ id: m.id, q: mine, me: true }); list.sort((a, b) => b.q - a.q); const win = list[0];
      const judge = P(C.judge); setTimeout(() => { if (win.me) { sayIn(C.say.won); G.bag().push({ ...C.prize }); m.mood = clamp(m.mood + 12, 0, 100); if (judge) { G.social.bump(judge.id, m.id, 6, 0); G.memory?.note(judge.id, 'outfit_yes', { place: 'the polo' }); } G.social.rumour(fill(C.rumour, { who: m.short }), [m.id], G.peopleHere().map(p => p.id)); G.sound?.ui?.('chime'); }
        else { const w = P(win.id); sayIn(fill(C.say.placed, { who: w?.short || 'someone' })); m.mood = clamp(m.mood + 3, 0, 100); if (w) G.social.rumour(fill(C.rumourOther, { who: w.short }), [w.id], G.peopleHere().map(p => p.id)); } s.contestWon = win.me ? 1 : win.id; }, 4200); }); };
  // the game: eight ponies after a ball, in real time while you can see it
  let polo = null;
  function poloTick(L, dt) {
    const c = chukka(L); if (!c || L.scene !== G.here() || !near(L.e)) { if (polo) releaseRiders(); polo = null; return; }
    const F = L.n.field, X0 = F.x0 * TS, X1 = F.x1 * TS, Y0 = F.y0 * TS, Y1 = F.y1 * TS, cy = (Y0 + Y1) / 2;
    if (!polo) { polo = { ball: { x: (X0 + X1) / 2, y: cy, vx: 0, vy: 0, lift: 0 }, t: 0, riders: [], score: [0, 0] };
      L.n.teams.forEach((tm, ti) => tm.riders.forEach((who, i) => { const dir = ti ? -1 : 1; polo.riders.push({ who, team: { ...tm, n: i + 1 }, ti, i, x: (X0 + X1) / 2 - dir * (20 + i * 26), y: cy + (i - 1.5) * 14, vx: 0, vy: 0, ph: Math.random() * 6, swing: 0, look: (ti * 4 + i * 3) % 5, f: dir }); })); }
    const B = polo.ball; polo.t += dt;
    // the ball rolls and slows; whoever reaches it hits it on toward the other goal
    B.x += B.vx * dt; B.y += B.vy * dt; B.vx *= 1 - dt * .7; B.vy *= 1 - dt * .9; B.lift = Math.max(0, B.lift - dt * 18);
    if (B.y < Y0 + 4 || B.y > Y1 - 4) { B.vy *= -.6; B.y = clamp(B.y, Y0 + 4, Y1 - 4); }
    if (B.x < X0 + 2 || B.x > X1 - 2) { const goal = Math.abs(B.y - cy) < 26; if (goal) { const t2 = B.x < X0 + 2 ? 1 : 0; polo.score[t2]++; if (G.here() === L.scene && near(L.e) && !ui.blocking()) G.sound?.fx?.('cheer', { gain: .35 }); } B.x = (X0 + X1) / 2; B.y = cy; B.vx = (Math.random() - .5) * 30; B.vy = 0; }
    for (const r of polo.riders) { const dir = r.ti ? -1 : 1, role = r.i, tx = role === 3 ? (r.ti ? X1 - 30 : X0 + 30) : B.x - dir * (6 + role * 10), ty = B.y + (role - 1.5) * 12 + Math.sin(polo.t * .7 + role) * 8;
      const dx = tx - r.x, dy = ty - r.y, d = Math.hypot(dx, dy) || 1, sp = role === 3 ? 40 : 78 + (r.ti ? 0 : 4); r.vx += (dx / d * sp - r.vx) * Math.min(1, dt * 1.6); r.vy += (dy / d * sp * .7 - r.vy) * Math.min(1, dt * 1.6);
      r.x = clamp(r.x + r.vx * dt, X0 - 16, X1 + 16); r.y = clamp(r.y + r.vy * dt, Y0 + 2, Y1); const v = Math.hypot(r.vx, r.vy); r.ph += dt * (4 + v / 9); if (Math.abs(r.vx) > 6) r.f = r.vx > 0 ? 1 : -1; r.swing = r.swing > 0 ? r.swing - dt * 6 : 0;
      if (Math.hypot(r.x + r.f * 14 - B.x, r.y - B.y) < 12 && Math.hypot(B.vx, B.vy) < 70) { r.swing = Math.PI; B.vx = dir * (110 + Math.random() * 60); B.vy = (cy - B.y) * .6 + (Math.random() - .5) * 50; B.lift = 3; } }
    // the cast who play are their riders: held, and carried along (their names go with them)
    for (const r of polo.riders) { if (!r.who) continue; const p = P(r.who); if (!p || p.playing) continue; if (p.scene !== L.scene) { p.scene = L.scene; } p.hold = 'polo'; p.moving = false; p.path = null; p.x = r.x; p.y = r.y; p.riding = r; }
  }
  function releaseRiders() { for (const r of polo?.riders || []) { const p = r.who && P(r.who); if (p && p.hold === 'polo') { p.hold = null; p.riding = null; const L = live(), t = L ? slot(L, 'lines', p.id) : null; if (t) { p.x = centre(t[0]); p.y = centre(t[1]) + 4; } p.goalKey = null; } } }
  // the divots at half-time: tread them in by walking over them (anyone does)
  let divots = null;
  function divotTick(L) { if (!halftime(L) || L.scene !== G.here()) { divots = null; return; } const F = L.n.field, s = N_(L.key);
    if (!divots || divots.key !== L.key) { divots = { key: L.key, list: [] }; for (let i = 0; i < (L.n.divots?.n || 12); i++) divots.list.push({ x: (F.x0 + .8 + hash(i, 1, seasonIdx(L.d)) * (F.x1 - F.x0 - 1.6)) * TS, y: (F.y0 + .6 + hash(i, 2, seasonIdx(L.d)) * (F.y1 - F.y0 - 1.2)) * TS, done: false, puff: 0, seed: i }); }
    const m = me(); for (const d of divots.list) { if (d.done) continue; for (const p of G.peopleHere()) { if (Math.hypot(p.x - d.x, p.y - d.y) < 7 && (p.moving || p === m)) { d.done = true; d.puff = pnow(); if (p === m) { s.stomped = (s.stomped || 0) + 1; G.sound?.ui?.('tick'); if (s.stomped === 1) sayIn(pick(L.n.divots.say)); if (s.stomped === 4) { const fr = G.peopleHere().find(q => q !== m && !q.extra && rel(q.id, m.id).f >= 30 && Math.hypot(q.x - m.x, q.y - m.y) < 70); if (fr) { G.pair(m, fr, 'toast', 1600); sayIn(fill(L.n.divots.with, { who: fr.short })); G.friends?.shared?.(fr, 'divots'); } else sayIn(L.n.divots.done); m.mood = clamp(m.mood + 6, 0, 100); } } break; } } } }

  // =====================================================================================================================
  // THE REGATTA
  // =====================================================================================================================
  const skippers = L => (L.n.guests || []).filter(g => g.role === 'skipper').map(g => P(g.id)).filter(p => p && !p.playing && rel(p.id, me().id).f >= (L.n.crew?.min || 15) && p.scene === L.scene);
  act.regatta = L => { const items = []; if (L.h < (L.n.start ?? 16.25)) for (const sk of skippers(L)) items.push({ t: fill(L.n.acts.crew, { who: sk.short }), f: () => act.crew(L, sk) }); if (L.h < (L.n.finish ?? 17.5) && !N_(L.key).crewed) items.push({ t: L.n.acts.watch, f: () => act.watch(L) }); if (L.h >= (L.n.finish ?? 17.5)) items.push({ t: L.n.acts.results, f: () => act.results(L) });
    ui.look('The race committee', `The Sag Harbor regatta: the gun at ${hh(L.n.start)}, round the far mark off the Long Point and home. Five boats.`, items); };
  act.crew = (L, sk) => { const C = L.n.crew, s = N_(L.key), m = me(); if (!G.feel?.race) return;
    const ok = rel(sk.id, m.id).f >= C.min; if (!ok) return G.ui.converse(sk, 'smile', [pick(C.say.no)], [{ t: 'Go on', f: () => G.ui.close() }]);
    G.ui.converse(sk, 'smile', [pick(C.say.yes)], [{ t: 'Aboard', f: () => { G.ui.close(); s.crewing = sk.id; const others = skippers0(L).filter(p => p !== sk).slice(0, 3);
      ui.fade(() => { const mins = Math.max(0, Math.round(((L.n.start ?? 16.25) - L.h) * 60)); if (mins) G.skip(mins); }, () => {
        G.feel.race({ name: L.e.name.split(',')[0], with: [sk], rivals: others, n: others.length, onEnd: ({ rank }) => { s.crewed = rank || 4; markBeat(L); const line = (C.after[rank] || C.after.else); setTimeout(() => { G.say(sk, pick(line)); G.emote(sk, rank === 1 ? 'heart' : 'note', 2600); }, 1200);
          G.social.bump(sk.id, m.id, rank === 1 ? 10 : 6, 0); G.memory?.note(sk.id, 'evening', { place: L.n.name }); G.social.rumour(`${m.short} crewed for ${sk.short} in ${L.n.name} and they came ${['', 'first', 'second', 'third'][rank] || 'home last'}`, [m.id, sk.id], G.peopleHere().map(p => p.id)); G.friends?.shared?.(sk, 'regatta'); } }); }); } }, { t: 'Not yet', f: () => G.ui.close() }]); };
  const skippers0 = L => (L.n.guests || []).filter(g => g.role === 'skipper').map(g => P(g.id)).filter(p => p && !p.playing);
  function markBeat(L) { const ds = state.drama; if (!ds) return; const e = L.e; (e.beats || []).forEach((b, i) => { if (b.who && (L.n.guests || []).some(g => g.id === b.who && g.role === 'skipper') && b.at >= (L.n.finish ?? 17.5) - .1 && b.at <= (L.n.finish ?? 17.5) + .2) (ds.beats ||= {})[L.key + ':' + i] = 1; }); }
  // the boats round the course, where they are at this minute (the same for everyone: from the hour)
  function boatsAt(L) { const n = L.n, st = n.start ?? 16.25, fin = n.finish ?? 17.5, cr = world.feel?.sail?.race?.course; if (!cr || L.h < st - .3 || L.h > fin + .3 || N_(L.key).crewing) return null;
    const T = ([x, y]) => [(x + .5) * TS, (y + .5) * TS], a = T(cr.start[0]), b = T(cr.start[1]), mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], marks = cr.marks.map(T), pts = [mid, ...marks, mid];
    const segs = []; let tot = 0; for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); segs.push(d); tot += d; }
    const order = results(L); return n.boats.map((bt, k) => { const rank = order.findIndex(o => o.name === bt.name), dur = (fin - st) * (.84 + rank * .04), u = clamp((L.h - st) / dur, 0, 1); let d = u * tot, i = 0; while (i < segs.length - 1 && d > segs[i]) { d -= segs[i]; i++; }
      const A = pts[i], B = pts[i + 1], f = segs[i] ? d / segs[i] : 0, ang = Math.atan2(B[1] - A[1], B[0] - A[0]), zig = Math.sin(u * 40 + k) * 10 * (1 - Math.abs(Math.cos(ang)) * .4);
      const lineX = a[0] - 30 - (k % 2) * 22, lineY = a[1] + (b[1] - a[1]) * (k + .5) / n.boats.length; const pre = L.h < st;
      return { ...bt, x: pre ? lineX : A[0] + (B[0] - A[0]) * f - Math.sin(ang) * zig, y: pre ? lineY : A[1] + (B[1] - A[1]) * f + Math.cos(ang) * zig, h: pre ? 0 : ang, v: pre || u >= 1 ? 0 : 60, done: u >= 1, k }; }); }
  function results(L) { const s = N_(L.key); if (s.order) return s.order; const n = L.n, seed = seasonIdx(L.d); const list = n.boats.map((b, k) => ({ name: b.name, who: b.who, t: b.pace + hash(k, seed, 6) * .12 })); list.sort((a, b) => b.t - a.t);
    for (const b of n.boats) if (b.place) { const i = list.findIndex(x => x.name === b.name); if (i >= 0 && i !== b.place - 1) { const [x] = list.splice(i, 1); list.splice(b.place - 1, 0, x); } } // a boat the story places (the beats say how it went)
    return (s.order = list); }
  function regattaWatch(L) { const n = L.n, W = n.watch, s = N_(L.key), sc = G.scene(L.scene);
    if (L.h >= (n.finish ?? 17.5)) return act.results(L);
    const go = () => ui.choose(W.pick, 'From the end of the wharf you can see the whole course: the start off the Long Point, the far mark, and home.', n.boats.map(b => ({ t: `${b.name}${b.who && P(b.who) ? `, ${P(b.who).short}'s boat` : ''}`, f: () => { s.pick = b.name; sayIn(L.h < (n.start ?? 16.25) ? `${b.name} it is. The gun is at ${hh(n.start ?? 16.25)}.` : `${b.name} it is.`); } })));
    ui.fade(() => { const m = me(), t = slot(L, 'wharf', m.id + ':me') || [55, 1]; const [x, y] = free(sc, t[0], t[1]); m.x = centre(x); m.y = centre(y) + 4; m.face = 'up'; m.sitting = false; m.pose = 'stand'; }, go); }
  let raceSeen = {};
  function raceTick(L) { if (L.kind !== 'regatta' || !there(L) || N_(L.key).crewing) return; const n = L.n, W = n.watch, s = N_(L.key), st = n.start ?? 16.25, fin = n.finish ?? 17.5, cr = world.feel?.sail?.race?.course; if (!cr) return; const k = L.key;
    const lean = (x, y, ms) => { if (!ui.blocking() && !G.momentView?.()) G.moment((x + .5) * TS, (y + .5) * TS, ms, 1.05); };
    if (L.h >= st && L.h < st + .2 && !raceSeen[k + 'g']) { raceSeen[k + 'g'] = 1; G.sound?.fx?.('horn', { gain: .5 }); lean(cr.start[0][0] + 6, (cr.start[0][1] + cr.start[1][1]) / 2, 7000); sayIn(W.gun, { story: true }); }
    if (L.h >= st + (fin - st) * .45 && L.h < fin && !raceSeen[k + 'm']) { raceSeen[k + 'm'] = 1; sayIn(W.mark); }
    if (L.h >= fin - .05 && !raceSeen[k + 'f']) { raceSeen[k + 'f'] = 1; if (L.h > fin + .6) return; /* SENSE: the finish is seen at the finish, not when you turn up at eleven at night */ const o = results(L); G.sound?.fx?.('horn', { gain: .6 }); G.sound?.fx?.('cheer', { gain: .4 }); lean(cr.start[0][0], (cr.start[0][1] + cr.start[1][1]) / 2, 6000); sayIn(fill(W.finish, { first: o[0].name, second: o[1].name }));
      if (s.pick && !s.cheered) { s.cheered = 1; const place = o.findIndex(x => x.name === s.pick) + 1, mine = n.boats.find(b => b.name === s.pick), sk = mine?.who && P(mine.who), m = me();
        setTimeout(() => { if (place === 1) { sayIn(W.won); m.mood = clamp(m.mood + 8, 0, 100); } else sayIn(fill(W.lost, { first: o[0].name, place: ['', 'first', 'second', 'third', 'fourth', 'fifth'][place] })); if (sk) { G.social.bump(sk.id, m.id, 4, 0); setTimeout(() => { if (sk.scene === m.scene) { G.emote(sk, 'heart', 2200); sayIn(fill(pick(W.cheer), { who: sk.short })); } }, 9000); } }, 4200); } } }
  act.results = L => { const o = results(L), s = N_(L.key); const lines = s.crewed ? `You crewed and came ${['', 'first', 'second', 'third', 'fourth'][s.crewed] || 'home'}.` : o.map((b, i) => `${i + 1}. ${b.name}${b.who && P(b.who) ? ` (${P(b.who).short})` : ''}`).join('\n');
    ui.look('The results board', `Chalked up by the committee on a board by the harbour wall:\n${lines}`, []); };
  act.pier = L => { const a = L.n.acts, sc = G.scene(L.scene), go = p => { const m = me(), ts = tilesOf(L, 'pierEnd'), t0 = ts[0] || [63, 3]; ui.fade(() => { m.x = centre(t0[0]) - 5; m.y = centre(t0[1]) + 4; m.pose = 'sit'; m.sitting = true; m.face = 'up'; if (p) { p.hold = 'nights'; p.scene = m.scene; p.x = m.x + 11; p.y = m.y; p.pose = 'sit'; p.face = 'up'; p.moving = false; p.path = null; } state.time += 30; m.mood = clamp(m.mood + 8, 0, 100); },
      () => { G.moment(m.x + 5, m.y - 30, 7000, 1.9); sayIn(p ? fill(pick(a.pierSay), { who: p.short }) : a.pierAlone); if (p) { G.social.bump(p.id, m.id, 4, rel(p.id, m.id).r >= 25 ? 3 : 0); G.memory?.note(p.id, 'evening', { place: 'the end of the pier' }); G.friends?.shared?.(p, 'pier'); if (rel(p.id, m.id).r >= 25) G.romance?.seen?.(p, 'walk'); setTimeout(() => { if (p.hold === 'nights') p.hold = null; p.goalKey = null; }, 30000); } }); };
    ui.choose(a.pier, 'Legs over the water, the lanterns behind you.', [...G.peopleHere().filter(p => p !== me() && !p.extra && !p.hold && rel(me().id, p.id).met && Math.hypot(p.x - me().x, p.y - me().y) < 12 * TS).slice(0, 5).map(p => ({ t: `With ${p.short}`, f: () => go(p) })), { t: 'On your own', f: () => go(null) }]); };

  // =====================================================================================================================
  // THE BENEFIT (the auction)
  // =====================================================================================================================
  act.catalogue = L => U.catalogue(L);
  act.paddle = L => { const s = N_(L.key); s.paddle ||= 100 + (strHash(me().id + L.key) % 180); sayIn(fill(pick(L.n.acts.paddleSay), { n: s.paddle })); };
  act.seat = L => { const m = me(), sc = G.scene(L.scene), t = slot(L, 'pews', m.id + ':me'); if (!t) return; ui.fade(() => { m.x = centre(t[0]); m.y = centre(t[1]) + 4 - 8; m.pose = 'sit'; m.sitting = true; m.face = 'up'; }, () => sayIn(pick(L.n.acts.seatSay))); if (!N_(L.key).paddle) act.paddle(L); };
  // each lot at its hour: if you're in the room, the card (bidding); if not, it goes to whoever wanted it most
  let bidFlash = null; G.nights_bidFlash = (id, n) => { bidFlash = { id, n, until: pnow() + 1600 }; };
  function auctionTick(L) { if (L.kind !== 'auction') return; const n = L.n, s = N_(L.key); s.lots ||= {};
    for (const [i, lot] of n.lots.entries()) { const at = n.lotsAt?.[i] ?? 20.5 + i * .3; if (L.h < at || s.lots[lot.id]) continue;
      if (there(L) && !ui.blocking() && !G.momentView?.() && !s.open) { s.open = lot.id; s.cur = i; U.lot(L, lot, i, res => { s.open = null; s.lots[lot.id] = res; if (res.by === me().id) won(L, lot, res); else soldTo(L, lot, res); }); }
      else if (!there(L)) { const res = autoSell(L, lot); s.lots[lot.id] = res; soldTo(L, lot, res, true); }
      break; } }
  function autoSell(L, lot) { const bs = (lot.bidders || []).map(([id, max]) => ({ id, max: Math.min(max, P(id)?.money ?? max) })).filter(b => P(b.id) && b.max >= lot.start).sort((a, b) => b.max - a.max);
    if (!bs.length) return { by: null, price: lot.start }; const price = bs[1] ? Math.min(bs[0].max, bs[1].max + lot.step) : lot.start; return { by: bs[0].id, price: Math.round(price / lot.step) * lot.step, bidders: bs.map(b => b.id) }; }
  function soldTo(L, lot, res, away) { const p = P(res.by); if (!p) return; p.money = Math.max(0, (p.money || 0) - res.price); G.social.rumour(fill(lot.rumour, { who: p.short, price: G.price(res.price) }), [p.id, lot.donor].filter(Boolean), (away ? [] : G.peopleHere().map(q => q.id)).concat((world.characters || []).map(c => c.id).filter(id => strHash(id + lot.id) % 4 === 0))); }
  function won(L, lot, res) { const m = me(), g = lot.goes || {}, donor = P(lot.donor), T = L.n.noticed || {};
    if (g.k === 'art') { const sc = G.scene(m.def.home?.scene), hs = sc?.home; if (hs) { const k = hs.building || hs.id; ((state.stash ||= {})[k] ||= []).push({ ...g.piece, price: res.price }); G.toast('Delivered home', `${lot.short}: in Storage, for when you redecorate.`, { pri: 2 }); } else G.bag().push({ id: lot.id, name: lot.n, kind: 'gift', desc: lot.d }); }
    else if (g.k === 'outfit') { const f = m.def.look?.sex === 'm' || m.sex === 'm' ? g.m : g.f; if (f && G.venues?.addOutfit) { G.venues.addOutfit(m, { ...f, id: 'own_' + L.id + '_' + lot.id + '_' + m.id, bought: cap1(L.n.name) }); G.toast('In your closet', cap1(f.name), { pri: 2 }); } }
    else if (g.k === 'bag' && g.item) { G.bag().push({ ...g.item }); G.toast('In your bag', g.item.name, { pri: 2 }); }
    m.mood = clamp(m.mood + 10, 0, 100); G.sound?.ui?.('chime');
    G.social.rumour(fill(lot.rumour, { who: m.short, price: G.price(res.price) }), [m.id, lot.donor].filter(Boolean), G.peopleHere().map(p => p.id));
    if (donor) { G.social.bump(donor.id, m.id, 7, 0); G.memory?.note(donor.id, 'bought_lot', { place: lot.short }); if (donor.scene === m.scene) { G.emote(donor, 'heart', 2600); setTimeout(() => sayIn(lot.won || fill(pick(T.donor || ['']), { who: donor.short })), 2600); } }
    const host = (L.n.guests || []).find(g2 => g2.role === 'host'); if (host && P(host.id)) G.social.bump(host.id, m.id, 2, 0);
    for (const id of res.bidders || []) { const p = P(id); if (!p || p === m) continue; G.social.bump(p.id, m.id, -3, 0); G.memory?.note(p.id, 'outbid', { place: lot.short }); if (p.scene === m.scene) G.emote(p, 'dots', 2200); } }

  // =====================================================================================================================
  // THE WHITE PARTY
  // =====================================================================================================================
  const poured = L => L.kind === 'garden' && L.h >= (L.n.tower?.pourAt ?? 21.4);
  act.tower = L => { const T = L.n.tower; if (!poured(L)) return ui.look(T.name, T.say.before, []);
    ui.look(T.name, T.desc, [{ t: T.acts.take, f: () => sip(L, 'A coupe from the tower', 10, T.say.take) }, { t: T.acts.bottom, f: () => { sip(L, 'A coupe from the bottom of the tower', 10, T.say.bottom); const mg = P((L.n.guests || []).find(g => g.role === 'host')?.id); if (mg?.scene === me().scene) { G.emote(mg, 'bang', 2200); G.social.bump(mg.id, me().id, -1, 0); } G.social.rumour(`${me().short} took a glass from the bottom of Margaret's champagne tower and nothing fell`, [me().id], G.peopleHere().map(p => p.id)); } }]); };
  let towerSaid = {};
  function towerTick(L) { if (L.kind !== 'garden' || !there(L) || towerSaid[L.key] || !poured(L) || L.h > (L.n.tower.pourAt + .5)) return; towerSaid[L.key] = 1; const T = L.n.tower; if (!ui.blocking()) G.moment(T.at[0] * TS, T.at[1] * TS, 6500, 1.9); sayIn(T.say.poured, { story: true }); G.sound?.fx?.('cheer', { gain: .3 }); }
  let flash = 0;
  act.photo = L => { const Ph = L.n.photo, ph = P(Ph.who), shoot = p => { flash = pnow(); G.sound?.ui?.('tick'); const m = me(), who = p ? `${m.short} and ${p.short}` : m.short;
      if (p) { besideMe(p, 'stand', 60000); G.pair(m, p, 'hug', 2400); G.social.bump(p.id, m.id, 3, rel(p.id, m.id).r >= 25 ? 2 : 0); G.memory?.note(p.id, 'evening', { place: 'the White Party' }); G.social.rumour(`${m.short} and ${p.short} had their picture taken together at the White Party`, [m.id, p.id], G.peopleHere().map(q => q.id)); G.friends?.shared?.(p, 'photo'); if (rel(p.id, m.id).r >= 25) G.romance?.seen?.(p, 'walk'); }
      setTimeout(() => { G.bag().push({ ...Ph.item, name: p ? `A photograph from the White Party, with ${p.short}` : 'A photograph from the White Party', with: p?.id }); sayIn(Ph.say.pose); G.toast('In your bag', fill(Ph.say.got, { who }), { pri: 1 }); }, 900); };
    if (!ph || ph.scene !== me().scene) return sayIn('The photographer is somewhere else on the lawn. He\'ll be back; they always come back for the light.');
    ui.choose(Ph.say.ask, `${ph.short} lifts the camera, waiting.`, [{ t: Ph.say.with, f: () => chooseSomeone(Ph.say.with, '', p => shoot(p)) }, { t: Ph.say.alone, f: () => shoot(null) }, { t: 'Not now', f: () => {} }]); };

  // =====================================================================================================================
  // THE FOURTH
  // =====================================================================================================================
  function spotsTaken(L) { const n = L.n, s = N_(L.key), h = L.h, out = new Map(); // spot index -> who ('me', a blanket's lead id, or a stranger)
    for (const b of n.blankets || []) if (h >= b.at && b.who.some(id => P(id) && !P(id).playing)) out.set(b.spot, b.who.find(id => P(id) && !P(id).playing));
    if (s.blanket != null) out.set(s.blanket, 'me');
    const k = Math.max(0, Math.floor((h - (n.takenFrom ?? 18)) * 60 / (n.takenEvery || 25)));
    let c = 0; for (let i = 0; i < n.spots.length && c < k; i++) if (!out.has(i)) { out.set(i, 'stranger'); c++; } return out; }
  function blanketOf(L, id) { const n = L.n, s = N_(L.key), m = me();
    if (s.blanket != null && (id === m.id || s.onBlanket?.includes(id))) { const k = id === m.id ? 0 : 1 + s.onBlanket.indexOf(id); return { at: n.spots[s.blanket].at, k, i: 'me' }; }
    for (const [i, b] of (n.blankets || []).entries()) { const k = b.who.indexOf(id); if (k >= 0 && L.h >= b.at - .4) { const taken = spotsTaken(L); return { at: n.spots[taken.get(b.spot) === 'me' ? (b.spot + 5) % n.spots.length : b.spot].at, k, i }; } } return null; }
  act.claim = L => { const n = L.n, a = n.acts, taken = spotsTaken(L), free0 = n.spots.map((sp, i) => ({ sp, i })).filter(x => !taken.has(x.i)).slice(0, 5);
    if (!free0.length) { sayIn(a.lateSay); return; }
    ui.choose(a.claim, a.claimWho, free0.map(({ sp, i }) => ({ t: sp.name + (sp.best ? ' ★' : ''), f: () => { const s = N_(L.key); s.blanket = i; const m = me(); ui.fade(() => { m.x = centre(sp.at[0]) - 6; m.y = centre(sp.at[1]) + 4 - 2; m.pose = 'sit'; m.sitting = true; m.face = 'down'; }, () => sayIn(fill(a.claimed, { where: sp.name.toLowerCase().replace(/^by /, 'by ').replace(/^(in|under|near|down|past|at|almost|halfway)/, '$1') }))); } }))
      .concat([{ t: 'Not yet', f: () => {} }])); };
  act.sit = L => { const s = N_(L.key), sp = L.n.spots[s.blanket], m = me(); if (!sp) return; m.path = null; m.x = centre(sp.at[0]) - 6; m.y = centre(sp.at[1]) + 2; m.pose = 'sit'; m.sitting = true; m.face = 'down'; };
  act.invite = L => { const a = L.n.acts, s = N_(L.key); chooseSomeone(a.invite, '', p => { (s.onBlanket ||= []).includes(p.id) || s.onBlanket.push(p.id); if (s.onBlanket.length > 3) s.onBlanket.shift(); p.goalKey = null; p.approach = 0; G.life?.decide?.(p, true); setTimeout(() => sayIn(fill(pick(a.inviteSay), { who: p.short, their: p.def.look?.sex === 'm' ? 'his' : 'her' })), 2500); noticed(p, 'stood', L); }, p => !(s.onBlanket || []).includes(p.id)); };
  let sparkUntil = 0; act.sparkler = L => { sparkUntil = pnow() + 9000; me().mood = clamp(me().mood + 4, 0, 100); sayIn(pick(L.n.sparkler.say)); };
  act.fireworks = L => { const a = L.n.acts, s = N_(L.key), m = me(), go = p => { if (G.fx) G.fx.fireworks = Math.max(G.fx.fireworks || 0, pnow() + 30000); G.moment(m.x, m.y + 56, 9000, 1.05); // out over the sea, where the rockets go up
      if (!p) { setTimeout(() => sayIn(a.fireworksWith.alone), 2500); return; } const R0 = rel(p.id, m.id), romantic = R0.r >= 30 || rel(m.id, p.id).r >= 30 || R0.dating || R0.lovers;
      if (Math.hypot(p.x - m.x, p.y - m.y) > 24) besideMe(p, m.pose === 'sit' ? 'sit' : 'stand', 120000);
      setTimeout(() => { sayIn(fill(pick(romantic ? a.fireworksWith.romance : a.fireworksWith.friend), { who: p.short })); G.pair(m, p, romantic ? 'hug' : 'toast', 3000); G.emote(p, 'heart', 2600); }, 2500);
      G.social.bump(p.id, m.id, 4, romantic ? 4 : 0); G.memory?.note(p.id, 'evening', { place: 'the fireworks' }); if (romantic) G.romance?.seen?.(p, 'walk'); G.friends?.shared?.(p, 'fireworks', false, 'fourth'); s.watchedWith = p.id; };
    const on = (s.onBlanket || []).map(P).filter(Boolean); chooseSomeone(a.watch, '', go, () => true); if (on.length && false) go(on[0]); };
  act.sea = L => { const a = L.n.acts, m = me(); ui.fade(() => { m.wet = true; m.mood = clamp(m.mood + 9, 0, 100); m.sitting = false; m.pose = 'stand'; state.time += 15; G.pcacheClear?.(); }, () => { sayIn(pick(a.seaSay)); const fr = G.peopleHere().find(q => q !== m && !q.extra && rel(q.id, m.id).f >= 30 && Math.hypot(q.x - m.x, q.y - m.y) < 120); if (fr) { fr.wet = true; G.friends?.shared?.(fr, 'sea'); } }); };

  // =====================================================================================================================
  // DRAWING: the draw hook (depth-sorted with everyone) and the overlay (lantern glow, the flash)
  // =====================================================================================================================
  const inView = (x, y, mg = 60) => { const v = G.view, c = v?.cam; if (!c) return true; const W = v.VW / (v.zoom || 1), H = v.VH / (v.zoom || 1); return x > c.x - mg && x < c.x + W + mg && y > c.y - mg && y < c.y + H + mg * 1.6; };
  const headH = p => (p.sex === 'm' || p.def?.look?.sex === 'm' ? 40 : 37.5) * ({ petite: .93, slight: .96, tall: 1.02, broad: 1.01 }[p.def?.look?.build] || 1);
  function hatOf(L, p) { const own = S().hat[p.id]; if (own?.on && (p.playing || p === me())) return own; if (!L || L.kind !== 'polo' || p.playing) return null; const g = roster(L).get(p.id); return g?.hat ? { k: g.hat[0], c: g.hat[1] } : null; }
  G.on('draw', (list, sc, vs, time) => {
    const L = live(), t = time / 1000, add = o => list.push(o), m = me(); if (!m) return list; let out = list;
    // hats on heads (standing or walking; outdoors)
    if (sc.outdoor) for (const p of G.peopleHere()) { if (p.pose && p.pose !== 'stand' && p.pose !== 'dance') continue; if (p.riding) continue; const h = hatOf(L && L.scene === sc.id ? L : null, p); if (!h || !inView(p.x, p.y)) continue; add({ z: p.y + .05, x: p.x, y: p.y, drawPerson: g => R.drawHat(g, p.x + (p.face === 'left' ? .4 : p.face === 'right' ? -.4 : 0), p.y - headH(p) + 1.2, h.k, h.c, p.face) }); }
    if (!L || L.scene !== sc.id || sheltering(L)) return out;
    if (L.kind === 'polo') { const F = L.n.field;
      for (const gx of [F.x0 - .3, F.x1 + .3]) for (const gy of [(F.y0 + F.y1) / 2 - 1.6, (F.y0 + F.y1) / 2 + 1.6]) { const x = gx * TS, y = gy * TS; if (inView(x, y)) add({ z: y, x, y, drawPerson: g => R.drawGoalPost(g, x, y) }); }
      if (polo) { const ridden = polo.riders.filter(r => r.who && P(r.who)?.riding).map(r => P(r.who)); if (ridden.length) { const keep = list.filter(o => !(o.drawPerson && ridden.some(p => o.x === p.x && o.y === p.y))); list.length = 0; list.push(...keep); } // the cast who play are drawn as their riders

        for (const r of polo.riders) if (inView(r.x, r.y)) add({ z: r.y, x: r.x, y: r.y, drawPerson: g => R.drawPony(g, r.x, r.y, r.f, r.ph, r.look, r.team, r.swing) }); const B = polo.ball; add({ z: B.y - 1, x: B.x, y: B.y, drawPerson: g => R.drawBall(g, B.x, B.y, B.lift) }); }
      if (divots?.key === L.key) for (const d of divots.list) if (inView(d.x, d.y)) add({ z: d.y - 20, x: d.x, y: d.y, drawPerson: g => { R.drawDivot(g, d.x, d.y, d.seed, d.done); if (d.done) R.drawPuff(g, d.x, d.y, 1 - (pnow() - d.puff) / 700); } });
      for (const o of objs) if (o.nights === 'bar') add({ z: o.y, x: o.x, y: o.y, drawPerson: g => R.drawBar(g, o.x, o.y) }); else if (o.nights === 'milliner') add({ z: o.y, x: o.x, y: o.y, drawPerson: g => R.drawMilliner(g, o.x, o.y, L.n.hats?.list) }); }
    if (L.kind === 'regatta') { for (const o of objs) if (o.nights === 'committee' && L.h < 19) add({ z: o.y, x: o.x, y: o.y, drawPerson: g => R.drawCommittee(g, o.x, o.y, t) });
      const bs = boatsAt(L); if (bs) { const cr = world.feel.sail.race.course; for (const mk of cr.marks) { const x = (mk[0] + .5) * TS, y = (mk[1] + .5) * TS; if (inView(x, y)) add({ z: y, x, y, drawPerson: g => drawMark(g, x, y, t) }); }
        for (const b of bs) if (inView(b.x, b.y, 120)) { const B0 = { x: b.x, y: b.y, h: b.h, v: b.v, side: b.k % 2 ? -1 : 1, sideS: 1, boom: .25, fill: b.v ? 1 : .2, luff: b.v ? 0 : 1, heel: b.v ? .25 : 0, hull: b.hull, sail: b.sail, deck: '#eae2cc', trim: '#d8d0c0', seed: b.k + 2, crew: [], burgee: b.hull }; add({ z: b.y, x: b.x, y: b.y, drawPerson: g => drawSailboat(g, B0, t) }); } }
      if (clock.darkness() > .15 || L.h >= 20.3) for (const [a, b] of L.n.lanterns || []) { const pts = R.lanternPoints(a[0] * TS, a[1] * TS + 14, b[0] * TS, b[1] * TS + 14, 10); if (inView(pts[5][0], pts[5][1], 140)) add({ z: Math.max(a[1], b[1]) * TS + 20, x: pts[0][0], y: pts[0][1], drawPerson: g => R.drawLanterns(g, pts, t, clock.darkness() > .2) }); } }
    if (L.kind === 'auction') { const s = N_(L.key), lot = s.open ? L.n.lots.find(x => x.id === s.open) : L.n.lots[Math.min(L.n.lots.length - 1, Object.keys(s.lots || {}).length)], last = L.n.lots.filter(x => s.lots?.[x.id]).at(-1);
      const ph = phaseOf(L); if (ph && ph.zone !== 'stage') for (const o of objs) { if (o.nights === 'lectern') add({ z: o.y + 1, x: o.x, y: o.y, drawPerson: g => R.drawLectern(g, o.x, o.y) }); if (o.nights === 'easel') { const lk = s.open ? lot : last || lot; add({ z: o.y, x: o.x, y: o.y, drawPerson: g => R.drawEasel(g, o.x, o.y, { ...(lk?.look || {}), sold: !s.open && !!last }, t) }); } }
      if (bidFlash && bidFlash.until > pnow()) { const p = bidFlash.id === 'me' ? m : P(bidFlash.id); if (p && p.scene === sc.id) add({ z: p.y + 2, x: p.x, y: p.y, drawPerson: g => R.drawPaddle(g, p.x + 5, p.y - headH(p) * (p.pose === 'sit' ? .7 : 1) - 4, bidFlash.n, Math.min(1, (bidFlash.until - pnow()) / 400)) }); } }
    if (L.kind === 'garden') { for (const o of objs) { if (o.nights === 'tower') add({ z: o.y, x: o.x, y: o.y, drawPerson: g => R.drawTower(g, o.x, o.y, poured(L), t) }); if (o.nights === 'photo' && P(L.n.photo?.who)?.scene === sc.id) add({ z: o.y, x: o.x, y: o.y, drawPerson: g => R.drawTripod(g, o.x, o.y) }); } }
    if (L.kind === 'picnic') { const taken = spotsTaken(L), s = N_(L.key); for (const [i, who] of taken) { const sp = L.n.spots[i]; if (!sp) continue; const x = centre(sp.at[0]), y = centre(sp.at[1]) + 8; if (!inView(x, y)) continue; const b = (L.n.blankets || []).find(b0 => b0.who.includes(who)), c = who === 'me' ? ['#f7f0e2', '#c84a5a'] : b?.c || [['#e8d8b0', '#7a9ab8'], ['#f0c8b0', '#5a8a6a'], ['#d8e0e8', '#c8283a']][i % 3];
        add({ z: y - 30, x, y, drawPerson: g => R.drawBlanket(g, x, y, c[0], c[1], i + 1, { flag: who === 'me' || i % 3 === 0, bottle: i % 2 === 0 }) }); }
      if (sparkUntil > pnow() && m.scene === sc.id) add({ z: m.y + 1, x: m.x, y: m.y, drawPerson: g => { const x = m.x + 7, y = m.y - 22; g.save(); for (let k = 0; k < 10; k++) { const a = Math.random() * 6.28, r = Math.random() * 6; g.fillStyle = `rgba(255,${200 + Math.random() * 55 | 0},120,${.5 + Math.random() * .5})`; g.fillRect(x + Math.cos(a) * r, y + Math.sin(a) * r, .7, .7); } g.strokeStyle = '#6a6a6a'; g.lineWidth = .4; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 2, y + 8); g.stroke(); g.restore(); } }); }
    return out;
  }, { priority: 4, name: 'nights' });
  G.on('overlay', (ctx, time, sc) => { const L = live(); if (!L || L.scene !== sc.id) return;
    if (L.kind === 'regatta' && clock.darkness() > .2) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const a = Math.min(1, (clock.darkness() - .2) * 3); for (const [p0, p1] of L.n.lanterns || []) { const pts = R.lanternPoints(p0[0] * TS, p0[1] * TS + 14, p1[0] * TS, p1[1] * TS + 14, 10); if (inView(pts[5][0], pts[5][1], 140)) R.glowLanterns(ctx, pts, a); } ctx.restore(); }
    if (flash && pnow() - flash < 600 && L.kind === 'garden') { const o = objs.find(x => x.nights === 'photo'); if (o) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; R.drawFlash(ctx, o.x, o.y - 16, 1 - (pnow() - flash) / 600); ctx.restore(); } }
  }, { priority: 4, name: 'nights' });

  // =====================================================================================================================
  // THE CLOCK
  // =====================================================================================================================
  let acc = 0, accB = 0;
  function tick(dt) { const L = live(); lay(L); if (L?.id === 'polo') { poloTick(L, dt); divotTick(L); } else if (polo) { releaseRiders(); polo = null; }
    if ((acc += dt) < .5) return; acc = 0; if (!L) { hatsOff(); } else { auctionTick(L); raceTick(L); towerTick(L); if (L.out && L.h >= (L.e.from ?? 19) && there(L) && !S().sent['near:' + L.key]) { S().sent['near:' + L.key] = 1; setTimeout(() => G.drama?.dressCode?.(), 1500); } } // walking up to an outdoor night: what you're wearing is noticed there
    if ((accB += .5) >= 3) { accB = 0; buildUp(); prune(); }
    const m = me(); if (m && S().hat[m.id]?.on && !G.scene(m.scene)?.outdoor) S().hat[m.id].on = false; } // a hat comes off indoors
  function hatsOff() { const m = me(), h = m && S().hat[m.id]; if (h?.on && clock.hour() >= 21) h.on = false; }
  function prune() { const s = S(), keep = new Set(upcoming(3).map(u => u.key)); const L = live(); if (L) keep.add(L.key); const ks = Object.keys(s.n); if (ks.length > 8) for (const k of ks.slice(0, ks.length - 8)) if (!keep.has(k)) delete s.n[k];
    for (const k of Object.keys(s.sent)) { const p = k.split(':'), si = +p[3]; if (!isNaN(si) && si < seasonIdx(dayIdx()) - 8) delete s.sent[k]; } }
  G.on('tick', dt => tick(dt), { name: 'nights' });
  G.on('decide', (p, force) => steer(p, force), { priority: 15, name: 'nights:guests' });
  // whoever else came (tonight's party brings the town): during an all-hands part of the night they do as everyone does
  // (into the pews for the lots, not dancing on the stage while Jules sells a painting)
  G.on('decided', p => { const L = live(), g0 = p.goal; if (!L || !g0 || p.playing || p.hold || g0.scene !== L.scene || (L.out && !near(L.e, { scene: g0.scene, x: centre(g0.x), y: centre(g0.y) }))) return;
    if (L.e.dress && !p.dressedByPlayer && p.nightDress !== L.key && !/work/.test(g0.act || '')) { p.nightDress = L.key; dressFor(p, L.e.dress === 'white' ? 'white' : L.e.dress); } // dressed for it, like everyone else there
    const ph = phaseOf(L); if (!ph || !['pews', 'stage'].includes(ph.zone) || roster(L).has(p.id) || /work/.test(g0.act || '')) return;
    const t = slot(L, ph.zone, p.id); if (!t) return; p.goal = { ...g0, x: t[0], y: t[1], pose: t[2] || 'stand', face: t[3] || g0.face, act: 'chat' }; p.nightSlot = L.key + ':' + ph.zone; }, { name: 'nights:crowd' });

  const clash = (a, b) => cal.find(e => (!e.season || clock.season() === e.season) && clock.dayOfSeason() === e.day && startOf(e) < b && (e.to ?? 27) > a) || null; // DUTIES: a set piece over these hours (that day): a committee doesn't sit
  return { live, near, upcoming, clash, cardFirst, label: o => { try { return claim(o, true) || null; } catch (e) { return null; } }, menu: () => { const L = live(); if (L) menu(L); }, act, noticed, results, spotsTaken, roster, ui: U,
    goWith: p => { const u = upcoming(0).find(x => !x.n.day) || upcoming(0)[0]; if (u && p) S().go[u.key] = p.id; }, // FRIENDS: got ready together, and going together
    // where you're going is the night's place (GLAM: an outdoor place's dress code only applies there)
    dest: (e, dest) => !G.scene(G.places[e.place]?.scene)?.outdoor || !dest?.place || dest.place.id === e.place,
    debug: { polo: () => polo, divots: () => divots, boats: () => { const L = live(); return L ? boatsAt(L) : null; }, state: () => { const L = live(); return L ? N_(L.key) : null; } } };
}
