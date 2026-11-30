// Romance with more feeling. It always stops at a kiss, then fades to black; nobody proposes and nobody marries.
//  - the slow arc: a crush -> a first date -> seeing each other -> "are we...?" -> the kiss -> together, kept per pair in
//    state.romance.arc and shown in words (G.romance.standing, for the People panel)
//  - real dates: a plan that comes due as a date is staged (the two of you placed, the camera leaning in, a few moments
//    and how you meet them, then how it went); dinners use the venue's own table, waiter and bill; a sail or a drive is
//    handed to G.feel when it exists, else staged at the harbour or told as a postcard
//  - flirting: small charged moves in conversation, and in the world people who are sweet on you look over, drift
//    closer, say something; who they are decides how it lands (natures, who they already love, whether they like you)
//  - notes under the door, flowers on the step, a small gift remembered from something you said; you can write and
//    send things too (through the Notes panel)
//  - jealousy: your sweetheart sees you dance, flirt, kiss or go out with someone else (or hears it as a rumour) and
//    minds: a pang, a sulk, a scene in public; a talk mends it or ends it
// World-agnostic: every word and place is world.romance (see data/SCHEMA.md).
import { TS, clamp, pick, chance, fill, cap } from '../core/util.js';

export function makeRomance(G) {
  const { world, state, clock } = G, D = world.romance || {}, now = () => performance.now();
  const me = () => G.me(), P = id => G.people[id], soc = () => G.social, rel = (a, b) => G.social.rel(a, b);
  const Z = { f: 0, r: 0 }, peek = (a, b) => state.rel?.[a]?.[b] || Z;
  const pk = (a, b) => (a < b ? a + '|' + b : b + '|' + a);
  const S = () => { const s = (state.romance ||= {}); s.arc ||= {}; s.jeal ||= {}; s.pend ||= []; s.step ||= []; s.said ||= {}; s.gave ||= {}; s.t ||= {}; s.out ||= []; return s; };
  const ZA = { d: 0, g: 0 }, arcOf = (a, b, make) => (make ? (S().arc[pk(a, b)] ||= { d: 0, g: 0 }) : S().arc[pk(a, b)] || ZA);
  const day = () => clock.dayIndex(), mins = () => clock.time;
  const dist = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);

  // plan kinds of our own, and what people say about it later
  for (const k of D.plans || []) if (!(world.plans ||= []).some(x => x.id === k.id)) world.plans.push(k);
  if (D.memory) { const M = (world.lines.memory ||= {}); for (const k in D.memory) M[k] ||= D.memory[k]; }

  // ---- who someone is: natures (personality and traits), family, age ----
  const nature = p => new Set([...(p.def.personality || []), ...(p.def.traits || [])]);
  const KIN = new Set(), kinTies = new Set(world.relations?.lives?.kinTies || ['family']);
  for (const g of world.relations?.groups || []) if (g.kin) for (const a of g.members) for (const b of g.members) if (a !== b) KIN.add(pk(a, b));
  for (const q of world.relations?.pairs || []) if (kinTies.has(q.tie)) KIN.add(pk(q.a, q.b));
  const surname = p => p.name.trim().split(/\s+/).slice(-1)[0];
  const kin = (a, b) => KIN.has(pk(a.id, b.id)) || (a.name.includes(' ') && b.name.includes(' ') && surname(a) === surname(b));
  const adult = p => (p.def.age || 30) >= 18;
  const can = (a, b) => a && b && a !== b && adult(a) && adult(b) && !kin(a, b) && !a.extra && !b.extra;

  // ---- their words: their own voice, else their nature, else nobody's in particular ----
  const dig = (o, path) => path.split('.').reduce((v, k) => v?.[k], o);
  function V(p, path, vars = {}) {
    let v = dig(D.voices?.[p.id], path);
    if (v == null) for (const t of p.def.personality || []) { v = dig(D.natures?.[t], path); if (v != null) break; }
    if (v == null) v = dig(D.generic, path);
    const a = [].concat(v ?? []).filter(Boolean), vv = { name: me()?.short || '', me: p.short, ...vars }; if (!a.length) return '';
    return (G.voice?.speak && !p.playing && G.voice.speak(p, a, vv)) || fill(pick(a.map(x => x?.t || x)), vv); // SPEECH: a line that fits, not the one just said
  }
  // he or she (and her, his, hers); someone whose sex isn't known is called by name
  const pron = p => { const f = p?.def?.look?.sex === 'f', m = p?.def?.look?.sex === 'm', n = p?.short || '';
    const o = f ? { they: 'she', their: 'her', them: 'her', theirs: 'hers' } : m ? { they: 'he', their: 'his', them: 'him', theirs: 'his' } : { they: n, their: n + '\'s', them: n, theirs: n + '\'s' };
    return { ...o, They: cap(o.they), Their: cap(o.their) }; };
  const signed = (p, t) => (/—\s*\S+\s*$/.test(t) ? t : `${t}\n— ${p.short}`);
  // a love note. One that asks you somewhere is a real invitation, so the date it names happens: { t, plan, at, day?, ride? }
  // (plan: a world.plans id; at: the hour; day: 0 today, 1 tomorrow, or a weekday like 'thu'; ride: their car comes for you;
  // {place} in the text is where). It goes in the diary on Accept, and if the plan can't happen now, a plain note goes instead.
  function loveNote(p) {
    let v = dig(D.voices?.[p.id], 'notes'); if (v == null) for (const t of p.def.personality || []) { v = dig(D.natures?.[t], 'notes'); if (v != null) break; }
    const all = [].concat(v ?? dig(D.generic, 'notes') ?? []).filter(Boolean), m = me(), vars = { name: m?.short || '', me: p.short };
    const asks = n => { if (typeof n === 'string') return null; const k = (G.planKinds?.() || []).find(x => x.id === n.plan); if (!k || k.place === 'party') return null;
      const d0 = clock.dayIndex(), DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']; let d = d0 + (typeof n.day === 'number' ? n.day : 0);
      if (typeof n.day === 'string') { const w = DAYS.indexOf(n.day); d = d0 + ((w - d0 % 7) + 7) % 7; }
      let at = d * 1440 + Math.round(n.at * 60); if (at < clock.time + 90) { if (typeof n.day === 'string') at += 7 * 1440; else if (!n.day) at += 1440; else return null; }
      const place = k.place === 'theirs' ? `visit:${p.id}` : k.place, where = k.place === 'theirs' ? 'my place' : G.places[place]?.name || ''; if (k.place !== 'theirs' && !G.places[place]) return null;
      const text = fill(n.t, { ...vars, place: where }); return { text, invite: { text: `${cap(k.n)}, ${G.when(at)}${where && !k.n.includes(where) ? ` at ${where}` : ''}${n.ride ? '. The car will come for you' : ''}`, place, at, what: k.id, act: k.act, state: 'open', ride: !!n.ride, tag: G.planTag?.(p, m, k) } }; };
    const tries = all.slice().sort(() => Math.random() - .5);
    for (const n of tries) { if (typeof n === 'string') return { text: fill(n, vars) }; const a = asks(n); if (a) return a; }
    return null; }

  // ---- where you are with someone: the arc ----
  const together = (R, M) => !!(R.dating || R.lovers || R.engaged || M.dating || M.lovers || M.engaged);
  function stage(npc, m = me()) {
    if (!npc || !m) return 0; const R = peek(npc.id, m.id), M = peek(m.id, npc.id), A = arcOf(m.id, npc.id);
    if (together(R, M)) return A.st >= 5 || R.lovers || M.lovers || (R.kissed && A.st !== 4) ? 5 : 4;
    if (A.g >= 2) return 3; if (A.g >= 1) return 2;
    return R.r >= 20 || M.r >= 20 ? 1 : 0;
  }
  const stageWord = (npc, m) => D.stages?.[stage(npc, m)] || '';
  // for the People panel: a label and its colour kind, or null to let it decide (a crush both ways etc.)
  function standing(p) {
    const m = me(); if (!m || p === m) return null; const st = stage(p, m); if (st < 2) return null;
    const j = S().jeal[p.id], hurt = j && j.by === m.id && j.lv >= 2 ? ', but hurt' : '';
    return [(D.stages?.[st] || '') + hurt, st === 2 ? 'crush' : 'love'];
  }

  // ---- how open they are to you right now: 0..1. Someone who dislikes you does not swoon. ----
  function heartElsewhere(npc, m) { let best = null, br = 54; for (const id in state.rel?.[npc.id] || {}) { if (id === m.id) continue; const r = state.rel[npc.id][id].r || 0; if (r > br && P(id)) { br = r; best = P(id); } } return best; }
  function receptive(npc, m = me()) {
    if (!can(npc, m)) return 0; const R = rel(npc.id, m.id); if (R.f <= -20) return 0;
    const N = nature(npc); let x = .24 + R.r / 120 + R.f / 350 + (G.lives?.compat?.(npc, m) || 0) * .15 + ((npc.mood ?? 60) - 50) / 350 + Math.min(npc.drunk || 0, 60) / 300 + ((m.polish ?? 40) - 40) / 400;
    if (N.has('flirt')) x += .1; if (N.has('loner')) x -= .06; if (N.has('shy')) x -= .04; if (N.has('falls-fast')) x += .06;
    const other = heartElsewhere(npc, m); if (other) { x -= N.has('flirt') ? .08 : .18; if (other.scene === npc.scene && dist(other, npc) < 12 * TS) x -= .15; }
    const partner = soc().partnerOf(npc.id); if (partner && partner !== m.id) x -= .12;
    return clamp(x, .03, .95);
  }
  function pref(npc, s) { const St = D.styles?.[s]; if (!St) return 0; const N = nature(npc); let k = s === 'share' ? .3 : 0; for (const t of St.likes || []) if (N.has(t)) k++; for (const t of St.dislikes || []) if (N.has(t)) k--; return clamp(k, -2, 2); }

  // ---- flirting, in conversation ----
  function flirtMenu(npc, back) {
    const m = me(), o = (D.flirts || []).map(f => ({ t: fill(f.t, pron(npc)), f: () => flirt(npc, f, back) }));
    o.push({ t: 'Back', f: back });
    const W = world.lines?.flirtWait || ['{who} waits, a little smile at the corner of {their} mouth.', 'The room goes very quiet around the two of you.', '{who} tilts {their} head, waiting.']; // SPEECH: the one you're with, by name, and the words fit the moment and rotate
    const vw = { who: npc.short, me: npc.short, ...pron(npc) }, wl = (G.voice?.speak && G.voice.speak(npc, W, vw)) || fill(pick(W.map(x => x.t || x)), vw);
    G.ui.converse(npc, rel(npc.id, m.id).r >= 30 ? 'flirt' : 'smile', [wl], o);
  }
  function compliment(npc) { const C = D.compliments || {}, N = [...(npc.def.personality || []), ...(npc.def.traits || [])]; for (const t of N) if (C[t]) return pick(C[t]); return pick(C.any || ['You look wonderful.']); }
  function flirt(npc, f, back) {
    const m = me(), R = rel(npc.id, m.id), vars = { name: m.short, me: npc.short, who: npc.short, ...pron(npc) }, S0 = S(), k = 'f:' + npc.id;
    const again = () => flirtMenu(npc, back), menu = [{ t: 'Again…', f: again }, { t: 'Back', f: back }];
    const said = f.id === 'compliment' ? compliment(npc) : null, lines = said ? [[1, said]] : [];
    if (R.f <= -20 || !can(npc, m)) { soc().bump(npc.id, m.id, -3); G.emote(npc, 'cross', 2000); if (G.chill?.on()) { G.chill.show(npc, 'flirt', { k: 'cold', quote: V(npc, 'flirt.cold', vars), emote: null, menu }, 'neutral'); return; } /* CHILL */ G.ui.converse(npc, 'neutral', [...lines, V(npc, 'flirt.cold', vars)], menu); return; }
    const recent = (S0.t[k] || []).filter(t => mins() - t < 30); S0.t[k] = [...recent, mins()].slice(-4);
    const other = heartElsewhere(npc, m), there = other && other.scene === npc.scene && dist(other, npc) < 12 * TS;
    const p = clamp(receptive(npc, m) + pref(npc, f.s) * .12 - recent.length * .08, .03, .95), land = chance(p);
    if (f.move) { const side = npc.x >= m.x ? -1 : 1, nx = npc.x + side * 13, sc = G.scene(m.scene); if (sc && !sc.solid[Math.floor((m.y - 4) / TS)]?.[Math.floor(nx / TS)]) m.x = nx; m.face = npc.x > m.x ? 'right' : 'left'; npc.face = npc.x > m.x ? 'left' : 'right'; }
    const narr = (land ? f.land : f.miss)?.filter(t => !/\brail\b/.test(t) || G.voice?.ctx?.()?.kinds?.has?.('water') || /wharf|marina|boat|dock/i.test(G.placeName?.() || '')).filter(t => !/\b(drink|glass)\b/.test(t) || npc.act === 'drink' || G.danceHere?.() || /bar|party|club/.test(G.venueHere?.()?.kind || '') || G.voice?.ctx?.()?.kinds?.has?.('party')) /* SENSE: no drink to put down on the beach at noon */, CH = G.chill?.on(), narrT = narr?.length ? fill(pick(narr), vars) : null, before = CH ? G.chill.snap(npc) : null; if (narrT && !CH) G.inner(narrT); // CHILL: the move is the box's line, not a thought
    if (land) {
      soc().bump(npc.id, m.id, 1, 4 + Math.max(0, pref(npc, f.s)) * 2 + (recent.length ? 0 : 1)); G.emote(npc, nature(npc).has('shy') ? 'dots' : f.emote || 'heart', 2400); if (f.pair) G.pair(m, npc, f.pair, 1500);
      G.skills?.practise?.('charm', .3);
      seen(npc, 'flirt');
      if (CH) { G.chill.show(npc, f.id === 'compliment' ? 'compliment' : 'flirt', { ok: true, shown: narrT || undefined, quote: V(npc, 'flirt.land', vars) || soc().line(npc, 'flirt.yes', vars), before, emote: null, menu }, 'flirt'); return; } // CHILL
      setTimeout(() => G.inner(fill(pick(D.inner?.land || ['Oh.']), vars)), 2600);
      G.ui.converse(npc, 'flirt', [...lines, V(npc, 'flirt.land', vars) || soc().line(npc, 'flirt.yes', vars) || '…'], menu);
    } else {
      soc().bump(npc.id, m.id, 0, -1); G.emote(npc, 'dots', 1800);
      if (CH) { G.chill.show(npc, f.id === 'compliment' ? 'compliment' : 'flirt', { ok: false, shown: narrT || undefined, quote: there ? null : V(npc, 'flirt.miss', vars), before, emote: null, menu }, 'neutral'); return; } // CHILL
      G.ui.converse(npc, 'neutral', [...lines, there ? fill(V(npc, 'flirt.elsewhere', vars), { x: other.short }) : V(npc, 'flirt.miss', vars) || soc().line(npc, 'flirt.no', vars) || '…'], menu);
    }
  }

  // ---- dates: a plan that comes due as a date is staged ----
  let L = null; // the date in progress
  const loveWord = (m, npc) => { const said = S().said[pk(m.id, npc.id)] || [], likes = (m.def.likes || []).filter(k => k !== 'cigarettes'), k = likes.find(x => !said.includes(x)) || likes[0];
    return k ? { key: k, word: D.remember?.[k]?.thing || k.replace(/_/g, ' ') } : { key: null, word: 'the sea at night' }; };
  const takes = pl => !!D.dates?.[pl.what];
  const dining = pl => D.dates?.[pl.what]?.how === 'dining';
  function date(npc, pl, opts = {}) {
    const cfg = D.dates?.[pl.what], m = me(); if (!cfg || !m || L) return false;
    const kind = G.planKind?.(pl.what) || { n: pl.what }; L = { npc, pl, cfg, kind, spark: 0, n: 0, landed: 0, best: null, bestP: -9, pay: opts.pay, t0: now(), title: cap(kind.n) };
    G.ui.close(); npc.approach = 0; npc.path = null;
    if (cfg.how === 'dining') return startDining(), true;
    // a sail or a drive: G.feel's own boat and car (you sail her, you drive it); the moments come at sea, on the road
    // and at the sunset, and how it went when you're back. Without it (or if it can't go now), a postcard.
    const beats = cfg.beats || cfg.fallback?.beats || [], feelOpts = { with: npc, date: true, plan: pl,
      onStart: () => { L && (L.started = now()); G.toast(L?.title || '', cfg.how === 'sail' ? 'Sail her out. E for the boat: drop anchor, watch the sunset, head home.' : 'The coast road east. E for the car.'); },
      onSunset: () => { if (L && !L.b2) { L.b2 = true; setTimeout(() => L && runBeats(() => G.ui.close(), beats.slice(1)), 2400); } },
      onEnd: res => { if (!L) return; if ((res?.mins || 0) > 20) L.spark += 1; if (res?.sunset || res?.montauk) L.spark += .5; npc.follow = null; if (!L.b1 && !L.b2) runBeats(() => finish(), beats.slice(-1)); else finish(); } };
    if (cfg.how === 'sail' && G.feel?.sail) { L.how = 'feel'; L.feelBeats = beats; if (G.feel.sail(feelOpts)) return true; }
    if (cfg.how === 'drive' && G.feel?.drive) { L.how = 'feel'; L.feelBeats = beats; if (G.feel.drive({ ...feelOpts, to: 'montauk' })) return true; }
    L.how = null;
    const c = cfg.fallback ? { ...cfg, ...cfg.fallback } : cfg; L.cfg = c;
    if (c.postcard) return startPostcard(c), true;
    startStage(c); return true;
  }
  const hold = p => { p.hold = 'romance'; p.moving = false; p.path = null; p.route = null; p.follow = null; };
  const put = (p, sc, x, y, pose, face) => { p.scene = sc; p.x = x; p.y = y; p.pose = pose || 'stand'; p.face = face || p.face; p.moving = false; p.path = null; if (p.playing) p.sitting = pose === 'sit'; };
  const vars = () => ({ who: L.npc.short, name: me().short, car: carWords(), ...pron(L.npc) });
  function carWords() { const m = me(), n = L?.npc; return G.ride?.(m) === 'car' ? 'your car' : n && G.ride?.(n) === 'car' ? `${n.short}'s car` : 'a borrowed convertible'; }
  const wet = () => ['rain', 'storm'].includes(state.weather);
  function opener(c) { return fill(pick(wet() && c.rain ? c.rain : c.open || ['{who} is here.']), vars()); }
  function lean(x, y, zoom = 1.85, ms = 9e5) { if (L) { L.cx = x; L.cy = y; } G.moment?.(x, y - 16, ms, zoom); }
  function unlean() { if (L?.cx != null) G.moment?.(L.cx, L.cy - 16, 1, 1); }

  // the two of you, placed: a venue's seats, tiles out of doors, the shoreline, or a row in a scene
  function startStage(c0) {
    let c = c0;
    const m = me(), npc = L.npc, V0 = G.venues, out = world.map.id; let spots = null, scene = null;
    if (c.venue && V0) { const d = V0.defs.find(x => x.id === c.venue && x.type === 'menu'); const ss = d && V0.pickSeats(d, 2);
      if (ss?.length >= 2 && !ss.some(s => s.standing)) { scene = d.scene; L.venue = d; spots = ss.map(s => ({ x: s.px, y: s.py, pose: s.pose || 'sit', face: s.face, seat: s })); } }
    if (!spots && (c.place || c.spot)) { const at = c.spot ? { scene: c.scene || out, ss: [D.spots?.[c.spot]].filter(Boolean) } : placeSpots(c.place);
      if (at?.ss.length) { scene = at.scene; spots = drawTogether(scene, at.ss[0], at.ss[1], c.pose || (at.ss[0][2] === 'sit' ? 'sit' : 'stand'));
        // a picnic: on the blanket that's already there, if there is one near; else we bring our own
        const bl = c.blanket && G.scene(scene)?.objects?.find(o => o.t === 'blanket' && Math.hypot(o.x / TS - at.ss[0][0], o.y / TS - at.ss[0][1]) < 5);
        if (bl) { const bx = bl.x, by = bl.y + 4; spots = [{ x: bx - 7, y: by, pose: c.pose || 'sit', face: 'down' }, { x: bx + 7, y: by, pose: c.pose || 'sit', face: 'down' }]; c = { ...c, blanket: false }; } } }
    if (!spots && c.shore) { const at = placeSpots(c.shore.place), s0 = at?.ss.at(c.shore.i ?? 0), sc = at && G.scene(at.scene); let y0 = null;
      if (s0 && sc) for (let y = s0[1]; y > s0[1] - 20 && y > 0; y--) if (!WATER.test(sc.ground[y]?.[s0[0]] || '') && WATER.test(sc.ground[y + 1]?.[s0[0]] || '') && !sc.solid[y]?.[s0[0]]) { y0 = y; break; }
      if (y0 != null) { scene = at.scene; spots = drawTogether(scene, [s0[0], y0], [s0[0] + 1, y0], 'stand'); } }
    if (!spots && c.scene && c.seats) { const sc = G.scene(c.scene), s = sc?.spots?.[c.seats[0]]; if (s) { scene = c.scene; spots = [{ x: s[0] * TS + 8, y: s[1] * TS + 12, pose: s[2] === 'sit' ? 'sit' : 'stand', face: s[3] || 'up' }, { x: (s[0] + c.seats[1]) * TS + 8, y: s[1] * TS + 12, pose: s[2] === 'sit' ? 'sit' : 'stand', face: s[3] || 'up' }]; } }
    if (!spots) { const at = placeSpots(L.pl.place); if (at?.ss.length) { scene = at.scene; spots = drawTogether(scene, at.ss[0], at.ss[1], 'stand'); } }
    if (!spots) { scene = m.scene; spots = [{ x: m.x, y: m.y, pose: 'stand' }, { x: npc.x, y: npc.y, pose: 'stand' }]; }
    const go = () => {
      hold(npc); put(npc, scene, spots[1].x, spots[1].y, spots[1].pose, spots[1].face || (spots[1].x < spots[0].x ? 'right' : 'left'));
      if (m.scene !== scene) G.place(m, scene, Math.floor(spots[0].x / TS), Math.floor((spots[0].y - 4) / TS));
      put(m, scene, spots[0].x, spots[0].y, spots[0].pose, spots[0].face || (spots[0].x < spots[1].x ? 'right' : 'left'));
      if (L.venue) { L.tables = spots.map((s, i) => { const T = G.venues.sitDown(i ? npc : m, L.venue, s.seat, { items: treat(L.venue, c.treat) }); T.phase = 'served'; T.until = 1e12; T.minutes = 999; T.servedAt = clock.time; return T; }); }
      L.scene = scene; L.blanket = c.blanket ? { x: (spots[0].x + spots[1].x) / 2, y: Math.max(spots[0].y, spots[1].y) } : null;
      lean((spots[0].x + spots[1].x) / 2, (spots[0].y + spots[1].y) / 2, G.scene(scene)?.outdoor ? 1.95 : 1.7); };
    G.ui.fade(go, () => G.ui.choose(L.title, opener(c), [{ t: 'Go on', f: () => runBeats(() => finish()) }]), 600);
  }
  // a place's spots (place ids from the world's places; a spot is [x, y, pose] or a named spot in its scene)
  const WATER = /ocean|sea|bay|water|surf/;
  function placeSpots(id) { const pl = G.places?.[id]; if (!pl) return null; const sc = G.scene(pl.scene); return { scene: pl.scene, ss: (pl.spots || []).map(s => (Array.isArray(s) ? s : sc?.spots?.[s])).filter(Boolean) }; }
  // two spots, drawn together: side by side and facing each other at their middle, if the ground is free there
  function drawTogether(scene, a, b, pose) { const sc = G.scene(scene), A = { x: a[0] * TS + 8, y: a[1] * TS + 12 }, B = b ? { x: b[0] * TS + 8, y: b[1] * TS + 12 } : { x: A.x + TS, y: A.y };
    const free = (x, y) => sc && sc.solid[Math.floor((y - 4) / TS)]?.[Math.floor(x / TS)] === false, mx = (A.x + B.x) / 2, my = Math.abs(A.y - B.y) < TS ? A.y : Math.max(A.y, B.y);
    let p = [{ x: mx - 10, y: my }, { x: mx + 10, y: my }]; if (!p.every(q => free(q.x, q.y))) p = A.x <= B.x ? [A, B] : [B, A];
    return [{ ...p[0], pose, face: 'right' }, { ...p[1], pose, face: 'left' }]; }
  function treat(d, re) { const it = (G.venues.items?.(d) || []).filter(x => !re || re.test(x.n)); return it.length ? [pick(it)] : []; }
  function startPostcard(c) {
    hold(L.npc); L.post = true; G.romanceUI?.postcard?.(c.postcard, true);
    G.ui.fade(() => {}, () => G.ui.choose(L.title, opener(c), [{ t: 'Go on', f: () => runBeats(() => finish()) }]), 500);
  }
  function startDining() {
    const npc = L.npc, m = me(), d = G.venues?.defs?.find(x => x.id === L.pl.place && x.type === 'menu');
    L.how = 'dining'; L.d = d; npc.follow = m.id; npc.hold = null;
    G.ui.choose(L.title, opener(L.cfg), [{ t: 'Go on', f: () => { if (!d) return fallbackStage(); const a = G.dining?.acts?.(d)?.[0]; if (a) a.f(); else fallbackStage(); } }]);
  }
  function fallbackStage() { if (!L) return; L.how = null; npc0().follow = null; startStage({ ...L.cfg, how: 'stage' }); }
  const npc0 = () => L.npc;

  // the moments: each beat a little scene and the ways to meet it
  function runBeats(done, list) {
    if (!L) return; L.beaten = true; const ids = [...(list || L.cfg.beats || [])]; let i = 0;
    const next = () => { if (!L) return; const B = D.beats?.[ids[i++]]; if (!B) return done();
      const love = loveWord(me(), L.npc), cs = B.choices.filter(c => c.s !== 'share' || love.key);
      G.ui.choose(L.title, fill(pick(B.text), vars()), cs.map(c => ({ t: fill(c.t, { ...vars(), love: love.word }), f: () => react(c, love, next) }))); };
    next();
  }
  function react(c, love, next) {
    const npc = L.npc, m = me(), s = c.s, pf = pref(npc, s), p = clamp(receptive(npc, m) + .2 + pf * .14, .05, .95), land = chance(p);
    L.n++; if (land) { L.landed++; L.spark += 1 + (pf > 0 ? .5 : 0); } else L.spark -= pf < 0 ? 1 : .5;
    if (s === 'share' && love.key) { const said = (S().said[pk(m.id, npc.id)] ||= []); if (!said.includes(love.key)) said.push(love.key); if (said.length > 6) said.shift(); }
    const did = fill(c.t, { ...vars(), love: love.word }); G.inner('You ' + did.charAt(0).toLowerCase() + did.slice(1).replace(/[.!]?$/, '.'));
    if (land) { G.emote(npc, s === 'funny' ? 'note' : 'heart', 2600); if (s === 'bold' || s === 'sweet') G.pair(m, npc, 'toast', 1400); } else G.emote(npc, 'dots', 2000);
    const reply = land ? V(npc, 'date.' + s, { love: love.word }) : V(npc, 'date.flat');
    if (land && pf > L.bestP) { L.best = reply; L.bestP = pf; }
    G.ui.converse(npc, land ? 'flirt' : 'neutral', [reply || '…'], [{ t: 'Go on', f: () => { G.ui.close(); setTimeout(next, 150); } }]);
  }
  // how it went: the feelings, the arc, the gossip, and then goodnight
  function verdict(x) { return x >= 2 ? 'wonderful' : x >= .5 ? 'sweet' : x >= -.5 ? 'flat' : 'awkward'; }
  function finish() {
    if (!L || L.over) return; L.over = true; const npc = L.npc, m = me(), v = verdict(L.spark), A = arcOf(m.id, npc.id, true), before = stage(npc, m);
    const gain = { wonderful: [6, 10], sweet: [4, 6], flat: [1, 1], awkward: [-2, -3] }[v];
    soc().bump(npc.id, m.id, gain[0], gain[1]); npc.mood = clamp((npc.mood ?? 60) + (v === 'awkward' ? -4 : 8), 0, 100); m.mood = clamp(m.mood + (v === 'awkward' ? -2 : 10), 0, 100);
    A.d++; if (v === 'wonderful' || v === 'sweet') A.g++; A.last = day(); A.st = Math.max(A.st || 0, stage(npc, m)); L.v = v; L.before = before; L.after = stage(npc, m);
    G.memory?.note(npc.id, v === 'flat' || v === 'awkward' ? 'date_flat' : 'date', { place: G.places?.[L.pl.place]?.name || G.placeName() });
    const w = G.peopleHere().filter(p => p !== m && p !== npc && !p.extra).map(p => p.id);
    if (w.length || chance(.5)) soc().rumour(fill(pick(world.lines.planRumour || ['{a} and {b} were seen together: {what}']), { a: m.short, b: npc.short, what: G.label(L.pl.what) }), [m.id, npc.id], w.concat(npc.id));
    seen(npc, 'date');
    L.pay?.(); unlean();
    const time = L.how === 'dining' || L.how === 'feel' ? 0 : (L.kind.mins || 90);
    const show = () => { G.romanceUI?.postcard?.(null, false); if (!L) return; G.romanceUI?.after?.(L, afterChoices()); L.carded = true; };
    if (time) G.ui.fade(() => { state.time += time; }, show, 700); else show();
  }
  function afterChoices() {
    const npc = L.npc, m = me(), st = stage(npc, m), good = L.v === 'wonderful' || L.v === 'sweet', R = rel(npc.id, m.id), o = [];
    if (good && (st >= 4 || R.kissed)) o.push({ t: 'Kiss them goodnight', primary: true, f: () => release(() => kiss(npc)) });
    if (good && st >= 3 && st < 4 && R.r >= 40) o.push({ t: 'Ask: are we…?', primary: !o.length, f: () => release(() => areWe(npc)) });
    if (good && st < 4) o.push({ t: 'A goodnight hug', f: () => release(() => { G.pair(m, npc, 'hug', 2600); G.emote(npc, 'heart', 2400); G.say(npc, V(npc, 'goodnight')); }) });
    o.push({ t: 'Another date?', f: () => release(() => G.romanceUI?.picker?.(npc)) });
    o.push({ t: 'Goodnight', f: () => release(() => G.say(npc, V(npc, 'goodnight'))) });
    return o;
  }
  function release(then) {
    const l = L; L = null; if (!l) return then?.();
    const npc = l.npc, m = me(); if (npc.hold === 'romance') npc.hold = null; npc.follow = null; npc.goalKey = null;
    if (l.tables) for (const T of l.tables) { T.phase = 'eaten'; T.items.forEach(x => (x.eaten = true)); if (G.venues.live()[T.seat.key] === T) G.venues.clearTable(T); }
    if (m.sitting || l.how !== 'dining') { m.sitting = false; m.pose = 'stand'; if (l.venue) { const ap = l.tables?.[0]?.seat?.ap; if (ap) { m.x = ap[0] * TS + 8; m.y = ap[1] * TS + 12; } } }
    if (npc.pose === 'sit' && !l.tables) npc.pose = 'stand';
    G.romanceUI?.postcard?.(null, false); G.ui.close(); setTimeout(() => { then?.(); setTimeout(() => G.life?.decide?.(npc, true), 6000); }, 150);
  }
  function watchDining() {
    if (L?.how !== 'dining') return; const s = G.dining?.session?.(), npc = L.npc;
    if (s && s.party?.some(x => x.p === npc)) { L.sat = true; if (!L.cx) { const t = s.seat; lean(t.px, t.py, 1.7); } }
    if (L.sat && s && !L.talked && (s.phase === 'ordered' || s.phase === 'served') && !G.ui.blocking()) { L.talked = true; setTimeout(() => runBeats(() => { G.ui.close(); const a = G.dining?.session?.() && G.dining.acts(L.d)?.[0]; if (a && /table/i.test(a.t)) setTimeout(() => a.f(), 300); }), 900); }
    if (L.sat && !s && !G.ui.blocking()) { npc.follow = null; if (!L.talked) runBeats(() => finish()); else finish(); }
    if (!L.sat && now() - L.t0 > 40000 && !G.ui.blocking()) fallbackStage();
  }

  // closing the card any other way (Close, Esc) still says goodnight
  G.on('close', () => { if (L?.carded) release(); }, { name: 'romance' });

  // ---- "are we...?" ----
  function areWe(npc) {
    const m = me(), R = rel(npc.id, m.id), M = rel(m.id, npc.id), A = arcOf(m.id, npc.id, true), N = nature(npc);
    if (A.ask && mins() - A.ask < 1440) { G.inner('You asked only yesterday. Let it breathe.'); return; }
    A.ask = mins(); const taken = soc().partnerOf(npc.id), elsewhere = (taken && taken !== m.id) || heartElsewhere(npc, m);
    const score = R.r / 100 + R.f / 250 + (A.g >= 2 ? .25 : A.g >= 1 ? .05 : -.2) + (N.has('romantic') || N.has('falls-fast') ? .1 : 0) - (elsewhere ? .35 : 0) - (N.has('indecisive') ? .08 : 0);
    const ans = R.f <= -10 || score < .45 ? 'no' : score < .8 ? 'wait' : 'yes', ask = pick(D.areWeAsk || ['So... are we...?']);
    L = null; lean((m.x + npc.x) / 2, (m.y + npc.y) / 2, 2, 16000);
    if (ans === 'yes') {
      R.dating = M.dating = 1; A.st = Math.max(A.st || 0, 4); A.since = day(); soc().bump(npc.id, m.id, 8, 6); G.emote(npc, 'heart', 3200); G.memory?.note(npc.id, 'are_we');
      soc().rumour(`${m.short} and ${npc.short} are together now`, [m.id, npc.id], G.peopleHere().filter(p => p !== m && p !== npc).map(p => p.id).concat(npc.id));
      G.toast('It\'s official', `${m.short} and ${npc.short}`); G.sound?.ui?.('chime');
      G.ui.converse(npc, 'flirt', [[1, ask], V(npc, 'areWe.yes')], [{ t: 'Kiss them', f: () => { G.ui.close(); kiss(npc); } }, { t: 'Not here. Later', f: () => { G.ui.close(); G.moment?.(m.x, m.y, 1, 1); } }]);
    } else if (ans === 'wait') { soc().bump(npc.id, m.id, 1, 1); G.emote(npc, 'dots', 2400); G.ui.converse(npc, 'smile', [[1, ask], V(npc, 'areWe.wait')], [{ t: 'Go on', f: () => { G.ui.close(); G.moment?.(m.x, m.y, 1, 1); } }]); }
    else { soc().bump(npc.id, m.id, -1, -6); G.emote(npc, 'tear', 2400); G.ui.converse(npc, 'sad', [[1, ask], V(npc, 'areWe.no')], [{ t: 'Go on', f: () => { G.ui.close(); G.moment?.(m.x, m.y, 1, 1); } }]); }
  }

  // ---- the kiss: the camera leans in, then black. After "are we...?" it makes you together. ----
  function kiss(npc, then) {
    const m = me(), R = rel(npc.id, m.id), M = rel(m.id, npc.id); soc().bump(npc.id, m.id, 2, 8); R.kissed = M.kissed = 1;
    if (m.scene === npc.scene && dist(m, npc) > 18) { const side = m.x < npc.x ? -1 : 1, nx = npc.x + side * 12, sc = G.scene(m.scene); if (sc && sc.solid[Math.floor((npc.y - 4) / TS)]?.[Math.floor(nx / TS)] === false) { m.x = nx; m.y = npc.y; } } // close enough to kiss
    m.sitting = false; if (m.pose !== 'lie') m.pose = 'stand'; if (npc.pose !== 'lie') npc.pose = 'stand';
    G.moment?.((m.x + npc.x) / 2, (m.y + npc.y) / 2 - 24, 6200, 2.2); G.pair(m, npc, 'kiss', 5000); G.emote(npc, 'heart', 3200); G.memory?.note(npc.id, 'kiss');
    seen(npc, 'kiss'); kissed(npc, true);
    setTimeout(() => G.inner(pick(D.inner?.afterKiss || ['…'])), 900);
    setTimeout(() => G.ui.fade(() => { state.time += 30; }, () => { const a = stage(npc, m) >= 5 ? V(npc, 'after') : soc().line(npc, 'kiss', { name: m.short }) || V(npc, 'after');
      G.ui.converse(npc, 'flirt', [a || '…'], [{ t: 'Go on', f: () => { G.ui.close(); then?.(); } }]); }, 1600), 3200);
  }
  // any kiss counts in the arc: after "are we...?" it's the kiss, and you're together
  function kissed(npc, quiet) {
    const m = me(), A = arcOf(m.id, npc.id, true), R = rel(npc.id, m.id), M = rel(m.id, npc.id);
    if (together(R, M) && (A.st || 0) < 5) { A.st = 5; R.lovers = M.lovers = 1; A.kissT = mins(); setTimeout(() => G.toast('Together', `${m.short} and ${npc.short}`), quiet ? 5200 : 600); }
    if (!quiet) seen(npc, 'kiss');
  }
  function ended(npc) { const m = me(), A = arcOf(m.id, npc.id, true); A.st = 0; A.g = 0; A.ex = day(); delete S().jeal[npc.id]; }

  // ---- jealousy: who minds when you dance, flirt, kiss or go out with someone else ----
  function jf(s) { const N = nature(s); let k = 1; if (N.has('jealous')) k *= 1.6; if (N.has('hothead')) k *= 1.2; if (N.has('kind')) k *= .75; if (N.has('flirt')) k *= .8; if (N.has('romantic')) k *= 1.15; if (['controlling', 'petty', 'devoted-to-Celeste', 'dramatic', 'insecure'].some(t => N.has(t))) k *= 1.25; return k; }
  function sweethearts(m, but) { const out = []; for (const id in state.rel || {}) { const R = state.rel[id]?.[m.id]; if (!R || id === but?.id || id === m.id) continue; const s = P(id); if (!s || s.extra || !can(s, m)) continue;
    const st = stage(s, m); if (st >= 2 || together(R, peek(m.id, id)) || (R.r >= 45 && R.f > -10)) out.push(s); } return out; }
  function seen(other, act) {
    const m = me(); if (!m || !other) return ''; const J = D.jealousy || {}, w0 = J.weight?.[act] || 1; let text = '';
    const witnesses = G.peopleHere().filter(p => p !== m && p !== other && !p.extra), place = G.placeName();
    let rid = null;
    for (const s of sweethearts(m, other)) {
      const key = s.id + ':' + other.id + ':' + act; if (S().t[key] && mins() - S().t[key] < 180) continue; S().t[key] = mins();
      const st = stage(s, m), R = peek(s.id, m.id), lv = clamp(Math.round(w0 * jf(s) * (st >= 4 ? 1.4 : st >= 2 ? 1 : .6)), 1, 3);
      if (st < 2 && !together(R, peek(m.id, s.id)) && lv < 2 && act !== 'kiss' && act !== 'date' && R.r < 50) continue; // a crush minds only the big things
      const there = s.scene === m.scene && dist(s, m) < 14 * TS && s.pose !== 'sleep';
      if (there) { jealousReact(s, other, act, lv, true); text ||= ' ' + fill(pick(world.lines.scandal?.there || ['{p} is right there. Their face goes white.']), { p: s.short }); }
      else if (witnesses.length) { if (rid == null) { const r = soc().rumour(fill(pick(J.rumour || ['{w} saw {a} {act} {b}']), { w: witnesses[0].short, a: m.short, b: other.short, act: J.acts?.[act] || act, place }), [m.id, other.id], witnesses.map(p => p.id)); rid = r.id; }
        S().pend.push({ s: s.id, by: m.id, w: other.id, act, lv, t: mins(), rid }); if (S().pend.length > 20) S().pend.shift(); }
    }
    return text;
  }
  function jealousReact(s, other, act, lv, saw) {
    const m = me(), j = S().jeal[s.id], J = D.jealousy || {};
    S().jeal[s.id] = { by: m.id, w: other.id, act, t: mins(), saw: saw ? 1 : 0, lv: Math.max(lv, j && j.by === m.id ? j.lv : 0) };
    const mine = stage(s, m) >= 2 || together(peek(s.id, m.id), peek(m.id, s.id)); // a crush from afar only aches
    soc().bump(s.id, m.id, (mine ? -4 : -2) * lv, (mine ? -3 : -1) * lv); G.memory?.note(s.id, 'jealous', { other: other.id });
    if (!saw) { if (mine && chance(.45)) G.notes?.deliver(m.id, { from: s.id, kind: 'note', mood: 'cool', text: signed(s, V(s, 'jealous.pang', { w: other.short })) }); return; }
    s.face = m.x > s.x ? 'right' : 'left'; G.emote(s, lv >= 2 ? 'bang' : 'tear', 2600);
    const scene = lv >= 2 && G.peopleHere().length > 3 && ['hothead', 'dramatic', 'jealous', 'controlling'].some(t => nature(s).has(t)) && mins() - (S().t.scene || -1e9) > 1440;
    if (!scene) { setTimeout(() => G.say(s, V(s, 'jealous.pang', { w: other.short })), 700); if (lv >= 2) setTimeout(() => leave(s), 4200); return; }
    S().t.scene = mins(); const lines = [].concat(dig(D.voices?.[s.id], 'jealous.scene') || dig(D.generic, 'jealous.scene') || []);
    setTimeout(() => { if (G.ui.blocking()) G.ui.close(); G.moment?.(s.x, s.y - 12, 3600 + lines.length * 3200, 1.8); s.hold = 'romance';
      lines.forEach((t, i) => setTimeout(() => G.say(s, fill(t, { w: other.short })), 600 + i * 3200));
      if (lv >= 3 && nature(s).has('hothead') && chance(.5)) setTimeout(() => G.pair(s, m, 'slap', 1300), 600 + lines.length * 3200);
      setTimeout(() => { if (s.hold === 'romance') s.hold = null; leave(s); G.inner(pick(['Everyone heard that.', 'The room starts talking again, too loudly.'])); }, 1400 + lines.length * 3200);
      soc().rumour(fill(pick(J.madeScene || ['{a} made a scene over {b}']), { a: s.short, b: m.short, place: G.placeName() }), [s.id, m.id], G.peopleHere().map(p => p.id)); }, 900);
  }
  function leave(s) { if (s.playing) return; try { G.wants?.force?.(s, 'home', 'sit', 90); } catch (e) { s.goalKey = null; } }
  const sulk = npc => { const j = S().jeal[npc.id]; return j && j.by === me()?.id ? j : null; };
  // when you talk to them: a cool word first, and a way to talk about it
  function greet(npc) { const j = sulk(npc); if (!j) return null; const w = P(j.w); return V(npc, 'jealous.pang', { w: w?.short || 'them' }); }
  function talkItem(npc) { const j = sulk(npc); if (!j) return null; const w = P(j.w); return { t: `Talk about ${w?.short || 'what happened'}…`, f: () => talkJealous(npc) }; }
  function talkJealous(npc) {
    const j = sulk(npc), m = me(), w = P(j?.w); if (!j) return; const J = D.jealousy || {};
    G.ui.converse(npc, 'sad', [V(npc, 'jealous.pang', { w: w?.short || 'them' })], (J.talk || []).map(o => ({ t: fill(o.t, { w: w?.short || 'them' }), f: () => mend(npc, o.k) })).concat({ t: 'Not now', f: () => G.ui.close() }));
  }
  function mend(npc, k) {
    const j = sulk(npc), m = me(), w = P(j.w), R = rel(npc.id, m.id), N = nature(npc), st = stage(npc, m), J = D.jealousy || {}, you = fill(J.you?.[k] || '…', { w: w?.short || 'them' });
    let p = .35 + R.r / 200 + R.f / 250 - j.lv * .12 + (N.has('kind') ? .15 : 0) + (N.has('romantic') ? .08 : 0) - (N.has('jealous') ? .12 : 0) - (N.has('proud') ? .1 : 0);
    const out = k === 'end' ? 'end' : k === 'truth' ? (st >= 4 ? (chance(.7) ? 'end' : 'mend') : 'step') : k === 'cold' ? (st >= 4 && chance(.6) ? 'end' : 'worse') : chance(clamp(p + (k === 'only' ? (R.r >= 50 ? .2 : -.1) : .1), .05, .95)) ? 'mend' : 'not';
    const lines = [[1, you]];
    if (out === 'mend') { delete S().jeal[npc.id]; soc().bump(npc.id, m.id, 6, 4); G.memory?.note(npc.id, 'mended'); G.pair(m, npc, 'hug', 2600); G.emote(npc, 'heart', 2400); lines.push(V(npc, 'jealous.mend')); }
    else if (out === 'end') { delete S().jeal[npc.id]; breakUp(npc); lines.push(V(npc, 'jealous.end')); }
    else if (out === 'step') { delete S().jeal[npc.id]; soc().bump(npc.id, m.id, 0, -12); G.emote(npc, 'tear', 2400); lines.push(V(npc, 'jealous.end')); }
    else if (out === 'worse') { j.lv = Math.min(3, j.lv + 1); soc().bump(npc.id, m.id, -8, -4); G.emote(npc, 'cross', 2400); lines.push(V(npc, 'jealous.scene', { w: w?.short || 'them' })); }
    else { soc().bump(npc.id, m.id, 2, 0); lines.push(pick(world.lines.notes?.notYet || ['Not yet. Give me time.'])); }
    G.ui.converse(npc, out === 'mend' ? 'flirt' : 'sad', lines, [{ t: 'Go on', f: () => G.ui.close() }]);
  }
  function breakUp(npc) {
    const m = me(), R = rel(npc.id, m.id), M = rel(m.id, npc.id); R.dating = M.dating = R.lovers = M.lovers = R.engaged = M.engaged = 0;
    soc().bump(npc.id, m.id, -10, -25); ended(npc); G.emote(npc, 'tear', 3000);
    soc().rumour(`${m.short} and ${npc.short} are finished`, [m.id, npc.id], G.peopleHere().filter(p => p !== m).map(p => p.id));
  }

  // ---- in the world: people sweet on you show it; notes, flowers, the gift you mentioned ----
  let ambT = 0, lastMin = Math.floor(clock.time);
  function ambient() {
    const m = me(); if (!m || L || G.ui.blocking() || G.momentView?.()) return; const s0 = S(); if (mins() - (s0.t.amb || -1e9) < 25) return;
    const cands = G.peopleHere().filter(p => p !== m && !p.playing && !p.extra && !p.hold && !p.moving && !p.follow && ['stand', 'sit', undefined].includes(p.pose) && dist(p, m) < 9 * TS && can(p, m) && !sulk(p)
      && rel(p.id, m.id).r >= 30 && rel(p.id, m.id).f >= 0 && mins() - (s0.t['a:' + p.id] || -1e9) > 120);
    if (!cands.length || !chance(G.calm ? G.calm.fewer(.03) : .03) || (G.calm && !G.calm.ok('glance', 4000))) return; // CALM
    const p = pick(cands), R = rel(p.id, m.id), shy = nature(p).has('shy'), vars = { who: p.short, name: m.short }; s0.t.amb = mins(); s0.t['a:' + p.id] = mins();
    p.face = m.x > p.x ? 'right' : 'left';
    const kinds = ['look', 'say']; if (p.pose !== 'sit' && R.r >= 45 && G.scene(m.scene)) kinds.push('close'); if (dist(p, m) < 30) kinds.push('brush');
    const k = pick(kinds);
    if (k === 'look') { G.emote(p, shy ? 'dots' : 'heart', 2600); G.inner(fill(pick(D.inner?.seen || ['{who} is looking at you.']), vars)); }
    else if (k === 'say') { G.emote(p, 'heart', 2200); G.say(p, V(p, 'ambient', vars)); }
    else if (k === 'brush') { G.pair(m, p, 'toast', 1500); G.emote(p, 'heart', 2000); G.inner(fill(pick(D.inner?.brush || ['…']), vars)); }
    else { const tx = Math.floor(m.x / TS) + (p.x < m.x ? -1 : 1), ty = Math.floor((m.y - 4) / TS), sc = G.scene(m.scene);
      if (sc && !sc.solid[ty]?.[tx]) { p.goal = { scene: m.scene, x: tx, y: ty, pose: 'stand', act: 'chat', place: p.goal?.place }; p.path = null; p.goalKey = 'romance'; p.approach = now() + 20000;
        setTimeout(() => { if (p.scene === m.scene && dist(p, m) < 40) { p.face = m.x > p.x ? 'right' : 'left'; G.emote(p, 'heart', 2400); G.inner(fill(pick(D.inner?.close || ['…']), vars)); G.say(p, V(p, 'ambient', vars)); } }, 5000); } }
  }
  function admirers(m) { const out = []; for (const id in state.rel || {}) { const R = state.rel[id]?.[m.id]; if (!R || R.r < 35 || R.f < 5) continue; const p = P(id); if (p && !p.playing && can(p, m) && !sulk(p) && (R.met || peek(m.id, id).met)) out.push(p); } return out; }
  function hourly(m) {
    const s0 = S(), t = mins(), h = clock.hour();
    // replies to what you sent
    s0.out = s0.out.filter(o => { if (o.due > t) return true; if (P(o.n.from) && o.to === m.id) G.notes?.deliver(o.to, o.n); if (o.gift && o.to === m.id) G.bag().push(o.gift); return false; });
    // overheard: what you did reaches them through the town
    s0.pend = s0.pend.filter(e => { if (t - e.t > 2880 || e.by !== m.id) return false; const r = state.rumours?.find(x => x.id === e.rid), s = P(e.s), w = P(e.w); if (!s || !w) return false;
      if (!r?.knows.includes(e.s) && t - e.t > 90 && chance(.22)) r?.knows.push(e.s);
      if (r?.knows.includes(e.s)) { jealousReact(s, w, e.act, e.lv, false); return false; } return true; });
    // a sulk fades with time
    for (const id in s0.jeal) { const j = s0.jeal[id]; if (t - j.t > 1440 * (j.lv >= 2 ? 8 : 4)) delete s0.jeal[id]; }
    if (t - (s0.t.gift || -1e9) < 480 || h < 7 || h > 23) return;
    const fans = admirers(m); if (!fans.length) return;
    const home = G.atHome(m);
    // a note under the door (you find it at home)
    if (home && chance(.25)) { const p = pick(fans.filter(f => t - (s0.t['n:' + f.id] || -1e9) > 1440 * 2.5)); if (p && t - (s0.t.note || -1e9) > 1440 && (!G.calm || G.calm.ok('note'))) { // CALM: not over anything else s0.t.note = s0.t.gift = s0.t['n:' + p.id] = t;
      const n = loveNote(p); if (!n) return; G.notes?.deliver(m.id, { from: p.id, kind: n.invite ? 'invite' : 'note', mood: 'love', text: signed(p, n.text), invite: n.invite }); setTimeout(() => G.inner(pick(D.inner?.noteDoor || ['A note under the door.'])), 1200); return; } }
    // flowers left on the step (early, while you're out or asleep), for someone you've been out with
    const door = homeDoor(m); if (door && h < 11 && chance(.15)) { const p = pick(fans.filter(f => (stage(f, m) >= 2 || rel(f.id, m.id).r >= 55) && t - (s0.t['s:' + f.id] || -1e9) > 1440 * 6));
      if (p && t - (s0.t.step || -1e9) > 1440 * 3 && !s0.step.some(x => x.to === m.id)) { s0.t.step = s0.t.gift = s0.t['s:' + p.id] = t; const card = V(p, 'step'), it = { ...pick(D.stepFlowers || [{ flowers: true }]), name: `Flowers from ${p.short}`, desc: card, kind: 'gift', romantic: true };
        s0.step.push({ to: m.id, from: p.id, item: it, card, t, x: door.x, y: door.y }); return; } }
    // something you said, remembered
    if (chance(.12)) for (const p of fans) { const said = s0.said[pk(m.id, p.id)] || [], gave = (s0.gave[pk(m.id, p.id)] ||= []), k = said.find(x => !gave.includes(x) && D.remember?.[x]);
      if (!k || stage(p, m) < 2) continue; gave.push(k); s0.t.gift = t; const R0 = D.remember[k], it = { id: k, ...R0.item, kind: 'gift' };
      G.bag().push(it); G.notes?.deliver(m.id, { from: p.id, kind: 'note', mood: 'love', text: signed(p, fill(V(p, 'remember'), { thing: R0.thing })) + `\n\n(${it.name}, now in your bag.)` }); return; }
  }
  function homeDoor(m) { const hs = m.def.home?.scene; if (!hs) return null; const sc = G.scene(hs); return G.outdoor?.doors?.find(d => d.to === hs) || G.outdoor?.doors?.find(d => G.scene(d.to)?.home?.links && Object.values(G.scene(d.to).home.links).some(l => l.to === hs)) || (sc && null); }
  // flowers on the step: drawn at the door; you pick them up passing by
  function stepCheck(m) { const s0 = S(); if (!s0.step.length) return; s0.step = s0.step.filter(x => mins() - x.t < 2880 && P(x.from));
    if (m.scene !== world.map.id || G.ui.blocking()) return; const x = s0.step.find(e => e.to === m.id && Math.hypot(m.x - (e.x * TS + 8), m.y - (e.y * TS + 16)) < 30); if (!x || (G.calm && !G.calm.ok('flowers'))) return; // CALM: they wait on the step
    s0.step.splice(s0.step.indexOf(x), 1); G.bag().push(x.item); const p = P(x.from); rel(m.id, x.from).r = clamp(rel(m.id, x.from).r + 3, 0, 100);
    G.ui.choose('On the step', `Flowers on the step, and a card in ${p.short}'s hand: “${x.card}”`, [{ t: 'Take them in', f: () => G.toast('In your bag', x.item.name) }]); }
  if (G.venues?.drawers) G.venues.drawers.push((sc, list) => {
    if (sc.id === world.map.id) for (const e of S().step) { if (e.to !== me()?.id) continue; const x = e.x * TS + 8, y = e.y * TS + 15; list.push({ x, y, z: y - 2, drawPerson: ctx => bouquet(ctx, x + 7, y) }); }
    if (L?.blanket && L.scene === sc.id) { const b = L.blanket; list.push({ x: b.x, y: b.y - 6, z: b.y - 30, drawPerson: ctx => blanket(ctx, b.x, b.y) }); } });
  function bouquet(g, x, y) { g.save(); g.fillStyle = 'rgba(40,24,30,.25)'; g.beginPath(); g.ellipse(x, y + 1, 6, 1.8, 0, 0, 7); g.fill(); g.fillStyle = '#f1e6d2'; g.beginPath(); g.moveTo(x - 1.5, y); g.lineTo(x - 5, y - 8); g.lineTo(x + 5, y - 8); g.lineTo(x + 1.5, y); g.fill();
    for (const [dx, dy, c] of [[-3, -9, '#e8a0b0'], [0, -10.5, '#f6f0e6'], [3, -9, '#d8607a'], [-1.5, -12, '#f2c8d0'], [1.8, -12.2, '#e8a0b0']]) { g.fillStyle = c; g.beginPath(); g.arc(x + dx, y + dy, 2, 0, 7); g.fill(); }
    g.fillStyle = '#6f8f5a'; g.fillRect(x - 4.5, y - 8.5, 1.2, 1.2); g.fillRect(x + 3.6, y - 8, 1.2, 1.2); g.fillStyle = '#fffaf2'; g.fillRect(x + 2.5, y - 4, 3.2, 2.2); g.restore(); }
  function blanket(g, x, y) { g.save(); const w = 36, h = 32, x0 = x - w / 2, y0 = y - h + 6; g.fillStyle = 'rgba(60,40,30,.18)'; g.fillRect(x0 + 1, y0 + 2, w, h);
    g.fillStyle = '#f6efe2'; g.fillRect(x0, y0, w, h); g.fillStyle = 'rgba(196,92,96,.42)'; for (let i = 0; i < w; i += 5) g.fillRect(x0 + i, y0, 2.4, h); for (let j = 0; j < h; j += 5) g.fillRect(x0, y0 + j, w, 2.4);
    g.fillStyle = '#b8874f'; g.fillRect(x0 + w - 9, y0 - 2, 8, 6); g.strokeStyle = '#8a6238'; g.lineWidth = .8; g.beginPath(); g.arc(x0 + w - 5, y0 - 2, 3.4, Math.PI, 0); g.stroke();
    g.fillStyle = '#f0a8a0'; g.fillRect(x0 + 3, y0 + h - 6, 2.4, 4.2); g.fillStyle = '#e8b54a'; g.beginPath(); g.arc(x0 + 9, y0 + h - 4, 1.6, 0, 7); g.arc(x0 + 12, y0 + h - 3.4, 1.6, 0, 7); g.fill(); g.restore(); }

  // ---- writing and sending: a love letter, or something from your bag with a note ----
  function letter(npc, l) {
    const m = me(), R = rel(npc.id, m.id), text = pick(l.text), p = clamp(receptive(npc, m) + (l.k === 'brave' ? (R.r >= 45 ? .2 : -.15) : .1), .05, .95), land = chance(p);
    (state.sent ||= []).unshift({ to: npc.id, text, at: mins() }); if (state.sent.length > 30) state.sent.pop();
    soc().bump(npc.id, m.id, land ? 2 : 0, land ? (l.k === 'brave' ? 8 : 5) : -1); if (land) G.memory?.note(npc.id, 'letter');
    const reply = land ? V(npc, 'notes') : V(npc, 'letterNo') || V(npc, 'flirt.miss');
    S().out.push({ due: mins() + 25 + Math.random() * 70, to: m.id, n: { from: npc.id, kind: 'note', mood: land ? 'love' : 'cool', text: signed(npc, reply) } });
    G.toast('Your letter goes', pick(world.lines.notes?.carried || ['A boy on a bicycle takes it, folded twice.']));
  }
  function sendGift(npc, it) {
    const m = me(), likes = npc.def.likes || [], love = likes.includes(it.id) || likes.includes(it.kind) || (it.flowers && likes.includes('flowers')), vars = { name: m.short, me: npc.short };
    G.takeFromBag(it); soc().bump(npc.id, m.id, love ? 7 : 3, it.romantic || it.flowers ? 4 : 0); G.memory?.note(npc.id, 'gift'); const Rg = rel(npc.id, m.id); Rg.gift = (it.name || '').replace(/^(a|an|the) /i, ''); Rg.giftAt = mins();
    const reply = soc().line(npc, love ? 'gift.love' : 'gift.fine', vars) || (love ? 'How did you know?' : 'For me? That\'s sweet.');
    S().out.push({ due: mins() + 30 + Math.random() * 80, to: m.id, n: { from: npc.id, kind: 'note', mood: 'love', text: signed(npc, reply) } });
    G.toast(it.flowers ? 'Left on their step' : 'Sent round', `${it.name}, for ${npc.short}`);
  }
  // the Notes panel's "write to someone" offers these too
  if (G.notes) {
    G.on('noteKinds', (out, npc) => { const m = me(); if (!m || !can(npc, m)) return out; const R = rel(npc.id, m.id), M = rel(m.id, npc.id);
      if (R.r >= 15 || M.r >= 20 || stage(npc, m) >= 1) out.splice(1, 0, { k: 'rm_letter', t: 'A love letter…' });
      if (G.bag().some(it => it.kind === 'gift' || it.flowers)) out.splice(2, 0, { k: 'rm_gift', t: 'Send something with a note…' }); return out; }, { name: 'romance' });
    G.on('write', (npc, k) => { if (k === 'rm_letter') { setTimeout(() => G.romanceUI?.letter?.(npc), 30); return true; } if (k === 'rm_gift') { setTimeout(() => G.romanceUI?.send?.(npc), 30); return true; } return false; }, { name: 'romance' }); }

  // ---- the clock ----
  function tick(dt) {
    const m = me(); if (!m) return; watchDining();
    if (L?.how === 'feel' && L.started && !L.b1 && now() - L.started > 22000 && !G.ui.blocking() && (G.feel?.sailing?.() || G.feel?.driving?.())) { L.b1 = true; runBeats(() => G.ui.close(), L.feelBeats.slice(0, 1)); }
    if ((ambT += dt) > 1.2) { ambT = 0; ambient(); stepCheck(m); }
    const t = Math.floor(clock.time); if (t - lastMin >= 60 || t < lastMin) { const n = Math.min(6, Math.floor((t - lastMin) / 60)); lastMin = t; for (let i = 0; i < Math.max(1, n); i++) hourly(m); prune(); }
  }
  function prune() { const s0 = S(), keys = Object.keys(s0.arc); if (keys.length > 120) keys.sort((a, b) => (s0.arc[a].last || 0) - (s0.arc[b].last || 0)).slice(0, keys.length - 120).forEach(k => delete s0.arc[k]);
    for (const k in s0.t) if (/^(f|a|n|s):/.test(k) || k.includes(':')) { const v = s0.t[k]; if (Array.isArray(v) ? !v.length || mins() - v[v.length - 1] > 1440 : mins() - v > 1440 * 8) delete s0.t[k]; }
    const sk = Object.keys(s0.said); if (sk.length > 60) sk.slice(0, sk.length - 60).forEach(k => { delete s0.said[k]; delete s0.gave[k]; }); s0.out = s0.out.slice(-20); }

  return { loveNote, stage, stageWord, standing, receptive, pref, flirtMenu, flirt, date, takes, dining, live: () => L, areWe, kiss, kissed, ended, seen, sulk, greet, talkItem, letter, sendGift, tick, V, stages: () => D.stages || [], data: D };
}
