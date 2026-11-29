// LOOPS: cozy things to do for ever (engine/sim/hobbies.js, engine/ui/hobbies.js, engine/render/hobbies.js; the recipe box
// is in engine/ui/cook.js). A garden at home that grows through the seasons, shells and sea glass on the sand, fishing off
// the dock, a recipe box that fills as you cook, and the Summer Fair on the green once a year. All optional, nothing to lose.
//
// garden.seeds: { id, n, word (in a sentence: 'peonies'), pack (as sold, if not '<n> seeds'), kind: 'flower'|'veg'|'herb', sow: [seasons you can plant it], grow: [seasons it grows in; outside
//   them an annual is over (clear the bed) and a perennial rests], ripe: [seasons it can bloom or be picked], days (watered
//   days to bloom or ripen), price, shop ('florist'|'hardware_store': the store and section it's sold in), perennial,
//   again (cut or picked again and again: it drops back a stage and comes again), look: { t: shape, c: [bloom or fruit
//   colours], leaf }, cut: the bunch you cut { n, d, gift (a gift id people may love), romantic }, pick: { k: ingredient, n } }
//   Shapes: 'cottage' (a mound of blooms), 'tall' (sunflowers, corn), 'vine' (on canes), 'bulb' (stems and cups),
//   'shrub' (roses, peonies), 'leafy' (lettuce, kale, chard), 'root' (tops of radishes, potatoes, garlic), 'squash'
//   (big leaves and fruit), 'herb' (a small bush), 'berry' (low leaves and red fruit), 'spike' (lavender).
// garden.gardens: { id, name, homes: [home scene ids it belongs to], style }; the beds themselves are in OUTDOOR_SPOTS (from
//   the front door), each 'bed' (a raised cedar bed on a lawn), 'trough' (a stone planter on a terrace) or 'barrel' (a
//   half-barrel in a passage); garden.ground says which ground each may stand on.
// shells: finds lie on `sand` near `water` (by ground type, never by position): `perDay`, more after a storm (`afterStorm`),
//   and `finds`: { id, n, where: 'ocean'|'bay'|'any', rare 0..1 (higher is rarer), seasons, storm (mostly after storms), glass
//   (sea glass), look: { t, c, c2 }, lines: [a few lines] }.
// fishing: any `docks` tile at the edge of `water` is a fishing spot (spread out, `apart` tiles at least); `fish`: { id, n,
//   seasons, hours: 'dawn'|'day'|'dusk'|'night' (any of), w: [lb min, max], rare, look: { c, c2, stripes, spots, shape }, lines,
//   k: ingredient id (null: you let it go) }.
// cooking: extra `ingredients` and `recipes` (same shapes as recipes.js; `taught: true` ones appear once someone gives you
//   the card); `teach`: { personId: { recipes: [ids], min (friendship), ask, yes, no, already } }.
// festival: the Summer Fair. `season`, `day` (of the season, 1 = Monday), `from`, `to`; `place` (the first place id that
//   exists: the green), `stalls` [[kind, label]] stood on free `green` ground near it; the `pie`, `sand` (at `place`) and `race`
//   (off `place`) contests with their hour, judge and entrants; `prizes`; `ribbons`; `lines`.
// ==== OUTDOOR SPOTS: the only outdoor positions LOOPS uses (for the map helper to remap) ====
// Garden beds, in tiles from the home's front door (the tile just outside it): [dx, dy, w (tiles wide), style]. Each bed is
// checked when the game starts: its tiles must be free and of the right ground (garden.ground); if not, it goes to the
// nearest good ground by the same door instead, so a garden survives a redrawn map. Everything else (shells, fishing, the
// fair) is found from ground types and place ids.
export const OUTDOOR_SPOTS = {
  gardens: {
    hart: [[8, -6, 2, 'bed'], [8, -3, 2, 'bed'], [11, -6, 2, 'bed']],
    ballet: [[-3, 1, 2, 'bed'], [2, 1, 2, 'bed'], [-3, 3, 2, 'bed']],
    calloway: [[-3, 1, 2, 'bed'], [2, 1, 2, 'bed'], [2, 3, 2, 'bed']],
    model: [[-6, 0, 2, 'bed'], [4, 0, 2, 'bed'], [-6, 2, 2, 'bed']],
    carriage: [[-2, -6, 2, 'bed'], [2, -6, 2, 'bed'], [-2, -3, 2, 'bed']],
    grand_dune: [[-15, -10, 2, 'bed'], [-16, -7, 2, 'bed']],
    boathouse: [[1, 1, 2, 'bed'], [-1, 1, 1, 'bed']],
    glass: [[-4, -9, 2, 'bed'], [0, -9, 2, 'bed'], [4, -9, 2, 'bed']],
    villa: [[7, -1, 1, 'trough'], [11, -1, 1, 'trough']],
    halloway: [[-4, 1, 2, 'trough'], [-2, 0, 1, 'trough']],
    penthouse: [[-9, 1, 2, 'trough'], [-6, 1, 2, 'trough']],
    bookshop: [[10, -1, 1, 'barrel'], [10, -2, 1, 'barrel']],
    dunn: [[-4, 5, 2, 'bed'], [-1, 5, 2, 'bed'], [2, 5, 2, 'bed'], [-4, 8, 2, 'bed']],
    delphine: [[-4, 0, 2, 'bed'], [4, 0, 2, 'bed'], [-4, 2, 2, 'bed']],
    // NATURE: the cabin's kitchen and cutting garden: eight raised beds either side of the path (under the greenhouse's eye: `covered`)
    cabin: [[-7, 2, 2, 'bed'], [-4, 2, 2, 'bed'], [2, 2, 2, 'bed'], [5, 2, 2, 'bed'], [-7, 5, 2, 'bed'], [-4, 5, 2, 'bed'], [2, 5, 2, 'bed'], [5, 5, 2, 'bed']],
  },
};

export default {
  outdoorSpots: OUTDOOR_SPOTS, // the table above
  garden: {
    seeds: [
      // ---- flowers, for the vase and for giving ----
      { id: 'sweet_peas', n: 'Sweet peas', word: 'sweet peas', pack: 'Sweet pea seeds', kind: 'flower', sow: ['spring', 'summer'], grow: ['spring', 'summer'], ripe: ['spring', 'summer'], days: 3, price: 4, shop: 'florist', again: true,
        look: { t: 'vine', c: ['#f2a8c8', '#c8a8e8', '#fbf4f0', '#e88aa8', '#b8a0d8'], leaf: '#78a85a' },
        cut: { n: 'A bunch of sweet peas from the garden', d: 'Frilled, in every pastel, and the scent fills a room.', gift: 'flowers' } },
      { id: 'tulips', n: 'Tulip bulbs', word: 'tulips', kind: 'flower', sow: ['autumn', 'winter'], grow: ['autumn', 'winter', 'spring'], ripe: ['spring'], days: 4, price: 6, shop: 'florist',
        look: { t: 'bulb', c: ['#e8344a', '#f6c8d0', '#fbf6ea', '#f2a040'], leaf: '#6a9a5a' },
        cut: { n: 'Tulips from the garden', d: 'Planted in the cold, opening now: red, blush and cream.', gift: 'flowers' } },
      { id: 'peonies', n: 'A peony crown', word: 'peonies', kind: 'flower', sow: ['spring', 'autumn'], grow: ['spring', 'summer', 'autumn'], ripe: ['spring', 'summer'], days: 4, price: 14, shop: 'florist', perennial: true, again: true,
        look: { t: 'shrub', c: ['#fbeef0', '#f6c8d4', '#fbf8f2'], leaf: '#4e7e46', big: true },
        cut: { n: 'Peonies from the garden', d: 'Blowsy, blush and white, heavy enough to bow their heads.', gift: 'peonies', romantic: true } },
      { id: 'roses', n: 'A climbing rose', word: 'roses', kind: 'flower', sow: ['spring', 'autumn'], grow: ['spring', 'summer', 'autumn'], ripe: ['summer', 'autumn'], days: 5, price: 18, shop: 'florist', perennial: true, again: true,
        look: { t: 'shrub', c: ['#f4a0b8', '#fbe8ec', '#e87a98'], leaf: '#4a7a42' },
        cut: { n: 'Garden roses, cut this morning', d: 'Old-fashioned, scented, a thorn or two left on for honesty.', gift: 'rose', romantic: true } },
      { id: 'sunflowers', n: 'Sunflowers', word: 'sunflowers', pack: 'Sunflower seeds', kind: 'flower', sow: ['spring', 'summer'], grow: ['summer'], ripe: ['summer'], days: 4, price: 3, shop: 'florist', again: true,
        look: { t: 'tall', c: ['#f2c020', '#e8a818'], leaf: '#5e9a40', eye: '#5a3a1a' },
        cut: { n: 'Sunflowers from the garden', d: 'An armful, taller than you are, and grinning.', gift: 'flowers' } },
      { id: 'zinnias', n: 'Zinnias', word: 'zinnias', pack: 'Zinnia seeds', kind: 'flower', sow: ['spring', 'summer'], grow: ['summer'], ripe: ['summer'], days: 3, price: 3, shop: 'florist', again: true,
        look: { t: 'cottage', c: ['#e8405a', '#f29a30', '#f2d040', '#e86ab0', '#c83a8a'], leaf: '#5e9a40' },
        cut: { n: 'A jar of zinnias', d: 'Hot pink, orange, lemon. They look like a party.', gift: 'flowers' } },
      { id: 'cosmos', n: 'Cosmos', word: 'cosmos', kind: 'flower', sow: ['spring', 'summer'], grow: ['summer', 'autumn'], ripe: ['summer', 'autumn'], days: 3, price: 3, shop: 'florist', again: true,
        look: { t: 'cottage', c: ['#f2b8d0', '#fbf4f4', '#c83a8a', '#e88ab8'], leaf: '#7ab85a', airy: true },
        cut: { n: 'Cosmos from the garden', d: 'Airy, pink and white, nodding on long stems.', gift: 'flowers' } },
      { id: 'dahlias', n: 'Dahlia tubers', word: 'dahlias', kind: 'flower', sow: ['spring', 'summer'], grow: ['summer', 'autumn'], ripe: ['summer', 'autumn'], days: 4, price: 8, shop: 'florist', again: true,
        look: { t: 'shrub', c: ['#c8203e', '#f29a6a', '#f6d8a0', '#8a1a3a'], leaf: '#4e8a40', dahlia: true },
        cut: { n: 'Dahlias from the garden', d: 'Plates of petals: crimson, apricot, a dark one nearly black.', gift: 'flowers', romantic: true } },
      { id: 'mums', n: 'Chrysanthemums', word: 'chrysanthemums', pack: 'Chrysanthemum cuttings', kind: 'flower', sow: ['summer', 'autumn'], grow: ['summer', 'autumn'], ripe: ['autumn'], days: 3, price: 6, shop: 'florist', again: true,
        look: { t: 'cottage', c: ['#d8862a', '#a8282a', '#f2c040', '#f4ecd8'], leaf: '#4e7a3e' },
        cut: { n: 'Chrysanthemums from the garden', d: 'Bronze and rust and gold: autumn, in a jug.', gift: 'flowers' } },
      { id: 'hellebores', n: 'Hellebores', word: 'hellebores', pack: 'Hellebore plants', kind: 'flower', sow: ['autumn', 'winter'], grow: ['autumn', 'winter', 'spring'], ripe: ['winter', 'spring'], days: 3, price: 9, shop: 'florist', perennial: true, again: true,
        look: { t: 'cottage', c: ['#f4eef0', '#d8b0c0', '#8a4a6a'], leaf: '#3e6a46', nod: true },
        cut: { n: 'Hellebores from the winter garden', d: 'Christmas roses: they flower in the snow and hang their heads about it.', gift: 'flowers' } },
      { id: 'pansies', n: 'Winter pansies', word: 'pansies', pack: 'Winter pansy plugs', kind: 'flower', sow: ['autumn', 'winter', 'spring'], grow: ['autumn', 'winter', 'spring'], ripe: ['winter', 'spring', 'autumn'], days: 2, price: 3, shop: 'florist', again: true,
        look: { t: 'cottage', c: ['#5a3a9a', '#f2d040', '#fbf4ea', '#8a5ac8'], leaf: '#4e8a4a', low: true, face: true },
        cut: { n: 'A posy of pansies', d: 'Small velvet faces, purple and yellow. Something for a cold windowsill.', gift: 'flowers' } },
      { id: 'lavender', n: 'Lavender', word: 'lavender', pack: 'Lavender plants', kind: 'flower', sow: ['spring', 'summer'], grow: ['spring', 'summer', 'autumn'], ripe: ['summer'], days: 3, price: 7, shop: 'florist', perennial: true, again: true,
        look: { t: 'spike', c: ['#8a78c8', '#a090d8'], leaf: '#8aa88a' },
        cut: { n: 'A bundle of lavender', d: 'Tied with string. It will scent a drawer for a year.', gift: 'flowers' } },
      // ---- vegetables and fruit, for the kitchen ----
      { id: 'tomatoes', n: 'Tomato seedlings', word: 'tomatoes', kind: 'veg', sow: ['spring', 'summer'], grow: ['spring', 'summer'], ripe: ['summer'], days: 4, price: 5, shop: 'hardware_store', shops: ['hardware_store', 'farm_stand'], again: true,
        look: { t: 'vine', c: ['#d83a2a', '#e85a3a', '#f29a30'], leaf: '#4e8a3e', fruit: true }, pick: { k: 'tomato', n: 3 } },
      { id: 'zucchini', n: 'Zucchini', word: 'zucchini', kind: 'veg', sow: ['spring', 'summer'], grow: ['summer'], ripe: ['summer'], days: 3, price: 3, shop: 'hardware_store', shops: ['hardware_store', 'farm_stand'], again: true,
        look: { t: 'squash', c: ['#3e7a34'], flower: '#f2c030', leaf: '#5a9a44' }, pick: { k: 'zucchini', n: 2 } },
      { id: 'lettuce', n: 'Romaine lettuce', word: 'lettuces', kind: 'veg', sow: ['spring', 'summer', 'autumn'], grow: ['spring', 'summer', 'autumn'], ripe: ['spring', 'summer', 'autumn'], days: 2, price: 2, shop: 'hardware_store',
        look: { t: 'leafy', c: ['#8ac858', '#a8d878'], leaf: '#6aa84a' }, pick: { k: 'lettuce', n: 3 } },
      { id: 'arugula', n: 'Arugula', word: 'arugula', kind: 'veg', sow: ['spring', 'autumn'], grow: ['spring', 'summer', 'autumn'], ripe: ['spring', 'summer', 'autumn'], days: 2, price: 2, shop: 'hardware_store', again: true,
        look: { t: 'leafy', c: ['#4a8a3a', '#5a9a44'], leaf: '#4a8a3a', fine: true }, pick: { k: 'arugula', n: 2 } },
      { id: 'radishes', n: 'French breakfast radishes', word: 'radishes', pack: 'French breakfast radish seeds', kind: 'veg', sow: ['spring', 'summer', 'autumn'], grow: ['spring', 'summer', 'autumn'], ripe: ['spring', 'summer', 'autumn'], days: 2, price: 2, shop: 'hardware_store',
        look: { t: 'root', c: ['#e0405a', '#fbf4f0'], leaf: '#6aa84a' }, pick: { k: 'radish', n: 4 } },
      { id: 'strawberries', n: 'Strawberry runners', word: 'strawberries', kind: 'veg', sow: ['spring', 'summer'], grow: ['spring', 'summer', 'autumn'], ripe: ['spring', 'summer'], days: 3, price: 6, shop: 'hardware_store', shops: ['hardware_store', 'farm_stand'], perennial: true, again: true,
        look: { t: 'berry', c: ['#d8283a'], flower: '#fbfaf2', leaf: '#4e8a3e' }, pick: { k: 'strawberries', n: 2 } },
      { id: 'corn', n: 'Sweet corn', word: 'corn', kind: 'veg', sow: ['spring', 'summer'], grow: ['summer'], ripe: ['summer', 'autumn'], days: 4, price: 3, shop: 'hardware_store', shops: ['hardware_store', 'farm_stand'],
        look: { t: 'tall', c: ['#f2d24a'], leaf: '#7aa84a', corn: true }, pick: { k: 'corn', n: 3 } },
      { id: 'potatoes', n: 'Seed potatoes', word: 'potatoes', kind: 'veg', sow: ['spring'], grow: ['spring', 'summer'], ripe: ['summer'], days: 4, price: 3, shop: 'hardware_store',
        look: { t: 'root', c: ['#c8a468', '#f2e2b0'], leaf: '#5a8a44', flower: '#fbf4ea', bushy: true }, pick: { k: 'potato', n: 4 } },
      { id: 'pumpkins', n: 'Pumpkins', word: 'pumpkins', pack: 'Pumpkin seeds', kind: 'veg', sow: ['summer'], grow: ['summer', 'autumn'], ripe: ['autumn'], days: 5, price: 4, shop: 'hardware_store', shops: ['hardware_store', 'farm_stand'],
        look: { t: 'squash', c: ['#e8862a'], flower: '#f2c030', leaf: '#5a8a3e', big: true }, pick: { k: 'pumpkin', n: 2 } },
      { id: 'kale', n: 'Lacinato kale', word: 'kale', kind: 'veg', sow: ['summer', 'autumn'], grow: ['autumn', 'winter', 'spring'], ripe: ['autumn', 'winter', 'spring'], days: 3, price: 2, shop: 'hardware_store', again: true,
        look: { t: 'leafy', c: ['#3a5a4a', '#4a6a5a'], leaf: '#3a5a4a', tall: true }, pick: { k: 'kale', n: 2 } },
      { id: 'garlic', n: 'Garlic cloves', word: 'garlic', kind: 'veg', sow: ['autumn', 'winter'], grow: ['autumn', 'winter', 'spring', 'summer'], ripe: ['summer'], days: 5, price: 3, shop: 'hardware_store',
        look: { t: 'root', c: ['#f2ece0', '#fbf8f0'], leaf: '#7aa86a', spiky: true }, pick: { k: 'garlic', n: 4 } },
      // NATURE: onions (their skins dye gold) and cucumbers (for pickles), at the hardware store and the farm stand
      { id: 'onions', n: 'Onion sets', word: 'onions', kind: 'veg', sow: ['spring', 'autumn'], grow: ['spring', 'summer', 'autumn'], ripe: ['summer', 'autumn'], days: 4, price: 3, shop: 'hardware_store', shops: ['hardware_store', 'farm_stand'],
        look: { t: 'root', c: ['#c8783a', '#e8c890'], leaf: '#6aa04a', grass: true }, pick: { k: 'onion', n: 4 } },
      { id: 'cucumbers', n: 'Cucumbers', word: 'cucumbers', pack: 'Cucumber seeds', kind: 'veg', sow: ['spring', 'summer'], grow: ['summer'], ripe: ['summer'], days: 3, price: 3, shop: 'hardware_store', again: true,
        look: { t: 'vine', c: ['#3e7a34', '#5a9a44'], leaf: '#4e8a3e', fruit: true }, pick: { k: 'cucumber', n: 3 } },
      // ---- herbs ----
      { id: 'basil', n: 'Basil', word: 'basil', kind: 'herb', sow: ['spring', 'summer'], grow: ['summer'], ripe: ['summer'], days: 2, price: 2, shop: 'hardware_store', again: true,
        look: { t: 'herb', c: ['#3e8a3a'], leaf: '#4a9a44', glossy: true }, pick: { k: 'basil', n: 2 } },
      { id: 'mint', n: 'Mint', word: 'mint', pack: 'A pot of mint', kind: 'herb', sow: ['spring', 'summer'], grow: ['spring', 'summer', 'autumn'], ripe: ['spring', 'summer', 'autumn'], days: 2, price: 2, shop: 'hardware_store', perennial: true, again: true,
        look: { t: 'herb', c: ['#4aa05a'], leaf: '#5aaa60' }, pick: { k: 'mint', n: 2 } },
      { id: 'chives', n: 'Chives', word: 'chives', kind: 'herb', sow: ['spring', 'summer'], grow: ['spring', 'summer', 'autumn'], ripe: ['spring', 'summer', 'autumn'], days: 2, price: 2, shop: 'hardware_store', perennial: true, again: true,
        look: { t: 'spike', c: ['#b07ac8'], leaf: '#5aa04a', grass: true }, pick: { k: 'chives', n: 2 } },
      { id: 'parsley', n: 'Flat-leaf parsley', word: 'parsley', kind: 'herb', sow: ['spring', 'summer'], grow: ['spring', 'summer', 'autumn', 'winter'], ripe: ['spring', 'summer', 'autumn'], days: 2, price: 2, shop: 'hardware_store', perennial: true, again: true,
        look: { t: 'herb', c: ['#3a8a3a'], leaf: '#3a8a3a', frilly: true }, pick: { k: 'parsley', n: 2 } },
      { id: 'dill', n: 'Dill', word: 'dill', kind: 'herb', sow: ['spring', 'summer'], grow: ['summer'], ripe: ['summer'], days: 2, price: 2, shop: 'hardware_store', again: true,
        look: { t: 'herb', c: ['#6aa04a'], leaf: '#7ab05a', feathery: true, flower: '#e8d850' }, pick: { k: 'dill', n: 2 } },
      { id: 'thyme', n: 'Thyme', word: 'thyme', pack: 'Thyme plugs', kind: 'herb', sow: ['spring', 'summer', 'autumn'], grow: ['spring', 'summer', 'autumn', 'winter'], ripe: ['spring', 'summer', 'autumn', 'winter'], days: 2, price: 3, shop: 'hardware_store', perennial: true, again: true,
        look: { t: 'herb', c: ['#6a8a5a'], leaf: '#6a8a5a', tiny: true, flower: '#d8b8e0' }, pick: { k: 'thyme', n: 2 } },
      { id: 'rosemary', n: 'Rosemary', word: 'rosemary', pack: 'A rosemary plant', kind: 'herb', sow: ['spring', 'summer', 'autumn'], grow: ['spring', 'summer', 'autumn', 'winter'], ripe: ['spring', 'summer', 'autumn', 'winter'], days: 3, price: 4, shop: 'hardware_store', perennial: true, again: true,
        look: { t: 'spike', c: ['#7a9ac8'], leaf: '#5a7a5a', needles: true }, pick: { k: 'rosemary', n: 2 } },
    ],
    // where the seed packets are sold: added to these stores' sections (data/shop.js stays as it is)
    shops: { florist: "The morning's cut", hardware_store: 'Seeds and twine', farm_stand: 'The farm stand' }, // NATURE: the farm stand sells seed too (a seed's `shops`)
    // NATURE: gardens under glass (a greenhouse, a cold frame you set over a bed): their beds keep growing through the winter,
    // and the cold doesn't finish them
    covered: ['cabin'],
    // each home's garden: which homes it belongs to (scene ids). Where the beds go is in OUTDOOR_SPOTS below (relative to the
    // front door); a bed whose ground isn't right is moved to good ground near the door, and a home with no entry finds its own
    gardens: [
      { id: 'hart', name: 'the garden at the Hart beach house', homes: ['hart_house', 'hart_upstairs'] },
      { id: 'ballet', name: 'the cottage garden', homes: ['ballet_cottage'] },
      { id: 'calloway', name: 'the Calloways\' garden', homes: ['calloway_cottage'] },
      { id: 'model', name: 'the beds by the model house', homes: ['model_house'] },
      { id: 'carriage', name: 'the yard at the carriage house', homes: ['ashby_carriage'] },
      { id: 'grand_dune', name: 'the cutting garden at Grand Dune', homes: ['grand_dune', 'grand_dune_up', 'gd_pool_house'] },
      { id: 'boathouse', name: 'the beds by the boathouse', homes: ['gd_boathouse'] },
      { id: 'glass', name: 'the sculpture lawn', homes: ['glass_house', 'dev_cabana'] },
      { id: 'villa', name: 'the terrace at Villa Sole', homes: ['villa_sole'], style: 'trough' },
      { id: 'halloway', name: 'the terrace at the Halloway house', homes: ['halloway_house'], style: 'trough' },
      { id: 'penthouse', name: 'the penthouse planters on the club terrace', homes: ['dune_penthouse', 'gabriel_flat'], style: 'trough' },
      { id: 'bookshop', name: 'the barrels in the passage by the bookshop', homes: ['luke_room'], style: 'barrel' },
      { id: 'dunn', name: 'the kitchen garden at the farm', homes: ['dunn_farm'] },
      { id: 'delphine', name: 'Delphine\'s cottage garden', homes: ['delphine_saltbox'] },
      { id: 'cabin', name: 'the kitchen and cutting garden at the cabin', homes: ['cabin'], open: true }, // NATURE: nobody's: whoever stays may tend it
    ],
    // what ground each kind of bed may stand on (outdoor ground types)
    ground: { bed: ['lawn', 'grass', 'meadow', 'field'], trough: ['terrace', 'marble', 'path'], barrel: ['grass', 'lawn', 'path', 'gravel', 'terrace'] },
    lines: {
      empty: ['The soil is dark and turned and waiting.', 'An empty bed, raked smooth. It could be anything.'],
      noSeeds: 'Nothing to plant. Rosa\'s Flowers keeps flower seeds and bulbs; the hardware store has vegetables and herbs.',
      notNow: 'The {seed} would only sulk if you planted {it} now. {when}',
      plant: ['You press {seed} into the soil and water {it} in. Now: patience.', 'In {it} go{s}, a finger deep, and a label on a stick: {seed}.', 'You plant {seed} and kneel back on your heels, earth on your knees.'],
      water: ['The can is heavy and the water smells of rain. The soil drinks it.', 'You water everything slowly, the way your grandmother did.', 'Water on dry earth: the best smell there is.'],
      rained: 'The rain is doing it for you today.',
      watered: 'Already watered today.',
      cut: ['You cut an armful, the stems squeaking.', 'Snip, snip: a bunch for the house, and more will come.', 'You cut them early, while it\'s cool, the way you\'re supposed to.'],
      pick: ['Warm from the sun, straight into the basket.', 'You pick what\'s ready and leave the rest to come on.', 'A basket of things you grew. It feels like a small, silly miracle.'],
      over: ['The season\'s turned and {seed} {has} had {its} time. You pull {it} up; the bed is ready for something new.', 'Finished, and that\'s all right. Onto the compost, and the bed is clear.'],
      rest: '{seed}: resting till {season}. It will come back.',
      saved: 'You shake the seed heads into an envelope: a packet of {seed} for next time.',
      grows: { 0: 'Just planted.', 1: 'The first green, barely there.', 2: 'Growing well.', 3: 'Nearly ready.', 4: 'Ready.' },
      ripeFlower: 'In bloom. Ready to cut.', ripeVeg: 'Ready to pick.',
      vase: ['You fill a vase and arrange them, then rearrange them, then leave them exactly as they were.', 'Flowers on the table. The room looks loved.'],
      vaseLook: ['{flowers} in a vase. The room is better for {it}.', '{flowers}, still fresh. Somebody stops to smell them every time they pass.'],
      vaseOld: '{flowers}, past their best now: petals on the table.',
      vaseMood: 'The {flowers} on the table catch the light. Home.',
    },
  },

  shells: {
    // finds lie on sand near the water: 'ocean' finds by the open sea, 'bay' finds (sea glass, oysters) by the bay. Ground types:
    water: { ocean: ['ocean'], bay: ['bay'] }, sand: ['sand'],
    wet: 4, perDay: 7, afterStorm: 8,
    finds: [
      { id: 'jingle', n: 'A jingle shell', where: 'any', rare: 0, look: { t: 'jingle', c: '#f2d690', c2: '#e8b860' }, lines: ['Thin as a fingernail, gold like a coin. A handful of them chime together, which is how they got the name.', 'Mermaid\'s toenails, some people call them.'] },
      { id: 'slipper', n: 'A slipper shell', where: 'any', rare: .05, look: { t: 'slipper', c: '#e8d8c0', c2: '#b8987a' }, lines: ['Turn it over: a little shelf inside, like a slipper waiting by the bed.', 'They stack on one another in the water, a dozen high.'] },
      { id: 'mussel', n: 'A blue mussel', where: 'any', rare: .05, look: { t: 'mussel', c: '#2a3a5a', c2: '#8aa0c8' }, lines: ['Blue-black outside, mother-of-pearl violet within.', 'Still hinged: two halves, open like a book.'] },
      { id: 'quahog', n: 'A quahog shell', where: 'ocean', rare: .12, look: { t: 'clam', c: '#e8e0d4', c2: '#7a4a8a' }, lines: ['A clam as big as your palm, with a stain of purple inside. The first people here made wampum from that purple.', 'Heavy, ridged, warm from the sand.'] },
      { id: 'scallop', n: 'A bay scallop', where: 'bay', rare: .18, look: { t: 'scallop', c: '#e8a080', c2: '#c86a5a' }, lines: ['The fan, the little wings at the hinge, the ribs in rows. Peach and rust and cream.', 'The shell on every sign at every clam shack, and still the prettiest thing on the beach.'] },
      { id: 'razor', n: 'A razor clam', where: 'ocean', rare: .2, look: { t: 'razor', c: '#d8c8b0', c2: '#8a7a6a' }, lines: ['Long and straight as a folded razor, olive and lilac in the light.', 'Dig for the live ones at low tide and they dig faster than you.'] },
      { id: 'moon', n: 'A moon snail', where: 'ocean', rare: .3, look: { t: 'moon', c: '#c8b8b0', c2: '#8a6a7a' }, lines: ['A perfect spiral, smooth as a pearl, a little blue-grey eye at its centre.', 'They plough along under the sand at night. In the morning you find the trails.'] },
      { id: 'oyster', n: 'An oyster shell', where: 'bay', rare: .1, look: { t: 'oyster', c: '#a8a898', c2: '#f2eee4' }, lines: ['Rough as bark outside; inside, the smoothest white there is.', 'The bay was paved with them once. They are coming back.'] },
      { id: 'whelk', n: 'A knobbed whelk', where: 'ocean', rare: .62, storm: true, look: { t: 'whelk', c: '#e8d4b8', c2: '#e8905a' }, lines: ['A whelk the size of your hand, whole, knobbed round the shoulder, orange in its throat.', 'Hold it to your ear. Everyone does. Everyone hears the same thing.'] },
      { id: 'egg_case', n: 'A whelk egg case', where: 'ocean', rare: .35, seasons: ['spring', 'summer'], look: { t: 'egg_case', c: '#d8c8a0', c2: '#b8a070' }, lines: ['A long papery necklace of little discs: a whelk\'s nursery, washed up.', 'Hold a disc to the light and there are tiny shells inside, the size of grains of rice.'] },
      { id: 'mermaid_purse', n: 'A mermaid\'s purse', where: 'ocean', rare: .4, look: { t: 'purse', c: '#3a2a22', c2: '#6a5a4a' }, lines: ['A skate\'s egg case: a black leathery pillow with a curl at each corner.', 'Some child somewhere is being told it\'s a mermaid\'s purse, and believing it.'] },
      { id: 'horseshoe', n: 'A horseshoe crab shell', where: 'bay', rare: .45, seasons: ['spring', 'summer'], look: { t: 'horseshoe', c: '#8a6a40', c2: '#5a4428' }, lines: ['Older than the dinosaurs, and only a moult: the crab has walked on out of it, a size larger.', 'They come up the bay beaches on the spring tides, by moonlight, by the hundred.'] },
      { id: 'sand_dollar', n: 'A sand dollar', where: 'ocean', rare: .8, storm: true, look: { t: 'dollar', c: '#f2eee4', c2: '#c8c0b0' }, lines: ['Bleached white and whole, the five-petalled star on its back.', 'They almost never come in unbroken. This one did.'] },
      // sea glass: worn by the sea, years in the bay
      { id: 'glass_white', n: 'Frosted white sea glass', where: 'bay', glass: true, rare: .02, look: { t: 'glass', c: '#eef2f0', c2: '#ffffff' }, lines: ['Clear once, frosted now, like a breath on a window.', 'Somebody\'s jam jar, or a milk bottle. Twenty years in the tide.'] },
      { id: 'glass_green', n: 'Green sea glass', where: 'bay', glass: true, rare: .05, look: { t: 'glass', c: '#5a9a6a', c2: '#a8d8b0' }, lines: ['Bottle green, worn smooth as soap.', 'A beer bottle thrown off a boat one summer, given back as a jewel.'] },
      { id: 'glass_brown', n: 'Amber sea glass', where: 'bay', glass: true, rare: .06, look: { t: 'glass', c: '#a8642a', c2: '#e8b070' }, lines: ['Brown as old honey when you hold it up.', 'The sea takes the edges off everything, given time.'] },
      { id: 'glass_aqua', n: 'Seafoam sea glass', where: 'bay', glass: true, rare: .4, look: { t: 'glass', c: '#9ad0c8', c2: '#d8f2ec' }, lines: ['Seafoam: the pale green-blue of old Coca-Cola bottles. Collectors would be pleased.', 'The colour of the water off the jetty on a still morning.'] },
      { id: 'glass_cobalt', n: 'Cobalt sea glass', where: 'bay', glass: true, rare: .72, storm: true, look: { t: 'glass', c: '#2a4ab0', c2: '#7a98e8' }, lines: ['Cobalt blue: a medicine bottle, or a jar of face cream, from your grandmother\'s day.', 'You hold it up to the sky and it is bluer than the sky.'] },
      { id: 'glass_red', n: 'Red sea glass', where: 'bay', glass: true, rare: .93, storm: true, look: { t: 'glass', c: '#b8202e', c2: '#f08080' }, lines: ['Red. One piece in thousands: a ship\'s lantern, maybe, or a tail light from a long-gone car.', 'Collectors spend their lives looking for this. You found it before breakfast.'] },
      { id: 'sea_pottery', n: 'A piece of sea pottery', where: 'bay', glass: true, rare: .55, look: { t: 'pottery', c: '#f4f0e6', c2: '#3a5a9a' }, lines: ['A shard of blue-and-white china, the pattern half worn away: a willow, a bridge, two birds.', 'Someone\'s good plate, broken a hundred years ago. You will never know whose.'] },
    ],
    lines: {
      glint: 'Something glinting in the sand', glintGlass: 'A gleam at the tideline',
      take: ['You crouch and brush the sand off it.', 'Into your pocket it goes.', 'You turn it over in your fingers, then keep it.'],
      again: 'Another {n}. You know this one now.',
      first: 'New in your collection',
      storm: 'The storm has left the beach strewn with things.',
      dish: 'A dish of shells on the table: your summers, in a bowl.',
      dishLook: ['Your shells in a dish: {list}. Each one a morning on the beach.', 'Jingle shells, sea glass, a scallop. You know where you found every one.'],
    },
  },

  fishing: {
    // any dock or boardwalk tile at the water's edge will do; the spots are spread out along them (`apart` tiles at least)
    docks: ['dock', 'boardwalk'], water: ['bay', 'ocean'], apart: 6, most: 9,
    fish: [
      { id: 'snapper', n: 'A snapper blue', k: 'bluefish', seasons: ['summer', 'autumn'], hours: ['day', 'dusk'], w: [.3, .9], rare: 0, look: { c: '#5a7a9a', c2: '#c8d4e0', shape: 'slim' }, lines: ['A baby bluefish, all teeth and temper, no longer than your hand.', 'Every child on the East End caught their first fish like this, off a dock in August.'] },
      { id: 'porgy', n: 'A porgy', k: 'porgy', seasons: ['summer', 'autumn'], hours: ['day'], w: [.6, 1.8], rare: .05, look: { c: '#b8b0a8', c2: '#e8e2dc', shape: 'deep', blush: '#c8a0a0' }, lines: ['Scup, the old-timers call it: silver and pink, round as a saucer.', 'Bony, they say. Sweet, they also say.'] },
      { id: 'fluke', n: 'A fluke', k: 'fluke', seasons: ['summer'], hours: ['day'], w: [1.2, 5], rare: .15, look: { c: '#8a7a5a', c2: '#e8e0d0', shape: 'flat', spots: '#5a4a32' }, lines: ['Flat as a plate, both eyes on one side, the colour of the sand it hides in.', 'Summer flounder. Gabriel would make it into something with lime and a long French name.'] },
      { id: 'blue', n: 'A bluefish', k: 'bluefish', seasons: ['summer', 'autumn'], hours: ['dawn', 'dusk'], w: [2, 9], rare: .25, look: { c: '#3a6a8a', c2: '#d8e0e8', shape: 'long' }, lines: ['A proper blue: it fought all the way to the dock and is still furious about it.', 'Smoke it, says everyone over sixty. Smoke it with a little brown sugar.'] },
      { id: 'striper', n: 'A striped bass', k: 'bass', seasons: ['spring', 'summer', 'autumn'], hours: ['dawn', 'dusk', 'night'], w: [3, 18], rare: .4, look: { c: '#8a9aa8', c2: '#f0f0ea', shape: 'long', stripes: '#3a4a5a' }, lines: ['A striper: silver, seven dark pinstripes nose to tail. The fish everyone here wants.', 'You stand on the dock with your arms out like the men in the photographs at Dot\'s.'] },
      { id: 'sea_bass', n: 'A black sea bass', k: 'seabass', seasons: ['spring', 'summer'], hours: ['day'], w: [1, 4], rare: .2, look: { c: '#2a2a32', c2: '#5a6070', shape: 'deep', fin: '#4a6aa8' }, lines: ['Inky black, a blue sheen on the fins, a big serious mouth.', 'The best fish in the sea to eat, said the man at the bait shop, and he would know.'] },
      { id: 'weakfish', n: 'A weakfish', k: 'weakfish', seasons: ['spring', 'summer'], hours: ['dusk', 'night'], w: [1, 6], rare: .3, look: { c: '#7a8a7a', c2: '#e8e8d8', shape: 'long', spots: '#6a5a8a', fin: '#d8b050' }, lines: ['Speckled purple and gold, with a soft mouth that tears if you hurry. So you didn\'t.', 'They come in on the evening tide, and go out again with it.'] },
      { id: 'tautog', n: 'A blackfish', k: 'tautog', seasons: ['spring', 'autumn'], hours: ['day'], w: [1.5, 8], rare: .35, look: { c: '#3a3a2e', c2: '#6a6a58', shape: 'deep', mottle: true }, lines: ['Tautog: a stubborn, thick-lipped thing that lives on the pilings and eats crabs whole.', 'They bite when the leaves turn. Everybody\'s grandfather says so.'] },
      { id: 'mackerel', n: 'An Atlantic mackerel', k: 'mackerel', seasons: ['spring'], hours: ['dawn', 'day'], w: [.6, 1.6], rare: .1, look: { c: '#2a6a6a', c2: '#e8f0ee', shape: 'slim', bars: '#1a3a3a' }, lines: ['Tiger-striped green and black over silver, shimmering like oil on water.', 'They come through in the spring in great shoals, and then they\'re gone.'] },
      { id: 'flounder', n: 'A winter flounder', k: 'flounder', seasons: ['winter', 'spring'], hours: ['day'], w: [.6, 2.5], rare: .1, look: { c: '#6a5a44', c2: '#f2eee4', shape: 'flat', spots: '#4a3a2a' }, lines: ['A blackback, up out of the cold mud of the harbour bottom.', 'Fried in butter, said with a sigh by everyone who has had it.'] },
      { id: 'cod', n: 'A codling', k: 'cod', seasons: ['winter'], hours: ['day', 'dusk'], w: [1.5, 6], rare: .5, look: { c: '#8a7a50', c2: '#e8e2c8', shape: 'long', spots: '#6a5a3a', barbel: true }, lines: ['A young cod, come in close with the cold. Spotted like a trout, with a little beard.', 'Your fingers are numb and you don\'t care at all.'] },
      { id: 'crab', n: 'A blue crab', k: 'crab', seasons: ['summer', 'autumn'], hours: ['dawn', 'day', 'dusk', 'night'], w: [.3, .9], rare: .12, crab: true, look: { c: '#4a7aa8', c2: '#e8f0f4', claw: '#3a6ad0' }, lines: ['Not a fish at all: a blue crab, clinging to the bait out of pure greed. Bright blue claws, a temper to match.', 'Beautiful swimmers, the Latin name means. It is waving at you, and not kindly.'] },
      { id: 'sea_robin', n: 'A sea robin', k: null, seasons: ['summer'], hours: ['day', 'dusk'], w: [.4, 1.5], rare: .45, release: true, look: { c: '#a8704a', c2: '#f2dcc0', shape: 'robin', wing: '#5a8ab0' }, lines: ['A sea robin: wings like a butterfly, little legs to walk the bottom, and it croaks at you. Actually croaks.', 'You let it go. It deserves a better story than a frying pan.'] },
    ],
    lines: {
      spot: 'A good place to fish', look: 'A bait bucket and a rod rest at the edge of the dock.',
      start: ['You bait the hook and let the line hang a moment.', 'The water slaps the pilings. A good place to stand for an hour.'],
      cast: 'Hold and let go to cast (tap, or E)', wait: 'Waiting… the float rides the swell', nibble: 'A nibble… wait for it',
      bite: 'A bite! Now!', early: ['Too soon: it nosed the bait and drifted off.', 'Nothing yet. Patience.'], late: ['It took the bait and slipped away. They do that.', 'Gone. The line goes slack and you laugh.'],
      reel: 'Reeling in…', keep: 'Keep it for the kitchen', free: 'Let it go', stop: 'Reel in and stop',
      kept: 'Into the basket for the kitchen.', freed: ['You slip it back. It hangs in the water a second, then it\'s gone.', 'Back it goes, with a flick of its tail.'],
      dark: 'It\'s too dark to see the float. Another time.', cold: 'The water\'s iron-grey and the fish have gone deep, but you try anyway.',
      none: 'Nothing\'s biting. The water is beautiful anyway.',
    },
  },

  cooking: {
    ingredients: {
      radish: { n: 'Radishes', g: 'garden', s: 'round', c: '#d8405a', f: '#fbf4f0', z: .55 },
      kale: { n: 'Kale', g: 'garden', s: 'leaf', c: '#3a5a4a', f: '#5a7a6a' },
      pumpkin: { n: 'A pumpkin', g: 'garden', s: 'round', c: '#e8862a', f: '#f2a850', z: 1.3 },
      thyme: { n: 'Thyme', g: 'garden', s: 'herb', c: '#6a8a5a' },
      rosemary: { n: 'Rosemary', g: 'garden', s: 'herb', c: '#5a7a5a' },
      // what you catch off the dock: only in your basket
      bluefish: { n: 'Bluefish', g: 'catch', s: 'fish', c: '#3a6a8a', f: '#e8d8d0' },
      porgy: { n: 'A porgy', g: 'catch', s: 'fish', c: '#b8b0a8', f: '#f6f0ea' },
      fluke: { n: 'A fluke', g: 'catch', s: 'fish', c: '#8a7a5a', f: '#fbf6ee' },
      seabass: { n: 'A black sea bass', g: 'catch', s: 'fish', c: '#2a2a32', f: '#fbf6f0' },
      weakfish: { n: 'A weakfish', g: 'catch', s: 'fish', c: '#7a8a7a', f: '#f6f0e8' },
      tautog: { n: 'A blackfish', g: 'catch', s: 'fish', c: '#3a3a2e', f: '#f6f0ea' },
      mackerel: { n: 'A mackerel', g: 'catch', s: 'fish', c: '#2a6a6a', f: '#e8d0c8' },
      flounder: { n: 'A flounder', g: 'catch', s: 'fish', c: '#6a5a44', f: '#fbf6ee' },
      cod: { n: 'A codling', g: 'catch', s: 'fish', c: '#8a7a50', f: '#fbf8f2' },
      crab: { n: 'A blue crab', g: 'catch', s: 'shell', c: '#4a7aa8', f: '#f2dcc8', boiled: '#e8603a' },
    },
    recipes: [
      { id: 'catch_of_day', plate: { style: 'fillet', c: '#f0e2c8', skin: '#8a9aa8', butter: true, herb: '#3a8a3a' }, n: 'The catch of the day in brown butter', cu: 'From the dock', food: 50,
        desc: 'Whatever bit this morning, in foaming butter with lemon and herbs. Fish you caught yourself tastes of the dock.',
        need: [{ k: ['porgy', 'fluke', 'seabass', 'weakfish', 'tautog', 'flounder', 'cod', 'mackerel', 'bluefish'], cook: 'fried' }, { k: 'butter' }, { k: 'lemon', cut: 'sliced' }, { k: ['parsley', 'thyme', 'dill', 'chives'], cut: 'fine' }],
        steps: [['Fry your fish in the pan', [0]], ['Butter, a slice of lemon', [1, 2]], ['Chop a herb fine over it', [3]]] },
      { id: 'crab_cakes', plate: { style: 'trio', c: '#d8a060' }, n: 'Blue crab cakes', cu: 'From the dock', food: 45, desc: 'Sweet crab, a little mayonnaise, fried golden. Lemon on the side.',
        need: [{ k: 'crab', cut: 'diced', cook: 'fried' }, { k: 'mayonnaise' }, { k: 'lemon', cut: 'sliced' }],
        steps: [['Dice the crab', [{ k: 'crab', cut: 'diced' }]], ['Fry it golden', [0]], ['Mayonnaise and lemon', [1, 2]]] },
      { id: 'porgy_roast', plate: { style: 'roast', c: '#d8b088' }, n: 'Whole roast porgy with thyme', cu: 'From the dock', food: 55, desc: 'Roasted whole on potatoes with thyme and lemon. Mind the bones.',
        need: [{ k: ['porgy', 'seabass', 'bass'], cook: 'baked' }, { k: 'thyme' }, { k: 'lemon', cut: 'sliced' }, { k: 'potato', cook: 'baked' }],
        steps: [['The fish and the potatoes into the oven', [{ k: ['porgy', 'seabass', 'bass'], in: 'oven' }, { k: 'potato', in: 'oven' }]], ['Roast them', [0, 3]], ['Thyme and lemon', [1, 2]]] },
      { id: 'pumpkin_soup', plate: { style: 'soup', c: '#e8962a', bits: ['#f2c070', '#f8f0e0'] }, n: 'Pumpkin soup', cu: 'The garden', food: 45, desc: 'Velvet-orange, a swirl of cream. October in a bowl.',
        need: [{ k: 'pumpkin', cut: 'diced', cook: 'boiled' }, { k: 'onion', cut: 'diced', cook: 'boiled' }, { k: 'cream' }],
        steps: [['Dice the pumpkin and the onion', [{ k: 'pumpkin', cut: 'diced' }, { k: 'onion', cut: 'diced' }]], ['Boil them soft', [0, 1]], ['A swirl of cream', [2]]] },
      { id: 'kale_salad', plate: { style: 'salad', leaves: '#3a5a4a', shavings: true, drizzle: 'rgba(224,208,112,.8)' }, n: 'Kale with lemon and parmesan', cu: 'The garden', food: 25, desc: 'Ribbons of dark kale, rubbed with dressing till it softens. Virtuous, and good anyway.',
        need: [{ k: 'kale', cut: 'fine' }, { k: 'parmesan', cut: 'fine' }, { k: 'vinaigrette' }], steps: [['Chop the kale fine', [0]], ['Grate the parmesan', [1]], ['Whisk oil and lemon to a dressing', [2]]] },
      { id: 'radishes', plate: { style: 'toast', top: '#e0405a', side: true }, n: 'Radishes, butter and salt', cu: 'The garden', food: 20, desc: 'The French way: sliced radishes on buttered bread. From the garden to the plate in ten minutes.',
        need: [{ k: 'radish', cut: 'sliced' }, { k: 'butter' }, { k: 'bread', cut: 'sliced' }], steps: [['Slice the bread and the radishes', [0, 2]], ['Butter, a lot of it', [1]]] },
      { id: 'pesto', plate: { style: 'pasta', c: '#f2e2a0', sauce: '#5a9a3a', leaves: '#3e8a3a', cheese: true }, n: 'Linguine with pesto', cu: 'The garden', food: 55, desc: 'Basil from the garden, garlic, parmesan and oil, chopped fine and tossed through hot linguine.',
        need: [{ k: 'linguine', cook: 'boiled' }, { k: 'basil', cut: 'fine' }, { k: 'garlic', cut: 'fine' }, { k: 'parmesan', cut: 'fine' }, { k: 'oil' }],
        steps: [['Chop the basil and the garlic fine', [1, 2]], ['Grate the parmesan', [3]], ['Boil the linguine', [0]], ['Olive oil over everything', [4]]] },
      // ---- recipes people give you (taught: they appear once you have the card) ----
      { id: 'gran_blueberry_pie', taught: true, plate: { style: 'pie', fill: '#3a3a7a' }, n: 'Gran Dunn\'s blueberry pie', cu: 'Sweet things', food: 45, desc: 'Ada\'s, from her mother\'s card: a lot of blueberries, a little sugar, a crust you don\'t fuss over.',
        need: [{ k: 'pie', fill: ['blueberries'], cook: 'baked' }], steps: [['Knead flour and butter to a pastry', [{ k: ['dough', 'pie'] }]], ['Fill it with blueberries on the board', [{ k: 'pie', fill: ['blueberries'] }]], ['Bake it', [0]]] },
      { id: 'shortcake', taught: true, plate: { style: 'pavlova', berries: '#d8283a' }, n: 'Ellen\'s strawberry shortcake', cu: 'Sweet things', food: 35, desc: 'A biscuit of baked pastry, sliced strawberries, a cloud of cream. The Dunns\' Fourth of July.',
        need: [{ k: 'dough', cook: 'baked' }, { k: 'strawberries', cut: 'sliced' }, { k: 'cream', cut: 'whipped' }], steps: [['Knead a pastry and bake it', [0]], ['Slice the strawberries', [1]], ['Whip the cream', [2]]] },
      { id: 'corn_chowder', taught: true, plate: { style: 'soup', c: '#f2e2b0', bits: ['#f2d24a', '#d86a6a', '#f6f0e0'] }, n: 'Dot\'s corn chowder', cu: 'From the sea', food: 55, desc: 'Sweet corn, potatoes, bacon and cream. Dot says the secret is the bacon. Dot says that about everything.',
        need: [{ k: 'corn', cook: 'boiled' }, { k: 'potato', cut: 'diced', cook: 'boiled' }, { k: 'bacon', cook: 'fried' }, { k: 'cream' }],
        steps: [['Dice the potatoes', [{ k: 'potato', cut: 'diced' }]], ['Boil them with the corn', [0, 1]], ['Fry the bacon', [2]], ['Cream over everything', [3]]] },
      { id: 'pierogi', taught: true, plate: { style: 'trio', c: '#f2e2c0' }, n: 'Tomasz\'s pierogi', cu: 'Sunday lunch', food: 55, desc: 'Boiled dumplings stuffed with potato, fried onions and butter over the top. His grandmother\'s, in Kraków.',
        need: [{ k: 'dough', cook: 'boiled' }, { k: 'potato', cook: 'boiled' }, { k: 'onion', cut: 'diced', cook: 'fried' }, { k: 'butter' }],
        steps: [['Knead a dough and boil it with the potatoes', [0, 1]], ['Dice an onion and fry it', [2]], ['Butter over the top', [3]]] },
      { id: 'fluke_crudo', taught: true, plate: { style: 'tartare', c: '#f6ece0', top: '#5aa04a' }, n: 'Gabriel\'s fluke crudo', cu: 'From the dock', food: 30, desc: 'Fluke sliced thin as paper, lime, olive oil, chives. "Do nothing to it," he says. "That is the whole recipe."',
        need: [{ k: 'fluke', cut: 'sliced' }, { k: 'lime', cut: 'sliced' }, { k: 'oil' }, { k: 'chives', cut: 'fine' }], steps: [['Slice the fluke thin', [0]], ['Lime and olive oil', [1, 2]], ['Chives, chopped fine', [3]]] },
      { id: 'bluefish_pate', taught: true, plate: { style: 'dip', c: '#d8c8b0' }, n: 'Walt\'s smoked bluefish pâté', cu: 'From the dock', food: 30, desc: 'Bluefish baked low and slow, mashed with cream, lemon and dill. On crackers, on the porch.',
        need: [{ k: 'bluefish', cook: 'baked' }, { k: 'cream' }, { k: 'lemon', cut: 'sliced' }, { k: 'dill', cut: 'fine' }], steps: [['Bake the bluefish', [0]], ['Cream and lemon', [1, 2]], ['Dill, chopped fine', [3]]] },
      { id: 'blueberry_muffins', taught: true, plate: { style: 'cookies' }, n: 'Grace\'s blueberry muffins', cu: 'Breakfast', food: 30, desc: 'For the church coffee hour: a batter, a fistful of blueberries, a hot oven.',
        need: [{ k: 'batter', cook: 'baked' }, { k: 'blueberries' }], steps: [['Whisk flour, eggs and milk to a batter', [{ k: 'batter' }]], ['Bake it', [0]], ['Blueberries in', [1]]] },
    ],
    // what the larder's own shelf (your basket) calls what you grew, where the ingredient's own name is someone else's
    basketNames: { tomato: 'Your tomatoes', potato: 'Your potatoes', corn: 'Your sweet corn', lettuce: 'Your lettuce' },
    // who will give you a recipe, and how they say it ({name} is you)
    teach: {
      ada: { recipes: ['gran_blueberry_pie'], min: 10, ask: 'Ask for her blueberry pie recipe', yes: ['My mother\'s card. Don\'t you go fussing with the crust, {name}. Cold butter, warm hands, and leave it be.', 'Here. Copy it out in your own hand; it sticks better that way.'], no: ['Ha! Ask me again when I know you a little better, dear.'], already: ['You\'ve got it already. Now go and make it.'] },
      ellen: { recipes: ['shortcake'], min: 10, ask: 'Ask for the shortcake recipe', yes: ['Strawberries from the patch, cream from the Hendersons, and don\'t be stingy. That\'s it.'], no: ['Maybe once you\'ve helped pick a row or two.'], already: ['You know it! Did it come out?'] },
      dot: { recipes: ['corn_chowder'], min: 5, ask: 'Ask Dot for the chowder recipe', yes: ['Forty years I\'ve made that chowder. Fine. The secret\'s the bacon. Don\'t tell a soul, hon.', 'You want my chowder? Pull up a stool. You\'ll need a pencil.'], no: ['Hon, I don\'t give that out to just anybody. Come in more often.'], already: ['You\'ve got it, hon. Now it\'s your secret too.'] },
      tomasz: { recipes: ['pierogi'], min: 8, ask: 'Ask how he makes the pierogi', yes: ['My grandmother\'s. The dough must be soft like an earlobe. You laugh, but it is true.'], no: ['Come to the truck a few more times. Then I tell you.'], already: ['You have it already. Make them for someone you love.'] },
      gabriel: { recipes: ['fluke_crudo'], min: 20, ask: 'Ask Gabriel for a recipe', yes: ['Fluke, lime, oil, chives. Do nothing to it. Nothing. That is the recipe. Most people cannot do nothing.'], no: ['I do not give recipes. Perhaps one day. Perhaps.'], already: ['I told you already. Nothing. Do nothing to it.'] },
      walt: { recipes: ['bluefish_pate'], min: 8, ask: 'Ask Walt about his bluefish pâté', yes: ['Catch a blue, bake it low, mash it with cream and dill. Eat it on the porch with somebody who doesn\'t talk much.'], no: ['Catch me a bluefish first.'], already: ['You got it. Now go catch a blue.'] },
      grace: { recipes: ['blueberry_muffins'], min: 6, ask: 'Ask Grace for her muffin recipe', yes: ['For the coffee hour! Of course. Bring a dozen on Sunday and we\'ll call it even.'], no: ['Oh, come along to church one Sunday and I\'ll write it out for you.'], already: ['You have it, dear. I hope they rose for you.'] },
    },
    lines: {
      learned: 'A new card in your recipe box: {n}.', box: 'Your recipe box', taught: 'From {who}',
      own: { garden: 'with {what} from your own garden', catch: 'with a fish you caught yourself', both: 'from your garden and the dock', water: 'with what you dug and gathered from the water yourself' },
    },
  },

  festival: {
    name: 'The Sag Harbor Summer Fair', short: 'the Summer Fair',
    season: 'summer', day: 6, from: 10, to: 17.5, // a Saturday: stalls on the green all day, the White Party at Grand Dune after
    // at named places: the fair where the town's green is (the first of these that exists), the sandcastles on the beach,
    // the race off the marina. Stalls stand on free lawn near the place's spots; the crowd stands round them
    place: ['village_green', 'main_street'], green: ['lawn', 'grass'],
    stalls: [['pie', 'Pie contest'], ['lemonade', 'Lemonade'], ['flowers', 'Flowers & seedlings'], ['jam', 'Jams & honey'], ['games', 'Ring toss'], ['ice', 'Ice cream']],
    pie: { at: 13, judge: 'margaret', judgeAlt: 'ada',
      entrants: [['ada', 'Ada Dunn', 'blueberry pie', .78], ['dot', 'Dot', 'cherry pie', .74], ['ellen', 'Ellen Dunn', 'apple pie', .7], ['grace', 'Grace Calloway', 'peach pie', .64], ['kamala', 'Kamala Malhotra', 'mango and cardamom pie', .68], ['tomasz', 'Tomasz', 'plum pie', .62]] },
    sand: { at: 15, place: 'beach', judge: 'kai', judgeAlt: 'mateo',
      entrants: [['milo', 'Milo Moreau'], ['madison', 'Madison Lin'], ['kenji', 'Kenji Park'], ['bonnie', 'Bonnie Pruitt'], ['jonah', 'Jonah Pell']] },
    race: { at: 16.5, place: 'marina', watchFrom: ['wharf', 'marina'], judge: 'delacroix',
      sailors: [['theo', '#f4f0e6', 7], ['hunter', '#c8283a', 5], ['charlie', '#2a4a8a', 4], ['kai', '#f2c040', 6], ['lacey', '#3a8a5a', 3], ['nick', '#e8862a', 5]] },
    prizes: { at: 17 },
    ribbons: { 1: ['First', '#2a4ab0'], 2: ['Second', '#c8283a'], 3: ['Third', '#f4f0e6'], 4: ['Highly commended', '#3a8a5a'] },
    lines: {
      note: 'The Sag Harbor Summer Fair is on the green tomorrow, ten till half past five. Bring a pie for the contest at one (any pie, honestly baked), build a sandcastle on Main Beach before three, and come and watch the dinghy race off the marina at half past four. Prizes at five.\nWe do hope to see you.\n— Grace Calloway, for the Fair committee',
      noteFrom: 'grace',
      diary: 'The Summer Fair on the green', diaryHow: 'Pies at 1 · sandcastles at 3 · the dinghy race at 4:30 · prizes at 5',
      arrive: ['The fair! Bunting, a brass band somewhere, the smell of kettle corn.', 'Half the town is on the green, and the other half is on its way.'],
      pieEnter: 'Enter a pie in the contest', pieNone: 'You\'d need a pie: any pie you\'ve baked yourself. The kitchen at home will do.', pieIn: 'Your {pie} is on the table with the others, a card with your name tucked under the dish.',
      pieJudge: ['{judge} takes a forkful of each, very slowly, and gives nothing away.', 'The judging. Nobody breathes.'],
      sandPlot: 'Your sandcastle plot', sandHow: 'Tap the sand to build. Choose a piece below.', sandDone: 'You stand back and look at it. It\'s yours, and it\'s marvellous.',
      sandJudge: ['{judge} walks along the row of castles with a clipboard, nodding.', 'The tide is coming in. The judging had better be quick.'],
      raceWatch: 'Watch the dinghy race', raceFeel: 'Sail in the race yourself', raceStart: 'A gun from the committee boat, and they\'re off.',
      prize: ['{judge} pins the {ribbon} rosette on {who}. Applause, and someone whistles.', 'A rosette for {who}: {ribbon}. Their face!'],
      youWon: ['{name}! First prize! Everyone\'s clapping, and you have a blue rosette pinned to you.', 'You won. You actually won.'],
      youPlaced: 'A {ribbon} rosette for you. You pin it on yourself, a little proud.',
      later: 'The results from the fair are in.',
      cancel: 'Two days of this weather, and the tents would blow to Connecticut. The Summer Fair will have to wait till next summer. Keep your pie recipe warm.\n— Grace Calloway, for the Fair committee',
      off: 'With the weather what it is, the Summer Fair is put off till tomorrow: same hours, same green, same pies.\n— Grace Calloway, for the Fair committee',
      remember: { pie: ['Your {what} won at the fair, {name}! I still think about that crust.', 'The pie champion! The whole town\'s talking about your {what}.', 'Blue ribbon for pies. Not bad, {name}. Not bad at all.'],
        sand: ['That sandcastle of yours! The judges couldn\'t stop talking about the moat.', 'First prize for a sandcastle. I saw it before the tide got it. Magnificent.'],
        race: ['You won the dinghy race! Out on the water you looked like you\'d been born in a boat.', 'First across the line at the fair. Everyone saw.'],
        old: ['You\'re the one who won at the Summer Fair. People remember these things here.', 'Still the champion, {name}?'] },
    },
  },
};
