// The game: one world pack running on the shared engine. Moving, doors, using things, the clock,
// drinking and mornings after, money, plans and invitations, playing as anyone, saving.
import { peopleSun } from './render/shade.js'; // SHADE
import { TS, clamp, pick, fill, hash, strHash, dist, chance } from './core/util.js';
import { ACTS, DECOR, NAMES } from './render/furniture.js';
import { livedIn, thingsAt, CANDLE_TIPS } from './render/furniture.js'; import { paintFurniture } from './world/scene.js'; // COZY
import { makeClock } from './core/time.js';
import { makeStore } from './core/save.js';
import { makeInput } from './core/input.js';
import { buildOutdoor, buildInterior, objectSprite } from './world/scene.js';
import { onThing, onPerson, depthOf } from './render/hover.js'; // HOVER
import { findPath, linkScenes, routeScenes, tileOf, centre } from './world/path.js';
import { makeView } from './render/view.js';
import { GROUND } from './render/ground.js';
import { makeRestyle, outfitColours, composePortrait } from './render/restyle.js';
import { portraitCanvas } from './render/portrait.js';
import { buildPeople, makeLife, makeDrawer, currentOutfit, wardrobeOf, dress, routineNow, outfitFor } from './sim/people.js';
import { makeExtras } from './sim/extras.js';
import { makeDrama } from './sim/drama.js';
import { makeMemory } from './sim/memory.js';
import { makeSaves } from './ui/saves.js';
import { makeDebug } from './ui/debug.js';
import { makeSocial } from './sim/social.js';
import { makeNotes } from './sim/notes.js';
import { makeUI, CSS } from './ui/ui.js';
import { makeSound } from './audio/sound.js';
import { makeCook } from './ui/cook.js'; import { makeInventory } from './ui/inventory.js';
import { makeBuild } from './ui/build.js';
import { makeInvite } from './sim/invite.js'; import { makeInviteUI } from './ui/invite.js'; // INVITE
import { makeReach } from './sim/reach.js'; import { makePhoneUI } from './ui/phone.js'; // REACH
import { makeSkills } from './sim/skills.js'; import { makeHost } from './sim/host.js'; import { makeSkillsUI } from './ui/skills.js'; // SKILLS
import { makeWeather } from './render/weather.js'; // WILD
import { makeNeeds } from './sim/needs.js'; import { makeLives } from './sim/lives.js'; // PEOPLE
import { makeVenues } from './sim/venues.js'; import { makeVenueUI } from './ui/venue.js'; import { makeWork } from './sim/work.js'; import { makeBusiness } from './sim/business.js'; // VENUES
import { makeCheats } from './ui/cheats.js'; // CHEATS
import { makeRelations } from './ui/relations.js'; // RELATIONS
import { makeRomance } from './sim/romance.js'; import { makeRomanceUI } from './ui/romance.js'; // ROMANCE
import { makeTown } from './sim/town.js'; // TOWN
import { makeFeel } from './sim/feel.js'; import { makeFeelUI } from './ui/feel.js'; // FEEL
import { makeHobbies } from './sim/hobbies.js'; // LOOPS
import { makeNature } from './sim/nature.js'; // NATURE
import { makeGlam } from './ui/glam.js'; // GLAM
import { makeMapLife } from './sim/map.js'; import { makeMapArt } from './ui/map.js'; // MAP
import { makeCalm } from './sim/calm.js'; // CALM
import { makeLore } from './sim/lore.js'; // LORE
import { makeHooks } from './core/hooks.js'; // HOOKS
import { makeEase } from './ui/ease.js'; // EASE
import { makeCalmScreen } from './ui/calm-screen.js'; // CALM SCREEN
import { makeVoice } from './sim/voice.js'; import { makeRegard } from './sim/regard.js'; import { makeCrowds } from './sim/crowds.js'; // MINDS
import { makeOutings } from './sim/outings.js'; import { makeMoods } from './sim/moods.js'; // LIVES
import { makeArcs } from './sim/arcs.js'; import { makeArcsUI } from './ui/arcs.js'; // ARCS
import { makeNights } from './sim/nights.js'; import { makeFriends } from './sim/friends.js'; // NIGHTS
import { makeGames } from './sim/games.js'; import { makeGamesUI } from './ui/games.js'; // GAMES
import { makeConverse } from './sim/converse.js'; // TALK
import { makeChill } from './sim/chill.js'; // CHILL
import { makeTidy } from './sim/tidy.js'; // TIDY
import { makeDays } from './sim/days.js'; // DAYS
import { makeKin } from './sim/kin.js'; import { makeOwn } from './sim/own.js'; import { makeUndercurrent } from './sim/undercurrent.js'; // DEEP

const WEALTH = { alix: 'rich', celeste: 'rich', harper: 'rich', theo: 'rich', jules: 'rich', charlie: 'rich', dev: 'rich', max: 'rich', grant: 'rich', noor: 'rich', isla: 'comfortable', tatiana: 'comfortable', coco: 'comfortable', remy: 'modest', saskia: 'modest', luke: 'broke', lola: 'broke' };
const ROLE_WEALTH = { family_elder: 'rich', family_parent: 'rich', socialite: 'rich', heir: 'rich', older_man: 'rich', investigator_parent: 'rich', artist: 'modest', photographer: 'comfortable', model: 'modest', staff_hotel: 'modest', bartender: 'modest', waitress: 'modest', chef: 'modest', housekeeper: 'modest', night_manager: 'modest', dj: 'modest', shopkeeper: 'modest', surfer: 'broke', beachgoer: 'comfortable', farmer: 'broke', worker: 'broke', refugee: 'broke', local: 'modest' };
const WAGES = { lifeguard: 140, work: 180, shoot: 900, train: 0, study: 0, cook: 160, write: 60 };

export async function startGame(world, mount) {
  // ---- page ----
  const style = document.createElement('style'); style.textContent = CSS; document.head.appendChild(style);
  mount.innerHTML = `<div id="stage"><canvas id="view" aria-label="${world.title}: the game world"></canvas></div><div class="ui"></div>`;
  const canvas = mount.querySelector('#view'), uiRoot = mount.querySelector('.ui');

  // ---- state ----
  const store = makeStore(world.savePrefix);
  const saved = store.load('auto');
  const G = { world, hasSave: !!saved };
  // HOOKS: one feature extends another through named events, never by wrapping its functions (core/hooks.js; README "Hooks")
  const hooks = G.hooks = makeHooks(); G.on = hooks.on;
  const t0 = (world.calendar.startDay - 1) * 1440 + world.calendar.startHour * 60; // a new game begins here; `born` keeps it (old saves have none)
  const fresh = () => ({ time: t0, born: t0, cur:world.start.who, people: {}, bags: {}, found: [], settings: { dayMinutes: 30, blackouts: 'ask', bloom: true }, cheats: {}, weather: 'clear', flags: {} });
  let state = G.state = saved || fresh();
  const clock = G.clock = makeClock(state, world.calendar);
  G.places = Object.fromEntries(world.places.map(p => [p.id, p]));

  // ---- the world: outdoors, every interior, the doors between them ----
  const scenes = {}; G.outdoor = scenes[world.map.id] = buildOutdoor(world.map, world);
  const homes = Object.fromEntries(world.homes.map(h => [h.id, h]));
  for (const h of world.homes) scenes[h.id] = buildInterior(h, world, state.build?.[h.id]); // with the player's own changes (build mode)
  G.scene = id => scenes[id]; G.edges = linkScenes(world, scenes, world.map.id);

  // ---- people ----
  const people = G.people = buildPeople(world);
  G.srcs = new Map();
  G.restyle = makeRestyle(world.peopleArtBase || './' + world.peopleArt, (await fetch((world.peopleArtBase || './' + world.peopleArt) + '/people.json').then(r => r.json()).catch(() => ({}))));
  G.loadSource = name => { if (G.srcs.has(name)) return; G.srcs.set(name, { ready: false }); G.restyle.load(name).then(d => { if (d) G.srcs.set(name, { ready: true, data: d }); }).catch(e => console.warn('person art', name, e)); };
  G.me = () => people[state.cur];
  G.here = () => G.me()?.scene;
  G.routineNow = p => hooks.filter('routine', routineNow(p, clock), p); // DUTIES: the habit of the hour, as a day's duties shape it (sim/own.js: a skipped go-see, running late)
  for (const p of Object.values(people)) {
    const s = state.people[p.id]; if (s) Object.assign(p, s);
    if (!s) { const wl = p.core ? WEALTH[p.id] : ROLE_WEALTH[p.def.role]; p.money = world.money.start[wl || 'modest']; }
  }
  const life = G.life = makeLife(G);
  G.partyPlace = life.partyPlace;
  const social = G.social = makeSocial(G);
  const notes = G.notes = makeNotes(G);
  G.planFor = social.planFor;
  // ==== PEOPLE ==== everyone you're not playing lives by needs, nature and habit (sim/needs.js: G.wants), uses what's
  // around them, and has a life with the others (sim/lives.js: G.lives). G.mindOf(p): their traits and what they want now.
  G.wants = makeNeeds(G); G.lives = makeLives(G);
  G.mindOf = p => ({ traits: G.wants.traitsOf(p), now: G.wants.wants(p) });
  // ==== /PEOPLE ====
  const drawFigure = G._drawFigure = makeDrawer(G);
  const extras = makeExtras(G, world); // passers-by: the summer crowd on the sand, in the sea, along the streets

  // ---- view & input ----
  const view = G.view = makeView(canvas, world); G.sky = view.sky; // SKY: the moon, lightning far out (render/sky.js; tests)
  view.overlay = (ctx, time, sc) => hooks.emit('overlay', ctx, time, sc); // HOOKS: what's drawn over the world, in order
  view.items = (sc, list, st, t) => (list ? hooks.filter('draw', list, sc, st, t) : list); // HOOKS: what joins the depth-sorted list (VENUES plates, FEEL boats and cars)
  const fit = () => { const r = mount.getBoundingClientRect(); view.resize(r.width, r.height); canvas.style.aspectRatio = `${view.VW}/${view.VH}`; };
  addEventListener('resize', fit); fit();
  // how close: the mouse wheel, a two-finger pinch, + and -
  const zoomBy = f => { state.settings.zoom = clamp((state.settings.zoom || 1) * f, .72, 1.9); };
  canvas.addEventListener('wheel', e => { e.preventDefault(); zoomBy(e.deltaY < 0 ? 1.07 : 1 / 1.07); }, { passive: false });
  { let pd = 0; canvas.addEventListener('touchmove', e => { if (e.touches.length !== 2) { pd = 0; return; } const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY); if (pd) zoomBy(d / pd); pd = d; }, { passive: true }); canvas.addEventListener('touchend', () => { pd = 0; }); }
  addEventListener('keydown', e => { if (e.target.closest?.('input,textarea,select')) return; if (e.code === 'Equal' || e.code === 'NumpadAdd') zoomBy(1.1); if (e.code === 'Minus' || e.code === 'NumpadSubtract') zoomBy(1 / 1.1); });
  // where a tap lands: the canvas can be letterboxed inside its box (portrait phones), so map through the drawn picture, not the element
  const input = makeInput(canvas, e => { const b = canvas.getBoundingClientRect(), k = Math.min(b.width / view.VW, b.height / view.VH), w = view.VW * k, h = view.VH * k, r = { left: b.left + (b.width - w) / 2, top: b.top + (b.height - h) / 2, width: w, height: h }; return view.toWorld((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height); });
  const ui = G.ui = makeUI(G, uiRoot);
  G.calm = makeCalm(G); // CALM: one interruption at a time, and the pace (sim/calm.js)
  // sound: music and ambience from the world's rules; browsers let it start only after a click or a key
  const sound = G.sound = makeSound(world, { doors: () => G.outdoor.doors }); { const ss = state.settings.sound; if (ss) { sound.setLevels(ss); sound.mute(!!ss.muted); } }
  { const go = () => { sound.start(); removeEventListener('pointerdown', go, true); removeEventListener('keydown', go, true); }; addEventListener('pointerdown', go, true); addEventListener('keydown', go, true); }
  // ==== WILD ==== the weather (engine/render/weather.js, data/weather.js): spells within the day, wet ground, snow lying,
  // lightning and thunder; G.weatherNow for detail, state.weather stays one plain word for everyone else
  const wx = G.wx = makeWeather(G, world, clock, state); G.setWeather = wx.set; G.forecast = wx.forecast;
  G.on('hud', () => { const c = uiRoot.querySelector('.clock'); if (c && G.me()) { const f = wx.forecast(); if (c.title !== f) c.title = f; } }, { name: 'wild:forecast' }); // the forecast, under the clock
  // ==== /WILD ====
  G.fx = { fireworks: 0 }; G.outfitOf = p => currentOutfit(p);
  // fenced fields (world.wildlife paddocks) are solid all round, with a gate in the middle of the near side
  for (const sp of world.wildlife?.species || []) if (sp.paddock) { const [px, py, pw, ph] = sp.paddock, x0 = Math.round(px), y0 = Math.round(py), x1 = Math.round(px + pw), y1 = Math.round(py + ph), gate = Math.floor(px + pw / 2), S2 = G.outdoor.solid;
    for (let x = x0; x <= x1; x++) for (const y of [y0, y1]) if (S2[y] && !(y === y1 && Math.abs(x - gate) <= 0)) S2[y][x] = true; for (let y = y0; y <= y1; y++) for (const x of [x0, x1]) if (S2[y]) S2[y][x] = true; }
  // when it rains, nobody is kept sitting at an open-air table (Le Bleu's daybeds, the café terrace): they go in
  setInterval(() => { const w = state.weather; if (w !== 'rain' && w !== 'storm') return; for (const p of Object.values(G.people)) if (!p.playing && p.scene === world.map.id && p.hold && G.venues?.release && !G.drama?.live()?.cast?.includes(p)) G.venues.release(p); }, 4000);
  G.memory = makeMemory(G); // what people remember about you
  // ==== SAVES & DEBUG ====
  G.saves = makeSaves(G, store); G.debug = makeDebug(G, uiRoot);
  // ==== /SAVES & DEBUG ====
  // a feeling over someone's head; two people in a moment together (hug, kiss, dance, toast, slap)
  G.emote = (p, k, ms = 2200) => { if (p) p.emote = { k, from: performance.now(), until: performance.now() + ms }; };
  G.pair = (a, b, kind, ms = 3000) => { if (!a || !b) return; const t = performance.now(); a.pair = { with: b, kind, from: t, until: t + ms, lead: true }; b.pair = { with: a, kind, from: t, until: t + ms, lead: false };
    a.face = b.x > a.x ? 'right' : 'left'; b.face = a.x > b.x ? 'right' : 'left'; };
  const drama = G.drama = makeDrama(G); // the summer: opening, set pieces, scenes between people, whispers, dress codes, ambitions
  const cook = makeCook(G, ui, uiRoot); G.on('blocking', () => cook.isOpen(), { name: 'cook' }); G.on('back', () => (cook.isOpen() ? (cook.close(), true) : false), { priority: 10, name: 'cook' });
  G.cook = o => { ui.close(); cook.open(G.placeName()); };
  G.toast = ui.toast; G.inner = (t, o) => ui.inner(t, o);
  // ---- build mode (engine/ui/build.js): redecorating your own home. Rebuild one interior from its data and the player's
  // changes, swap it in place, and settle everyone in it; people at home use the seats in a home made your own ----
  G.rebuildScene = id => {
    const old = scenes[id], home = homes[id]; if (!old || !home) return null;
    const sc = scenes[id] = buildInterior(home, world, state.build?.[id]);
    const was = new Map(old.objects.filter(o => o.kind === 'furniture' && o._sp).map(o => [JSON.stringify(o.f), o]));
    for (const o of sc.objects) { const w = o.kind === 'furniture' && was.get(JSON.stringify(o.f)); if (w) { o._sp = w._sp; o._se = w._se; } } // unchanged pieces keep their painting
    const look = s => JSON.stringify([s.home.rooms?.map(r => [r.floor, r.wall, r.curtain]), s.home.decor, s.home.floorColor]);
    if (look(old) === look(sc)) { sc.chunks = old.chunks; sc.lights.push(...old.lights.filter(l => l.kind === 'window')); } // same floors and walls: keep them painted
    G.edges = linkScenes(world, scenes, world.map.id);
    const free = (x, y) => sc.solid[y]?.[x] === false, near = (x, y) => { for (let r = 0; r < 8; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if ((Math.abs(dx) === r || Math.abs(dy) === r) && free(x + dx, y + dy)) return [x + dx, y + dy]; return null; };
    for (const p of Object.values(people)) { if (p.scene !== id) continue; const tx = tileOf(p.x), ty = tileOf(p.y - 4);
      if (p.playing || p.hold || p.follow) { if (!free(tx, ty)) { const t = near(tx, ty); if (t) { p.x = centre(t[0]); p.y = centre(t[1]) + 4; } } if (p.playing) { p.sitting = false; p.pose = 'stand'; } continue; }
      p.goalKey = null; p.path = null; life.decide(p, true); const g = p.goal;
      if (g && g.scene === id) { p.x = centre(g.x); p.y = centre(g.y) + 4; p.pose = g.pose; p.face = g.face || p.face; p.moving = false; } }
    hooks.emit('rebuilt', sc); return sc; // HOOKS: the cozy touches go back on
  };
  G.on('decided', (p, force) => { const g = p.goal; // a home made your own: people at home sit in its seats
    if (!g || g === p._seated || !state.build?.[g.scene] || !['home', 'visit'].includes(g.place) || g.pose !== 'stand' || ['dress', 'sleep', 'cook', 'wash', 'work'].includes(g.act)) return;
    p._seated = g; const sc = scenes[g.scene]; if (!sc || strHash(p.id + g.act) % 10 < 3) return; // now and then they'd rather stand about
    const room = sc.roomOf(g.x, g.y), taken = new Set(Object.values(people).filter(q => q !== p && q.goal?.scene === g.scene).map(q => q.goal.x + ',' + q.goal.y));
    const seats = Object.entries(sc.spots).filter(([, s]) => Array.isArray(s) && (s[2] === 'sit' || s[2] === 'lie') && !taken.has(s[0] + ',' + s[1]) && (s[3] || sc.solid[s[1]]?.[s[0]] === false))
      .filter(([, s]) => sc.roomOf(s[0], s[1]) === room).sort((a, b) => strHash(p.id + a[0]) - strHash(p.id + b[0])); // a seat in the same room, each their own favourite
    const s = seats[0]?.[1]; if (!s) return;
    Object.assign(g, { x: s[0], y: s[1], pose: 'sit', face: s[3] }); }, { name: 'build:seats' }); // (on a chaise too: they sit on its edge)
  const build = G.build = makeBuild(G, { scenes, homes, view, canvas, uiRoot });
  G.on('blocking', () => build.active(), { name: 'build' }); G.on('back', () => (build.active() ? build.back() : false), { priority: 20, name: 'build' });
  // ---- end of build mode hooks ----

  // ---- helpers the interface uses ----
  const cur$ = world.money.currency;
  G.price = n => cur$ + Math.round(n).toLocaleString('en-US');
  G.money = p => (state.cheats.money && p.playing ? '∞' : G.price(p.money));
  G.feeling = p => p.drunk > 70 ? 'very drunk' : p.drunk > 40 ? 'drunk' : p.drunk > 15 ? 'tipsy' : p.hangover > 40 ? 'hungover' : p.energy < 20 ? 'exhausted' : p.energy < 40 ? 'tired' : p.mood > 75 ? 'radiant' : p.mood < 30 ? 'low' : p.polish > 70 ? 'looking perfect' : 'fine';
  G.label = what => G.planKind?.(what)?.n || world.lines.invite?.what?.[what] || G.places[what]?.name || String(what || '').replace(/_/g, ' ');
  G.when = at => { const d = Math.floor(at / 1440) - clock.dayIndex(), h = (at % 1440) / 60, hh = Math.floor(h), mm = Math.round((h - hh) * 60), t = `${((hh + 11) % 12) + 1}${mm ? ':' + String(mm).padStart(2, '0') : ''}${hh < 12 ? 'am' : 'pm'}`; return d <= 0 ? `today at ${t}` : d === 1 ? `tomorrow at ${t}` : `${['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'][Math.floor(at / 1440) % 7]} at ${t}`; };
  G.placeName = (p = G.me()) => { const sc = scenes[p?.scene]; if (!sc) return 'on the way'; if (sc.outdoor) { const tx = tileOf(p.x), ty = tileOf(p.y - 4); const z = (sc.zones || []).find(z => tx >= z.x && tx < z.x + z.w && ty >= z.y && ty < z.y + z.h); return z ? z.name : sc.name; } const r = sc.roomOf(tileOf(p.x), tileOf(p.y - 4)); return r?.name || sc.name; };
  G.whereIs = p => (p.scene ? G.placeName(p) : 'on the way somewhere');
  G.peopleHere = () => Object.values(people).filter(p => p.scene && p.scene === G.here());
  // at home: anywhere in your own house (a house can be several floors: homes sharing a `building`)
  G.atHome = (p = G.me()) => { const a = scenes[p?.scene]?.home, b = scenes[p?.def.home?.scene]?.home; return !!a && !!b && (a === b || (!!a.building && a.building === b.building)); };
  G.ride = p => ((WEALTH[p.id] === 'rich' || ROLE_WEALTH[p.def.role] === 'rich') ? 'car' : 'bicycle');
  G.wardrobe = p => wardrobeOf(p);
  G.bag = () => (state.bags[state.cur] ||= []);
  G.feed = (p, v) => { p.food = clamp((p.food ?? 75) + v, 0, 100); if (p.playing) G.hooks?.emit?.('fed', p, v); }; // NATURE: 'fed' (living off the land counts what you eat) G.freshen = (p, v) => { p.fresh = clamp((p.fresh ?? 75) + v, 0, 100); };
  G.needs = p => ({ food: p.food ?? 75, fresh: p.fresh ?? 75, sleep: p.energy, joy: p.mood });
  G.takeFromBag = it => { const b = G.bag(), i = b.indexOf(it); if (i >= 0) b.splice(i, 1); };
  G.give = n => { G.me().money += n; };
  G.setDrunk = n => { const me = G.me(); me.drunk = n; me.peak = Math.max(me.peak, n); };
  // when time jumps, everyone is already wherever the hours took them (nobody is still in a taxi)
  const settle = () => { G._bakeNext = true; G.venues?.afterSkip?.(); G.drama?.skipped?.(); bubble.length = 0; /* SENSE: what was being said before the skip isn't still being said after it; diners seated before the skip have gone; a scene that was gathering is over */ /* SMOOTH: hours went by (behind a fade): everyone in view dressed afresh is drawn at once next frame */ for (const p of Object.values(people)) { if (p.playing) continue; if (p.approach) p.approach = 0; /* SENSE: nobody is still on their way over after hours */ if (p.hold === 'venue' && state.time - (p._vheld ?? state.time) > 100) G.venues?.letGo?.(p); /* DUTIES: not frozen at a counter across a skip */ life.decide(p, true); const g = p.goal; if (!g) continue; p.scene = g.scene; p.x = centre(g.x); p.y = centre(g.y) + 4; p.pose = g.pose; p.route = null; p.path = null; p.transitUntil = 0; p.moving = false; } G.venues?.coverNow?.(); };
  G.skip = m => { state.time += m; settle(); };
  G.jumpTo = h => { const t = clock.at(clock.day(), h % 24) + (h >= 24 ? 1440 : 0); state.time = t > state.time ? t : t + 1440; settle(); };
  G.setSeason = se => { state.seasonOverride = se || null; for (const sc of Object.values(scenes)) sc.chunks.clear(); };
  G.saveNow = () => save();
  G.newGame = () => { store.clear('auto'); location.reload(); };
  G.onClose = () => { state.callWith = null; canvas.focus?.(); hooks.emit('close'); }; // HOOKS: a card closed any way (ROMANCE: goodnight)
  G.cheatTrip = pl => hooks.claim('trip', pl); // HOOKS: the map's place card asks first (CHEATS: be there now; FEEL: drive there yourself)

  // portraits: the restyled painting, or the drawn one while it loads
  const pcache = new Map();
  G.pcacheClear = () => pcache.clear();
  // a full-length look at someone in an outfit (the closet's mirror)
  G.figure = (p, outfit, scale = 3) => {
    const entry = G.srcs.get(p.src); if (!entry?.ready) return null;
    const col = outfitColours(p.def.look, outfit?.layers || [], p.wet, p.keepHair), sheet = G.restyle.walkSheet(entry.data, col), f = entry.data.meta.walk.frames.find(x => x.key === 'stand:front:0');
    const c = document.createElement('canvas'); c.width = f.w * scale; c.height = f.h * scale; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(sheet, f.x, 0, f.w, f.h, 0, 0, c.width, c.height); return c;
  };
  // a hand-made portrait dropped into art/portraits/<id>.png wins over the restyled one (see worlds/*/art/STYLE.md)
  const owns = new Map();
  function ownPortrait(id) {
    const file = (window.__PORTRAITS || []).find(f => f.replace(/\.[a-z]+$/i, '') === id); if (!file) return null;
    if (!owns.has(id)) { owns.set(id, null); const img = new Image(); img.onload = () => { owns.set(id, img); pcache.clear(); }; img.src = `art/portraits/${file}`; }
    return owns.get(id);
  }
  G.portrait = (p, mood = 'neutral', scale = 2, outfitOverride) => {
    const o = outfitOverride || currentOutfit(p), entry = G.srcs.get(p.src);
    if (!entry) G.loadSource(p.src);
    const key = [p.id, o?.id, mood, scale, JSON.stringify(p.makeup), p.src, p.def.look.hair, JSON.stringify(p.def.look.glam || 0), p.wet ? 1 : 0, entry?.ready ? 1 : 0, ownPortrait(p.id) ? 1 : 0].join('|');
    let c = pcache.get(key); if (c) return c;
    const own = ownPortrait(p.id);
    if (own) c = composePortrait(own, { scale, glow: p.def.look?.glow, id: p.id, look: p.def.look, mood });
    else if (entry?.ready && entry.data.face) { const col = { ...outfitColours(p.def.look, o?.layers || [], p.wet, p.keepHair), lips: lipHex(p.makeup?.lips), makeup: p.makeup }; c = composePortrait(G.restyle.faceCanvas(entry.data, col), { scale, glow: p.def.look?.glow, id: p.id, look: p.def.look, mood }); }
    else c = portraitCanvas({ id: p.id, look: p.def.look, layers: o?.layers || [], hairStyle: p.def.look?.hairStyle, makeup: p.makeup, wet: p.wet }, mood, { scale });
    pcache.set(key, c); if (pcache.size > 120) pcache.delete(pcache.keys().next().value); return c;
  };
  const lipHex = l => ({ bare: null, nude: null, pink_gloss: '#ea7896', cherry: '#d0283f', red: '#b0172c', berry: '#86223f', coral: '#e8705a', rose: '#c45c6c', peach: null }[l] || null);

  // ---- the map, places to go ----
  let mapC = null;
  // The map: a painted, slightly soft bird's-eye of the East End, with the areas lettered on it
  G.mapCanvas = () => {
    if (mapC) return mapC; const sc = G.outdoor, k = 8, W = sc.w * k, H = sc.h * k;
    const cols = { ocean: '#4aa6c4', bay: '#5aaec2', pond: '#5f9a8e', pool: '#8fe2ea', sand: '#f1d6a6', dune: '#e6cc96', lawn: '#74b858', grass: '#7eae58', meadow: '#92b862', woods: '#4f7f42', marsh: '#8ea860', road: '#8a8480', gravel: '#e4d6bc', path: '#d49a7e', terrace: '#efe5d2', boardwalk: '#c9a27a', dock: '#b88e66', field: '#c8b46e', bed: '#8a6a4a' };
    const small = document.createElement('canvas'); small.width = sc.w; small.height = sc.h; const sg = small.getContext('2d');
    for (let y = 0; y < sc.h; y++) for (let x = 0; x < sc.w; x++) { sg.fillStyle = cols[sc.ground[y][x]] || '#7eae58'; sg.fillRect(x, y, 1, 1); }
    mapC = document.createElement('canvas'); mapC.width = W; mapC.height = H; const g = mapC.getContext('2d');
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.filter = 'blur(2.5px)'; g.drawImage(small, 0, 0, W, H); g.filter = 'none';
    // roads crisp on top of the soft ground
    for (let y = 0; y < sc.h; y++) for (let x = 0; x < sc.w; x++) if (sc.ground[y][x] === 'road') { g.fillStyle = '#9a948e'; g.fillRect(x * k, y * k, k, k); }
    // trees as soft canopies, hedges as dark green lines
    for (const o of sc.objects) if (o.kind === 'prop' && o.t === 'tree') { const x = o.x / TS * k, y = o.y / TS * k - 6; g.fillStyle = 'rgba(30,70,36,.25)'; g.beginPath(); g.arc(x + 2, y + 3, 7, 0, 7); g.fill(); g.fillStyle = 'rgba(60,120,56,.85)'; g.beginPath(); g.arc(x, y, 6.5, 0, 7); g.fill(); }
      else if (o.kind === 'prop' && o.t === 'hedge') { g.fillStyle = '#3e6e3a'; g.fillRect(o.p.x * k, o.p.y * k + 2, (o.p.w || 1) * k, Math.max(3, (o.p.d || 1) * k - 4)); }
    // buildings: roofs with a soft shadow and a little light on one side
    for (const o of sc.objects) if (o.kind === 'building') { const b = o.b, x = b.x * k, y = b.y * k, w = b.w * k, d = b.d * k;
      g.fillStyle = 'rgba(40,30,40,.28)'; g.beginPath(); g.roundRect(x + 4, y + 5, w, d, 4); g.fill();
      g.fillStyle = b.roof || '#7a726e'; g.beginPath(); g.roundRect(x, y, w, d, 4); g.fill();
      const L = g.createLinearGradient(x, y, x, y + d); L.addColorStop(0, 'rgba(255,255,255,.28)'); L.addColorStop(.5, 'rgba(255,255,255,0)'); L.addColorStop(1, 'rgba(0,0,0,.12)'); g.fillStyle = L; g.beginPath(); g.roundRect(x, y, w, d, 4); g.fill(); }
    // a warm paper wash and the names of the areas, in italic
    g.fillStyle = 'rgba(255,236,210,.14)'; g.fillRect(0, 0, W, H);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const L of world.map.labels || []) { if (!L.area) continue; g.font = `italic 600 ${L.size || 38}px ${world.fonts.body}`; g.lineWidth = 7; g.strokeStyle = 'rgba(255,248,236,.85)'; g.strokeText(L.text, L.x * k, L.y * k); g.fillStyle = '#3b2a2e'; g.fillText(L.text, L.x * k, L.y * k); }
    const V = g.createRadialGradient(W / 2, H / 2, H * .4, W / 2, H / 2, W * .7); V.addColorStop(0, 'rgba(80,50,40,0)'); V.addColorStop(1, 'rgba(80,50,40,.22)'); g.fillStyle = V; g.fillRect(0, 0, W, H);
    return mapC;
  };
  // which area of the map a tile is in (the smallest zone that holds it)
  G.areaOf = (x, y) => { let best = null; for (const z of world.map.zones || []) if (x >= z.x && x < z.x + z.w && y >= z.y && y < z.y + z.h && (!best || z.w * z.h < best.w * best.h)) best = z; return best?.name || ''; };
  // who lives in a house (any floor of it): a family that shares a name is "The Harts" (first names under it),
  // otherwise the names; a household of staff and lodgers counts them after the family
  const andList = L => L.length <= 1 ? L.join('') : L.length > 4 ? L.slice(0, 4).join(', ') + ' & more' : L.slice(0, -1).join(', ') + ' & ' + L[L.length - 1];
  const surname = n => (n || '').trim().split(/\s+/).slice(-1)[0], plural = s => /(s|x|z|ch|sh)$/.test(s) ? s + 'es' : s + 's';
  G.household = sceneId => { const hs = scenes[sceneId]?.home; if (!hs) return null; const same = s => s === sceneId || (!!hs.building && scenes[s]?.home?.building === hs.building);
    const res = Object.values(people).filter(p => p.def.home?.scene && same(p.def.home.scene)); if (!res.length) return null;
    const names = new Set(res.filter(p => p.core).map(p => surname(p.name))), main = res.filter(p => p.core || names.has(surname(p.name))), list = main.length ? main : res, more = res.length - list.length;
    const by = {}; for (const p of list) (by[surname(p.name)] ||= []).push(p); const groups = Object.values(by).sort((a, b) => b.length - a.length);
    const parts = groups.map((g, i) => g.length > 1 ? `${i ? 'the' : 'The'} ${plural(surname(g[0].name))}` : g[0].short), fam = groups.some(g => g.length > 1);
    const title = list.length === 1 ? list[0].name : parts.length > 2 ? `${parts[0]}, ${parts[1]} & ${parts.length - 2} more` : andList(parts);
    return { title, sub: [fam ? andList(list.map(p => p.short)) : '', more ? `and ${more} more` : ''].filter(Boolean).join(' '), people: res, main: list }; };
  // where someone can usually be found: their day sampled morning, afternoon, evening and night
  // Where someone can usually be found, from their whole week: for each part of the day the place they spend
  // most of it (getting dressed doesn't count), and the days that break the pattern.
  const WEEKD = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'], DAYN = ['Mondays', 'Tuesdays', 'Wednesdays', 'Thursdays', 'Fridays', 'Saturdays', 'Sundays'];
  const PARTS = [['Mornings', 8, 12], ['Afternoons', 12, 17.5], ['Evenings', 17.5, 21.5], ['Late', 21.5, 26]];
  const whereWord = (place, act) => place === 'home' ? (act === 'sleep' ? 'asleep at home' : 'at home') : place === 'party' ? "the night's party" : G.places[place]?.name || place.replace(/_/g, ' ');
  G.weekOf = p => { if (p._week && p._weekAt === clock.dayIndex()) return p._week;
    const days = WEEKD.map((d, di) => PARTS.map(([, a, b]) => { const w = {}; for (let h = a; h < b; h += .5) { const hh = h % 24, dd = h >= 24 ? (di + 1) % 7 : di;
      const r = routineNow(p, { weekday: () => WEEKD[dd], isWeekend: () => dd >= 5, hour: () => hh, dayIndex: () => dd }); if (r.act === 'dress') continue; const k = whereWord(r.place, r.act); w[k] = (w[k] || 0) + 1; }
      return Object.entries(w).sort((x, y) => y[1] - x[1])[0]?.[0] || ''; }));
    const usual = PARTS.map(([when], k) => { const c = {}; days.forEach(d => { if (d[k]) c[d[k]] = (c[d[k]] || 0) + 1; }); return [when, Object.entries(c).sort((x, y) => y[1] - x[1])[0]?.[0] || '']; });
    const odd = days.map((d, di) => [DAYN[di], [...new Set(d.filter((w, k) => w && w !== usual[k][1] && !/^at home|^asleep/.test(w)))]]).filter(([, w]) => w.length);
    const merged = []; for (const [when, w] of usual) { if (!w) continue; const last = merged[merged.length - 1]; if (last && last.w === w) last.to = when; else merged.push({ from: when, to: null, n: 1, w }); } // "Mornings to evenings: at home"
    for (const m of merged) m.label = !m.to ? m.from : PARTS.findIndex(x => x[0] === m.to) - PARTS.findIndex(x => x[0] === m.from) === 1 ? `${m.from} & ${m.to.toLowerCase()}` : `${m.from} to ${m.to.toLowerCase()}`;
    p._week = { usual: merged.map(m => [m.label, m.w]), odd }; p._weekAt = clock.dayIndex(); return p._week; };
  G.usualDay = p => G.weekOf(p).usual;
  // a house (known by who lives in it) rather than a venue: listed as a home, or not listed at all, and not an inn or a hotel
  G.isHouse = b => { if (!b || ['hotel', 'motel'].includes(b.style)) return false; const c = [].concat(world.where?.of?.[b.name] || world.where?.of?.[b.id] || world.where?.home || 'home'); return c.includes(world.where?.home || 'home') && !c.some(k => ['food', 'shop', 'work'].includes(k)); };
  G.mapPlaces = () => {
    const out = [], seen = new Set();
    for (const o of G.outdoor.objects) if (o.kind === 'building' && o.b.name && !seen.has(o.b.name)) { seen.add(o.b.name); const d = (o.b.doors || [{ dx: Math.floor(o.b.w / 2) }])[0]; const hh = G.household(d.to || o.b.home), isHome = G.isHouse(o.b); // a venue keeps its name; a house is known by who lives there
      out.push({ name: o.b.name, label: isHome ? hh?.title : null, sub: isHome ? hh?.sub : null, x: o.b.x + d.dx + .5, y: o.b.y + o.b.d, door: [o.b.x + d.dx, o.b.y + o.b.d] }); }
    for (const id of world.where?.outdoor || []) { const pl = G.places[id]; if (pl?.scene === world.map.id) { const s = pl.spots.find(s => Array.isArray(s)); if (!s) continue; /* EASE: a named spot first (Le Bleu's beds) put the pin nowhere */ out.push({ id, name: pl.name, x: s[0] + .5, y: s[1] + 1, tile: [s[0], s[1]] }); } }
    return out;
  };
  G.outdoorPos = p => { if (!p.scene) return null; if (p.scene === world.map.id) return [p.x / TS, p.y / TS]; const L = Object.values(scenes[p.scene]?.home?.links || {}).map(l => l.to), d = G.outdoor.doors.find(d => d.to === p.scene) || G.outdoor.doors.find(d => L.includes(d.to)); return d ? [d.x + .5, d.y] : null; }; /* upstairs: out by the floor below's front door */
  G.goQuietly = (...a) => { G._glamGo = 1; try { return G.goTo(...a); } finally { G._glamGo = 0; } }; // cheats and debug: no "change first?"
  G.goTo = (sceneId, placeId, trip) => { // to a place or into a house, by the quickest door (trip: a given way there, e.g. someone's car)
    const pl = G.places[placeId];
    if (sceneId === world.map.id && pl) { const s0 = pl.spots.find(s => Array.isArray(s)) || [pl.spots[0]]; return G.travelTo({ name: pl.name, x: s0[0] + .5, y: s0[1], tile: [s0[0], s0[1]] }, false, trip); }
    if (G.here() === sceneId) return;
    const d = G.outdoor.doors.find(d => d.to === sceneId) || G.outdoor.doors.find(d => scenes[d.to]?.home?.links && Object.values(scenes[d.to].home.links).some(l => l.to === sceneId));
    if (d) G.travelTo({ name: d.name || scenes[sceneId]?.name, x: d.x, y: d.y, door: [d.x, d.y] }, false, trip);
  };
  // what kinds of place it is (Beach & sea, Food & drink…), from world.where
  G.placeCats = pl => [].concat(world.where?.of?.[pl.id] || world.where?.of?.[pl.name] || world.where?.home || []);
  // the ways to get there: on foot, your own wheels, or a taxi, with minutes and a fare
  G.tripsTo = pl => { const me = G.me(), from = G.outdoorPos(me) || [pl.x, pl.y], d = Math.hypot(from[0] - pl.x, from[1] - pl.y), ride = G.ride(me);
    return [{ mode: 'walk', label: 'Walk there', mins: Math.round(3 + d / 3) }, { mode: ride, label: ride === 'car' ? 'Drive' : 'Cycle', mins: Math.round(4 + d / (ride === 'car' ? 9 : 5)) }, ...(ride === 'car' ? [] : [{ mode: 'taxi', label: 'Take a taxi', mins: Math.round(6 + d / 9), fare: Math.round(14 + d * .9) }])]; };
  // ==== JOURNEY: walk there for real (Map → a place → "Walk there and watch") ====
  // out of the house by its doors, across the map by the paths, in at the door: the clock runs as you go. Any key or
  // tap of your own takes over and the journey stops.
  let journey = null;
  // HOOKS: every trip goes past 'beforeTravel' first (GLAM: change first?; FEEL: the car stays where it was; CHEATS: instant)
  G.journeyTo = (pl, mode = 'walk') => { hooks.passage('beforeTravel', { kind: 'journey', pl, mode }, t => journey0(t.pl, t.mode)); };
  const journey0 = (pl, mode = 'walk') => { const me = G.me(); if (!me) return; ui.close(); me.sitting = false; me.pose = 'stand';
    const dest = pl.door ? G.outdoor.doors.find(d => d.x === pl.door[0] && d.y === pl.door[1])?.to : null;
    journey = { pl, dest, mode, start: clock.time, stuck: 0 }; ui.toast(`On foot to ${pl.label || pl.name}`, 'Press a key or tap to stop.', { key: 'arrive' }); }; // EASE: one arrival card (key): "You're at …" replaces it
  G.journey = () => journey;
  function exitEdge(from) { // the first door on the way out to the open air (through other floors if need be)
    const seen = new Set([from]), q = [[from, null]];
    while (q.length) { const [s, first] = q.shift(); for (const e of G.edges[s] || []) { if (seen.has(e.to)) continue; const f = first || e; if (e.to === world.map.id) return f; seen.add(e.to); q.push([e.to, f]); } }
    return null; }
  function journeyStep() { const me = G.me(); if (!journey || !me || ui.blocking() || me.path?.length) return;
    const { pl, dest } = journey, sc = scenes[me.scene], tx = tileOf(me.x), ty = tileOf(me.y - 4);
    if (dest && me.scene === dest || (!dest && me.scene === world.map.id && pl.tile && Math.hypot(tx - pl.tile[0], ty - pl.tile[1] - 1) <= 1.5)) { // there
      const mins = Math.round(clock.time - journey.start); journey = null; ui.toast(`You're at ${pl.label || pl.name}`, mins > 1 ? `${mins} minutes on foot` : '', { pri: 0, key: 'arrive' }); return; }
    let to = null; if (!sc.outdoor) { const e = exitEdge(me.scene); if (e && e.tile[0] === tx && e.tile[1] === ty) { if (performance.now() - entered > 700) { entered = performance.now() + 1e6; ui.fade(() => enterVia(e), null, 300); } return; } if (e) to = e.tile; } /* standing on the way out already: go through */ else to = pl.door ? pl.door : pl.tile ? [pl.tile[0], pl.tile[1] + 1] : [Math.round(pl.x), Math.round(pl.y) + 1];
    if (!to) { journey = null; return; }
    const path = findPath(sc, tx, ty, to[0], to[1], { toSolid: !!(sc.outdoor && pl.door) });
    if (sc.outdoor && pl.door && path?.length === 1 && tx === pl.door[0] && ty === pl.door[1]) { const e = G.edges[me.scene].find(x => x.tile[0] === tx && x.tile[1] === ty); if (e && performance.now() - entered > 700) { entered = performance.now() + 1e6; ui.fade(() => enterVia(e), null, 300); } return; }
    if (!path || path.length < 1) { if (++journey.stuck > 3) { journey = null; ui.toast('Can\'t find the way', 'Try the map again, or skip ahead.'); } return; }
    me.path = path.slice(1); if (sc.outdoor && pl.door) tapTarget = null; journey.stuck = 0; }
  input.on('move', () => { if (journey) { journey = null; ui.toast('Stopped', '', { pri: 0, key: 'arrive' }); } });
  input.on('tap', () => { if (journey) journey = null; });
  // ==== /JOURNEY ====
  // H: home. Walk there and watch, or skip ahead and arrive
  G.goHomeAsk = () => { const me = G.me(), hs = me?.def.home?.scene; if (!hs || ui.blocking()) return; if (G.atHome(me)) return ui.toast('You\'re home', '');
    const d = G.outdoor.doors.find(d => d.to === hs) || G.outdoor.doors.find(d => scenes[d.to]?.home?.links && Object.values(scenes[d.to].home.links).some(l => l.to === hs)); if (!d) return;
    const pl = { name: 'home', x: d.x, y: d.y, door: [d.x, d.y] }, mins = G.tripsTo(pl)[0].mins;
    ui.choose('Home', `About ${mins} minutes on foot.`, [{ t: 'Walk home and watch', f: () => G.journeyTo(pl, 'walk') }, { t: `Skip ahead, be home in ${mins} min`, f: () => G.travelTo(pl, false, { mode: 'walk', mins }) }, { t: 'Not yet', f: () => {} }]); };
  G.travelTo = (pl, instant, trip) => { hooks.passage('beforeTravel', { kind: 'travel', pl, instant, trip }, t => travel0(t.pl, t.instant, t.trip)); };
  const travel0 = (pl, instant, trip) => {
    const me = G.me(), from = G.outdoorPos(me) || [pl.x, pl.y], mins = instant ? 0 : trip ? trip.mins : Math.round(4 + Math.hypot(from[0] - pl.x, from[1] - pl.y) / (G.ride(me) === 'car' ? 9 : 5));
    if (trip?.fare) { if (!state.cheats.money && me.money < trip.fare) return ui.toast('Not enough for a taxi', `It's about ${G.price(trip.fare)}.`); if (!state.cheats.money) me.money -= trip.fare; }
    if (trip?.mode === 'walk') { bump0(me, 'energy', -Math.min(10, mins / 6)); }
    ui.fade(() => { state.time += mins; if (pl.door) { const d = G.outdoor.doors.find(d => d.x === pl.door[0] && d.y === pl.door[1]); if (d) { enterVia(G.edges[world.map.id].find(e => e.tile[0] === d.x && e.tile[1] === d.y)); return; } }
      place(me, world.map.id, pl.tile ? pl.tile[0] : pl.x, pl.tile ? pl.tile[1] + 1 : pl.y + 1); arrived(); }, () => { if (mins) ui.toast(`${mins} minutes ${trip?.mode === 'walk' ? 'on foot' : trip?.mode === 'taxi' ? 'by taxi' : 'by ' + G.ride(me)}`, pl.name, { pri: 0, key: 'arrive' }); }); // EASE: routine, and one arrival card
  };

  // ---- plans: what you can do with someone (world.plans), and when ----
  G.planKinds = () => (world.plans || []).filter(k => !k.season || k.season.includes(clock.season())).filter(k => ['visit', 'theirs', 'party'].includes(k.place) || G.places[k.place]);
  G.planKind = id => (world.plans || []).find(k => k.id === id);
  // where the other person goes for it: your place, their own, tonight's party, or the place itself
  G.planPlace = (kind, me) => kind.place === 'visit' ? `visit:${me.id}` : kind.place === 'theirs' ? 'home' : kind.place === 'party' ? G.partyPlace() : kind.place;
  // the next few days at the hours it's offered
  G.planTimes = kind => { const out = [], d0 = clock.day(), days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
    for (let dd = 0; dd < 4; dd++) for (const h of kind.hours) { const late = h < 5, at = clock.at(d0 + dd + (late ? 1 : 0), h); if (at <= state.time + 20) continue;
      const hh = Math.floor(h), t = `${((hh + 11) % 12) + 1}${h % 1 ? ':30' : ''}${hh < 12 ? 'am' : 'pm'}`, day = dd === 0 ? (late ? 'Tonight' : 'Today') : dd === 1 ? (late ? 'Tomorrow night' : 'Tomorrow') : days[(clock.dayIndex() + dd) % 7];
      out.push({ label: `${day} at ${t}`, at }); }
    return out.slice(0, 9); };
  // what kind of thing it is between you: a date, maybe a date, or as friends
  G.planTag = (npc, me, kind) => { const R = social.rel(npc.id, me.id); return R.dating || R.lovers || R.engaged || R.r >= 45 ? 'date' : R.r >= 20 && kind?.romantic ? 'maybe' : 'friends'; };
  // where you go for a plan (the diary's "Go there")
  G.planDest = pl => { const kind = G.planKind(pl.what), other = G.people[pl.by === state.cur ? pl.with : pl.by];
    if (kind?.place === 'visit') return { scene: G.people[pl.by]?.def.home?.scene }; if (kind?.place === 'theirs') return { scene: other?.def.home?.scene };
    const p = G.places[pl.place === 'party' ? G.partyPlace() : pl.place]; return p ? { scene: p.scene, place: p } : null; };

  // ---- moving people between places ----
  // never stuck: if you're standing on something solid (out of a bed, off a sofa, a bad landing), step to the nearest
  // free floor; quiet when it's routine, a word when you asked for it
  G.unstick = (p = G.me(), quiet) => { const sc = scenes[p?.scene]; if (!sc) return false; const bad = (x, y) => [[-4, -1], [4, -1], [-4, -5], [4, -5]].some(([dx, dy]) => { const tx = tileOf(x + dx), ty = tileOf(y + dy); return tx < 0 || ty < 0 || tx >= sc.w || ty >= sc.h || sc.solid[ty][tx]; });
    if (!bad(p.x, p.y)) { if (!quiet) ui.toast('You\'re free to move', ''); return false; }
    const x0 = tileOf(p.x), y0 = tileOf(p.y - 4), edge = (x, y) => (G.edges[p.scene] || []).some(e => e.tile[0] === x && e.tile[1] === y);
    for (let r = 1; r <= 8; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue; const x = x0 + dx, y = y0 + dy;
      if (x < 0 || y < 0 || x >= sc.w || y >= sc.h || sc.solid[y]?.[x] || edge(x, y) || bad(centre(x), centre(y) + 4)) continue; p.x = centre(x); p.y = centre(y) + 4; p.path = null; if (!quiet) ui.toast('Unstuck', ''); return true; }
    if (!quiet) { const e = (G.edges[p.scene] || [])[0]; if (e) { ui.toast('Unstuck', 'Back to the door.'); place(p, p.scene, e.tile[0], e.tile[1] - 1); } } return false; };
  function place(p, sceneId, tx, ty, face = 'down') { p.scene = sceneId; p.x = centre(tx); p.y = centre(ty) + 4; p.face = face; p.path = null; p.route = null; p.pose = 'stand'; p.moving = false; }
  G.place = (p, s, x, y) => { if (!scenes[s]) return; place(p, s, x, y); if (p === G.me()) arrived(); }; // debug and tests: somewhere real, or nowhere
  G.entranceTo = (sceneId, goal) => { const e = (G.edges[sceneId] || [])[0]; return e ? e.tile : null; };
  let entered = 0;
  // where you come out: the edge's arrival tile, or if that's blocked (a counter, a wall), the nearest free tile that
  // isn't itself a door or a stair (so you never land inside furniture, or bounce straight back where you came from)
  function arrival(edge) { const sc = scenes[edge.to], [ax, ay] = edge.arrive, isEdge = (x, y) => (G.edges[edge.to] || []).some(e => e.tile[0] === x && e.tile[1] === y), free = (x, y) => x >= 0 && y >= 0 && x < sc.w && y < sc.h && !sc.solid[y]?.[x];
    const open = (x, y) => free(x, y) && !isEdge(x, y), roomy = (x, y) => open(x, y) && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => open(x + dx, y + dy)); // not a dead-end pocket
    if (roomy(ax, ay)) return [ax, ay]; for (let r = 1; r <= 4; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue; const x = ax + dx, y = ay + dy; if (roomy(x, y)) return [x, y]; }
    return [ax, ay]; }
  function enterVia(edge) { const me = G.me(), [x, y] = arrival(edge); place(me, edge.to, x, y, scenes[edge.to].outdoor ? 'down' : 'up'); arrived(); }
  function arrived() {
    const me = G.me(), sc = scenes[me.scene]; entered = performance.now(); me.path = null; tapTarget = null; G._bakeNext = true; /* SMOOTH: arriving (behind the fade), everyone in view is drawn at once next frame */ (state.visited ||= {})[me.scene] = 1; setTimeout(() => drama.dressCode(), 1800);
    for (const p of Object.values(people)) if (p !== me) life.decide(p);
    if (!sc.outdoor) { const rn = sc.roomOf(tileOf(me.x), tileOf(me.y - 4))?.name, who = whoIsHere(me); ui.banner(sc.name, [rn !== sc.name ? rn : '', who].filter(Boolean).join(' · ')); }
    // the inner voice notices who is here and what they're wearing
    if (!G.voice) setTimeout(() => noticeSomeone(), 900); // MINDS: sim/voice.js and sim/regard.js notice who is here, when it fits
    const party = G.places[life.partyPlace()], ps = party?.spots?.[0], near = party && party.scene === me.scene && (!sc.outdoor || (Array.isArray(ps) && Math.hypot(ps[0] - me.x / TS, ps[1] - me.y / TS) < 14));
    if (!G.voice && near && (clock.hour() >= 20 || clock.hour() < 3) && G.peopleHere().length > 3) setTimeout(() => ui.inner(pick(world.lines.enterParty)), 2600);
    save();
  }
  // the arrival banner's second line: the cast and people you've met who are here (awake), nearest first
  function whoIsHere(me) { const L = G.peopleHere().filter(p => p !== me && !p.extra && p.pose !== 'sleep' && !(p.goal && p.goal.scene !== me.scene) && !p.route?.length /* SENSE: not someone on their way out */ && !(/^(avoid|angry)$/.test(G.moods?.of?.(p)?.k || '') && G.moods?.of?.(p)?.w === me.id) /* nor someone about to walk out because you came in */ && (p.def.core || social.rel(me.id, p.id).met)).sort((a, b) => dist(a.x, a.y, me.x, me.y) - dist(b.x, b.y, me.x, me.y)).map(p => p.short);
    if (!L.length) return ''; const n = L.length > 4 ? [...L.slice(0, 3), 'others'] : L; return (n.length === 1 ? n[0] + ' is' : n.slice(0, -1).join(', ') + ' and ' + n.at(-1) + ' are') + ' here'; }
  // a line that fits the hour and place (MINDS: G.voice), from their own list first, else the general one ('Noon…' is never thought at night)
  function fitLine(own, general) { const V = G.voice; if (!V) return pick([].concat(own || general || [])); return V.choose(own, {}, false, { again: 30 }) || V.choose(general, {}, false, { again: 30 }) || V.choose(general || own, {}, false, { any: true, again: 30 }); }
  function noticeSomeone() {
    const me = G.me(); if ((state.lastNotice || -999) > state.time - 45 || ui.blocking()) return;
    const here = G.peopleHere().filter(p => p !== me && p.core && !p.moving && dist(p.x, p.y, me.x, me.y) < 260); if (!here.length) return;
    const who = pick(here), about = me.def.voice?.inner?.about?.[who.id], o = currentOutfit(who);
    state.lastNotice = state.time;
    ui.inner(about && chance(.6) ? about : fill(pick(world.lines.noticeOutfit), { who: who.short, outfit: (o?.name || 'white').replace(/^(her|his) /, 'her ') }));
  }

  // ---- playing as someone ----
  G.switchTo = id => {
    const old = G.me(); for (const p of Object.values(people)) if (p.follow) { p.follow = null; p.goalKey = null; } if (old) { old.playing = false; old.goalKey = null; life.decide(old, true); }
    state.cur = id; const me = G.me(); me.playing = true;
    if (!me.scene) { life.decide(me, true); if (me.goal) place(me, me.goal.scene, me.goal.x, me.goal.y); else place(me, world.map.id, ...(world.map.spots?.spawn || [45, 22]).slice(0, 2)); }
    me.pose = me.pose === 'sleep' ? 'stand' : me.pose; me.path = null; tapTarget = null;
    if (!state.flags['intro_' + id] && G.voice) { state.flags['intro_' + id] = 1; setTimeout(() => G.voice.intro(), 700); } // MINDS: a first thought that fits the hour and the place
    else if (!state.flags['intro_' + id]) { state.flags['intro_' + id] = 1; const v = me.def.voice?.inner || {}, h = clock.hour(), w = v.intro || (h >= 6 && h < 11.5 ? v.wake : null); setTimeout(() => ui.inner(w ? pick(w) : fill(pick(world.lines.intro[h < 12 ? 'morning' : h < 18 ? 'afternoon' : h < 22 ? 'evening' : 'night']), { name: me.short || me.name, place: G.placeName(me), day: clock.weekdayName() })), 700); }
    arrived(); ui.hud();
  };

  // ---- using things ----
  let target = null, tapTarget = null; G.targetNow = () => target; // NIGHTS: what's in front of you (E at a night with nothing there opens its menu)
  const MENU_USES = new Set(['bed', 'vanity', 'closet', 'music', 'bath', 'wash', 'drink', 'eat', 'snack', 'cook', 'sit', 'lie', 'read', 'write', 'play', 'warm', 'mirror', 'train', 'paint']);
  const hasMenu = (o, me) => o.use && !o.direct && !o.isPerson && !o.door && MENU_USES.has(o.use) && !(o.use === 'sit' && !['sofa', 'chaise', 'hammock', 'armchair'].includes(o.t)) && !(o.use === 'music' && o.t === 'dj_booth') && !(o.use === 'bath' && o.t !== 'tub') && !(['drink', 'eat', 'snack'].includes(o.use) && venueAt(me));
  const useLabel = (o, me) => { const l = useLabel0(o, me); return hasMenu(o, me) && !o.secret ? l + '…' : l; };
  const useLabel0 = (o, me) => {
    if (o.isPerson) return o.p.def.core || social.rel(me.id, o.p.id).met ? `Talk to ${o.p.short}` : 'Say hello'; // SENSE: a stranger's name isn't on the prompt before you've met (as on the calm screen)
    const owner = o.owner && people[o.owner], mine = !owner || owner === me;
    if (o.door) return `Go into ${o.door.name}`;
    if (o.use && o.obj?.f?.acts && !o.secret) return o.name ? `Look at ${o.name.replace(/^An? /, 'the ').replace(/^(The|Her|His|Their|Its) /, w => w.toLowerCase())}` : 'Look';
    switch (o.use) {
      case 'bed': return clock.hour() >= 20 || clock.hour() < 6 || me.energy < 35 ? 'Go to sleep' : 'Lie down for a while';
      case 'vanity': return 'Sit at the vanity'; case 'closet': return mine ? 'Open the closet' : `Try on ${owner.short}'s closet`;
      case 'music': return o.t === 'dj_booth' ? 'Take over the decks' : o.t === 'jukebox' ? 'Choose a song' : 'Put on a record';
      case 'bath': return 'Run a bath'; case 'drink': return venueAt(me) ? 'Order a drink' : 'Pour a drink'; case 'eat': return venueAt(me) ? 'Order' : 'Sit down to eat';
      case 'snack': return venueAt(me) ? 'See what they have' : 'Have a bite'; case 'cook': return 'Cook something'; case 'sit': return 'Sit down'; case 'lie': return 'Lie back';
      case 'read': return 'Pull out a book'; case 'write': return 'Write for a while'; case 'play': return 'Play'; case 'paint': return 'Paint'; case 'train': return 'Work at the barre';
      case 'phone': return 'Pick up the telephone'; case 'warm': return 'Sit by the fire'; case 'mirror': return 'Look in the mirror'; case 'wash': return 'Freshen up';
    }
    return o.secret && !state.found.includes(o.secret.id) ? 'Look closer' : (o.name ? `Look at ${o.name.replace(/^An? /, 'the ').replace(/^(The|Her|His|Their|Its) /, w => w.toLowerCase())}` : 'Look');
  };
  const venueAt = me => world.places.find(pl => pl.scene === me.scene && pl.offers && (!pl.open || inOpen(pl)));
  G.venueHere = () => { const me = G.me(); return me && venueAt(me); };
  // STAFF: someone at work right now (a duty, a shift, the barre, the chair): a scene, a chat or a hello waits for their break
  G.atWork = p => !!p && !p.playing && !p.extra && (!!G.own?.onDuty?.(p) || p.mind?.why?.kind === 'job' || /^(work|cook|train|lifeguard|shoot|study)$/.test(p.goal?.act || ''));
  G.danceHere = () => dance0() || hooks.claim('danceHere'); // HOOKS: other dance floors (SKILLS: a club at night)
  const dance0 = () => { const me = G.me(), h = clock.hour(); if (!me) return false; const pp = G.places[G.partyPlace()], sc = scenes[me.scene], out = sc?.outdoor, room = (x, y) => sc?.roomOf?.(Math.floor(x / TS), Math.floor((y - 4) / TS))?.name, mine = room(me.x, me.y);
    const near = (x, y, r) => out ? dist(x, y, me.x, me.y) < r : room(x, y) === mine; /* outdoors is one big scene: the dancing has to be near you; SENSE: indoors, in the same room (not at Ondine because Suite 4B is dancing upstairs) */
    const spot = t => Array.isArray(t) ? t : typeof t === 'string' ? sc?.spots?.[t] : null;
    const floor = pp && (pp.party || (pp.spots || []).some(t => spot(t)?.[2] === 'dance')); // SENSE: the night's crowd at a diner eats pie in the booths; nobody dances at Dot's
    return (floor && pp.scene === me.scene && (h >= 19 || h < 4) && (pp.spots || []).some(t => { const s = spot(t); return s && near(centre(s[0]), centre(s[1]) + 4, 220); })) || G.peopleHere().some(p => p.pose === 'dance' && near(p.x, p.y, 110)); };
  const inOpen = pl => { const h = clock.hour(); return h >= pl.open[0] && h < pl.open[1] || (pl.open[1] > 24 && h < pl.open[1] - 24); };
  function interactables() {
    const me = G.me(), sc = scenes[me.scene], list = [];
    for (const p of G.peopleHere()) if (p !== me) list.push({ isPerson: true, p, x: p.x, y: p.y, name: p.name });
    for (const o of sc.objects) if (o.kind === 'furniture' && o.t !== 'staircase' && o.t !== 'rug' && (o.use || o.secret || o.desc || o.name || o.f.acts || ACTS[o.t])) { const f = o.f, w = (f.w || 1) * TS, d = (f.d || 1) * TS; list.push({ ...o, obj: o, name: o.name || NAMES[o.t], x: o.x + w / 2, y: o.y, rect: [o.x, o.y - d, w, d] }); }
    else if (o.kind === 'prop' && (o.p.desc || o.p.name || ['lounger', 'daybed', 'bench', 'cafe_table', 'hammock', 'towel'].includes(o.t))) list.push({ ...o, obj: o, use: { lounger: 'lie', daybed: 'lie', hammock: 'lie', towel: 'lie', bench: 'sit', cafe_table: 'sit' }[o.t], x: o.x, y: o.y, rect: [o.x - 10, o.y - 12, 20, 14], name: o.p.name || { lounger: 'a sun lounger', daybed: 'a daybed', bench: 'a bench', cafe_table: 'a café table', hammock: 'a hammock', towel: 'a beach towel' }[o.t] });
    for (const o of sc.looks || []) list.push({ ...o, obj: o, x: o.x + (o.f.w || 1) * TS / 2, y: o.y, rect: [o.x, o.y, (o.f.w || 1) * TS, TS], decor: true }); // things on the wall
    if (sc.outdoor) for (const d of sc.doors) list.push({ door: d, x: centre(d.x), y: centre(d.y), rect: [d.x * TS, (d.y - 1) * TS, TS, TS * 2], name: d.name });
    return list;
  }
  function nearest(me) {
    let best = null, bd = 1e9; const fx = me.face === 'left' ? -10 : me.face === 'right' ? 10 : 0, fy = me.face === 'up' ? -12 : me.face === 'down' ? 8 : -2, px = me.x + fx, py = me.y - 6 + fy;
    for (const o of interactables()) { let d; if (o.rect) { const [x, y, w, h] = o.rect; d = Math.hypot(Math.max(x - px, 0, px - (x + w)), Math.max(y - py, 0, py - (y + h))); } else d = dist(o.x, o.y - 10, px, py); if (o.isPerson) d -= 4; if (o.decor) d += 2; if (d < 14 && d < bd) { bd = d; best = o; } }
    return best;
  }
  G.act = () => { if (ui.blocking()) return; if (hooks.claim('act')) return; const me = G.me(); const o = target || nearest(me); if (o) use(o); }; // HOOKS: 'act' handlers answer E first (FEEL, SKILLS)
  function use(o) {
    if (hooks.claim('use', o)) return; // HOOKS: a place's own tables and rails first (VENUES)
    const me = G.me(); target = null; tapTarget = null; me.path = null;
    if (o.isPerson) { face(me, o.p); face(o.p, me); social.talk(o.p); return; }
    if (o.door) { const e = G.edges[world.map.id].find(e => e.tile[0] === o.door.x && e.tile[1] === o.door.y); if (e) ui.fade(() => enterVia(e), null, 350); return; }
    const owner = o.owner && people[o.owner];
    if (o.secret && !['closet', 'vanity', 'music', 'bed', 'write'].includes(o.use)) return lookSecret(o);
    if (o.use && !o.direct) { // Uptown Downtown's way: a thing offers everything you could do with it, then what only this one offers
      const plain = { ...o, direct: true, obj: { ...o.obj, f: { ...o.obj.f, acts: null } } }, menu = useMenu(o, me, plain), extra = (o.obj.f?.acts || ACTS[o.t] || []).map(a => ({ t: a.t, f: () => doAct(o, a) }));
      if (menu || extra.length) return ui.look(o.name || NAMES[o.t] || 'The ' + o.t.replace(/_/g, ' '), o.desc || 'What would you like to do?', skillMenu(o, [...(menu || [{ t: useLabel(plain, me), f: () => use(plain) }]), ...extra])); }
    switch (o.use) {
      case 'bed': return useBed(o);
      case 'vanity': return ui.vanity((mk, st) => { me.makeup = mk; me.wet = st.wet; me.polish = clamp(me.polish + 30 + (st.perfume ? 10 : 0), 0, 100); me.mood = clamp(me.mood + 6, 0, 100); state.time += 25; const v = me.def.voice?.inner?.dress; ui.inner(v ? pick(v) : 'The mirror agrees. Finally.'); pcache.clear(); });
      case 'closet': return ui.closet(owner || me, outfit => { if (outfit.id === 'white_dress' || /white silk dress/i.test(outfit.name) && me.id === 'alix') { ui.inner('Not this one. Never this one.'); return; } me.outfit = outfit.id; me.dressedByPlayer = true; if (owner && owner !== me) { me.borrowed = { from: owner.id, outfit }; me.wardrobeOverride = owner.id; } state.time += 10; ui.inner(pick(['Better.', 'There. Now let them look.', 'A change of clothes is a change of plans.'])); pcache.clear(); if (o.secret && !state.found.includes(o.secret.id)) setTimeout(() => lookSecret(o), 400); });
      case 'music': me.mood = clamp(me.mood + 6, 0, 100); return ui.inner(pick(['The needle drops. Something slow, with strings.', 'Soul, a little scratched. Perfect.', 'A song you both know the words to.', 'The bass comes up through the floor.']));
      case 'bath': return ui.fade(() => { state.time += 40; me.wet = true; me.fresh = 100; me.polish = clamp(me.polish + 10, 0, 100); me.mood = clamp(me.mood + 10, 0, 100); me.hangover = Math.max(0, me.hangover - 15); pcache.clear(); }, () => ui.inner('Hot water to the chin. The world can wait.'));
      case 'drink': { const v = venueAt(me); if (v) return shopAt(v, it => it.kind === 'drink'); return drink({ name: 'a glass of something from the bar cart', strength: 14 }); }
      case 'eat': case 'snack': case 'cook': { const v = venueAt(me); if (v) return shopAt(v); me.energy = clamp(me.energy + 15, 0, 100); me.hangover = Math.max(0, me.hangover - 15); state.time += 20; return ui.inner(pick(['Cold pizza, standing up. Glamorous.', 'Toast, honey, a peach. Better.', 'Ice cream from the carton at the open fridge.'])); }
      case 'sit': case 'lie': { const fc = o.obj.f?.facing, up = fc === 'up', side = fc === 'left' || fc === 'right'; me.pose = o.use === 'lie' ? 'lie' : 'sit'; me.x = o.x; me.y = o.obj.y + (o.use === 'lie' ? -6 : up || side ? -8 : 6); me.face = fc || 'down'; me.sitting = true; return; }
      case 'read': me.mood = clamp(me.mood + 4, 0, 100); state.time += 30; G.inventory?.hold('book', 'A book'); return ui.inner(pick(['Fitzgerald. Too close to home.', 'A paperback with someone\'s notes in the margins.', 'You read the same page four times.']));
      case 'write': state.time += 60; me.mood = clamp(me.mood + 4, 0, 100); if (o.secret && !state.found.includes(o.secret.id)) return lookSecret(o); return work(me, 'write') || ui.inner(pick(['A page. Then another. Then you tear them both out.', 'The typewriter bell, the harbour, the coffee going cold.']));
      case 'play': case 'paint': me.mood = clamp(me.mood + 8, 0, 100); state.time += 45; return ui.inner(pick(['For an hour nothing else exists.', 'It isn\'t good. It\'s yours.', 'Somebody stops in the doorway to listen.']));
      case 'train': me.energy = clamp(me.energy - 10, 0, 100); state.time += 60; return work(me, 'train') || ui.inner('Plié, tendu, the ache that means it\'s working.');
      case 'phone': return G.phoneUI ? G.phoneUI.open() : ui.openNotes('write'); // REACH: the house telephone, or your own
      case 'warm': me.mood = clamp(me.mood + 5, 0, 100); return ui.inner('The fire spits. Your hands come back to life.');
      case 'mirror': return ui.inner(me.polish > 70 ? pick(['Yes. That.', 'You look like a decision.']) : me.hangover > 30 ? 'Sunglasses. Indoors. It\'s that kind of day.' : pick(['Fine. Fine is fine.', 'Hair could be better. Everything could be better.']));
      case 'wash': me.polish = clamp(me.polish + 8, 0, 100); G.freshen(me, 15); return ui.inner('Cold water, a little powder, a new face.');
    }
    if (o.secret) return lookSecret(o);
    ui.look(o.name || 'Look', o.desc || '', skillMenu(o, actsFor(o).map(a => ({ t: a.t, f: () => doAct(o, a) }))));
  }
  // everything a kind of thing can do (null: just do it, like a kitchen chair or the telephone)
  function rest(mins, fx, line) { const me = G.me(); ui.fade(() => { state.time += mins; fx(me); }, () => line && ui.inner(line)); }
  const bump0 = (me, k, v) => { me[k] = clamp((me[k] ?? 75) + v, 0, 100); };
  function useMenu(o, me, plain) {
    const t = o.t, u = o.use, h = clock.hour(), night = h >= 20 || h < 6, venue = venueAt(me), go = () => use(plain), opt = (tt, f) => ({ t: tt, f });
    const sofa = ['sofa', 'chaise', 'hammock'].includes(t), Lw = world.lines.use || {}, say = k => pick(Lw[k] || ['…']);
    switch (u) {
      case 'bed': return (L => (night || me.energy < 25 ? [L[2], ...L.filter((x, i) => i !== 2)] : L))([ // CALM SCREEN: at night, sleep is the first thing a bed offers
        opt('Nap for an hour', () => rest(60, m => { bump0(m, 'energy', 35); bump0(m, 'food', -4); }, say('nap'))),
        opt('Nap for two hours', () => rest(120, m => { bump0(m, 'energy', 60); bump0(m, 'food', -8); }, say('nap'))),
        opt('Sleep till morning', () => night || me.energy < 25 ? sleepUntilMorning(me, o.f?.id) : ui.inner(say('tooEarly'))),
        opt('Read in bed', () => rest(45, m => { bump0(m, 'mood', 6); bump0(m, 'energy', 5); }, say('readInBed'))),
        opt('Lie awake and think', () => rest(20, m => bump0(m, 'mood', 2), fitLine(me.def.voice?.inner?.wake, Lw.think || ['The ceiling has a crack shaped like a question.']))),
        ...(currentOutfit(me)?.for?.includes('sleep') ? [] : [opt('Change into night things', () => { dress(me, 'sleep', clock.season()); me.dressedByPlayer = true; pcache.clear(); ui.inner(say('nightThings')); })])]);
      case 'vanity': return [opt('Do your makeup', go),
        opt('Blow-dry your hair', () => rest(15, m => { bump0(m, 'fresh', 10); bump0(m, 'polish', 12); bump0(m, 'mood', 3); m.wet = false; pcache.clear(); }, say('blowdry'))),
        opt('A spritz of perfume', () => { bump0(me, 'fresh', 8); bump0(me, 'polish', 6); bump0(me, 'mood', 4); ui.inner(say('perfume')); })];
      case 'closet': return [opt(useLabel(plain, me), go),
        opt('Dress for the beach', () => { dress(me, 'beach', clock.season()); me.dressedByPlayer = true; pcache.clear(); state.time += 8; ui.inner(say('dressBeach')); }),
        opt('Dress for tonight', () => { dress(me, 'night', clock.season()); me.dressedByPlayer = true; pcache.clear(); state.time += 15; ui.inner(say('dressNight')); }),
        opt('Change into night things', () => { dress(me, 'sleep', clock.season()); me.dressedByPlayer = true; pcache.clear(); ui.inner(say('nightThings')); })];
      case 'music': return t === 'dj_booth' ? null : [opt(useLabel(plain, me), go),
        opt('Dance by yourself', () => { me.pose = 'dance'; setTimeout(() => { if (me.pose === 'dance') me.pose = 'stand'; }, 6000); rest(15, m => { bump0(m, 'mood', 10); bump0(m, 'energy', -5); }, say('danceAlone')); }),
        opt('Something slow', () => rest(20, m => bump0(m, 'mood', 6), say('slowSong')))];
      case 'bath': return t === 'tub' ? [opt('Run a bath', go),
        opt('A quick shower', () => rest(15, m => { m.fresh = Math.max(m.fresh ?? 0, 85); m.wet = true; bump0(m, 'polish', 8); pcache.clear(); }, say('shower'))),
        opt('A long soak with a glass of champagne', () => rest(60, m => { m.fresh = 100; m.wet = true; bump0(m, 'mood', 15); m.drunk = clamp(m.drunk + 10, 0, 100); m.peak = Math.max(m.peak, m.drunk); pcache.clear(); }, say('soak')))] : null;
      case 'wash': return [opt('Wash your face', go), opt('Brush your teeth', () => { bump0(me, 'fresh', 10); state.time += 3; ui.inner(say('teeth')); }), opt('Fix your hair in the mirror', () => { bump0(me, 'polish', 8); state.time += 5; ui.inner(say('fixHair')); })];
      case 'drink': return venue ? null : [
        opt('A glass of rosé', () => drink({ name: 'rosé', strength: 12 })), opt('Mix a martini', () => drink({ name: 'a martini', strength: 20 })), opt('Champagne', () => drink({ name: 'champagne', strength: 14 })),
        opt('A glass of water', () => { me.hangover = Math.max(0, me.hangover - 10); me.drunk = Math.max(0, me.drunk - 4); ui.inner(say('water')); })];
      case 'eat': return venue ? null : [opt('Sit down', () => use({ ...plain, use: 'sit' })), opt('Have a proper meal', () => rest(30, m => { bump0(m, 'food', 45); bump0(m, 'mood', 4); }, say('meal'))), ...(G.bag().some(i => i.kind === 'dish') ? [opt('Eat something you made', () => eatDish())] : [])];
      case 'snack': return venue ? null : [
        opt('Raid the fridge', () => rest(10, m => bump0(m, 'food', 20), say('fridge'))), opt('Make a sandwich', () => rest(15, m => bump0(m, 'food', 35), say('sandwich'))),
        opt('Ice cream from the carton', () => { bump0(me, 'food', 12); bump0(me, 'mood', 6); state.time += 8; ui.inner(say('iceCream')); }), ...(G.cook ? [opt('Cook something…', () => G.cook(o))] : [])];
      case 'cook': return [...(G.cook ? [opt('Cook something…', () => G.cook(o))] : []), opt('Make coffee', () => rest(10, m => { bump0(m, 'energy', 10); m.hangover = Math.max(0, m.hangover - 15); }, say('coffee'))),
        opt('Put the kettle on', () => rest(10, m => { bump0(m, 'mood', 4); bump0(m, 'energy', 5); }, say('tea'))), opt('Fry an egg', () => rest(10, m => bump0(m, 'food', 25), say('egg')))];
      case 'sit': return !sofa && t !== 'armchair' ? null : [opt('Sit down', go), ...(t === 'sofa' ? [opt('Lie down for a nap', () => rest(45, m => bump0(m, 'energy', 25), say('sofaNap')))] : []), opt('Read for a while', () => rest(30, m => bump0(m, 'mood', 5), say('read')))];
      case 'lie': return [opt(useLabel(plain, me), go), opt('Doze for a while', () => rest(45, m => bump0(m, 'energy', 25), say('doze'))), opt('Read for a while', () => rest(30, m => bump0(m, 'mood', 5), say('read')))];
      case 'read': return [opt('Pull out a book', go), opt('Read for an hour', () => rest(60, m => { bump0(m, 'mood', 9); bump0(m, 'energy', -2); }, say('readHour'))),
        opt('Borrow a book', () => { if (G.bag().filter(i => i.id === 'book').length >= 2) return ui.inner(say('enoughBooks')); G.bag().push({ id: 'book', name: 'A borrowed book', kind: 'gift' }); ui.toast('In your bag', 'A borrowed book'); })];
      case 'write': return [opt('Write for a while', go), opt('Write a note to someone', () => ui.openNotes('write'))];
      case 'play': return [opt(t === 'piano' ? 'Play something' : 'Play', go), opt('Pick out a tune', () => { bump0(me, 'mood', 3); state.time += 5; ui.inner(say('tune')); }),
        ...(G.peopleHere().length > 1 ? [opt('Play for everyone here', () => rest(30, m => { bump0(m, 'mood', 10); for (const p of G.peopleHere()) if (p !== m) social.bump(p.id, m.id, 2); }, say('playForAll')))] : [])];
      case 'warm': return [opt('Sit by the fire', go), opt('Warm your hands', () => { bump0(me, 'mood', 3); state.time += 5; ui.inner(say('hands')); })];
      case 'mirror': return [opt('Look in the mirror', go), opt('Admire yourself', () => { bump0(me, 'mood', 5); ui.inner(say('admire')); }), opt('Practise a smile', () => { bump0(me, 'polish', 3); ui.inner(say('smile')); })];
      case 'train': return [opt(useLabel(plain, me), go), opt('Stretch', () => rest(20, m => { bump0(m, 'mood', 4); bump0(m, 'energy', -3); }, say('stretch')))];
      case 'paint': return [opt('Paint', go), opt('Sketch for ten minutes', () => { bump0(me, 'mood', 4); state.time += 10; ui.inner(say('sketch')); })];
    }
    return null;
  }
  function eatDish() { const bag = G.bag(), i = bag.findIndex(x => x.kind === 'dish'); if (i < 0) return; const d = bag.splice(i, 1)[0], me = G.me(); rest(20, m => { bump0(m, 'food', d.food || 50); bump0(m, 'mood', 6); }, `${d.name}. Made by your own hands, and better for it.`); }
  G.eatDish = eatDish;
  // what you can do with a thing: the room's own acts for it, else the defaults for its kind
  const actsFor = o => o.obj.f?.acts || (o.decor ? DECOR[o.t]?.acts : ACTS[o.t]) || [];
  function doAct(o, a) { (state.acts ||= {})[a.id || a.t || 'act'] = ((state.acts ||= {})[a.id || a.t || 'act'] || 0) + 1;
    const me = G.me(), h = clock.hour(), lines = v => [].concat(v || []), say = (v, who) => { const v2 = { name: me.short || me.name, who: who?.short || '' }; ui.inner(G.voice ? G.voice.pick(lines(v), v2) : fill(pick(lines(v)), v2)); }; // MINDS: fitting
    if (a.day && (h < 6 || h >= 19.5)) return say(a.night || 'Not now. It\'s dark.');
    const who = a.with ? G.peopleHere().filter(p => p !== me && p.pose !== 'sleep').sort((p, q) => dist(p.x, p.y, me.x, me.y) - dist(q.x, q.y, me.x, me.y))[0] : null;
    if (a.with && !who) return say(a.alone || 'It needs two.');
    const key = `act:${me.scene}:${o.obj.f?.id || `${o.t}@${o.obj.f?.x},${o.obj.f?.y}`}:${a.t}`;
    if (a.once && state.flags[key]) return say(a.after || a.say);
    if (a.money && !state.cheats.money && me.money + a.money < 0) return ui.toast('Not enough money', `You have ${G.money(me)}.`);
    state.flags[key] = 1;
    const apply = () => {
      if (a.time) state.time += a.time; if (a.mood) me.mood = clamp(me.mood + a.mood, 0, 100); if (a.energy) me.energy = clamp(me.energy + a.energy, 0, 100);
      if (a.polish) me.polish = clamp(me.polish + a.polish, 0, 100); if (a.hangover) me.hangover = Math.max(0, me.hangover - a.hangover);
      if (a.money && !state.cheats.money) me.money += a.money; if (a.wet) { me.wet = true; G.freshen(me, 30); pcache.clear(); } if (a.food) G.feed(me, a.food); if (a.fresh) G.freshen(me, a.fresh);
      if (who) { social.bump(who.id, me.id, a.f ?? 3); face(me, who); face(who, me); }
    };
    if (a.drink) { apply(); drink({ name: a.t, strength: a.drink }); return setTimeout(() => say(a.say, who), 60); }
    if (a.fade || (a.time || 0) >= 60) return ui.fade(apply, () => say(a.say, who));
    apply(); say(a.say, who);
  }
  function lookSecret(o) { if (!state.found.includes(o.secret.id)) state.found.push(o.secret.id); o.obj.found = true; ui.look(o.name || 'Something', o.secret.look); }
  function useBed(o) {
    const me = G.me(), h = clock.hour(), night = h >= 20 || h < 6 || me.energy < 35;
    if (!night) { return ui.fade(() => { state.time += 60; me.energy = clamp(me.energy + 20, 0, 100); }, () => ui.inner('An hour on top of the covers, the curtains breathing.')); }
    sleepUntilMorning(me, o.f?.id);
  }
  function sleepUntilMorning(me, bed, then) {
    for (const p of Object.values(people)) if (p.follow === me.id) { p.follow = null; p.goalKey = null; } // everyone goes home to bed
    ui.fade(() => {
      const wake = clock.at(clock.day() + (clock.hour() >= 6 ? 1 : 0), 8.5 + Math.min(3, me.peak / 30));
      state.time = Math.max(state.time + 60, wake); me.energy = 100; me.hangover = me.peak > 45 ? Math.min(100, me.peak) : 0; me.drunk = 0; me.peak = 0; me.wet = false; me.polish = 25; me.mood = clamp(me.mood + 5, 0, 100);
      dress(me, 'day', clock.season()); me.dressedByPlayer = false; state.blackoutAsked = 0;
      for (const p of Object.values(people)) { if (p !== me) { p.drunk = 0; p.peak = 0; p.goalKey = null; } } settle();
      pcache.clear(); then && then();
    }, () => ui.inner(me.hangover > 40 ? fitLine(world.lines.hangoverWake, world.lines.wake) : fitLine(me.def.voice?.inner?.wake, world.lines.wake)), 900);
  }
  G.nightTogether = npc => {
    const me = G.me(), home = scenes[npc.def.home?.scene] ? npc : me, sc = scenes[home.def.home.scene], bed = sc.spots[home.def.home.bed];
    ui.fade(() => {
      state.time = clock.at(clock.day() + (clock.hour() >= 6 ? 1 : 0), 9); for (const p of Object.values(people)) p.goalKey = null; settle();
      place(me, sc.id, bed ? bed[0] : 2, bed ? bed[1] : 4); place(npc, sc.id, bed ? bed[0] + 1 : 3, bed ? bed[1] : 4); npc.pose = 'stand';
      me.energy = 90; me.hangover = me.peak > 45 ? me.peak * .7 : 0; me.drunk = 0; me.peak = 0;
      social.rumour(`${me.short} spent the night at ${home === npc ? npc.short + '\'s' : 'home with ' + npc.short}`, [me.id, npc.id], [npc.id]);
      npc.goalKey = 'morning'; npc.goal = { scene: sc.id, x: (bed ? bed[0] : 2) + 1, y: (bed ? bed[1] : 4) + 1, pose: 'stand', act: 'sit', place: 'home' }; pcache.clear();
      arrived();
    }, () => ui.inner(pick([`${npc.short}'s sheets. An earring on the nightstand that isn't yours. Or is it?`, 'Morning comes in sideways through the curtains. Someone is making coffee.', 'You lie still and listen to someone else breathing.'])), 1200);
  };

  // ---- drinking, the edge of the night, the morning after ----
  function drink(it) {
    const me = G.me(); me.drunk = clamp(me.drunk + (it.strength || 14), 0, 100); me.peak = Math.max(me.peak, me.drunk); me.mood = clamp(me.mood + 5, 0, 100); state.time += 12; G.inventory?.hold('drink', it.name ? it.name.replace(/^./, c => c.toUpperCase()) : 'A drink', null, 25); /* in your hand a while, then finished */
    ui.inner(me.drunk > 70 ? pick(me.def.voice?.drunk || ['Everything is wonderful and slightly sideways.']) : me.drunk > 40 ? pick(['The room gets warmer and kinder.', 'Somebody is very funny. It might be you.']) : pick(['Cold, crisp, gone.', 'The first sip of the night.']));
    if (me.drunk >= 88 && state.settings.blackouts === 'ask' && !state.blackoutAsked) {
      state.blackoutAsked = 1;
      setTimeout(() => ui.choose(me.short, pick(world.lines.blackout), [{ t: 'Let the night take you', f: blackout }, { t: 'Hold it together and keep going', f: () => ui.inner('You find the floor with both feet. Still here. Still going.') }]), 600);
    }
  }
  function blackout() {
    const me = G.me();
    // wake somewhere that makes sense for a lost night: a spare bed, a friend's sofa, the dunes
    const friends = Object.values(people).filter(p => p.core && p !== me && social.rel(p.id, me.id).f >= 20);
    const options = [];
    for (const f of friends.slice(0, 6)) { let sc = scenes[f.def.home?.scene]; if (sc && !sc.objects.some(o => o.f?.spare) && scenes[sc.home?.spareIn]) sc = scenes[sc.home.spareIn]; const spare = sc?.objects.find(o => o.f?.spare); if (spare) options.push({ scene: sc.id, x: spare.f.x, y: spare.f.y + (spare.f.d || 1), note: `${f.short}'s` }); }
    options.push({ scene: world.map.id, x: (world.map.spots?.blackout || [122, 86])[0] + Math.floor(Math.random() * 4), y: (world.map.spots?.blackout || [122, 86])[1], note: 'the dunes' }, /* MAP: the map's own spot */ { scene: 'dots_diner', x: 15, y: 4, note: 'Dot\'s' });
    const w = pick(options);
    sleepUntilMorning(me, null, () => { place(me, w.scene, w.x, w.y); me.money = Math.max(0, me.money - Math.floor(Math.random() * 300)); me.hangover = 85; social.rumour(`${me.short} was carried out of ${G.places[life.partyPlace()]?.name || 'the party'}`, [me.id], G.peopleHere().map(p => p.id)); arrived(); });
    setTimeout(() => ui.inner(pick(world.lines.blackoutWake)), 2600);
  }
  // ---- money: shops, bars, shifts ----
  function shopAt(pl, filter) {
    const items = (pl.offers || []).map(id => ({ id, ...(world.shop[id] || { name: id, price: 10, kind: 'treat' }) })).filter(it => !filter || filter(it));
    ui.shop(pl, items.length ? items : [{ id: 'water', name: 'A glass of water', price: 0, kind: 'food' }]);
  }
  G.buy = it => {
    const me = G.me(); if (!state.cheats.money && me.money < it.price) { ui.toast('Not enough money', `${it.name} is ${G.price(it.price)}. You have ${G.money(me)}.`); return false; }
    if (!state.cheats.money) me.money -= it.price;
    if (it.kind === 'drink') drink(it);
    else if (it.kind === 'food') { G.feed(me, it.food ?? Math.round((it.energy || 10) * 1.8)); me.energy = clamp(me.energy + (it.energy || 10) * .5, 0, 100); me.hangover = Math.max(0, me.hangover - (it.hangover || 12)); me.mood = clamp(me.mood + (it.mood || 3), 0, 100); state.time += 25; ui.inner(pick(['Delicious, and someone else is paying. Possibly you.', 'You eat like nobody is watching. Somebody is.'])); }
    else if (it.kind === 'treat') { G.feed(me, it.food ?? 8); me.mood = clamp(me.mood + (it.mood || 8), 0, 100); state.time += 15; ui.inner(it.id === 'ice_cream' ? 'It melts down your wrist before you\'ve finished paying.' : 'A small, perfect pleasure.'); }
    else { G.bag().push({ id: it.id, name: it.name, desc: it.desc, kind: it.kind, romantic: it.romantic }); ui.toast('In your bag', it.name); }
    return true;
  };
  function work(me, act) {
    const r = routineNow(me, clock); if (!/work|lifeguard|shoot|cook|write/.test(r.act) && act !== 'write') return false;
    const pay = WAGES[r.act] || WAGES.work; ui.fade(() => { state.time += 180; me.money += pay; me.energy = clamp(me.energy - 15, 0, 100); }, () => ui.toast('A shift done', `${G.price(pay)} earned.`)); return true;
  }
  const face = (a, b) => { const dx = b.x - a.x, dy = b.y - a.y; a.face = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up'; };

  // ---- input ----
  input.on('key', (k) => {
    if (k === 'back') { if (!ui.back()) ui.openHelp(); return; }
    if (ui.blocking() && k !== 'back') return;
    if (k === 'pause') { ui.togglePause(); return; } if (k === 'fullscreen') { ui.fullscreen(); return; } if (G.paused) return; if (k === 'act') G.act(); if (k === 'map') ui.openMap(); if (k === 'cast') ui.openCast(); if (k === 'diary') ui.openNotes(); if (k === 'phone') (G.phoneUI ? G.phoneUI.open() : ui.openNotes('write')); if (k === 'help') ui.openHelp(); if (k === 'unstick') G.unstick(); if (k === 'home') G.goHomeAsk(); if (k === 'cheats') ui.openCheats();
    if (k === 'wait') { if (G.calmScreen) G.calmScreen.skips(); /* CALM SCREEN: let time pass: an hour, until tonight, the party, morning */ else ui.fade(() => { G.skip(60); }, () => ui.toast('An hour passes', clock.clockStr())); }
  });
  input.on('move', () => { const me = G.me(); if (me?.sitting || (me && ['sleep', 'lie', 'sit'].includes(me.pose))) { me.sitting = false; me.pose = 'stand'; G.unstick(me, true); } tapTarget = null; if (me) me.path = null; });
  input.on('tap', (p, e) => {
    if (ui.blocking() || !G.me() || G.feel?.driving?.()) return; const me = G.me(); // DRIVE: a tap while driving is the car's (sim/drive.js)
    if (me.sitting || ['sleep', 'lie', 'sit'].includes(me.pose)) { me.sitting = false; me.pose = 'stand'; G.unstick(me, true); }
    let hit = thingAt(p, e?.pointerType === 'touch'); // CALM SCREEN: a finger is given a little more room (HOVER: what's under it, the nearest in front)
    if (hit && seatLike(hit)) hit = { ...hit, direct: true }; // CALM SCREEN: a tap on a seat sits you in it (the long press, or E, offers the rest)
    if (hit) return goUse(hit);
    const sc = scenes[me.scene], path = findPath(sc, tileOf(me.x), tileOf(me.y - 4), tileOf(p.x), tileOf(p.y), { toSolid: false });
    tapTarget = null; me.path = path ? path.slice(1) : null;
  });
  // ==== CALM SCREEN: do it from where you are (engine/ui/calm-screen.js). What's under a finger or the mouse (G.thingAt),
  // everything a thing offers (G.actionsFor, for the long press and right-click), and walking over to do it (G.goUse: a
  // person who moves is followed, and talked to once you're beside them; a thing is used, or `then` is done, on arrival) ====
  function thingAt(p, touch) { if (!p || !G.me()) return null; const me = G.me();
    // HOVER: a thing is hit on its own painted shape, someone on their figure (render/hover.js), a finger given a few units round them.
    // What's right under the pointer comes first, then what's just beside it, then what a finger is near; of those, the one in front.
    const on = (o, pad) => o.isPerson ? onPerson(o.p, p, pad) : onThing(o, p, pad), tier = o => on(o, 0) ? 0 : on(o, 1.5) ? 1 : 2;
    const L = interactables().filter(o => !(o.isPerson && o.p === me) && on(o, touch ? 5 : 1.5)).map(o => [o, tier(o), depthOf(o)]);
    return L.sort((a, b) => a[1] - b[1] || b[2] - a[2])[0]?.[0] || null; }
  const seatLike = o => !o.isPerson && !o.door && !o.secret && (o.use === 'sit' || o.use === 'lie');
  function goUse(o, then) { const me = G.me(); if (!me || !o) return; if (me.sitting || ['sleep', 'lie', 'sit'].includes(me.pose)) { me.sitting = false; me.pose = 'stand'; G.unstick(me, true); }
    const sc = scenes[me.scene], q = o.isPerson ? o.p : null; let tx = tileOf(q ? q.x : o.x), ty = tileOf(q ? q.y : o.y + (o.door ? 0 : 4)); if (o.door) { tx = o.door.x; ty = o.door.y; }
    const path = findPath(sc, tileOf(me.x), tileOf(me.y - 4), tx, ty, { toSolid: true }), d = q ? dist(q.x, q.y, me.x, me.y) : 0;
    tapTarget = then ? { ...o, then } : o; me.path = path ? path.slice(1) : null;
    if (q ? d < 30 || (!path && d < 64) : !path || path.length <= 2) { me.path = null; reach(); } // (a thing out of reach is looked at from where you are, as before)
    else if (!path) tapTarget = null; }
  function reach() { const t = tapTarget; tapTarget = null; if (!t) return; G.me().path = null; if (t.then) t.then(); else use(t); }
  G.thingAt = thingAt; G.goUse = goUse; G.thingsHere = () => interactables(); G.sleepTillMorning = then => sleepUntilMorning(G.me(), null, then); G.goingTo = () => tapTarget;
  G.actionsFor = o => { const me = G.me(); if (!o || !me || o.isPerson) return null;
    const title = o.door ? (o.door.name || 'A door') : o.name ? cap(o.name.replace(/^An? /, '')) : NAMES[o.t] ? cap(NAMES[o.t].replace(/^An? /, '')) : cap(String(o.t || 'something').replace(/_/g, ' '));
    if (o.door || !o.use || (o.secret && !['closet', 'vanity', 'music', 'bed', 'write'].includes(o.use))) return { title, sub: '', items: [{ t: useLabel0(o, me), f: () => use(o) }, ...(o.use || o.door || o.secret ? [] : actsFor(o).map(a => ({ t: a.t, f: () => doAct(o, a) })))] };
    const plain = { ...o, direct: true, obj: { ...o.obj, f: { ...o.obj.f, acts: null } } }, menu = useMenu(o, me, plain), extra = (o.obj.f?.acts || ACTS[o.t] || []).map(a => ({ t: a.t, f: () => doAct(o, a) }));
    return { title, sub: o.desc || '', items: skillMenu(o, [...(menu || [{ t: useLabel0(plain, me), f: () => use(plain) }]), ...extra]) }; };
  // ==== /CALM SCREEN ====
  input.on('hover', () => ui.tip()); // no hover cards: a thing tells you about itself when you click it

  // ---- the player's body ----
  function blocked(sc, x, y) { for (const [dx, dy] of [[-4, -1], [4, -1], [-4, -5], [4, -5]]) { const tx = tileOf(x + dx), ty = tileOf(y + dy); if (tx < 0 || ty < 0 || tx >= sc.w || ty >= sc.h || (sc.solid[ty][tx] && !G.noclip)) return true; } return false; } // CHEATS: G.noclip walks through walls
  function moveMe(dt) { if (hooks.claim('move', dt)) return; moveOn(dt); hooks.emit('moved', dt); } // HOOKS: a car or a boat moves you instead (FEEL)
  function moveOn(dt) {
    const me = G.me(); if (!me || ui.blocking() || me.sitting) { if (me) me.moving = false; return; }
    const sc = scenes[me.scene]; let [dx, dy] = input.dir();
    if (!dx && !dy && tapTarget?.isPerson) { const q = tapTarget.p, d = dist(q.x, q.y, me.x, me.y); // CALM SCREEN: walking over to someone who moves: follow them, talk once you're beside them
      if (q.scene !== me.scene) { tapTarget = null; me.path = null; } else if (d < 26 || (d < 40 && !me.path?.length)) { reach(); return; }
      else if (performance.now() - (tapTarget._rp || 0) > 450) { tapTarget._rp = performance.now(); const end = me.path?.at(-1); if (!end || dist(centre(end[0]), centre(end[1]) + 4, q.x, q.y) > 14) { const path = findPath(sc, tileOf(me.x), tileOf(me.y - 4), tileOf(q.x), tileOf(q.y), { toSolid: true }); if (path) me.path = path.slice(1); else if (!me.path?.length) tapTarget = null; } } }
    if (!dx && !dy && me.path && me.path.length) { const [nx, ny] = me.path[0], gx = centre(nx), gy = centre(ny) + 4; const ddx = gx - me.x, ddy = gy - me.y, d = Math.hypot(ddx, ddy); if (d < 2) { me.path.shift(); if (!me.path.length && tapTarget && !(tapTarget.isPerson && dist(tapTarget.p.x, tapTarget.p.y, me.x, me.y) > 40)) reach(); return; } dx = ddx / d; dy = ddy / d; }
    if (!dx && !dy) { me.moving = false; me.step = 0; return; }
    if (dx && dy && !me.path) { const m = Math.hypot(dx, dy); dx /= m; dy /= m; }
    const tipsy = me.drunk > 45 ? Math.sin(performance.now() / 300) * (me.drunk - 45) / 120 : 0;
    const running = !!input.keys.run !== !!state.settings.alwaysRun; me.running = running; const sp = (running ? 112 : 62) * dt * (me.hangover > 50 ? .85 : 1) * (isWater(sc, me.x, me.y) ? .55 : 1);
    const nx = me.x + (dx + tipsy * dy) * sp, ny = me.y + (dy - tipsy * dx) * sp;
    const ox = me.x, oy = me.y; if (!blocked(sc, nx, me.y)) me.x = nx; if (!blocked(sc, me.x, ny)) me.y = ny;
    if (me.path?.length && me.x === ox && me.y === oy) { if ((me._stuck = (me._stuck || 0) + dt) > .4) { me._stuck = 0; me.x = centre(me.path[0][0]); me.y = centre(me.path[0][1]) + 4; } } else me._stuck = 0; // MINDS: led along a path (to your table) and caught on a corner: onto the path
    me.moving = true; me.step += dt * (running ? 12 : 7);
    if (Math.abs(dx) > Math.abs(dy)) me.face = dx > 0 ? 'right' : 'left'; else me.face = dy > 0 ? 'down' : 'up';
    me.pose = isWater(sc, me.x, me.y) ? 'swim' : 'stand'; if (me.pose === 'swim') me.wet = true;
    // doors and stairs
    const tx = tileOf(me.x), ty = tileOf(me.y - 4);
    if (performance.now() - entered > 600) for (const e of G.edges[me.scene] || []) if (e.tile[0] === tx && e.tile[1] === ty) {
      if (sc.outdoor && !(input.keys.up || (me.path && !me.path.length) || tapTarget?.door || (journey?.pl.door && journey.pl.door[0] === tx && journey.pl.door[1] === ty))) continue;
      ui.fade(() => enterVia(e), null, 300); entered = performance.now() + 1e6; break;
    }
  }
  const isWater = (sc, x, y) => { const t = sc.ground[tileOf(y - 4)]?.[tileOf(x)]; return !!GROUND[t]?.swim; };

  // ---- the clock and everyone's day ----
  let decideI = 0, lastMinute = Math.floor(state.time), saveT = 0, inviteT = 0, bubble = [];
  function tick(dt) {
    if (!ui.blocking()) state.time += dt * 1440 / (state.settings.dayMinutes * 60);
    const minutes = Math.floor(state.time) - lastMinute; lastMinute = Math.floor(state.time);
    const all = Object.values(people), me = G.me();
    // decide a few people each frame (everyone within a couple of game minutes)
    for (let i = 0; i < 6; i++) { const p = all[decideI++ % all.length]; life.decide(p); }
    for (const p of all) life.update(p, dt);
    G.wants.tick(minutes); G.lives.tick(minutes); // PEOPLE: needs run down and fill up; lives move on
    if (minutes > 0 && minutes < 30) for (const p of all) { // a jump (sleep, a blackout, skipping ahead) sets these itself
      const hrs = minutes / 60, atParty = p.scene && G.places[life.partyPlace()]?.scene === p.scene && clock.hour() >= 21;
      if (!p.playing) { const target = atParty ? 25 + (strHash(p.id) % 50) : 0; p.drunk += (target - p.drunk) * Math.min(1, hrs * .8); p.peak = Math.max(p.peak, p.drunk); }
      else { p.drunk = Math.max(0, p.drunk - 7 * hrs); p.hangover = Math.max(0, p.hangover - 9 * hrs); p.polish = Math.max(15, Math.min(p.polish - 3 * hrs, 35 + (p.fresh ?? 75)));
        if (!state.cheats.needs) { p.energy = clamp(p.energy - 4.5 * hrs, 0, 100); p.food = clamp((p.food ?? 75) - 6.6 * hrs, 0, 100); p.fresh = clamp((p.fresh ?? 75) - 5 * hrs * (p.wet ? .4 : 1), 0, 100); }
        p.mood += (60 - p.mood) * .02 * hrs - ((p.food ?? 75) < 15 ? 3 * hrs : 0) - (p.energy < 10 ? 2 * hrs : 0); p.mood = clamp(p.mood, 0, 100); }
    }
    if (minutes >= 30 && minutes < 4000 && me && !state.cheats.needs) { const k = minutes > 300 ? .35 : .6, hrs = minutes / 60; me.food = clamp((me.food ?? 75) - 6.6 * hrs * k, 0, 100); me.fresh = clamp((me.fresh ?? 75) - 5 * hrs * k, 0, 100); }
    // a gentle word when something runs low (never more than once every few hours for each)
    if (minutes > 0 && me && !ui.blocking()) { const L = world.lines.needs || {}, nudge = (k, v) => { me.nudged ||= {}; if (v < 20 && (me.nudged[k] || -1e9) < state.time - 240 && L[k] && G.calm.ok('needs', 2000)) { me.nudged[k] = state.time; ui.needNote(fill(L[k][0], { name: me.short }) + (L[k][1] ? '. ' + L[k][1] : '')); } };
      nudge('food', me.food ?? 75); nudge('sleep', me.energy); nudge('fresh', me.fresh ?? 75); nudge('joy', me.mood); }
    // rumours spread among people in the same place; plans come due; notes arrive
    if (minutes > 0 && me) { const here = G.peopleHere().map(p => p.id); social.spreadAmong(here); social.tickPlans(); notes.tick(minutes < 30 ? minutes : 0); }
    // little lines between people in the same room
    if (chance(dt * .35) && me && !ui.blocking() && !ui.innerBusy?.()) { const here = G.peopleHere().filter(p => p !== me && !p.moving && dist(p.x, p.y, me.x, me.y) < 240 && !bubble.some(b => b.p === p || b.pair?.includes(p)));
      for (let k = 0; k < 6 && here.length; k++) { const a = pick(here), b = here.find(q => q !== a && dist(q.x, q.y, a.x, a.y) < 60);
        if (b) { const ex = social.exchange(a, b, false); if (ex.length) { const [w, t] = ex[0]; addBubble({ p: w ? b : a, text: t, t: performance.now(), next: ex.slice(1), pair: [a, b], small: true }); a.face = b.x > a.x ? 'right' : 'left'; b.face = a.x > b.x ? 'right' : 'left'; break; } }
        else if (a.def.voice?.chat?.length && chance(.3)) { addBubble({ p: a, text: social.line(a, 'chat', { name: me.short, me: a.short }) || pick(a.def.voice.chat), t: performance.now(), small: true, chat: 1 }); break; } /* CHILL: a word to nobody in particular (sim/chill.js may show it as an icon) */ }
      while (bubble.length > 3 && bubble.some(b => b.small)) bubble.splice(bubble.findIndex(b => b.small), 1); } // CALM SCREEN: small talk makes way; what a scene or someone greeting you says is never pushed out
    for (let i = bubble.length - 1; i >= 0; i--) { const b = bubble[i], dur = bubbleDur(b); if ((performance.now() - b.t) / 1000 > dur) { bubble.splice(i, 1); if (b.next?.length && (!b.pair || b.pair.every(q => q.scene && q.scene === G.here()) && Math.hypot(b.pair[0].x - b.pair[1].x, b.pair[0].y - b.pair[1].y) < 90)) { /* SENSE: the answer only if they're both still here, together */ const [w, t] = b.next[0]; addBubble({ p: w ? b.pair[1] : b.pair[0], text: t, t: performance.now(), next: b.next.slice(1), pair: b.pair, small: b.small }); } } }
    wx.tick(minutes); // WILD: the weather (engine/render/weather.js)
    if ((saveT += dt) > 20) { saveT = 0; save(); }
  }

  // ---- drawing ----
  G.on('overlay', (ctx, time, sc) => {
    const me = G.me(); whoNames(ctx, sc);
    // the name of a house when you're near its door
    if (sc.outdoor) { const best = new Map(); // SENSE: one label per name, over its nearest door (a shop with two doors isn't named twice, overlapping)
      for (const d of sc.doors) { const dd = dist(centre(d.x), centre(d.y), me.x, me.y); if (dd > 70) continue; const hh = G.isHouse(G.outdoor.objects.find(o => o.kind === 'building' && o.b.id === d.building)?.b) ? G.household(d.to) : null, t = hh ? hh.title : d.name;
        if (t && !(best.get(t)?.dd <= dd)) best.set(t, { d, dd }); }
      for (const [t, { d }] of best) textPill(ctx, t, centre(d.x), d.y * TS - 52, .95); }
    // speech bubbles (CALM SCREEN: what matters first, so it gets the best place; a bubble waiting its turn isn't drawn yet)
    placed.length = 0; if (!ui.blocking()) { const now = performance.now(), on = bubble.filter(b => { const age = (now - b.t) / 1000; return age >= 0 && age <= bubbleDur(b) && b.p.scene === me.scene; }).sort((a, b) => (a.small ? 1 : 0) - (b.small ? 1 : 0) || a.t - b.t);
      for (const b of on) { const age = (now - b.t) / 1000, dur = bubbleDur(b), q = b.p, known = !q.extra && (q.def.core || social.rel(me.id, q.id).met || social.rel(q.id, me.id).met);
        speech(ctx, b.text, q.x, q.y - (q.pose === 'sit' ? 37 : q.pose === 'lie' || q.pose === 'swim' || q.pose === 'sleep' ? 14 : 44), Math.min(1, (dur - age) * 2, age * 5), known ? q.short : null, q.def.color); } }
    // what you can use
    if (target && !ui.blocking()) { const y = target.isPerson ? target.y - 46 : (target.rect ? target.rect[1] - 8 : target.y - 20) + Math.sin(time / 260) * 1.2; ctx.fillStyle = 'rgba(255,250,240,.95)'; ctx.beginPath(); ctx.moveTo(target.x - 3, y - 4); ctx.lineTo(target.x + 3, y - 4); ctx.lineTo(target.x, y); ctx.fill(); }
  }, { name: 'game' }); // names, door pills, speech bubbles, the marker over what you can use
  G.on('overlay', (ctx, time, sc) => build.overlay(ctx, time, sc), { name: 'build' }); // build mode: the selection and the ghost

  const placed = [];
  // ==== CALM SCREEN: bubbles that never overlap. A long line wraps wider rather than taller; a bubble that would sit on another
  // moves beside it, then above it (on screen, under the top bar); a known speaker's name is on their bubble ====
  const bubbleDur = b => b.dur ?? Math.min(5.5, 2 + b.text.length * .045);
  const addBubble = b => { if (b?.p?.pose === 'sleep' && !b.p.playing) return; /* SENSE: nobody talks in their sleep */ b = hooks.filter('bubble', b, bubble); if (b) bubble.push(b); }; // HOOKS: CALM SCREEN queues them in a crowd and shortens the longest
  function speech(ctx, t, x, y, a = 1, who, col) {
    ctx.save(); ctx.globalAlpha = a; const F = `italic 6px ${world.fonts.body}`; ctx.font = F;
    const wrap = W => { const L = []; let ln = ''; for (const w of t.split(' ')) { const tt = ln ? ln + ' ' + w : w; if (ctx.measureText(tt).width > W && ln) { L.push(ln); ln = w; } else ln = tt; } if (ln) L.push(ln); return L; };
    let L = wrap(92); if (L.length > 3) L = wrap(122);
    let nw = 0; if (who) { ctx.font = `600 4.2px ${world.fonts.display}`; nw = ctx.measureText(who).width + 2; ctx.font = F; }
    const w = Math.max(nw, ...L.map(l => ctx.measureText(l).width)) + 9, hd = who ? 4.8 : 0, h = L.length * 7 + 4 + hd;
    const overlap = (bx, top) => placed.find(r => bx - w / 2 < r.x1 && bx + w / 2 > r.x0 && top < r.y1 && top + h + 3 > r.y0);
    const z = view.zoom || 1, vx0 = view.cam.x + w / 2 + 3, vx1 = view.cam.x + view.VW / z - w / 2 - 3, inX = v => (vx1 > vx0 ? clamp(v, vx0, vx1) : v); // on screen, never cut off at the edge
    const top0 = view.cam.y + (G.hudTop ?? 14) + 2; // (under the HUD's top bar, which CALM SCREEN measures)
    let bx = inX(x), top = Math.max(top0, y - h + 2); if (top0 > y - h + 2 && top + h + 3 > y + 2) top = y + 50; /* STAGE: the speaker is up under the bar, so a bubble kept below it would sit on their face: under their feet */ const hit0 = overlap(bx, top);
    if (hit0) { const c = [[inX(hit0.x1 + w / 2 + 2), top], [inX(hit0.x0 - w / 2 - 2), top], [inX(x - w * .56), top - 4], [inX(x + w * .56), top - 4]].find(([cx, ct]) => Math.abs(cx - x) < w / 2 + 34 && !overlap(cx, ct)); if (c) [bx, top] = c; // beside it
      else for (let k = 0; k < 6; k++) { const hit = overlap(bx, top); if (!hit || hit.y0 - h - 3 < top0) break; top = hit.y0 - h - 3; } } // or above it, never under the bar
    if (overlap(bx, top)) { let t2 = y + 50; for (let k = 0; k < 6; k++) { const hit = overlap(bx, t2); if (!hit) break; t2 = hit.y1 + 1; } if (!overlap(bx, t2)) top = t2; } // no room above: under their feet
    placed.push({ x0: bx - w / 2, x1: bx + w / 2, y0: top, y1: top + h + 3 });
    const tx = clamp(x, bx - w / 2 + 5, bx + w / 2 - 5), far = y - (top + h) > 6, under = top > y; // the tail points at whoever is speaking
    ctx.fillStyle = 'rgba(251,245,236,.94)'; ctx.beginPath(); ctx.roundRect(bx - w / 2, top, w, h, 4.5); ctx.fill(); ctx.beginPath();
    if (under) { ctx.moveTo(tx - 2.5, top); ctx.lineTo(tx + 2.5, top); ctx.lineTo(tx, top - 3); } else { ctx.moveTo(tx - 2.5, top + h); ctx.lineTo(tx + 2.5, top + h); ctx.lineTo(far ? x : tx, far ? Math.min(y, top + h + 9) : top + h + 3); } ctx.fill();
    if (who) { ctx.font = `600 4.2px ${world.fonts.display}`; ctx.fillStyle = col || '#8a7270'; ctx.textAlign = 'left'; ctx.fillText(who, bx - w / 2 + 4.5, top + 5); ctx.font = F; }
    ctx.fillStyle = '#3b2a2e'; ctx.textAlign = 'center'; L.forEach((l, i) => ctx.fillText(l, bx, top + 6.4 + hd + i * 7)); ctx.restore();
  }
  // ==== /CALM SCREEN ====
  // ==== WHO'S WHO: the cast wear a gold ring with a little diamond, people you can talk to a faint cream one,
  // passers-by nothing; names float over whoever's near (the cast gold-edged, the rest plain, strangers by what
  // they are: "a lifeguard"). Settings → People: names off / near / always, rings on or off.
  function whoRing(ctx, p, time) { const s = state.settings; if (s.rings === false || p.extra || p.playing || p.pose === 'sleep' || p.pose === 'swim' || p.pose === 'sit') return;
    const core = !!p.def.core, lie = p.pose === 'lie', y = p.y + (lie ? 4 : .5), rx = lie ? 9 : 7.2, ry = lie ? 4 : 2.6; ctx.save();
    if (core) { const pulse = .75 + .25 * Math.sin(time / 700 + p.x * .05); ctx.strokeStyle = `rgba(214,170,80,${.85 * pulse})`; ctx.lineWidth = .9; ctx.beginPath(); ctx.ellipse(p.x, y, rx, ry, 0, 0, 7); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,236,180,.35)'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.ellipse(p.x, y, rx, ry, 0, 0, 7); ctx.stroke();
      ctx.fillStyle = '#e8c26a'; ctx.beginPath(); ctx.moveTo(p.x, y + ry - 1.4); ctx.lineTo(p.x + 1.4, y + ry); ctx.lineTo(p.x, y + ry + 1.4); ctx.lineTo(p.x - 1.4, y + ry); ctx.closePath(); ctx.fill(); }
    else { ctx.strokeStyle = 'rgba(60,40,44,.28)'; ctx.lineWidth = 1.1; ctx.beginPath(); ctx.ellipse(p.x, y, rx * .9, ry * .9, 0, 0, 7); ctx.stroke(); ctx.strokeStyle = 'rgba(251,245,236,.7)'; ctx.lineWidth = .5; ctx.stroke(); }
    ctx.restore(); }
  // walking into a place, or into another room of it, everyone you know there is named for a few seconds (who's in?);
  // after that the cast and people you've met stay named across most of a room, fainter further off, and strangers only close by
  let whoRoom = null, whoAt = 0;
  function whoNames(ctx, sc) { const s = state.settings, mode = s.names || 'near', me = G.me(); if (mode === 'off' || !me || ui.blocking()) return;
    const room = sc.outdoor ? null : sc.roomOf?.(tileOf(me.x), tileOf(me.y - 4)), now = performance.now(), rk = me.scene + '/' + (room?.name || '');
    if (rk !== whoRoom) { whoRoom = rk; whoAt = now; } const fresh = Math.max(entered, whoAt) > now - 5000;
    const inRoom = p => !room || sc.roomOf?.(tileOf(p.x), tileOf(p.y - 4)) === room;
    const shown = G.peopleHere().filter(p => p !== me && !p.extra && p.pose !== 'sleep' && !(p.emote && p.emote.until > now) /* CHILL: an icon over their head shows instead of the name, for its moment */).map(p => ({ p, d: dist(p.x, p.y, me.x, me.y), met: social.rel(me.id, p.id).met || social.rel(p.id, me.id).met, date: !!social.activePlan(p, me) }))
      .filter(o => o.date || (o.p.def.core || o.met ? (mode === 'always' || (fresh && inRoom(o.p)) || o.d < 200) : o.d < (mode === 'always' ? 90 : 40) || target === o.p)) // strangers only when you're right by them; whoever you're meeting, always
      .sort((a, b) => (b.date ? 1 : 0) - (a.date ? 1 : 0) || (b.p.def.core ? 1 : 0) - (a.p.def.core ? 1 : 0) || a.d - b.d).slice(0, mode === 'always' || fresh ? 12 : 7);
    const taken = []; // labels already placed this frame: a label that would overlap one steps up above it
    for (const { p, d, met, date } of shown) {
      const core = !!p.def.core, name = (date ? '♥ ' : '') + (core || met ? p.short : (p.def.looks || world.roleNames?.[p.def.role] || 'someone')); /* SENSE: `looks`: what a stranger plainly is (a film star everyone knows) */
      if (bubble.some(b => b.p === p && now >= b.t)) continue; // CALM SCREEN: someone speaking: their bubble carries their name (a stranger's, just the words)
      // CALM SCREEN: smaller than before, and smaller and softer the further off they are (the one you're meeting stays clear)
      const s = (core ? 3.9 : 3.6) * (date || d < 90 ? 1 : clamp(1 - (d - 90) / 650, .82, 1)), u = s / 4.6;
      const a = date ? 1 : mode === 'near' ? (core || met ? (fresh ? clamp(1 - (d - 150) / 260, .62, 1) : clamp(1 - (d - 70) / 170, .36, .95)) : Math.min(.9, (90 - d) / 30, (44 - d) / 10 + (target === p ? 1 : 0))) : clamp(1 - (d - 120) / 300, .5, .9); let y = p.y - (p.pose === 'sit' ? 37 : p.pose === 'lie' ? 15 : 44);
      ctx.save(); ctx.globalAlpha = a; ctx.font = `${core ? '600 ' : met ? '' : 'italic '}${s.toFixed(2)}px ${core ? world.fonts.display : world.fonts.body}`; const w = ctx.measureText(name).width + (core ? 8 : 5.5) * u;
      for (let k = 0; k < 6; k++) { const hit = taken.find(r => Math.abs(r.x - p.x) < (r.w + w) / 2 + 1 && Math.abs(r.y - y) < 7.6 * u); if (!hit) break; y = hit.y - 7.8 * u; } taken.push({ x: p.x, y, w });
      ctx.fillStyle = core ? 'rgba(40,28,32,.72)' : 'rgba(251,245,236,.8)'; ctx.beginPath(); ctx.roundRect(p.x - w / 2, y - 5 * u, w, 6.8 * u, 3.4 * u); ctx.fill();
      if (core) { ctx.strokeStyle = 'rgba(232,194,106,.9)'; ctx.lineWidth = .45; ctx.stroke(); }
      ctx.fillStyle = core ? '#f6e2b0' : met ? '#3b2a2e' : 'rgba(59,42,46,.75)'; ctx.textAlign = 'center'; ctx.fillText(name, p.x, y + .3 * u); ctx.restore(); } }
  // ==== /WHO'S WHO ====
  function textPill(ctx, t, x, y, a = 1, italic) {
    ctx.save(); ctx.globalAlpha = a; ctx.font = `${italic ? 'italic ' : ''}6px ${italic ? world.fonts.body : world.fonts.display}`; const w = ctx.measureText(t).width + 8;
    ctx.fillStyle = italic ? 'rgba(251,245,236,.92)' : 'rgba(59,42,46,.78)'; ctx.beginPath(); ctx.roundRect(x - w / 2, y - 7, w, 9.5, 4.5); ctx.fill();
    ctx.fillStyle = italic ? '#3b2a2e' : '#fbf5ec'; ctx.textAlign = 'center'; ctx.fillText(t, x, y); ctx.restore();
  }
  // people standing about face whoever they're nearest to, and know they're talking (a nod, a lean)
  // people who like you come over: someone you're on good terms with, free, in the same place, walks up, says
  // hello and waits a little so you can talk (never anyone working or asleep, never during a scene)
  function comeOver(t) { const me = G.me(); if (!me || ui.blocking() || G.paused) return;
    for (const p of G.peopleHere()) if (p.approach && p.approach > performance.now() && !p.greeted && dist(p.x, p.y, me.x, me.y) < 34) { p.greeted = true; p.face = p.x < me.x ? 'right' : 'left'; G.say(p, social.line(p, 'greet', { name: me.short, me: p.short }) || `There you are, ${me.short}.`); }
    if (t < (comeOver.next ||= 45)) return; comeOver.next = t + G.calm.scale(50 + Math.random() * 60); if (G.drama.live() || !G.calm.free('glance')) return;
    const tx = tileOf(me.x), ty = tileOf(me.y - 4), R = p => social.rel(p.id, me.id);
    const c = G.peopleHere().filter(p => p !== me && !p.extra && !p.moving && !p.hold && !p.follow && ['stand', 'sit', undefined].includes(p.pose) && dist(p.x, p.y, me.x, me.y) < 220 && dist(p.x, p.y, me.x, me.y) > 50 && (R(p).f >= 25 || R(p).r >= 25) && !/work|sleep|train|shoot|lifeguard|study|play/.test(p.goal?.act || ''));
    const p = pick(c); if (!p) return; G.calm.did('glance', 3000); const side = p.x < me.x ? -1 : 1, sc = scenes[me.scene], free = (x, y) => !sc.solid?.[y]?.[x];
    const gx = free(tx + side, ty) ? tx + side : free(tx - side, ty) ? tx - side : null; if (gx == null) return;
    p.goal = { scene: me.scene, x: gx, y: ty, pose: 'stand', act: 'chat', face: gx < tx ? 'right' : 'left', place: p.goal?.place }; p.goalKey = 'hello'; p.path = null; p.greeted = false; p.approach = performance.now() + 30000; } // goalKey: once the hello is over, decide() sends them back
  // footprints in the sand (and in the snow, anywhere soft): a print every stride, the oldest let go
  G.prints = {};
  function footprints(sc, list) { const now = performance.now() / 1000, P = (G.prints[sc.id] ||= []), winter = clock.season() === 'winter';
    for (const p of list) { if (!p.moving || p.pose === 'swim') { p._pl = null; continue; } const last = p._pl; if (last && Math.hypot(p.x - last.x, p.y - last.y) < 6.5) continue;
      const tx = tileOf(p.x), ty = tileOf(p.y - 2), g = sc.ground[ty]?.[tx]; const sand = g === 'sand' || g === 'dune', snow = winter && ['lawn', 'grass', 'meadow', 'path', 'gravel', 'sand', 'dune', 'road', 'terrace'].includes(g);
      if (!sand && !snow) { p._pl = { x: p.x, y: p.y }; continue; } const a = last ? Math.atan2(p.y - last.y, p.x - last.x) + Math.PI / 2 : 0; p._st = -(p._st || 1);
      P.push({ x: p.x + Math.cos(a) * 1.6 * p._st, y: p.y + Math.sin(a) * 1.6 * p._st, a, s: p._st, t: now, snow: snow && !sand }); p._pl = { x: p.x, y: p.y }; }
    if (P.length > 900) P.splice(0, P.length - 900); }
  // late on a dance floor, two people who like each other drift into a slow dance
  function slowDance(list) { const h = clock.hour(); if (!(h >= 23 || h < 3)) return; const ds = list.filter(p => p.pose === 'dance' && !(p.pair?.until > performance.now()));
    for (const a of ds) { if (Math.random() > .03) continue; const b = ds.find(q => q !== a && Math.hypot(q.x - a.x, q.y - a.y) < 20 && (social.rel(a.id, q.id).r >= 25 || social.rel(a.id, q.id).f >= 40)); if (b) { G.pair(a, b, 'dance', 14000); if (Math.random() < .4) G.emote(a, 'heart', 2000); } } }
  // drag to look around: the camera follows your finger; it eases back to you when you walk
  const look = { x: 0, y: 0 }; G.look = look;
  input.on('drag', (dx, dy) => { if (G.build?.active?.() || ui.blocking()) return; const r = canvas.getBoundingClientRect(), k = Math.min(r.width / view.VW, r.height / view.VH) * (view.zoom || 1);
    look.x -= dx / k; look.y -= dy / k; const sc = scenes[G.me()?.scene], lim = sc ? Math.max(sc.w, sc.h) * TS : 2000; look.x = clamp(look.x, -lim, lim); look.y = clamp(look.y, -lim, lim); canvas.style.cursor = 'grabbing'; });
  input.on('dragend', () => { canvas.style.cursor = ''; });
  addEventListener('keydown', e => { if (e.code === 'KeyR' && !e.target.closest?.('input,textarea,select') && !G.build?.active?.()) { look.x = look.y = 0; } }); // R: back to you
  G.say = (p, text, o) => { if (p && text) addBubble({ p, text, t: performance.now(), said: 1, keep: o?.keep }); };
  G.sayKeep = (p, text) => G.say(p, text, { keep: 1 }); // CHILL: words that a scene, a secret or a choice needs (never turned into an icon)
  G.bubbles = () => bubble; G.bubbleBoxes = () => placed; // CALM SCREEN: for the play-tests (what is said, and where it was drawn)
  // CALM: someone near you is talking (the inner voice waits for them)
  G.bubbling = () => { const me = G.me(), t = performance.now(); return !!me && bubble.some(b => b.p.scene === me.scene && (t - b.t) / 1000 < bubbleDur(b) && t >= b.t - 1500 && dist(b.p.x, b.p.y, me.x, me.y) < 260); };
  function turnToTalk(list) { const me = G.me();
    for (const p of list) { p.chatting = false; if (p === me || p.moving || (p.pose && p.pose !== 'stand')) continue; let best = null, bd = 30;
      if (p.glance && p.glance.until > performance.now()) { const g = p.glance, s = g.away ? -1 : 1, dx = (g.x - p.x) * s, dy = (g.y - p.y) * s; p.face = Math.abs(dx) > Math.abs(dy) * 1.2 ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'); continue; } // MINDS: they turn to you as you come in (or away)
      if (me && me.moving && Math.hypot(me.x - p.x, me.y - p.y) < 44 && (p._seed || 0) % 1 < .6) { const dx = me.x - p.x, dy = me.y - p.y; p.face = Math.abs(dx) > Math.abs(dy) * 1.2 ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'); continue; } // they look up as you pass
      for (const q of list) { if (q === p || q.moving || (q.pose && !['stand', 'sit'].includes(q.pose))) continue; const d = Math.hypot(q.x - p.x, (q.y - p.y) * 1.4); if (d < bd) { bd = d; best = q; } }
      if (!best) continue; const dx = best.x - p.x, dy = best.y - p.y; p.face = Math.abs(dx) > Math.abs(dy) * 1.2 ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'); p.chatting = true; } }
  function frame(t) {
    const dt = Math.min(.05, (t - (frame.last || t)) / 1000); frame.last = t;
    try {
      const me = G.me();
      if (!me || !me.scene || !me.playing) { // behind the title: the lawn at Grand Dune, the light moving
        view.draw(G.outdoor, { x: (world.map.spots?.title || [118, 74])[0] * TS, y: (world.map.spots?.title || [118, 74])[1] * TS }, /* MAP: the map's own view */ [], { season: clock.season(), darkness: clock.darkness(), grade: clock.grade(), hour: clock.hour(), weather: 'clear', drunk: 0, hangover: 0, day: clock.day(), bloom: true, golden: clock.golden() }, t);
        if ((frame.snd = (frame.snd || 0) + dt) > .25) { frame.snd = 0; sound.update(hooks.filter('sound', { title: true, outdoor: true, sceneId: world.map.id, place: '', hour: clock.hour(), darkness: clock.darkness(), season: clock.season(), weather: 'clear', nearWater: 0 })); }
        requestAnimationFrame(frame); return; }
      const sdt = dt * (G.speed || 1); // SPEED: the play speed (the ▶ button): everything runs faster, as in the Sims
      if (!G.paused) { tick(sdt); journeyStep(); moveMe(sdt); drama.tick(sdt); hooks.emit('tick', sdt); } // HOOKS: everyone else's tick, in the order they joined
      const sc = scenes[me.scene];
      target = !ui.blocking() && !me.moving ? nearest(me) : null; ui.hint(target ? useLabel(target, me) : null);
      { const h = clock.hour(), dk = clock.darkness(), u = (h - 6) / 14; // the sun: shadows lie the way the buildings' do, longest early and late
        const ps = sc.outdoor ? peopleSun(h, clock.season(), dk, state.weather) : null; /* SHADE: the same sun as the shadows on the ground (render/shade.js) */
        G.sun = ps !== undefined ? ps : sc.outdoor && u > 0 && u < 1 && dk < .4 ? { ang: .3 + (u - .5) * .5, len: 14 + 34 * (1 - Math.sin(u * Math.PI)), a: Math.min(1, (1 - dk / .4)) * Math.min(1, Math.sin(u * Math.PI) * 4) * (['clear', 'heat', 'wind'].includes(state.weather) ? 1 : .25) } : null; }
      if ((frame.face = (frame.face || 0) + dt) > .6) { frame.face = 0; turnToTalk(G.peopleHere()); comeOver(frame.cv = (frame.cv || 0) + .6); slowDance(G.peopleHere()); }
      const here = G.peopleHere(), crowd = extras.here(sc, dt, clock, state.weather === 'storm' ? 'rain' : state.weather, here); // WILD: a storm empties the beach like rain
      if (sc.outdoor) footprints(sc, here.concat(crowd)); G._crowdCount = crowd.length; G._crowdNow = crowd; /* DRIVE: the car waits for passers-by */
      const list = [...here, ...crowd].map(p => ({ z: p.y + (p.pose === 'lie' || p.pose === 'sleep' ? 6 : 0) + (p.pose === 'sit' && p._seatZ && p._seatZ.x === p.x && p._seatZ.y === p.y ? p._seatZ.z - p.y : 0) /* LIVES: behind a dining table, after it */, drawPerson: (ctx, time) => { whoRing(ctx, p, time); drawFigure(ctx, p, time); }, x: p.x, y: p.y, who: p })); // (who: DRIVE, anyone aboard a car or a boat is drawn in it, not left standing)
      G._bakeNow = frame.sc !== me.scene || G._bakeNext; G._bakeNext = false; frame.sc = me.scene; G._inFrame = true; // SMOOTH: the first frame somewhere new (behind the fade) bakes every sheet in view at once
      const mo = build.camera() || G.momentView(); // a moment: the camera leans in on it (or build mode frames the room)
      if (me.moving || mo) { look.x *= .88; look.y *= .88; } // the camera drifts back to you once you set off
      view.draw(sc, mo ? { x: mo.x, y: mo.y + 18 } : (look.x || look.y) ? { x: me.x + look.x, y: me.y + look.y } : me, list, { zoom: mo ? mo.zoom : undefined, quality: state.settings.quality || 'auto', zoomOut: build.active() || !state.settings.roomFocus, /* the other rooms stay lit unless you ask (Settings, Rooms) */ userZoom: state.settings.zoom || 1, player: { x: me.x, y: me.y }, prints: G.prints[sc.id], fireworks: G.fx.fireworks > performance.now(), season: clock.season(), darkness: clock.darkness(), grade: clock.grade(), hour: clock.hour(), weather: sc.inside ? 'clear' : state.weather, drunk: me.drunk, hangover: me.hangover, day: clock.day(), bloom: state.settings.bloom, golden: clock.golden() }, t);
      G._inFrame = false; G.restyle.pump?.(view.quality.ema > 20 ? 1 : 3); // SMOOTH: the rest of the sheets, a few cells a frame (restyle.js; fewer while frames run long); a figure drawn outside the frame is baked at once
      if ((frame.hud = (frame.hud || 0) + dt) > .25) { frame.hud = 0; ui.hud(); }
      if (G._bakeNow) frame.snd = 1; // SMOOTH: somewhere new, the sound is asked for this frame (and made below, behind the fade)
      if ((frame.snd = (frame.snd || 0) + dt) > .25) { frame.snd = 0; const tx = tileOf(me.x), ty = tileOf(me.y - 4), dw = sc.outdoor && sc.distWater ? sc.distWater[ty * sc.w + tx] ?? 99 : 99; // what you'd hear here, now
        sound.update(hooks.filter('sound', { sceneId: me.scene, outdoor: !!sc.outdoor, place: G.placeName(), tile: [tx, ty], hour: clock.hour(), darkness: clock.darkness(), season: clock.season(), weekday: clock.weekday(), weather: state.weather, nearWater: clamp(1 - dw / 10, 0, 1), party: G.partyPlace?.(), home: G.atHome(), crowd: here.length, paused: !!G.paused, panel: ui.blocking(), fireworks: G.fx.fireworks > performance.now(), money: state.cheats.money ? null : me.money, who: me.id })); } // HOOKS: SKILLS (your party's music), FEEL (the car radio, the gale)
      if (G._bakeNow) sound.prepare?.(300); // SMOOTH: the new place's sounds made now, not in idle moments over the next seconds
    } catch (e) { console.error(e); }
    requestAnimationFrame(frame);
  }

  // ---- saving ----
  function save() {
    const ps = {}; for (const p of Object.values(people)) ps[p.id] = { scene: p.scene, x: Math.round(p.x), y: Math.round(p.y), face: p.face, outfit: p.outfit, makeup: p.makeup, wet: p.wet, drunk: Math.round(p.drunk), peak: Math.round(p.peak), hangover: Math.round(p.hangover), energy: Math.round(p.energy), mood: Math.round(p.mood), polish: Math.round(p.polish), money: Math.round(p.money), dressedByPlayer: p.dressedByPlayer, transitUntil: p.transitUntil };
    state.people = ps; store.save('auto', state);
  }
  G.save = save;

  // ==== SKILLS ==== skills that grow by doing (sim/skills.js), parties you throw at home (sim/host.js), and their paper
  // side (ui/skills.js: Notes → Skills, the hosting card, the verdict, the diary line, the cheats)
  const skillMenu = (o, items) => (G.skillMenu ? G.skillMenu(o, items) : items);
  G.drinkThis = it => drink(it); G.routeTo = (a, b) => routeScenes(G.edges, a, b);
  const skills = G.skills = makeSkills(G), host = G.host = makeHost(G, { dress }); makeSkillsUI(G, ui, uiRoot);
  G.skillMenu = (o, items) => hooks.filter('menu', skills.menu(o, items), o); // HOOKS: others add to a thing's menu (COZY)
  G.on('decide', (p, force) => host.steer(p, force), { priority: 10, name: 'host:guests' }); // guests go where your party puts them
  G.on('tick', dt => { skills.tick(dt); host.tick(dt); }, { name: 'skills' });
  G.on('talkMenu', c => { c.choices = (c.choices || []).map(x => skills.talkChoice(c.npc, x)); }, { name: 'skills:charm' }); // charm
  G.on('overlay', (ctx, time, sc) => host.overlay(ctx, time, sc), { priority: 10, name: 'host:lights' }); // string lights, under the rest
  G.on('sound', s => host.soundState(s), { name: 'host:music' }); // your party's music
  // a club or a party room at night is a dance floor, whoever else is dancing (Saint every night, not only party nights)
  G.on('danceHere', () => { const me = G.me(), h = clock.hour(), sc = scenes[me?.scene]; if (!sc || !(h >= 20.5 || h < 4)) return false;
    const mine = sc.roomOf?.(Math.floor(me.x / TS), Math.floor((me.y - 4) / TS))?.name; // SENSE: indoors, the floor has to be in your room
    return world.places.some(pl => pl.party && pl.scene === me.scene && (!pl.open || inOpen(pl)) && pl.spots.some(s => Array.isArray(s) && s[2] === 'dance' && (sc.outdoor ? Math.hypot(s[0] - me.x / TS, s[1] - me.y / TS) < 8 : sc.roomOf?.(s[0], s[1])?.name === mine))); }, { name: 'skills:floors' });
  // E with nothing in front of you: your party's menu while you're hosting it; on any dance floor, a dance
  // (a chandelier overhead or a picture on the wall doesn't count as something in front of you)
  const idle = o => !o || o.decor || o.obj?.overhead;
  G.on('act', () => { const me = G.me(); if (me && idle(target || nearest(me))) { if (host.hostMenu()) return true; if (me.pose === 'dance') return true; if (G.danceHere() && me.pose !== 'swim' && !me.sitting) { skills.dance(); return true; } } return false; }, { priority: 10, name: 'skills:party-dance' });
  G.on('hint', text => { const me = G.me(); if (idle(target) && me && !me.moving && !ui.blocking()) { const ev = host.live(); if (ev && ev.host === me.id && host.atVenue(ev)) return 'Your party…'; if (!['dance', 'swim'].includes(me.pose) && !me.sitting && G.danceHere()) return 'Dance'; } return text; }, { priority: 10, name: 'skills:party-dance' });
  // ==== /SKILLS ====

  // ==== VENUES ==== places that work: tables, waiters, plates on the table, the bill, shops with stock (sim/venues.js,
  // ui/venue.js); jobs and shifts (sim/work.js); a business of your own (sim/business.js). Tapping a table, a seat, a rail
  // or a shelf in such a place is theirs first; the chip in the corner says what you can do here.
  G.venues = makeVenues(G); G.venueUI = makeVenueUI(G, uiRoot); G.work = makeWork(G); G.business = makeBusiness(G);
  G.on('use', o => !!G.venues.use(o), { name: 'venues' }); // a table, a seat, a rail: theirs first
  G.on('hint', text => (text && target && G.venues.label(target)) || text, { priority: 20, name: 'venues' });
  G.on('tick', dt => { G.venues.tick(dt); G.dining.tick(dt); G.work.tick(dt); G.business.tick(dt); }, { name: 'venues' });
  G.on('diary', pane => G.venueUI.diary(pane), { name: 'venues' });
  // ==== /VENUES ====

  // ==== CHEATS ==== the Cheats panel and the rules it can suspend (engine/ui/cheats.js; state.cheats)
  G.cheats = makeCheats(G, ui);
  // ==== /CHEATS ====

  // ==== INVENTORY ==== what you carry (ui/inventory.js): your hands, your bag, plates left on tables for anyone
  G.inventory = makeInventory(G, ui, uiRoot);
  G.on('tick', dt => G.inventory.tick(dt), { name: 'inventory' });
  // ==== /INVENTORY ====

  // ==== RELATIONS ==== the People panel (ui/relations.js): everyone you know, the web, a page per person; K or the People button
  G.relations = makeRelations(G, ui, uiRoot);
  // ==== /RELATIONS ====

  // ==== ROMANCE ==== romance with more feeling, stopping at a kiss (sim/romance.js, ui/romance.js; data world.romance): dates staged
  // as little scenes, flirting in talk and in the world, notes under the door and flowers on the step, the slow arc, jealousy. state.romance
  G.romanceUI = makeRomanceUI(G, ui, uiRoot); G.romance = makeRomance(G);
  G.on('tick', dt => G.romance.tick(dt), { name: 'romance' });
  // ==== /ROMANCE ====

  // ==== COZY ==== lived-in homes (the small things left about: render/furniture.js livedIn, data/cozy.js dress), candles lit
  // at dusk while someone's home (or by you, till the small hours), a slow evening: sitting by a lamp, a fire or candles, or
  // with a cup of tea, warms Joy a little; cozy things to do with what's there (data/cozy.js acts); the needs asked after
  // kindly and less often. state.cozy = { set: { 'scene#room': { on, until } }, said: { kind: day }, nag: { need: time } }
  { const C = world.cozy || {}, D = C.dress || {}, off = new Set(D.off || []), A = C.acts || {};
    const CZ = () => { const z = (state.cozy ||= {}); z.set ||= {}; z.said ||= {}; z.nag ||= {}; return z; };
    const venueScene = id => world.places.some(pl => pl.scene === id && (pl.offers || pl.open));
    const isHome = sc => !!(sc?.inside && sc.home && sc.home.livedIn !== false && !off.has(sc.id) && !venueScene(sc.id) && G.household(sc.id));
    const say = (v, vars = {}) => { const me = G.me(), l = [].concat(v || []); if (l.length) { const v2 = { name: me?.short || '', ...vars }; ui.inner(G.voice ? G.voice.pick(l, v2) : fill(pick(l), v2)); } }; // MINDS: a line that fits the hour
    const eveningNow = () => clock.darkness() > .1 || clock.hour() >= 18.5 || clock.hour() < 4;
    function dressScene(sc) {
      if (!sc?.inside) return;
      // a fireplace burns in the seasons it's drawn burning (the grate holds flowers in summer): its glow keeps to the same rule
      for (const o of sc.objects) if (o.kind === 'furniture' && o.t === 'fireplace' && o.f.lit === undefined) for (const L of sc.lights) if (L.kind === 'fire' && !L.seasons && Math.abs(L.x - (o.x + (o.f.w || 1) * TS / 2)) < 1 && Math.abs(L.y - o.y) < 20) L.seasons = ['winter', 'autumn'];
      if (!isHome(sc)) return; sc._cozy = true;
      for (const o of sc.objects) { if (o.kind !== 'furniture') continue; const f = o.f; let seed = strHash(sc.id + ':' + (f._key || f.id || `${f.t}@${f.x},${f.y}`)) >>> 0;
        const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
        const dr = f.livedIn === false ? null : livedIn(f, rnd, D), F = dr ? { ...f, ...dr } : f;
        if (dr) { o.dress = dr; o.paint = se => paintFurniture(F, se); o._sp = null; }
        const there = thingsAt(F), cozyThing = there.find(th => C.descs?.[th.t]);
        if (cozyThing && !o.use && !o.desc && !o.name && C.names?.[f.t]) { o.name = C.names[f.t]; o.desc = C.descs[cozyThing.t]; } // something to do here now: it can be looked at
        for (const th of there) { const tips = CANDLE_TIPS[th.t]; if (!tips) continue; const x = o.x + th.x, y = o.y + th.y, cluster = th.t === 'candles' || th.t === 'candelabra'; /* ROOMLIGHT: a candelabra's three flames too */
          sc.lights.push({ x, y: y - (cluster ? 5 : 7), r: cluster ? 30 : 22, c: [255, 186, 112], kind: 'candle', cozy: true, of: o, room: sc.roomAt?.[f.y]?.[f.x] ?? -1, off: true, flames: cluster ? tips.map(([dx, dy]) => [x + dx, y + dy]) : null }); } } }
    for (const h of world.homes) dressScene(G.scene(h.id));
    G.on('rebuilt', sc => dressScene(sc), { name: 'cozy' }); // build mode: the same touches, where the pieces now are
    // candles: lit from dusk till bedtime while anyone who lives here is in and awake; you can light them or put them out yourself
    const roomKey = (sc, room) => sc.id + '#' + room;
    function candles(sc) { if (!sc?._cozy) return; const z = CZ(), now = state.time, h = clock.hour(), dusk = clock.darkness() > .12 && (h >= 15 || h < 1);
      const awake = dusk && (G.household(sc.id)?.people || []).some(p => p.scene === sc.id && p.pose !== 'sleep');
      for (const L of sc.lights) { if (!L.cozy) continue; const s = z.set[roomKey(sc, L.room)]; L.off = !(s && s.until > now ? s.on : awake); } }
    function setCandles(sc, room, on) { const z = CZ(), t = state.time, day = Math.floor(t / 1440), hr = (t % 1440) / 60, at = (h, ahead) => (day + (ahead ? 1 : 0)) * 1440 + h * 60;
      z.set[roomKey(sc, room)] = { on, until: on ? (hr < 2 ? at(2) : at(2, true)) : (hr < 6 ? at(6) : at(6, true)) }; candles(sc);
      say(on ? (clock.darkness() < .05 && clock.hour() < 17 ? A.candles.day || A.candles.sayLight : A.candles.sayLight) : A.candles.sayOut); }
    // settling somewhere: on a sofa, a chaise, an armchair (the pose the piece is for, facing the way it faces)
    function settle(ob) { const me = G.me(), f = ob.f, fc = f.facing, lie = ob.use === 'lie', side = fc === 'left' || fc === 'right';
      me.path = null; me.pose = lie ? 'lie' : 'sit'; me.x = ob.x + (f.w || 1) * TS / 2; me.y = ob.y + (lie ? -6 : fc === 'up' || side ? -8 : 6); me.face = fc || 'down'; me.sitting = true; }
    const bump = (k, v) => { const me = G.me(); me[k] = clamp((me[k] ?? 75) + v, 0, 100); };
    const cup = () => G.inventory?.hold('tea', A.tea?.cup || 'A cup of tea', null, A.tea?.mins || 45);
    function cozyMenu(o, items) {
      const me = G.me(), sc = G.scene(me?.scene), ob = o?.obj; if (!sc?._cozy || !ob || ob.kind !== 'furniture') return items;
      const f = { ...ob.f, ...(ob.dress || {}) }, th = thingsAt(f).map(x => x.t), add = [];
      if (A.curl && A.curl.on.includes(f.t) && f.throw && f.facing !== 'up') add.push({ t: A.curl.t, f: () => ui.fade(() => { state.time += A.curl.time || 30; bump('mood', A.curl.mood || 0); bump('energy', A.curl.energy || 0); settle(ob); comfort(true); },
        () => { const lit = cozyNow && cozyNow.k !== 'tea'; if (lit) CZ().said[cozyNow.k] = clock.dayIndex(); say(lit ? A.curl.evening || A.curl.say : A.curl.say); }) }); // by lamplight, the evening line (it stands for the comfort line tonight)
      const cl = sc.lights.filter(L => L.cozy && L.of === ob); if (A.candles && cl.length) { const lit = cl.some(L => !L.off); add.push({ t: lit ? A.candles.out : A.candles.light, f: () => setCandles(sc, cl[0].room, !lit) }); }
      if (A.tea && A.tea.on.includes(f.t)) { const i = items.findIndex(x => x.t === A.tea.replaces), orig = i >= 0 ? items[i].f : null;
        const it = { t: A.tea.t, f: () => { if (orig) orig(); else ui.fade(() => { state.time += A.tea.time || 10; bump('mood', A.tea.mood || 0); bump('energy', A.tea.energy || 0); }, () => say(A.tea.say)); cup(); } };
        if (i >= 0) items = items.map((x, j) => (j === i ? it : x)); else add.push(it); }
      if (A.pour && th.includes('tea')) add.push({ t: A.pour.t, f: () => { cup(); bump('mood', 2); say(A.pour.say); } });
      if (A.jigsaw && th.includes('jigsaw')) add.push({ t: A.jigsaw.t, f: () => { const who = G.peopleHere().filter(p => p !== me && p.pose !== 'sleep' && dist(p.x, p.y, me.x, me.y) < 90)[0];
        ui.fade(() => { state.time += A.jigsaw.time || 30; bump('mood', A.jigsaw.mood || 0); if (who) social.bump(who.id, me.id, A.jigsaw.f ?? 2); }, () => say(who ? A.jigsaw.with : A.jigsaw.say, { who: who?.short || '' })); } });
      if (A.book && (f.book || th.includes('open_book'))) add.push({ t: A.book.t, f: () => ui.fade(() => { state.time += A.book.time || 30; bump('mood', A.book.mood || 0); }, () => say(A.book.say)) });
      return add.length ? [...items, ...add] : items;
    }
    G.on('menu', (items, o) => cozyMenu(o, items), { name: 'cozy' });
    // a slow evening: settled by a lamp, a fire or candles (or anywhere with a cup of tea) Joy warms a little and you rest
    let cozyNow = null, lastT = state.time, acc = 0;
    function comfort(quiet) { const me = G.me(), sc = G.scene(me?.scene); let k = null;
      if (me && sc?.inside && (me.pose === 'sit' || me.pose === 'lie') && !me.moving) {
        const eve = eveningNow(), se = clock.season(); let near = null;
        for (const L of sc.lights) { if (L.kind === 'window' || L.off || (L.seasons && !L.seasons.includes(se))) continue; const d = Math.hypot(L.x - me.x, L.y - (me.y - 10)), reach = L.kind === 'fire' ? 96 : L.kind === 'candle' ? 60 : 64;
          if (d < reach && (eve || L.kind === 'fire') && (!near || d < near.d)) near = { d, k: L.kind === 'fire' ? 'fire' : L.kind === 'candle' ? 'candles' : 'lamp' }; }
        const tea = me.held?.k === 'tea' && (!me.held.until || me.held.until > state.time);
        k = near ? near.k : tea ? 'tea' : null; if (k) cozyNow = { k, tea }; }
      if (!k) cozyNow = null;
      uiRoot.querySelector('.needs')?.classList.toggle('cozy', !!k);
      if (k && !quiet) { const z = CZ(), day = clock.dayIndex(); if (z.said[k] !== day && C.comfort?.[k]) { z.said[k] = day; say(C.comfort[k]); } } }
    function cozyTick(dt) { const sc = G.scene(G.me()?.scene); if ((acc += dt) < .5) return; acc = 0; candles(sc); comfort();
      const mins = state.time - lastT; lastT = state.time; const me = G.me();
      if (cozyNow && me && mins > 0 && mins < 30) { bump('mood', mins * (.06 + (cozyNow.tea ? .03 : 0))); bump('energy', mins * .02); }
      const z = CZ(); for (const k in z.set) if (z.set[k].until < state.time) delete z.set[k]; } // keep only what's still in force
    G.on('tick', dt => cozyTick(dt), { name: 'cozy' });
    // the needs, asked after kindly and not too often (and Joy is left alone while you're being kind to yourself)
    { const every = C.needsEvery || 480; G.on('needNote', text => { const me = G.me(), L = world.lines.needs || {}, k = Object.keys(L).find(k => text.startsWith(fill(L[k][0], { name: me?.short })));
      if (!k || !me) return text; const z = CZ(); if (state.time - (z.nag[k] ?? -1e9) < every || (k === 'joy' && cozyNow)) return ''; z.nag[k] = state.time; // '' : not now
      return C.needs?.[k] ? fill(pick(C.needs[k]), { name: me.short }) : text; }, { name: 'cozy' }); }
  }
  // ==== /COZY ====

  // ==== TOWN ==== the town lives its own stories, and you see them (sim/town.js; data world.town): other people's ups and
  // downs played where they'd happen, people dropping by and ringing you, asking your advice and telling you how it went,
  // what everyone's talking about overheard near you, scenes at parties. state.town.
  G.town = makeTown(G);
  G.on('tick', dt => G.town.tick(dt), { name: 'town' });
  // ==== /TOWN ====
  // ==== LIVES ==== the cast's own plans with each other, whether or not you're there (sim/outings.js as G.outings), and how
  // everyone feels, readable in their walk, their faces and where they sit (sim/moods.js as G.moods). Data world.outings, world.moods.
  if (world.outings) G.outings = makeOutings(G);
  if (world.moods) G.moods = makeMoods(G);
  // ==== /LIVES ====

  // ==== FEEL ==== being there (sim/feel.js as G.feel, ui/feel.js, render/vehicles.js; data world.feel, world.weather.hurricane):
  // the sea (wade, swim, float, dive, splash, wet hair after), a sailboat (G.feel.sail, G.feel.race), a convertible with a radio
  // (G.feel.drive, sim/drive.js: the car lives in your inventory; the map offers "Drive there"), hurricane week (boards, shops shut, the power out, everyone indoors).
  // It moves you while you're in a car or a boat, adds what it draws to the depth-sorted list, and answers E first when it can.
  { const feel = G.feel = makeFeel(G, { input, blocked, isWater, dress, target: () => target || nearest(G.me()), ui: makeFeelUI(G, ui, uiRoot) });
    G.on('move', dt => feel.move(dt), { name: 'feel' }); G.on('moved', dt => feel.after(dt), { name: 'feel' }); // in a car or a boat, it moves you
    G.on('tick', dt => { if (!feel._i) { feel._i = 1; feel.init(); } feel.tick(dt); }, { name: 'feel' });
    G.on('act', () => feel.act(), { priority: 20, name: 'feel' }); // E: the car, the boat, the sea, the storm, first
    G.on('hint', (text, c) => feel.hint(c.orig), { priority: -10, name: 'feel' }); // last: over anything else's word for E
    G.on('draw', (list, sc, s, t) => feel.items(sc, list, s, t), { priority: 10, name: 'feel' }); // people aboard go with the boat or the car
    G.on('overlay', (ctx, t, sc) => feel.overlay(ctx, t, sc), { name: 'feel' });
    G.on('sound', s => feel.sound(s), { priority: 10, name: 'feel' });
    input.on('tap', p => feel.tap(p)); input.on('key', k => feel.key(k)); input.on('move', () => feel.car?.cancelPend?.()); // DRIVE: a key while walking out to the car: never mind
    G.on('trip', pl => feel.trip(pl), { name: 'feel' }); // the map: "Drive there" (DRIVE)
    G.on('beforeTravel', t => { feel.beforeTravel(t); }, { priority: 20, name: 'feel' }); // DRIVE: a trip by car after a drink goes by taxi
    G.on('decide', (p, force) => feel.shelter(p, force), { priority: 20, name: 'feel:shelter' }); // hurricane night: everyone indoors
    G.on('hours', h => (feel.venueShut() ? [0, 0] : h), { name: 'feel' }); } // shut for the storm
  // ==== /FEEL ====

  // ==== LOOPS ==== cozy things to do for ever (sim/hobbies.js as G.hobbies, ui/hobbies.js, render/hobbies.js; data world.hobbies):
  // a garden at home, shells and sea glass, fishing off the dock, the recipe box (ui/cook.js), the Summer Fair. Its beds, glints,
  // tackle and stalls are props it claims a tap on (G.venues.claimers); the hint says what they'll do. state.hob.
  if (world.hobbies) { G.hobbies = makeHobbies(G, ui, uiRoot);
    G.on('hint', text => (text && target && G.hobbies.label(target)) || text, { priority: 30, name: 'hobbies' }); }
  // ==== /LOOPS ====
  // ==== NATURE ==== living off the land (sim/nature.js as G.nature, ui/nature.js, ui/play/nature.js, render/nature.js; data
  // world.nature): foraging, the water, birds, the cabin's land, preserves, crafts, selling, a field book, the cabin at Cedar Pond.
  if (world.nature && G.hobbies) { G.nature = makeNature(G, ui, uiRoot);
    G.on('hint', text => (text && target && G.nature.label(target)) || text, { priority: 31, name: 'nature' }); }
  // ==== /NATURE ====

  // ==== GLAM ==== the dressing room (closet, a mix-and-match atelier, saved looks), the vanity (make-up looks, hair worn up),
  // Mireille's salon (cuts, colours; tap a chair there), and dressing for where you're going (G.travelTo / G.journeyTo
  // ask "change first?", or Settings → Clothes does it for you). engine/ui/glam.js; data world.glam; state.glam.
  if (world.glam) { G.glam = makeGlam(G);
    for (const [n, s2] of Object.entries(world.cast.sources || {})) if (s2.hairMask && G.srcs.has(n) && !G.srcs.get(n).data?.face?.hairLab) { G.srcs.delete(n); G.restyle.sources.delete(n); } }
  // ==== /GLAM ====

  // ==== MAP ==== the outdoor map alive (sim/map.js: the Saturday market comes out, viewpoints open the camera), and the
  // illustrated Map screen (ui/map.js) for a map drawn for it (`world.map.illustrated`): G.mapCanvas is its picture.
  G.mapLife = makeMapLife(G);
  if (world.map.illustrated) G.mapCanvas = makeMapArt(G);
  // ==== /MAP ====
  G.lore = makeLore(G); // LORE: their stories as you grow closer, what they think of each other, their own memories (sim/lore.js; data world.lore)

  // ==== EASE ==== getting about with less friction (ui/ease.js as G.ease): the Now card, who someone is (hover or hold),
  // money sense (who pays), one sheet for every "go there" (ui.goSheet), the route dotted on the ground, your usual places
  G.input = input; G.ease = makeEase(G, ui, uiRoot); ui.goSheet = G.ease.goSheet;
  G.calmScreen = makeCalmScreen(G, ui, uiRoot); // CALM SCREEN: the HUD breathes, one text at a time, quiet crowds, do it from where you are, quick skips, a phone in one hand (ui/calm-screen.js)
  // ==== /EASE ====

  // ==== MINDS ==== an inner voice that fits the hour, the place and what just happened (sim/voice.js as G.voice); people who
  // remember the evening and notice you walk in (sim/regard.js as G.regard); crowds that walk together, queue, wait to be
  // seated, leave as it gets late and keep out of each other and the furniture (sim/crowds.js as G.crowds). Data world.minds.
  if (world.minds) { G.voice = makeVoice(G); G.regard = makeRegard(G); G.crowds = makeCrowds(G); }
  // ==== /MINDS ====
  // ==== NIGHTS ==== the big summer nights as events (sim/nights.js as G.nights; data world.nights) and friendship with depth
  // (sim/friends.js as G.friends; data world.friends). Both join through hooks; the hint here only lends them `target`.
  if (world.nights) { G.nights = makeNights(G); G.on('hint', text => (text && target && G.nights.label(target)) || text, { priority: 25, name: 'nights:things' }); }
  if (world.friends) G.friends = makeFriends(G);
  // ==== /NIGHTS ====

  // ==== ARCS ==== their own summers (goals in stages, ending one of a few ways), choices that come back days later, and how
  // the town sees you (sim/arcs.js as G.arcs; ui/arcs.js draws what their summers leave about and the People panel's line)
  if (world.arcs) { G.arcs = makeArcs(G); G.arcsUI = makeArcsUI(G); }
  // ==== /ARCS ====

  // ==== GAMES ==== things to actually play, where they belong (sim/games.js as G.games, ui/games.js and ui/play/*.js; data
  // world.games): a rally on the court, croquet, dancing in time, a cocktail, the helm, plating; and the table and the
  // seating for a party at home. Each joins through hooks (menu, act, talkMenu, tick, blocking, back, diary) and the
  // venue chip; the quick way is always still there.
  if (world.games) { G.gamesUI = makeGamesUI(G, ui, uiRoot); G.games = makeGames(G, G.gamesUI); }
  // ==== /GAMES ====
  // ==== TALK ==== a shorter talk menu (the few that fit first, More… for the rest) and conversations that branch: they ask
  // you things, you answer in a tone, and it is remembered (sim/converse.js as G.converse; data world.converse)
  if (world.converse) G.converse = makeConverse(G);
  if (world.chill) G.chill = makeChill(G); // CHILL: conversations shown, not spoken
  // ==== /TALK ====
  // ==== TIDY ==== rooms that get messy from the lives lived in them, and putting things away (sim/tidy.js as G.tidy, render/mess.js;
  // data world.tidy). Joins through hooks: menu, act, hint, greet, tick, rebuilt; a long press on bare floor (ui/calm-screen.js)
  if (world.tidy) G.tidy = makeTidy(G);
  // ==== /TIDY ====
  // ==== DEEP ==== families and the people back home (sim/kin.js as G.kin: visits, family dinners, letters and calls, what
  // the family thinks of you), a private life when you play someone (sim/own.js as G.own: their diary in the Journal, their own
  // secrets to keep or tell, money and worries, their day and what's expected), and the undercurrent (sim/undercurrent.js as
  // G.under: a memorial on the beach, the anniversary's quiet, things people almost say). All three join through hooks.
  if (world.kin) G.kin = makeKin(G);
  if (world.own) G.own = makeOwn(G);
  if (world.undercurrent) G.under = makeUndercurrent(G);
  // ==== /DEEP ====
  // ==== INVITE ==== asking people to come to where you are, or to meet you where you're going (sim/invite.js as G.invite,
  // ui/invite.js as G.inviteUI; data world.invite). Joins through hooks: decide, tick, beforeTravel, now, diary; the venue chip.
  if (world.invite) { G.invite = makeInvite(G); G.inviteUI = makeInviteUI(G, ui, uiRoot); }
  // ==== REACH ==== the phone in your pocket: call or text anyone you know, from anywhere, and answer the notes people leave
  // you (sim/reach.js as G.reach, ui/phone.js as G.phoneUI; data world.reach). The invite picker calls one or texts a few;
  // the telephone talk offers "Ask them to come to …"; a note in the Journal can be answered.
  if (world.reach) { G.reach = makeReach(G); G.phoneUI = makePhoneUI(G, ui); }
  // ==== /INVITE ====
  // ==== DAYS ==== days as full as the nights (sim/days.js as G.days, ui/days.js, ui/play/days.js, render/days.js; data world.days):
  // things to do outdoors and to be pampered by, with whoever you ask; day trips beyond the map; a daytime calendar; and
  // everyone else out surfing, riding, golfing and lunching too. Joins through hooks (decide, tick, draw, act, hint, move,
  // blocking, back, now, diary, journal, talkMenu) and the venue chip.
  if (world.days) G.days = makeDays(G);
  // ==== /DAYS ====

  // ---- begin ----
  for (const name of new Set(Object.values(world.cast.core))) G.loadSource(name);
  function begin(again) {
    if (again) { store.clear('auto'); state = G.state = Object.assign(state, fresh(), { rel: undefined, relSeeded: 0, rumours: undefined, plans: undefined }); location.reload(); return; }
    const first = !saved;
    for (const p of Object.values(people)) { if (p.id === state.cur) continue; if (first || !p.scene) { life.decide(p, true); if (p.goal) { p.scene = p.goal.scene; p.x = centre(p.goal.x); p.y = centre(p.goal.y) + 4; p.pose = p.goal.pose; } } }
    const me = G.me(); me.playing = true;
    if (first || !me.scene) { const r = routineNow(me, clock); const g = life.spotFor(me, r.place, r.act); dress(me, r.place === 'beach' ? 'beach' : 'day', clock.season()); if (g) place(me, g.scene, g.x, g.y + (g.pose === 'swim' ? -2 : 1)); else place(me, world.map.id, ...(world.map.spots?.spawn || [45, 22]).slice(0, 2)); }
    arrived(); ui.hud();
    if (first) setTimeout(() => drama.opening(), 1500); // a new game opens on a scene
  }
  requestAnimationFrame(frame);
  ui.title(begin);
  if (location.hash === '#debug') window.__game = G;
  return G;
}
const cap = s => (s ? s[0].toUpperCase() + s.slice(1) : s);
