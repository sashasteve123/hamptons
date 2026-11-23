// Wild animals on the East End: to watch, never to keep. Each lives its own life in its own place and hours and
// reacts to you (and to everyone else, and to cars): grazing, pecking, resting, wandering, freezing to stare,
// running off when someone comes close or runs at them, and coming back later. Read by engine/render/wildlife.js.
//
// kind:    deer, rabbit, fox, raccoon, sandpiper, plover, crab, fiddler, swan, mallard, goose, seal, sealhead,
//          squirrel, songbird, horse, monarch, osprey (how each moves and looks is in the engine)
// areas:   where it lives, [x, y, w, h] in tiles (outdoor scene `scene`); n: how many in each area; herd: keep together
// ground:  the ground it will walk on (by ground type); water birds keep to `ground: ['pond']`
// when:    the hours it is about: 'dawn', 'day', 'evening', 'dusk', 'night', or [from, to] hours (may wrap)
// seasons: the seasons it is here (default all); weather: the weather it will be out in (default: not rain, storm, snow)
// shore:   stretches of the ocean beach [x0, x1] (tiles): it lives on the waterline, running with the waves
// points:  [x, y] tiles: a station (raccoons: a bin by a back door or a porch)
// rocks:   [x, y, w, h]: it hauls out on the rocks there (seals)
// trees:   true: it lives round the broad-leaved trees (squirrels), `chance` of a tree having one
// paddock: [x, y, w, h]: a fenced field (horses), drawn with its post-and-rail fence
// crossing: a road it crosses at night: { road: y, x: [x0, x1], from: y, to: y } (a deer in the headlights)
const LAWNS = [[0, 47, 17, 10], [22, 45, 42, 12], [110, 72, 28, 14], [141, 72, 35, 14], [112, 47, 15, 8], [158, 47, 17, 10]];
const ALL = ['clear', 'fog', 'heat', 'wind'];
export default {
  scene: 'east_end',
  species: [
    // white-tailed deer: out of the Springs woods and along the farm's field edge and orchard at dawn and dusk
    { kind: 'deer', areas: [[96, 12, 80, 32]], n: 4, herd: true, when: ['dawn', 'dusk'], ground: ['woods', 'forest', 'trail', 'grass', 'meadow', 'lawn'], weather: [...ALL, 'snow', 'rain'] },
    { kind: 'deer', areas: [[64, 58, 33, 12]], n: 3, herd: true, when: ['dawn', 'dusk'], ground: ['field', 'grass', 'meadow', 'bed'], weather: [...ALL, 'snow'] },
    // one crosses the Montauk Highway in the woods now and then after dark, and stops dead in the headlights
    { kind: 'deer', crossing: { road: 42.4, x: [130, 170], from: 38.6, to: 46.6 }, when: ['night'], weather: [...ALL, 'snow', 'rain'] },
    // cottontails on the lawns at dawn and in the evening
    { kind: 'rabbit', areas: LAWNS, n: 2, when: ['dawn', 'evening'], seasons: ['spring', 'summer', 'autumn'], ground: ['lawn', 'grass', 'meadow'] },
    // a red fox: along the dunes, the farm, the Springs, from dusk into the night
    { kind: 'fox', areas: [[2, 92, 154, 4], [64, 58, 33, 12], [96, 12, 80, 32]], n: 1, when: ['dusk', 'night'], ground: ['dune', 'sand', 'grass', 'meadow', 'field', 'woods', 'forest', 'trail', 'lawn'], weather: [...ALL, 'snow'] },
    // raccoons at the bins and on the porches at night: the Springs, the rentals, the cottages on the green, the farmhouse, the motel, behind the diner
    { kind: 'raccoon', points: [[5.4, 23.4], [5.4, 33.4], [25, 47.4], [36, 47.4], [75.6, 47.4], [146.4, 37.4], [160.6, 35.4], [161.6, 12.4], [40, 35.4]], when: ['night'], weather: [...ALL, 'rain'], ground: ['lawn', 'grass', 'gravel', 'path', 'sand', 'terrace', 'woods', 'meadow'] },
    // sanderlings running with the waves on the ocean beach; piping plovers on the dry sand above
    { kind: 'sandpiper', shore: [[10, 24], [62, 74], [100, 114], [140, 152]], n: 6, when: ['dawn', 'day', 'dusk'], seasons: ['spring', 'summer', 'autumn'], weather: [...ALL, 'rain'] },
    { kind: 'plover', areas: [[8, 97.6, 30, 1.6], [110, 97.4, 40, 1.6]], n: 3, when: ['dawn', 'day'], seasons: ['spring', 'summer'], ground: ['sand'] },
    // crabs on the wet sand at the water's edge (they bolt down their holes); fiddlers in the mud at the pond's reedy edge
    { kind: 'crab', shore: [[14, 22], [64, 72], [106, 114], [144, 152]], n: 3, when: ['day', 'dusk', 'night'], seasons: ['spring', 'summer', 'autumn'] },
    { kind: 'fiddler', areas: [[95.4, 63.4, 13, 3]], n: 5, when: ['day'], seasons: ['summer', 'autumn'], ground: ['marsh'] },
    // mute swans and mallards on Georgica Pond (in winter it freezes and they go)
    { kind: 'swan', areas: [[98, 68, 10, 18]], n: 2, cygnets: 3, when: [[0, 24]], seasons: ['spring', 'summer', 'autumn'], ground: ['pond'], weather: [...ALL, 'rain', 'storm'] },
    { kind: 'mallard', areas: [[98, 68, 10, 18], [17, 13, 49, 14]], n: 5, when: [[0, 24]], seasons: ['spring', 'summer', 'autumn'], ground: ['pond'], weather: [...ALL, 'rain', 'storm'] },
    // Canada geese grazing the farm's fields and the polo field in autumn; skeins going over, honking
    { kind: 'goose', areas: [[69, 51, 15, 10], [49, 58, 14, 10]], n: 8, herd: true, skein: true, when: ['dawn', 'day', 'dusk'], seasons: ['autumn'], ground: ['field', 'meadow', 'grass'], weather: [...ALL, 'rain'] },
    // harbor seals in winter: hauled out on the rocks along the bay beach, heads bobbing offshore
    { kind: 'seal', rocks: [0, 11, 70, 3.4], n: 4, when: ['day'], seasons: ['winter'], weather: [...ALL, 'snow'] },
    { kind: 'sealhead', areas: [[2, 108, 150, 9], [2, 1, 70, 6]], n: 3, when: [[0, 24]], seasons: ['winter'], ground: ['ocean', 'bay'], weather: [...ALL, 'snow', 'rain', 'storm'] },
    // grey squirrels round the broad-leaved trees, by day
    { kind: 'squirrel', trees: true, chance: .16, ground: ['lawn', 'grass', 'meadow', 'path', 'gravel', 'woods', 'forest', 'trail'], when: ['day'], weather: [...ALL, 'snow'] },
    // songbirds hopping on the lawns: robins in spring and summer, cardinals and juncos in winter, sparrows always
    { kind: 'songbird', areas: LAWNS, n: 3, when: ['dawn', 'day'], ground: ['lawn', 'grass', 'meadow'], weather: [...ALL, 'snow'] },
    // the Dunns' horses, grazing behind the fence (farm animals, not pets): rugged up in winter
    { kind: 'horse', paddock: [93.4, 39, 9.4, 6.4], n: 3, when: [[6.5, 20.5]], weather: [...ALL, 'rain', 'snow'] },
    // monarchs in late summer, drifting south over the dunes and the gardens
    { kind: 'monarch', areas: [[0, 92, 158, 5], [22, 45, 42, 12], [80, 61, 17, 9], [138, 13, 8, 5]], n: 5, when: ['day'], seasons: ['summer', 'autumn'], late: true },
    // an osprey circling over the bay, now and then folding up and dropping for a fish
    { kind: 'osprey', areas: [[6, 1, 70, 9], [100, 1, 72, 8]], n: 1, when: ['day', 'evening'], seasons: ['spring', 'summer', 'autumn'] },
  ],
};
