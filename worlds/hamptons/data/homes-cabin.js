// NATURE: the cabin at Cedar Pond. Nobody's: anyone may come and stay (engine/sim/nature.js keeps the honour box, the
// guest book and who's staying). One great open room under the beams along the pond side: the fieldstone hearth and the
// reading nook at one end, the long farmhouse table in the middle, the country kitchen at the other (a cookstove, a sink
// under the window, jars, a butter churn, herbs drying from the beams) and the craft bench under its window. Below: a
// bunk room, the hall with the boots and the guest book, a big bedroom with two beds, the bathroom with a claw-foot tub,
// and the pantry. Patchwork quilts on every bed. Every bed is a spare bed.
import { plan } from '../../../engine/world/plan.js';
import { F, Wd } from './homes-core.js';

const Q = ['#c86a5a', '#e8c070', '#6a8ab0', '#f2e8d8', '#7a9a6a', '#d8a8b8']; // the quilts' calicos
const bed = (id, x, y, o = {}) => F('bed', x, y, 2, 3, { id, spare: true, frame: 'iron', wood: 'pine', c: '#fbf6ec', pattern: 'floral', ...o });

export default [{
  id: 'cabin', name: 'The cabin at Cedar Pond', floor: 'pine', cap: '#3a2a20', wall: { paper: 'boards', c: '#c8a478' }, curtain: '#e8dcc4', floorColor: {},
  ...plan({ w: 34, h: 19,
    rooms: [
      { name: 'The great room', x: 1, y: 2, w: 32, h: 8, wall: { paper: 'boards', c: '#c49c6c' } },
      { name: 'The bunk room', x: 1, y: 12, w: 8, h: 6, wall: { paper: 'boards', c: '#d0b088' } },
      { name: 'The hall', x: 10, y: 12, w: 4, h: 6, floor: 'flag', wall: { paper: 'boards', c: '#bf986a' } },
      { name: 'The big bedroom', x: 15, y: 12, w: 8, h: 6, wall: { paper: 'floral', c: '#efe4d0', c2: '#a8b890' } },
      { name: 'The bathroom', x: 24, y: 12, w: 4, h: 6, floor: 'tile', wall: { paper: 'shiplap', c: '#eef0e8' } },
      { name: 'The pantry', x: 29, y: 12, w: 4, h: 6, wall: { paper: 'boards', c: '#d8bc90' } },
    ],
    doorsV: [[4, 10], [11, 10], [12, 10], [18, 10], [25, 10], [30, 10]],
    windows: [[2, 1], [9, 1], [14, 1], [19, 1], [24, 1], [29, 1]], exits: { A: [[11, 18], [12, 18]] } }),
  furniture: [
    // ---- the great room: the hearth and the reading nook ----
    F('window_seat', 1, 2, 2, 1, { id: 'cabin_window_seat', facing: 'down', name: 'The window seat', desc: 'Under the window over the pond: a patchwork quilt, two cushions, a book of pressed flowers somebody left. On a still morning the mist comes right up to the glass.',
      acts: [{ t: 'Curl up and watch the pond', time: 30, mood: 9, say: ['The pond, the pines upside down in it, a heron standing on one leg in the reeds for so long you stop believing it is real. Then it moves.', 'Rain on the pond: every drop a ring, every ring spreading into the next. You could watch it for a year.'] }] }),
    F('bookshelf', 3, 2, 1, 1, { wood: 'pine', h: 34, name: 'The cabin\'s books', desc: 'Field guides with the corners turned down, Thoreau with someone\'s notes in the margin, a stack of detective novels swollen by damp, and a guest book.',
      acts: [{ t: 'Take down a field guide', time: 20, mood: 4, say: ['Birds of the Northeast, a hundred ticks in pencil and dates beside them going back to 1971. Someone saw a scarlet tanager here on June 3rd and underlined it twice.'] }] }),
    F('fireplace', 5, 2, 3, 1, { stone: true, things: ['jam_jars', 'candles_bees', 'bread'], name: 'The hearth', desc: 'A fieldstone hearth wide enough to stand in, an oak beam for a mantel, an iron crane with the kettle on it. In winter the fire never quite goes out.' }),
    F('log_basket', 8, 2, 1, 1, { name: 'The log basket', desc: 'Split oak and birch for the fire. Bring more from the woodpile.' }),
    F('rug', 3, 4, 6, 4, { pattern: 'persian', c: '#b8584a', c2: '#e8c890' }),
    F('armchair', 3, 5, 1, 1, { id: 'cabin_hearth_chair', c: '#8a5a3a', cushion: '#e8c070', facing: 'right', name: 'The reading chair', desc: 'Leather gone soft as a glove, a quilt over the arm, the best seat by the fire.' }),
    F('coffee_table', 5, 5, 2, 1, { wood: 'pine', things: ['books_stack', 'mug', 'candles'] }),
    F('armchair', 8, 5, 1, 1, { c: '#7a8a6a', cushion: '#f2e8d8', facing: 'left', name: 'A chair by the fire', desc: 'Green corduroy, worn pale on the arms.' }),
    F('sofa', 4, 7, 4, 1, { id: 'cabin_sofa', c: '#a87a5a', cushions: ['#c86a5a', '#e8c070'], throw: '#6a8ab0', facing: 'up', name: 'The old sofa', desc: 'Long enough to sleep on, and people have. A patchwork throw and a cushion embroidered GONE FISHING.' }),
    F('reed_basket', 1, 5, 1, 1, { fill: 'pinecones', name: 'A basket of pinecones', desc: 'For starting the fire. They crackle and smell of Christmas.' }),
    F('floor_lamp', 1, 7), F('side_table', 2, 7, 1, 1, { wood: 'pine', things: ['pressed_book', 'teacup'] }),
    F('lantern', 9, 7, 1, 1),
    // ---- the craft bench, under its window ----
    F('craft_bench', 9, 2, 3, 1, { id: 'cabin_craft_bench', name: 'The craft bench', desc: 'A workbench under a pegboard of tools: a flower press, sea glass in a jar, twine, a half-made wreath. Whatever you find out there can become something here.' }),
    // ---- the long farmhouse table ----
    F('rug', 12, 4, 9, 4, { c: '#d8c8a8', c2: '#8a6a4a' }),
    F('plant', 13, 2, 1, 1, { kind: 'fern' }),
    F('console', 15, 2, 3, 1, { wood: 'pine', things: ['bread', 'jam_jars', 'honey'], name: 'The dresser', desc: 'A pine dresser: bread under a cloth, honey from the hives, jam in jars with handwritten labels, a stack of blue-and-white plates.' }),
    F('plant', 20, 2, 1, 1, { kind: 'palm' }),
    F('bench', 13, 4, 3, 1, { id: 'cabin_bench_1', wood: 'pine', velvet: '#c8a878', facing: 'down' }), F('bench', 17, 4, 3, 1, { id: 'cabin_bench_2', wood: 'pine', velvet: '#c8a878', facing: 'down' }),
    F('dining_table', 13, 5, 7, 2, { id: 'cabin_table', wood: 'pine', things: ['bread', 'candles', 'herb_bunch', 'jam_jars'], name: 'The long table', desc: 'Pine planks scrubbed white, long enough for twelve, a jar of whatever is flowering in the meadow down the middle. Initials are carved under the edge where you can feel them but not see them.' }),
    F('armchair', 12, 5, 1, 1, { id: 'cabin_table_head', c: '#a87a5a', cushion: '#c86a5a', facing: 'right' }), F('armchair', 20, 5, 1, 1, { id: 'cabin_table_foot', c: '#a87a5a', cushion: '#c86a5a', facing: 'left' }),
    F('bench', 13, 7, 3, 1, { id: 'cabin_bench_3', wood: 'pine', velvet: '#c8a878', facing: 'up' }), F('bench', 17, 7, 3, 1, { id: 'cabin_bench_4', wood: 'pine', velvet: '#c8a878', facing: 'up' }),
    F('pendant', 14, 5), F('pendant', 18, 5),
    // ---- the country kitchen ----
    F('counter', 21, 2, 3, 1, { c: '#d8c8a8', top: '#b88a5a', things: ['bread', 'herb_bunch', 'eggs'], name: 'The kitchen counter', desc: 'Butcher block, scored by forty years of knives, a crock of wooden spoons, a bowl of eggs.' }),
    F('basin', 24, 2, 1, 1, { c: '#e8e2d4', things: ['glass'], name: 'The sink', desc: 'A deep stone sink under the window. You wash the dishes looking at the pond.' }),
    F('counter', 25, 2, 2, 1, { c: '#d8c8a8', top: '#b88a5a', things: ['pickles', 'jam_jars'] }),
    F('wood_stove', 27, 2, 2, 1, { id: 'cabin_stove', name: 'The cookstove', desc: 'A black cast-iron range, a kettle always on the plate. It cooks everything slowly and better.' }),
    F('fridge', 30, 2, 1, 1, { c: '#e8e2cc', name: 'The icebox', desc: 'An old enamel fridge that hums to itself. Butter, milk from the farm, whatever you caught.' }),
    F('shelves', 31, 2, 2, 1, { goods: 'pantry', wood: 'pine', name: 'Jars on the shelves', desc: 'Beach plum jam, bread-and-butter pickles, dried mint in a coffee can, honey in every jar the house owns.' }),
    F('table', 23, 5, 3, 1, { wood: 'pine', things: ['herb_bunch', 'bread', 'eggs'], name: 'The worktable', desc: 'Flour in the grain of it. A pie was made here, many pies.' }),
    F('stool', 23, 6, 1, 1, { c: '#a87a5a' }), F('stool', 25, 6, 1, 1, { c: '#a87a5a' }),
    F('herb_rack', 26, 4, 3, 1, { name: 'Herbs drying from the beams', desc: 'Lavender, mint, thyme, oregano and a bunch of something nobody can name, all drying head down from the beams.' }),
    F('butter_churn', 32, 5, 1, 1, { name: 'The butter churn', desc: 'Stoneware, the dasher worn smooth by every pair of hands that ever stayed here. Twenty minutes of churning and there it is: butter.',
      acts: [{ t: 'Churn some butter', time: 25, mood: 5, energy: -4, say: ['Up and down, up and down. Nothing, nothing, nothing, then all at once the cream turns and there are little gold flecks in it, and then butter. You laugh out loud.'] }] }),
    F('apple_crate', 32, 7, 1, 1, { goods: 'apples', label: 'ORCHARD' }), F('log_basket', 22, 7, 1, 1),
    F('lantern', 28, 7, 1, 1), F('plant', 21, 4, 1, 1, { kind: 'fern' }),
    // ---- the bunk room ----
    bed('cabin_bed_1', 1, 12, { c2: Q[0], throw: Q[1], name: 'A bunk-room bed', desc: 'An iron bed and a patchwork quilt of feed-sack calico, a hot-water bottle tucked at the foot.' }),
    F('nightstand', 3, 12, 1, 1, { wood: 'pine', things: ['candle', 'book'] }),
    bed('cabin_bed_2', 5, 12, { c2: Q[2], throw: Q[3], name: 'A bunk-room bed', desc: 'Somebody has written their name in pencil on the wall by the pillow, and so has everybody since.' }),
    F('nightstand', 7, 12, 1, 1, { wood: 'pine', things: ['clock', 'glass'] }),
    F('cot', 8, 12, 1, 3, { id: 'cabin_bed_3', spare: true, name: 'A camp bed', desc: 'A canvas cot with a grey wool blanket and a quilt on top, for the one who comes late.' }),
    F('rug', 2, 15, 5, 2, { round: true, c: '#c86a5a', c2: '#e8c070' }),
    F('trunk', 1, 17, 2, 1, { c: '#8a6a4a', name: 'The quilt chest', desc: 'Quilts all the way down, each with a name pinned to it, and the smell of cedar.',
      acts: [{ t: 'Lift the lid', say: ['Quilts in every pattern there is: Log Cabin, Drunkard\'s Path, Bear\'s Paw, one made entirely of men\'s ties. A card on top: TAKE ONE IF YOU\'RE COLD. PUT IT BACK IF YOU\'RE NOT.'] }] }),
    F('armchair', 8, 16, 1, 1, { c: '#6a8ab0', cushion: '#f2e8d8', facing: 'left' }), F('plant', 1, 15, 1, 1, { kind: 'fern' }), F('lantern', 7, 17, 1, 1),
    // ---- the hall ----
    F('coat_stand', 10, 12, 1, 1, { coats: ['#5a6a4a', '#8a4a3a', '#c8a878'], name: 'Coats by the door', desc: 'Oilskins, a barn coat, a fisherman\'s sweater nobody remembers bringing. Borrow anything.' }),
    F('umbrella_stand', 13, 12, 1, 1),
    F('console', 13, 14, 1, 1, { wood: 'pine', things: ['pressed_book'], id: 'cabin_guest_book', name: 'The guest book', desc: 'A fat green ledger, its spine mended with tape. Fifty years of the same three words in different hands: we were happy.' }),
    F('beach_basket', 10, 16, 1, 1, { name: 'Boots by the door', desc: 'Wellingtons in every size, a pair of waders hung on a nail above them, and a basket for whatever you find.' }),
    F('plant', 13, 17, 1, 1, { kind: 'fern' }),
    // ---- the big bedroom ----
    bed('cabin_bed_4', 15, 12, { frame: 'four_poster', wood: 'pine', c2: Q[4], throw: Q[5], name: 'The big bed', desc: 'A pine four-poster under a Double Wedding Ring quilt. You sink into it like into deep water.' }),
    F('nightstand', 17, 12, 1, 1, { wood: 'pine', things: ['candle', 'book'] }),
    F('nightstand', 19, 12, 1, 1, { wood: 'pine', things: ['flowers', 'glass'] }),
    bed('cabin_bed_5', 20, 12, { c2: Q[1], throw: Q[2], name: 'The other bed', desc: 'An iron bed painted white, a quilt of stars.' }),
    F('rug', 16, 15, 6, 2, { pattern: 'persian', c: '#8a5a4a', c2: '#e8c890' }),
    F('armchair', 15, 16, 1, 1, { c: '#c8a878', cushion: '#c86a5a', facing: 'right' }), F('floor_lamp', 15, 17),
    F('closet', 21, 17, 2, 1, { wood: 'pine', clothes: ['#5a6a4a', '#e8dcc8', '#8a4a3a'], name: 'The wardrobe', desc: 'Spare blankets, a box of candles, and somebody\'s old flannel shirts, soft as skin.' }),
    F('plant', 22, 15, 1, 1, { kind: 'fern' }),
    // ---- the bathroom ----
    F('basin', 24, 12, 1, 1, { things: ['glass'], name: 'The washstand', desc: 'A china basin and jug, and a cake of soap that smells of the pines.' }),
    F('tub', 26, 12, 2, 1, { towel: '#e8c070', taps: 'brass', name: 'The claw-foot tub', desc: 'Deep, on lion\'s feet, under a skylight. You can lie in it and watch the pines move.',
      acts: [{ t: 'A long hot bath, the pines overhead', fade: true, time: 40, wet: true, fresh: 60, mood: 9, say: ['Hot water up to your chin, the skylight full of pine branches moving against the sky. A woodpecker somewhere. Nobody knows you\'re here. That\'s the point.', 'Rain on the skylight, hot water, a candle on the stool. You stay until the water goes cool and then add more hot.'] }] }),
    F('towel', 24, 14, 1, 1, { c: '#c86a5a' }), F('rug', 25, 14, 2, 2, { c: '#e8dcc8', c2: '#7a9a6a' }), F('plant', 27, 14, 1, 1, { kind: 'fern' }),
    F('toilet', 27, 16, 1, 1), F('shelves', 24, 17, 1, 1, { goods: 'linens', wood: 'pine' }),
    // ---- the pantry ----
    F('shelves', 29, 12, 1, 1, { goods: 'pantry', wood: 'pine', id: 'cabin_pantry', name: 'The pantry shelves', desc: 'Whatever you put up yourself goes here.' }),
    F('shelves', 31, 12, 2, 1, { goods: 'pantry', wood: 'pine', name: 'The pantry shelves', desc: 'Jars, crocks, tins and a ham hung in a cloth.' }),
    F('herb_rack', 29, 14, 3, 1, { hang: 40 }),
    F('apple_crate', 29, 16, 1, 1, { goods: 'squash', label: 'GARDEN' }), F('apple_crate', 32, 17, 1, 1, { goods: 'potatoes', label: 'CELLAR' }), F('boxes', 29, 17, 1, 1),
    F('butter_churn', 32, 15, 1, 1),
  ],
  decor: [
    Wd('dried_bundle', 4, 2), Wd('painting', 6, 2, { h: 17, colors: ['#9ab8c8', '#e8dcc0', '#4a6a5a'], name: 'A painting of the pond', desc: 'Cedar Pond in oils, in some October long ago. Unsigned, and better for it.' }),
    Wd('wreath', 11, 2, { name: 'A pinecone wreath', desc: 'Pinecones, oak leaves gone to leather, a red ribbon.' }),
    Wd('quilt_hang', 16, 2, { w: 2, name: 'A quilt on a rod', desc: 'A Log Cabin quilt, every log a scrap of somebody\'s shirt. Fifty summers, give or take.' }),
    Wd('shelf', 21, 2, { w: 2, things: ['jar', 'jar', 'jar', 'jar'] }), Wd('dried_bundle', 26, 2, { cols: ['#8a78c8', '#a08ac8', '#c8a878'] }), Wd('driftwood_shelf', 31, 2, { w: 2, things: ['honey', 'pickles', 'jam_jars'] }),
    Wd('pressed_frame', 2, 12, { name: 'Pressed flowers, framed', desc: 'Violets, buttercups and Queen Anne\'s lace, pressed by some child in some June, labelled in careful capitals.' }), Wd('quilt_hang', 6, 12, { w: 2 }),
    Wd('hat_peg', 10, 12), Wd('watercolour', 16, 12, { cols: ['#c8dce8', '#e8c8b0', '#7aa86a'] }), Wd('shell_mirror', 21, 12), Wd('mirror', 24, 12), Wd('dried_bundle', 31, 12, { cols: ['#c8a040', '#8aa86a', '#c86a5a'] }),
  ],
}];
