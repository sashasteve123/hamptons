// Life outdoors that isn't anyone in particular: gulls over the beach and the harbor (and a few on the wet
// sand that lift off when you walk up), boats under sail, surfers on the break, kites staked in the sand, cars
// and bicycles on the roads (they stop for people), butterflies over the gardens by day and fireflies over
// the lawns on summer nights. All positions in tiles. See engine/render/ambient.js.
import { MAIN, FURTHER, DUNE, OCEAN, SPRINGS } from './map.js'; // the roads' own curves, for the traffic
const rev = a => [...a].reverse();

export default {
  scene: 'east_end',
  gulls: [{ area: [0, 96, 176, 22], n: 24 }, { area: [0, 0, 100, 14], n: 12 }, { area: [16, 18, 52, 10], n: 4 }, { area: [100, 0, 76, 10], n: 4 }, { area: [94, 64, 16, 22], n: 2 }],
  perched: [[20, 104.6], [21.6, 105], [57, 104], [96, 105.6], [97.3, 105.2], [131, 104.8], [150, 104.2], [151.4, 103.8], [74, 9.6], [16, 13.2], [62, 9.4], [168, 100.6]],
  sails: [{ y: 3.4, x: [1, 48], c: '#f4f0e6', hull: '#1f3a62', speed: 7 }, { y: 8.6, x: [92, 128], c: '#f4f0e6', hull: '#7a2a2a', speed: 6 }, { y: 4, x: [130, 175], c: '#f2e6c8', hull: '#2f5a3a', speed: 5 },
    { y: 110, x: [0, 176], c: '#f4f0e6', hull: '#1d1a1c', speed: 9 }, { y: 114, x: [0, 176], c: '#f6e0d8', hull: '#f4f0e6', speed: 7, stripe: '#c8283a' }, { y: 117.5, x: [0, 176], kind: 'yacht', speed: 12 }],
  surf: { x: [8, 154], n: 4, seasons: ['summer', 'spring', 'autumn'] },
  kites: [[33, 100, '#e8506a', '#f2d040'], [113, 100.4, '#3d8fae', '#f4f0e6'], [150, 100, '#f2a040', '#c8283a'], [40, 52, '#f2d040', '#2f7fb6']],
  // a lane follows a road's own curve (`path`, the road's control points), on its right-hand side (`lane: -1` the other way)
  traffic: [
    { path: MAIN, n: 3, speed: 60, bikes: 2 }, { path: rev(MAIN), n: 3, speed: 56, bikes: 1 },
    { path: FURTHER, n: 1, speed: 40, bikes: 1 }, { path: rev(FURTHER), n: 1, speed: 40 },
    { path: DUNE, n: 2, speed: 40, bikes: 1 }, { path: rev(DUNE), n: 1, speed: 40, bikes: 1 },
    { path: OCEAN, n: 1, speed: 36, bikes: 1 }, { path: rev(OCEAN), n: 1, speed: 36, bikes: 1 },
    { path: SPRINGS, n: 0, speed: 26, bikes: 2 },
  ],
  crowds: [
    { kind: 'towel', place: 'beach', n: 44, dress: 'beach', hours: [9.5, 18.5], seasons: ['summer', 'spring'] },
    { kind: 'swim', x: [8, 154], n: 16, dress: 'swim', hours: [10, 18], seasons: ['summer'], from: 100 },
    { kind: 'stroll', path: [[4, 104.2], [154, 103.8]], n: 16, dress: 'beach', hours: [7.5, 20.5], seasons: ['summer', 'spring', 'autumn'], wide: 14 },
    // the village: Front Street and the quay, Main Street, the green, the wharf, the bay beach, the point
    { kind: 'stroll', path: [[24, 17], [34, 17.4], [46, 17.2], [58, 17], [66, 18.4], [72, 22], [80, 25], [88, 26]], n: 16, dress: 'day', hours: [8, 22.5], wide: 18 },
    { kind: 'stroll', path: [[8, 35.4], [22, 34.4], [36, 34.4], [50, 34.6], [62, 34.2], [70, 32.4]], n: 12, dress: 'day', hours: [8.5, 22] }, // (DRIVE: on the north sidewalk, not a tile out in the road)
    { kind: 'stroll', path: [[55, 9.6], [55, 3]], n: 4, dress: 'day', hours: [9, 21.5], wide: 20 },
    { kind: 'stroll', path: [[22, 48.4], [40, 48.4], [62, 48.6]], n: 6, dress: 'day', hours: [8.5, 20.5] },
    { kind: 'stroll', path: [[26, 49.4], [38, 52], [44, 52.6], [56, 56.6]], n: 4, dress: 'day', hours: [9, 20] },
    { kind: 'stroll', path: [[26, 8.3], [40, 7.8], [60, 8.2], [70, 8.6]], n: 5, dress: 'beach', hours: [9, 19.5], seasons: ['summer', 'spring'] }, // SENSE: along the water's edge of the bay beach, well back from the shops' roofs (a step behind a roof, they seem to stand on it)
    { kind: 'stroll', path: [[80.6, 18], [80.6, 12.4], [81.6, 7.6], [80.6, 5]], n: 3, dress: 'day', hours: [9, 20], wide: 10 },
    // walkers in the woods and round the pond, slower
    { kind: 'stroll', path: [[104.6, 31.6], [108.4, 29.6], [104.6, 25], [106, 19.4], [113, 17.2], [118.6, 18.6]], n: 3, dress: 'day', hours: [9, 18.5], seasons: ['spring', 'summer', 'autumn'], wide: 6, speed: .8 },
    { kind: 'stroll', path: [[91.6, 70.8], [94.4, 74], [94, 78], [93.2, 83.4], [94.6, 87.6]], n: 3, dress: 'day', hours: [9, 19.5], wide: 6, speed: .8 },
    // lingering: little groups standing about chatting, people at the café tables, the buskers, the market
    { kind: 'linger', spots: [[73, 21], [74, 21, 'left'], [85, 25.4], [86, 25.4, 'left'], [44, 17.2], [45, 17.2, 'left'], [56, 15.4], [57, 15.4, 'left'], [70, 31], [71, 31, 'left'], [52, 49.6], [53, 49.6, 'left']], n: 10, dress: 'day', hours: [9.5, 21] },
    { kind: 'sit', spots: ['cafe_out_1', 'cafe_out_2', 'cafe_out_3', [56, 13, 'sit'], [57.6, 14.4, 'sit'], [70.6, 29.4, 'sit'], [72.6, 30.6, 'sit'], 'square_bench_1', 'square_bench_3', 'green_bench_1', 'green_bench_2'], n: 9, dress: 'day', hours: [8.5, 19.5], seasons: ['spring', 'summer', 'autumn'] },
    { kind: 'busk', spots: [[82, 27, 'down'], [43.4, 18.2, 'down']], n: 2, dress: 'day', hours: [11, 20], days: ['fri', 'sat', 'sun'], seasons: ['spring', 'summer', 'autumn'] },
    { kind: 'market', market: 'saturday', spots: [[69, 22.2, 'up'], [70, 22.2, 'up'], [83.6, 24.6, 'up'], [84.6, 25.2, 'left'], [83.6, 28, 'up'], [75.6, 32, 'up'], [76.6, 32, 'up'], [87.6, 23.4, 'up'], [79, 24.6, 'right'], [72, 26, 'right'], [80, 29.6, 'up'], [67.6, 23, 'right']], n: 12, dress: 'day', hours: [7.6, 12.8] },
    // the nights and the rooms that fill up, as before
    { kind: 'room', near: 'saint', pose: 'dance', n: 22, dress: 'night', hours: [22, 27.5], margin: 1, avoid: [[7, 2, 8, 4]] }, { kind: 'room', near: 'saint', pose: 'stand', n: 8, dress: 'night', hours: [21.5, 27], margin: 3, avoid: [[7, 2, 8, 4]] },
    { kind: 'spots', place: 'saint_booth', n: 1, act: 'work', pose: 'stand', face: 'down', dress: 'night', hours: [22, 27.5] }, { kind: 'spots', place: 'dune_club_bar', n: 8, act: 'drink', dress: 'night', hours: [17.5, 25] },
    { kind: 'room', near: 'dune_club_bar', n: 6, act: 'drink', dress: 'night', hours: [18, 24.5] },
    { kind: 'room', near: 'villa_sole_party', pose: 'dance', n: 18, dress: 'night', hours: [21, 27], party: 'villa_sole_party', margin: 1 }, { kind: 'room', near: 'villa_sole_party', n: 10, act: 'drink', dress: 'night', hours: [20.5, 27], party: 'villa_sole_party', margin: 3 },
    { kind: 'room', near: 'suite_4b', pose: 'dance', n: 10, dress: 'night', hours: [21, 27], party: 'suite_4b', margin: 1 },
    { kind: 'room', near: 'grand_dune_lawn', n: 24, act: 'drink', dress: 'night', hours: [20, 26], party: 'grand_dune_lawn', margin: 2 },
    { kind: 'room', near: 'le_bleu', pose: 'dance', n: 12, dress: 'night', hours: [18.5, 23.5], party: 'le_bleu', margin: 1 }, { kind: 'room', near: 'le_bleu', n: 10, act: 'drink', dress: 'night', hours: [17.5, 23.5], party: 'le_bleu', margin: 2 },
    // the seasons: skaters on the pond, carollers at the bandstand, apple picking in the orchard
    { kind: 'stroll', path: [[99, 70], [104, 70.4], [107.4, 75], [106.4, 82], [101.6, 85], [98.6, 80], [98.4, 74], [99, 70]], n: 8, dress: 'day', hours: [9.5, 17], seasons: ['winter'], wide: 14, speed: 1.6 },
    { kind: 'stand', spots: [[38, 53, 'up'], [39, 53, 'up'], [41, 53, 'up'], [42, 53, 'up'], [43, 53, 'up']], n: 5, dress: 'day', hours: [16.5, 20.5], seasons: ['winter'] },
    { kind: 'room', scene: 'east_end', area: [86, 51, 9, 9], n: 8, act: 'shop', dress: 'day', hours: [10, 16.5], seasons: ['autumn'] },
    // window-shopping along Front Street and on the square, close to the glass
    { kind: 'stand', spots: [[26, 16, 'up'], [30, 16, 'up'], [41, 16, 'up'], [50, 16, 'up'], [61, 16, 'up'], [66, 16, 'up'], [72, 18, 'up'], [87, 19, 'up']], n: 7, dress: 'day', hours: [10, 20] },
  ],
  gardens: [[22, 45, 42, 12], [80, 61, 17, 9], [63, 56, 9, 13], [0, 72, 35, 14], [66, 73, 25, 13], [110, 72, 28, 14], [141, 72, 35, 14], [111, 52, 64, 9], [68, 51, 27, 11], [105, 21, 15, 10], [164, 24, 12, 9], [138, 13, 8, 5], [176, 26, 16, 14], [194, 31, 13, 8]], // NATURE: the cabin's garden and meadow
  fireflies: [[22, 45, 42, 12], [48, 57, 16, 12], [66, 73, 25, 13], [110, 72, 28, 14], [128, 25, 12, 9], [140, 29, 12, 9], [154, 26, 13, 10], [164, 24, 12, 9], [138, 13, 8, 5], [92, 66, 18, 20], [176, 24, 32, 16]], // NATURE: the cabin's meadow and the pond's edge
  cars: ['#efe6d2', '#1f3a62', '#2f5a3a', '#c8283a', '#8fb8d0', '#1d1a1c', '#f4f0e6', '#d8b878'],
  // venues that put on a show at night
  venues: { saint: { fx: 'club', near: 'saint', pose: 'dance', hours: [21.5, 27.5] } },
};
