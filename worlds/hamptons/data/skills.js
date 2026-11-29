// Skills, sandbox-style: they grow by doing the thing, and make what you do come out better. Nothing is ever locked
// behind one. Read by engine/sim/skills.js (see SCHEMA.md, "Skills").
//
// list:   each skill: id, n (its name), what (one line for the Skills page), and words for each band of level (0-2, 3-4,
//         5-6, 7-8, 9-10): how good you are, in a phrase.
// start:  where the cast begin, from the bible (anything not named starts at 0 or the base below).
// roles:  background people start from their role.
// base:   everyone else.
export default {
  list: [
    { id: 'cooking', n: 'Cooking', what: 'At the stove: anything from the cookbook, or your own.', bands: ['Burns the toast', 'A decent omelette', 'Dinner-party good', 'Plates like Ondine', 'Gabriel would hire you'] },
    { id: 'mixology', n: 'Mixology', what: 'The bar cart, the shaker, a signature of your own.', bands: ['Pours too much', 'A proper martini', 'A cocktail with a name', 'The Dune Club would poach you', 'The best martini on the East End'] },
    { id: 'charm', n: 'Charm', what: 'Talking, flattering, flirting: people warm to you faster.', bands: ['A little awkward', 'Easy company', 'People lean in', 'Rooms turn toward you', 'Impossible to refuse'] },
    { id: 'style', n: 'Style', what: 'The closet and the vanity: what you wear, and how.', bands: ['Dressed', 'Put together', 'Noticed', 'Copied by Monday', 'The look of the summer'] },
    { id: 'dancing', n: 'Dancing', what: 'Dance floors, slow songs, the barre.', bands: ['Two left feet', 'Keeps the beat', 'Worth watching', 'Draws a crowd', 'Clears the floor'] },
    { id: 'tennis', n: 'Tennis', what: 'The grass court at Linden Hill.', bands: ['Mostly in the net', 'A steady rally', 'A real serve', 'Club champion', 'Wimbledon, nearly'] },
    { id: 'swimming', n: 'Swimming', what: 'The ocean, the pools, a dawn swim.', bands: ['Paddles', 'A steady crawl', 'Out past the break', 'Like a seal', 'Olympic, nearly'] },
    { id: 'sailing', n: 'Sailing', what: 'Wind Song at the marina, and the bay.', bands: ['Seasick', 'Knows a jib from a mainsail', 'Crews in the races', 'Helms in the races', 'Born on a boat'] },
    { id: 'painting', n: 'Painting', what: 'Easels and sketchbooks; a canvas can sell.', bands: ['Paint by numbers', 'A good eye', 'Galleries look twice', 'Sells in a week', 'A name on the East End'] },
    { id: 'piano', n: 'Piano', what: 'Any piano: scales, a tune, a piece of your own.', bands: ['Chopsticks', 'A tune or two', 'Plays at parties', 'People stop talking', 'A concert hall'] },
    { id: 'writing', n: 'Writing', what: 'Desks and typewriters; the paper buys a good piece.', bands: ['Crossed out', 'A good letter', 'A column', 'Published', 'The voice of the summer'] },
    { id: 'modelling', n: 'Modelling & photography', what: 'Mirrors, cameras, the backdrop; striking a pose.', bands: ['Blinks in every picture', 'Knows her angles', 'Castings call back', 'A campaign face', 'A cover, every month'] },
    { id: 'fitness', n: 'Fitness', what: 'The barre, laps, tennis, long walks: you tire less.', bands: ['Out of breath', 'Fit enough', 'Strong', 'An athlete', 'Indefatigable'] },
    { id: 'business', n: 'Business', what: 'Ledgers, figures, deals: money sense.', bands: ['Can\'t read a bill', 'Balances a chequebook', 'Knows a good deal', 'A shrewd operator', 'A fortune of your own'] },
    // NATURE: living off the land (data/nature.js)
    { id: 'foraging', n: 'Foraging', what: 'Berries, mushrooms, herbs, the tideline: knowing what\'s good and what isn\'t.', bands: ['Picks the wrong berries', 'Knows a blackberry', 'Finds the chanterelles', 'Never comes home empty', 'Knows every secret patch'] },
    { id: 'fishing', n: 'Fishing', what: 'The dock, the surf, the clam flats, the pond.', bands: ['Loses the bait', 'Catches supper', 'Reads the tide', 'Knows where they\'re biting', 'The old men nod at you'] },
    { id: 'crafting', n: 'Making', what: 'The craft bench: pressed flowers, sea glass, driftwood, candles, dyes, clay.', bands: ['All thumbs', 'Neat hands', 'Lovely things', 'People ask to buy them', 'A real maker'] },
  ],
  // the cast, as the bible has them
  start: {
    alix: { modelling: 7, style: 6, charm: 9, dancing: 7, swimming: 6, sailing: 3, tennis: 3, mixology: 4, cooking: 1, piano: 2, painting: 1, writing: 1, fitness: 4 },
    celeste: { style: 9, charm: 6, business: 6, dancing: 6, piano: 4, writing: 4, tennis: 4, cooking: 3, mixology: 3, painting: 3, modelling: 3, fitness: 4, swimming: 3, sailing: 2 },
    harper: { tennis: 7, fitness: 8, swimming: 6, writing: 6, business: 5, style: 5, piano: 4, sailing: 3, dancing: 3, mixology: 3, charm: 3, cooking: 2, painting: 1, modelling: 1 },
    isla: { crafting: 6, foraging: 3, dancing: 9, painting: 7, fitness: 7, style: 6, charm: 4, piano: 3, modelling: 3, writing: 2, cooking: 2, swimming: 3 },
    tatiana: { dancing: 10, fitness: 9, style: 6, piano: 5, charm: 3, modelling: 3, swimming: 2, cooking: 1 },
    coco: { modelling: 8, style: 8, charm: 6, dancing: 5, fitness: 5, swimming: 4, mixology: 3, business: 2, tennis: 2 },
    remy: { fishing: 6, swimming: 10, fitness: 9, sailing: 4, tennis: 3, charm: 3, cooking: 3, dancing: 2, style: 1 },
    saskia: { modelling: 7, swimming: 4, dancing: 4, style: 4, painting: 3, charm: 4, fitness: 4 },
    lola: { charm: 8, dancing: 6, mixology: 5, style: 5, swimming: 4, cooking: 2, modelling: 3 },
    theo: { sailing: 9, swimming: 6, fitness: 5, charm: 5, tennis: 4, mixology: 4, style: 3, business: 1 },
    jules: { business: 8, charm: 7, style: 7, mixology: 5, dancing: 4, piano: 3, tennis: 3, sailing: 3 },
    luke: { foraging: 6, fishing: 5, crafting: 3, writing: 9, cooking: 4, charm: 3, fitness: 3, business: 1, style: 1 },
    charlie: { business: 7, fitness: 7, tennis: 6, style: 6, sailing: 5, dancing: 5, charm: 5, piano: 4, swimming: 4 },
    dev: { business: 9, fitness: 6, style: 6, swimming: 5, charm: 4, tennis: 4, cooking: 3 },
    max: { dancing: 7, mixology: 7, charm: 7, style: 5, piano: 4, swimming: 3 },
    grant: { business: 9, style: 6, sailing: 5, tennis: 5, mixology: 4, charm: 4, fitness: 4 },
  },
  roles: {
    chef: { cooking: 8, mixology: 3 }, bartender: { mixology: 8, charm: 5 }, waitress: { charm: 4, mixology: 3 }, artist: { painting: 7, style: 4 },
    photographer: { modelling: 8, style: 5 }, model: { modelling: 6, style: 5, dancing: 4 }, dj: { dancing: 6, piano: 3, mixology: 3 },
    socialite: { charm: 6, style: 6, dancing: 4 }, heir: { tennis: 4, sailing: 4, style: 4, charm: 4 }, family_elder: { piano: 5, business: 6, charm: 5 },
    family_parent: { business: 5, tennis: 4, sailing: 3 }, older_man: { charm: 5, business: 6, sailing: 4 }, surfer: { swimming: 7, fitness: 6 },
    shopkeeper: { business: 5, charm: 3 }, staff_hotel: { charm: 4 }, housekeeper: { cooking: 6 }, night_manager: { business: 4, charm: 3 },
    farmer: { cooking: 4, fitness: 5, foraging: 6, fishing: 6, crafting: 4 }, // NATURE worker: { fitness: 5 }, beachgoer: { swimming: 4 }, local: { cooking: 2 },
  },
  base: { charm: 2, swimming: 2, fitness: 2, cooking: 1, dancing: 1 },
  // who buys what you make: the gallery (Simon, who runs it) takes canvases
  sales: { painting: { from: 'simon' } },
  subjects: ['the harbour at dusk', 'the dunes in the wind', 'a girl on a lawn in white', 'the light on the bay', 'hydrangeas in a jug', 'the lighthouse in fog', 'Main Beach at six in the morning', 'the pond at Georgica'],
  // the signature cocktail (mixology 5 and up): named for whoever mixes it
  signature: { n: 'The {short}', say: ['Gin, grapefruit, a little rosemary smoke and a secret. You call it the {sig}. It is going to catch on.', 'Champagne, elderflower, a twist of lemon peel you flame over the glass. The {sig}. Somebody writes it down.'] },
  // what you think when a skill rises (by skill; {name} is you)
  up: {
    cooking: ['Your knife knows where to go now.', 'You taste, add salt, taste again. Like a chef.'],
    mixology: ['The shaker sounds right. Cold, quick, done.', 'You pour without measuring. It comes out perfect.'],
    charm: ['People are leaning in when you talk.', 'You remembered everyone\'s name. They noticed.'],
    style: ['The mirror has started agreeing with you.', 'Somebody asks where you got it. You never tell.'],
    dancing: ['Your feet stopped thinking somewhere in the second song.', 'You find the beat before the band does.'],
    tennis: ['Your serve has a sound to it now.', 'You stopped watching the ball and started watching them.'],
    swimming: ['You breathe on every third stroke without thinking.', 'The water holds you up like it likes you.'],
    sailing: ['You feel the wind change before the sail does.', 'You tie a bowline without looking.'],
    foraging: ['You can tell a chanterelle from across the clearing now.', 'You know where the berries will be before you get there.'], // NATURE
    fishing: ['You can read the water now: where the fish are, and when.', 'The line tells you things it never used to.'],
    crafting: ['Your hands know what to do before you\'ve decided.', 'It comes out the way you saw it in your head. That never used to happen.'],
    painting: ['The light on the water finally goes where you put it.', 'You know when to stop. That\'s the whole trick.'],
    piano: ['Your hands find the chord before you do.', 'You play it through without a wrong note. Then again, slower.'],
    writing: ['A sentence comes out whole, the way they never do.', 'You cut a page and it gets better.'],
    modelling: ['You know where the light is without looking for it.', 'Chin down, eyes up. You don\'t have to think about it any more.'],
    fitness: ['The stairs don\'t count any more.', 'You could go round again. So you do.'],
    business: ['The figures make a shape now. You can see where it leaks.', 'You read the contract before you signed it. For once.'],
  },
};
