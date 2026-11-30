// The map, Uptown Downtown's way: kinds of place you can show one at a time, the open-air places that get a pin,
// and which kind each place is (by place id for the open air, by building name for the rest; some are several).
export default {
  cats: [['beach', 'Beach & sea'], ['food', 'Food & drink'], ['night', 'Nightlife'], ['shop', 'Shopping'], ['work', 'Work'], ['home', 'Homes'], ['sights', 'Sights & clubs']],
  outdoor: ['beach', 'le_bleu', 'wharf', 'marina', 'dune_club_pool', 'grand_dune_lawn', 'linden_tennis', 'polo_field', 'farm_stand', 'dunes_hollow', 'village_green', 'springs', 'cabin'], // NATURE: the cabin
  of: {
    beach: 'beach', le_bleu: ['beach', 'food', 'night'], wharf: ['sights', 'food'], marina: ['beach', 'sights'], dune_club_pool: 'beach', dunes_hollow: 'beach',
    grand_dune_lawn: 'sights', linden_tennis: 'sights', polo_field: 'sights', farm_stand: ['shop', 'food'], village_green: 'sights', springs: 'sights', cabin: ['sights', 'home'], 'The cabin at Cedar Pond': ['sights', 'home'], /* NATURE */
    'Sag Harbor Pharmacy': ['shop', 'food'], 'Harbor Books & Café Lila': ['shop', 'food'], "Rosa's Flowers": 'shop', 'Maison Blanche': 'shop', 'The Vanderhalte Gallery': ['sights', 'shop'],
    'The Sag Harbor Cinema': 'sights', 'General Store & Calloway Hardware': 'shop', 'Ellery & Pratt, Attorneys · The East End Star': 'work', 'Christ Church': 'sights',
    Saint: 'night', 'The Barn Studio': ['work', 'sights'], 'The Village Theatre': 'sights', "Dot's Diner": ['food', 'night'], "Anton's barn studio": 'work', 'The model house': ['work', 'home'], 'The Linden Hill Club': ['food', 'sights'],
    'The Dune Club': ['food', 'night', 'beach'], "Celeste's atelier": ['work', 'shop'], 'The Sea Breeze Motor Inn': 'home', 'Villa Sole': ['home', 'night'], "Dunns' barn": 'work', "The Dunns' barn": 'work',
  },
  home: 'home', // anything not listed is someone's home
};
