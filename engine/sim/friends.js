// FRIENDS: friendship with depth, the way ROMANCE gave love an arc. Per pair (state.friends.arc['a|b']):
//  - stages: acquaintances → friends → close friends → best friends, from how you feel about each other both ways, how many
//    things you've done together and how many kinds; the last is said out loud (by them, or by you when the moment's right),
//    and shown in People and in the talk header in words ("close friends", "best friends, but hurt")
//  - things only friends do (Friends… in conversation): a long lunch, getting ready together at the vanity before a night out,
//    a (girls') night in with films and face masks, a swim at dawn, borrowing from their closet and lending from yours; each a
//    little staged scene (the two of you placed, the camera leaning in, a painted card, a moment or two met your way), or a plan
//    in the diary when the hour's wrong ("Our …" stages it when it comes)
//  - inside jokes born on an evening (the polo's divots, the Fourth's sofa, a lunch's waiter) that come back days later
//  - a friend who covers for you (an outfit sneered at, a row, a scene, someone you stood up) and takes your side in public
//  - a friend who's hurt when you forget them for days, side against them, side with their rival, or don't come; and making up
// Joins through hooks only: talkMenu, talk (when you last spoke), greet, remembered, tick. World-agnostic: words in world.friends.
import { TS, clamp, pick, fill, cap, chance, esc } from '../core/util.js';
import { makeFriendsUI } from '../ui/friends.js';

export function makeFriends(G) {
  const { world, state, clock } = G, D = world.friends || {}, NEED = { friend: 30, close: 55, closeShared: 2, best: 72, bestShared: 4, bestKinds: 3, maxBest: 2, forgetDays: 3, ...(D.need || {}) };
  const S = () => { const s = (state.friends ||= {}); s.arc ||= {}; s.t ||= {}; s.lent ||= []; return s; };
  const me = () => G.me(), P = id => G.people[id], rel = (a, b) => G.social.rel(a, b), peek = (a, b) => state.rel?.[a]?.[b] || { f: 0, r: 0 };
  const pk = (a, b) => (a < b ? a + '|' + b : b + '|' + a), day = () => clock.dayIndex(), mins = () => clock.time;
  const arcOf = (a, b) => (S().arc[pk(a, b)] ||= { n: 0, k: {}, jokes: [] });
  const ui = G.ui, U = makeFriendsUI(G);
  // plan kinds of our own, and what people say about it later
  for (const k of D.plans || []) if (!(world.plans ||= []).some(x => x.id === k.id)) world.plans.push(k);
  { const M = (world.lines.memory ||= {}); for (const k in D.memory || {}) M[k] ||= D.memory[k]; }
  // who someone is: natures; family isn't friendship (People says family)
  const nature = p => new Set([...(p.def.personality || []), ...(p.def.traits || [])]);
  const KIN = new Set(); for (const g of world.relations?.groups || []) if (g.kin) for (const a of g.members) for (const b of g.members) if (a !== b) KIN.add(pk(a, b)); for (const q of world.relations?.pairs || []) if (q.tie === 'family') KIN.add(pk(q.a, q.b));
  const kin = (a, b) => KIN.has(pk(a.id, b.id)) || (a.name.includes(' ') && b.name.includes(' ') && a.name.split(' ').pop() === b.name.split(' ').pop());
  const fem = p => (p.def.look?.sex || p.sex) === 'f';
  const pron = p => { const f = fem(p), n = p?.short || ''; return f ? { they: 'she', them: 'her', their: 'her' } : (p.def.look?.sex || p.sex) === 'm' ? { they: 'he', them: 'him', their: 'his' } : { they: n, them: n, their: n + '\'s' }; };
  const V = (p, s, vars = {}) => { const own = D.replies?.voices?.[p.id]?.[s], gen = D.replies?.generic?.[s]; return fill(pick(own?.length && chance(.65) ? own : gen || own || ['…']), { name: me()?.short || '', who: p.short, ...pron(p), ...vars }); };
  const vars = (p, x = {}) => ({ who: p.short, name: me()?.short || '', ...pron(p), ...x });
  // seeds: the bible's best friends start that way
  if (!S().seeded) { S().seeded = 1; for (const [a, b] of D.seed || []) { const A = arcOf(a, b); A.best = A.best || -1; A.n = Math.max(A.n, NEED.bestShared); A.k = { ...A.k, summer: 1, years: 1, secrets: 1 }; } }

  // ---- where you are with someone ----
  function stage(npc, m = me()) {
    if (!npc || !m || npc === m || npc.extra) return 0; const R = peek(npc.id, m.id), M = peek(m.id, npc.id); if (!R.met && !M.met && !R.f && !M.f) return 0;
    if (kin(npc, m)) return 0; const A = S().arc[pk(m.id, npc.id)] || { n: 0 }, f = (R.f + M.f) / 2;
    if (A.best && f >= NEED.best - 30 && !A.ended) return 4;
    if (f >= NEED.close && (A.n >= NEED.closeShared || A.best)) return 3;
    if (f >= NEED.friend) return 2;
    return R.met || M.met ? 1 : 0; }
  const hurtOf = npc => { const A = S().arc[pk(me()?.id || '', npc.id)]; return A?.hurt && A.hurt.by === me()?.id ? A.hurt : null; };
  function word(npc, m = me()) { const st = stage(npc, m); if (st < 2) return ''; const old = st === 2 && (peek(npc.id, m.id).years || peek(m.id, npc.id).years) && D.oldFriends; return (old || D.stages?.[st] || '') + (hurtOf(npc) ? D.hurt || ', but hurt' : ''); }
  // for the People panel: [label, kind] once you're friends (romance and rivalry speak first there)
  function standing(p) { const st = stage(p); if (st < 2) return null; return [word(p), 'friends']; }
  const bests = (m = me()) => Object.values(G.people).filter(p => p !== m && stage(p, m) === 4);

  // ---- a shared thing: counted, remembered, and it may make you closer, or best friends ----
  function shared(npc, kind, quiet, jokeAt) {
    const m = me(); if (!npc || !m || npc === m || npc.extra || kin(npc, m)) return; const A = arcOf(m.id, npc.id);
    if (jokeAt === undefined && (D.jokes || []).some(j => j.at === kind) && chance(.6)) jokeAt = kind; // an evening like that is where jokes are born
    A.n = (A.n || 0) + 1; A.k[kind] = (A.k[kind] || 0) + 1; A.last = day(); A.seen = day(); const before = A.st || stage(npc, m);
    if (jokeAt) coin(npc, jokeAt, quiet);
    const after = stage(npc, m); A.st = Math.max(A.st || 0, after);
    if (!quiet && after > before && after === 3) setTimeout(() => G.toast('Close friends', `${m.short} and ${npc.short}`, { pri: 2 }), 1200);
    if (!quiet) setTimeout(() => bestMoment(npc), 2400); }
  function canBest(npc, m = me()) { const A = arcOf(m.id, npc.id), R = peek(npc.id, m.id), M = peek(m.id, npc.id), f = (R.f + M.f) / 2;
    return !A.best && !hurtOf(npc) && stage(npc, m) === 3 && f >= NEED.best && (A.n || 0) >= NEED.bestShared && Object.keys(A.k || {}).length >= NEED.bestKinds; }
  function bestMoment(npc, asked) {
    const m = me(), B = D.bestFriend || {}; if (!npc || G.ui.blocking() || npc.scene !== m.scene) return false; if (!canBest(npc)) { if (asked) G.ui.converse(npc, 'smile', [[1, B.you || 'Best friends?'], pick(B.no || ['Ask me again.'])], [{ t: 'Go on', f: () => G.ui.close() }]); return false; }
    if (bests(m).length >= NEED.maxBest) { if (asked) G.ui.converse(npc, 'smile', [pick(B.no || ['Ask me again.'])], [{ t: 'Go on', f: () => G.ui.close() }]); return false; }
    const A = arcOf(m.id, npc.id); A.best = day(); A.st = 4; G.social.bump(npc.id, m.id, 6, 0); G.memory?.note(npc.id, 'best');
    G.social.rumour(fill(B.rumour || '{a} and {b} are best friends', { a: m.short, b: npc.short }), [m.id, npc.id], G.peopleHere().filter(p => p !== m && p !== npc).map(p => p.id).concat(npc.id));
    G.pair(m, npc, 'hug', 3000); G.emote(npc, 'heart', 3000); G.sound?.ui?.('chime');
    U.best(npc, asked ? B.you : pick(B.say), pick(B.inner)); return true; }

  // ---- inside jokes: born on an evening, back days later ----
  function coin(npc, at, quiet) { const m = me(), A = arcOf(m.id, npc.id), have = new Set((A.jokes || []).map(j => j.id)), J = (D.jokes || []).filter(j => (j.at === at || (at && j.at === 'any' && chance(.2))) && !have.has(j.id) && (!j.both || [m, npc].every(p => (p.def.look?.sex || p.sex) === j.both))); /* TALK: a joke that names you both ("ladies") only fits if it's true */ const j = pick(J); if (!j) return null;
    (A.jokes ||= []).push({ id: j.id, t: mins(), n: 0 }); if (A.jokes.length > 6) A.jokes.shift(); if (!quiet) setTimeout(() => ui.inner(fill(j.coin, vars(npc)), { story: true }), 900); return j; }
  const jokeOf = id => (D.jokes || []).find(j => j.id === id);
  function jokeDue(npc) { const A = S().arc[pk(me().id, npc.id)]; if (!A?.jokes?.length) return null; const js = A.jokes.filter(j => mins() - j.t >= 1440 * .8 && (j.said || -1) !== day() && (j.n || 0) < 4); return js.length ? js[Math.floor(Math.random() * js.length)] : null; }
  const lastJoke = npc => { const A = S().arc[pk(me().id, npc.id)]; const j = A?.jokes?.at(-1); return j ? jokeOf(j.id) : null; };

  // ---- when you talk: noted (a friend you haven't seen in days minds); their greeting may be your joke, or hurt ----
  G.on('talk', npc => { const m = me(); if (npc && m && !npc.extra) { const A = S().arc[pk(m.id, npc.id)]; if (A || stage(npc, m) >= 2) { const a = arcOf(m.id, npc.id); a.seen = day(); a.forgotSent = 0; } } return false; }, { priority: 45, name: 'friends:seen' });
  G.on('greet', (g, npc, o) => { const m = me(); if (!npc || o?.phone) return g; const h = hurtOf(npc);
    if (h) { G.emote(npc, 'dots', 1800); return fill(pick(D.hurtLines?.[h.why] || D.hurtLines?.forgot || ['Oh. Hello.']), { other: P(h.other)?.short || 'them', name: m.short }); }
    if (stage(npc, m) >= 2 && chance(.4)) { const j = jokeDue(npc); if (j) { j.n = (j.n || 0) + 1; j.said = day(); const J = jokeOf(j.id); if (J) { G.emote(npc, 'laugh', 2200); setTimeout(() => ui.inner(pick(D.jokeKnow || ['…'])), 2600); return pick(J.line); } } }
    const lent = S().lent.find(x => x.to === m.id && x.from === npc.id && mins() - x.t > 1440 * 4 && !x.asked); if (lent) { lent.asked = 1; return fill(pick(D.acts?.keptLong || ['My {thing}?']), { thing: lent.thing }); }
    return g; }, { priority: 5, name: 'friends' });

  // ---- the Friends… menu, beside Romance… ----
  G.on('talkMenu', c => {
    const { npc } = c, ch = c.choices || [], m = me(); if (!npc || npc.playing || npc.extra || !m) return;
    const main = ch.some(x => x.t === 'Goodbye') && ch.some(x => x.t === 'Chat') && !ch.some(x => x.t === 'Hang up'); if (!main) return;
    // "Our a long lunch" and the rest, when a friend's plan comes due: staged
    c.choices = ch.map(x => { const k = /^Our (.*)$/.exec(x.t)?.[1], pl = k && (world.plans || []).find(p => p.n === k && p.friend); if (!pl) return x; return { t: x.t, f: () => { const plan = state.plans.find(q => !q.done && !q.happened && q.what === pl.id && (q.with === npc.id || q.by === npc.id)); if (plan) { plan.happened = 1; plan.done = 1; } activity(npc, pl.friend, { plan }); } }; });
    if (kin(npc, m) || (peek(npc.id, m.id).f < 20 && peek(m.id, npc.id).f < 25 && stage(npc, m) < 2)) return;
    const i = c.choices.findIndex(x => x.t === 'Romance…' || x.t === 'Quarrel…'); const item = { t: D.menu || 'Friends…', f: () => friendsMenu(npc) };
    c.choices = i >= 0 ? [...c.choices.slice(0, i), item, ...c.choices.slice(i)] : [...c.choices, item];
  }, { priority: 11, name: 'friends:talk' });
  function friendsMenu(npc) {
    const m = me(), st = stage(npc, m), A = D.acts || {}, h = clock.hour(), o = [], hurt = hurtOf(npc), both = fem(m) && fem(npc), at = (kind, f) => o.push({ t: kind, f });
    if (hurt) at(fill(A.makeUp?.t || 'Make it up to {them}…', pron(npc)), () => makeUp(npc));
    else {
      const lunchOpen = h >= 11.5 && h < 15.5; at(lunchOpen ? A.lunch.t : `${A.lunch.plan}…`, () => (lunchOpen ? lunchWhere(npc) : planIt(npc, 'fr_lunch', 1)));
      const night = tonight(); if (night && h >= 15.5 && h < Math.min(22, night.from)) at(A.ready.t, () => activity(npc, 'ready', { night }));
      if (st >= 3) { const eve = h >= 18.5 && h < 23.5; at(eve ? (both ? A.nightIn.girls : A.nightIn.t) : `${A.nightIn.plan}…`, () => (eve ? activity(npc, 'nightIn') : planIt(npc, 'fr_night_in', 0)));
        const dawnOk = h >= (A.dawn.hours?.[0] ?? 5) && h < (A.dawn.hours?.[1] ?? 8.5) && ['summer', 'spring'].includes(clock.season()) && !['rain', 'storm'].includes(state.weather); at(dawnOk ? A.dawn.t : `${A.dawn.plan}…`, () => (dawnOk ? activity(npc, 'dawn') : planIt(npc, 'fr_dawn', 1)));
        if (sameSex(npc, m)) { at(A.borrow.t, () => borrow(npc)); at(A.lend.t, () => lend(npc)); } }
      for (const x of S().lent.filter(x => x.to === m.id && x.from === npc.id)) at(fill(A.giveBack.t, { thing: x.thing }), () => giveBack(npc, x));
      if (canBest(npc) && bests(m).length < NEED.maxBest) at(fill(A.best.t, pron(npc)), () => { G.ui.close(); bestMoment(npc, true); }); }
    o.push({ t: 'Back', f: () => G.social.talk(npc) });
    G.ui.converse(npc, hurt ? 'sad' : 'smile', [hurt ? pick(D.hurtLines?.refuse || ['Not now.']) : pick(D.open || ['Yes?'])], o); }
  const sameSex = (a, b) => (a.def.look?.sex || a.sex) === (b.def.look?.sex || b.sex);
  // tonight's night out, if there is one: a set piece, tonight's party
  function tonight() { const L = G.nights?.upcoming?.(0)?.find(u => !u.n.day && clock.hour() < (u.e.from ?? 19)); if (L) return { name: L.n.name, from: L.e.from ?? 19, place: L.e.place }; const pp = G.partyPlace?.(), pl = pp && G.places[pp]; return pl ? { name: pl.name, from: 21, place: pp } : null; }
  function planIt(npc, kindId, dayAhead) { const k = (world.plans || []).find(p => p.id === kindId); if (!k) return; const d = clock.dayIndex() + dayAhead, at = d * 1440 + Math.round(k.hours[0] * 60), m = me();
    if (at < clock.time + 30) return planIt(npc, kindId, dayAhead + 1);
    const pl = { id: (state.plans.at(-1)?.id || 0) + 1, with: npc.id, by: m.id, what: k.id, place: k.place === 'visit' ? `visit:${m.id}` : k.place, act: k.act, at, until: at + 150, tag: 'friends', comes: true };
    state.plans.push(pl); G.social.bump(npc.id, m.id, 2, 0); G.ui.converse(npc, 'smile', [pick(['Yes. Write it down. I\'ll write it down too.', 'It\'s in the diary. In ink.', 'Perfect. Don\'t be late. Be a little late.'])], [{ t: 'Go on', f: () => G.ui.close() }]); G.toast('In your diary', `${cap(k.n)} with ${npc.short}, ${G.when(at)}`); }

  // =====================================================================================================================
  // THE THINGS FRIENDS DO, staged
  // =====================================================================================================================
  let L = null; // the activity in progress
  const hold = p => { p.hold = 'friends'; p.moving = false; p.path = null; p.route = null; p.follow = null; };
  const put = (p, sc, x, y, pose, face) => { p.scene = sc; p.x = x; p.y = y; p.pose = pose || 'stand'; p.face = face || p.face; p.moving = false; p.path = null; if (p.playing) p.sitting = pose === 'sit'; };
  const objsOf = (scId, t) => (G.scene(scId)?.objects || []).filter(o => o.kind === 'furniture' && o.t === t);
  const homeOf = p => p.def.home?.scene;
  function lunchWhere(npc) { const places = (D.acts.lunch.places || []).map(id => G.places[id]).filter(pl => pl && (!pl.open || (clock.hour() >= pl.open[0] && clock.hour() < pl.open[1] - 1)) && (G.venues?.defs || []).some(d => d.id === pl.id && d.type === 'menu'));
    if (!places.length) return G.ui.converse(npc, 'smile', ['Everywhere good is shut. Tomorrow?'], [{ t: 'Tomorrow', f: () => planIt(npc, 'fr_lunch', 1) }]);
    G.ui.converse(npc, 'smile', [pick(['Where? Somewhere they know us. Or somewhere they don\'t.', 'Lunch! Yes. Where?'])], places.map(pl => ({ t: fill(D.acts.lunch.when || 'Lunch: {place}', { place: pl.name }), f: () => activity(npc, 'lunch', { place: pl.id }) })).concat([{ t: 'Back', f: () => friendsMenu(npc) }])); }
  function activity(npc, kind, o = {}) {
    const m = me(), A = D.acts[kind], h = hurtOf(npc); if (!A || L) return; if (h) return G.ui.converse(npc, 'sad', [pick(D.hurtLines?.refuse || ['Not now.'])], [{ t: 'Go on', f: () => G.ui.close() }]);
    G.ui.close(); L = { npc, kind, A, o, spark: 0, n: 0, landed: 0, film: pick(D.films || ['an old film']), mask: pick(D.masks || ['green clay']) };
    let scene = null, spots = null;
    if (kind === 'lunch') { const d = (G.venues?.defs || []).find(x => x.id === (o.place || D.acts.lunch.places?.[0]) && x.type === 'menu'), ss = d && G.venues.pickSeats(d, 2); if (ss?.length >= 2 && !ss.some(s => s.standing)) { scene = d.scene; L.venue = d; spots = ss.map(s => ({ x: s.px, y: s.py, pose: s.pose || 'sit', face: s.face, seat: s })); } }
    if (kind === 'nightIn') { const hs = homeOf(m), so = objsOf(hs, 'sofa')[0] || objsOf(hs, 'loveseat')[0]; if (so) { scene = hs; const cx = so.x + (so.f.w || 1) * TS / 2, cy = so.y + 6; spots = [{ x: cx - 9, y: cy, pose: 'sit', face: 'down' }, { x: cx + 9, y: cy, pose: 'sit', face: 'down' }]; } }
    if (kind === 'ready') { const hs = homeOf(m), va = objsOf(hs, 'vanity')[0] || (homeOf(npc) && objsOf(homeOf(npc), 'vanity')[0]); if (va) { scene = va === objsOf(hs, 'vanity')[0] ? hs : homeOf(npc); const cx = va.x + (va.f.w || 1) * TS / 2, cy = va.y + 6; spots = [{ x: cx, y: cy, pose: 'sit', face: 'up' }, { x: cx + 15, y: cy + 4, pose: 'stand', face: 'left' }]; L.vanity = va; } }
    if (kind === 'dawn') { const pl = G.places[A.place], sp = (pl?.spots || []).filter(Array.isArray); const s0 = sp[Math.floor(sp.length / 2)]; if (!s0) { L = null; return; } scene = pl?.scene || world.map.id; spots = [{ x: (s0[0] + .5) * TS - 9, y: (s0[1] + .5) * TS + 4, pose: 'swim', face: 'down' }, { x: (s0[0] + .5) * TS + 9, y: (s0[1] + .5) * TS + 4, pose: 'swim', face: 'down' }]; }
    if (!spots) { scene = m.scene; spots = [{ x: m.x, y: m.y, pose: m.pose === 'sit' ? 'sit' : 'stand' }, { x: npc.scene === m.scene ? npc.x : m.x + 16, y: npc.scene === m.scene ? npc.y : m.y, pose: 'stand' }]; }
    const go = () => { hold(npc); put(npc, scene, spots[1].x, spots[1].y, spots[1].pose, spots[1].face || (spots[1].x < spots[0].x ? 'right' : 'left'));
      if (m.scene !== scene) G.place(m, scene, Math.floor(spots[0].x / TS), Math.floor((spots[0].y - 4) / TS));
      put(m, scene, spots[0].x, spots[0].y, spots[0].pose, spots[0].face || (spots[0].x < spots[1].x ? 'right' : 'left'));
      if (kind === 'dawn') { m.wet = npc.wet = true; G.pcacheClear?.(); }
      if (L.venue) L.tables = spots.map((s, i) => { const T = G.venues.sitDown(i ? npc : m, L.venue, s.seat, { items: treat(L.venue) }); T.phase = 'served'; T.until = 1e12; T.minutes = 999; T.servedAt = clock.time; return T; });
      L.scene = scene; G.moment?.((spots[0].x + spots[1].x) / 2, (spots[0].y + spots[1].y) / 2 - 16, 9e5, G.scene(scene)?.outdoor ? 1.9 : 1.75); };
    ui.fade(go, () => U.card(kind, L, fill(pick(A.open), { ...vars(npc), film: L.film, mask: L.mask }), [{ t: 'Go on', f: () => beats(kind === 'ready' ? () => readyChoices() : () => finish()) }]), 600);
  }
  function treat(d) { const it = (G.venues.items?.(d) || []).filter(x => x.food); return it.length ? [pick(it), pick(it)] : []; }
  function beats(done) { const list = (D.beats?.[L.kind] || []).slice(); let i = 0; const next = () => { if (!L) return; const B = list[i++]; if (!B) return done();
      U.card(L.kind, L, fill(pick(B.text), vars(L.npc)), B.choices.map(c => ({ t: fill(c.t, vars(L.npc)), f: () => react(c, next) }))); }; next(); }
  function pref(npc, s) { const St = D.styles?.[s]; if (!St) return 0; const N = nature(npc); let k = 0; for (const t of St.likes || []) if (N.has(t)) k++; for (const t of St.dislikes || []) if (N.has(t)) k--; return clamp(k, -2, 2); }
  function react(c, next) { const npc = L.npc, m = me(), R = peek(npc.id, m.id), pf = pref(npc, c.s), p = clamp(.45 + R.f / 200 + pf * .15 + ((npc.mood ?? 60) - 50) / 300, .08, .95), land = chance(p);
    L.n++; if (land) { L.landed++; L.spark += 1 + (pf > 0 ? .5 : 0); G.emote(npc, c.s === 'laugh' || c.s === 'gossip' ? 'laugh' : 'heart', 2400); if (c.s === 'comfort') G.pair(m, npc, 'hug', 2000); else if (c.s === 'dare' || c.s === 'laugh') G.pair(m, npc, 'toast', 1400); } else { L.spark -= .5; G.emote(npc, 'dots', 1800); }
    const said = fill(c.t, vars(npc)); ui.inner(/^["“]/.test(said) ? 'You say it: ' + said : 'You ' + said.charAt(0).toLowerCase() + said.slice(1).replace(/[.!]?$/, '.'));
    G.ui.converse(npc, land ? 'smile' : 'neutral', [land ? V(npc, c.s) : V(npc, 'flat')], [{ t: 'Go on', f: () => { G.ui.close(); setTimeout(next, 150); } }]); }
  // getting ready: your face at the vanity, something borrowed, then out together
  function readyChoices() { if (!L) return; const npc = L.npc, A = L.A, night = L.o.night || tonight(), o = [];
    if (L.vanity && ui.vanity) o.push({ t: A.mirror, f: () => { ui.vanity((mk, st) => { const m = me(); m.makeup = mk; m.wet = st.wet; m.polish = clamp(m.polish + 34 + (st.perfume ? 10 : 0), 0, 100); m.mood = clamp(m.mood + 8, 0, 100); G.pcacheClear?.(); setTimeout(() => { if (L) { G.say(npc, fill(pick(A.after), vars(npc))); readyChoices(); } }, 400); }); } });
    if (stage(npc) >= 3 && sameSex(npc, me())) o.push({ t: fill(A.borrow, vars(npc)), f: () => borrow(npc, () => readyChoices()) });
    if (night) o.push({ t: fill(A.go, { night: night.name }), f: () => { const n = npc; finish(() => { n.follow = me().id; n.goalKey = null; G.nights && G.nights.goWith?.(n); }); } });
    o.push({ t: A.skip, f: () => finish() });
    U.card('ready', L, night ? fill(A.need, { night: night.name }) : fill(pick(A.after), vars(npc)), o); }
  function finish(after) {
    if (!L || L.over) return; L.over = true; const { npc, kind, A } = L, m = me(), good = L.spark >= .5 || !L.n, mins0 = A.mins || 90;
    G.social.bump(npc.id, m.id, good ? 7 : 3, 0); m.mood = clamp(m.mood + (good ? 12 : 5), 0, 100); npc.mood = clamp((npc.mood ?? 60) + 8, 0, 100);
    if (kind === 'lunch') { G.feed?.(m, 40); const price = 140; if (!state.cheats.money) m.money = Math.max(0, m.money - (L.o.treat ? price : Math.ceil(price / 2))); }
    if (kind === 'dawn') { G.freshen?.(m, 60); m.energy = clamp(m.energy + 6, 0, 100); }
    if (kind === 'nightIn') { m.energy = clamp(m.energy - 8, 0, 100); m.polish = clamp(m.polish + 6, 0, 100); }
    G.memory?.note(npc.id, 'evening', { place: (A.title || kind).toLowerCase() }); shared(npc, kind, true, kind);
    const release = () => { const l = L; L = null; if (!l) return; if (npc.hold === 'friends') npc.hold = null; npc.goalKey = null; if (l.tables) for (const T of l.tables) { T.phase = 'eaten'; T.items.forEach(x => (x.eaten = true)); if (G.venues.live()[T.seat.key] === T) G.venues.clearTable(T); }
      if (m.pose === 'swim') { m.pose = 'stand'; m.y -= 2 * TS; } if (npc.pose === 'swim') { npc.pose = 'stand'; npc.y -= 2 * TS; } if (m.sitting && !l.tables) { m.sitting = false; m.pose = 'stand'; } if (npc.pose === 'sit' && !l.tables) npc.pose = 'stand';
      G.moment?.(m.x, m.y, 1, 1); G.ui.close(); setTimeout(() => { after?.(); setTimeout(() => { if (npc.follow !== m.id) G.life?.decide?.(npc, true); }, 4000); bestMoment(npc); }, 300); };
    L.release = release; const show = () => U.card(kind, L, fill(pick(A.after || ['…']), vars(npc)), [{ t: 'Go on', f: release }]);
    if (kind === 'ready') return release();
    ui.fade(() => { state.time += mins0; }, () => { show(); const j = lastJoke(npc); if (j && (S().arc[pk(m.id, npc.id)]?.jokes || []).at(-1)?.t > mins() - mins0 - 5) setTimeout(() => ui.inner(fill(j.coin, vars(npc)), { story: true }), 600); }, 700); }

  // ---- borrowing and lending ----
  const wearable = o => o && !(o.for || []).some(t => t === 'swim' || t === 'sleep' || t === 'work') && !/uniform/i.test(o.name || '');
  function borrow(npc, back) { const m = me(), A = D.acts.borrow, list = (G.wardrobe(npc) || []).filter(wearable).filter(o => !S().lent.some(x => x.from === npc.id && x.id === o.id)).slice(0, 7);
    if (!list.length) return G.ui.converse(npc, 'smile', [fill(A.none, vars(npc))], [{ t: 'Go on', f: () => (back ? back() : G.ui.close()) }]);
    U.closet(fill(A.title, vars(npc)), fill(A.ask, vars(npc)), npc, list, o => { const thing = (o.name || 'dress').replace(/^(a|an|her|his|the) /i, ''), id = 'own_lent_' + npc.id + '_' + o.id;
      G.venues?.addOutfit?.(m, { ...o, id, name: `${npc.short}'s ${thing}`, borrowed: npc.id, for: o.for }); S().lent.push({ from: npc.id, to: m.id, id: o.id, own: id, thing, t: mins() }); m.outfit = id; m.dressedByPlayer = true; G.pcacheClear?.();
      shared(npc, 'borrow', true); G.say(npc, fill(A.took, vars(npc))); G.toast('Borrowed', `${npc.short}'s ${thing}`, { pri: 1 }); back ? setTimeout(back, 900) : null; }, back); }
  function lend(npc) { const m = me(), A = D.acts.lend, list = (G.wardrobe(m) || []).filter(wearable).slice(0, 8);
    U.closet(A.title, fill(A.ask, vars(npc)), m, list, o => { const thing = (o.name || 'dress').replace(/^(a|an|her|his|the|my) /i, ''), w = G.wardrobe(npc), id = 'lent_' + m.id + '_' + o.id;
      if (!w.some(x => x.id === id)) w.push({ ...o, id, name: `${m.short}'s ${thing}`, lent: m.id }); S().lent.push({ from: m.id, to: npc.id, id, thing, t: mins(), back: mins() + 1440 * 2 }); npc.outfit = id; npc.dressedByPlayer = true; G.pcacheClear?.();
      shared(npc, 'lend', true); G.social.bump(npc.id, m.id, 5, 0); G.memory?.note(npc.id, 'gift'); G.ui.converse(npc, 'smile', [fill(A.gave, vars(npc))], [{ t: 'Go on', f: () => G.ui.close() }]); }); }
  function giveBack(npc, x) { const m = me(), own = G.venues?.owned?.(m), i = own ? own.findIndex(o => o.id === x.own) : -1; if (i >= 0) { own.splice(i, 1); G.venues.syncWardrobe?.(m); } if (m.outfit === x.own) { m.outfit = null; m.dressedByPlayer = false; G.pcacheClear?.(); }
    S().lent.splice(S().lent.indexOf(x), 1); G.social.bump(npc.id, m.id, 3, 0); G.ui.converse(npc, 'smile', [fill(pick(D.acts.giveBack.say), vars(npc))], [{ t: 'Go on', f: () => G.ui.close() }]); }
  // what you lent comes back (and is put back on their own clothes); after a load, it's back on their rail
  function lentTick() { const m = me(); for (const x of S().lent.slice()) { if (x.from !== m.id) continue; const p = P(x.to); if (!p) { S().lent.splice(S().lent.indexOf(x), 1); continue; } const w = G.wardrobe(p);
      if (mins() >= x.back) { const i = w.findIndex(o => o.id === x.id); if (i >= 0) w.splice(i, 1); if (p.outfit === x.id) { p.outfit = null; p.dressedByPlayer = false; } S().lent.splice(S().lent.indexOf(x), 1); G.notes?.deliver(m.id, { from: p.id, kind: 'note', text: `${fill(D.acts.returned, { thing: x.thing })}\n— ${p.short}` }); G.memory?.note(p.id, 'lent', { place: x.thing }); continue; }
      if (!w.some(o => o.id === x.id)) { const src = (G.wardrobe(m) || []).find(o => x.id.endsWith('_' + o.id)); if (src) w.push({ ...src, id: x.id, name: `${m.short}'s ${x.thing}`, lent: m.id }); } } }

  // ---- a friend in public: covering for you; hurt when you've let them down ----
  G.on('remembered', (npcId, kind, data) => { const m = me(), who = P(npcId); if (!m || !who) return; const s = S();
    // hurt: they're a close friend and you let them down
    if (stage(who, m) >= 3) { const A = arcOf(m.id, who.id);
      if (kind === 'sided_against') hurt(who, 'sided', 2, data?.other); else if (kind === 'stood_up') hurt(who, 'stood', 1); }
    if (kind === 'sided_with' && data?.other) for (const f of G.peopleHere()) { if (f === who || f === m || f.extra || stage(f, m) < 3) continue; if (peek(f.id, who.id).f <= -20 && Math.hypot(f.x - m.x, f.y - m.y) < 14 * TS) hurt(f, 'rival', 1, who.id); }
    // covering: a close friend here takes your side
    const cover = { outfit_no: 'outfit', quarrel: 'side', insulted: 'side', drink_thrown: 'side', jealous: 'jealous' }[kind]; if (!cover || mins() - (s.t.cover || -1e9) < 120) return;
    const f = G.peopleHere().filter(p => p !== m && p !== who && !p.extra && !p.hold && stage(p, m) >= 3 && !hurtOf(p) && Math.hypot(p.x - m.x, p.y - m.y) < 13 * TS && peek(p.id, who.id).f < 40).sort((a, b) => stage(b, m) - stage(a, m))[0]; if (!f) return;
    s.t.cover = mins(); setTimeout(() => { if (f.scene !== m.scene) return; f.face = who.x > f.x ? 'right' : 'left'; G.say(f, fill(pick(D.cover?.[cover] || D.cover?.side || ['Leave it.']), { other: who.short, name: m.short })); G.emote(f, 'bang', 1800);
      if (cover === 'outfit') G.social.bump(who.id, m.id, 2, 0); G.social.bump(f.id, who.id, -3, 0); G.social.bump(f.id, m.id, 2, 0); G.memory?.note(f.id, 'took_your_side'); setTimeout(() => ui.inner(fill(pick(D.cover?.inner || ['…']), { who: f.short })), 2200); }, cover === 'outfit' ? 3600 : 2600);
    if (kind === 'stood_up') { const fr = Object.values(G.people).find(p => p !== who && p !== m && !p.extra && stage(p, m) >= 3 && !hurtOf(p) && peek(p.id, who.id).f >= 20); if (fr && chance(.5)) { G.social.bump(who.id, m.id, 4, 0); G.memory?.note(fr.id, 'covered'); setTimeout(() => ui.inner(fill(D.cover?.stood || '', { who: fr.short, other: who.short, ...pron(fr) })), 1800); } }
  }, { name: 'friends' });
  function hurt(npc, why, lv, other) { const A = arcOf(me().id, npc.id); if (A.hurt && A.hurt.lv >= lv) return; A.hurt = { by: me().id, why, lv, t: mins(), other }; G.social.bump(npc.id, me().id, -4 * lv, 0); G.emote(npc, 'tear', 2200); }
  function makeUp(npc) { const m = me(), MU = D.makeUp || {}, h = hurtOf(npc), j = lastJoke(npc), gift = G.bag().find(it => it.kind === 'gift' || it.flowers), o = [];
    const tryIt = (k, bonus) => () => { const N = nature(npc), R = peek(npc.id, m.id); let p = .45 + R.f / 200 + bonus - (h?.lv || 1) * .12 + (N.has('kind') ? .18 : 0) - (N.has('proud') ? .14 : 0) - (N.has('jealous') ? .08 : 0) - (N.has('hothead') ? .08 : 0);
      if (k === 'gift' && gift) { G.takeFromBag(gift); if ((npc.def.likes || []).includes(gift.id) || (gift.flowers && (npc.def.likes || []).includes('flowers'))) p += .12; }
      const ok = chance(clamp(p, .1, .95)), you = fill(MU.you?.[k] || '…', { joke: j ? pick(j.line) : '' });
      if (ok) { const A = arcOf(m.id, npc.id); A.hurt = null; G.social.bump(npc.id, m.id, 5, 0); G.memory?.note(npc.id, 'made_up'); G.pair(m, npc, 'hug', 2600); G.emote(npc, 'heart', 2400); setTimeout(() => ui.inner(pick(MU.inner || ['…'])), 2400); }
      else G.social.bump(npc.id, m.id, 1, 0);
      G.ui.converse(npc, ok ? 'smile' : 'sad', [[1, you], pick(ok ? MU.yes : MU.no)], ok && k === 'lunch' && clock.hour() >= 11.5 && clock.hour() < 15.5 ? [{ t: 'Lunch, then', f: () => lunchTreat(npc) }] : [{ t: 'Go on', f: () => G.ui.close() }]); };
    o.push({ t: MU.sorry, f: tryIt('sorry', .05) }); if (j) o.push({ t: fill(MU.joke, { joke: pick(j.line) }), f: tryIt('joke', .35) }); if (gift) o.push({ t: fill(MU.gift, pron(npc)), f: tryIt('gift', .15) }); if (clock.hour() >= 11.5 && clock.hour() < 15.5) o.push({ t: MU.lunch, f: tryIt('lunch', .25) });
    o.push({ t: 'Not now', f: () => G.ui.close() }); G.ui.converse(npc, 'sad', [fill(pick(D.hurtLines?.[h?.why] || D.hurtLines?.forgot || ['…']), { other: P(h?.other)?.short || 'them' })], o); }
  function lunchTreat(npc) { const places = (D.acts.lunch.places || []).filter(id => G.places[id]); activity(npc, 'lunch', { place: places[0], treat: true }); }

  // ---- the clock: a friend you've forgotten for days notices; at a night, they come and stand by you and say your joke ----
  let acc = 0;
  function tick(dt) { if ((acc += dt) < 2) return; acc = 0; const m = me(); if (!m) return; const s = S(); lentTick();
    // a card dismissed some other way (Esc) doesn't leave them held: the activity ends as it would have
    if (L && L.card && !L.card.isConnected && !G.ui.blocking()) { if (!L.gapAt) L.gapAt = performance.now(); else if (performance.now() - L.gapAt > 2500) { L.gapAt = 0; if (L.over) L.release?.(); else finish(); } } else if (L) L.gapAt = 0;
    if (Math.floor(mins()) % 60 < 3 && mins() - (s.t.daily || -1e9) > 600) { s.t.daily = mins(); for (const k in s.arc) { const A = s.arc[k], [a, b] = k.split('|'), id = a === m.id ? b : b === m.id ? a : null; if (!id) continue; const p = P(id); if (!p || p.extra) continue;
        if (A.hurt && mins() - A.hurt.t > 1440 * 6) { A.hurt = null; continue; }
        if (stage(p, m) >= 3 && A.seen != null && day() - A.seen >= NEED.forgetDays && !A.hurt && !A.forgotSent) { A.forgotSent = 1; hurt(p, 'forgot', 1); if (D.hurtLines?.note?.forgot && (!G.calm || G.calm.ok('note'))) G.notes?.deliver(m.id, { from: p.id, kind: 'note', mood: 'cool', text: `${D.hurtLines.note.forgot}\n— ${p.short}` }); }
        if (A.seen == null) A.seen = day(); } }
    // at a night out: a best or close friend comes to say your joke, once a night
    const Lv = G.nights?.live?.(); if (Lv && G.nights.near(Lv.e) && !G.ui.blocking() && mins() - (s.t.nightJoke || -1e9) > 240) { const f = G.peopleHere().find(p => p !== m && !p.extra && !p.hold && stage(p, m) >= 3 && !hurtOf(p) && Math.hypot(p.x - m.x, p.y - m.y) < 9 * TS); const j = f && jokeDue(f);
      if (f && (!G.calm || G.calm.ok('glance', 3000))) { s.t.nightJoke = mins(); const J = j && jokeOf(j.id); const line = J ? pick(J.line) : fill(pick((D.nightsSay || []).filter(x => !x.includes('{joke}'))) || 'There you are.', vars(f)); if (j) { j.n = (j.n || 0) + 1; j.said = day(); }
        f.face = m.x > f.x ? 'right' : 'left'; G.say(f, line); G.emote(f, J ? 'note' : 'heart', 2200); if (J) setTimeout(() => ui.inner(pick(D.jokeKnow || ['…'])), 2600); } }
    prune(); }
  function prune() { const s = S(), keys = Object.keys(s.arc); if (keys.length > 160) keys.sort((a, b) => (s.arc[a].last || 0) - (s.arc[b].last || 0)).slice(0, keys.length - 160).forEach(k => { if (!s.arc[k].best) delete s.arc[k]; }); s.lent = s.lent.filter(x => P(x.from) && P(x.to)).slice(-20); }
  G.on('tick', dt => tick(dt), { name: 'friends' });

  return { stage, word, standing, shared, coin, bests, hurtOf, activity, menu: friendsMenu, bestMoment, canBest, live: () => L, arc: (p, m = me()) => S().arc[pk(m.id, p.id)] || null, jokeOf, data: D, ui: U,
    // People: a section on their page, in words
    section(p, sec) { const m = me(); if (!p || p === m || stage(p, m) < 2) return; const A = S().arc[pk(m.id, p.id)] || { k: {} }, W = { lunch: 'long lunches', ready: 'getting ready together', nightIn: 'nights in', dawn: 'swims at dawn', borrow: 'clothes borrowed', lend: 'clothes lent', night: 'nights out together', stood: 'standing together', fireworks: 'the fireworks', divots: 'the divots', regatta: 'the regatta', pier: 'the end of the pier', photo: 'a photograph', sea: 'the sea in your clothes', plan: 'plans', summer: 'every summer since you were six', years: 'years of it', secrets: 'secrets kept' };
      const things = Object.keys(A.k || {}).filter(k => W[k]).map(k => W[k]), j = A.jokes?.at(-1) && jokeOf(A.jokes.at(-1).id), h = hurtOf(p), lent = S().lent.filter(x => (x.from === p.id && x.to === m.id) || (x.to === p.id && x.from === m.id));
      sec('Your friendship', `<p class="q">${cap(word(p))}${h ? `: ${h.why === 'forgot' ? 'they think you forgot them' : h.why === 'sided' ? 'you took a side against them' : h.why === 'rival' ? 'you stood with someone they can\'t stand' : 'you didn\'t come'}` : ''}.</p>${things.length ? `<p class="q">${cap(things.slice(0, 6).join(', '))}.</p>` : ''}${j ? `<p class="q">Your joke: “${esc(j.line[0])}”</p>` : ''}${lent.map(x => `<p class="q">${esc(x.from === m.id ? `${p.short} has your ${x.thing}.` : `You have ${p.short}'s ${x.thing}.`)}</p>`).join('')}`); } };
}
