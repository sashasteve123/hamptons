// Other people's lives: friendships, crushes, romances and quarrels between the people you are not playing,
// grown from time spent near each other, their natures and how well they suit. Slow and believable: a few
// changes a week, each one a rumour that travels (so you hear about it) and a flag the drama engine can read
// (state.flags.life_dating_a_b, life_fallout_a_b, life_movein_a_b). The authored story is respected: family is
// never romance, people the story has spoken for never start or end an affair here, and authored feelings only
// drift a little either side of where relations.js puts them. World data: world.relations.lives.
// TOWN: couples have ups and downs (a quarrel, a rough patch, making it up or ending it), feuds start and cool;
// every change goes to whoever listens (`on(fn)`: sim/town.js stages it as a scene you can come across, and people
// ask you what to do about it), and `happen(kind, a, b)` makes one happen on purpose (your advice, a party scene).
// Nothing here is marriage-like: nobody proposes, gets engaged or marries (an authored engagement stays a fact).
import { strHash, clamp, fill } from '../core/util.js';

const SAME = ['snob', 'bookworm', 'sporty', 'party_animal', 'artistic', 'outdoorsy', 'foodie', 'night_owl', 'early_riser', 'musical', 'devout', 'gossip', 'homebody', 'romantic'];
const CLASH = [['party_animal', 'homebody'], ['workaholic', 'lazy'], ['gossip', 'loner'], ['early_riser', 'night_owl'], ['snob', 'kind'], ['ambitious', 'lazy'], ['devout', 'party_animal']];

export function makeLives(G) {
  const { world, clock } = G, cfg = { ...(world.relations.lives || {}), ...(world.town?.lives || {}) }, L = () => world.lines?.nature?.rumours || {}, TL = () => world.town?.rumours || {};
  const S = () => (G.state.life ||= {});
  const T = p => (p._traits ||= new Set(p.def.personality || []));
  const pk = (a, b) => (a < b ? a + '|' + b : b + '|' + a), fk = (a, b) => (a < b ? a + '_' + b : b + '_' + a);
  const rel = (a, b) => G.social.rel(a, b);
  // ---- what the story has already settled ----
  const AUTH = new Set(), KIN = new Set(), SPOKEN = new Set([...(cfg.noRomance || []), ...(cfg.spokenFor || [])]), seeded = {};
  for (const g of world.relations.groups || []) for (const a of g.members) for (const b of g.members) if (a !== b) { AUTH.add(pk(a, b)); if (g.kin) KIN.add(pk(a, b)); }
  for (const p of world.relations.pairs || []) { AUTH.add(pk(p.a, p.b)); seeded[p.a + '>' + p.b] = p.f ?? 0; if (!p.oneWay) seeded[p.b + '>' + p.a] = p.f ?? 0;
    if ((cfg.kinTies || []).includes(p.tie)) KIN.add(pk(p.a, p.b)); if ((p.r || 0) >= 35 || (cfg.spokenTies || []).includes(p.tie)) { SPOKEN.add(p.a); SPOKEN.add(p.b); } }
  const surname = p => p.name.trim().split(/\s+/).slice(-1)[0];
  const kin = (a, b) => KIN.has(pk(a.id, b.id)) || (a.name.includes(' ') && b.name.includes(' ') && surname(a) === surname(b));
  const adult = p => (p.def.age || 30) >= 20 && (p.def.age || 30) <= 64;
  const gapOk = (a, b) => { const x = a.def.age || 30, y = b.def.age || 30; return Math.abs(x - y) <= (Math.min(x, y) < 30 ? 9 : 14); };
  const spark = (a, b) => strHash(pk(a.id, b.id) + ':spark') % 100 < (cfg.spark ?? 20); // not everyone has chemistry with everyone
  const canRomance = (a, b) => adult(a) && adult(b) && gapOk(a, b) && !kin(a, b) && !SPOKEN.has(a.id) && !SPOKEN.has(b.id) && spark(a, b);
  const partnerOf = id => G.social.partnerOf(id);
  // ---- how well two natures suit: -1..1 ----
  function compat(a, b) {
    const A = T(a), B = T(b); let c = 0;
    for (const t of SAME) if (A.has(t) && B.has(t)) c += .22;
    for (const [x, y] of CLASH) if ((A.has(x) && B.has(y)) || (A.has(y) && B.has(x))) c -= .22;
    if (A.has('kind') || B.has('kind')) c += .12; if (A.has('social_butterfly') || B.has('social_butterfly')) c += .08;
    if (A.has('hothead') && B.has('hothead')) c -= .35; else if (A.has('hothead') || B.has('hothead')) c -= .08;
    if (A.has('vain') && B.has('vain')) c -= .15; if (A.has('jealous') || B.has('jealous')) c -= .06; if (A.has('loner') || B.has('loner')) c -= .1;
    if ((A.has('snob') && (b.money || 0) < 600) || (B.has('snob') && (a.money || 0) < 600)) c -= .25;
    return clamp(c, -1, 1);
  }
  // ---- moved in together: applied to their homes at the start ----
  function applyMoves() { for (const [id, m] of Object.entries(S().moved || {})) { const p = G.people[id]; if (!p) continue; p._home0 ||= p.def.home; p.def.home = { ...p._home0, scene: m.scene, bed: m.bed, shared: 1 }; } }

  // ---- the week's news ----
  const recent = () => (S().ev ||= []).filter(e => e.t > clock.time - 7 * 1440 && !e.o); // LIVES: (e.o: an outing sim/outings.js logged for the town to overhear; not this budget)
  let unlimited = false; const budget = () => unlimited || recent().length < (cfg.perWeek ?? 4);
  function news(kind, a, b, place, quiet) {
    const s = S(); s.ev ||= []; s.ev.push({ t: Math.round(clock.time), k: kind, a: a.id, b: b.id, p: place || null }); if (s.ev.length > 30) s.ev.splice(0, s.ev.length - 30);
    const fl = G.state.flags ||= {}, key = fk(a.id, b.id);
    if (kind === 'dating') fl['life_dating_' + key] = clock.dayIndex() + 1; if (kind === 'breakup') { delete fl['life_dating_' + key]; delete fl['life_movein_' + key]; }
    if (kind === 'fallout') fl['life_fallout_' + key] = clock.dayIndex() + 1; if (kind === 'makeup') delete fl['life_fallout_' + key]; if (kind === 'movein') fl['life_movein_' + key] = clock.dayIndex() + 1;
    if (kind === 'quarrel') fl['life_rough_' + key] = clock.dayIndex() + 1; if (kind === 'reconcile' || kind === 'breakup') delete fl['life_rough_' + key];
    for (const f of subs) { try { f(kind, a, b, place, quiet); } catch (e) { console.warn(e); } } // TOWN: someone is listening (sim/town.js)
    // seen: a feeling over their heads, if you're there
    if (a.scene && a.scene === G.here()) { const e = { dating: 'heart', crush: 'heart', friends: 'note', fallout: 'cross', breakup: 'tear', makeup: 'heart', movein: 'heart', quarrel: 'cross', reconcile: 'heart', rejected: 'tear' }[kind]; if (e) { G.emote(a, e, 2600); if (kind !== 'crush') G.emote(b, e, 2600); } if (kind === 'dating' && !a.hold && !b.hold) G.pair(a, b, 'kiss', 2600); if (kind === 'makeup' || kind === 'reconcile') G.pair(a, b, 'hug', 2400); }
    if (quiet) return;
    const pn = place === 'home' ? `${a.short}'s` : G.places[place]?.name, T0 = (TL()[kind] || L()[kind] || []).filter(t => pn || !t.includes('{place}')); if (!T0.length) return; // somewhere with no name: a line that doesn't need one
    const text = fill(T0[strHash(a.id + b.id + clock.dayIndex()) % T0.length], { a: a.short, b: b.short, place: pn });
    const there = Object.values(G.people).filter(p => p.scene && p.scene === a.scene && !p.playing).map(p => p.id);
    const tongues = Object.values(G.people).filter(p => T(p).has('gossip') && !p.playing).sort((x, y) => strHash(x.id + clock.time) - strHash(y.id + clock.time)).slice(0, 2).map(p => p.id);
    G.social.rumour(text, [a.id, b.id], [...there, ...tongues]);
  }

  // ---- two people near each other for a while ----
  function meet(a, b, place, party) {
    const R = rel(a.id, b.id), Q = rel(b.id, a.id), A = T(a), B = T(b), auth = AUTH.has(pk(a.id, b.id));
    if (!R.met) { if (Math.random() > (A.has('social_butterfly') || B.has('social_butterfly') || party ? .7 : .45)) return; R.met = Q.met = 1; R.lm = Q.lm = 1; }
    const c = compat(a, b), damp = auth ? .3 : 1, wasA = R.f, wasB = Q.f;
    let df = (2.2 + c * 2.4 + (party ? .8 : 0)) * damp;
    if ((A.has('hothead') || B.has('hothead') || ((A.has('jealous') || B.has('jealous')) && c < 0)) && Math.random() < (c < 0 ? .12 : .04)) df = -7 * damp; // a spat
    if (R.lc && c < -.1 && Math.random() < .05) df = -8; // a couple who don't suit, rowing
    if (R.lx && clock.dayIndex() - (R.lxd || 0) >= (cfg.feudCools ?? 4) && df > -5) df += 2.5; // TOWN: a feud left alone a while cools
    if (R.lc && R.dating && !auth && !R.rough && clock.dayIndex() - (R.lq || -9) >= (cfg.quarrelEvery ?? 3) && budget()) { // TOWN: a couple's bad evening
      const q = (cfg.quarrel ?? .025) + (A.has('hothead') || B.has('hothead') ? .03 : 0) + (A.has('jealous') || B.has('jealous') ? .02 : 0) + (c < 0 ? .03 : 0);
      if (Math.random() < q) { R.f -= 6; Q.f -= 5; R.rough = Q.rough = clock.dayIndex() + 1; R.lq = Q.lq = clock.dayIndex(); return news('quarrel', a, b, place, false); } }
    const fa = A.has('kind') ? 1.2 : 1, fb = B.has('kind') ? 1.2 : 1, lim = (k, v) => { const s = seeded[k]; return s == null ? clamp(v, -100, 100) : clamp(v, s - 15, s + 15); };
    R.f = lim(a.id + '>' + b.id, R.f + df * fa); Q.f = lim(b.id + '>' + a.id, Q.f + df * fb * .9);
    if (canRomance(a, b) && R.f >= 5 && c > -.25) { const dr = (.8 + (A.has('flirt') ? .5 : 0) + (B.has('flirt') ? .3 : 0) + (A.has('romantic') ? .3 : 0) + c * .6 + (party ? .5 : 0)) * (1.2 + Math.random() * 1.6);
      R.r = clamp(R.r + dr, 0, 100); Q.r = clamp(Q.r + dr * (.6 + Math.random() * .5), 0, 100); }
    else if (R.lc) { R.r = clamp(R.r + .4, 0, 100); Q.r = clamp(Q.r + .4, 0, 100); }
    check(a, b, R, Q, place, wasA, wasB);
  }
  function check(a, b, R, Q, place, wasA, wasB) {
    if (AUTH.has(pk(a.id, b.id)) || kin(a, b)) return; // the story's own ties, and family, aren't news
    const can = budget();
    if (R.f <= -20 && wasA > -20 && !R.lx) { if (!can) return; R.lx = Q.lx = 1; R.lxd = Q.lxd = clock.dayIndex(); R.wasRival = Q.wasRival = 1; return news('fallout', a, b, place, false); }
    if (R.lx && R.f >= 10 && Q.f >= 10) { if (!can) return; R.lx = Q.lx = 0; return news('makeup', a, b, place, false); }
    if (R.lc && R.dating && (R.f < -5 || Q.f < -5 || R.r < 25 || Q.r < 20)) { if (!can) return; end(a, b, R, Q); return news('breakup', a, b, place, false); }
    if (R.rough && R.dating && clock.dayIndex() >= R.rough && R.f >= 0 && Q.f >= 0 && Math.random() < .35) { if (!can) return; R.rough = Q.rough = 0; R.f += 4; Q.f += 4; return news('reconcile', a, b, place, false); } // TOWN: made it up
    if (!R.dating && R.r >= 50 && Q.r >= 40 && R.f >= 15 && Q.f >= 10 && !partnerOf(a.id) && !partnerOf(b.id) && canRomance(a, b)) { if (!can) return; R.dating = Q.dating = 1; R.lc = Q.lc = 1; R.since = Q.since = clock.dayIndex(); return news('dating', a, b, place, false); }
    if (R.r >= 25 && !R.lcr && !R.dating) { if (!can) return; R.lcr = 1; return news('crush', a, b, place, false); }
    if (R.f >= 32 && Q.f >= 28 && !R.lf) { if (!can) return; R.lf = Q.lf = 1; return news('friends', a, b, place, false); }
    if (R.lc && R.dating && clock.dayIndex() - (R.since || 0) >= (cfg.moveInAfter ?? 10) && R.r >= 70 && Q.r >= 70 && !S().moved?.[a.id] && !S().moved?.[b.id] && Math.random() < .25 && can) moveIn(a, b, place);
  }
  function end(a, b, R, Q) { R.dating = Q.dating = 0; R.lc = Q.lc = 0; R.lovers = Q.lovers = 0; R.rough = Q.rough = 0; R.ex = Q.ex = clock.dayIndex() + 1; R.r = Math.min(R.r, 20); Q.r = Math.min(Q.r, 20); R.f = Math.min(R.f, 0); for (const p of [a, b]) moveOut(p); }
  // the one with the smaller bed moves into the other's, if it's a bed for two; never the cast (their homes are the story's)
  function moveIn(a, b, place) {
    if (a.core || b.core) return; const bedW = p => { const sc = G.scene(p.def.home?.scene), o = sc?.objects.find(o => o.kind === 'furniture' && (o.id === p.def.home?.bed || o.f.alias?.includes(p.def.home?.bed))); return o ? o.f.w || 1 : 0; };
    const [mover, host] = bedW(a) >= bedW(b) ? [b, a] : [a, b]; if (bedW(host) < 2 || host.def.home.shared) return;
    (S().moved ||= {})[mover.id] = { scene: host.def.home.scene, bed: host.def.home.bed, with: host.id }; applyMoves(); mover.mind = null; mover.goalKey = null;
    news('movein', mover, host, place, false);
  }
  function moveOut(p) { const m = S().moved; if (!m?.[p.id]) return; delete m[p.id]; if (p._home0) p.def.home = p._home0; p.mind = null; p.goalKey = null; }

  // ---- every so often: who's been near whom ----
  let acc = 0;
  function tick(minutes) {
    if (!(minutes > 0) || minutes >= 30) return; acc += minutes; if (acc < 20) return; acc = 0;
    const by = {}; for (const p of Object.values(G.people)) if (!p.playing && p.scene && !p.moving && p.goal && p.scene === p.goal.scene && p.pose !== 'sleep') (by[p.scene] ||= []).push(p);
    const party = G.places[G.partyPlace()]?.scene, out = world.map.id;
    for (const [sc, list] of Object.entries(by)) { if (list.length < 2) continue; const L2 = list.length > 14 ? list.sort(() => Math.random() - .5).slice(0, 14) : list, R = sc === out ? 96 : 170;
      for (let i = 0; i < L2.length; i++) for (let j = i + 1; j < L2.length; j++) { const a = L2[i], b = L2[j]; if (Math.abs(a.x - b.x) > R || Math.abs(a.y - b.y) > R * .75 || Math.random() > .65) continue;
        const [x, y] = Math.random() < .5 ? [a, b] : [b, a]; meet(x, y, x.goal?.place, sc === party && clock.hour() >= 20); } }
    if (Math.random() < .02) prune();
  }
  // forget the faint acquaintances this made (never the authored ones, never anything that happened)
  function prune() { const s = S(); s.ev = (s.ev || []).filter(e => e.t > clock.time - 14 * 1440);
    for (const a in G.state.rel || {}) { const A = G.state.rel[a]; for (const b in A) { const R = A[b]; if (R.lm && !R.lc && !R.lx && !R.lf && !R.lcr && !R.dating && !R.kissed && Math.abs(R.f) < 8 && R.r < 5) delete A[b]; } } }
  // for testing and the cheats: make something happen between two people now
  function force(kind, a, b) { a = G.people[a]; b = G.people[b]; if (!a || !b || (kind === 'dating' && !canRomance(a, b))) return false; const R = rel(a.id, b.id), Q = rel(b.id, a.id); R.met = Q.met = 1;
    if (kind === 'dating') { R.r = Math.max(R.r, 55); Q.r = Math.max(Q.r, 45); R.f = Math.max(R.f, 20); Q.f = Math.max(Q.f, 20); } if (kind === 'fallout') { R.f = -25; } if (kind === 'friends') { R.f = Q.f = 45; }
    unlimited = true; try { check(a, b, R, Q, a.goal?.place, kind === 'fallout' ? 0 : R.f, Q.f); } finally { unlimited = false; } return true; }

  // ==== TOWN ==== something happens between two people on purpose (your advice taken, a scene at a party), whatever the week's
  // budget: the same changes and the same news as when it happens by itself. Returns false if it can't (family, the story's
  // own ties, a romance that couldn't be). Never engagements, never weddings.
  const subs = [];
  function happen(kind, a, b, place, quiet) {
    a = G.people[a] || a; b = G.people[b] || b; if (!a?.id || !b?.id || a === b) return false; const R = rel(a.id, b.id), Q = rel(b.id, a.id), d = clock.dayIndex(); place ||= a.goal?.place;
    if (kin(a, b) || AUTH.has(pk(a.id, b.id))) return false; // family, and the story's own ties, are the story's R.met = Q.met = 1;
    if (kind === 'dating') { if (!canRomance(a, b) || partnerOf(a.id) && partnerOf(a.id) !== b.id || partnerOf(b.id) && partnerOf(b.id) !== a.id) return false; R.r = Math.max(R.r, 55); Q.r = Math.max(Q.r, 48); R.f = Math.max(R.f, 18); Q.f = Math.max(Q.f, 14); R.dating = Q.dating = 1; R.lc = Q.lc = 1; R.lcr = 1; R.since = Q.since = d; R.rough = Q.rough = 0; }
    else if (kind === 'reconcile') { if (!R.dating) { if (!canRomance(a, b) || partnerOf(a.id) || partnerOf(b.id)) return false; R.dating = Q.dating = 1; R.lc = Q.lc = 1; R.since = Q.since = d; } R.rough = Q.rough = 0; R.f = Math.max(R.f + 6, 8); Q.f = Math.max(Q.f + 6, 8); R.r = Math.max(R.r, 45); Q.r = Math.max(Q.r, 40); }
    else if (kind === 'breakup') { if (!R.dating) return false; end(a, b, R, Q); }
    else if (kind === 'quarrel') { if (!R.dating) return false; R.f -= 5; Q.f -= 4; R.rough = Q.rough = d + 1; R.lq = Q.lq = d; }
    else if (kind === 'fallout') { R.f = Math.min(R.f, -25); Q.f = Math.min(Q.f, -18); R.lx = Q.lx = 1; R.lxd = Q.lxd = d; R.wasRival = Q.wasRival = 1; }
    else if (kind === 'makeup') { R.f = Math.max(R.f, 12); Q.f = Math.max(Q.f, 12); R.lx = Q.lx = 0; }
    else if (kind === 'rejected') { R.r = Math.min(R.r, 18); R.f = Math.max(-100, R.f - 4); R.lcr = 1; }
    else if (kind === 'crush') { R.r = Math.max(R.r, 28); R.lcr = 1; }
    else return false;
    news(kind, a, b, place, quiet); return true;
  }
  // ==== /TOWN ====
  applyMoves();
  // LIVES: tell(): the same news (flags, listeners, a rumour unless quiet) for a change sim/outings.js made between people the story
  // already ties (the cast falling out and making up, a romance it allows): happen() leaves those alone on purpose
  const tell = (kind, a, b, place, quiet) => { a = G.people[a] || a; b = G.people[b] || b; if (!a?.id || !b?.id || kin(a, b)) return false; news(kind, a, b, place, quiet); return true; };
  return { tick, compat, force, prune, recent, happen, tell, on: f => subs.push(f), kin: (a, b) => kin(G.people[a], G.people[b]), authored: (a, b) => AUTH.has(pk(a, b)), canRomance: (a, b) => canRomance(G.people[a], G.people[b]) };
}
