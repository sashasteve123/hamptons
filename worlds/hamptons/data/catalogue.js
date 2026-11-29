// The catalogue for build mode: what you can buy for your own home, what it costs, the looks each piece comes in,
// floors and walls, and what the furniture a house came with is worth if you sell it.
// An item is { id, cat, t (a furniture kind, or a wall thing with decor: true), name, price, w, d, p: params,
// variants: [{ n: label, p: params, price? }] }. Params are the furniture renderer's (engine/render/furniture.js).
// Every piece arrives dressed: the books on the table, the flowers in the vase, the throw on the sofa.
const V = (n, p, price) => ({ n, p, ...(price ? { price } : {}) });

// colours that belong together in an East End summer house
const LINEN = '#f4efe6', SKY = '#a9c3da', BLUSH = '#f2d6dc', SAGE = '#b8c8a8', NAVY = '#2a3a5a', EMERALD = '#2f5a48', COGNAC = '#9a5a32', OAT = '#e8dcc8', ROSE = '#e6b9be', POWDER = '#cfdcea', BUTTER = '#efd9a0', BLACK = '#2a2628';

const items = [
  // ---------------- seating ----------------
  { id: 'sofa_deep', cat: 'seating', t: 'sofa', name: 'A deep sofa', price: 9400, w: 4, d: 1, p: { c: LINEN, cushions: [SKY, BLUSH], throw: '#e88a7a' },
    variants: [V('Washed linen', { c: LINEN, cushions: [SKY, BLUSH], throw: '#e88a7a' }), V('Sky blue', { c: SKY, cushions: [LINEN, '#e88a7a'], throw: LINEN }), V('Blush', { c: BLUSH, cushions: [LINEN, POWDER], throw: null }),
      V('Sage', { c: SAGE, cushions: [LINEN, BUTTER], throw: null }), V('Navy velvet', { c: NAVY, cushions: ['#e8c070', BLUSH], throw: null }, 13800), V('Emerald velvet', { c: EMERALD, cushions: [BLUSH, '#e8c070'], throw: null }, 13800), V('Cognac leather', { c: COGNAC, cushions: [LINEN, '#c8a878'], throw: '#f6efe4' }, 16500)] },
  { id: 'sofa_love', cat: 'seating', t: 'sofa', name: 'A loveseat', price: 5600, w: 3, d: 1, p: { c: LINEN, cushions: [POWDER, BLUSH] },
    variants: [V('Linen', { c: LINEN, cushions: [POWDER, BLUSH] }), V('Powder blue', { c: POWDER, cushions: [LINEN, '#e88a7a'] }), V('Rose', { c: ROSE, cushions: [LINEN, SAGE] }), V('Navy velvet', { c: NAVY, cushions: [BLUSH, '#e8c070'] }, 8200)] },
  { id: 'armchair', cat: 'seating', t: 'armchair', name: 'An armchair', price: 2600, p: { c: OAT, cushion: POWDER },
    variants: [V('Oatmeal', { c: OAT, cushion: POWDER }), V('Sky', { c: SKY, cushion: '#f6efe4' }), V('Rose', { c: ROSE, cushion: LINEN }), V('Sage', { c: SAGE, cushion: BUTTER }), V('Butter', { c: BUTTER, cushion: LINEN }), V('Navy velvet', { c: NAVY, cushion: BLUSH }, 3900), V('Cognac leather', { c: COGNAC, cushion: LINEN }, 4800)] },
  { id: 'chaise', cat: 'seating', t: 'chaise', name: 'A chaise longue', price: 6800, w: 2, d: 1, p: { c: ROSE, throw: '#f6efe4' },
    variants: [V('Rose velvet', { c: ROSE, throw: '#f6efe4' }), V('Powder blue', { c: POWDER, throw: null }), V('Champagne silk', { c: '#e8d4b4', throw: null }, 8400), V('Emerald velvet', { c: EMERALD, throw: BLUSH }, 8400), V('Black lacquer and velvet', { c: BLACK, legC: '#d8b04a', throw: null }, 9200)] },
  { id: 'chair', cat: 'seating', t: 'chair', name: 'A dining chair', price: 680, p: { wood: 'walnut' },
    variants: [V('Walnut', { wood: 'walnut' }), V('Oak', { wood: 'oak' }), V('White, blue seat', { wood: 'white', seat: POWDER }), V('Black', { wood: 'black', seat: '#c8a070' }), V('Bistro cane', { style: 'bistro', c: BLACK, seat: '#d9b98a' }, 420)] },
  { id: 'stool', cat: 'seating', t: 'stool', name: 'A counter stool', price: 390, p: { c: '#c8283a' },
    variants: [V('Diner red', { c: '#c8283a' }), V('Black', { c: BLACK }), V('Cream', { c: '#efe6d6' }), V('Navy', { c: NAVY })] },
  { id: 'bench', cat: 'seating', t: 'bench', name: 'A window bench', price: 1900, w: 2, d: 1, p: { velvet: POWDER },
    variants: [V('Powder velvet', { velvet: POWDER }), V('Blush velvet', { velvet: BLUSH }), V('Gold velvet', { velvet: '#e8c070' }), V('Navy velvet', { velvet: NAVY }), V('Oak and linen', { wood: 'oak', velvet: LINEN })] },
  { id: 'hammock', cat: 'seating', t: 'hammock', name: 'An indoor hammock', price: 1400, w: 3, d: 1, p: { c: '#f4efe4' },
    variants: [V('Natural cotton', { c: '#f4efe4' }), V('Striped', { c: '#cfdcea' }), V('Rose', { c: '#f2c6d2' })] },

  // ---------------- beds and the bedroom ----------------
  { id: 'bed_upholstered', cat: 'beds', t: 'bed', name: 'An upholstered bed', price: 8200, w: 2, d: 3, p: { frame: 'upholstered', head: '#f2e2e6', c: '#ffffff', c2: '#fbf4f6', throw: BLUSH },
    variants: [V('Shell pink', { frame: 'upholstered', head: '#f2e2e6', c: '#ffffff', c2: '#fbf4f6', throw: BLUSH }), V('Oatmeal linen', { frame: 'upholstered', head: '#e2d8c8', c: '#fbf7f0', c2: '#f2ece2', throw: SKY }),
      V('Powder blue', { frame: 'upholstered', head: POWDER, c: '#ffffff', c2: '#eef3f8', throw: '#f6efe4' }), V('Navy velvet', { frame: 'upholstered', head: NAVY, c: '#ffffff', c2: '#f4f2ec', throw: '#e8c070' }, 10400),
      V('Monogrammed', { frame: 'upholstered', head: '#f2e2e6', c: '#ffffff', c2: '#fbf4f6', throw: BLUSH, pattern: 'monogram', mono: 'AH' }, 9600), V('Floral sheets', { frame: 'upholstered', head: '#e2d8c8', c: '#ffffff', c2: '#f2d6dc', pattern: 'floral' })] },
  { id: 'bed_four_poster', cat: 'beds', t: 'bed', name: 'A four-poster', price: 18500, w: 2, d: 3, p: { frame: 'four_poster', wood: 'white', c: '#f7f2ea', c2: '#ece3d5', throw: POWDER },
    variants: [V('White', { frame: 'four_poster', wood: 'white', c: '#f7f2ea', c2: '#ece3d5', throw: POWDER }), V('Walnut', { frame: 'four_poster', wood: 'walnut', c: '#fbf7f0', c2: '#e8dcc8', throw: '#c8a878' }), V('Mahogany', { frame: 'four_poster', wood: 'mahogany', c: '#ffffff', c2: '#f2e2e6', throw: '#c8283a' }, 22000)] },
  { id: 'bed_king', cat: 'beds', t: 'bed', name: 'A king-size bed', price: 14600, w: 3, d: 3, p: { frame: 'upholstered', head: '#e2d8c8', c: '#ffffff', c2: '#f6f2ea', throw: SKY },
    variants: [V('Oatmeal', { frame: 'upholstered', head: '#e2d8c8', c: '#ffffff', c2: '#f6f2ea', throw: SKY }), V('Shell pink', { frame: 'upholstered', head: '#f2e2e6', c: '#ffffff', c2: '#fbf4f6', throw: '#f6efe4' }), V('Walnut', { frame: 'wood', wood: 'walnut', c: '#fbf7f0', c2: '#e8dcc8', throw: '#c8a878' })] },
  { id: 'bed_wood', cat: 'beds', t: 'bed', name: 'A wooden bed', price: 5200, w: 2, d: 3, p: { frame: 'wood', wood: 'oak', c: '#fbf7f0', c2: '#eef3f8', throw: SKY },
    variants: [V('Oak', { frame: 'wood', wood: 'oak', c: '#fbf7f0', c2: '#eef3f8', throw: SKY }), V('Walnut', { frame: 'wood', wood: 'walnut', c: '#fbf7f0', c2: '#e8dcc8', throw: '#c8a878' }), V('Painted white', { frame: 'wood', wood: 'white', c: '#ffffff', c2: '#f2d6dc', throw: null })] },
  { id: 'bed_iron', cat: 'beds', t: 'bed', name: 'An iron bed', price: 2800, w: 2, d: 3, p: { frame: 'iron', wood: 'white', c: '#f2efe8', c2: '#e6e2d8', throw: POWDER },
    variants: [V('White iron', { frame: 'iron', wood: 'white', c: '#f2efe8', c2: '#e6e2d8', throw: POWDER }), V('Black iron', { frame: 'iron', wood: 'black', c: '#fbf7f0', c2: '#f2ece2', throw: '#c8283a' })] },
  { id: 'bed_single', cat: 'beds', t: 'bed', name: 'A single bed', price: 1900, w: 1, d: 3, p: { frame: 'iron', wood: 'white', c: '#f2efe8', c2: '#cfdcea' },
    variants: [V('White iron', { frame: 'iron', wood: 'white', c: '#f2efe8', c2: '#cfdcea' }), V('Painted wood', { frame: 'wood', wood: 'white', c: '#ffffff', c2: '#f2d6dc' })] },
  { id: 'nightstand', cat: 'beds', t: 'nightstand', name: 'A nightstand and lamp', price: 980, p: { wood: 'white', things: ['book', 'glass'] },
    variants: [V('White', { wood: 'white', things: ['book', 'glass'] }), V('Walnut', { wood: 'walnut', things: ['clock', 'book'] }), V('Oak', { wood: 'oak', things: ['flowers', 'book'] }), V('Black lacquer', { wood: 'black', things: ['perfume', 'earrings'] }, 1400), V('No lamp', { wood: 'white', lamp: false, things: ['flowers', 'book'] }, 640)] },
  { id: 'vanity', cat: 'beds', t: 'vanity', name: 'A vanity', price: 4400, w: 2, d: 1, p: { mirror: 'gilt', skirt: '#f6e6ea', things: ['perfume', 'lipstick', 'pearl_dishes', 'brush'] },
    variants: [V('Gilt and skirted', { mirror: 'gilt', skirt: '#f6e6ea', things: ['perfume', 'lipstick', 'pearl_dishes', 'brush'] }), V('Silver mirror', { mirror: 'silver', wood: 'white', stoolC: '#cfdcea', things: ['perfume', 'earrings', 'perfume', 'lipstick'] }),
      V('Hollywood lights', { mirror: 'hollywood', wood: 'white', stoolC: '#f2d6dc', things: ['lipstick', 'perfume', 'brush', 'perfume'] }, 6900)] },
  { id: 'bed_bench', cat: 'beds', t: 'bed_bench', name: 'A bench for the foot of the bed', price: 1700, w: 2, d: 1, p: { c: POWDER },
    variants: [V('Powder blue', { c: POWDER }), V('Blush', { c: BLUSH }), V('Oatmeal', { c: OAT, throw: SKY }), V('Navy velvet', { c: NAVY })] },
  { id: 'mirror_stand', cat: 'beds', t: 'mirror_stand', name: 'A cheval mirror', price: 1600 },
  { id: 'dress_form', cat: 'beds', t: 'dress_form', name: 'A dress form', price: 520, p: { dress: BLUSH },
    variants: [V('Pinned in pink', { dress: BLUSH }), V('A black toile', { dress: '#1d1a1c' }), V('Bare', { dress: null })] },

  // ---------------- tables ----------------
  { id: 'dining_six', cat: 'tables', t: 'dining_table', name: 'A dining table for six', price: 11800, w: 4, d: 2, p: { cloth: '#f6f2ea', flowers: 'peonies', chair: '#d8c8b0', candles: true },
    variants: [V('Linen and peonies', { cloth: '#f6f2ea', flowers: 'peonies', chair: '#d8c8b0', candles: true }), V('Bare walnut', { wood: 'walnut', flowers: 'hydrangea', chair: '#6a4a33' }), V('Bleached oak', { wood: 'oak', flowers: 'roses', chair: '#efe6d6' }), V('Blue and white', { cloth: '#dfe8f2', flowers: 'hydrangea', chair: '#f4f0e8', candles: true })] },
  { id: 'dining_four', cat: 'tables', t: 'dining_table', name: 'A table for four', price: 6400, w: 3, d: 2, p: { wood: 'oak', flowers: 'hydrangea', chair: '#efe6d6' },
    variants: [V('Oak', { wood: 'oak', flowers: 'hydrangea', chair: '#efe6d6' }), V('Linen cloth', { cloth: '#f6f2ea', flowers: 'roses', chair: '#d8c8b0', candles: true }), V('Walnut', { wood: 'walnut', flowers: 'peonies', chair: '#6a4a33' })] },
  { id: 'dining_ten', cat: 'tables', t: 'dining_table', name: 'A table for a dinner party', price: 24000, w: 6, d: 2, p: { cloth: '#f6f2ea', flowers: 'peonies', chair: '#d8c8b0', candles: true },
    variants: [V('White linen', { cloth: '#f6f2ea', flowers: 'peonies', chair: '#d8c8b0', candles: true }), V('Mahogany', { wood: 'mahogany', flowers: 'roses', chair: '#6a3428', candles: true }, 28000)] },
  { id: 'coffee_table', cat: 'tables', t: 'coffee_table', name: 'A coffee table', price: 2900, w: 3, d: 1, p: { things: ['book', 'flowers', 'candle'] },
    variants: [V('Waxed walnut', { things: ['book', 'flowers', 'candle'] }), V('White lacquer', { c: '#f4f0e8', things: ['book', 'tray', 'flowers'] }), V('Black lacquer', { c: BLACK, things: ['champagne', 'glass', 'book'] }, 3800), V('Bleached oak', { c: '#d8c09a', things: ['shells', 'book', 'candle'] })] },
  { id: 'coffee_small', cat: 'tables', t: 'coffee_table', name: 'A little coffee table', price: 1800, w: 2, d: 1, p: { things: ['book', 'flowers'] },
    variants: [V('Walnut', { things: ['book', 'flowers'] }), V('White', { c: '#f4f0e8', things: ['tray', 'book'] })] },
  { id: 'round_table', cat: 'tables', t: 'table', name: 'A little round table', price: 760, p: { round: true, things: ['flowers'] },
    variants: [V('With flowers', { round: true, things: ['flowers'] }), V('Backgammon', { round: true, things: ['backgammon'] }), V('Breakfast', { round: true, things: ['coffee', 'croissant'] })] },
  { id: 'card_table', cat: 'tables', t: 'table', name: 'A card table', price: 1500, w: 2, d: 1, p: { things: ['backgammon', 'glass'] },
    variants: [V('Backgammon', { things: ['backgammon', 'glass'] }), V('Breakfast', { round: true, things: ['coffee', 'croissant', 'flowers'] })] },
  { id: 'desk', cat: 'tables', t: 'desk', name: 'A writing desk', price: 3800, w: 2, d: 1, p: { wood: 'walnut', things: ['lamp', 'book', 'typewriter'] },
    variants: [V('Walnut', { wood: 'walnut', things: ['lamp', 'book', 'typewriter'] }), V('Oak', { wood: 'oak', things: ['lamp', 'flowers', 'book'] }), V('White', { wood: 'white', things: ['lamp', 'photo', 'flowers'], chairC: '#e8d8c8' })] },
  { id: 'side_table', cat: 'tables', t: 'side_table', name: 'A side table', price: 520, p: { c: '#f4f0e8', things: ['book', 'glass'] },
    variants: [V('White', { c: '#f4f0e8', things: ['book', 'glass'] }), V('Walnut', { wood: 'walnut', things: ['flowers'] }), V('With a lamp', { c: '#f4f0e8', lamp: true }, 860), V('Brass', { c: '#d8b04a', things: ['champagne'] }, 740)] },
  { id: 'console', cat: 'tables', t: 'console', name: 'A console table', price: 2700, w: 3, d: 1, p: { flowers: 'hydrangea', things: ['book', 'tray'] },
    variants: [V('Walnut and hydrangeas', { flowers: 'hydrangea', things: ['book', 'tray'] }), V('White and roses', { wood: 'white', flowers: 'roses', things: ['photo', 'book'] }), V('No lamp', { lamp: false, flowers: 'peonies', things: ['keys', 'post', 'shells'] })] },

  // ---------------- storage ----------------
  { id: 'closet', cat: 'storage', t: 'closet', name: 'An armoire', price: 5600, w: 2, d: 1, p: { clothes: ['#1d1a1c', '#efe3d2', '#cfdcea', '#f7f3ec', '#c8a878'] },
    variants: [V('Full', { clothes: ['#1d1a1c', '#efe3d2', '#cfdcea', '#f7f3ec', '#c8a878'] }), V('Summer whites', { clothes: ['#ffffff', '#f7f3ec', '#efe3d2', '#f2d6dc', '#cfdcea'] }), V('Black tie', { clothes: ['#1d1a1c', '#1d1a1c', '#c8283a', '#1f2e52', '#e8c070'] })] },
  { id: 'bookshelf', cat: 'storage', t: 'bookshelf', name: 'Bookshelves', price: 3200, w: 2, d: 1, p: { wood: 'walnut' },
    variants: [V('Walnut', { wood: 'walnut' }), V('Oak', { wood: 'oak' }), V('Painted white', { wood: 'white' }), V('Black lacquer', { wood: 'black' })] },
  { id: 'library', cat: 'storage', t: 'bookshelf', name: 'A wall of books', price: 5400, w: 3, d: 1, p: { wood: 'walnut' },
    variants: [V('Walnut', { wood: 'walnut' }), V('Painted white', { wood: 'white' }), V('Mahogany', { wood: 'mahogany' }, 6800)] },
  { id: 'dresser', cat: 'storage', t: 'dresser', name: 'A chest of drawers', price: 3400, w: 2, d: 1, p: { things: ['photo', 'earrings'] },
    variants: [V('Walnut', { things: ['photo', 'earrings'] }), V('White', { c: '#f4f0e8', things: ['flowers', 'perfume'] }), V('Black lacquer', { c: BLACK, things: ['pearls', 'photo'] }, 4200)] },
  { id: 'shelves', cat: 'storage', t: 'shelves', name: 'Open shelves', price: 640, w: 2, d: 1, p: { goods: 'linens', tall: true },
    variants: [V('Linens', { goods: 'linens', tall: true }), V('Pantry', { goods: 'pantry', tall: true }), V('Low, linens', { goods: 'linens' })] },
  { id: 'trunk', cat: 'storage', t: 'trunk', name: 'A steamer trunk', price: 1600, w: 2, d: 1, p: { c: '#6a4028' },
    variants: [V('Leather', { c: '#6a4028' }), V('Navy canvas', { c: '#2a3a5a' }), V('Monogram canvas', { c: '#8a5a32' }, 6400)] },
  { id: 'rail', cat: 'storage', t: 'rail', name: 'A clothes rail', price: 680, w: 2, d: 1, p: { clothes: ['#1d1a1c', '#f7f3ec', '#c8283a', '#efe3d2', '#cfdcea'] },
    variants: [V('Mixed', { clothes: ['#1d1a1c', '#f7f3ec', '#c8283a', '#efe3d2', '#cfdcea'] }), V('Whites', { clothes: ['#ffffff', '#f7f3ec', '#efe3d2', '#ffffff'] }), V('Gowns', { clothes: ['#1d1a1c', '#c8283a', '#e8c070', '#1f2e52'], shoes: true })] },
  { id: 'boxes', cat: 'storage', t: 'boxes', name: 'Hatboxes', price: 260, p: { colors: ['#f2d6dc', '#f6f2ea', '#cfdcea'] },
    variants: [V('Pastel', { colors: ['#f2d6dc', '#f6f2ea', '#cfdcea'] }), V('Black and white', { colors: ['#1d1a1c', '#f6f2ea', '#1d1a1c'] })] },
  { id: 'coat_stand', cat: 'storage', t: 'coat_stand', name: 'A coat stand', price: 460, p: { coats: ['#e8d8b0', '#1f2e52', '#f6f2ea'] } },
  { id: 'umbrella_stand', cat: 'storage', t: 'umbrella_stand', name: 'An umbrella stand', price: 380 },
  { id: 'beach_basket', cat: 'storage', t: 'beach_basket', name: 'A beach basket', price: 190 },
  { id: 'safe', cat: 'storage', t: 'safe', name: 'A safe', price: 2400 },

  // ---------------- lamps and lights ----------------
  { id: 'floor_lamp', cat: 'lamps', t: 'floor_lamp', name: 'A floor lamp', price: 820 },
  { id: 'lamp_table', cat: 'lamps', t: 'side_table', name: 'A table lamp on a side table', price: 860, p: { c: '#f4f0e8', lamp: true },
    variants: [V('White', { c: '#f4f0e8', lamp: true }), V('Walnut', { wood: 'walnut', lamp: true }), V('Brass', { c: '#d8b04a', lamp: true }, 1100)] },
  { id: 'chandelier', cat: 'lamps', t: 'chandelier', name: 'A crystal chandelier', price: 24000, p: {} },
  { id: 'pendant', cat: 'lamps', t: 'pendant', name: 'A pendant light', price: 1700, p: { c: '#d8b04a' },
    variants: [V('Brass', { c: '#d8b04a' }), V('White glass', { c: '#f4f0e8' }), V('Black', { c: BLACK }), V('Sea green', { c: '#7fa8a0' })] },
  { id: 'ceiling_fan', cat: 'lamps', t: 'ceiling_fan', name: 'A ceiling fan', price: 1200 },
  { id: 'sconce', cat: 'lamps', t: 'sconce', decor: true, name: 'A wall sconce', price: 480 },

  // ---------------- art ----------------
  { id: 'painting_sea', cat: 'art', t: 'painting', decor: true, name: 'A seascape', price: 6800, p: { colors: ['#9ac0d8', '#f2e8d0', '#6a9a7a'] },
    variants: [V('Dunes and sea', { colors: ['#9ac0d8', '#f2e8d0', '#6a9a7a'] }), V('A summer storm', { colors: ['#6a7a90', '#c8d0d8', '#4a6a5a'] }), V('Sunset on the bay', { colors: ['#f2b890', '#f8e0c0', '#5a7a8a'] }, 9200), V('Potato fields', { colors: ['#c8d8e8', '#f2e8c8', '#7a9a4a'] })] },
  { id: 'painting_big', cat: 'art', t: 'painting', decor: true, name: 'A large canvas', price: 22000, w: 2, p: { pw: 26, ph: 15, colors: ['#b8d0e0', '#f6efe0', '#c8a878'] },
    variants: [V('Hamptons light', { pw: 26, ph: 15, colors: ['#b8d0e0', '#f6efe0', '#c8a878'] }), V('Abstract, big', { pw: 26, ph: 16, style: 'abstract', colors: ['#c8283a', '#2a4a7a', '#e8c070', '#1d1a1c'], seed: 5 }, 68000)] },
  { id: 'portrait', cat: 'art', t: 'portrait', decor: true, name: 'An oil portrait', price: 14500, p: { hair: '#c8a060', dress: '#e8e0d0' },
    variants: [V('A lady in white', { hair: '#c8a060', dress: '#e8e0d0' }), V('A lady in black', { hair: '#3a2a20', dress: '#1d1a1c' }), V('A girl in pink', { hair: '#e8c070', dress: '#f2c6d2' })] },
  { id: 'abstract', cat: 'art', t: 'painting', decor: true, name: 'An abstract', price: 31000, p: { style: 'abstract', colors: ['#7fb6d6', '#e8d8b0', '#4f8a5a', '#f2c6d2'], seed: 2 },
    variants: [V('Pastels', { style: 'abstract', colors: ['#7fb6d6', '#e8d8b0', '#4f8a5a', '#f2c6d2'], seed: 2 }), V('Primary', { style: 'abstract', colors: ['#c8283a', '#2a4a7a', '#f2d06a', '#1d1a1c'], seed: 7 }, 46000), V('Blush and gold', { style: 'abstract', colors: ['#f2d6dc', '#d8b04a', '#f6f2ea', '#e88a7a'], seed: 4 })] },
  { id: 'poster', cat: 'art', t: 'painting', decor: true, name: 'A framed poster', price: 240, p: { style: 'poster', bg: '#1d1a1c', frame: '#1d1a1c' },
    variants: [V('Black', { style: 'poster', bg: '#1d1a1c', frame: '#1d1a1c' }), V('Riviera blue', { style: 'poster', bg: '#2a5a8a', frame: '#f4f0e8' }), V('Pink', { style: 'poster', bg: '#e88a9a', frame: '#f4f0e8' })] },
  { id: 'mirror', cat: 'art', t: 'mirror', decor: true, name: 'A gilt mirror', price: 2200 },
  { id: 'wall_shelf', cat: 'art', t: 'shelf', decor: true, name: 'A wall shelf', price: 340, p: { things: ['book', 'flowers', 'photo'] },
    variants: [V('Books and flowers', { things: ['book', 'flowers', 'photo'] }), V('Shells', { things: ['shells', 'candle', 'shells'] }), V('Perfume', { things: ['perfume', 'perfume', 'pearls'] })] },
  { id: 'polaroids', cat: 'art', t: 'polaroids', decor: true, name: 'Polaroids, pinned up', price: 40 },
  { id: 'records_wall', cat: 'art', t: 'records_wall', decor: true, name: 'Records on the wall', price: 600 },
  { id: 'bust', cat: 'art', t: 'sculpture', name: 'A marble bust', price: 9800, p: { kind: 'bust' },
    variants: [V('Marble', { kind: 'bust' }), V('In sunglasses', { kind: 'bust', shades: true })] },
  { id: 'bronze', cat: 'art', t: 'sculpture', name: 'A bronze', price: 28000, p: { kind: 'bronze' } },
  { id: 'sculpture', cat: 'art', t: 'sculpture', name: 'A modern sculpture', price: 16000, p: { kind: 'abstract' },
    variants: [V('Black', { kind: 'abstract' }), V('White', { kind: 'abstract', c: '#f4f0ea' }), V('Gold', { kind: 'abstract', c: '#d8b04a' }, 21000)] },
  { id: 'easel', cat: 'art', t: 'easel', name: 'An easel with a canvas', price: 420, p: { colors: ['#9ac0d8', '#f2e8d0'] } },

  // ---------------- rugs ----------------
  { id: 'rug_persian_big', cat: 'rugs', t: 'rug', name: 'A big antique rug', price: 18000, w: 7, d: 5, p: { pattern: 'persian', c: '#ece4d4', c2: '#3a5a8a' },
    variants: [V('Ivory and blue', { pattern: 'persian', c: '#ece4d4', c2: '#3a5a8a' }), V('Faded rose', { pattern: 'persian', c: '#d6bfa8', c2: '#a87a6a' }), V('Blush', { pattern: 'persian', c: '#f4e8ea', c2: '#e2c8ce' })] },
  { id: 'rug_persian', cat: 'rugs', t: 'rug', name: 'An oriental rug', price: 7400, w: 5, d: 4, p: { pattern: 'persian', c: '#ece4d4', c2: '#3a5a8a' },
    variants: [V('Ivory and blue', { pattern: 'persian', c: '#ece4d4', c2: '#3a5a8a' }), V('Faded rose', { pattern: 'persian', c: '#d6bfa8', c2: '#a87a6a' }), V('Red', { pattern: 'persian', c: '#c8a080', c2: '#8a2a2a' })] },
  { id: 'rug_mid', cat: 'rugs', t: 'rug', name: 'A rug', price: 2900, w: 4, d: 3, p: { c: '#ece4d4', c2: '#d8c8b0' },
    variants: [V('Cream', { c: '#ece4d4', c2: '#d8c8b0' }), V('Blue stripe', { pattern: 'stripe', c: '#3a5a7a', c2: '#d8c8b0' }), V('Sky', { c: '#dfe8f2', c2: '#9ab4cc' }), V('Persian', { pattern: 'persian', c: '#ece4d4', c2: '#3a5a8a' }, 4600), V('Zebra', { pattern: 'zebra', c: '#f4efe4', c2: '#e8e0d0' }, 5200)] },
  { id: 'rug_small', cat: 'rugs', t: 'rug', name: 'A small rug', price: 1300, w: 3, d: 2, p: { c: '#f2f0ea', c2: '#cfdcea' },
    variants: [V('White and blue', { c: '#f2f0ea', c2: '#cfdcea' }), V('Blush', { c: '#f4e8ea', c2: '#e2c8ce' }), V('Stripe', { pattern: 'stripe', c: '#3a5a7a', c2: '#d8c8b0' }), V('Persian', { pattern: 'persian', c: '#d6bfa8', c2: '#a87a6a' }, 2400)] },
  { id: 'rug_round', cat: 'rugs', t: 'rug', name: 'A round rug', price: 2200, w: 4, d: 3, p: { round: true, c: '#c4d6e4', c2: '#9ab4cc' },
    variants: [V('Sea blue', { round: true, c: '#c4d6e4', c2: '#9ab4cc' }), V('Sand', { round: true, c: '#d8c8b0', c2: '#b89a80' }), V('Rose', { round: true, c: '#f2d6dc', c2: '#d9a3b0' })] },
  { id: 'runner', cat: 'rugs', t: 'rug', name: 'A runner', price: 980, w: 4, d: 1, p: { pattern: 'stripe', c: '#3a5a7a', c2: '#d8c8b0' },
    variants: [V('Navy stripe', { pattern: 'stripe', c: '#3a5a7a', c2: '#d8c8b0' }), V('Persian', { pattern: 'persian', c: '#d6bfa8', c2: '#a87a6a' })] },

  // ---------------- plants and flowers ----------------
  // NATURE: a bench for making things, herbs on the sill, a lantern, a basket of logs (engine/render/furniture-nature.js)
  { id: 'craft_bench', cat: 'tables', t: 'craft_bench', name: 'A craft bench', price: 900, w: 3, d: 1 },
  { id: 'herb_pot', cat: 'plants', t: 'herb_pot', name: 'Herbs on the windowsill', price: 30 },
  { id: 'lantern', cat: 'lamps', t: 'lantern', name: 'A storm lantern', price: 60 },
  { id: 'log_basket', cat: 'decor', t: 'log_basket', name: 'A basket of logs', price: 120 },
  { id: 'fiddle', cat: 'plants', t: 'plant', name: 'A fiddle-leaf fig', price: 340, p: { kind: 'fiddle' }, variants: [V('White pot', { kind: 'fiddle' }), V('Terracotta pot', { kind: 'fiddle', pot: '#c8744c' }), V('Blue and white pot', { kind: 'fiddle', pot: '#9ab4cc' })] },
  { id: 'palm', cat: 'plants', t: 'plant', name: 'A palm', price: 280, p: { kind: 'palm' }, variants: [V('White pot', { kind: 'palm' }), V('Terracotta pot', { kind: 'palm', pot: '#c8744c' }), V('Black pot', { kind: 'palm', pot: '#3a3436' })] },
  { id: 'fern', cat: 'plants', t: 'plant', name: 'A fern', price: 150, p: { kind: 'fern' }, variants: [V('White pot', { kind: 'fern' }), V('Green glaze', { kind: 'fern', pot: '#7fa88a' })] },
  { id: 'olive', cat: 'plants', t: 'plant', name: 'An olive tree', price: 1200, p: { kind: 'olive' }, variants: [V('Stone pot', { kind: 'olive' }), V('Terracotta pot', { kind: 'olive', pot: '#c8744c' })] },
  { id: 'orchid', cat: 'plants', t: 'plant', name: 'An orchid', price: 190, p: { kind: 'orchid' }, variants: [V('White', { kind: 'orchid' }), V('Pink', { kind: 'orchid', flower: '#f2a7bf' })] },
  { id: 'flowers', cat: 'plants', t: 'flower_buckets', name: 'Buckets of cut flowers', price: 240, w: 2, d: 1, p: { kinds: ['hydrangea', 'roses'] },
    variants: [V('Hydrangeas and roses', { kinds: ['hydrangea', 'roses'] }), V('Peonies', { kinds: ['peonies', 'peonies'] })] },

  // ---------------- decor and things to do ----------------
  { id: 'steinway', cat: 'decor', t: 'piano', name: 'A Steinway concert grand', price: 185000, w: 3, d: 2, p: { c: '#16121a', things: ['candle', 'flowers'] },
    variants: [V('Ebony', { c: '#16121a', things: ['candle', 'flowers'] }), V('White lacquer', { c: '#f4f0ea', things: ['flowers'] }, 210000), V('Lid open', { c: '#16121a', open: true })] },
  { id: 'upright', cat: 'decor', t: 'piano', name: 'An upright piano', price: 9800, w: 2, d: 1, p: { upright: true, c: '#4a2a1e', things: ['candle', 'photo'] },
    variants: [V('Rosewood', { upright: true, c: '#4a2a1e', things: ['candle', 'photo'] }), V('Black', { upright: true, c: '#16121a', things: ['flowers'] }), V('Painted white', { upright: true, c: '#f4f0ea', things: ['photo', 'flowers'] })] },
  { id: 'fireplace', cat: 'decor', t: 'fireplace', name: 'A marble chimneypiece', price: 32000, w: 3, d: 1, p: { c: '#f2ece2', lit: 'winter', things: ['candlestick', 'photo', 'candlestick'] },
    variants: [V('White marble', { c: '#f2ece2', lit: 'winter', things: ['candlestick', 'photo', 'candlestick'] }), V('Grey marble, always lit', { c: '#d8d4d0', things: ['candlestick', 'invitations', 'candlestick'] }), V('Small, painted', { c: '#f4f0e8', lit: 'winter', things: ['flowers', 'photo'] }, 18000)] },
  { id: 'record_player', cat: 'decor', t: 'record_player', name: 'A record player', price: 2600, w: 2, d: 1, p: { wood: 'teak' },
    variants: [V('Teak', { wood: 'teak' }), V('White', { wood: 'white' }), V('Walnut', { wood: 'walnut' })] },
  { id: 'jukebox', cat: 'decor', t: 'jukebox', name: 'A Wurlitzer jukebox', price: 16000 },
  { id: 'bar_cart', cat: 'decor', t: 'bar_cart', name: 'A brass bar cart', price: 1900 },
  { id: 'champagne', cat: 'decor', t: 'champagne_bucket', name: 'Champagne on ice', price: 700 },
  { id: 'radio', cat: 'decor', t: 'radio', name: 'A radio', price: 380, p: { wood: 'walnut' }, variants: [V('Walnut', { wood: 'walnut' }), V('White', { wood: 'white' })] },
  { id: 'telephone', cat: 'decor', t: 'telephone', name: 'A telephone table', price: 280 },
  { id: 'surfboard', cat: 'decor', t: 'surfboard', name: 'A longboard', price: 1500, p: {}, variants: [V('Cream and blue', {}), V('Red stripe', { c: '#f6f2ea', c2: '#c8283a' })] },
  { id: 'guitar', cat: 'decor', t: 'guitar', name: 'An acoustic guitar', price: 1300 },
  { id: 'suitcase', cat: 'decor', t: 'suitcase', name: 'A suitcase', price: 900, p: { c: '#b8915e' }, variants: [V('Tan leather', { c: '#b8915e' }), V('Open, half unpacked', { open: true, c: '#e8d8c8', clothes: ['#f7f3ec', '#cfdcea', '#e8c8d0'] })] },

  // ---------------- the kitchen ----------------
  { id: 'counter_sink', cat: 'kitchen', t: 'counter', name: 'Counters with a sink', price: 7200, w: 3, d: 1, p: { sink: true, things: ['coffee', 'lemons', 'flowers'] },
    variants: [V('White and marble', { sink: true, things: ['coffee', 'lemons', 'flowers'] }), V('Sage', { sink: true, c: '#b8c8a8', things: ['lemons', 'coffee'] }), V('Navy and brass', { sink: true, c: '#2a3a5a', top: '#f2f0ea', things: ['flowers', 'coffee'] }, 9400)] },
  { id: 'counter', cat: 'kitchen', t: 'counter', name: 'A run of counter', price: 4100, w: 2, d: 1, p: { things: ['croissant', 'coffee'] },
    variants: [V('White', { things: ['croissant', 'coffee'] }), V('Sage', { c: '#b8c8a8', things: ['lemons'] }), V('Navy', { c: '#2a3a5a', top: '#f2f0ea', things: ['flowers'] })] },
  { id: 'range', cat: 'kitchen', t: 'stove', name: 'A range cooker', price: 13500, w: 2, d: 1, p: { pot: true },
    variants: [V('Cream', { pot: true }), V('French blue', { c: '#3a5a8a', pot: true }, 38000), V('Racing red', { c: '#a82a2a', pot: true }, 38000)] },
  { id: 'fridge', cat: 'kitchen', t: 'fridge', name: 'A fridge', price: 5200, p: {}, variants: [V('Mint', {}), V('Cream', { c: '#f2ece0' }), V('Cherry', { c: '#d0283f' })] },
  { id: 'pantry', cat: 'kitchen', t: 'shelves', name: 'Pantry shelves', price: 620, p: { goods: 'pantry', tall: true } },
  { id: 'home_bar', cat: 'kitchen', t: 'bar', name: 'A home bar', price: 18000, w: 4, d: 1, p: {} },

  // ---------------- the bath ----------------
  { id: 'tub', cat: 'bath', t: 'tub', name: 'A claw-foot tub', price: 11200, w: 2, d: 1, p: { towel: POWDER },
    variants: [V('White, blue towel', { towel: POWDER }), V('Black outside', { c: '#2a2628', towel: '#f6f2ea' }, 14500), V('Blush outside', { c: '#f2d6dc', towel: '#f6f2ea' })] },
  { id: 'basin', cat: 'bath', t: 'basin', name: 'A basin', price: 1900 },
  { id: 'toilet', cat: 'bath', t: 'toilet', name: 'A toilet', price: 1300 },
  { id: 'towel', cat: 'bath', t: 'towel', name: 'A towel rail', price: 170, p: {}, variants: [V('White', {}), V('Blue', { c: POWDER }), V('Pink', { c: BLUSH })] },
  { id: 'linens', cat: 'bath', t: 'shelves', name: 'Linen shelves', price: 520, p: { goods: 'linens' } },
];

export default {
  sellBack: .5, // what a piece fetches when you sell it, of what it cost
  categories: [
    { id: 'seating', name: 'Seating' }, { id: 'beds', name: 'Beds' }, { id: 'tables', name: 'Tables' }, { id: 'storage', name: 'Storage' },
    { id: 'lamps', name: 'Lamps' }, { id: 'art', name: 'Art' }, { id: 'rugs', name: 'Rugs' }, { id: 'plants', name: 'Plants' },
    { id: 'decor', name: 'Decor' }, { id: 'kitchen', name: 'Kitchen' }, { id: 'bath', name: 'Bath' },
  ],
  items,
  // what the pieces a home came with are worth (by kind; [price, footprint in tiles] grows with size for long things)
  prices: {
    sofa: [9400, 4], armchair: 2600, chaise: 6800, chair: 680, stool: 390, bench: 1900, pew: 2400, booth: 3000, hammock: 1400, bed_bench: 1700,
    bed: 6500, cot: 400, nightstand: 980, vanity: 4400, mirror_stand: 1600, dress_form: 520, closet: 5600, rail: 680, garment_bag: 380,
    dining_table: [11800, 8], table: 760, coffee_table: [2900, 3], desk: 3800, side_table: 520, console: [2700, 3], telephone: 280,
    bookshelf: [3200, 2], trophy_shelf: 1400, dresser: 3400, shelves: 640, trunk: 1600, boxes: 260, coat_stand: 460, umbrella_stand: 380, beach_basket: 190, safe: 2400,
    floor_lamp: 820, chandelier: 24000, pendant: 1700, ceiling_fan: 1200, studio_light: 900,
    sculpture: 9800, easel: 420, leaning_art: 4000, rug: [2900, 12],
    plant: 280, flower_buckets: 240, piano: 120000, fireplace: 32000, record_player: 2600, jukebox: 16000, bar_cart: 1900, champagne_bucket: 700,
    radio: 380, surfboard: 1500, guitar: 1300, suitcase: 900, shopping_bags: 300, clutter: 0, clothes_pile: 0, secret: 0, barre: 900, dj_booth: 9000, tripod: 600, popcorn: 1200, pastry_case: 4000,
    counter: [4100, 2], stove: 13500, fridge: 5200, bar: [18000, 4], tub: 11200, basin: 1900, toilet: 1300, towel: 170, backdrop: 600,
    // things on the wall
    craft_bench: 900, herb_pot: 30, lantern: 60, log_basket: 120, driftwood_stool: 120, clay_pot: 50, reed_basket: 40, candle_set: 25, seaglass_mobile: 70, // NATURE
    painting: 6800, portrait: 14500, mirror: 2200, shelf: 340, sconce: 480, polaroids: 40, records_wall: 600, sketches: 200, poems: 0, family_tree: 3000, trophies: 400, medals: 200, contact_sheets: 100, moodboard: 300, hat_peg: 120, ghost: 0, icon: 2600, cross: 300, pointe_shoes: 120, neon: 1800, menu: 60, bar_shelf: 2200, stained_glass: 12000,
  },
  // a few pieces are worth far more (or less) than their kind
  tiers: [{ t: 'piano', if: { upright: true }, price: 9800 }, { t: 'bed', if: { frame: 'four_poster' }, price: 18500 }, { t: 'bed', if: { frame: 'iron' }, price: 2800 },
    { t: 'chandelier', if: { sheet: true }, price: 16000 }, { t: 'sculpture', if: { kind: 'bronze' }, price: 28000 }, { t: 'painting', if: { style: 'abstract' }, price: 31000 }, { t: 'painting', if: { style: 'poster' }, price: 240 }],
  // these stand against the far wall (the one you see), never out in the middle of a room
  againstWall: ['bed', 'cot', 'closet', 'bookshelf', 'trophy_shelf', 'fireplace', 'counter', 'stove', 'fridge', 'shelves', 'vanity', 'dresser', 'basin', 'toilet', 'towel', 'barre', 'surfboard', 'leaning_art', 'jukebox', 'bar'],
  // floors: a room's floor, priced per tile laid
  floors: [
    { id: 'oak', name: 'Oak boards', tile: 95 }, { id: 'herringbone', name: 'Herringbone parquet', tile: 160 }, { id: 'pine', name: 'Old pine', tile: 70 }, { id: 'dark_wood', name: 'Dark walnut', tile: 140 },
    { id: 'marble', name: 'Marble', tile: 280 }, { id: 'checker', name: 'Black and white marble', tile: 240 }, { id: 'tile', name: 'White tile', tile: 90 }, { id: 'terracotta', name: 'Terracotta', tile: 85 },
    { id: 'carpet', name: 'Wool carpet', tile: 75 }, { id: 'sisal', name: 'Sisal', tile: 55 }, { id: 'linoleum', name: 'Chequered lino', tile: 30 }, { id: 'concrete', name: 'Polished concrete', tile: 110 },
  ],
  // carpet and marble come in colours (they hold for the whole floor of the house)
  carpets: [['Oatmeal', '#e2cdb0'], ['Blush', '#efe1e3'], ['Powder blue', '#cfdcea'], ['Sage', '#c8d4c0'], ['Ivory', '#f4efe6'], ['Navy', '#3a4a6a'], ['Claret', '#8a3a44']],
  marbles: [['Carrara', null], ['Rosa', '#efd9d2'], ['Verde', '#cfdccf'], ['Nero', '#3a3438']],
  // walls: a paper (or paint) and a colour; the second colour is the pattern's
  papers: [['plain', 'Paint'], ['stripe', 'Stripe'], ['toile', 'Toile'], ['floral', 'Floral'], ['chintz', 'Chintz'], ['grasscloth', 'Grasscloth'], ['shiplap', 'Shiplap'], ['panel', 'Panelling'], ['velvet', 'Velvet'], ['tile', 'Tile'], ['brick', 'Brick'], ['stone', 'Stone'], ['concrete', 'Concrete']],
  paints: [['Chalk', '#efe6d6', '#c8b8a0'], ['Linen white', '#f6f2ea', '#d8cbb4'], ['Sea mist', '#e8eef2', '#c4d6e4'], ['Duck egg', '#dfeae6', '#a8c4bc'], ['Shell pink', '#f7eff0', '#d9a3b0'], ['Butter', '#f4ead0', '#d8c088'],
    ['Sage', '#dfe6d4', '#9ab08a'], ['Hamptons blue', '#c8d8e6', '#6a8aaa'], ['Tea rose', '#ecd4d0', '#b8807a'], ['Stone', '#e4d8c0', '#b0a080'], ['Navy', '#3a4a66', '#c8b078'], ['Racing green', '#3a5446', '#c8b078'], ['Oxblood', '#6a2e30', '#d8b07a']],
  walls: { paint: 1400, paper: 3200 }, // per room
};
