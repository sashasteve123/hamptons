// Named places people go. A spot is a furniture id in that scene (sit on it, lie on it, use it)
// or a tile [x, y, pose]. Poses: stand, sit, lie, swim, dance, work, play.
// `open` is when the place takes visitors (hours); `offers` are what you can buy or do there.
import beach from './beach.js';
const R = (x, y, w, h, pose = 'stand', n = 8) => Array.from({ length: n }, (_, i) => [x + (i * 7) % w, y + Math.floor(i * 7 / w) % h, pose]);
export default [
  // the beach and the sea
  { id: 'beach', name: 'Main Beach', scene: 'east_end', spots: [...beach.flatMap(b => b.two ? [[b.x, b.y, 'lie'], [b.x + 1, b.y, 'lie']] : [[b.x, b.y, 'lie']]), ...beach.filter(b => b.lounger).map(b => [b.x + 3, b.y - 1, 'lie']), ...R(62, 103, 90, 2, 'stand', 10)] },
  { id: 'beach_swim', name: 'The ocean', scene: 'east_end', spots: [[16, 107, 'swim'], [28, 107, 'swim'], [40, 106, 'swim'], [52, 106, 'swim'], [64, 106, 'swim'], [76, 107, 'swim'], [86, 108, 'swim'], [98, 108, 'swim'], [110, 107, 'swim'], [122, 107, 'swim'], [132, 106, 'swim'], [142, 106, 'swim'], [150, 106, 'swim']], swim: true },
  { id: 'le_bleu', name: 'Le Bleu', scene: 'east_end', spots: [[57, 96, 'work', 'down'], 'lebleu_bed_1', 'lebleu_bed_2', 'lebleu_bed_3', [44, 102, 'lie'], [52, 102, 'lie'], [58, 102, 'lie'], ...R(43, 99, 15, 1, 'dance', 8)], offers: ['rosé', 'champagne', 'lobster roll'], open: [10, 24] },
  { id: 'lifeguard_stand', name: 'The lifeguard stand', scene: 'east_end', spots: [[88, 102, 'work'], [136, 102, 'work'], [22, 102, 'work']] },
  // DUTIES: the chair on Main Beach, up in it (the lifeguard prop's perch); and the bar at Le Bleu, behind the counter
  { id: 'lifeguard_chair', name: 'The lifeguard chair on Main Beach', scene: 'east_end', spots: [[88, 102, 'sit', 'down']] },
  { id: 'le_bleu_bar', name: 'The bar at Le Bleu', scene: 'east_end', spots: [[56, 96, 'work', 'down']] }, // STAFF: behind the stand beside Le Bleu's own (57, 96), under the awning; not the back corner in the dunes
  { id: 'dunes_hollow', name: 'A hollow in the dunes', scene: 'east_end', beach: true, spots: [[125, 92, 'sit'], [127, 92, 'sit'], [126, 93, 'lie']] },
  { id: 'sloane_spot', name: 'A place on the beach', scene: 'east_end', spots: [[128, 102, 'stand'], [127, 103, 'sit']] },
  // the Dune Club
  { id: 'dune_club_lobby', name: 'The Dune Club lobby', scene: 'dune_club', spots: [[15, 16, 'work'], [17, 16, 'work'], [18, 24, 'work'], [21, 24, 'work'], [18, 19, 'stand'], [22, 20, 'stand'], [16, 23, 'sit'], [23, 23, 'sit'], [20, 21, 'stand']] },
  { id: 'dune_club_pool', name: 'The Dune Club pool', scene: 'east_end', spots: [[54, 85, 'lie'], [56, 85, 'lie'], [58, 85, 'lie'], [60, 85, 'lie'], [62, 85, 'lie'], [55, 84, 'swim'], [60, 84, 'swim'], [52, 85, 'stand']], open: [8, 21] },
  { id: 'swim_lessons', name: 'The children\'s swim lessons at the club pool', scene: 'east_end', spots: [[57, 84, 'swim'], [59, 84, 'swim']] }, // DUTIES: Remy in the shallow end at four
  { id: 'dune_spa', name: 'The Dune Club spa', scene: 'dune_spa', spots: ['spa_barre', [2, 5, 'stand', 'down'], [6, 5, 'stand', 'down'], 'spa_bench', 'spa_bench_2', [4, 3, 'stand', 'up']] }, // DUTIES: the gym and the treatment room, through their own door
  { id: 'dune_club_bar', name: 'The library bar', scene: 'dune_club', spots: [[8, 16, 'work'], 'bar_chair_1', 'bar_chair_2', 'bar_chair_3', 'bar_chair_4', 'bar_stool_1', 'bar_stool_2', [9, 20, 'stand']], offers: ['martini', 'champagne'], open: [12, 26] },
  { id: 'ondine', name: 'Ondine', scene: 'dune_club', spots: ['ondine_window', 'ondine_t2', 'ondine_t3', 'ondine_t4', 'ondine_booth_1', 'ondine_booth_2b', [36, 22, 'work'], [36, 18, 'work'], [32, 22, 'work']], offers: ['dinner', 'champagne', 'oysters'], open: [12, 24] },
  { id: 'dune_kitchen', name: 'The Dune Club kitchen', scene: 'dune_club', spots: [[40, 22, 'work'], [42, 23, 'work']] },
  { id: 'suite_4b', name: 'Suite 4B', scene: 'dune_club', spots: ['suite4b_sofa', [3, 6, 'dance'], [6, 7, 'dance'], [8, 6, 'dance'], [2, 7, 'dance'], [9, 4, 'stand'], 'suite4b_bed'], party: true },
  { id: 'jewellers', name: 'Hadid-Laurent, jewellers', scene: 'dune_club', spots: [[23, 16, 'work'], [24, 17, 'stand']], offers: ['jewellery'], open: [10, 18] },
  // Sag Harbor
  { id: 'cafe_lila', name: 'Café Lila', scene: 'bookshop', spots: ['lila_corner_seat', 'lila_table_1', 'lila_table_2', [15, 2, 'work', 'down'], [17, 2, 'work', 'down']], offers: ['coffee', 'croissant', 'pastry'], open: [7, 18] },
  { id: 'bookshop', name: 'Harbor Books', scene: 'bookshop', spots: ['bookshop_counter', 'bookshop_chair', [5, 7, 'stand'], [9, 7, 'stand']], offers: ['book'], open: [9, 19] },
  { id: 'village_green', name: 'The village green', scene: 'east_end', spots: [[38, 53, 'stand'], [44, 55, 'stand'], [50, 53, 'stand'], [30, 54, 'stand'], [56, 55, 'stand'], [42, 50, 'stand'], 'green_bench_1', 'green_bench_2', 'green_bench_3'] },
  { id: 'main_street', name: 'Main Street', scene: 'east_end', spots: [[24, 35, 'stand'], [31, 35, 'stand'], [42, 35, 'stand'], [53, 35, 'stand'], [60, 35, 'stand'], [28, 17, 'stand'], [42, 17, 'stand'], [50, 17, 'stand'], [62, 17, 'stand'], [73, 30, 'stand'], [80, 21, 'stand'], [86, 25, 'stand'], 'square_bench_1', 'square_bench_2', 'square_bench_3', 'green_bench_1', 'green_bench_2', 'front_bench'] },
  { id: 'boutique', name: 'Maison Blanche', scene: 'boutique', spots: [[4, 4, 'stand'], [8, 4, 'stand'], [10, 6, 'work']], offers: ['dress', 'perfume'], open: [10, 19] },
  { id: 'gallery', name: 'The Vanderhalte Gallery', scene: 'gallery', spots: [[4, 4, 'stand'], [8, 4, 'stand'], [10, 4, 'work', 'down']], open: [10, 19] }, // STAFF: behind the desk, facing the room
  { id: 'ice_cream', name: 'The ice cream stand', scene: 'east_end', spots: [[51, 2, 'work'], [53, 2, 'stand'], [57, 3, 'sit'], [52, 3, 'stand'], [55, 3, 'stand'], 'wharf_bench'], offers: ['ice_cream'], open: [11, 23] },
  { id: 'wharf', name: 'The end of the wharf', scene: 'east_end', spots: [[57, 3, 'sit'], [54, 2, 'sit'], [56, 8, 'sit'], 'wharf_bench', [55, 6, 'stand']] },
  { id: 'marina', name: 'The marina', scene: 'east_end', spots: [[58, 3, 'stand'], [62, 3, 'stand'], [60, 6, 'work'], [63, 6, 'stand'], [36, 21, 'stand'], [45, 21, 'stand']] }, // SENSE: out on the finger docks, not in the water beside them
  { id: 'dots_diner', name: "Dot's Diner", scene: 'dots_diner', spots: ['dots_booth_1', 'dots_booth_2', 'dots_booth_3', 'dots_stool_1', 'dots_stool_2', 'dots_stool_3', [4, 3, 'work', 'down'], [2, 3, 'work', 'down'], [6, 3, 'work', 'down']], offers: ['pie', 'coffee', 'beer'], open: [0, 24] },
  { id: 'saint', name: 'Saint', scene: 'saint', spots: [...R(7, 6, 8, 3, 'dance', 12), 'saint_pew_1', 'saint_pew_2', 'saint_sofa', 'saint_vip', [4, 8, 'work', 'down']], offers: ['cocktail', 'champagne'], open: [21, 28], party: true },
  { id: 'saint_booth', name: 'The DJ booth at Saint', scene: 'saint', spots: [[11, 2, 'work', 'down'], [9, 2, 'work', 'down']] }, // two behind the decks (between the booth and the wall): Dex warms up, Max takes over
  { id: 'church', name: 'Christ Church', scene: 'church', spots: ['church_pew_1', 'church_pew_2', 'church_pew_3', 'church_pew_4'] },
  { id: 'cinema', name: 'The Sag Harbor Cinema', scene: 'cinema', spots: [[10, 8, 'work', 'down'], 'cinema_row_1', 'cinema_row_2', 'cinema_row_3', 'cinema_row_4', 'cinema_row_5'], offers: ['movie'], open: [14, 24] },
  { id: 'pharmacy', name: 'The soda fountain', scene: 'pharmacy', spots: ['soda_stool_1', 'soda_stool_2', 'soda_stool_3', [10, 6, 'work']], offers: ['ice_cream', 'coffee'], open: [8, 20] },
  { id: 'florist', name: "Rosa's Flowers", scene: 'florist', spots: [[5, 3, 'work'], [3, 6, 'stand'], [9, 6, 'stand']], offers: ['flowers', 'peonies', 'rose'], open: [8, 18] },
  { id: 'law_office', name: 'Ellery & Pratt', scene: 'law_office', spots: [[9, 7, 'sit', 'up']], open: [9, 18] }, // DUTIES: on the clerk's desk chair (the desk draws it, oxblood like the partner's), facing the desk, not on the floor in front of it (Mr Ellery's is his)
  { id: 'star_office', name: 'The East End Star', scene: 'star_office', spots: ['star_desk_3', 'star_desk_1', 'star_desk_2'], open: [8, 19] }, // DUTIES: Luke files the column at the columnist's desk
  { id: 'post_office', name: 'The post office window', scene: 'general_store', spots: [[5, 3, 'stand', 'up'], [6, 3, 'stand', 'up']], open: [8, 17] }, // DUTIES: at the back of the General Store
  { id: 'general_store', name: 'The General Store', scene: 'general_store', spots: [[10, 6, 'work', 'down'], [7, 3, 'work', 'down'], [4, 5, 'stand'], [7, 5, 'stand']], open: [7, 20] }, // DUTIES: behind the register and by the post window (Gus in the mornings, Hector in the afternoons)
  { id: 'garage_studio', name: 'The garage studio', scene: 'garage_studio', spots: [[6, 3, 'stand', 'up'], [5, 3, 'stand', 'up'], 'garage_sofa'] }, // DUTIES: Max's father's garage, behind the Dune Club
  { id: 'hardware_store', name: 'Calloway Hardware', scene: 'hardware', spots: [[2, 3, 'work'], [7, 6, 'stand']], open: [8, 18] },
  { id: 'barn_studio', name: 'The Barn Studio', scene: 'barn_studio', spots: [[2, 3, 'stand', 'up', ['train']], [4, 3, 'stand', 'up', ['train']], [6, 3, 'stand', 'up', ['train']], [10, 3, 'stand', 'up', ['train']], [12, 3, 'stand', 'up', ['train']], [4, 5, 'dance'], [7, 5, 'dance'], [10, 5, 'dance'], [12, 6, 'sit'], [8, 5, 'work']] },
  { id: 'village_theatre', name: 'The Village Theatre', scene: 'village_theatre', spots: [[5, 3, 'dance'], [9, 3, 'dance'], [13, 3, 'dance'], 'theatre_row_1', 'theatre_row_2'] },
  { id: 'atelier', name: "Celeste's atelier", scene: 'atelier', spots: [[4, 3, 'stand', 'up'], [3, 6, 'stand', 'up'], [7, 4, 'stand']] }, // the cutting table, the easel, the mirror (DUTIES: working spots; the chaise is for clients)
  { id: 'atelier_fittings', name: 'A fitting at the atelier', scene: 'atelier', spots: [[5, 5, 'stand', 'up'], [9, 5, 'stand', 'up']] }, // DUTIES: at the dress forms, pins in her mouth
  { id: 'model_studio', name: 'The living-room studio', scene: 'model_house', spots: [[16, 12, 'stand'], [17, 12, 'stand'], [13, 13, 'stand'], [20, 12, 'work'], 'model_sofa'] },
  { id: 'linden_club', name: 'The Linden Hill Club', scene: 'linden_club', spots: ['linden_table_1', 'linden_table_2', 'linden_table_3', 'linden_table_4', 'linden_chair_1', 'linden_chair_2', [19, 9, 'work'], [19, 8, 'work']], offers: ['lunch', 'gin and tonic'], open: [9, 23] },
  { id: 'linden_tennis', name: 'The grass courts', scene: 'east_end', spots: [[4, 50, 'play'], [7, 52, 'play'], [10, 51, 'stand']] },
  { id: 'linden_croquet', name: 'The croquet lawn', scene: 'east_end', spots: [[5, 55, 'play'], [11, 55, 'play'], [13, 53, 'stand']] },
  { id: 'polo_field', name: 'The polo field', scene: 'east_end', spots: [[52, 62, 'play'], [58, 64, 'play'], [60, 60, 'stand']] },
  // the great houses
  { id: 'grand_dune_lawn', name: 'The lawn at Grand Dune', scene: 'east_end', spots: [...R(111, 73, 4, 5, 'stand', 6), ...R(117, 85, 14, 1, 'stand', 4), [112, 78, 'dance'], [114, 77, 'dance'], [113, 79, 'dance']], party: true },
  { id: 'grand_dune_pool', name: 'The Grand Dune pool', scene: 'east_end', spots: [[135, 74, 'lie'], [135, 76, 'lie'], [135, 78, 'lie'], [137, 75, 'swim'], [138, 78, 'swim']] },
  { id: 'grand_dune_hall', name: 'The great hall at Grand Dune', scene: 'grand_dune', spots: [[24, 16, 'stand'], [31, 16, 'stand'], 'gd_hall_settee', 'gd_sofa', 'gd_dining'] },
  { id: 'family_office', name: 'The family office at Grand Dune', scene: 'grand_dune', spots: ['gd_reading_table'] }, // DUTIES: the trust's ledgers on the library's reading table
  { id: 'gd_dining_room', name: 'The dining room at Grand Dune', scene: 'grand_dune', spots: ['gd_dining'] }, // DUTIES: Margaret's Benefit committee sits here on Thursdays (kin.js)
  { id: 'villa_sole_party', name: 'The party at Villa Sole', scene: 'villa_sole', spots: ['villa_sofa', ...R(3, 13, 19, 3, 'dance', 16), [26, 11, 'sit', 'up'], [28, 11, 'sit', 'up']], party: true },
  { id: 'glass_house_pool', name: "Dev's pool", scene: 'east_end', spots: [[144, 86, 'lie'], [146, 86, 'lie'], [148, 86, 'lie'], [146, 87, 'swim']] },
  { id: 'seawatch', name: 'Seawatch', scene: 'seawatch', spots: [[5, 14, 'sit'], [15, 15, 'stand']] },
  // the rest of the East End
  { id: 'dunn_farm', name: 'The Dunn farm', scene: 'east_end', spots: [[72, 56, 'work'], [78, 58, 'work'], [82, 54, 'work']] },
  { id: 'farm_stand', name: 'The farm stand', scene: 'east_end', spots: [[63, 49, 'work', 'down'], [64, 52, 'stand']] /* STAFF: a step behind the stand, under its awning */, offers: ['tomatoes', 'cherries', 'flowers'], open: [8, 19] },
  { id: 'motel', name: 'The Sea Breeze Motor Inn', scene: 'east_end', spots: [[161, 12, 'stand'], [171, 11, 'sit'], [173, 9, 'swim']] },
  // NATURE: the cabin at Cedar Pond (nobody's; anyone may stay): outside by the pond, and in by the fire
  { id: 'cabin', name: 'The cabin at Cedar Pond', scene: 'east_end', spots: [[184, 25, 'stand'], [182, 27.6, 'stand'], [190.6, 28.6, 'sit'], [197, 24.5, 'stand'], [186, 30, 'stand'], [200.8, 32.2, 'sit']] },
  { id: 'cabin_in', name: 'The cabin', scene: 'cabin', spots: ['cabin_hearth_chair', 'cabin_window_seat', 'cabin_sofa', 'cabin_table_head', 'cabin_bench_1', [16, 8, 'stand'], [26, 4, 'stand']] },
  { id: 'springs', name: 'The Springs', scene: 'east_end', spots: [[134, 38, 'stand'], [150, 39, 'stand'], [140, 17, 'stand'], [125, 30, 'stand']] },
];
