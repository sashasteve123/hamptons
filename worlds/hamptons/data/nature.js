// NATURE: living off the land on the East End (engine/sim/nature.js as G.nature, engine/ui/nature.js, engine/render/nature.js,
// engine/ui/play/nature.js; the cabin's pieces are engine/render/props-nature.js and furniture-nature.js, the cabin itself is
// data/map-cabin.js and data/homes-cabin.js). Gather, catch, grow, cook, put up, make, give and sell; a field book that
// keeps it all. Nothing to lose, nothing locked for long: skill makes things come out better, never possible. See SCHEMA.md,
// "Living off the land".

// ---------------------------------------------------------------------------------------------------------------------------
// FORAGING. Each kind grows on certain ground (`on`: outdoor ground types), maybe only at an edge (`edge`: next to one of these
// grounds) or near something (`near`: within `r` tiles of one of these grounds), in `seasons`, sometimes only after rain
// (`rain`: within this many days). `spots` places on the map (spread out, seeded, never on private ground: see `private`),
// each coming back `regrow` days after you pick it. `give`: { k: an ingredient for your basket } or { mat: a material for
// the craft bench }, `n` [min, max]. `look` is how the little cluster is drawn (render/nature.js). `twin`: a look-alike that
// grows in the same places (a mushroom you might mistake for it): with too little foraging skill you're not sure, and leave
// it (never anything worse). `kinds` (wildflowers, feathers) are what exactly you found, for the field book.
// ---------------------------------------------------------------------------------------------------------------------------
const forage = [
  // ---- the dunes ----
  { id: 'beach_plum', n: 'Beach plums', word: 'beach plums', on: ['dune'], seasons: ['summer', 'autumn'], spots: 9, regrow: 3, give: { k: 'beachplums', n: [3, 5] }, look: { t: 'shrub', c: ['#4a3a7a', '#6a4a8a', '#7a5a9a'], leaf: '#5a7a4a', bloom: true },
    lines: ['Dusky blue-purple plums no bigger than marbles, a white bloom on them like breath. Sour as sin raw; jam that tastes of August.', 'The shrubs are thick with them along the dunes. Nobody else seems to know.'] },
  { id: 'rose_hips', n: 'Rose hips', word: 'rose hips', on: ['dune'], seasons: ['autumn', 'winter'], spots: 7, regrow: 4, give: { k: 'rosehips', n: [4, 6] }, look: { t: 'shrub', c: ['#d83a2a', '#e8502a', '#c8301a'], leaf: '#6a7a4a', big: true },
    lines: ['Fat scarlet hips on the beach roses, the size of cherry tomatoes. Jelly, tea, and more vitamin C than an orange.'] },
  { id: 'bayberry', n: 'Bayberries', word: 'bayberries', on: ['dune', 'sand'], near: { on: ['dune'], r: 2 }, seasons: ['autumn', 'winter'], spots: 6, regrow: 5, give: { mat: 'bayberry', n: [4, 7] }, look: { t: 'shrub', c: ['#c8ccc0', '#b8bcb0', '#d8dcd0'], leaf: '#4a6a4a', small: true },
    lines: ['Little grey waxy berries crowded on the stems. Boil them and the wax floats up: the old candles of the East End, green-grey and smelling of Christmas.'] },
  { id: 'beach_grass', n: 'Loose beach grass', word: 'beach grass', on: ['sand'], near: { on: ['dune'], r: 2 }, seasons: ['autumn', 'winter'], spots: 5, regrow: 3, give: { mat: 'beach_grass', n: [3, 4] }, look: { t: 'grass', c: ['#d8c890', '#c8b478'] },
    lines: ['Blown loose along the wrack line: you leave the living grass to hold the dunes and take only what the wind gave up.'] },
  { id: 'wildflowers_dune', n: 'Beach peas and seaside goldenrod', word: 'wildflowers', on: ['dune'], seasons: ['summer', 'autumn'], spots: 5, regrow: 3, give: { mat: 'wildflowers', n: [2, 3] }, look: { t: 'flowers', c: ['#b06ac8', '#f2c830', '#e88aa8'] },
    kinds: [['beach_pea', 'Beach pea', '#b06ac8'], ['goldenrod', 'Seaside goldenrod', '#f2c830'], ['rugosa', 'A beach rose', '#e86a98']], lines: ['A handful for the press, from where there are plenty.'] },
  // ---- the beach and the wrack line ----
  { id: 'driftwood', n: 'Driftwood', word: 'driftwood', on: ['sand'], near: { on: ['ocean'], r: 3 }, seasons: null, spots: 9, regrow: 2, give: { mat: 'driftwood', n: [1, 2] }, look: { t: 'wood', c: ['#c8c0b0', '#a8a094'] }, storm: true,
    lines: ['Bleached silver, smooth as bone, salt in the grain. Somebody\'s pier, somebody\'s boat, years ago.', 'A branch the sea has been working on all winter.'] },
  { id: 'seaweed', n: 'Seaweed', word: 'seaweed', on: ['sand'], near: { on: ['ocean', 'bay'], r: 2 }, seasons: null, spots: 7, regrow: 1, give: { k: 'seaweed', n: [2, 3] }, look: { t: 'weed', c: ['#5a6a2a', '#7a8a3a', '#3a5a3a'] }, storm: true,
    lines: ['Sea lettuce and rockweed in a cold slick heap. Steam clams on it, dry it for broth, or dig it into the garden.'] },
  { id: 'sea_beans', n: 'Sea beans', word: 'sea beans', on: ['marsh', 'sand'], near: { on: ['bay', 'marsh', 'pond'], r: 2 }, seasons: ['summer'], spots: 5, regrow: 3, give: { k: 'seabeans', n: [2, 4] }, look: { t: 'beans', c: ['#6a9a3a', '#8aba4a'] },
    lines: ['Glasswort: little jointed green fingers in the salt marsh. Snap one: crisp, salty, like the sea as a vegetable.'] },
  { id: 'feather_shore', n: 'A feather', word: 'a feather', on: ['sand', 'dune'], seasons: null, spots: 6, regrow: 3, give: { mat: 'feather', n: [1, 1] }, look: { t: 'feather', c: ['#e8e8e4', '#8a8a8a'] },
    kinds: [['gull', 'A gull\'s feather', '#d8d8d4'], ['tern', 'A tern\'s feather', '#e8eaec'], ['oystercatcher', 'An oystercatcher\'s feather', '#2a2a2a']], lines: ['Light as nothing, grey at the tip, still beautifully made.'] },
  // ---- the woods, and their edges ----
  { id: 'blueberries', n: 'Wild blueberries', word: 'blueberries', on: ['forest', 'meadow', 'grass'], edge: ['forest'], seasons: ['summer'], spots: 9, regrow: 3, give: { k: 'blueberries', n: [3, 5] }, look: { t: 'low', c: ['#3a4a8a', '#4a5aa0', '#5a6ab0'], leaf: '#4a7a3a' },
    lines: ['Lowbush blueberries at the edge of the woods, half the size of shop ones and twice the taste. Every third one goes in your mouth.', 'Your fingers are purple to the knuckle and you don\'t care at all.'] },
  { id: 'blackberries', n: 'Blackberries', word: 'blackberries', on: ['forest', 'meadow', 'grass', 'field'], edge: ['forest', 'field', 'meadow'], seasons: ['summer', 'autumn'], spots: 8, regrow: 3, give: { k: 'blackberries', n: [3, 5] }, look: { t: 'bramble', c: ['#1a1222', '#3a1a2a', '#b8202a'], leaf: '#3a6a3a' },
    lines: ['A bramble at the field\'s edge, heavy with them. The ripe ones fall into your hand; the red ones aren\'t ready and say so.', 'You come away scratched to the elbow, with a bowlful, smiling.'] },
  { id: 'elderflower', n: 'Elderflower', word: 'elderflower', on: ['forest', 'meadow', 'grass'], edge: ['forest'], seasons: ['spring'], spots: 6, regrow: 4, give: { k: 'elderflower', n: [2, 3] }, look: { t: 'elder', c: ['#f6f0d8', '#fbf8ea'], leaf: '#4a7a3a' },
    lines: ['Flat lace heads of cream on the elder at the wood\'s edge, smelling of muscat and summer coming. Cordial, if you\'re patient.'] },
  { id: 'sassafras', n: 'Sassafras', word: 'sassafras', on: ['forest'], edge: ['forest', 'meadow', 'grass'], seasons: ['spring', 'summer', 'autumn'], spots: 5, regrow: 4, give: { k: 'sassafras', n: [1, 2] }, look: { t: 'herb', c: ['#5a8a3a'], mitten: true },
    lines: ['Three kinds of leaf on one tree: an oval, a mitten, a ghost with three fingers. Crush one: root beer and lemons.'] },
  { id: 'wild_mint', n: 'Wild mint', word: 'wild mint', on: ['forest', 'meadow', 'grass', 'marsh'], near: { on: ['stream', 'pond', 'ford'], r: 2 }, seasons: ['spring', 'summer', 'autumn'], spots: 6, regrow: 2, give: { k: 'mint', n: [2, 3] }, look: { t: 'herb', c: ['#4aa05a'] },
    lines: ['Mint by the water, where the ground stays soft. Tread on it and the whole bank smells of tea.'] },
  { id: 'black_walnuts', n: 'Black walnuts', word: 'black walnuts', on: ['forest', 'grass', 'meadow'], edge: ['forest'], seasons: ['autumn'], spots: 4, regrow: 4, give: { mat: 'walnuts', n: [2, 3] }, look: { t: 'nuts', c: ['#7a8a3a', '#3a2a1a'] },
    lines: ['Green husks gone black, staining your hands brown for a week: the oldest ink there is. Isla would know what to do with these.'] },
  { id: 'pinecones', n: 'Pinecones', word: 'pinecones', on: ['forest'], seasons: ['autumn', 'winter'], spots: 8, regrow: 3, give: { mat: 'pinecones', n: [3, 5] }, look: { t: 'cones', c: ['#7a5432', '#9a7048'] },
    lines: ['Pitch pine cones, open and dry, smelling of resin. A basketful for the fire, or a wreath for the door.'] },
  { id: 'birch_bark', n: 'Birch bark', word: 'birch bark', on: ['forest'], seasons: null, spots: 5, regrow: 5, give: { mat: 'birch_bark', n: [1, 2] }, look: { t: 'bark', c: ['#f2eee6', '#2a2a2a'] }, east: 128,
    lines: ['Curls of white bark from a birch that came down in a storm. Never from a living tree. It writes like paper, and lasts longer.'] },
  { id: 'feather_woods', n: 'A feather', word: 'a feather', on: ['forest', 'meadow'], seasons: null, spots: 5, regrow: 4, give: { mat: 'feather', n: [1, 1] }, look: { t: 'feather', c: ['#3a6ac8', '#1a1a2a'] },
    kinds: [['jay', 'A blue jay\'s feather', '#3a6ac8'], ['cardinal', 'A cardinal\'s feather', '#c8202a'], ['flicker', 'A flicker\'s feather', '#e8b030'], ['owl', 'An owl\'s feather', '#b89a6a']], lines: ['Barred blue and black and white: you turn it in the light and it changes colour.'] },
  { id: 'clay', n: 'Clay from the stream bank', word: 'clay', on: ['forest', 'meadow', 'grass'], near: { on: ['stream', 'ford'], r: 1 }, seasons: ['spring', 'summer', 'autumn'], spots: 4, regrow: 3, give: { mat: 'clay', n: [2, 3] }, look: { t: 'clay', c: ['#8a9aa0', '#a8b4b8'] },
    lines: ['Blue-grey clay where the stream has cut the bank, cold and smooth as butter. It holds a thumbprint perfectly.'] },
  { id: 'reeds', n: 'Reeds', word: 'reeds', on: ['reedbed', 'marsh', 'meadow', 'grass'], near: { on: ['pond', 'marsh', 'reedbed'], r: 1 }, seasons: ['summer', 'autumn'], spots: 6, regrow: 3, give: { mat: 'reeds', n: [4, 6] }, look: { t: 'reeds', c: ['#a8a060', '#8a8a4a'] },
    lines: ['Long reeds cut at the water\'s edge, green going gold. Soaked, they bend; dried, they hold.'] },
  { id: 'wildflowers', n: 'Wildflowers', word: 'wildflowers', on: ['meadow', 'field', 'grass'], seasons: ['spring', 'summer', 'autumn'], spots: 10, regrow: 2, give: { mat: 'wildflowers', n: [2, 3] }, look: { t: 'flowers', c: ['#f2f0e6', '#f2c830', '#7a6ac8', '#e86a3a'] },
    kinds: [['violet', 'Wild violets', '#7a5ac8', ['spring']], ['buttercup', 'Buttercups', '#f2d030', ['spring', 'summer']], ['lace', 'Queen Anne\'s lace', '#f6f4ea', ['summer']], ['susan', 'Black-eyed Susans', '#f2b020', ['summer']], ['chicory', 'Chicory', '#7a9ae8', ['summer']], ['milkweed', 'Butterfly weed', '#f07a2a', ['summer']], ['aster', 'New England asters', '#8a5ac8', ['autumn']], ['goldenrod', 'Goldenrod', '#f2c830', ['autumn']]],
    lines: ['A handful from the meadow, for the press. You take a few from where there are many, and leave the rest for the bees.'] },
  // ---- mushrooms, after rain ----
  { id: 'chanterelle', n: 'Chanterelles', word: 'chanterelles', on: ['forest'], seasons: ['summer', 'autumn'], rain: 2, spots: 6, regrow: 4, give: { k: 'chanterelles', n: [3, 5] }, look: { t: 'mushrooms', c: ['#f2a830', '#e8902a'], gills: true }, twin: 'jack_o_lantern', sure: 3,
    lines: ['Chanterelles: egg-yolk gold in the moss, false gills running down the stem like folds in a skirt, a smell of apricots. You are sure. You are very sure.'] },
  { id: 'jack_o_lantern', n: 'Jack-o\'-lanterns', word: 'orange mushrooms', on: ['forest'], seasons: ['summer', 'autumn'], rain: 2, spots: 4, regrow: 4, give: null, look: { t: 'mushrooms', c: ['#f08a20', '#e87018'], cluster: true }, twin: 'chanterelle', sure: 3, lookalike: true,
    lines: ['Jack-o\'-lanterns: a tight cluster on buried wood, real gills, too orange. They glow faintly in the dark, they say. Beautiful, and you leave them be.'] },
  { id: 'hen_of_woods', n: 'Hen of the woods', word: 'hen of the woods', on: ['forest'], seasons: ['autumn'], rain: 3, spots: 4, regrow: 5, give: { k: 'mushrooms', n: [3, 4] }, look: { t: 'hen', c: ['#8a7a64', '#a8967c'] },
    lines: ['Maitake at the foot of an old oak: a great ruffled grey-brown hen settled on her nest. Enough for a week of dinners.'] },
  { id: 'puffball', n: 'A giant puffball', word: 'a puffball', on: ['meadow', 'field', 'grass'], seasons: ['summer', 'autumn'], rain: 2, spots: 3, regrow: 5, give: { k: 'mushrooms', n: [2, 3] }, look: { t: 'puff', c: ['#f6f2e8', '#e8e2d4'] }, twin: 'earthball', sure: 2,
    lines: ['A puffball as big as a loaf, white right through when you slice it, firm as tofu. Fried in butter, it tastes of the field.'] },
  { id: 'earthball', n: 'Earthballs', word: 'little puffballs', on: ['meadow', 'field', 'grass', 'forest'], seasons: ['summer', 'autumn'], rain: 2, spots: 3, regrow: 5, give: null, look: { t: 'puff', c: ['#c8b088', '#a8905a'], small: true, scaly: true }, twin: 'puffball', sure: 2, lookalike: true,
    lines: ['Earthballs: scaly, yellowish, black inside. Not puffballs at all. You wash your hands in the dew and walk on.'] },
  { id: 'morel', n: 'Morels', word: 'morels', on: ['forest', 'meadow', 'grass'], edge: ['forest'], seasons: ['spring'], rain: 3, spots: 4, regrow: 5, give: { k: 'mushrooms', n: [2, 3] }, look: { t: 'morel', c: ['#a88a5a', '#8a6a44'] }, twin: 'false_morel', sure: 4,
    lines: ['Morels under the old apple trees, honeycombed, hollow when you halve one. People keep their morel places secret for life. Now you have one.'] },
  { id: 'false_morel', n: 'False morels', word: 'brain-like mushrooms', on: ['forest', 'meadow', 'grass'], edge: ['forest'], seasons: ['spring'], rain: 3, spots: 3, regrow: 5, give: null, look: { t: 'morel', c: ['#8a3a2a', '#6a2a1a'], brain: true }, twin: 'morel', sure: 4, lookalike: true,
    lines: ['False morels: wrinkled like a brain, not pitted, not hollow. You leave them in the leaves where they belong.'] },
  // ---- the marsh at Georgica, in autumn ----
  { id: 'cranberries', n: 'Wild cranberries', word: 'cranberries', on: ['marsh', 'reedbed', 'meadow', 'grass'], near: { on: ['marsh', 'reedbed'], r: 2 }, seasons: ['autumn'], spots: 5, regrow: 3, give: { k: 'cranberries', n: [4, 6] }, look: { t: 'low', c: ['#c8102a', '#a8102a', '#d8303a'], leaf: '#6a4a3a', mat: true },
    lines: ['Wild cranberries on their low wiry vines in the bog, glossy as beads. They bounce, which is how you tell the good ones.'] },
];

// look-alikes: what you need, and what you think, when you're not sure
const mushroomWords = {
  unsure: ['You\'re not sure. They look right, nearly. Not sure is no. You leave them.', 'Something about them is off: the gills, the colour, the way they grow. You leave them be.', 'The old rule: if in doubt, leave it out. You leave them out.'],
  know: ['{n}. You know them now, and you leave them where they are.', 'Not what they look like. {n}, and you leave them be.'],
  sure: 'You know these. Into the basket.',
};

// the ground nobody forages: lawns and terraces (someone's garden), within a few tiles of anyone's door. Except where it's yours
// to take: your own home's garden, and the cabin's
const privateLand = { ground: ['lawn', 'terrace', 'pool', 'marble', 'cobble', 'flag', 'gravel'], door: 3, mine: ['cabin'],
  roses: 'Margaret\'s roses, cut back to the Vanderhalte standard. You admire them and keep your hands to yourself.', garden: 'Somebody\'s garden. You keep your hands to yourself.' };

// ---------------------------------------------------------------------------------------------------------------------------
// THE WATER. The tide turns twice a day (`tide`: period in hours and phase; `low` below this is low water). Each way to fish
// has where (found from the ground, like the dock fishing: `on`, beside `water`, `apart` tiles at least, `most` of them),
// `gear` you need (bought at the hardware store) and maybe a `permit`, when (`hours`, `tide`: 'low'|'not high'), what it
// catches (`catch`, from `catches` below), and a little game in engine/ui/play/nature.js (`game`). Cold months want waders.
// ---------------------------------------------------------------------------------------------------------------------------
const water = {
  tide: { period: 12.42, phase: 3.2, low: -.35, high: .45 },
  ways: {
    surf: { n: 'Surfcasting', game: 'surf', on: ['sand'], water: ['ocean'], apart: 14, most: 5, gear: 'surf_rod', hours: null, best: ['dawn', 'dusk'], label: 'Surfcast into the breakers',
      look: 'A sand spike for a rod, at the edge of the surf.', where: 'off the ocean beach', catch: ['striper', 'blue', 'fluke', 'weakfish', 'kingfish', 'skate'] },
    crab: { n: 'Crabbing', game: 'crab', on: ['dock'], water: ['bay'], apart: 8, most: 4, gear: 'crab_line', seasons: ['summer', 'autumn'], label: 'Crab off the dock', look: 'A crab basket and a coil of string on the dock.', where: 'off the dock', catch: ['blue_crab', 'lady_crab', 'spider_crab'] },
    clam: { n: 'Clamming', game: 'rake', on: ['sand'], water: ['bay'], apart: 10, most: 5, gear: 'clam_rake', permit: true, tide: 'not high', cold: 'waders', label: 'Rake for clams', look: 'A clam rake stuck in the sand, a bucket beside it.', where: 'in the bay shallows', catch: ['quahog', 'steamer'] },
    oyster: { n: 'Oysters', game: 'shore', on: ['sand', 'grass'], water: ['bay'], apart: 12, most: 3, permit: true, tide: 'low', cold: 'waders', near: [[68, 9], [84, 4], [15, 12]], label: 'Gather oysters', look: 'Oysters on the flats, if the tide is low.', where: 'on the flats at low tide', catch: ['oyster'] },
    mussel: { n: 'Mussels', game: 'shore', props: ['rock'], water: ['bay'], permit: true, tide: 'not high', label: 'Pick mussels off the rocks', where: 'on the jetty rocks', catch: ['mussel'] },
    pond: { n: 'The pond', game: 'row', props: ['boat'], boat: 'row', water: ['pond'], label: 'Row out and fish', where: 'from the rowboat', catch: ['perch', 'sunfish', 'largemouth', 'pickerel', 'bullhead'] },
  },
  gear: [ // sold at the hardware store's counter (Hand tools); in your satchel once bought
    { id: 'surf_rod', n: 'A surf rod', d: 'Eleven feet of fibreglass and a reel the size of a fist. For the ocean.', price: 48 },
    { id: 'crab_line', n: 'A crab line and net', d: 'String, a weight, a chicken neck, and a long-handled net.', price: 12 },
    { id: 'clam_rake', n: 'A clam rake', d: 'For low tide and no shoes.', price: 34 },
    { id: 'waders', n: 'Chest waders', d: 'Green rubber to the armpits. Nobody looks good in them. Everybody looks happy.', price: 65, wear: true },
    { id: 'binoculars', n: 'Field glasses', d: 'Old brass-and-leather binoculars from an estate sale, for the birds.', price: 40 },
    { id: 'cold_frame', n: 'A cold frame', d: 'A glass-lidded box for a garden bed: lettuces in November.', price: 55 },
    { id: 'herb_pot', n: 'A windowsill herb stand', d: 'Three terracotta pots on a little stand: basil, mint and thyme, all year.', price: 30, furniture: { t: 'herb_pot', name: 'Herbs on the windowsill' } },
  ],
  permit: { n: 'A shellfish permit', d: 'Town Trustees, this season. Clams, oysters, mussels: a peck a day.', price: 15, at: 'trustees',
    no: 'The bay constable wanders over. "You\'ll want a permit for those. Hut at the head of the wharf, fifteen dollars, and I didn\'t see a thing."',
    hut: ['The window slides open. "Shellfish permit? Fifteen dollars, sign here, a peck a day, no seed clams, and don\'t go near the Ludlow lease."', 'Tide tables pinned to the wall, a radio playing the ball game.'] },
  lines: {
    noGear: 'You\'d need {gear}: the hardware store has one.', cold: 'The water\'s too cold for bare legs. Waders, from the hardware store, or wait for summer.',
    tideHigh: 'The tide\'s in: the flats are under four feet of water. Low water is at {low}.', tideLow: 'Low tide: the flats are out, steaming in the sun.',
    dark: 'Too dark to see what you\'re doing. In the morning.', kept: 'Into your basket for the kitchen.', freed: 'Back it goes, with a flick.',
    best: 'A personal best!', first: 'New in your catch log',
  },
};
// everything you can catch, and what it gives: k (an ingredient for your basket), w (lb range; clams and crabs are counted),
// release (it goes back), `when` (hours: dawn, day, dusk, night), seasons, rare (0..1), look (render/hobbies.js drawFish)
const catches = [
  { id: 'striper', n: 'A striped bass', k: 'bass', seasons: ['spring', 'summer', 'autumn'], when: ['dawn', 'dusk', 'night'], w: [6, 36], rare: .35, look: { c: '#8a9aa8', c2: '#f0f0ea', shape: 'long', stripes: '#3a4a5a' }, lines: ['A striper in the surf at first light, silver and barred, heavy as a child. The fish of this coast.'] },
  { id: 'blue', n: 'A bluefish', k: 'bluefish', seasons: ['summer', 'autumn'], when: ['dawn', 'dusk'], w: [3, 14], rare: .2, look: { c: '#3a6a8a', c2: '#d8e0e8', shape: 'long' }, lines: ['A blitz: the water boiling with bait and a blue on your line, all teeth and fury.'] },
  { id: 'fluke', n: 'A fluke', k: 'fluke', seasons: ['summer'], when: ['day'], w: [1.5, 8], rare: .15, look: { c: '#8a7a5a', c2: '#e8e0d0', shape: 'flat', spots: '#5a4a32' }, lines: ['A doormat fluke off the beach, both eyes looking up at you, unimpressed.'] },
  { id: 'weakfish', n: 'A weakfish', k: 'weakfish', seasons: ['spring', 'summer'], when: ['dusk', 'night'], w: [1, 8], rare: .3, look: { c: '#7a8a7a', c2: '#e8e8d8', shape: 'long', spots: '#6a5a8a', fin: '#d8b050' }, lines: ['Speckled purple and gold in the last light.'] },
  { id: 'kingfish', n: 'A northern kingfish', k: 'porgy', seasons: ['summer'], when: ['day', 'dusk'], w: [.5, 2], rare: .1, look: { c: '#8a8a80', c2: '#e8e4da', shape: 'slim', bars: '#4a4a44', barbel: true }, lines: ['A kingfish: barred, whiskered, small and very good in a pan.'] },
  { id: 'skate', n: 'A little skate', k: null, release: true, seasons: ['spring', 'summer', 'autumn'], when: ['dawn', 'day', 'dusk', 'night'], w: [1, 3], rare: .2, look: { c: '#8a7a64', c2: '#e8e0d4', shape: 'flat', spots: '#6a5a44' }, lines: ['A skate, flapping like a kite on the sand. You unhook it and walk it back into the wash.'] },
  { id: 'blue_crab', n: 'A blue crab', k: 'crab', count: true, seasons: ['summer', 'autumn'], when: ['dawn', 'day', 'dusk'], rare: 0, crab: true, look: { c: '#4a7aa8', c2: '#e8f0f4', claw: '#3a6ad0' }, lines: ['A jimmy: blue claws, a temper, and the sweetest meat in the bay.'] },
  { id: 'lady_crab', n: 'A lady crab', k: null, release: true, count: true, seasons: ['summer', 'autumn'], when: ['day', 'dusk'], rare: .3, crab: true, look: { c: '#c8b878', c2: '#f2ecd8', claw: '#a8506a' }, lines: ['Calico: cream with purple spots, and she pinches. Back she goes.'] },
  { id: 'spider_crab', n: 'A spider crab', k: null, release: true, count: true, seasons: ['summer'], when: ['day'], rare: .4, crab: true, look: { c: '#8a6a4a', c2: '#c8b08a', claw: '#8a6a4a' }, lines: ['All legs, wearing a coat of weed. You lower it back down, gently.'] },
  { id: 'quahog', n: 'Quahogs', k: 'clams', count: true, seasons: null, when: ['dawn', 'day', 'dusk'], rare: 0, look: { t: 'clam' }, lines: ['Littlenecks and cherrystones, hard and heavy, clinking in the bucket.'] },
  { id: 'steamer', n: 'Steamers', k: 'clams', count: true, seasons: null, when: ['dawn', 'day', 'dusk'], rare: .3, look: { t: 'steamer' }, lines: ['Soft-shell steamers, their necks out, squirting at you from the mud as you dig.'] },
  { id: 'oyster', n: 'Oysters', k: 'oysters', count: true, seasons: ['spring', 'autumn', 'winter', 'summer'], when: ['dawn', 'day', 'dusk'], rare: 0, look: { t: 'oyster' }, lines: ['Wild oysters on the flats, crusty and cold, the bay closed up inside each one.'] },
  { id: 'mussel', n: 'Blue mussels', k: 'mussels', count: true, seasons: null, when: ['dawn', 'day', 'dusk'], rare: 0, look: { t: 'mussel' }, lines: ['Mussels off the jetty rocks, blue-black in clumps, their beards holding on to the stone.'] },
  { id: 'perch', n: 'A yellow perch', k: 'perch', seasons: null, when: ['dawn', 'day', 'dusk'], w: [.3, 1.5], rare: 0, look: { c: '#c8b040', c2: '#f2ecc8', shape: 'deep', bars: '#3a4a2a', fin: '#e8702a' }, lines: ['Gold and barred like a tiger, orange fins. Sweet white fillets, pan-fried.'] },
  { id: 'sunfish', n: 'A pumpkinseed', k: null, release: true, seasons: ['spring', 'summer', 'autumn'], when: ['day'], w: [.1, .5], rare: 0, look: { c: '#5a8a6a', c2: '#f0a030', shape: 'deep', blush: '#e86a2a', spots: '#e8702a' }, lines: ['A pumpkinseed, coloured like a stained-glass window, no bigger than your palm. Back it goes.'] },
  { id: 'largemouth', n: 'A largemouth bass', k: 'pondbass', seasons: ['spring', 'summer', 'autumn'], when: ['dawn', 'dusk'], w: [1, 7], rare: .3, look: { c: '#5a7a3a', c2: '#e8ecd0', shape: 'deep', stripes: '#3a4a2a' }, lines: ['A largemouth out of the lily pads, mouth like a bucket, jumping clean out of the water.'] },
  { id: 'pickerel', n: 'A chain pickerel', k: null, release: true, seasons: null, when: ['day', 'dusk'], w: [1, 4], rare: .35, look: { c: '#6a7a3a', c2: '#e8e8c8', shape: 'long', mottle: true }, lines: ['A pickerel: long, green, chain-patterned, all teeth. You let it go and count your fingers.'] },
  { id: 'bullhead', n: 'A brown bullhead', k: 'perch', seasons: ['spring', 'summer'], when: ['dusk', 'night'], w: [.5, 2], rare: .2, look: { c: '#5a4a32', c2: '#c8b890', shape: 'slim', barbel: true }, lines: ['A bullhead from the mud at dusk, whiskered, croaking faintly. Old-timers fry them.'] },
];

// ---------------------------------------------------------------------------------------------------------------------------
// BIRDS for the field book: where (`at`: woods, shore, pond, meadow, garden), when (`seasons`, `hours`: dawn, day, dusk,
// night), how rare (0..1), a `look` for the picture (body, wing, belly, cap, beak colours; shape: song, jay, woodpecker, gull,
// tern, heron, duck, swan, owl, hawk, hummer, plover), and a line. Seen by watching (the field book, the porch, a bench).
// ---------------------------------------------------------------------------------------------------------------------------
const birds = [
  { id: 'chickadee', n: 'Black-capped chickadee', at: ['woods', 'garden'], seasons: null, hours: ['dawn', 'day'], rare: 0, look: { b: '#9a9a94', w: '#6a6a66', u: '#f2ece0', cap: '#1a1a1a', bib: true, shape: 'song' }, song: 'chick-a-dee-dee-dee', lines: ['A scrap of a bird hanging upside down from a pine cone, quite unbothered by you.'] },
  { id: 'titmouse', n: 'Tufted titmouse', at: ['woods', 'garden'], seasons: null, hours: ['dawn', 'day'], rare: .1, look: { b: '#8a92a0', w: '#7a8290', u: '#f2eee8', crest: true, flank: '#e8a880', shape: 'song' }, song: 'peter-peter-peter', lines: ['Grey with a little crest and big black eyes, like a mouse that learned to fly.'] },
  { id: 'cardinal', n: 'Northern cardinal', at: ['woods', 'garden'], seasons: null, hours: ['dawn', 'day', 'dusk'], rare: .1, look: { b: '#c8202a', w: '#a81a24', u: '#d8302a', crest: true, mask: true, beak: '#f08a3a', shape: 'song' }, song: 'cheer-cheer-cheer, birdie-birdie', lines: ['Red as a valentine against the snow, or the green. The female, browner, is the one singing.'] },
  { id: 'blue_jay', n: 'Blue jay', at: ['woods', 'garden'], seasons: null, hours: ['day'], rare: .05, look: { b: '#4a7ad0', w: '#3a6ac8', u: '#eef0f2', crest: true, necklace: true, shape: 'jay' }, song: 'jay! jay!', lines: ['Loud, handsome and up to something. It does a perfect red-tailed hawk to scare the others off the feeder.'] },
  { id: 'downy', n: 'Downy woodpecker', at: ['woods'], seasons: null, hours: ['day'], rare: .15, look: { b: '#f2f0ea', w: '#1a1a1a', u: '#f2f0ea', spots: true, patch: '#c8202a', shape: 'woodpecker' }, song: 'a soft tapping', lines: ['Tap-tap-tap on the birch: a downy no longer than your hand, a red dot on the back of his head.'] },
  { id: 'nuthatch', n: 'White-breasted nuthatch', at: ['woods'], seasons: null, hours: ['day'], rare: .2, look: { b: '#7a8aa0', w: '#5a6a80', u: '#f6f4f0', cap: '#1a1a2a', shape: 'song', down: true }, song: 'yank-yank-yank', lines: ['Walking headfirst down the trunk, as if gravity were somebody else\'s problem.'] },
  { id: 'wood_thrush', n: 'Wood thrush', at: ['woods'], seasons: ['spring', 'summer'], hours: ['dawn', 'dusk'], rare: .3, look: { b: '#a8764a', w: '#9a6a40', u: '#f6f0e6', spots: true, shape: 'song' }, song: 'ee-oh-lay, a flute in the dusk', lines: ['The flute in the woods at dusk: Thoreau said whenever he heard it, it was a new world. It is.'] },
  { id: 'tanager', n: 'Scarlet tanager', at: ['woods'], seasons: ['spring', 'summer'], hours: ['dawn', 'day'], rare: .7, look: { b: '#e8202a', w: '#1a1a1a', u: '#e8202a', shape: 'song' }, song: 'a robin with a sore throat', lines: ['A scarlet tanager in the canopy: impossibly red, black wings, there for one second and gone. Someone in the cabin\'s field guide underlined this twice.'] },
  { id: 'great_horned', n: 'Great horned owl', at: ['woods'], seasons: ['winter', 'spring', 'autumn'], hours: ['dusk', 'night'], rare: .5, look: { b: '#8a6a4a', w: '#6a4e34', u: '#c8b088', tufts: true, eye: '#f2c830', shape: 'owl' }, song: 'hoo, hoo-hoo, hoo, hoo', lines: ['Two tufts and two yellow eyes in the dark of a pine. It looks at you as if it has been looking for a while.'] },
  { id: 'screech', n: 'Eastern screech-owl', at: ['woods', 'garden'], seasons: null, hours: ['night'], rare: .45, look: { b: '#8a8a84', w: '#6a6a66', u: '#c8c4b8', tufts: true, eye: '#f2c830', shape: 'owl', small: true }, song: 'a soft descending whinny', lines: ['Not a screech at all: a little whinnying trill in the dark, and a grey owl the size of a pinecone.'] },
  { id: 'gull', n: 'Herring gull', at: ['shore'], seasons: null, hours: ['dawn', 'day', 'dusk'], rare: 0, look: { b: '#f4f4f2', w: '#a8b0b8', u: '#f4f4f2', beak: '#f2c830', tip: '#1a1a1a', shape: 'gull' }, song: 'the laugh of every summer', lines: ['The gull who wants your lunch, and the one who will get it.'] },
  { id: 'osprey', n: 'Osprey', at: ['shore', 'pond'], seasons: ['spring', 'summer'], hours: ['day'], rare: .3, look: { b: '#f2f0ea', w: '#5a4a3a', u: '#f2f0ea', mask: true, shape: 'hawk' }, song: 'a thin whistling', lines: ['An osprey hovering over the water, folding, falling, and coming up with a fish held like a torpedo.'] },
  { id: 'plover', n: 'Piping plover', at: ['shore'], seasons: ['spring', 'summer'], hours: ['dawn', 'day'], rare: .65, look: { b: '#e8dcc0', w: '#d8c8a8', u: '#fbf8f0', necklace: true, beak: '#e8902a', shape: 'plover' }, song: 'peep-lo', lines: ['A piping plover the colour of dry sand, running on clockwork legs. There are so few. The roped-off nests are theirs.'] },
  { id: 'sanderling', n: 'Sanderling', at: ['shore'], seasons: ['autumn', 'winter', 'spring'], hours: ['day'], rare: .15, look: { b: '#e8e8e4', w: '#a8a8a4', u: '#fbfbf8', shape: 'plover' }, song: 'a busy kip-kip', lines: ['Sanderlings chasing the waves out and running from them back in, all day, like wind-up toys.'] },
  { id: 'oystercatcher', n: 'American oystercatcher', at: ['shore'], seasons: ['spring', 'summer'], hours: ['day'], rare: .4, look: { b: '#2a2a2a', w: '#4a4a44', u: '#f4f4f2', beak: '#f05a20', eye: '#f2c830', shape: 'plover', big: true }, song: 'a loud wheep', lines: ['A black-and-white shorebird with a carrot for a beak, prising open a mussel on the jetty.'] },
  { id: 'tern', n: 'Common tern', at: ['shore', 'pond'], seasons: ['summer'], hours: ['day'], rare: .2, look: { b: '#f4f4f2', w: '#c8ccd2', u: '#f4f4f2', cap: '#1a1a1a', beak: '#e83a2a', shape: 'tern' }, song: 'kee-arr', lines: ['A tern hanging in the wind over the surf, forked tail, then a dive like a dropped knife.'] },
  { id: 'heron', n: 'Great blue heron', at: ['pond', 'shore'], seasons: null, hours: ['dawn', 'day', 'dusk'], rare: .25, look: { b: '#7a8aa0', w: '#6a7a90', u: '#c8ccd2', cap: '#1a1a2a', beak: '#e8b030', shape: 'heron' }, song: 'a hoarse croak, rarely', lines: ['A heron standing in the reeds so still you stop believing it is real. Then it moves, and you hold your breath.'] },
  { id: 'egret', n: 'Snowy egret', at: ['pond', 'shore'], seasons: ['summer'], hours: ['day'], rare: .35, look: { b: '#fbfbf8', w: '#f4f4f2', u: '#fbfbf8', beak: '#1a1a1a', feet: '#f2c830', shape: 'heron', small: true }, song: 'silence', lines: ['Pure white, black legs and golden slippers, stirring the shallows with one foot.'] },
  { id: 'mallard', n: 'Mallard', at: ['pond'], seasons: null, hours: ['dawn', 'day', 'dusk'], rare: 0, look: { b: '#a89070', w: '#8a7458', u: '#a89070', cap: '#2a7a4a', beak: '#e8c030', shape: 'duck' }, song: 'quack, and a drake\'s quieter rasp', lines: ['A drake with his green head shining like a beetle, a duck in plain brown being the sensible one.'] },
  { id: 'swan', n: 'Mute swan', at: ['pond'], seasons: null, hours: ['day', 'dusk'], rare: .2, look: { b: '#fbfbf8', w: '#f2f2ee', u: '#fbfbf8', beak: '#e8702a', shape: 'swan' }, song: 'the hum of wings, nothing else', lines: ['A swan gliding past the dock as if it owned the pond, which it may.'] },
  { id: 'redwing', n: 'Red-winged blackbird', at: ['pond', 'meadow'], seasons: ['spring', 'summer'], hours: ['dawn', 'day'], rare: .05, look: { b: '#1a1a1a', w: '#1a1a1a', u: '#1a1a1a', patch: '#e8302a', bar: '#f2d040', shape: 'song' }, song: 'konk-la-ree!', lines: ['On a bending reed, red epaulettes flashing: konk-la-ree! This reed is his, he says.'] },
  { id: 'kingfisher', n: 'Belted kingfisher', at: ['pond'], seasons: ['spring', 'summer', 'autumn'], hours: ['day'], rare: .45, look: { b: '#5a7aa8', w: '#4a6a98', u: '#f6f4f0', crest: true, necklace: true, beak: '#2a2a2a', shape: 'jay' }, song: 'a dry rattle', lines: ['A rattle across the water, a blue blur, a splash: a kingfisher, shaggy-crested, a fish crosswise in its bill.'] },
  { id: 'loon', n: 'Common loon', at: ['pond', 'shore'], seasons: ['winter', 'autumn'], hours: ['dawn', 'dusk'], rare: .6, look: { b: '#2a2e32', w: '#3a3e42', u: '#f2f2ee', cap: '#1a1a1a', checks: true, shape: 'duck', big: true }, song: 'a long wavering wail across the water', lines: ['A loon on Cedar Pond at dusk, and then its call: the loneliest, most beautiful sound there is.'] },
  { id: 'goldfinch', n: 'American goldfinch', at: ['meadow', 'garden'], seasons: ['spring', 'summer', 'autumn'], hours: ['day'], rare: .05, look: { b: '#f2d030', w: '#1a1a1a', u: '#f2d830', cap: '#1a1a1a', beak: '#e8a060', shape: 'song', small: true }, song: 'po-ta-to-chip, in flight', lines: ['Goldfinches on the thistles, bouncing through the air as if on elastic, singing potato chip, potato chip.'] },
  { id: 'bluebird', n: 'Eastern bluebird', at: ['meadow', 'garden'], seasons: ['spring', 'summer', 'autumn'], hours: ['day'], rare: .35, look: { b: '#3a6ad8', w: '#2a5ac8', u: '#d8784a', shape: 'song' }, song: 'a soft warble', lines: ['A bluebird on the fence post, the blue of the sky on its back and the earth on its breast.'] },
  { id: 'hummingbird', n: 'Ruby-throated hummingbird', at: ['garden', 'meadow'], seasons: ['summer'], hours: ['day'], rare: .4, look: { b: '#3a8a4a', w: '#5a6a5a', u: '#f2f0ea', throat: '#d8102a', shape: 'hummer' }, song: 'a hum like a bee', lines: ['A hummingbird at the bee balm, a jewel with a motor, there and not there.'] },
  { id: 'robin', n: 'American robin', at: ['garden', 'meadow', 'woods'], seasons: ['spring', 'summer', 'autumn'], hours: ['dawn', 'day', 'dusk'], rare: 0, look: { b: '#5a5450', w: '#4a4440', u: '#d8682a', cap: '#2a2624', beak: '#f2c030', shape: 'song' }, song: 'cheerily, cheer-up, cheerio', lines: ['A robin on the lawn, head on one side, listening for worms.'] },
  { id: 'mockingbird', n: 'Northern mockingbird', at: ['garden', 'meadow'], seasons: null, hours: ['day', 'night'], rare: .2, look: { b: '#9a9a96', w: '#6a6a66', u: '#e8e8e2', bar: '#f4f4f2', shape: 'song' }, song: 'everyone else\'s songs, in order', lines: ['A mockingbird doing a cardinal, a jay, a car alarm and a squeaky gate, then starting again.'] },
  { id: 'red_tail', n: 'Red-tailed hawk', at: ['meadow', 'woods'], seasons: null, hours: ['day'], rare: .35, look: { b: '#8a5a3a', w: '#6a4a30', u: '#f2e8d8', tail: '#c8602a', shape: 'hawk' }, song: 'the scream they use for eagles in films', lines: ['A red-tail on the dead branch over the meadow, watching for voles, tail glowing rust in the sun.'] },
];
// tracks in the mud after rain, by the stream, the pond and the woods' edges: the field book's other pages
const tracks = [
  { id: 'deer', n: 'White-tailed deer', line: 'Two split hearts pressed into the mud, pointed ends going down to the water.' },
  { id: 'raccoon', n: 'Raccoon', line: 'Little hands: five long fingers, as if a child had been walking on all fours.' },
  { id: 'fox', n: 'Red fox', line: 'A neat line, one print in front of the next, like a cat on a tightrope. A fox, trotting.' },
  { id: 'heron', n: 'Great blue heron', line: 'Three long toes forward and one back, stalking slowly along the edge.' },
  { id: 'turkey', n: 'Wild turkey', line: 'Big three-toed arrows, a whole flock of them, all going the same way.' },
  { id: 'rabbit', n: 'Cottontail', line: 'Two long and two small, the long ones in front: a rabbit, hopping.' },
  { id: 'otter', n: 'River otter', line: 'Webbed prints and a long slide down the bank into the water. Somebody was playing.', rare: true },
];
// the hollow tree in the woods: once a season, something in it
const hollow = { at: [146, 22.6], name: 'A hollow oak', desc: 'An old oak, hollow at the heart, a hole at shoulder height worn smooth by a hundred years of hands.',
  finds: { spring: ['A robin\'s eggshell, half of one, blue as the sky in a song.', 'A nest of moss and horsehair, empty now, perfect.'], summer: ['A tin box, rusted shut. Inside, three marbles and a note: FOR WHOEVER FINDS THIS. I HOPE YOUR SUMMER IS GOOD. — J., 1987.', 'A snakeskin, whole, papery, the eyes like little windows.'],
    autumn: ['A squirrel\'s store: acorns, three hickory nuts and a bottle cap.', 'An owl\'s feather, soft as smoke, barred gold and brown.'], winter: ['A wren asleep in a ball of feathers. You back away on tiptoe.', 'Nothing but a drift of snow, and on it, very small, the prints of a mouse.'] },
  give: { autumn: 'feather' }, line: 'Something in the hollow of the old oak.' };

// ---------------------------------------------------------------------------------------------------------------------------
// THE CABIN'S LAND: the orchard (fruit by season, picked into your basket, coming back over a few days), the berry bushes, the
// hives (honey and beeswax, a few times a summer), the woodpile (split wood for the stove, the hearth and the kiln), compost (a
// week of richer growth for the garden), the windowsill herb pot and the cold frame (a garden bed that keeps growing in winter).
// ---------------------------------------------------------------------------------------------------------------------------
const land = {
  orchard: { apple: { k: 'apple', n: 4, word: 'apples' }, pear: { k: 'pears', n: 3, word: 'pears' }, peach: { k: 'peach', n: 3, word: 'peaches' }, plum: { k: 'plums', n: 4, word: 'plums' }, cherry: { k: 'cherries', n: 4, word: 'cherries' },
    blueberry: { k: 'blueberries', n: 4, word: 'blueberries' }, blackberry: { k: 'blackberries', n: 4, word: 'blackberries' }, raspberry: { k: 'raspberries', n: 3, word: 'raspberries' }, currant: { k: 'currants', n: 3, word: 'currants' },
    regrow: 3, lines: { pick: ['You pick what\'s ripe and leave the rest to come on.', 'Warm from the sun, and straight into the basket.', 'One for the basket, one for you.'], green: 'Not ripe yet: hard and green, waiting for {season}.', bare: 'Picked clean for now. More in a day or two.', winter: 'Bare branches and a little snow along them. Asleep until spring.', blossom: 'In blossom: the whole tree humming with bees.' } },
  hives: { every: 5, seasons: ['summer', 'autumn'], honey: 2, wax: 2, lines: { take: ['You lift the lid slowly, smoke the bees calm, and take a single frame of capped honey. They hum and let you.', 'Honey, still warm from the hive, and a cake of wax for candles.'], wait: 'The bees are busy. Leave them a few days.', cold: 'The bees are clustered for the winter. You leave them be.' } },
  woodpile: { wood: 4, energy: 8, lines: ['The axe goes up, comes down, and the round splits clean with a sound like a bell.', 'A stack of split wood and your shoulders burning. Honest work.'] },
  compost: { need: 4, ready: 3, days: 7, lines: { add: 'Onto the heap: the weeds, the peelings, the spent stems.', spread: 'You barrow the black crumbly gold out to the beds and fork it in. They\'ll grow like anything this week.', wait: 'It\'s working: warm in the middle, steam on a cold morning. A few more days.', empty: 'Nothing much on the heap yet. Weeds from the beds and kitchen scraps go here.' } },
  herbPot: { herbs: ['basil', 'mint', 'thyme'], lines: { snip: 'A snip of each, the smell of summer on your fingers, whatever the weather.', water: 'You water the pots on the sill. The basil perks up at once.', done: 'You\'ve cut them today. Tomorrow.' } },
  coldFrame: { line: 'You set the cold frame over a bed: under glass, it\'ll keep growing through the cold.' },
};

// ---------------------------------------------------------------------------------------------------------------------------
// PRESERVES: put up at any stove (the stove's menu: "Put up preserves…"). `from`: what it takes from your basket (any of
// several, `n` in all); `makes`: a jar for your pantry (an ingredient in your basket the kitchen can use, and a gift); `teach`:
// who shows you how (else you know it). Jars keep for ever.
// ---------------------------------------------------------------------------------------------------------------------------
const preserves = [
  { id: 'dried_herbs', n: 'Dried herbs', jar: 'A jar of dried herbs', from: ['mint', 'thyme', 'rosemary', 'sassafras', 'basil', 'dill', 'parsley'], n2: 3, makes: 'dried_herbs', jars: 2, mins: 20, c: '#6a8a4a', value: 6, line: 'Tied in bunches and hung head down in the warm; a week later, crumbled into jars. Summer, kept.' },
  { id: 'jam_beachplum', n: 'Beach plum jam', jar: 'A jar of beach plum jam', from: ['beachplums'], n2: 4, makes: 'jam_beachplum', jars: 2, mins: 60, c: '#7a1a3a', value: 12, teach: 'grace', line: 'Plums, sugar, a long slow boil, the kitchen full of steam. It sets on the cold saucer: perfect. The old East End in a jar.' },
  { id: 'jam_blueberry', n: 'Blueberry jam', jar: 'A jar of blueberry jam', from: ['blueberries'], n2: 4, makes: 'jam_blueberry', jars: 2, mins: 50, c: '#2a2a6a', value: 10, teach: 'grace', line: 'Wild blueberries, a lemon, sugar: dark as ink, sweet as August.' },
  { id: 'jam_blackberry', n: 'Bramble jelly', jar: 'A jar of bramble jelly', from: ['blackberries', 'raspberries'], n2: 4, makes: 'jam_blackberry', jars: 2, mins: 60, c: '#3a0a2a', value: 10, teach: 'grace', line: 'Strained through a cloth overnight, never squeezed, or it clouds. Clear as stained glass.' },
  { id: 'jelly_rosehip', n: 'Rose-hip jelly', jar: 'A jar of rose-hip jelly', from: ['rosehips'], n2: 5, makes: 'jelly_rosehip', jars: 2, mins: 70, c: '#c8402a', value: 12, teach: 'grace', line: 'Orange-red, tart, tasting faintly of roses. Ada says it cures everything except husbands.' },
  { id: 'apple_butter', n: 'Apple butter', jar: 'A crock of apple butter', from: ['apple', 'pears'], n2: 4, makes: 'apple_butter', jars: 2, mins: 90, c: '#6a3a1a', value: 9, line: 'Apples cooked down all afternoon with cider and cinnamon until they go dark and glossy. The cabin smells like October.' },
  { id: 'cranberry_sauce', n: 'Cranberry sauce', jar: 'A jar of cranberry sauce', from: ['cranberries'], n2: 4, makes: 'cranberry_sauce', jars: 2, mins: 30, c: '#a8102a', value: 9, line: 'The berries pop in the pan one by one, like tiny fireworks.' },
  { id: 'pickles', n: 'Bread-and-butter pickles', jar: 'A jar of pickles', from: ['zucchini', 'radish', 'cucumber', 'seabeans'], n2: 3, makes: 'pickles', jars: 2, mins: 40, c: '#8aa04a', value: 8, teach: 'grace', line: 'Vinegar, sugar, mustard seed, sliced thin and packed tight. Grace\'s mother\'s way.' },
  { id: 'cordial', n: 'Elderflower cordial', jar: 'A bottle of elderflower cordial', from: ['elderflower'], n2: 3, makes: 'cordial', jars: 2, mins: 30, c: '#e8e0a8', value: 10, line: 'Steeped overnight with lemon and sugar: a bottle of the end of May, to open in January.' },
  { id: 'smoked_fish', n: 'Smoked bluefish', jar: 'A side of smoked fish', from: ['bluefish', 'bass', 'mackerel', 'weakfish'], n2: 1, makes: 'smoked_fish', jars: 2, mins: 120, c: '#b8784a', value: 16, teach: 'walt', line: 'Brined overnight, a little brown sugar, then hours over smouldering apple wood. Walt\'s way: low and slow and don\'t you dare peek.' },
];

// ---------------------------------------------------------------------------------------------------------------------------
// MATERIALS (what the craft bench uses: gathered, harvested, made) and CRAFTS. A craft needs materials (`need`; `shells` and
// `sea_glass` come from your collection: LOOPS' finds, and a piece used is a piece gone), and `makes` one thing: `as`
// 'wall' (wall decor, placeable at home with build mode), 'floor' (a piece of furniture), 'over' (hangs from the ceiling), 'wear'
// (an accessory you can wear: a layer added to what you have on), 'gift' (a thing to give or keep), or 'mat' (a material for
// another craft). Known when you first hold everything it needs, or when someone teaches you (`teach`). `value` is what it
// fetches (the market, the farm stand; the gallery pays more for `art`). `cols` takes its colours from what it was made of.
// ---------------------------------------------------------------------------------------------------------------------------
const mats = {
  driftwood: { n: 'Driftwood', c: '#b8b0a2' }, feather: { n: 'Feathers', c: '#9aa4b0' }, pinecones: { n: 'Pinecones', c: '#7a5432' }, birch_bark: { n: 'Birch bark', c: '#ece6da' },
  clay: { n: 'Stream clay', c: '#8a9aa0' }, reeds: { n: 'Reeds', c: '#a8a060' }, beach_grass: { n: 'Beach grass', c: '#d8c890' }, wildflowers: { n: 'Wildflowers', c: '#e88aa8' },
  bayberry: { n: 'Bayberries', c: '#b8bcb0' }, beeswax: { n: 'Beeswax', c: '#e8c060' }, walnuts: { n: 'Black walnuts', c: '#3a2a1a' }, firewood: { n: 'Split firewood', c: '#c8a070' },
  pigment: { n: 'Your own pigments', c: '#5a6aa8' }, dye_blue: { n: 'Blueberry dye', c: '#4a5a9a' }, dye_plum: { n: 'Beach plum dye', c: '#8a3a6a' }, dye_gold: { n: 'Onion-skin dye', c: '#d8902a' },
  shells: { n: 'Shells', c: '#e8d8c0', from: 'shells' }, sea_glass: { n: 'Sea glass', c: '#9ad0c8', from: 'glass' },
};
const crafts = [
  { id: 'pressed_card', n: 'A pressed-flower card', as: 'gift', need: { wildflowers: 2 }, value: 8, tags: ['handmade', 'pressed_flowers', 'card'], steps: ['Lay the flowers in the press', 'Arrange them on the card', 'A dab of glue, a word inside'], line: 'Violets and lace on cream card, pressed flat as a memory. You write something inside and mean it.' },
  { id: 'pressed_frame', n: 'Pressed flowers in a frame', as: 'wall', t: 'pressed_frame', need: { wildflowers: 3, driftwood: 1 }, value: 40, tags: ['handmade', 'pressed_flowers'], cols: 'flowers', steps: ['Press the flowers flat', 'Lay them out on the mount', 'Frame them in driftwood'], line: 'A whole summer meadow, flat and still, in a frame of driftwood.' },
  { id: 'flower_crown', n: 'A wildflower crown', as: 'wear', layer: { k: 'head', type: 'flower_crown' }, need: { wildflowers: 3 }, value: 12, tags: ['handmade', 'flowers', 'flower_crown'], steps: ['Pick the longest stems', 'Plait them round', 'Tuck in the last flowers'], line: 'Daisies and clover plaited round: you are, briefly, a girl in a painting.' },
  { id: 'seaglass_necklace', n: 'A sea-glass necklace', as: 'wear', layer: { k: 'neck', type: 'beads' }, need: { sea_glass: 4 }, value: 60, tags: ['handmade', 'sea_glass', 'sea_glass_jewellery'], cols: 'glass', steps: ['Choose the pieces', 'Wrap each in fine wire', 'String them on a cord'], line: 'Four pieces of the bay, wrapped in silver wire, on a cord: seafoam, bottle green, frosted white.' },
  { id: 'seaglass_earrings', n: 'Sea-glass earrings', as: 'wear', layer: { k: 'earrings', type: 'drops' }, need: { sea_glass: 2 }, value: 35, tags: ['handmade', 'sea_glass', 'sea_glass_jewellery'], cols: 'glass', steps: ['Find two that match', 'Wrap them in wire', 'Hooks, and done'], line: 'Two little drops of the bay that catch the light when you turn your head.' },
  { id: 'seaglass_mobile', n: 'A sea-glass mobile', as: 'over', t: 'seaglass_mobile', need: { sea_glass: 5, driftwood: 1 }, value: 70, tags: ['handmade', 'sea_glass'], cols: 'glass', steps: ['Drill the driftwood', 'Hang the glass on threads', 'Balance it'], line: 'Sea glass turning on its threads from a stick of driftwood: in the window it throws coloured light all over the room.' },
  { id: 'shell_mirror', n: 'A shell mirror', as: 'wall', t: 'shell_mirror', need: { shells: 8 }, value: 90, tags: ['handmade', 'shells'], cols: 'shells', steps: ['Sort the shells by size', 'Set them round the glass', 'Fill the gaps with the little ones'], line: 'An old round mirror ringed with your summers on the beach: jingles, scallops, a moon snail at the top like a crown.' },
  { id: 'driftwood_frame', n: 'A driftwood frame', as: 'wall', t: 'driftwood_frame', need: { driftwood: 2 }, value: 45, tags: ['handmade', 'driftwood'], steps: ['Saw four lengths', 'Lash the corners', 'Set a picture in it'], line: 'Silver driftwood lashed at the corners round a little painting of the sea. It looks as if it washed up like that.' },
  { id: 'driftwood_stool', n: 'A driftwood stool', as: 'floor', t: 'driftwood_stool', need: { driftwood: 3 }, value: 120, tags: ['handmade', 'driftwood', 'furniture'], steps: ['Choose a round for the seat', 'Peg in three legs', 'Sand it smooth'], line: 'A three-legged stool of driftwood, the seat a round of bleached oak. It wobbles exactly once, then never again.' },
  { id: 'driftwood_shelf', n: 'A driftwood shelf', as: 'wall', t: 'driftwood_shelf', w: 2, need: { driftwood: 2 }, value: 80, tags: ['handmade', 'driftwood', 'furniture'], steps: ['Plane a long piece flat', 'Brackets of crooked branches', 'Up on the wall'], line: 'A long plank the sea gave back, on two crooked brackets. Jars of sea glass look right on it, and nothing else does.' },
  { id: 'pinecone_wreath', n: 'A pinecone wreath', as: 'wall', t: 'wreath', need: { pinecones: 6 }, value: 35, tags: ['handmade', 'wreath', 'christmas'], steps: ['Bend a ring of willow', 'Wire on the pinecones', 'A red ribbon'], line: 'Pinecones wired thick round a willow ring, a red ribbon at the bottom. The door looks like Christmas.' },
  { id: 'dried_bundle', n: 'A dried-flower bundle', as: 'wall', t: 'dried_bundle', need: { wildflowers: 2, beach_grass: 1 }, value: 15, tags: ['handmade', 'pressed_flowers', 'flowers'], cols: 'flowers', steps: ['Gather the stems', 'Tie them with twine', 'Hang them head down'], line: 'Wildflowers and beach grass tied with twine, dried head down: they keep their colour all winter.' },
  { id: 'dried_wreath', n: 'A dried-flower wreath', as: 'wall', t: 'wreath', kind: 'dried', need: { wildflowers: 4, beach_grass: 2 }, value: 45, tags: ['handmade', 'flowers', 'wreath'], cols: 'flowers', steps: ['A ring of beach grass', 'Tuck in the flowers', 'Hang it to dry'], line: 'Beach grass wound round, flowers tucked in: a summer you can hang on the door.' },
  { id: 'beeswax_candles', n: 'Beeswax candles', as: 'floor', t: 'candle_set', c: '#e8c060', need: { beeswax: 2 }, value: 25, tags: ['handmade', 'candles'], steps: ['Melt the wax slowly', 'Dip the wicks again and again', 'Hang them to cool'], line: 'Honey-gold candles that smell of the hive when they burn. You made light.' },
  { id: 'bayberry_candles', n: 'Bayberry candles', as: 'floor', t: 'candle_set', c: '#9aa888', need: { bayberry: 6 }, value: 30, tags: ['handmade', 'candles', 'christmas'], steps: ['Boil the berries', 'Skim off the wax', 'Pour the candles'], line: 'Grey-green candles that smell of Christmas and the dunes. A bayberry candle burned to the socket on New Year\'s Eve brings luck, they say.' },
  { id: 'clay_pot', n: 'A clay pot', as: 'floor', t: 'clay_pot', need: { clay: 3, firewood: 2 }, value: 50, tags: ['handmade', 'pottery'], steps: ['Coil the clay', 'Smooth it with a wet thumb', 'Fire it in the pit by the stream'], line: 'A little pot coiled from stream clay and fired in a pit of embers all night: smoky, lopsided, yours.' },
  { id: 'reed_basket', n: 'A woven reed basket', as: 'floor', t: 'reed_basket', need: { reeds: 6 }, value: 40, tags: ['handmade', 'basket'], steps: ['Soak the reeds', 'Weave the base', 'Up the sides, over and under'], line: 'Over and under, round and round, until your fingers know it: a basket that will outlive you.' },
  { id: 'birch_notebook', n: 'A birch-bark notebook', as: 'gift', need: { birch_bark: 2 }, value: 20, tags: ['handmade', 'notebook', 'book'], steps: ['Cut the bark for covers', 'Fold the pages in', 'Stitch the spine'], line: 'White birch covers, cream pages, a spine stitched with waxed thread. Something should be written in it. Something good.' },
  { id: 'feather_quill', n: 'A feather quill', as: 'gift', need: { feather: 2 }, value: 10, tags: ['handmade', 'notebook'], steps: ['Choose the best feather', 'Cure the shaft in hot sand', 'Cut the nib'], line: 'A quill cut from a gull\'s feather. It writes, scratchily, like 1820.' },
  { id: 'pigments', n: 'Your own pigments', as: 'mat', mat: 'pigment', n2: 2, need: { walnuts: 1, clay: 1 }, teach: 'isla', tags: [], steps: ['Grind the walnut husks', 'Mull the clay with water', 'Into little shells to dry'], line: 'Walnut brown, clay blue-grey, a berry red: pigments in mussel shells, the way Isla does it.' },
  { id: 'watercolour', n: 'A watercolour of your own colours', as: 'wall', t: 'watercolour', need: { pigment: 1 }, value: 140, art: true, skill: 'painting', teach: 'isla', tags: ['handmade', 'watercolour', 'art'], steps: ['Wet the paper', 'Float the sky in', 'The land, and stop before it\'s too much'], line: 'The pond and the pines in colours you made yourself from the walnut, the clay and the berries. Isla would say: you stopped at the right moment.' },
  { id: 'dye_blue', n: 'Blueberry dye', as: 'mat', mat: 'dye_blue', n2: 1, need: { k_blueberries: 3 }, teach: 'lacey', tags: [], steps: ['Crush the berries', 'Simmer with alum', 'Strain it'], line: 'A pot of blueberry dye, the colour of a bruise and then of evening.' },
  { id: 'dye_plum', n: 'Beach plum dye', as: 'mat', mat: 'dye_plum', n2: 1, need: { k_beachplums: 3 }, teach: 'lacey', tags: [], steps: ['Split the plums', 'Simmer them down', 'Strain it'], line: 'Beach plum dye: a soft wine-pink you could not buy anywhere.' },
  { id: 'dye_gold', n: 'Onion-skin dye', as: 'mat', mat: 'dye_gold', n2: 1, need: { k_onion: 3 }, teach: 'lacey', tags: [], steps: ['Save the skins', 'Simmer them an hour', 'Strain it'], line: 'Onion skins make gold. Nobody believes it until they see it.' },
  { id: 'dyed_scarf', n: 'A hand-dyed scarf', as: 'wear', layer: { k: 'neck', type: 'scarf' }, need: { dye: 1 }, value: 55, teach: 'lacey', tags: ['handmade', 'dyed', 'scarf'], cols: 'dye', steps: ['Wet the silk', 'Into the dye bath', 'Rinse, and hang it in the wind'], line: 'A silk scarf in a colour you made from the land, softer than anything in Maison Blanche.' },
  { id: 'dyed_linen', n: 'Hand-dyed linen napkins', as: 'gift', need: { dye: 1 }, value: 30, teach: 'lacey', tags: ['handmade', 'dyed', 'linen'], cols: 'dye', steps: ['Hem the linen', 'Into the dye bath', 'Dry them on the line'], line: 'Six linen napkins, each a slightly different shade, which is the point.' },
];

// who teaches what, if you ask them (the talk menu), and how they say it ({name} is you)
const teach = {
  isla: { crafts: ['pigments', 'watercolour'], min: 10, ask: 'Ask Isla how she makes her colours', yes: ['Walnut husks for brown, the clay from the stream for grey, berries for red, though they fade. Grind them, mix them with a little honey and water, and let them dry in shells. Papa taught me. Now you.', 'Come, I show you. Everything out there is a colour if you are patient with it.'], no: ['Maybe when we know each other better, {name}. It is a little secret, my paints.'] },
  walt: { preserves: ['smoked_fish'], min: 8, ask: 'Ask Walt how he smokes his fish', yes: ['Brine it overnight. Little brown sugar. Apple wood, low and slow, and don\'t you dare open the lid every five minutes. That\'s it. My father\'s way.'], no: ['Catch me a bluefish first, then we\'ll talk.'] },
  grace: { preserves: ['jam_beachplum', 'jam_blueberry', 'jam_blackberry', 'jelly_rosehip', 'pickles'], min: 6, ask: 'Ask Grace about putting up preserves', yes: ['Oh, my mother\'s jam book! Here: beach plum, blueberry, bramble, rose hip and her bread-and-butter pickles. The cold saucer test, always. And don\'t skimp on the sugar.'], no: ['Come along to church one Sunday, dear, and I\'ll write it all out.'] },
  lacey: { crafts: ['dye_blue', 'dye_plum', 'dye_gold', 'dyed_scarf', 'dyed_linen'], min: 8, ask: 'Ask Lacey about dyeing and sewing', yes: ['Blueberries for blue, beach plums for pink, onion skins for gold: nobody believes the onion skins. Alum to fix it. And hem first, dye second. You\'ll see.', 'Come over to the farm on a Sunday and I\'ll show you on a scrap. Here, I\'ll write it down.'], no: ['Maybe once I know you\'re not going to laugh at my dresses.'] },
};

// nature gifts people love: added to their `likes` (an item's id, kind or any of its tags)
const likes = {
  isla: ['pigments', 'watercolour', 'pressed_flowers', 'sea_glass'], luke: ['notebook', 'preserves', 'pressed_flowers', 'smoked_fish'], remy: ['sea_glass', 'shells', 'smoked_fish', 'driftwood'],
  lola: ['jam_beachplum', 'preserves', 'flower_crown', 'pressed_flowers', 'sea_glass_jewellery'], alix: ['pressed_flowers', 'sea_glass_jewellery', 'flower_crown'], celeste: ['candles', 'dyed'],
  harper: ['notebook'], jules: ['watercolour', 'notebook'], dev: ['pottery', 'driftwood'], coco: ['sea_glass_jewellery'], saskia: ['basket', 'pottery'], tatiana: ['candles'], theo: ['smoked_fish'],
  max: ['shells', 'driftwood'], grant: ['preserves', 'card'], charlie: ['driftwood'], grace: ['preserves', 'candles', 'card'], walt: ['smoked_fish', 'notebook'], ada: ['preserves', 'jam_beachplum'],
  ellen: ['preserves', 'basket'], lacey: ['dyed', 'pressed_flowers'], margaret: ['pressed_flowers', 'candles'], dot: ['preserves', 'clams'], delphine: ['watercolour', 'dried_flowers', 'pottery'],
};

// what things fetch when you sell them: basket things by the unit, jars (their `value`), crafts (their `value`), and where:
// `places` (place ids, by kind: the farm stand buys produce and jars, the market buys everything, the gallery buys art and
// crafts at a premium). The Saturday market (map-decor.js) is a place too while it's out; a daytime-events farmers' market
// can name its place here (`places.market`)
const sell = {
  basket: { beachplums: 2, rosehips: 2, blueberries: 2, blackberries: 2, raspberries: 2, cranberries: 2, chanterelles: 6, mushrooms: 4, elderflower: 1, sassafras: 1, mint: 1, seabeans: 2, seaweed: 1,
    clams: 2, oysters: 3, mussels: 1, crab: 3, bass: 22, bluefish: 8, fluke: 10, weakfish: 8, porgy: 5, perch: 4, pondbass: 8, apple: 1, pears: 1, peach: 2, plums: 1, cherries: 2, currants: 2, honey: 9,
    tomato: 2, zucchini: 1, lettuce: 2, radish: 1, corn: 1, potato: 1, pumpkin: 5, kale: 2, garlic: 2, basil: 1, strawberries: 2, onion: 1 },
  places: { farm: ['farm_stand'], market: ['saturday', 'saturday_market', 'farmers_market', 'market', 'square'], gallery: ['gallery'] },
  cut: { farm: .7, market: 1, gallery: 1.6 },
  lines: { farm: 'Walt weighs it on the old scale and pays cash from the tin. "Good stuff. Bring more."', market: 'People stop, taste, buy. A woman takes four jars for her sister in the city.', gallery: 'Juno turns it over in her hands. "We can sell this. People want things that were made by somebody."', none: 'Nothing to sell just now: your basket, your jars and your makings are all here when you have more.' },
};

// living off the land: a day you ate what you grew, caught and gathered and bought no food. A tally, a diary line, a streak.
const live = {
  share: .5, // a meal counts as your own when at least this much of it came from your basket
  lines: { day: ['Lived off the land today.', 'Nothing bought, everything found, grown or caught. Lived off the land today.'], week: 'A whole week without the shops. You did it, with your own two hands.',
    diary: 'Lived off the land', streak: '{n} days without the shops', best: 'The longest: {n} days', none: 'Eat what you grow, catch and gather, buy no food, and the days add up here.' },
};

// the clothes that make sense: boots and old jeans in the woods help (a little more found), heels in the woods don't (a line, a
// little less); waders for clamming in the cold months
const clothes = {
  good: { shoes: ['boots', 'wellies', 'sneakers', 'riding_boots'], bottom: ['jeans', 'trousers', 'chinos', 'cutoffs'] },
  bad: { shoes: ['heels', 'slingbacks', 'mules', 'pointe'] },
  lines: { good: ['Boots and old jeans: you go where the berries are, not where the path is.'], bad: ['Heels in the woods. The moss forgives you; the roots don\'t. You stay on the path and pick what you can reach.'] },
};

// the cabin: free to stay, an honour box for what's fair, a guest book, friends to stay, a calm that settles on you
const cabin = {
  place: 'cabin', inside: 'cabin_in', scene: 'cabin', rate: 20,
  lines: {
    arrive: ['The lane gives out, the path goes on, and then the trees open and there it is: the cabin, the pond, nobody.', 'Nobody knows you\'re here. That\'s the point.', 'The quiet here has a sound to it: leaves, water, a woodpecker somewhere far off.'],
    stay: ['You sleep like a stone and wake to birdsong and the pond steaming in the cold.', 'The fire ticks down to embers. Somewhere out on the pond a loon. You sleep.'],
    morning: 'Morning at the cabin: mist on the pond, the kettle on, nowhere to be.',
    box: 'You fold {money} into the honour box. Leave it as you found it, the card says. You will.', boxFree: 'You leave a jar of something you made beside the box instead of money. The card doesn\'t say you can\'t.',
    guestbook: ['Fifty years of the same three words in different hands: we were happy.', 'A page in a child\'s capitals: WE SAW A FOX. IT SAW US. WE WERE QUIET.', 'In Isla\'s looping hand, a little drawing of the pond and one word: encore.'],
    calm: 'Here, the noise of the summer goes quiet in you.',
    swim: ['You climb down the ladder into water the colour of tea, cold as March even in August, and come up gasping and laughing.', 'A slow swim out to the middle of the pond, on your back, the pines going round the sky.'],
    swimCold: 'You dip a toe in and take it out again. Not today. Not in this.',
    hammock: ['The hammock takes you like a hand. Leaves, sky, leaves. You wake an hour later with no idea who you are, in the best way.'],
    fire: ['The fire catches, spits, settles. Sparks go up into the dark and become stars.', 'S\'mores at the fire pit: the marshmallow catches, you blow it out, it\'s perfect anyway.'],
    rock: ['Rocking on the porch, the garden going blue in the dusk. A screen door somewhere in your memory bangs.'],
    porchSwing: ['The swing creaks on the outswing, every time, like a clock.'],
    guests: 'Friends to stay', invite: 'Ask friends to stay…', inviteWho: 'Who would you like to come and stay?', inviteWhen: 'For how long?', night: 'Tonight', weekend: 'The weekend',
    came: '{who} came up the path with a bag over one shoulder, looking round at the pond as if it might disappear.',
  },
  // the cast sometimes come here on their own, rarely, so it stays quiet: a person, what they do, where (a place id or a spot
  // in tiles), the hours, and how often (a chance a day; Alix only on her dark days, when her mood is low)
  retreats: [
    { who: 'isla', act: 'paint', at: [186, 30, 'stand', 'up'], hours: [9, 15], chance: .08, line: 'Isla at an easel in the cabin garden, mixing a green out of walnut and berries.' },
    { who: 'luke', act: 'write', at: 'cabin_window_seat', scene: 'cabin', hours: [8, 13], chance: .08, line: 'Luke on the window seat with a notebook on his knee, not writing, looking at the pond.' },
    { who: 'remy', act: 'swim', at: [200, 22, 'swim'], hours: [5.5, 7.5], chance: .1, line: 'Remy swimming the length of the pond at dawn, alone, silver in the mist.' },
    { who: 'alix', act: 'sit', at: 'cedar_pond_bench', hours: [16, 19.5], chance: .25, low: 40, line: 'Alix alone on the bench above the pond, her knees drawn up, not crying exactly.' },
  ],
};

// the field book's words, and the little games'
const book = {
  title: 'The field book', sub: 'What you\'ve gathered, caught, seen and made',
  tabs: [['gather', 'Gathered'], ['flowers', 'Pressed flowers'], ['catch', 'Catch log'], ['birds', 'Birds'], ['tracks', 'Tracks'], ['made', 'Made by hand'], ['pantry', 'The pantry'], ['land', 'Off the land']],
  watch: 'Watch for birds here…', watchNone: 'Nowhere much for birds just here. Try the woods, the pond, the shore or a meadow.', makeHere: 'The craft bench', tide: 'Tide', lowAt: 'low water at {low}', highAt: 'high water at {high}',
};
const games = {
  bands: { lovely: 'Lovely', good: 'Good', gentle: 'Gently done' }, done: 'Lovely', again: 'Again', skip: 'Skip',
  surf: { title: 'Surfcasting', help: 'Hold to swing back, let go to cast. When the rod tip dips, tap to set the hook; then hold to reel, ease off when the line goes tight.', calls: { far: 'A long cast!', hook: 'Fish on!', early: 'Too soon', late: 'It spat the hook', snap: 'Easy, easy…', land: 'Landed!' } },
  crab: { title: 'Crabbing off the dock', help: 'Wait for the line to twitch. Hold to draw it up slowly (too fast and the crab lets go); tap to scoop with the net when it reaches the top.', calls: { nibble: 'Something\'s on it', fast: 'Too fast!', lost: 'It let go', net: 'Netted!', miss: 'Missed it' } },
  rake: { title: 'Clamming', help: 'Drag the rake through the mud. Where the little holes bubble, tap to dig: a clink means a clam.', calls: { clink: 'Clink!', nothing: 'Just sand', small: 'Too small: back it goes' } },
  shore: { title: 'On the flats', help: 'Tap the big ones to pick them. Leave the little ones to grow. Mind the wave coming in.', calls: { good: 'A beauty', small: 'Too small', wave: 'Here comes the water' } },
  row: { title: 'Fishing from the rowboat', help: 'Tap a rising ring to cast there. When the float bobs under, tap to strike.', calls: { cast: 'Plop.', strike: 'Strike!', early: 'Too soon', late: 'Gone' } },
  birds: { title: 'Watching for birds', help: 'Move the glasses slowly (drag, or the arrow keys). When a bird stays still in the circle, tap to note it.', calls: { noted: 'Noted', new: 'New in your book!', gone: 'Flew off' } },
  craft: { title: 'At the bench', help: 'Each step: when the gold ring closes on the mark, tap. Take your time.', calls: { perfect: 'Just so', good: 'Nicely done', rough: 'A little rough' } },
  chop: { title: 'Splitting wood', help: 'Tap as the axe reaches the top of its swing, to bring it down true.', calls: { split: 'Clean split!', glance: 'Glanced off', stuck: 'Stuck: again' } },
  end: { lovely: 'A lovely hour out there.', good: 'A good hour out there.', gentle: 'Not much, but the air, the light.' },
};

export default {
  forage, mushroomWords, privateLand, water, catches, birds, tracks, hollow, land, preserves, mats, crafts, teach, likes, sell, live, clothes, cabin, book, games,
  // which outdoor ground counts as which birding habitat (the rest: none)
  habitats: { forest: 'woods', sand: 'shore', dune: 'shore', dock: 'shore', boardwalk: 'shore', pond: 'pond', marsh: 'pond', reedbed: 'pond', meadow: 'meadow', field: 'meadow', grass: 'meadow', lawn: 'garden' },
  // the skills it grows (data/skills.js)
  skills: { forage: 'foraging', craft: 'crafting', fish: 'fishing' },
  // ingredients for the kitchen (merged into world.cooking.ingredients; shapes as data/recipes.js) and recipes that use them
  cooking: {
    ingredients: {
      beachplums: { n: 'Beach plums', g: 'fruit', s: 'berries', c: '#5a3a7a' }, rosehips: { n: 'Rose hips', g: 'fruit', s: 'berries', c: '#d83a2a' }, blackberries: { n: 'Blackberries', g: 'fruit', s: 'berries', c: '#1a1222' },
      cranberries: { n: 'Cranberries', g: 'fruit', s: 'berries', c: '#b8102a' }, currants: { n: 'Red currants', g: 'fruit', s: 'berries', c: '#e0202a' }, pears: { n: 'Pears', g: 'fruit', s: 'round', c: '#c8c050', f: '#f6f2d8' },
      plums: { n: 'Plums', g: 'fruit', s: 'round', c: '#5a2a5a', f: '#f2c86a', z: .8 }, elderflower: { n: 'Elderflower', g: 'garden', s: 'herb', c: '#f2ecd0' }, sassafras: { n: 'Sassafras leaves', g: 'garden', s: 'herb', c: '#5a8a3a' },
      chanterelles: { n: 'Chanterelles', g: 'garden', s: 'mushroom', c: '#f2a830', f: '#f8e0a8' }, seabeans: { n: 'Sea beans', g: 'garden', s: 'herb', c: '#6a9a3a' }, seaweed: { n: 'Seaweed', g: 'sea', s: 'leaf', c: '#5a6a2a', f: '#7a8a3a' },
      mussels: { n: 'Blue mussels', g: 'sea', s: 'shell', c: '#2a3a5a', f: '#f2c890' }, perch: { n: 'A yellow perch', g: 'catch', s: 'fish', c: '#c8b040', f: '#fbf6ee' }, pondbass: { n: 'A largemouth bass', g: 'catch', s: 'fish', c: '#5a7a3a', f: '#fbf6ee' },
      jam_beachplum: { n: 'Beach plum jam', g: 'pantry', s: 'jar', c: '#7a1a3a' }, jam_blueberry: { n: 'Blueberry jam', g: 'pantry', s: 'jar', c: '#2a2a6a' }, jam_blackberry: { n: 'Bramble jelly', g: 'pantry', s: 'jar', c: '#3a0a2a' },
      jelly_rosehip: { n: 'Rose-hip jelly', g: 'pantry', s: 'jar', c: '#c8402a' }, apple_butter: { n: 'Apple butter', g: 'pantry', s: 'jar', c: '#6a3a1a' }, cranberry_sauce: { n: 'Cranberry sauce', g: 'pantry', s: 'jar', c: '#a8102a' },
      pickles: { n: 'Pickles', g: 'pantry', s: 'jar', c: '#8aa04a' }, cordial: { n: 'Elderflower cordial', g: 'pantry', s: 'bottle', c: '#e8e0a8' }, dried_herbs: { n: 'Dried herbs', g: 'pantry', s: 'jar', c: '#6a8a4a' },
      smoked_fish: { n: 'Smoked bluefish', g: 'catch', s: 'fillet', c: '#b8784a', f: '#e8c8a0' },
    },
    recipes: [
      { id: 'steamers', plate: { style: 'pile' }, n: 'Steamers on seaweed', cu: 'Off the land', food: 45, desc: 'Clams you dug yourself, steamed open on a bed of seaweed from the tideline. Broth in a cup, butter if you have it. Everything on the plate, you found.',
        need: [{ k: 'clams', cook: 'boiled' }, { k: 'seaweed' }], steps: [['The clams into the pot', [{ k: 'clams', in: 'pot' }]], ['Steam them open', [0]], ['Onto a bed of seaweed', [1]]] },
      { id: 'mussels_pot', plate: { style: 'pile' }, n: 'A pot of mussels', cu: 'Off the land', food: 45, desc: 'Mussels off the jetty, a little garlic, steamed until they gape. Mop up the juice with anything.',
        need: [{ k: 'mussels', cook: 'boiled' }, { k: 'garlic', cut: 'fine' }], steps: [['Chop the garlic fine', [1]], ['The mussels into the pot', [{ k: 'mussels', in: 'pot' }]], ['Steam them open', [0]]] },
      { id: 'chanterelle_toast', plate: { style: 'toast', top: '#f2a830', side: true }, n: 'Chanterelles on toast', cu: 'Off the land', food: 35, desc: 'Chanterelles from the woods after rain, fried in butter with thyme, piled on toast. Apricots and earth.',
        need: [{ k: ['chanterelles', 'mushrooms'], cook: 'fried' }, { k: 'bread', cut: 'sliced' }, { k: ['thyme', 'parsley', 'chives'], cut: 'fine' }], steps: [['Fry the mushrooms in the pan', [0]], ['Slice the bread', [1]], ['A herb chopped fine over it', [2]]] },
      { id: 'grilled_striper', plate: { style: 'fillet', c: '#f2e8d8', skin: '#8a9aa8', herb: '#3a8a3a' }, n: 'A striper off the beach', cu: 'Off the land', food: 60, desc: 'The fish you pulled out of the surf at dawn, fried in its skin with wild herbs and a sea-bean salad. Nothing finer, anywhere.',
        need: [{ k: ['bass', 'bluefish', 'fluke', 'weakfish', 'perch', 'pondbass'], cook: 'fried' }, { k: ['seabeans', 'mint', 'sassafras', 'dill', 'parsley'], cut: 'fine' }], steps: [['Fry the fish in its skin', [0]], ['Wild herbs, chopped fine', [1]]] },
      { id: 'berry_bowl', plate: { style: 'salad', leaves: '#3a4a8a', drizzle: 'rgba(232,168,40,.8)' }, n: 'A bowl of wild berries and honey', cu: 'Off the land', food: 20, desc: 'Whatever was ripe: blueberries, blackberries, currants, with honey from the cabin hives.',
        need: [{ k: ['blueberries', 'blackberries', 'raspberries', 'currants', 'cherries'] }, { k: 'honey' }], steps: [['Berries in the bowl', [0]], ['Honey over them', [1]]] },
      { id: 'jam_toast', plate: { style: 'toast', top: '#7a1a3a', side: true }, n: 'Toast and your own jam', cu: 'Off the land', food: 20, desc: 'Thick toast, butter, and a spoonful of a jar you put up yourself.',
        need: [{ k: 'bread', cut: 'sliced', cook: 'fried' }, { k: ['jam_beachplum', 'jam_blueberry', 'jam_blackberry', 'jelly_rosehip', 'apple_butter'] }], steps: [['Slice and toast the bread', [0]], ['A spoonful from your pantry', [1]]] },
      { id: 'fruit_crumble', plate: { style: 'pie', fill: '#c8783a' }, n: 'An orchard crumble', cu: 'Sweet things', food: 40, desc: 'Apples, pears or plums from the orchard under a rough crumble, baked till it bubbles at the edges.',
        need: [{ k: ['apple', 'pears', 'plums', 'peach'], cut: 'sliced', cook: 'baked' }, { k: 'dough', cook: 'baked' }], steps: [['Slice the fruit', [{ k: ['apple', 'pears', 'plums', 'peach'], cut: 'sliced' }]], ['Knead flour and butter to a crumble', [{ k: 'dough' }]], ['Bake it all', [0, 1]]] },
      { id: 'sassafras_tea', plate: { style: 'soup', c: '#c87a4a' }, n: 'Sassafras tea', cu: 'Off the land', food: 5, drink: 0, desc: 'Leaves steeped in boiling water: root beer and lemon and the woods.',
        need: [{ k: ['sassafras', 'mint', 'elderflower', 'rosehips'], cook: 'boiled' }], steps: [['Steep it in the pot', [0]]] },
      { id: 'smoked_fish_pate', plate: { style: 'dip', c: '#d8c0a0' }, n: 'Smoked fish on toast', cu: 'Off the land', food: 35, desc: 'Your own smoked bluefish, flaked onto toast. Walt would nod.',
        need: [{ k: 'smoked_fish' }, { k: 'bread', cut: 'sliced' }], steps: [['Slice the bread', [1]], ['Flake the fish over it', [0]]] },
    ],
  },
};
