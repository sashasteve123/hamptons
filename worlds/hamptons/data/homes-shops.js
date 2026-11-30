// Shops and venues on the East End built from one logical template: the shop floor runs from the street
// door (bottom wall) back to the rear wall, where the shelves, the art or the stage go. When someone lives
// there, their back room opens off the side of the shop near the rear (never between the street and the
// counter): an iron bed with a nightstand, a washstand, a chair, and a folding bed for anyone who misses
// the last ride home. Counters face the door; whoever works stands behind them.
import { plan } from '../../../engine/world/plan.js';
import { F, Wd } from './homes-core.js';

// o.w / o.h: the shop floor's outer size (default 14 x 10); the back room (o.keeper) is added to the right.
// o.windows: rear-wall windows (default two). o.back / o.backDecor: extra things for the back room.
// o.bed: the keeper's bed and things (c, c2, throw, rug, chair, clothes, things, name, desc, and rail: what hangs on the peg rail).
// Behind the back room, through a door in its far wall, a little shower room (toilet, basin, towel, shower); o.shower overrides
// the shower's name, desc, tile and towel, o.showerRoom its walls and floor.
// o.more: further rooms beyond the template ({ w: the scene's new width, rooms, doors, doorsV, windows, exits }), for a
// fitting room, a darkroom or a wing of locker rooms; their furniture goes in o.furniture or o.back as usual.
function shop(id, name, o) {
  const w = o.w || 14, h = o.h || 10, keeper = o.keeper, bw = keeper ? 4 : 0, bx = w, ex = Math.floor(w / 2);
  const rooms = [{ name, x: 1, y: 2, w: w - 2, h: h - 3, wall: o.wall }];
  if (keeper) rooms.push({ name: 'The back room', owner: keeper, x: bx, y: 2, w: bw, h: h - 3, floor: o.backFloor || 'pine', wall: o.backWall || { paper: 'floral', c: '#f4ece0', c2: '#d89aa8' }, curtain: '#f6f2ea' });
  const sx = bx + bw + 1; // the shower room, behind the back room
  if (keeper) rooms.push({ name: 'The shower room', x: sx, y: 2, w: 3, h: 5, floor: 'tile', wall: { paper: 'tile', c: '#eef0ea' }, ...o.showerRoom });
  const m = o.more || {};
  const p = plan({ w: m.w || (keeper ? sx + 4 : w), h, rooms: [...rooms, ...(m.rooms || [])], doors: [...(keeper ? [[w - 1, 4], [sx - 1, 6]] : []), ...(m.doors || [])], doorsV: m.doorsV,
    windows: [...(o.windows || [[3, 1], [w - 4, 1]]), ...(keeper ? [[bx + 1, 1], [sx + 1, 1]] : []), ...(m.windows || [])], exits: { A: [[ex, h - 1]], ...m.exits } });
  const b = o.bed || {};
  const back = keeper ? [
    F('basin', bx, 2, 1, 1, { things: ['brush'], name: 'A washstand', desc: 'A china basin, a jug, a looking-glass gone soft at the edges.' }),
    F('nightstand', bx + 1, 2, 1, 1, { wood: b.wood || 'white', things: b.things || ['book', 'glass'] }),
    F('bed', bx + 2, 2, 2, 3, { id: keeper + '_bed', owner: keeper, frame: 'iron', wood: 'white', c: b.c || '#f6f2ea', c2: b.c2 || '#e6d8c8', pillow: '#ffffff', throw: b.throw, name: b.name || 'A narrow iron bed', desc: b.desc || 'Made tight every morning before the shop opens.' }),
    F('rug', bx, 5, 4, 2, { pattern: 'persian', c: b.rug || '#d8b8a0', c2: '#8a5a4a' }),
    F('rail', bx, 6, 1, 1, { clothes: b.clothes || ['#f4f0e8', '#2a3a5a', '#c8b8a0'], shoes: false, name: 'A peg rail', desc: b.rail || 'Two shirts, a good jacket, an apron.' }),
    F('cot', bx + 2, h - 3, 2, 1, { id: id + '_spare', spare: true, c: '#c8b8a0', name: 'A folding bed', desc: 'Kept made up behind the door for anyone who misses the last ride home.' }),
    F('armchair', bx, h - 2, 1, 1, { c: b.chair || '#c8a888', cushion: '#f2e8d8' }),
    ...(o.back || []),
    // the shower room: a toilet, a basin, a towel on the rail, and a shower in the corner
    F('toilet', sx, 2, 1, 1), F('basin', sx + 1, 2, 1, 1, { things: ['glass', 'brush'], name: 'The basin', desc: 'A toothbrush in a glass, a bar of soap worn to a sliver, and a mirror with the silver going at the corners.' }),
    F('towel', sx + 2, 2, 1, 1, { c: (o.shower || {}).towel || '#e8dcc8' }), F('rug', sx, 3, 1, 3, { c: '#e8dcc8', c2: '#8a5a4a' }), F('plant', sx + 2, 3, 1, 1, { kind: 'orchid' }),
    F('tub', sx + 1, 5, 2, 2, { kind: 'shower', taps: 'chrome', tile: '#e4e8e2', use: 'shower', name: 'The shower', desc: 'Squeezed in behind the back room: white tiles, a hand-me-down shower head, and hot water for exactly as long as you need it, if you need it for six minutes.',
      acts: [{ t: 'Take a shower', time: 10, wet: true, fresh: 55, mood: 2, say: ['Six minutes of hot water, then a polite lukewarm, then cold. You are out at five and three-quarters, like a local.'] }], ...(o.shower || {}) }),
  ] : [];
  return { id, name, floor: o.floor || 'oak', cap: o.cap || '#34302e', wall: o.wall || { paper: 'plain', c: '#f2ece2' }, curtain: o.curtain || '#f2ece2', ...p,
    furniture: [...(o.furniture || []), ...back], decor: [...(o.decor || []), ...(o.backDecor || [])] };
}

const RED = '#a8202e', GILT = '#d8b04a';

export default [
  // ---------------------------------------------------------------- the pharmacy: a soda fountain on the left, Eli's dispensary on the right
  shop('pharmacy', 'Sag Harbor Pharmacy', { keeper: 'eli', shower: { towel: '#9ac0c8', desc: 'White tiles scrubbed with something from the dispensary, a shower head he descaled himself, and a bar of carbolic. It smells, faintly and reassuringly, of a hospital.' }, floor: 'checker', wall: { paper: 'tile', c: '#eef4f2' }, windows: [[3, 1], [7, 1]],
    bed: { c2: '#9ac0c8', chair: '#2f6a6a', things: ['book', 'pills'], rail: 'Two white coats, a cardigan with leather buttons, and a dark suit kept for funerals, of which he attends a great many.', desc: 'Hospital corners, made before six. The habit of a man who has not been late for anything in forty years.' },
    furniture: [
      // the soda fountain along the left wall, three red stools, the menu and the neon over the back bar
      F('counter', 1, 3, 6, 1, { c: '#2f6a6a', top: '#f2ece2', shelf: true, things: ['icecream', 'glass', 'coffee', 'icecream', 'glass', 'icecream'], name: 'The soda fountain', desc: 'Marble top, chrome taps, root beer floats since 1931. Every child in Sag Harbor has sat here with a sundae.',
        acts: [
          { t: 'Order a root beer float', money: -4, mood: 6, time: 15, say: ['A fluted glass, two scoops going to foam, a spoon as long as your hand. It tastes exactly like being nine years old.'] },
          { t: 'Share a black-and-white soda', with: true, money: -4, mood: 5, f: 5, time: 20, say: ['One glass, two straws. You knock foreheads going for the last of it, and {who} laughs so hard the whole counter turns round.'], alone: ['You ask for two straws out of habit, and drink from both.'] },
          { t: 'Ask for an egg cream', money: -3, mood: 4, time: 10, say: ['There is no egg in it and no cream. The fountain has been explaining this since 1931. It is perfect anyway.'] }] }),
      F('stool', 2, 4, 1, 1, { id: 'soda_stool_1', c: '#c8283a' }), F('stool', 4, 4, 1, 1, { id: 'soda_stool_2', c: '#c8283a' }), F('stool', 6, 4, 1, 1, { id: 'soda_stool_3', c: '#c8283a' }),
      F('pendant', 2, 4, 1, 1, { c: '#2f6a6a' }), F('pendant', 5, 4, 1, 1, { c: '#2f6a6a' }),
      // Eli's side: the apothecary wall, the compounding desk, the prescription counter facing the door
      F('counter', 8, 2, 5, 1, { c: '#7a4a32', top: '#f2ece2', shelf: true, things: ['pills', 'perfume', 'pills', 'pills'], name: 'The apothecary wall', desc: 'A hundred little mahogany drawers, blue glass jars on top, every label in copperplate.',
        acts: [{ t: 'Read the labels on the jars', say: ['Tincture of iodine, syrup of figs, oil of cloves, gentian violet. And one cobalt bottle sealed with wax since the shop opened, which Eli says he keeps for sentimental reasons.'] }] }),
      F('boxes', 8, 4, 1, 1, { name: 'Cartons from Riverhead', desc: 'Noxzema, Coppertone and Bayer, still taped. Eli unpacks after closing, so nobody sees what anybody ordered.' }),
      F('desk', 10, 4, 2, 1, { wood: 'mahogany', chair: false, things: ['lamp', 'pills', 'book'], name: 'The compounding desk', desc: 'A brass scale, a mortar and pestle, the poison book with its own key.',
        acts: [{ t: 'Turn the pages of the poison book', say: ['Every bottle of arsenic and strychnine sold since the shop opened, signed for in ink: rat poison for the farms, mostly, in careful farm hands. Eli takes it back from you, kindly, and locks it.'] }] }),
      F('ceiling_fan', 6, 7, 1, 1),
      F('table', 2, 6, 3, 1, { c: '#ffffff', things: ['perfume', 'lipstick', 'perfume', 'brush'], name: 'The cosmetics table', desc: 'Coty powder, cold cream, sun oil, and a lipstick called Sag Harbor Rose.',
        acts: [
          { t: 'Try the Sag Harbor Rose', polish: 4, mood: 2, say: ['A stroke on the back of your hand, then your mouth. In the little counter mirror you look like someone with somewhere to be.'] },
          { t: 'Buy a bottle of sun oil', money: -6, mood: 2, say: ['Coconut, in brown glass. The whole beach will smell like you by four.'] }] }),
      F('umbrella_stand', 1, 6, 1, 1, { name: 'Beach umbrellas, for sale', desc: 'Striped canvas furled tight in a milk churn. By ten on an August Saturday there are none left.',
        acts: [{ t: 'Buy a beach umbrella', money: -14, mood: 2, say: ['Blue and white stripes, furled under your arm. You look like a person with a plan for the afternoon.'] }] }),
      F('counter', 9, 7, 3, 1, { c: '#2f6a6a', top: '#f2ece2', things: ['pills', 'clock', 'post', 'pills'], name: 'The prescription counter', desc: 'He knows what everyone takes. He has never said a word.',
        acts: [
          { t: 'Ask for something for the morning after', money: -3, hangover: 30, say: ['Two aspirin fizzing in a glass of seltzer, slid across without a word. Eli has seen your evening before. He has seen everybody\'s.'] },
          { t: 'Ask for something to help you sleep', mood: 2, say: ['He looks at you over his glasses for a long moment. "Warm milk, a dull book, and bed before two. It works better than anything I keep in the back." He doesn\'t charge you for it.'] }] }),
      F('bookshelf', 2, 8, 2, 1, { h: 24, wood: 'white', name: 'Magazines and paperbacks', desc: 'Vogue, Town & Country, this week\'s Star, and a wire rack of paperbacks with the beach still in their pages.',
        acts: [{ t: 'Leaf through Town & Country', say: ['Someone you know is in the party pages, laughing, a glass held exactly right. You put the magazine back face down.'] }] }),
      F('telephone', 1, 8, 1, 1, { name: 'The pay telephone', desc: 'A dime in the slot, a wooden shelf for your elbow. Half the summer\'s arrangements are made here, in a whisper, between prescriptions.' }),
      F('plant', 5, 8, 1, 1, { kind: 'fern' }), F('plant', 12, 8, 1, 1, { kind: 'palm' }),
    ],
    decor: [
      Wd('sconce', 1, 2),
      Wd('menu', 2, 2, { name: 'The fountain menu', desc: 'White letters on black felt: egg cream, lime rickey, black-and-white, and a sundae named for a ferry captain nobody remembers.' }),
      Wd('neon', 4, 2, { w: 2, text: 'Sodas', c: '#ff7a9a', name: 'A neon sign', desc: 'Pink script, humming. The S flickers when the fridge kicks in.' }),
      Wd('mirror', 6, 2),
    ],
    back: [F('radio', 17, 8, 1, 1, { wood: 'walnut', name: "Eli's radio", desc: 'Tuned low to the classical station all night. He says the violins keep the pipes from knocking.' })],
    backDecor: [Wd('painting', 16, 2, { w: 2, colors: ['#f6efdc', '#efe4cc', '#f2e8d2'], pw: 12, ph: 9, h: 16, frame: '#3a2a20', name: 'His licence, framed', desc: 'Licensed to practise pharmacy in the State of New York. The frame is the only thing in the room he dusts.' })] }),

  // ---------------------------------------------------------------- the florist: buckets on every surface, Rosa behind the wrapping counter
  // Rosalind Finch: peonies at seven, roses by noon, funeral lilies on Fridays, and Seawatch every Sunday.
  shop('florist', "Rosa's Flowers", { keeper: 'rosalind', shower: { towel: '#e8a0b0', tile: '#e8f0e4', desc: 'Green tiles, a bucket of peonies resting in the tray because the cold water keeps them, and a hook for her apron. She showers around the flowers.' }, showerRoom: { wall: { paper: 'tile', c: '#e6f0e2' } }, floor: 'terracotta', wall: { paper: 'boards', c: '#e8f0e4' }, windows: [[5, 1], [11, 1]],
    bed: { c2: '#f2c6d2', throw: '#e88aa8', chair: '#9ab88a', things: ['flowers', 'book'], rail: 'Two smocks stiff with pollen, a cardigan, and a navy dress for church.', desc: 'A quilt she made the winter her husband died, roses on every square.' },
    furniture: [
      // the back wall: the sink where everything drinks overnight, the morning's buckets, the long white boxes
      F('counter', 1, 2, 3, 1, { c: '#6a8a5a', top: '#f2ece2', sink: true, things: ['flowers', 'flowers', 'flowers'], name: 'The flower sink', desc: 'A brass tap over a deep stone sink. Peonies, garden roses and sweet peas drink here overnight in galvanised buckets.',
        acts: [{ t: 'Breathe in', mood: 3, say: ['Wet stems, cold water, cut green. It smells like the inside of a garden at six in the morning.'] }] }),
      // the cold room: a walk-in cooler behind two glass doors, where the roses wait for their orders
      F('fridge', 4, 2, 1, 1, { c: '#dcebe6', name: 'The cold room', desc: 'A walk-in cooler behind two glass doors, misted on the inside: tomorrow\'s wedding in buckets, forty white roses for the Dune Club, and the gardenias that bruise if you breathe on them.',
        acts: [{ t: 'Step into the cold room', mood: 3, say: ['Thirty-eight degrees and the smell of every flower at once. Your breath shows. Rosa says, from the counter, "Shut the door, they\'re not paying for the heat."'] }] }),
      F('fridge', 5, 2, 1, 1, { c: '#dcebe6', name: 'The cold room', desc: 'The second glass door, stencilled ROSA\'S FLOWERS, EST. 1951, and a thermometer taped to it that Rosa checks more often than the clock.' }),
      F('flower_buckets', 6, 2, 4, 1, { kinds: ['peonies', 'roses', 'tuberoses', 'peonies', 'roses'], name: "The morning's cut", desc: 'Delphinium, foxglove and garden roses from Bridgehampton, in at seven and still wet.',
        acts: [{ t: 'Tuck a rose behind your ear', polish: 4, mood: 2, say: ['Rosa clicks her tongue, then fixes it so it sits properly.'] }] }),
      F('boxes', 10, 2, 1, 1, { colors: ['#fbf8f2', '#f2f0ea', '#e8f0e4'], name: 'Long white boxes', desc: 'For roses by the dozen, stacked and waiting, a spool of green ribbon on top.' }),
      F('plant', 11, 2, 1, 1, { kind: 'orchid' }), F('plant', 12, 2, 1, 1, { kind: 'palm', scale: 1.2 }),
      // the wrapping counter, Rosa behind it facing the door
      F('flower_buckets', 1, 4, 2, 1, { kinds: ['tuberoses', 'tuberoses'], name: 'Lilies for Friday', desc: 'White lilies, every Friday, for whoever is being buried. On the East End there is always someone.',
        acts: [{ t: 'Smell them', say: ['Heavy and sweet, a little like church. You step back sooner than you meant to.'] }] }),
      F('counter', 3, 4, 5, 1, { c: '#6a8a5a', top: '#f2ece2', things: ['flowers', 'book', 'post', 'flowers', 'flowers'], name: 'The wrapping counter', desc: 'Brown paper on a roll, satin ribbon on spools, florist\'s wire, and the book of standing orders for every big house on the lane.',
        acts: [
          { t: 'Buy a bunch of peonies', money: -18, mood: 4, say: ['Rosa wraps them in brown paper and ties the string with one hand, without looking. "Cut the stems again tonight," she says. "Nobody ever does."'] },
          { t: 'Read the standing orders', say: ['Grand Dune: hydrangeas, Mondays, blue only. The Dune Club: forty white roses for the lobby. Linden Hill: whatever is in season, as long as it is not orange. Seawatch: Sundays. No card.'] }] }),
      F('flower_buckets', 9, 4, 3, 1, { kinds: ['hydrangea', 'hydrangea', 'roses'], name: 'Hydrangeas', desc: 'Blue, white, and the faded green they go in September. Every house on Dune Road wants blue.',
        acts: [{ t: 'Pick out the bluest one', mood: 2, say: ['You hold one up to the window. Rosa tells you it is blue because the soil is sour, which feels like a lesson about something.'] }] }),
      F('plant', 12, 5, 1, 1, { kind: 'fiddle' }),
      // the floor: a bride's bouquet half-wired, yesterday's roses at half price, peonies by the door
      F('table', 5, 6, 1, 1, { round: true, c: '#ffffff', things: ['flowers'], name: "A bride's bouquet, half made", desc: 'Gardenias and lily of the valley, wired one stem at a time for a Saturday wedding at Christ Church.',
        acts: [{ t: 'Hold it, just to see', mood: 2, say: ['You hold it at your waist and catch yourself in the window. Rosa says nothing, which is kind of her.'] }] }),
      F('table', 1, 7, 3, 1, { c: '#e8e2d4', things: ['dying_roses', 'flowers', 'dying_roses'], name: 'Going over', desc: 'Yesterday\'s roses at half price. Rosa cannot bring herself to throw them out.',
        acts: [{ t: 'Buy the half-price roses', money: -4, mood: 3, say: ['Rosa throws in a stem of sweet pea for nothing and looks relieved, as if you have taken in a stray.'] }] }),
      F('table', 9, 7, 3, 1, { c: '#ffffff', things: ['flowers', 'flowers', 'flowers', 'flowers'], name: 'Peonies', desc: 'Pink, cream, and the dark red the girls buy for their mothers when they have something to apologise for.',
        acts: [{ t: 'Choose some for someone', with: true, money: -18, mood: 3, f: 6, say: ['You choose the dark red ones and hand them to {who} still in their paper. {who} holds them like they might go off.'], alone: ['You choose the dark red ones, and then cannot decide who they are for.'] }] }),
      F('flower_buckets', 1, 8, 2, 1, { kinds: ['roses', 'peonies'], name: 'Buckets by the door', desc: 'Sweet peas and garden roses, priced in chalk on the side, for the summer people who never quite come in.' }),
      F('plant', 5, 8, 1, 1, { kind: 'fern' }),
      F('boxes', 11, 8, 1, 1, { colors: ['#fbf8f2', '#f2f0ea', '#e8f0e4'], name: "Today's deliveries", desc: 'Tied in green ribbon, each with a card in Rosa\'s round hand: Grand Dune, the Dune Club, a girl on Further Lane who will not know who sent them.' }),
      F('plant', 12, 8, 1, 1, { kind: 'fern' }),
    ],
    decor: [
      Wd('menu', 1, 2, { name: 'The order board', desc: 'Chalk on slate: Saturday, a wedding, forty bunches of gardenia. Monday, Grand Dune. In the corner, every week, in smaller letters: Seawatch.' }),
      Wd('shelf', 6, 2, { w: 2, things: ['flowers', 'bell_jar', 'flowers'], name: 'A shelf of vases', desc: 'Milk glass, pewter and one Venetian vase she will not sell, whatever anyone offers.' }),
      Wd('painting', 8, 2, { w: 2, colors: ['#f4ecdc', '#e8d8c0', '#9ab88a'], pw: 20, ph: 12, frame: '#6a8a5a', name: 'Pressed flowers, framed', desc: 'Pansies, a fern, a single dog rose, labelled in faded ink. A summer from before she had the shop.' }),
      Wd('hat_peg', 10, 2, { c: '#e8d4a4', band: '#e88aa8', name: 'Her delivery hat', desc: 'A wide straw hat with a pink band, for the drive along Dune Road with the van windows down.' }),
    ],
    back: [F('table', 17, 8, 1, 1, { round: true, c: '#ffffff', things: ['flowers'] })],
    backDecor: [Wd('painting', 16, 2, { w: 2, colors: ['#f6efe4', '#f2d6dc', '#9ab88a'], pw: 12, ph: 9, h: 15, frame: '#d8b04a', name: 'Her wedding bouquet, under glass', desc: 'Pressed flat, browned at the edges, every petal still there. She has never let anyone else frame flowers for her.' })] }),

  // ---------------------------------------------------------------- the boutique: rails along the back and side, a three-way mirror, a velvet chair
  // Maison Blanche: where the summer set buys what it wears to be looked at, and the mothers sit and say "turn around".
  shop('boutique', 'Maison Blanche', { floor: 'herringbone', wall: { paper: 'panel', c: '#fbf8f2' }, windows: [[5, 1]],
    // the fitting room off the back corner, behind a velvet curtain, beside the chair where the mothers sit
    more: { w: 18, rooms: [{ name: 'The fitting room', x: 14, y: 2, w: 3, h: 3, floor: 'carpet', wall: { paper: 'stripe', c: '#fbf2f4', c2: '#f4d8e0' } }], doors: [[13, 3]] },
    floorColor: { carpet: '#f2dce2' },
    furniture: [
      // the back wall: the day rail, the new arrivals, the scent table, the mirror
      F('rail', 1, 2, 4, 1, { id: 'boutique_rail_1', clothes: ['#ffffff', '#f4d8e0', '#1d1a1c', '#e8c070', '#c8e0f0'], name: 'The day rail', desc: 'Linen shifts, silk shirts the colour of milk, a sundress cut so simply it costs twice as much.',
        acts: [{ t: 'Flick through the hangers', say: ['Click, click, click, and then you stop at one and do not know why, and that is how it always starts.'] }] }),
      F('plant', 5, 2, 1, 1, { kind: 'orchid', pot: '#f4ece4' }),
      F('rail', 6, 2, 4, 1, { id: 'boutique_rail_2', clothes: ['#c8283a', '#ffffff', '#9ac0e0', '#1d1a1c', '#2f6a4a'], name: 'New arrivals', desc: 'Off the boat from Le Havre on Tuesday, steamed on Wednesday, half of it reserved by Thursday.' }),
      F('vanity', 10, 2, 1, 1, { mirror: 'gilt', stool: false, things: ['perfume', 'perfume'], name: 'The scent table', desc: 'Joy, Shalimar, and a French one with no name on the bottle.',
        acts: [{ t: 'Try the one with no name', polish: 3, mood: 2, say: ['Fig leaves, and someone\'s cigarette on a terrace after dark. You will be asked about it all evening, and you will not say.'] }] }),
      F('mirror_stand', 11, 2, 1, 1, { name: 'The three-way mirror', desc: 'Gilt, angled so you can see the back of yourself. Most people would rather not.' }),
      F('side_table', 12, 2, 1, 1, { c: '#f4ece4', things: ['flowers'] }),
      // the evening rail, this week's dress on the form, the handbags, the velvet chair facing the mirror
      F('rail', 1, 4, 3, 1, { clothes: ['#1d1a1c', '#d8b04a', '#1f2e52', '#f2d6dc'], name: 'The evening rail', desc: 'Sequins, silk crepe, a black dress that has been tried on by half the summer set and bought by none.',
        acts: [{ t: 'Try on the black dress', polish: 5, mood: 3, time: 15, say: ['It fits. It fits beautifully. It fits everyone, which is the trouble with it. You hang it back for the next girl.'] }] }),
      F('dress_form', 5, 4, 1, 1, { dress: '#f4d8e0', name: "This week's dress", desc: 'Pale pink silk faille, pinned at the waist, turned to face the window so the whole of Main Street can want it.',
        acts: [{ t: 'Ask the price', say: ['It is written on a card, turned face down. That is the price.'] }] }),
      F('table', 9, 4, 2, 1, { c: '#f4ece4', things: ['silver_box', 'perfume', 'silver_box'], name: 'Handbags and shoes', desc: 'A quilted bag on a gold chain, satin mules in a row like sugared almonds.',
        acts: [{ t: 'Hold the quilted bag', mood: 2, say: ['It weighs nothing at all and costs more than a car. The chain is cold against your wrist. You give it back slowly.'] }] }),
      F('armchair', 12, 4, 1, 1, { facing: 'left', c: '#7a2a4a', cushion: '#f4d8e0', name: 'The velvet chair', desc: 'Where the mothers sit and say "turn around".',
        acts: [{ t: 'Say "turn around"', with: true, f: 4, say: ['{who} turns, and turns again, and you say no to the dress and yes to the shoes, and {who} agrees about the shoes.'], alone: ['You sit and say it to the mirror. The mirror turns around. It is still you.'] }] }),
      F('rug', 4, 5, 5, 3, { pattern: 'persian', c: '#f4e4e4', c2: '#d8b8b8' }),
      F('table', 5, 6, 2, 1, { round: true, c: '#ffffff', things: ['silver_box', 'pearls', 'perfume'], name: 'Scarves and gloves', desc: 'Silk carrés folded like letters, kid gloves in every pastel.',
        acts: [{ t: 'Knot a silk scarf at your throat', polish: 4, mood: 2, say: ['Blue and white, a loose knot to one side. Suddenly you look like you own a boat.'] }] }),
      F('chandelier', 6, 7, 1, 1),
      // the chaise for husbands, the glass counter, the hatboxes and bags waiting to go
      F('chaise', 1, 7, 3, 1, { c: '#f4d8e0', name: 'A chaise for waiting husbands', desc: 'Pink velvet, worn shiny on one arm, beside a stack of yachting magazines nobody has opened.',
        acts: [{ t: 'Wait like a husband', time: 20, energy: 5, say: ['You cross your legs, look at your watch twice and sigh once, nicely. It is surprisingly restful.'] }] }),
      F('clutter', 4, 8, 1, 1, { walk: true, n: 2, seed: 3, shoes: true, clothes: ['#f4d8e0', '#d8b04a'], name: 'Mules, tried and left', desc: 'Satin, kitten heels, one pink pair and one gold, kicked off by the chaise mid-decision.',
        acts: [{ t: 'Try the gold ones', polish: 2, mood: 2, say: ['Half a size too big, and you walk the length of the rug in them anyway, like a girl in a film.'] }] }),
      F('floor_lamp', 5, 8, 1, 1),
      F('counter', 9, 7, 3, 1, { c: '#1d1a1c', top: '#f2ece2', things: ['perfume', 'tiffany', 'pearls', 'perfume'], name: 'The counter', desc: 'Black lacquer under glass: a tray of pearls that are not for sale to just anyone.',
        acts: [{ t: 'Ask to see the pearls', say: ['The tray comes out. Then a long, polite look at you. Then the tray goes back under the glass. Not today, apparently.'] }] }),
      F('plant', 12, 7, 1, 1, { kind: 'palm' }),
      F('shopping_bags', 11, 8, 1, 1, { bags: [['#fbf8f2', '#1d1a1c'], ['#1d1a1c', '#fbf8f2'], ['#f4d8e0', '#fbf8f2']], name: 'Bags to be collected', desc: 'Black and white Maison Blanche bags, tissue folded over the tops, a name on each in silver pen.',
        acts: [{ t: 'Read the names', say: ['Mrs Arden. Miss Lin. Mrs Vanderhalte, on account, again. You read no further: it feels like reading someone\'s post.'] }] }),
      F('boxes', 12, 8, 1, 1, { name: 'Hatboxes', desc: 'Striped hatboxes from Paris, stacked by the door for whoever is going to the polo on Sunday.',
        acts: [{ t: 'Try on a hat', polish: 3, mood: 2, say: ['Wide, white, a black ribbon. Very polo. Very somebody else. You put it back in its tissue.'] }] }),
      // the fitting room: a long mirror, a hook of things to try, a little chair for your own clothes
      F('rail', 14, 2, 1, 1, { clothes: ['#1d1a1c', '#f4d8e0', '#ffffff'], shoes: false, name: 'Hooks of things to try', desc: 'Whatever the vendeuse thinks you should try, which is never quite what you came in for, and always the one you buy.' }),
      F('mirror_stand', 15, 2, 1, 1, { name: 'The fitting-room mirror', desc: 'Full length, gilt, lit from both sides by a pink shade. Maison Blanche has never lost a sale to this mirror.' }),
      F('side_table', 16, 2, 1, 1, { c: '#f4ece4', things: ['flowers', 'pearls'], name: 'A pincushion and a peony', desc: 'For the vendeuse, who pins you where you stand and tells you it will be let out by Thursday.' }),
      F('rug', 14, 3, 3, 2, { round: true, c: '#f4e4e4', c2: '#d8b8b8' }),
      F('chair', 16, 4, 1, 1, { c: '#f4d8e0', name: 'A little gilt chair', desc: 'For your own clothes, folded, while you stand in somebody else\'s idea of you.' }),
    ],
    decor: [
      Wd('sconce', 4, 2),
      Wd('sketches', 12, 2, { n: 3, name: 'Drawings from the Paris collections', desc: 'Pen and wash: three girls in full skirts, signed by someone who is dead and very famous.' }),
    ] }),

  // ---------------------------------------------------------------- the gallery: a hang along the long wall, a bench to look from, Juno's desk
  // The Vanderhaltes' gallery, run by Simon and kept by Juno, who pours the wine, minds the red dots and sleeps in the back.
  shop('gallery', 'The Vanderhalte Gallery', { keeper: 'juno', shower: { towel: '#1d1a1c', tile: '#ececea', desc: 'Grey concrete, a rain head, nothing on the ledge but one bottle of something Japanese. She calls it the only finished room in the building.' }, showerRoom: { floor: 'concrete', wall: { paper: 'tile', c: '#e8e8e6' } }, floor: 'concrete', wall: { paper: 'plain', c: '#f8f8f6' }, windows: [[1, 1], [12, 1]],
    backWall: { paper: 'plain', c: '#e8e6e0' }, backFloor: 'oak',
    bed: { c2: '#1d1a1c', rug: '#e8e2d8', chair: '#1d1a1c', things: ['book', 'glass'], clothes: ['#1d1a1c', '#1d1a1c', '#f4f0e8'], rail: 'Three black dresses, all the same, and a silk shirt borrowed from an opening and never given back.', desc: 'Black sheets, a stack of auction catalogues under the pillow.' },
    furniture: [
      F('plant', 1, 2, 1, 1, { kind: 'fiddle' }), F('plant', 12, 2, 1, 1, { kind: 'fiddle' }),
      F('leaning_art', 4, 2, 1, 1, { name: 'Waiting to be hung', desc: 'Two canvases face to the wall, chalked on the back: "Thursday, left of the door, NOT next to the pink one."',
        acts: [{ t: 'Turn one round', say: ['A grey sea under a bruised sky, painted fast and angry. The gallery sells sunsets. This one will go back to the Springs unsold.'] }] }),
      F('sculpture', 10, 3, 1, 1, { kind: 'abstract', name: 'A silver box on a plinth', desc: 'By a sculptor from the Springs. Do not touch, says the card.',
        acts: [{ t: 'Touch it anyway', say: ['Cold, and lighter than it looks. Juno says "please" from across the room without looking up.'] }] }),
      F('sculpture', 3, 5, 1, 1, { kind: 'bronze', name: 'A bronze on a plinth', desc: 'A girl diving, the size of a fist, balanced on one toe. Price on application.',
        acts: [{ t: 'Walk all the way round it', say: ['From the front she is diving. From the back she is falling. The card does not say which the sculptor meant.'] }] }),
      F('rug', 4, 6, 5, 2, { c: '#ece6dc', c2: '#cfc6b8' }),
      F('bench', 5, 6, 3, 1, { wood: 'walnut', name: 'The bench', desc: 'Walnut, armless, set square to the hang. For looking. Nobody looks for long.',
        acts: [{ t: 'Look for a long time', time: 20, mood: 4, say: ['You give the red one twenty minutes. Somewhere in the second ten it stops being paint and starts being the sea at night.'] }] }),
      F('desk', 10, 5, 2, 1, { wood: 'white', things: ['lamp', 'book', 'flowers'], name: 'The front desk', desc: 'The price list is kept in a drawer. If you have to ask, Juno will tell you anyway.',
        acts: [{ t: 'Ask for the price list', say: ['Typed on heavy cream card, every title, every size, not one price. "That\'s the price list," Juno says. "The prices are in my head. Ask me about one."'] }] }),
      F('easel', 1, 6, 1, 1, { colors: ['#c83a3a', '#f2e8d0', '#2a4a7a', '#e8c070'], name: 'A canvas not yet hung', desc: 'Still tacky at the edges. Simon wants it up by Thursday whether the paint agrees or not.' }),
      F('easel', 12, 5, 1, 1, { colors: ['#7fb6d6', '#f2c6d2', '#f6f2ea', '#2a5a8a'], name: 'A seascape on approval', desc: 'Lent by a dealer for the weekend, in case a Vanderhalte guest falls for it.' }),
      F('table', 2, 8, 2, 1, { c: '#ffffff', things: ['champagne', 'glass', 'glass', 'glass'], name: "Thursday's opening", desc: 'Glasses already out. The Vanderhaltes like an opening to look as if it is still going.',
        acts: [{ t: 'Take a glass of the opening wine', drink: 4, say: ['Warm, Portuguese, faintly of cork. You hold it like Bordeaux and frown at a painting, which is the whole of an opening.'] }] }),
      F('side_table', 8, 8, 1, 1, { c: '#1d1a1c', things: ['book'], name: "The visitors' book", desc: 'Black leather on a black stand by the door, a fountain pen on a chain.',
        acts: [{ t: 'Read the signatures', say: ['Margaret Vanderhalte, at every opening, in the same violet ink. Under her, a line of names from the society pages, and one child\'s drawing of a whale.'] },
          { t: 'Sign your name', mood: 1, say: ['You sign with a flourish under a name you recognise from the papers, and then wish you had signed smaller.'] }] }),
      F('trunk', 11, 8, 2, 1, { c: '#b8a080', name: 'A crate from Paris', desc: 'Stencilled FRAGILE and HAUT. Nobody has opened it yet.',
        acts: [{ t: 'Read the shipping labels', say: ['Le Havre, then New York, then a farm truck from Riverhead. Insured for a sum with so many noughts that you count them twice.'] }] }),
    ],
    decor: [
      Wd('painting', 2, 2, { w: 2, style: 'abstract', colors: ['#c83a3a', '#f2e8d0', '#2a4a7a', '#e8c070'], pw: 26, ph: 18, h: 10, frame: '#1d1a1c', name: 'Untitled, red and blue', desc: 'Six feet of colour by a painter who lived in the Springs and quarrelled with everyone. The card says Price on application, which means a great deal.',
        acts: [{ t: 'Stand back from it', mood: 2, say: ['Close to, it is just paint. From the middle of the room it is a night sea with a light on it, and you have to sit down.'] }] }),
      Wd('portrait', 5, 2, { pw: 14, ph: 20, h: 9, hair: '#14121a', dress: '#1d1a1c', name: 'A woman in black', desc: 'A Southampton hostess, oil on board, a cigarette holder and the look of someone who has already left the party. Not for sale. Simon says that about everything he likes.' }),
      Wd('painting', 7, 2, { w: 2, colors: ['#9ac0d8', '#f2e8d0', '#4a7a5a'], pw: 28, ph: 18, h: 10, frame: '#f6f2ea', name: 'Georgica at evening', desc: 'The pond going pink, then gold. The gallery sells one of these a week. The painter calls them the rent.' }),
      Wd('painting', 10, 2, { style: 'abstract', colors: ['#f2c6d2', '#e8c070', '#7fb6d6'], pw: 14, ph: 18, h: 10, frame: '#1d1a1c', seed: 5, name: 'A small pink abstract', desc: 'The size of a dinner plate and the price of a car. Two red dots on the card: someone sold it twice, and somebody at Grand Dune will have to explain.' }),
    ],
    back: [F('boxes', 17, 8, 1, 1, { colors: ['#1d1a1c', '#f8f8f6', '#e8e2d8'], name: 'Auction catalogues', desc: 'Sotheby\'s, Christie\'s, Parke-Bernet, years of them, the good lots turned down at the corner in Juno\'s small neat hand.' })],
    backDecor: [Wd('painting', 17, 2, { style: 'abstract', colors: ['#2a5a8a', '#7fb6d6', '#f2e8d0'], pw: 10, ph: 9, h: 15, frame: '#1d1a1c', seed: 3, name: 'The one nobody bought', desc: 'Small and stormy, by a painter from the Springs who gave it to her the night the show closed without a single red dot. She hung it where she can see it from bed.' })] }),

  // ---------------------------------------------------------------- the cinema: velvet rows facing the screen, a lobby with the candy counter by the door
  // Walter Voight has run the projector for longer than anyone can remember. Back row, the girls cry; front row, the boys pretend not to.
  shop('cinema', 'The Sag Harbor Cinema', { keeper: 'walter', shower: { towel: '#a8202e', desc: 'Behind the projection booth, a tiled shower with a poster for Some Like It Hot curling off the wall above the taps. The steam has given Marilyn a softer focus.' }, h: 12, floor: 'carpet', wall: { paper: 'velvet', c: '#5a2a3a' }, windows: [],
    backWall: { paper: 'stripe', c: '#e8dcc8', c2: '#d8c4a8' },
    bed: { c2: '#8a1a2a', chair: '#5a2a3a', things: ['book', 'ashtray'], clothes: ['#1d1a1c', '#8a6a4a', '#c8b8a0'], rail: 'A dinner jacket from the cinema\'s grand nights, two cardigans, and a brown work coat with its pockets full of splicing tape.', desc: 'Under a poster for Roman Holiday. He sleeps through the matinee bells.' },
    furniture: [
      // the house: three rows each side of a red aisle, all facing the screen
      F('rug', 6, 2, 2, 7, { c: '#8a1a2a', c2: GILT }),
      F('sofa', 2, 3, 4, 1, { facing: 'up', id: 'cinema_row_1', c: RED, cushions: [], name: 'The front row', desc: 'Where the boys sit, heads tipped back, pretending the scary part isn\'t.',
        acts: [{ t: 'Sit far too close', mood: 2, say: ['Audrey Hepburn is the size of a house and you can see every lash. Your neck will never forgive you. It was worth it.'] }] }),
      F('sofa', 8, 3, 4, 1, { facing: 'up', id: 'cinema_row_4', c: RED, cushions: [] }),
      F('sofa', 2, 5, 4, 1, { facing: 'up', c: RED, cushions: [] }), F('sofa', 8, 5, 4, 1, { facing: 'up', id: 'cinema_row_2', c: RED, cushions: [] }),
      F('sofa', 2, 7, 4, 1, { facing: 'up', id: 'cinema_row_3', c: RED, cushions: [], name: 'The back row', desc: 'Velvet worn to the nap on the arms. Walter says this is where the girls cry, and where nobody watches the film.',
        acts: [{ t: 'Hold hands in the dark', with: true, f: 8, mood: 5, time: 30, say: ['Somewhere in the second reel {who}\'s hand finds yours on the armrest and stays there. Neither of you could say afterwards what the film was about.'], alone: ['You sit in the back row on your own and cry at the station scene, as the girls do. Nobody sees. That is what the back row is for.'] }] }),
      F('sofa', 8, 7, 4, 1, { facing: 'up', id: 'cinema_row_5', c: RED, cushions: [] }),
      F('chandelier', 7, 5, 1, 1),
      // the lobby by the doors: candy, popcorn, the soda counter, lost property
      F('pastry_case', 1, 9, 3, 1, { c: RED, name: 'The candy counter', desc: 'Jujubes, Raisinets, Goobers, and Necco wafers nobody has bought since the war, still in the case.',
        acts: [{ t: 'Buy a box of Jujubes', money: -1, mood: 3, say: ['You will lose a filling to them by the second reel. It is the tradition of the house.'] }] }),
      F('popcorn', 4, 9, 1, 1, { name: 'The popcorn machine', desc: 'Red and gold, popping since three in the afternoon. The whole of Main Street smells of it at dusk.',
        acts: [{ t: 'Buy a bag of popcorn', money: -2, mood: 3, say: ['Red-striped paper, too much butter, too hot to hold. You eat half of it before the lights go down.'] }] }),
      F('floor_lamp', 5, 9, 1, 1),
      F('counter', 9, 9, 3, 1, { c: '#1d1a1c', top: '#f2ece2', things: ['icecream', 'coffee', 'glass', 'icecream'], name: 'The soda counter', desc: 'Coca-Cola in the little glass bottles, Dixie cups of vanilla with a wooden spoon in the lid.',
        acts: [{ t: 'Buy a Dixie cup', money: -1, mood: 3, say: ['Vanilla, rock hard, a wooden paddle for a spoon. You pull the lid off and lick it first, like everybody does.'] }] }),
      F('plant', 12, 9, 1, 1, { kind: 'palm' }),
      F('boxes', 1, 10, 1, 1, { colors: ['#e8dcc8', '#c8b8a0', '#f2ece2'], name: 'Lost property', desc: 'Three umbrellas, a single kid glove, a cardigan, and a pair of tortoiseshell sunglasses nobody has claimed since July.',
        acts: [{ t: 'Go through lost property', say: ['A programme from Private Lives, a lipstick in a gold case, a love letter with no names in it. You put it all back, the letter last.'] }] }),
      F('side_table', 10, 10, 1, 1, { c: '#1d1a1c', things: ['clock'], name: 'The ticket stand', desc: 'Walter sells the tickets himself, off a roll of red ones, and tears them at the same stand: a brass box for the stubs and a card in capitals: NO TALKING DURING THE PICTURE. WALTER.' }),
    ],
    decor: [
      Wd('painting', 3, 2, { w: 8, colors: ['#9ac8e8', '#f2d6dc', '#2a5a8a'], pw: 118, ph: 22, h: 6, frame: '#1d1a1c', name: 'The screen', desc: 'Silver once, now the soft grey of a seashell. Tonight it says Roman Holiday, which Walter shows whenever he is allowed to.',
        acts: [{ t: 'Watch the picture', fade: true, time: 120, mood: 10, say: ['Rome, a Vespa, Gregory Peck pretending his hand has been bitten off. You cry at the press conference. Everybody does. Walter, up in the booth, does too.'] }] }),
      Wd('painting', 2, 2, { colors: [RED, '#6a1422', '#8a1a2a'], pw: 14, ph: 26, h: 2, frame: '#6a1422', name: 'The curtains', desc: 'Red velvet with a gold fringe, drawn open by hand on a rope before every show. Walter\'s one concession to theatre.' }),
      Wd('painting', 11, 2, { colors: [RED, '#6a1422', '#8a1a2a'], pw: 14, ph: 26, h: 2, frame: '#6a1422', name: 'The curtains', desc: 'The other side, tied back with a gold rope. When the lights go down they tremble very slightly, which is Walter, testing.' }),
      Wd('sconce', 1, 2), Wd('sconce', 12, 2),
    ],
    back: [
      F('trunk', 16, 7, 2, 1, { c: '#8a8a86', name: 'Film cans', desc: 'Dented tins labelled in grease pencil: the cartoons, the newsreel, and a print of Casablanca he was supposed to send back to the distributor a long time ago.',
        acts: [{ t: 'Read the labels', say: ['Casablanca, reels one to four. Under it, in his hand: "Do not return. Nobody will ask." Nobody has.'] }] }),
      F('tripod', 17, 5, 1, 1, { name: 'A projector lens on a stand', desc: 'He takes the spare lens apart on Sundays, cleans every piece with a chamois, and puts it back together for no one.' }),
    ],
    backDecor: [Wd('painting', 16, 2, { w: 2, style: 'poster', bg: '#1d1a1c', pw: 10, ph: 9, h: 14, frame: '#d8b04a', name: 'A poster for Roman Holiday', desc: 'Audrey on the back of a Vespa, a little faded along one edge where the morning sun gets in.' })] }),

  // ---------------------------------------------------------------- the general store: shelves of everything, a bakery table, the register by the door
  // Where Dune Road and the Springs queue for the same papers, the Dunns' peaches and the coffee that is always on.
  shop('general_store', 'General Store', { floor: 'pine', wall: { paper: 'boards', c: '#f2ece2' }, windows: [[4, 1], [8, 1]],
    furniture: [
      // the back wall, with a gap in the middle for the notice board everybody stops to read
      F('shelves', 1, 2, 3, 1, { goods: 'pantry', tall: true, wood: 'oak', name: 'Coffee, tea and tins', desc: 'Chock full o\'Nuts, Earl Grey, sardines, peaches in syrup, and one tin of caviar nobody has asked about in years.' }),
      F('boxes', 4, 2, 1, 1, { name: 'Crates of peaches from the Dunns', desc: 'White peaches, still warm from the truck, a hand-lettered card: DUNN FARM, PICKED THIS MORNING.',
        acts: [{ t: 'Buy a peach', money: -1, mood: 3, say: ['It runs down your wrist all the way along Main Street and you do not care at all.'] }] }),
      // DUTIES: the post office: a brass grille at the back, under the notice board, where Lola posts an envelope every Monday at eleven
      F('counter', 5, 2, 2, 1, { id: 'post_counter', c: '#6a5a4a', top: '#d8c8a8', things: ['post', 'post'], name: 'The post office window', desc: 'A brass grille, a scale, a drawer of stamps and a ledger of registered letters. The East End\'s post comes and goes through here, eight till five, and Gus sorts it on the counter every morning.',
        acts: [{ t: 'Buy a stamp', money: -1, say: ['A three-cent stamp off a sheet, torn along the perforations with great ceremony. You now own a very small piece of the United States.'] },
          { t: 'Ask if there\'s anything for you', say: ['They look in the pigeonhole. Nothing today. The pigeonhole is very polite about it.', 'A circular for the church fair, and a postcard of Capri addressed to somebody else. You hand it back.'] }] }),
      F('boxes', 8, 2, 1, 1, { name: 'Corn, still in the husk', desc: 'Silver Queen, a dozen to a crate, the silk still damp.',
        acts: [{ t: 'Pick out a dozen ears', money: -3, say: ['You peel back the husks to check, the way the farm wives do, and get a look from the farm wives.'] }] }),
      F('shelves', 9, 2, 3, 1, { goods: 'pantry', tall: true, wood: 'oak', name: 'Shelves of everything', desc: 'Soap, string, sun oil, Bazooka gum, birthday candles, flashlight batteries for hurricane season.' }),
      F('fridge', 12, 2, 1, 1, { c: '#e8f0ec', notes: true, name: 'The cold case', desc: 'Milk in glass bottles, Coca-Cola, a dozen Dunn eggs, and a note taped to the door: THE LATCH STICKS. PULL, DON\'T YANK.',
        acts: [{ t: 'Take a Coca-Cola', money: -1, mood: 2, energy: 3, say: ['The little glass bottle, so cold it hurts your hand. You pop the cap on the edge of the counter like everybody\'s brother.'] }] }),
      // the aisles: groceries, paperbacks and maps, the old men's board by the shelves
      F('shelves', 2, 4, 3, 1, { goods: 'pantry', wood: 'oak', name: 'Groceries', desc: 'Jam from the church fair, maple syrup, Saltines, a pyramid of Campbell\'s that nobody dares take the top can from.' }),
      F('bookshelf', 8, 4, 3, 1, { h: 30, name: 'Paperbacks and maps', desc: 'Beach novels, tide tables, road maps of the East End, a cookbook from the church ladies.',
        acts: [{ t: 'Buy a tide table', money: -1, say: ['A little yellow booklet, every high and low water until Labor Day. You fold it into your pocket like a timetable for the sea.'] }] }),
      F('chair', 12, 4, 1, 1, { c: '#b5814f' }),
      F('table', 12, 5, 1, 1, { round: true, c: '#b5814f', things: ['backgammon'], name: 'The old men\'s table', desc: 'A checkerboard worn pale in the middle and a coffee can of bottle-cap checkers. The same two men have been losing to each other here for thirty years.',
        acts: [{ t: 'Play a game of checkers', with: true, time: 30, mood: 5, f: 4, say: ['{who} plays fast and cheats slightly, and wins, and then explains how you could have won.'], alone: ['You play a game against the empty chair. It beats you, which is humbling.'] }] }),
      F('chair', 12, 6, 1, 1, { facing: 'up', c: '#b5814f' }),
      F('boxes', 1, 6, 1, 1, { name: 'Bags of charcoal and ice', desc: 'For the beach, for the clambake, for whatever is happening on Further Lane tonight.' }),
      F('table', 5, 6, 3, 1, { c: '#e8dcc8', things: ['croissant', 'croissant', 'coffee', 'croissant'], name: 'The bakery table', desc: 'Rye from Riverhead, crumb cake, doughnuts under a glass dome, and the coffee that is always on.',
        acts: [
          { t: 'Buy a doughnut and a coffee', money: -1, mood: 3, energy: 4, say: ['Cinnamon sugar on your fingers, coffee in a paper cup with a handle you fold out yourself. Breakfast of the whole East End.'] },
          { t: 'Split a slice of crumb cake', with: true, money: -1, mood: 3, f: 4, say: ['You break it in half and {who} takes the bigger half without a flicker of shame.'], alone: ['You buy a slice to share and eat both halves on the bench outside.'] }] }),
      // by the door: the penny candy, the register, the papers and the sunflowers
      F('pastry_case', 1, 7, 3, 1, { c: '#2f5a8a', name: 'The penny-candy case', desc: 'Licorice whips, Mary Janes, wax lips. The children of the rich count out their pennies like anyone else.',
        acts: [{ t: 'Buy a pair of wax lips', money: -1, mood: 3, say: ['You put them on and pull a face in the glass of the case. A child of about six nods, deeply impressed.'] }] }),
      F('counter', 9, 7, 3, 1, { c: '#6a4a33', top: '#e8dcc8', things: ['cigarettes', 'clock', 'coffee', 'post'], name: 'The register', desc: 'Brass, with a bell that rings on every sale, a jar of matchbooks, and the slate where the locals run a tab and the summer people don\'t.' }),
      F('flower_buckets', 1, 8, 2, 1, { kinds: ['roses', 'peonies'], name: 'Flowers by the bucket', desc: 'Zinnias, sweet William and blowsy garden roses, five stems for a dollar, in buckets by the door.',
        acts: [{ t: 'Buy an armful', money: -2, mood: 3, say: ['Zinnias in every colour that clashes, wrapped in yesterday\'s Star. You carry them out like a prize.'] }] }),
      F('table', 5, 8, 2, 1, { c: '#e8dcc8', things: ['book', 'book'], name: 'The papers', desc: 'The East End Star, the Times, the Post, held down against the draught from the door with a beach stone.',
        acts: [{ t: 'Buy the Star', money: -1, say: ['Page one: a yacht race, a zoning row, a lost dog. Inside, the tide tables and the church suppers. You read the tide tables first, like a local.'] }] }),
      F('pendant', 4, 7, 1, 1, { c: '#2f5a8a' }), F('pendant', 10, 8, 1, 1, { c: '#2f5a8a' }), F('ceiling_fan', 7, 6, 1, 1),
      F('boxes', 12, 8, 1, 1, { name: 'Firewood bundles', desc: 'Split oak, tied with twine, for the beach fires the town pretends not to allow.' }),
    ],
    decor: [
      Wd('poems', 5, 2, { n: 6, name: 'The notice board', desc: 'Room to let over the bookshop, no musicians. Babysitter wanted, Further Lane, French a plus. Lost on Main Beach: one tortoiseshell comb, of sentimental value. Church supper Thursday: bring a dish.',
        acts: [{ t: 'Pin up a card of your own', mood: 1, say: ['You write it in capitals and pin it over a card for a lawnmower. By tomorrow somebody will have pinned something over yours.'] }] }),
      Wd('menu', 7, 2, { name: 'The price board', desc: 'Chalk: corn, peaches, eggs, the papers. Coffee is "whatever you think is fair", which is to say a dime.' }),
    ] }),

  // ---------------------------------------------------------------- the hardware store: Frank behind his counter, paint and brass along the wall
  // Frank Calloway's: nails, paint, scripture, in that order, and his daughter's swimming medals on the wall where he can see them from the till.
  shop('hardware', 'Calloway Hardware', { floor: 'concrete', wall: { paper: 'boards', c: '#e6e0d4' }, windows: [[5, 1], [9, 1]],
    furniture: [
      // behind the counter: the screw drawers, Frank's corner, the radio under the window
      F('shelves', 1, 2, 3, 1, { goods: 'hardware', tall: true, wood: 'oak', name: 'Drawers of screws', desc: 'Nails by the pound, screws by the dozen, every drawer labelled in Frank\'s square hand.' }),
      F('radio', 5, 2, 1, 1, { wood: 'walnut', name: 'A radio playing the Mets game', desc: 'Low, so Frank can pretend he isn\'t listening. When they lose, he restocks the nails very loudly.' }),
      F('shelves', 6, 2, 3, 1, { goods: 'paint', tall: true, wood: 'oak', name: 'Paint', desc: 'Every white Sag Harbor allows, and a blue the historical society is still arguing about.',
        acts: [{ t: 'Read the paint cards', say: ['Whaler\'s White, Church White, Widow\'s Walk, Bone. Beside the blue, somebody has written NO in pencil, and underneath, in another hand, YES.'] }] }),
      F('boxes', 9, 2, 1, 1, { colors: ['#e8dcc0', '#d8c8a8', '#f2ead8'], name: 'Bags of grass seed', desc: 'Shade mix, sun mix, and one called Dune Road Deluxe that costs three times as much and is the same seed.' }),
      F('shelves', 10, 2, 2, 1, { goods: 'hardware', tall: true, wood: 'oak', name: 'Hooks, hinges and boat brass', desc: 'Cleats, shackles, brass hinges for the summer houses, a ship\'s bell nobody has ever asked the price of.',
        acts: [{ t: 'Ring the ship\'s bell', say: ['One clear note across the whole store. Frank looks up from the till and says nothing at all, which is worse.'] }] }),
      F('boxes', 12, 2, 1, 1, { name: 'Crates of clam rakes', desc: 'Long-tined, galvanised, for the bay at low tide. The summer children buy them and never use them twice.' }),
      // Frank's counter facing the door, the seeds, the hand tools
      F('counter', 1, 4, 4, 1, { c: '#6a4a33', top: '#c8b8a0', things: ['clock', 'keys', 'book', 'coffee'], name: "Frank Calloway's counter", desc: 'A brass bell, a ledger of who owes what, a Bible with a ribbon in Proverbs, and a mug that says WORLD\'S BEST DAD.',
        acts: [
          { t: 'Ask Frank\'s advice', say: ['He listens to the whole thing, nods once, and sells you a box of the right screws. "Measure twice," he says. "Pray once. Then cut."'] },
          { t: 'Have a key cut', money: -1, say: ['Frank cuts it on the wheel behind the counter, sparks and all, files the burr off with his thumb, and tries it in the blank twice before he lets you pay.'] }] }),
      F('table', 6, 5, 3, 1, { c: '#c8b8a0', things: ['book', 'flowers', 'book'], name: 'Seeds and twine', desc: 'Seed packets in a wire rack, garden twine, hose nozzles, a box of work gloves sorted by size.',
        acts: [{ t: 'Buy a packet of seeds', money: -1, mood: 2, say: ['Moonflowers: they open at dusk and are gone by breakfast. Frank says your mother will like them. He says it about every packet.'] }] }),
      F('shelves', 9, 4, 3, 1, { goods: 'hardware', wood: 'oak', name: 'Hand tools', desc: 'Hammers, saws, a row of brass padlocks, flashlights and storm candles for hurricane season.' }),
      F('boxes', 12, 5, 1, 1, { name: 'A barrel of rakes', desc: 'Leaf rakes, garden rakes, and a broom with a hand-written price that has not changed since anyone can remember.' }),
      // by the door: the fertiliser, the old men's bench, the rope, the geraniums
      F('boxes', 1, 6, 1, 1, { colors: ['#c8b890', '#b8a880', '#d8c8a0'], name: 'Sacks of fertiliser', desc: 'Stacked by the side wall. On a hot afternoon you can smell them from the street.' }),
      F('bench', 3, 7, 2, 1, { wood: 'oak', name: 'The bench by the door', desc: 'Where the old men sit in the mornings and settle the price of everything.',
        acts: [{ t: 'Sit and listen', time: 20, mood: 3, say: ['Two old men settle the price of lumber, the weather, and whether the Dunns will ever sell. They agree on nothing and leave delighted.'] }] }),
      F('table', 8, 7, 2, 1, { c: '#c8b8a0', things: ['candle', 'lamp', 'candle'], name: 'Storm lamps', desc: 'Hurricane lamps, storm candles, batteries by the box. When the weather turns, this table empties before anything else in the store.',
        acts: [{ t: 'Buy a hurricane lamp', money: -6, say: ['Glass chimney, brass wick, a box of matches thrown in. Frank says to keep it by the bed and not to need it.'] }] }),
      F('trunk', 10, 7, 2, 1, { name: 'Coils of rope', desc: 'Manila and nylon, sold by the foot off the drum, measured against brass tacks in the counter edge.',
        acts: [{ t: 'Measure a fathom', say: ['Frank shows you how: fingertip to fingertip, arms out wide. You are one fathom. Roughly.'] }] }),
      F('plant', 1, 8, 1, 1, { kind: 'palm', name: 'A potted palm, for sale', desc: 'It has been for sale for three summers. Frank waters it every morning anyway.' }),
      F('pendant', 3, 6, 1, 1, { c: '#3a4a3a' }), F('pendant', 7, 8, 1, 1, { c: '#3a4a3a' }),
      F('plant', 12, 8, 1, 1, { kind: 'fern', pot: '#c87a5a', name: 'Geraniums for window boxes', desc: 'Red ones for the village, white ones for Dune Road, which says everything about Dune Road.' }),
    ],
    decor: [
      Wd('cross', 4, 2, { c: '#6a4a30', name: 'A plain wooden cross', desc: 'Frank made it himself, from a piece of the old church steps. It hangs where he can see it from the till.' }),
      Wd('medals', 12, 2, { n: 4, name: "Remy's medals", desc: 'Four of them on a nail behind the clam rakes, from the county meet to the trials. Frank will tell you about each one if you are not careful.',
        acts: [{ t: 'Ask Frank about them', say: ['He tells you about every one, the times to the tenth of a second, the pool, the weather. He stops at the last one and goes back to the till.'] }] }),
    ] }),

  // ---------------------------------------------------------------- the law office: the partner's desk under the window, a fire, the clerk by the door
  // Ellery & Pratt hold the deeds to half the East End and the wills of the other half. Harper clerks here in the afternoons.
  shop('law_office', 'Ellery & Pratt, Attorneys', { floor: 'dark_wood', wall: { paper: 'panel', c: '#d8ccb8' }, windows: [[4, 1], [10, 1]],
    furniture: [
      // the partner's end: law reports, Mr Ellery's desk under the window with a client's chair at each corner, the fire
      F('bookshelf', 1, 2, 2, 1, { h: 36, name: 'Law reports', desc: 'New York Reports in tan calf, a hundred years of them, and a Black\'s Law Dictionary with Harper\'s slips of paper in it.' }),
      F('rug', 2, 3, 5, 3, { pattern: 'persian', c: '#8a3a3a', c2: '#3a2a2a' }),
      F('desk', 3, 2, 3, 1, { id: 'law_desk', wood: 'mahogany', chairC: '#5a2a22', things: ['lamp', 'book', 'phone'], name: "Mr Ellery's desk", desc: 'Green leather top, a fountain pen, the deeds to half the East End within reach.',
        acts: [{ t: 'Glance at the open file', say: ['A conveyance for forty feet of sand on Dune Road that two families have been suing each other over for three generations. The fee is worth more than the sand.'] }] }),
      F('chair', 3, 3, 1, 1, { facing: 'right', c: '#5a2a22', name: "A client's chair", desc: 'Oxblood leather, pulled to the corner of the desk, so nobody ever quite faces Mr Ellery head on.' }),
      F('chair', 5, 3, 1, 1, { facing: 'left', c: '#5a2a22', name: "A client's chair", desc: 'The other one. Widows on the left, heirs on the right, Mr Ellery says, and never says which is which.' }),
      F('side_table', 6, 2, 1, 1, { c: '#6a3428', things: ['wine', 'glass'], name: 'The client sherry', desc: 'A cut-glass decanter of fino and two small glasses, kept for widows and bad news.',
        acts: [{ t: 'Pour yourself a glass', drink: 3, say: ['Dry, pale, cold from the decanter. It is extremely good sherry, which tells you what kind of news usually comes with it.'] }] }),
      F('fireplace', 7, 2, 2, 1, { c: '#e8dcc8', mirror: false, things: ['clock', 'candle', 'photo', 'candle'], name: 'The office fire', desc: 'Lit from October to May whether anyone is cold or not. Mr Ellery says a fire makes people tell the truth faster.' }),
      F('plant', 9, 2, 1, 1, { kind: 'fiddle' }),
      F('floor_lamp', 10, 2, 1, 1),
      F('bookshelf', 11, 2, 2, 1, { h: 36, name: 'Wills and deeds', desc: 'Black deed boxes stamped with names you know from the beach.',
        acts: [{ t: 'Read the names on the boxes', say: ['VANDERHALTE, three boxes. ASHBY. HART, the paint worn thin. ARDEN. And at the end, one newer box with the lettering still bright: MALHOTRA.'] }] }),
      F('armchair', 9, 3, 1, 1, { facing: 'left', c: '#5a2a22', cushion: '#c8a878', name: 'A wing chair by the fire', desc: 'Mr Ellery\'s after six o\'clock, with the evening paper and one cigar. Nobody else sits in it, though nobody has ever been told not to.' }),
      // the clerk's desk, the safe, the waiting chesterfield by the door
      F('desk', 8, 6, 3, 1, { id: 'clerk_desk', chairC: '#5a2a22', things: ['lamp', 'typewriter', 'book'], name: "The clerk's desk", desc: "Harper's desk in the afternoons: every pencil sharpened.",
        acts: [
          { t: 'Sharpen a pencil', say: ['The sharpener is screwed to the edge of the desk. You sharpen one pencil and then, unable to stop, all of them, to the same length. You understand Harper a little better.'] },
          { t: 'Look at the list on the blotter', say: ['A list of lists, in a tight upright hand: cases to read, people to thank, people not to thank. The last item is underlined twice: "Sleep."'] }] }),
      F('safe', 12, 5, 1, 1, { name: "The firm's safe", desc: 'Black iron, gold lettering, a dial worn bright. It came by train from Hartford when the firm was founded and has not moved an inch since.',
        acts: [{ t: 'Try the handle', say: ['It does not move. The combination, Harper says, is written down in a book, in Latin, and she is not going to tell you which book.'] }] }),
      F('sofa', 1, 7, 3, 1, { c: '#5a2a22', cushions: ['#c8a878'], name: 'A chesterfield for clients', desc: 'Buttoned leather, cold in the morning, where heirs wait to hear what they have been left and try to look as if they do not mind.' }),
      F('coffee_table', 1, 8, 2, 1, { things: ['book', 'tray'], name: 'Back numbers of Fortune', desc: 'And the Social Register, for clients who like to look themselves up while they wait.' }),
      F('floor_lamp', 4, 7, 1, 1),
      F('umbrella_stand', 6, 8, 1, 1, { name: 'Umbrellas by the door', desc: 'Black umbrellas, a malacca cane with a silver knob, and a striped beach umbrella that belongs to nobody and has been here since Labor Day.',
        acts: [{ t: 'Borrow an umbrella', say: ['You take a black one. Harper writes your name in a little book by the door without being asked. Of course there is a little book.'] }] }),
      F('telephone', 12, 7, 1, 1, { name: 'The office telephone', desc: 'Two lines and a hold button, which in Sag Harbor counts as a switchboard.' }),
      F('plant', 12, 8, 1, 1, { kind: 'fern' }),
    ],
    decor: [
      Wd('family_tree', 6, 2, { name: 'The Vanderhalte trust, a family tree', desc: 'Drawn up for the trust in India ink, every branch with its dates in red. Mr Ellery keeps it for reference. Margaret Vanderhalte keeps it by heart.' }),
      Wd('portrait', 7, 2, { w: 2, pw: 14, ph: 18, h: 6, hair: '#d8d8d4', dress: '#1d1a1c', frame: '#c8a040', name: 'Mr Pratt, the founder', desc: 'Whiskers, a watch chain, and the expression of a man who drew the first lines on Dune Road when it was nothing but sand and would like to draw them again.' }),
      Wd('sconce', 9, 2),
    ] }),

  // ---------------------------------------------------------------- the newspaper: the editor under the window, three reporters, the layout table
  // The East End Star, weekly since 1859: yacht races, zoning rows, lost dogs, the seawall, and Luke Dunn's column, always late.
  shop('star_office', 'The East End Star', { floor: 'oak', wall: { paper: 'plain', c: '#ece6da' }, windows: [[4, 1], [9, 1]],
    furniture: [
      // the back wall: the bound volumes, the editor's desk under the window, the coffee, the Coast Guard radio
      F('bookshelf', 1, 2, 2, 1, { h: 34, name: 'Bound volumes', desc: 'Every issue of the Star since 1859, the spines gone to dust.',
        acts: [{ t: 'Look up the week you were born', say: ['A yacht race, a zoning row, a lost dog. The East End has had the same week for a hundred years. You find it oddly comforting.'] }] }),
      F('desk', 3, 2, 3, 1, { things: ['typewriter', 'ashtray', 'phone'], name: "The editor's desk", desc: 'Spiked copy, a cold cigar, a photograph of a schooner, and a sign: IF YOUR MOTHER SAYS SHE LOVES YOU, CHECK IT.',
        acts: [{ t: 'Read what\'s on the spike', say: ['A sea serpent off Montauk. A letter about parking signed "Disgusted, Bridgehampton". And a very long poem from Luke Dunn, with LATER scrawled across it in red pencil.'] }] }),
      F('counter', 9, 2, 2, 1, { c: '#8a8a7a', top: '#e8e4dc', things: ['coffee', 'coffee'], name: 'The coffee ring', desc: 'The pot is never empty and never good.',
        acts: [{ t: 'Pour a cup', energy: 6, say: ['It has been on the hot plate since six. It tastes of the hot plate. You drink all of it, like a reporter.'] }] }),
      F('boxes', 11, 2, 1, 1, { colors: ['#e8e4dc', '#d8d0c0', '#f2ece2'], name: 'Back issues', desc: 'Bundles of the last month\'s Star, for anyone who missed their name in the sailing results.' }),
      F('radio', 12, 2, 1, 1, { name: 'A radio tuned to the Coast Guard', desc: 'Static all night, and now and then the name of a boat. When it says one they know, the whole office stops typing.' }),
      // the reporters' desks; the third is Luke's on Thursday nights
      F('desk', 2, 4, 2, 1, { id: 'star_desk_1', things: ['typewriter', 'coffee'], name: 'The news desk', desc: 'Zoning, the seawall, the school board, the seawall again.',
        acts: [{ t: 'Type something', mood: 2, say: ['You type THE QUICK BROWN FOX with two fingers. The bell at the end of the line rings like applause.'] }] }),
      F('desk', 5, 4, 2, 1, { id: 'star_desk_2', things: ['typewriter', 'ashtray'], name: 'The shipping and sport desk', desc: 'Tide tables, the regatta results, the Little League, and the obituaries on Wednesdays, by the same patient hand.' }),
      F('desk', 9, 4, 2, 1, { id: 'star_desk_3', things: ['typewriter', 'book'], name: 'The columnist\'s desk', desc: 'Luke Dunn\'s on Thursday nights: a borrowed typewriter, a dictionary with the cover gone, eighteen drafts in the bin.',
        acts: [{ t: 'Read the page in the typewriter', say: ['Half a column about the sea and money, crossed out, rewritten, crossed out again. The last line is very good. He will cut it.'] }] }),
      // the floor: the photo desk, the editor's armchair, the layout table, this week's papers
      F('dresser', 1, 5, 1, 1, { wood: 'oak', things: ['book'], name: 'The morgue', desc: 'Clippings filed by surname in brown envelopes, a hundred years of weddings, wrecks and obituaries. Some drawers are fuller than others.',
        acts: [{ t: 'Open a drawer at random', say: ['ASHBY: a wedding, a regatta cup, a christening, another wedding. The drawer smells of glue and old summers. You close it gently.'] }] }),
      F('coat_stand', 12, 4, 1, 1, { coats: ['#c8b890', '#1f2e52'], name: 'The office coat stand', desc: 'A raincoat, a tweed jacket, and a hat with a press card still in the band from some other decade.' }),
      F('desk', 8, 6, 2, 1, { things: ['photo', 'lamp'], name: 'The photo desk', desc: 'Prints drying, a loupe, a grease pencil, and a box of flash bulbs.',
        acts: [{ t: 'Look through the prints', say: ['A regatta. A ribbon cut at the library. A clambake at Linden Hill, everyone in white, one girl laughing at something outside the frame.'] }] }),
      F('telephone', 12, 6, 1, 1, { name: 'The news line', desc: 'The number is printed on the masthead. It rings mostly about parking.' }),
      F('table', 1, 7, 3, 1, { c: '#e8e4dc', things: ['book', 'book', 'coffee'], name: 'The layout table', desc: "Tomorrow's front page in galleys and rubber cement: a yacht race, a zoning row, a lost dog.",
        acts: [{ t: "Read tomorrow's front page", say: ['SEAWALL VOTE SPLITS VILLAGE, across four columns. Below the fold, the regatta. In the corner, a photograph of the lost dog, found.'] }] }),
      F('floor_lamp', 5, 7, 1, 1),
      F('armchair', 11, 8, 1, 1, { c: '#6a5a4a', name: 'A sagging armchair', desc: 'Where the editor sleeps on press night.',
        acts: [{ t: 'Nap like an editor', time: 30, energy: 12, say: ['Thirty minutes, chin on chest, a newspaper over your face, the presses thumping somewhere below. You wake up knowing exactly what the headline should be, and then forget it.'] }] }),
      F('boxes', 12, 8, 1, 1, { colors: ['#e8e4dc', '#d8d0c0', '#f2ece2'], name: "This week's Star, tied with string", desc: 'Bundles of fifty for the general store, the pharmacy, the Dune Club and the ferry.' }),
    ],
    decor: [
      Wd('painting', 5, 2, { colors: ['#9ab4c8', '#e8e4dc', '#4a5a6a'], pw: 12, ph: 9, h: 15, frame: '#1d1a1c', name: 'A photograph of a schooner', desc: 'The editor\'s grandfather\'s, under full sail off Gardiners Island. He does not say what happened to it, and nobody asks.' }),
      Wd('contact_sheets', 6, 2, { n: 3, name: 'Prints on the line', desc: 'Pegged up to dry: the regatta, a ribbon-cutting, a house on Dune Road with the sea at its doorstep.' }),
      Wd('poems', 7, 2, { n: 5, name: 'Letters to the editor', desc: 'The best of the worst, pinned up: a man who would like the ocean moved back, and eleven pages on parking.' }),
      Wd('menu', 8, 2, { name: 'The assignments board', desc: 'Chalk: REGATTA. SEAWALL MEETING. CHURCH FAIR. And in the corner, circled twice: COLUMN, LUKE, FRIDAY!!' }),
      Wd('painting', 11, 2, { colors: ['#f2ece2', '#e8e4dc', '#3a3a3a'], pw: 12, ph: 10, h: 14, frame: '#1d1a1c', name: 'A framed front page', desc: 'The hurricane of \'38: Main Street under water to the shop windows, a rowing boat outside the pharmacy. Nobody can look at it this summer without thinking of the city.' }),
    ] }),

  // ---------------------------------------------------------------- the church: altar under the cross, a red runner up the aisle, three rows of pews each side
  // Christ Church: the whalers' windows, the Calloways on Sundays, a wedding most Saturdays in June, and the hymn for those in peril on the sea.
  shop('church', 'Christ Church', { h: 12, floor: 'oak', wall: { paper: 'plain', c: '#f6f2ea' }, windows: [[3, 1], [10, 1], [12, 1]],
    furniture: [
      // the chancel: the organ, the altar between two urns of lilies, the lectern
      F('piano', 1, 2, 2, 1, { upright: true, c: '#3a2418', name: 'The organ', desc: 'Pipes painted gold, two notes that stick in damp weather. Mrs Calloway plays on Sundays, a little slowly, so everyone can keep up.',
        acts: [{ t: 'Press one of the sticking notes', say: ['A low F goes down and stays down, groaning softly through the whole church, until you lift it with a fingernail and pretend nothing happened.'] }] }),
      F('table', 4, 2, 1, 1, { round: true, c: '#f6f2ea', things: ['urn'], name: 'Altar flowers', desc: 'Hydrangeas in a silver urn, from Rosa\'s every Saturday, blue for ordinary Sundays and white for weddings.' }),
      F('table', 5, 2, 4, 1, { c: '#f6f2ea', things: ['candlestick', 'flowers', 'cross', 'flowers', 'candlestick'], name: 'The altar', desc: 'White linen pressed by the altar guild, two candles, a brass cross polished by the same three women for thirty years.',
        acts: [{ t: 'Light a candle', mood: 3, say: ['You light it from the one beside it. It gutters, catches, and stands up straight. You do not say who it is for, even to yourself.'] }] }),
      F('table', 9, 2, 1, 1, { round: true, c: '#f6f2ea', things: ['urn'], name: 'Altar flowers', desc: 'The other urn. Somebody has turned the best side of the arrangement toward the Vanderhalte pew.' }),
      F('table', 11, 3, 1, 1, { c: '#b5814f', things: ['book'], name: 'The lectern', desc: 'A brass eagle holding the Bible open at Ecclesiastes.',
        acts: [{ t: 'Read where it is open', say: ['"All the rivers run into the sea; yet the sea is not full." Somebody has read this aloud here every summer for two hundred years. It still sounds like news.'] }] }),
      F('pew', 4, 3, 2, 1, { facing: 'up', velvet: '#8a1a2a', name: 'The altar rail', desc: 'Oak worn pale along the top by two hundred years of hands, a red velvet cushion along the step for the knees.' }),
      F('pew', 8, 3, 2, 1, { facing: 'up', velvet: '#8a1a2a', name: 'The altar rail', desc: 'Brides kneel here in June in a rustle of tulle. The cushion has a darn in it the shape of a heart, which the altar guild swears was an accident.' }),
      F('chandelier', 4, 7, 1, 1), F('chandelier', 10, 7, 1, 1),
      // the nave: the red runner, three rows of pews each side, the votives on the side aisle
      F('rug', 6, 3, 2, 8, { c: '#8a1a2a', c2: GILT }),
      F('pew', 2, 5, 4, 1, { facing: 'up', id: 'church_pew_1', velvet: '#8a1a2a', name: 'The front pew', desc: 'The Vanderhaltes\', by custom older than anyone\'s memory. A brass plate on the end, and needlepoint kneelers worked by Margaret\'s mother.',
        acts: [{ t: 'Kneel and pray', time: 15, mood: 4, say: ['You kneel on the needlepoint and close your eyes. You do not ask for anything in particular. It helps anyway.'] }] }),
      F('pew', 8, 5, 4, 1, { facing: 'up', id: 'church_pew_2', velvet: '#8a1a2a' }),
      F('pew', 2, 7, 4, 1, { facing: 'up', id: 'church_pew_3', velvet: '#8a1a2a' }), F('pew', 8, 7, 4, 1, { facing: 'up', id: 'church_pew_4', velvet: '#8a1a2a' }),
      F('pew', 2, 9, 4, 1, { facing: 'up', velvet: '#8a1a2a' }),
      F('pew', 8, 9, 4, 1, { facing: 'up', velvet: '#8a1a2a', name: 'The back pew', desc: 'Where the summer people sit, and the hungover, and anyone who might need to leave before the end.',
        acts: [{ t: 'Sit at the back and listen', time: 20, mood: 3, hangover: 10, say: ['Cool air, old wood, the light coming through the whalers\' windows in coloured squares on the floor. Your head stops hurting a little.'] }] }),
      F('table', 12, 6, 1, 1, { c: '#b5814f', things: ['candle', 'candle', 'candle'], name: 'Votive candles', desc: 'A rack of little flames in red glass, and a slot for coins. In August there are more of them lit than in December.',
        acts: [{ t: 'Light one for someone', money: -1, mood: 3, say: ['You drop a quarter in the slot and light a wick from its neighbour. Somebody else\'s candle, two along, has nearly burned down. You light that one again too.'] }] }),
      // by the doors: the hymnals, the poor box, the font
      F('table', 1, 10, 1, 1, { c: '#b5814f', things: ['book'], name: 'Hymnals', desc: 'Blue cloth, gold edges, the pages for the sea hymn soft as handkerchiefs.',
        acts: [{ t: 'Find the sea hymn', say: ['Number 608, Eternal Father, Strong to Save: "for those in peril on the sea." On the East End they sing it at every funeral and most of the weddings.'] }] }),
      F('safe', 4, 10, 1, 1, { name: 'The poor box', desc: 'Iron, bolted to the floor, worn bright where a hundred years of hands have rested on it while deciding.',
        acts: [{ t: 'Put something in', money: -5, mood: 3, say: ['It lands on very few other coins. The summer people give at Christmas, if they give at all.'] }] }),
      F('table', 12, 10, 1, 1, { round: true, c: '#f2efe8', things: ['shells'], name: 'The font', desc: 'White marble carved with scallop shells. Every Vanderhalte since the house was built has been carried to it, screaming.',
        acts: [{ t: 'Look into it', say: ['Dry until Sunday. A single scallop shell at the bottom, put there by some child and left there by everyone since.'] }] }),
    ],
    decor: [
      Wd('stained_glass', 3, 2, { name: 'The whalers\' window', desc: 'Given by the widows of the Sag Harbor whaling fleet: Saint Peter with his nets, in a blue the colour of very deep water.' }),
      Wd('cross', 6, 2, { w: 2, c: GILT, name: 'The cross', desc: 'Gilt on oak, high over the altar, catching the morning sun at exactly the moment the sermon gets long.' }),
      Wd('stained_glass', 10, 2, { name: 'A window of lilies', desc: 'Given by a whaling captain for his wife, who outlived three of his voyages. The lilies in the glass are the same ones Rosa brings every Saturday.' }),
      Wd('stained_glass', 12, 2, { name: 'A ship in a storm', desc: 'A three-master going over in green water, and the words: HE MAKETH THE STORM A CALM.' }),
    ] }),

  // ---------------------------------------------------------------- the village theatre: a stage with a painted bay behind it, two blocks of velvet seats
  // Summer stock: Private Lives with half the Linden Hill committee in the cast, and the ballet girls on the boards every morning before the actors wake.
  shop('village_theatre', 'The Village Theatre', { w: 18, h: 12, floor: 'oak', wall: { paper: 'velvet', c: '#7a2a3a' }, windows: [],
    furniture: [
      // the stage: the rehearsal piano and the prompt corner stage left, the Act Two sofa, the barre, the costume rail in the wings
      F('rug', 2, 2, 14, 3, { pattern: 'stripe', c: '#b8885a', c2: '#9a6a44', name: 'The summer stage', desc: 'Pine boards painted and repainted every June, marked with coloured tape: blue for the actors, pink for the dancers, and a white X where the leading lady must not stand.' }),
      F('piano', 1, 2, 3, 2, { upright: true, things: ['book', 'glass'], name: 'The rehearsal piano', desc: 'A quarter-tone flat in every key, the music for Someday I\'ll Find You open on the stand, a ring from somebody\'s glass on the lid.',
        acts: [{ t: 'Play Someday I\'ll Find You', mood: 4, time: 10, say: ['The piano is flat and so are you, and it is still the most romantic song anybody ever wrote. Someone in the dark at the back claps twice.'] }] }),
      F('table', 1, 4, 1, 1, { c: '#3a2a2a', things: ['book'], name: 'The prompt corner', desc: 'The stage manager\'s script, every cue pencilled in, and every actor\'s favourite mistake noted in red.',
        acts: [{ t: 'Read the notes in the margin', say: ['"Amanda: STILL early on the balcony line." "Elyot: do not improvise. You are not Noël Coward." "Ballet girls: ROSIN. FLOOR. PLEASE."'] }] }),
      F('sofa', 10, 2, 3, 1, { c: '#e8d8b8', cushions: ['#7a2a3a', '#d8b04a'], name: 'The sofa from Act Two', desc: 'Lent from Mrs Ashby\'s morning room for the run, on condition nobody sits on it in costume. Everybody sits on it in costume.',
        acts: [{ t: 'Run a line from Private Lives', with: true, f: 5, mood: 4, say: ['"Very flat, Norfolk," you say. {who} gives you the next line perfectly, then laughs so hard the scene falls apart, which is how it goes at rehearsals too.'], alone: ['"Very flat, Norfolk," you tell the empty house. It comes back off the balcony. Best notice you will ever get.'] }] }),
      F('barre', 14, 3, 2, 1, { name: 'A portable barre', desc: 'Wheeled on for the ballet girls\' morning class and off again before the actors arrive. The rosin box beside it is never empty, whatever the stage manager says.',
        acts: [{ t: 'Do a few pliés', energy: -4, mood: 3, polish: 1, say: ['First position, second, a demi-plié that wobbles. Somewhere a ballet mistress you have never met sighs.'] }] }),
      F('rail', 16, 2, 1, 1, { clothes: ['#1d1a1c', '#e8d8b8', '#c8283a'], shoes: false, name: 'The costume rail', desc: 'Twenties evening dresses for Amanda, a silk dressing gown with a cigarette burn, two pairs of tights drying.' }),
      F('flower_buckets', 16, 3, 1, 1, { kinds: ['roses', 'peonies'], name: 'Bouquets for the cast', desc: 'For the leading lady from her husband, and for the leading man from somebody else\'s.',
        acts: [{ t: 'Read the cards', say: ['"To Amanda, from your Elyot." And on the other, no name at all, only a lipstick kiss and a time.'] }] }),
      F('studio_light', 1, 5, 1, 1, { name: 'A stage lamp', desc: 'A Fresnel on a stand, its gel gone the colour of weak tea. It makes everyone look like the end of a summer evening.' }),
      F('studio_light', 16, 5, 1, 1, { name: 'A stage lamp', desc: 'The other one. It buzzes in the quiet scenes, and the actors have learned to time their pauses to it.' }),
      // the house: two blocks of velvet pews either side of the aisle
      F('rug', 8, 6, 2, 4, { c: '#8a1a2a', c2: GILT }),
      F('pew', 2, 6, 6, 1, { facing: 'up', id: 'theatre_row_1', wood: 'walnut', velvet: '#c8283a', name: 'The front row', desc: 'Reserved, on opening night, for the Linden Hill committee, who know every line because they are in it.' }),
      F('pew', 10, 6, 6, 1, { facing: 'up', id: 'theatre_row_2', wood: 'walnut', velvet: '#c8283a' }),
      F('pew', 2, 8, 6, 1, { facing: 'up', wood: 'walnut', velvet: '#c8283a' }),
      F('pew', 10, 8, 6, 1, { facing: 'up', wood: 'walnut', velvet: '#c8283a', name: 'The back row', desc: 'Where the ballet girls sit to watch the actors, whispering, and the actors pretend not to hear.',
        acts: [{ t: 'Watch a rehearsal', time: 30, mood: 4, say: ['Act Two, the fight. They do it four times and it gets funnier and then very sad, and then the director says "lunch".'] }] }),
      F('chandelier', 9, 7, 1, 1),
      // the lobby: the programmes, the box office
      F('floor_lamp', 1, 10, 1, 1),
      F('table', 2, 10, 3, 1, { c: '#f6f2ea', things: ['book', 'flowers', 'book'], name: 'Programmes', desc: 'This summer: Private Lives, with half the Linden Hill committee in the cast.',
        acts: [{ t: 'Read the cast list', say: ['Amanda: a lady of the Linden Hill committee, her third summer in the part. Elyot: a gentleman from the hedge funds, "making his debut". The ballet interlude: Miss Belova and Miss Moreau, in alphabetical order, after a long discussion.'] }] }),
      F('desk', 12, 10, 2, 1, { wood: 'walnut', things: ['clock', 'post'], name: 'The box office', desc: 'Tickets in a cigar box and a seating plan with the Vanderhalte row pencilled in before the season was announced.',
        acts: [{ t: 'Buy two tickets for Saturday', money: -12, mood: 2, say: ['Two cardboard tickets, row C, torn from a roll. You put them in your pocket and spend the week wondering who to ask.'] }] }),
      F('plant', 15, 10, 1, 1, { kind: 'fern' }), F('floor_lamp', 16, 10, 1, 1),
    ],
    decor: [
      Wd('painting', 4, 2, { w: 10, colors: ['#9ac8e8', '#f2e8d0', '#4a7a5a'], pw: 150, ph: 26, h: 4, frame: '#5a3a2a', name: 'A painted backdrop of the bay', desc: 'Sag Harbor from the water at dusk, painted by the scenery committee in 1952 and touched up every summer since, so the sky is now four different blues.' }),
      Wd('painting', 1, 2, { colors: ['#c8283a', '#7a1a2a', '#a8202e'], pw: 14, ph: 28, h: 2, frame: '#7a1a2a', name: 'The house curtain', desc: 'Red velvet, gold fringe, drawn by hand on a rope that the stage manager will not let anybody else touch.' }),
      Wd('painting', 16, 2, { colors: ['#c8283a', '#7a1a2a', '#a8202e'], pw: 14, ph: 28, h: 2, frame: '#7a1a2a', name: 'The house curtain', desc: 'The other half, gathered on its gold rope. The ballet girls hide behind it to watch the actors, and the actors know.' }),
      Wd('menu', 14, 2, { name: 'The call board', desc: 'Ballet class, 10 a.m., Miss Belova. Ballet class, 5 p.m., Miss Moreau. Places for Act One, 7.25. And in capitals: DO NOT LEAVE ROSIN ON THE STAGE.' }),
      Wd('pointe_shoes', 15, 2, { name: 'Pointe shoes on a nail', desc: 'Two pairs hung on the same nail to dry, the ribbons tangled together. Neither girl will be the one to untangle them.' }),
    ] }),

  // ---------------------------------------------------------------- Celeste's atelier: the cutting table under the window, a fitting nook, the sewing table
  // Celeste Arden's plan in a converted barn: a line that does not exist yet, every hanger in colour order, every display redone at eight.
  shop('atelier', "Celeste's atelier", { floor: 'oak', wall: { paper: 'boards', c: '#f4f0e8' }, windows: [[3, 1], [12, 1]],
    furniture: [
      // the back wall: the cutting table, the bolts, the rail in colour order and the bag nobody may open
      F('table', 2, 2, 4, 1, { id: 'atelier_table', c: '#f6f2ea', things: ['book', 'brush', 'book'], name: 'The cutting table', desc: 'Pattern paper, pins in a tomato, sketches for a line that does not exist yet.',
        acts: [{ t: 'Look at the sketches for the line', say: ['Twelve dresses, numbered, each with its fabric pinned in the corner and a woman\'s name pencilled underneath: not a model, a client. Under number one, very small: "me".'] }] }),
      F('shelves', 6, 2, 3, 1, { goods: 'linens', tall: true, wood: 'white', name: 'Bolts of cloth', desc: 'Silk faille, wool crepe, organza in five shades of white, all of it bought on her mother\'s account.',
        acts: [{ t: 'Feel the silk faille', mood: 2, say: ['Cool and heavy, with a rib you can feel with your eyes shut. You understand, briefly, why someone would spend a whole summer on one dress.'] }] }),
      F('rail', 9, 2, 3, 1, { clothes: ['#1d1a1c', '#1d1a1c', '#ffffff', '#1f2e52', '#f2d6dc'], name: 'The finished samples', desc: 'Black, black, white, navy, blush. In that order, always, on matching velvet hangers.',
        acts: [{ t: 'Touch the hangers', say: ['You move one. A navy between two blacks. It feels like vandalism, and you put it back before your heart has finished thumping.'] }] }),
      F('garment_bag', 11, 2, 1, 1, { walk: true, name: 'A garment bag hanging at the end of the rail', desc: 'The first sample of the first dress. She will not let anyone see it yet.',
        acts: [{ t: 'Unzip it an inch', say: ['A glimpse of ivory and a hand-rolled hem, and then you zip it up again, because it is not yours to see yet and she would know.'] }] }),
      F('plant', 12, 2, 1, 1, { kind: 'orchid' }),
      // the fitting nook: the mirror on its round rug, a toile on the form, the toiles rail
      F('rug', 6, 3, 3, 2, { round: true, c: '#f4e8ea', c2: '#e2c8ce' }),
      F('mirror_stand', 7, 3, 1, 1, { name: 'The fitting mirror', desc: 'Gilt and slightly tilted, so that whoever stands in front of it looks an inch taller. Celeste denies doing this on purpose.',
        acts: [{ t: 'Stand for a fitting', with: true, time: 20, f: 5, polish: 3, say: ['{who} pins you into a calico toile, mouth full of pins, and says "breathe in". You breathe in. {who} says you may breathe out in September.'], alone: ['You stand on the little rug with your arms out like a dress form, and feel very elegant, and very silly.'] }] }),
      F('rail', 1, 4, 2, 1, { clothes: ['#f2ead8', '#efe6d2', '#f6f0e2'], shoes: false, name: 'Toiles', desc: 'Every dress made first in plain calico, pinned and marked, before she lets herself cut the silk.' }),
      F('dress_form', 5, 4, 1, 1, { dress: '#efe6d2', name: 'A toile on the form', desc: 'Number four, a cocktail dress, calico held together by forty pins and a pencil line where the waist should be.',
        acts: [{ t: 'Take out a pin', say: ['One pin, and the whole left side of the bodice sighs open. You put it back. Not quite where it was. She will notice by noon.'] }] }),
      F('dress_form', 9, 4, 1, 1, { dress: '#1d1a1c', name: 'The little black dress', desc: 'Sample one, finished: black wool crepe, a boat neck, cut so close to Givenchy that Celeste calls it a tribute and her lawyer calls it a risk.' }),
      F('easel', 3, 5, 1, 1, { colors: ['#1d1a1c', '#ffffff', '#f2d6dc'], name: 'A sketch on the easel', desc: 'A woman in a black sheath and long gloves, from behind, looking at something out of the picture. Pinned to the corner: a swatch of black faille.' }),
      F('desk', 10, 5, 2, 1, { wood: 'white', chairC: '#f2d6dc', things: ['lamp', 'book'], name: 'The sewing table', desc: 'A black Singer with gold scrollwork, a tin of bobbins, a cup of tea gone cold.',
        acts: [{ t: 'Try to thread the Singer', say: ['It takes four goes. The bobbin tin rattles at you like a reproach, and the thread goes in at last with a little click of approval.'] }] }),
      F('boxes', 1, 6, 1, 1, { name: 'Hatboxes', desc: 'Striped, stacked, labelled in her tidy hand.',
        acts: [{ t: 'Open the top one', polish: 3, say: ['A cartwheel hat in black straw, wide enough to keep a secret under. Very Sabrina. Back it goes, exactly as it was.'] }] }),
      // the clients' corner: the chaise, a little table of Vogues, a chair, the record player
      F('rug', 7, 6, 5, 2, { c: '#f4ece4', c2: '#e2d0c4' }),
      F('armchair', 4, 7, 1, 1, { facing: 'right', c: '#f2d6dc', cushion: '#ffffff', name: 'A pink armchair', desc: 'For mothers. From it you can see the fitting mirror over the little table, so they can give their opinion without being asked.' }),
      F('table', 6, 7, 1, 1, { round: true, c: '#ffffff', things: ['coffee', 'flowers'], name: 'A little table', desc: 'This month\'s Vogue and Harper\'s Bazaar squared to the edge, a cup of coffee, a single white peony.' }),
      F('chaise', 8, 7, 3, 1, { id: 'atelier_chaise', c: '#f2d6dc', name: 'The chaise', desc: 'Blush velvet. Clients wait here while she pins; Celeste lies here at seven in the evening and plans the next ten years.' }),
      F('floor_lamp', 12, 7, 1, 1),
      F('plant', 1, 8, 1, 1, { kind: 'fiddle' }),
      F('table', 2, 8, 2, 1, { c: '#f6f2ea', things: ['pearls', 'perfume', 'silver_box'], name: 'The display table', desc: 'Pearls, a scent bottle, a silver box, at exact right angles. She redoes it every morning. Nobody notices. That is how she knows it is right.',
        acts: [{ t: 'Move one thing an inch', say: ['You nudge the pearls an inch to the left. Tomorrow morning they will be back. She will not mention it, which is worse than if she did.'] }] }),
      F('record_player', 11, 8, 2, 1, { wood: 'white', name: 'Her record player', desc: 'Henry Mancini, the Sabrina soundtrack, Piaf. She sews in time to whatever is on, and the hems come out better for it.' }),
    ],
    decor: [
      Wd('sketches', 1, 2, { n: 6, name: 'Sketches pinned to the boards', desc: 'Necklines, a sleeve drawn eleven times, a back view of a woman walking away in a coat she has not made yet.' }),
      Wd('painting', 2, 2, { style: 'poster', bg: '#1d1a1c', pw: 10, ph: 13, h: 9, frame: '#d8b04a', name: 'A still from Sabrina', desc: 'Audrey in the black cocktail dress, on a bench, looking over her shoulder. Celeste calls it her entire education.' }),
      Wd('moodboard', 4, 2, { pw: 18, name: 'The moodboard', desc: 'Linen, pinned straight: black faille, white organza, a grosgrain ribbon, a photograph of a terrace in Capri, a pressed gardenia. Everything at right angles.' }),
    ] }),

  // ---------------------------------------------------------------- the country club: a mahogany bar, a fire with club chairs, four tables laid for lunch, a piano corner
  // Linden Hill: the same six families on the honours board, a committee that has said no to Dev Malhotra twice, and a bill Jules Marchetti still receives.
  shop('linden_club', 'The Linden Hill Club', { w: 22, h: 12, floor: 'herringbone', wall: { paper: 'panel', c: '#e8dcc6', panelC: '#f4ecdc' }, windows: [[11, 1], [16, 1]],
    // the wing beyond the clubroom: the garden hall (the terrace door out to the courts and the links), the two locker rooms off it
    more: { w: 32, rooms: [
      { name: 'The garden hall', x: 22, y: 9, w: 9, h: 2, floor: 'checker', wall: { paper: 'panel', c: '#e8dcc6', panelC: '#f4ecdc' } },
      { name: "The ladies' locker room", x: 22, y: 2, w: 4, h: 5, floor: 'checker', wall: { paper: 'stripe', c: '#f6eef0', c2: '#e8c8d0' }, curtain: '#f6eef0' },
      { name: "The men's locker room", x: 27, y: 2, w: 4, h: 5, floor: 'checker', wall: { paper: 'panel', c: '#2f4a3a', panelC: '#5a4436' }, curtain: '#e8dcc6' },
    ], doors: [[21, 9]], doorsV: [[24, 7], [29, 7]], exits: { B: [[26, 11]] } },
    furniture: [
      // the bar and its two green chairs
      F('bar', 1, 2, 6, 1, { id: 'linden_bar', wood: 'mahogany', stoolC: '#2f4a3a', name: 'The members\' bar', desc: 'Mahogany, brass rail, gin and tonics with the lime cut the old way, and a bowl of salted almonds that has been refilled since 1904.',
        acts: [{ t: 'Sign for it on the family account', say: ['The barman does not ask whose family. At Linden Hill nobody ever pays in front of anyone; the bills arrive in September, in cream envelopes, like condolences.'] }] }),
      F('armchair', 3, 4, 1, 1, { id: 'linden_chair_1', facing: 'right', c: '#2f4a3a' }),
      F('table', 4, 4, 1, 1, { round: true, c: '#6a3428', things: ['glass', 'ashtray'] }),
      F('armchair', 5, 4, 1, 1, { id: 'linden_chair_2', facing: 'left', c: '#2f4a3a' }),
      // the fire and its club chairs
      F('rug', 7, 3, 4, 3, { pattern: 'persian', c: '#8a3a3a', c2: '#2f4a3a' }),
      F('fireplace', 8, 2, 2, 1, { c: '#f4ecdc', things: ['candle', 'photo', 'flowers', 'candle'], name: 'The club fireplace', desc: 'White marble, lit even in July if the committee is meeting, on the principle that decisions should be made somewhere warm.' }),
      F('armchair', 7, 4, 1, 1, { facing: 'right', c: '#7a3a2a', cushion: '#e8dcc6', name: 'A club chair', desc: 'Cracked oxblood leather, shaped exactly to somebody\'s grandfather.' }),
      F('coffee_table', 8, 4, 2, 1, { things: ['book', 'glass', 'flowers'], name: 'The low table by the fire', desc: 'Country Life, the club yearbook, and the tournament draw for Sunday, already annotated in three different hands.',
        acts: [{ t: 'Read the tournament draw', say: ['Mixed doubles: Ashby and Vanderhalte against Vanderhalte and Ashby, as usual. Someone has pencilled odds in the margin.'] }] }),
      F('armchair', 10, 4, 1, 1, { facing: 'left', c: '#7a3a2a', cushion: '#e8dcc6', name: 'A club chair', desc: 'Its twin, facing it, so two old men can disagree comfortably until dinner.' }),
      // the dining room: four tables laid for lunch
      F('dining_table', 12, 2, 4, 2, { id: 'linden_table_1', cloth: '#ffffff', flowers: 'hydrangea', candles: true, name: 'The window table', desc: 'Mrs Vanderhalte\'s, Tuesdays and Thursdays, whether or not she comes.',
        acts: [{ t: 'Sit at it anyway', say: ['A waiter appears at once, very politely, and moves you to the next table without your feet quite touching the floor.'] }] }),
      F('dining_table', 17, 2, 4, 2, { id: 'linden_table_2', cloth: '#ffffff', flowers: 'peonies', candles: true }),
      F('dining_table', 12, 6, 4, 2, { id: 'linden_table_3', cloth: '#ffffff', flowers: 'roses', candles: true }),
      F('dining_table', 17, 6, 4, 2, { id: 'linden_table_4', cloth: '#ffffff', flowers: 'hydrangea', candles: true, name: 'A table for lunch', desc: 'Crab salad, iced tea, a club sandwich cut into four with a toothpick through each. The menu has not changed since anyone here was a child.',
        acts: [{ t: 'Order the crab salad', money: -28, mood: 4, time: 45, say: ['On a lettuce leaf, with a lemon in muslin and a basket of Melba toast. It is exactly what your grandmother had. That is the point.'] }] }),
      F('chandelier', 14, 5, 1, 1), F('chandelier', 19, 5, 1, 1), F('chandelier', 4, 7, 1, 1),
      // the piano corner
      F('rug', 1, 6, 7, 4, { pattern: 'persian', c: '#d8c0a0', c2: '#2f4a3a' }),
      F('piano', 1, 7, 3, 2, { c: '#16121a', open: true, name: 'The club piano', desc: 'Cole Porter on Saturdays. Someone always asks for "Moon River".',
        acts: [{ t: 'Play "Moon River"', with: true, mood: 5, f: 5, time: 10, say: ['Somebody always asks for it; today it is you. {who} sings the second verse, badly and beautifully, and the bar goes quiet for it.'], alone: ['You play it to the empty room. A waiter stops polishing a glass to listen, then pretends he didn\'t.'] }] }),
      F('armchair', 5, 7, 1, 1, { c: '#2f4a3a' }),
      F('table', 6, 7, 1, 1, { round: true, c: '#6a3428', things: ['backgammon'], name: 'A backgammon table', desc: 'Inlaid walnut, the board worn soft at the home points. Games here are a dollar a point and grudges are forever.',
        acts: [{ t: 'Play for a dollar a point', with: true, time: 30, mood: 5, f: 4, say: ['{who} doubles early and loses graciously, then wins the next three and is not gracious at all.'], alone: ['You set up the board and wait. At Linden Hill, someone always sits down eventually.'] }] }),
      F('armchair', 7, 7, 1, 1, { c: '#2f4a3a' }),
      // by the doors: the cups, the cloakroom, the members' book
      F('plant', 1, 10, 1, 1, { kind: 'fern' }),
      F('trophy_shelf', 4, 10, 2, 1, { name: 'The club cups', desc: 'Mixed doubles, 1958 to last summer. The same three families, mostly.',
        acts: [{ t: 'Read the names on the cups', say: ['Ashby. Vanderhalte. Ashby. Ashby. A Hart, in a good year. Vanderhalte. Somebody has polished the Harts\' cup less than the others.'] }] }),
      F('plant', 9, 10, 1, 1, { kind: 'palm' }), F('plant', 13, 10, 1, 1, { kind: 'palm' }),
      F('coat_stand', 15, 10, 1, 1, { coats: ['#1f2e52', '#f2ece2', '#1f2e52'], name: 'The cloakroom stand', desc: 'Navy blazers with the Linden Hill crest, a straw boater, and a seersucker jacket somebody\'s mother is going to telephone about.' }),
      F('umbrella_stand', 16, 10, 1, 1, { name: 'Racquets in their presses', desc: 'Wooden Slazengers screwed into presses, a shooting stick, and a croquet mallet nobody has claimed since the Coolidge administration.',
        acts: [{ t: 'Borrow a racquet', say: ['Gut strings, a leather grip gone black with other people\'s summers. It smells of linseed oil and old victories.'] }] }),
      F('console', 17, 10, 2, 1, { flowers: 'hydrangea', things: ['book', 'post'], name: 'The members\' book', desc: 'Green leather, gilt edges, open on a lectern of a console by the door, the committee\'s correspondence filed in the back.',
        acts: [{ t: 'Read the committee letters', say: ['Two letters to a Mr Malhotra, regretting; the second on noticeably better paper. One to a Mr Marchetti, "membership suspended, account outstanding", underlined twice.'] }] }),
      F('plant', 20, 10, 1, 1, { kind: 'fiddle' }),
      // the garden hall: the bench for tennis shoes, the starter's book, the terrace door to the courts and the links
      F('rug', 22, 9, 9, 1, { pattern: 'stripe', c: '#2f4a3a', c2: '#e8dcc6' }),
      F('bench', 22, 10, 2, 1, { wood: 'white', name: 'A bench for tennis shoes', desc: 'White slats worn grey, a row of grass-stained plimsolls underneath, and a sign: NO SPIKES BEYOND THIS POINT.',
        acts: [{ t: 'Change your shoes', time: 5, say: ['Plimsolls on, laces double-knotted, the way the club pro insists. You feel at once a little faster and a great deal more expensive.'] }] }),
      F('umbrella_stand', 24, 10, 1, 1, { name: 'Golf umbrellas', desc: 'Green and white, the club crest on every panel, and a shooting stick for the eighteenth green.' }),
      F('plant', 25, 10, 1, 1, { kind: 'palm' }),
      F('console', 27, 10, 2, 1, { flowers: 'hydrangea', things: ['book', 'clock'], name: "The starter's book", desc: 'Tee times and court bookings in the steward\'s copperplate. The same names at the same hours, week after week, like a register of who is still speaking to whom.',
        acts: [{ t: 'Book a court for Saturday', say: ['You write your name in the nine o\'clock square. Below it, in pencil, someone has already written "Ashby (if not raining)". It is never raining for the Ashbys.'] }] }),
      F('plant', 30, 10, 1, 1, { kind: 'fiddle' }),
      // the ladies' locker room: the lockers, the powder table, a slatted bench, the showers
      F('closet', 22, 2, 2, 1, { wood: 'white', clothes: ['#ffffff', '#ffffff', '#f2d6dc', '#ffffff', '#c8e0f0'], name: "The ladies' lockers", desc: 'White-painted, brass number plates, a name card on each door in the steward\'s hand. Tennis whites inside, and somebody\'s good pearls in a sock.' }),
      F('vanity', 24, 2, 2, 1, { mirror: 'gilt', wood: 'white', stoolC: '#e8c8d0', things: ['perfume', 'brush', 'lipstick'], name: 'The powder table', desc: 'A gilt mirror, a bowl of hairpins, Pond\'s cold cream and a bottle of 4711 the club has supplied since before the war.' }),
      F('bed_bench', 22, 4, 2, 1, { c: '#f2d6dc', name: 'A slatted bench', desc: 'Where the doubles are played again, point by point, in a towel.' }),
      F('basin', 25, 4, 1, 1, { things: ['glass', 'brush'] }),
      F('tub', 22, 5, 2, 2, { kind: 'shower', taps: 'brass', tile: '#f2e8ea', towel: '#ffffff', use: 'shower', name: 'The showers', desc: 'Pink tile, brass heads the size of saucers, and a little brass card on the wall: MEMBERS ONLY.',
        acts: [{ t: 'Shower after tennis', time: 10, wet: true, fresh: 60, mood: 3, say: ['Hot water like rain on a greenhouse. Through the partition two members are discussing a third, kindly, and then not.'] }] }),
      F('towel', 25, 5, 1, 1, { c: '#ffffff' }), F('toilet', 25, 6, 1, 1),
      // the men's locker room: the lockers, the shaving basin, a leather chair and the Journal
      F('closet', 27, 2, 2, 1, { wood: 'mahogany', clothes: ['#ffffff', '#1f2e52', '#ffffff', '#c8b898', '#ffffff'], name: "The men's lockers", desc: 'Mahogany, brass plates, three generations of the same surnames. Whites, a blazer, and in Winthrop Ashby\'s a hip flask nobody mentions.' }),
      F('basin', 29, 2, 1, 1, { things: ['brush', 'glass'], name: 'The shaving basin', desc: 'Bay rum, a badger brush, a strop on a hook. The club barber comes on Thursdays.' }), F('towel', 30, 2, 1, 1, { c: '#2f4a3a' }),
      F('bed_bench', 27, 4, 2, 1, { c: '#2f4a3a', name: 'A slatted bench', desc: 'Where the losers of the morning sit longest.' }),
      F('tub', 27, 5, 2, 2, { kind: 'shower', taps: 'brass', tile: '#dfe6e0', towel: '#ffffff', use: 'shower', name: 'The showers', desc: 'Green tile, brass heads, and hot water that never runs out, which is one of the things the dues are for.',
        acts: [{ t: 'Shower after the round', time: 10, wet: true, fresh: 60, mood: 3, say: ['Scalding, endless, and through the steam somebody\'s grandfather explaining his putt from 1961.'] }] }),
      F('armchair', 30, 4, 1, 1, { facing: 'left', c: '#7a3a2a', cushion: '#e8dcc6', name: 'A leather chair', desc: 'For reading the Journal in a towel, which is apparently allowed here and nowhere else on earth.' }),
      F('side_table', 30, 5, 1, 1, { things: ['book', 'glass'] }), F('toilet', 30, 6, 1, 1),
    ],
    decor: [
      Wd('bar_shelf', 1, 2, { w: 6 }),
      Wd('menu', 7, 2, { name: 'The honours board', desc: 'Presidents and champions in gold leaf on mahogany, the same six surnames over and over, like a chant.' }),
      Wd('painting', 10, 2, { colors: ['#b8d0b0', '#f2ece2', '#4a7a4a'], pw: 13, ph: 10, h: 15, frame: '#d8b04a', name: 'The croquet lawn, in oils', desc: 'Ladies in white on a green that has not changed by a blade since it was painted. The hoops are in exactly the same places now.' }),
      Wd('portrait', 20, 2, { hair: '#c8c8c8', dress: '#1f2e52', name: 'A past president', desc: 'Grey hair, navy silk, a strand of pearls, and the expression of a woman who has just blackballed somebody. The brass plate says only: PRESIDENT.' }),
      Wd('menu', 22, 9, { name: 'The court bookings', desc: 'Chalk on green slate: the grass courts by the hour, the croquet lawn by the afternoon, and at the bottom, underlined: WHITES ONLY.' }),
      Wd('painting', 23, 9, { colors: ['#b8d0b0', '#f2ece2', '#4a7a4a'], pw: 13, ph: 10, h: 15, frame: '#d8b04a', name: 'The eighteenth green', desc: 'The links running down to the dunes, the flag a red dot, the sea a line of grey. Painted by a member, framed by the committee, criticised by both.' }),
      Wd('sconce', 25, 9), Wd('sconce', 27, 9),
      Wd('trophies', 28, 9, { n: 4, name: 'Golf cups', desc: 'The Club Championship, the Foursomes, the Ladies\' Medal, and a small silver one for the longest drive, won in 1938 by a woman whose name somebody has tried to polish away.' }),
      Wd('painting', 30, 9, { colors: ['#9ac0d8', '#f2e8d0', '#4a7a5a'], pw: 13, ph: 10, h: 15, frame: '#d8b04a', name: 'The grass courts', desc: 'Four players in white, one of them mid-air. The club says it is a famous match. Nobody can remember who won.' }),
    ] }),

  // ---------------------------------------------------------------- the Dunns' barn: hay, seed sacks, the workbench and the farm stand's buckets and pies
  // Walt reads Ginsberg to the tomatoes, Ellen keeps the bills down with a jar, Ada watches the lane for bankers, and Lacey sews her copies in the corner.
  shop('dunn_barn', "The Dunns' barn", { floor: 'pine', wall: { paper: 'boards', c: '#9a6a52' }, windows: [[3, 1], [10, 1]],
    furniture: [
      // the back wall: hay, seed potatoes, Walt's workbench
      F('bed_bench', 1, 2, 3, 1, { c: '#d8c078', name: 'Hay bales', desc: 'Stacked against the boards, prickly, smelling of a hot July afternoon even in the dark.',
        acts: [{ t: 'Lie back in the hay', energy: 5, mood: 3, time: 15, say: ['It prickles through your shirt and smells of sun. A swallow goes in and out of the loft door above you, very busy, very unimpressed.'] }] }),
      F('bed_bench', 1, 3, 2, 1, { c: '#d0b870', name: 'More hay', desc: 'The bales the pickers sit on at lunch, worn into the shape of the pickers.' }),
      F('trunk', 5, 2, 3, 1, { c: '#a88a5a', name: 'Seed potatoes in sacks', desc: 'Burlap, stencilled DUNN, sprouting gently in the dark like they have somewhere to be.' }),
      F('desk', 8, 2, 3, 1, { wood: 'pine', chair: false, things: ['lamp', 'book', 'coffee'], name: 'The workbench', desc: 'Every tool on its nail, outlined in paint so you know which one is missing.',
        acts: [{ t: 'Look for the missing tool', say: ['A hammer\'s outline on the board, and no hammer. Ada has it. Ada always has it, and nobody has ever asked her what for.'] }] }),
      F('plant', 12, 2, 1, 1, { kind: 'fern', pot: '#a87a5a', name: 'A sack of seed corn', desc: 'With a tin scoop in it and a mouse somewhere nearby with excellent prospects.' }),
      // the farm stand's buckets and pies, the tomatoes, the radio
      F('flower_buckets', 3, 4, 3, 1, { kinds: ['peonies', 'roses', 'peonies'], name: 'Buckets for the farm stand', desc: 'Dahlias, zinnias and cosmos, cut at six and stood in cold water until the stand opens at eight.',
        acts: [{ t: 'Buy a bunch for the house', money: -3, mood: 3, say: ['Ellen wraps them in yesterday\'s Star and won\'t take a tip, though you leave one under the jar anyway.'] }] }),
      F('table', 8, 5, 3, 1, { c: '#d8b07c', things: ['croissant', 'croissant', 'croissant'], name: 'Pies cooling', desc: "Mrs Dunn's peach pies. The summer people pay eleven dollars and call them rustic.",
        acts: [{ t: 'Buy a peach pie', money: -11, mood: 4, say: ['Still warm, lattice on top, a little burnt at one corner where the oven runs hot. Ellen calls it rustic before you can.'] }] }),
      F('plant', 11, 5, 1, 1, { kind: 'fern', name: 'Tomato plants in pots', desc: 'Brandywines and Cherokee Purples for next year\'s seed. Walt says they are the best on the East End and has the ribbons to prove it.',
        acts: [{ t: 'Read to the tomatoes', mood: 3, say: ['You read them a page of Howl from the paperback on the shelf, the way Walt does. They take it better than most audiences.'] }] }),
      F('radio', 12, 5, 1, 1, { name: 'A radio on a crate', desc: 'The marine forecast at five, jazz from Bridgeport after supper, off when Walt wants to read.' }),
      // Ellen's ledger and the harvest table under the loft
      F('side_table', 1, 6, 1, 1, { c: '#b88a5a', things: ['post'], name: "Ellen's ledger", desc: 'Bills on the left, receipts from the stand on the right, and a jar of tomatoes on top to hold them both down.',
        acts: [{ t: 'Add up the columns', say: ['The stand made forty-one dollars this week. The feed bill is fifty. Ellen has ruled a neat line under both and written: We manage.'] }] }),
      F('dining_table', 2, 6, 4, 2, { wood: 'pine', cloth: '#f2e8d8', flowers: 'roses', candles: true, name: 'The harvest table', desc: 'Supper for the pickers on Fridays, under the hay loft. The summer people would pay a fortune to be asked.',
        acts: [{ t: 'Sit down to supper', with: true, time: 45, mood: 6, f: 6, say: ['Corn, tomatoes, bread, a jug of cider. {who} passes you the salt without being asked, which on a farm is practically a proposal.'], alone: ['You sit at the end of the long table in the dusk, and Ada puts a plate in front of you without a word, and that is that.'] }] }),
      F('pendant', 4, 8, 1, 1, { c: '#2f4a3a' }), F('pendant', 9, 7, 1, 1, { c: '#2f4a3a' }),
      // Lacey's corner, Ada's chair by the door, the crates for the stand
      F('desk', 9, 7, 2, 1, { wood: 'pine', chairC: '#a87a5a', things: ['lamp', 'book'], name: "Lacey's sewing table", desc: 'An old treadle Singer, a biscuit tin of pins, and a sketch drawn from memory on the back of a Dune Club napkin.' }),
      F('dress_form', 11, 7, 1, 1, { dress: '#f4d8e0', name: 'A copy in progress', desc: 'Pink cotton cut to the line of this week\'s dress in the Maison Blanche window, from one look on the way past.',
        acts: [{ t: 'Look closely at the seams', say: ['Better finished than the original. Nobody will ever be able to tell, and Lacey is never going to tell them.'] }] }),
      F('boxes', 12, 7, 1, 1, { colors: ['#c8a868', '#b89858'], name: 'Baskets for the stand', desc: 'Split oak, a quart each, stained purple at the bottom from a summer of blackberries.' }),
      F('armchair', 6, 8, 1, 1, { c: '#8a6a4a', cushion: '#c8a878', name: "Ada's chair", desc: 'By the barn door, facing the lane. She has seen four hurricanes and three bankers from it. The hurricanes, she says, were politer.',
        acts: [{ t: 'Sit in Ada\'s chair', time: 10, mood: 2, say: ['A view of the lane and every car that turns into it. You understand, suddenly, why she sits here, and get up before she comes back.'] }] }),
      F('boxes', 12, 8, 1, 1, { name: 'Apple crates', desc: 'Early Macs, a bushel each, for the stand, the pies, and whichever Dunn gets hungry first.' }),
    ],
    decor: [
      Wd('hat_peg', 1, 2, { c: '#d8c078', band: '#6a4a30', name: "Walt's straw hat", desc: 'Torn at the brim, a pencil through the band, sweat-stained and worn every day since before Luke was born.' }),
      Wd('poems', 5, 2, { n: 5, name: "Walt's poems, nailed up", desc: 'Typed on the backs of seed invoices and nailed where the rain can\'t reach. One is about Ellen. One is about a tomato. They are, he says, the same poem.' }),
      Wd('shelf', 7, 2, { things: ['book', 'candle', 'book'], name: 'The barn shelf', desc: 'Ginsberg, Whitman, the Farmer\'s Almanac, a storm lantern and a jam jar of nails.' }),
      Wd('painting', 11, 2, { colors: ['#c8c0b0', '#e8e0d0', '#6a6050'], pw: 12, ph: 9, h: 15, frame: '#5a3a2a', name: 'A photograph of the farm', desc: 'After a hurricane, long ago: the barn roof in the next field, and a young Ada in front of it with her hands on her hips, as if it were the roof\'s fault.' }),
    ] }),

  // ---------------------------------------------------------------- Anton's barn studio: a white paper backdrop, lights, the make-up table, the props
  // Anton Rhee sees people, truly, and charges for it: the chaise on the seamless, the bulbs round the mirror, the girls on the sofa waiting their turn.
  shop('anton_barn', "Anton's barn studio", { keeper: 'anton', h: 12,
    // the darkroom, behind his bedroom under the shower room: the trays, the enlarger, the safelight, the prints on the line
    more: { rooms: [{ name: 'The darkroom', x: 19, y: 9, w: 3, h: 2, floor: 'concrete', wall: { paper: 'plain', c: '#2e2a2c' } }], doors: [[18, 10]] },
    shower: { towel: '#2a2a2e', tile: '#dcd8d0', desc: 'A shower he built himself from a stock tank and good tiles: rough, handsome, and photographed, at one time or another, with most of the girls on the East End standing next to it fully dressed.' }, showerRoom: { floor: 'concrete' }, floor: 'concrete', wall: { paper: 'boards', c: '#8a8a86' }, windows: [[1, 1], [8, 1]],
    backWall: { paper: 'boards', c: '#b8b4ac' }, backFloor: 'oak',
    bed: { c: '#e8e4dc', c2: '#2a2a2e', rug: '#c8c0b4', chair: '#2a2a2e', clothes: ['#1d1a1c', '#f4f0e8', '#2a2a2e'], things: ['ashtray', 'photo'], rail: 'Black shirts, black trousers, and a camel cashmere coat that cost more than the barn.', name: "Anton's bed", desc: 'Grey sheets, a camera on the pillow where another person would be.' },
    furniture: [
      // the set: the seamless, the chaise on it, the lights either side, the camera on its tripod
      F('backdrop', 2, 2, 5, 2, { walk: true, name: 'The paper backdrop', desc: 'A roll of white seamless, scuffed by a hundred bare feet.' }),
      F('chaise', 3, 3, 3, 1, { spare: true, c: '#7a2a2a', name: 'A velvet chaise for sittings', desc: 'Oxblood velvet, the nap worn pale where a hundred girls have leaned on one elbow and looked over a shoulder.',
        acts: [{ t: 'Pose on the chaise', polish: 2, mood: 2, say: ['Chin down, eyes up, one shoulder forward, the way the girls do it. It hurts in four places and looks like nothing at all. That, apparently, is the trick.'] }] }),
      F('studio_light', 1, 3, 1, 1, { name: 'A studio light', desc: 'A hot lamp in a silver dish. Stand in front of it for ten minutes and you understand why the girls drink so much water.' }),
      F('studio_light', 7, 3, 1, 1, { name: 'A studio light', desc: 'Its twin, angled down and away: Anton likes the shadow on one side of a face to be a little cruel.' }),
      F('tripod', 4, 5, 1, 1, { name: 'The camera', desc: 'A Hasselblad on a wooden tripod, square to the chaise, a cable release hanging from it like a fuse.',
        acts: [{ t: 'Look through the camera', say: ['The chaise, the white paper, the light, upside down in the ground glass. Anything you put there would look as if it meant something.'] }] }),
      F('clothes_pile', 6, 5, 2, 1, { n: 4, clothes: ['#ffffff', '#c8283a', '#f2d6dc', '#1d1a1c'], name: 'Clothes from the last sitting', desc: 'A white slip, a red bathing suit, a pink sweater, a black dress, all dropped where they came off.' }),
      // the make-up table, the records, the light box
      F('vanity', 9, 2, 2, 1, { mirror: 'hollywood', stoolC: '#2a2a2e', things: ['perfume', 'lipstick', 'brush', 'perfume'], name: 'The make-up table', desc: 'Bulbs round the mirror, pots of powder, a lipstick worn down to the gold.',
        acts: [{ t: 'Do your face for the camera', polish: 6, time: 20, say: ['Powder, a hard line of liner, lashes, a mouth drawn a size bigger than your own. Under the bulbs you look like a stranger who photographs well.'] }] }),
      F('record_player', 11, 2, 2, 1, { wood: 'black', name: 'The record player', desc: 'Black lacquer, the lid always up, the same three records on rotation for every sitting.' }),
      F('desk', 10, 5, 2, 1, { wood: 'black', things: ['lamp', 'photo'], name: 'The light box', desc: 'Contact sheets under a loupe, the good frames ringed in red grease pencil.',
        acts: [{ t: 'Look through the loupe', say: ['Thirty-six frames of the same face, nearly identical. Anton has ringed one in red. You cannot see what makes it different, which is why he is Anton.'] }] }),
      F('plant', 1, 5, 1, 1, { kind: 'fiddle' }),
      // the props, the rail for the shoot, the sofa where the girls wait
      F('secret', 2, 6, 1, 1, { kind: 'box', c: '#2a2a2e', name: 'Boxes of outtakes', secret: { id: 'anton_outtakes', look: 'Outtakes from the agency test, five summers ago. Between the laughing frames, three he never printed: the girl alone at the window, looking at the sea as if she was measuring it. He wrote on the contact sheet: "too sad to sell."' } }),
      F('trunk', 8, 8, 2, 1, { name: 'Props', desc: 'A parasol, a fox fur, a tennis racquet, a champagne bucket with no bottom.',
        acts: [{ t: 'Try on the fox fur', polish: 3, mood: 2, say: ['It smells of somebody else\'s perfume and a winter long ago. You look magnificent and slightly guilty.'] }] }),
      F('rail', 11, 8, 2, 1, { clothes: ['#ffffff', '#1d1a1c', '#c8283a', '#f2d6dc'], name: 'Clothes for the shoot', desc: 'Sent over by the agency in tissue: two swimsuits, a white shirt, a black dress pinned at the back to fit whoever is thinnest.' }),
      F('rug', 2, 9, 5, 2, { c: '#3a3a3e', c2: '#7a2a2a' }),
      F('side_table', 2, 10, 1, 1, { c: '#2a2a2e', things: ['ashtray'] }),
      F('sofa', 3, 10, 3, 1, { c: '#2a2a2e', cushions: ['#c8283a'], name: 'A leather sofa', desc: 'Where the girls wait their turn, smoking, pretending not to watch.',
        acts: [{ t: 'Wait your turn', time: 20, say: ['You sit with the girls on the cold leather and watch the one on the chaise, and pretend, like them, not to.'] }] }),
      F('champagne_bucket', 6, 10, 1, 1, { name: 'Champagne for the sitting', desc: 'Opened at ten to loosen everybody up. By noon the ice is water and the bottle is upside down.' }),
    ],
    decor: [
      Wd('contact_sheets', 7, 2, { n: 3, name: 'Contact sheets on the boards', desc: 'Pinned in a row, the good frames ringed in red, the bad ones crossed out so hard the paper tore.' }),
      Wd('records_wall', 11, 2, { n: 6, name: 'Sleeves on the wall', desc: 'Chet Baker, Françoise Hardy, Gainsbourg, tacked to the boards. He plays the same three at every sitting so the girls stop listening and start looking.' }),
      Wd('polaroids', 12, 2, { n: 6, name: 'Polaroid light tests', desc: 'A shoulder, a hand, half a smile, a slice of white paper. He throws away a hundred a week and keeps these for the light.' }),
    ],
    back: [
      // the darkroom
      F('tripod', 19, 9, 1, 1, { name: 'The enlarger', desc: 'An old Durst on a wooden baseboard, its lamp house warm to the touch. Every print of every girl on the East End has come down through this lens, a little larger than life.',
        acts: [{ t: 'Make a print', time: 30, mood: 3, say: ['Twelve seconds under the lamp, then the tray, and a face swims up out of the white paper as if it had been waiting there all along. You understand, for a moment, why he never comes out of here.'] }] }),
      F('counter', 20, 9, 2, 1, { sink: true, c: '#2a2628', top: '#3a3436', things: ['tray', 'glass', 'tray'], name: 'The developing trays', desc: 'Developer, stop, fix, in three enamel trays, the smell of vinegar over everything, and a timer ticking in the dark.' }),
      F('pendant', 21, 10, 1, 1, { c: '#8a1a2a', name: 'The safelight', desc: 'A red lamp, the only light that is allowed in here. Everyone looks better in it, which Anton says is the whole problem with the world.' }),
      F('suitcase', 17, 8, 1, 1, { c: '#2a2a2e', name: 'A camera case, packed', desc: 'Two bodies, four lenses, film in a lead bag. He keeps it ready to leave for Paris at a day\'s notice and has never once gone.' })],
    backDecor: [Wd('contact_sheets', 20, 9, { n: 3, name: 'Prints on the line', desc: 'Pegged up to dry with clothes pegs: a shoulder, a laugh, a girl on the chaise with her eyes shut. Wet, they still look like a promise.' }),
      Wd('painting', 16, 2, { w: 2, style: 'portrait', pw: 10, ph: 9, h: 15, hair: '#14121a', dress: '#1d1a1c', frame: '#1d1a1c', name: 'A print, framed', desc: 'A woman\'s face in close-up with glass tears on her cheek, by a photographer he admires more than anyone alive. The only picture in the barn he did not take himself.' })] }),


  // ---------------------------------------------------------------- DUTIES: Philippe Delacroix's garage, behind the Dune Club: a car under a sheet and a recording studio
  // Max records here from three to six. His father had the lock changed; Max has a key anyway. Nobody mentions it.
  shop('garage_studio', 'The Delacroix garage', { w: 14, h: 10, floor: 'concrete', cap: '#2a2628', wall: { paper: 'brick', c: '#b89a88' }, windows: [[3, 1], [10, 1]],
    furniture: [
      // the back wall: the mixing desk under the window, the reel-to-reel, the records, the guitar on its stand
      F('bookshelf', 1, 2, 2, 1, { h: 34, name: 'Records, floor to ceiling', desc: 'His mother\'s Piaf, his father\'s Sinatra, and three thousand twelve-inches in milk crates that are entirely his.',
        acts: [{ t: 'Pull one out at random', mood: 3, say: ['A white label with a date in his handwriting and one word: SUNRISE. You put it back exactly where it was.', 'Françoise Hardy, the sleeve soft as cloth. Somebody has played this one a great deal.'] }] }),
      F('dj_booth', 4, 2, 4, 1, { id: 'garage_desk', name: 'The mixing desk', desc: 'Sixteen channels, a cigarette burn on channel nine, and a strip of tape along the bottom in his writing: what every fader is for, and two that say DON\'T.',
        acts: [{ t: 'Put the headphones on', mood: 4, time: 10, say: ['Something half-finished: a piano loop, the sea, a woman laughing, all of it slowed down until it aches. It stops in the middle, the way he leaves everything.'] },
          { t: 'Push up a fader', say: ['A kick drum fills the garage like a heartbeat. The car under its sheet seems to hold its breath.'] }] }),
      F('record_player', 8, 2, 2, 1, { name: 'A reel-to-reel and a turntable', desc: 'The reels turn slowly even when nobody is listening. He says it\'s good for the tape. It isn\'t.' }),
      F('guitar', 10, 2, 1, 1, { name: 'A guitar on a stand', desc: 'A sunburst Gibson his father bought him at fourteen and never heard him play.' }),
      F('studio_light', 11, 2, 1, 1, { name: 'A studio lamp', desc: 'Pointed at the ceiling, so the garage glows like a fish tank at night.' }),
      F('plant', 12, 2, 1, 1, { kind: 'palm' }),
      // the floor: the rug, the sofa where the girls listen, the car under a sheet, flight cases
      F('rug', 3, 4, 6, 3, { pattern: 'persian', c: '#7a2a3a', c2: '#2a1a22' }),
      F('sofa', 4, 6, 4, 1, { id: 'garage_sofa', facing: 'up', c: '#5a3a2a', cushions: ['#c8283a', '#d8b04a'], throw: '#2a2a2e', name: 'A leather sofa, facing the desk', desc: 'Cracked oxblood leather, still warm from whoever was asleep on it. Nobody is ever asleep on it when his father comes in.' }),
      F('coffee_table', 4, 5, 3, 1, { things: ['ashtray', 'glass', 'book'], name: 'A coffee table', desc: 'An ashtray, a glass of water nobody drank, and a notebook of song titles with most of them crossed out.' }),
      F('armchair', 2, 5, 1, 1, { facing: 'right', c: '#2a2a2e', cushion: '#c8283a' }),
      F('trunk', 9, 5, 2, 1, { c: '#1d1a1c', name: 'Flight cases', desc: 'Stencilled SAINT and MAX and, under a strip of tape, PARIS. Packed for a tour that is always next month.' }),
      F('boxes', 12, 4, 1, 1, { colors: ['#e8e2d6', '#c8b8a0', '#d8d0c0'], name: 'Milk crates of records', desc: 'Sorted by a system only he understands, and then not always.' }),
      F('table', 9, 7, 4, 2, { c: '#d8d4cc', things: ['candle', 'book'], name: 'A car under a sheet', desc: 'A 1962 Riva, out of the water for the winter that never came, under a dust sheet with a coffee ring on it. His father\'s.',
        acts: [{ t: 'Lift the corner of the sheet', say: ['Mahogany, varnished like glass, the chrome gone soft with breath and dust. Somebody has written MAX in the dust on the bow and somebody else has rubbed it out.'] }] }),
      F('coat_stand', 1, 8, 1, 1, { coats: ['#1d1a1c', '#c8a060'], name: 'A coat stand', desc: 'A leopard coat, a leather jacket, and his father\'s driving gloves, which nobody has worn since May.' }),
      F('floor_lamp', 2, 8, 1, 1),
      F('cot', 4, 8, 2, 1, { id: 'garage_spare', spare: true, c: '#2a2a2e', name: 'A camp bed behind the sofa', desc: 'For the nights the last song won\'t finish. Made, which is suspicious.' }),
    ],
    decor: [
      Wd('records_wall', 4, 2, { n: 6, name: 'Sleeves on the wall', desc: 'Gold discs that aren\'t his, and between them, framed with the same care, a flyer from his first night at Saint.' }),
      Wd('neon', 7, 2, { text: 'ON AIR', c: '#ff4f6a', name: 'An ON AIR sign', desc: 'From a radio station in Montreal that closed. It comes on when he presses record, which he does more than anyone knows.' }),
      Wd('painting', 11, 2, { style: 'poster', bg: '#1d1a1c', pw: 10, ph: 12, h: 16, name: 'A poster for a club in Paris', desc: 'Le Palace, 1978. His father went. His father will not talk about it.' }),
    ] }),

  // ---------------------------------------------------------------- DUTIES: the Dune Club spa, off the pool terrace: the gym and the treatment room
  // Imogen at the desk with the message slips she means to deliver; Coco at half five; Lola on the bike, being seen on the bike.
  shop('dune_spa', 'The Dune Club spa', { w: 10, h: 10, floor: 'marble', cap: '#34302e', wall: { paper: 'tile', c: '#eef2f0' }, curtain: '#f2f4f2', windows: [[3, 1], [7, 1]],
    more: { w: 15, rooms: [{ name: 'The treatment room', x: 10, y: 2, w: 4, h: 7, floor: 'herringbone', wall: { paper: 'grasscloth', c: '#ece0d0' }, curtain: '#f6efe6' }], doors: [[9, 6]], windows: [[11, 1]] },
    furniture: [
      // the gym: the barre and the mirror along the back, mats, the benches, towels and robes, a cold plunge in the corner
      F('barre', 1, 2, 5, 1, { id: 'spa_barre', name: 'The barre', desc: 'Pale ash on brass brackets, under a mirror the length of the wall. Everyone looks a little taller in it. That is not an accident.' }),
      F('towel', 6, 2, 1, 1, { c: '#f4f0e8' }), F('plant', 7, 2, 1, 1, { kind: 'orchid' }),
      F('rug', 1, 4, 3, 2, { c: '#a8c8c0', c2: '#f4f0e8', name: 'A mat', desc: 'Rolled out for the eleven o\'clock stretch class, which is mostly lying down and talking about people.' }),
      F('rug', 4, 4, 3, 2, { c: '#e8c8c8', c2: '#f4f0e8', name: 'Another mat', desc: 'Lilac, Coco\'s. Nobody else uses it. Nobody else would dare.' }),
      F('bench', 1, 7, 2, 1, { id: 'spa_bench', velvet: '#a8c8c0', name: 'A weight bench in leather', desc: 'With a little rack of chrome dumbbells nobody over five pounds has ever lifted here.' }),
      F('bench', 5, 7, 2, 1, { id: 'spa_bench_2', velvet: '#e8c8c8', name: 'A second bench', desc: 'For sitting on and looking at the first.' }),
      F('tub', 7, 4, 2, 2, { kind: 'plunge', tile: '#9ac0c8', name: 'The cold plunge', desc: 'Forty-eight degrees, a brass thermometer on a chain and a sign: THREE MINUTES, MESDAMES. Tatiana does five.',
        acts: [{ t: 'Get in', time: 5, wet: true, fresh: 40, energy: 12, mood: 2, say: ['Every nerve you own goes off at once, then quiet. Three minutes. You last two, and feel immortal for an hour.'] }] }),
      F('rail', 1, 8, 2, 1, { clothes: ['#f4f0e8', '#f4f0e8', '#a8c8c0'], shoes: false, name: 'Robes and towels', desc: 'Waffle robes with DC on the pocket, warm from the press. The towels are folded into swans for the weekend.' }),
      F('counter', 6, 8, 2, 1, { c: '#e8e2d6', top: '#f4f0e8', things: ['glass', 'flowers'], name: 'The spa desk', desc: 'Cucumber water, a bowl of lemons, and Imogen\'s message slips under a shell, three days behind.',
        acts: [{ t: 'Read the message slips', say: ['MRS VANDERHALTE CALLED. MRS VANDERHALTE CALLED AGAIN. MR HALLOWAY\'S OFFICE. A PHONE NUMBER WITH NO NAME, underlined twice.'] }] }),
      F('plant', 8, 8, 1, 1, { kind: 'fern' }),
      // the treatment room: the massage table, the oils, the steam
      F('chaise', 10, 3, 2, 1, { id: 'spa_chaise', c: '#f4f0e8', name: 'The treatment table', desc: 'Warmed, with a hole for your face and a fresh hibiscus under it, as if anyone would see.',
        acts: [{ t: 'Lie down for an hour', fade: true, time: 60, money: -60, mood: 10, energy: 10, say: ['Hot stones, a woman with hands like a pianist\'s, and a long time with nothing in your head at all. You come out smelling of eucalyptus and forgiveness.'] }] }),
      F('shelves', 12, 2, 2, 1, { goods: 'pantry', name: 'Oils and salts', desc: 'Amber bottles with hand-written labels: ROSE, NEROLI, SLEEP, COURAGE. The last one is nearly empty.' }),
      F('side_table', 13, 5, 1, 1, { things: ['candle', 'flowers'] }), F('armchair', 12, 7, 1, 1, { facing: 'left', c: '#e8dcc8', cushion: '#a8c8c0' }), F('plant', 10, 8, 1, 1, { kind: 'orchid' }),
      F('rug', 10, 5, 3, 2, { c: '#e8dcc8', c2: '#c8a888' }),
      F('cot', 12, 8, 2, 1, { id: 'spa_spare', spare: true, c: '#f4f0e8', name: 'A daybed in the treatment room', desc: 'For the guests who fall asleep under the hot stones and are, by long tradition, allowed to stay.' }),
    ],
    decor: [
      Wd('mirror', 1, 2, { w: 2, name: 'The long mirror', desc: 'Over the barre. Lola checks the angle of her chin in it between every stretch, and the angle is always right.' }),
      Wd('painting', 8, 2, { colors: ['#a8c8c0', '#f4f0e8', '#d8b04a'], pw: 12, ph: 9, h: 15, name: 'A watercolour of the pool', desc: 'The Dune Club pool in 1931, ladies in caps, the water a blue nobody has managed since.' }),
      Wd('sconce', 10, 2), Wd('painting', 13, 2, { style: 'abstract', colors: ['#e8c8c8', '#f4f0e8', '#a8c8c0'], pw: 8, ph: 10, h: 15 }),
    ] }),
];
