// PURPOSE (world.moments): spontaneous moments. Read by engine/sim/moments.js (G.moments), drawn by engine/render/moments.js;
// see SCHEMA.md, "moments.js". Little surprises through the day, rare enough to delight, each where it makes sense.
// A moment: `id`, `kind` (how the engine stages it: wave, shower, truck, lost, sighting, kite, busker, rainbow, hat, party),
// where (`zones`: the map's zone names, `places`, `notAt`), when (`hours`, `seasons`, `days`, `weather`), `every` (days before it
// can come again), `chance`, who is in it (`star`, `photographer`, `owner`, `busker`: ids, the first free one; `groups` for a
// party: `who`, `what`, `call`, `grad`; `things` for something lost: `id`, `n`, `owner`, `whose`, `bagName`, `desc`, `thanks`,
// `handed`, `f`), the words (`notice` in your head, `call`/`cry`/`song` said aloud, `title` and `text` of the choice), and
// `choices`: `t`, `act` (the kind's own: join, wave, shelter, dance, buy, all, keep, hand, photo, leave, tell, climb, branch,
// coins, request, look, point, wish, chase, call), and what it does: `mood`, `food`, `energy`, `money` (`each`: for everyone
// near), `f` (with whoever it's about), `fEach`, `rep` (the town's view), `skill` [id, practice], `item` (into your bag),
// `rumour`, `memory`, `say` (`sayBy`), `emote`, `line` (your thought after), `diary`, `mins`; for climb/chase, `yes` / `no`.
// {name} you, {who} whoever it's about ({they} {them} {their}), {owner} {thing} {honour} {what} {price}.
// No Sloane, no pets, no weddings (a birthday or a graduation on the green), real money.
const WARM = ['summer', 'spring'];

export default {
  pace: { gap: 160, perDay: 3, check: 4, chance: .14 },
  near: 12,
  words: { inBag: 'In your bag', broke: 'Not enough in your purse for that.', pickHint: 'Pick it up', talk: 'Talk', go: 'Go',
    giveBack: ['I found this. Is it yours?'], thanks: ['Oh! I thought it was gone for ever.'], nowFound: 'Give {who} back {thing}',
    handed: ['Someone handed in my {thing}. They said it was you. Thank you.'], diaryFound: ['Gave {who} back {thing}. {who} looked at me like I\'d brought back a summer.'] },
  list: [
    { id: 'wave', kind: 'wave', outdoor: false, places: ['cafe_lila', 'le_bleu', 'ice_cream', 'wharf', 'dots_diner', 'linden_club', 'dune_club_bar'], hours: [9, 21], every: 2, need: 25,
      call: ['{name}! Over here!', '{name}! Come and sit!', 'Psst. {name}. Here.'],
      title: '{who} is waving', text: 'From a table, {who} waves you over, and pats the empty chair.',
      choices: [
        { t: 'Go and sit with {them}', act: 'join', f: 4, mood: 4, diary: '{who} waved me over and I sat. The best kind of plan is no plan.' },
        { t: 'Wave back and walk on', act: 'wave', f: 1, say: ['Next time, then!'], emote: 'note' },
        { t: 'Pretend you didn\'t see', act: 'leave', f: -2, line: ['You look the other way. You feel {them} watching you go.'] } ] },
    { id: 'shower', kind: 'shower', seasons: WARM, hours: [11, 18], weather: ['clear', 'heat'], every: 3, hours2: .45, rain: .62,
      notice: ['The sky goes the colour of a bruise. A fat drop lands on your arm. Then another.'], cry: ['It\'s pouring!', 'Run!', 'Oh, my hair!'],
      title: 'A summer shower', text: 'It comes down all at once, warm and loud. Everyone is running for the awnings.',
      choices: [
        { t: 'Run for the nearest awning', act: 'shelter', f: 3, mood: 3, say: ['Squeeze in, there\'s room. Isn\'t it wonderful?', 'Five minutes and it\'ll be gone. Stay.'], line: ['Shoulder to shoulder under the awning, laughing at nothing, the street steaming.'], diary: 'Got caught in the rain and sheltered under an awning with {who}.' },
        { t: 'Dance in the rain', act: 'dance', mood: 10, wet: 1, rep: { wild: .5, heart: .3 }, skill: ['dancing', 1], line: ['Soaked to the skin, and you don\'t care. Someone under an awning is clapping.'], diary: 'Danced in a summer shower. Soaked. Happy.' },
        { t: 'Walk on and get soaked', act: 'leave', mood: 2, wet: 1, line: ['Drenched. Warm rain, cold drips down your neck. It\'s almost nice.'] } ] },
    { id: 'rainbow', kind: 'rainbow', hours: [8, 19.5], every: 2, washed: .18, chance: .8,
      notice: ['The rain has gone over. Behind you, the light is doing something extraordinary.'],
      title: 'A double rainbow', text: 'Two of them, one inside the other, over the whole East End. People have stopped in the street.',
      choices: [
        { t: 'Stand and look', act: 'look', mood: 7, line: ['You stand there until it fades. Nobody hurries you.'], diary: 'A double rainbow after the rain. I stood and looked until it went.' },
        { t: 'Point it out to {who}', act: 'point', if: 1, f: 3, mood: 5, say: ['Oh! Oh, look at it. Two!', 'I\'ve never seen a double one. Have you? Of course you have.'], diary: 'Showed {who} a double rainbow. We both went quiet.' },
        { t: 'Make a wish', act: 'wish', mood: 6, line: ['You make a wish. You won\'t say what. That\'s the rule.'] } ] },
    { id: 'truck', kind: 'truck', zones: ['Main Street', 'Front Street', 'The square', 'Dune Road', 'Further Lane'], seasons: ['summer'], hours: [12, 19.5], weather: ['clear', 'heat'], every: 2,
      notice: ['Somewhere a tinny little tune is playing. The ice-cream van.'],
      title: 'The ice-cream van', text: 'It pulls up at the kerb with its tune going, the hatch open and a cone on the roof.',
      choices: [
        { t: 'An ice cream ({price})', act: 'buy', money: 4, food: 10, mood: 6, line: ['Strawberry, with a flake. It drips down your wrist at once.'], diary: 'Ran after the ice-cream van like I was nine. Strawberry.' },
        { t: 'Ice creams for everyone here ({price})', act: 'all', money: 4, each: 1, if: 1, food: 8, mood: 8, fEach: 3, rep: { generous: .6 }, line: ['Everyone with a cone, everyone sticky, everyone grinning.'], diary: 'Bought ice creams for everyone. The van played its tune twice, for us.' },
        { t: 'Let it go by', act: 'leave', line: ['The tune fades down the street. You can still hear it a block away.'] } ] },
    { id: 'lost', kind: 'lost', zones: ['Main Street', 'Front Street', 'The square', 'The Green', 'Main Beach', 'The Long Wharf', 'Dune Road'], hours: [8, 19], every: 3,
      notice: ['Something on the ground glints as you pass.'],
      things: [
        { id: 'pearl', n: 'a pearl earring', owner: 'celeste', whose: 'A single pearl drop on a gold hook. Only one person on the East End wears pearls on a weekday.', f: 8, thanks: ['My earring. My mother\'s, actually. Thank you. I mean it.'] },
        { id: 'lighter', n: 'a silver lighter', owner: 'jules', whose: 'Heavy silver, engraved J.M. It\'s still warm from somebody\'s pocket. Everyone knows whose it is.', f: 7, thanks: ['My lighter. I\'d have been unbearable without it. More unbearable.'] },
        { id: 'signet', n: 'a signet ring', owner: 'charlie', whose: 'Gold, worn smooth, the Ashby crest on it. It must have slipped off a cold finger.', f: 8, thanks: ['Grandfather\'s ring. Good heavens. I owe you a very great deal.'] },
        { id: 'anchor', n: 'a little gold anchor on a chain', owner: 'remy', whose: 'A tiny anchor on a thin chain, the clasp broken. Remy wears one just like it.', f: 8, thanks: ['My anchor! Dad gave it to me. Oh, I could cry. I\'m going to cry.'] },
        { id: 'bee', n: 'a hair clip with a seed-pearl bee', owner: 'alix', whose: 'A gold clip, a little bee in seed pearls. You\'ve seen it in somebody\'s honey-coloured hair.', f: 6, thanks: ['My bee! I lose everything. You find everything. We\'re a team.'] },
        { id: 'pick', n: 'a tortoiseshell guitar pick', owner: 'max', whose: 'A worn guitar pick with "MD" scratched into it. Lucky, it says on the back.', f: 5, thanks: ['My lucky pick! No wonder last night went like that.'] },
        { id: 'glasses', n: 'a pair of reading glasses', owner: 'henrietta', whose: 'Tortoiseshell reading glasses, folded, a bookmark tucked in the arm. Page 212.', f: 6, thanks: ['My glasses! I\'ve been reading the same page all morning without them. Well. As usual.'] } ],
      choices: [
        { t: 'Keep it safe and give it back', act: 'keep', line: ['You tuck it safely away. {owner} will want it back.'] },
        { t: 'Hand it in at the soda fountain', act: 'hand', line: ['Eli at the soda fountain knows everybody. He\'ll see it home.'] },
        { t: 'Leave it where it is', act: 'leave', line: ['Not yours to take. You leave it glinting.'] } ] },
    { id: 'sighting', kind: 'sighting', zones: ['Main Beach'], seasons: ['summer'], hours: [11, 17], weather: ['clear', 'heat'], every: 5, star: ['julian'], photographer: ['reggie'],
      notice: ['Under a striped parasol, a man in dark glasses pretending very hard not to be looked at. Julian Cole. The Julian Cole.'],
      title: 'Julian Cole, on the beach', text: 'The film star, in dark glasses under a parasol, with a script he isn\'t reading. Reggie the photographer is pretending to photograph the sea.',
      choices: [
        { t: 'Ask him for a photograph', act: 'photo', mood: 7, rep: { glam: .6 }, f: 2, say: ['Of course. Left side. Always the left side.'], item: { id: 'polaroid', name: 'A Polaroid with Julian Cole', desc: 'His left side, your grin. Reggie took it.' }, diary: 'Had my picture taken with Julian Cole. His left side, he insisted.' },
        { t: 'Leave him in peace', act: 'leave', rep: { kind: .5 }, f: 4, memory: 'kept', say: ['Thank you. You\'re the only person on this beach who didn\'t ask.'], emote: 'heart', line: ['He tips his dark glasses at you as you pass. A real smile, briefly.'], diary: 'Left Julian Cole alone on the beach. He thanked me for it.' },
        { t: 'Tell everyone he\'s here', act: 'tell', rep: { gossip: .7 }, f: -4, rumour: 'Julian Cole is hiding on Main Beach under a striped parasol. {name} saw him.', say: ['And that\'s my afternoon over.'], line: ['Within ten minutes there\'s a small crowd round the parasol. Julian puts his script over his face.'] } ] },
    { id: 'kite', kind: 'kite', zones: ['The Green', 'The meadow', 'Linden Hill', 'The Springs', 'The square'], seasons: WARM, hours: [10, 18.5], notWeather: ['rain', 'storm'], every: 4, wind: .1, owner: ['milo', 'poppy', 'piper', 'jonah', 'madison'],
      notice: ['A bright kite, tangled in the top of a tree, its tail flapping. Someone underneath is looking up at it.'], cry: ['Oh, no. No, no, no.', 'It was flying so well!', 'Of all the trees.'],
      title: 'A kite in a tree', text: '{who}\'s kite has gone straight into the top of a tree, and the string has snapped.',
      choices: [
        { t: 'Climb up and get it', act: 'climb', skill: ['fitness', 1],
          yes: { mood: 7, f: 6, say: ['You got it! You actually got it!', 'You\'re part monkey. I mean that kindly.'], emote: 'heart', line: ['You come down with leaves in your hair and the kite under your arm, a hero.'], diary: 'Climbed a tree for {who}\'s kite. Got it. Leaves in my hair all afternoon.' },
          no: { mood: -2, f: 3, say: ['Are you all right? Here, I\'ll get a stick. Thank you for trying!'], line: ['A branch gives, and you slide down with a graze and some dignity missing. {who} gets the kite down with a stick.'], diary: 'Fell out of a tree trying to save {who}\'s kite. {They} got it down with a stick.' } },
        { t: 'Find a long branch and hook it down', act: 'branch', f: 4, mood: 4, say: ['Brilliant. Why didn\'t I think of that?'], line: ['A long branch, a careful hook, and the kite comes down in a shower of leaves.'] },
        { t: 'Leave them to it', act: 'leave', line: ['You leave {who} looking up at the tree. It\'s not your kite.'] } ] },
    { id: 'busker', kind: 'busker', zones: ['Main Street', 'Front Street', 'The square', 'The Long Wharf'], hours: [10.5, 20.5], notWeather: ['rain', 'storm', 'snow'], every: 2, busker: ['kai', 'jonah', 'mimi', 'felix'],
      notice: ['Guitar on the street. Someone is busking by the shopfronts, an open case at their feet.'], song: ['♪ Summer, don\'t you leave me now… ♪', '♪ Out past the breakers, where the water\'s blue… ♪', '♪ Oh, Montauk, oh, the lighthouse light… ♪'],
      title: 'A busker on the street', text: '{who}, with a guitar, playing for whoever stops. A few coins in the open case.',
      choices: [
        { t: 'Drop a few dollars in ({price})', act: 'coins', money: 3, mood: 3, f: 3, say: ['Thank you kindly.'], emote: 'note' },
        { t: 'Request a song ({price})', act: 'request', money: 10, mood: 8, f: 5, say: ['One for you, then.', 'This one\'s for {name}.'], line: ['{who} plays your song. A few people stop. Someone hums along.'], diary: 'Asked {who} for a song on the street. {They} played it like it was {their} own.' },
        { t: 'Dance to it', act: 'dance', mood: 7, rep: { wild: .4, glam: .2 }, skill: ['dancing', 1], f: 3, say: ['Now that\'s an audience!'], line: ['You dance on the pavement. A few people clap. One joins in.'] },
        { t: 'Walk on', act: 'leave', line: ['The song follows you down the street for a while.'] } ] },
    { id: 'hat', kind: 'hat', zones: ['Main Beach', 'The dunes'], seasons: WARM, hours: [11, 18], notWeather: ['rain', 'storm'], every: 3, owner: ['henrietta', 'cordelia', 'blythe', 'piper'],
      notice: ['A gust off the sea, and somebody\'s straw hat is away down the beach, bowling along on its brim.'], cry: ['My hat!', 'Oh! Stop it! Somebody!', 'Not my good hat!'],
      title: 'A hat, blowing away', text: '{who}\'s straw hat is cartwheeling down the beach, ribbons flying, {who} after it.',
      choices: [
        { t: 'Run after it', act: 'chase', skill: ['fitness', 1],
          yes: { mood: 6, f: 6, say: ['You caught it! Oh, you darling. You absolute darling.', 'My hat! My hero.'], emote: 'heart', line: ['You catch it at the water\'s edge, just as a wave reaches for it.'], diary: 'Chased {who}\'s hat down the beach and caught it at the edge of the sea.' },
          no: { mood: 1, f: 2, say: ['Never mind! It was a silly hat. Thank you for trying!'], line: ['The sea takes it first. {who} laughs, which is the best anyone could do.'] } },
        { t: 'Shout to the people further down', act: 'call', f: 2, say: ['Thank you! Got it, look, they\'ve got it!'], line: ['Somebody further down the sand stamps on the brim. Saved, flatter.'] },
        { t: 'Let it go', act: 'leave', line: ['The hat bowls on, all the way to the water.'] } ] },
    { id: 'party', kind: 'party', zones: ['The Green'], hours: [13, 18], days: ['sat', 'sun', 'fri'], weather: ['clear', 'heat'], every: 4,
      groups: [
        { what: 'a graduation', grad: true, who: ['madison', 'pamela', 'dlin'], photographer: ['reggie'], call: ['Everyone, squeeze in! Madison in the middle, mortarboard straight!'] },
        { what: 'a birthday', who: ['ada', 'walt', 'ellen', 'lacey'], photographer: [], call: ['Gran, look this way! No, at the camera. The camera!'] },
        { what: 'a birthday, her thirty-ninth, again', who: ['cordelia', 'poppy', 'piper', 'blythe'], photographer: ['reggie'], call: ['Thirty-nine, darlings! Again! Smile!'] } ],
      notice: ['On the green: balloons, a table with a cake on it, and a family arranging itself for a photograph.'],
      title: 'A party on the green', text: 'It\'s {what}: balloons, a cake, everyone squinting into the sun while somebody tries to get them all in the picture.',
      choices: [
        { t: 'Offer to take it, so everyone\'s in', act: 'photo', fEach: 4, mood: 6, rep: { kind: .5 }, say: ['Would you? Oh, thank you! Everyone, say cheese!'], line: ['Click. Everybody in it, nobody\'s eyes shut. They cheer.'], diary: 'Took a photograph for strangers on the green. {honour} in the middle, everybody smiling.' },
        { t: 'Wish them many happy returns', act: 'wish', fEach: 2, mood: 3, say: ['Thank you! Have some cake!', 'Isn\'t it a day for it?'], food: 4 },
        { t: 'Slip past behind the camera', act: 'leave', line: ['You duck past behind the camera. Somebody\'s photograph will have a blur of you in it.'] } ] },
  ],
};
