// COZY: homes that are lived in, slow evenings, and the needs asked after kindly. Read by engine/game.js (the COZY block).
//
// dress: what the engine leaves about in a lived-in home (render/furniture.js livedIn): throws over sofas and armchairs,
//   a tea tray or candles or a half-done jigsaw on the coffee table, a cup of tea or garden flowers on a side table, a
//   stack of novels by the bed, slippers kicked off. Every home is dressed the same way every time (seeded by the home and
//   the piece). A home is left exactly as written if its id is in `off`, if it says `livedIn: false`, or if it's a venue;
//   a single piece says `livedIn: false` to be left alone. `rate` (default 1) makes the touches rarer (<1) or commoner.
//   throws / slippers: the colours to choose from; table / side / night: what may be left on a coffee table, a side table,
//   a nightstand.
// acts: the cozy things to do with what's there, in the house's own voice. {name} is you, {who} whoever's with you.
//   curl (a sofa, a chaise or an armchair with a throw), candles (light them / blow them out: every candle in the room),
//   tea (the kettle: you keep a cup in your hands a while; it takes the place of the kitchen's own "Put the kettle on"),
//   pour (a cup from the pot on a tea tray), jigsaw, book (a book someone left open).
// comfort: a line the first time each evening you settle by a lamp, a fire, candles, or with a cup of tea (sitting or lying
//   in a room there gives a little warmth to Joy, and a little rest, for as long as you stay).
// needs: kinder words for a need running low, shown at most once every `needsEvery` minutes for each.
export default {
  dress: {
    off: ['motel'],
    throws: ['#c8785a', '#d8b88e', '#8a9a7a', '#c89aa0', '#7a8aa8', '#e4d2b2', '#a8664e', '#b8a0c0'],
    slippers: ['#e8d8c8', '#c8a0a8', '#a8b8c8', '#d8c0a0'],
    table: ['tea', 'candles', 'jigsaw', 'candles', 'tea', 'open_book'],
    side: [['teacup', 'book'], ['candles', 'book'], ['cut_flowers', 'book'], ['mug', 'open_book']],
    night: [['books_stack'], ['teacup'], ['cut_flowers'], ['candles'], ['open_book']],
  },
  names: { coffee_table: 'The coffee table', side_table: 'A side table', nightstand: 'The nightstand' },
  descs: {
    tea: 'A tea tray someone set down and came back to twice.', candles: 'Candles burned down to different heights, as candles do in a house that uses them.',
    jigsaw: 'A jigsaw of a harbour, the sky done, the sea in pieces.', open_book: 'A book left open face down, to keep the place.',
    teacup: 'A cup of tea, gone cold an hour ago.', mug: 'A mug with a spoon left in it.', cut_flowers: 'Flowers from the garden in a jam jar.', books_stack: 'Three novels on the go at once.',
  },
  acts: {
    curl: { t: 'Curl up under the throw', on: ['sofa', 'chaise', 'armchair'], time: 40, mood: 7, energy: 8,
      say: ['You tuck your feet under you and pull the throw up to your chin. Nothing needs you for a while.', 'Wool, a cushion at your back, the house making its small noises. You could stay all afternoon.'],
      evening: ['The lamp, the throw, the dark at the windows. Somewhere a clock ticks, unhurried, on your side.', 'You pull the throw round you and watch the lamplight settle on everything. The evening can take as long as it likes.'] },
    candles: { light: 'Light the candles', out: 'Blow out the candles',
      sayLight: ['One match, three wicks. The room leans in toward them.', 'You light them one by one. The room goes gold at the edges.'],
      sayOut: ['A breath, a curl of smoke, the smell of a birthday.', 'You pinch them out. The dark comes back in, softly.'],
      day: ['In daylight they hardly show. You light them anyway: it\'s that kind of day.'] },
    tea: { t: 'Put the kettle on', on: ['stove', 'counter'], replaces: 'Put the kettle on', time: 10, mood: 4, energy: 5, cup: 'A cup of tea', mins: 50,
      say: ['The kettle sings. You carry the cup with both hands, the way you did as a child.', 'Tea, strong, a little milk. You take it with you.', 'The best part is the waiting: the kettle ticking as it heats, the cup warm already.'] },
    pour: { t: 'Pour a cup from the pot', say: ['Still warm. Whoever made it made enough for two.', 'The pot is heavier than it looks, and the tea is just right.'] },
    jigsaw: { t: 'Find a few more pieces', time: 30, mood: 5, f: 3,
      say: ['Twenty minutes and four pieces of sea. It is absurdly satisfying.', 'You find the corner everyone else gave up on.'],
      with: ['You and {who} bend over the jigsaw, knees touching, arguing gently about the sky.', '{who} hands you the piece you were looking for without a word. You finish the lighthouse together.'] },
    book: { t: 'Read where someone left off', time: 30, mood: 5, say: ['Somebody else\'s place in somebody else\'s book. You read on, and find you mind what happens.', 'You read a chapter, then put it back exactly as it was, spine up, keeping the place.'] },
  },
  comfort: {
    lamp: ['The lamp makes a small warm room inside the room.', 'Lamplight on your hands, on the arm of the chair. This is the good part of the day.'],
    fire: ['The fire settles. You stretch your feet toward it and stop thinking about anything at all.', 'Firelight, and the smell of woodsmoke in your hair. Stay.'],
    candles: ['Candlelight is kinder than any other kind. You let it be kind.', 'The candles lean when you breathe. The evening slows to their pace.'],
    tea: ['Both hands round the cup. The world can wait for the end of it.', 'Tea, and nowhere to be.'],
  },
  needsEvery: 480,
  needs: {
    food: ['{name} could eat, whenever suits. The kitchen is always open.', 'Something to eat would be lovely, when you\'re ready.'],
    sleep: ['{name} is getting sleepy. A nap on any bed or sofa, whenever you like.', 'An early night would be no bad thing.'],
    fresh: ['A bath would be lovely, when there\'s a moment.', 'A long shower, or the sea, whenever you like.'],
    joy: ['{name} could use a little kindness: a friend, a song, something sweet.', 'Something nice for yourself, perhaps: the beach, a dance, a slow cup of tea.'],
  },
};
