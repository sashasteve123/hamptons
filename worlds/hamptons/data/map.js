// The East End, outdoors: a real place to wander. A harbour village grown round its basin on the bay, with a lighthouse
// on the Long Point; the Springs in the Northwest Woods, a proper forest with a stream running down from a spring to
// Georgica Pond; the Dunn farm, a hay field and a wildflower meadow; the old estates along a winding Further Lane; the
// great houses on the dunes, each set back at its own distance up its own drive; a long ocean beach and, past Seawatch,
// steps down to a hidden cove. Lanes curve, gardens sit behind hedges with gaps in them, and there are things to find.
//
// Ground ops: ['rect', type, x, y, w, h] · ['ellipse', type, cx, cy, rx, ry] · ['path', type, [[x,y]...], width] ·
// ['wavy', type, edgeY, toY, amplitude, seed] · ['curve', type, [[x, y]...], width, opts] (a smooth lane, road, trail,
// stream, boardwalk: see engine/world/scene.js) · ['blob', type, [[x, y]...], opts] (a smooth closed shape: a cove, a
// lawn, a pond, a square). `runs` are hedges and fences along curves with gaps; `markets` come out on their day;
// `viewpoints` open the camera out; props, scatter and the rest are in map-decor.js. Positions are in tiles (16 world
// units). Buildings face the viewer (south): their doors are on their lower edge, onto a lane, a drive or a garden path.
// Other files' outdoor coordinates (places.js, beach.js, ambient.js, wildlife.js, drama.js, menus.js, shop.js, jobs.js,
// feel.js, hobbies.js) are drawn for this map; `node tools/check-outdoor.mjs` checks doors and spots can be reached.
import { smoothPts } from '../../../engine/world/shapes.js';
import { DECOR_A } from './map-decor.js';
import { cabinGround, cabinBuilding } from './map-cabin.js'; // NATURE: the cabin at Cedar Pond, past the hidden glade

const W = 208, H = 120; // NATURE: 176 → 208, the woods east of the glade (the cabin at Cedar Pond)
const g = [];
const blob = (t, pts, o) => g.push(['blob', t, pts, o]);
const curve = (t, pts, w, o) => g.push(['curve', t, pts, w, o]);
const roads = []; // every lane, road and trail that might meet the stream: a bridge (or stones) where they cross
const way = (t, pts, w, o = {}) => { curve(t, pts, w, o); roads.push({ t, pts, w, o }); };

// =============================== water and shore ===============================
// the bay along the north: a long sandy shore, the harbour mouth, the Long Point with its light, the Springs shore
blob('sand', [[-4, -4], [212, -4], [212, 7], [196, 7.4], [186, 8.6], [180, 9.4], [168, 10.2], [158, 12.6], [148, 11.6], [140, 13.6], [130, 15.2], [118, 16.2], [106, 15.4], [96, 14.2], [90, 11.6], [87, 7], [84, 3.6], [80, 2.6], [76, 4], [73, 9], [68, 11], [58, 10.5], [48, 10.2], [36, 10.2], [28, 10.8], [24, 12], [21, 15], [17, 15.5], [14, 13.5], [8, 14], [0, 14.8], [-4, 15]]);
blob('bay', [[-4, -4], [212, -4], [212, 4], [196, 4.4], [186, 5.4], [180, 6], [168, 7], [158, 9.5], [148, 8.5], [140, 10.5], [130, 12], [118, 13], [106, 12.2], [96, 11], [89, 8.5], [85.5, 5], [82, 1.6], [79.5, 1.1], [77, 2.8], [74.6, 6.5], [70, 8.2], [60, 7.8], [50, 7.4], [40, 7.3], [32, 7.6], [26, 8.6], [22.5, 10.5], [21.6, 14], [16.8, 14], [15.6, 11.6], [12, 11.4], [6, 11.9], [0, 12.4], [-4, 12.6]]);
// the harbour basin, behind the spit, opening to the bay by the channel under the drawbridge
blob('bay', [[16.4, 12], [21.4, 12], [23.2, 17.6], [30, 19.6], [40, 20], [50, 19.8], [60, 20], [65.4, 21.6], [66.6, 24.6], [63.6, 27.2], [52, 27.6], [40, 27.4], [30, 27.2], [22.6, 26.2], [17.2, 22.6], [15.6, 17]]);
// the beach curving along the south, the dunes behind it, the ocean, and the hidden cove under the bluff at the east end
blob('sand', [[-4, 95], [30, 94.6], [60, 95.2], [92, 95.6], [120, 95], [150, 94.4], [160, 94.8], [161, 99], [158, 108], [-4, 108]]);
blob('ocean', [[-4, 106], [20, 105.4], [44, 104.6], [70, 105.4], [96, 106.4], [120, 105.6], [146, 104.8], [156, 104.4], [159.6, 101.4], [162.4, 99.4], [166, 98.6], [170.6, 98.8], [174.6, 100.4], [180, 101], [212, 101.4], [212, 124], [-4, 124]]);
blob('sand', [[159.6, 99.6], [162.4, 98.2], [166, 97.6], [170.6, 97.8], [175, 99], [178, 100.2], [178, 102], [171, 100.6], [165, 101.2], [160.6, 102.4]]);
// Georgica Pond: long, a little cove on its west shore, reeds at the north end where the stream comes in
blob('marsh', [[96.6, 63.4], [104, 62.6], [108.6, 65], [108.4, 70.6], [98, 71], [95.4, 67.4]]);
blob('pond', [[98.4, 68], [104, 67.2], [108.4, 70], [109.6, 75], [109, 81], [107.4, 85.4], [103.2, 87.2], [99.4, 86.6], [97.6, 83], [95.6, 82], [95, 79.4], [97, 77.2], [97.6, 72]]);
blob('reedbed', [[97, 67.4], [103.6, 66.4], [107.6, 68.4], [104.4, 71], [99, 71.4], [96.6, 70]]);

// =============================== the village: Sag Harbor ===============================
// the spit between the bay and the basin: grass behind the shops, the sand of the bay beach beyond
blob('grass', [[23, 11.8], [36, 10.8], [50, 10.8], [66, 11.2], [72, 11.8], [70, 16.4], [60, 16.4], [40, 16.4], [24, 16.4]]);
// the square, east of the basin: cobbles round the old elm, the fountain, café tables, the market on Saturdays
blob('cobble', [[66.6, 17.6], [78, 17.4], [89, 19], [91, 25], [89, 31.6], [78, 32.6], [68.4, 31.6], [66.4, 27.6], [67.6, 22]]);
blob('lawn', [[73.6, 22.4], [79.6, 22.2], [81, 25.6], [79.2, 28.2], [74.2, 28], [72.8, 25]], { late: true, vec: true, amp: 1.5 }); // the round of grass under the elm
// Front Street: the quay along the spit, shopfronts on one side, the basin and the boats on the other
way('cobble', [[23.4, 16.6], [28, 17.2], [34, 17.9], [46, 17.6], [58, 17.4], [66, 18.6], [70, 21]], 3, { grassEdge: false });
curve('terrace', [[23, 19.4], [34, 19.6], [46, 19.5], [58, 19.4], [64.2, 20.4]], 1, { quay: true });
// the drawbridge over the channel to the west bank
// (DRIVE fixes: straight across the channel, Front Street's own width and line, water under it, square ends on the two quays)
curve('bridge', [[14.4, 16.6], [23.6, 16.6]], 3, { rails: true, cap: 'butt' });
// the Long Wharf out into the bay from the head of the wharf; the platform at its end
blob('cobble', [[51.4, 10], [58.6, 10], [59, 16.4], [51, 16.4]]);
curve('boardwalk', [[55, 10.4], [55, 2.6]], 3, { rails: true });
blob('boardwalk', [[51.6, 0.4], [59.4, 0.4], [59.6, 3.6], [51.4, 3.6]]);
// the marina off the Long Wharf: two finger piers into the bay, the boats in their slips between (the sailboats go out from here)
curve('dock', [[56.6, 3.2], [64.4, 3.2]], 1.2); curve('dock', [[56.6, 6.1], [63.4, 6.1]], 1.2);
// the marina: finger piers off the quay into the basin
for (const x of [36, 40.5, 45, 49.5]) curve('dock', [[x, 19.6], [x, 25.2]], 1.2);
// an alley to the bay beach between the bookshop and the florist, steps down at the end
curve('path', [[37, 16.2], [37, 12.6]], 1.6);
curve('steps', [[37, 12.6], [37, 10.2]], 1.6);
// Main Street, the through road, along the basin's south side (the Montauk Highway east of the square)
export const MAIN = [[-2, 38.6], [10, 37.6], [22, 36.6], [36, 36.6], [50, 36.8], [62, 36.4], [70, 34.6], [78, 33.8], [88, 34], [98, 35.6], [110, 39], [124, 42], [140, 43.4], [158, 43], [178, 42], [194, 41.6], [212, 41.2]]; // NATURE: on east past the glade, to the cabin's lane
// SENSE: brick sidewalks along the village stretch only (to just past Saint); east of it the highway runs on through the woods
// with grass verges, no pavement. The sidewalk follows the road's own smoothed curve, cut where the village ends.
{ const s = smoothPts(MAIN, false, 3), pts = []; for (let i = 0; i < s.length; i += 2) if (s[i] / 16 <= 103.5) pts.push([s[i] / 16, s[i + 1] / 16]); curve('path', pts, 4, { kerb: false }); }
way('road', MAIN, 2, { line: 'centre' });
// West Water Street on the west bank: from the drawbridge down to Main Street; a lane west to the Moreau rental
way('path', [[14.6, 16.6], [12.8, 18.4], [12, 20.6], [12.4, 28], [13.4, 35.6]], 2);
way('path', [[12.4, 23.6], [6, 24.2], [0, 24]], 1.6);
curve('path', [[5.4, 33.2], [5.6, 36]], 1.4);
// the green: an old green with the church on it, cottages along its north side, paths across under the elms
blob('lawn', [[22, 44.8], [64, 44.8], [64, 48], [22, 48]]); // the cottages' front gardens, behind their pickets
blob('lawn', [[23.4, 48.8], [40, 48.6], [58, 48.8], [63, 50], [62.6, 55.6], [52, 57.2], [36, 57], [26, 56], [22.6, 52]]);
way('path', [[22, 48.4], [40, 48.4], [63.6, 48.6]], 1.6); // Green Lane, before the cottages' gates
for (const x of [26.5, 37.5]) curve('flag', [[x, 45.2], [x, 48]], 1); // their garden paths
curve('flag', [[47.5, 45.2], [47.5, 48]], 2); curve('gravel', [[58.5, 45.2], [58.5, 48]], 2.4); // the church's walk, the studio's apron
curve('path', [[26, 49.4], [38, 52], [44, 52.6], [56, 56.6]], 1.2); // across the green
curve('path', [[60, 49.4], [50, 51.4], [44, 52.6], [34, 56.6]], 1.2);
// a worn footpath off the bottom of the green, down the outside of the polo field's rails to Further Lane (the short way to the club)
way('trail', [[44, 57], [47.6, 58.4], [47.8, 64], [47.9, 69.6]], 1.1);
// Ocean Road: from Main Street south past the farm and the pond to Dune Road and the beach
export const OCEAN = [[65, 36.6], [65.4, 44], [67.2, 52], [71.6, 60], [78, 66.8], [84, 71.4], [88.4, 78], [90.6, 84.4], [92, 88.4]];
way('road', OCEAN, 2, { line: 'centre' });
// Linden Lane: from Main Street south between the courts and the green to Further Lane
way('road', [[20, 37], [19, 44], [19.6, 52], [21.4, 58], [22.4, 69.6]], 2);

// =============================== Further Lane, the estates, Dune Road ===============================
export const FURTHER = [[-2, 70.6], [10, 71], [22, 70.2], [36, 69.8], [50, 70.6], [64, 70.4], [78, 70.6], [86, 71.8], [92, 70.6], [97, 66], [101, 62.4], [108, 60.8], [116, 61.4], [126, 62.4], [140, 62], [154, 62.8], [166, 62.4], [178, 62], [196, 62.4], [212, 62]];
way('road', FURTHER, 2, { kerb: false });
// Dune Road wanders along behind the dunes, in and out
export const DUNE = [[-2, 89.4], [10, 88.8], [22, 90.2], [34, 90.6], [46, 89.2], [58, 90.4], [70, 91.2], [82, 90.2], [92, 89.8], [100, 90.8], [108, 90.6], [118, 89], [128, 89.6], [138, 91], [148, 90.8], [156, 89.4], [166, 88.8], [178, 89.6], [194, 89], [212, 89.4]];
way('road', DUNE, 2, { line: 'centre' });
export const roadY = (pts, x) => { for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const [ax, ay] = pts[i - 1], [bx, by] = pts[i]; return ay + (by - ay) * (x - ax) / (bx - ax); } return pts[pts.length - 1][1]; };
blob('dune', [...Array.from({ length: 21 }, (_, i) => [-4 + i * 8.1, roadY(DUNE, -4 + i * 8.1) + 1.2]).filter(([x]) => x < 157.6), [157.6, 90], [158.6, 94], [150, 96.4], [120, 97.6], [92, 97.4], [60, 97.2], [30, 96.8], [-4, 97]]);
const lot = (t, x0, y0, x1, o) => blob(t, [[x0, y0], [x1, y0], [x1, roadY(DUNE, x1) - 1.3], [(x0 + x1) / 2, roadY(DUNE, (x0 + x1) / 2) - 1.3], [x0, roadY(DUNE, x0) - 1.3]], o);
// the lanes between: at the west end, and Georgica Lane past the pool house
way('road', [[2.6, 71], [1.6, 80], [2.4, 89.2]], 2, { kerb: false });
way('road', [[141.4, 62.6], [141, 74], [141.6, 90.6]], 2, { kerb: false });
// the Linden Hill Club: a gravel sweep before the door, the grass courts and the croquet lawn behind
blob('gravel', [[3, 66.2], [21, 66.2], [22.4, 68], [19, 69.8], [6, 69.8], [2.4, 68]]);
blob('lawn', [[0, 46.6], [17.4, 46.6], [17.6, 57.6], [0, 57.6]]);
// the Ashby estate: an avenue to the door behind its privet, the carriage house right on the lane, the polo field
blob('gravel', [[29.4, 66], [35, 66], [35.6, 67.6], [28.8, 67.6]]); curve('gravel', [[32.2, 67.4], [32.2, 69.6]], 1.8);
blob('meadow', [[48.6, 57.8], [63.4, 58.2], [63.8, 68.8], [48.6, 68.8]]);
// the Dunn farm: the yard, the fields, the orchard and the paddock; the farm stand on Ocean Road
blob('gravel', [[68.6, 46.8], [94, 46.8], [94.4, 49.4], [68.4, 49.4]]);
blob('field', [[69, 51.4], [84, 51], [85, 60.6], [79.6, 62.4], [73.6, 59.6]]);
blob('grass', [[86, 50.6], [95, 50.6], [95.4, 61], [86, 61]]);
blob('meadow', [[93, 38.4], [103, 38.4], [103.4, 45.8], [93, 45.8]]); // the paddock (its rails: the horses' own, world.wildlife)
blob('gravel', [[61.6, 49.6], [65, 49.6], [65, 53], [61.6, 53]]);
// between the green, the farm and the pond: a hay field with its bales, and a wildflower meadow with a mown path through it to
// the pond, walled in old stone (a stile where the path goes over)
blob('field', [[64.2, 59], [69.4, 58.6], [72.6, 65], [70, 68.8], [64.2, 68.6]]);
blob('meadow', [[80.4, 61.4], [86, 61.6], [96, 61.4], [96.6, 64.8], [92.4, 69.6], [86, 70.2], [80.6, 69.4]]);
// (DRIVE: beside Ocean Road, then straight across it to the stile; it used to run down the road itself, mown lawn and pines on the tarmac)
export const MEADOW_PATH = [[63.4, 52.4], [66.2, 54.8], [68.4, 59.2], [71.4, 62.8], [74.3, 66.3], [77.8, 63.1], [80.4, 66.6], [85, 65.4], [90, 66.6], [94.6, 68.6]];
way('trail', MEADOW_PATH.slice(0, 7), 1.2);
curve('lawn', MEADOW_PATH.slice(6), 1.6, { vec: true, amp: 1.2 }); // mown through the long grass
// the inland houses on Further Lane: a tall white colonial far up its drive, a long low shingle house close to the lane,
// a saltbox in its cottage garden, a modern house at the end of its own lane
blob('lawn', [[112.6, 46.6], [127, 46.6], [127, 60.6], [112.6, 60.6]]);
curve('gravel', [[120, 56.4], [117.6, 58.4], [119.2, 60.2], [119.6, 61.8]], 2);
blob('gravel', [[117, 55.8], [123, 55.8], [123.4, 57.4], [116.6, 57.4]]);
blob('lawn', [[128, 47.4], [144, 47.4], [144, 61], [128, 61]]);
curve('flag', [[135, 59.4], [135, 61.8]], 1.2);
blob('meadow', [[145.6, 47], [156, 47], [156.4, 61.6], [145.6, 61.6]]);
curve('flag', [[151, 56.4], [149.8, 59], [150.4, 62.4]], 1.1);
blob('lawn', [[158, 46], [176, 46], [176, 61.6], [158, 61.6]]);
curve('gravel', [[171.4, 62.4], [172, 59.4], [169.4, 56.4], [166.4, 54.6]], 2);
// the great houses on the dunes: each in its own lawn down to Dune Road, set back at its own distance, drives curving up
lot('lawn', 0, 73.6, 20.2);
blob('terrace', [[14.6, 73.4], [19.8, 73.4], [19.8, 82.6], [14.6, 82.6]]);
blob('pool', [[15.6, 74], [18.6, 74], [18.6, 81.8], [15.6, 81.8]], { vec: false });
curve('gravel', [[5, 88.2], [3.6, 85.8], [5.4, 83.6], [8, 82.6]], 2.2); // Villa Sole's drive, curving up to the door
lot('lawn', 20.6, 74, 34.4);
blob('terrace', [[22, 85], [33, 85], [33, 86.6], [22, 86.6]]);
blob('pool', [[29, 85.2], [33, 85.2], [33, 86.4], [29, 86.4]], { vec: false });
curve('gravel', [[27, 85.4], [27, 89]], 2);
lot('lawn', 34.8, 72, 65.2);
blob('terrace', [[35.6, 82.4], [64.4, 82.4], [64.4, 85.2], [35.6, 85.2]]);
blob('pool', [[53, 83], [63, 83], [63, 84.8], [53, 84.8]], { vec: false });
curve('gravel', [[50, 82.6], [50, 86], [48.4, 88.2]], 3);
lot('meadow', 65.6, 73, 91.4);
blob('terrace', [[70, 83.4], [80.4, 83.4], [80.4, 84.8], [70, 84.8]]);
curve('gravel', [[79.6, 89.2], [80.6, 87], [78, 85.4], [75.4, 84]], 2); // the Hart house's drive up through the long grass
curve('gravel', [[85.5, 85.4], [85.7, 89]], 2); // the atelier's apron down to Dune Road
lot('lawn', 110.6, 72.4, 140.2);
blob('terrace', [[116, 83.6], [135, 83.6], [135, 85], [116, 85]]);
blob('terrace', [[134.6, 73.4], [140, 73.4], [140, 80.6], [134.6, 80.6]]);
blob('pool', [[136.6, 74], [139.4, 74], [139.4, 80.2], [136.6, 80.2]], { vec: false });
curve('gravel', [[121.4, 88.4], [119.6, 86.6], [122.6, 85], [127, 84]], 3); // Grand Dune's drive, a sweep through the lawn
curve('flag', [[111, 83.4], [111.6, 88.6]], 1.2);
lot('lawn', 142.6, 72, 160.4);
blob('terrace', [[143, 85.6], [160, 85.6], [160, 86.8], [143, 86.8]]);
blob('pool', [[143.2, 86.6], [148.8, 86.6], [148.8, 87.8], [143.2, 87.8]], { vec: false });
curve('gravel', [[150, 86.4], [150, 89.6]], 2);
lot('meadow', 160.8, 72, 176);
curve('gravel', [[161.8, 88.2], [163.6, 86], [167.8, 85], [170, 83.6]], 2); // Seawatch at the end of its own lane, up from Dune Road
blob('pool', [[172.4, 84], [175.6, 84], [175.6, 86.2], [172.4, 86.2]], { vec: false });

// =============================== the Northwest Woods and the Springs ===============================
blob('forest', [[94, 14.6], [108, 15], [120, 15.6], [132, 14.4], [144, 12.6], [156, 13.2], [164, 12], [178, 10.6], [188, 9.4], [212, 8.6], [212, 60], [180, 60.4], [177, 45.6], [160, 45.6], [146, 46.2], [130, 46.2], [114, 46.4], [108, 47.6], [105, 41], [106.4, 36], [101, 28], [94, 22]]);
// the stream: from the spring in the north of the woods down to the pond, under the roads
const STREAM = [[150.4, 19.6], [147, 22.6], [143.2, 26.4], [141, 31], [136.4, 35.6], [130.4, 37.6], [124.6, 39.4], [120.8, 42], [116.4, 46.4], [111.6, 51], [107.8, 55.4], [104.8, 60], [102.6, 65]];
curve('stream', STREAM, 1.5);
blob('pond', [[148.4, 16.4], [152.6, 16.2], [153.4, 19.2], [150.6, 20.8], [147.8, 19.6]]); // the spring: a deep clear pool
// the Springs Road through the woods, from the highway up to the motel on the bay
export const SPRINGS = [[128, 42.8], [127.6, 38.6], [127.1, 34.4], [124.4, 31.6], [122.4, 31], // (DRIVE fixes: straight across the stream, the bend after the bridge)
   [121.4, 24], [125.6, 19], [138, 17.4], [150, 14.8], [162, 13.8], [170, 12.4]];
way('gravel', SPRINGS, 2);
// the clearings: the model house, Anton's barn, the house and the cottage in the Springs, the trailer, the motel
blob('lawn', [[105.6, 21.8], [119.4, 21.8], [120, 30.6], [105.6, 31]]);
blob('terrace', [[107, 21.4], [118, 21.4], [118, 23.6], [107, 23.6]]);
blob('pool', [[109, 21.8], [116, 21.8], [116, 22.8], [109, 22.8]], { vec: false });
blob('meadow', [[128, 25.6], [139.6, 25.6], [140, 33.8], [128.4, 34]]);
blob('grass', [[141.4, 30], [151, 30.2], [151.4, 38], [141.6, 37.6]]);
blob('grass', [[154.6, 27], [167, 27.4], [166.6, 35.8], [155, 35.4]]);
blob('grass', [[130.4, 18.4], [141, 18.6], [141, 24.6], [130.4, 24.6]]);
blob('gravel', [[160, 7.8], [176, 7.8], [176, 14], [160, 14]]);
blob('terrace', [[170, 8.4], [176, 8.4], [176, 11.6], [170, 11.6]]);
blob('pool', [[171, 8.8], [175, 8.8], [175, 10.4], [171, 10.4]], { vec: false });
// paths from the road to the doors in the woods
curve('gravel', [[113, 30.6], [119, 31.6], [122.2, 30]], 1.6);
curve('gravel', [[134, 33.6], [128.4, 35.2]], 1.6);
way('trail', [[146, 37.6], [140, 40.4], [131, 42]], 1.4);
way('trail', [[160, 35.6], [158, 40], [152, 42.6]], 1.4);
curve('gravel', [[136, 23.4], [131, 24.4], [124, 22]], 1.4);
// the forest trails: from the village (behind Saint) into the woods and up to the clearing, on to the spring, round by
// the hidden glade (a faint trail) down to the highway, and on south beside the stream to Further Lane and the pond
export const TRAIL_TOWN = [[104.6, 31.6], [108.4, 29.6], [104.6, 25], [106, 19.4], [113, 17.2], [118.6, 18.6]];
way('trail', TRAIL_TOWN, 1.4);
export const TRAIL_SPRING = [[125.4, 18.6], [124, 13.6], [132, 12.6], [140, 15.6], [143.4, 17.8], [147.6, 18.4]];
way('trail', TRAIL_SPRING, 1.4);
export const TRAIL_GLADE = [[153.4, 18.6], [158, 20.4], [164, 19.4], [171, 22.4], [172.6, 28], [170.6, 33.4], [166, 39], [162, 42.4]];
way('trail', TRAIL_GLADE, 1.1, { amp: 1.4 });
export const TRAIL_STREAM = [[118.4, 42.4], [116.4, 44.4], [113, 46.6], [109.6, 48.8], [107.2, 52.4], [105.4, 56.4], [102.6, 60.2]]; // (DRIVE: on the stream's west bank all the way, road to road: no footbridge beside the road bridges)
way('trail', TRAIL_STREAM, 1.4);
way('trail', [[136.6, 24.6], [137, 28.6], [140.4, 31.6], [143.6, 33.4]], 1.2, { cross: 'ford' });
// the clearing in the woods (a fallen log, the light coming down), and the hidden glade (wildflowers, a swing)
blob('meadow', [[138.4, 13.8], [144.6, 13.4], [145.4, 17.4], [139.4, 17.8]]);
blob('meadow', [[166.6, 25.4], [173.6, 25.8], [174.4, 31.4], [167.4, 31.8]]);
// the pond trail: down the west shore from Further Lane, past the gazebo and the rope swing, to Dune Road; the
// boardwalk through the reeds at the north end
export const TRAIL_POND = [[91.6, 70.8], [94.4, 74], [94, 78], [93.2, 83.4], [94.6, 87.6]];
way('trail', TRAIL_POND, 1.3);
curve('boardwalk', [[95.2, 68.8], [100, 69.2], [104.4, 68.4], [109, 69.6], [110.6, 70.4]], 1.6, { rails: true });

// =============================== the point and the lighthouse ===============================
blob('grass', [[73.4, 9.2], [76, 4.6], [79.6, 2.6], [83.6, 4.6], [86.2, 8.4], [90, 12], [93.4, 17.6], [70, 17]]);
way('flag', [[80.4, 18.6], [80.6, 12.4], [81.6, 7.6], [80.6, 4.6]], 1.4);
way('trail', [[80.6, 4.6], [77, 6.6], [74.4, 9.6], [72.4, 11.2]], 1.2); // round the point, down to the bay beach
// the lane from the square past Saint to the woods
way('cobble', [[90.4, 24.4], [97, 25.2], [104.6, 31.6]], 2);
curve('cobble', [[98, 33.2], [98, 34.4]], 2);

// =============================== the dunes and the beach ===============================
// sandy paths over the dunes, roped either side (and boardwalks from the clubs and the big houses)
export const DUNEPATHS = [14, 30, 72, 117, 154].map((x, i) => [[x, roadY(DUNE, x) + 1.1], [x + (i % 2 ? 1.6 : -1.4), 93.4], [x + (i % 2 ? .4 : -.4), 96.6]]);
for (const pts of DUNEPATHS) curve('sand', pts, 1.4, { vec: true, amp: 1.1 });
curve('boardwalk', [[49.6, roadY(DUNE, 49.6) + 1], [49.6, 96.8]], 2.4);
curve('boardwalk', [[93, roadY(DUNE, 93) + 1], [92.6, 96.4]], 2);
curve('boardwalk', [[132, roadY(DUNE, 132) + 1], [132.6, 96.4]], 2);
blob('boardwalk', [[41.4, 96.6], [58.6, 96.6], [58.8, 100], [41.2, 100]]); // Le Bleu's deck on the sand
blob('sand', [[124.4, 91.4], [128.6, 91.2], [129.6, 93.6], [125, 94.2]]); // a hollow in the dunes, out of the wind
// the bluff over the cove, and the steps down
blob('grass', [[157.6, 89], [212, 88.8], [212, 100.6], [190, 100.4], [178, 99.6], [175, 98.4], [171, 97.4], [167, 97.2], [163, 97.6], [160.4, 98.4], [158.6, 94]]);
way('trail', [[166.4, roadY(DUNE, 166.4) + 1], [166.6, 91]], 1.2);
curve('steps', [[166.6, 91], [165.4, 94.2], [166.4, 97.6]], 1.4);

// ==== NATURE ==== the cabin at Cedar Pond: its clearing, the pond, the lane, the dock (map-cabin.js)
cabinGround({ blob, curve, way });
// ==== /NATURE ====

// ---- where the stream meets a road or a trail: a bridge across (stepping stones on the loop trail) ----
const P = pts => { const s = smoothPts(pts, false, 2), out = []; for (let i = 0; i < s.length; i += 2) out.push([s[i] / 16, s[i + 1] / 16]); return out; };
const SP = P(STREAM);
// DRIVE: a road's bridge is a deck as wide as the road and a little for its rails, square at both ends where it meets the
// road, long enough that the stream never reaches the road at either end however slant the crossing (the stream's half-width
// and banks, and the road's half-width along the slant); the stream shows at its sides. A path that meets the stream close by
// a road bridge doesn't get one of its own (walkers use the road's).
const crossings = [];
for (const r of roads) { const RR = P(r.pts);
  for (let i = 0; i < RR.length - 1; i++) for (let j = 0; j < SP.length - 1; j++) { const [ax, ay] = RR[i], [bx, by] = RR[i + 1], [cx, cy] = SP[j], [dx, dy] = SP[j + 1];
    const den = (bx - ax) * (dy - cy) - (by - ay) * (dx - cx); if (!den) continue; const t = ((cx - ax) * (dy - cy) - (cy - ay) * (dx - cx)) / den, u = ((cx - ax) * (by - ay) - (cy - ay) * (bx - ax)) / den;
    if (t < 0 || t > 1 || u < 0 || u > 1) continue; const x = ax + (bx - ax) * t, y = ay + (by - ay) * t, L = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / L, uy = (by - ay) / L;
    const SL = Math.hypot(dx - cx, dy - cy), sin = Math.abs(ux * (dy - cy) - uy * (dx - cx)) / SL, cos = Math.abs(ux * (dx - cx) + uy * (dy - cy)) / SL;
    crossings.push({ r, x, y, ux, uy, sin, cos, roadish: r.t === 'road' || r.t === 'gravel', RR, at: i + t }); } }
// the stretch of the road's own line either side of a crossing (so a bridge on a bend bends with the road)
const stretch = (RR, at, half) => { const cum = [0]; for (let k = 1; k < RR.length; k++) cum.push(cum[k - 1] + Math.hypot(RR[k][0] - RR[k - 1][0], RR[k][1] - RR[k - 1][1]));
  const i0 = Math.floor(at), s0 = cum[i0] + (at - i0) * (cum[Math.min(i0 + 1, RR.length - 1)] - cum[i0]), pt = sv => { let k = 1; while (k < RR.length - 1 && cum[k] < sv) k++; const f = Math.max(0, Math.min(1, (sv - cum[k - 1]) / ((cum[k] - cum[k - 1]) || 1))); return [RR[k - 1][0] + (RR[k][0] - RR[k - 1][0]) * f, RR[k - 1][1] + (RR[k][1] - RR[k - 1][1]) * f]; };
  const out = [pt(s0 - half)]; for (let k = 0; k < RR.length; k++) if (cum[k] > s0 - half + .4 && cum[k] < s0 + half - .4 && k % 3 === 0) out.push(RR[k]); out.push(pt(s0 + half)); return out; };
for (const c of crossings.sort((a, b) => b.roadish - a.roadish)) { const { r, x, y, ux, uy, sin, cos, roadish, RR, at } = c, kind = r.o.cross || 'bridge';
  if (!roadish && crossings.some(o => o.roadish && Math.hypot(o.x - x, o.y - y) < 6)) continue;
  const half = roadish ? Math.min(3.4, Math.max(2, (1.4 + (r.w / 2 + .3) * cos) / Math.max(.35, sin) + .4)) : kind === 'ford' ? Math.min(2.1, (.8 + (r.w / 2) * cos) / Math.max(.35, sin)) : 2.1; // (stepping stones: just across the water, not a channel of their own)
  // DRIVE (fixes): a bridge is straight, end to end, its ends square across it (a road on a bend: the deck as wide as it takes
  // to carry the road's curve across, rather than rails bowed round the bend)
  let pts = roadish ? stretch(RR, at, half) : [[x - ux * half, y - uy * half], [x + ux * half, y + uy * half]], extra = 0;
  if (roadish) { const [a0, a1] = pts[0], [b0, b1] = pts[pts.length - 1], L = Math.hypot(b0 - a0, b1 - a1) || 1; for (const [px, py] of pts) extra = Math.max(extra, Math.abs((px - a0) * (b1 - a1) - (py - a1) * (b0 - a0)) / L); if (extra > .08) pts = [pts[0], pts[pts.length - 1]]; else extra = 0; }
  curve(kind, pts, kind === 'ford' ? 1.2 : r.w + (roadish ? .5 + extra * 2 : .3) /* (a road's bridge: the road's own width, its rails just outside it) */, kind === 'ford' ? { cap: 'butt' } : { rails: true, railC: roadish ? '#e8e2d6' : '#6a4a2e', cap: 'butt' }); }

// ---- the order the ground is laid in: the land first (water, sand, grass, lawns, the forest: soft, by tile), then the
// made things over it (roads, lanes, trails, terraces, the square: smooth vector edges), then what sits in those
// (pools in their terraces, the round of grass under the elm). A plain tile laid after a smooth shape hides it there.
{ const HARD = new Set(['road', 'path', 'gravel', 'terrace', 'trail', 'boardwalk', 'dock', 'bridge', 'steps', 'cobble', 'flag', 'stream', 'ford']);
  const optsOf = op => (op[0] === 'curve' ? op[4] : op[3]) || {}, late = op => op[1] === 'pool' || optsOf(op).late, vec = op => optsOf(op).vec ?? HARD.has(op[1]);
  const land = g.filter(op => !late(op) && !vec(op)), made = g.filter(op => !late(op) && vec(op)), last = g.filter(late); g.length = 0; g.push(...land, ...made, ...last); }

// =============================== buildings ===============================
const B = (id, name, style, x, y, w, d, opts = {}) => ({ id, name, style, x, y, w, d, home: opts.home || id, ...opts });
const buildings = [
  // ---- the spit: the shops look over Front Street to the basin and the boats ----
  B('bookshop', 'Harbor Books & Café Lila', 'clapboard', 24, 10, 11, 6, { roof: '#5d6a72', dormers: 2, chimneys: 1, wall: '#c9d4be', sign: 'Harbor Books · Café Lila', signBg: '#2f4a3a', awning: '#2f6a4a', goods: 'books', doors: [{ dx: 3, at: 'A' }, { dx: 8, at: 'B' }], seed: 3 }),
  B('florist', "Rosa's Flowers", 'cottage', 39, 11, 8, 5, { roof: '#8a6a5e', roofType: 'front', wall: '#f6efe6', goods: 'flowers', shop: true, awning: '#e88aa8', roses: true, doors: [{ dx: 4 }], hangSign: { text: "Rosa's Flowers", bg: '#7a3a4a', dx: 6.4 } }),
  B('salon', 'Mireille, Coiffure', 'clapboard', 47, 11, 7, 5, { storeys: 1, wall: '#f6e8ea', roof: '#6a5a62', awning: '#c87a90', goods: 'jewels', doors: [{ dx: 3 }], hangSign: { text: "Mireille's", bg: '#f6e8ea', c: '#5a2a3a', dx: 5 } }),
  B('pharmacy', 'Sag Harbor Pharmacy', 'clapboard', 59, 10, 10, 6, { roof: '#7b5e52', dormers: 1, chimneys: 1, wall: '#f4eee2', sign: 'Pharmacy · Soda Fountain', awning: '#c8283a', goods: 'sweets', doors: [{ dx: 4 }], seed: 2 }),
  // ---- the square ----
  B('cinema', 'The Sag Harbor Cinema', 'clapboard', 69, 12, 10, 6, { roof: '#7a4a48', wall: '#e8d8c0', neon: '#ff5f8a', neonText: 'CINEMA', goods: 'art', shopWindow: false, doors: [{ dx: 5, double: true }] }),
  B('general_store', 'General Store & Calloway Hardware', 'clapboard', 82, 13, 11, 6, { roof: '#6e6056', chimneys: 1, wall: '#f2ede2', sign: 'General Store · Calloway Hardware', signBg: '#3a2a20', awning: '#2f5a8a', goods: 'sweets', doors: [{ dx: 3 }, { dx: 8, at: 'A', to: 'hardware' }] }),
  B('boutique', 'Maison Blanche', 'clapboard', 93, 18, 9, 6, { roof: '#3e4652', dormers: 1, wall: '#fbf8f2', sign: 'Maison Blanche', signBg: '#1d1a1c', awning: '#1d1a1c', goods: 'dresses', doors: [{ dx: 4 }], bays: [7] }),
  B('saint', 'Saint', 'church', 92, 26, 12, 8, { wall: '#d8d4d0', roof: '#3a3a44', stained: true, neon: '#ff4fa0', neonText: 'Saint', doors: [{ dx: 6, double: true }] }),
  // ---- Main Street, on the basin side: their backs on the water, alleys between down to it ----
  B('law_office', 'Ellery & Pratt, Attorneys · The East End Star', 'brick', 20, 28, 12, 7, { portico: false, chimneys: 1, shutters: '#1e2e2a', doors: [{ dx: 3 }, { dx: 9, at: 'A', to: 'star_office' }], sign: 'The East End Star', signBg: '#1f3a52' }),
  B('dots_diner', "Dot's Diner", 'diner', 34, 30, 10, 5, { neonText: "Dot's", doors: [{ dx: 5, glass: true }] }),
  B('gallery', 'The Vanderhalte Gallery', 'clapboard', 46, 29, 9, 6, { roof: '#6a7068', roofType: 'hip', wall: '#d8d8d4', sign: 'Vanderhalte Gallery', signBg: '#2a2a2e', awning: false, goods: 'art', doors: [{ dx: 4 }] }),
  B('village_theatre', 'The Village Theatre', 'clapboard', 56, 28, 10, 7, { wall: '#f2e6d0', neon: '#ffd060', neonText: 'BAYSTREET', shopWindow: false, doors: [{ dx: 5, double: true }] }),
  // ---- the west bank ----
  B('moreau_rental', 'The Moreau rental', 'saltbox', 1, 17, 9, 6, { roof: '#5a5e66', chimneys: 1, wall: '#dfd6c4', doors: [{ dx: 4 }] }),
  B('lin_rental', 'The Lin rental', 'cape', 1, 27, 9, 6, { wall: '#ffffff', roof: '#7a7470', doors: [{ dx: 4 }], porch: 'stoop' }),
  // ---- on the green ----
  B('calloway_cottage', 'The Calloway cottage', 'cottage', 23, 39, 8, 6, { chimneys: 1, wall: '#f6f2ea', roof: '#6a6e74', shutters: '#3a5a7a', roses: false, doors: [{ dx: 3 }], porch: 'stoop' }),
  B('ballet_cottage', 'The ballet cottage', 'cottage', 33, 40, 8, 5, { roof: '#8e766a', roofType: 'front', chimneys: 1, wall: '#f4efe6', roseColor: '#f08aa8', doors: [{ dx: 4 }] }),
  B('church', 'Christ Church', 'church', 43, 39, 9, 6, { doors: [{ dx: 4, double: true }] }),
  B('barn_studio', 'The Barn Studio', 'barn', 54, 39, 9, 6, { wall: '#7a3a2e', doors: [{ dx: 4, wide: true }] }),
  // ---- the Springs, in the woods ----
  B('model_house', 'The model house', 'glass', 107, 24, 12, 6, { doors: [{ dx: 6 }] }),
  B('anton_barn', "Anton's barn studio", 'barn', 130, 27, 8, 6, { wall: '#8a8a86', doors: [{ dx: 4, wide: true }] }),
  B('springs_house', 'A house in the Springs', 'cottage', 143, 32, 7, 5, { wall: '#d8d0c0', roof: '#5a5658', roses: false, boxes: false, peel: true, doors: [{ dx: 3 }], porch: 'stoop' }),
  B('springs_cottage', 'A cottage in the Springs', 'cape', 156, 30, 9, 5, { wall: '#c8d0c8', roof: '#5a5658', boxes: false, peel: true, doors: [{ dx: 4 }] }),
  B('springs_trailer', 'A trailer in the Springs', 'motel', 132, 20, 8, 3, { wall: '#e8e2d0', trim: '#8a9a7a', roof: '#c8c0b0', doors: [{ dx: 4 }] }),
  B('motel', 'The Sea Breeze Motor Inn', 'motel', 157, 7, 12, 5, { neonText: 'VACANCY', doors: [{ dx: 4 }] }),
  // ---- Linden Hill, the Ashby estate, the farm ----
  B('linden_club', 'The Linden Hill Club', 'shingle_grand', 2, 58, 19, 8, { dormers: 4, chimneys: 2, gables: [[8, 4]], flags: true, doors: [{ dx: 9, double: true }, { dx: 15, at: 'B', double: true, glass: true, label: 'The terrace door' }] }),
  B('ashby_estate', 'The Ashby estate', 'brick', 25, 58, 15, 8, { ivy: true, doors: [{ dx: 7, double: true }] }),
  B('ashby_carriage', 'The Ashby carriage house', 'shingle', 40, 64, 7, 5, { storeys: 1, porch: false, wideDoor: false, roofType: 'front', doors: [{ dx: 3 }] }),
  B('dunn_farm', 'The Dunn farm', 'farmhouse', 70, 40, 11, 7, { doors: [{ dx: 5 }] }),
  B('dunn_barn', "The Dunns' barn", 'barn', 83, 40, 9, 7, { doors: [{ dx: 4, wide: true }] }),
  // ---- the inland houses on Further Lane, east of the pond ----
  B('arden_house', 'The Arden house', 'georgian', 114, 48, 12, 8, { storeys: 3, doors: [{ dx: 6, double: true }] }),
  B('hart_estate', 'The Hart estate', 'shingle', 129, 53, 15, 6, { storeys: 1, dormers: 3, chimneys: 2, porch: true, doors: [{ dx: 6, double: true }], wing: { side: 'right', w: 4, storeys: 1, back: 1, roofType: 'front' } }),
  B('delphine_saltbox', "Delphine's saltbox", 'saltbox', 147, 50, 8, 6, { wall: '#f2ede2', doors: [{ dx: 4 }], porch: 'stoop' }),
  B('montauk_house', "Julian's Montauk house", 'shingle', 160, 47, 12, 7, { dormers: 1, wall: '#9a968e', doors: [{ dx: 6 }], bays: [2, 9], wing: { side: 'left', w: 3, storeys: 1 } }),
  // ---- the great houses on the dunes, facing the sea ----
  B('villa_sole', 'Villa Sole', 'glass', 2, 73, 12, 9, { storeys: 3, trim: '#c8a040', doors: [{ dx: 6 }] }),
  B('halloway_house', 'The Halloway house', 'glass', 22, 79, 11, 6, { storeys: 1, doors: [{ dx: 5 }] }),
  B('dune_club', 'The Dune Club', 'hotel', 36, 72, 28, 10, { roof: '#5f8a80', gables: [[10, 8]], dormers: 0, chimneys: 2, flags: true, awnings: '#2f6f8f', doors: [{ dx: 14, double: true }, { dx: 26, at: 'A', to: 'dune_spa', label: 'The spa' }, { dx: 1, at: 'A', to: 'garage_studio', label: 'The Delacroix garage' }] }), // DUTIES: the spa off the pool terrace, the garage at the west end
  B('hart_house', 'The Hart beach house', 'georgian', 68, 74, 14, 9, { roof: '#5a6070', wall: '#efe6cc', peel: true, shutters: '#4a5a54', doors: [{ dx: 7, double: true }], wing: { side: 'left', w: 3, storeys: 1, back: 1 } }),
  B('atelier', "Celeste's atelier", 'barn', 83, 80, 5, 5, { wall: '#efe9dd', trim: '#1d1a1c', roof: '#4a4a52', doors: [{ dx: 2, wide: true }] }), // DRIVE: clear of Ocean Road (it stood across its west lane)
  B('gd_boathouse', 'The Grand Dune boathouse', 'boathouse', 109, 79, 5, 4, { doors: [{ dx: 3 }] }),
  B('grand_dune', 'Grand Dune', 'shingle_grand', 115, 73, 19, 10, { roof: '#77706c', gables: [[1, 4], [14, 4]], dormers: 3, chimneys: 2, roses: true, roseColor: '#f4a0b8', doors: [{ dx: 12, double: true }] }),
  B('gd_pool_house', 'The Grand Dune pool house', 'pool_house', 135, 81, 5, 3, { storeys: 1, doors: [{ dx: 2 }] }),
  B('glass_house', "Dev's glass house", 'glass', 145, 80, 11, 6, { storeys: 1, doors: [{ dx: 5 }] }),
  B('dev_cabana', 'The pool cabana', 'pool_house', 157, 81, 4, 4, { storeys: 1, colonnade: false, doors: [{ dx: 2 }] }),
  cabinBuilding(B), // NATURE: nobody's; anyone may stay (map-cabin.js)
  B('seawatch', 'Seawatch', 'shingle_grand', 162, 73, 13, 10, { dormers: 2, chimneys: 1, roses: true, roseColor: '#c86a7a', peel: true, doors: [{ dx: 8, double: true }] }),
];

// props, scatter, hedges, markets, viewpoints, spots, labels, zones: map-decor.js (two halves of one map)
const { props, scatter, runs, markets, viewpoints, spots, labels, zones } = DECOR_A({ W, H, DUNEPATHS, DUNE, roadY });
const map = { id: 'east_end', name: 'The East End', version: 2, /* 2: the redrawn East End (old saves are moved off their old spots: engine/sim/map.js) */ w: W, h: H, fill: 'grass', ground: g, buildings, props, runs, scatter, markets, viewpoints, spots, labels, zones, canopy: true, illustrated: true,
  // the illustrated map (engine/ui/map.js): its script for names, and the cartouche
  mapStyle: { script: "'Pinyon Script', 'Cormorant Garamond', Georgia, serif", fontUrl: 'https://fonts.googleapis.com/css2?family=Pinyon+Script&display=swap', title: 'The East End', sub: 'Sag Harbor · the Springs · the Ocean' } };
export default map;
