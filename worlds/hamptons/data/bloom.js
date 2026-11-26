// A summer that blooms (engine/render/bloom.js): what changes outdoors with the days, the weather and the town's big
// nights. Positions in tiles on the outdoor map. The gardens' own plants (hydrangeas, roses, borders, the farm stand) grow
// through each season's week by themselves; this says where the lawns are mown and on which days, which trees drop their
// leaves or petals, where the laundry hangs, what's out on the horizon, and how the town dresses for each night of
// world.drama.calendar (by its id; `from` the hour the dressing goes up, it comes down half an hour after the night ends).
const along = (x0, x1, step, y, h) => { const out = []; for (let x = x0; x <= x1 + .01; x += step) out.push(h == null ? [x, y] : [x, y, h]); return out; };

export default {
  scene: 'east_end',
  // lawns mown in stripes (from half past nine on their days; the stripes grow out over three days). Only the lawn inside
  // the outline is striped (the ground there that is 'lawn'), so drives and beds are left alone. dir 'h' or 'v', band in tiles.
  lawns: [
    { pts: [[110.6, 72.4], [140.2, 72.4], [140.2, 92], [110.6, 92]], days: ['mon', 'thu', 'sat'], dir: 'h', band: 1.4 }, // Grand Dune: the staff mow three times a week
    { pts: [[0, 46.6], [17.4, 46.6], [17.6, 57.6], [0, 57.6]], days: ['mon', 'thu'], dir: 'v', band: 1.2 }, // the Linden Hill croquet lawn
    { pts: [[112.6, 46.6], [127, 46.6], [127, 60.6], [112.6, 60.6]], days: ['tue', 'fri'], dir: 'h' },
    { pts: [[128, 47.4], [144, 47.4], [144, 61], [128, 61]], days: ['wed', 'sat'], dir: 'v' }, // the Hart estate
    { pts: [[158, 46], [176, 46], [176, 61.6], [158, 61.6]], days: ['thu'], dir: 'h' },
    { pts: [[34.8, 72], [65.2, 72], [65.2, 92], [34.8, 92]], days: ['tue', 'fri'], dir: 'v', band: 1.6 }, // the Dune Club
    { pts: [[0, 73.6], [20.2, 73.6], [20.2, 92], [0, 92]], days: ['wed'], dir: 'h' }, // Villa Sole
    { pts: [[105.6, 21.8], [119.4, 21.8], [120, 30.6], [105.6, 31]], days: ['wed'], dir: 'h' }, // the model house
  ],
  // leaves piling up under these trees through the autumn week; petals under these at the end of spring
  litter: { autumn: ['elm', 'oak', 'maple', 'apple', 'cherry', 'willow'], spring: ['cherry', 'apple'] },
  // washing lines: [x, y] the left post, w tiles long; out on these days from `hours`, taken in when it rains
  laundry: [
    { at: [67.2, 44.8], w: 2.4, days: ['mon', 'wed', 'fri', 'sun'], items: [['sheet', '#fbf8f0'], ['shirt', '#c8d8a8'], ['dress', '#f2d6a0'], ['towel', '#7fb6c8'], ['shirt', '#e8c8d0']] }, // the Dunn farm
    { at: [136.2, 25.8], w: 3, days: ['mon', 'tue', 'sat'], items: [['towel', '#f2c060'], ['shirt', '#ffffff'], ['sheet', '#dfe8f0'], ['towel', '#e86a7a']] }, // the trailer in the Springs
  ],
  // far out: sails crossing the horizon, the island ferry on the bay (a crossing every `every` hours taking `run`), gulls
  horizon: {
    sails: { n: 9, band: [.82, .97] }, out: 4, // a far layer at the bottom of the view, where it is open sea at least `out` tiles from land
    ferry: { path: [[178, 4.6], [100, 6.6]], hours: [6.5, 21.5], every: 1.5, run: .7 },
    gulls: { n: 12 },
  },
  // the town dressed for its nights. kinds: bunting (pts [x, y, h], style 'signal' for code flags, posts), lanterns (strings
  // [[a], [b]]), flags (at [x, y, h]), fans (half-fan bunting on façades: [x, y, height, radius]), tent (the club's colours on
  // a marquee: at, w, d, c), carpet (at, w, d, searchlights), hurricanes and pumpkins (at: lit after dark)
  dress: {
    regatta: { from: 8, items: [
      { kind: 'bunting', style: 'signal', pts: [[53.4, 9.6, 34], [56.8, 9.6, 34]] }, { kind: 'bunting', style: 'signal', seed: 2, pts: [[53.4, 4.6, 34], [56.8, 4.6, 34]] },
      { kind: 'bunting', style: 'signal', seed: 4, pts: [[53.4, 9.6, 34], [53.4, 4.6, 34]] }, { kind: 'bunting', style: 'signal', seed: 1, pts: [[56.8, 9.6, 34], [56.8, 4.6, 34]] },
      { kind: 'bunting', style: 'signal', seed: 3, pts: along(26, 63, 7.4, 19, 34) },
      { kind: 'bunting', pts: [[36, 25.6, 9], [40.5, 25.6, 9], [45, 25.6, 9], [49.5, 25.6, 9]], colors: ['#1f3a62', '#ffffff', '#c8283a'] },
    ] },
    polo: { from: 8.5, items: [
      { kind: 'tent', at: [54, 66.2], w: 4, d: 2, c: '#2f5a3a' },
      { kind: 'bunting', pts: along(49.8, 67.8, 3.6, 68.5, 9), colors: ['#2f5a3a', '#fbf8f2', '#2f5a3a', '#d8b04a'] },
      { kind: 'flags', style: 'pennant', at: [[51.6, 67.4, 24], [57.4, 67.4, 24]], colors: ['#2f5a3a', '#fbf8f2'] },
    ] },
    fourth: { from: 7.5, items: [
      { kind: 'flags', at: along(22, 66, 4, 36.4, 15) },
      { kind: 'fans', at: [[26, 35, 22, 5], [39, 35, 19, 4.5], [50.5, 35, 22, 5], [61, 35, 25, 5]] },
      { kind: 'fans', at: [[29.5, 16, 22, 5], [43, 16, 18, 4.5], [50.5, 16, 18, 4.2], [64, 16, 22, 5]] },
      { kind: 'flags', at: along(60, 90, 6, 99.4, 14) },
      { kind: 'bunting', pts: along(26, 63, 7.4, 19, 34), colors: ['#c8283a', '#ffffff', '#1f3a62'] },
    ] },
    white_party: { from: 13, items: [
      { kind: 'lanterns', strings: [[[115.6, 86], [122, 86.6]], [[122, 86.6], [128.6, 86]], [[116, 88.8], [129, 88.8]], [[104.6, 78.6], [110.2, 78.6]], [[104.6, 80.6], [110.2, 80.6]]], colors: ['#fbf8f2', '#f6efe0', '#fff6e0', '#f4ead8'], n: 10 },
      { kind: 'hurricanes', at: along(114, 132, 2, 90.2) },
    ] },
    labor_day: { from: 10, items: [
      { kind: 'bunting', posts: true, pts: [[41.4, 97.8, 26], [49.8, 97.8, 26], [58.2, 97.8, 26]], colors: ['#1f3a62', '#ffffff', '#2f7fb6', '#c8283a'] },
      { kind: 'flags', at: along(43, 57, 3.5, 99.6, 13) },
    ] },
    memorial_day: { from: 9, items: [{ kind: 'flags', at: along(42, 58, 4, 99.4, 14) }] },
    auction: { from: 16, items: [{ kind: 'carpet', at: [60.5, 35.1], w: 2, d: 2.4, searchlights: true }] },
    new_year: { from: 19, items: [{ kind: 'carpet', at: [97.5, 34.1], w: 2, d: 2.2, searchlights: true }] },
    club_dance: { from: 17, items: [{ kind: 'lanterns', strings: [[[3, 67.6], [10.6, 67.8]], [[12.6, 67.8], [20, 67.6]]], n: 10 }] },
    hunt_ball: { from: 17, items: [{ kind: 'lanterns', strings: [[[3, 67.6], [10.6, 67.8]], [[12.6, 67.8], [20, 67.6]]], colors: ['#c8603a', '#e8a040', '#f4efe4', '#a83a2a'], n: 10 }] },
    halloween: { from: 15, items: [{ kind: 'pumpkins', at: [[5.4, 82.9], [6.6, 83.3], [7.4, 82.8], [9.6, 82.8], [10.4, 83.3], [11.6, 82.9]] }] },
  },
};
