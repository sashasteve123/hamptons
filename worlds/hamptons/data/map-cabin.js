// NATURE: the cabin at Cedar Pond, and the woods it stands in (the map's east end, past the hidden glade). A big timber
// cabin nobody lives in, for anyone to stay in: a kitchen garden, a greenhouse, an orchard, berry bushes and bees, a
// woodpile, a fire pit by the water, a dock with a rowboat, a hammock between two oaks. Reached by a gravel lane off the
// Montauk Highway and a footpath up through the orchard, or on foot from the hidden glade. Nobody in sight.
// Also: the bay constable's hut at the head of the Long Wharf, where a shellfish permit costs a few dollars.
// Positions in tiles (16 world units). Read by map.js (ground, the building) and map-decor.js (props, zones, spots).
// The pieces' pictures are engine/render/props-nature.js; what you can do with them is engine/sim/nature.js.

// the cabin: its front door is the tile below the middle of its front wall (dx 6)
export const CABIN = { x: 178, y: 18, w: 12, d: 6, door: [184, 24] };

export function cabinGround({ blob, curve, way }) {
  // the clearing: a long meadow from the hidden glade to the pond, mown round the cabin and its garden
  blob('meadow', [[174.2, 16.4], [181, 14.6], [189, 14.8], [192.2, 17.4], [193.6, 21.6], [194.8, 28], [197, 31.8], [204, 32.2], [207.6, 34.6], [206.4, 40.2], [194, 40.4], [182, 40.6], [174.6, 40.2], [173.8, 32.2], [173.6, 22]]);
  blob('lawn', [[175.4, 24.8], [191.4, 24.8], [191.8, 31.2], [190.4, 34], [175, 34]], { amp: .8 });
  // Cedar Pond: deep, still, cedar-dark at the edges, reeds at the far end
  blob('pond', [[192.4, 15.6], [196, 13.6], [204, 13.4], [208.6, 16], [209, 24], [207, 30], [201.6, 31.8], [197, 30.8], [195, 27.6], [194.2, 22.6], [193.2, 18.6]]);
  // the lane in from the highway, a turnaround under the oaks, and the footpath up through the orchard to the porch
  way('gravel', [[187.8, 41.8], [187.2, 40.2], [186.4, 38.8]], 2);
  blob('gravel', [[182.6, 37.4], [189.2, 37.4], [189.4, 39.6], [182.4, 39.8]]);
  curve('trail', [[184.5, 37.6], [184.5, 34], [184.5, 30], [184.5, 25.2]], 1.2);
  // the dock out into the pond (fishing from the end; the rowboat tied alongside)
  curve('dock', [[194.4, 24.5], [198.6, 24.5]], 1.2);
  // the old way in through the woods: from the hidden glade, a faint trail to the cabin's lawn
  way('trail', [[172.6, 27.4], [174.4, 26.2], [176.6, 25.4]], 1.1, { amp: 1.2 });
}

export function cabinBuilding(B) {
  return B('cabin', 'The cabin at Cedar Pond', 'cape', CABIN.x, CABIN.y, CABIN.w, CABIN.d, {
    wall: '#8a6242', trim: '#b8976a', roof: '#4c5446', siding: 'clapboard', porch: true, chimneys: 1, dormers: 2, shutters: '#3e5a3a', boxes: true, doorColor: '#5a3a24', roses: false,
    doors: [{ dx: 6 }] });
}

export function cabinDecor({ Pp }) {
  const props = [];
  const P = (t, x, y, o = {}) => { const p = Pp(t, x, y, o); props.push(p); return p; };
  const oak = (x, y, o = {}) => P('wood_tree', x, y, { kind: 'old_oak', seed: Math.round(x * 5 + y * 3), ...o });
  // ---- the porch: two rockers, a swing, the honour box by the door ----
  P('rocker', 179.4, 23.4, { walk: true, name: 'A rocking chair on the porch', desc: 'Hickory, the arms worn pale where a hundred hands have rested. It faces the garden and, past it, the orchard.' });
  P('rocker', 181, 23.4, { walk: true, c: '#5a6a4a', name: 'A rocking chair on the porch', desc: 'Painted green once. The cushion is a patchwork of somebody\'s old shirts.' });
  P('porch_swing', 186.6, 23.2, { walk: true, name: 'The porch swing', desc: 'A slatted swing on two chains, a quilt folded on it. It creaks on the outswing, every time, like a clock.' });
  P('honour_box', 183.2, 23.6, { walk: true, name: 'The honour box', desc: 'A tin box nailed to the porch post, a slot in its lid, a card in a plastic sleeve: STAY AS LONG AS YOU LIKE. LEAVE WHAT\'S FAIR. LEAVE IT AS YOU FOUND IT.' });
  // ---- by the cabin: the woodpile and the chopping block, the hammock, the fire pit by the water ----
  P('woodpile', 190.4, 21.6, { name: 'The woodpile', desc: 'Split oak and cherry stacked under a lean-to roof, the axe sunk in the chopping block beside it.' });
  oak(190.2, 17.6, { scale: .9 }); oak(193.2, 17.2, { scale: .85, seed: 41 });
  P('hammock', 191.7, 18.6, { name: 'A hammock between two oaks', desc: 'Strung between two old oaks at the water\'s edge. From it you can see the whole pond and nothing else.' });
  P('firepit', 191.8, 27.4, { name: 'The fire pit', desc: 'A ring of fieldstones by the water, ash from somebody\'s last good evening, logs pulled round it to sit on.' });
  P('log', 192.4, 25.8, { len: 2, name: 'A log seat by the fire', desc: 'Rolled up to the fire pit and sat on smooth.' });
  P('log', 192.4, 29.2, { len: 2, name: 'A log seat by the fire', desc: 'Rolled up to the fire pit and sat on smooth.' });
  P('stump', 190.6, 28, { name: 'A stump by the fire', desc: 'A seat for the one who tends the fire.' });
  P('boat', 199.6, 25.8, { boat: 'row', c: '#3a6a5a', name: 'The cabin\'s rowboat', desc: 'A green rowboat tied to the dock, oars shipped, a bailing can under the seat.' });
  P('swim_ladder', 198.2, 24.2, { walk: true, name: 'The swimming ladder', desc: 'Three iron rungs down off the end of the dock into water the colour of tea.' });
  P('dock_post', 194.4, 23.4); P('dock_post', 198.6, 23.4);
  [[193.2, 17.6], [193.8, 19.2], [194.4, 20.6], [196.4, 30.4], [198.2, 31.2], [203.4, 31.6], [205.8, 30.6]].forEach(([x, y]) => P('reeds', x, y, { walk: true })); // reeds along the shore
  // ---- the kitchen garden (the raised beds are LOOPS': data/hobbies.js), the greenhouse, the herb spiral, compost, bees ----
  P('greenhouse', 175.4, 30.2, { name: 'The greenhouse', desc: 'Old windows salvaged from a church, puttied into a cedar frame. Inside: tomatoes in winter, seedlings in March, and the smell of warm earth.' });
  P('herb_spiral', 189.4, 31.6, { name: 'The herb spiral', desc: 'A coil of fieldstones built up into a little tower: thyme and rosemary on the dry top, mint and parsley in the damp at its foot.' });
  P('compost', 179.4, 32.6, { name: 'The compost heap', desc: 'Three bays of slatted boards: this year, last year, and the black crumbly gold of the year before.' });
  P('cold_frame', 177.2, 32.6, { name: 'A cold frame', desc: 'A low box with a glass lid, propped open on a stick on warm days: lettuces in November, under glass.' });
  P('beehive', 202.8, 34.2, { name: 'A beehive', desc: 'A white hive on cinder blocks at the meadow\'s edge. The bees come and go over the wildflowers in a steady hum.' });
  P('beehive', 204.4, 34.4, { name: 'A beehive', c: '#e8d8a8', desc: 'A hive painted the yellow of butter. On its roof, a brick, and a note: BE GENTLE. THEY KNOW.' });
  P('beehive', 206, 34.2, { name: 'A beehive', c: '#c8d8e0', desc: 'The oldest hive, grey-blue, the paint weathered to silk.' });
  // ---- the orchard (apples, pears, peaches, plums, cherries), either side of the path ----
  [[176.8, 35, 'apple'], [179.2, 35, 'pear'], [181.6, 35, 'peach'], [177.8, 37.8, 'plum'], [180.2, 37.8, 'cherry'],
    [187.2, 35, 'apple'], [189.6, 35, 'pear'], [192, 35, 'apple'], [190.8, 37.8, 'plum'], [193.2, 37.6, 'peach'], [192.6, 32.6, 'cherry']].forEach(([x, y, kind], i) =>
    P('fruit_tree', x, y, { kind, id: `orchard_${i}`, seed: i * 7 + 3, name: { apple: 'An apple tree', pear: 'A pear tree', peach: 'A peach tree', plum: 'A plum tree', cherry: 'A cherry tree' }[kind], desc: '' }));
  // ---- berry bushes along the meadow, south of the pond ----
  [[195.4, 33.6, 'blueberry'], [197.6, 33.8, 'blackberry'], [199.8, 34, 'raspberry'], [196.6, 36.4, 'blueberry'], [199, 36.4, 'currant']].forEach(([x, y, kind], i) =>
    P('berry_bush', x, y, { kind, id: `berries_${i}`, seed: i * 11 + 5, name: { blueberry: 'A highbush blueberry', blackberry: 'A blackberry bramble', raspberry: 'Raspberry canes', currant: 'A red currant bush' }[kind] }));
  // ---- lanterns on the porch and the path, a signpost at the turnaround, a bench on the shore ----
  P('lantern', 177.6, 24.6); P('lantern', 185.6, 33.8); P('lantern', 183.4, 37.2);
  P('signpost', 182.2, 38.8, { arms: [['The cabin', 1], ['The highway', -1]] });
  P('bench', 200.8, 32.2, { c: '#8a6a4a', id: 'cedar_pond_bench', name: 'A bench above the pond', desc: 'Two planks on two stumps, facing the water. Somebody carved CEDAR POND and a year too worn to read.' });
  P('wheelbarrow', 186.6, 31.6, { walk: true, name: 'A wheelbarrow', desc: 'Red once, full of weeds pulled this morning and a trowel.' });
  // ---- the bay constable's hut at the head of the Long Wharf: shellfish permits ----
  P('trustees', 58.8, 12.4, { name: 'The bay constable\'s hut', desc: 'A white shingled hut with a window that slides open. TOWN TRUSTEES · SHELLFISH PERMITS · TIDE TABLES.' });
  return props;
}

// trees and undergrowth for the woods east of the glade (scattered by rule, only on forest ground)
export const cabinScatter = [
  { t: 'wood_tree', on: ['forest'], area: [174, 6, 34, 56], n: 70, seed: 51, gap: 1, params: i => ({ kind: 'tall_pine', scale: .85 + (i % 5) * .07 }) },
  { t: 'wood_tree', on: ['forest'], area: [174, 6, 34, 56], n: 34, seed: 53, gap: 1, params: i => ({ kind: 'beech', scale: .8 + (i % 4) * .1 }) },
  { t: 'wood_tree', on: ['forest'], area: [174, 6, 34, 40], n: 22, seed: 57, gap: 0, params: i => ({ kind: 'birch', scale: .85 + (i % 3) * .12 }) },
  { t: 'wood_tree', on: ['forest'], area: [174, 6, 34, 56], n: 10, seed: 59, gap: 2, params: i => ({ kind: 'old_oak', scale: .8 + (i % 3) * .1 }) },
  { t: 'wood_tree', on: ['forest'], area: [174, 6, 34, 56], n: 12, seed: 61, gap: 1, params: i => ({ kind: 'spruce', scale: .9 + (i % 3) * .1 }) },
  { t: 'wood_tree', on: ['forest', 'meadow'], area: [174, 12, 34, 30], n: 10, seed: 63, gap: 1, params: i => ({ kind: 'dogwood', scale: .85 + (i % 3) * .1 }) },
  { t: 'boulder', on: ['forest'], area: [174, 8, 34, 50], n: 6, seed: 65, params: i => ({ scale: .6 + (i % 3) * .2 }) },
  { t: 'wood_tree', on: ['grass', 'meadow'], area: [176, 62, 32, 26], n: 16, seed: 69, gap: 2, params: i => ({ kind: i % 3 ? 'tall_pine' : 'old_oak', scale: .8 + (i % 4) * .08 }) },
];
export const cabinZones = Z => [Z('The cabin at Cedar Pond', 174, 12, 35, 29)];
export const cabinSpots = { cabin_porch: [184, 25, 'stand'], cabin_dock: [197, 24.5, 'stand'], cabin_fire: [190.6, 28.6, 'sit'], cabin_garden: [182, 27.6, 'stand'], cabin_swim: [200, 22, 'swim'] };
export const cabinLabels = [{ text: 'Cedar Pond', x: 201, y: 22, area: true, size: 22 }];
export const cabinViewpoints = [
  { id: 'cedar_pond', at: [198, 24.5], r: 1.4, look: [201, 22], zoom: .84, name: 'The end of the dock', golden: 'The sun goes down behind the pines and Cedar Pond turns to honey, then to ink. Somewhere a loon.', say: ['Nobody knows you\'re here. That\'s the point.', 'The pond holds the whole sky and the pines upside down in it.'] },
];
