// The undercurrent: an absence felt in the town, gently and rarely. Atmosphere and grief only; it never explains, never
// solves, never adds a fact. World-agnostic: every word is world.undercurrent (see the world's SCHEMA.md, "undercurrent.js").
//  - A small memorial at a place on the beach (`memorial`): drawn into the world (shells, a ribbon, a photograph faded past
//    reading), looked at with E or a tap, with a few quiet things to do (sit a while, add a shell, straighten the ribbon,
//    leave flowers from your bag). Whoever you play has their own thought there, once in a while.
//  - The anniversary (`anniversary`: a season and a day): flowers at the memorial before dawn (nobody is ever seen leaving
//    them; they wilt over the week), the town quieter all day (small talk thins: the `hush` claim), now and then the inner
//    voice noticing the quiet, and at the evening's gathering a moment of silence nobody announces (`silence`): the music
//    stops, everyone goes still and looks at the sea for a while, then it all starts again.
//  - Things people almost say, late at night or drunk (`almost`: their own words, in two halves): the first half, a beat,
//    then they pull back. Rare (a gap of days, `G.calm`'s soft gate), never in a scene, never twice in a row from one person;
//    and sometimes the inner voice notices how the room goes on a little too loudly afterwards.
// Joins through hooks only: tick, draw, act (27), hint (36), hush, bubble, sound. Saved in state.under = { last, said, vis,
// shells, quiet, sil }, created when first needed.
import { TS, pick, fill, clamp, strHash, rng } from '../core/util.js';

export function makeUndercurrent(G) {
  const { world, clock } = G, D = world.undercurrent; if (!D) return null;
  const S = () => { const s = (G.state.under ||= {}); s.said ||= {}; s.quiet ||= {}; s.sil ||= {}; s.vis ||= {}; return s; };
  const me = () => G.me(), P = id => G.people[id], perf = () => performance.now();
  const day = () => clock.dayIndex(), IN = (h, a, b) => (a <= b ? h >= a && h < b : h >= a || h < b);
  const A = D.anniversary || {}, M = D.memorial || {}, Q = D.quiet || {}, AL = D.almost || {}, SI = D.silence || {};

  // ---- the anniversary ----
  const annivDay = (d = day()) => clock.seasonOn?.(d) === A.season && ((d % (clock.seasonLength || 7)) + 1) === A.day;
  const isAnniv = () => annivDay() || (clock.hour() < 4 && annivDay(day() - 1)); // the night runs on past midnight
  // the flowers: from before dawn on the day, for most of a week after
  function flowersAge() { for (let k = 0; k <= (M.flowerDays ?? 6); k++) { const d = day() - k; if (annivDay(d)) { if (k === 0 && clock.hour() < (M.flowersAt ?? 4.5)) return -1; return k; } } return -1; }

  // ---- the memorial: where it is, how it's drawn ----
  function spot() { const pl = G.places[M.place]; const sc = pl && G.scene(pl.scene); const s = pl?.spots?.map(x => (Array.isArray(x) ? x : sc?.spots?.[x])).find(Boolean); if (!s) return null;
    return { scene: pl.scene, x: (s[0] + .5 + (M.dx || 0)) * TS, y: (s[1] + 1 + (M.dy || 0)) * TS }; }
  let SP = null; const where = () => (SP ||= spot());
  const shellsAdded = () => S().shells || 0;
  function paint(c, x, y) {
    const age = flowersAge(), season = clock.season(), R = rng(7);
    // a little hollow in the sand, a stake of driftwood, the ribbon on it moving in the wind
    c.fillStyle = 'rgba(120,96,70,.16)'; c.beginPath(); c.ellipse(x, y - 1, 15, 4.2, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#8a7a66'; c.fillRect(x + 8, y - 17, 1.8, 17); c.fillStyle = '#a8977e'; c.fillRect(x + 8.4, y - 17, .6, 16);
    const t = perf() / 900, w = (G.weatherNow?.wind ?? .3) * 2 + .6;
    c.strokeStyle = M.ribbonColour || '#f2ece0'; c.lineWidth = 1.1; c.beginPath(); c.moveTo(x + 9.6, y - 15.5); c.quadraticCurveTo(x + 13 + Math.sin(t) * w, y - 17 + Math.cos(t * 1.3) * w, x + 16 + Math.sin(t * 1.7) * w * 1.4, y - 14 + Math.sin(t * .9) * w); c.stroke();
    c.beginPath(); c.moveTo(x + 9.6, y - 15.5); c.quadraticCurveTo(x + 12 + Math.sin(t + 1) * w, y - 12 + Math.cos(t) * w * .6, x + 14 + Math.sin(t * 1.4 + 2) * w, y - 10.5 + Math.cos(t * 1.1) * w * .7); c.stroke();
    // the photograph, propped against a stone, faded almost white
    c.fillStyle = '#9a9488'; c.beginPath(); c.ellipse(x - 2, y - 2.2, 4.6, 2.6, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#efe9dc'; c.save(); c.translate(x - 3, y - 4); c.rotate(-.12); c.fillRect(-3.4, -6.4, 6.8, 7.4); c.fillStyle = 'rgba(214,196,160,.55)'; c.fillRect(-2.6, -5.6, 5.2, 4.6); c.fillStyle = 'rgba(200,170,120,.35)'; c.beginPath(); c.arc(0, -3.8, 1.3, 0, Math.PI * 2); c.fill(); c.restore();
    // shells in a ring (more as people add them)
    const n = 9 + Math.min(18, shellsAdded()); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + .3, rx = 11 + R() * 2, ry = 3.3 + R() * .8, sx = x + Math.cos(a) * rx, sy = y - 1 + Math.sin(a) * ry;
      c.fillStyle = ['#f4ece0', '#e8d8c8', '#f0e0d8', '#dcc8b0', '#e4dcd0'][i % 5]; c.beginPath(); c.ellipse(sx, sy, 1.3 + R() * .5, .9, a, 0, Math.PI * 2); c.fill(); c.fillStyle = 'rgba(150,120,100,.35)'; c.fillRect(sx - .2, sy - .5, .4, .9); }
    if (season === 'winter') { c.fillStyle = 'rgba(250,252,255,.55)'; c.beginPath(); c.ellipse(x, y - 1, 12, 3, 0, 0, Math.PI * 2); c.fill(); }
    // the flowers, if it's the week of the anniversary: fresh at dawn, drooping by the end of the week
    if (age >= 0) { const wilt = clamp(age / (M.flowerDays ?? 6), 0, 1), cs = M.flowerColours || ['#f6eef2', '#e8a8b8', '#f2e8f0', '#c8a8d8'];
      c.strokeStyle = wilt > .6 ? '#8a8a5a' : '#5a7a4a'; c.lineWidth = .7; for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(x - 6 + i * .6, y - 3.5); c.quadraticCurveTo(x - 9 + i * 1.6, y - 6 - (1 - wilt) * 3, x - 12 + i * 2.2, y - 6.5 - (1 - wilt) * 4 + wilt * 3); c.stroke(); }
      for (let i = 0; i < 6; i++) { c.fillStyle = cs[i % cs.length]; c.globalAlpha = 1 - wilt * .45; c.beginPath(); c.arc(x - 12 + i * 2.2, y - 6.8 - (1 - wilt) * 4 + wilt * 3, 1.5 - wilt * .4, 0, Math.PI * 2); c.fill(); } c.globalAlpha = 1;
      c.strokeStyle = '#b8a888'; c.lineWidth = .5; c.beginPath(); c.moveTo(x - 7, y - 4.2); c.lineTo(x - 4.5, y - 3.2); c.stroke(); }
  }
  G.on('draw', (list, sc) => { const w = where(); if (!sc || !w || sc.id !== w.scene || sc.id !== G.here()) return; list.push({ x: w.x, y: w.y, z: w.y - 2, drawPerson: ctx => { ctx.save(); try { paint(ctx, w.x, w.y); } finally { ctx.restore(); } } }); }, { name: 'undercurrent' });
  const nearMem = (r = 20) => { const m = me(), w = where(); return !!(m && w && m.scene === w.scene && !m.moving && Math.hypot(m.x - w.x, m.y - (w.y - 4)) < r); };

  // ---- looking at it, and the few things you can do there ----
  function look() {
    const m = me(), age = flowersAge(), vars = { name: m.short };
    const text = [pick([].concat(M.look || [])), age === 0 ? pick([].concat(M.fresh || [])) : age > 0 ? pick([].concat(M.wilted || [])) : '', clock.season() === 'winter' ? pick([].concat(M.winter || [])) : ''].filter(Boolean).map(t => fill(t, vars)).join(' ');
    const acts = [];
    acts.push({ t: M.sit?.t || 'Sit with it a while', f: () => sit() });
    acts.push({ t: M.shell?.t || 'Add a shell to the ring', f: () => { S().shells = (S().shells || 0) + 1; visited('shell'); G.ui.inner(fill(pick([].concat(M.shell?.say || [])), vars)); } });
    acts.push({ t: M.ribbon?.t || 'Straighten the ribbon', f: () => { visited('ribbon'); G.ui.inner(fill(pick([].concat(M.ribbon?.say || [])), vars)); } });
    const bag = G.bag?.() || [], fl = bag.find(it => it && (it.flowers || /flower|peon|rose|lil|tulip|hydrang/i.test((it.id || '') + ' ' + (it.name || ''))));
    if (fl && M.leave) acts.push({ t: M.leave.t || 'Leave flowers', f: () => { G.takeFromBag?.(fl); visited('flowers'); G.ui.inner(fill(pick([].concat(M.leave.say || [])), vars)); } });
    G.ui.look(M.name || 'A place on the beach', text, acts);
  }
  function sit() { const m = me(), vars = { name: m.short }; G.ui.fade?.(() => { clock.time += M.sitMins ?? 20; m.mood = clamp((m.mood ?? 60) - 2, 0, 100); m.pose = 'sit'; m.sitting = true; m.face = M.face || 'down'; },
    () => { visited('sat'); const own = D.people?.[m.id]?.memorial; G.ui.inner(fill(pick([].concat(own || M.sit?.say || [])), vars), { story: true }); }); if (!G.ui.fade) visited('sat'); }
  function visited(k) { const m = me(); S().vis[m.id] = day(); G.own?.note?.('memorial', { what: k, diary: '' }); }
  G.on('act', () => { if (!nearMem()) return false; look(); return true; }, { priority: 27, name: 'undercurrent' });
  G.on('hint', text => (nearMem(18) ? (M.hint || 'Look') : undefined), { priority: 36, name: 'undercurrent' });
  // walking up to it: whoever you play thinks of it in their own way, now and then (a gap of days)
  function approachTick() { const m = me(); if (!m || !nearMem(40) || G.ui.blocking()) return; const k = m.id;
    if ((S().said['mem:' + k] ?? -99) > day() - (M.thinkEvery ?? 3)) return; if (!(G.calm?.free?.('chatter') ?? true)) return;
    S().said['mem:' + k] = day(); G.calm?.did?.('chatter', 6000); const t = D.people?.[m.id]?.near || M.near; if (t) G.ui.inner(fill(pick([].concat(t)), { name: m.short })); }

  // ---- the anniversary: quieter all day, the inner voice noticing it, the silence at the gathering ----
  G.on('hush', (a, b, withPlayer) => !withPlayer && ((isAnniv() && Math.random() < (Q.hush ?? .5)) || silenceOn()), { priority: 3, name: 'undercurrent' }); // small talk waits
  function quietTick() { if (!isAnniv() || G.ui.blocking() || G.drama.live?.()) return; const m = me(); if (!m?.scene) return; const h = clock.hour(), k = day() + ':';
    for (const [i, w] of (Q.when || []).entries()) { if (S().quiet[k + i] || !IN(h, w.hours[0], w.hours[1])) continue; if (w.outdoor && !G.scene(m.scene)?.outdoor) continue; if (w.people && G.peopleHere().filter(p => p !== m && !p.extra).length < w.people) continue;
      if (!(G.calm?.free?.('chatter') ?? true)) return; S().quiet[k + i] = 1; G.calm?.did?.('chatter', 6000); G.ui.inner(fill(pick([].concat(w.lines)), { name: m.short })); return; }
    for (const x of Object.keys(S().quiet)) if (+x.split(':')[0] < day() - 2) delete S().quiet[x]; }
  let sil = null; const silenceOn = () => !!(sil && perf() < sil.until);
  function silenceTick() { if (!SI.at || !isAnniv()) return; const m = me(); const k = 'sil:' + day(); if (S().sil[k]) return; const h = clock.hour(); if (h < SI.at || h > SI.at + .6) return;
    const pl = G.places[SI.place]; if (!pl || G.here() !== pl.scene) return; const sc = G.scene(pl.scene), s = pl.spots?.map(x => (Array.isArray(x) ? x : sc?.spots?.[x])).find(Boolean); if (sc?.outdoor && s && Math.hypot(s[0] - m.x / TS, s[1] - m.y / TS) > (SI.r ?? 22)) return;
    if (G.ui.blocking() || G.drama.live?.() || G.momentView?.()) return; S().sil[k] = 1;
    const ppl = G.peopleHere().filter(p => p !== m && p.pose !== 'sleep' && (!sc?.outdoor || !s || Math.hypot(s[0] - p.x / TS, s[1] - p.y / TS) < (SI.r ?? 22) + 4));
    sil = { until: perf() + (SI.secs ?? 22) * 1000, ppl: ppl.map(p => [p, p.hold, p.face, p.pose]) };
    for (const p of ppl) { p.hold = p.hold || 'hush'; p.moving = false; p.path = null; if (p.pose === 'dance') p.pose = 'stand'; if (SI.face) p.face = SI.face; }
    G.calm?.did?.('scene', (SI.secs ?? 22) * 1000);
    setTimeout(() => G.ui.inner(fill(pick([].concat(SI.start || [])), { name: m.short }), { story: true }), 900);
    G.own?.note?.('silence', {}); }
  function silenceEnd() { if (!sil || perf() < sil.until) return; const s = sil; sil = null; for (const [p, h0] of s.ppl) { if (p.hold === 'hush') p.hold = h0 || false; }
    const m = me(); if (m) setTimeout(() => G.ui.inner(fill(pick([].concat(SI.end || [])), { name: m.short })), 400); } // the end isn't a story line: if you've gone, it goes too
  G.on('bubble', b => (silenceOn() && b && !b.story ? false : b), { priority: 2, name: 'undercurrent' });
  G.on('sound', s => (silenceOn() && s && !s.title ? { ...s, feel: { ...(s.feel || {}), music: null } } : s), { priority: 2, name: 'undercurrent' });

  // ---- what people almost say ----
  const ownLate = p => { let v = p.def.voice; for (const k of String(AL.voice || '').split('.').filter(Boolean)) v = v?.[k]; return AL.voice && Array.isArray(v) ? v : []; }; // their own late lines, wherever the world keeps them (`almost.voice`: a path in their voice)
  const gap = () => (G.calm?.pace?.() === 'lively' ? AL.gapLively ?? 1440 : AL.gap ?? 2880);
  function almostTick() {
    const m = me(); if (!m?.scene || G.ui.blocking() || G.drama.live?.() || G.momentView?.() || silenceOn()) return; const h = clock.hour(), s = S();
    const late = IN(h, AL.lateFrom ?? 0.5, AL.lateTo ?? 4), anniv = isAnniv() && h >= 20;
    if (clock.time - (s.last ?? -1e9) < (anniv ? Math.min(gap(), AL.annivGap ?? 360) : gap())) return;
    const ppl = G.peopleHere().filter(p => p !== m && !p.extra && p.def.core && !p.hold && !p.follow && p.pose !== 'sleep' && (AL.people?.[p.id] || ownLate(p).length) && Math.hypot(p.x - m.x, p.y - m.y) < (AL.near ?? 9) * TS && !/work|lifeguard|train|shoot/.test(G.routineNow?.(p)?.act || '') && s.lastWho !== p.id);
    const ready = ppl.filter(p => late || anniv || (p.drunk || 0) >= (AL.drunk ?? 55)).sort((a, b) => (b.drunk || 0) - (a.drunk || 0));
    if (!ready.length || !(G.calm?.free?.('overheard') ?? true) || Math.random() > (AL.chance ?? .35)) return;
    const p = ready[0], own = AL.people?.[p.id] || [], used = (s.said[p.id] ||= []);
    let pair = null; const fresh = own.map((x, i) => [x, i]).filter(([, i]) => !used.includes(i));
    if (fresh.length && Math.random() > (AL.theirOwn ?? .3)) { const [x, i] = fresh[Math.floor(Math.random() * fresh.length)]; pair = x; used.push(i); if (used.length >= own.length) used.length = 0; }
    else { const L = ownLate(p); const t = L[strHash(p.id + day()) % Math.max(1, L.length)]; if (t) pair = [t]; else if (fresh.length) pair = fresh[0][0]; }
    if (!pair) return; s.last = clock.time; s.lastWho = p.id; G.calm?.did?.('overheard', 12000);
    G.sayKeep(p, fill(pair[0], { name: m.short })); if (p.mood != null) p.mood = clamp(p.mood - 3, 0, 100);
    if (pair[1]) setTimeout(() => { if (p.scene === G.here()) G.sayKeep(p, fill(pair[1], { name: m.short })); }, AL.beat ?? 3600);
    if (D.after?.length && Math.random() < (AL.notice ?? .5)) setTimeout(() => { if (me() === m && m.scene === p.scene) G.ui.inner(fill(pick(D.after), { who: p.short, name: m.short })); }, (AL.beat ?? 3600) + 3600);
    G.own?.note?.('almost', { who: p.id });
  }

  let acc = 0, acc2 = 0;
  G.on('tick', dt => { acc += dt; acc2 += dt; if (sil) silenceEnd(); if (acc < 1) return; acc = 0;
    try { silenceTick(); approachTick(); } catch (e) { console.warn('undercurrent', e); }
    if (acc2 < 6) return; acc2 = 0; try { quietTick(); almostTick(); } catch (e) { console.warn('undercurrent', e); } }, { name: 'undercurrent' });

  return { isAnniv, flowersAge, where, look, silenceOn,
    debug: { almost: () => { S().last = -1e9; const c = AL.chance; AL.chance = 1; try { almostTick(); } finally { AL.chance = c; } return S().lastWho; },
      silence: () => { delete S().sil['sil:' + day()]; silenceTick(); return !!sil; }, quiet: () => { quietTick(); }, reset: () => { G.state.under = {}; sil = null; }, near: () => nearMem(), state: () => S() } };
}
