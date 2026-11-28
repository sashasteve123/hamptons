// Friendship with depth (engine/sim/friends.js, the pictures in engine/ui/friends.js): stages, the things only friends do
// together, inside jokes that come back, a friend who covers for you, a friend who's hurt, and making up. See SCHEMA.md.
// {who} the friend, {name} you, {they} {them} {their} theirs, {joke} the inside joke's words, {night} a night out, {other}.
export default {
  stages: ['', 'acquaintances', 'friends', 'close friends', 'best friends'],
  hurt: ', but hurt',
  oldFriends: 'old friends', // friends who have known each other for years (relations `acquainted` with `years`)
  // how close you have to be: friendship (both ways, averaged), things done together, kinds of things
  need: { friend: 30, close: 55, closeShared: 2, best: 72, bestShared: 4, bestKinds: 3, maxBest: 2, forgetDays: 3 },
  // best friends from the start (the bible: Alix and Celeste, best friends since six, each other's biggest rival)
  seed: [['alix', 'celeste']],
  menu: 'Friends…',
  open: ['What are we doing? Tell me it\'s something.', 'I\'m all yours. For an hour. Possibly two.', 'Go on. I\'m listening. I\'m always listening, it\'s exhausting.'],

  acts: {
    lunch: { t: 'A long lunch…', when: 'Lunch: {place}', plan: 'A long lunch tomorrow', title: 'A long lunch', places: ['ondine', 'linden_club', 'le_bleu', 'cafe_lila'], mins: 120,
      open: ['The good table. Bread nobody eats, a bottle nobody needed, and the whole afternoon in front of you.', 'A long lunch: the kind where the waiter stops asking and starts bringing.'],
      after: ['Three hours, two bottles and one dessert with two spoons. The waiter has stopped pretending not to listen.', 'You leave when the light changes. You couldn\'t say what you talked about. Everything.'] },
    ready: { t: 'Get ready together…', title: 'Getting ready', mins: 40, need: 'Tonight: {night}. You need a mirror and an hour.',
      open: ['Your dressing table, two chairs pulled up to it, every lipstick out of its case. "Sit," says {who}. "Close your eyes."', 'The vanity, the good light, music on, and {who} going through your make-up as if it were a sale.'],
      mirror: 'Do your face at the vanity', borrow: 'Borrow something of {their}…', lend: 'Lend {them} something of yours…', go: 'Go to {night} together', skip: 'That\'s enough mirror',
      after: ['"There," says {who}, turning you to the mirror. "Now you look like you\'ve made a decision."', 'You both look in the mirror at the same time and say "yes" at the same time.'] },
    nightIn: { t: 'A night in…', girls: 'A girls\' night in…', title: 'A night in', girlsTitle: 'A girls\' night in', plan: 'Tonight at mine', mins: 150,
      open: ['Lights off, the good blanket, {film} on the television and a face mask each. {who} looks like a very elegant frog.', 'Popcorn in a mixing bowl, {film} with the sound low, and two faces in {mask}. Nobody is allowed to be funny while it sets.'],
      after: ['The film ends. Neither of you moves. {who} is asleep on your shoulder with half a mask still on.', 'You watch the end twice because {who} talked through it the first time. It was worth it.'] },
    dawn: { t: 'A swim at dawn…', title: 'A swim at dawn', place: 'beach_swim', plan: 'A swim at dawn tomorrow', mins: 50, hours: [5, 8.5],
      open: ['The beach at six: nobody, the sand cold, the sea flat and pink. {who} runs straight in without stopping and you have to follow.', 'Dawn. The water is cold enough to stop your heart and then it\'s the best thing in the world. {who} is already out past the break, laughing.'],
      after: ['You come out blue and laughing and lie on the cold sand until the sun finds you.', 'Breakfast at Dot\'s afterwards, hair still wet, starving, the whole day ahead.'] },
    borrow: { t: 'Borrow something of theirs…', title: '{who}\'s closet', ask: '{who} flings the doors open. "Anything. Except the blue. The blue is sacred."', took: '{who} holds it up against you. "Keep it as long as you like. Not forever. A week."',
      none: '"We\'re not the same size in anything that matters," says {who}, kindly.' },
    lend: { t: 'Lend them something of yours…', title: 'Your closet', ask: 'Something of yours, for {who}.', gave: '{who} hugs it to {their} chest. "I\'ll wear it tonight. I\'ll bring it back. I\'ll bring it back clean."' },
    giveBack: { t: 'Give back {thing}', say: ['"Oh, you kept it beautifully," says {who}, and you can tell they checked.', '"Was it good luck? It looks like it was good luck."'] },
    returned: 'Your {thing}, back on a hanger, with a note pinned to it: thank you, it had a wonderful night.',
    keptLong: ['Do I get my {thing} back, or is it yours now? I\'m asking for my wardrobe.'],
    best: { t: 'Tell {them} {they}\'re your best friend', title: 'Best friends' },
    makeUp: { t: 'Make it up to {them}…' },
  },
  // the moments in an activity, and the ways to meet them (s: confide, laugh, gossip, comfort, dare)
  beats: {
    lunch: [
      { text: ['{who} puts down {their} fork. "Can I tell you something I haven\'t told anyone?"', 'Halfway through the second bottle {who} goes quiet and turns {their} glass round by the stem.'],
        choices: [{ t: 'Tell them something of yours first', s: 'confide' }, { t: 'Take their hand on the tablecloth', s: 'comfort' }, { t: 'Order another bottle and make them laugh', s: 'laugh' }] },
      { text: ['Across the room, at the worst table, a couple everyone knows are having a very quiet, very bad lunch.', 'The next table is discussing a divorce in a whisper that carries to the kitchen.'],
        choices: [{ t: 'Give a running commentary under your breath', s: 'gossip' }, { t: 'Dare them to send over a dessert', s: 'dare' }, { t: 'Say nothing, kindly', s: 'comfort' }] },
    ],
    nightIn: [
      { text: ['In the middle of the film {who} says, to the screen, "Do you ever think we\'ll still be doing this when we\'re old?"', 'The mask is setting. {who} says something through a mouth that can\'t move and you both lose it completely.'],
        choices: [{ t: '"Every summer. Same sofa."', s: 'confide' }, { t: 'Do an impression of their mask face', s: 'laugh' }, { t: 'Pull the blanket over both of you', s: 'comfort' }] },
      { text: ['The film gets to the sad part. {who} pretends not to cry and you pretend not to notice.', 'Popcorn everywhere. {who} has found an old photograph of the two of you in a drawer.'],
        choices: [{ t: 'Cry too, properly', s: 'confide' }, { t: 'Rate everyone you both know out of ten', s: 'gossip' }, { t: 'Suggest something terrible, like ringing someone', s: 'dare' }] },
    ],
    dawn: [
      { text: ['Out past the break, treading water, {who} says, "I come out here when I can\'t think. Now I can\'t think about anything. It\'s perfect."', 'A seal\'s head comes up twenty yards away and looks at you both with total contempt.'],
        choices: [{ t: 'Float on your back and say what you\'re afraid of', s: 'confide' }, { t: 'Race them to the buoy', s: 'dare' }, { t: 'Say good morning to the seal', s: 'laugh' }] },
    ],
    ready: [
      { text: ['"Red lip or no red lip," {who} says, holding two lipsticks like a judge.', '{who} is doing your eyes, very close, breath held, tongue between {their} teeth.'],
        choices: [{ t: '"Red. Obviously."', s: 'dare' }, { t: 'Tell them who you\'re hoping to see tonight', s: 'confide' }, { t: 'Make them laugh while they\'re doing your eyeliner', s: 'laugh' }] },
    ],
  },
  styles: {
    confide: { likes: ['romantic', 'kind', 'artistic', 'bookworm', 'sensitive', 'dreamy', 'loyal', 'earnest'], dislikes: ['guarded', 'cold', 'private', 'snob'] },
    laugh: { likes: ['party_animal', 'social_butterfly', 'funny', 'charming', 'flirt'], dislikes: ['workaholic', 'stiff', 'brooding'] },
    gossip: { likes: ['gossip', 'snob', 'social_butterfly', 'snoop', 'sardonic', 'petty'], dislikes: ['kind', 'loner', 'earnest'] },
    comfort: { likes: ['kind', 'romantic', 'insecure', 'lonely', 'tender', 'people-pleaser', 'sensitive'], dislikes: ['proud', 'hothead'] },
    dare: { likes: ['party_animal', 'outdoorsy', 'sporty', 'reckless', 'impulsive', 'free-spirited', 'competitive'], dislikes: ['homebody', 'proper', 'disciplined', 'conflict-averse'] },
  },
  replies: {
    generic: {
      confide: ['I knew I could tell you. I didn\'t know until just now, but I knew.', 'Don\'t you dare tell anyone. Except me. Tell me again.'],
      laugh: ['Stop. Stop it. I\'ll ruin my face. I\'ve already ruined my face.', 'This is why I keep you. This exactly.'],
      gossip: ['You\'re terrible. Go on.', 'I\'m writing that down. Not literally. Literally, actually.'],
      comfort: ['Thank you. I mean it. Don\'t make me say it twice.', 'You always know. How do you always know?'],
      dare: ['Fine. FINE. But if this goes wrong it was your idea.', 'This is the worst idea you\'ve ever had. I\'m in.'],
      flat: ['Hm.', 'Maybe. Let\'s see.', 'If you say so.'],
    },
    voices: {
      celeste: { confide: ['I don\'t say this. I\'m saying it. You\'re the only person I\'ve never had a plan for.'], laugh: ['Don\'t. My mascara costs more than your car.'], gossip: ['I already knew. I\'m pleased you know. That\'s different.'], comfort: ['If you tell anyone I let you do that, I\'ll deny it in print.'], dare: ['I do not do things like that. Hold my earrings.'] },
      alix: { confide: ['I never say anything true before midnight. It\'s eleven. Close enough.'], laugh: ['You\'re the only person who makes me laugh with my mouth open.'], dare: ['Yes. Obviously yes. Why are we still sitting here?'], comfort: ['Stay. Just stay a bit.'] },
      harper: { gossip: ['I have a file on her. Not a real file. A real file.'], confide: ['I\'m not good at this. I\'m good at everything else. Not this.'], dare: ['I\'ll beat you. I want that on the record.'] },
      coco: { laugh: ['I\'m going to tell everyone this was my joke.'], comfort: ['Nobody\'s nice to me without wanting something. Do you want something? Fine. You can have it.'], gossip: ['Say it again, slower, I want to enjoy it.'] },
      remy: { confide: ['I\'ve never told anyone that. Not even the sea.'], dare: ['Last one to the buoy buys breakfast!'], comfort: ['You\'re a good person. I\'m very good at telling.'] },
      isla: { confide: ['I\'ll paint this. Not you. The feeling.'], comfort: ['My hands have stopped shaking. Look.'], gossip: ['I shouldn\'t laugh. I\'m laughing.'] },
      saskia: { dare: ['The sea said yes. I always listen to the sea.'], confide: ['In Holland we say nothing for a long time and then everything at once. Here is everything.'] },
      tatiana: { confide: ['My mother counts. You don\'t count. That\'s why I like you.'], laugh: ['I am not allowed to laugh like this. Posture.'], comfort: ['Thank you. I will practise being thanked.'] },
      lola: { laugh: ['Oh, honey. You\'re funnier than me and I\'m very funny.'], confide: ['I tell people a story about me. I\'m telling you the other one.'] },
      theo: { comfort: ['You\'re like the boat. You just know where the wind is.'], dare: ['Brilliant. Terrible. Brilliant. Let\'s go.'] },
      jules: { gossip: ['I already own that information. I\'ll sell it to you at cost.'], confide: ['Careful. You\'re the second person to see me without the jacket on.'] },
      max: { laugh: ['That\'s going in a set. I\'m going to play that joke at four in the morning.'], dare: ['Finally, somebody with no sense.'] },
      luke: { confide: ['I\'ll write about this and change your name and everyone will know it\'s you.'], gossip: ['That\'s column material. That\'s the whole column.'] },
      dev: { confide: ['I don\'t do this. Talk. I\'m doing it.'], comfort: ['Thank you. Out here nobody says thank you and means it.'] },
      charlie: { comfort: ['That\'s very decent of you. Sorry. I mean thank you. I always say decent.'], laugh: ['Mother would be appalled. Do it again.'] },
      grant: { confide: ['I don\'t have friends. I have people I see. You\'re a person I see on purpose.'] },
    },
  },
  films: ['Roman Holiday', 'Sabrina', 'To Catch a Thief', 'Breakfast at Tiffany\'s', 'The Philadelphia Story', 'Some Like It Hot', 'High Society', 'Funny Face', 'An Affair to Remember'],
  masks: ['green clay', 'rose and honey', 'gold sheet masks that make you both look like pharaohs', 'cucumber, from the actual fridge'],
  // inside jokes: born somewhere (at), come back days later in their own greeting
  jokes: [
    { id: 'sofa_man', at: 'fourth', coin: 'Somebody has dragged a sofa onto the beach and is asleep on it in a flag. {who} names him "the President". You will never, ever recover.', line: ['How\'s the President? Still asleep on his sofa?', 'I saw a sofa today and thought of you. Of him. Of the President.'] },
    { id: 'divot', at: 'divots', coin: 'A divot turns out to be not a divot. {who} has to hold onto you for a full minute.', line: ['Mind the divots.', 'Was it a divot? We\'ll never know. We know.'] },
    { id: 'syllables', at: 'lunch', both: 'f', coin: 'The waiter calls you both "ladies" in four syllables. {who} says it back to him exactly, deadpan, and he never recovers.', line: ['La-a-di-es.', 'Shall we, la-a-di-es?'] },
    { id: 'frog', at: 'nightIn', coin: '{who} catches sight of {them}self in the mask and says, with great dignity, "I am a frog of good family."', line: ['A frog of good family says hello.', 'Ribbit. Of good family.'] },
    { id: 'seal', at: 'dawn', coin: 'The seal looks at you both as if you were tourists. {who} decides he\'s called Bernard and he disapproves.', line: ['Bernard sends his regards. Coldly.', 'Have you seen Bernard? He\'s still disappointed in us.'] },
    { id: 'red', at: 'ready', coin: '"Red is a decision," {who} says, very seriously, and you both laugh until the lipstick has to be done again.', line: ['Red is a decision.', 'Are we making a decision tonight? A red one?'] },
    { id: 'second', at: 'regatta', coin: '"Second is basically first if you squint," says {who}, squinting at you, and somehow that is the funniest thing anyone has ever said.', line: ['Squint at me. Am I first?', 'Second is basically first. Remember.'] },
    { id: 'aquarium', at: 'photo', coin: 'In the photograph the flash has made you both look astonished. {who} says you look like two people who\'ve just been told the price.', line: ['Have you been told the price yet?', 'Look astonished. Like the photograph.'] },
    { id: 'lanterns', at: 'pier', coin: 'A lantern falls in the harbour and floats away still lit. {who} salutes it. You both salute it.', line: ['To the lantern.', 'Salute. For the lantern.'] },
    { id: 'tower', at: 'any', coin: 'Somebody behind you says "the eleventh tier" as if it were a battle. {who} says it now about everything.', line: ['The eleventh tier.', 'Is this an eleventh-tier situation?'] },
  ],
  jokeKnow: ['Nobody else on the East End would understand that. That\'s the point.', 'Your joke. You both smile like you\'ve got away with something.', 'Three words and you\'re both twenty again. Or twelve.'],
  // a friend in public: covering for you, taking your side
  cover: {
    outfit: ['{other}, darling, it\'s called taste. It\'s not catching.', 'I told {name} to wear it. Take it up with me.', 'It\'s a look. You wouldn\'t know.'],
    side: ['Leave it, {other}. Not here, not with {name}.', 'Whatever this is, {name}\'s with me. So.', 'You heard. Walk away, {other}.'],
    jealous: ['Not here. Come on. Not in front of everyone.'],
    stood: '{who} told {other} it was all {their} fault you never came. It wasn\'t. You owe {who} a lunch.',
    inner: ['{who} is at your side before you\'ve even turned round.', 'You didn\'t have to say a word. {who} said it for you.'],
  },
  // hurt: when they think you've forgotten them, taken a side against them, or not come
  hurtLines: {
    forgot: ['Oh. You\'re alive. I\'d heard rumours.', 'I was starting to think I\'d imagined you.', 'Three days. I counted. I don\'t count.'],
    sided: ['You took {other}\'s side. In front of everyone.', 'I thought you were on my side. I thought that was the whole point of you.'],
    rival: ['I saw who you were standing with.', 'You know what {other} is to me. You do know.'],
    stood: ['I waited. I don\'t wait. I waited.'],
    note: { forgot: 'Did I do something? You can tell me if I did something.\nOr just come and find me. That works too.' },
    refuse: ['Not right now. Ask me again when you\'ve thought about it.', 'I don\'t feel like it. You can guess why.'],
  },
  makeUp: {
    sorry: 'Say sorry, properly', gift: 'Bring {them} something…', joke: 'Say: "{joke}"', lunch: 'Lunch. My treat. Now.',
    you: { sorry: 'I\'m sorry. Properly. I was careless with you and you\'re the last person I should be careless with.', joke: '{joke}', gift: 'I brought you something. It\'s a bribe. It\'s also a present.', lunch: 'Come to lunch. I\'m paying. I\'m grovelling. Both.' },
    yes: ['Oh, come here.', 'Fine. Fine! I missed you. Don\'t look so pleased.', 'You\'re impossible. I\'m keeping you.'],
    no: ['Not yet. I\'m still a bit cross. It\'ll pass. Ask me tomorrow.', 'I know. I know you are. Give me a day.'],
    inner: ['It\'s mended. You can feel it, like a window opening.', 'Something that was shut opens again.'],
  },
  bestFriend: {
    say: ['You know you\'re my best friend? I\'ve decided. You don\'t get a vote.', 'I was going to wait for a better moment. There isn\'t a better moment. You\'re my best friend.', 'Best friends. Say it back. Say it back or I\'ll die.'],
    you: 'Best friends.',
    inner: ['Best friends. It\'s a silly thing to say at your age. You both say it anyway, twice.', 'Something settles that you didn\'t know was loose.'],
    rumour: '{a} and {b} are best friends now, apparently. Officially.',
    no: ['Close. So close. Ask me at the end of the summer.', 'I don\'t say that word lightly. Ask me again.'],
    full: 'You already have your best friends. Hearts aren\'t that big, even out here.',
  },
  nightsSay: ['{joke}', 'Stay near me tonight. I need a witness.', 'If I disappear, look on the dance floor. Or the bar. Or the sea.'],
  // what People says about a memory, in plain words ({at}: " at the place", {place})
  memWords: { evening: 'Together: {place}.', best: 'You became best friends{at}.', made_up: 'You made it up{at}.', took_your_side: 'They took your side{at}.', covered: 'They covered for you.', lent: 'They wore your {place}.' },
  // remembered (merged into lines.memory)
  memory: {
    made_up: ['We\'re fine. Better than fine. Don\'t do it again.', 'I\'m glad you came and found me.'],
    took_your_side: ['I\'d do it again. I\'d do it louder.'],
    best: ['Best friends. I said it and I meant it.', 'I\'ve told everyone. Officially.'],
    covered: ['You owe me. I said it was my fault. It was a lie, a lovely one.'],
    lent: ['I wore your {place}. Everyone asked.'],
  },
  // plans a friend can make with you (merged into world.plans): the Journal shows them; "Our …" stages them
  plans: [
    { id: 'fr_lunch', n: 'a long lunch', place: 'ondine', act: 'eat', hours: [12.5, 13], mins: 120, price: 140, friend: 'lunch',
      friends: ['Three hours, two bottles, one dessert with two spoons.'], date: ['A long lunch that turns into the afternoon.'] },
    { id: 'fr_night_in', n: 'a night in at mine', place: 'visit', act: 'sit', hours: [20, 20.5], mins: 150, friend: 'nightIn',
      friends: ['Films, face masks and the good blanket.'], date: ['Films, the good blanket, and not much of the film.'] },
    { id: 'fr_dawn', n: 'a swim at dawn', place: 'beach_swim', act: 'swim', hours: [6], mins: 50, season: ['summer', 'spring'], friend: 'dawn',
      friends: ['Out past the break at six, the sea flat and pink.'], date: ['The sea at dawn, cold and pink, and nobody else in it.'] },
  ],
};
