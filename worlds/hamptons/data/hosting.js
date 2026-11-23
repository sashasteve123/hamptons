// Throwing your own: the kinds of party you can give at home, what they cost, what goes with them, and what's said
// before, during and after. Read by engine/sim/host.js and engine/ui/skills.js (see SCHEMA.md, "Hosting").
//
// kinds: id, n (name), desc, hours (start times offered), mins (how long it runs), dress (what guests wear: an
//        occasion), where ('in' the house, 'garden' on the lawn outside the door, 'pool' by water near the door),
//        seasons, music (the style that suits it best), food (true: it's a meal, and the food matters most),
//        seated (guests sit down to eat at the dining table), dance (the floor fills later), cake (a birthday).
//        phases: [[minutes after the start, what everyone's doing]]: arrive, mingle, dinner, dance, swim, lunch, cake.
//        holiday kinds have `holiday: season` and are offered only then.
export default {
  kinds: [
    { id: 'dinner', n: 'A dinner party', desc: 'A long table, candles, something you made yourself. Six is perfect; ten is a risk.', hours: [19.5, 20], mins: 240, dress: 'night', where: 'in', music: 'jazz', food: true, seated: true,
      phases: [[0, 'arrive'], [45, 'dinner'], [165, 'mingle']], guests: [3, 10] },
    { id: 'cocktails', n: 'A cocktail party', desc: 'Drinks at seven, everyone standing, the doors open to the sea.', hours: [18.5, 19, 20], mins: 210, dress: 'night', where: 'in', music: 'jazz',
      phases: [[0, 'arrive'], [30, 'mingle']], guests: [4, 16] },
    { id: 'dance', n: 'A dance', desc: 'Roll up the rugs. A proper dance, late, the music loud enough for the neighbours.', hours: [21, 22], mins: 300, dress: 'formal', where: 'in', music: 'disco', dance: true,
      phases: [[0, 'arrive'], [35, 'dance'], [210, 'mingle']], guests: [5, 16] },
    { id: 'birthday', n: 'A birthday party', desc: 'Somebody\'s birthday: candles on a cake, everyone singing, nobody quite in tune.', hours: [19, 20], mins: 240, dress: 'night', where: 'in', music: 'disco', cake: true,
      phases: [[0, 'arrive'], [30, 'mingle'], [80, 'cake'], [110, 'dance']], guests: [3, 14] },
    { id: 'pool', n: 'A pool party', desc: 'Swimsuits, floats, rosé in the shade, and someone always pushed in.', hours: [12.5, 13.5], mins: 270, dress: 'beach', where: 'pool', music: 'balearic', seasons: ['summer', 'spring'],
      phases: [[0, 'arrive'], [25, 'swim']], guests: [4, 14] },
    { id: 'lunch', n: 'A garden lunch', desc: 'Blankets on the lawn, a hamper, white wine in the shade: a long afternoon that turns into evening.', hours: [12.5, 13], mins: 210, dress: 'day', where: 'garden', music: 'piano', food: true, seated: true, seasons: ['spring', 'summer', 'autumn'],
      phases: [[0, 'arrive'], [30, 'lunch'], [150, 'mingle']], guests: [3, 10] },
    // the holidays, each in its own season
    { id: 'midsummer', holiday: 'summer', n: 'A midsummer party', desc: 'The longest light of the year, lanterns, flowers in everyone\'s hair.', hours: [19, 20], mins: 270, dress: 'night', where: 'in', music: 'balearic', dance: true,
      phases: [[0, 'arrive'], [30, 'mingle'], [120, 'dance']], guests: [4, 16] },
    { id: 'harvest', holiday: 'autumn', n: 'A harvest supper', desc: 'Corn from the Dunn farm, apple pie, the first fire of the year.', hours: [19, 19.5], mins: 240, dress: 'night', where: 'in', music: 'ballad', food: true, seated: true,
      phases: [[0, 'arrive'], [40, 'dinner'], [160, 'mingle']], guests: [3, 10] },
    { id: 'christmas', holiday: 'winter', n: 'A Christmas party', desc: 'Candles, carols on the piano, snow on the dunes if you\'re lucky.', hours: [19, 20], mins: 270, dress: 'formal', where: 'in', music: 'waltz', dance: true,
      phases: [[0, 'arrive'], [30, 'mingle'], [150, 'dance']], guests: [4, 16] },
    { id: 'easter', holiday: 'spring', n: 'An Easter lunch', desc: 'Lilies on the table, lamb, the first warm day.', hours: [12.5, 13], mins: 210, dress: 'day', where: 'in', music: 'piano', food: true, seated: true,
      phases: [[0, 'arrive'], [30, 'lunch'], [150, 'mingle']], guests: [3, 10] },
  ],
  // how the cast answer your card, in their own voices (anyone else answers with lines.yes / lines.no)
  rsvp: {
    alix: { yes: 'Yes. Obviously yes. I\'ll be late, but I\'ll be there.', no: 'Darling, I can\'t. I\'m so sorry. Kiss everyone for me.' },
    celeste: { yes: 'I\'ll be there at the hour. Exactly the hour. Seat me where I can see the door.', no: 'I have a prior engagement. You\'ll survive.' },
    harper: { yes: 'Yes. It\'s in the planner. In ink.', no: 'I can\'t. I have a brief due. I always have a brief due.' },
    isla: { yes: 'Yes! I\'ll bring flowers. Or a sketch. Probably flowers.', no: 'I can\'t, I\'m sorry. Rehearsal. Forgive me?' },
    tatiana: { yes: 'I will come. I will not eat very much. Thank you.', no: 'I have class early. Perhaps another time.' },
    coco: { yes: 'Obviously. Who else is coming? Tell me everything. Actually don\'t.', no: 'Can\'t, babe. Shoot. Kill me.' },
    remy: { yes: 'I\'d love to. I have to be home by midnight, is that okay?', no: 'My parents… I can\'t. I\'m really sorry.' },
    saskia: { yes: 'Ja, of course. I\'ll come barefoot.', no: 'I\'m on a shoot that day. Have fun without me, okay?' },
    lola: { yes: 'A party? I mean, yes. Yes. What does one wear?', no: 'Grant has plans. Grant always has plans.' },
    theo: { yes: 'Yeah. Definitely. I\'ll bring something. Wine? Wine.', no: 'Oh man, I can\'t. I think. Can I? No. I can\'t.' },
    jules: { yes: 'I\'ll come. I always come. Ask anyone.', no: 'I\'m otherwise engaged. Tragically.' },
    luke: { yes: 'Sure. I\'ll be the one in the corner, taking notes.', no: 'Can\'t. Deadline. The column waits for no one.' },
    charlie: { yes: 'Delighted to accept. I\'ll bring a bottle of something decent.', no: 'I\'m afraid I\'m committed elsewhere. My apologies.' },
    dev: { yes: 'I\'ll be there. Thank you for thinking of me.', no: 'I can\'t make it. The next one, I promise.' },
    max: { yes: 'Will there be drinks? Kidding. I\'m coming.', no: 'Can\'t. I\'m on at Saint. Come after?' },
    grant: { yes: 'We\'ll come. Lola\'s been restless.', no: 'Not that night. Thank you, though.' },
  },
  // the music you put on (styles from data/sound.js)
  music: [['jazz', 'Jazz, low'], ['piano', 'Piano'], ['ballad', 'Old ballads'], ['waltz', 'Waltzes'], ['disco', 'Disco'], ['house', 'House, loud'], ['balearic', 'Balearic, sunset'], ['nocturne', 'Nocturnes']],
  danceable: ['disco', 'house', 'balearic', 'waltz'],
  // food: cook it yourself (anything you make in the kitchen that day can be set out for it), or have it brought in
  food: { cook: 'I\'ll cook', caterers: 'Caterers', none: 'Nothing to eat' }, catererPerGuest: 85, catererQuality: 0.72,
  drinks: [['cart', 'The bar cart', 0, 0.45], ['champagne', 'Cases of champagne', 380, 0.72], ['bartender', 'A bartender from the Dune Club', 650, 0.9]],
  decor: [['lights', 'String lights', 140], ['flowers', 'Flowers from the cart', 180], ['candles', 'Candles everywhere', 60]],
  // what's said
  lines: {
    sent: ['A boy on a bicycle takes the cards round, one by one.', 'Stiff white cards, your hand on every one. The housekeeper takes them out with the post.'],
    card: '{what}, {when}, at {where}. {more}Do come.\n— {name}',
    yes: ['Yes! Of course yes. What do I wear?', 'I\'ll be there. I\'ll bring something.', 'Wouldn\'t miss it.', 'Count me in. Who else is coming? Don\'t tell me.'],
    no: ['I can\'t, darling. Another time?', 'I wish I could. Forgive me.', 'Not this time. Have a wonderful night.', 'I\'m spoken for that night. Rain check?'],
    rivalYes: ['I\'ll come. Somebody has to.', 'How could I say no.'],
    reminder: ['Your {what} is in an hour.', 'An hour until your guests come.'],
    notHome: 'Your {what} starts at {time}, and you\'re not at home.',
    cookNudge: 'Your {what} is tonight. The kitchen. Something has to come out of it.',
    arrive: ['Darling. Look at this place.', 'I brought wine. Don\'t look at the label.', 'Am I early? I\'m never early.', 'You\'ve outdone yourself, {name}.', 'Everyone\'s talking about this already.', 'I came straight from the beach. Is that a crime?'],
    food: { good: ['Who made this? Tell me it was you.', 'I\'m having seconds. Don\'t look.', 'This is better than Ondine.', '{name}, the recipe. Now.'], ok: ['Mm. Lovely.', 'This is nice.', 'Delicious, darling.'], bad: ['It\'s… brave.', 'Is it meant to be crunchy?', 'I had a big lunch.'], none: ['Is there… food?', 'I could eat. I\'m just saying.'] },
    drinks: { good: ['Who is your bartender? I\'m stealing him.', 'This is a very dangerous drink.'], bad: ['Is it always warm, the wine?'] },
    music: { good: ['Oh, I love this one.', 'Turn it up.'], bad: ['Is this the right music for this?'] },
    decor: ['The lights! Look at the lights.', 'Where did you get all these flowers?', 'It\'s like a film in here.'],
    toast: {
      good: ['To all of you. To this summer. May it never, ever end.', 'To old friends, new trouble, and the sea out there. Drink.', 'Everyone I love is in this room. Almost everyone. Drink before I cry.'],
      ok: ['To… well. To us. Cheers.', 'I had something written down. Never mind: cheers!'],
      heard: ['Hear, hear!', 'To the host!', 'Cheers, darling.'],
    },
    cake: ['Happy birthday to you…', 'Make a wish! Don\'t tell us.', 'Speech! Speech!'],
    leave: ['Thank you, darling. Really.', 'That was perfect.', 'Same time next week?', 'I\'m stealing a bottle. Goodnight!'],
    leaveBad: ['Well. Goodnight.', 'I should go. Early start.'],
    hostGone: 'Your guests waited, and you never came home.',
    // the verdict, by how it went: flop, fine, lovely, triumph
    verdict: {
      flop: ['It never quite caught. People left early, politely, which is worse.', 'A quiet room, a long table, too much silence.'],
      fine: ['A pleasant evening. Nobody will remember it, and nobody will hold it against you.', 'Nice. Perfectly nice. The kind of party people describe as nice.'],
      lovely: ['A lovely night. People stayed later than they meant to, which is the only review that counts.', 'Warm, easy, lit up: the kind of night people try to repeat.'],
      triumph: ['The party of the summer. By morning half the East End will say they were there.', 'A triumph. People will be talking about it until Labor Day, and some of them will lie about having come.'],
    },
    // the gossip it becomes (about you; everyone who came knows it)
    gossip: {
      flop: ['{name}\'s {what} was a disaster. Half the guests left before ten', 'Nobody ate at {name}\'s {what}. Nobody'],
      fine: ['{name} gave a {what}. It was nice, apparently', '{name} had people over for {what}'],
      lovely: ['{name}\'s {what} went on until two. Everyone stayed', 'You should have been at {name}\'s {what}'],
      triumph: ['{name} gave the {what} of the summer', 'Everyone who matters was at {name}\'s {what}. Were you?'],
      noshow: ['{name} threw a {what} and never came home for it'],
      scene: ['There was a scene at {name}\'s {what}'],
    },
    thanks: ['Thank you for last night. I haven\'t stopped thinking about the {best}.', 'Last night was perfect. You must do it again. You must invite me.', 'My head hurts and it\'s all your fault. Thank you.'],
    // a reputation as a host, by score (0..100)
    rep: [[0, 'Unknown as a host'], [5, 'Gives the odd party'], [20, 'A good hostess'], [42, 'Known for her parties'], [68, 'The East End\'s hostess'], [90, 'Legendary']],
    repM: [[0, 'Unknown as a host'], [5, 'Gives the odd party'], [20, 'A good host'], [42, 'Known for his parties'], [68, 'The East End\'s host'], [90, 'Legendary']],
  },
};
