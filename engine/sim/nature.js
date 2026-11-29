// NATURE: living off the land (data: world.nature; pictures: render/nature.js, props-nature.js, furniture-nature.js; paper:
// ui/nature.js; the little games: ui/play/nature.js). Optional, gentle, nothing to lose.
// - Foraging: finds by season, place and weather, laid on the map as small drawn clusters (found from ground types, never on
//   someone's garden), each coming back some days after you pick it; mushrooms after rain, with look-alikes you leave be when
//   you're not sure (foraging skill); wildflowers for the press, feathers, driftwood, clay, reeds. Clothes count a little.
// - The water: surfcasting off the ocean beach, crabbing off a dock, clamming in the bay, oysters at low tide, mussels on the
//   jetty rocks, fishing from a rowboat on a pond: each a little game (G.gamesUI's frame); gear from the hardware store, a
//   shellfish permit from the Trustees' hut, waders in the cold; a tide that turns twice a day. A catch log with bests.
// - The woods: birds by season, hour and habitat (a field book), tracks in the mud after rain, the hollow oak.
// - The land at the cabin: an orchard, berry bushes, hives, a woodpile, compost, a cold frame, a herb pot on a sill.
// - Putting up preserves at any stove; making things at a craft bench (known when you hold what they need, or taught);
//   what you make is real: hung or placed at home (build mode's storage), worn (a layer on what you have on), given (people's
//   likes, by tag), sold (the farm stand, the market, the gallery).
// - Living off the land: own meals and no bought food make a day; a streak; the diary says so.
// - The cabin at Cedar Pond: nobody's; stay the night (an honour box), friends to stay, rare retreats by the cast, a calm.
// Saved as state.nature = { me: { personId: { mat, spent, finds, flowers, birds, tracks, catch, made, known, gear, permit, land,
//   sold, scraps } }, spots: { id: day taken }, trees: { id: { day, left } }, hives: day, rich, guests: [], cabin: {}, pots: {} }.
import { TS, clamp, pick, fill, strHash, hash, dist, chance } from '../core/util.js';
import { tileOf, centre } from '../world/path.js';
import { clusterSprite, markSprite, hollowSprite, drawMist } from '../render/nature.js';
import { makeNatureUI } from '../ui/nature.js';
import { natureGames } from '../ui/play/nature.js';
import { dress } from './people.js';

const SEASONS = ['spring', 'summer', 'autumn', 'winter'];

export function makeNature(G, ui, root) {
  const { world, clock } = G, D = world.nature || {}, H = G.hobbies, OUT = world.map.id, out = () => G.outdoor;
  const S = () => { const s = (G.state.nature ||= {}); s.me ||= {}; s.spots ||= {}; s.trees ||= {}; s.guests ||= []; s.cabin ||= {}; s.pots ||= {}; return s; };
  const ME = (id = G.me()?.id) => { const m = (S().me[id] ||= {}); for (const k of ['mat', 'spent', 'finds', 'flowers', 'birds', 'tracks', 'catch', 'made', 'known', 'gear', 'land', 'sold']) m[k] ||= {}; return m; };
  const today = () => clock.dayIndex(), me = () => G.me();
  const say = (v, vars = {}) => { const l = [].concat(v || []); if (l.length) ui.inner(fill(pick(l), { name: me()?.short || '', ...vars })); };
  const SK = D.skills || {}, lv = id => G.skills?.level?.(me(), id) || 0, practise = (id, n) => G.skills?.practise?.(id, n);
  const mood = n => { const m = me(); m.mood = clamp(m.mood + n, 0, 100); };
  const N = { data: D };
  const cap = s => (s ? s[0].toUpperCase() + s.slice(1) : s), low = s => String(s || '').replace(/^(A|An|The) /, m => m.toLowerCase());
  const ING = () => world.cooking?.ingredients || {};
  const basket = () => H?.recipes?.basket?.() || {};
  const addBasket = (k, n = 1) => { if (!k) return; const b = basket(); b[k] = Math.min(60, (b[k] || 0) + n); };
  const takeBasket = (k, n = 1) => { const b = basket(); if ((b[k] || 0) < n) return false; b[k] -= n; if (!b[k]) delete b[k]; return true; };

  // ---- the kitchen: ingredients and recipes merged into world.cooking (only what isn't there already); likes ----
  { const W = world.cooking || (world.cooking = {}); W.ingredients ||= {}; W.recipes ||= [];
    for (const k in D.cooking?.ingredients || {}) if (!W.ingredients[k]) W.ingredients[k] = D.cooking.ingredients[k];
    for (const r of D.cooking?.recipes || []) if (!W.recipes.some(x => x.id === r.id)) W.recipes.push(r);
    for (const [id, l] of Object.entries(D.likes || {})) { const p = G.people[id]; if (p) p.def.likes = [...new Set([...(p.def.likes || []), ...l])]; } }
  // ---- gear at the hardware store's counter (data/shop.js stays as it is) ----
  const GEAR = Object.fromEntries((D.water?.gear || []).map(g => [g.id, g]));
  { const st = world.venues?.stores?.hardware_store; const sec = st?.sections?.find(s => /tool/i.test(s.name)) || st?.sections?.[0];
    if (sec) for (const g of D.water?.gear || []) if (!sec.items.some(it => it.id === 'gear:' + g.id)) sec.items.push(g.furniture ? { n: g.n, d: g.d, p: g.price, k: 'furniture', icon: 'plant', piece: { ...g.furniture }, stock: 3 } : { id: 'gear:' + g.id, n: g.n, d: g.d, p: g.price, k: 'gift', icon: 'rake', stock: 4 });
    const rake = sec?.items.find(it => it.n === 'A clam rake' && !it.id); if (rake) rake.id = 'gear:clam_rake'; }
  const hasGear = id => ME().gear[id] != null;
  function gearTick() { const bag = G.bag(); for (const it of bag.slice()) { const id = String(it.id || ''); if (id.startsWith('gear:') && GEAR[id.slice(5)]) { ME().gear[id.slice(5)] = today(); G.takeFromBag(it); ui.toast('In your satchel', GEAR[id.slice(5)].n); } } }

  // =====================================================================================================================
  // WHERE THINGS ARE: ground, edges, private land
  // =====================================================================================================================
  const sc0 = out(), W = sc0.w, Hh = sc0.h, gAt = (x, y) => sc0.ground[y]?.[x];
  const PL = D.privateLand || {}, PG = new Set(PL.ground || []);
  const mineDoors = new Set((PL.mine || []).flatMap(id => [id, ...(world.map.buildings || []).filter(b => b.home === id).map(b => b.id)]));
  const doorNear = (() => { const m = new Uint8Array(W * Hh), r = PL.door || 3; for (const d of sc0.doors) { if (mineDoors.has(d.building)) continue; for (let y = d.y - r; y <= d.y + r; y++) for (let x = d.x - r; x <= d.x + r; x++) if (x >= 0 && y >= 0 && x < W && y < Hh) m[y * W + x] = 1; } return m; })();
  const spotTiles = new Set(Object.values(sc0.spots || {}).filter(Array.isArray).map(s => `${Math.round(s[0])},${Math.round(s[1])}`));
  const privateAt = (x, y) => PG.has(gAt(x, y)) || doorNear[y * W + x] === 1;
  function nearGround(x, y, set, r) { for (let yy = y - r; yy <= y + r; yy++) for (let xx = x - r; xx <= x + r; xx++) if (set.has(gAt(xx, yy))) return true; return false; }
  function edgeOf(x, y, set) { let a = false, b = false; for (let yy = y - 1; yy <= y + 1; yy++) for (let xx = x - 1; xx <= x + 1; xx++) { const g = gAt(xx, yy); if (g == null) continue; if (set.has(g)) a = true; else b = true; } return a && b; }
  function lay(rule, salt, n, apart, taken = []) {
    const on = new Set(rule.on || []), ed = rule.edge && new Set(rule.edge), nr = rule.near && new Set(rule.near.on), cand = [];
    for (let y = 2; y < Hh - 2; y++) for (let x = 2; x < W - 2; x++) { if (!on.has(gAt(x, y)) || sc0.solid[y][x] || privateAt(x, y) || spotTiles.has(`${x},${y}`)) continue;
      if (rule.east && x < rule.east) continue; if (ed && !edgeOf(x, y, ed)) continue; if (nr && !nearGround(x, y, nr, rule.near.r || 2)) continue; if (rule.water && !nearGround(x, y, new Set(rule.water), 1)) continue;
      if (rule.nearAt && !rule.nearAt.some(([px, py]) => Math.hypot(px - x, py - y) < 9)) continue; cand.push([x, y, hash(x, y, salt)]); }
    cand.sort((a, b) => a[2] - b[2]); const got = [];
    for (const c of cand) { if (got.length >= n) break; if ([...got, ...taken].some(g => Math.hypot(g[0] - c[0], g[1] - c[1]) < apart)) continue; got.push(c); }
    return got; }

  // =====================================================================================================================
  // FORAGING
  // =====================================================================================================================
  const KINDS = [...(D.forage || [])]; if ((D.tracks || []).length) KINDS.push({ id: 'tracks', n: 'Tracks in the mud', word: 'tracks', on: ['forest', 'meadow', 'grass', 'marsh'], near: { on: ['stream', 'pond', 'ford', 'marsh'], r: 2 }, seasons: null, rain: 2, spots: 7, regrow: 2, give: null, track: true, look: { t: 'tracks', c: ['#6a4a2e'] } });
  const KIND = Object.fromEntries(KINDS.map(k => [k.id, k]));
  const finds = [], used = [];
  KINDS.forEach((k, ki) => { const got = lay(k, 300 + ki * 7, k.spots || 5, k.apart || 7, used); for (const [x, y] of got) { used.push([x, y]); const id = `${k.id}@${x},${y}`;
    const px = centre(x) + (hash(x, y, 51) - .5) * 6, py = y * TS + 12, seed = (strHash(id) >>> 0) % 997;
    const o = { kind: 'prop', t: 'nature_find', nature: { find: { id, k, x, y } }, p: {}, x: px, y: py, z: py, name: k.n, desc: '', hidden: true, paint: se => clusterSprite(k.look, seed, se) };
    finds.push(o); sc0.objects.push(o); } });
  const rainDays = () => G.state.hob?.rain || [];
  const rainedWithin = n => { const t = today(); return rainDays().some(d => d >= t - n) || ['rain', 'storm'].includes(G.state.weather); };
  function findUp(f) { const k = f.k, s = S(), t = today(), se = clock.season();
    if (k.seasons && !k.seasons.includes(se)) return false; if (k.rain && !rainedWithin(k.rain)) return false;
    const last = s.spots[f.id]; return last == null || t - last >= (k.regrow || 3); }
  let findKey = '';
  function refreshFinds(force) { const key = [today(), clock.season(), rainedWithin(3) ? 1 : 0, Object.keys(S().spots).length].join(':'); if (key === findKey && !force) return; findKey = key;
    for (const o of finds) { const up = findUp(o.nature.find); if (o.hidden === up) { o.hidden = !up; o.p = up ? { name: o.name } : {}; } } } // hidden: not to be tapped either
  // what you have on: shoes and the bottom half
  function kit(p = me()) { const o = (p.def.wardrobe || []).find(w => w.id === p.outfit), L = o?.layers || []; return { shoes: L.find(l => l.k === 'shoes')?.type || '', bottom: L.find(l => l.k === 'bottom')?.type || (L.some(l => l.k === 'dress') ? 'dress' : ''), outer: L.find(l => l.k === 'outer')?.type || '' }; }
  function dressedFor() { const C = D.clothes || {}, k = kit(); if ((C.bad?.shoes || []).includes(k.shoes)) return -1; if ((C.good?.shoes || []).includes(k.shoes) && (C.good?.bottom || []).includes(k.bottom)) return 1; return 0; }
  let clothesSaid = -1;
  function pickFind(o) { const f = o.nature.find, k = f.k, m = ME(), p = me(); if (!findUp(f)) return;
    p.face = o.x < p.x ? 'left' : o.x > p.x ? 'right' : p.face;
    // a look-alike: with the skill to tell, you know it; without, you're not sure, and leave it
    if (k.lookalike) { const know = lv(SK.forage) >= (k.sure || 3) || !!m.finds[k.id]; ui.look(know ? k.n : 'Mushrooms in the moss', know ? fill(pick(D.mushroomWords?.know || ['{n}.']), { n: k.n }) + ' ' + (k.lines?.[0] || '') : pick(D.mushroomWords?.unsure || ['You\'re not sure.']), []); if (know) m.finds[k.id] = m.finds[k.id] || { n: 0, first: today(), seen: 1 }; practise(SK.forage, .6); return; }
    if (k.twin && lv(SK.forage) < (k.sure || 3) && !m.finds[k.id]?.n && hash(f.x, f.y, today()) < .35) { ui.look('Mushrooms in the moss', pick(D.mushroomWords?.unsure || ['You\'re not sure.']), [{ t: 'Look again, closely', f: () => { practise(SK.forage, 1); if (lv(SK.forage) + Math.random() * 3 >= (k.sure || 3)) take(); else say(D.mushroomWords?.unsure); } }]); return; }
    take();
    function take() { const s = S(), dr = dressedFor(); s.spots[f.id] = today(); o.hidden = true; o.p = {};
      if (dr !== 0 && clothesSaid !== today() && (KIND[k.id].on || []).some(g => ['forest', 'meadow', 'marsh'].includes(g))) { clothesSaid = today(); setTimeout(() => say(dr > 0 ? D.clothes?.lines?.good : D.clothes?.lines?.bad), 1800); }
      const [lo, hi] = k.give?.n || [1, 1], n = Math.max(1, Math.round(lo + (hi - lo) * Math.random() + (k.give ? lv(SK.forage) * .08 : 0) + (dr > 0 ? .6 : dr < 0 ? -.8 : 0)));
      const rec = m.finds[k.id] || { n: 0, first: today() }, first = !rec.n; rec.n++; m.finds[k.id] = rec; let what = k.n, extra = '';
      if (k.track) { const tl = (D.tracks || []).filter(t => !t.rare || Math.random() < .25), tr = tl[Math.floor(hash(f.x, f.y, today()) * tl.length)] || D.tracks[0]; const r2 = m.tracks[tr.id] || { n: 0, first: today() }; r2.n++; m.tracks[tr.id] = r2; what = `Tracks: ${low(tr.n)}`; extra = tr.line; G.state.time += 4; }
      else if (k.give?.k) addBasket(k.give.k, n);
      else if (k.give?.mat) { m.mat[k.give.mat] = (m.mat[k.give.mat] || 0) + n; }
      if (k.kinds) { const se = clock.season(), ok = k.kinds.filter(x => !x[3] || x[3].includes(se)), sp = ok[Math.floor(Math.random() * ok.length)] || k.kinds[0]; what = sp[1]; const book = k.give?.mat === 'wildflowers' ? m.flowers : m.finds; const r3 = book[sp[0]] || { n: 0, first: today(), c: sp[2], k: k.id }; r3.n++; book[sp[0]] = r3;
        if (k.give?.mat === 'wildflowers') { (m.flowerCols ||= []).push(sp[2]); while (m.flowerCols.length > 8) m.flowerCols.shift(); } }
      G.state.time += 6; mood(first ? 4 : 2); practise(SK.forage, k.give?.k ? 1.4 : 1); G.sound?.ui?.('note');
      U.found({ n: what, k, count: k.track ? 0 : n, unit: k.give?.k ? (ING()[k.give.k]?.n || k.word) : D.mats?.[k.give?.mat]?.n, first, line: extra || (first ? k.lines?.[0] : pick(k.lines || [''])) });
      discover(); } }

  // =====================================================================================================================
  // THE WATER: the tide, the places, the gear, the permit, and the little games
  // =====================================================================================================================
  const WA = D.water || {}, T = WA.tide || { period: 12.42, phase: 3, low: -.35, high: .45 };
  const tide = (t = G.state.time) => Math.cos(2 * Math.PI * (t / 60 - T.phase) / T.period);
  const tideState = (t) => { const v = tide(t); return v < T.low ? 'low' : v > T.high ? 'high' : 'mid'; };
  function nextTide(kind, from = G.state.time) { for (let m = 0; m < 14 * 60; m += 10) { const v = tide(from + m), v2 = tide(from + m + 10); if (kind === 'low' ? v2 > v && v < T.low + .2 && tide(from + m - 10) >= v : v2 < v && v > T.high - .1 && tide(from + m - 10) <= v) return from + m; } return from; }
  const hhmm = t => { const h = ((t % 1440) + 1440) % 1440 / 60, H0 = Math.floor(h), mm = Math.round((h - H0) * 60 / 10) * 10; return `${((H0 + 11) % 12) + 1}${mm ? ':' + String(mm % 60).padStart(2, '0') : ''}${H0 < 12 ? 'am' : 'pm'}`; };
  const partOfDay = (h = clock.hour()) => { const [rise, set] = clock.sun(); return h >= rise - 1 && h < rise + 1.5 ? 'dawn' : h >= set - 1.5 && h < set + 1 ? 'dusk' : h >= rise + 1.5 && h < set - 1.5 ? 'day' : 'night'; };
  const CATCH = Object.fromEntries((D.catches || []).map(c => [c.id, c]));
  const marks = [];
  for (const [wid, w] of Object.entries(WA.ways || {})) {
    if (w.props) { // existing props: the jetty rocks, the rowboats on ponds
      for (const o of sc0.objects) { if (o.kind !== 'prop' || !w.props.includes(o.t) || (w.boat && o.p?.boat !== w.boat)) continue; const tx = tileOf(o.x), ty = tileOf(o.y - 4);
        if (!nearGround(tx, ty, new Set(w.water), 2)) continue; o.nature = { way: wid }; marks.push(o); } continue; }
    const got = lay({ on: w.on, water: w.water, nearAt: w.near }, 900 + strHash(wid) % 97, w.most || 4, w.apart || 8, marks.map(o => o.nature.at || [0, 0]));
    const sp = markSprite(wid === 'oyster' ? 'oyster' : wid);
    for (const [x, y] of got) { const px = centre(x), py = y * TS + 13; const o = { kind: 'prop', t: 'nature_mark', nature: { way: wid, at: [x, y] }, p: { name: w.n, desc: w.look || '' }, x: px, y: py, z: py, name: w.n, desc: w.look || '', paint: () => sp }; marks.push(o); sc0.objects.push(o); } }
  // the cabin's dock end fishes the pond too
  function wayCheck(wid) { const w = WA.ways[wid], L = WA.lines || {}, se = clock.season(), m = ME();
    if (clock.darkness() > .5 && wid !== 'surf' && wid !== 'pond') return L.dark;
    if (w.seasons && !w.seasons.includes(se)) return `${w.n}: not in ${se}. ${cap(w.seasons.join(' and '))}.`;
    if (w.gear && !hasGear(w.gear)) return fill(L.noGear || '', { gear: low(GEAR[w.gear]?.n || w.gear) });
    if (w.permit && !permitOk()) return WA.permit?.no;
    if (w.tide === 'low' && tideState() !== 'low') return fill(L.tideHigh || '', { low: hhmm(nextTide('low')) });
    if (w.tide === 'not high' && tideState() === 'high') return fill(L.tideHigh || '', { low: hhmm(nextTide('low')) });
    if (w.cold && ['winter', 'autumn', 'spring'].includes(se) && !hasGear(w.cold)) return L.cold;
    return null; }
  const permitOk = () => { const p = ME().permit; return p != null && Math.floor(p / 28) === Math.floor(today() / 28); }; // a permit is good for the year (four seasons of seven days)
  function poolFor(wid) { const w = WA.ways[wid], se = clock.season(), part = partOfDay(); return (w.catch || []).map(id => CATCH[id]).filter(c => c && (!c.seasons || c.seasons.includes(se)) && (!c.when || c.when.includes(part))); }
  function goFish(wid, o) {
    const why = wayCheck(wid); if (why) { ui.look(WA.ways[wid].n, why, wid === 'clam' || wid === 'oyster' || wid === 'mussel' ? [{ t: 'The tide table', f: () => U.tideCard() }] : []); return; }
    const w = WA.ways[wid], pool = poolFor(wid), p = me(); if (o) p.face = o.x < p.x ? 'left' : o.x > p.x ? 'right' : (o.y < p.y ? 'up' : 'down');
    const ctx = { pool, level: lv(SK.fish), where: `${cap(w.n)} · ${w.where || G.placeName()}`, best: partOfDay(), tide: tide(), words: D.games, quick: () => { const r = quickCatch(wid, pool, .5); land(wid, r, .5); } };
    const game = GU[w.game]?.(wid); if (!game || !G.gamesUI) { ctx.quick(); return; }
    G.ui.close?.(); G.gamesUI.open(game, ctx, res => { if (res.skipped) { ctx.quick(); return null; } const s = clamp(res.score ?? 0, 0, 1), got = res.S?.got?.length ? res.S.got : quickCatch(wid, pool, s); return land(wid, got, s); });
  }
  function quickCatch(wid, pool, s) { if (!pool.length) return []; const n = WA.ways[wid].game === 'rake' || WA.ways[wid].game === 'shore' ? Math.round(3 + s * 8) : s > .3 ? 1 + (s > .75 ? 1 : 0) : 0, got = [];
    for (let i = 0; i < n; i++) { const c = weighted(pool); if (c) got.push({ id: c.id, lb: c.w ? Math.round((c.w[0] + (c.w[1] - c.w[0]) * Math.pow(Math.random(), 2) * (.6 + s * .6)) * 10) / 10 : 0 }); } return got; }
  function weighted(pool) { let sum = 0; const w = pool.map(c => { const v = Math.pow(1 - (c.rare || 0), 1.6); sum += v; return v; }); let r = Math.random() * sum; for (let i = 0; i < pool.length; i++) { r -= w[i]; if (r <= 0) return pool[i]; } return pool[0]; }
  // what you brought home: the catch log, your basket, and the card
  function land(wid, got, s) {
    const m = ME(), lines = [], w = WA.ways[wid]; let kept = 0, best = false, firstN = 0;
    for (const g of got) { const c = CATCH[g.id]; if (!c) continue; const r = m.catch[c.id] || { n: 0, best: 0, first: today(), where: w.where }; if (!r.n) firstN++; r.n += g.n || 1; if (g.lb && g.lb > (r.best || 0)) { if (r.best) best = true; r.best = g.lb; } m.catch[c.id] = r;
      if (c.k && !c.release) { addBasket(c.k, g.n || 1); kept += g.n || 1; } }
    const groups = {}; for (const g of got) { const c = CATCH[g.id]; if (!c) continue; const e = groups[c.id] ||= { c, n: 0, lb: 0 }; e.n += g.n || 1; e.lb = Math.max(e.lb, g.lb || 0); }
    for (const { c, n, lb } of Object.values(groups)) lines.push(c.count ? `${c.n} ×${n}` : `${c.n}${lb ? ` · ${lb} lb` : ''}${c.release ? ' (let go)' : ''}`);
    G.state.time += 20 + Math.round(s * 25); mood(3 + s * 8); practise(SK.fish, 2 + s * 3); if (wid === 'clam' || wid === 'oyster' || wid === 'mussel') me().wet = me().wet || !hasGear('waders');
    discover(); const b = s >= .72 ? 'lovely' : s >= .45 ? 'good' : 'gentle', Gw = D.games || {};
    const first = got[0] && CATCH[got[0].id];
    return { band: b, title: Gw.bands?.[b] || b, line: got.length ? (first?.lines ? pick(first.lines) : '') : (Gw.end?.[b] || ''), grew: [...lines, ...(best ? [WA.lines?.best || 'A personal best!'] : []), ...(firstN ? [WA.lines?.first || 'New in your catch log'] : []), kept ? `${kept} into your basket` : '', `${G.skills?.by?.[SK.fish]?.n || 'Fishing'} · a little better`].filter(Boolean), done: Gw.done, again: () => goFish(wid) };
  }
  N.water = { tide, tideState, nextTide, hhmm, poolFor, goFish, land, wayCheck, permitOk, marks: () => marks, quickCatch };

  // =====================================================================================================================
  // BIRDS
  // =====================================================================================================================
  function habitatAt(p = me()) { if (p?.scene !== OUT) return null; const tx = tileOf(p.x), ty = tileOf(p.y - 4), HB = D.habitats || {}; const c = {}; for (let y = ty - 3; y <= ty + 3; y++) for (let x = tx - 3; x <= tx + 3; x++) { const h = HB[gAt(x, y)]; if (h) c[h] = (c[h] || 0) + (h === 'meadow' ? .7 : 1); } const best = Object.entries(c).sort((a, b) => b[1] - a[1])[0]; return best?.[0] || null; }
  function birdPool(hab = habitatAt()) { const se = clock.season(), part = partOfDay(); return (D.birds || []).filter(b => b.at.includes(hab) && (!b.seasons || b.seasons.includes(se)) && (!b.hours || b.hours.includes(part))); }
  function watch() { const hab = habitatAt(); if (!hab) { ui.look(D.book?.title || 'The field book', D.book?.watchNone || 'Nowhere much for birds here.', []); return; }
    const pool = birdPool(hab); if (!pool.length || clock.darkness() > .55 && !pool.some(b => b.hours?.includes('night'))) { ui.look('Watching for birds', 'Nothing about just now. The birds have their hours.', []); return; }
    const ctx = { pool, hab, glasses: hasGear('binoculars'), level: lv(SK.forage), words: D.games, where: `Watching for birds · ${G.placeName()}`, quick: () => { const b = weighted(pool); if (b) noteBird(b.id); G.state.time += 20; } };
    const game = GU.birds?.(); if (!game || !G.gamesUI) { ctx.quick(); return; } G.ui.close?.();
    G.gamesUI.open(game, ctx, res => { if (res.skipped) { ctx.quick(); return null; } const s = clamp(res.score ?? 0, 0, 1), seen = res.S?.noted || [], fresh = seen.filter(id => !ME().birds[id]?.n); for (const id of seen) noteBird(id);
      G.state.time += 25; mood(4 + s * 6); practise(SK.forage, 1 + s * 2); const b = s >= .72 ? 'lovely' : s >= .45 ? 'good' : 'gentle';
      return { band: b, title: D.games?.bands?.[b] || b, line: seen.length ? pick((D.birds.find(x => x.id === seen[0])?.lines) || ['']) : 'Leaves, light, and a song you couldn\'t place.', grew: [...new Set(seen)].map(id => (D.birds.find(x => x.id === id)?.n || id) + (fresh.includes(id) ? ' · new' : '')), done: D.games?.done, again: () => watch() }; }); }
  function noteBird(id) { const r = ME().birds[id] || { n: 0, first: today(), where: G.placeName(), season: clock.season() }; r.n++; ME().birds[id] = r; }
  N.birds = { habitatAt, pool: birdPool, watch, note: noteBird };

  // =====================================================================================================================
  // THE HOLLOW OAK
  // =====================================================================================================================
  const HO = D.hollow; let hollowObj = null;
  if (HO?.at) { const [x, y] = HO.at, px = centre(Math.floor(x)), py = (Math.floor(y) + 1) * TS - 2; if (!sc0.solid[Math.floor(y)]?.[Math.floor(x)]) sc0.solid[Math.floor(y)][Math.floor(x)] = true;
    hollowObj = { kind: 'prop', t: 'nature_hollow', nature: { hollow: true }, p: { name: HO.name, desc: HO.desc }, x: px, y: py, z: py, name: HO.name, desc: HO.desc, paint: se => hollowSprite(se) }; sc0.objects.push(hollowObj); }
  function hollowLook() { const m = ME(), se = clock.season(), key = se + Math.floor(today() / 28), L = HO.finds?.[se] || [];
    if ((m.hollow ||= {})[key] || !L.length) return ui.look(HO.name, `${HO.desc} Nothing in it this ${se} but the smell of old wood and leaves.`, []);
    m.hollow[key] = 1; const line = L[Math.floor(hash(today(), 3, 9) * L.length)]; const r = m.finds['hollow_' + se] || { n: 0, first: today(), line }; r.n++; r.line = line; m.finds['hollow_' + se] = r;
    if (HO.give?.[se]) m.mat[HO.give[se]] = (m.mat[HO.give[se]] || 0) + 1; mood(6); G.sound?.ui?.('note');
    ui.look(HO.name, `${HO.line || 'Something in the hollow.'} ${line}`, [{ t: 'Your field book', f: () => U.book('gather') }]); }

  // =====================================================================================================================
  // THE CABIN'S LAND: the orchard and the berries, the hives, the woodpile, compost, the cold frame, the herb pot
  // =====================================================================================================================
  const LA = D.land || {}, OR = LA.orchard || {};
  const fruitOf = o => { const kind = o.p?.kind, F = OR[kind]; return F ? { kind, F } : null; };
  const FRUIT_WHEN = { apple: ['autumn'], pear: ['autumn'], peach: ['summer'], plum: ['summer', 'autumn'], cherry: ['summer'], blueberry: ['summer'], blackberry: ['summer', 'autumn'], raspberry: ['summer'], currant: ['summer'] };
  const trees = sc0.objects.filter(o => o.kind === 'prop' && (o.t === 'fruit_tree' || o.t === 'berry_bush'));
  function treeLeft(o) { const st = S().trees[o.p.id || `${o.p.x},${o.p.y}`]; if (!st) return 1; return clamp(st.left + (today() - st.day) / (OR.regrow || 3), 0, 1); }
  function refreshTrees() { for (const o of trees) { const v = Math.round(treeLeft(o) * 4) / 4; if (o.p._fruit !== v) { o.p._fruit = v; o._sp = null; } } }
  function pickTree(o) { const f = fruitOf(o); if (!f) return; const se = clock.season(), when = FRUIT_WHEN[f.kind] || [], L = OR.lines || {};
    if (se === 'winter') return ui.look(o.name, L.winter || '', []);
    if (!when.includes(se)) return ui.look(o.name, se === 'spring' && o.t === 'fruit_tree' ? (L.blossom || '') : fill(L.green || '', { season: when.join(' and ') }), []);
    if (f.kind === 'cherry' && se === 'spring') return ui.look(o.name, L.blossom || '', []);
    const left = treeLeft(o); if (left < .25) return ui.look(o.name, L.bare || '', []);
    const n = Math.max(1, Math.round(f.F.n * left)); addBasket(f.F.k, n); S().trees[o.p.id || `${o.p.x},${o.p.y}`] = { day: today(), left: 0 }; refreshTrees();
    G.state.time += 8; mood(3); practise(SK.forage, .8); G.sound?.ui?.('note'); say(L.pick); ui.toast('In your basket', `${n} × ${f.F.word}`); live.own(0); discover(); }
  function hives() { const HV = LA.hives || {}, se = clock.season(), L = HV.lines || {}; if (!(HV.seasons || []).includes(se)) return ui.look('A beehive', L.cold || '', []);
    const last = S().hives ?? -99; if (today() - last < (HV.every || 5)) return ui.look('A beehive', L.wait || '', []);
    ui.look('A beehive', 'The bees come and go over the meadow in a steady hum.', [{ t: 'Take a frame of honey', f: () => ui.fade(() => { S().hives = today(); addBasket('honey', HV.honey || 2); ME().mat.beeswax = (ME().mat.beeswax || 0) + (HV.wax || 2); G.state.time += 30; mood(5); }, () => { say(L.take); ui.toast('From the hive', `Honey ×${HV.honey || 2} for your basket · beeswax ×${HV.wax || 2}`); discover(); }) }]); }
  function chop() { const WP = LA.woodpile || {}; const ctx = { level: lv('fitness'), words: D.games, where: 'The woodpile', quick: () => { ME().mat.firewood = (ME().mat.firewood || 0) + (WP.wood || 4); me().energy = clamp(me().energy - (WP.energy || 8), 0, 100); G.state.time += 30; } };
    const game = GU.chop?.(); if (!game || !G.gamesUI) return ctx.quick(); G.ui.close?.();
    G.gamesUI.open(game, ctx, res => { if (res.skipped) { ctx.quick(); return null; } const s = clamp(res.score ?? 0, 0, 1), n = Math.max(2, Math.round((WP.wood || 4) * (.6 + s * .6))); ME().mat.firewood = (ME().mat.firewood || 0) + n; me().energy = clamp(me().energy - (WP.energy || 8), 0, 100); G.state.time += 30; practise('fitness', 2); mood(4 + s * 5);
      const b = s >= .72 ? 'lovely' : s >= .45 ? 'good' : 'gentle'; return { band: b, title: D.games?.bands?.[b] || b, line: pick(WP.lines || ['']), grew: [`Split firewood ×${n}`, 'Fitness · a little better'], done: D.games?.done }; }); }
  N.scrap = n => { const s = S(); s.scraps = (s.scraps || 0) + n; s.scrapDay ??= today(); };
  function compost() { const C = LA.compost || {}, s = S(), L = C.lines || {}, gd = H?.garden?.mine?.() || (H?.garden?.beds?.().find(b => b.g.id === 'cabin')?.g);
    const ready = (s.scraps || 0) >= (C.need || 4) && today() - (s.scrapDay ?? today()) >= (C.ready || 3), acts = [];
    if (ready && gd) acts.push({ t: `Spread it on ${gd.name}`, f: () => ui.fade(() => { H.garden.enrich(gd.id, today() + (C.days || 7)); s.scraps = 0; s.scrapDay = null; G.state.time += 30; mood(4); practise('fitness', 1); }, () => say(L.spread)) });
    if (basket().seaweed) acts.push({ t: 'Add seaweed from your basket', f: () => { takeBasket('seaweed', Math.min(2, basket().seaweed)); N.scrap(2); say(L.add); } });
    ui.look('The compost heap', ready ? 'Black, crumbly, sweet-smelling: ready.' : (s.scraps || 0) ? L.wait : L.empty, acts); }
  function coldFrame(o) { const gd = H?.garden?.mine?.(); if (o?.t === 'cold_frame' || !gd) return ui.look('A cold frame', 'A low glass-lidded box over a bed. Lettuces in November, under glass.', []);
    if (H.garden.covered(gd.id)) return ui.look('Your cold frame', 'Set over your beds already: they\'ll grow on through the cold.', []);
    if (!hasGear('cold_frame')) return ui.look('A cold frame', 'The hardware store sells them: a glass-lidded box to set over a bed.', []);
    ui.fade(() => { H.garden.cover(gd.id); G.state.time += 20; }, () => say(LA.coldFrame?.line)); }
  function herbPot(o) { const HP = LA.herbPot || {}, key = (G.here() || '') + ':' + (o.f?.x ?? '') + ',' + (o.f?.y ?? ''), st = (S().pots[key] ||= { w: today(), cut: -1 }), L = HP.lines || {}, acts = [];
    if (st.cut !== today() && today() - st.w <= 2) acts.push({ t: 'Snip some herbs', f: () => { st.cut = today(); for (const h of HP.herbs || ['basil']) addBasket(h, 1); G.state.time += 3; say(L.snip); ui.toast('In your basket', (HP.herbs || []).join(', ')); } });
    if (st.w !== today()) acts.push({ t: 'Water them', f: () => { st.w = today(); say(L.water); } });
    ui.look(o.name || 'Herbs on the windowsill', st.cut === today() ? L.done : today() - st.w > 2 ? 'The pots have gone dry and sulky. Water them.' : 'Basil, mint and thyme in terracotta, leaning toward the light.', acts); }
  function herbSpiral() { const k = S().spiral === today(); if (k) return ui.look('The herb spiral', 'You\'ve cut from it today. It will grow back.', []); ui.look('The herb spiral', 'Thyme and rosemary on the dry top, mint and parsley in the damp at its foot.', [{ t: 'Cut a few herbs', f: () => { S().spiral = today(); for (const h of ['thyme', 'rosemary', 'mint', 'parsley']) addBasket(h, 1); ui.toast('In your basket', 'thyme, rosemary, mint, parsley'); G.state.time += 4; } }]); }

  // =====================================================================================================================
  // PRESERVES, MATERIALS, CRAFTS, AND WHAT YOU MAKE
  // =====================================================================================================================
  const PRE = Object.fromEntries((D.preserves || []).map(p => [p.id, p])), CR = Object.fromEntries((D.crafts || []).map(c => [c.id, c])), MATS = D.mats || {};
  const knowsPre = p => !p.teach || !!ME().known['pre:' + p.id] || (p.teach && (basket()[p.from[0]] || 0) >= 8); // you can work it out with plenty
  const preHave = p => p.from.reduce((a, k) => a + (basket()[k] || 0), 0);
  function putUp(p) { if (preHave(p) < p.n2) return false; let need = p.n2; for (const k of p.from) { while (need > 0 && takeBasket(k, 1)) need--; }
    ui.fade(() => { addBasket(p.makes, p.jars); G.state.time += p.mins || 40; mood(5); practise('cooking', 2); const m = ME(); m.made['pre:' + p.id] = (m.made['pre:' + p.id] || 0) + p.jars; }, () => { say(p.line); ui.toast('In your pantry', `${p.n} ×${p.jars}`); }); live.own(0); return true; }
  // the materials you have, including shells and sea glass from your collection (a piece used is a piece gone)
  function shellsOf(glass) { const sh = H?.me?.().shells || {}, sp = ME().spent; return (H?.shells?.finds || []).filter(f => !!f.glass === glass && sh[f.id]).map(f => ({ id: f.id, c: f.look?.c, n: Math.max(0, (sh[f.id].n || 0) - (sp[f.id] || 0)) })).filter(x => x.n > 0); }
  function have(id) { if (id === 'sea_glass') return shellsOf(true).reduce((a, x) => a + x.n, 0); if (id === 'shells') return shellsOf(false).reduce((a, x) => a + x.n, 0);
    if (id === 'dye') return ['dye_blue', 'dye_plum', 'dye_gold'].reduce((a, k) => a + (ME().mat[k] || 0), 0); if (id.startsWith('k_')) return basket()[id.slice(2)] || 0; return ME().mat[id] || 0; }
  function spend(id, n) { const cols = [];
    if (id === 'sea_glass' || id === 'shells') { const L = shellsOf(id === 'sea_glass').sort((a, b) => b.n - a.n); while (n > 0 && L.length) { for (const x of L) { if (n <= 0) break; if (x.n <= 0) continue; ME().spent[x.id] = (ME().spent[x.id] || 0) + 1; x.n--; n--; cols.push(x.c); } if (L.every(x => x.n <= 0)) break; } return cols; }
    if (id === 'dye') { for (const k of ['dye_blue', 'dye_plum', 'dye_gold']) if ((ME().mat[k] || 0) >= n) { ME().mat[k] -= n; return [MATS[k]?.c]; } return []; }
    if (id.startsWith('k_')) { takeBasket(id.slice(2), n); return [ING()[id.slice(2)]?.c]; }
    ME().mat[id] = Math.max(0, (ME().mat[id] || 0) - n); if (id === 'wildflowers') return (ME().flowerCols || []).slice(-4); return [MATS[id]?.c]; }
  const canMake = c => Object.entries(c.need || {}).every(([k, n]) => have(k) >= n);
  const knows = c => !!ME().known[c.id] || (!c.teach && !!ME().made[c.id]);
  // discovered: holding everything a craft needs (and nobody need teach it) for the first time
  function discover() { const m = ME(), fresh = []; for (const c of D.crafts || []) { if (m.known[c.id] || c.teach) continue; if (canMake(c)) { m.known[c.id] = 'found'; fresh.push(c); } }
    if (fresh.length) setTimeout(() => { ui.toast('You could make something', fresh.map(c => c.n).join(', ')); ui.inner(`Turning them over in your hands, you see it: ${low(fresh[0].n)}. The craft bench, when you're next by one.`); }, 1400); }
  function make(c, onDone) { if (!knows(c) || !canMake(c)) return false;
    const go = q => { const cols = []; for (const [k, n] of Object.entries(c.need || {})) cols.push(...spend(k, n)); const m = ME(); m.made[c.id] = (m.made[c.id] || 0) + 1;
      G.state.time += 40; mood(6 + q * 6); practise(SK.craft, 2 + q * 3); if (c.skill) practise(c.skill, 1.5);
      let it = null; if (c.as === 'mat') { m.mat[c.mat] = (m.mat[c.mat] || 0) + (c.n2 || 1); } else { it = itemOf(c, cols.filter(Boolean), q); G.bag().push(it); }
      discover(); onDone?.(it, q); return it; };
    const pv = Object.keys(c.need || {}).flatMap(k => k === 'sea_glass' || k === 'shells' ? shellsOf(k === 'sea_glass').map(x => x.c) : k === 'wildflowers' ? (ME().flowerCols || []).slice(-4) : k === 'dye' ? ['dye_blue', 'dye_plum', 'dye_gold'].filter(d => ME().mat[d]).map(d => MATS[d].c) : []).filter(Boolean);
    const ctx = { craft: c, cols: pv.length ? pv : null, level: lv(SK.craft), words: D.games, where: `${c.n} · the craft bench`, quick: () => go(.5) };
    const game = GU.craft?.(c); if (!game || !G.gamesUI) { go(.5); return true; } G.ui.close?.();
    G.gamesUI.open(game, ctx, res => { if (res.skipped) { ctx.quick(); return null; } const q = clamp(res.score ?? 0, 0, 1), it = go(q), b = q >= .72 ? 'lovely' : q >= .45 ? 'good' : 'gentle';
      return { band: b, title: D.games?.bands?.[b] || b, line: c.line || '', grew: [it ? `${it.name} · in your bag` : `${MATS[c.mat]?.n || c.n} · ×${c.n2 || 1}`, `${G.skills?.by?.[SK.craft]?.n || 'Making'} · a little better`], done: D.games?.done }; });
    return true; }
  function itemOf(c, cols, q) { const base = { id: 'craft:' + c.id, name: c.n, desc: c.line?.split('.')[0] + '.', kind: 'gift', craft: c.id, cols: cols.slice(0, 6), q, tags: [...(c.tags || []), c.id], value: Math.round((c.value || 10) * (.7 + q * .6)) };
    if (c.as === 'wear') base.wear = c.layer; if (c.as === 'wall' || c.as === 'floor' || c.as === 'over') base.decor = c.as; return base; }
  // a jar for giving (out of your pantry into your bag), and back again
  function jarOut(id) { const p = (D.preserves || []).find(x => x.makes === id); if (!p || !takeBasket(id, 1)) return null; const it = { id: 'jar:' + p.id, name: p.jar, desc: `${p.n}, put up by your own hands.`, kind: 'gift', jar: p.makes, tags: ['preserves', 'handmade', p.id, p.makes], value: p.value || 8 }; G.bag().push(it); return it; }
  function jarIn(it) { G.takeFromBag(it); addBasket(it.jar, 1); }
  // what you make, really: home to your storage (build mode), on you (a layer on what you're wearing)
  function sendHome(it) { const c = CR[it.craft], p = me(); if (!c) return false; const sc = G.scene(p.def.home?.scene); if (!sc?.home) { ui.toast('Nowhere to send it', 'You don\'t have a home of your own here.'); return false; }
    const k = sc.home.building || sc.home.id, list = ((G.state.stash ||= {})[k] ||= []);
    const piece = c.as === 'wall' ? { t: c.t, decor: true, w: c.w || 1, cols: it.cols, kind: c.kind, name: c.n, desc: c.line?.split('.')[0] + '.', price: it.value } : { t: c.t, w: 1, d: 1, c: c.c, cols: it.cols, name: c.n, desc: c.line?.split('.')[0] + '.', price: it.value };
    list.push(piece); G.takeFromBag(it); if (me().held?.item === it) me().held = null; ui.toast(`Home to ${G.household?.(sc.id)?.title || sc.name}`, `${c.n}: in Storage. Redecorate to hang or place it.`); return true; }
  function wear(it) { const p = me(), c = CR[it.craft]; if (!c?.layer) return false; const o = (p.def.wardrobe || []).find(w => w.id === p.outfit); if (!o) return false;
    const L = { ...c.layer, c: it.cols?.[0] || '#9ad0c8', made: c.id }; if (c.layer.type === 'beads') L.c2 = it.cols?.[1];
    const layers = [...(o.layers || []).filter(l => l.k !== L.k), L], name = `${o.name.replace(/, with .*$/, '')}, with ${low(c.n)}`;
    let no = null; try { no = G.glam?.saveLook ? G.glam.saveLook(p, layers, name, o.for, o.season) : null; } catch (e) { console.warn(e); }
    if (!no) { no = { ...o, id: 'own_made_' + strHash(name + G.state.time).toString(36), name, layers, look: true }; (p.def.wardrobe ||= []).push(no); }
    p.outfit = no.id; p.dressedByPlayer = true; G.pcacheClear?.(); G.takeFromBag(it); (ME().worn ||= {})[c.id] = today(); say(`You put on ${low(c.n)}. It catches the light.`); return no; }
  N.make = { make, knows, canMake, have, discover, preserves: D.preserves || [], crafts: D.crafts || [], putUp, knowsPre, preHave, jarOut, jarIn, sendHome, wear, itemOf, mats: MATS };

  // =====================================================================================================================
  // SELLING: the farm stand, the market, the gallery
  // =====================================================================================================================
  const SE = D.sell || {};
  function sellables(kind) { const out2 = [], bk = basket(), price = SE.basket || {}, cut = SE.cut?.[kind] ?? 1;
    if (kind !== 'gallery') for (const [k, n] of Object.entries(bk)) { if (!n) continue; const p = (D.preserves || []).find(x => x.makes === k), v = p ? p.value : price[k]; if (!v) continue; out2.push({ k, n, name: ING()[k]?.n || k, unit: Math.max(1, Math.round(v * cut)), from: 'basket', jar: !!p }); }
    for (const it of G.bag()) { if (!it.craft && !it.jar) continue; const c = CR[it.craft]; if (kind === 'farm' && it.craft) continue; const v = Math.round((it.value || 10) * cut * (kind === 'gallery' && c && !c.art && !c.decor ? .8 : 1)); if (kind === 'gallery' && !it.craft) continue; out2.push({ it, n: 1, name: it.name, unit: v, from: 'bag' }); }
    return out2; }
  function sell(kind, rows) { let total = 0; for (const r of rows) { const n = r.take ?? r.n; if (!n) continue; if (r.from === 'basket') { const have2 = basket()[r.k] || 0, k = Math.min(n, have2); if (!k) continue; takeBasket(r.k, k); total += k * r.unit; } else { G.takeFromBag(r.it); total += r.unit; } }
    if (!total) return 0; me().money += total; const m = ME(); m.sold.total = (m.sold.total || 0) + total; m.sold[kind] = (m.sold[kind] || 0) + total; m.sold.last = today(); G.sound?.ui?.('chime'); G.business?.sale?.(kind, total, me()); return total; }
  function sellHere() { const p = me(); if (!p) return null; if (p.scene === 'gallery' || (SE.places?.gallery || []).includes(p.scene)) return 'gallery';
    if (p.scene !== OUT) return null; const tx = p.x / TS, ty = p.y / TS;
    for (const id of SE.places?.farm || []) { const pl = G.places[id]; if (pl?.scene === OUT && pl.spots.some(s => Array.isArray(s) && Math.hypot(s[0] - tx, s[1] - ty) < 6)) return 'farm'; }
    for (const id of SE.places?.market || []) { const pl = G.places[id]; if (pl?.scene === OUT && pl.spots.some(s => Array.isArray(s) && Math.hypot(s[0] - tx, s[1] - ty) < 8)) return 'market'; }
    if (sc0.objects.some(o => o.market && !o.hidden && Math.hypot(o.x / TS - tx, o.y / TS - ty) < 8)) return 'market'; return null; }
  N.sell = { sellables, sell, here: sellHere, at: kind => U.sell(kind) };

  // =====================================================================================================================
  // LIVING OFF THE LAND: own meals, no bought food, a streak
  // =====================================================================================================================
  const LV = D.live || {};
  const live = (() => { let ownPending = 0, money = null;
    const day = (d = today()) => (ME().land.days ||= {})[d] ||= { own: 0, bought: 0, other: 0 };
    function close(d) { const m = ME(), L = m.land, r = L.days?.[d]; if (!r || L.closed?.[d]) return; (L.closed ||= {})[d] = 1;
      if (r.own >= 1 && !r.bought) { L.streak = (L.streak || 0) + 1; L.best = Math.max(L.best || 0, L.streak); L.total = (L.total || 0) + 1; if (L.streak === 7) setTimeout(() => { ui.toast(LV.lines?.diary || 'Off the land', LV.lines?.week || 'A week without the shops.'); }, 2500); }
      else if (r.bought) L.streak = 0;
      for (const k of Object.keys(L.days)) if (+k < d - 14) delete L.days[k]; for (const k of Object.keys(L.closed)) if (+k < d - 14) delete L.closed[k]; }
    return { day, close,
      own() { ownPending = performance.now() + 2500; },
      cooked(e) { if (e.n && e.ownN / e.n >= (LV.share || .5)) ownPending = performance.now() + 120000; },
      fed(p, v) { if (!p?.playing || v <= 0) return; const r = day(); if (ownPending > performance.now()) { r.own++; ownPending = 0; if (r.own === 1 && !r.bought) setTimeout(() => say(LV.lines?.day), 1600); } else if (money != null && p.money < money) r.bought++; else r.other++; },
      tick() { const p = me(); if (p) money = p.money; const t = today(); if (live.last != null && t > live.last) for (let d = live.last; d < t; d++) close(d); live.last = t; },
      today() { const r = day(); return r.own >= 1 && !r.bought; }, last: null, eatOwn(k) { if (!takeBasket(k, 1)) return false; live.own(1); G.feed?.(me(), 10); mood(2); return true; } }; })();
  G.on('fed', (p, v) => live.fed(p, v), { name: 'nature:land' });
  G.on('cooked', e => live.cooked(e), { name: 'nature:land' });
  N.live = live;

  // =====================================================================================================================
  // THE CABIN: arriving, staying, the honour box, friends to stay, the cast's rare retreats, a calm
  // =====================================================================================================================
  const CB = D.cabin || {}, CL = CB.lines || {}, CABIN_NAME = G.places[CB.place]?.name || 'The cabin';
  const atCabin = (p = me()) => !!p && (p.scene === CB.scene || (p.scene === OUT && G.placeName(p) === CABIN_NAME));
  let calmAcc = 0, lastT = null, wasHere = false;
  function cabinTick() { const p = me(); if (!p) return; const here = atCabin(p), s = S().cabin, t = G.state.time;
    if (here && !wasHere && s.arrived !== today()) { s.arrived = today(); setTimeout(() => say(CL.arrive), 900); mood(3); }
    wasHere = here;
    if (here && lastT != null) { if (t - lastT > 300 && p.scene === CB.scene && clock.hour() < 12 && s.woke !== today()) { s.woke = today(); s.nights = (s.nights || 0) + 1; mood(8); setTimeout(() => say([...[].concat(CL.stay || []), CL.morning].filter(Boolean)), 1200); }
      calmAcc += Math.max(0, Math.min(60, t - lastT)); if (calmAcc >= 30) { calmAcc = 0; if (p.mood < 88) mood(1); if (p.stress != null) p.stress = Math.max(0, p.stress - 1); } }
    lastT = t; }
  function honourBox() { const acts = [{ t: `Leave ${G.price(CB.rate || 20)} for the night`, f: () => { if (!G.venues?.pay?.(CB.rate || 20)) return; S().cabin.paid = (S().cabin.paid || 0) + (CB.rate || 20); say(CL.box, { money: G.price(CB.rate || 20) }); } }];
    const jar = (D.preserves || []).find(p => basket()[p.makes]); if (jar) acts.push({ t: `Leave a jar of ${low(jar.n)} instead`, f: () => { takeBasket(jar.makes, 1); S().cabin.jars = (S().cabin.jars || 0) + 1; say(CL.boxFree); } });
    acts.push({ t: 'Read the guest book', f: () => ui.look('The guest book', pick(CL.guestbook || ['We were happy.']), [{ t: 'Write in it', f: () => { S().cabin.wrote = today(); say('You write the date, your name, and after a while: we were happy. It turns out to be true.'); mood(3); } }]) });
    acts.push({ t: CL.invite || 'Ask friends to stay…', f: () => U.askToStay() });
    ui.look('The honour box', `STAY AS LONG AS YOU LIKE. LEAVE WHAT'S FAIR. LEAVE IT AS YOU FOUND IT.${S().cabin.nights ? ` You've stayed ${S().cabin.nights} ${S().cabin.nights === 1 ? 'night' : 'nights'}.` : ''}`, acts); }
  // friends to stay: they say yes from how they feel about you, come up the path, and stay the night (or till Monday)
  function askToStay(ids, weekend) { const out2 = []; for (const id of ids) { const p = G.people[id]; if (!p) continue; const R = G.social.rel(id, me().id), busy = /work|lifeguard|shoot/.test(G.routineNow?.(p)?.act || '');
      const yes = (R.f || 0) >= 8 && !busy || (R.f || 0) >= 30; if (yes) { const end = weekend ? clock.at(clock.day() + (7 - today() % 7 || 7), 11) : clock.at(clock.day() + 1, 10.5); S().guests = S().guests.filter(g => g.id !== id); S().guests.push({ id, from: G.state.time + 30, until: end }); }
      out2.push({ id, yes }); setTimeout(() => G.notes?.deliver?.(me().id, { from: id, kind: 'note', text: yes ? fill(pick(['The cabin? Yes. Yes. I\'ll bring something for the fire.', 'I\'ve heard about that place. On my way, {name}.', 'Give me an hour. I\'m bringing marshmallows.']), { name: me().short }) : pick(['I can\'t, not this time. Next time, I promise.', 'Oh, I wish I could. Another time?']) }), 1500 + out2.length * 900); }
    return out2; }
  const BEDS = ['cabin_bed_1', 'cabin_bed_2', 'cabin_bed_3', 'cabin_bed_4', 'cabin_bed_5'];
  function steer(p, force) { const s = S(); if (p.playing || p.hold || p.follow) return false; const h = clock.hour(), cs = G.scene(CB.scene);
    const g = s.guests.find(x => x.id === p.id); if (g) { if (G.state.time > g.until) { s.guests = s.guests.filter(x => x !== g); return false; } if (G.state.time < g.from) return false;
      const i = s.guests.indexOf(g); let goal;
      if (h >= 22.5 || h < 8) { const sp = cs?.spots[BEDS[i % BEDS.length]]; if (sp) goal = { scene: CB.scene, x: sp[0], y: sp[1] - 1, pose: 'sleep', act: 'sleep', place: CB.inside, bed: BEDS[i % BEDS.length] }; }
      else if (h >= 18.5) { const sp = [[190.6, 28.6, 'sit'], [192.4, 26.8, 'sit'], [193, 29.8, 'sit'], [189.6, 26.4, 'stand']][i % 4]; goal = { scene: OUT, x: Math.floor(sp[0]), y: Math.floor(sp[1]), pose: sp[2], act: 'sit', place: CB.place }; }
      else { const pl = G.places[CB.place], sp = pl?.spots?.[(i + Math.floor(h / 3)) % pl.spots.length]; if (sp) goal = { scene: OUT, x: Math.floor(sp[0]), y: Math.floor(sp[1]), pose: sp[2] || 'stand', act: 'stroll', place: CB.place }; }
      if (!goal) return false; const key = `cabin:${goal.scene}:${goal.x},${goal.y}:${goal.pose}`; if (!force && p.goalKey === key && p.goal) return true; p.goalKey = key; p.goal = goal; p.path = null;
      if (p.scene !== goal.scene && p.scene !== G.here()) { p.scene = null; p.transitUntil = clock.time + 10; } else if (p.scene !== goal.scene) { const r = G.routeTo?.(p.scene, goal.scene); if (r?.length) p.route = r; }
      if (!g.came && p.scene) { g.came = 1; if (atCabin()) setTimeout(() => say(CL.came, { who: p.short }), 600); } return true; }
    // the cast's rare retreats: on a day the hash allows, at their hours
    for (const r of CB.retreats || []) { if (r.who !== p.id || h < r.hours[0] || h >= r.hours[1]) continue; if (r.low && (p.mood ?? 60) > r.low) continue; if (hash(strHash(p.id) % 997, today(), 17) > r.chance) continue;
      if (/work|lifeguard|shoot/.test(G.routineNow?.(p)?.act || '') || G.planFor?.(p.id)) continue;
      let goal; if (typeof r.at === 'string') { const sc = r.scene ? G.scene(r.scene) : out(), sp = sc?.spots[r.at]; if (!sp) continue; goal = { scene: r.scene || OUT, x: sp[0], y: sp[1], pose: sp[2] === 'sit' || sp[2] === 'lie' ? sp[2] : 'sit', face: sp[3], act: r.act, place: r.scene ? CB.inside : CB.place }; }
      else goal = { scene: OUT, x: Math.floor(r.at[0]), y: Math.floor(r.at[1]), pose: r.at[2] || 'stand', face: r.at[3], act: r.act, place: CB.place };
      const key = `retreat:${r.who}:${today()}`; if (!force && p.goalKey === key && p.goal) return true; p.goalKey = key; p.goal = goal; p.path = null;
      if (p.scene !== goal.scene) { if (p.scene && p.scene === G.here()) { const rt = G.routeTo?.(p.scene, goal.scene); if (rt?.length) { p.route = rt; return true; } } p.scene = null; p.transitUntil = clock.time + 12; }
      if (p.occasion !== 'day' && !p.dressedByPlayer) { p.occasion = 'day'; dress(p, 'day', clock.season()); } if (!(s.cabin.seen ||= {})[key] && atCabin()) { s.cabin.seen[key] = 1; setTimeout(() => ui.inner(r.line), 2400); } return true; }
    return false; }
  G.on('decide', (p, force) => steer(p, force), { priority: 19, name: 'nature:cabin' });
  function swim() { const se = clock.season(), L = CL; if (se === 'winter' || (se !== 'summer' && clock.hour() < 10)) return ui.look('The swimming ladder', L.swimCold || 'Not today.', []);
    ui.look('The swimming ladder', 'Three iron rungs down off the end of the dock into water the colour of tea.', [{ t: 'Climb down and swim', f: () => ui.fade(() => { const p = me(); p.wet = true; G.freshen?.(p, 30); G.state.time += 25; mood(10); practise('swimming', 2); }, () => say(L.swim)) }]); }
  function fire(o) { const night = clock.darkness() > .3 || clock.hour() >= 19, acts = [];
    if (night && (ME().mat.firewood || 0) >= 1) acts.push({ t: 'Light the fire and make s\'mores', f: () => ui.fade(() => { ME().mat.firewood--; G.state.time += 40; mood(9); G.feed?.(me(), 8); for (const q of G.peopleHere().filter(q => q !== me() && !q.extra && dist(q.x, q.y, me().x, me().y) < 8 * TS)) { G.social?.bump?.(q.id, me().id, 3); q.mood = clamp((q.mood ?? 60) + 5, 0, 100); } }, () => say(CL.fire)) });
    else if (night) acts.push({ t: 'Chop some firewood first', f: () => chop() });
    ui.look(o.name || 'The fire pit', night ? 'A ring of fieldstones by the water. The dark coming down over the pond.' : (o.desc || 'A ring of fieldstones by the water.'), acts); }
  N.cabin = { atCabin, askToStay, guests: () => S().guests, honourBox, steer, swim };

  // =====================================================================================================================
  // TEACHERS: the talk menu
  // =====================================================================================================================
  G.on('talkMenu', c => { const { npc } = c; let { choices } = c; const main = (choices || []).some(x => x.t === 'Goodbye') && (choices || []).some(x => x.t === 'Chat') && !(choices || []).some(x => x.t === 'Hang up');
    const Tt = (D.teach || {})[npc?.id]; if (!main || !npc || npc.playing || !Tt) return; const m = ME(), list = [...(Tt.crafts || []), ...(Tt.preserves || []).map(id => 'pre:' + id)]; if (list.every(id => m.known[id])) return;
    const i = choices.findIndex(x => x.t === 'Goodbye'); c.choices = [...choices.slice(0, i), { t: Tt.ask, f: () => { const R = G.social.rel(npc.id, me().id);
      if ((R.f || 0) < (Tt.min || 0)) return ui.converse(npc, 'neutral', [fill(pick(Tt.no || ['Another time.']), { name: me().short })], [{ t: 'Fair enough', f: () => ui.close() }]);
      for (const id of list) m.known[id] = npc.id; G.social.bump(npc.id, me().id, 3); G.emote?.(npc, 'heart', 2200); G.sound?.ui?.('note');
      ui.converse(npc, 'smile', [fill(pick(Tt.yes || ['Here.']), { name: me().short })], [{ t: 'Thank you', f: () => { ui.close(); ui.toast(`${npc.short} taught you`, list.map(id => id.startsWith('pre:') ? PRE[id.slice(4)]?.n : CR[id]?.n).filter(Boolean).join(', ')); } }]); } }, ...choices.slice(i)]; }, { priority: 9, name: 'nature:teach' });

  // =====================================================================================================================
  // TAPS, LABELS, MENUS, THE TICK
  // =====================================================================================================================
  const near = (o, r = 2.4) => { const p = me(); return p && dist(p.x, p.y, o.x, o.y) < r * TS; };
  const claim = (o, labelOnly) => { const n = o.nature || o.obj?.nature, oo = o.obj || o;
    if (n?.find) { if (labelOnly) return n.find.k.lookalike || (n.find.k.twin && !ME().finds[n.find.k.id]?.n) ? 'Look at the mushrooms' : n.find.k.track ? 'Look at the tracks' : `Pick ${n.find.k.give?.mat ? 'up' : ''} the ${n.find.k.word}`.replace('Pick  the', 'Pick the').replace(/^Pick up the (a |an )/, 'Pick up $1'); pickFind(oo); return true; }
    if (n?.way) { const w = WA.ways[n.way]; if (labelOnly) return w.label || w.n; goFish(n.way, oo); return true; }
    if (n?.hollow) { if (labelOnly) return 'Look in the hollow'; hollowLook(); return true; }
    if (oo.kind === 'prop') { const t = oo.t;
      if (t === 'fruit_tree' || t === 'berry_bush') { const f = fruitOf(oo); if (!f) return false; if (labelOnly) return FRUIT_WHEN[f.kind]?.includes(clock.season()) && treeLeft(oo) >= .25 && !(f.kind === 'cherry' && clock.season() === 'spring') ? `Pick the ${f.F.word}` : `Look at the ${oo.name ? low(oo.name).replace(/^(a|an) /, '') : 'tree'}`; pickTree(oo); return true; }
      if (t === 'beehive') { if (labelOnly) return 'The beehive'; hives(); return true; }
      if (t === 'woodpile') { if (labelOnly) return 'Split some wood'; ui.look(oo.name, oo.p?.desc || '', [{ t: 'Split some wood', f: () => chop() }]); return true; }
      if (t === 'compost') { if (labelOnly) return 'The compost heap'; compost(); return true; }
      if (t === 'cold_frame') { if (labelOnly) return 'Look at the cold frame'; coldFrame(oo); return true; }
      if (t === 'herb_spiral') { if (labelOnly) return 'Cut a few herbs'; herbSpiral(); return true; }
      if (t === 'greenhouse') { if (labelOnly) return 'Look in the greenhouse'; ui.look(oo.name, `${oo.p?.desc || ''} The beds out here grow on through the winter, under its eye.`, []); return true; }
      if (t === 'honour_box') { if (labelOnly) return 'The honour box'; honourBox(); return true; }
      if (t === 'swim_ladder') { if (labelOnly) return 'Swim from the dock'; swim(); return true; }
      if (t === 'rocker' || t === 'porch_swing') { if (labelOnly) return t === 'rocker' ? 'Rock a while' : 'Sit on the swing'; ui.look(oo.name, oo.p?.desc || '', [{ t: 'Sit a while', f: () => ui.fade(() => { G.state.time += 30; mood(7); me().energy = clamp(me().energy + 4, 0, 100); }, () => say(t === 'rocker' ? CL.rock : CL.porchSwing)) }]); return true; }
      if (t === 'firepit' && atCabin()) { if (labelOnly) return 'The fire pit'; fire(oo); return true; }
      if (t === 'trustees') { if (labelOnly) return 'The bay constable\'s hut'; trustees(); return true; }
      if (t === 'hammock' && atCabin()) { if (labelOnly) return 'Lie in the hammock'; ui.look(oo.name, oo.p?.desc || '', [{ t: 'Lie in the hammock a while', f: () => ui.fade(() => { G.state.time += 60; mood(9); me().energy = clamp(me().energy + 15, 0, 100); }, () => say(CL.hammock)) }]); return true; }
      if (t === 'roses' && !['dune', 'sand'].includes(gAt(tileOf(oo.x), tileOf(oo.y - 4))) && !(oo.p?.acts)) { if (labelOnly) return 'Admire the roses'; const gd = [...out().doors].some(d => Math.hypot(d.x - tileOf(oo.x), d.y - tileOf(oo.y)) < 14 && /grand_dune/.test(d.building)); ui.look(gd ? 'Margaret\'s roses' : 'Roses', gd ? PL.roses : PL.garden, []); return true; } }
    if (oo.kind === 'furniture') { const t = oo.t;
      if (t === 'craft_bench') { if (labelOnly) return 'The craft bench'; U.bench(); return true; }
      if (t === 'herb_pot') { if (labelOnly) return 'The herbs on the sill'; herbPot(oo); return true; } }
    return false; };
  G.venues?.claimers?.unshift(claim);
  N.label = o => { if (!o) return null; try { return claim(o, true) || null; } catch (e) { return null; } };
  function trustees() { const P = WA.permit || {}, acts = [];
    if (!permitOk()) acts.push({ t: `A shellfish permit (${G.price(P.price || 15)})`, f: () => { if (!G.venues?.pay?.(P.price || 15)) return; ME().permit = today(); ui.toast('Shellfish permit', `${P.n}: good for the year.`); say(P.hut?.[0]); } });
    acts.push({ t: 'Read the tide table', f: () => U.tideCard() });
    ui.look('The bay constable\'s hut', permitOk() ? 'Your permit is pinned inside your hat, the way the old clammers do it. ' + pick(P.hut || ['']).split('.').slice(-2).join('.') : pick(P.hut || ['']), acts); }
  // the stove's menu: put up preserves
  G.on('menu', (items, o) => { if (!o || (o.use !== 'cook' && (o.f?.use || '') !== 'cook' && !['stove', 'wood_stove'].includes(o.t))) return; return [...(items || []), { t: 'Put up preserves…', f: () => U.preserves() }]; }, { name: 'nature:preserves' });
  // the venue chip: sell where they buy; the cabin's own
  G.venueUI?.providers.push(d => { const k = sellHere(); const acts = []; if (k) acts.push({ t: k === 'gallery' ? 'Show what you\'ve made…' : 'Sell your basket…', f: () => U.sell(k) });
    if (atCabin()) acts.push({ t: CL.invite || 'Ask friends to stay…', f: () => U.askToStay() });
    if (me()?.scene === OUT && habitatAt()) acts.push({ t: D.book?.watch || 'Watch for birds…', f: () => watch() });
    return acts.length ? { title: d ? '' : (atCabin() ? CABIN_NAME : k === 'farm' ? 'The farm stand' : k === 'market' ? 'The market' : ''), acts } : null; });
  // the diary: living off the land, and the tide
  G.on('diary', pane => { try { const L = ME().land, r = live.day(), lines = LV.lines || {}; const row = document.createElement('div'); row.className = 'row';
      const st = L.streak || 0, ok = r.own >= 1 && !r.bought; row.innerHTML = `<span><b>${ok ? lines.diary + ' today' : lines.diary || 'Off the land'}</b><br><small>${ok ? '' : r.own ? 'You bought food today. Tomorrow, maybe.' : (lines.none || '')}${st ? ' ' + fill(lines.streak || '{n} days', { n: st }) + '.' : ''}${L.best > st ? ' ' + fill(lines.best || '', { n: L.best }) + '.' : ''} ${cap(D.book?.tide || 'Tide')}: ${tideState()}, ${fill(D.book?.lowAt || 'low water at {low}', { low: hhmm(nextTide('low')) })}.</small></span>`;
      const box = document.createElement('div'); box.className = 'list'; box.style.marginBottom = '8px'; box.appendChild(row); const h = pane.querySelector('h3'); if (h) h.before(box); else pane.prepend(box); } catch (e) { console.error(e); } }, { name: 'nature:diary' });
  // mist on still water at dawn (and in fog): soft bands over the cabin's pond and Georgica
  const ponds = (() => { const L = []; const seen = new Uint8Array(W * Hh); for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) { if (seen[y * W + x] || gAt(x, y) !== 'pond') continue; let x0 = x, x1 = x, y0 = y, y1 = y; const q = [[x, y]]; seen[y * W + x] = 1; let n = 0;
    while (q.length) { const [a, b] = q.pop(); n++; x0 = Math.min(x0, a); x1 = Math.max(x1, a); y0 = Math.min(y0, b); y1 = Math.max(y1, b); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = a + dx, ny = b + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= Hh || seen[ny * W + nx] || gAt(nx, ny) !== 'pond') continue; seen[ny * W + nx] = 1; q.push([nx, ny]); } }
    if (n > 30) L.push({ x: x0 * TS, y: y0 * TS, w: (x1 - x0 + 1) * TS, h: (y1 - y0 + 1) * TS }); } return L; })();
  function mistNow() { const [rise] = clock.sun(), h = clock.hour(), se = clock.season(); let a = h > rise - 1.2 && h < rise + 2.2 ? 1 - Math.abs(h - (rise + .3)) / 1.9 : 0; a *= se === 'summer' ? .55 : .85; if (G.state.weather === 'fog') a = Math.max(a, .7); return clamp(a, 0, .85); }
  G.on('draw', (list, sc) => { if (sc?.id !== OUT) return; const a = mistNow(); if (a <= .02) return; const t = performance.now(); for (const P of ponds) list.push({ x: P.x, y: P.y + P.h, z: P.y + P.h * .7, drawPerson: ctx => drawMist(ctx, P.x, P.y, P.w, P.h, t, a) }); }, { name: 'nature:mist' });

  let acc = 0;
  function tick(dt) { acc += dt; if (acc < .5) return; acc = 0; try { refreshFinds(); refreshTrees(); gearTick(); live.tick(); cabinTick(); } catch (e) { console.error('[nature]', e); } }
  G.on('tick', dt => tick(dt), { name: 'nature' });

  const GU = natureGames(G);
  const U = makeNatureUI(G, ui, root, N);
  N.ui = U; N.book = tab => U.book(tab); N.me = ME; N.S = S; N.finds = () => finds; N.kinds = KIND; N.hollow = () => hollowObj; N.trees = () => trees; N.games = GU; N.watch = watch; N.chop = chop; N.hives = hives; N.compost = compost; N.pickFind = pickFind; N.pickTree = pickTree; N.trustees = trustees; N.refresh = () => { findKey = ''; refreshFinds(true); refreshTrees(); };
  refreshFinds(true); refreshTrees();
  return N;
}
