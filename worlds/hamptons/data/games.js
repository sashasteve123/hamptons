// Things to actually play (engine/sim/games.js, engine/ui/play/*.js; see SCHEMA.md, "games.js"): a rally on the grass
// court, croquet on the lawn, dancing in time, a cocktail mixed properly, the helm of a sailboat, a dish plated with care,
// and setting the table and seating your guests for a party at home. Every one is optional (the quick way is always
// still there), short, forgiving, and scored softly; whoever is with you says something about it in their own voice.
//
// Bands, everywhere: 'lovely' (it went beautifully), 'good', 'gentle' (it didn't, quite; nobody minds).
export default {
  // what the end card says, by band
  bands: { lovely: 'Lovely', good: 'Rather good', gentle: 'A gentle one' },
  // what grows, said plainly on the end card
  grew: { skill: '{skill} · a little better', warmer: '{who} · warmer toward you', closer: '{who} · a little closer', mood: 'Your mood · lifted', tips: 'Tips · {money}', rep: 'Noticed' },
  skip: 'Do it the quick way',
  again: 'Again',
  done: 'Lovely',

  // ---- the grass court: a rally, timing your swing ----
  tennis: {
    title: 'A rally on the grass', where: 'The grass court', rep: { glam: .3 },
    props: ['tennis_court'], skill: 'tennis', also: { fitness: 1.2 }, mins: 40, secs: 36,
    help: 'Swing as the ball meets the gold ring: tap, click or Space. Left and right (or where you tap) to place it.',
    menu: { with: 'Rally with {who}…', alone: 'Hit a few with the club pro…' }, pro: 'the club pro',
    dark: 'Too dark to see the ball.',
    calls: { perfect: ['Clean!', 'Right off the strings.', 'Lovely.'], good: ['In.', 'Good.'], early: ['A touch early.'], late: ['A touch late.'], miss: ['Into the net.', 'Long.', 'Wide, just.'], winner: ['A winner!', 'Down the line!'], theirs: ['They net it.', 'Out, by an inch.'] },
    end: { lovely: 'Long rallies, the ball humming low over the net, the sound of it in the hedges.', good: 'A proper rally or two, and a few that got away.', gentle: 'More fetching balls than hitting them. The grass is soft, the light is lovely, nobody is counting.' },
  },

  // ---- the croquet lawn: aim and power, a few hoops ----
  croquet: {
    title: 'Croquet on the lawn', where: 'The croquet lawn',
    props: ['croquet'], skill: 'fitness', also: { charm: .6 }, mins: 50, strokes: 10, hoops: 4,
    help: 'Drag back from your ball to aim and set the strength, then let go. Or arrows to aim, hold Space for strength.',
    menu: { with: 'A game of croquet with {who}…', alone: 'Knock a ball through the hoops…' },
    calls: { hoop: ['Through!', 'Clean through the hoop.'], roquet: ['Roquet!', 'Click. Their ball.'], peg: ['The peg!'], short: ['Short.'], wide: ['Wide of it.'], theirs: ['They run a hoop.', 'Their ball rolls through.'] },
    end: { lovely: 'Every hoop in order and the peg with a click. Tea on the terrace has never tasted better.', good: 'A respectable afternoon on the lawn. The hoops were mostly where you aimed.', gentle: 'The balls had ideas of their own. It\'s croquet: that\'s rather the point.' },
  },

  // ---- dancing in time, to whatever is playing ----
  dance: {
    title: 'Dancing', secs: 30, skill: 'dancing', also: { fitness: .8 }, mins: 20, rep: { glam: .5 },
    help: 'As a step reaches the ring, press its arrow (or tap that side of the floor). Keep the beat; it forgives.',
    menu: { play: 'Dance in time…', keep: 'Keep dancing', stop: 'Stop dancing', withGame: 'Dance in time with {who}…', title: 'The dance floor', text: 'The music is {style}. Keep letting it happen, or dance properly, in time?' },
    styles: { house: 'house, warm and deep', disco: 'disco, all strings and octave bass', balearic: 'Balearic, a sunset in a song', waltz: 'a waltz', jazz: 'jazz, low', ballad: 'an old ballad', piano: 'piano' },
    bpm: { house: 120, disco: 116, balearic: 107, waltz: 144, jazz: 112, ballad: 90 },
    calls: { perfect: ['On the beat.', 'Yes.', 'Lovely.'], good: ['Nearly.', 'Good.'], miss: ['Lost it… found it.', 'Off a beat.'], streak: ['The floor opens up around you.', 'They\'re watching now.'] },
    end: { lovely: 'You were the music for a while. People stepped back to watch.', good: 'Mostly on the beat, and the rest of the time charming about it.', gentle: 'Two left feet, both of them happy. Nobody minds at this hour.' },
  },

  // ---- a cocktail, mixed properly: pick, pour to the line, shake ----
  cocktail: {
    title: 'Behind the bar', skill: 'mixology', mins: 10,
    help: 'Take each bottle the card asks for, hold to pour to the gold line, let go. Then shake (tap fast, or wiggle) or stir, and garnish.',
    menu: { home: 'Mix a cocktail properly…', work: 'Mix the next order…', for: 'Mix {who} a proper cocktail…' },
    bottles: {
      gin: { n: 'Gin', c: '#e8f0f2', glass: '#cfe6ea', label: '#2e5a6a' }, vodka: { n: 'Vodka', c: '#f2f4f6', glass: '#e0e8f0', label: '#8a2a2a' },
      rum: { n: 'White rum', c: '#f4efe2', glass: '#e6dcc4', label: '#c8902e' }, tequila: { n: 'Tequila', c: '#f3e8c4', glass: '#e8dcb0', label: '#3a6a3a' },
      dry: { n: 'Dry vermouth', c: '#efe6c8', glass: '#cfe0c4', label: '#5a7a4a' }, sweet: { n: 'Sweet vermouth', c: '#8a2a20', glass: '#5a2a20', label: '#d8b04a' },
      campari: { n: 'Campari', c: '#d0283a', glass: '#b8202e', label: '#f4efe4' }, triple: { n: 'Triple sec', c: '#f6efda', glass: '#e8c890', label: '#d86a2a' },
      lime: { n: 'Lime', c: '#c8e08a', glass: '#9ac040', label: '#4a7a2a', fruit: true }, lemon: { n: 'Lemon', c: '#f6e88a', glass: '#f2d040', label: '#c8a020', fruit: true },
      grapefruit: { n: 'Grapefruit', c: '#f4a88a', glass: '#f08a6a', label: '#c84a3a', fruit: true }, cranberry: { n: 'Cranberry', c: '#c8283a', glass: '#a01e2e', label: '#f4efe4' },
      syrup: { n: 'Simple syrup', c: '#f8f2e2', glass: '#f2ead2', label: '#a88a5a' }, elder: { n: 'Elderflower', c: '#f6f0d2', glass: '#e8e2b8', label: '#6a8a5a' },
      champagne: { n: 'Champagne', c: '#f6e8b0', glass: '#2e4a32', label: '#d8b04a', top: true }, soda: { n: 'Soda', c: '#eef4f6', glass: '#d8e6ea', label: '#3d8fae', top: true },
    },
    garnish: { olive: 'An olive', twist: 'A twist of lemon', orange: 'A twist of orange', lime: 'A wheel of lime', mint: 'A sprig of mint', salt: 'A salt rim', cherry: 'A cherry', rosemary: 'Rosemary, smoked' },
    // amounts in ml; method: shake | stir | build; glass: coupe | martini | rocks | flute | highball
    recipes: [
      { id: 'martini', n: 'A dry martini', parts: [['gin', 60], ['dry', 10]], method: 'stir', glass: 'martini', colour: '#eef0e4', garnish: 'olive', strength: 16, desc: 'Ice-cold, bone-dry, an olive. The only drink that needs no explaining.' },
      { id: 'negroni', n: 'A Negroni', parts: [['gin', 30], ['campari', 30], ['sweet', 30]], method: 'stir', glass: 'rocks', colour: '#b8303a', garnish: 'orange', strength: 15, desc: 'Equal parts, a twist of orange. Bitter and beautiful, like the best people.' },
      { id: 'daiquiri', n: 'A daiquiri', parts: [['rum', 60], ['lime', 25], ['syrup', 15]], method: 'shake', glass: 'coupe', colour: '#f2f0d8', garnish: 'lime', strength: 13, desc: 'Rum, lime, sugar, shaken hard. Hemingway\'s, without the swordfish.' },
      { id: 'margarita', n: 'A margarita', parts: [['tequila', 50], ['triple', 20], ['lime', 25]], method: 'shake', glass: 'coupe', colour: '#eef0c8', garnish: 'salt', strength: 14, desc: 'Salt on the rim, lime, a long weekend in a glass.' },
      { id: 'french75', n: 'A French 75', parts: [['gin', 30], ['lemon', 15], ['syrup', 10], ['champagne', 60]], method: 'shake', glass: 'flute', colour: '#f6eab8', garnish: 'twist', strength: 13, desc: 'Gin and lemon shaken, champagne poured over. It goes to your head politely.' },
      { id: 'southside', n: 'A Southside', parts: [['gin', 60], ['lime', 25], ['syrup', 20]], method: 'shake', glass: 'coupe', colour: '#e2f0c8', garnish: 'mint', strength: 13, desc: 'The club\'s own: gin, lime and mint, very cold, after tennis.' },
      { id: 'paloma', n: 'A Paloma', parts: [['tequila', 50], ['grapefruit', 60], ['lime', 15], ['soda', 40]], method: 'build', glass: 'highball', colour: '#f6c4b0', garnish: 'lime', strength: 10, desc: 'Tequila and pink grapefruit over ice, topped with soda. Summer, tall.' },
      { id: 'cosmo', n: 'A Cosmopolitan', parts: [['vodka', 40], ['triple', 15], ['cranberry', 30], ['lime', 15]], method: 'shake', glass: 'martini', colour: '#e8607a', garnish: 'twist', strength: 13, desc: 'Pink, sharp and a little bit city.' },
      { id: 'elderfizz', n: 'An elderflower spritz', parts: [['elder', 25], ['champagne', 90], ['soda', 30]], method: 'build', glass: 'flute', colour: '#f6f0c8', garnish: 'mint', strength: 8, desc: 'Champagne, elderflower, soda. A lawn in June.' },
    ],
    calls: { perfect: ['To the line.', 'Exactly.'], good: ['Near enough.', 'Good.'], over: ['A generous pour.'], under: ['A little shy.'], wrong: ['Your own twist, then.'], shaken: ['Frost on the tin.'], stirred: ['Silky.'] },
    end: { lovely: 'Cold, balanced, beautiful. The kind of drink people ask the name of.', good: 'A good drink. A little generous here and there, which nobody holds against a bartender.', gentle: 'Strong, mostly. It does the job, and the job is a good evening.' },
    tips: [4, 22], // at work: tips for a good one
  },

  // ---- at the helm: trim, wind shifts, tacks, the mark ----
  helm: {
    help: 'Steer with the arrows or a tap. Q sheets in, Z eases out (or the slider). Keep the telltales streaming.',
    auto: 'Let the crew trim', mine: 'Trim it yourself', hide: 'Hide the helm',
    shiftEvery: [24, 46], shift: [10, 24], // seconds between shifts; degrees
    calls: { header: ['A header: the wind\'s come round on the nose.', 'Header. Ease off, or tack.'], lift: ['A lift! The wind\'s freed. Point higher.', 'Lift. She\'ll go higher now.'],
      tack: ['Nice tack.', 'Smooth through the wind.'], slow: ['Stalled in the tack.'], trim: ['Telltales streaming. She\'s flying.'], luff: ['The sail\'s luffing: sheet in.'], stall: ['Too tight: ease the sheet.'],
      mark: ['Round the mark.', 'Tight round the mark!'], wide: ['A wide rounding.'] },
    crew: { lovely: ['{who} whoops as the rail goes down.', '{who} trims without being asked. You\'re a crew.'], good: ['{who} ducks the boom, laughing.'], gentle: ['{who} gets most of the spray, and pretends not to mind.'] },
    end: { lovely: 'Sails full, tacks clean, the boat alive under you.', good: 'A good sail. A luff or two, a wave over the bow, nothing that matters.', gentle: 'She mostly sailed herself, and was very gracious about it.' },
  },

  // ---- plating: the dish, a sauce, a garnish, a clean rim ----
  plate: {
    title: 'Plating', skill: 'cooking', secs: 45,
    help: 'Drag the food where it sits best, draw a sweep of sauce, tap to place a garnish (three or five), wipe any drips off the rim.',
    steps: { place: 'Set the food', sauce: 'A sweep of sauce', garnish: 'Garnish', rim: 'Wipe the rim' },
    garnishes: [['herb', 'Micro herbs', '#5f9a4a'], ['flower', 'Edible flowers', '#e88aa8'], ['oil', 'A drop of oil', '#c8b040'], ['gold', 'Gold leaf', '#d8b04a', 6]],
    sauces: { default: '#b8402a', cream: '#f2e6c8', green: '#6a9a4a', dark: '#5a2a1e', gold: '#d8a040' },
    calls: { sauce: ['A sweep.', 'Like a brushstroke.'], garnish: ['Just so.'], rim: ['Clean.'], busy: ['A little busy.'], centre: ['Centred.'] },
    end: { lovely: 'It looks like Ondine. It might look better than Ondine.', good: 'Neat, generous, a little garnish. Somebody will photograph it.', gentle: 'Plated with love, if not with tweezers.' },
    // working in Ondine's kitchen: an order at a time (the job's loop 'plate')
    work: { next: 'Plate the next order…', orders: ['Two of the scallops, table four.', 'The lobster for the window.', 'A dover sole, no butter. He means it.', 'The soufflé for the birthday table.', 'Oysters, then the bass, table nine.'], done: 'The order goes out. Gabriel looks at it for one second longer than usual.' },
  },

  // the jobs a game is the shift's work in (world.venues.jobs ids)
  work: { saint_bartender: 'cocktail', ondine_kitchen: 'plate' },

  // ---- what the person with you says, by game and band; their own words first ----
  react: {
    generic: {
      tennis: { lovely: ['Where has that forehand been all summer?', 'Again tomorrow. I insist.'], good: ['Good rally. My arm hurts.', 'You\'re getting better. Honestly.'], gentle: ['It\'s the grass. Everyone says it\'s the grass.', 'Let\'s just say we were warming up.'] },
      croquet: { lovely: ['That was ruthless. I loved it.', 'Remind me never to play you for money.'], good: ['A respectable game.', 'Tea? You\'ve earned tea.'], gentle: ['The hoops move. I\'m sure of it.', 'Croquet is mostly about the hats anyway.'] },
      dance: { lovely: ['Where did you learn to move like that?', 'Don\'t stop. Don\'t you dare stop.'], good: ['Okay! Look at you.', 'One more song.'], gentle: ['You\'re all heart and no rhythm and I adore it.', 'It\'s loud in here. Nobody saw. Probably.'] },
      cocktail: { lovely: ['What IS this? I need another.', 'You should open a bar.'], good: ['Mm. Strong.', 'Cheers, darling.'], gentle: ['Is it meant to taste like that?', 'Bracing. Very bracing.'] },
      helm: { lovely: ['You sail like you were born on a boat.', 'Can we just keep going? To Block Island?'], good: ['Good sail.', 'I only got wet twice.'], gentle: ['I\'m soaked and I don\'t care.', 'The boat was very forgiving.'] },
      plate: { lovely: ['It\'s too pretty to eat. I\'m eating it.', 'Who taught you to plate like that?'], good: ['That looks wonderful.', 'Mm. Lovely.'], gentle: ['It\'s the taste that matters.', 'Rustic. I like rustic.'] },
      table: { lovely: ['Look at this table.', 'It\'s like a film.'], good: ['How pretty.', 'You\'ve gone to such trouble.'], gentle: ['Charming.', 'How… homey.'] },
    },
    // the cast, in their own voices: `any` for every game, or a game's own
    voices: {
      alix: { any: { lovely: ['Darling. Darling! Do that again.', 'Okay, that was obscene. Again.'], good: ['Cute. Very cute. I was better, but cute.', 'I\'m having the best time.'], gentle: ['We\'re terrible. Isn\'t it wonderful?', 'Nobody saw. If anyone saw, I\'ll say it was me.'] },
        dance: { lovely: ['Stay on the floor with me. Everyone else can watch.'], good: ['Hips, darling. More hips.'], gentle: ['Just hold on to me and look gorgeous. It\'s the whole trick.'] } },
      celeste: { any: { lovely: ['That was very well done. I don\'t say that.', 'Elegant. I approve.'], good: ['Acceptable. Better than acceptable.', 'Not bad at all.'], gentle: ['We\'ll say no more about it.', 'You\'ll survive. I always do.'] },
        croquet: { lovely: ['You\'ve played before. Don\'t pretend you haven\'t.'], good: ['A respectable game. Grandmother would nod.'], gentle: ['Croquet is about composure. Yours was… present.'] },
        table: { lovely: ['Linen pressed, the candles straight. Somebody was raised properly.'], good: ['A pretty table.'], gentle: ['It has a sort of charm.'] } },
      harper: { any: { lovely: ['That was objectively excellent. I\'m writing it down.', 'Good. Again. I want a rematch.'], good: ['Solid. Room for improvement. I\'ve made notes.', 'Fine. You win this one.'], gentle: ['I\'d suggest practice. Daily. I have a schedule I can share.', 'We\'ll call that a warm-up.'] },
        tennis: { lovely: ['Where did that come from? Rematch. Tomorrow, seven.'], good: ['Your backhand needs work. I\'ll book the court.'], gentle: ['You\'re watching the ball. Watch the player.'] },
        croquet: { lovely: ['You beat me. I\'m… choosing to find that liberating.'], good: ['Good game. I let you have the third hoop. I didn\'t.'], gentle: ['It\'s fine. I\'m fine. It\'s only croquet.'] } },
      isla: { any: { lovely: ['That was beautiful. Truly. I want to draw it.', 'You moved like water.'], good: ['Lovely. Really.', 'I liked that. I liked it a lot.'], gentle: ['It doesn\'t have to be perfect. It has to be yours.', 'Messy is underrated.'] },
        dance: { lovely: ['You listen to the music. Most people only hear it.'], good: ['Softer arms. There. Yes.'], gentle: ['I\'m resting my ankle and I\'m still having more fun than anyone.'] } },
      tatiana: { any: { lovely: ['Good. That was good.', 'Yes. Exactly like that.'], good: ['Better. Not perfect. Better.', 'Mm. Acceptable.'], gentle: ['Again. From the top.', 'You will practise. Every day.'] },
        dance: { lovely: ['Finally someone who counts.'], good: ['You are late on four. Always on four.'], gentle: ['Feet. Think of your feet. No: stop thinking.'] } },
      coco: { any: { lovely: ['Obsessed. Genuinely obsessed.', 'Okay, iconic.'], good: ['Cute! Love that for you.', 'Not bad, babe.'], gentle: ['It\'s fine, nobody\'s posting it.', 'Babe. No. But also: yes.'] } },
      remy: { any: { lovely: ['That was amazing! You\'re amazing.', 'Can we do that every day?'], good: ['That was really fun.', 'You\'re good at this!'], gentle: ['I\'m terrible at it too. It\'s fine.', 'That was still really fun.'] },
        helm: { lovely: ['I could swim back from here, but I don\'t want to.'], good: ['The water\'s so clear out here.'], gentle: ['If we tip over, I\'ll save you. I\'m very good at that part.'] } },
      saskia: { any: { lovely: ['Ja! That was perfect.', 'Wow. Okay. Again.'], good: ['Nice. Really nice.', 'Ja, good.'], gentle: ['Ach, who cares. It\'s summer.', 'We laugh, ja? That\'s the point.'] } },
      lola: { any: { lovely: ['Is that how it\'s done? I had no idea. You\'re wonderful.', 'Oh, that was lovely.'], good: ['I think that was good? It felt good.', 'You make it look easy.'], gentle: ['Oh, I\'m worse. Much worse. Don\'t worry.', 'Is there a rule about that? There\'s always a rule.'] } },
      theo: { any: { lovely: ['Yeah. Yeah! That was great.', 'Man. Okay. That was something.'], good: ['Nice. Really nice.', 'Not bad. Not bad at all.'], gentle: ['Hey, it\'s summer. Nobody\'s keeping score.', 'We\'ll call it practice.'] },
        helm: { lovely: ['You\'ve got it. You feel the wind before it comes. That\'s the whole thing.'], good: ['Ease her a little in the puffs. Good. Good.'], gentle: ['She likes you. She doesn\'t like everyone. Give her time.'] } },
      jules: { any: { lovely: ['Impressive. I hate that.', 'You\'re full of surprises. I collect those.'], good: ['Not bad. Tragically not bad.', 'Respectable.'], gentle: ['How charming. Truly.', 'We\'ll keep this between us.'] },
        cocktail: { lovely: ['That\'s a better drink than my father\'s bartender makes, and he pays him a fortune.'], good: ['Strong. I approve of strong.'], gentle: ['It has character. That\'s what we say about character.'] } },
      luke: { any: { lovely: ['That\'s going in a notebook.', 'Huh. That was beautiful.'], good: ['Not bad. Better than me.', 'I liked that.'], gentle: ['There\'s a poem in failing gracefully.', 'I\'ve seen worse. I\'ve done worse.'] } },
      charlie: { any: { lovely: ['Splendid. Absolutely splendid.', 'Well played. Genuinely well played.'], good: ['Good effort. Jolly good effort.', 'Well done, you.'], gentle: ['Bad luck. Next time.', 'It\'s the taking part. Allegedly.'] },
        tennis: { lovely: ['Good Lord, that serve. I\'ll have to put you up for the club doubles.'], good: ['Decent rally. My shoulder\'s not what it was.'], gentle: ['Keep the racquet face open. There. You\'ll have it.'] } },
      dev: { any: { lovely: ['That was very good.', 'I\'m impressed. I don\'t say that often.'], good: ['Good.', 'I enjoyed that.'], gentle: ['It doesn\'t matter. I liked being here.', 'Next time.'] } },
      max: { any: { lovely: ['Okay, you\'re dangerous. I like dangerous.', 'Oh, now we\'re having fun.'], good: ['Not bad! Again!', 'You\'re a natural. Probably.'], gentle: ['Who cares. Who cares! Again.', 'Chaos is a style.'] },
        dance: { lovely: ['I own a nightclub. Several. You\'d be the reason to go.'], good: ['Feel the drop. Wait for it… there.'], gentle: ['Nobody can dance at this hour. That\'s why it\'s fun.'] },
        cocktail: { lovely: ['I\'m hiring you. Don\'t argue.'], good: ['Decent. I\'ve had worse at my own bars.'], gentle: ['It\'s brave. I respect brave.'] } },
      grant: { any: { lovely: ['Well done.', 'Very good.'], good: ['Good.', 'That\'ll do nicely.'], gentle: ['Never mind.', 'It happens.'] } },
    },
  },

  // ---- setting the table and seating your guests (a party at home) ----
  table: {
    title: 'Set the table', sub: 'For {what}, {when}. The cloth, the china, the candles, the flowers, the music; then who sits where.',
    menu: 'Set the table and seat your guests…', diary: 'Set the table…',
    help: 'Drag a name onto a chair (or tap a name, then a chair). What you know about them shows between the chairs.',
    unknown: 'You don\'t know how these two get on.',
    // each choice carries a feel: grand, romantic, cozy, fresh; a table whose choices agree looks like an idea
    cloths: [['linen', 'White linen, pressed', '#f6f1e6', 'grand'], ['gingham', 'Blue-and-white gingham', '#dfe8f2', 'fresh'], ['damask', 'Rose damask', '#ecc8c4', 'romantic'], ['oak', 'Bare oak and linen runners', '#b08458', 'cozy']],
    china: [['bluewhite', 'Blue-and-white', '#2e4a82', 'fresh'], ['gilt', 'Gilt-rimmed white', '#c9a05a', 'grand'], ['majolica', 'Green majolica', '#5f8a5a', 'cozy'], ['vintage', 'Odd vintage plates', '#c46e80', 'romantic']],
    candles: [['tapers', 'Tall tapers in silver', 40, 'grand'], ['votives', 'Votives in glass', 25, 'romantic'], ['hurricanes', 'Hurricane lamps', 60, 'cozy'], ['none', 'No candles', 0, 'fresh']],
    flowers: [['hydrangeas', 'Blue hydrangeas', 120, 'fresh', ['summer'], '#8ab0e0'], ['roses', 'White garden roses', 160, 'grand', ['spring', 'summer', 'autumn'], '#f8f2ea'], ['peonies', 'Pink peonies', 180, 'romantic', ['spring', 'summer'], '#f2b0c4'],
      ['wild', 'Wildflowers from the dunes', 35, 'cozy', ['spring', 'summer'], '#e8d060'], ['dahlias', 'Dahlias, deep red', 140, 'romantic', ['autumn'], '#a8283a'], ['amaryllis', 'Amaryllis and pine', 150, 'grand', ['winter'], '#c8283a'], ['none', 'No flowers', 0, 'fresh', null, null]],
    // what each kind of party wants the table to feel like
    suits: { dinner: ['grand', 'romantic'], harvest: ['cozy'], christmas: ['grand', 'cozy'], easter: ['fresh', 'romantic'], lunch: ['fresh', 'cozy'], birthday: ['romantic', 'fresh'] },
    noticed: {
      grand: ['Silver and linen. Who are you, the Ashbys?', 'It\'s like dining at the club, only nicer.'],
      romantic: ['Candles and peonies. Somebody is in love.', 'It\'s so pretty it\'s almost unfair.'],
      cozy: ['It feels like a farmhouse in a novel. I mean that kindly.', 'I want to live at this table.'],
      fresh: ['Blue and white and summer. Perfect.', 'It looks like the sea came to dinner.'],
      flowers: ['Where did you find these flowers?', 'The flowers! Look at the flowers.'],
      plain: ['A table. With plates.', 'Very… practical.'],
    },
    music: { right: ['This music. You\'ve thought of everything.', 'Oh, I love this.'], wrong: ['Interesting choice of music.', 'Is this what we\'re listening to?'] },
    // how two neighbours got on, over dinner (said as it happens; {a} {b})
    pairs: {
      friends: [['a', 'I\'ve missed you, {b}. Tell me everything.'], ['b', 'Everything? We\'ll be here till morning.']],
      warm: [['a', 'I don\'t think we\'ve ever really talked, {b}.'], ['b', 'Then let\'s. Pass the wine.']],
      crush: [['a', 'You\'re very hard to sit next to, {b}.'], ['b', 'Is that a complaint?']],
      love: [['a', 'Under the table. My hand. There.'], ['b', 'Behave. Everyone can see.']],
      cool: [['a', 'The weather. Lovely, isn\'t it.'], ['b', 'Lovely.']],
    },
    // a scene at the table: rivals, exes, a couple sat apart beside someone who wants one of them
    scenes: {
      rivals: [[['a', 'Pass the salt, {b}. Or is that beneath you too?'], ['b', 'I\'d pass it if you hadn\'t already helped yourself to everything else.'], ['a', 'Meaning?'], ['b', 'You know exactly what I mean.']],
        [['a', 'Did you choose this seat, {b}, or were you put here as a punishment?'], ['b', 'I was going to ask you the same thing.'], ['inner', 'Two forks go down at once. The table goes very quiet.']]],
      exes: [[['a', 'You still take it with no sugar.'], ['b', 'Some things don\'t change, {a}. Some things should have.'], ['inner', 'Somebody laughs too loudly at the other end of the table to cover it.']]],
      jealous: [[['a', 'You two seem very cosy.'], ['b', 'We\'re talking, {a}. People talk at dinner.'], ['a', 'Is that what you call it.']]],
    },
    inner: {
      good: ['The table is loud in the best way. Nobody has looked at their watch.', 'You put the right people together. You can hear it.'],
      bad: ['You can feel one end of the table from the other. Was that you? That was you.'],
      seated: ['Name cards in your best hand. You stand back and look: it might work. It might be a disaster.'],
    },
    verdict: { lovely: 'Everyone sat beside someone they were glad of.', good: 'Mostly the right people side by side.', gentle: 'A seating plan with a few brave ideas in it.', none: 'Everyone sat where they liked.' },
  },

  // their memories of it, in words (lines.memory kinds)
  memory: {
    played: ['That game with you {when}. I still think about that shot.', 'You were good {when}. I won\'t say it twice.'],
    seated_well: ['You sat me next to exactly the right person. I owe you.', 'Your dinner {when}: best seat I\'ve had all summer.'],
    seated_badly: ['You sat me next to them. On purpose? Tell me it wasn\'t on purpose.'],
  },
  // the Linden Hill hoops and other things to play with (names for props that are otherwise only scenery)
  props: {
    croquet: { name: 'A croquet hoop', desc: 'White wire, a ball beside it in faded red. The lawn is mown in stripes for it.' },
  },
};
