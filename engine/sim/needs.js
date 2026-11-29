// Needs, wants and habits. Everyone but the one you play lives by what they need and who they are:
// hunger (food), energy, fresh (hygiene), social (company and fun) and comfort run down through the day,
// and when one runs low the person decides what to do about it, scoring what's open, near, affordable and
// to their taste (Sims-style utility). A written routine is a habit: a strong pull toward the usual place at
// that hour, which needs, personality and the weather can override. Jobs are kept most of the time.
// The same fields as the player's needs (food, fresh, energy, mood), so it's one system for everyone.
// Where they are, they use what's there: a piano, a stove, an easel, a tub, the pool, an armchair and a book.
// World data: world.roles.needs (places to eat, swim, shelter, pastimes by trait); people: def.personality.
import { strHash, clamp, TS } from '../core/util.js';
import { routineNow } from './people.js';
import { tileOf, centre } from '../world/path.js';
import { GROUND } from '../render/ground.js';

const WORK = new Set(['work', 'lifeguard', 'shoot', 'train', 'study', 'cook']);
const IDLE = new Set(['sit', 'stroll', 'read', 'write', 'drink', 'lounge', 'stand', 'smoke', 'paint', 'music', 'sketch']);
const NEEDS = ['food', 'energy', 'fresh', 'social', 'comfort'];
// what a person gets from doing something, per hour once they're there
const GAIN = {
  eat: { food: 80, comfort: 10, social: 5 }, cook: { food: 60, mood: 4 }, treat: { food: 30, mood: 12 },
  nap: { energy: 24, comfort: 20 }, swim: { fresh: 70, energy: -5, mood: 6 }, laps: { fresh: 60, energy: -8, mood: 8 },
  bath: { fresh: 110, comfort: 30, mood: 6 }, wash: { fresh: 90 }, drink: { social: 24, mood: 4 }, dance: { social: 34, energy: -5, mood: 8 },
  chat: { social: 40, mood: 4 }, phone: { social: 22, mood: 3 }, follow: { social: 30 },
  sit: { comfort: 24, mood: 2 }, lounge: { comfort: 24, mood: 4 }, read: { comfort: 16, mood: 7 }, write: { comfort: 12, mood: 5 },
  piano: { comfort: 8, mood: 10 }, music: { mood: 9 }, paint: { mood: 9 }, sketch: { comfort: 10, mood: 8 }, warm: { comfort: 30, mood: 5 },
  barre: { energy: -6, mood: 6 }, gaze: { mood: 6 }, smoke: { mood: 3 },
  stroll: { social: 8, mood: 3, comfort: -3 }, shop: { social: 6, mood: 6, comfort: -3 },
  play: { social: 10, mood: 8, energy: -7, fresh: -4 }, sail: { social: 8, mood: 9, energy: -5 },
  work: { food: 8, social: 6, energy: -2, comfort: -2 }, lifeguard: { food: 6, social: 6, energy: -3 }, shoot: { food: 6, social: 8, energy: -3 },
  train: { food: 6, energy: -8, fresh: -6, mood: 4 }, study: { food: 6, energy: -2 },
};
// what an option offers toward each need (0..1)
const GIVES = {
  eat: { food: 1, comfort: .3, social: .2 }, cook: { food: .9 }, treat: { food: .4 }, sleep: { energy: 1, comfort: .5 }, nap: { energy: .8, comfort: .4 },
  swim: { fresh: 1 }, bath: { fresh: .95, comfort: .5 }, wash: { fresh: .85 }, chat: { social: 1 }, phone: { social: .55 }, drink: { social: .7 }, dance: { social: .85 },
  sit: { comfort: 1 }, lounge: { comfort: .8 }, read: { comfort: .6 }, stroll: { social: .3 }, lie: { comfort: .8, energy: .3 },
};
const WEIGHT = { food: 3, energy: 3, fresh: 2, social: 1.8, comfort: 1.2 };
const urg = v => (v >= 72 ? 0 : ((72 - v) / 72) ** 2 * (v < 25 ? 1 + (25 - v) / 25 : 1)); // and desperate below a quarter

export function makeNeeds(G) {
  const { world, clock } = G, cfg = world.roles?.needs || {}, map = world.map.id;
  let PL = null; const people = () => (PL ||= Object.values(G.people)); // the same people all game
  const T = p => (p._traits ||= new Set(p.def.personality || []));
  const S = () => (G.state.life ||= {});
  const wx = () => G.state.weather || 'clear';
  const wetWx = w => w === 'rain' || w === 'storm' || w === 'snow';
  const season = () => clock.season();
  const isOpen = (pl, h) => !pl?.open || (h >= pl.open[0] && h < pl.open[1]) || (h + 24 >= pl.open[0] && h + 24 < pl.open[1]);
  const placeOf = id => (id === 'party' ? G.places[G.partyPlace()] : G.places[id]);
  const outdoorPlace = id => { if (id === 'home' || String(id).startsWith('visit:')) return false; const pl = placeOf(id); return !!pl && pl.scene === map; };
  const isJob = r => WORK.has(r.act) && !(r.act === 'cook' && r.place === 'home');
  const sick = p => !T(p).has('workaholic') && strHash(p.id + ':sick:' + clock.dayIndex()) % 100 < (T(p).has('lazy') ? 12 : 5);
  const rich = p => (p.money || 0) > 3000;

  // ---- where things are (outdoor tile coordinates), to weigh how far someone would have to go ----
  const posCache = {};
  function placePos(id) {
    if (posCache[id]) return posCache[id]; const pl = G.places[id]; if (!pl) return null; const sc = G.scene(pl.scene); if (!sc) return null;
    let s = pl.spots.find(s => Array.isArray(s)); if (!s) { const sp = sc.spots[pl.spots[0]]; s = sp || [1, 1]; }
    return (posCache[id] = G.outdoorPos({ scene: pl.scene, x: centre(s[0]), y: centre(s[1]) + 4 }) || [90, 50]);
  }
  const homePos = p => { const k = 'home:' + p.def.home?.scene; if (posCache[k]) return posCache[k]; const sc = p.def.home?.scene; return (posCache[k] = (sc && G.outdoorPos({ scene: sc, x: 0, y: 0 })) || [90, 50]); };
  const travel = (from, to) => (!from || !to ? -.2 : -Math.min(.7, Math.hypot(from[0] - to[0], from[1] - to[1]) / 140 + .05));

  // ---- the needs themselves: start, save, run down, fill up ----
  function init() {
    const s = S(); s.n ||= {}; s.base ||= {};
    for (const p of people()) {
      const n = s.n[p.id], h = strHash(p.id);
      if (n) { p.food = n[0]; p.fresh = n[1]; p.social = n[2]; p.comfort = n[3]; }
      else { p.food ??= 48 + h % 42; p.fresh ??= 58 + (h >>> 6) % 38; p.social = 40 + (h >>> 11) % 50; p.comfort = 55 + (h >>> 16) % 40; }
      s.base[p.id] ??= Math.round(p.money || 0);
    }
    s.t ??= clock.time; s.day ??= clock.dayIndex();
  }
  function store() { const s = S(); for (const p of people()) s.n[p.id] = [Math.round(p.food ?? 70), Math.round(p.fresh ?? 70), Math.round(p.social ?? 60), Math.round(p.comfort ?? 70)]; }

  function apply(p, hrs, act, there, pose, company, hour) {
    const tr = T(p), heat = wx() === 'heat', night = hour >= 20 || hour < 4;
    if (act === 'sleep' && there) {
      p.energy = clamp(p.energy + (tr.has('early_riser') ? 16 : 14) * hrs, 0, 100); p.food = clamp(p.food - 2 * hrs, 0, 100); p.fresh = clamp(p.fresh - 1.5 * hrs, 0, 100); p.comfort = clamp(p.comfort + 10 * hrs, 0, 100);
    } else {
      const ek = night ? (tr.has('night_owl') ? .6 : tr.has('early_riser') ? 1.3 : 1) : 1, sk = tr.has('loner') ? .5 : tr.has('social_butterfly') || tr.has('party_animal') ? 1.5 : 1;
      p.food = clamp(p.food - 6.6 * hrs, 0, 100); p.fresh = clamp(p.fresh - 4.5 * hrs * (heat ? 1.3 : 1) * (p.wet ? .5 : 1), 0, 100);
      p.energy = clamp(p.energy - 4.5 * ek * hrs, 0, 100); p.social = clamp(p.social - 4 * sk * hrs + Math.min(3, company) * 5 * hrs, 0, 100);
      p.comfort = clamp(p.comfort + (pose === 'sit' || pose === 'lie' ? 0 : -3) * hrs, 0, 100);
      const g = there && GAIN[act]; if (g) for (const k in g) if (k !== 'mood') p[k] = clamp((p[k] ?? 60) + g[k] * hrs, 0, 100);
      if (there && (pose === 'sit' || pose === 'lie') && !(g && g.comfort)) p.comfort = clamp(p.comfort + 18 * hrs, 0, 100);
    }
    const avg = (p.food + p.fresh + p.energy + p.social + p.comfort) / 5, target = 22 + avg * .6 + (wetWx(wx()) && tr.has('outdoorsy') ? -6 : 0);
    p.mood = clamp(p.mood + (target - p.mood) * Math.min(1, .25 * hrs) + ((there && GAIN[act]?.mood) || 0) * hrs * .5, 0, 100);
  }

  // every few game minutes: everyone's needs move with what they're doing, and with who's around them
  let acc = 0;
  function tick(minutes) {
    if (!(minutes > 0)) return; const s = S();
    if (minutes >= 30) { catchUp(); return; }
    acc += minutes; if (acc < 5) return; const hrs = acc / 60; acc = 0; s.t = clock.time;
    const all = people().filter(p => !p.playing), h = clock.hour(), byScene = {};
    for (const p of all) if (p.scene && !p.moving) (byScene[p.scene] ||= []).push(p);
    for (const p of all) {
      const g = p.goal, there = !!g && p.scene === g.scene && !p.moving && !p.route?.length;
      let company = 0; const here = p.scene && byScene[p.scene]; if (here && here.length > 1) for (const q of here) if (q !== p && Math.abs(q.x - p.x) < 100 && Math.abs(q.y - p.y) < 80) { company++; if (company >= 3) break; }
      apply(p, hrs, g?.act || 'stand', there, p.pose, company, h);
    }
    if (clock.dayIndex() !== s.day) { s.day = clock.dayIndex(); payday(); }
    seen(); dine(all); store();
  }
  // where the one you play has been today (so nobody asks "have you been to Le Bleu yet?" of someone just back from it)
  function seen() { const s = S(), me = G.me(); if (!me?.scene) return; if (s.today?.d !== clock.dayIndex()) s.today = { d: clock.dayIndex(), s: {}, p: {} }; s.today.s[me.scene] = 1;
    if (G.scene(me.scene)?.outdoor) { const tx = me.x / TS, ty = me.y / TS; for (const pl of world.places) { if (pl.scene !== me.scene) continue; const sp = pl.spots.find(x => Array.isArray(x)); if (sp && Math.abs(sp[0] - tx) < 10 && Math.abs(sp[1] - ty) < 7) s.today.p[pl.id] = 1; } } }
  const beenToday = pl => { const t = S().today; if (!t || t.d !== clock.dayIndex()) return false; return (pl.scenes || []).some(x => t.s[x]) || (pl.places || []).some(x => t.p[x]); };
  // someone sat down to eat at a restaurant orders, through the venue (a waiter on screen, simply fed and billed off it)
  function dine(all) { if (!G.venues?.order) return; for (const p of all) { const g = p.goal; if (!g || g.dined || !g.seated || p.scene !== g.scene || p.moving || p.hold) continue; g.dined = 1; try { G.venues.order(p); } catch (e) { console.warn('order', e); } } }
  // a skip (sleep, waiting, a blackout): live the missing hours by habit, half an hour at a time
  function catchUp() {
    const s = S(), from = s.t ?? clock.time, gap = clock.time - from; if (gap < 30) return; s.t = clock.time;
    const steps = Math.min(96, Math.floor(gap / 30)), save = G.state.time;
    for (let i = steps; i > 0; i--) { G.state.time = save - i * 30; const h = clock.hour();
      for (const p of people()) { if (p.playing) continue; const r = (G.routineNow ? G.routineNow(p) : routineNow(p, clock)); apply(p, .5, r.act === 'party' ? 'dance' : r.act === 'dress' ? 'wash' : r.act, true, /* SENSE: getting dressed is when they wash: after a skip the whole town doesn't run a bath at once */ r.act === 'sleep' ? 'sleep' : ['sit', 'eat', 'read', 'lounge'].includes(r.act) ? 'sit' : 'stand', r.place === 'home' ? 0 : 2, h); } }
    G.state.time = save; for (const p of people()) if (!p.playing) p.mind = null;
    if (clock.dayIndex() !== s.day) { s.day = clock.dayIndex(); payday(); }
    store();
  }
  // a little money comes in for everyone each day (wages, allowances, the trust), never more than they started with
  function payday() { const s = S(); for (const p of people()) { if (p.playing) continue; const b = s.base[p.id] || 0; if (p.money < b) p.money = Math.min(b, p.money + Math.max(25, b * .06)); } }

  // ---- choosing: the habit, or something they need or want more ----
  const IN = (h, a, b) => (a <= b ? h >= a && h < b : h >= a || h < b);
  const whenOk = (w, h) => w === 'any' ? IN(h, 8, 23) : w === 'day' ? IN(h, 9, 19) : w === 'morning' ? IN(h, 6.5, 11) : w === 'evening' ? IN(h, 17.5, 22.5) : w === 'late' ? IN(h, 22, 3.5) : w === 'sunday' ? clock.weekday() === 'sun' && IN(h, 9, 12.5) : true;
  // does this make sense now? 0 = fine, a negative number = less so, -99 = never (a closed restaurant, the sea in winter)
  function sense(p, place, act, job) {
    const h = clock.hour(), w = wx(), se = season(), pid = place === 'party' ? G.partyPlace() : place, pl = G.places[pid], out = outdoorPlace(pid), tr = T(p);
    let s = 0;
    if (pl && !job && !isOpen(pl, h) && act !== 'sleep') return -99;
    const water = act === 'swim' || act === 'lifeguard' || (cfg.sea || []).includes(pid) || pid in (cfg.pools || {});
    if (water && out && (act === 'swim' || act === 'lifeguard' || act === 'lounge')) { if (se === 'winter' || (se !== 'summer' && w !== 'heat')) return -99; if (w === 'storm') return -99; }
    if (act === 'swim' && out && (w === 'rain' || w === 'snow')) s -= 1; // nobody wants a swim in the rain
    if (act === 'swim' && out && !IN(h, 6, 21)) s -= tr.has('night_owl') || tr.has('party_animal') ? .4 : 1.4; // a night swim is for the wild ones
    if (out) {
      if (w === 'storm') s -= job ? 2.6 : 3.6; else if (w === 'rain') s -= job ? .6 : 1.9; else if (w === 'snow') s -= job ? .3 : tr.has('outdoorsy') ? .4 : 1.1; else if (w === 'fog') s -= .2;
      if (w === 'wind' && (cfg.beachy || []).includes(pid)) s -= .5; if (w === 'wind' && act === 'sail') s += .4;
      if ((cfg.beachy || []).includes(pid) && !water && (act === 'lounge' || act === 'sit')) s -= se === 'summer' ? 0 : se === 'winter' ? 2.6 : 1.1;
      if (w === 'heat' && IN(h, 11, 17)) s += (cfg.cool || []).includes(pid) ? .4 : -.35;
    }
    if (w === 'heat' && !out && (cfg.cool || []).includes(pid)) s += .5;
    return s;
  }
  // how much it does for what they need
  const fills = (p, act, k = 1) => { const g = GIVES[act]; if (!g) return 0; let s = 0; for (const n in g) s += WEIGHT[n] * urg(p[n] ?? 60) * g[n] * k; return s; };
  const jitter = (p, key) => (strHash(p.id + key + Math.floor(clock.time / 120)) % 100) / 100 * .3 - .15;

  function choose(p) {
    if (p.playing || p.extra) return null;
    if (clock.time - (S().t ?? clock.time) >= 30) catchUp();
    const now = clock.time, h = clock.hour(), habit = (G.routineNow ? G.routineNow(p) : routineNow(p, clock)), hk = habit.place + ':' + habit.act, w = wx(), m = p.mind;
    if (m && m.hk === hk && m.wx === w && now < m.until && !(now - m.at > 10 && unmet(p, m))) return m.r;
    const tr = T(p), has = t => tr.has(t), from = G.outdoorPos(p) || homePos(p), opts = [];
    const add = (r, s, why) => { if (s > -50) opts.push({ r, s: s + (m && m.key === r.place + ':' + r.act ? .25 : 0), why, key: r.place + ':' + r.act }); };
    const atHome = p.scene && p.scene === p.def.home?.scene;
    // the habit
    const job = isJob(habit), idleHome = habit.place === 'home' && !['sleep', 'dress'].includes(habit.act); let hs = idleHome ? 1.15 : 1.5, hw = { kind: 'habit' };
    if (job) { if (has('workaholic')) hs = 9; else if ((G.own?.mustNow?.(p) || (habit.act === 'work' && G.venues?.isStaffPlace?.(habit.place))) && !sick(p)) hs = 7; /* DUTIES: a duty someone expects of them holds harder than a swim */ else if (sick(p)) { hs = .1; hw = { kind: 'sick' }; } else hs = 4.2; if (hw.kind !== 'sick') hw = { kind: 'job' }; }
    else if (habit.act === 'sleep') { hs = 1.4 + 3.2 * urg(p.energy) + night(p, h); hw = { kind: 'sleep' }; }
    else if (habit.act === 'dress') hs = 2.4;
    else hs += fills(p, habit.act === 'party' ? 'dance' : habit.act, .8);
    if (habit.place === 'party' || (habit.place === G.partyPlace() && h >= 20)) hs += partyPull(p) * .6;
    const hsense = sense(p, habit.place, habit.act, job); hs += hsense;
    if ((habit.act === 'eat' || habit.act === 'treat') && G.places[habit.place] && !seatFree(habit.place, p)) hs -= 2; // the usual place is full tonight
    add(habit, hs, hw);
    // hungry: home, or out (open, affordable, to their taste)
    if (p.food < 72) {
      add({ place: 'home', act: 'eat' }, fills(p, 'eat', .9) + (has('homebody') ? .35 : 0) + (has('foodie') ? .1 : 0) + (rich(p) ? -.1 : .25) + (atHome ? .2 : travel(from, homePos(p))) + jitter(p, 'he'), { kind: 'need', need: 'food', place: 'home' });
      for (const [id, e] of Object.entries(cfg.eat || {})) { const pl = G.places[id]; if (!pl || (p.money || 0) < e.cost * 1.5 || !seatFree(id, p)) continue; const tg = e.tags || [], late = h >= 22 || h < 5;
        if (tg.includes('treat') && p.food > 45 && !(w === 'heat')) continue;
        let s = fills(p, 'eat', e.k) + (has('foodie') ? .45 : 0) + (has('snob') && tg.includes('smart') ? .35 : 0) + (has('snob') && tg.includes('cheap') && !late ? -.6 : 0) + (tg.includes('late') && late ? .45 : 0) + (tg.includes('morning') && h < 11 ? .25 : 0) + (tg.includes('dinner') && h >= 18 ? .3 : 0)
          + (tg.includes('treat') && w === 'heat' ? .6 : 0) + (has('social_butterfly') || has('gossip') ? .15 : 0) + (has('homebody') ? -.25 : 0) + (rich(p) ? .1 : e.cost > 40 ? -.4 : 0) + travel(from, placePos(id)) + sense(p, id, 'eat') + jitter(p, id);
        add({ place: id, act: tg.includes('treat') ? 'treat' : 'eat' }, s, { kind: 'need', need: 'food', place: id, cost: e.cost }); }
    }
    // tired: bed (at night a strong pull), a nap, a doze on the sand
    if (p.energy < 60 || night(p, h) > 0) {
      const nt = night(p, h); add({ place: 'home', act: nt > 0 ? 'sleep' : 'nap' }, fills(p, 'sleep', nt > 0 ? 1 : .8) + nt + (has('lazy') ? .4 : 0) + (atHome ? .2 : travel(from, homePos(p))) - (nt > 0 ? 0 : .35), { kind: 'need', need: 'energy', place: 'home' });
      if (cfg.doze && nt <= 0 && IN(h, 10, 18)) add({ place: cfg.doze, act: 'lounge' }, fills(p, 'nap', .5) + (has('outdoorsy') ? .3 : 0) + travel(from, placePos(cfg.doze)) + sense(p, cfg.doze, 'lounge'), { kind: 'need', need: 'energy', place: cfg.doze });
    }
    // salty, sticky, hot: the sea, a pool that's theirs, a bath at home
    if (p.fresh < 66 || w === 'heat') {
      const k = w === 'heat' ? .45 : 0;
      for (const id of cfg.sea || []) if (roomIn(id, p)) add({ place: id, act: 'swim' }, fills(p, 'swim') + k + (has('sporty') ? .4 : 0) + (has('outdoorsy') ? .3 : 0) + travel(from, placePos(id)) + sense(p, id, 'swim') + jitter(p, id), { kind: w === 'heat' ? 'heat' : 'need', need: 'fresh', place: id });
      for (const [id, who] of Object.entries(cfg.pools || {})) { if (!(who === 'club' ? rich(p) && (p.def.age || 30) < 62 : who.includes(p.def.home?.scene)) || !roomIn(id, p)) continue;
        add({ place: id, act: 'swim' }, fills(p, 'swim') + k + .2 + (has('sporty') ? .4 : 0) + travel(from, placePos(id)) + sense(p, id, 'swim') + jitter(p, id), { kind: w === 'heat' ? 'heat' : 'need', need: 'fresh', place: id }); }
      const tub = homeHas(p, 'tub'); add({ place: 'home', act: tub ? 'bath' : 'wash' }, fills(p, 'bath', .9) + (has('homebody') || has('vain') ? .25 : 0) + (atHome ? .2 : travel(from, homePos(p))) + jitter(p, 'bath'), { kind: 'need', need: 'fresh', place: 'home' });
    }
    // lonely, bored: where the people are, a friend's house, the telephone
    if (p.social < 66) {
      const base = (has('social_butterfly') ? .5 : 0) + (has('gossip') ? .25 : 0) - (has('loner') ? .6 : 0) - (has('homebody') ? .3 : 0);
      for (const id of cfg.social || []) add({ place: id, act: ['le_bleu', 'dune_club_bar'].includes(id) ? 'drink' : id === 'cafe_lila' || id === 'dots_diner' ? 'sit' : 'stroll' }, fills(p, 'drink', .75) + base + travel(from, placePos(id)) + sense(p, id, 'drink') + jitter(p, id), { kind: 'need', need: 'social', place: id });
      if (IN(h, 10, 22.5)) for (const f of friends(p)) add({ place: 'visit:' + f.id, act: 'chat' }, fills(p, 'chat', .95) + (has('kind') ? .1 : 0) + (f.partner ? (has('romantic') ? .7 : .35) : 0) + travel(from, homePos(f)) + jitter(p, f.id), { kind: 'need', need: 'social', place: 'visit', who: f.id });
      if (homeHas(p, 'telephone') && IN(h, 9, 23)) { const f = friends(p)[0] || bestFriend(p); if (f) add({ place: 'home', act: 'phone' }, fills(p, 'phone') + (has('homebody') ? .35 : 0) + (has('loner') ? .2 : 0) + (atHome ? .2 : travel(from, homePos(p)) - .2), { kind: 'need', need: 'social', place: 'home', who: f.id }); }
    }
    // sore feet: somewhere soft
    if (p.comfort < 45) add({ place: 'home', act: 'sit' }, fills(p, 'sit') + (has('homebody') ? .3 : 0) + (atHome ? .25 : travel(from, homePos(p))), { kind: 'need', need: 'comfort', place: 'home' });
    // the night's party
    const sp = specialToday(); if (h >= (sp ? Math.min(20.5, (sp.from || 19) - .5) : 20.5) || h < 2.5) add({ place: 'party', act: 'dance' }, .3 + partyPull(p) + fills(p, 'dance', .6) + (sp ? fills(p, 'eat', .8) : 0) - (sp ? 1 : 1.5) * urg(p.energy) + sense(p, 'party', 'dance'), { kind: 'party', place: G.partyPlace() }); // a set piece feeds its guests
    // a free hour, spent the way they like
    for (const t of tr) for (const [place, act, when] of cfg.pastimes?.[t] || []) { if (!whenOk(when, h)) continue; const id = place === 'home' ? null : place; if (id && !G.places[id]) continue;
      add({ place, act }, .85 + (60 - p.mood) / 120 + fills(p, act, .5) + (id ? travel(from, placePos(id)) + sense(p, id, act) : atHome ? .15 : travel(from, homePos(p))) + jitter(p, t + place), { kind: 'pastime', trait: t, place: place === 'home' ? 'home' : place }); }
    // the best of them
    if (!opts.length) return habit; /* nothing scored at all (a long time skip, an odd hour): keep to the habit */
    let best = opts[0]; for (const o of opts) if (o.s > best.s) best = o;
    if (best.r !== habit && hsense < -1 && !outdoorPlace(best.r.place)) best.why = { ...best.why, kind: best.why.kind === 'need' || best.why.kind === 'pastime' ? 'weather' : best.why.kind, was: best.why.kind };
    const r = best.r === habit ? habit : { ...best.r };
    const dur = { eat: 45, treat: 25, cook: 40, sleep: 90, nap: 80, swim: 45, bath: 35, wash: 20, chat: 100, phone: 25, dance: 150 }[r.act] || (best.r === habit ? 40 : 75);
    if (best.why.cost && m?.key !== best.key && !G.venues?.seatFor) p.money = Math.max(0, (p.money || 0) - best.why.cost);
    p.mind = { r, why: best.why, key: best.key, hk, wx: w, at: now, until: now + dur, s: best.s };
    return r;
  }
  // is there a chair for them (a restaurant seats you: nobody eats standing in the dining room)
  function seatFree(id, p) { const V = G.venues, d = V?.byId?.[id]; if (d && d.type === 'menu') { try { return V.freeSeats(d).some(s => !s.standing); } catch (e) { return true; } }
    const pl = G.places[id]; if (!pl || (p._full?.[id] || 0) > clock.time) return false;
    const seats = pl.spots.filter(s => typeof s === 'string' || ['sit', 'lie'].includes(s[2])).length, busy = people().filter(q => q !== p && q.goal?.place === id && ['sit', 'lie'].includes(q.goal.pose)).length;
    return busy < seats; }
  // room in the water (a pool holds as many as its spots)
  const roomIn = (id, p) => { const pl = G.places[id]; return !!pl && people().filter(q => q !== p && q.goal?.place === id).length < pl.spots.length; };
  // a need gone desperate that their current choice does nothing about
  function unmet(p, m) { if (m.why.kind === 'job' && T(p).has('workaholic')) return false; const n = m.why.need; return (p.food < 14 && n !== 'food') || (p.energy < 10 && n !== 'energy' && m.why.kind !== 'sleep'); }
  // bedtime: a pull home to bed late at night, earlier for early risers, later for night owls
  function night(p, h) { const tr = T(p), [a, b] = tr.has('night_owl') ? [2.5, 10] : tr.has('early_riser') ? [22, 5.5] : [23.5, 7]; if (!IN(h, a, b)) return tr.has('early_riser') && IN(h, 5.5, 8) ? -1.4 : 0; return 1.3 + (IN(h, (a + 1.5) % 24, b) ? .8 : 0); }
  function partyPull(p) { const tr = T(p); let s = (tr.has('party_animal') ? 1.4 : 0) + (tr.has('social_butterfly') ? .6 : 0) + (tr.has('flirt') ? .3 : 0) + (tr.has('night_owl') ? .3 : 0) - (tr.has('homebody') ? .8 : 0) - (tr.has('early_riser') ? .6 : 0) - (tr.has('loner') ? .7 : 0) - ((p.def.age || 30) > 60 ? .8 : 0);
    const sp = specialToday(); if (sp && clock.hour() >= (sp.from || 19) - 1) s += p.core ? 4.2 : .9; return s; } // the whole cast turns up to a set piece
  // tonight's set piece (the regatta, the White Party...), if there is one
  const specialToday = () => (world.events.special || []).find(s => s.dayOfSeason === clock.dayOfSeason() && (!s.season || s.season === season()));
  function friends(p) { const A = G.state.rel?.[p.id] || {}, out = [];
    for (const id in A) { const R = A[id], q = G.people[id]; if (!q || q.playing || !(R.f >= 30 || R.dating || R.lovers)) continue; if (!q.scene || q.scene !== q.def.home?.scene || q.goal?.act === 'sleep' || q.goal?.place !== 'home') continue; out.push({ id, f: R.f, partner: !!(R.dating || R.lovers || R.engaged) }); }
    return out.sort((a, b) => b.f - a.f).slice(0, 3).map(o => ({ ...o, def: G.people[o.id].def })); }
  function bestFriend(p) { const A = G.state.rel?.[p.id] || {}; let best = null; for (const id in A) if (G.people[id] && !G.people[id].playing && A[id].f >= 30 && (!best || A[id].f > A[best].f)) best = id; return best ? { id: best } : null; }

  // ---- using the world: the piano, the stove, the easel, the tub, an armchair, a pool ----
  const USE = { // act -> the furniture it uses, the pose and which way they face
    piano: { t: ['piano'], pose: 'sit', face: 'up' }, music: { t: ['record_player', 'radio', 'jukebox'], pose: 'use', face: 'up' },
    read: { t: ['armchair', 'chaise', 'sofa'], pose: 'sit', seat: 1 }, cook: { t: ['stove'], pose: 'use', face: 'up' }, paint: { t: ['easel'], pose: 'use', face: 'up' },
    warm: { t: ['fireplace'], pose: 'use', face: 'up' }, phone: { t: ['telephone'], pose: 'use', face: 'down' }, write: { t: ['desk'], pose: 'sit', face: 'up' },
    bath: { t: ['tub'], pose: 'swim' }, wash: { t: ['basin'], pose: 'use', face: 'up' }, barre: { t: ['barre'], pose: 'use', face: 'up' }, sit: { t: ['sofa', 'armchair', 'chaise'], pose: 'sit', seat: 1 },
    drink: { t: ['sofa', 'armchair'], pose: 'sit', seat: 1 },
  };
  const ALLT = new Set(Object.values(USE).flatMap(u => u.t));
  function usesIn(sc) {
    if (sc._uses) return sc._uses; const out = [];
    for (const o of sc.objects) { if (o.kind !== 'furniture' || !ALLT.has(o.t)) continue; const f = o.f, w = f.w || 1, d = f.d || 1, seat = ['sofa', 'armchair', 'chaise'].includes(o.t);
      let x, y, face; if (seat && ['up', 'left', 'right'].includes(f.facing)) { x = f.x + Math.floor(w / 2); y = f.y + d - 1; face = f.facing; }
      else { const ring = []; for (let yy = f.y - 1; yy <= f.y + d; yy++) for (let xx = f.x - 1; xx <= f.x + w; xx++) if ((yy === f.y - 1 || yy === f.y + d || xx === f.x - 1 || xx === f.x + w) && sc.solid[yy]?.[xx] === false) ring.push([xx, yy, Math.abs(yy - (f.y + d)) * 2 + Math.abs(xx + .5 - (f.x + w / 2))]);
        ring.sort((a, b) => a[2] - b[2]); if (!ring[0]) continue; [x, y] = ring[0]; face = seat ? 'down' : y < f.y ? 'down' : x < f.x ? 'right' : x >= f.x + w ? 'left' : 'up'; }
      out.push({ t: o.t, key: o.key || o.id || `${o.t}@${f.x},${f.y}`, x, y, face, cx: (f.x + w / 2) * TS, f }); }
    return (sc._uses = out);
  }
  const homeScenes = p => { const id = p.def.home?.scene, sc = G.scene(id); if (!sc) return []; const b = sc.home?.building; return b ? world.homes.filter(h => h.building === b).map(h => h.id) : [id]; };
  function homeHas(p, t) { return homeScenes(p).some(id => { const sc = G.scene(id); return sc && usesIn(sc).some(u => u.t === t); }); }
  const taken = new Map(); // scene:key -> person
  const release = p => { if (p._use) { if (taken.get(p._use) === p.id) taken.delete(p._use); p._use = null; } };
  // turn an idle hour into doing something with what's there
  function hobby(p, act, place) {
    const tr = T(p), k = strHash(p.id + ':' + Math.floor(clock.time / 90)) % 100, se = season();
    if (act === 'eat' && place === 'home') return tr.has('foodie') || tr.has('homebody') || k < 50 ? 'cook' : null;
    if ((act === 'work' || act === 'study') && place === 'home') return 'write'; // DUTIES: studying at home is at the desk too
    if (act === 'music' || act === 'paint' || act === 'read' || act === 'bath' || act === 'wash' || act === 'phone' || act === 'cook' || (act === 'write' && place === 'home')) /* DUTIES: writing at home is at the desk (the week's menus, the poems) */ return act === 'music' && (tr.has('musical') || k < 40) ? 'piano' : act;
    if (!IDLE.has(act)) return null;
    const L = [];
    if (tr.has('musical')) L.push('piano', 'piano', 'music'); if (tr.has('artistic')) L.push('paint', 'write'); if (tr.has('bookworm')) L.push('read', 'read');
    if (tr.has('romantic') || tr.has('night_owl')) L.push('music'); if (tr.has('sporty')) L.push('barre'); if (tr.has('homebody')) L.push('sit', 'read');
    if (se === 'winter' || se === 'autumn') L.push('warm', 'warm'); if (act === 'drink') L.unshift('drink', 'drink');
    L.push('sit', 'read'); if (k < 25) return null; // now and then they just stand about
    return L[k % L.length];
  }
  function useWorld(p, g, r) {
    release(p); if (!g || p.playing) return null;
    if ((r.act === 'eat' || r.act === 'treat' || r.act === 'drink') && g.place && G.places[g.place] && G.venues?.seatFor) { const s = G.venues.seatFor(p, g.place); if (s) return { ...s, act: r.act === 'treat' ? 'treat' : s.act, seated: 1 }; } // a table at the restaurant
    const sc0 = G.scene(g.scene);
    if ((r.act === 'eat' || r.act === 'treat') && g.pose === 'stand' && G.places[g.place] && G.places[g.place].spots.some(s => typeof s === 'string' || s[2] === 'sit')) { // no chair left: somewhere else, soon
      (p._full ||= {})[g.place] = clock.time + 60; if (p.mind) p.mind.until = clock.time + 2; }
    if (sc0?.outdoor) return laps(p, g, r);
    const home = g.place === 'home', want = hobby(p, r.act, home ? 'home' : g.place); if (!want || !USE[want]) return null;
    if (!home && !['piano', 'read', 'sit', 'drink', 'warm', 'music'].includes(want)) return null; // in someone else's place: only what a guest would do
    if (!home && want === 'piano' && !T(p).has('musical')) return null;
    const scenes = home ? homeScenes(p) : [g.scene], U = USE[want], occ = new Set(people().filter(q => q !== p && q.goal).map(q => q.goal.scene + ':' + q.goal.x + ',' + q.goal.y));
    const cands = []; for (const id of scenes) { const sc = G.scene(id); if (!sc) continue; for (const u of usesIn(sc)) if (U.t.includes(u.t) && !taken.has(id + ':' + u.key) && !occ.has(id + ':' + u.x + ',' + u.y)) cands.push([id, u]); }
    if (!cands.length) return null;
    // prefer the scene they're meant to be in, then their own favourite
    cands.sort((a, b) => (a[0] === g.scene ? 0 : 1) - (b[0] === g.scene ? 0 : 1) || strHash(p.id + a[1].key) % 97 - strHash(p.id + b[1].key) % 97);
    const [sid, u] = cands[0]; p._use = sid + ':' + u.key; taken.set(p._use, p.id);
    const act = want === 'sit' ? (r.act === 'drink' ? 'drink' : 'sit') : want;
    const out = { scene: sid, x: u.x, y: u.y, pose: U.pose, face: U.seat || U.face !== 'down' ? u.face : 'down', place: g.place, act, use: u.t };
    if (want === 'bath') { out.ox = u.cx - centre(u.x); out.face = 'down'; }
    return out;
  }
  // swimming lengths in a pool: how far the water runs either side
  function laps(p, g, r) {
    if (g.pose !== 'swim' || r.act !== 'swim' || !(g.place in (cfg.pools || {}))) return null; if (!(T(p).has('sporty') || strHash(p.id) % 2)) return null;
    const sc = G.scene(g.scene), row = sc.ground[g.y]; if (!row) return null; let a = g.x, b = g.x; while (GROUND[row[a - 1]]?.swim && g.x - a < 6) a--; while (GROUND[row[b + 1]]?.swim && b - g.x < 6) b++;
    if (b - a < 2) return null; return { ...g, act: 'laps', lap: [(a - g.x) * TS + 6, (b - g.x) * TS - 6] };
  }

  // ---- what they're thinking: for the cast card and for talking ----
  const NAT = () => world.lines?.nature || {};
  const placeName = id => id === 'home' ? 'home' : String(id).startsWith('visit') ? 'a friend\'s' : G.places[id]?.name || String(id || '').replace(/_/g, ' ');
  function wants(p) {
    if (p.playing || !p.goal) return null; if (!p.hold) { const dt = G.own?.doingOf?.(p); if (dt) return dt; } /* DUTIES: on duty, in the duty's words ("At the law office until 6") */ const g = p.goal, m = p.mind || { why: { kind: 'habit' }, r: { place: g.place } }; // held by a scene or a waiter: say what they're doing
    const w = m.why || {}, act = g.act, N = NAT().mind || {}, who = w.who ? G.people[w.who]?.short : '', their = p.sex === 'm' ? 'his' : 'her';
    const vars = { place: placeName(w.place || m.r.place), who, their, trait: (NAT().names?.[w.trait] || w.trait || '').toLowerCase(), act };
    let k;
    if (p.hold) k = 'scene'; else if (act === 'sleep' && p.pose === 'sleep') k = 'asleep';
    else if (w.kind === 'sick') k = 'sick'; else if (w.kind === 'job') k = 'job'; else if (w.kind === 'weather') k = 'weather'; else if (w.kind === 'heat') k = 'heat'; else if (w.kind === 'party') k = 'party';
    else if (w.kind === 'need') k = w.need + (w.place === 'home' ? (act === 'bath' ? '_bath' : act === 'phone' ? '_phone' : act === 'nap' ? '_nap' : '_home') : w.place === 'visit' ? '_visit' : '');
    else if (w.kind === 'pastime') k = 'use_' + act; else k = 'use_' + act;
    const L = N[k] || (k.startsWith('use_') ? null : N[k.split('_')[0]]) || N[w.kind] || N.habit; if (!L) return null;
    const line = Array.isArray(L) ? L[strHash(p.id + k) % L.length] : L; vars.place = String(vars.place || '').replace(/^The /, 'the ');
    return line.replace(/\{(\w+)\}/g, (s, v) => vars[v] ?? s).replace(/(^|[.!?]\s+)the /g, (s, a) => a + 'The '); // SENSE: "Starving, and the Linden Hill Club is open" (a place's name mid-sentence), "The" again where a sentence starts with it
  }
  // in their own words, now and then, when you talk to them
  function say(p, vars) {
    const m = p.mind, w = m?.why; if (!w) return null; const S2 = NAT().say || {}; let k = null;
    if (w.kind === 'need') k = w.need; else if (w.kind === 'sick') k = 'sick'; else if (w.kind === 'party') k = 'party'; else if (w.kind === 'weather') k = 'weather'; else if (w.kind === 'heat') k = 'heat';
    const L = k && S2[k]; if (!L || !L.length) return null;
    return L[Math.floor(Math.random() * L.length)].replace(/\{(\w+)\}/g, (s, v) => ({ ...vars, place: placeName(w.place || m.r.place), who: w.who ? G.people[w.who]?.short : 'someone' })[v] ?? s);
  }
  const traitsOf = p => (p.def.personality || []).map(t => NAT().names?.[t] || t.replace(/_/g, ' '));

  // for testing and the cheats: have someone go and do something now, for a while
  function force(p, place, act, mins = 90, why = { kind: 'pastime' }) { if (typeof p === 'string') p = G.people[p]; if (!p) return; const r = { place, act }, hb = (G.routineNow ? G.routineNow(p) : routineNow(p, clock));
    p.mind = { r, why: { ...why, place }, key: place + ':' + act, hk: hb.place + ':' + hb.act, wx: wx(), at: clock.time, until: clock.time + mins, s: 99 }; p.goalKey = null; G.life.decide(p, true); }

  init();
  return { force, tick, choose, useWorld, release, wants, say, traitsOf, catchUp, store, T, sense, beenToday, seatFree, sick }; // DUTIES: sick, for a duty missed through illness
}
