// What things cost on the East End, by what a place offers (see places.js `offers`).
// kind: drink (adds to how drunk you are), food (energy, eases a hangover), gift (goes in your bag), treat (mood).
export default {
  'rosé': { name: 'A glass of rosé', price: 22, kind: 'drink', strength: 12 }, champagne: { name: 'A glass of champagne', price: 28, kind: 'drink', strength: 14 },
  martini: { name: 'A martini, very dry', price: 24, kind: 'drink', strength: 20, desc: 'The best on the East End.' }, cocktail: { name: 'Something pink in a coupe', price: 20, kind: 'drink', strength: 16 },
  beer: { name: 'A cold beer', price: 6, kind: 'drink', strength: 9 }, 'gin and tonic': { name: 'A gin and tonic', price: 16, kind: 'drink', strength: 14 },
  'lobster roll': { name: 'A lobster roll', price: 38, kind: 'food', energy: 25 }, dinner: { name: 'Dinner at the window table', price: 240, kind: 'food', energy: 40, mood: 10 },
  oysters: { name: 'A dozen oysters', price: 54, kind: 'food', energy: 15, mood: 6 }, lunch: { name: 'Lunch on the terrace', price: 65, kind: 'food', energy: 30 },
  pie: { name: 'A slice of cherry pie', price: 6, kind: 'food', energy: 14, mood: 5 }, coffee: { name: 'Coffee, black', price: 4, kind: 'food', energy: 12, hangover: 20 },
  croissant: { name: 'A croissant', price: 5, kind: 'food', energy: 12 }, pastry: { name: 'A box of pastries', price: 24, kind: 'gift', desc: 'Tied with string.' },
  ice_cream: { name: 'An ice cream cone', price: 6, kind: 'treat', mood: 10, desc: 'Melting down your wrist before you\'ve paid.' },
  book: { name: 'A paperback', price: 12, kind: 'gift', desc: 'Somebody\'s favourite, maybe.' }, movie: { name: 'A ticket to the late show', price: 10, kind: 'treat', mood: 12 },
  flowers: { name: 'An armful of garden roses', price: 45, kind: 'gift', desc: 'Pink, white, blowsy.', romantic: true }, peonies: { name: 'White peonies', price: 60, kind: 'gift', desc: 'Celeste\'s flower.', romantic: true },
  rose: { name: 'A single red rose', price: 12, kind: 'gift', romantic: true }, tomatoes: { name: 'A bag of Dunn tomatoes', price: 8, kind: 'gift', desc: 'The best on the East End.' },
  cherries: { name: 'Farm-stand cherries', price: 7, kind: 'treat', mood: 6 }, jewellery: { name: 'A gold bracelet', price: 2400, kind: 'gift', id: 'jewellery', romantic: true, desc: 'From Hadid-Laurent. Discreet box.' },
  dress: { name: 'A silk slip dress', price: 1800, kind: 'gift', id: 'dress', desc: 'Maison Blanche. Tissue paper.' }, perfume: { name: 'A French perfume', price: 260, kind: 'gift', id: 'perfume', desc: 'The one with her name on it.' },
};

// ---- the shops, browsed: what's on each rail, shelf and counter (engine/sim/venues.js, engine/ui/venue.js) ----
// A store: place (places.js id) or scene (+ room), keeper (who's behind the counter: a person id or roles), and
// sections, each at a piece of furniture (its id, or its name) with what's on it. An item: n, d, p (price), k (what it
// is: 'outfit' goes in your closet, 'gift' and 'flowers' in your bag, 'book' to read or give, 'treat' eaten now,
// 'furniture' or 'art' delivered to your house's storage for build mode), stock (how many come in each week),
// season (only then), sex ('f'/'m': only shown to them), icon (how it's drawn on the card).
// Clothes are outfits (see SCHEMA.md "How outfits are drawn"): `for` and `layers` like any wardrobe entry.
const O = (n, d, p, fr, layers, o = {}) => ({ n, d, p, k: 'outfit', outfit: { name: n.replace(/^An? /, 'a ').toLowerCase(), desc: d, for: fr, season: o.season || 'all', layers }, stock: 2, ...o });
const G = (n, d, p, icon, o = {}) => ({ n, d, p, k: 'gift', icon, stock: 4, ...o });
export const stores = {
  boutique: { keeper: { roles: ['shopkeeper'], name: 'the vendeuse' }, alone: 'The vendeuse is in the back with the new delivery. She\'ll hear the hangers.', hello: ['Bonjour. Take your time; the mirror is honest.', 'We had a delivery from Paris this morning.', 'That would suit you. Everything suits you.'],
    sections: [
      { at: 'boutique_rail_1', name: 'The day rail', items: [
        O('A linen shirtdress', 'Washed white linen, a belt, sleeves to push up.', 690, ['day', 'beach'], [{ k: 'dress', cut: 'shirtdress', len: 'knee', c: '#f4efe4' }, { k: 'shoes', type: 'sandals', c: '#b8875a' }], { season: 'summer', sex: 'f' }),
        O('A striped sundress', 'Blue and white ticking, thin straps, a full skirt.', 540, ['day', 'beach'], [{ k: 'dress', cut: 'sundress', len: 'midi', c: '#e8eef6', pat: 'stripe', patC: '#3a5a8a' }, { k: 'shoes', type: 'espadrilles', c: '#f2e8d0' }], { season: 'summer', sex: 'f' }),
        O('Cream trousers and a cashmere knit', 'For the first cool evening by the water.', 980, ['day'], [{ k: 'top', type: 'sweater', c: '#e8dcc8' }, { k: 'bottom', type: 'trousers', c: '#f4efe6' }, { k: 'shoes', type: 'loafers', c: '#8a5a32' }], { season: 'autumn', sex: 'f' }),
        O('A camel coat and a turtleneck', 'Double-faced cashmere. The one that lasts twenty winters.', 2400, ['day', 'night'], [{ k: 'top', type: 'turtleneck', c: '#1d1a1c' }, { k: 'bottom', type: 'cigarette', c: '#1d1a1c' }, { k: 'outer', type: 'coat', c: '#c8a070' }, { k: 'shoes', type: 'boots', c: '#2a2220' }], { season: 'winter', sex: 'f' }),
        O('A linen shirt and chinos', 'Navy linen, stone chinos, the good loafers.', 520, ['day'], [{ k: 'top', type: 'shirt', c: '#3a4a6a' }, { k: 'bottom', type: 'chinos', c: '#e2d4b8' }, { k: 'shoes', type: 'loafers', c: '#6a4026' }], { sex: 'm' }),
      ] },
      { at: 'boutique_rail_2', name: 'New arrivals', items: [
        O('A silk slip dress', 'Bias-cut, champagne silk, almost nothing at all.', 1800, ['night', 'day'], [{ k: 'dress', cut: 'slip', len: 'midi', c: '#ecd8c0', sheen: 1 }, { k: 'shoes', type: 'heels', c: '#c8a070' }, { k: 'earrings', type: 'diamond' }], { sex: 'f' }),
        O('A rose-pink wrap dress', 'Silk jersey that ties at the waist and moves when you do.', 1350, ['day', 'night'], [{ k: 'dress', cut: 'wrap', len: 'knee', c: '#e8a8b4' }, { k: 'shoes', type: 'sandals', c: '#e8c8a0' }], { season: 'summer', sex: 'f' }),
        O('A white bikini and a kaftan', 'Paris swim, and the gauzy thing over it.', 760, ['swim', 'beach'], [{ k: 'top', type: 'bikini', c: '#f7f3ec' }, { k: 'bottom', type: 'bikini', c: '#f7f3ec' }, { k: 'outer', type: 'wrap', c: '#f4ece0' }, { k: 'shoes', type: 'flipflops', c: '#e8d8c0' }, { k: 'face', type: 'sunglasses', c: '#2a2220' }], { season: 'summer', sex: 'f' }),
        O('Swim shorts and a linen shirt', 'Coral trunks, an open white shirt.', 420, ['swim', 'beach'], [{ k: 'top', type: 'shirt', c: '#f6f2ea' }, { k: 'bottom', type: 'swim_shorts', c: '#e8765a' }, { k: 'shoes', type: 'barefoot' }, { k: 'face', type: 'sunglasses', c: '#2a2220' }], { season: 'summer', sex: 'm' }),
      ] },
      { at: 'The evening rail', name: 'The evening rail', items: [
        O('A black silk gown', 'Floor-length, strapless, cut like a secret.', 4800, ['night', 'formal'], [{ k: 'dress', cut: 'gown', len: 'long', c: '#1d1a1c', sheen: 1 }, { k: 'shoes', type: 'heels', c: '#1d1a1c' }, { k: 'earrings', type: 'diamond' }], { sex: 'f', stock: 1 }),
        O('A white column gown', 'For the White Party, and for being remembered at it.', 5200, ['night', 'formal'], [{ k: 'dress', cut: 'gown', len: 'long', c: '#fbf8f2', sheen: 1 }, { k: 'shoes', type: 'heels', c: '#f2ece2' }, { k: 'neck', type: 'pearls' }], { sex: 'f', stock: 1 }),
        O('A sequinned mini', 'Gold sequins that catch every light at Saint.', 2200, ['night'], [{ k: 'dress', cut: 'shift', len: 'mini', c: '#d8b060', sequins: 1 }, { k: 'shoes', type: 'heels', c: '#d8b060' }], { sex: 'f' }),
        O('A white dinner jacket', 'Ivory, shawl collar, a black bow tie.', 3200, ['night', 'formal'], [{ k: 'top', type: 'shirt', c: '#ffffff' }, { k: 'bottom', type: 'trousers', c: '#1d1a1c' }, { k: 'outer', type: 'dinner_jacket', c: '#f4efe4' }, { k: 'neck', type: 'bow_tie', c: '#1d1a1c' }, { k: 'shoes', type: 'loafers', c: '#1d1a1c' }], { sex: 'm', stock: 1 }),
      ] },
      { at: 'The scent table', name: 'The scent table', items: [
        G('A French perfume', 'The one with her name on it.', 260, 'perfume', { romantic: true }),
        G('A silk scarf', 'Hand-rolled edges, a print of shells.', 380, 'scarf'),
        G('A straw tote', 'For the beach, the market, the getaway.', 220, 'bag'),
      ] },
    ] },
  pharmacy: { keeper: { ids: ['eli'], roles: ['shopkeeper'] }, hello: ['Anything for the head this morning?', 'Sunscreen\'s by the door. You\'ll want it.', 'Let me know if you need anything. Anything at all. I don\'t ask.'],
    sections: [
      { at: 'The cosmetics table', name: 'The cosmetics table', items: [
        G('A red lipstick', 'The red. You know the one.', 38, 'lipstick'), G('A pot of rose cold cream', 'The same jar since 1931.', 24, 'jar'),
        G('Sunscreen, SPF 50', 'Nobody on the East End wears enough.', 18, 'bottle', { use: { fresh: 8, polish: 4, say: 'You put it on properly, for once. Your mother would be proud.' } }),
      ] },
      { at: 'The apothecary wall', name: 'The apothecary wall', items: [
        { n: 'Aspirin and a fizzy something', d: 'For the morning after.', p: 9, k: 'treat', icon: 'pills', hangover: 40, stock: 12, say: 'It fizzes, you drink it, and the world stops shouting quite so loudly.' },
        G('Lavender pillow mist', 'For a night\'s sleep that doesn\'t come easily.', 22, 'bottle'),
      ] },
      { at: 'Magazines and paperbacks', name: 'Magazines and paperbacks', items: [
        { n: 'Vogue, the September issue', d: 'Heavier than a brick and twice as useful.', p: 9, k: 'book', icon: 'magazine', read: ['You read every word, including the advertisements.', 'Somebody you know is on page 212.'], stock: 6 },
        { n: 'A beach paperback', d: 'Someone dies in the first chapter. Probably a yacht.', p: 11, k: 'book', icon: 'book', read: ['You read until the light goes. It was the butler.'], stock: 6 },
      ] },
    ] },
  florist: { keeper: { ids: ['rosalind'], roles: ['shopkeeper'] }, hello: ['Who are they for? I can always tell when it\'s someone.', 'The peonies came in this morning.', 'Lilies for an apology, roses for the other thing.'],
    sections: [
      { at: "The morning's cut", name: "The morning's cut", items: [
        G('An armful of garden roses', 'Pink, white, blowsy.', 45, 'roses', { romantic: true, k: 'flowers', season: ['spring', 'summer', 'autumn'] }),
        G('A single red rose', 'Wrapped in brown paper. Unmistakable.', 12, 'rose', { romantic: true, k: 'flowers', stock: 12 }),
        G('White peonies', 'Celeste\'s flower.', 60, 'peonies', { romantic: true, k: 'flowers', season: ['spring', 'summer'] }),
      ] },
      { at: 'Hydrangeas', name: 'Hydrangeas', items: [
        G('Blue hydrangeas', 'The East End in a vase.', 38, 'hydrangea', { k: 'flowers', season: ['summer', 'autumn'] }),
        G('Wildflowers from the dunes', 'Sea lavender, beach roses, Queen Anne\'s lace.', 22, 'wild', { k: 'flowers', season: ['spring', 'summer'] }),
        G('Paperwhites in a pot', 'Winter bulbs, smelling of the coming year.', 28, 'bulbs', { k: 'flowers', season: ['winter', 'autumn'] }),
        G('Holly and white amaryllis', 'For a door, or a dinner table, in December.', 48, 'amaryllis', { k: 'flowers', season: ['winter'] }),
      ] },
      { at: 'Lilies for Friday', name: 'Lilies', items: [ G('White lilies', 'For an apology, or a funeral. Rosa will not ask which.', 40, 'lilies', { k: 'flowers', apology: true }) ] },
    ] },
  bookshop: { keeper: { ids: ['ambrose'], roles: ['shopkeeper'] }, hello: ['Mind the cat. There isn\'t one, but mind it anyway.', 'Poetry on the left, love on the right. Everything else is in between.', 'Looking for anything in particular? No? The best way.'],
    sections: [
      { at: 'Novels', name: 'Novels', items: [
        { n: 'The Great Gatsby', d: 'Too close to home.', p: 14, k: 'book', icon: 'book', c: '#2a4a7a', read: ['So we beat on. You close it and look out at the green light on somebody\'s dock.'], mood: 8 },
        { n: 'Tender Is the Night', d: 'A beach, a couple, a summer going wrong beautifully.', p: 14, k: 'book', icon: 'book', c: '#c8a040', read: ['You read about the Divers on their beach and feel looked at.'], mood: 7 },
        { n: 'Bonjour Tristesse', d: 'Seventeen, a villa, a summer, a mistake.', p: 12, k: 'book', icon: 'book', c: '#e8d8b0', read: ['Short, cruel, perfect. You finish it in one sitting.'], mood: 8 },
      ] },
      { at: 'Poetry, on the left', name: 'Poetry', items: [
        { n: 'Frank O\'Hara, Lunch Poems', d: 'Pocket-sized, for a pocket.', p: 16, k: 'book', icon: 'book', c: '#1d1a1c', romantic: true, read: ['It is 12:20 in New York, a Friday. Someone is in love in every poem.'], mood: 9 },
        { n: 'Elizabeth Bishop, Geography III', d: 'The art of losing isn\'t hard to master.', p: 15, k: 'book', icon: 'book', c: '#7a9ab8', read: ['One Art. You read it twice and then a third time, aloud, very quietly.'], mood: 7 },
      ] },
      { at: 'Local history', name: 'Local history', items: [
        { n: 'Whalers of Sag Harbor', d: 'Foxed, a library stamp, a name on the flyleaf.', p: 22, k: 'book', icon: 'book', c: '#6a4a3a', read: ['Every family on the East End is in here somewhere, and none of them come out well.'], mood: 4 },
      ] },
      { at: 'New arrivals', name: 'New arrivals', items: [
        { n: 'A summer bestseller', d: 'A beach read with a very good cover.', p: 18, k: 'book', icon: 'book', c: '#e87a8a', read: ['Somebody falls in love on page one and again on page three hundred.'], mood: 6, stock: 6 },
        G('A leather notebook', 'For poems, lists, and lists of poems.', 24, 'notebook'),
      ] },
    ] },
  jewellers: { scene: 'dune_club', room: 'The lobby', near: [24, 16, 3], place: 'jewellers', keeper: { ids: ['noor'], roles: ['shopkeeper'], name: 'Hadid-Laurent' },
    hello: ['Something for yourself, or for someone who deserves it?', 'Take all the time in the world. We have.'],
    sections: [
      { at: 'jewellers', name: 'The glass counter', items: [
        G('A gold bracelet', 'From Hadid-Laurent. Discreet box.', 2400, 'bracelet', { romantic: true, stock: 2 }),
        G('Pearl studs', 'Akoya, the size of a good secret.', 1800, 'pearls', { romantic: true, stock: 2 }),
        G('A diamond tennis bracelet', 'For a very good reason, or a very bad one.', 14500, 'diamonds', { romantic: true, stock: 1 }),
        G('A signet ring', 'Engraved with whatever you like. Within reason.', 900, 'ring', { stock: 2 }),
        G('A sapphire pendant', 'A blue that looks like the bay at six.', 6800, 'sapphire', { romantic: true, stock: 1 }),
      ] },
    ] },
  general_store: { scene: 'general_store', keeper: { roles: ['shopkeeper', 'local'] }, name: 'The General Store', open: [7, 20], hello: ['Morning. Papers just came.', 'Peaches are in from the Dunns.'],
    sections: [
      { at: 'The bakery table', name: 'The bakery table', items: [
        { n: 'A warm croissant', d: 'Paper bag, butter coming through it.', p: 4, k: 'treat', icon: 'croissant', food: 18, mood: 3, stock: 20 },
        G('A box of pastries', 'Tied with string, for someone\'s kitchen table.', 24, 'box'),
      ] },
      { at: 'The penny-candy case', name: 'Penny candy', items: [ { n: 'A paper bag of penny candy', d: 'Swedish fish, root beer barrels, wax lips.', p: 3, k: 'treat', icon: 'candy', food: 6, mood: 6, stock: 30 } ] },
      { at: 'The papers', name: 'The papers', items: [ { n: 'The East End Star', d: 'This week: the regatta, a zoning row, and who was seen at Saint.', p: 2, k: 'book', icon: 'paper', read: ['You read the society page first, like everyone, and pretend you didn\'t.'], stock: 30 } ] },
      { at: 'Shelves of everything', name: 'Shelves of everything', items: [
        G('A picnic basket', 'Wicker, gingham, a corkscrew strapped inside.', 85, 'basket'),
        { n: 'Beeswax candles, a dozen', d: 'For a long table on a dark night.', p: 30, k: 'furniture', icon: 'candles', piece: { t: 'side_table', things: ['candle', 'candle'], name: 'A table of beeswax candles' }, stock: 3 },
      ] },
    ] },
  hardware_store: { keeper: { ids: ['frank'], roles: ['shopkeeper'] }, hello: ['Help you find something?', 'If we don\'t have it, you don\'t need it.'],
    sections: [
      { at: 'Storm lamps', name: 'Storm lamps', items: [
        { n: 'A brass floor lamp', d: 'Heavy, honest, from a ship\'s chandler.', p: 640, k: 'furniture', icon: 'lamp', piece: { t: 'floor_lamp', name: 'A brass floor lamp' }, stock: 2 },
        { n: 'A potted fiddle-leaf fig', d: 'It will drop a leaf to punish you, then forgive you.', p: 180, k: 'furniture', icon: 'plant', piece: { t: 'plant', kind: 'fiddle', name: 'A fiddle-leaf fig' }, stock: 3 },
      ] },
      { at: 'Seeds and twine', name: 'Seeds and twine', items: [
        { n: 'A teak bench', d: 'For a porch, a garden, a long view.', p: 1400, k: 'furniture', icon: 'bench', piece: { t: 'bench', name: 'A teak bench' }, stock: 1 },
        { n: 'Geraniums for the window boxes', d: 'Red, the only proper colour.', p: 40, k: 'furniture', icon: 'plant', piece: { t: 'plant', kind: 'palm', name: 'Geraniums in a pot' }, stock: 6, season: ['spring', 'summer'] },
      ] },
      { at: 'Hand tools', name: 'Hand tools', items: [ G('A clam rake', 'For low tide and no shoes.', 34, 'rake') ] },
    ] },
  farm_stand: { near: [63, 50, 4], alone: 'Nobody minding the stand. A tin box for the money, and a sign: TAKE WHAT YOU NEED, PAY WHAT\'S FAIR.', keeper: { ids: ['walt', 'ellen'], roles: ['farmer'] }, hello: ['Picked this morning.', 'Corn\'s sweet this week. Sweetest in years.'],
    sections: [
      { at: 'stand', name: 'The farm stand', items: [
        G('A bag of Dunn tomatoes', 'The best on the East End.', 8, 'tomatoes', { season: ['summer', 'autumn'], stock: 10 }),
        { n: 'Farm-stand cherries', d: 'A paper cone, eaten walking.', p: 7, k: 'treat', icon: 'cherries', food: 10, mood: 6, season: ['summer'], stock: 10 },
        { n: 'A peach', d: 'Warm from the sun. It runs down your chin.', p: 2, k: 'treat', icon: 'peach', food: 8, mood: 5, season: ['summer'], stock: 20 },
        G('An apple pie', 'Ellen\'s. Still warm.', 24, 'pie', { season: ['autumn', 'winter'], stock: 3 }),
        G('Sunflowers', 'An armful, taller than you are.', 16, 'sunflowers', { k: 'flowers', season: ['summer', 'autumn'], stock: 8 }),
        G('A pumpkin', 'For a doorstep in October.', 9, 'pumpkin', { season: ['autumn'], stock: 10 }),
      ] },
    ] },
  gallery: { keeper: { ids: ['juno', 'felix'], roles: ['artist'] }, hello: ['Everything is for sale, except the things that aren\'t.', 'The seascapes are local. The prices are not.'],
    sections: [
      { at: 'A seascape on approval', name: 'Paintings', items: [
        { n: 'A seascape, oil on board', d: 'Grey water, one white sail, a great deal of sky.', p: 6800, k: 'art', icon: 'painting', colors: ['#9ac0d8', '#f2e8d0', '#4a7a9a'], piece: { t: 'painting', decor: true, w: 2, colors: ['#9ac0d8', '#f2e8d0', '#4a7a9a'], name: 'A seascape' }, stock: 1 },
        { n: 'A study of the dunes', d: 'Pastel, gold and lilac, very small and very good.', p: 2400, k: 'art', icon: 'painting', colors: ['#e8c890', '#c8a8c8', '#f2ece2'], piece: { t: 'painting', decor: true, colors: ['#e8c890', '#c8a8c8', '#f2ece2'], name: 'A study of the dunes' }, stock: 1 },
        { n: 'An abstract in coral and blue', d: 'The artist says it is about her mother. It is about the sea.', p: 12000, k: 'art', icon: 'painting', colors: ['#e8765a', '#2f4a6a', '#f2ece2'], piece: { t: 'painting', decor: true, w: 2, style: 'abstract', colors: ['#e8765a', '#2f4a6a', '#f2ece2'], name: 'An abstract in coral and blue' }, stock: 1 },
      ] },
      { at: 'A bronze on a plinth', name: 'Sculpture', items: [
        { n: 'A small bronze swimmer', d: 'Arms back, about to dive. It fits in your two hands.', p: 9800, k: 'furniture', icon: 'bronze', piece: { t: 'sculpture', kind: 'bronze', name: 'A bronze swimmer' }, stock: 1 },
      ] },
    ] },
};
