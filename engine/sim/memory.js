// What people remember about you. Every time you do something to or for someone (take their side, keep their
// secret, tell on them, kiss them, stand them up, wear the wrong thing to their party, give them something), it's
// written down in their memory, with where and when. Later it comes back in their own words when you talk:
// "You stood up for me at Ondine. I don't forget that." Memories fade: the strongest and most recent are recalled
// first, each only a couple of times, and after a year they're let go. Lines: world.lines.memory[kind], or (MINDS) the
// person's own voice for it, world.romance voices/natures/generic `memory.<kind>`, when there is one.
// MINDS: `when` says it as people do ("last night", "this afternoon", "on Friday"), {When} capitalised; every note is
// told to the `remembered` hook (npcId, kind, data), so the evening, the inner voice and the people who saw it can follow.
import { pick, clamp } from '../core/util.js';

export function makeMemory(G) {
  const { world, clock, state } = G, L = () => world.lines.memory || {};
  const store = () => (state.memory ||= {});
  const fill = (t, v) => String(t || '').replace(/\{(\w+)\}/g, (_, k) => v[k] ?? '');
  const WEIGHT = { told: 9, sided_against: 8, stood_up: 8, stood_you_up: 8, cut_in: 7, sided_with: 7, evening: 7, date: 7, kept: 6, kiss: 6, quarrel: 6, insulted: 8, drink_thrown: 8, treated: 5, saw_with: 6,
    date_flat: 4, they_paid: 4, outfit_no: 4, outfit_yes: 4, saw_together: 3, gift: 3, came: 3, dined: 3, apologised: 2 };
  const COOL = new Set(['told', 'sided_against', 'stood_up', 'cut_in', 'outfit_no', 'quarrel', 'insulted', 'drink_thrown', 'saw_with', 'jealous']);
  // when, in their words: "tonight", "this afternoon", "last night", "yesterday", "on Friday", "last summer"
  const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const partOf = h => (h < 5 ? 'night' : h < 12 ? 'morning' : h < 17.5 ? 'afternoon' : 'evening');
  const when = t => { const d = Math.floor(clock.time / 1440) - Math.floor(t / 1440), h = (t % 1440) / 60, now = clock.hour(), part = partOf(h);
    if (d <= 0) { if (part === 'night' && now >= 5) return 'last night'; if (partOf(now) === part) return part === 'evening' || part === 'night' ? 'tonight' : 'earlier'; return part === 'evening' ? 'this evening' : part === 'night' ? 'tonight' : 'this ' + part; }
    if (d === 1) return part === 'evening' || part === 'night' ? (now < 5 ? 'tonight' : 'last night') : now < 5 ? 'this ' + part : 'yesterday ' + part;
    if (d < 6) { const i = dayName(t); return i != null ? 'on ' + DAYS[i] : 'the other day'; }
    if (d < 7) return 'the other day';
    const se = clock.seasonOn ? clock.seasonOn(Math.floor(t / 1440)) : ''; return d < 28 && se === clock.season() ? 'earlier this ' + se : 'last ' + se; };
  // the weekday a moment fell on, from today's name and how many days ago it was
  const dayName = t => { const today = clock.weekdayName?.(); const i = DAYS.indexOf(today); if (i < 0) return null; const d = Math.floor(clock.time / 1440) - Math.floor(t / 1440); return ((i - d) % 7 + 7) % 7; };
  const cap = s => (s ? s[0].toUpperCase() + s.slice(1) : s);
  // the same moment as a thing ("Thank you for {then}": last night, Friday, today, this afternoon)
  const then = t => { const w = when(t); return w === 'earlier' ? 'today' : w.startsWith('on ') ? w.slice(3) : w; };

  return {
    note(npcId, kind, data = {}) { if (!npcId) return; const me = G.me(), list = (store()[npcId] ||= []);
      list.unshift({ k: kind, by: me.id, t: clock.time, place: data.place || G.placeName(), other: data.other || null, said: 0 }); if (list.length > 14) list.pop();
      G.hooks?.emit('remembered', npcId, kind, data); }, // HOOKS: MINDS (the evening, the people who saw it, the inner voice)
    // a line about the past, in their voice, if there's something worth saying to the person they're talking to
    recall(npc) { const me = G.me(), list = (store()[npc.id] || []).filter(m => m.by === me.id && m.said < 2 && clock.time - m.t < 1440 * 28 * 1.5);
      if (!list.length) return null; list.sort((a, b) => (WEIGHT[b.k] || 1) / (1 + (clock.time - b.t) / 2880) - (WEIGHT[a.k] || 1) / (1 + (clock.time - a.t) / 2880));
      for (const m of list) { const other = m.other ? G.people[m.other]?.short || 'them' : '', w = when(m.t), th = then(m.t), vars = { name: me.short, place: m.place, when: w, When: cap(w), then: th, Then: cap(th), other };
        const own = G.romance?.V?.(npc, 'memory.' + m.k, vars), lines = L()[m.k]; if (!own && !lines?.length) continue; m.said++;
        G.emote?.(npc, COOL.has(m.k) ? 'cross' : 'heart', 2600);
        return own || fill(pick(lines), vars); }
      return null; },
    of: id => store()[id] || [],
    when, then, // MINDS
    prune() { for (const id in store()) store()[id] = store()[id].filter(m => clock.time - m.t < 1440 * 28 * 2); },
  };
}
