// The cast's own plans with each other (engine/sim/outings.js as G.outings). See SCHEMA.md, "outings.js".
// Every morning a few people who like each other make a plan: lunch, a sail, drinks, a night at Saint, the end of the wharf.
// At the hour they really go there together, sit at one table (or side by side), and talk; whether or not you're there.
// Afterwards they're a little closer, or, now and then, it goes wrong and they fall out (and later make it up); a romance the
// bible allows moves on, never further than a kiss (and that only offscreen or as a moment you happen to see), then fade to black.
// You hear about it: overheard at the places people gather, from a friend who tells you, on the Now card ("Alix is at Ondine with
// Celeste"), and in what people think of each other. Everything agrees with the cast bible; nothing about Sloane, no secrets, no
// weddings or engagements, no proposals. Lines take {a} {b} (the two, in order), {place}, {what}, {name} (you).
export default {
  // a few a day: plans made at `planAt`, at most `perDay`, `gap` game minutes between two starting, one each a day
  pace: { planAt: 7, perDay: 3, gap: 80, rowGap: 3, chanceGap: 2, feudDays: 3 },
  // what keeps someone from going (their routine at that hour)
  busy: 'work|train|lifeguard|shoot|study|sleep',
  // people who are never out after `curfew` (unless it's their own secret), and clubs that won't have someone
  curfew: { remy: 22 },
  refused: { linden_club: ['dev', 'jules'], linden_tennis: ['dev', 'jules'] }, // the bible: Dev turned down twice, Jules thrown out
  never: { alix: ['dunes_hollow'] }, // their place; she has never gone back

  // the kinds of plan: where (a list: the first that's open and free), when (start between these hours), how long, what they
  // do there; venue: sit at one table and order; away: after a little while they're out on the water until it's over
  kinds: {
    coffee: { places: ['cafe_lila'], hours: [8.5, 10.5], mins: 50, act: 'eat', venue: true, what: 'coffee' },
    lunch: { places: ['ondine', 'linden_club', 'cafe_lila'], hours: [12.5, 13.75], mins: 80, act: 'eat', venue: true, what: 'lunch' },
    pie: { places: ['dots_diner'], hours: [15, 23], mins: 50, act: 'eat', venue: true, what: 'pie at Dot\'s' },
    drinks: { places: ['dune_club_bar'], hours: [17.5, 19.75], mins: 75, act: 'drink', venue: true, adult: true, what: 'drinks' },
    dinner: { places: ['ondine'], hours: [19.75, 21], mins: 100, act: 'eat', venue: true, what: 'dinner' },
    saint: { places: ['saint'], hours: [22.5, 23.5], mins: 140, act: 'dance', adult: true, what: 'a night at Saint' },
    supper: { places: ['dune_kitchen'], hours: [23.5, 24.25], mins: 60, act: 'eat', what: 'a late supper in the kitchen' },
    sail: { places: ['marina'], hours: [13, 16], mins: 150, act: 'sail', away: 20, seasons: ['spring', 'summer'], weather: ['clear', 'heat', 'wind'], what: 'a sail' },
    swim: { places: ['beach'], hours: [13, 16.5], mins: 90, act: 'lounge', seasons: ['summer'], weather: ['clear', 'heat'], what: 'an afternoon on the beach' },
    wharf: { places: ['wharf'], hours: [17, 19], mins: 70, act: 'sit', weather: ['clear', 'heat', 'wind', 'fog'], what: 'the end of the wharf' },
    icecream: { places: ['ice_cream'], hours: [18, 21], mins: 40, act: 'sit', weather: ['clear', 'heat', 'wind'], what: 'ice cream on the wharf' },
    tennis: { places: ['linden_tennis'], hours: [8.5, 11], mins: 70, act: 'play', weather: ['clear', 'heat', 'wind'], what: 'tennis' },
    steps: { places: ['linden_croquet'], hours: [15, 17.5], mins: 60, act: 'stand', weather: ['clear', 'heat', 'wind'], what: 'the clubhouse steps' },
    shopping: { places: ['main_street'], hours: [11, 15.5], mins: 60, act: 'shop', weather: ['clear', 'heat', 'wind', 'fog'], what: 'shopping' },
    tea: { places: ['grand_dune_hall'], hours: [16, 17], mins: 60, act: 'sit', what: 'tea at Grand Dune' },
  },

  // who makes plans with whom, and what they'd do (from the bible and relations.js); w: how often. A group of three or four
  // (the four girls) goes as a group when at least `need` of them are free. Anyone else who likes each other (friendship 35+
  // both ways, not family) now and then too, with a kind that suits them both.
  pairs: [
    { who: ['alix', 'celeste'], kinds: ['lunch', 'steps', 'drinks', 'saint', 'shopping'], w: 4 }, // best friends since six; one table, one long habit
    { who: ['isla', 'harper', 'coco', 'remy'], kinds: ['wharf', 'icecream'], w: 3, need: 3 }, // the four girls always end up at the end of the wharf
    { who: ['theo', 'jules'], kinds: ['sail', 'drinks'], w: 2 }, // old friends
    { who: ['celeste', 'theo'], kinds: ['dinner', 'lunch'], w: 2 }, // the intended
    { who: ['theo', 'alix'], kinds: ['sail', 'swim'], w: 1 }, // old friends; one night she has never mentioned
    { who: ['coco', 'saskia'], kinds: ['coffee', 'shopping', 'saint'], w: 2 }, // roommates
    { who: ['remy', 'saskia'], kinds: ['icecream', 'wharf', 'swim'], w: 3 }, // the swimmer and the model; secret and sweet
    { who: ['coco', 'remy'], kinds: ['icecream', 'coffee'], w: 2 }, // Coco is fierce for her; Remy is gentle back
    { who: ['harper', 'isla'], kinds: ['coffee'], w: 1 },
    { who: ['harper', 'coco'], kinds: ['shopping', 'coffee'], w: 1 }, // allies, the way sisters are
    { who: ['max', 'dev'], kinds: ['swim', 'saint', 'drinks'], w: 2 }, // Max crashes in his cabana; Dev never asks why
    { who: ['max', 'lola'], kinds: ['drinks', 'pie', 'saint'], w: 1 }, // two people who understand running
    { who: ['grant', 'lola'], kinds: ['dinner', 'drinks'], w: 2 }, // kept; she is trying to keep him wanting her
    { who: ['charlie', 'dev'], kinds: ['tennis', 'drinks'], w: 1 }, // Charlie would have voted him in
    { who: ['luke', 'alix'], kinds: ['coffee', 'pie', 'wharf'], w: 1 }, // he's in love with her; she likes him
    { who: ['jules', 'celeste'], kinds: ['drinks', 'lunch'], w: 1 }, // he'd do anything for her; she lets him
    { who: ['tatiana', 'margaret'], kinds: ['tea'], w: 1 }, // Margaret's favourite; she goes when summoned
    { who: ['dex', 'mimi'], kinds: ['saint'], w: 1 }, // the DJ and the girl who dances alone
    { who: ['noor', 'gabriel'], kinds: ['supper'], w: 1 }, // he cooks midnight meals for whichever girl comes into the kitchen
    { who: ['anton', 'saskia'], kinds: ['coffee'], w: 1 }, // photographer and favourite
  ],
  // which kinds suit two people who just like each other, by nature
  suits: { sporty: ['tennis', 'swim'], outdoorsy: ['sail', 'swim', 'wharf'], foodie: ['lunch', 'dinner', 'pie'], party_animal: ['saint', 'drinks'],
    night_owl: ['saint', 'pie'], bookworm: ['coffee'], artistic: ['coffee', 'wharf'], snob: ['lunch', 'dinner'], social_butterfly: ['lunch', 'drinks', 'shopping'],
    vain: ['shopping'], romantic: ['icecream', 'wharf'], kind: ['coffee', 'icecream'], _: ['coffee', 'lunch', 'icecream'] },

  // romances the bible allows to move on by themselves (nobody here is spoken for): how far (`to`: 'crush' | 'kiss' | 'dating'),
  // how much each outing adds, where a kiss can happen (a moment you might see; otherwise it happens offscreen), and whether
  // it is a secret (no rumour unless someone saw). `oneWay`: only the first one's feelings grow (the other's friendship does).
  hearts: [
    { who: ['remy', 'saskia'], to: 'dating', grow: [6, 4], kiss: { places: ['wharf', 'beach', 'ice_cream'], hours: [19.5, 23] }, secret: true }, // she falls for Remy
    { who: ['noor', 'gabriel'], to: 'kiss', grow: [5, 3], kiss: { places: ['dune_kitchen'], hours: [23.5, 25] }, once: true }, // her vice: the wrong men
    { who: ['luke', 'alix'], to: 'crush', grow: [3, 1], oneWay: true, cap: [85, 25] }, // he wrote the poem; she has no idea how much
  ],
  // pairs who can fall out over an outing (`odds` each time), what it's about, and how soon they make it up (days)
  rows: [
    { who: ['alix', 'celeste'], odds: .12, over: ['the window table', 'a dress', 'who Margaret sat beside her', 'Alix being late again'], makeup: [.5, 1.5] },
    { who: ['grant', 'lola'], odds: .16, over: ['the bill', 'where she was last night', 'his patience'], makeup: [1, 2] },
    { who: ['celeste', 'theo'], odds: .1, over: ['the plan', 'where he was all afternoon', 'the seating'], makeup: [.5, 1.5] },
    { who: ['max', 'dev'], odds: .07, over: ['the cabana', 'last night'], makeup: [.5, 1] },
    { who: ['coco', 'saskia'], odds: .06, over: ['a borrowed dress', 'the bathroom mirror'], makeup: [.5, 1.5] },
  ],
  // rivals who meet by chance (in the same room): a cold exchange now and then, and they keep away from each other for a while
  rivals: [['luke', 'jules'], ['harper', 'bianca'], ['isla', 'tatiana'], ['coco', 'madison'], ['luke', 'celeste'], ['margaret', 'dev']],

  // what they say to each other while they're out (back-and-forth, a then b): by kind, and by the two of them (first)
  talk: {
    lunch: [["Is this our table?", "It is now."], ["The crab salad again?", "It's the only thing on the menu that's never let me down."], ["Everyone's looking at us.", "Good."]],
    coffee: [["Too early for anything but coffee.", "Too early for coffee, frankly."], ["Is that your second croissant?", "Third. Don't count."]],
    pie: [["Nobody we know comes here.", "That's the whole point of the place."], ["Cherry or apple?", "Both. It's that kind of day."]],
    drinks: [["One martini.", "One. Absolutely one."], ["What are we drinking to?", "To getting through the week."]],
    dinner: [["You look lovely tonight.", "I look exactly like I did all day. Nobody noticed."], ["Shall we have the oysters?", "We always have the oysters."]],
    saint: [["Dance with me.", "In a minute. Let them all get there first."], ["It's so loud!", "What?"]],
    supper: [["You're still here.", "Someone has to feed the people who come in after a party."], ["What is it?", "Eat first. Then ask."]],
    sail: [["Wind's perfect.", "You always say that."], ["Hand me the line?", "Which one? They're all line."]],
    swim: [["Race you to the second buoy.", "You always win."], ["Sun cream?", "Later. Let me burn a little."]],
    wharf: [["Same as always?", "Same as always."], ["Look at the light on the water.", "Look at the boats coming in."]],
    icecream: [["Strawberry.", "You always get strawberry."], ["It's melting down my wrist.", "That's how you know it's summer."]],
    tennis: [["Your serve.", "My serve."], ["Out!", "That was in by a mile."]],
    steps: [["Who's that with Bianca?", "Nobody important. Yet."], ["Margaret's watching.", "Margaret is always watching."]],
    shopping: [["Is it too much?", "It's exactly enough."], ["Should I?", "You already have."]],
    tea: [["Sit up straight, child.", "Yes, Mrs Vanderhalte."], ["Milk?", "Lemon, please."]],
  },
  talkPairs: {
    'alix|celeste': [["You're late.", "I'm always late. You'd worry if I wasn't."], ["That's my dress.", "It was. It looks better on me."], ["Margaret put me beside her at lunch.", "She put me beside her last week. Keep up."]],
    'celeste|theo': [["Where were you all afternoon?", "On the water. Where I always am."], ["I've made a list for the weekend.", "Of course you have."]],
    'theo|jules': [["Your father called the boathouse.", "Then my father can call the boathouse again."], ["Same time next week?", "If I'm still in the country."]],
    'remy|saskia': [["Do you think anyone saw?", "I don't care if they did."], ["You smell like chlorine.", "You smell like the sea."]],
    'grant|lola': [["You're very quiet tonight.", "I'm listening."], ["Don't order for me.", "I wasn't going to."]],
    'luke|alix': [["I read something you'd like.", "Read it to me, then."], ["You've got ink on your hand.", "I've always got ink on my hand."]],
    'max|dev': [["Thanks for the cabana.", "You don't have to thank me every time."], ["One drink.", "You said that last night."]],
    'coco|saskia': [["You're wearing my top.", "Our top."], ["Anton called again.", "For you or for me?"]],
  },
  // a cold word between rivals who meet, and a row on an outing gone wrong (a then b)
  clash: [["Oh. It's you.", "It's always me, apparently."], ["Don't let me keep you.", "You never have."], ["Lovely to see you.", "You've never lied well."]],
  row: [["You always do this.", "Do what? Say it."], ["I'm not doing this here.", "Then don't."], ["Forget it. Just forget it.", "Fine. Forgotten."]],
  makeup: [["I'm sorry.", "I know. Me too."], ["Truce?", "Truce."]],

  // what a friend tells you (mine: one of the two; heard: someone close to them), now and then, about the last day or two
  told: {
    mine: ["{b} and I had {what} {when}. It was lovely, actually.", "I was out with {b} {when}. {what}. We should all go next time.", "{b} and I did {what} {when}. Don't tell anyone I enjoyed it."],
    heard: ["Did you know {a} and {b} had {what} {when}? Everyone saw.", "{a} was out with {b} {when}. {what}, apparently.", "I saw {a} and {b} at {place} {when}."],
    row: ["{a} and {b} had words {when}. At {place}, of all places.", "Don't mention {b} to {a}. Something happened {when}."],
    rowMine: ["{b} and I aren't speaking. Don't ask.", "I had words with {b} {when}. I don't want to talk about it."],
    makeup: ["{a} and {b} made it up {when}. They always do.", "{a} and {b} are friends again, thank goodness."],
  },
  // overheard: lines.town.overheard.news.<kind> for these, as two people near you talk ({x} {y} the two, {place})
  overheard: {
    outing: [[['a', "I saw {x} and {y} at {place}."], ['b', "Together?"], ['a', "Very together. Laughing at something."]],
      [['a', "{x} and {y} were at {place} again."], ['b', "They're inseparable this summer."]]],
    row: [[['a', "{x} and {y} had a row at {place}."], ['b', "Again?"], ['a', "Again. The waiters didn't know where to look."]]],
  },
  // the Now card, when someone you like is out with someone: "{a} is at {place} with {b}"
  now: { line: '{a} is at {place} with {b}', sub: '{What}', go: 'Go' },
  // what goes round afterwards (a rumour), for a dinner or a night out, a row, a kiss somebody saw
  rumours: {
    dinner: ['{a} and {b} had dinner at Ondine. Just the two of them', '{a} and {b}, a table for two at Ondine'],
    saint: ['{a} and {b} were at Saint until all hours', '{a} danced with {b} at Saint all night'],
    row: ['{a} and {b} had a row at {place}', 'Something happened between {a} and {b} at {place}'],
    kiss: ['Somebody saw {a} kiss {b} at {place}', '{a} and {b}. At {place}. Somebody saw'],
  },
  // what they're doing now (the cast card, who's this): lines.nature.mind.outing
  mind: 'Out with {who} at {place}',
  // what you think when you happen to see a kiss (the inner voice), then you look away: fade to black
  seenKiss: ['{a} and {b}. You look away, smiling, and let them have it.', 'Oh. {a} and {b}. You find something very interesting to look at in the other direction.'],
};
