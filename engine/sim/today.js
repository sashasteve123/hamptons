// PURPOSE: a gentle "Today" each morning. World-agnostic: the wishes are world.today (see the world's SCHEMA.md).
//  - Two or three small personal wishes for whoever you play, chosen when their day begins (from six in the morning, or when
//    you start playing them): from their mood and needs, the people in their life (someone to make up with, someone they
//    haven't seen, their family, someone they love), their own summer, the season and the weather, the day's events, and what
//    they have been doing (a skill not touched for days, the beach not seen). Their own wishes come first (world.today.people),
//    then their role's, then anyone's.
//  - Each is read from the other systems' own state, never kept twice: friendship and hurt (G.social, G.friends), family
//    (G.kin), talking (the talk hook), places (where you are), skills (G.skills xp), things done by day (state.days), what you
//    picked and caught (state.nature), a favour done (the favourDone hook), a meal cooked (cooked), a gift given (remembered),
//    your needs and your mood, tonight's party.
//  - Done: a small reward (mood, a little skill, a little energy) and a pleased line in their voice, once, and a line in their
//    diary (G.own). Nothing is lost if you skip one; tomorrow brings new ones.
// Hooks: tick, talk (48, never claims), remembered, cooked, favourDone, diary, now (a gentle line when one is close).
// Saved in state.today = { [you]: { d, w: [{ id, kind, t, who, base, done, at }] , hist } }, bounded.
import { pick, fill, clamp, strHash, rng } from '../core/util.js';
import { atPlaceOf } from './favours.js';

export function makeToday(G) {
  const { world, clock } = G, D = world.today; if (!D) return null;
  const W = D.words || {}, PACE = D.pace || {};
  const me = () => G.me(), P = id => G.people[id], rel = (a, b) => G.social.rel(a, b), day = () => clock.dayIndex(), hr = () => clock.hour();
  const S = (id = me()?.id) => { const r = ((G.state.today ||= {})[id] ||= {}); r.w ||= []; r.hist ||= {}; return r; };
  const fem = p => (p?.def?.look?.sex || p?.sex) === 'f';
  const cap = t => (t ? t.charAt(0).toUpperCase() + t.slice(1) : t);
  const nature = p => new Set([...(p?.def?.personality || []), ...(p?.def?.traits || [])]);
  const met = (a, b) => !!(rel(a.id, b.id).met || rel(b.id, a.id).met);
  const kin = (a, b) => !!G.kin?.kinOf?.(a, b);
  const pathGet = (path, m) => { let o = G.state; for (const k of String(path).replace(/\{me\}/g, m.id).split('.')) { if (o == null) return 0; o = o[k]; } return typeof o === 'number' ? o : o && typeof o === 'object' ? Object.keys(o).length : o ? 1 : 0; };
  const xp = (m, id) => G.skills?.xp?.(m, id) ?? 0;
  const didOf = (m, id) => G.state.days?.did?.[m.id]?.[id] || 0;
  const pl = id => G.places[id] || null;
  let lastT = null;
  if (world.own) (world.own.more ||= []).push('wish');

  // ================================================================ the people a wish can be about
  function someone(kind, m, w) {
    const all = Object.values(G.people).filter(p => p !== m && !p.extra && !p.playing);
    if (w.who) { const p = P(w.who); return p && p !== m ? p : null; }
    if (kind === 'mend') { const L = all.filter(p => met(p, m) && !kin(p.id, m.id) && ((rel(p.id, m.id).f <= -8 && rel(p.id, m.id).f > -45) || G.friends?.hurtOf?.(p))); return L.sort((a, b) => rel(a.id, m.id).f - rel(b.id, m.id).f)[0] || null; }
    if (kind === 'family') { const heads = (G.kin?.famOf?.(m.id) || []).flatMap(f => f.heads || f.members || []).map(P).filter(p => p && p !== m); return heads[strHash(m.id + day()) % Math.max(1, heads.length)] || null; }
    if (kind === 'friend') { const seen = id => G.state.friends?.arc?.[[m.id, id].sort().join('|')]?.seen ?? -99; const L = all.filter(p => met(p, m) && rel(p.id, m.id).f >= 30 && day() - seen(p.id) >= 2 && !kin(p.id, m.id)); return L.sort((a, b) => rel(b.id, m.id).f - rel(a.id, m.id).f)[0] || null; }
    if (kind === 'love') { const pid = G.social.partnerOf?.(m.id); if (pid && P(pid)) return P(pid); const L = all.filter(p => met(p, m) && (rel(m.id, p.id).r >= 30 || rel(p.id, m.id).r >= 35)); return L.sort((a, b) => rel(b.id, m.id).r - rel(a.id, m.id).r)[0] || null; }
    if (kind === 'new') return null;
    return null; }

  // ================================================================ may it be wished today?
  function fits(w, m) { const c = w.when || {}, h = hr(), N = nature(m);
    if (c.seasons && !c.seasons.includes(clock.season())) return false;
    if (c.days && !c.days.includes(clock.weekday())) return false;
    if (c.weather && !c.weather.includes(G.state.weather || 'clear')) return false;
    if (c.notWeather && c.notWeather.includes(G.state.weather || 'clear')) return false;
    if (c.until != null && h > c.until) return false; // too late in the day for it
    if (c.mood && ((m.mood ?? 60) < c.mood[0] || (m.mood ?? 60) > c.mood[1])) return false;
    for (const k of ['energy', 'food', 'fresh', 'social']) if (c[k] && ((m[k] ?? 60) < c[k][0] || (m[k] ?? 60) > c[k][1])) return false;
    if (c.money && ((m.money || 0) < c.money[0] || (m.money || 0) > c.money[1])) return false;
    if (c.nature && !c.nature.some(t => N.has(t))) return false;
    if (c.not && c.not.some(t => N.has(t))) return false;
    if (c.flags && !c.flags.every(f => G.state.flags?.[f])) return false;
    if (c.party && !G.partyPlace?.()) return false;
    if (c.night && !G.nights?.upcoming?.(0)?.length) return false;
    if (c.idle && day() - (S().hist['xp:' + c.idle]?.d ?? day() - 3) < 2) return false; // only once it's been let go a couple of days
    if (w.place && !pl(w.place)) return false; if (w.kind === 'place' && w.place && G.places[w.place]?.open && !openToday(G.places[w.place])) return false;
    if (w.kind === 'skill' && !G.skills?.by?.[w.skill]) return false;
    if (w.kind === 'day' && !G.days?.ACTS?.[w.act]) return false;
    if (w.kind === 'favour' && !G.favours) return false;
    if (['mend', 'family', 'friend', 'love'].includes(w.kind) && !someone(w.kind, m, w)) return false;
    return true; }
  const openToday = pl0 => { const [a, b] = pl0.open; return b - a > 1; };

  // ================================================================ making the day's list
  function pool(m) { const own = D.people?.[m.id] || [], role = D.roles?.[m.def?.role] || [], any = D.any || [];
    return [...own.map(w => ({ ...w, own: 1 })), ...role.map(w => ({ ...w, own: .5 })), ...any]; }
  function make(m) {
    const R = rng(strHash(m.id + ':' + day()) || 7), cands = pool(m).filter(w => fits(w, m)), out = [], used = new Set();
    const score = w => (w.w ?? 1) * (w.own ? 2.2 + w.own : 1) * (.55 + R() * .9) * moodPull(w, m);
    cands.sort((a, b) => score(b) - score(a));
    const n = Math.min(PACE.n ?? 3, Math.max(2, (G.own?.dutiesToday?.() || []).length >= 2 ? 2 : PACE.n ?? 3));
    for (const w of cands) { if (out.length >= n) break; const cat = w.cat || w.kind; if (used.has(cat)) continue; const who = someone(w.kind, m, w);
      used.add(cat); out.push(start(w, m, who)); }
    const s = S(m.id); s.d = day(); s.w = out; s.said = {}; lastT = clock.time;
    for (const k of Object.keys(s.hist)) if (s.hist[k]?.d < day() - 10) delete s.hist[k];
    return out; }
  // low moods want gentler things; a lot of energy wants doing things; lonely wants people
  function moodPull(w, m) { const mood = m.mood ?? 60, soc = m.social ?? 60, e = m.energy ?? 60; let k = 1;
    if (mood < 40 && /rest|need|mood/.test(w.kind)) k *= 1.8; if (mood < 40 && /mend|family|friend/.test(w.kind)) k *= 1.3;
    if (soc < 35 && /friend|love|family|mend|new/.test(w.kind)) k *= 1.6; if (e < 30 && /day|place/.test(w.kind) && !w.easy) k *= .5; if (e > 75 && /day|skill/.test(w.kind)) k *= 1.3; return k; }
  // what it starts from (so done means something happened today)
  // what you call them: a parent is 'Papa' to their own children (world.today.call), everyone else by name
  const callOf = (p, m) => (p && D.call?.[p.id] && (G.kin?.famOf?.(p.id) || []).some(f => (f.children || []).includes(m.id)) ? D.call[p.id] : p?.short || '');
  function start(w, m, who) { const t = { id: w.id, kind: w.kind, t: fill(w.t, { who: callOf(who, m), name: m.short, place: pl(w.place)?.name || '' }), who: who?.id || null, base: 0, done: 0, own: w.own ? 1 : 0 };
    if (w.kind === 'mend' && who) t.base = rel(who.id, m.id).f;
    if (w.kind === 'skill') t.base = xp(m, w.skill);
    if (w.kind === 'count') t.base = pathGet(w.count, m);
    if (w.kind === 'day') t.base = didOf(m, w.act);
    if (w.kind === 'earn') t.base = m.money || 0;
    if (w.kind === 'new') t.base = Object.values(G.people).filter(p => p !== m && met(p, m)).length;
    if (w.kind === 'place') t.mins = 0;
    return t; }
  const def = t => pool(me()).find(w => w.id === t.id) || {};

  // ================================================================ is it done?
  function check(mins) { const m = me(), s = S(); if (!m || s.d !== day()) return;
    for (const t of s.w) { if (t.done) continue; const w = def(t); let ok = false;
      switch (t.kind) {
        case 'mend': ok = !!t.who && (rel(t.who, m.id).f >= Math.min(t.base + (w.by ?? 8), 20) || t.ev); break;
        case 'family': case 'friend': case 'love': ok = !!t.ev; break;
        case 'place': if (here(m, w)) { t.mins = (t.mins || 0) + mins; } ok = t.mins >= (w.mins ?? 30); break;
        case 'party': { const pp = G.partyPlace?.(); if (pp && here(m, { place: pp }) && hr() >= (w.from ?? 21.5)) t.mins = (t.mins || 0) + mins; ok = (t.mins || 0) >= (w.mins ?? 30); break; }
        case 'skill': ok = xp(m, w.skill) - t.base >= (w.by ?? 2.5); break;
        case 'count': ok = pathGet(w.count, m) - t.base >= (w.by ?? 1); break;
        case 'day': ok = didOf(m, w.act) > t.base; break;
        case 'need': ok = (m[w.need] ?? 0) >= (w.at ?? 90); break;
        case 'mood': ok = (m.mood ?? 0) >= (w.at ?? 75); break;
        case 'swim': ok = !!m.wet || m.pose === 'swim'; break;
        case 'earn': ok = !G.state.cheats?.money && (m.money || 0) - t.base >= (w.by ?? 100); break;
        case 'new': ok = Object.values(G.people).filter(p => p !== m && met(p, m)).length > t.base; break;
        case 'favour': case 'gift': case 'cook': case 'talk': ok = !!t.ev; break;
      }
      if (ok) reward(t, w, m); } }
  const here = (m, w) => !!w.place && atPlaceOf(G, m, w.place, w.r);
  function reward(t, w, m) { t.done = 1; t.at = clock.time; const Rw = { mood: 6, ...(D.reward || {}), ...(w.reward || {}) };
    m.mood = clamp((m.mood ?? 60) + (Rw.mood || 0), 0, 100); if (Rw.energy) m.energy = clamp((m.energy ?? 60) + Rw.energy, 0, 100);
    if (Rw.skill && G.skills) G.skills.practise(Rw.skill[0], Rw.skill[1] ?? 1, m, true);
    if (Rw.glow) G.arcs?.repAdd?.(Rw.glow, { unseen: true });
    const who = P(t.who), V = { name: m.short, who: who?.short || '' }, line = fill(pick([].concat(w.done || D.doneAny?.[t.kind] || W.done || ['That was a good thing to do.'])), V);
    G.sound?.ui?.('chime'); G.ui.toast(fill(W.toast || 'Today: {t}', { t: t.t }), W.toastSub || 'Done. That feels good.', { pri: 1, key: 'today' });
    setTimeout(() => { if (!G.ui.blocking()) G.ui.inner(line); }, 1600);
    G.own?.note?.('wish', { who: t.who, diary: fill(pick([].concat(w.diary || W.diary || [])), { ...V, t: t.t.replace(/^./, c => c.toLowerCase()) }) || '' });
    G.hooks?.emit('wishDone', t, w); }
  // things that happened: someone you talked to, a memory, a meal, a favour
  const ev = (pred) => { const s = S(); if (s.d !== day()) return; for (const t of s.w) if (!t.done && pred(t, def(t))) t.ev = 1; };
  G.on('talk', (npc, phone) => { try { const m = me(); if (!npc || !m) return false; ev((t, w) => (['family', 'friend', 'love'].includes(t.kind) && t.who === npc.id) || (t.kind === 'talk' && (!w.who || w.who === npc.id))); } catch (e) { console.warn('today', e); } return false; }, { priority: 48, name: 'today:talk' });
  G.on('remembered', (id, kind) => { try { ev((t, w) => (t.kind === 'mend' && t.who === id && /apolog|made_up|favour|gift|helped/.test(kind)) || (t.kind === 'gift' && kind === 'gift') || (t.kind === 'love' && t.who === id && /date|kiss|evening/.test(kind))); } catch (e) { console.warn('today', e); } }, { name: 'today' });
  G.on('cooked', () => ev(t => t.kind === 'cook'), { name: 'today' });
  G.on('favourDone', () => ev(t => t.kind === 'favour'), { name: 'today' });

  // ================================================================ the day turning over, and the tick
  let acc = 0;
  G.on('tick', dt => { acc += dt; if (acc < 1.5) return; acc = 0; const m = me(); if (!m) return; try {
    const s = S(), h = hr(), mins = clamp(clock.time - (lastT ?? clock.time), 0, 240); lastT = clock.time;
    if (s.d !== day() && (h >= (PACE.hour ?? 6) || s.d == null) && m.pose !== 'sleep') { remember(m); make(m); if (s.w.length && h < 11 && !G.ui.blocking() && (G.calm?.free?.('chatter') ?? true)) { G.calm?.did?.('chatter', 5000); setTimeout(() => G.ui.inner(fill(pick([].concat(W.morning || [])), { name: m.short }) || ''), 2200); } } // a word in the morning only, and only when it's quiet
    check(mins); } catch (e) { console.warn('today', e); } }, { name: 'today' });
  // what you'd let go (a skill untouched): when each was last practised, for "idle" wishes
  function remember(m) { const s = S(m.id); for (const id of Object.keys(G.skills?.by || {})) { const v = xp(m, id), h = s.hist['xp:' + id]; if (!h || Math.abs(h.v - v) > .01) s.hist['xp:' + id] = { v, d: day() }; } }

  // the diary (Journal → Diary): today's wishes, ticked
  G.on('diary', pane => { try { const L = list(); if (!L.length) return; const sec = document.createElement('div'); sec.className = 'today-diary';
    sec.innerHTML = `<h3>${esc(W.head || 'Today')}</h3><p class="sub" style="margin:0 0 6px">${esc(W.diarySub || 'Little things you\'d like to do. Nothing is lost if you don\'t.')}</p><div class="list">${L.map(t => `<div class="row${t.done ? ' done' : ''}"><span><b>${t.done ? '✓ ' : ''}${esc(t.t)}</b>${t.done ? `<br><small>${esc(W.doneWord || 'Done')}</small>` : ''}</span></div>`).join('')}</div>`;
    const first = pane.querySelector('h3'); pane.insertBefore(sec, first || null); } catch (e) { console.warn('today diary', e); } }, { name: 'today' });

  const list = () => { const s = S(); return s.d === day() ? s.w : []; };
  return { list, make: () => make(me()), def, check: () => check(0), pool: () => pool(me()), fits: w => fits(w, me()), reward: t => reward(t, def(t), me()), data: D,
    debug: { make: () => { S().d = null; return make(me()); }, set: ids => { const m = me(), s = S(); s.d = day(); lastT = clock.time; s.w = ids.map(id => pool(m).find(w => w.id === id)).filter(Boolean).map(w => start(w, m, someone(w.kind, m, w))); return s.w; }, state: () => S() } };
}
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
