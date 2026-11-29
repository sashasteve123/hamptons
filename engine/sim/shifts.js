// PURPOSE: the work itself, when you play someone with a job. World-agnostic: the jobs, their rounds and words are world.shifts
// (see the world's SCHEMA.md); the games are ui/play/shifts.js in the GAMES frame.
//  - A job belongs to people (`who`) and their day (`duties`: '<person>:<duty id>' from world.own, or the `place` of a duty that
//    day), or to a role at its own workplace (`roles` with `places`: someone in the town at work where their routine has them).
//  - When you are there in its hours (or the half hour before), the Now card offers it ("Fittings at the atelier · Begin"), and
//    so does E with nothing in front of you. Playing it is a few phases (choose, timing, spot, ticker), and Skip is always there:
//    the hours pass the quiet way.
//  - How it went counts: a band (lovely, good, gentle), the pay (the duty's own pay, or its range, or the job's, plus or minus a
//    share by how it went), standing with whoever expects you (`with`, `boss`), the town's view (reliable, and the job's own),
//    the skill, game minutes passed while you're there (so the duty is kept), a memory when it was lovely, a line in the diary.
//    Pay goes through the `shiftPay` claim first (sim/work.js can take it over), else straight into the purse.
//  - Once a day for each duty (again is allowed, and pays nothing more).
// Hooks: now, act 8, hint 8, tick (none needed), shiftPay (claimed by others). Saved in state.shifts = { [you]: { [key]: { s, d } },
// perf: { [you:job]: rolling score } } (bounded).
import { fill, pick, clamp, strHash } from '../core/util.js';
import { atPlaceOf } from './favours.js';
import { shiftGame } from '../ui/play/shifts.js';

export function makeShifts(G) {
  const { world, clock } = G, D = world.shifts; if (!D) return null;
  const W = D.words || {}, JOBS = D.jobs || {};
  const me = () => G.me(), P = id => G.people[id], day = () => clock.dayIndex(), hr = () => clock.hour();
  const S = () => { const s = (G.state.shifts ||= {}); s.perf ||= {}; return s; };
  const mine = () => ((S()[me().id] ||= {}));
  const hh = h => { h = ((h % 24) + 24) % 24; const H = Math.floor(h), m = Math.round((h - H) * 60); return `${((H + 11) % 12) + 1}${m ? ':' + String(m).padStart(2, '0') : ''}${H < 12 ? 'am' : 'pm'}`; };
  if (world.own) (world.own.more ||= []).push('shift');

  // ================================================================ what work there is for you, now
  const dutyOf = (m, id) => (G.own?.dutiesToday?.(m.id) || G.own?.lifeOf?.(m.id)?.duties?.filter(d => !d.days || d.days.includes(clock.weekday())) || []).find(d => d.id === id) || null;
  // DUTIES: a duty may be kept in several rooms (`places`: the atelier and its fitting room) or at tonight's party
  const dutyHere = (m, d, j) => [d.place, ...(d.places || [])].some(pl => pl === 'home' ? G.atHome?.(m) : here(m, pl === 'party' ? G.partyPlace?.() : pl, j));
  const staffAt = j => j.staff || j.places || null;
  function current(m = me()) { if (!m?.scene) return null; const h = hr();
    for (const [id, j] of Object.entries(JOBS)) {
      if (j.who && j.who.includes(m.id)) { for (const key of j.duties || []) { const [pid, did] = key.split(':'); if (pid !== m.id) continue; const d = dutyOf(m, did); if (!d) continue;
          const hx = d.until > 24 && h < d.until - 24 ? h + 24 : h; if (hx < d.at - (j.lead ?? .5) || hx >= d.until) continue; if (!dutyHere(m, d, j)) continue; return { id, j, d, key: `${m.id}:${did}:${day()}` }; } continue; }
      // DUTIES staffed every venue and shop: someone from the town (not the cast) at work where their routine has them now
      const st = staffAt(j); if (st && !m.def?.core && (!j.roles || j.roles.includes(m.def?.role))) { const r = G.routineNow?.(m); if (!r || !/work/.test(r.act || '') || !st.includes(r.place) || !here(m, r.place, j)) continue;
        if (j.phases.some(p => p.rounds && !p.rounds.some(x => !x.at || [].concat(x.at).includes(r.place)))) continue;
        return { id, j, d: { t: fill(j.names?.[r.place] || j.n, { name: m.short }), at: Math.floor(h), until: Math.floor(h) + 2, place: r.place, pay: j.pay }, key: `${m.id}:${id}:${day()}` }; } }
    return null; }
  function here(m, place, j) { if (!place) return G.atHome?.(m); return atPlaceOf(G, m, place, j.r); }
  const played = c => !!mine()[c.key];

  // ================================================================ playing it
  function play(c = current()) { if (!c || !G.gamesUI) return false; const m = me(), j = c.j, boss = P(c.d.with || j.boss || ''), lvl = j.skill ? G.skills?.level?.(m, j.skill) ?? 0 : 0;
    const at = r => !r.at || [].concat(r.at).includes(c.d.place); // a counter's rounds for this counter
    const spec = { ...j, n: fill(j.names?.[c.d.place] || j.n, { name: m.short }), where: fill(j.where || c.d.t || '', { name: m.short }), phases: (j.phases || []).map(p => ({ ...p, rounds: (p.rounds || []).filter(at).map(r => ({ ...r, ask: fill(r.ask, { name: m.short }) })) })) };
    G.ui.close?.(); G.gamesUI.open(shiftGame(G, spec), { where: spec.where, words: { ...(D.game || {}), ...(j.words || {}) }, level: lvl, skipText: W.skip || 'Let the hours pass' }, res => finish(c, res, boss));
    return true; }
  function finish(c, res, boss) { const m = me(), j = c.j, d = c.d; if (res.skipped) { G.state.time += Math.round((j.mins ?? 60) * .5); return null; }
    const s = clamp(res.score ?? 0, 0, 1), band = s >= .72 ? 'lovely' : s >= .45 ? 'good' : 'gentle', again = played(c), grew = [];
    // the hours, at the place (so the duty is kept: own.js counts them)
    G.state.time += j.mins ?? 60;
    // pay by how it went: a share of the day's pay either way (a range: where in it you land)
    const range = d.payRange || (!d.pay && j.payRange) || null, base = d.pay || (range ? (range[0] + range[1]) / 2 : 0) || j.pay || 0; let bonus = 0;
    if (!again && !G.state.cheats?.money) { bonus = range ? Math.round((s - .5) * (range[1] - range[0]) * .4 / 10) * 10 : Math.round(base * (s - .55) * (s < .55 ? .3 : j.payK ?? .6) / 5) * 5; // a poor day costs a little, a good one pays more
      if (j.pay && !d.pay && !d.payRange && c.key.split(':')[1] === c.id) bonus += j.pay; // a role's own work: the day's pay is this
      if (bonus) { const claimed = G.hooks?.claim('shiftPay', { who: m, job: c.id, duty: d, amount: bonus, score: s }); if (!claimed) m.money = Math.max(0, (m.money || 0) + bonus); grew.push(fill(bonus >= 0 ? W.bonus || '{money} for the work' : W.docked || '{money} docked', { money: G.price(Math.abs(bonus)) })); } }
    // standing: whoever expects you, the town's view, the skill
    const pk = `${m.id}:${c.id}`, was = S().perf[pk] ?? .55; S().perf[pk] = Math.round((was * .7 + s * .3) * 100) / 100;
    if (boss && boss !== m && !again) { G.social.bump(boss.id, m.id, Math.round((s - .5) * 10), 0); grew.push(fill(s >= .5 ? W.warmer || '{who} · pleased' : W.cooler || '{who} · not pleased', { who: boss.short })); if (band === 'lovely') G.memory?.note?.(boss.id, 'worked_well', { place: G.placeName() }); }
    if (!again) G.arcs?.repAdd?.({ reliable: .3 + s * .5, ...(band === 'lovely' ? j.rep || {} : {}) }, { unseen: true });
    if (j.skill && G.skills) { const L0 = G.skills.level(m, j.skill); G.skills.practise(j.skill, 2 + s * 3, m, true); grew.push(`${G.skills.by?.[j.skill]?.n || j.skill} · ${G.skills.level(m, j.skill) > L0 ? W.levelUp || 'better ✦' : W.little || 'a little better'}`); }
    m.mood = clamp((m.mood ?? 60) + (band === 'lovely' ? 8 : band === 'good' ? 4 : -1), 0, 100); m.energy = clamp((m.energy ?? 60) - (j.energy ?? 8), 0, 100);
    mine()[c.key] = { s: Math.round(s * 100) / 100, d: day() }; for (const k of Object.keys(mine())) if (mine()[k].d < day() - 7) delete mine()[k];
    const V = { name: m.short, who: boss?.short || '' }, line = fill(pick([].concat(j.end?.[band] || W.end?.[band] || [''])), V), say = boss ? fill(pick([].concat(j.say?.[band] || [])), V) : '';
    G.own?.note?.('shift', { who: boss?.id || null, diary: fill(pick([].concat(j.diary?.[band] || W.diary?.[band] || [])), V) || '' });
    G.hooks?.emit('shiftDone', c, s);
    return { band, title: (D.bands || {})[band] || band, line, who: say ? boss : null, say, grew, done: W.done || 'Lovely' }; }

  // ================================================================ a job you took (sim/work.js, world.venues.jobs): its shift played here
  // `world.shifts.work` maps a job's id to one of these games; that job's shift becomes it (work.js still pays by rank and by how
  // it went, moves the boss and counts toward a promotion: `done` of `goal` is the score)
  if (G.work?.LOOPS) { const WJ = G.work.jobs || world.venues?.jobs || {};
    G.work.LOOPS.shift = { start(s) { setTimeout(() => playWork(s), 600); }, tick() {}, draw() {}, label: s => fill(W.atWork || '{n}', { n: JOBS[s.j.shift]?.n || s.j.name }) };
    for (const [jid, sid] of Object.entries(D.work || {})) if (WJ[jid] && JOBS[sid]) { WJ[jid].shift = sid; WJ[jid].loop = 'shift'; } }
  function playWork(s) { const j = JOBS[s.j.shift], m = me(); if (!j || !G.gamesUI) return G.work.finish(true); const spec = { ...j, n: s.j.name, where: G.placeName() };
    G.gamesUI.open(shiftGame(G, spec), { where: spec.where, words: { ...(D.game || {}), ...(j.words || {}) }, level: j.skill ? G.skills?.level?.(m, j.skill) ?? 0 : 0, skipText: W.skip || 'Let the hours pass' }, res => {
      if (res.skipped) { setTimeout(() => G.work.finish(true), 50); return null; } const sc = clamp(res.score ?? 0, 0, 1), band = sc >= .72 ? 'lovely' : sc >= .45 ? 'good' : 'gentle';
      s.done = Math.max(1, Math.round(sc * s.goal)); setTimeout(() => G.work.finish('shoot'), 50); G.own?.note?.('shift', { diary: fill(pick([].concat(j.diary?.[band] || W.diary?.[band] || [])), { name: m.short }) || '' });
      return { band, title: (D.bands || {})[band] || band, line: fill(pick([].concat(j.end?.[band] || W.end?.[band] || [''])), { name: m.short }), grew: [], done: W.done || 'Lovely' }; }); }

  // ================================================================ where it's offered: the Now card, E at the place
  G.on('now', x => { try { const c = current(x.me); if (!c || G.ui.blocking()) return; const done = played(c);
    if (!done) x.add(81, { k: 'shift' + c.key, t: fill(W.now || '{n}', { n: fill(c.j.names?.[c.d.place] || c.j.n, { name: x.me.short }) }), s: fill(W.nowSub || 'Until {time}', { time: hh(c.d.until) }), a: W.begin || 'Begin', f: () => play(c) }); } catch (e) { console.warn('shifts now', e); } }, { name: 'shifts' });
  G.on('act', () => { const c = current(); if (!c || G.ui.blocking() || played(c) || G.targetNow?.()) return false; play(c); return true; }, { priority: 8, name: 'shifts' });
  G.on('hint', text => { const c = current(); return !text && c && !played(c) ? fill(W.hint || '{n}', { n: fill(c.j.n, { name: me().short }) }) : text; }, { priority: 8, name: 'shifts' });

  return { current, play, jobs: JOBS, data: D, played, perf: () => S().perf,
    debug: { play: (id, dutyId) => { const m = me(), j = JOBS[id]; if (!j) return false; const d = (dutyId && dutyOf(m, dutyId)) || { t: j.n, at: hr(), until: hr() + 2, place: j.places?.[0] || null, pay: j.pay || 0 }; return play({ id, j, d, key: `${m.id}:${dutyId || id}:${day()}` }); }, reset: () => { S()[me().id] = {}; } } };
}
