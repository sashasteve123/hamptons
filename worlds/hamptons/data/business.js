// Places you can buy and run (engine/sim/business.js). Each comes with what it sells (`lines`: pick the ones you'll
// carry; each has a cost to you, a price and how much people want it), how busy it is at fair prices and full hours
// (`footfall` a day), what a day's running costs (`upkeep`: rent, light, linen, the ice), how many people it needs
// (`slots`) and who it suits (`roles`, for hiring). `seller` is who's letting it go, and why.
// Prices are a whole house style: bargain, fair, dear, outrageous. Hours are presets. Reputation grows with good staff,
// a good list, fair prices and you being there; it falls with empty shifts and bad value.
export default {
  prices: [['bargain', 'A bargain', .8], ['fair', 'Fair', 1], ['dear', 'Dear', 1.3], ['outrageous', 'Outrageous', 1.7]],
  hours: [['morning', 'Mornings', [7, 13]], ['day', 'All day', [8, 18]], ['evening', 'Evenings', [17, 24]], ['late', 'Late nights', [21, 28]], ['long', 'Dawn to midnight', [7, 24]]],
  words: { day: 'A day at {name}', regular: ['{who} is becoming a regular.', '{who} came in again today.'], busy: 'Busy all day.', quiet: 'A quiet day. The bell over the door rang twice.',
    rep: ['Nobody has heard of it', 'A few people know it', 'Talked about', 'The place to be', 'Legendary'] },
  forSale: {
    cafe_lila: { name: 'Café Lila', venue: 'cafe_lila', price: 140000, upkeep: 260, footfall: 140, slots: 2, roles: ['waitress', 'shopkeeper', 'chef'], hours: 'day',
      seller: 'Lila is retiring to Lisbon. She wants someone who will keep the blue cups.',
      lines: [['coffee', 'Coffee and espresso', 1.2, 5, 1], ['pastry', 'Croissants and pastries', 1.8, 6, 1], ['toast', 'Avocado toast', 5, 16, .8], ['cake', 'Cakes, baked here', 2.5, 7, .9], ['lemonade', 'Fresh lemonade', 1, 5, .6], ['brunch', 'A weekend brunch', 9, 28, 1.1]] },
    ice_cream: { name: 'The ice cream stand', venue: 'ice_cream', price: 28000, upkeep: 60, footfall: 170, slots: 1, roles: ['shopkeeper', 'waitress'], hours: 'day',
      seller: 'Bonnie wants to go to college. She says she\'ll stay on if you want her.', keep: ['bonnie'],
      lines: [['cones', 'Cones, three flavours', 1, 5, 1], ['sundaes', 'Hot fudge sundaes', 2.2, 8, .9], ['floats', 'Root beer floats', 1.4, 6, .6], ['sorbet', 'Rosé sorbet', 2, 9, .7]] },
    boutique: { name: 'Maison Blanche', venue: 'boutique', store: true, price: 380000, upkeep: 900, footfall: 16, slots: 2, roles: ['shopkeeper', 'model', 'socialite'], hours: 'day',
      seller: 'The Parisian who owns it is tired of the East End, or the East End is tired of her.',
      lines: [['day', 'Day dresses', 240, 640, 1], ['evening', 'Evening gowns', 1400, 3600, .8], ['swim', 'Swim from Paris', 180, 480, .9], ['scent', 'Perfume and scarves', 60, 220, 1], ['knits', 'Cashmere', 300, 900, .7]] },
    saint: { name: 'Saint', venue: 'saint', price: 650000, upkeep: 1800, footfall: 260, slots: 3, roles: ['bartender', 'dj', 'waitress'], hours: 'late',
      seller: 'The owners are "restructuring". Everyone knows what that means.', keep: ['dex'],
      lines: [['cocktails', 'Pink things in coupes', 3, 20, 1], ['vodka', 'Vodka sodas', 2, 16, 1], ['bottles', 'Bottle service with sparklers', 120, 420, .5], ['shots', 'Tequila shots', 1.5, 12, .8], ['water', 'Water, at a price', .5, 8, .4]] },
    general_store: { name: 'The General Store', venue: 'general_store', store: true, price: 95000, upkeep: 220, footfall: 120, slots: 2, roles: ['shopkeeper', 'local', 'farmer'], hours: 'long',
      seller: 'The family who kept it for sixty years have no one left who wants it.',
      lines: [['papers', 'Papers and magazines', 1, 2, 1], ['bakery', 'The bakery table', 1.5, 4, 1], ['candy', 'Penny candy', .5, 3, .8], ['groceries', 'Groceries', 4, 9, 1], ['picnic', 'Picnic things', 30, 85, .5], ['farm', 'Dunn farm produce', 3, 8, .9]] },
  },
};
