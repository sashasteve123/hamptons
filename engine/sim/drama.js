// The summer's drama: what pulls you through the season instead of leaving you to wander.
//  - an opening: a short scene when a new game starts, an invitation for tonight, a first thread to pull
//  - a calendar of set pieces (the White Party, the regatta, the Fourth...): an invitation the morning before,
//    a dress code, the night itself as tonight's party, and beats during it (a toast, the fireworks)
//  - scenes between other people that you stumble on (vignettes): two of them, somewhere, at an hour; you
//    watch it happen (the camera leans in), and afterwards it's gossip, a grudge, a secret you now share
//  - whispers: unsigned notes that arrive on certain days (they only ever point; nothing is ever solved)
//  - dress codes: what you're wearing is noticed, for better or worse
//  - ambitions: each of the cast wants something, in steps, and the game notices when you take one
//  - TOWN: `stage(v, opts)` plays any scene the same way (sim/town.js uses it for other people's ups and downs and
//    for scenes at parties): a beat can be a line, an action ({ do }), or a pause for you to step in ({ choose })
// All of it is data (world.drama, see data/SCHEMA.md); this file is world-agnostic.
import { TS, clamp, pick, hash } from '../core/util.js';
import { dress } from './people.js'; // SENSE: dressed for the scene

export function makeDrama(G) {
  const { world, clock, state } = G, D = world.drama || {}, now = () => performance.now();
  const S = () => (state.drama ||= { seen: {}, sent: {}, beats: {}, steps: {}, last: 0, coded: {} });
  const fill = (t, v = {}) => String(t || '').replace(/\{(\w+)\}/g, (_, k) => v[k] ?? `{${k}}`);
  const P = id => G.people[id], me = () => G.me();
  const placeScene = id => world.places.find(p => p.id === id)?.scene;
  const spotsOf = (id, sc) => (world.places.find(p => p.id === id)?.spots || []).map(s => Array.isArray(s) ? s : sc?.spots?.[s]).filter(Boolean);
  const hourIn = ([a, b]) => { let h = clock.hour(); if (b > 24 && h < b - 24) h += 24; return h >= a && h <= b; };
  const dayOk = v => !v.days || v.days.includes(clock.weekday());
  const flagsOk = v => (!v.after || [].concat(v.after).every(f => state.flags[f])) && (!v.unless || ![].concat(v.unless).some(f => state.flags[f]));
  const seasonDay = () => clock.dayOfSeason();

  // the set pieces become the night's party (and only in their season)
  // TOWN: in a storm everyone shelters (G.feel.status().shelter): an outdoor set piece is postponed, and the night's party is somewhere with a roof
  let shT = -1e9, shV = false; const shelter = () => { const t = now(); if (t - shT > 1000) { shT = t; shV = !!G.feel?.status?.()?.shelter; } return shV; }, outdoorPlace = id => !!G.scene(placeScene(id))?.outdoor;
  const roofed = () => { const w = world.events?.parties?.[clock.weekday()]; return w && !outdoorPlace(w) ? w : world.places.find(pl => pl.party && !G.scene(pl.scene)?.outdoor)?.id || w; };
  for (const e of D.calendar || []) { const sp = { dayOfSeason: e.day, season: e.season, from: e.from || 19, name: e.name }; Object.defineProperty(sp, 'place', { enumerable: true, get: () => (shelter() && outdoorPlace(e.place) ? roofed() : e.place) }); (world.events.special ||= []).push(sp); }
  // TOWN: a line that only makes sense in some weather, season or hour (lines.nature.sense) isn't said out of it ("your shoulders are pink" in a storm)
  const RX = new Map(), rx = src => { let r = RX.get(src); if (!r) RX.set(src, r = new RegExp(src, 'i')); return r; };
  const IN = (h, a, b) => (a <= b ? h >= a && h < b : h >= a || h < b);
  function fits(text) { const N = world.lines?.nature?.sense; if (!N || !text) return true; const t = String(text), w = state.weather || 'clear', se = clock.season(), h = clock.hour();
    for (const [re, ws] of N.weather || []) if (rx(re).test(t) && !ws.includes(w)) return false;
    for (const [re, ss] of N.seasons || []) if (rx(re).test(t) && !ss.includes(se)) return false;
    for (const [re, a, b] of N.hours || []) if (rx(re).test(t) && !IN(h, a, b)) return false; return true; }
  const beatsFit = beats => (beats || []).every(b => !Array.isArray(b) || fits(b[1]));

  // ---- a moment: the camera leans in, black bars, then lets go ----
  let moment = null;
  G.moment = (x, y, ms = 6000, zoom = 1.85) => { moment = { x, y, until: now() + ms, zoom }; G.ui.letterbox?.(true); };
  G.endMoment = () => { if (moment) { moment = null; G.ui.letterbox?.(false); } };
  G.momentView = () => { if (!moment) return null; if (now() > moment.until) { moment = null; G.ui.letterbox?.(false); return null; } return moment; };

  // ---- the opening ----
  function opening() {
    const O = D.opening; if (!O || S().opened) return; S().opened = 1; const m = me(), v = { name: m.short };
    const lines = (O.byWho?.[m.id] || O.lines || []).map(t => fill(t, v));
    // the camera holds on you for the first lines only (any key or tap lets it go at once); the lines carry on, one after another
    const hold = Math.min(8000, 2000 + Math.min(lines.length, 3) * 2000);
    G.moment(m.x, m.y - 10, hold, 1.6);
    setTimeout(() => lines.forEach(t => G.ui.inner(t, { story: true })), 900); // MINDS: told as written
    const go = e => { if (e?.type === 'keydown' && /^(Shift|Control|Alt|Meta)/.test(e.key || '')) return; off(); G.endMoment(); };
    const off = () => { removeEventListener('keydown', go, true); removeEventListener('pointerdown', go, true); };
    setTimeout(() => { if (!G.momentView()) return; addEventListener('keydown', go, true); addEventListener('pointerdown', go, true); setTimeout(off, hold); }, 400);
    postAfter = now() + hold + 4000; // the day's other post waits until the opening and its note are done
    if (O.note && O.note.from !== m.id) setTimeout(() => G.notes.deliver(m.id, { from: O.note.from || null, kind: O.note.invite ? 'invite' : 'note', text: fill(O.note.text, v), anon: !O.note.from, invite: planOf(O.note, m) }), hold + 1500);
  }
  // the opening's invitation can be a real plan ({ what, hour, day?, place?, act? }: a plan kind at that hour): say yes and it's in
  // your diary, and they come; if the hour has already gone (the opening replayed late), it stays a note
  function planOf(n, m) { const pn = n.plan, who = P(n.from); if (!pn || !who) return undefined; const k = G.planKind?.(pn.what), at = clock.at(clock.day() + (pn.day || 0), pn.hour), place = pn.place || k?.place;
    if (!k || !place || at < clock.time + 15) return undefined; return { text: fill(pn.text || k.n || '', { name: m.short }), place, at, what: pn.what, act: pn.act || k.act, state: 'open', tag: G.planTag?.(who, m, k) }; }
  // a new game's first day: the post (invitations, cards, unsigned notes) waits for the opening, then comes one at a time
  // (`world.drama.postGap` game minutes apart), so the first afternoon isn't a pile of envelopes. Only games begun with `born`.
  let postAfter = 0;
  const firstDay = () => state.born != null && clock.dayIndex() === Math.floor(state.born / 1440);
  function postWaits() { if (!firstDay()) return false;
    if ((D.opening && !S().opened) || now() < postAfter || G.momentView()) return true;
    const last = G.notes?.box?.()?.[0]; return !!last && clock.time - last.at < (D.postGap ?? 20); }
  // SENSE: an invitation written for the day before, sent on the day: its "tomorrow" said as today (a world may give `invite.today` instead)
  const sameDay = t => String(t || '').replace(/\b([Tt])omorrow (evening|night)\b/g, (_, T, w) => (T === 'T' ? 'T' : 't') + (w === 'night' ? 'onight' : 'his evening')).replace(/\b([Tt])omorrow\b/g, (_, T) => (T === 'T' ? 'T' : 't') + 'oday');
  // an invitation due now and not yet sent: the morning before (or that morning, for a day-one party)
  const keyOf = e => `${clock.season()}:${e.id}:${Math.floor(clock.dayIndex() / clock.seasonLength)}`;
  const inviteDue = (e, d = seasonDay(), h = clock.hour()) => !!e.invite && (!e.season || e.season === clock.season()) && !S().sent[keyOf(e)] && e.invite.from !== me()?.id
    && ((d === e.day - 1 && h >= (e.invite.hour || 9)) || (d === e.day && h < (e.from || 19)));

  // ---- the calendar: invitations, beats, being there ----
  function calendar() {
    const m = me(), se = clock.season(), d = seasonDay(), h = clock.hour();
    for (const e of D.calendar || []) {
      if (e.season && e.season !== se) continue;
      const key = keyOf(e);
      // the invitation (a new game's first day: one at a time, a night's missed card first)
      if (inviteDue(e, d, h) && !postWaits() && !G.nights?.cardFirst?.(e.id)) { S().sent[key] = 1;
        const txt = d === e.day ? (e.invite.today || sameDay(e.invite.text)) : e.invite.text; // SENSE: sent on the day itself (a new game's first day, or after a skip): "tomorrow" is today
        G.notes.deliver(m.id, { from: e.invite.from || null, kind: 'invite', text: fill(txt, { name: m.short }), anon: !e.invite.from, event: e.id }); }
      const late = h < 6, dd = late ? (d === 1 ? 7 : d - 1) : d, hh = late ? h + 24 : h; // a party that runs past midnight is still that night's
      if (dd !== e.day || hh < (e.from || 19) || hh > (e.to || 27)) continue;
      const here = G.here() === placeScene(e.place) && (G.nights?.near?.(e) ?? true); /* NIGHTS: outdoors, only near it */ if (!here || (shelter() && outdoorPlace(e.place))) continue; // sheltering: the night waits
      if (!state.flags['event_' + e.id]) { state.flags['event_' + e.id] = 1; if (e.invite?.from) G.memory?.note(e.invite.from, 'came', { place: e.name }); const ar = hh >= (e.lateAt || 99) && e.arriveLate ? e.arriveLate : e.arrive, sc0 = G.here(), t0 = clock.time; if (ar) setTimeout(() => { if (G.here() === sc0 && clock.time - t0 < 30) G.ui.inner(fill(pick([].concat(ar)), { name: m.short })); }, 1600); } // arriveLate: the same night, after dark
      for (const [i, b] of (e.beats || []).entries()) { const bk = key + ':' + i; if (S().beats[bk] || hh < b.at) continue; S().beats[bk] = 1; if (hh > b.at + 1.5) continue; beat(e, b); break; } // a beat long past (you came late) isn't played now
    }
  }
  function beat(e, b) {
    const sc = G.scene(placeScene(e.place)), who = b.who ? P(b.who) : null;
    if (b.kind === 'fireworks') { G.fx.fireworks = now() + (b.ms || 60000); const m = me(); G.moment(m.x, m.y - 80, 9000, 1.05); }
    if (who && !who.playing && who.scene !== G.here() && who.pose !== 'sleep' && who.occasion !== 'sleep' && !/sleep|nap/.test(who.goal?.act || '')) { const sp = spotsOf(e.place, sc)[0]; if (sp) G.place(who, G.here(), sp[0], sp[1]); } // the host is there for their own toast (SENSE: unless they've gone home to bed: not fetched back in their night things)
    if (who && who.scene === G.here() && b.text && fits(b.text)) { G.sayKeep(who, fill(b.text, { name: me().short })); if (b.kind === 'toast') { G.moment(who.x, who.y - 10, 7000, 1.8); const q = G.peopleHere().filter(p => p !== who && !p.extra).sort((x, y) => Math.hypot(x.x - who.x, x.y - who.y) - Math.hypot(y.x - who.x, y.y - who.y))[0]; if (q) setTimeout(() => G.pair(who, q, 'toast', 2600), 2200); } }
    const sc0 = G.here(), t0 = clock.time; if (b.inner && fits(b.inner)) setTimeout(() => { if (G.here() === sc0 && clock.time - t0 < 30) G.ui.inner(fill(b.inner, { name: me().short })); }, b.kind === 'fireworks' ? 3000 : 4500); // SENSE: only if you're still there (not at home, hours later)
    if (b.rumour) G.social.rumour(fill(b.rumour, {}), [b.who].filter(Boolean), G.peopleHere().map(p => p.id));
  }

  // ---- vignettes: scenes between other people ----
  let live = null;
  function vignettes() {
    if (live) return play();
    const m = me(), here = G.here(); if (G.ui.blocking() || clock.time - (S().lastT ?? -1e9) < 40 || (G.calm && !G.calm.free('scene'))) return; // CALM: a scene waits for a quiet moment
    for (const v of D.vignettes || []) {
      if ((S().seen[v.id] && !(v.repeat && clock.dayIndex() + 1 - S().seen[v.id] >= v.repeat)) || !dayOk(v) || !flagsOk(v) || (v.season && v.season !== clock.season()) || (v.hours && !hourIn(v.hours)) || (v.fromDay && seasonDay() < v.fromDay)) continue;
      const scId = v.scene || placeScene(v.at); if (scId !== here) continue;
      if ((shelter() && G.scene(scId)?.outdoor) || !beatsFit(v.beats)) continue; // TOWN: not in a storm outdoors, not in the wrong weather (it waits for the right day)
      const cast = v.who.map(P); if (cast.some(p => !p || p === m || p.follow || p.playing || G.atWork?.(p))) continue; // STAFF: not while one of them is at work (the barre, a shift): it waits for a break
      const sc = G.scene(here), spots = v.at ? spotsOf(v.at, sc) : [], spot = v.tile || spots[Math.floor(hash(v.id.length, 3) * spots.length)] || null; if (!spot) continue;
      const sx = (spot[0] + .5) * TS, sy = (spot[1] + .5) * TS + 4, d = Math.hypot(m.x - sx, m.y - sy); if (sc.outdoor && d > 15 * TS) continue; // outdoors, only near you
      G.calm?.did('scene'); bring(v, cast, sx, sy); return;
    }
  }
  // they come to it: anyone in the room walks over; anyone elsewhere comes in by the door (or, outdoors, from out of sight) and walks over
  function bring(v, cast, sx, sy, opts = {}) {
    const m = me(), here = G.here(), sc = G.scene(here), free = (x, y) => x > 0 && y > 0 && x < sc.w - 1 && y < sc.h - 1 && sc.solid?.[y]?.[x] === false;
    const targets = opts.targets || cast.map((p, i) => { let x = Math.round(sx / TS - .5 + (i - (cast.length - 1) / 2) * 1.4), y = Math.round(sy / TS - .5);
      if (!free(x, y)) for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0], [1, 1], [-1, 1], [0, 2]]) if (free(x + dx, y + dy)) { x += dx; y += dy; break; } return [x, y]; });
    cast.forEach((p, i) => { const [tx, ty] = targets[i]; if (p.scene === here && Math.hypot(p.x - (tx + .5) * TS, p.y - (ty + .5) * TS) < 26) return;
      if (p.scene !== here) { const e = sc.outdoor ? outOfSight(sc, sx, sy, m) : G.entranceTo(here); if (e) G.place(p, here, e[0], e[1]); else G.place(p, here, tx, ty); }
      p.goal = { scene: here, x: tx, y: ty, pose: v.poses?.[i] || 'stand', act: 'chat', face: v.faces?.[i] }; p.path = null; p.greeted = true; p.approach = performance.now() + 40000;
      const w = v.wear?.[p.id]; if (w && !p.dressedByPlayer && (p.def.wardrobe || []).some(o => o.id === w)) p.outfit = w;
      else if (!p.dressedByPlayer && (p.pose === 'sleep' || /^(sleep|swim)$/.test(p.occasion || '')) && !(G.scene(here)?.outdoor && p.occasion === 'swim' && /beach|swim|sea|pool/.test(v.at || ''))) { const h = clock.hour(), occ = h >= 19.5 || h < 4 ? 'night' : 'day'; p.occasion = occ; p.dressKey = occ; dress(p, occ, clock.season(), { day: clock.day(), weather: state.weather }); } }); // SENSE: out of their night things (or their swimsuit) before they walk into a scene // greeted: walking into a scene, not over to say hello; SENSE: `wear`: what the scene's lines say they have on (Max's fur in July)
    live = { v, cast, targets, i: -1, stage: true, until: now() + (opts.wait || 30000), next: 0, sx, sy }; S().lastT = clock.time;
  }
  // TOWN: any scene, staged where you are: v = { kind, who: [ids], beats, inner, rumour, rel, poses, faces, noChoice, onEnd }, opts.at = [tx, ty]
  function stage(v, opts = {}) {
    if (live || G.ui.blocking()) return false; const cast = v.who.map(P), m = me(); if (cast.some(p => !p || p === m || p.playing || p.follow || G.atWork?.(p))) return false;
    const at = opts.at || [Math.round(m.x / TS), Math.round(m.y / TS)], sx = (at[0] + .5) * TS, sy = (at[1] + .5) * TS + 4;
    v.gen = true; bring(v, cast, sx, sy, opts); return true;
  }
  // a tile out of your sight (outdoors), as near the scene as possible, where someone can appear and walk in from
  function outOfSight(sc, sx, sy, m) { let best = null, bd = 1e9; for (let k = 0; k < 40; k++) { const a = k / 40 * 6.283, x = Math.round(m.x / TS + Math.cos(a) * 15), y = Math.round(m.y / TS + Math.sin(a) * 10);
      if (x < 1 || y < 1 || x >= sc.w - 1 || y >= sc.h - 1 || sc.solid?.[y]?.[x]) continue; const d = Math.hypot(x * TS - sx, y * TS - sy); if (d < bd) { bd = d; best = [x, y]; } } return best; }
  function play() {
    const { v, cast, sx, sy } = live, m = me();
    if (live.stage) { // waiting for them to get there
      const ready = cast.every((p, i) => p.scene === G.here() && Math.hypot(p.x - (live.targets[i][0] + .5) * TS, p.y - (live.targets[i][1] + .5) * TS) < 22);
      if (!ready && now() < live.until) return;
      if (!ready) cast.forEach((p, i) => { if (p.scene !== G.here() || Math.hypot(p.x - (live.targets[i][0] + .5) * TS, p.y - (live.targets[i][1] + .5) * TS) > 22) G.place(p, G.here(), live.targets[i][0], live.targets[i][1]); });
      live.stage = false; cast.forEach((p, i) => { p.hold = true; p.approach = 0; p.moving = false; p.path = null; if (v.poses?.[i]) p.pose = v.poses[i]; }); live.next = now() + 500; }
    if (G.here() !== (cast.find(p => !p.gone) || cast[0]).scene) { end(false); return; } // you left: it happens without you (it still counts as having happened)
    if (live.wait) return; // waiting for you to choose
    cast.forEach((p, i) => { if (v.faces?.[i]) { p.face = v.faces[i]; return; } if (cast.length < 2 || p.gone) return; const o = cast.find(q => q !== p && !q.gone) || p; if (o === p) return; p.face = Math.abs(o.x - p.x) > Math.abs(o.y - p.y) ? (o.x > p.x ? 'right' : 'left') : (o.y > p.y ? 'down' : 'up'); });
    const dm = Math.hypot(m.x - sx, m.y - sy); if (dm < 10 * TS) live.watched = true; // within sight at any point: you saw it
    if (!live.leaned && !live.quiet && dm < 8 * TS) { if (!v.gen || G.hooks?.filter('leanIn', true, live) !== false) { live.leaned = true; const fr = typeof v.frame === 'function' ? v.frame() : null; /* DEEP: a scene that frames itself (a whole dinner table in view) */ G.moment(fr?.x ?? sx, fr?.y ?? sy - 20, (v.beats.length - Math.max(0, live.i) + 1) * 3400, fr?.zoom ?? 1.75); } else live.quiet = true; } // CALM SCREEN: the camera only for scenes that touch you (a quiet one plays out in place)
    if (now() < live.next) return;
    live.i++; const b = v.beats[live.i];
    if (!b) { end(true); return; }
    if (b.do) { b.do(live); live.next = now() + (b.ms ?? 900); return; } // TOWN: an action (a hug, a slap, someone walking out)
    if (b.choose) { const o = b.choose(live); if (!o || !live.watched || G.ui.blocking() || (live.quiet && dm > 5 * TS)) { /* CALM SCREEN: a quiet scene asks you only if you're right there */ b.auto?.(live); live.next = now() + 300; return; } // TOWN: you step in, or don't
      live.wait = true; G.ui.choose(o.title, o.text, o.options.map(x => ({ t: x.t, act: x.act /* CHILL */, f: () => { if (!live) return; live.wait = false; live.next = now() + 700; x.f(live); } }))); return; }
    const [who, text, em] = b, p = who === 'inner' ? null : P(who);
    if (p) { G.sayKeep(p, fill(text, { name: m.short })); const fk = em || v.emote || { quarrel: 'cross', flirt: 'heart', tender: 'heart', gossip: 'dots', makeup: 'note' }[v.kind]; if (fk && (em || Math.random() < .45)) G.emote(p, fk, 2000); } else G.ui.inner(fill(text, { name: m.short }), { story: true });
    live.next = now() + Math.min(5200, 2200 + text.length * 45);
  }
  function end(full) {
    const { v, cast, watched, leaned } = live; live = null; cast.forEach(p => { p.hold = false; p.approach = 0; p.gone = false; p.goalKey = null; }); // back to what they were doing (the barre, the counter), not left standing where the scene was
    if (!v.gen) { S().seen[v.id] = clock.dayIndex() + 1; for (const f of [].concat(v.sets || [])) state.flags[f] = 1; if (watched) state.flags['saw_' + v.id] = 1; }
    for (const [a, b, f, r] of v.rel || []) G.social.bump(a, b, f || 0, r || 0);
    if (v.rumour) G.social.rumour(fill(v.rumour, {}), v.who, G.peopleHere().filter(p => !v.who.includes(p.id)).map(p => p.id).concat(watched ? [me().id] : []));
    if (v.kind === 'tender') G.pair(cast[0], cast[1], 'hug', 3200); if (v.kind === 'quarrel' && Math.random() < .25) G.pair(cast[0], cast[1], 'slap', 1400);
    if (watched && full && v.inner) setTimeout(() => G.ui.inner(fill(pick([].concat(v.inner)), { name: me().short })), 1200); // SENSE: only if you saw it through (not at home, after you'd gone)
    if (watched && full && leaned && v.kind !== 'makeup' && !v.noChoice && cast.length > 1) setTimeout(() => stepIn(v, cast), v.inner ? 4200 : 1600);
    try { v.onEnd?.({ watched, leaned, full, cast }); } catch (e) { console.warn(e); } // TOWN: what the scene leaves behind
    if (watched) G.sound?.ui?.('sting');
    G.host?.onScene?.(v); // part of the story of your party, if it happened at one
  }

  // ---- scenes that write themselves, for ever: from the relationships as they stand right now ----
  // two people who are here, near each other and free: rivals clash, a crush flirts, a couple are tender, friends
  // talk about someone who isn't there. Templates in world.drama.generated; it changes feelings and starts gossip.
  function generated() {
    const Gd = D.generated, party = G.host?.live?.() && G.host.atVenue(G.host.live()); // at your own party, things happen more often
    if (!Gd || live || G.ui.blocking() || clock.time - (S().lastT ?? -1e9) < (G.calm ? G.calm.scale(party ? 25 : 80) : party ? 25 : 80) || Math.random() > (party ? .4 : .15) || (G.calm && !G.calm.free('scene'))) return; // CALM
    const m = me(), R = (a, b) => G.social.rel(a.id, b.id), free = p => p !== m && !p.extra && !p.moving && !p.hold && !p.follow && !p.playing && (!p.pose || p.pose === 'stand' || p.pose === 'sit');
    const ppl = G.peopleHere().filter(p => free(p) && Math.hypot(p.x - m.x, p.y - m.y) < 9 * TS), opts = [];
    for (let i = 0; i < ppl.length; i++) for (let j = i + 1; j < ppl.length; j++) { const a = ppl[i], b = ppl[j]; if (Math.hypot(a.x - b.x, a.y - b.y) > 46) continue; const ab = R(a, b), ba = R(b, a);
      if ((ab.f <= -20 || ba.f <= -20) && Gd.quarrel) opts.push(['quarrel', a, b]);
      else if ((ab.dating || ab.lovers) && Gd.tender) opts.push(['tender', a, b]);
      else if ((ab.r >= 35 || ba.r >= 35) && Gd.flirt) opts.push(['flirt', a, b]);
      else if (ab.f > 0 && ab.wasRival && Gd.makeup) opts.push(['makeup', a, b]);
      else if (ab.f >= 20 && ba.f >= 20 && Gd.gossip) opts.push(['gossip', a, b]); }
    const o = pick(opts); if (!o) return; const [kind, a, b] = o, absent = world.characters.map(c => P(c.id)).filter(c => c && c !== a && c !== b && c !== m && c.scene !== a.scene), c = pick(absent);
    const vars = { a: a.short, b: b.short, c: c?.short || 'someone', place: G.placeName(), name: m.short, season: clock.season() }, tpl = pick(Gd[kind]); if (!tpl || !tpl.every(([, t]) => fits(t))) return;
    const v = { id: 'gen', gen: true, kind, who: [a.id, b.id], beats: tpl.map(([s, t]) => [s === 'a' ? a.id : s === 'b' ? b.id : 'inner', fill(t, vars)]), inner: Gd.inner?.[kind] ? fill(pick(Gd.inner[kind]), vars) : null,
      rumour: Gd.rumours?.[kind] ? fill(pick(Gd.rumours[kind]), vars) : null, rel: kind === 'quarrel' ? [[a.id, b.id, -4, 0], [b.id, a.id, -4, 0]] : kind === 'flirt' ? [[a.id, b.id, 1, 3], [b.id, a.id, 1, 3]] : kind === 'tender' ? [[a.id, b.id, 1, 2], [b.id, a.id, 1, 2]] : kind === 'makeup' ? [[a.id, b.id, 6, 0], [b.id, a.id, 6, 0]] : [[a.id, b.id, 2, 0], [b.id, a.id, 2, 0]] };
    if (kind === 'quarrel') { R(a, b).wasRival = R(b, a).wasRival = 1; }
    G.calm?.did('scene'); live = { v, cast: [a, b], i: -1, next: now() + 500, sx: (a.x + b.x) / 2, sy: (a.y + b.y) / 2 }; [a, b].forEach(p => { p.hold = true; p.moving = false; p.path = null; }); S().lastT = clock.time;
  }
  // a save that runs for years stays light: day-stamped keys older than a season are let go
  function prune() { const s = S(), year = Math.floor(clock.dayIndex() / clock.seasonLength);
    for (const k of Object.keys(s.coded)) if (+k.split(':').pop() < clock.dayIndex() - 7) delete s.coded[k];
    for (const o of [s.sent, s.beats]) for (const k of Object.keys(o)) { const y = +String(k).split(':')[2]; if (!isNaN(y) && y < year - 4) delete o[k]; } }

  // ---- stepping in: you saw it, close enough to be seen seeing it. What do you do? ----
  function stepIn(v, cast) {
    const m = me(), [a, b] = cast, L = world.lines.stepIn || {}, vars = { name: m.short }, place = G.placeName(); if (G.ui.blocking() || !a || !b) return;
    G.emote(pick(cast), 'bang', 1800); if (L.caught && Math.random() < .5) G.sayKeep(pick(cast), fill(pick(L.caught), vars));
    const side = (w, x) => { G.social.bump(w.id, m.id, 8, 0); G.social.bump(x.id, m.id, -8, 0); G.memory.note(w.id, 'sided_with', { place, other: x.id }); G.memory.note(x.id, 'sided_against', { place, other: w.id });
      G.emote(w, 'heart', 2400); G.emote(x, 'cross', 2400); if (L.thanks) G.sayKeep(w, fill(pick(L.thanks), vars)); if (L.snub) setTimeout(() => G.sayKeep(x, fill(pick(L.snub), vars)), 1800); G.social.bump(x.id, w.id, -3, 0); };
    const keep = () => { for (const p of cast) { G.social.bump(p.id, m.id, 3, 0); G.memory.note(p.id, 'kept', { place }); } G.ui.inner('You saw nothing. You were never here.'); };
    const tell = () => { const known = Object.values(G.people).filter(p => p !== m && !cast.includes(p) && !p.extra && (G.social.rel(m.id, p.id).met || G.social.rel(p.id, m.id).met)).sort((x, y) => G.social.rel(y.id, m.id).f - G.social.rel(x.id, m.id).f).slice(0, 6);
      if (!known.length) return keep(); G.ui.choose('Tell whom?', 'Whoever you tell, it will be everywhere by lunch.', known.map(p => ({ t: p.name, f: () => {
        G.social.bump(p.id, m.id, 4, 0); G.social.rumour(v.rumour ? fill(v.rumour, {}) : `${a.short} and ${b.short} at ${place}: ${m.short} saw the whole thing`, [a.id, b.id], [p.id, m.id]);
        for (const c of cast) { G.social.bump(c.id, m.id, -7, 0); G.memory.note(c.id, 'told', { place }); } G.ui.inner(`${p.short}'s eyes light up. It's out now.`); } })).concat([{ t: 'Never mind', f: keep }])); };
    const romantic = v.kind === 'flirt' || v.kind === 'tender', mine = cast.find(p => G.social.rel(m.id, p.id).r >= 30 || G.social.rel(p.id, m.id).r >= 30);
    const opts = romantic ? [{ t: 'Leave them to it', f: () => G.ui.inner('Not your business. Not tonight.') },
        { t: mine ? `Cut in. ${mine.short} is yours` : 'Cut in', f: () => { for (const p of cast) { G.memory.note(p.id, 'cut_in', { place }); G.emote(p, mine === p ? 'heart' : 'cross', 2400); } if (mine) { G.social.bump(mine.id, m.id, 2, 6); G.social.bump(cast.find(p => p !== mine).id, m.id, -6, 0); } else for (const p of cast) G.social.bump(p.id, m.id, -4, 0); a.pair = b.pair = null; } },
        { t: 'Tell someone', f: tell }]
      : [{ t: `Take ${a.short}'s side`, f: () => side(a, b) }, { t: `Take ${b.short}'s side`, f: () => side(b, a) }, { t: 'Keep it to yourself', f: keep }, { t: 'Tell someone', f: tell }];
    G.ui.choose(`${a.short} and ${b.short}`, 'They know you saw. What do you do?', opts);
  }

  // ---- whispers: unsigned notes on their days ----
  function whispers() {
    const m = me(), d = seasonDay(), h = clock.hour();
    for (const [i, w] of (D.whispers || []).entries()) { const k = `w${i}:${Math.floor(clock.dayIndex() / clock.seasonLength)}`; if (S().sent[k] || (w.season && w.season !== clock.season()) || d !== w.day || h < (w.hour || 10) || !flagsOk(w)) continue;
      if ((w.to && ![].concat(w.to).includes(m.id)) || postWaits() || (firstDay() && (D.calendar || []).some(e => inviteDue(e)))) continue; // a new game's first day: the unsigned note after the invitations
      S().sent[k] = 1; G.notes.deliver(m.id, { from: w.from || null, kind: 'note', text: fill(w.text, { name: m.short }), anon: !w.from }); if (w.sets) state.flags[w.sets] = 1; }
  }

  // ---- dress codes: arriving somewhere, what you're wearing is noticed ----
  function dressCode() {
    const m = me(), C = D.dress; if (!C) return; const sceneId = G.here(), h = clock.hour();
    const ev = (D.calendar || []).find(e => e.dress && (!e.season || e.season === clock.season()) && seasonDay() === e.day && h >= (e.from || 19) && placeScene(e.place) === sceneId && (G.nights?.near?.(e) ?? true)); // NIGHTS: an outdoor night's code only near it
    const code = ev ? ev.dress : C.codes?.[sceneId]; if (!code || (code.hours && !hourIn(code.hours))) return;
    const want = code.want || code, key = sceneId + ':' + clock.dayIndex(); if (S().coded[key]) return; S().coded[key] = 1;
    const o = G.outfitOf(m), tags = o?.for || [], white = (o?.layers || []).filter(l => l.c).every(l => lum(l.c) > .78);
    const ok = want === 'white' ? white : [].concat(want).some(w => tags.includes(w)), L = C.lines || {};
    const near = G.peopleHere().filter(p => p !== m && Math.hypot(p.x - m.x, p.y - m.y) < 120 && p.pose !== 'sleep' && !p.extra && (p.def?.age ?? 30) >= 16 && !/work|cook|sleep/.test(G.routineNow?.(p)?.act || '')), who = near[0]; // SENSE: someone awake, a guest, not the staff on shift
    if (!who) { delete S().coded[key]; return; } // nobody to notice yet: the next arrival can be
    const pool = [].concat(ok ? (L[want + 'Yes'] || L.yes) : (L[want + 'No'] || L.no) || []), said = (S().codeSaid ||= []), fresh = pool.filter(t => !said.includes(t)), line = pick(fresh.length ? fresh : pool); if (line) { said.push(line); if (said.length > 16) said.shift(); } // TALK: not the same remark from two people in one evening
    setTimeout(() => { if (who) G.sayKeep(who, fill(line || '', { name: m.short })); m.mood = clamp(m.mood + (ok ? 6 : -6), 0, 100); if (who) { G.social.bump(who.id, m.id, ok ? 2 : -2, 0); G.memory?.note(who.id, ok ? 'outfit_yes' : 'outfit_no', { place: ev ? ev.name : G.placeName() }); G.emote?.(who, ok ? 'heart' : 'dots', 2200); } }, 2200);
  }
  const lum = c => { const n = parseInt(String(c).slice(1), 16); return isNaN(n) ? 0 : ((n >> 16 & 255) * .3 + (n >> 8 & 255) * .59 + (n & 255) * .11) / 255; };

  // ---- ambitions ----
  const need = n => {
    const m = me(); if (!n) return false;
    if (n.flag) return !!state.flags[n.flag]; if (n.saw) return !!state.flags['saw_' + n.saw]; if (n.event) return !!state.flags['event_' + n.event];
    if (n.money) return (m.money || 0) >= n.money; if (n.visit) return !!state.visited?.[n.visit];
    if (n.friend) return G.social.rel(n.friend[0], m.id).f >= n.friend[1]; if (n.romance) return G.social.rel(n.romance[0], m.id).r >= n.romance[1];
    if (n.kissed) return !!G.social.rel(n.kissed, m.id).kissed; if (n.dating) return !!G.social.rel(n.dating, m.id).dating;
    if (n.act) return (state.acts?.[n.act[0]] || 0) >= (n.act[1] || 1);
    if (n.skill) return (G.skills?.level(m, n.skill[0]) || 0) >= (n.skill[1] || 1); if (n.hosted) return (state.flags.hosted || 0) >= n.hosted; // a skill reached; parties given
    return false;
  };
  G.ambition = (p = me()) => { const A = D.aspirations?.[p.id]; if (!A) return null; return { dream: A.dream, why: A.why, steps: A.steps.map((s, i) => ({ text: s.text, hint: s.hint, done: !!S().steps[p.id + ':' + i] })) }; };
  function ambitions() {
    const m = me(), A = D.aspirations?.[m.id]; if (!A) return;
    A.steps.forEach((s, i) => { const k = m.id + ':' + i; if (S().steps[k] || !need(s.need)) return; S().steps[k] = 1; m.mood = clamp(m.mood + 8, 0, 100);
      const all = A.steps.every((_, j) => S().steps[m.id + ':' + j]); G.ui.toast(all ? A.dream : 'A step closer', all ? (A.done || 'You did it.') : s.text); G.sound?.ui?.('chime'); });
  }

  let tickT = 0;
  return {
    opening, dressCode,
    tick(dt) { if (!me()?.playing) return; vignettes(); if ((tickT += dt) < 1) return; tickT = 0; calendar(); whispers(); ambitions(); generated(); if (Math.random() < .002) prune(); },
    live: () => live, stage, stepIn, fits, shelter, // TOWN
    skipped() { if (live) { live.cast.forEach(p => { p.approach = 0; }); end(false); G.endMoment?.(); } }, // SENSE: hours went by: a scene that was gathering (or playing) is over
    postWaits, // a new game's first afternoon: the post comes one at a time (NIGHTS asks too)
  };
}
