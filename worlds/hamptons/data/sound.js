// What the East End sounds like, where and when. Read by engine/audio/sound.js.
//
// Conditions (`when`): scene (scene id), place (a room's name indoors, a zone's name outdoors: what the HUD
// shows), outdoor, home (the player's own house), hours [from, to) (may wrap past midnight), season, weather,
// weekday, party (tonight's party place, events.js), fire (a lit fireplace in this room), dark, title (behind the
// title screen), fireworks (the sky is lit), not: {...}. A value can be a list. Every key must match.
//
// music: the first rule that matches plays (style: null for silence). Styles: piano, nocturne, jazz, ballad,
//        house, disco, balearic, waltz, organ. level 1 leads (a venue); outdoors it sits under the sea and the birds.
//        tone: 'wall' (through a wall), 'thin', 'record' (a record player), 'radio', or a cutoff in Hz.
// heard: music carrying outdoors from a door or a spot, louder and clearer as you come closer (radius in tiles).
// beds:  every rule that matches adds its beds (the loudest wins). A bed is a level, or { level, base, near,
//        bright, crowd, density }: near scales with how close the water is, base is the floor; bright 0..1 (or
//        [far, near]) opens the tone; crowd: the number of people here for a full room. scale: multipliers.
// bells: the church bells, rung on these hours to anyone in earshot.

const SEA = ['The ocean', 'Main Beach', 'Le Bleu', 'The dunes'];
const SHORE = ['Villa Sole', 'The Halloway house', 'The Dune Club', 'The Hart beach house', 'Grand Dune', "Dev's glass house", 'Seawatch'];
const INLAND = ['Further Lane', 'The Arden house', 'The Hart estate', "Delphine's saltbox", "Julian's Montauk house", 'Linden Hill', 'The Ashby estate', 'The polo field', 'The meadow', 'The hay field', 'The Dunn farm'];
// the village's areas (the map names each part: what you hear is the village's), and the woods'
const VILLAGE = ['Sag Harbor', 'Front Street', 'The harbour', 'The square', 'Main Street', 'The west bank', 'The Long Wharf', 'The Long Point', 'The Green'];
const WOODS = ['The Springs', 'Northwest Woods', 'The spring', 'The hidden glade', 'The cabin at Cedar Pond']; // NATURE: the cabin's woods
const CABIN = ['The cabin at Cedar Pond']; // NATURE: no music, no traffic: birds, leaves, water, the fire
const GARDENS = [...SHORE, ...INLAND, 'Georgica Pond', ...WOODS];
const BY_THE_SEA = ['seawatch', 'hart_house', 'hart_upstairs', 'grand_dune', 'grand_dune_up', 'gd_pool_house', 'gd_boathouse', 'dune_club', 'dune_penthouse', 'villa_sole', 'glass_house', 'dev_cabana', 'halloway_house', 'motel'];
const BUSY = ['Ondine', 'The library bar', 'The lobby', 'The Linden Hill Club', "Dot's Diner", 'Café Lila', 'Harbor Books', 'Sag Harbor Pharmacy', 'Saint', 'The VIP room', 'The party room', 'The bar', 'Suite 4B', 'The great hall', 'The drawing room', 'The Sag Harbor Cinema', 'The Village Theatre'];

export default {
  music: [
    { when: { title: true }, style: 'piano', level: 0.8 },
    { when: { outdoor: true, place: CABIN }, style: null }, // NATURE: the cabin: only the woods and the water
    { when: { scene: 'cabin', hours: [7, 23] }, style: null },
    // Saint: deep house from nine until the small hours; through the walls from the VIP room and the bathroom
    { when: { scene: 'saint', place: 'Saint', hours: [21, 4.5] }, style: 'house', level: 1 },
    { when: { scene: 'saint', hours: [21, 4.5] }, style: 'house', level: 0.55, tone: 'wall' },
    { when: { scene: 'saint' }, style: null },
    // the parties (events.js): Villa Sole on Saturday, Suite 4B on Thursday and Friday, Dot's on Tuesday; and the set occasions
    // (drama.js calendar): the White Party on the lawn, the Linden Hill dance and the Hunt Ball, Halloween at Villa Sole,
    // Christmas Eve at Grand Dune, the regatta on the docks, the Fourth on the beach, Memorial Day and Labor Day at Le Bleu
    { when: { scene: 'villa_sole', party: 'villa_sole_party', hours: [19.5, 4] }, style: 'disco', level: 1 },
    { when: { scene: 'linden_club', party: 'linden_club', hours: [19.5, 24] }, style: 'waltz', level: 0.95 },
    { when: { scene: 'grand_dune', party: 'grand_dune_hall', hours: [18, 24] }, style: 'waltz', level: 0.9 },
    { when: { outdoor: true, party: 'beach', place: ['Main Beach', 'The dunes', 'The ocean', 'Le Bleu'], hours: [20, 2] }, style: 'disco', level: 0.45 },
    { when: { place: 'Suite 4B', party: 'suite_4b', hours: [20, 4] }, style: 'disco', level: 0.85, tone: 'record' },
    { when: { scene: 'grand_dune', party: 'grand_dune_lawn', hours: [19, 2] }, style: 'waltz', level: 1 },
    { when: { scene: 'dots_diner', party: 'dots_diner', hours: [20, 3] }, style: 'disco', level: 0.7, tone: 'radio' },
    // a trio in the evening: dinner at Ondine (slower), the library bar, the Linden Hill Club
    { when: { place: 'Ondine', hours: [18, 24] }, style: 'ballad', level: 0.85 },
    { when: { place: 'The library bar', hours: [17, 2] }, style: 'jazz', level: 0.9 },
    { when: { scene: 'dune_club', party: 'suite_4b', hours: [21, 3] }, style: 'disco', level: 0.3, tone: 'wall' },
    { when: { scene: 'dune_club', place: ['The lobby', 'Ondine'], hours: [17, 2] }, style: 'jazz', level: 0.4, tone: 'thin' },
    { when: { scene: 'linden_club', hours: [18, 23.5] }, style: 'jazz', level: 0.85 },
    // a radio on the counter
    { when: { scene: 'dots_diner' }, style: 'jazz', level: 0.5, tone: 'radio' },
    { when: { scene: ['pharmacy', 'hardware'], hours: [8, 20] }, style: 'jazz', level: 0.35, tone: 'radio' },
    // Christ Church: the organ by day, the stone quiet at night
    { when: { scene: 'church', hours: [8, 21] }, style: 'organ', level: 0.9 },
    { when: { scene: ['church', 'cinema'] }, style: null },
    // home at night: a few bars, then a long silence
    { when: { home: true, hours: [21, 7] }, style: 'nocturne', level: 0.7 },
    { when: { outdoor: false, hours: [7, 21] }, style: 'piano', level: 0.6 },
    { when: { outdoor: false, hours: [21, 23.5] }, style: 'nocturne', level: 0.45 },
    // outdoors by day the piano sits under the sea and the birds
    { when: { outdoor: true, hours: [6.5, 20.5], weather: ['clear', 'fog', 'snow', 'heat', 'wind'] }, style: 'piano', level: 0.4 },
    { when: { outdoor: true, hours: [7, 19.5], weather: 'rain' }, style: 'piano', level: 0.28 },
  ],
  heard: [
    { from: { door: 'saint' }, when: { hours: [21, 4.5] }, style: 'house', radius: 20, level: 0.5, wall: true },
    { from: { door: 'villa_sole' }, when: { party: 'villa_sole_party', hours: [19.5, 4] }, style: 'disco', radius: 24, level: 0.55, wall: true },
    { from: { door: 'dune_club' }, when: { party: 'suite_4b', hours: [21, 3] }, style: 'disco', radius: 12, level: 0.25, wall: true },
    { from: { door: 'linden_club' }, when: { hours: [18, 23.5] }, style: 'jazz', radius: 9, level: 0.3, wall: true },
    { from: { door: 'linden_club' }, when: { party: 'linden_club', hours: [19.5, 24] }, style: 'waltz', radius: 14, level: 0.45, wall: true },
    { from: { at: [50, 95] }, when: { party: 'le_bleu', hours: [17, 2] }, style: 'balearic', radius: 34, level: 0.9 },
    { from: { at: [64, 6] }, when: { party: 'marina', hours: [16, 24] }, style: 'balearic', radius: 28, level: 0.8 },
    { from: { at: [112, 75] }, when: { party: 'grand_dune_lawn', hours: [19, 2] }, style: 'waltz', radius: 30, level: 0.9 },
  ],
  beds: [
    { when: { title: true }, beds: { surf: { base: 0.4, bright: 0.3 }, wind: 0.4, songbirds: 0.3, leaves: 0.3 } },
    // ---- outdoors ----
    { when: { outdoor: true }, beds: { wind: 0.45 } },
    { when: { outdoor: true, season: ['autumn', 'winter'] }, beds: { wind: 0.75 } },
    { when: { outdoor: true, place: SEA }, beds: { surf: { level: 0.8, base: 0.6, near: 1, bright: [0.5, 1] }, wind: 0.6 } },
    { when: { outdoor: true, place: ['The dunes', 'Dune Road'] }, beds: { grass: 0.85 } },
    { when: { outdoor: true, place: ['Main Beach', 'Le Bleu'] }, beds: { grass: 0.35 } },
    { when: { outdoor: true, place: 'Dune Road' }, beds: { surf: { base: 0.45, bright: 0.38 }, traffic: 0.35 } },
    { when: { outdoor: true, place: SHORE }, beds: { surf: { base: 0.3, near: 0.8, bright: [0.22, 0.6] }, leaves: 0.35 } },
    { when: { outdoor: true, place: 'Georgica Pond' }, beds: { surf: { base: 0.28, bright: 0.22 }, pond: { base: 0.2, near: 0.9 }, leaves: 0.4 } },
    { when: { outdoor: true, place: INLAND }, beds: { surf: { base: 0.12, bright: 0.12 }, leaves: 0.45 } },
    { when: { outdoor: true, place: 'Main Street' }, beds: { traffic: 0.7 } },
    { when: { outdoor: true, place: 'The Dunn farm' }, beds: { grass: 0.35 } },
    { when: { outdoor: true, place: VILLAGE }, beds: { harbour: { base: 0.15, near: 1 }, traffic: 0.3 } },
    { when: { outdoor: true, place: VILLAGE, hours: [8, 21] }, beds: { town: 0.6, traffic: 0.45 } },
    { when: { outdoor: true, place: VILLAGE, hours: [21, 1] }, beds: { town: 0.22 } },
    { when: { outdoor: true, place: WOODS }, beds: { leaves: 0.65, harbour: { near: 0.6 } } },
    // the woods: leaves high in the canopy, the stream running; birdsong thick in the morning; the cove's own surf
    { when: { outdoor: true, place: WOODS }, beds: { leaves: 0.9, wind: 0.25, pond: { base: 0.25, near: 0.8 } } },
    { when: { outdoor: true, place: WOODS, hours: [5, 19.5], season: ['spring', 'summer', 'autumn'] }, beds: { songbirds: { level: 0.95, density: 1.6 } } },
    { when: { outdoor: true, place: WOODS, hours: [5, 9], season: ['spring', 'summer'] }, beds: { songbirds: { level: 1, density: 2.2 } } },
    { when: { outdoor: true, place: WOODS, hours: [8, 16], season: 'winter' }, beds: { songbirds: { level: 0.3, density: 0.4 } } },
    { when: { outdoor: true, place: ['The spring', 'The hidden glade'] }, beds: { pond: { base: 0.5, near: 1 } } },
    // NATURE: the cabin at Cedar Pond: water lapping at the dock, the wind in the pines, a fire crackling on summer evenings
    { when: { outdoor: true, place: CABIN }, beds: { pond: { base: 0.45, near: 1 }, leaves: 0.8, wind: 0.3 }, scale: { traffic: 0, town: 0, harbour: 0 } },
    { when: { outdoor: true, place: CABIN, hours: [19, 1], not: { weather: ['rain', 'storm', 'snow'] } }, beds: { fire: 0.35 } },
    { when: { outdoor: true, place: CABIN, season: ['spring', 'summer', 'autumn'], hours: [6, 20] }, beds: { ducks: 0.3 } },
    { when: { scene: 'cabin' }, beds: { pond: { base: 0.12 }, leaves: 0.25 } },
    { when: { outdoor: true, place: 'The hidden cove' }, beds: { surf: { level: 0.9, base: 0.7, near: 1, bright: [0.5, 1] }, wind: 0.5, gulls: 0.3 } },
    // gulls by day near the water; songbirds in the gardens and woods (a dawn chorus); cicadas on summer afternoons
    { when: { outdoor: true, place: [...SEA, ...VILLAGE, 'Dune Road'], hours: [5.5, 20.5] }, beds: { gulls: { base: 0.35, near: 0.85 } } },
    { when: { outdoor: true, place: SHORE, hours: [6, 19.5] }, beds: { gulls: 0.2 } },
    { when: { outdoor: true, place: GARDENS, hours: [5, 19.5], season: ['spring', 'summer', 'autumn'] }, beds: { songbirds: 0.5 } },
    { when: { outdoor: true, place: GARDENS, hours: [5, 9], season: ['spring', 'summer'] }, beds: { songbirds: { level: 0.85, density: 1.5 } } },
    { when: { outdoor: true, place: WOODS, hours: [5, 19.5], season: ['spring', 'summer', 'autumn'] }, beds: { songbirds: { level: 0.8, density: 1.3 } } },
    { when: { outdoor: true, place: [...GARDENS, ...VILLAGE], hours: [7, 16], season: 'winter' }, beds: { songbirds: { level: 0.2, density: 0.3 } } },
    { when: { outdoor: true, place: VILLAGE, hours: [6, 19], season: ['spring', 'summer'] }, beds: { songbirds: { level: 0.25, density: 0.4 } } },
    { when: { outdoor: true, place: GARDENS, hours: [11.5, 19], season: 'summer' }, beds: { cicadas: 0.6 } },
    // crickets on warm nights, frogs at the pond and in the woods
    { when: { outdoor: true, hours: [20, 5], season: 'summer', not: { place: 'The ocean' } }, beds: { crickets: 0.65 } },
    { when: { outdoor: true, hours: [19.5, 4], season: ['spring', 'autumn'], not: { place: 'The ocean' } }, beds: { crickets: 0.35 } },
    { when: { outdoor: true, place: ['Georgica Pond', ...WOODS], hours: [19.5, 4], season: ['spring', 'summer'] }, beds: { frogs: 0.6 } },
    // weather: rain hushes the birds; snow hushes everything; fog brings the horn off the water
    { when: { outdoor: true, weather: 'rain' }, beds: { rain: 1 }, scale: { songbirds: 0.15, cicadas: 0, gulls: 0.3, crickets: 0, frogs: 0.6, town: 0.5, grass: 1.2 } },
    { when: { outdoor: true, weather: 'snow' }, scale: { songbirds: 0.4, gulls: 0.5, wind: 0.6, grass: 0.4, leaves: 0.3, traffic: 0.5, crickets: 0, cicadas: 0, frogs: 0, town: 0.6 } },
    // a thunderstorm: rain hammering, the wind tearing at everything (the thunder itself follows each flash: weather.js);
    // a windy day: gusts and the grass hissing; a heat wave: the birds go quiet and the cicadas take over
    { when: { outdoor: true, weather: 'storm' }, beds: { storm: 1, gusts: 0.85, grass: 0.9 }, scale: { songbirds: 0, cicadas: 0, gulls: 0.1, crickets: 0, frogs: 0.3, town: 0.4, traffic: 0.6, geese: 0, ducks: 0, horses: 0.5, fox: 0 } },
    { when: { outdoor: true, weather: 'wind' }, beds: { gusts: 0.9, leaves: 0.7 }, scale: { songbirds: 0.6, cicadas: 0.5 } },
    { when: { outdoor: true, weather: 'heat' }, scale: { songbirds: 0.45, gulls: 0.7 } },
    { when: { outdoor: true, weather: 'heat', season: 'summer', hours: [10, 19], not: { place: [...SEA, ...VILLAGE] } }, beds: { cicadas: 0.85 } },
    // wild animals, where and when they're about (render/wildlife.js shows them): geese on the fields in autumn, a fox
    // barking in the dark, the Dunns' horses, seals off the beach in winter, mallards on the pond (deer are silent)
    { when: { outdoor: true, season: 'autumn', place: ['The Dunn farm', 'The Ashby estate', 'Linden Hill', 'Further Lane'], hours: [6.5, 18.5], not: { weather: 'storm' } }, beds: { geese: 0.75 } },
    { when: { outdoor: true, place: ['The dunes', 'Dune Road', ...WOODS, 'The Dunn farm'], hours: [21, 4.5], not: { weather: ['rain', 'storm'] } }, beds: { fox: 0.6 } },
    { when: { outdoor: true, place: 'The Dunn farm', hours: [7, 20] }, beds: { horses: 0.75 } },
    { when: { outdoor: true, season: 'winter', place: ['The ocean', 'Main Beach', ...VILLAGE, 'The dunes'], hours: [7.5, 16.5] }, beds: { seals: { base: 0.3, near: 0.8 } } },
    { when: { outdoor: true, place: 'Georgica Pond', season: ['spring', 'summer', 'autumn'], hours: [6, 20.5] }, beds: { ducks: 0.6 } },
    { when: { outdoor: true, fireworks: true }, beds: { fireworks: 1 } },
    { when: { outdoor: false, fireworks: true }, beds: { fireworks: { level: 0.5, bright: 0.12 } } },
    { when: { outdoor: true, weather: 'fog', place: [...SEA, ...SHORE, ...VILLAGE, 'Dune Road', 'Georgica Pond'] }, beds: { foghorn: 0.7 }, scale: { songbirds: 0.6, gulls: 0.6 } },
    // ---- indoors ----
    { when: { outdoor: false }, beds: { roomtone: 0.5 } },
    { when: { outdoor: false, weather: 'rain' }, beds: { rainwindow: 0.6 } },
    { when: { outdoor: false, weather: 'storm' }, beds: { rainwindow: 0.95 } },
    { when: { outdoor: false, fire: true }, beds: { fire: 0.75 } },
    { when: { outdoor: false, scene: BY_THE_SEA }, beds: { surf: { base: 0.3, bright: 0.1 } } },
    { when: { home: true, hours: [21, 8] }, beds: { clock: 0.35 } },
    { when: { outdoor: false, place: BUSY }, beds: { crowd: { crowd: 10 }, clinks: { level: 0.8, crowd: 8 } } },
    { when: { scene: 'saint', place: 'Saint', hours: [21, 4.5] }, beds: { crowd: { level: 1.1, crowd: 14 } } },
    // a party out of doors: voices carrying over the music (outdoors everyone on the map is "here", so a fixed level)
    { when: { outdoor: true, party: 'beach', place: ['Main Beach', 'The dunes'], hours: [20, 2] }, beds: { crowd: 0.45 } },
    { when: { outdoor: true, party: 'marina', place: VILLAGE, hours: [16, 24] }, beds: { crowd: 0.35 } },
    { when: { outdoor: true, party: 'grand_dune_lawn', place: 'Grand Dune', hours: [19, 2] }, beds: { crowd: 0.45, clinks: 0.4 } },
    { when: { outdoor: true, party: 'le_bleu', place: ['Le Bleu', 'Main Beach'], hours: [17, 2] }, beds: { crowd: 0.35, clinks: 0.3 } },
    { when: { scene: 'church' }, beds: { roomtone: 0.35 }, scale: { crowd: 0.3, clinks: 0 } },
  ],
  bells: [
    { when: { outdoor: true, place: VILLAGE }, hours: [9, 12, 18], level: 0.55, bright: 0.6 },
    { when: { outdoor: true, place: [...WOODS, 'Linden Hill', 'The Ashby estate', 'The Dunn farm', 'Further Lane'] }, hours: [9, 12, 18], level: 0.3, bright: 0.2 },
    { when: { outdoor: false, scene: 'church' }, hours: [9, 12, 18], level: 0.45, bright: 0.35 },
  ],
};
