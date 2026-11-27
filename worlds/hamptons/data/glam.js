// GLAM: the dressing room, the vanity, the salon and dressing for where you're going (engine/ui/glam.js reads this as
// world.glam). Everything here is words and choices; the engine draws what it can (render/dress.js, render/restyle.js).
//
// palette      [name, hex] in families: the only colours the dressing room offers (a curated box, not a wheel)
// prints       [id, name]: 'plain' or a print render/dress.js knows (breton, stripe, pinstripe, check, dots, floral)
// pieces       what each part of a look can be, per slot: [id, name, layer bits, sex?] (sex 'f' or 'm' limits it)
// makeup       named looks at the vanity: { id, n, d, mk: { lips, eyes, blush, skin, lid } }; tune: the fine-tuning chips
// salon        Mireille's: place, hours, prices, the stylist, cuts by person ({ castId: [{ id, n, src, length }] }), hair
//              worn up (hairDos), colours, and her words
// occasion     dressing for where you're going: what kinds of place want what, and the words for "change first?"
// (the salon's building, 'Mireille, Coiffure', stands on Front Street in data/map.js, like every other building)
import places from './places.js';
import where from './where.js';
import background from './background.js';

// ---- the salon's place and its stylist (added to the shared lists from here) ----
const SALON = { id: 'salon', name: "Mireille's", building: 'Mireille, Coiffure' };
if (!places.some(p => p.id === 'salon')) places.push({ id: 'salon', name: SALON.name, scene: 'salon', spots: [[2, 3, 'work'], [10, 3, 'stand'], [3, 7, 'sit'], [5, 4, 'stand']], offers: [], open: [9.5, 18.5] });
where.of[SALON.building] = 'shop';
if (!background.some(b => b.id === 'mireille')) background.push({
  id: 'mireille', name: 'Mireille Dufresne', short: 'Mireille', age: 52, role: 'shopkeeper', title: 'the hairdresser from Paris (by way of Montauk)',
  personality: ['artistic', 'gossip', 'kind'], home: { scene: 'salon', bed: 'mireille_bed' },
  look: { sex: 'f', skin: '#f2dcc8', hair: '#2e2226', hairStyle: 'low_bun', eyes: '#5a6a7a', build: 'petite' }, style: 'local', makeup: { lips: 'red', eyes: 'winged', blush: false },
  routine: {
    weekday: [[0, 'salon', 'sleep'], [8, 'salon', 'dress'], [9.5, 'salon', 'work'], [13, 'cafe_lila', 'eat'], [14, 'salon', 'work'], [18.5, 'salon', 'eat'], [20.5, 'wharf', 'stroll'], [22, 'salon', 'sleep']],
    sat: [[0, 'salon', 'sleep'], [7.5, 'salon', 'dress'], [8.5, 'salon', 'work'], [13.5, 'salon', 'work'], [18.5, 'dune_club_bar', 'drink'], [23, 'salon', 'sleep']],
    sun: [[0, 'salon', 'sleep'], [10, 'salon', 'dress'], [11, 'church', 'sit'], [12.5, 'cafe_lila', 'eat'], [14, 'beach', 'lounge'], [18, 'salon', 'eat'], [22.5, 'salon', 'sleep']],
  },
  lines: ["Sit, sit. Tell me what we're doing, and then I'll tell you what we're doing.", "I did hair on the rue Cambon for eleven years. Out here they want it to look like they did nothing. That takes longest.",
    "Everybody tells the hairdresser everything. I tell nobody anything. That's the whole business.", "A good cut grows out like it meant to."],
});

export default {
  palette: [
    ['Whites & creams', [['Ivory', '#fbf6ec'], ['Milk', '#f4efe6'], ['Champagne', '#efe0c4'], ['Sand', '#e2cfae']]],
    ['Blush & rose', [['Ballet', '#f6d8dc'], ['Blush', '#efb8c0'], ['Peony', '#e48aa0'], ['Coral', '#ec8a76']]],
    ['Reds', [['Poppy', '#e04a3a'], ['Cherry', '#c8283a'], ['Claret', '#7e1f30'], ['Raspberry', '#b42a5a']]],
    ['Blues', [['Powder', '#c8dcee'], ['Cornflower', '#6f90cf'], ['Riviera', '#2f8aa8'], ['French navy', '#1f2e52']]],
    ['Greens', [['Mint', '#c8e6d4'], ['Sage', '#a8b898'], ['Emerald', '#1f6a4a'], ['Racing green', '#1f3a2e']]],
    ['Sun', [['Butter', '#f6e3a0'], ['Marigold', '#eeb43c'], ['Apricot', '#f2b48a'], ['Gold', '#d8b04a']]],
    ['Lilacs', [['Lilac', '#d6c4e6'], ['Lavender', '#b49ad0'], ['Plum', '#5a2a4a']]],
    ['Neutrals', [['Camel', '#c49a6a'], ['Tobacco', '#7a5236'], ['Dove', '#c9c4bf'], ['Charcoal', '#3a3638'], ['Black', '#1d1a1c']]],
  ],
  prints: [['plain', 'Plain'], ['breton', 'Breton'], ['stripe', 'Candy stripe'], ['pinstripe', 'Pinstripe'], ['check', 'Gingham'], ['dots', 'Polka dot'], ['floral', 'Liberty floral'], ['ditsy', 'Ditsy flowers'], ['seersucker', 'Seersucker'], ['leopard', 'Leopard'], ['paisley', 'Paisley'], ['madras', 'Madras'], ['tartan', 'Tartan'], ['palm', 'Palms'], ['toile', 'Toile'], ['houndstooth', 'Houndstooth'], ['tweed', 'Tweed']],
  // the parts of a look, slot by slot. [id, name, layer, sex?]
  pieces: {
    dress: [['slip', 'Slip', { cut: 'slip' }, 'f'], ['sundress', 'Sundress', { cut: 'sundress' }, 'f'], ['shift', 'Shift', { cut: 'shift' }, 'f'], ['wrap', 'Wrap', { cut: 'wrap' }, 'f'],
      ['shirtdress', 'Shirtdress', { cut: 'shirtdress' }, 'f'], ['kaftan', 'Kaftan', { cut: 'kaftan' }, 'f'], ['gown', 'Gown', { cut: 'gown', len: 'long' }, 'f'],
      ['halter', 'Halter', { cut: 'halter' }, 'f'], ['strapless', 'Strapless', { cut: 'strapless' }, 'f'], ['bustier', 'Bustier', { cut: 'bustier' }, 'f'], ['corset', 'Corset dress', { cut: 'corset' }, 'f'], ['puff', 'Puff-sleeve', { cut: 'puff' }, 'f'],
      ['tea', 'Tea dress', { cut: 'tea' }, 'f'], ['smock', 'Smock', { cut: 'smock' }, 'f'], ['tiered', 'Tiered maxi', { cut: 'tiered' }, 'f'], ['bias', 'Bias slip with a cowl', { cut: 'bias' }, 'f'],
      ['one_shoulder', 'One-shoulder gown', { cut: 'one_shoulder' }, 'f'], ['column', 'Column gown', { cut: 'column' }, 'f'], ['mermaid', 'Mermaid gown', { cut: 'mermaid' }, 'f'], ['ball', 'Ball gown', { cut: 'ball' }, 'f']],
    texture: [['lace', 'Lace'], ['eyelet', 'Eyelet'], ['embroidery', 'Embroidered'], ['crochet', 'Crochet'], ['linen', 'Linen'], ['sheer', 'Sheer']],
    detail: [['', 'None'], ['ruffle', 'A frill at the hem'], ['bow', 'A bow at the waist'], ['belt', 'A belt'], ['sash', 'A sash'], ['slit', 'A slit']],
    swimcut: [['', 'Classic'], ['highcut', 'High-cut'], ['plunge', 'Plunge'], ['halter', 'Halter'], ['bandeau', 'Bandeau'], ['square', 'Square neck'], ['vintage', 'Fifties'], ['one_shoulder', 'One shoulder']],
    head: [['', 'Nothing'], ['sunhat', 'A wide straw hat'], ['boater', 'A boater'], ['panama', 'A panama'], ['scarf', 'A silk scarf, under the chin', null, 'f'], ['headscarf', 'A headscarf, at the nape', null, 'f'], ['headband', 'An Alice band', null, 'f'], ['beret', 'A beret'], ['cap', 'A cap'], ['visor', 'A visor'], ['bucket', 'A bucket hat'], ['bow', 'A bow', null, 'f'], ['flower_crown', 'Flowers', null, 'f'], ['beanie', 'A beanie']],
    len: [['mini', 'Mini'], ['knee', 'Knee'], ['midi', 'Midi'], ['long', 'To the floor']],
    neckline: [['', 'As cut'], ['v', 'V-neck'], ['scoop', 'Scoop'], ['square', 'Square'], ['sweetheart', 'Sweetheart'], ['halter', 'Halter'], ['bardot', 'Off the shoulder'], ['straps', 'Thin straps'], ['strapless', 'Strapless'], ['boat', 'Boat neck'], ['crew', 'Crew'], ['collar', 'Collar'], ['turtle', 'Polo neck']],
    sleeves: [['', 'As cut'], ['none', 'Sleeveless'], ['puff', 'Puff'], ['short', 'Short'], ['elbow', 'To the elbow'], ['long', 'Long']],
    top: [['tee', 'T-shirt', { type: 'tee' }], ['tank', 'Vest', { type: 'tank', sleeves: 'none', neck: 'scoop' }, 'f'], ['camisole', 'Camisole', { type: 'camisole' }, 'f'], ['blouse', 'Silk blouse', { type: 'blouse', sheen: 1 }, 'f'],
      ['shirt', 'Shirt', { type: 'shirt' }], ['halter', 'Halter top', { type: 'halter' }, 'f'], ['bardot', 'Off-the-shoulder', { type: 'bardot' }, 'f'], ['polo', 'Polo', { type: 'polo' }],
      ['sweater', 'Cashmere sweater', { type: 'sweater' }], ['turtleneck', 'Polo neck', { type: 'turtleneck' }], ['crop', 'Cropped top', { type: 'crop' }, 'f']],
    bottom: [['skirt', 'Skirt', { type: 'skirt', len: 'knee' }, 'f'], ['pleated', 'Pleated skirt', { type: 'skirt', len: 'midi', pleats: true }, 'f'], ['trousers', 'Trousers', { type: 'trousers' }], ['wide', 'Wide-leg trousers', { type: 'wide' }, 'f'],
      ['cigarette', 'Cigarette pants', { type: 'cigarette' }, 'f'], ['jeans', 'Jeans', { type: 'jeans' }], ['chinos', 'Chinos', { type: 'chinos' }, 'm'], ['shorts', 'Shorts', { type: 'shorts' }], ['cutoffs', 'Cut-offs', { type: 'cutoffs' }]],
    swim: [['bikini', 'Bikini', { kind: 'bikini' }, 'f'], ['onepiece', 'Swimsuit', { kind: 'onepiece' }, 'f'], ['trunks', 'Swim shorts', { kind: 'trunks' }, 'm']],
    outer: [['', 'Nothing over it'], ['cardigan', 'Cardigan', { type: 'cardigan' }], ['blazer', 'Blazer', { type: 'blazer' }], ['trench', 'Trench', { type: 'trench' }], ['coat', 'Coat', { type: 'coat' }],
      ['leather_jacket', 'Leather jacket', { type: 'leather_jacket' }], ['denim_jacket', 'Denim jacket', { type: 'denim_jacket' }], ['wrap', 'Silk wrap', { type: 'wrap' }, 'f'], ['fur', 'Fur', { type: 'fur' }, 'f'], ['dinner_jacket', 'Dinner jacket', { type: 'dinner_jacket' }, 'm'],
      ['double_breasted', 'Double-breasted jacket', { type: 'double_breasted' }], ['tuxedo', 'Tuxedo, satin lapels', { type: 'tuxedo' }, 'm'], ['waistcoat', 'Waistcoat', { type: 'waistcoat' }, 'm'], ['kimono', 'Silk kimono', { type: 'kimono' }], ['polo_coat', 'Polo coat', { type: 'polo_coat' }], ['peacoat', 'Peacoat', { type: 'peacoat' }], ['shearling', 'Shearling', { type: 'shearling' }], ['barn_jacket', 'Waxed jacket', { type: 'barn_jacket' }]],
    shoes: [['heels', 'Heels', { type: 'heels' }, 'f'], ['sandals', 'Sandals', { type: 'sandals' }], ['espadrilles', 'Espadrilles', { type: 'espadrilles' }], ['flats', 'Ballet flats', { type: 'flats' }, 'f'],
      ['loafers', 'Loafers', { type: 'loafers' }], ['mules', 'Mules', { type: 'mules' }, 'f'], ['slingbacks', 'Slingbacks', { type: 'slingbacks' }, 'f'], ['oxfords', 'Oxfords', { type: 'oxfords' }, 'm'], ['slippers', 'Velvet slippers', { type: 'slippers' }], ['sneakers', 'Plimsolls', { type: 'sneakers' }], ['boat_shoes', 'Boat shoes', { type: 'boat_shoes' }], ['boots', 'Boots', { type: 'boots' }], ['flipflops', 'Flip-flops', { type: 'flipflops' }], ['barefoot', 'Barefoot', { type: 'barefoot' }]],
    earrings: [['', 'None'], ['pearl', 'Pearl drops', { type: 'pearl' }, 'f'], ['diamond', 'Diamonds', { type: 'diamond' }, 'f'], ['hoops', 'Gold hoops', { type: 'hoops' }, 'f'], ['gold', 'Gold drops', { type: 'gold' }, 'f'], ['drops', 'Long drops', { type: 'drops' }, 'f'], ['statement', 'Statement gold', { type: 'statement' }, 'f'], ['chandelier', 'Chandeliers', { type: 'chandelier' }, 'f'], ['tassel', 'Silk tassels', { type: 'tassel' }, 'f'], ['emerald', 'Emerald drops', { type: 'emerald' }, 'f'], ['silver_stud', 'A silver stud', { type: 'silver_stud' }]],
    neck: [['', 'None'], ['pearls', 'Pearls', { type: 'pearls' }], ['gold_chain', 'A gold chain', { type: 'gold_chain' }], ['locket', 'A locket', { type: 'locket' }, 'f'], ['pendant', 'A diamond pendant', { type: 'pendant' }, 'f'],
      ['diamonds', 'A rivière of diamonds', { type: 'diamonds' }, 'f'], ['choker', 'A velvet choker', { type: 'choker' }, 'f'], ['layered', 'Layered gold', { type: 'layered' }], ['lariat', 'A lariat', { type: 'lariat' }, 'f'], ['emeralds', 'Emeralds', { type: 'emeralds' }, 'f'], ['cravat', 'A cravat', { type: 'cravat' }, 'm'], ['scarf', 'A silk scarf', { type: 'scarf' }], ['tie', 'A tie', { type: 'tie' }, 'm'], ['bow_tie', 'A bow tie', { type: 'bow_tie' }, 'm']],
    wrist: [['', 'None'], ['bracelet', 'A gold bangle', { type: 'bracelet' }], ['tennis_bracelet', 'A tennis bracelet', { type: 'tennis_bracelet' }, 'f'], ['watch', 'A watch', { type: 'watch' }], ['cuffs', 'Cuffs', { type: 'cuffs' }, 'f'], ['bangles', 'Stacked bangles', { type: 'bangles' }, 'f']],
    bag: [['', 'No bag'], ['clutch', 'A clutch', { type: 'clutch' }, 'f'], ['shoulder_bag', 'A shoulder bag', { type: 'shoulder_bag' }, 'f'], ['tote', 'A canvas tote', { type: 'tote' }], ['basket', 'A straw basket', { type: 'basket' }, 'f'], ['straw_tote', 'A straw tote', { type: 'straw_tote' }, 'f'], ['kelly', 'A top-handle bag', { type: 'kelly' }, 'f'], ['minaudiere', 'A jewelled minaudière', { type: 'minaudiere' }, 'f'], ['briefcase', 'A briefcase', { type: 'briefcase' }, 'm']],
  },
  // the vanity's looks: subtle, each a mood more than a mask
  makeup: [
    { id: 'natural', n: 'Natural day', d: 'Mascara, a hint of colour on the cheeks, a nude lip. You, but awake.', mk: { lips: 'nude', eyes: 'mascara', blush: 'soft' } },
    { id: 'bare', n: 'Barefaced', d: 'Nothing at all. Salt water and sleep.', mk: { lips: 'bare', eyes: 'bare', blush: false } },
    { id: 'sunkissed', n: 'Sun-kissed', d: 'Bronzer where the sun would catch you, freckles, a peach lip. A week in Montauk in ten minutes.', mk: { lips: 'peach', eyes: 'mascara', blush: 'peach', skin: 'sunkissed' } },
    { id: 'dewy', n: 'Dewy', d: 'Skin like you just came in from the pool, glossed pink lips, the lightest lash.', mk: { lips: 'pink_gloss', eyes: 'mascara', blush: 'soft', skin: 'dewy' } },
    { id: 'evening', n: 'Evening', d: 'Champagne on the lids, a fine wing, a rose lip. For candlelight and long tables.', mk: { lips: 'rose', eyes: 'winged', blush: 'soft', lid: 'champagne' } },
    { id: 'red', n: 'A red lip', d: 'A clean wing and a true red. Nothing else needed. Nothing else wanted.', mk: { lips: 'red', eyes: 'winged', blush: false } },
    { id: 'smoky', n: 'Smoky', d: 'Smudged bronze and charcoal round the eyes, a nude lip. Saint at two in the morning.', mk: { lips: 'nude', eyes: 'smoky', blush: 'soft', lid: 'bronze' } },
    { id: 'doll', n: 'Sixties doll', d: 'Heavy lashes, rosy cheeks, cherry gloss. Very Edie, very trouble.', mk: { lips: 'cherry', eyes: 'heavy_lash', blush: 'rosy', gloss: true } },
  ],
  tune: {
    lips: [['bare', 'Bare', '#d8a090'], ['nude', 'Nude', '#cc8478'], ['peach', 'Peach', '#e8927a'], ['pink_gloss', 'Pink gloss', '#ea7896'], ['rose', 'Rose', '#c45c6c'], ['coral', 'Coral', '#e8705a'], ['cherry', 'Cherry', '#d0283f'], ['red', 'Red', '#b0172c'], ['berry', 'Berry', '#86223f']],
    eyes: [['bare', 'Bare'], ['mascara', 'Mascara'], ['winged', 'Winged liner'], ['smoky', 'Smoky'], ['heavy_lash', 'Heavy lashes']],
    lid: [['', 'No colour'], ['champagne', 'Champagne'], ['rose', 'Rose'], ['bronze', 'Bronze']],
    blush: [[false, 'None'], ['soft', 'A touch'], ['peach', 'Peach'], ['rosy', 'Rosy']],
    skin: [['', 'As it is'], ['dewy', 'Dewy'], ['sunkissed', 'Sun-kissed']],
  },
  salon: {
    place: 'salon', stylist: 'mireille', open: [9.5, 18.5], closed: ['sun'],
    prices: { cut: 85, colour: 240, set: 60, wash: 45, shave: 30 },
    // cuts: a different painting of the same face (both already baked), chosen per person; `length: null` keeps the
    // walking figure's hair as painted (worn up), 'long' lets it fall
    cuts: {
      alix: [{ id: 'waves', n: 'Long honey waves', src: 'BelGold', length: 'long' }, { id: 'pinned', n: 'Pinned up, golden, a curl loose at each temple', src: 'Bel', length: null }],
      celeste: [{ id: 'curls', n: 'Dark curls, worn down', src: 'WidowDown', length: 'long' }, { id: 'sleek', n: 'The sleek black chignon', src: 'Widow', length: null }],
      coco: [{ id: 'sleek', n: 'Long and glass-sleek', src: 'PhoebeChestnut', length: null }, { id: 'waves', n: 'Loose waves and a velvet clip', src: 'Phoebe', length: null }],
      lola: [{ id: 'waves', n: 'Big soft waves', src: 'LolaLinnet', length: 'long' }, { id: 'pinned', n: 'Pinned back, the ends loose', src: 'Imogen', length: null }],
    },
    // hair worn up, done at the vanity or in the chair: any head whose hair is known (baked, or found: cast.json hairMask)
    hairDos: [['', 'Worn down'], ['up', 'A sleek chignon'], ['bun', 'A ballerina knot'], ['ponytail', 'A ponytail over one shoulder'], ['braid', 'A plait over one shoulder']],
    colours: {
      f: [['Honey', '#d6b075'], ['Champagne blonde', '#e6d2a4'], ['Platinum', '#efe6d2'], ['Strawberry', '#d4956a'], ['Copper', '#b8582e'], ['Auburn', '#7a3220'], ['Chestnut', '#6e4430'], ['Chocolate', '#4a3024'], ['Espresso', '#2a1c18'], ['Raven', '#16131a']],
      m: [['Sandy', '#c9a266'], ['Ash brown', '#7a6450'], ['Chestnut', '#6e4430'], ['Dark', '#2e221c'], ['Black', '#16131a']],
    },
    words: {
      hello: ["Sit, chérie. Let me look at you.", "Ah. I know exactly what we're doing. Do you?", "You came at the right hour. After four everybody wants a blow-dry for the Dune Club."],
      closed: "Mireille's is closed. A card in the door: back at half past nine, and not a minute before.",
      away: "The chairs are empty. Mireille is out; her scissors are laid out on a towel, waiting.",
      done: ["Voilà. Don't touch it for an hour. Don't touch it at all, if you can.", "There. Now it looks like you woke up like that, which took forty minutes.", "Go. Be looked at."],
      colourDone: ["Turn your head. Again. Bon. That's the colour you were born to, only nobody told you.", "It's lighter in the sun. Wait till you see it at six o'clock."],
      noDye: "Mireille lifts a strand and lets it fall. \"This colour? I wouldn't touch it. Nobody could do it better than whoever did it first.\"",
      man: ["A trim and a hot towel, monsieur. Sit back.", "Short at the back, a little longer on top. You'll thank me at the party."],
      broke: "You count what's in your purse. Not today.",
      wash: ["The water is warm, her hands know exactly where the ache is, and for ten minutes nothing is your problem."],
    },
  },
  // dressing for where you're going
  occasion: {
    // what a kind of place wants, by the hour: beach places want beach or swim things by day; venues by name below
    beachPlaces: ['beach', 'beach_swim', 'le_bleu', 'dune_club_pool', 'grand_dune_pool', 'glass_house_pool', 'marina', 'dunes_hollow'],
    formalScenes: ['grand_dune', 'linden_club', 'dune_club', 'villa_sole', 'church'],
    words: {
      title: 'Change first?',
      swimToTown: 'You\'re in your swimming things, and {place} is not the beach.',
      gownToBeach: 'An evening dress, on the sand at {hour}? The salt will ruin it, and everyone will look.',
      sleepOut: 'You\'re still in your night things.',
      code: '{place} tonight is {want}. You\'re not.',
      wantWords: { night: 'dressed for the evening', formal: 'black tie', white: 'all in white', day: 'day clothes', work: 'dressed for work', beach: 'the beach' },
      changeHome: 'Change at home first ({mins} min)',
      quick: 'Slip on {outfit} ({mins} min)',
      closet: 'Open the closet first',
      asIs: 'Go as I am',
      changed: ['Better.', 'There. Now let them look.', 'A quick change and a look in the mirror.'],
      auto: 'Changed into {outfit} for {place}',
    },
  },
  // the dressing room's words
  studio: {
    title: 'The dressing room', sub: 'Choose what to wear. Or make something new of what you have.',
    saved: 'Saved to your closet: {name}', wear: 'Wear this', save: 'Save as a look', nameIt: 'Call it',
    names: ['{c} {p}', 'The {c} {p}', '{p} in {c}', 'A {c} {p} for {when}'],
    whens: { day: 'the afternoon', night: 'tonight', beach: 'the beach', swim: 'a swim', formal: 'a dance', work: 'work', sport: 'the court', sleep: 'bed' },
  },
};
