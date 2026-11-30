import beach from './beach.js';
import { cabinDecor, cabinScatter, cabinZones, cabinSpots, cabinLabels, cabinViewpoints } from './map-cabin.js'; // NATURE: the cabin at Cedar Pond
// The East End, the second half of map.js: what stands about outdoors (props), what's scattered by rule (the woods'
// trees, beach grass), hedges and fences along curves, the Saturday market, the viewpoints, named spots, labels and
// areas.
// Positions in tiles. Things you can do with a prop: `acts` (data/SCHEMA.md "things you can do with objects"); an act
// whose id starts `view:` opens that viewpoint's camera (engine/sim/map.js).

export function DECOR_A({ W, DUNEPATHS, DUNE, roadY }) {
  const props = [];
  const Pp = (t, x, y, o = {}) => (props.push({ t, x, y, ...o }), props[props.length - 1]);
  const each = (xs, f) => xs.forEach(f);
  const bed = (x, y, n, o = {}) => Pp('flowerbed', x + .5, y, { w: 2 * n - 1, d: 1, walk: true, ...o });
  const tree = (x, y, kind, o = {}) => Pp('tree', x, y, { kind, seed: Math.round(x * 7 + y), ...o });
  const wood = (x, y, kind, o = {}) => Pp('wood_tree', x, y, { kind, seed: Math.round(x * 5 + y * 3), ...o });

  // ---- the spit and Front Street ----
  each([26, 33, 41, 48, 57, 63], x => Pp('lamp', x, 19));
  Pp('cafe_table', 29, 18, { id: 'cafe_out_1', chair: '#2f6a4a' }); Pp('cafe_table', 31, 18, { id: 'cafe_out_2', chair: '#2f6a4a' }); Pp('cafe_table', 34, 18, { id: 'cafe_out_3', chair: '#2f6a4a' });
  Pp('crates', 24.6, 16, { goods: 'books', goods2: 'books', top: 'books' }); Pp('crates', 25.8, 16, { goods: 'books' }); Pp('chalkboard', 34.4, 16, { lines: ['Café Lila', 'iced coffee', 'lemon cake', 'open 7-6'] });
  Pp('string_lights', 25, 16, { w: 10 }); Pp('string_lights', 39, 16, { w: 8 }); Pp('string_lights', 59, 16, { w: 9 });
  Pp('bicycle', 38.2, 16, { c: '#7fb6c8' }); Pp('bicycle', 46.4, 16, { c: '#f2c6d2' }); Pp('bicycle', 57.8, 16.2, { c: '#2f5a8a' });
  Pp('crates', 39.6, 16, { goods: 'flowers', goods2: 'flowers' }); Pp('crates', 45.4, 16, { goods: 'flowers', top: 'flowers' }); Pp('hydrangea', 47.2, 15, { color: 'blue', scale: .8 });
  Pp('roses', 38.4, 15, { color: 'pink', climb: true }); Pp('barrel', 53.6, 15, { bloom: '#f4a0b8' }); Pp('planter', 58, 15, { bloom: '#e8506a' });
  Pp('bench', 61.4, 16, { c: '#2f4a3a', id: 'front_bench' });
  // the head of the wharf: the clam bar and its tables, the flag, lamps; the Long Wharf and the ice cream stand at its end
  Pp('stand', 51.6, 11, { w: 4, label: 'Clam Bar · Lobster Rolls', goods: 'produce', c: '#2f5a8a', name: 'The clam bar', desc: 'A shingled shack at the head of the wharf: lobster rolls in paper boats, chowder, a bucket of ice and bottles in it.',
    acts: [{ t: 'A lobster roll and a beer', money: -24, food: 45, mood: 6, time: 25, drink: 0, say: ['Buttered roll, cold lobster, the beer sweating in the sun. A gull watches every bite.', 'You eat it on the end of the bench, the boats knocking gently in the basin.'] }, { t: 'A cup of chowder', money: -9, food: 25, mood: 3, time: 15, say: ['Clam chowder, too hot, worth it.'] }] });
  Pp('cafe_table', 56, 13, { chair: '#2f5a8a' }); Pp('cafe_table', 57.6, 14.4, { chair: '#2f5a8a' }); Pp('flag', 58.6, 10.4);
  each([[53.4, 9.6], [56.8, 9.6], [53.4, 4.6], [56.8, 4.6]], ([x, y]) => Pp('lamp', x, y));
  Pp('stand', 52, 0.6, { w: 3, label: 'Ice Cream', goods: 'ice_cream', c: '#f08aa8' }); Pp('bench', 56.6, 2, { id: 'wharf_bench' }); Pp('flag', 59, 1);
  each([[51, 1.4], [60, 1.4], [51, 3.6], [60, 3.6], [53.4, 6.6], [56.8, 6.6]], ([x, y]) => Pp('dock_post', x, y));
  // the marina: boats in the slips, posts on the piers
  each([[38.2, 22.6, 'sail', '#1f3a62'], [42.6, 23, 'riva'], [47.2, 22.4, 'sail', '#7a2a2a'], [51.6, 23.4, 'sail', '#2f5a3a'], [38.2, 25.6, 'row', '#c8283a'], [47.2, 25.6, 'row', '#f4f0e6']], ([x, y, boat, c]) => Pp('boat', x, y, { boat, c }));
  each([[36, 25.6], [40.5, 25.6], [45, 25.6], [49.5, 25.6], [64.4, 2.6], [63.4, 5.6]], ([x, y]) => Pp('dock_post', x, y));
  each([[58.6, 4.6, 'sail', '#1f3a62'], [62.4, 4.8, 'riva']], ([x, y, boat, c]) => Pp('boat', x, y, { boat, c })); Pp('lamp', 63.6, 6.2);
  // the basin and the bay: moorings, Wind Song, buoys, rowboats on the beach
  Pp('boat', 58, 23.6, { boat: 'sail', c: '#c8a040' }); Pp('boat', 28, 23, { boat: 'row', c: '#2f6a8a' }); Pp('buoy', 32, 24.6); Pp('buoy', 61, 25.4);
  Pp('yacht', 67, 4.4, { label: 'Wind Song', name: 'Wind Song', desc: 'A white motor yacht on a private mooring off the point. Whoever owns her is never on board.' });
  each([[30, 3, 'sail', '#2f5a3a'], [12, 5, 'sail', '#c8a040'], [92, 4, 'sail', '#1d1a1c'], [104, 7, 'riva'], [40, 2.6, 'sail', '#7fb6d6']], ([x, y, boat, c]) => Pp('boat', x, y, { boat, c }));
  each([[36, 5], [20, 6.4], [88, 4], [100, 9], [46, 4.4]], ([x, y]) => Pp('buoy', x, y));
  Pp('boat', 6, 12.6, { boat: 'row', c: '#c8283a' }); Pp('boat', 30, 9.6, { boat: 'row', c: '#f4f0e6' }); Pp('boat', 66, 9.6, { boat: 'row', c: '#2f6a8a' });
  Pp('lobster_traps', 10, 15.6); Pp('rock', 15, 12.6); Pp('rock', 68.6, 9.4);
  Pp('bench', 33, 9.4, { id: 'baybeach_bench', c: '#f2ede2', name: 'A bench on the bay beach', desc: 'Behind the shops, out of everyone\'s way: the bay, the moorings, the point and its light.' });
  // ---- the west bank: the fish shack by the channel, the rentals' gardens ----
  // DRIVE (fixes): the shack stands back on the bank (the drawbridge used to run under it); the bridge's lifting gear at its
  // hinge on the east side of the channel (the south tower on its pier in the water), a gate arm at each end
  Pp('bridge_gear', 22.1, 17.72, { dx: 0, dy: -67, name: 'The drawbridge', desc: 'Two green steel towers over the hinge, the counterweight hung between them. A bell rings and the gates come down when a mast wants through.' });
  Pp('bridge_gate', 23.6, 14.4, { dir: 1 }); Pp('bridge_gate', 14.2, 14.6, { dir: -1 });
  Pp('kiosk', 7, 16.4, { kind: 'fish', w: 4, name: 'The fish shack', desc: 'Weathered shingle by the channel, floats hung on the wall. The day\'s catch on ice, and fried clams in a paper cone.',
    acts: [{ t: 'Fried clams in a paper cone', money: -12, food: 30, mood: 5, time: 15, say: ['Hot, salty, the paper going translucent. You eat them on the bridge, watching it lift for a sailboat.'] }, { t: 'Ask what came in this morning', time: 5, say: ['"Fluke, porgies, a few lobsters. And this," holding up something with a great many teeth. "Nobody wants this."'] }] });
  Pp('picket', 1, 23, { w: 3, d: 0 }); Pp('picket', 6, 23, { w: 4, d: 0 }); Pp('mailbox', 4.4, 23.6); Pp('hydrangea', 2, 22, { color: 'blue' }); Pp('roses', 8, 22, { color: 'peach', climb: true });
  Pp('picket', 1, 33, { w: 3, d: 0 }); Pp('picket', 6, 33, { w: 4, d: 0 }); Pp('mailbox', 6.4, 33.6); Pp('hydrangea', 2.6, 32, { color: 'white' }); Pp('roses', 8.2, 32, { color: 'pink' });
  tree(10.4, 30, 'maple', { scale: .85 }); tree(4, 15.6, 'black_pine', { scale: .9 }); tree(9, 26.6, 'cherry', { scale: .9 });
  // ---- the square ----
  wood(77, 26, 'old_oak', { scale: .95, name: 'The old elm on the square', desc: 'Older than the village charter, they say: the elm everyone has carved their initials into, and the benches round its foot.' });
  Pp('bench', 74.4, 28.6, { id: 'square_bench_1', c: '#2f4a3a' }); Pp('bench', 78.6, 28.8, { id: 'square_bench_2', c: '#2f4a3a' }); Pp('bench', 72.4, 21.6, { id: 'square_bench_3', c: '#2f4a3a' });
  Pp('fountain', 69.4, 24); Pp('flag', 89.4, 20);
  Pp('flower_cart', 84.4, 21.4, { name: 'The flower cart', desc: 'Buckets of peonies, hydrangeas and sweet peas. The girl who runs it knows everyone\'s mother.',
    acts: [{ t: 'A bunch of sweet peas', money: -15, mood: 5, say: ['You come away with an armful of sweet peas, and the smell follows you round the square.'] }] });
  Pp('ice_cream_cart', 86.6, 27.4, { c: '#e8a0b0', name: 'The ice cream cart', desc: 'A striped umbrella, a bell, and six flavours chalked on the side.', acts: [{ t: 'A cone of strawberry', money: -5, food: 8, mood: 6, say: ['Strawberry, in a sugar cone, dripping onto your wrist before you\'ve paid.'] }] });
  Pp('kiosk', 67.4, 30, { kind: 'bakery', w: 3, name: 'The bakery window', desc: 'A white clapboard hatch under a pink-and-white striped awning: morning buns, crumb cake, the smell of it all the way to the basin.',
    acts: [{ t: 'A morning bun', money: -4, food: 15, mood: 4, say: ['Cinnamon, sugar, flaky, still warm. You lick your fingers on the square like nobody\'s watching.'] }, { t: 'A slice of blueberry crumb cake', money: -5, food: 20, mood: 5, say: ['Blueberry crumb cake, wrapped in wax paper, eaten on the bench under the elm.'] }] });
  Pp('cafe_table', 70.6, 29.4, { chair: '#c87a90' }); Pp('cafe_table', 72.6, 30.6, { chair: '#c87a90' });
  Pp('kiosk', 85.4, 29.4, { kind: 'surf', w: 4, name: 'Bikes & Boards', desc: 'Beach cruisers in a row, longboards leaning on the wall, a hand-painted sign: BY THE HOUR · BY THE DAY · BY THE SUMMER.',
    acts: [{ t: 'Rent a beach cruiser for the day', money: -25, mood: 4, say: ['A sky-blue cruiser with a basket. The boy writes your name in a ledger and doesn\'t ask for a deposit.'] }, { t: 'Ask about the surf', time: 5, say: ['"Waist high at Ditch, glassy till eleven. After that the wind comes up and it\'s a mess."'] }] });
  Pp('bike_rack', 81, 31, { n: 4, seed: 1 }); Pp('guitar_case', 82.6, 26.2, { hat: true }); Pp('guitar_case', 44.2, 18.4, {}); Pp('planter', 67.4, 18, { bloom: '#f4a0b8' }); Pp('planter', 79.6, 18, { bloom: '#ffffff' }); Pp('hydrant', 90, 30.4);
  Pp('sign', 76.6, 18.4, { label: 'Tonight · 7 & 9:30', c: '#7a2a3a' }); Pp('barrel', 81.6, 19.4, { bloom: '#e8506a' }); Pp('barrel', 92.6, 19.4, { bloom: '#f6d26a' });
  Pp('signpost', 89.6, 23.4, { arms: [['The lighthouse', -1], ['The woods', 1], ['Saint', 1]] });
  Pp('topiary', 95.6, 24); Pp('topiary', 98.4, 24); Pp('planter', 93.4, 24.2, { c: '#1d1a1c', bloom: '#ffffff' }); Pp('lamp', 102.6, 24.6); // Maison Blanche on the lane
  // ---- Main Street ----
  each([[18, 35], [28, 35], [40, 35], [52, 35], [62, 35]], ([x, y]) => Pp('lamp', x, y)); each([[24, 38.4], [38, 38.4], [58, 38.4]], ([x, y]) => Pp('lamp', x, y));
  /* DRIVE (fixes): no cars parked up on the Main Street pavement */ // (DRIVE: up on the kerb, out of the eastbound lane)
  Pp('sign', 61.4, 35.4, { label: 'Tonight · The Seagull', c: '#7a2a3a' }); Pp('sign', 44.6, 35.4, { label: "Dot's · Open All Night", c: '#c8283a' }); Pp('planter', 31.4, 35, { bloom: '#e8506a' }); Pp('planter', 55, 35, { bloom: '#ffffff' });
  Pp('bench', 32.2, 28.2, { id: 'alley_bench_1', c: '#f2ede2' }); Pp('bench', 43.8, 28, { id: 'alley_bench_2', c: '#f2ede2', name: 'A bench by the boats', desc: 'At the end of the alley behind the gallery: the basin, the masts ticking, the sun on the shopfronts across the water.' });
  // ---- the green ----
  Pp('gazebo', 40, 50.4, { name: 'The bandstand', desc: 'White, octagonal, on the green. On Sunday evenings the brass band plays here, and on every other evening somebody sits in it with somebody else.' });
  each([[25, 48, 'elm'], [33, 55, 'elm'], [52, 48, 'maple'], [59, 53, 'elm'], [47, 56, 'cherry'], [28, 51.4, 'maple']], ([x, y, k]) => tree(x, y, k, { scale: .95 }));
  wood(56.6, 50, 'old_oak', { scale: .8, swing: 'seat', name: 'The swing on the green', desc: 'A plank seat on two ropes from the low branch of the old oak, worn pale by every child in the village and a good many adults.',
    acts: [{ t: 'Have a swing', mood: 8, time: 10, day: true, night: 'In the dark the swing creaks by itself in the breeze. You leave it be.', say: ['You swing up into the leaves and back, up and back, until the green goes small beneath you.', 'Higher. Your stomach drops on every return. You are eleven years old for ten minutes.'] }, { t: 'Push someone on the swing', with: true, f: 6, mood: 6, say: ['You push {who} on the swing. "Higher!" {who} says, and then, "No! Not that high!"'], alone: ['Nobody to push. You give the empty seat a shove and watch it come back.'] }] });
  Pp('bench', 30, 53.6, { id: 'green_bench_1' }); Pp('bench', 49.6, 54, { id: 'green_bench_2' }); Pp('bench', 35, 50.4, { id: 'green_bench_3' }); Pp('bench', 53.4, 50.2, { id: 'green_bench_4' });
  Pp('lemonade', 61, 49.6, { name: 'A lemonade stand', desc: 'A card table on the corner of the green, a striped cloth, a sweating jug, and a hand-painted sign. An honesty jar: PAY WHAT\'S FAIR.',
    acts: [{ t: 'A glass of lemonade', money: -1, mood: 4, fresh: 4, say: ['Too sweet, ice cold, exactly right. You put a dollar in the jar.', 'Pink lemonade today. Somebody has drawn a sun on the sign in crayon.'] }] });
  Pp('flag', 45, 47);
  // the cottages' front gardens: picket fences with their gates, roses round the doors, hydrangeas, mailboxes on the lane
  for (const [x0, x1, door] of [[22, 31, 26], [32, 42, 37]]) { Pp('picket', x0, 48, { w: door - x0, d: 0 }); Pp('picket', door + 1, 48, { w: x1 - door - 1, d: 0 }); Pp('picket', x0, 45, { w: 0, d: 3 }); Pp('picket', x1, 45, { w: 0, d: 3 }); }
  Pp('hydrangea', 23, 45.4, { color: 'blue' }); Pp('roses', 29.6, 45, { color: 'white', climb: true }); Pp('mailbox', 25.6, 48.2); Pp('roses', 34, 45, { color: 'pink', climb: true }); Pp('hydrangea', 40.6, 45.4, { color: 'pink' }); Pp('mailbox', 36.6, 48.2);
  bed(27.6, 46.4, 2, { colors: ['#f4a0b8', '#ffffff', '#c86ad8'], seed: 41 }); bed(38.6, 46.4, 2, { colors: ['#f6d26a', '#f4a0b8', '#ffffff'], seed: 42 });
  Pp('sign', 49.6, 48, { label: 'Christ Church · Sunday 10', c: '#1f3a5a' }); Pp('stone_wall', 43, 47.4, { w: 4, d: 0 }); Pp('stone_wall', 49, 47.4, { w: 3, d: 0 }); Pp('planter', 56, 47.4, { bloom: '#f4a0b8' }); Pp('planter', 61, 47.4, { bloom: '#f4a0b8' });
  // the courts and the croquet lawn at Linden Hill
  Pp('tennis_court', 2, 48, { w: 7, d: 5, c: '#6aa25a', walk: true, name: 'The grass court', desc: 'Linden Hill\'s court, freshly lined. Whites only, as the sign by the gate reminds everyone.' });
  Pp('net', 2, 50.6, { w: 7 }); Pp('bench', 10.6, 49, { c: '#2f4a3a' }); Pp('umbrella', 13, 48.6, { c: '#2f6a4a' });
  each([[4, 55], [7, 54.4], [10, 56], [13, 54.6], [15, 56.4]], ([x, y]) => Pp('croquet', x, y)); Pp('bench', 14, 52, { c: '#f2ede2' });
  // ---- Further Lane, inland: the club, the Ashby estate, the polo field ----
  Pp('flag', 3, 66.4); Pp('flag', 20, 66.4); Pp('topiary', 8, 66.6); Pp('topiary', 14.6, 66.6); Pp('fountain', 10.6, 68.2);
  Pp('car', 17, 68.4, { c: '#2f4a3a', face: 'left' }); Pp('car', 3.4, 68, { c: '#f4efe4', face: 'right' });
  each([[28, 66.2], [36.4, 66.2]], ([x, y]) => Pp('topiary', x, y)); each([26, 38], (x, i) => Pp('hydrangea', x, 66, { color: i % 2 ? 'white' : 'blue' }));
  each([67.2, 68.8], y => { tree(30.4, y, 'elm', { scale: .7 }); tree(34.2, y, 'elm', { scale: .7 }); }); // the avenue to the Ashbys' door
  /* DRIVE (fixes): no drive here, so no car parked on the lawn */ Pp('bench', 39.6, 69.4, { c: '#b8a888' });
  Pp('tent', 54, 66.2, { w: 4, d: 2 }); Pp('flag', 49.6, 59); Pp('bench', 59.6, 67.6); Pp('umbrella', 61.6, 67.4, { c: '#2f4a3a', c2: '#f4efe4' });
  // ---- between the green, the farm and the pond: the hay field, the wildflower meadow, the stile, a lone oak ----
  each([[65.6, 61.4, 1], [67.6, 63.6, .9], [65.8, 66.4, 1.05], [69.4, 66.8, .95], [68.4, 60.6, .85]], ([x, y, s]) => Pp('haybale', x, y, { scale: s, name: 'A hay bale', desc: 'Warm from the sun and smelling of summer. Somebody has been sitting on this one.' }));
  Pp('stile', 80.6, 66.6, { name: 'A stile', desc: 'Two worn steps over the old stone wall, and the mown path going on through the long grass to the pond.' });
  wood(88, 64.4, 'old_oak', { scale: .9, name: 'A lone oak in the meadow', desc: 'It was here before the farm and the road. In summer the whole meadow comes to sit in its shade.',
    acts: [{ t: 'Lie in the long grass under it', day: true, time: 30, mood: 9, energy: 6, say: ['Grass seeds, bees, the leaves going over. Clouds you could name. Half an hour gone like that.'], night: 'At night the meadow is all crickets and stars. You lie on your back and count them.' }] });
  Pp('bench', 86.6, 66.8, { id: 'meadow_bench', c: '#b8a888' }); tree(83, 62.6, 'cherry', { scale: .9 }); tree(93.6, 63.4, 'maple', { scale: .9 }); tree(91, 69.4, 'apple', { scale: .9 });
  each([[66, 56.4], [68.6, 57.6], [64.4, 57.8]], ([x, y]) => tree(x, y, 'cherry', { scale: .85 })); // a little orchard by the lane
  // ---- the farm ----
  Pp('car', 78, 47.6, { c: '#6a7a5a', face: 'left' }); Pp('hydrangea', 69.4, 46.6, { color: 'blue' }); bed(72, 46.6, 2, { colors: ['#f6d26a', '#f08a4b', '#e8506a', '#ffffff'], seed: 6 });
  tree(81.6, 44, 'maple', { seed: 2 }); Pp('barrel', 82, 47, { bloom: '#f6d26a' }); Pp('crates', 92, 47.6, { goods: 'veg', top: 'fruit' });
  bed(76, 59.8, 8, { colors: ['#f6d26a', '#f08a4b', '#e8506a', '#f4a0b8', '#c86ad8'], walk: true, seed: 9 }); // the cutting rows
  each([88, 91, 94], x => each([52, 55, 58], y => tree(x, y + (x % 2), 'apple', { scale: 1.05 }))); // the orchard
  Pp('stand', 61.8, 49.6, { w: 4, label: 'Dunn Farm Stand', goods: 'produce', c: '#6aa040' }); Pp('sign', 61, 53.2, { label: 'Corn · Peaches · Flowers', c: '#4a7a3a' });
  Pp('crates', 61.6, 52.6, { goods: 'fruit', goods2: 'veg' }); Pp('crates', 64.6, 51.2, { goods: 'flowers' });
  // ---- the pond ----
  Pp('gazebo', 91, 73.4, { name: 'The gazebo', desc: 'White, octagonal, on the pond\'s edge. People have been carving initials into its rail since 1911.' });
  wood(94.2, 79.6, 'old_oak', { scale: 1.05, swing: 'rope', name: 'The rope swing', desc: 'An old oak leaning out over the pond, a knotted rope tied to its long branch. The water below is deep enough, they promise.',
    acts: [{ t: 'Swing out and let go', day: true, wet: true, mood: 14, energy: -4, time: 10, night: 'Not in the dark. The water is black and cold and full of reeds.', say: ['You swing out over the water, out, out, and let go. A second of nothing, then the cold, then the light again. You come up laughing.', 'Out over the pond on the rope, a yell, and the water closes over you, green and cool and full of sunlight.'] }, { t: 'Dare someone else', with: true, f: 5, mood: 7, day: true, say: ['{who} hesitates on the bank, swears, and goes, shrieking all the way down.'], alone: ['Nobody here to dare. The rope turns slowly in the air.'] }] });
  Pp('bench', 93.2, 85.2, { id: 'pond_bench', c: '#f2ede2', name: 'A bench on the pond', desc: 'Facing west across Georgica Pond: the sun goes down behind the reeds and the whole pond turns to copper.' });
  Pp('lilies', 101, 74, { seed: 2 }); Pp('lilies', 104, 79, { seed: 5 }); Pp('lilies', 99, 82, { seed: 7 });
  Pp('boat', 106, 82.6, { boat: 'row', c: '#f4f0e6' }); Pp('boat', 102, 76, { boat: 'sail', c: '#c8283a' }); tree(92, 80, 'willow', { seed: 4 }); tree(110.4, 70, 'willow', { scale: .9, seed: 9 });
  // ---- the inland houses east of the pond ----
  Pp('fountain', 120, 58.6); bed(113.4, 56.6, 3, { colors: ['#f4a0b8', '#ffffff', '#e86a90'], seed: 30 }); bed(123.4, 56.6, 3, { colors: ['#b8a0e0', '#ffffff', '#c86ad8'], seed: 31 }); Pp('topiary', 117, 56); Pp('topiary', 123, 56);
  each([50, 53, 56], y => { tree(113, y, 'elm', { scale: .75 }); tree(126.4, y, 'elm', { scale: .75 }); }); Pp('car', 121.4, 57, { c: '#1f3a2e', face: 'right' });
  /* DRIVE (fixes): no drive here, so no car parked on the lawn */ Pp('garden_set', 130, 50, {}); Pp('roses', 129.4, 58.6, { color: 'pink', climb: true }); Pp('hydrangea', 143, 59.4, { color: 'white' }); Pp('hammock', 141.4, 51);
  Pp('roses', 147.4, 55.6, { color: 'pink', climb: true }); Pp('birdbath', 154, 58); bed(146.6, 57.6, 2, { colors: ['#f4a0b8', '#ffffff', '#c86ad8'], seed: 5 }); bed(152.6, 57.6, 2, { colors: ['#f6d26a', '#f4a0b8', '#ffffff'], seed: 6 }); tree(155, 52, 'apple', { seed: 4 }); Pp('bench', 152.6, 60, { c: '#f2ede2' });
  Pp('car', 166.4, 55, { c: '#1f3a2e', face: 'right' }); /* DRIVE (fixes): on the drive */ Pp('topiary', 163.4, 55.2); Pp('topiary', 169.6, 55.2); Pp('hammock', 174, 50.6); each([59.6, 57.6], y => tree(173.6, y, 'black_pine', { scale: .8 }));
  // ---- the great houses on the dunes ----
  each([75.6, 77.6, 79.6], y => Pp('lounger', 14.8, y, { c: '#f6efdc' })); Pp('umbrella', 19, 76, { c: '#c8a040' }); Pp('string_lights', 14.6, 73.6, { w: 5 }); Pp('car', 3, 85, { c: '#e8d8a8', face: 'up' }); /* DRIVE (fixes): on the drive */ Pp('pool_float', 17, 77, { kind: 'donut' }); Pp('topiary', 2.6, 83.6); Pp('topiary', 12.6, 83.4);
  tree(2.4, 86.4, 'black_pine', { scale: .8 }); tree(12, 87, 'black_pine', { scale: .75 });
  each([22.6, 24.6], x => Pp('lounger', x, 86, { c: '#f4f2ee' })); each([23, 28, 33], x => Pp('topiary', x, 77.6)); Pp('car', 26, 85, { c: '#1d1a1c', face: 'down' }); /* DRIVE (fixes): on the drive */ Pp('pool_float', 31, 85.4, { kind: 'flamingo' });
  Pp('cabana', 52, 82.4, { c: '#2f7fb6' }); each([54, 56, 58, 60, 62], x => Pp('lounger', x, 85.6, { c: '#f4efe4' })); each([55, 59, 63], x => Pp('umbrella', x, 85.4, { c: '#2f7fb6' })); Pp('flag', 36.4, 83); Pp('flag', 64, 82.6);
  each([38, 42, 46], x => Pp('planter', x, 82.6, { bloom: '#e8506a' })); Pp('topiary', 47.6, 83); Pp('topiary', 51.6, 83); each([[36.6, 84.6, 'blue'], [38.6, 86.6, 'white'], [64, 84.4, 'blue']], ([x, y, color]) => Pp('hydrangea', x, y, { color }));
  Pp('car', 85, 85, { c: '#e8d8b8', face: 'down' }); /* DRIVE (fixes): on the drive */ Pp('roses', 69.4, 83.6, { color: 'pink', climb: true }); Pp('roses', 80.4, 83.4, { color: 'white', climb: true }); tree(71, 87.4, 'black_pine', { seed: 3 }); tree(91, 80, 'apple', { seed: 8 }); /* DRIVE: on the verge, not the road's edge */ Pp('hammock', 83, 76);
  each([[66.6, 84, 'blue'], [83, 74, 'pink'], [89.6, 76, 'blue'], [83.2, 87.6, 'white']], ([x, y, color]) => Pp('hydrangea', x, y, { color, scale: 1.15, seed: x })); Pp('croquet', 73, 86.6); Pp('croquet', 76.6, 87.4); Pp('birdbath', 72, 86);
  Pp('tent', 110.6, 76, { w: 5, d: 3 }); bed(116, 83.2, 8, { colors: ['#f4a0b8', '#ffffff', '#e86a90', '#f6d2dc'], walk: true }); Pp('birdbath', 113, 74);
  each([74.6, 76.6, 78.6], y => Pp('lounger', 135.2, y, { c: '#f4efe4' })); Pp('umbrella', 135.4, 80.4, { c: '#e8506a' }); Pp('pool_float', 137.6, 75.6, { kind: 'flamingo' }); Pp('pool_float', 138, 78.4, { kind: 'donut' });
  Pp('car', 124, 85.6, { c: '#1f3a62', face: 'right' }); Pp('car', 123.2, 83, { c: '#c8c8c8', face: 'right' }); /* DRIVE (fixes): on the drive */ Pp('topiary', 125.6, 83.8); Pp('topiary', 129, 83.8); Pp('hydrangea', 114.6, 86.4, { color: 'blue' }); each([86.4, 87.4], y => tree(118, y, 'elm', { scale: .7 }));
  each([144, 146, 148], x => Pp('lounger', x, 86, { c: '#ffffff' })); Pp('umbrella', 152.6, 86.6, { c: '#ffffff', c2: '#1d1a1c' }); Pp('car', 149, 86, { c: '#e8e8e8', face: 'down' }); /* DRIVE (fixes): on the drive */ Pp('topiary', 143.6, 79.6); each([[146, 75], [154, 75.4]], ([x, y]) => tree(x, y, 'black_pine', { scale: .85 }));
  for (const x of [161.6, 163.6, 172, 174]) Pp('roses', x, 82.6, { color: 'red', climb: x % 2 === 0 }); Pp('car', 165, 85, { c: '#4a5a3a', face: 'left' }); /* DRIVE (fixes): on the drive */ Pp('lounger', 173, 87, { c: '#c8c0b0' }); Pp('lilies', 174, 85, { seed: 9 }); tree(164.4, 86.8, 'black_pine', { seed: 12 });
  // ---- the Springs and the woods ----
  each([108, 110, 112, 114], x => Pp('lounger', x, 23, { c: '#ffffff' })); Pp('string_lights', 106.6, 21.6, { w: 12 }); Pp('hammock', 120.4, 27); Pp('car', 116, 31.2, { c: '#ffffff', face: 'right' });
  Pp('car', 131.4, 33, { c: '#8a8a7a', face: 'right' }); /* DRIVE (fixes): on the drive */ Pp('bench', 137.4, 33.4, { c: '#b8a888' });
  /* DRIVE (fixes): no drive here, so no car parked on the lawn */ Pp('picnic_table', 142.6, 35, { cloth: '#c8283a' }); Pp('firepit', 147.4, 31.2); Pp('boat', 141.6, 31, { boat: 'row', c: '#2f6a8a' });
  Pp('bicycle', 164.6, 35, { c: '#c8283a' }); Pp('bench', 157, 33.6, { c: '#b8a888' }); Pp('hydrangea', 155.4, 34.6, { color: 'blue' }); Pp('hydrangea', 164, 34.4, { color: 'white' });
  Pp('car', 133.4, 23, { c: '#c8b890', face: 'left' }); /* DRIVE (fixes): on the drive */ Pp('firepit', 131, 23.6); Pp('string_lights', 132, 19.6, { w: 7 }); Pp('picnic_table', 134, 24.2);
  each([170.4, 172.4, 174.4], x => Pp('lounger', x, 12, { c: '#e8806a' })); Pp('car', 165, 12.6, { c: '#d8c8a0', face: 'right' }); Pp('bicycle', 169.6, 13, { c: '#f2c6d2' }); Pp('sign', 156, 13.6, { label: 'Sea Breeze Motor Inn · Vacancy', c: '#3a8a8a' });
  Pp('dock_post', 152, 10.6); Pp('boat', 152, 8, { boat: 'row', c: '#c8283a' }); Pp('boat', 146, 6, { boat: 'sail', c: '#f4f0e6' });
  // the forest's places: the clearing and its fallen log, the spring, the hidden glade, signposts at the forks
  Pp('log', 140, 16.4, { len: 3, id: 'clearing_log', name: 'A fallen log in the clearing', desc: 'An old beech, down for years and silver with it, moss along its back, a sunbeam lying across it at noon.',
    acts: [{ t: 'Sit a while and listen', time: 20, mood: 8, energy: 4, say: ['Birdsong, the leaves going over like the sea, a woodpecker somewhere. You sit until you stop thinking.', 'A chipmunk runs the length of the log and stops dead at your knee. You both pretend the other isn\'t there.'] }, { t: 'Lie back on the moss', time: 30, mood: 10, energy: 8, day: true, say: ['You lie back. The canopy turns slowly overhead, gold and green, coins of light coming down.'] }] });
  Pp('boulder', 152.6, 15.4, { scale: .9 }); Pp('boulder', 148, 15.8, { scale: .7 });
  Pp('stump', 154, 20.4, { name: 'The spring', desc: 'A clear, cold pool among the ferns, sand stirring at the bottom where the water comes up. Someone has left a tin cup on the stump.',
    acts: [{ t: 'Drink from the spring', fresh: 6, mood: 4, say: ['Cold enough to hurt your teeth, and tasting of stone.', 'You drink from the tin cup. The water is so clear the cup looks empty.'] }] });
  Pp('log', 168.4, 30.6, { len: 2, name: 'The hidden glade', desc: 'You would never find it if you didn\'t know the trail: a round of long grass and wildflowers walled in by beeches, utterly quiet.',
    acts: [{ t: 'Stay a while', time: 30, mood: 12, say: ['The glade holds the light like a bowl. A doe comes to the edge, looks at you for a long moment, and goes.', 'Nobody knows you\'re here. It is the best feeling in the world.'] }] });
  wood(171.4, 27, 'old_oak', { scale: .85, swing: 'seat', name: 'A swing in the glade', desc: 'Somebody hung a swing here long ago and nobody has ever taken it down.',
    acts: [{ t: 'Swing', mood: 9, time: 10, say: ['Up into the green and back. Nobody to see you. You swing until your hair comes down.'] }] });
  Pp('signpost', 124.4, 17.8, { arms: [['The spring', 1], ['The village', -1], ['Springs Road', -1]] }); Pp('signpost', 121.6, 44.6, { arms: [['Pond & Further Lane', -1], ['The woods', 1]] }); Pp('signpost', 104.8, 30.4, { arms: [['Northwest Woods', 1], ['The square', -1]] });
  Pp('signpost', 107, 61.6, { arms: [['The woods', 1], ['The pond', -1]] });
  // ---- the point ----
  Pp('lighthouse', 79.4, 2.4, { name: 'The Long Point light', desc: 'White, with its red band. It has kept the harbour since 1820; the keeper\'s door is never locked in summer and the iron stair goes round and round.',
    acts: [{ id: 'view:lighthouse', t: 'Climb to the gallery', time: 15, energy: -3, mood: 10, say: ['A hundred and four iron steps. At the top, the wind, and the whole East End laid out below you: the village in its basin, the woods, the far line of the ocean.'] }] });
  Pp('bench', 76, 8.4, { id: 'point_bench', c: '#f2ede2', name: 'The bench on the point', desc: 'Facing west over the bay. At sunset the whole harbour goes gold and the masts in the basin stand up black against it.' });
  Pp('telescope', 83.6, 5.6, { name: 'A coin telescope', desc: 'A quarter for two minutes: the moorings, the far shore, a heron on the breakwater.', acts: [{ id: 'view:telescope', t: 'Put in a quarter', money: -1, mood: 3, say: ['Two minutes of the far shore: a heron standing on one leg, a man asleep in a rowboat, a kite going up over the Springs.'] }] });
  each([[73.4, 8.6], [86, 9.4], [88.6, 12.4]], ([x, y]) => Pp('roses', x, y, { color: 'pink', scale: .9 })); Pp('rock', 82, 2); Pp('rock', 85, 5.4); Pp('rock', 76, 4.4);
  // ---- the beach: lifeguards, Le Bleu, The Shack, bonfires, the cove ----
  Pp('daybed', 43, 98, { c: '#f7f3ec', id: 'lebleu_bed_1' }); Pp('daybed', 46, 98, { c: '#f7f3ec', id: 'lebleu_bed_2' }); Pp('daybed', 53, 98, { c: '#f7f3ec', id: 'lebleu_bed_3' });
  Pp('stand', 55.6, 97, { w: 3, label: 'Le Bleu', goods: 'ice_cream', c: '#2f7fb6' }); Pp('string_lights', 41.6, 98.6, { w: 17 }); Pp('planter', 41.6, 99.4, { bloom: '#2f7fb6' }); Pp('planter', 58.4, 99.4, { bloom: '#2f7fb6' });
  each([43, 47, 51, 55, 59], x => Pp('umbrella', x, 102.4, { c: '#2f7fb6' })); each([44, 46, 52, 54, 58], x => Pp('lounger', x, 102.4, { c: '#7fb6d6' }));
  for (const x of [22, 88, 136]) { Pp('lifeguard', x, 101); Pp('life_ring', x + 2, 101); }
  Pp('beach_bar', 100, 96.6, { label: 'The Shack', c: '#1f3a62', name: 'The Shack', desc: 'A shingled beach bar with a striped valance. Rosé by the glass, lobster rolls, and nobody in a hurry.' });
  Pp('volley_net', 140, 99, { w: 5 }); Pp('bonfire', 150, 98, { name: 'A bonfire', desc: 'Driftwood stacked for tonight, stones round it. Someone always brings a guitar.' }); Pp('driftwood', 147, 98, { rot: -.1 }); Pp('driftwood', 153, 98.6, { rot: .2 });
  Pp('bonfire', 30, 98, { name: 'A bonfire', desc: 'Laid for tonight, a ring of stones and a teepee of driftwood.' }); Pp('driftwood', 27, 98.6, { rot: .1 });
  Pp('surf_rack', 77, 97); Pp('surf_rack', 121, 97.4, { cols: ['#f4f0e6', '#e8506a', '#2f7fb6'] }); each([[12, 103.4, .1], [84, 104, -.2], [141, 103.6, .3]], ([x, y, rot]) => Pp('driftwood', x, y, { rot }));
  Pp('windbreak', 123, 100, { w: 3, c: '#3d8fae' }); Pp('blanket', 70, 99.6, { c: '#3d7fb6' }); Pp('blanket', 126.6, 92.4, { c: '#c8505a', rot: .1 }); Pp('firepit', 127, 92.6);
  Pp('sandcastle', 72, 103.4); Pp('sandcastle', 145, 102.6); Pp('sandcastle', 107, 103.6);
  each([8, 77, 118, 147], x => Pp('shower', x + 1.6, 96.2));
  // the cove: rocks at the horns, driftwood, a rowboat pulled up, an old bench at the foot of the steps
  each([[159.6, 100.6, 1.2], [160.6, 102, .9], [175.4, 99.6, 1.1], [176.6, 101, .8], [162.4, 96.8, .8], [174, 96.6, .9]], ([x, y, s]) => Pp('boulder', x, y, { scale: s }));
  Pp('driftwood', 168, 100.2, { rot: .15 }); Pp('boat', 171.6, 100, { boat: 'row', c: '#2f6a8a' });
  Pp('bench', 163.6, 98.2, { id: 'cove_bench', c: '#c8c0b0', name: 'The hidden cove', desc: 'Steps cut down the bluff to a half-moon of sand nobody else seems to know. The water is clear here, and very cold.',
    acts: [{ t: 'Sit and watch the water', time: 20, mood: 10, say: ['The waves come in one by one and lay themselves down at your feet.', 'Out past the rocks a seal surfaces, looks at you, and goes under.'] }] });

  // ---- the beach camps (data/beach.js): towels, umbrellas, loungers, coolers ----
  const beachCamps = beach;
  const towels = ['#e85a72', '#7fb6d6', '#f6d26a', '#f4a0b8', '#2f7fb6', '#ffffff', '#f08a4b'];
  for (const b of beachCamps) { Pp('towel', b.x, b.y, { c: towels[b.towel] }); if (b.two) Pp('towel', b.x + 1, b.y, { c: towels[(b.towel + 3) % 7] });
    if (b.umbrella) Pp('umbrella', b.x + (b.two ? 1 : 0), b.y - 1, { c: towels[(b.towel + 2) % 7], c2: '#fff6ea' }); if (b.lounger) Pp('lounger', b.x + 3, b.y - 1, { c: '#f4efe4' });
    if (b.cooler) Pp('cooler', b.x - 1, b.y, { c: ['#3d7fb6', '#c8283a', '#f4f0e6', '#2f6a5a'][b.towel % 4] }); if (b.umbrella && !b.lounger && !b.two) Pp('beach_chair', b.x + 1, b.y, { c: towels[(b.towel + 4) % 7] }); }

  // ---- scattered by rule ----
  const TREE_CLEAR = [2, 4, 2]; // SENSE: no trunk at the kerb, no canopy over the lane: [side, up, down] tiles clear of roads and walks
  const scatter = [
    { t: 'dune_grass', on: ['dune'], area: [0, 89, W, 9], n: 400, seed: 3, walk: true },
    { t: 'dune_grass', on: ['sand'], area: [0, 95, W, 4], n: 30, seed: 9, walk: true },
    { t: 'roses', on: ['dune'], area: [0, 89, W, 3], n: 34, seed: 21, walk: true, params: i => ({ color: ['pink', 'white', 'pink', 'red'][i % 4], scale: .9 }) },
    { t: 'reeds', on: ['reedbed', 'marsh'], area: [94, 60, 16, 14], n: 26, seed: 2, walk: true },
    // the Northwest Woods: tall pitch pines and white pines, beeches, birches in drifts, old oaks, spruce, dogwood at the edges
    { t: 'wood_tree', on: ['forest'], area: [94, 10, 82, 40], n: 150, clear: TREE_CLEAR, seed: 5, gap: 1, params: i => ({ kind: 'tall_pine', scale: .85 + (i % 5) * .07 }) },
    { t: 'wood_tree', on: ['forest'], area: [94, 10, 82, 40], n: 70, clear: TREE_CLEAR, seed: 15, gap: 1, params: i => ({ kind: 'beech', scale: .8 + (i % 4) * .1 }) },
    { t: 'wood_tree', on: ['forest'], area: [130, 10, 46, 30], n: 46, clear: TREE_CLEAR, seed: 17, gap: 0, params: i => ({ kind: 'birch', scale: .85 + (i % 3) * .12 }) },
    { t: 'wood_tree', on: ['forest'], area: [94, 10, 82, 40], n: 18, clear: TREE_CLEAR, seed: 19, gap: 2, params: i => ({ kind: 'old_oak', scale: .8 + (i % 3) * .1 }) },
    { t: 'wood_tree', on: ['forest'], area: [94, 10, 82, 40], n: 26, clear: TREE_CLEAR, seed: 23, gap: 1, params: i => ({ kind: 'spruce', scale: .9 + (i % 3) * .1 }) },
    { t: 'wood_tree', on: ['forest', 'grass'], area: [94, 10, 82, 42], n: 30, clear: TREE_CLEAR, seed: 29, gap: 0, params: i => ({ kind: 'dogwood', scale: .85 + (i % 3) * .1 }) },
    { t: 'boulder', on: ['forest'], area: [96, 12, 80, 38], n: 14, seed: 31, params: i => ({ scale: .6 + (i % 3) * .2 }) },
    { t: 'stump', on: ['forest'], area: [96, 12, 80, 38], n: 8, seed: 33 },
    { t: 'hydrangea', on: ['forest'], area: [96, 12, 80, 38], n: 10, seed: 27, params: i => ({ color: i % 3 ? 'blue' : 'white', scale: .8 }) },
    // trees along the lanes and in the gardens
    { t: 'tree', on: ['grass', 'lawn'], area: [0, 38, 100, 18], n: 26, clear: TREE_CLEAR, seed: 6, gap: 1, params: i => ({ kind: ['elm', 'maple', 'oak', 'elm'][i % 4], scale: .85 }) },
    { t: 'tree', on: ['grass', 'lawn'], area: [0, 58, W, 16], n: 40, clear: TREE_CLEAR, seed: 8, gap: 1, params: i => ({ kind: ['oak', 'elm', 'maple', 'black_pine'][i % 4], scale: .85 }) },
    { t: 'tree', on: ['grass', 'lawn', 'meadow'], area: [100, 50, 76, 14], n: 18, clear: TREE_CLEAR, seed: 12, gap: 1, params: i => ({ kind: ['oak', 'maple', 'elm'][i % 3], scale: .9 }) },
    { t: 'tree', on: ['grass'], area: [0, 14, 22, 24], n: 8, clear: TREE_CLEAR, seed: 14, gap: 1, params: i => ({ kind: ['black_pine', 'maple', 'elm'][i % 3], scale: .85 }) },
    { t: 'tree', on: ['grass'], area: [68, 2, 26, 16], n: 6, clear: TREE_CLEAR, seed: 16, gap: 1, params: () => ({ kind: 'black_pine', scale: .9 }) },
    { t: 'hydrangea', on: ['grass', 'lawn'], area: [0, 72, W, 15], n: 22, seed: 18, params: i => ({ color: ['blue', 'white', 'blue', 'pink'][i % 4] }) },
    { t: 'rock', on: ['sand'], area: [0, 9, 100, 6], n: 10, seed: 13 },
  ];

  // ---- hedges and fences along curves (gaps are garden gates and footpaths through) ----
  const runs = [
    // the backs of the great houses on Further Lane: privet, with a garden gate into each
    { kind: 'hedge', pts: [[0, 72.6], [20, 72.6], [34, 72.4]], gaps: [[10, 72.6, 1.2], [27.4, 72.4, 1.2]] },
    { kind: 'hedge', pts: [[66, 73], [80, 73], [90, 72.8]], gaps: [[78, 73, 1.4]] },
    { kind: 'hedge', pts: [[111, 72.2], [124, 72.2], [140, 72.4]], gaps: [[118.6, 72.2, 1.2], [131, 72.4, 1.2]] },
    { kind: 'hedge', pts: [[142.6, 72], [160, 72], [176, 72]], gaps: [[150, 72, 1.2], [168, 72, 1.2]] },
    // between the estates on the dunes
    ...[[20.4, 79], [34.6, null], [65.4, 80], [160.6, 79]].map(([x, gy]) => ({ kind: 'hedge', pts: [[x, 73], [x, roadY(DUNE, x) - 1.7]], gaps: gy ? [[x, gy, 1.3]] : [] })),
    // along Dune Road before the gardens, following its bends (gates at every drive)
    ...[[0, 20.4, [5.2]], [20.6, 34.4, [27]], [66, 91.2, [79.6, 85.6]], [110.6, 140, [111.6, 121.4]], [142.6, 160.4, [150]], [160.8, 176, [161.8]]].map(([x0, x1, gs]) => ({ kind: 'hedge', h: 14,
      pts: Array.from({ length: Math.ceil((x1 - x0) / 3) + 1 }, (_, i) => { const x = Math.min(x1, x0 + i * 3); return [x, roadY(DUNE, x) - 1.7]; }), gaps: gs.map(g => [g, roadY(DUNE, g) - 1.7, 1.5]) })),
    // the inland houses: privet on Further Lane with their gates; the Montauk house's own lane
    { kind: 'hedge', pts: [[112.6, 60.8], [127, 60.8]], gaps: [[119.4, 60.8, 1.6]], h: 14 },
    { kind: 'hedge', pts: [[128, 61.2], [144, 61.2]], gaps: [[135, 61.2, 1], [138.6, 61.2, .9]], h: 14 },
    { kind: 'picket', pts: [[145.6, 61.8], [156.4, 61.8]], gaps: [[150.4, 61.8, .9]] },
    { kind: 'hedge', pts: [[158, 61.8], [176, 61.8]], gaps: [[171.4, 61.8, 1.6]], h: 14 },
    { kind: 'hedge', pts: [[168.6, 60.8], [169.4, 58], [167, 56.2]], h: 12, solid: false },
    // the meadow's old stone wall, with the stile where the mown path goes over
    { kind: 'stone', pts: [[80.2, 61.6], [80.6, 64], [80.6, 69.6]], gaps: [[80.6, 66.6, .8]] },
    // the Ashby estate's privet on the lane, the polo field's white rails, the farm's stone walls and rails
    { kind: 'hedge', pts: [[25, 69.6], [40, 69.6]], gaps: [[32, 69.6, 1.6]] },
    { kind: 'picket', sharp: true, pts: [[48.6, 58.2], [63.6, 58.2], [63.6, 68.8], [48.6, 68.8], [48.6, 58.2]], gaps: [[56, 68.8, 1.2]], c: '#f6f2ea', h: 9 },
    { kind: 'stone', pts: [[69, 50.6], [84, 50.4]], gaps: [[76.4, 50.5, 1]] },
    // the courts at Linden Hill
    { kind: 'picket', sharp: true, pts: [[0, 46.6], [17.4, 46.6]], gaps: [[9, 46.6, 1]], c: '#2f4a3a' },
    // the dunes: rope fences either side of the sandy paths, down to the beach
    ...DUNEPATHS.flatMap(pts => [-1, 1].map(s => ({ kind: 'rope', pts: pts.map(([x, y]) => [x + s * 1.3, y]), solid: false }))),
    // the woods: a split rail along the model house's lawn, a stone wall round the spring
    { kind: 'rail', pts: [[105.6, 31.6], [112, 31.6]], c: '#7a6048' },
    { kind: 'stone', pts: [[146.6, 21.4], [150, 22.6], [154.4, 21.6]], gaps: [[150, 22.6, .8]] },
    // the bluff: a rail at its edge, open at the top of the steps
    { kind: 'rail', pts: [[158.6, 94.2], [162, 96.6], [166, 96.8]], c: '#8a7458', solid: false },
  ];

  // ==== DAYS ==== what places are for by day (data/days.js): the first tee and a putting green behind the club, a mounting
  // block in the Dunns' yard, kayaks on their rack by the pond, paddleboards on the bay beach
  Pp('tee_box', 15, 56.6, { name: 'The first tee', desc: 'Two white markers, a ball washer, a bench for waiting, and the first fairway running away between the copper beeches. Members and their guests.' });
  Pp('putting_green', 15.4, 51.2, { w: 2, d: 2, name: 'The putting green', desc: 'Close-mown, true as a billiard table. A red flag on the cup.' });
  Pp('mounting_block', 88.4, 48.4, { name: 'The mounting block', desc: 'Three worn steps, a saddle on its rack, a bucket. The Dunns hire out the quiet horses by the hour.' });
  Pp('kayak_rack', 92.2, 82.6, { name: 'Kayaks for the pond', desc: 'Three kayaks on a rack, paddles leaning. A painted sign: FOR ANYONE · PUT THEM BACK.' });
  Pp('sup_rack', 116.4, 13.2, { name: 'Paddleboards', desc: 'Three boards standing in a rack on the sand, and paddles. Bikes & Boards keeps them here for the bay.' });
  // ==== /DAYS ====
  // ---- the market on Saturday mornings, on the square ----
  const markets = [{ id: 'saturday', days: ['sat'], hours: [7.5, 13], name: 'The Saturday market', props: [
    { t: 'market_stall', x: 68, y: 20.4, w: 3, c: '#2f6a8a', goods: 'fish', goods2: 'fish', label: 'Day boat fish' },
    { t: 'market_stall', x: 82.6, y: 23.4, w: 3, c: '#6aa040', goods: 'veg', goods2: 'fruit', label: 'Dunn Farm' },
    { t: 'market_stall', x: 82.6, y: 26.6, w: 3, c: '#c8783a', goods: 'bread', goods2: 'pies', label: 'Pies & bread' },
    { t: 'market_stall', x: 74.6, y: 30.8, w: 3, c: '#c86ad8', goods: 'flowers', label: 'Cut flowers' },
    { t: 'market_stall', x: 86.6, y: 22, w: 3, c: '#e8a828', goods: 'honey', goods2: 'fruit', label: 'Springs honey' },
  ] }];

  // ---- where the camera opens out: stand still here a moment (or climb the lighthouse) ----
  const viewpoints = [
    { id: 'point', at: [76.4, 9.4], r: 2.2, look: [52, 12], zoom: .74, name: 'The point', golden: 'Sunset over the bay from the point: the water gone to gold, the masts in the basin black against it.', say: ['The whole harbour from here: the village round its basin, the wharf, the moorings swinging to the tide.', 'Wind off the water, gulls hanging on it. The light comes round and round above you.'] },
    { id: 'lighthouse', at: [80, 4.4], r: 1.4, look: [84, 30], zoom: .6, act: 'view:lighthouse', ms: 14000, name: 'The lighthouse gallery' },
    { id: 'telescope', at: [83.6, 6.6], r: .8, look: [128, 8], zoom: .78, act: 'view:telescope', ms: 8000 },
    { id: 'cove', at: [166.4, 89.8], r: 1.8, look: [165, 100], zoom: .76, name: 'The top of the steps', say: ['Below you, the cove: a half-moon of sand, the water so clear you can see the rocks under it.'] },
    { id: 'pond', at: [93.6, 84.8], r: 2, look: [102, 77], zoom: .8, name: 'The pond', golden: 'The sun goes down behind the reeds and Georgica Pond turns to copper.', say: ['The pond lies still, the boathouse doubled in it.'] },
    { id: 'glade', at: [169.6, 29.4], r: 2.6, look: [169, 27], zoom: .86, name: 'The hidden glade' },
    { id: 'wharf', at: [55.4, 3], r: 2, look: [40, 4], zoom: .8, name: 'The end of the wharf', golden: 'The end of the wharf at sunset: the bay on fire, a sail coming home across it.' },
  ];

  // ---- named spots outdoors (tiles): where people stand, sit, swim ----
  const spots = {
    ice_cream: [53, 2, 'stand'], wharf_end: [57, 3, 'sit'], fountain: [70, 25.4, 'stand'], farm_stand: [63, 51, 'stand'], dot_lot: [40, 35, 'stand'],
    linden_tennis: [5, 52, 'play'], linden_croquet: [8, 55, 'play'], polo: [55, 63, 'play'], hollow: [126, 92.6, 'sit'], sloane_spot: [128, 102, 'stand'],
    square: [76, 30, 'stand'], busker_square: [82, 27, 'stand'], busker_front: [43.4, 18, 'stand'],
    // where a new game falls back to, where a blackout leaves you (the dunes), what's behind the title screen
    spawn: [76, 30, 'stand'], blackout: [124, 92, 'lie'], title: [124, 80],
  };
  const labels = [
    { text: 'Sag Harbor', x: 41, y: 23.8, area: true }, { text: 'The Springs', x: 140, y: 26, area: true, size: 30 }, { text: 'Northwest Woods', x: 150, y: 38, area: true, size: 30 },
    { text: 'Front Street', x: 40, y: 17.9, road: true }, { text: 'Main Street', x: 30, y: 36.9, road: true }, { text: 'Montauk Highway', x: 150, y: 43.2, road: true },
    { text: 'Further Lane', x: 30, y: 70.4, road: true }, { text: 'Dune Road', x: 60, y: 88.6, road: true }, { text: 'Ocean Road', x: 68, y: 55, road: true },
    { text: 'Main Beach', x: 90, y: 101, area: true }, { text: 'Georgica Pond', x: 103, y: 78, area: true, size: 26 }, { text: 'Linden Hill', x: 9, y: 46, area: true, size: 26 },
    { text: 'The Atlantic', x: 88, y: 113, area: true, size: 44 }, { text: 'Sag Harbor Bay', x: 22, y: 4, area: true, size: 30 }, { text: 'Long Point', x: 84, y: 9, area: true, size: 22 },
    { text: 'The Green', x: 44, y: 54.6, area: true, size: 22 }, { text: 'The Square', x: 80, y: 31.6, area: true, size: 20 }, { text: 'The cove', x: 168, y: 101.4, area: true, size: 20 },
    { text: 'Dunn Farm', x: 78, y: 56, area: true, size: 22 },
  ];
  const Z = (name, x, y, w, h) => ({ name, x, y, w, h });
  const zones = [
    Z('Front Street', 16, 9, 54, 11), Z('The Long Wharf', 50, 0, 11, 10), Z('The harbour', 16, 12, 51, 16), Z('The square', 66, 17, 26, 16), Z('Main Street', 0, 34, 96, 5),
    Z('The west bank', 0, 12, 16, 26), Z('The Long Point', 70, 0, 22, 12), Z('The Green', 22, 39, 42, 19), Z('Linden Hill', 0, 46, 22, 26), Z('The Ashby estate', 22, 57, 26, 13), Z('The polo field', 48, 57, 16, 13),
    Z('The meadow', 78, 60, 19, 11), Z('The hay field', 63, 58, 10, 12), Z('The Dunn farm', 66, 38, 31, 27), Z('The spring', 144, 13, 12, 10), Z('The hidden glade', 165, 24, 11, 9),
    Z('Further Lane', 0, 69, W, 3), Z('Georgica Pond', 90, 62, 22, 26), Z('The Arden house', 110, 50, 17, 11), Z('The Hart estate', 127, 50, 17, 11), Z("Delphine's saltbox", 144, 50, 13, 12), Z("Julian's Montauk house", 157, 50, 19, 12),
    Z('Villa Sole', 0, 72, 20, 15), Z('The Halloway house', 20, 72, 15, 15), Z('The Dune Club', 35, 72, 30, 15), Z('The Hart beach house', 65, 72, 27, 15), Z('Grand Dune', 108, 72, 31, 15), Z("Dev's glass house", 139, 72, 22, 15), Z('Seawatch', 160, 72, 16, 15),
    Z('The hidden cove', 158, 89, 18, 15), Z('Dune Road', 0, 87, W, 2), Z('The dunes', 0, 89, W, 8), Z('Le Bleu', 40, 96, 20, 8), Z('Main Beach', 0, 96, W, 10), Z('The ocean', 0, 105, W, 15),
    // the wide ones last: where you are is the first area that holds you
    Z('The Springs', 104, 15, 64, 27), Z('Northwest Woods', 94, 10, 82, 40), Z('Sag Harbor', 0, 0, 96, 46),
  ];
  // ==== NATURE ==== the cabin at Cedar Pond and the woods round it (map-cabin.js); its zone before the wide ones
  cabinDecor({ Pp }); scatter.push(...cabinScatter); zones.unshift(...cabinZones(Z)); Object.assign(spots, cabinSpots); labels.push(...cabinLabels); viewpoints.push(...cabinViewpoints);
  // ==== /NATURE ====
  return { props, scatter, runs, markets, viewpoints, spots, labels, zones, beachCamps };
}
