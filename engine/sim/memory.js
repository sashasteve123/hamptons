// What people remember about you. Every time you do something to or for someone (take their side, keep their
// secret, tell on them, kiss them, stand them up, wear the wrong thing to their party, give them something), it's
// written down in their memory, with where and when. Later it comes back in their own words when you talk:
// "You stood up for me at Ondine. I don't forget that." Memories fade: the strongest and most recent are recalled
// first, each only a couple of times, and after a year they're let go. Lines: world.lines.memory[kind].
import { pick, clamp } from '../core/util.js';

export function makeMemory(G) {
  const { world, clock, state } = G, L = () => world.lines.memory || {};
  const store = () => (state.memory ||= {});
  const fill = (t, v) => String(t || '').replace(/\{(\w+)\}/g, (_, k) => v[k] ?? '');
  const WEIGHT = { told: 9, sided_against: 8, stood_up: 8, cut_in: 7, sided_with: 7, kept: 6, kiss: 6, outfit_no: 4, outfit_yes: 4, gift: 3, came: 3 };
  // when, in their words: "tonight", "yesterday", "on Friday", "last summer"
  const when = t => { const d = Math.floor(clock.time / 1440) - Math.floor(t / 1440); if (d <= 0) return 'tonight'; if (d === 1) return 'yesterday'; if (d < 7) return 'the other day';
    const se = clock.seasonOn ? clock.seasonOn(Math.floor(t / 1440)) : ''; return d < 28 && se === clock.season() ? 'earlier this ' + se : 'last ' + se; };

  return {
    note(npcId, kind, data = {}) { if (!npcId) return; const me = G.me(), list = (store()[npcId] ||= []);
      list.unshift({ k: kind, by: me.id, t: clock.time, place: data.place || G.placeName(), other: data.other || null, said: 0 }); if (list.length > 14) list.pop(); },
    // a line about the past, in their voice, if there's something worth saying to the person they're talking to
    recall(npc) { const me = G.me(), list = (store()[npc.id] || []).filter(m => m.by === me.id && m.said < 2 && clock.time - m.t < 1440 * 28 * 1.5);
      if (!list.length) return null; list.sort((a, b) => (WEIGHT[b.k] || 1) / (1 + (clock.time - b.t) / 2880) - (WEIGHT[a.k] || 1) / (1 + (clock.time - a.t) / 2880));
      const m = list[0], lines = L()[m.k]; if (!lines?.length) return null; m.said++;
      const other = m.other ? G.people[m.other]?.short || 'them' : '';
      G.emote?.(npc, ['told', 'sided_against', 'stood_up', 'cut_in', 'outfit_no'].includes(m.k) ? 'cross' : 'heart', 2600);
      return fill(pick(lines), { name: me.short, place: m.place, when: when(m.t), other }); },
    of: id => store()[id] || [],
    prune() { for (const id in store()) store()[id] = store()[id].filter(m => clock.time - m.t < 1440 * 28 * 2); },
  };
}
