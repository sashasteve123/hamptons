// The places that feed you: who greets you, where you sit, what's on the card and what it costs, and what's said.
// Each key is a place id (places.js). The engine (engine/sim/venues.js) seats you, brings the waiter, puts the plates
// on the table in front of you and brings the bill; the same goes for anyone else who sits down to eat.
//   kind: 'restaurant' (a host seats you, a waiter comes) | 'diner' (sit anywhere, the waitress comes) | 'bar' (the
//         bartender serves the bar and the tables; drinks go into how drunk you are) | 'counter' (order at the counter,
//         carry it to a table, or eat it standing).
//   room: the room of the scene it fills (or `near: [x, y, r]` for a place in the open air).
//   staff: place ids whose staff serve here; roles: which background roles wait and pour.
//   seatAll: a dining room: everyone who isn't staff sits at a table (or, if it's full or closed, leaves).
//   pass: the tile where the waiter collects the plates (the kitchen pass, the bar, the counter).
//   menu: sections of items. An item: n (name), d (a line about it), p (price), food, mood, and how it looks:
//         plate (engine/ui/plating.js styles) for a dish, or glass ('coupe', 'flute', 'martini', 'wine', 'tumbler',
//         'beer', 'mug', 'soda', 'cone', 'highball') for a drink; drink: how strong.
//   words: what's said. {name} is you, {who} the one you're with, {n} how many, {place} the place.
// Plate styles that come in their own bowl or glass don't get a plate under them.
const W = (n, d, p, glass, drink, o = {}) => ({ n, d, p, glass, drink, ...o });
const D = (n, d, p, food, plate, o = {}) => ({ n, d, p, food, plate, ...o });

export default {
  ondine: {
    uniform: { f: ['hs_f_uniform', 'hs_f_winter'], m: ['hs_m_uniform', 'hs_m_winter'] }, // UNIFORM: the club's navy, for anyone on shift with nothing of their own for work
    kind: 'restaurant', seatAll: true, tier: 3, room: 'Ondine', staff: ['ondine'], kitchen: ['dune_kitchen'], roles: ['waitress', 'staff_hotel'], pass: [38, 23],
    host: "the maître d'", best: 'ondine_window',
    menu: [
      { s: 'To begin', items: [
        D('A dozen Montauk oysters', 'On crushed ice, mignonette, lemon.', 54, 14, { style: 'ice' }, { mood: 6 }),
        D('Tuna tartare', 'Avocado, lime, a thread of green oil.', 36, 18, { style: 'tartare', c: '#c84a4a', top: '#a8c860' }),
        D('Chilled pea soup', 'Mint, crème fraîche, the first peas of the season.', 28, 16, { style: 'soup', c: '#a8cc78', bits: ['#c8e0a0', '#f6f0e0'] }),
      ] },
      { s: 'From the sea and the farms', items: [
        D('Dover sole meunière', 'Brown butter, capers, filleted at the table.', 96, 48, { style: 'fillet', c: '#efe0c4', skin: '#c8b08a', butter: true, herb: '#4a8a3a' }, { mood: 8 }),
        D('Lobster, butter-poached', 'A whole one, out of its shell, with sweet corn.', 118, 50, { style: 'trio', c: '#f08a6a' }, { mood: 9 }),
        D('Côte de boeuf for two', 'Béarnaise, pommes frites, carved by Gabriel.', 168, 60, { style: 'steak' }, { mood: 8, two: true }),
        D('Risotto of chanterelles', 'Parmesan, a great deal of butter, patience.', 64, 46, { style: 'mound', c: '#f2e6c8', mush: true }),
      ] },
      { s: 'Something sweet', items: [
        D('Pavlova', 'Meringue, cream, raspberries, very pale pink.', 24, 16, { style: 'pavlova', berries: '#c83a5a' }, { mood: 6 }),
        D('Peach tarte fine', 'Peaches from the Dunns, vanilla ice cream.', 22, 16, { style: 'pie', fill: '#f0a060' }, { mood: 5 }),
      ] },
      { s: 'To drink', drinks: true, items: [
        W('A glass of Krug', 'The trolley is never far.', 48, 'flute', 14, { mood: 6 }),
        W('Sancerre', 'Cold, flinty, by the glass.', 26, 'wine', 12),
        W('A martini, very dry', 'From the library bar, sent through.', 26, 'martini', 20),
        W('Still water', 'In a carafe, with lemon.', 0, 'tumbler', 0),
      ] },
    ],
    words: {
      greet: ['Good evening. A table for {n}?', 'Welcome back to Ondine. This way, if you please.', { t: 'Ah. We were hoping you would come in tonight.', h: 'evening' }, { t: 'Ah. Just in time for lunch. This way.', h: 'noon' }] /* LINES: tagged by the hour (core/util.js hourOk) */,
      best: ['The best table. Of course.', 'Your table is ready. The one under the chandelier, naturally.'],
      seat: ['Your table. The menu is coming.', 'Here we are. May I bring you something to begin?'],
      order: ['An excellent choice.', 'Very good. Gabriel will be pleased.', 'Of course. Right away.'],
      serve: ['Bon appétit.', 'From Gabriel. Bon appétit.', 'Enjoy it. Slowly, if you can.'],
      bill: ['Whenever you are ready.', 'No hurry at all.'],
      closed: 'Ondine is dark. The chairs are up on the tables and the candles are out.',
      tipYes: 'A little bow, deeper than the one before.', tipNo: 'The smile stays exactly where it was. The maître d\' will remember.',
      inner: ['The best table means something here. Everyone looks to see who gets it.', 'Candles, white linen, and a room listening to itself.'],
    },
  },
  dune_club_bar: {
    uniform: { f: ['hs_f_uniform', 'hs_f_winter'], m: ['hs_m_uniform', 'hs_m_winter'] }, // UNIFORM: the club's navy, for anyone on shift with nothing of their own for work
    kind: 'bar', tier: 3, room: 'The library bar', staff: ['dune_club_bar'], roles: ['bartender', 'staff_hotel'], pass: [5, 16],
    menu: [
      { s: 'The bar', drinks: true, items: [
        W('A martini, very dry', 'The best on the East End. Stirred exactly fifty times.', 24, 'martini', 20, { mood: 5 }),
        W('A Negroni', 'Bitter, red, a curl of orange.', 22, 'tumbler', 18),
        W('A glass of champagne', 'Club house, and very good.', 28, 'flute', 14, { mood: 4 }),
        W('A Southside', 'Gin, lime, mint. The club\'s own.', 20, 'coupe', 15),
        W('A whisky, neat', 'Something old, poured by someone older.', 30, 'tumbler', 22),
        W('Club soda with lime', 'For the morning after the night before.', 6, 'highball', 0),
      ] },
      { s: 'Something to eat', items: [
        D('Shrimp cocktail', 'Cold, pink, very club.', 32, 18, { style: 'cocktail', sauce: '#c8282a' }),
        D('A club sandwich', 'Triple-decker, toothpicks, crisps.', 28, 34, { style: 'sandwich', layers: ['#7ab84a', '#d8302a', '#f2e0c0'] }),
      ] },
    ],
    words: {
      greet: ['Evening. The usual, or shall I surprise you?', 'Sit wherever you like. I\'ll find you.', 'Good evening. What are we drinking?'],
      seat: ['Comfortable? What can I get you?'], order: ['Coming up.', 'Fifty stirs. Watch.', 'A fine choice.'], serve: ['There you are.', 'Cold, dry, honest.'],
      bill: ['On your tab, or settle now?'], closed: 'The library bar is closed. The decanters are locked and the lamps are low.',
      tipYes: 'Vincent touches two fingers to his brow.', tipNo: 'Vincent says nothing. Vincent never says anything. He remembers everything.',
      inner: ['Leather, mahogany, and a barman who never forgets an order.'],
    },
  },
  linden_club: {
    kind: 'restaurant', seatAll: true, tier: 3, room: 'The Linden Hill Club', staff: ['linden_club'], roles: ['waitress', 'staff_hotel', 'local', 'refugee'], pass: [20, 9], // the service door by the garden hall (lunch comes up from the kitchens below), not the members' bar
    host: 'the club steward', best: 'linden_table_1',
    menu: [
      { s: 'Luncheon', items: [
        D('A Cobb salad', 'Chicken, bacon, blue cheese, in rows.', 34, 30, { style: 'salad', leaves: '#8ac85a', croutons: true }),
        D('Club chicken salad sandwich', 'On white, crusts off, as it has been since 1952.', 26, 34, { style: 'sandwich', layers: ['#7ab84a', '#f2e8d0', '#f2e0c0'] }),
        D('Cold poached salmon', 'Cucumber, dill, mayonnaise.', 48, 40, { style: 'fillet', c: '#f08a5a', herb: '#6aa04a' }),
        D('Clam chowder', 'New England, the cook\'s grandmother\'s.', 18, 28, { style: 'soup', c: '#f2ead2', bits: ['#f2e2b0', '#f6f0e0'], clams: true }),
      ] },
      { s: 'After', items: [
        D('Strawberries and cream', 'The simplest thing, done properly.', 16, 14, { style: 'bowl', c: '#fffdf6', straw: true, cream: true }, { mood: 5 }),
      ] },
      { s: 'Drinks', drinks: true, items: [
        W('A gin and tonic', 'In a heavy glass, a great deal of ice.', 16, 'highball', 14),
        W('An Arnold Palmer', 'Iced tea and lemonade. Very tennis.', 8, 'highball', 0),
        W('A glass of rosé', 'Pale, cold, from the club\'s own list.', 18, 'wine', 12),
      ] },
    ],
    words: {
      greet: ['Good morning. The terrace, or inside?', 'Good afternoon. A table for {n}?', 'Welcome to the club. Are you lunching?', 'Good evening. A table for {n}?', 'Welcome to the club. The dining room is quiet at this hour. Any table you like.'], best: ['The window table, as ever.'],
      seat: ['The menu, and the iced tea, are on their way.'], order: ['Very good.', 'Of course.'], serve: ['Enjoy your lunch.', 'Enjoy.', 'There we are. Do enjoy it.'], bill: ['Shall I put it on the house account?'],
      closed: 'The club dining room is closed. The tennis presses lean in a row by the door.',
      tipYes: 'A grateful little nod.', tipNo: 'At the club, the staff are paid well. Still, they notice.', inner: ['Linen, silver, and the sound of tennis through the open windows.'],
    },
  },
  dots_diner: {
    kind: 'diner', seatAll: true, tier: 1, room: "Dot's Diner", staff: ['dots_diner'], roles: ['waitress', 'surfer'], pass: [5, 3],
    menu: [
      { s: 'All day', items: [
        D('Eggs any way, toast, home fries', 'And bacon, if you know what\'s good for you.', 8, 40, { style: 'omelette', herb: '#5aa04a' }),
        D('A short stack', 'Blueberry, real maple, a pat of butter.', 7, 38, { style: 'stack', c: '#d8a050', berries: '#3a4a8a', butter: true }),
        D('A cheeseburger and fries', 'The best on the East End, and Dot will tell you so.', 11, 52, { style: 'steak' }),
        D('A BLT', 'Dunn tomatoes. That\'s the whole secret.', 8, 38, { style: 'sandwich', layers: ['#7ab84a', '#d8302a', '#c8484a'] }),
        D('A bowl of chowder', 'With the crackers someone always forgets.', 6, 30, { style: 'soup', c: '#f2ead2', bits: ['#f2e2b0', '#f6f0e0'], clams: true }),
      ] },
      { s: 'Pie', items: [
        D('A slice of cherry pie', 'Under the glass dome since six.', 5, 18, { style: 'pie', fill: '#a8202e' }, { mood: 5 }),
        D('Coconut cream pie', 'Sells out by noon.', 5, 18, { style: 'pie', fill: '#f6f0e0' }, { mood: 6, day: true }),
        D('A sundae', 'Two scoops, a flake, from Bonnie\'s station.', 6, 16, { style: 'sundae' }, { mood: 7 }),
      ] },
      { s: 'To drink', drinks: true, items: [
        W('Coffee', 'Black, bottomless, strong enough to stand a spoon in.', 2, 'mug', 0, { energy: 10, hangover: 20 }),
        W('A chocolate malt', 'Thick enough to need the spoon.', 5, 'soda', 0, { mood: 4, food: 10 }),
        W('A cold beer', 'Out of the bottle, from the back.', 4, 'beer', 9),
      ] },
    ],
    words: {
      greet: ['Sit anywhere, hon. I\'ll be right with you.', 'Grab a booth. Coffee\'s coming whether you want it or not.', 'Well, look what the tide brought in. Sit, sit.'],
      seat: ['What\'ll it be?', 'Coffee? Course you do.'], order: ['Coming right up.', 'Good choice. Don\'t tell the others.', 'You got it, sweetheart.'],
      serve: ['There you go. Eat it while it\'s hot.', 'Careful, plate\'s hot.', 'Anything else, holler.'],
      bill: ['No rush, hon. Pay at the register when you\'re ready.'], closed: 'Dot\'s is never closed.',
      tipYes: 'She tucks it into her apron and winks.', tipNo: 'Dot sighs, very quietly, the sigh of thirty summers.',
      inner: ['Red vinyl, chrome, and coffee that never runs out.', 'The only place on the East End where nobody cares who you are.'],
    },
  },
  cafe_lila: {
    kind: 'counter', seatAll: true, tier: 2, room: 'Café Lila', staff: ['cafe_lila'], roles: ['waitress', 'shopkeeper', 'refugee'], pass: [16, 2], counter: 'cafe_counter',
    menu: [
      { s: 'From the counter', items: [
        D('A croissant', 'Warm, flaking all over your lap.', 5, 14, { style: 'roll', bread: '#d8a058', fill: '#e8c070' }),
        D('Avocado toast', 'Sourdough, lime, chilli, a little salt.', 16, 26, { style: 'toast', top: '#c8d88a', side: true }),
        D('Yogurt, honey and berries', 'Something virtuous, for the morning after.', 12, 18, { style: 'bowl', c: '#fbfaf6', berries: ['#c83a5a', '#3a4a8a'], honey: true }),
        D('A slice of lemon cake', 'Drizzled, a little sticky.', 7, 16, { style: 'pie', fill: '#f2e080' }, { mood: 4 }),
      ] },
      { s: 'Coffee and such', drinks: true, items: [
        W('A flat white', 'In a blue-and-white cup.', 5, 'mug', 0, { energy: 10, hangover: 18 }),
        W('An iced latte', 'Oat milk, if you must.', 6, 'highball', 0, { energy: 8, hangover: 12 }),
        W('Fresh lemonade', 'From the jug on the counter.', 5, 'highball', 0, { mood: 3 }),
      ] },
    ],
    words: {
      greet: ['Morning! What can I get you?', 'Hi there. Have a look at the case.', 'Hello again. The usual?'],
      order: ['Coming right up. Sit anywhere, I\'ll bring it over.', 'Lovely. Grab a table.'], serve: ['Here you go.', 'Enjoy.'],
      closed: 'Café Lila has closed for the day. Chairs up, the espresso machine sighing as it cools.',
      tipYes: 'The tip jar gets a coin and a smile.', tipNo: '',
      inner: ['Books on one side, coffee on the other, and the harbour through the window.'],
    },
  },
  le_bleu: {
    kind: 'counter', tier: 3, near: [50, 99, 9], staff: ['le_bleu', 'le_bleu_bar'], /* DUTIES: Saskia behind the bar some afternoons */ roles: ['waitress', 'bartender', 'staff_hotel', 'refugee', 'surfer'], brought: true,
    menu: [
      { s: 'Le Bleu', items: [
        D('A lobster roll', 'Brioche, butter, a lemon wedge, sand.', 38, 40, { style: 'roll', fill: '#f08a6a', herb: '#5aa04a' }),
        D('Tuna tartare', 'Very Le Bleu.', 34, 18, { style: 'tartare', c: '#c84a4a', top: '#a8c860' }),
        D('Watermelon and feta', 'Cold, salty, mint.', 22, 16, { style: 'salad', cubes: ['#f0505a', '#fbfaf2', '#e8404a'], herbs: '#4aa05a' }),
      ] },
      { s: 'On the sand', drinks: true, items: [
        W('A glass of rosé', 'The pink one everyone drinks.', 22, 'wine', 12, { mood: 4 }),
        W('A bottle of rosé, on ice', 'For the daybed. For the afternoon.', 140, 'wine', 30, { mood: 8 }),
        W('Champagne', 'The bottle comes with a sparkler after six.', 28, 'flute', 14),
        W('A frozé', 'Rosé, frozen. Shameless.', 19, 'coupe', 11),
      ] },
    ],
    words: {
      greet: ['Bonjour! A daybed? Something cold?', 'Welcome to Le Bleu. What can I bring you?'], order: ['Parfait. I\'ll bring it to you.'], serve: ['Voilà.', 'On the sand, as it should be.'],
      closed: 'Le Bleu is packed up: the daybeds bare, the umbrellas furled.', tipYes: 'Merci!', tipNo: '', inner: ['Rosé on the sand and somebody\'s yacht in the bay.'],
    },
  },
  ice_cream: {
    kind: 'counter', tier: 1, near: [53, 2, 5], staff: ['ice_cream'], roles: ['shopkeeper', 'socialite'], standing: true,
    menu: [
      { s: 'Ice cream', items: [
        W('A cone of vanilla', 'Two scoops, melting before you\'ve paid.', 5, 'cone', 0, { food: 12, mood: 9, c: '#f6ecd0' }),
        W('Strawberry, in a cup', 'Real strawberries, pink as a sunburn.', 5, 'cone', 0, { food: 12, mood: 9, c: '#f2a8b8' }),
        W('Mint chocolate chip', 'Green, flecked, the children\'s favourite and yours.', 5, 'cone', 0, { food: 12, mood: 9, c: '#b8e8c8' }),
        D('A hot fudge sundae', 'With a cherry, obviously.', 8, 18, { style: 'sundae' }, { mood: 10 }),
      ] },
    ],
    words: {
      greet: ['Hi! What flavour?', 'Two scoops? Everyone gets two scoops.'], order: ['Coming up!'], serve: ['Here you go. Eat it fast.'],
      closed: 'The shutter on the ice cream stand is down.', tipYes: 'A gap-toothed grin.', tipNo: '', inner: ['The wharf, a cone, and the boats coming in.'],
    },
  },
  pharmacy: {
    kind: 'counter', tier: 1, room: 'Sag Harbor Pharmacy', staff: ['pharmacy'], roles: ['shopkeeper'], counter: true, pass: [4, 3],
    menu: [
      { s: 'The soda fountain', items: [
        W('An egg cream', 'No egg, no cream, all fizz.', 4, 'soda', 0, { mood: 5 }),
        W('A root beer float', 'Vanilla bobbing in the foam.', 5, 'soda', 0, { mood: 6, food: 8 }),
        D('A grilled cheese', 'Cut on the diagonal.', 6, 32, { style: 'sandwich', layers: ['#f2c860', '#f2c860', '#e8b040'] }),
        W('Coffee at the counter', 'From the same pot as 1961.', 2, 'mug', 0, { energy: 10, hangover: 16 }),
      ] },
    ],
    words: {
      greet: ['Pull up a stool.', 'What\'ll it be? The fountain\'s working today.'], order: ['Coming right up.'], serve: ['There you go.'],
      closed: 'The soda fountain is closed. The stools spin slowly when the door opens.', tipYes: 'A nod over the spectacles.', tipNo: '', inner: ['Chrome, a spinning stool, and the smell of root beer and aspirin.'],
    },
  },
  saint: {
    kind: 'bar', tier: 2, room: 'Saint', staff: ['saint'], roles: ['bartender', 'dj', 'waitress', 'worker'], pass: [4, 10],
    menu: [
      { s: 'The bar', drinks: true, items: [
        W('Something pink in a coupe', 'Nobody asks what\'s in it.', 20, 'coupe', 16, { mood: 5 }),
        W('A vodka soda', 'The drink of the summer, again.', 16, 'highball', 14),
        W('A tequila shot', 'Salt, lime, regret.', 12, 'tumbler', 18),
        W('A bottle of champagne', 'Carried through the crowd with a sparkler in it.', 420, 'flute', 30, { mood: 12, show: true }),
        W('A bottle of water', 'Your future self says thank you.', 8, 'highball', 0, { hangover: 10 }),
      ] },
    ],
    words: {
      greet: ['What are you drinking?', 'Shout it, babe, I can\'t hear you.', 'Back again! What\'ll it be?'], order: ['Coming up!'], serve: ['There you go!', 'Cheers!'],
      bill: ['Card behind the bar?'], closed: 'Saint is dark: the stained glass black, the bass gone quiet.',
      tipYes: 'A grin and a free shot slid across later.', tipNo: '', inner: ['A deconsecrated church, a disco ball where the font was, and everyone you know.'],
    },
  },
};

// What people remember about how you were at the table (merged into lines.memory at start).
export const memory = {
  treated: ['You bought me dinner at {place}. I haven\'t forgotten.', 'Dinner at {place}, {when}. My treat next time. I mean it.'],
  went_dutch: ['We split the bill at {place}. Very modern of us.'],
  they_paid: ['I got dinner at {place}, {when}. You owe me a drink.'],
  tipped: ['You tipped well, {when}. People notice that.'],
  stiffed: ['You didn\'t leave a tip at {place}. I\'m only saying.'],
  dined: ['Dinner at {place}, {when}. That was nice. That was really nice.'],
};
