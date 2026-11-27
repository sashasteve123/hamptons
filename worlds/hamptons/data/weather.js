// The East End's weather, by season. Read by engine/render/weather.js.
//
// days:   per season, the kinds of day and how often each comes ([kind, weight]).
// shapes: what a kind of day does, as spells: { k: rain|storm|fog|snow|heat|wind, from: [h0, h1] (start hour, picked
//         between), len: [hours], i: [intensity 0..1], n: [how many, min-max], p: chance it happens at all,
//         at: 'dusk' (hours counted from sunset) }. A spell can run past midnight into the next morning.
// words:  the forecast for a fair day.
export default {
  seed: 7,
  days: {
    summer: [['fair', 5], ['showers', 1.4], ['storm', 1.6], ['heat', 1.4], ['fogdusk', 1], ['windy', .8]],
    spring: [['fair', 4], ['showers', 3], ['rainy', 1], ['fogdusk', 1.6], ['windy', 1.4], ['fogmorning', 1]],
    autumn: [['fair', 3.4], ['showers', 2], ['rainy', 1.4], ['windy', 2], ['fogdusk', 1.4], ['storm', .5], ['fogmorning', 1]],
    winter: [['fair', 3], ['snow', 3], ['snowlight', 1.4], ['windy', 1.5], ['fogdusk', 1], ['rainy', .5]],
  },
  // (SKY) k: 'far' is lightning far out over the sea (no rain here: flashes on the horizon, thunder a long way off);
  // se: [seasons] keeps a spell to those seasons. A storm's own approach and departure flicker on the horizon by themselves.
  shapes: {
    fair: [{ k: 'wind', from: [12, 15], len: [2, 4], i: [.5, .7], p: .25 },
      { k: 'fog', from: [3.4, 4.6], len: [4.2, 5.6], i: [.6, .86], p: .18, se: ['summer', 'spring', 'autumn'] }, // sea fog at dawn, burning off by mid-morning
      { k: 'far', from: [21.4, 23], len: [1.2, 2.6], i: [.4, .7], p: .1, se: ['summer'] }], // heat lightning, far out
    showers: [{ k: 'rain', from: [8, 18], len: [.6, 1.6], i: [.45, .85], n: [2, 4] }],
    rainy: [{ k: 'rain', from: [3, 10], len: [7, 13], i: [.55, .8] }, { k: 'wind', from: [6, 10], len: [6, 10], i: [.45, .6], p: .5 }],
    // a hot, close day; the storm comes over in the afternoon, then clears to a washed, bright evening
    storm: [{ k: 'heat', from: [9, 11], len: [4, 6], i: [.45, .7] }, { k: 'storm', from: [14.5, 17.5], len: [1.3, 2.4], i: [.85, 1] }],
    heat: [{ k: 'heat', from: [8.5, 10], len: [9, 10.5], i: [.7, 1] },
      { k: 'fog', from: [3.6, 4.6], len: [3.8, 5], i: [.55, .8], p: .3 }, // a hot day often starts in a sea fog that the sun burns off
      { k: 'far', from: [20.8, 22.4], len: [1.5, 3], i: [.5, .9], p: .55 }], // and ends with lightning far out over the water
    windy: [{ k: 'wind', from: [5, 9], len: [10, 15], i: [.75, 1] }, { k: 'rain', from: [12, 17], len: [.5, 1], i: [.4, .6], p: .3 }],
    fogdusk: [{ k: 'fog', at: 'dusk', from: [-1.6, -.4], len: [9, 13], i: [.75, 1] }],
    fogmorning: [{ k: 'fog', from: [3, 5], len: [5, 7], i: [.7, .95] }],
    snow: [{ k: 'snow', from: [2, 13], len: [5, 10], i: [.6, 1] }, { k: 'wind', from: [3, 12], len: [5, 9], i: [.4, .6], p: .4 }],
    snowlight: [{ k: 'snow', from: [6, 16], len: [1.5, 3.5], i: [.3, .55], n: [1, 2] }],
  },
  // ==== FEEL ==== hurricane week: now and then (rare), late in the summer or early in the autumn, a big storm builds over
  // a couple of days. `chance` a year; it starts (the watch) on day `from`..`to` of `season` (0-based within the season),
  // never in the first year. The days, in order: watch, warning, landfall (ashore that night), after (the bright morning).
  // Each phase is spells, like `shapes`. The engine adds: boarded windows, shops shut, the power out, everyone indoors.
  hurricane: { chance: .42, season: 'summer', from: 3, to: 5, firstYear: 1,
    phases: {
      watch: [{ k: 'wind', from: [7, 9], len: [15, 17], i: [.5, .6] }, { k: 'rain', from: [16, 18], len: [.5, .8], i: [.35, .45], p: .6 }],
      warning: [{ k: 'wind', from: [0, .5], len: [23.5, 24], i: [.68, .78] }, { k: 'rain', from: [9, 15], len: [.8, 1.6], i: [.5, .75], n: [2, 3] }],
      landfall: [{ k: 'wind', from: [0, .5], len: [29, 30], i: [.86, 1] }, { k: 'rain', from: [8, 10], len: [3, 4], i: [.6, .8] }, { k: 'storm', from: [13.5, 14.5], len: [14.5, 15.5], i: [.96, 1] }],
      after: [{ k: 'wind', from: [5, 6], len: [3, 4], i: [.35, .45] }],
    },
    shut: { phase: 'landfall', from: 12, until: 10 },   // shops and restaurants: shut from noon on landfall day until 10 the morning after
    power: { phase: 'landfall', from: 'dusk', until: 9 }, // the power: out from dusk until 9 the morning after
    shelter: { phase: 'landfall', from: 14, until: 7 },   // everyone indoors (neighbours together) from 2pm until 7 the morning after
    boards: { phase: 'warning', from: 9, until: 14 },     // boards go up through the warning day; down by 2pm the day after
    after: { days: 2 },                                    // debris and things on the beach for this many days
    names: ['Carol', 'Edna', 'Donna', 'Belle', 'Gloria', 'Hazel', 'Esther', 'Iris'],
    words: { watch: 'Hurricane watch: {name} is turning north. The wind getting up, a big swell on the beach.', warning: 'Hurricane warning: {name} comes ashore tomorrow night. Squalls, a hard wind all day.',
      landfall: 'Hurricane {name}: rain from the morning, the full storm from mid-afternoon and all through the night.', after: 'After the storm: clearing at dawn, a washed bright day, a breeze.' },
  },
  // ==== /FEEL ====
  // ==== SKY ==== the sky over the water (engine/render/sky.js, water.js).
  // moon:   which day of the season the moon is full (1-based); `cycle` days from full to full (default: the season's
  //         length, so the moon follows the days of each season). storms: the side of the screen the open sea lies on
  //         ('south' here: the ocean); storms come in from it, and lightning far out flickers on that edge.
  // water:  how strongly the water holds the sky, reflections, sun and moon paths (0..1 multipliers, all optional).
  sky: { moon: { full: 6 }, storms: { from: 'south' }, water: { sky: 1, reflect: 1, glitter: 1 } },
  // ==== /SKY ====
  words: {
    fogdawn: 'Sea fog at dawn, burning off by mid-morning',
    far: 'Lightning far out over the sea tonight',
    fair: { summer: 'Fair and fine: sun all day, a breeze off the water.', spring: 'Fair and fine, soft sun.', autumn: 'Fair and fine: clear and bright, cool in the shade.', winter: 'Clear and cold, a pale sun.', any: 'Fair and fine.' },
  },
};
