// LOOPS: cozy things to do for ever, all optional, nothing to lose (data: world.hobbies; pictures: render/hobbies.js;
// panels: ui/hobbies.js; the recipe box lives in the kitchen, ui/cook.js).
// - A garden at home: beds by each home's door (world.hobbies.outdoorSpots, checked against the ground and moved to good
//   ground if need be). Seeds from the shops (added to their sections), planted in season, watered (rain does it too),
//   growing a stage a watered day, blooming or ripening only in their seasons; annuals are over when the season turns,
//   perennials rest. Cut flowers go in the bag (a gift people may love, or a vase on a table at home); vegetables and herbs
//   go in your basket for the kitchen.
// - Shells and sea glass: a few glints a day on the sand by the water (by ground type), more after a storm; a book of finds;
//   a dish of them on a table at home.
// - Fishing off any dock at the water's edge: hold to cast, wait, strike on the bite; catches by season and hour; keep for
//   the kitchen or let go.
// - The recipe box (cook.js asks here): cards for what you've cooked and what people have given you.
// - The Summer Fair once a year on the green: stalls, a pie contest, sandcastles on the beach, a dinghy race off the marina
//   (FEEL's G.feel.race if there is one, else a race to watch and cheer), townspeople, ribbons, and being remembered for it.
// Saved as state.hob = { day, rain: [days], storm: [days], gardens: { id: { beds: [{ s, g, w, p, h, over }] } }, me: { personId:
//   { box, shells, fish, basket, ribbons, fame } }, decor: [vases, dishes, rosettes on tables], taken: { day, ids }, fest: { dayIndex:
//   { ... } } }: all bounded (decor by age and count, fest the last three fairs, fame the last six wins).
import { TS, clamp, pick, fill, strHash, hash, dist, chance } from '../core/util.js';
import { tileOf, centre } from '../world/path.js';
import { addProp } from '../world/scene.js';
import { bedSprite, perBed, drawGlint, tackleSprite, vaseSprite, dishSprite, rosetteSprite, stallSprite, castleSprite } from '../render/hobbies.js';
import { makeHobbiesUI } from '../ui/hobbies.js';
import { dress } from './people.js';

const TOPS = { dining_table: 9, table: 13, coffee_table: 6, side_table: 14, desk: 18, counter: 17, bar: 18, booth: 13.5, island: 17, kitchen_island: 17, pastry_case: 17, console: 14, nightstand: 12, sideboard: 15 };
const SEASONS = ['spring', 'summer', 'autumn', 'winter'];

export function makeHobbies(G, ui, root) {
  const { world, clock } = G, D = world.hobbies || {}, GD = D.garden || {}, SH = D.shells || {}, FI = D.fishing || {}, CK = D.cooking || {}, FE = D.festival || {};
  const SPOTS = D.outdoorSpots || {};
  const out = () => G.outdoor, OUT = world.map.id;
  const S = () => { const s = (G.state.hob ||= {}); s.gardens ||= {}; s.me ||= {}; s.decor ||= []; s.fest ||= {}; s.rain ||= []; s.storm ||= []; return s; };
  const ME = (id = G.me()?.id) => { const m = (S().me[id] ||= {}); m.box ||= {}; m.shells ||= {}; m.fish ||= {}; m.basket ||= {}; m.ribbons ||= []; m.fame ||= []; m.said ||= {}; return m; };
  const today = () => clock.dayIndex();
  const seasonOn = d => G.state.seasonOverride || clock.seasonOn(d);
  const say = (v, vars = {}) => { const l = [].concat(v || []); if (l.length) { const v2 = { name: G.me()?.short || '', ...vars }; ui.inner(G.voice ? G.voice.pick(l, v2) : fill(pick(l), v2)); } }; // MINDS: a line that fits the hour
  const H = { data: D };
  const lower = s => String(s || '').replace(/^(A|An|The) /, m => m.toLowerCase());
  const nameOf = id => G.people[id]?.short || id;
  const groundAt = (x, y) => out().ground[y]?.[x];

  // ---- the kitchen: extra ingredients and recipes, merged into world.cooking (only what isn't there already) ----
  { const W = world.cooking || (world.cooking = {}); W.ingredients ||= {}; W.recipes ||= [];
    for (const k in CK.ingredients || {}) if (!W.ingredients[k]) W.ingredients[k] = CK.ingredients[k];
    for (const r of CK.recipes || []) if (!W.recipes.some(x => x.id === r.id)) W.recipes.push(r); }
  // ---- seed packets in the shops, in season (data/shop.js stays as it is) ----
  const SEED = Object.fromEntries((GD.seeds || []).map(s => [s.id, s]));
  const packetName = s => s.pack || (/seedling|bulb|crown|tuber|runner|clove|seed potato|climbing/i.test(s.n) ? s.n : s.n + ' seeds');
  const low = s => /^[A-Z][a-z]+( [A-Z][a-z]+)?'s /.test(s || '') ? s : String(s || '').replace(/^(A|An|The|[A-Z][a-z]+) /, (m, w) => w === 'French' ? m : m.toLowerCase()); // a name keeps its capital: Gran Dunn's pie
  const plantLabel = sd => /^(A|An) /.test(packetName(sd)) ? `Plant ${low(packetName(sd))}` : `Plant the ${low(packetName(sd))}`;
  const sList = l => l.length === 1 ? l[0] : l.slice(0, -1).join(', ') + ' or ' + l.at(-1);
  { const stores = world.venues?.stores || {};
    for (const [shop, section] of Object.entries(GD.shops || {})) { const st = stores[shop]; if (!st?.sections) continue; const sec = st.sections.find(x => x.name === section || x.at === section) || st.sections[0];
      for (const s of GD.seeds || []) { if (![].concat(s.shops || s.shop || 'florist').includes(shop) || sec.items.some(it => it.id === 'seed:' + s.id)) continue; // NATURE: a seed may be sold in several shops (`shops`)
        sec.items.push({ id: 'seed:' + s.id, n: packetName(s), d: `Plant in ${sList(s.sow)}. ${s.kind === 'flower' ? `Flowers in ${sList(s.ripe)}` : `Ready in ${sList(s.ripe)}`}${s.perennial ? '; comes back every year' : ''}.`, p: s.price || 4, k: 'seeds', icon: 'candy', stock: 8, season: s.sow }); } } }

  // =====================================================================================================================
  // THE GARDEN
  // =====================================================================================================================
  const beds = []; // { g: garden, i, x, y, w, style, obj }
  const doorOf = home => { const r = G.routeTo?.(home, OUT); const e = r?.length ? r[r.length - 1] : null; return e && e.to === OUT ? e.arrive : null; };
  const spotTiles = new Set(Object.values(out().spots || {}).filter(Array.isArray).map(s => `${Math.round(s[0])},${Math.round(s[1])}`));
  const doorTiles = () => out().doors.map(d => [d.x, d.y]);
  function bedOk(x, y, w, style) {
    const sc = out(), ok = new Set((GD.ground || {})[style] || ['lawn', 'grass']), near = doorTiles();
    for (let i = 0; i < w; i++) { const tx = x + i; if (tx < 1 || y < 1 || tx >= sc.w - 1 || y >= sc.h - 1) return false;
      if (sc.solid[y][tx] || !ok.has(sc.ground[y][tx]) || spotTiles.has(`${tx},${y}`)) return false;
      if (near.some(([dx, dy]) => Math.abs(dx - tx) <= 1 && Math.abs(dy - y) <= 1)) return false; }
    if (beds.some(b => b.y >= y - 1 && b.y <= y + 1 && b.x <= x + w && b.x + b.w >= x)) return false; // a path round every bed
    let front = false; for (let i = 0; i < w; i++) if (sc.solid[y + 1]?.[x + i] === false) front = true; return front; }
  function layGardens() {
    const sc = out();
    for (const gd of GD.gardens || []) { const door = gd.homes.map(doorOf).find(Boolean); if (!door) continue;
      const want = (SPOTS.gardens || {})[gd.id] || [[2, 2, 2, gd.style || 'bed'], [-3, 2, 2, gd.style || 'bed']];
      want.forEach(([dx, dy, w, style], i) => { style ||= gd.style || 'bed'; let x = door[0] + dx, y = door[1] + dy;
        if (!bedOk(x, y, w, style)) { let best = null, bd = 1e9; // good ground near the same door
          for (let yy = door[1] - 10; yy <= door[1] + 10; yy++) for (let xx = door[0] - 10; xx <= door[0] + 10; xx++) { const d = Math.hypot(xx - x, (yy - y) * 1.3) + Math.hypot(xx - door[0], yy - door[1]) * .5; if (d < bd && bedOk(xx, yy, w, style)) { bd = d; best = [xx, yy]; } }
          if (!best) return; [x, y] = best; }
        for (let k = 0; k < w; k++) sc.solid[y][x + k] = true;
        const b = { g: gd, i, x, y, w, style }; beds.push(b); b.obj = bedObject(b); sc.objects.push(b.obj); }); }
  }
  const GS = gid => { const s = (S().gardens[gid] ||= { beds: [] }); return s; };
  // a garden nobody's played yet is the household's own: something in season, growing through the week. The first time
  // whoever lives there tends it, it becomes theirs to keep (state), as it stands
  function virtual(b) { const se = clock.season(), d = today(), pool = (GD.seeds || []).filter(x => x.grow.includes(se) && x.ripe.includes(se));
    const sd = pool[Math.floor(hash(strHash(b.g.id) % 9973, b.i * 31 + Math.floor(d / 28), SEASONS.indexOf(se) + 1) * pool.length)]; return sd ? { s: sd.id, g: Math.min(sd.days, clock.dayOfSeason() + 1), w: d, v: 1 } : {}; }
  const touched = gd => !!S().gardens[gd.id]?.touched;
  function own(gd) { const gs = GS(gd.id); if (gs.touched) return; gs.touched = 1; for (const b of beds) if (b.g === gd) { const v = virtual(b); delete v.v; gs.beds[b.i] = v; } }
  const BS = b => { if (!touched(b.g)) return virtual(b); const L = GS(b.g.id).beds; return (L[b.i] ||= {}); };
  function stageOf(st, seed) { if (!st.s) return -1; if (st.over) return 0; const k = (st.g || 0) / seed.days; let s = !st.g ? 0 : k >= 1 ? 4 : k >= .66 ? 3 : k >= .33 ? 2 : 1;
    const se = clock.season(), next = SEASONS[(SEASONS.indexOf(se) + 1) % 4];
    if (s >= 3 && !seed.ripe.includes(se)) s = seed.ripe.includes(next) && clock.dayOfSeason() >= 5 ? 3 : 2; // buds only shortly before their season; tulips in autumn are just leaves
    return s; }
  const resting = (st, seed) => !!(seed?.perennial && !st.over && !seed.grow.includes(clock.season()));
  const rainedToday = () => S().rain.includes(today());
  const wetBed = st => st.w === today() || rainedToday();
  function bedObject(b) {
    const W = b.w * TS, o = { kind: 'prop', t: 'loops_bed', loops: { bed: b }, p: { name: b.g.name }, name: b.g.name, desc: '', x: b.x * TS + W / 2, y: (b.y + 1) * TS - 2, z: (b.y + 1) * TS - 2,
      paint: se => { const st = BS(b), seed = SEED[st.s], s = seed ? stageOf(st, seed) : -1, rest = resting(st, seed);
        const plants = seed ? Array.from({ length: perBed(seed.look, b.w, b.style) }, () => ({ look: seed.look, st: { s: Math.max(0, s), over: !!st.over, rest } })) : [];
        const sp = bedSprite(b.style, b.w, plants, wetBed(st), strHash(b.g.id) + b.i * 97, se); sp.ox -= W / 2; return sp; } };
    o._key = ''; return o; }
  const bedKey = b => { const st = BS(b), seed = SEED[st.s]; return [st.s || '', seed ? stageOf(st, seed) : '', st.over ? 1 : 0, resting(st, seed) ? 1 : 0, wetBed(st) ? 1 : 0].join(':'); };
  function refreshBeds() { for (const b of beds) { const k = bedKey(b); if (k !== b.obj._key) { b.obj._key = k; b.obj._sp = null; } } }

  // a day passes: what was watered (or rained on) grows a stage; the season's turn finishes annuals and rests perennials
  function growDays() {
    const s = S(), t = today(); if (s.day == null) { s.day = t; return; } if (t <= s.day) return;
    for (let d = Math.max(s.day, t - 28); d < t; d++) { const se = seasonOn(d), rained = s.rain.includes(d), storm = s.storm.includes(d);
      for (const gid in s.gardens) { const cov = covered(gid), rich = (s.rich?.[gid] || -1) >= d; for (const st of s.gardens[gid].beds) { const seed = st && SEED[st.s]; if (!seed || st.over) continue;
        if ((st.w === d || rained || (cov && st.w >= d - 1)) && (seed.grow.includes(se) || (cov && se === 'winter' && seed.kind !== 'flower'))) st.g = Math.min(seed.days, (st.g || 0) + (rich ? 2 : 1)); // NATURE: under glass it grows in winter; compost doubles a week's growth
        if (storm && !cov && seed.look?.t === 'tall' && st.g > 1) st.g--; } } } // NATURE: a storm flattens the tall ones
    const se = clock.season();
    for (const gid in s.gardens) for (const st of s.gardens[gid].beds) { const seed = st && SEED[st.s]; if (seed && !st.over && !seed.grow.includes(se) && !seed.perennial && !(covered(gid) && se === 'winter' && seed.kind !== 'flower')) st.over = 1; }
    s.day = t; s.rain = s.rain.filter(d => d > t - 4); s.storm = s.storm.filter(d => d > t - 4); refreshBeds();
  }
  const covered = gid => (GD.covered || []).includes(gid) || !!S().covers?.[gid]; // NATURE: a greenhouse, or a cold frame you set over it
  const packets = () => G.bag().filter(it => String(it.id || '').startsWith('seed:') && SEED[it.id.slice(5)]);
  function plantIn(b, it) { own(b.g); const seed = SEED[it.id.slice(5)], st = BS(b); G.takeFromBag(it); Object.keys(st).forEach(k => delete st[k]); Object.assign(st, { s: seed.id, g: 0, w: today(), p: today() });
    const me = G.me(); ui.fade(() => { G.state.time += 15; me.mood = clamp(me.mood + 3, 0, 100); }, () => say(GD.lines?.plant, { seed: seed.word || low(seed.n), it: /s$/.test(seed.word || seed.n) ? 'them' : 'it', s: /s$/.test(seed.word || seed.n) ? '' : 'es' })); G.sound?.ui?.('click'); refreshBeds(); }
  function waterGarden(gd) { own(gd); const me = G.me(); for (const b of beds) if (b.g === gd) { const st = BS(b); if (st.s) st.w = today(); }
    ui.fade(() => { G.state.time += 10; me.mood = clamp(me.mood + 2, 0, 100); }, () => say(GD.lines?.water)); refreshBeds(); }
  function harvest(b) { own(b.g); const st = BS(b), seed = SEED[st.s], me = G.me(); if (!seed) return;
    if (seed.cut) { const c = seed.cut; G.bag().push({ id: c.gift || 'flowers', name: c.n, desc: c.d, kind: 'gift', flowers: true, romantic: !!c.romantic, garden: seed.id }); ui.toast('In your bag', `${c.n}: a vase at home, or a bouquet for someone.`); say(GD.lines?.cut); }
    if (seed.pick) { const k = seed.pick.k, n = seed.pick.n || 1, bk = ME().basket; bk[k] = Math.min(40, (bk[k] || 0) + n); const ing = world.cooking?.ingredients?.[k]; ui.toast('In your basket', `${n} × ${seed.word || low(ing?.n || k)}, for the kitchen.`); say(GD.lines?.pick); }
    st.h = (st.h || 0) + 1; G.state.time += 10; me.mood = clamp(me.mood + 4, 0, 100);
    if (seed.again) st.g = Math.max(1, seed.days - 1); else { for (const k of Object.keys(st)) delete st[k]; }
    (ME().grown ||= {})[seed.id] = ((ME().grown || {})[seed.id] || 0) + 1; G.sound?.ui?.('note'); refreshBeds(); G.nature?.scrap?.(1); } // NATURE: trimmings for the compost
  function clearBed(b) { own(b.g); const st = BS(b), seed = SEED[st.s]; const flowered = seed && st.over && (seed.kind !== 'veg' || st.h) && (st.h || st.g >= seed.days); G.nature?.scrap?.(1); // NATURE: veg that cropped leaves seed too; the old plants go on the compost
    for (const k of Object.keys(st)) delete st[k]; ui.fade(() => { G.state.time += 15; }, () => { say(GD.lines?.over, { seed: seed?.word || low(seed?.n || ''), has: /s$/.test(seed?.word || '') ? 'have' : 'has', its: /s$/.test(seed?.word || '') ? 'their' : 'its', it: /s$/.test(seed?.word || '') ? 'them' : 'it' });
      if (flowered) { G.bag().push({ id: 'seed:' + seed.id, name: packetName(seed) + ' (saved)', desc: 'Seed you saved yourself, in a paper envelope.', kind: 'gift' }); setTimeout(() => say(GD.lines?.saved, { seed: seed.word || low(seed.n) }), 2200); } }); refreshBeds(); }
  const growLine = (st, seed) => { const L = GD.lines || {}, s = stageOf(st, seed);
    if (st.over) return fill(pick([].concat(L.over || '')).split('.')[0] + '.', { seed: seed.n, has: 'has', its: 'its', it: 'it' });
    if (resting(st, seed)) return fill(L.rest || '', { seed: seed.n, season: SEASONS[(SEASONS.indexOf(clock.season()) + 1) % 4] });
    if (s === 4) return `${seed.n}: ${seed.kind === 'flower' ? L.ripeFlower : L.ripeVeg}`;
    if (s < 4 && (st.g || 0) >= seed.days) return `${seed.n}: ${seed.kind === 'flower' ? (s === 3 ? 'in bud, and waiting for' : 'grown, and waiting for') : 'grown; it ripens in'} ${sList(seed.ripe)}.`;
    return `${seed.n}: ${L.grows?.[s] || ''}`; };
  function bedMenu(b) {
    if (!mayTend(b.g)) { const st = BS(b), seed = SEED[st.s], home = b.g.homes.map(h => G.household?.(h)?.title).find(Boolean) || 'Somebody';
      return ui.look(cap(b.g.name), `${seed ? growLine(st, seed) : 'An empty bed.'} ${home}'s garden: you admire it and keep your hands to yourself.`, [{ t: 'Your garden book', f: () => U.book('garden') }]); }
    const st = BS(b), seed = SEED[st.s], acts = [], L = GD.lines || {}, wateredToday = beds.some(x => x.g === b.g && BS(x).s && BS(x).w === today());
    let text;
    if (!seed) { const have = packets(), se = clock.season(), now = have.filter(it => SEED[it.id.slice(5)].sow.includes(se)), later = have.filter(it => !SEED[it.id.slice(5)].sow.includes(se));
      const seen = new Set(); for (const it of now) { const sd = SEED[it.id.slice(5)]; if (seen.has(sd.id)) continue; seen.add(sd.id); acts.push({ t: plantLabel(sd), f: () => plantIn(b, it) }); }
      text = pick(L.empty || ['An empty bed.']);
      if (!have.length) text += ' ' + (L.noSeeds || '');
      else if (later.length && !now.length) { const sd = SEED[later[0].id.slice(5)]; text += ' ' + fill(L.notNow || '', { seed: sd.word || low(sd.n), it: /s$/.test(sd.word || sd.n) ? 'them' : 'it', when: `Plant in ${sList(sd.sow)}.` }); } }
    else { text = growLine(st, seed) + (wetBed(st) ? (rainedToday() ? ' ' + (L.rained || '') : ' Watered today.') : ' The soil is dry.');
      const s = stageOf(st, seed);
      if (st.over) acts.push({ t: 'Clear the bed', f: () => clearBed(b) });
      else { if (s === 4) acts.push({ t: seed.cut ? `Cut some ${seed.word || low(seed.n)}` : `Pick the ${seed.word || low(seed.n)}`, f: () => harvest(b) });
        if (!wateredToday && !rainedToday() && !resting(st, seed)) acts.push({ t: 'Water the garden', f: () => waterGarden(b.g) });
        acts.push({ t: 'Pull them up', f: () => ui.choose('Pull them up?', `${seed.n} will go on the compost.`, [{ t: 'Pull them up', f: () => { own(b.g); const st = BS(b); for (const k of Object.keys(st)) delete st[k]; refreshBeds(); say('You pull them up and rake the soil smooth.'); } }, { t: 'Leave them', f: () => {} }]) }); } }
    acts.push({ t: 'Your garden book', f: () => U.book('garden') });
    ui.look(cap(b.g.name), text, acts);
  }
  const cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;
  const bedLabel = b => { const st = BS(b), seed = SEED[st.s]; if (!mayTend(b.g)) return seed ? `Look at the ${seed.word || low(seed.n)}` : 'Look at the garden'; if (!seed) return 'Plant something';
    const s = stageOf(st, seed); if (st.over) return 'Clear the bed'; if (s === 4) return seed.cut ? `Cut the ${seed.word || low(seed.n)}` : `Pick the ${seed.word || low(seed.n)}`;
    if (!beds.some(x => x.g === b.g && BS(x).s && BS(x).w === today()) && !rainedToday() && !resting(st, seed)) return 'Water the garden'; return `Look at the ${seed.word || low(seed.n)}`; };
  // the garden that belongs to where you live; a garden that's nobody's (`open`: the cabin's) anyone may tend
  const mayTend = g => g === myGarden() || !!g.open; // NATURE
  const myGarden = (p = G.me()) => { const h = p?.def.home?.scene; return (GD.gardens || []).find(g => g.homes.includes(h) || g.homes.some(x => G.scene(x)?.home?.building && G.scene(x).home.building === G.scene(h)?.home?.building)) || null; };
  H.garden = { beds: () => beds, mine: myGarden, mayTend, covered, cover: gid => { (S().covers ||= {})[gid] = 1; refreshBeds(); }, enrich: (gid, until) => { (S().rich ||= {})[gid] = until; }, own, state: BS, seed: id => SEED[id], stage: stageOf, resting, line: growLine, packets, SEED };

  // =====================================================================================================================
  // VASES, DISHES AND ROSETTES ON TABLES AT HOME
  // =====================================================================================================================
  const decor = () => S().decor;
  const pics = new Map();
  function decorPic(d) { const age = today() - d.at, k = d.k + ':' + (d.k === 'vase' ? d.look + ':' + Math.min(3, age) : d.k === 'dish' ? (d.n || 0) : d.c); let c = pics.get(k); if (c) return c;
    if (d.k === 'vase') { const seed = SEED[d.look]; c = vaseSprite(seed?.look || { t: 'cottage', c: d.cols || ['#f2b8c8', '#fbf4f0', '#e88aa4'] }, age); }
    else if (d.k === 'dish') { const looks = Object.keys(ME(d.by).shells).map(id => SH.finds?.find(f => f.id === id)?.look).filter(Boolean); c = dishSprite(looks.length ? looks : [{ t: 'jingle', c: '#f2d690' }]); }
    else c = rosetteSprite(d.c || '#2a4ab0', d.place || '1');
    if (pics.size > 60) pics.clear(); pics.set(k, c); return c; }
  function tableAt(sc, d) { return sc?.objects.find(o => o.kind === 'furniture' && TOPS[o.t] != null && o.y === d.ty && d.x >= o.x - 1 && d.x <= o.x + (o.f.w || 1) * TS + 1); }
  function setDown(k, extra, quiet) { const me = G.me(), o = G.inventory?.tableNear(me); if (!o) { ui.toast('No table here', 'Stand by a table, a desk or a side table.'); return false; }
    const w = (o.f.w || 1) * TS, here = decor().filter(d => d.scene === me.scene && d.ty === o.y), plates = (G.state.plates || []).filter(q => q.scene === me.scene && Math.abs(q.ty - o.y) < 1);
    let x = clamp(me.x, o.x + 5, o.x + w - 5); for (let i = 0; i < 8 && [...here, ...plates].some(q => Math.abs(q.x - x) < 8); i++) x = clamp(x + (i % 2 ? -1 : 1) * 8 * (i + 1), o.x + 4, o.x + w - 4);
    if (k !== 'rosette') for (const d of decor().filter(d => d.k === k && d.home === me.def.home?.scene && d.by === me.id)) decor().splice(decor().indexOf(d), 1); // one vase, one dish per home
    decor().push({ k, scene: me.scene, x, ty: o.y, y: o.y - TOPS[o.t], at: today(), by: me.id, home: me.def.home?.scene, ...extra });
    while (decor().length > 24) decor().shift(); G.sound?.ui?.('click'); return true; }
  H.arrange = it => { const me = G.me(); if (!G.atHome()) { ui.toast('At home', 'A vase wants a table of your own.'); return; }
    if (!setDown('vase', { look: it.garden || null, name: it.name.replace(/, cut this morning|from the garden|A bunch of |A jar of |A posy of |A bundle of /gi, '').trim(), cols: it.garden ? null : ['#f2b8c8', '#fbf4f0', '#e88aa4', '#f6d8e0'] })) return;
    G.takeFromBag(it); if (me.held?.item === it) me.held = null; ui.close?.(); say(GD.lines?.vase); me.mood = clamp(me.mood + 5, 0, 100); };
  H.setRosette = it => { if (!setDown('rosette', { c: it.rosette, place: it.place })) return; G.takeFromBag(it); ui.close?.(); say(`You set the rosette out where you'll see it. ${it.name.replace(/^An? /, 'A ')}.`); };
  H.setDish = () => { if (!G.atHome()) return ui.toast('At home', 'Somewhere of your own, by a table.'); if (setDown('dish', { n: Object.keys(ME().shells).length })) { ui.close?.(); say(SH.lines?.dish); } };
  function decorTick() { const t = today(); for (const d of decor().slice()) if (d.k === 'vase' && t - d.at > 5) decor().splice(decor().indexOf(d), 1); }
  G.venues?.drawers?.push((sc, list) => { for (const d of decor()) if (d.scene === sc.id) { const sp = decorPic(d), k = d.k === 'vase' ? .62 : d.k === 'dish' ? .6 : .5;
    list.push({ x: d.x, y: d.ty, z: d.ty + .8, drawPerson: ctx => ctx.drawImage(sp.c, d.x + sp.ox * k, d.y + 1 + sp.oy * k, sp.w * k, sp.h * k) }); } });
  // the flowers on the table make the room: once a day, coming into it
  let vaseRoom = '';
  function vaseMood() { const me = G.me(), sc = G.scene(me?.scene); if (!sc?.inside) { vaseRoom = ''; return; } const room = sc.roomAt?.[tileOf(me.y - 4)]?.[tileOf(me.x)], key = sc.id + '#' + room; if (key === vaseRoom) return; vaseRoom = key;
    const d = decor().find(v => v.k === 'vase' && v.scene === sc.id && sc.roomAt?.[tileOf(v.ty - 4)]?.[tileOf(v.x)] === room && today() - v.at < 4); if (!d) return;
    const m = ME(); if (m.vaseDay === today()) return; m.vaseDay = today(); me.mood = clamp(me.mood + 3, 0, 100); setTimeout(() => say(GD.lines?.vaseMood, { flowers: low(d.name || 'flowers') }), 900); }

  // =====================================================================================================================
  // SHELLS AND SEA GLASS
  // =====================================================================================================================
  const FIND = Object.fromEntries((SH.finds || []).map(f => [f.id, f]));
  const sandTiles = { ocean: [], bay: [] };
  { const sc = out(), W = sc.w, Hh = sc.h, sand = new Set(SH.sand || ['sand']), wet = SH.wet || 4, typeOf = {};
    for (const [k, l] of Object.entries(SH.water || { ocean: ['ocean'], bay: ['bay'] })) for (const g of l) typeOf[g] = k;
    // a breadth-first wave out from the water, a few tiles deep, remembering which water it came from
    const dd = new Int16Array(W * Hh).fill(-1), from = new Array(W * Hh), q = [];
    for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) { const t = typeOf[sc.ground[y][x]]; if (t) { dd[y * W + x] = 0; from[y * W + x] = t; q.push(y * W + x); } }
    for (let h = 0; h < q.length; h++) { const i = q[h], x = i % W, y = (i / W) | 0; if (dd[i] >= wet) continue;
      for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) { if (nx < 0 || ny < 0 || nx >= W || ny >= Hh) continue; const j = ny * W + nx; if (dd[j] >= 0 || !sand.has(sc.ground[ny][nx])) continue; dd[j] = dd[i] + 1; from[j] = from[i]; q.push(j); } }
    for (let i = 0; i < W * Hh; i++) if (dd[i] > 0 && !sc.solid[(i / W) | 0][i % W]) sandTiles[from[i]]?.push(i); }
  const stormy = d => S().storm.includes(d) || /storm|thunder|hurricane|gale/i.test(G.forecast?.(d) || '');
  function glintsFor(d) {
    const R = (() => { let a = strHash('shells' + d) || 1; return () => { a = (Math.imul(a, 1664525) + 1013904223) >>> 0; return a / 4294967296; }; })();
    const storm = stormy(d) || stormy(d - 1), n = (SH.perDay || 7) + (storm ? SH.afterStorm || 8 : 0), se = seasonOn(d), list = [], used = new Set(), W = out().w;
    for (let i = 0; i < n; i++) { const where = R() < .62 ? 'ocean' : 'bay', tiles = sandTiles[where]; if (!tiles.length) continue; const t = tiles[Math.floor(R() * tiles.length)]; if (used.has(t)) continue; used.add(t);
      const pool = (SH.finds || []).filter(f => (f.where === 'any' || f.where === where) && (!f.seasons || f.seasons.includes(se))); let sum = 0;
      const w = pool.map(f => { const v = Math.pow(1 - f.rare, 2.4) + (storm && f.storm ? .12 : 0); sum += v; return v; }); let r = R() * sum, f = pool[0]; for (let k = 0; k < pool.length; k++) { r -= w[k]; if (r <= 0) { f = pool[k]; break; } }
      if (f) list.push({ id: `${d}:${i}`, i, x: t % W, y: (t / W) | 0, f: f.id }); }
    return { storm, list }; }
  let glintDay = -1; const glintObjs = [];
  function layGlints() { const d = today(), sc = out(); glintDay = d; for (const o of glintObjs) { const i = sc.objects.indexOf(o); if (i >= 0) sc.objects.splice(i, 1); } glintObjs.length = 0;
    const s = S(); if (s.taken?.day !== d) s.taken = { day: d, ids: [] };
    const { list, storm } = glintsFor(d); H.shells.storm = storm;
    for (const g of list) { if (s.taken.ids.includes(g.i)) continue; const f = FIND[g.f], x = centre(g.x) + (hash(g.x, g.y, 3) - .5) * 8, y = g.y * TS + 9 + (hash(g.x, g.y, 4) - .5) * 6;
      const o = { kind: 'prop', t: 'loops_glint', loops: { glint: g }, p: { name: f.glass ? SH.lines?.glintGlass : SH.lines?.glint }, name: f.glass ? SH.lines?.glintGlass : SH.lines?.glint, x, y, z: y - 6,
        drawPerson: (ctx, t) => drawGlint(ctx, x, y - 1, f.look, t, 1 - Math.min(.8, clock.darkness() * 1.4)) };
      glintObjs.push(o); sc.objects.push(o); } }
  function takeGlint(o) { const g = o.loops.glint, f = FIND[g.f], m = ME(), me = G.me(), s = S(); if (!f) return;
    s.taken.ids.push(g.i); const i = out().objects.indexOf(o.obj || o); if (i >= 0) out().objects.splice(i, 1); const j = glintObjs.indexOf(o.obj || o); if (j >= 0) glintObjs.splice(j, 1);
    const first = !m.shells[f.id]; m.shells[f.id] = { n: (m.shells[f.id]?.n || 0) + 1, first: m.shells[f.id]?.first ?? today(), season: m.shells[f.id]?.season || clock.season() };
    me.face = o.x < me.x ? 'left' : o.x > me.x ? 'right' : me.face; G.state.time += 2; me.mood = clamp(me.mood + (first ? 4 : 1), 0, 100); G.sound?.ui?.('note');
    U.found(f, first, m.shells[f.id].n); }
  H.shells = { finds: SH.finds || [], mine: () => ME().shells, storm: false, tiles: sandTiles };

  // =====================================================================================================================
  // FISHING OFF THE DOCK
  // =====================================================================================================================
  const fishSpots = [];
  { const sc = out(), docks = new Set(FI.docks || ['dock', 'boardwalk']), water = new Set(FI.water || ['bay', 'ocean']), apart = FI.apart || 6, cand = [];
    for (let y = 1; y < sc.h - 1; y++) for (let x = 1; x < sc.w - 1; x++) { if (!docks.has(sc.ground[y][x]) || sc.solid[y][x] || spotTiles.has(`${x},${y}`)) continue;
      for (const [dx, dy, face] of [[0, -1, 'up'], [1, 0, 'right'], [-1, 0, 'left'], [0, 1, 'down']]) if (water.has(sc.ground[y + dy][x + dx]) && water.has(sc.ground[y + dy * 2]?.[x + dx * 2])) { cand.push([x, y, face]); break; } }
    // ends of piers first (water on three sides), then along the edges, spread out
    const open = ([x, y]) => [[0, -1], [1, 0], [-1, 0], [0, 1]].filter(([dx, dy]) => water.has(sc.ground[y + dy]?.[x + dx])).length;
    cand.sort((a, b) => open(b) - open(a) || hash(a[0], a[1], 9) - hash(b[0], b[1], 9));
    for (const c of cand) { if (fishSpots.length >= (FI.most || 9)) break; if (fishSpots.some(s => Math.max(Math.abs(s[0] - c[0]), Math.abs(s[1] - c[1])) < apart)) continue; fishSpots.push(c); }
    const tk = tackleSprite();
    for (const [x, y, face] of fishSpots) { const side = face === 'up' || face === 'down' ? [7, 0] : [0, -5], ox = centre(x) + side[0], oy = centre(y) + 5 + side[1];
      sc.objects.push({ kind: 'prop', t: 'loops_tackle', loops: { fish: [x, y, face] }, p: { name: FI.lines?.spot }, name: FI.lines?.spot, desc: FI.lines?.look, x: ox, y: oy, z: oy, paint: () => tk }); } }
  const F = { on: false };
  const partOfDay = h => { const [rise, set] = clock.sun(); return h >= rise - 1 && h < rise + 1.5 ? 'dawn' : h >= set - 1.5 && h < set + 1 ? 'dusk' : h >= rise + 1.5 && h < set - 1.5 ? 'day' : 'night'; };
  function fishPool() { const se = clock.season(), part = partOfDay(clock.hour()); return (FI.fish || []).filter(f => f.seasons.includes(se) && f.hours.includes(part)); }
  function startFishing(spot) { const me = G.me(), [x, y, face] = spot; me.path = null; me.x = centre(x); me.y = centre(y) + 4; me.face = face; me.pose = 'stand'; me.sitting = false; me.moving = false;
    Object.assign(F, { on: true, spot, face, phase: 'ready', msg: pick(FI.lines?.start || ['']), t: performance.now(), casts: 0 }); U.fishing.open(); G.sound?.ui?.('click'); }
  function stopFishing() { F.on = false; F.phase = null; U.fishing.close(); }
  const waterAt = (tx, ty) => (FI.water || ['bay', 'ocean']).includes(groundAt(tx, ty));
  function castTo(power) { const me = G.me(), [dx, dy] = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[F.face];
    let d = 2.5 + power * 3.4; while (d > 1 && !waterAt(tileOf(me.x + dx * d * TS), tileOf(me.y - 4 + dy * d * TS))) d -= .4;
    const side = (hash(F.casts, 7) - .5) * 10; F.target = { x: me.x + dx * d * TS + (dy ? side : 0), y: me.y - 2 + dy * d * TS + (dx ? side * .5 : 0) }; }
  const nowMs = () => performance.now();
  function newBite(extra = 0) { const pool = fishPool(), slow = pool.length ? 1 : 1.8; F.biteAt = nowMs() + (3200 + Math.random() * 6500) * slow + extra; F.nibbles = [F.biteAt - 1400 - Math.random() * 1200, F.biteAt - 2800 - Math.random() * 900].filter(t => t > nowMs() + 600 && Math.random() < .8); }
  H.fish = {
    spots: fishSpots, state: F, pool: fishPool,
    press() { if (!F.on) return; if (F.phase === 'ready') { F.phase = 'aim'; F.t = nowMs(); F.msg = ''; } else if (F.phase === 'wait' || F.phase === 'nibble') { F.msg = pick(FI.lines?.early); F.phase = 'wait'; newBite(1200); }
      else if (F.phase === 'bite') { F.phase = 'reel'; F.t = nowMs(); F.msg = FI.lines?.reel; } },
    release() { if (!F.on || F.phase !== 'aim') return; const u = ((nowMs() - F.t) / 1300) % 2, p = u < 1 ? u : 2 - u; F.power = .15 + p * .85; castTo(F.power); F.phase = 'fly'; F.t = nowMs(); F.casts++; },
    stop: stopFishing,
  };
  function fishTick() { if (!F.on) return; const t = nowMs(), me = G.me();
    if (!me || me.scene !== OUT || Math.abs(me.x - centre(F.spot[0])) > 20) return stopFishing();
    if (F.phase === 'fly' && t - F.t > 650) { F.phase = 'wait'; F.splash = t; F.msg = FI.lines?.wait; newBite(); G.state.time += 2; }
    if (F.phase === 'wait' && F.nibbles?.some(n => t > n && t < n + 500)) { F.phase = 'nibble'; F.msg = FI.lines?.nibble; F.nib = t; }
    if (F.phase === 'nibble' && t - F.nib > 520) { F.phase = 'wait'; F.msg = FI.lines?.wait; }
    if ((F.phase === 'wait' || F.phase === 'nibble') && t > F.biteAt) { const pool = fishPool(); if (!pool.length && Math.random() < .5) { F.msg = FI.lines?.none; newBite(2000); G.state.time += 6; } else { F.phase = 'bite'; F.t = t; F.splash = t; F.msg = FI.lines?.bite; } }
    if (F.phase === 'bite' && t - F.t > 1500) { F.phase = 'wait'; F.msg = pick(FI.lines?.late); newBite(800); G.state.time += 4; }
    if (F.phase === 'reel' && t - F.t > 1300) land();
    U.fishing.update(F); }
  function land() { const pool = fishPool(); let sum = 0; const w = pool.map(f => { const v = Math.pow(1 - f.rare, 1.6); sum += v; return v; }); let r = Math.random() * sum, f = pool[0];
    for (let k = 0; k < pool.length; k++) { r -= w[k]; if (r <= 0) { f = pool[k]; break; } }
    if (!f) f = (FI.fish || []).find(x => x.crab) || FI.fish?.[0];
    const [lo, hi] = f.w || [1, 3], lb = Math.round((lo + (hi - lo) * Math.pow(Math.random(), 2.2)) * 10) / 10, m = ME(), first = !m.fish[f.id], best = Math.max(m.fish[f.id]?.best || 0, lb);
    m.fish[f.id] = { n: (m.fish[f.id]?.n || 0) + 1, best, first: m.fish[f.id]?.first ?? today() }; G.state.time += 12; G.me().mood = clamp(G.me().mood + 4, 0, 100);
    F.phase = 'card'; F.msg = pick(['What a catch.', 'Got it!', 'Up it comes, dripping.']); G.sound?.ui?.('note');
    U.catchCard(f, lb, first, lb >= hi * .85, () => { if (f.k) { m.basket[f.k] = Math.min(40, (m.basket[f.k] || 0) + 1); say(FI.lines?.kept); } F.phase = 'ready'; F.msg = ''; },
      () => { G.me().mood = clamp(G.me().mood + 2, 0, 100); say(FI.lines?.freed); F.phase = 'ready'; F.msg = ''; }); }
  // the rod, the line and the float, drawn with everything else
  G.venues?.drawers?.push((sc, list) => { if (!F.on || sc.id !== OUT) return; const me = G.me(); if (!me) return; const t = nowMs();
    list.push({ x: me.x, y: me.y, z: me.y + (F.face === 'up' ? -.4 : .4), drawPerson: ctx => U.fishing.draw(ctx, me, F, t) }); });

  // =====================================================================================================================
  // THE RECIPE BOX (ui/cook.js asks here)
  // =====================================================================================================================
  const REC = () => world.cooking?.recipes || [];
  H.recipes = {
    knows: id => !!ME().box[id], box: () => ME().box, all: REC, isTaught: r => !!r.taught,
    visible: r => !r.taught || !!ME().box[r.id], // a card someone gave you joins the cookbook
    learn(id, from) { const b = ME().box; if (b[id]) return false; const r = REC().find(x => x.id === id); if (!r) return false; b[id] = { n: 0, q: 0, from: from || null, at: today() }; ui.toast(CK.lines?.box || 'Your recipe box', fill(CK.lines?.learned || 'A new card: {n}.', { n: r.n })); G.sound?.ui?.('note'); return true; },
    cooked(id, q) { const b = ME().box, first = !b[id]; const c = (b[id] ||= { n: 0, q: 0, from: null, at: today() }); c.n++; c.q = Math.max(c.q || 0, q || 0); c.last = today(); return first; }, // the kitchen says so on the plate
    teachers: () => CK.teach || {},
    // your basket: what you've grown and caught, for the larder's own shelf
    basketName: k => CK.basketNames?.[k] || null,
    basket: () => ME().basket, take(k) { const bk = ME().basket; if (!bk[k]) return false; bk[k]--; if (!bk[k]) delete bk[k]; return true; }, give(k) { const bk = ME().basket; bk[k] = Math.min(40, (bk[k] || 0) + 1); },
    ownLine(items) { const L = CK.lines?.own || {}, ing = world.cooking?.ingredients || {}, wet = i => ['catch', 'sea'].includes(ing[i.k]?.g), garden = items.filter(i => i.own && !wet(i)), fish = items.filter(i => i.own && wet(i)); // NATURE: what came out of the sea and the bay counts as the water's
      if (garden.length && fish.length) return L.both || ''; if (fish.length) return fish.some(i => ing[i.k]?.s === 'fish' || ing[i.k]?.s === 'fillet') ? L.catch || '' : L.water || L.catch || ''; if (garden.length) return fill(L.garden || '', { what: (CK.basketNames?.[garden[0].k] || low(ing[garden[0].k]?.n || garden[0].k)).replace(/^(Your|a|an) /, '').toLowerCase() }); return ''; },
    fairSoon: () => fair.near(),
  };
  // people who give you their recipes: a line in the talk menu, if you're friendly enough
  G.on('talkMenu', c => { const c0 = ui.converse, { npc } = c; let { lines, choices } = c; // HOOKS: before the charm (SKILLS) reads the menu
    const main = (choices || []).some(c => c.t === 'Goodbye') && (choices || []).some(c => c.t === 'Chat') && !(choices || []).some(c => c.t === 'Hang up');
    if (main && npc && !npc.playing) { const T = (CK.teach || {})[npc.id], me = G.me();
      if (T && T.recipes.some(id => !H.recipes.knows(id))) { const i = choices.findIndex(c => c.t === 'Goodbye'); choices = [...choices.slice(0, i), { t: T.ask || 'Ask for a recipe', f: () => {
        const R = G.social.rel(npc.id, me.id); if ((R.f || 0) < (T.min || 0)) return c0(npc, 'neutral', [fill(pick(T.no || ['Another time.']), { name: me.short })], [{ t: 'Fair enough', f: () => ui.close() }]);
        const id = T.recipes.find(x => !H.recipes.knows(x)); H.recipes.learn(id, npc.id); G.social.bump(npc.id, me.id, 3); G.emote?.(npc, 'heart', 2200);
        c0(npc, 'smile', [fill(pick(T.yes || ['Here you are.']), { name: me.short })], [{ t: 'Thank you', f: () => ui.close() }]); } }, ...choices.slice(i)]; } }
    if (main && npc && !npc.playing && (!G.voice?.room || (c.open && !c.full))) { const l0 = lines; lines = fair.fameLine(npc, lines); if (lines !== l0 && G.voice?.room) G.voice.room(c); } // SPEECH: at a hello with room for it
    c.lines = lines; c.choices = choices; }, { priority: 10, name: 'hobbies:recipes' });

  // =====================================================================================================================
  // THE SUMMER FAIR
  // =====================================================================================================================
  const fair = (() => {
    const onDay = d => !!FE.season && seasonOn(d) === FE.season && (d % 7) + 1 === FE.day;
    const isDay = d => (onDay(d) && !S().fest[d]?.off) || (onDay(d - 1) && !!S().fest[d - 1]?.off && !S().fest[d]?.cancel); // a storm puts it off a day; two, and it's next summer
    const wild = d => G.state.weather === 'storm' || !!G.feel?.venueShut?.() || /hurricane/i.test(G.forecast?.(d) || '');
    const live = () => isDay(today()) && clock.hour() >= FE.from && clock.hour() < FE.to + .5;
    const FS = (d = today()) => { const f = S().fest; const s = (f[d] ||= {}); const keys = Object.keys(f).map(Number).sort((a, b) => b - a); for (const k of keys.slice(3)) delete f[k]; return s; };
    const placeOf = ids => [].concat(ids || []).map(id => G.places[id]).find(Boolean);
    const spotsOf = pl => (pl?.spots || []).map(s => Array.isArray(s) ? s : out().spots?.[s]).filter(Boolean);
    let objs = [], restore = [], laid = null, L = null; // what's out on the ground today
    const free = (x, y) => out().solid[y]?.[x] === false;
    function block(x, y) { restore.push([x, y, out().solid[y][x]]); out().solid[y][x] = true; }
    function put(o) { out().objects.push(o); objs.push(o); return o; }
    // stalls on free lawn near the place: a cluster where there's most room, in a row with gaps
    function stallSpots(n) { const pl = placeOf(FE.place), sp = spotsOf(pl), green = new Set(FE.green || ['lawn', 'grass']); if (!sp.length) return [];
      const xs = sp.map(s => s[0]), ys = sp.map(s => s[1]), x0 = Math.min(...xs) - 4, x1 = Math.max(...xs) + 4, y0 = Math.min(...ys) - 4, y1 = Math.max(...ys) + 4, cand = [];
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if ([0, 1].every(k => free(x + k, y) && green.has(groundAt(x + k, y)) && !spotTiles.has(`${x + k},${y}`)) && free(x, y + 1) && free(x + 1, y + 1) && !out().doors.some(d => Math.abs(d.x - x) <= 2 && Math.abs(d.y - y) <= 2)) cand.push([x, y]);
      if (!cand.length) return []; let hub = cand[0], bd = -1; for (const c of cand) { const k = cand.filter(o => Math.abs(o[0] - c[0]) < 10 && Math.abs(o[1] - c[1]) < 4).length; if (k > bd) { bd = k; hub = c; } }
      cand.sort((a, b) => Math.abs(a[0] - hub[0]) + Math.abs(a[1] - hub[1]) * 12 - Math.abs(b[0] - hub[0]) - Math.abs(b[1] - hub[1]) * 12); const got = []; // a row along the green, then the next row
      for (const c of cand) { if (got.length >= n) break; if (got.some(g => Math.abs(g[1] - c[1]) <= 1 && Math.abs(g[0] - c[0]) < 4)) continue; got.push(c); } return got.sort((a, b) => a[0] - b[0]); }
    function sandPlots(n) { const pl = placeOf(FE.sand?.place), sp = spotsOf(pl).filter(s => s[2] !== 'lie'), sand = new Set(SH.sand || ['sand']); if (!sp.length) return [];
      const cx = sp.reduce((a, s) => a + s[0], 0) / sp.length, cy = sp.reduce((a, s) => a + s[1], 0) / sp.length, cand = [];
      for (let y = Math.round(cy) - 6; y <= Math.round(cy) + 6; y++) for (let x = Math.round(cx) - 16; x <= Math.round(cx) + 16; x++) if ([0, 1].every(k => free(x + k, y) && sand.has(groundAt(x + k, y)) && !spotTiles.has(`${x + k},${y}`)) && free(x, y + 1) && free(x, y - 1)) cand.push([x, y]);
      cand.sort((a, b) => Math.abs(a[0] - cx) + Math.abs(a[1] - Math.round(cy)) * 10 - Math.abs(b[0] - cx) - Math.abs(b[1] - Math.round(cy)) * 10); const got = []; for (const c of cand) { if (got.length >= n) break; if (got.some(g => Math.abs(g[1] - c[1]) <= 1 && Math.abs(g[0] - c[0]) < 4)) continue; got.push(c); } return got.sort((a, b) => a[0] - b[0]); }
    function setUp() { const d = today(); if (laid === d) return; takeDown(); laid = d; const sc = out(); L = { stalls: [], plots: [], d };
      stallSpots((FE.stalls || []).length).forEach(([x, y], i) => { const [kind, label] = FE.stalls[i]; block(x, y); block(x + 1, y); const sp = stallSprite(kind, label);
        const o = put({ kind: 'prop', t: 'loops_stall', loops: { stall: kind, i }, p: { name: label }, name: label, desc: '', x: (x + 1) * TS, y: (y + 1) * TS - 2, z: (y + 1) * TS - 2, paint: () => sp }); L.stalls.push({ kind, x, y, o }); });
      // bunting over the stalls, a run per row
      const rows = {}; for (const s of L.stalls) (rows[s.y] ||= []).push(s); for (const r of Object.values(rows)) { if (r.length < 2) continue; const a = r[0], b = r[r.length - 1]; const o = addProp(sc, { t: 'bunting', x: a.x, y: a.y - .4, w: b.x + 2 - a.x, cols: ['#c8283a', '#f4f0e6', '#2a4ab0', '#f2c840'] }); if (o) objs.push(o); }
      // the sandcastle plots: yours (a stake with a flag) and the entrants'
      const plots = sandPlots(1 + (FE.sand?.entrants || []).length);
      plots.forEach(([x, y], i) => { block(x, y); block(x + 1, y); const who = i === 0 ? 'me' : FE.sand.entrants[i - 1][0]; const pl = { x, y, who, i }; L.plots.push(pl);
        pl.o = put({ kind: 'prop', t: 'loops_castle', loops: { plot: pl }, p: { name: i === 0 ? FE.lines?.sandPlot : `${FE.sand.entrants[i - 1][1]}'s sandcastle` }, name: i === 0 ? FE.lines?.sandPlot : `${FE.sand.entrants[i - 1][1]}'s sandcastle`, desc: '',
          x: (x + 1) * TS, y: (y + 1) * TS - 2, z: (y + 1) * TS - 2, paint: () => castleSprite(castleOf(pl), SH.finds ? Object.fromEntries(SH.finds.map(f => [f.id, f.look])) : {}, i === 0 ? '#c8283a' : ['#2a4ab0', '#3a8a5a', '#f2c040', '#e88aa8', '#7a3a6a'][i % 5]) }); });
      // the race committee's table at the marina
      { const pl = placeOf(FE.race?.place), sp = spotsOf(pl); for (const s of sp) { const x = Math.round(s[0]), y = Math.round(s[1]); for (const [dx, dy] of [[0, 1], [1, 0], [-1, 0], [0, -1], [2, 0], [-2, 0], [1, 1], [-1, 1]]) if (free(x + dx, y + dy) && !spotTiles.has(`${x + dx},${y + dy}`)) { const tx = x + dx, ty = y + dy;
        const sp2 = tackleSprite(); L.race = put({ kind: 'prop', t: 'loops_race', loops: { race: true }, p: { name: 'The race committee' }, name: 'The race committee', x: centre(tx), y: centre(ty) + 5, z: centre(ty) + 5, paint: () => sp2 }); L.raceAt = [tx, ty]; break; } if (L.race) break; } }
    }
    function takeDown() { const sc = out(); for (const o of objs) { const i = sc.objects.indexOf(o); if (i >= 0) sc.objects.splice(i, 1); } objs = []; for (const [x, y, v] of restore.reverse()) sc.solid[y][x] = v; restore = []; laid = null; L = null; }
    // a castle: yours as you built it; everyone else's from their name and the hour (a mound in the morning, done by two)
    function castleOf(pl) { const f = FS(); if (pl.who === 'me') return f.castle?.pieces || [];
      const R = (() => { let a = strHash(pl.who + laid) || 1; return () => { a = (Math.imul(a, 1664525) + 1013904223) >>> 0; return a / 4294967296; }; })(), done = clamp((clock.hour() - 10) / 4, .15, 1), out2 = [];
      const n = 3 + Math.floor(R() * 7); for (let i = 0; i < n * done; i++) { const k = ['tower', 'tower', 'wall', 'keep', 'moat', 'shell', 'seaweed', 'flag', 'glass'][Math.floor(R() * 9)]; out2.push({ k, x: 15 + R() * 70, y: 22 + R() * 30, c: k === 'shell' ? pick(['scallop', 'jingle', 'moon']) : k === 'glass' ? pick(['glass_green', 'glass_white']) : undefined }); }
      return out2; }
    const castleScore = pieces => { const kinds = new Set(pieces.map(p => p.k)), n = pieces.length; const tw = pieces.filter(p => p.k === 'tower' || p.k === 'keep').length;
      const xs = pieces.map(p => p.x), sym = n ? 1 - Math.min(1, Math.abs(xs.reduce((a, b) => a + b, 0) / n - 50) / 30) : 0;
      return Math.min(1, kinds.size * .07 + Math.min(n, 18) * .022 + Math.min(tw, 5) * .03 + (kinds.has('moat') ? .08 : 0) + (kinds.has('flag') ? .04 : 0) + sym * .1 + pieces.filter(p => p.k === 'shell' || p.k === 'glass').length * .012); };
    // ---- the crowd: townspeople who come, by a hash of who they are and the year, for a few hours each ----
    const crowdPlaces = { green: () => L?.stalls?.map(s => [s.x, s.y + 1]) || [], beach: () => L?.plots?.map(p => [p.x, p.y + 1]) || [], marina: () => (L?.raceAt ? [L.raceAt] : []).concat(spotsOf(placeOf(FE.race?.watchFrom)).map(s => [Math.round(s[0]), Math.round(s[1])])) };
    const slotCache = {};
    function slots(kind) { const key = kind + laid; if (slotCache[key]) return slotCache[key]; const seeds = crowdPlaces[kind](), sc = out(), got = [], seen = new Set();
      const okGround = new Set([...(FE.green || []), 'lawn', 'grass', 'path', 'sand', 'dock', 'boardwalk', 'gravel', 'terrace']);
      for (const [sx, sy] of seeds) for (let r = 1; r <= 4; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const x = sx + dx, y = sy + dy, k = x + ',' + y; if (seen.has(k) || !free(x, y) || !okGround.has(sc.ground[y]?.[x])) continue; seen.add(k); got.push([x, y, sx, sy]); }
      return (slotCache[key] = got); }
    const partNow = h => h < (FE.sand?.at || 15) - .6 ? 'green' : h < (FE.race?.at || 16.5) - .5 ? 'beach' : h < (FE.prizes?.at || 17) - .2 ? 'marina' : 'green';
    function steer(p, force) { if (!live() || ['storm', 'hurricane'].includes(G.state.weather) || p.playing || p.hold || p.follow || (p.approach && p.approach > performance.now()) || G.planFor?.(p.id) || !laid) return false;
      if (G.host?.live?.() && G.host.live().guests?.some(g => g.id === p.id && g.comes)) return false;
      const r = G.routineNow(p), h = clock.hour(); if (/work|lifeguard|sleep|shoot/.test(r.act) && !(p.def.role === 'family_elder' && p.id === FE.pie?.judge)) return false;
      const fk = today(), entrant = (FE.pie?.entrants || []).some(e => e[0] === p.id) || (FE.sand?.entrants || []).some(e => e[0] === p.id) || [FE.pie?.judge, FE.sand?.judge, FE.race?.judge].includes(p.id);
      const u = hash(strHash(p.id), fk, 5); if (!entrant && u > .42) return false; const arr = FE.from + u * 4, stay = 2 + hash(strHash(p.id), fk, 6) * 3.5;
      if (!entrant && (h < arr || h > arr + stay)) return false;
      const part = partNow(h), list = slots(part); if (!list.length) return false; const s = list[(strHash(p.id) + fk) % list.length], key = `fair:${part}:${s[0]},${s[1]}`;
      if (!force && p.goalKey === key && p.goal) return true;
      const face = Math.abs(s[2] - s[0]) > Math.abs(s[3] - s[1]) ? (s[2] > s[0] ? 'right' : 'left') : s[3] < s[1] ? 'up' : 'down';
      p.goalKey = key; p.goal = { scene: OUT, x: s[0], y: s[1], pose: 'stand', face, act: 'stroll', place: (placeOf(part === 'beach' ? FE.sand?.place : part === 'marina' ? FE.race?.place : FE.place) || {}).id };
      if (p.occasion !== 'day' && !p.dressedByPlayer) { p.occasion = 'day'; dress(p, 'day', clock.season()); }
      if (p.scene !== OUT) { if (p.scene && p.scene === G.here()) { const route = G.routeTo?.(p.scene, OUT); if (route?.length) { p.route = route; p.path = null; p.pose = 'stand'; return true; } } p.scene = null; p.transitUntil = clock.time + 6 + (strHash(p.id) % 14); }
      else p.path = null; return true; }
    // ---- the contests ----
    const ribbon = n => (FE.ribbons || {})[Math.min(n, 4)] || ['Highly commended', '#3a8a5a'];
    function judgePies() { const f = FS(); if (f.pieRes) return f.pieRes; const fk = today(), list = (FE.pie?.entrants || []).map(([id, nm, what, q]) => ({ id, name: nm, what, q: clamp(q + (hash(strHash(id), fk, 2) - .5) * .22 + (G.skills?.level?.(G.people[id] || {}, 'cooking') || 0) * .006, 0, 1) }));
      if (f.pie) list.push({ id: 'me', name: G.me().short, what: low(f.pie.name), q: f.pie.q, me: true }); list.sort((a, b) => b.q - a.q); list.forEach((e, i) => { e.place = i + 1; }); return (f.pieRes = list); }
    function judgeSand() { const f = FS(); if (f.sandRes) return f.sandRes; const list = (FE.sand?.entrants || []).map(([id, nm]) => { const pl = L?.plots?.find(p => p.who === id); return { id, name: nm, q: clamp(castleScore(pl ? castleOf(pl) : []) * .8 + hash(strHash(id), today(), 3) * .3, 0, 1) }; });
      if (f.castle?.pieces?.length) list.push({ id: 'me', name: G.me().short, q: castleScore(f.castle.pieces) + .05, me: true }); list.sort((a, b) => b.q - a.q); list.forEach((e, i) => { e.place = i + 1; }); return (f.sandRes = list); }
    function runRace(myPick) { const f = FS(); if (f.raceRes) return f.raceRes; const wind = G.weatherNow?.wind || .3;
      const list = (FE.race?.sailors || []).map(([id, c, skill]) => ({ id, name: nameOf(id), c, t: 100 - (G.skills?.level?.(G.people[id] || {}, 'sailing') || skill) * 2.2 - hash(strHash(id), today(), 4) * (8 + wind * 10) }));
      list.sort((a, b) => a.t - b.t); if (f.sailed != null) list.splice(clamp(f.sailed - 1, 0, list.length), 0, { id: 'me', name: G.me().short, c: '#f2c040', t: 0, me: true }); list.forEach((e, i) => { e.place = i + 1; }); f.raceRes = list; f.pick = myPick ?? f.pick; return list; }
    function award(kind, res) { const f = FS(); if ((f.awarded ||= {})[kind]) return null; f.awarded[kind] = 1; const mine = res.find(e => e.me); if (!mine) return null;
      const [rib, col] = ribbon(mine.place), what = kind === 'pie' ? 'Pies' : kind === 'sand' ? 'Sandcastles' : 'The dinghy race', me = G.me(), m = ME();
      G.bag().push({ id: 'rosette', name: `A ${rib.toLowerCase()} rosette: ${what}`, desc: `${FE.name}, ${clock.season()} ${Math.floor(today() / 28) + 1}.`, kind: 'gift', rosette: col, place: mine.place <= 3 ? String(mine.place) : '★' });
      m.ribbons.push({ kind, place: mine.place, rib, col, day: today(), what: kind === 'pie' ? f.pie?.name : null }); if (m.ribbons.length > 40) m.ribbons.shift();
      if (mine.place === 1) { m.fame.push({ kind, day: today(), what: kind === 'pie' ? low(f.pie?.name || 'pie').replace(/^(a|an) /, '') : '' }); if (m.fame.length > 6) m.fame.shift();
        const seen = G.peopleHere().filter(p => p !== me && !p.extra).map(p => p.id); G.social?.rumour?.(`${me.short} won the ${kind === 'pie' ? 'pie contest' : kind === 'sand' ? 'sandcastle contest' : 'dinghy race'} at the Summer Fair.`, [me.id], seen);
        for (const id of seen.slice(0, 12)) G.social?.bump?.(id, me.id, 2); me.mood = clamp(me.mood + 12, 0, 100); }
      else me.mood = clamp(me.mood + 5, 0, 100);
      return { rib, col, place: mine.place, what }; }
    const nearPlace = (xy, r = 16) => { const me = G.me(); return me?.scene === OUT && xy && Math.hypot(me.x / TS - xy[0], me.y / TS - xy[1]) < r; };
    let lastH = -1;
    function tick() { const d = today(), h = clock.hour(), f = FS();
      if (onDay(d) && !f.off && h >= FE.from - 3 && h < FE.from && wild(d)) { f.off = 1; G.notes?.deliver?.(G.me().id, { from: FE.lines?.noteFrom, kind: 'note', text: FE.lines?.off || 'The fair is put off till tomorrow, because of the weather.' }); }
      if (onDay(d - 1) && S().fest[d - 1]?.off && !f.cancel && h >= FE.from - 3 && h < FE.from && wild(d)) { f.cancel = 1; G.notes?.deliver?.(G.me().id, { from: FE.lines?.noteFrom, kind: 'note', text: FE.lines?.cancel || 'The fair will have to wait till next summer.' }); }
      if (isDay(d) && h >= FE.from - 1.5 && h < FE.to + .5) setUp(); else if (laid != null) takeDown();
      // the handbill, the day before (or this morning, if you've only just come)
      if (!f.noted && FE.lines?.note && ((isDay(d + 1) && h >= 8) || (isDay(d) && h < FE.to - 2))) { const fk = isDay(d) ? d : d + 1, f2 = FS(fk); if (!f2.noted) { f2.noted = 1; G.notes?.deliver?.(G.me().id, { from: FE.lines.noteFrom, kind: 'note', text: isDay(d) ? FE.lines.note.replace('tomorrow', 'today') : FE.lines.note }); } }
      if (!live()) { lastH = h; return; }
      const me = G.me(); if (!f.arrived && me?.scene === OUT && L?.stalls?.length && L.stalls.some(s => nearPlace([s.x, s.y], 12))) { f.arrived = 1; say(FE.lines?.arrive); }
      const cross = at => lastH < at && h >= at && h - lastH < 3; // the moment passes now (not by a long skip)
      if (h >= FE.pie.at && !f.pieRes) { const res = judgePies(), here = L?.stalls?.[0] && nearPlace([L.stalls[0].x, L.stalls[0].y]); if (here && cross(FE.pie.at)) U.results('pie', res, f.pie); }
      if (h >= FE.sand.at && !f.sandRes) { const res = judgeSand(), here = L?.plots?.[0] && nearPlace([L.plots[0].x, L.plots[0].y]); if (here && cross(FE.sand.at)) U.results('sand', res, f.castle); }
      if (h >= FE.race.at + .4 && !f.raceRes && !f.watching) runRace();
      if (h >= FE.prizes.at && !f.prized) { f.prized = 1; const won = ['pie', 'sand', 'race'].map(k => { const res = k === 'pie' ? judgePies() : k === 'sand' ? judgeSand() : runRace(); const a = award(k, res); return a && { k, ...a }; }).filter(Boolean);
        if (won.length) { const here = L?.stalls?.[0] && nearPlace([L.stalls[0].x, L.stalls[0].y], 20); if (here) U.prizes(won); else G.notes?.deliver?.(me.id, { from: FE.lines?.noteFrom, kind: 'note', text: `${FE.lines?.later || ''}\n${won.map(w => `${w.what}: ${w.rib}${w.place === 1 ? '!' : '.'}`).join('\n')}\nYour rosette is in your bag.\n— Grace` }); } }
      lastH = h; }
    // your name, said kindly: the people you talk to after you've won something
    function fameLine(npc, lines) { const m = ME(), win = m.fame.at(-1); if (!win || m.said[npc.id] === today()) return lines; const age = today() - win.day; if (age > 7 && !chance(.08)) return lines; if (age <= 7 && !chance(.55)) return lines;
      const Lr = FE.lines?.remember || {}, set = age > 7 ? Lr.old : Lr[win.kind]; if (!set?.length) return lines; m.said[npc.id] = today(); for (const k in m.said) if (m.said[k] < today() - 7) delete m.said[k];
      return [...(lines || []).slice(0, 1), fill(pick(set), { name: G.me().short, what: win.what || 'pie' }), ...(lines || []).slice(1)]; }
    function stallMenu(o) { const kind = o.loops.stall, f = FS(), h = clock.hour(), me = G.me();
      if (kind === 'pie') { const acts = [], pies = G.bag().filter(it => it.kind === 'dish' && (/pie/i.test(it.name) || REC().find(r => 'dish:' + r.id === it.id)?.plate?.style === 'pie'));
        let text = `${FE.name}: the pie contest, judged at ${G.venues?.hh?.(FE.pie.at) || '1pm'}.`;
        if (f.pieRes) { const mine = f.pieRes.find(e => e.me); text = `The pies have been judged. ${f.pieRes[0].me ? 'Yours won!' : `${f.pieRes[0].name}'s ${f.pieRes[0].what} took first.`}${mine && mine.place > 1 ? ` Yours came ${['', 'first', 'second', 'third'][mine.place] || 'in highly commended'}.` : ''}`; acts.push({ t: 'See the results', f: () => U.results('pie', f.pieRes, f.pie) }); }
        else if (f.pie) { text = fill(FE.lines?.pieIn || '', { pie: low(f.pie.name) }); if (h < FE.pie.at) acts.push({ t: 'Wait for the judging', f: () => ui.fade(() => G.skip(Math.max(1, Math.round((FE.pie.at - clock.hour()) * 60) + 1))) }); }
        else if (pies.length) for (const it of pies.slice(0, 3)) acts.push({ t: `Enter your ${low(it.name)}`, f: () => { G.takeFromBag(it); f.pie = { name: it.name, q: clamp((it.q ?? .5) + (it.own ? .06 : 0), 0, 1) }; G.sound?.ui?.('click'); say(fill(FE.lines?.pieIn || '', { pie: low(it.name) })); } });
        else text += ' ' + (FE.lines?.pieNone || '');
        if (h >= FE.prizes.at - .25 && !f.prized && h < FE.to) acts.push({ t: 'Wait for the prizes', f: () => ui.fade(() => G.skip(Math.max(1, Math.round((FE.prizes.at - clock.hour()) * 60) + 1))) });
        return ui.look(o.name, text, acts); }
      const lines = { lemonade: ['A paper cup of lemonade, so cold it hurts your teeth.', 'Fresh-squeezed, a sprig of mint. Fifty cents.'], flowers: ['Seedlings in paper pots, and buckets of cut flowers from people\'s gardens.'], jam: ['Beach plum jam, wild honey, a jar of somebody\'s grandmother\'s chutney.'], games: ['Three rings for a quarter. Nobody has ever won the big bear. Nobody ever will.'], ice: ['Peach ice cream, made this morning with a crank.'] }[kind] || [''];
      const buy = { lemonade: ['A lemonade', 1, 6, 6], ice: ['Peach ice cream', 2, 8, 7], jam: ['A jar of beach plum jam', 6, 0, 3], games: ['Three rings', 1, 0, 5] }[kind];
      const acts = buy ? [{ t: `${buy[0]} (${G.price(buy[1])})`, f: () => { if (!G.venues?.pay?.(buy[1])) return; if (buy[2]) G.feed?.(me, buy[2]); me.mood = clamp(me.mood + buy[3], 0, 100);
        if (kind === 'jam') { G.bag().push({ id: 'jam', name: 'A jar of beach plum jam', desc: 'From the fair. A gift, or toast for a week.', kind: 'gift' }); ui.toast('In your bag', 'A jar of beach plum jam'); }
        else say(kind === 'games' ? (chance(.18) ? 'Ringed one! A tiny china seal, the consolation prize. You keep it forever.' : 'Three rings, three misses. The bear looks on.') : pick(lines)); } }] : [];
      if (kind === 'flowers') acts.push(...(GD.seeds || []).filter(s => s.sow.includes(clock.season())).slice(0, 3).map(s => ({ t: `${packetName(s)} (${G.price(Math.max(1, (s.price || 4) - 1))})`, f: () => { if (!G.venues?.pay?.(Math.max(1, (s.price || 4) - 1))) return; G.bag().push({ id: 'seed:' + s.id, name: packetName(s), desc: 'From the fair, in a paper twist.', kind: 'gift' }); ui.toast('In your bag', packetName(s)); } })));
      ui.look(o.name, pick(lines), acts); }
    function plotMenu(o) { const pl = o.loops.plot, f = FS(), h = clock.hour();
      if (pl.who !== 'me') { const res = f.sandRes?.find(e => e.id === pl.who); return ui.look(o.name, res ? `${res.name}'s castle came ${['', 'first', 'second', 'third'][res.place] || 'highly commended'}.` : pick(['Somebody has used a whole bucket of shells on the windows.', 'A moat, a drawbridge of driftwood and a very serious child.']), []); }
      const acts = [{ t: f.castle?.pieces?.length ? 'Work on your sandcastle' : 'Build a sandcastle', f: () => U.sandBuilder(f.castle?.pieces || [], pieces => { f.castle = { pieces, at: clock.time }; pl.o._sp = null; G.state.time += 40; G.me().mood = clamp(G.me().mood + 8, 0, 100); say(FE.lines?.sandDone); }) }];
      if (f.sandRes) acts.push({ t: 'See the results', f: () => U.results('sand', f.sandRes, f.castle) }); else if (f.castle?.pieces?.length && h < FE.sand.at) acts.push({ t: 'Wait for the judging', f: () => ui.fade(() => G.skip(Math.max(1, Math.round((FE.sand.at - h) * 60) + 1))) });
      ui.look(FE.lines?.sandPlot || 'Your plot', f.sandRes ? 'The judging is done; the castles stand till the tide.' : `Judged at ${G.venues?.hh?.(FE.sand.at) || '3pm'}. ${FE.lines?.sandHow || ''}`, acts); }
    function raceMenu() { const f = FS(), h = clock.hour(), acts = [];
      if (f.raceRes) { acts.push({ t: 'See the results', f: () => U.raceResults(f.raceRes, f) }); return ui.look('The race committee', 'The dinghies are back on their moorings, sails flapping.', acts); }
      const feel = G.feel?.race;
      if (feel && f.sailed == null && !f.raceRes) acts.push({ t: FE.lines?.raceFeel || 'Sail in the race', f: () => { const rivals = (FE.race.sailors || []).map(s => G.people[s[0]]).filter(p => p && !p.playing).slice(0, 4);
        let ok = false; try { ok = feel({ name: `${FE.name}: the dinghy race`, rivals, n: rivals.length, prize: 0, onEnd: ({ rank }) => { const f2 = FS(); f2.sailed = rank || 4; f2.raceRes = null; runRace(); } }); } catch (e) { console.error(e); }
        if (!ok) ui.toast('Not today', 'There\'s no boat to be had. Watch from the dock instead.'); } });
      if (h >= FE.race.at - .25) acts.push({ t: FE.lines?.raceWatch || 'Watch the race', f: () => { f.watching = 1; U.race(FE.race.sailors.map(([id, c, sk]) => ({ id, name: nameOf(id), c, skill: G.skills?.level?.(G.people[id] || {}, 'sailing') || sk })), (pickId, bet) => { f.watching = 0; f.bet = bet; const res = runRace(pickId); return res; }, () => FS()); } });
      else acts.push({ t: 'Wait for the start', f: () => ui.fade(() => G.skip(Math.max(1, Math.round((FE.race.at - h) * 60)))) });
      ui.look('The race committee', `A dinghy race off the marina at ${G.venues?.hh?.(FE.race.at) || '4:30'}: six boats, once round the mark and home. ${f.sailed != null ? 'You\'re in it!' : 'Pick a boat to cheer for.'}`, acts); }
    return { isDay, live, near: () => isDay(today()) || isDay(today() + 1), tick, steer, fameLine, stallMenu, plotMenu, raceMenu, FS, setUp, takeDown, layout: () => L, judgePies, judgeSand, runRace, award, castleScore, slots };
  })();
  H.fair = fair;
  G.on('decide', (p, force) => fair.steer(p, force), { priority: 30, name: 'hobbies:fair' }); // the fair day: townspeople come and go

  // =====================================================================================================================
  // TAPS, LABELS, THE TICK
  // =====================================================================================================================
  const claim = (o, labelOnly) => { const L = o.loops || o.obj?.loops;
    if (!L) { // a table at home with your vase, dish or rosette on it
      if (o.kind !== 'furniture' || TOPS[o.t] == null) return false; const sc = G.scene(G.here()); const d = decor().find(v => v.scene === sc?.id && tableAt(sc, v) === (o.obj || o)); if (!d) return false;
      if (labelOnly) return d.k === 'vase' ? 'Look at the flowers' : d.k === 'dish' ? 'Look at your shells' : 'Look at your rosette';
      if (d.k === 'vase') { const old = today() - d.at >= 3; ui.look(cap(d.name || 'Flowers'), fill(old ? GD.lines?.vaseOld || '' : pick(GD.lines?.vaseLook || ['']), { flowers: cap(d.name || 'Flowers'), it: 'them' }), [{ t: old ? 'Clear them away' : 'Take them out', f: () => { decor().splice(decor().indexOf(d), 1); } }]); }
      else if (d.k === 'dish') { const names = Object.keys(ME(d.by).shells).map(id => lower(FIND[id]?.n || '')).filter(Boolean).slice(0, 4); ui.look('A dish of shells', fill(pick(SH.lines?.dishLook || ['']), { list: names.join(', ') }), [{ t: 'Your collection book', f: () => U.book('shells') }, { t: 'Put the dish away', f: () => decor().splice(decor().indexOf(d), 1) }]); }
      else ui.look('A rosette', 'Pinned to a card, the ribbons a little curled. You won that.', [{ t: 'Put it back in your bag', f: () => { decor().splice(decor().indexOf(d), 1); G.bag().push({ id: 'rosette', name: 'A rosette from the fair', kind: 'gift', rosette: d.c, place: d.place }); } }]);
      return true; }
    if (L.bed) { if (labelOnly) return bedLabel(L.bed); bedMenu(L.bed); return true; }
    if (L.glint) { if (labelOnly) return 'Pick it up'; takeGlint(o.obj || o); return true; }
    if (L.fish) { if (labelOnly) return 'Fish off the dock'; startFishing(L.fish); return true; }
    if (L.stall) { if (labelOnly) return L.stall === 'pie' ? 'The pie contest' : `The ${String(o.name).toLowerCase()} stall`; fair.stallMenu(o.obj || o); return true; }
    if (L.plot) { if (labelOnly) return L.plot.who === 'me' ? 'Your sandcastle plot' : o.name; fair.plotMenu(o.obj || o); return true; }
    if (L.race) { if (labelOnly) return 'The race committee'; fair.raceMenu(); return true; }
    return false; };
  G.venues?.claimers?.unshift(claim);
  H.label = o => { if (!o) return null; try { return claim(o, true) || null; } catch (e) { return null; } };

  let acc = 0, acc2 = 0, lastScene = null;
  function tick(dt) { fishTick(); acc += dt; if (acc < .5) return; acc = 0;
    growDays(); if (glintDay !== today()) layGlints(); vaseMood(); fair.tick();
    if (['rain', 'storm'].includes(G.state.weather) || (G.weatherNow?.rain || 0) > .35) { const s = S(), t = today(); if (!s.rain.includes(t)) { s.rain.push(t); refreshBeds(); } if (G.state.weather === 'storm' && !s.storm.includes(t)) s.storm.push(t); }
    if ((acc2 += .5) >= 3) { acc2 = 0; refreshBeds(); decorTick(); }
    const sc = G.here(); if (sc !== lastScene) { lastScene = sc; if (F.on && sc !== OUT) stopFishing(); } }
  G.on('tick', dt => tick(dt), { name: 'hobbies' });
  // build mode rebuilds a scene: the outdoor one never is, but keep the beds' ground solid if it were
  G.on('rebuilt', (sc, id) => { if (id === OUT && sc) { for (const b of beds) { for (let k = 0; k < b.w; k++) sc.solid[b.y][b.x + k] = true; if (!sc.objects.includes(b.obj)) sc.objects.push(b.obj); } } }, { name: 'hobbies' });
  // fishing holds the keys and taps (the panel of the mini-game is yours while you're at it)
  G.on('blocking', skip => skip !== 'fishing' && F.on, { name: 'fishing' }); G.on('back', () => { if (F.on && !ui.blocking('fishing')) { stopFishing(); return true; } return false; }, { priority: 40, name: 'fishing' });

  layGardens(); refreshBeds(); growDays(); layGlints();
  const U = makeHobbiesUI(G, ui, root, H);
  H.ui = U; H.book = tab => U.book(tab); H.me = ME;
  return H;
}
