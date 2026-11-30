// How people feel, and how it shows (world data: world.moods). World-agnostic.
// A mood comes from what happened (G.lives news: a break-up, a row, a kiss, making up; G.outings: a good afternoon, a row;
// last night's party: the morning after) and from how they are (their mood, a feud with someone in the room, someone they
// love being here). `of(p)` = { k, w }: k one of heartbroken, hungover, angry, avoid, love, sad, happy (or null), w the other
// person it's about. It shows (people.js reads p._ml and p._pace): the walk (a lighter step, slower, a quick angry stride),
// the head (chin up, head down: the painted head drawn a little lower or higher), sunglasses indoors and a hand to the head
// the morning after, arms folded (the fold:* cells) when cross, a glance away from the one they're angry with and toward the
// one they love, the odd emote; and in what they do (the decide claim): someone heartbroken goes to sit alone by the water for
// an hour, someone avoiding someone leaves the room when they come in, someone in love drifts toward them. Their portrait in
// conversation wears the mood (G.portrait moods happy, sad, hungover, angry, love), and you can notice it ("You seem far
// away"): the right words lift them and bring you closer, the wrong ones cost a little (the talkMenu hook).
// Saved as state.moods (episodes, a few per person, pruned).
import { strHash, clamp, fill, pick, TS } from '../core/util.js';
import { tileOf } from '../world/path.js';

const WEEK = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
const ORDER = ['heartbroken', 'hungover', 'angry', 'avoid', 'love', 'sad', 'happy'];
const FACE = { happy: 'happy', sad: 'sad', heartbroken: 'sad', hungover: 'hungover', angry: 'angry', avoid: 'angry', love: 'love' };
const NIGHT_PLACES = /party|saint|villa_sole|suite|dance/; // a real night out (not a quiet drink)
export function makeMoods(G) {
  const { world, clock } = G, D = world.moods || {};
  const S = () => { const s = (G.state.moods ||= {}); s.ep ||= {}; s.asked ||= {}; s.drank ||= {}; s.alone ||= {}; s.left ||= {}; return s; };
  const P = id => G.people[id], rel = (a, b) => G.social.rel(a, b), perf = () => performance.now();
  if (D.memory) { const L = (world.lines.memory ||= {}); for (const k in D.memory) L[k] ||= D.memory[k]; }

  // ---- episodes: something happened ----
  function feel(id, k, hours, w) { if (!P(id)) return; const s = S(), L = (s.ep[id] ||= []).filter(e => e.until > clock.time && e.k !== k);
    L.push({ k, w: w || null, until: clock.time + (hours ?? D.last?.[k] ?? 4) * 60 }); s.ep[id] = L.slice(-4); P(id)._moodT = 0; }
  function clear(id, k) { const s = S(); if (s.ep[id]) s.ep[id] = s.ep[id].filter(e => e.k !== k); if (P(id)) P(id)._moodT = 0; }
  G.lives?.on?.((kind, a, b) => { const L = D.last || {};
    if (kind === 'breakup') { feel(a.id, 'heartbroken', L.heartbroken, b.id); feel(b.id, 'heartbroken', (L.heartbroken || 40) * .6, a.id); }
    else if (kind === 'fallout' || kind === 'quarrel') { feel(a.id, 'angry', L.angry, b.id); feel(b.id, 'angry', L.angry, a.id); }
    else if (kind === 'dating' || kind === 'reconcile') { feel(a.id, 'love', L.love, b.id); feel(b.id, 'love', L.love, a.id); clear(a.id, 'angry'); clear(b.id, 'angry'); }
    else if (kind === 'makeup' || kind === 'friends') { feel(a.id, 'happy', L.happy, b.id); feel(b.id, 'happy', L.happy, a.id); clear(a.id, 'angry'); clear(b.id, 'angry'); }
    else if (kind === 'rejected') feel(a.id, 'sad', L.sad, b.id); });

  // ---- the morning after: who was out late last night (their evening, or what they drank where you could see) ----
  let hungDay = -1, hung = new Set();
  function hungover(p) { const d = clock.dayIndex(), h = clock.hour(); if (h < 5 || h >= (D.hungover?.until ?? 13)) return false;
    if (hungDay !== d) { hungDay = d; hung = new Set(); const odds = D.hungover?.odds || {}, yd = WEEK[(d + 6) % 7], s = S();
      for (const q of Object.values(G.people)) { if (q.extra) continue; const R = q.def.routine || {}, list = R[yd] || ((yd === 'sat' || yd === 'sun') ? R.weekend : R.weekday) || R.weekday || [];
        const out = list.some(e => e[0] >= 21.5 && NIGHT_PLACES.test(e[1] + ' ' + (e[2] || ''))) || (G.outings && (G.state.outings?.log || []).some(e => (e.a === q.id || e.b === q.id) && ['saint', 'drinks', 'dinner', 'supper'].includes(e.o) && e.t > (d - 1) * 1440 + 18 * 60));
        const tr = q.def.personality || [], o = tr.includes('party_animal') ? odds.party_animal ?? .4 : tr.includes('night_owl') ? odds.night_owl ?? .25 : odds._ ?? .12;
        if (s.drank[q.id] === d - 1 || (out && strHash(q.id + ':h' + d) % 100 < o * 100)) hung.add(q.id); } }
    return hung.has(p.id); }

  // ---- what they feel now ----
  const sameRoom = (a, b) => a.scene && a.scene === b.scene && (!G.scene(a.scene)?.roomOf || G.scene(a.scene).roomOf(tileOf(a.x), tileOf(a.y - 4))?.name === G.scene(a.scene).roomOf(tileOf(b.x), tileOf(b.y - 4))?.name) && Math.hypot(a.x - b.x, a.y - b.y) < 14 * TS;
  function avoids(p) { const out = new Set(G.outings?.feudWith?.(p.id) || []); const A = G.state.rel?.[p.id] || {}; for (const k in A) if (A[k].lx || A[k].f <= -40) out.add(k); return [...out]; }
  function compute(p) {
    if (p.extra || p.playing) return null; const now = clock.time, ep = (S().ep[p.id] || []).filter(e => e.until > now), has = k => ep.find(e => e.k === k), here = id => { const q = P(id); return q && sameRoom(p, q) ? q : null; };
    const c = {};
    if (has('heartbroken')) c.heartbroken = has('heartbroken').w;
    if (has('hungover') || hungover(p)) c.hungover = null;
    if (has('angry')) c.angry = has('angry').w;
    for (const id of avoids(p)) if (here(id)) { c.avoid = id; break; }
    { const L = has('love'); if (L && here(L.w)) c.love = L.w; else { const A = G.state.rel?.[p.id] || {}; for (const k in A) if ((A[k].dating || A[k].lovers || A[k].r >= 60) && here(k)) { c.love = k; break; } } }
    if (has('sad') || (p.mood ?? 60) < 28) c.sad = has('sad')?.w || null;
    if (has('happy') || (p.mood ?? 60) > 82) c.happy = has('happy')?.w || null;
    for (const k of ORDER) if (k in c) return { k, w: c[k] }; return null; }
  function of(p) { if (!p) return null; const t = perf(); if (p._moodT && t - p._moodT < 1000) return p._mood; p._moodT = t; p._mood = compute(p); return p._mood; }

  // ---- how it shows ----
  const PACE = { happy: 1.08, sad: .84, heartbroken: .76, hungover: .8, angry: 1.25, love: 1.05, avoid: 1.12, ...(D.pace || {}) };
  function look(p, m) { if (!m) return null; const t = perf() / 1000 + (strHash(p.id) % 97), w = P(m.w), close = w && Math.hypot(w.x - p.x, w.y - p.y) < 9 * TS;
    switch (m.k) {
      case 'happy': return { k: m.k, bounce: 1 };
      case 'love': return { k: m.k, bounce: close ? 1 : 0 };
      case 'sad': case 'heartbroken': return { k: m.k, head: -1 };
      case 'hungover': return { k: m.k, head: -.5, glasses: true, hand: (t % 22) < 7 };
      case 'angry': return { k: m.k, fold: true };
      case 'avoid': return { k: m.k, fold: (t % 30) < 18 };
    } return null; }
  const glanceAt = (p, q, away, ms) => { p.glance = { x: q.x, y: q.y, until: perf() + ms, away }; };
  let shown = new Set(), acc = 0; const visit = { here: null, at: new Map() };
  function tick(dt) {
    if ((acc += dt) < 1.5) return; acc = 0; const s = S(), here = G.here(), me = G.me(), h = clock.hour(), t = perf();
    // what they drank where you could see (for the morning after)
    if (h >= 21 || h < 5) for (const p of Object.values(G.people)) if (!p.playing && !p.extra && p.drunk > 62) s.drank[p.id] = clock.dayIndex() - (h < 5 ? 1 : 0);
    const now = new Set();
    // who was already here when you came (they've been putting up with each other all evening): -1; whoever comes in after, the time
    if (here !== visit.here) { visit.here = here; visit.at = new Map(); for (const p of Object.values(G.people)) if (p.scene === here) visit.at.set(p.id, -1); }
    for (const p of Object.values(G.people)) if (p.scene === here && !visit.at.has(p.id)) visit.at.set(p.id, clock.time);
    for (const p of Object.values(G.people)) { if (p.playing || p.extra || !p.scene || p.scene !== here) continue; const m = of(p), L = look(p, m);
      p._ml = L; p._pace = m ? PACE[m.k] || 1 : 1; if (L) now.add(p);
      if (!m) continue; const w = P(m.w), em = (k, gap) => { if (t - (p._moodEm || 0) > gap * 1000 && !p.pair && !(p.emote && p.emote.until > t)) { p._moodEm = t; G.emote(p, k, 2400); } };
      if ((m.k === 'angry' || m.k === 'avoid') && w && sameRoom(p, w)) { glanceAt(p, w, true, 1800); em('cross', 70); }
      else if (m.k === 'love' && w && sameRoom(p, w)) { if ((t / 1000 + strHash(p.id) % 13) % 20 < 4) glanceAt(p, w, false, 2600); em('heart', 80); }
      else if (m.k === 'heartbroken') em('tear', 55); else if (m.k === 'hungover') em('dots', 90); else if (m.k === 'happy') em('note', 110);
      // avoiding someone: when they come into the room, leave it (not mid-meal, not held, not working: on a duty or at their job
      // they stay and keep their distance). This runs only where you can see: two who were both here before you came have been
      // putting up with each other all along, so your arrival doesn't send them off; one of them coming in while you watch (or you,
      // if it's you they avoid) does
      if ((m.k === 'avoid' || m.k === 'angry') && w && sameRoom(p, w) && avoids(p).includes(w.id) && !p.hold && !p.follow && p.pose !== 'sleep' && !/work|lifeguard|shoot/.test(p.goal?.act || '') && !G.own?.onDuty?.(p) && p.mind?.why?.kind !== 'job' && (w.playing || Math.max(visit.at.get(p.id) ?? -1, visit.at.get(w.id) ?? -1) >= 0) && clock.time - (s.left[p.id] ?? -1e9) > (D.avoidGap ?? 60) && Math.hypot(w.x - p.x, w.y - p.y) < 10 * TS) {
        s.left[p.id] = clock.time; glanceAt(p, w, true, 2500); G.emote(p, 'cross', 2200); G.wants?.force(p, 'home', 'sit', 75, { kind: 'avoid', who: w.id }); }
      // in love: drift over to them (an NPC; you get admirers coming over from MINDS)
      if (m.k === 'love' && w && !w.playing && !p.hold && !p.follow && (p.pose === 'stand' || !p.pose) && !p.moving && Math.hypot(w.x - p.x, w.y - p.y) > 2.5 * TS && !p._drift && !(G.outings?.live?.(p.id)) && Math.random() < .25) p._drift = { w: w.id, until: clock.time + 15 }; }
    for (const p of shown) if (!now.has(p)) { p._ml = null; p._pace = 1; } shown = now;
  }
  function storm(p) { G.emote(p, 'cross', 2400); G.wants?.force(p, 'home', 'sit', 90, { kind: 'avoid' }); } // walks off after a row

  // ---- the decide claim: an hour alone by the water; drifting over to someone ----
  function steer(p, force) {
    if (p.playing || p.hold || p.follow || (p.approach && p.approach > perf()) || G.planFor?.(p.id)) return false; const s = S(), d = clock.dayIndex();
    if (p._drift) { const w = P(p._drift.w); if (!w || clock.time > p._drift.until || w.scene !== p.scene || w.moving || !p.goal || p.goal.scene !== p.scene) { p._drift = null; } else {
        const sc = G.scene(p.scene), wx = tileOf(w.x), wy = tileOf(w.y - 4); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [1, 1], [-1, 1]]) { const x = wx + dx, y = wy + dy; if (sc?.solid[y]?.[x] !== false) continue;
          const key = 'drift:' + w.id + ':' + x + ',' + y; if (!force && p.goalKey === key) return true; p.goalKey = key; p.goal = { ...p.goal, x, y, pose: 'stand', face: dx > 0 ? 'left' : dx < 0 ? 'right' : 'up' }; p.path = null; return true; }
        p._drift = null; } }
    const a = s.alone[p.id]; if (a && a.until > clock.time) return place(p, a, force);
    const m = of(p); if (!m || !(m.k === 'heartbroken' || (m.k === 'sad' && strHash(p.id + d) % 2))) return false;
    const [h0, h1] = D.aloneHours || [10, 20], h = clock.hour(); if (h < h0 || h >= h1 || a?.day === d || !['clear', 'heat', 'wind', 'fog'].includes(G.state.weather)) return false;
    if (/work|train|lifeguard|shoot|study|sleep/.test(G.routineNow?.(p)?.act || '')) return false;
    const places = Object.keys(D.alone || {}).filter(id => G.places[id]); if (!places.length) return false; const pid = places[strHash(p.id + d) % places.length], pl = G.places[pid], sc = G.scene(pl.scene);
    // the spot furthest from everyone else, facing the water
    const spots = (pl.spots || []).map(q => typeof q === 'string' ? sc?.spots[q] : q).filter(q => q && (q[2] === 'sit' || q[2] === 'stand'));
    const others = Object.values(G.people).filter(q => q !== p && q.goal?.scene === pl.scene), far = q => Math.min(99, ...others.map(o => Math.hypot(o.goal.x - q[0], o.goal.y - q[1])));
    const sp = spots.sort((x, y) => far(y) - far(x) + (y[2] === 'sit') - (x[2] === 'sit'))[0]; if (!sp) return false;
    s.alone[p.id] = { day: d, until: clock.time + (D.aloneMins ?? 60), scene: pl.scene, x: sp[0], y: sp[1], pose: sp[2] === 'sit' ? 'sit' : 'stand', face: D.alone[pid], place: pid };
    p.mind = { r: { place: pid, act: 'sit' }, why: { kind: 'alone', place: pid }, key: 'alone', hk: '', at: clock.time, until: s.alone[p.id].until, s: 99 };
    return place(p, s.alone[p.id], true); }
  function place(p, a, force) { const key = 'alone:' + a.place + ':' + a.day; if (!force && p.goalKey === key && p.goal) return true;
    p.goalKey = key; p.goal = { scene: a.scene, x: a.x, y: a.y, pose: a.pose, face: a.face, place: a.place, act: 'sit' };
    if (p.scene !== a.scene) { if (p.scene && p.scene === G.here()) { const r = G.routeTo?.(p.scene, a.scene); if (r?.length) { p.route = r; p.path = null; p.pose = 'stand'; return true; } } p.scene = null; p.transitUntil = clock.time + 6 + strHash(p.id) % 10; } else p.path = null;
    return true; }

  // ---- in conversation: their face wears it, and you can notice ----
  const T = D.talk || {};
  function talkMenu(c) { const npc = c.npc; if (!npc || npc.playing || npc.extra || G.state.callWith) return; const m = of(npc); if (!m) return;
    if (c.mood !== 'drunk') c.mood = FACE[m.k] || c.mood;
    const k = m.k === 'avoid' ? 'angry' : m.k, d = T[k], key = npc.id + ':' + k + ':' + clock.dayIndex(); if (!d || S().asked[key] || !Array.isArray(c.choices)) return;
    if (c.choices.some(x => x._mood) || (G.converse && !G.converse.isMain(c.choices))) return; /* TALK: only the main talk menu, not a question's answers */ const ask = d.ask[strHash(key) % d.ask.length];
    c.choices = [{ t: ask, act: G.chill?.label(npc, d.act) /* CHILL */, _mood: 1, f: () => notice(npc, m, k, ask, key) }, ...c.choices]; }
  function notice(npc, m, k, ask, key) { const s = S(), d = T[k], me = G.me(), o = P(m.w), vars = { name: me.short, me: npc.short, o: o?.short || '' };
    s.asked[key] = clock.time; const ks = Object.keys(s.asked); if (ks.length > 60) delete s.asked[ks[0]];
    const ok = l => o || !l.includes('{o}'), own = (D.voices?.[npc.id]?.[k] || []).filter(ok), open = fill(pick(own.length && Math.random() < .7 ? own : d.open.filter(ok)), vars);
    const opts = [...d.kind.map(x => ({ ...x, good: 1 })), pick(d.wrong)].filter(x => ok(x.t)).sort(() => Math.random() - .5);
    G.ui.converse(npc, FACE[m.k] || 'neutral', G.chill?.on() ? [G.chill.beat(npc, 'mood', { k, quote: open, rate: 1, force: true, words: 40, emote: null })] /* CHILL: what they do, then their words */ : [[1, ask], [0, open]], [...opts.map(x => ({ t: fill(x.t, vars), act: x.act ? G.chill?.label(npc, fill(x.act, vars)) : undefined /* CHILL */, f: () => answer(npc, m, x, vars) })), { t: D.leaveIt || 'Leave it', f: () => G.ui.converse(npc, FACE[m.k] || 'neutral', ['…'], G.social.menu(npc)) }]); }
  function answer(npc, m, x, vars) { const me = G.me(), R = rel(npc.id, me.id), Q = rel(me.id, npc.id), reply = fill(pick(x.reply), vars), s = S();
    if (x.good) { const deep = m.k === 'heartbroken' || m.k === 'sad' ? 2 : 0; R.f = clamp(R.f + 3 + deep + ((npc.def.personality || []).includes('kind') ? 1 : 0), -100, 100); Q.f = clamp(Q.f + 1, -100, 100);
      npc.mood = clamp((npc.mood ?? 60) + (deep ? 18 : 12), 0, 100); G.emote(npc, m.k === 'love' || m.k === 'happy' ? 'heart' : 'smile', 2400); G.memory?.note(npc.id, 'kind_word');
      if (['sad', 'heartbroken', 'angry'].includes(m.k)) { const e = (s.ep[npc.id] || []).find(e => e.k === m.k); if (e) e.until = clock.time + (e.until - clock.time) * .6; } npc._moodT = 0;
      if (m.k === 'avoid' || m.k === 'angry') clear(npc.id, 'angry'); }
    else { R.f = clamp(R.f - 2, -100, 100); npc.mood = clamp((npc.mood ?? 60) - 4, 0, 100); G.emote(npc, 'cross', 2000); G.memory?.note(npc.id, 'wrong_word'); }
    G.skills?.practise?.('charm', x.good ? 2 : 0, me);
    G.ui.converse(npc, x.good ? (m.k === 'hungover' ? 'hungover' : 'smile') : FACE[m.k] || 'neutral', G.chill?.on() ? [G.chill.beat(npc, 'moodAnswer', { ok: !!x.good, quote: reply, rate: .5, emote: null })] /* CHILL */ : [[1, fill(x.t, vars)], [0, reply]], G.social.menu(npc)); }

  G.on('tick', dt => { try { tick(dt); } catch (e) { console.warn('moods', e); } }, { name: 'moods' });
  G.on('decide', (p, force) => steer(p, force), { priority: 7, name: 'moods' });
  G.on('talkMenu', c => { try { talkMenu(c); } catch (e) { console.warn(e); } }, { priority: 13, name: 'moods' });
  // prune: old episodes, old drinks
  { const s = S(); for (const id in s.ep) { s.ep[id] = s.ep[id].filter(e => e.until > clock.time); if (!s.ep[id].length) delete s.ep[id]; } for (const id in s.drank) if (s.drank[id] < clock.dayIndex() - 2) delete s.drank[id]; for (const id in s.alone) if (s.alone[id].day < clock.dayIndex() - 1) delete s.alone[id]; }
  return { of, feel, clear, look, storm, tick, hungover, debug: { compute, avoids, notice: (id) => { const p = P(id), m = of(p); if (m) notice(p, m, m.k === 'avoid' ? 'angry' : m.k, (T[m.k === 'avoid' ? 'angry' : m.k] || T.sad).ask[0], 'test:' + id + perf()); return m; } } };
}
