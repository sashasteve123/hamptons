// CHILL: conversations shown, not spoken (engine/sim/chill.js; see SCHEMA.md "chill.js").
// The CEO, 2026-11-30: "make it more sims 4 style or just more chill. i want my imagination to carry the dialogue. u can include
// some personal quotes of theirs, but i dont want to always hear what they are saying".
// So a social action plays out as one short line of what happens ({who} laughs; you talk about the regatta), a small change
// in how you stand, an icon over their head, and only now and then a few words of their own (a quote from their voice).
// Placeholders: {who} / {Who} their short name, {they} {them} {their} {theirs} (and capitalised), {topic} what you talk
// about (below), {life} what they tell you about. A line may be tagged like any voice line ({ t, at, h, se, wx, not }) and
// with `s`: the stances it is for (stranger, known, friend, close, love, rival).
export default {
  pace: {
    quote: .3,        // the chance a social action shows a few of their own words
    hello: .35,       // the chance a hello does
    gap: 40,          // game minutes, with the same person, before another quote may come
    words: 16,        // a quote is short: at most this many words (longer lines are never quoted)
    questions: .25,   // how often a chat still turns into one of their questions (TALK's conversations), against the old rate
    overheard: .25,   // how often small talk between other people is heard in words (the rest are icons)
    said: .27,        // a feature's own word bubble (staff, a pastime, a place): in words this often; scenes, secrets and choices always
    rotate: 120,      // game minutes before the same shown line comes round again (anyone)
    storyWords: 24,   // any other feature's box: one shown line and one short quote, at most this many words
  },
  // what each action shows: yes (it landed), no (it didn't); an emote over their head for each
  acts: {
    hello: { // `pose`: sitting, standing or lying (a towel); `with: 'crowd'`: other people about; `at`: the kind of place
      stranger: ['{Who} looks at you with polite interest.', '{Who} gives you a small, curious smile.', { t: '{Who} glances up from {their} towel and nods hello.', at: 'beach', pose: ['lie', 'sit'] }],
      known: ['{Who} nods and smiles.', { t: '{Who} lifts a hand in greeting.', pose: 'stand' }, { t: '{Who} looks up from the table and smiles.', at: ['restaurant', 'cafe', 'bar', 'diner'], pose: 'sit' }, { t: '{Who} looks up and smiles.', pose: ['sit', 'lie'] }],
      friend: ['{Who} brightens when {they} sees you.', { t: '{Who} turns to you with a smile.', pose: 'stand' }, { t: '{Who} smiles and makes room for you.', pose: 'sit' }],
      close: ['{Who}\'s face lights up.', { t: '{Who}\'s face lights up. A kiss on each cheek.', pose: 'stand' }, { t: '{Who} hooks an arm through yours.', pose: 'stand' }, { t: '{Who} pulls you into a quick hug.', pose: 'stand' }, { t: '{Who} pats the seat beside {them}.', pose: 'sit' }],
      love: ['{Who} looks at you for a moment before saying anything.', '{Who} smiles slowly, just for you.', { t: '{Who} reaches for your hand, then thinks better of it here.', with: 'crowd' }],
      rival: ['{Who} gives you a cool little nod.', '{Who} finds something interesting over your shoulder.', '{Who} smiles. It doesn\'t reach {their} eyes.'],
      again: ['{Who} looks up again, amused.', '{Who} turns back to you.'],
      low: ['{Who} manages a small smile.', '{Who} looks up, a little slowly.', '{Who} gives you a quiet hello.'], // someone sad, hurt or cross
      drunk: ['{Who} sways a little and beams at you.', '{Who} throws an arm round you, glass first.', '{Who} greets you far too loudly.'],
      tired: ['{Who} squints at you over {their} sunglasses.', '{Who} raises a hand, slowly. The morning after.', '{Who} winces a hello.'],
      emote: { low: null, drunk: 'laugh', tired: 'dots', stranger: null, known: 'smile', friend: 'wave', close: 'heart', love: 'heart', rival: 'dots', again: 'smile' },
    },
    chat: {
      yes: ['You and {who} talk about {topic}.', 'You chat with {who} about {topic}. Easy and unhurried.', 'You and {who} talk about {topic}, then about nothing in particular.', '{Who} tells you about {topic}, and you trade stories.'],
      no: ['You try {topic} with {who}. {They} answers, a little stiffly. Still, it\'s something.', 'You and {who} manage a few words about {topic}. A start.'],
      emote: { yes: 'smile', no: 'dots' },
    },
    life: {
      yes: ['{Who} tells you about {life}.', 'You ask how things are. {Who} tells you about {life}.', '{Who} talks about {life}, and you mostly listen.'],
      no: ['{Who} keeps it short, but doesn\'t mind being asked.', '{Who} says a little about {their} week, and no more.'],
      emote: { yes: 'smile', no: 'dots' },
    },
    compliment: {
      yes: ['You tell {who} {they} looks wonderful. {They} smiles, pleased.', 'You compliment {their} look. {Who} glows a little.', 'You say something kind. {Who} pretends not to be pleased, and is.',
        'You admire {their} taste out loud. {Who} takes it well.', 'A compliment, lightly given. {Who} turns a little pink.', 'You notice something nobody else did. {Who} is touched.'],
      no: ['You pay {who} a compliment. {They} takes it politely, and moves on.', '{Who} gives you a look that says: what do you want?', '{Who} accepts the compliment the way one accepts a parking ticket.'],
      emote: { yes: 'heart', no: 'dots' },
    },
    flirt: { // the moves have their own lines (romance.js flirts: land / miss); these are for one without
      yes: ['{Who} holds your look, and smiles.', 'Something shifts between you. {Who} noticed it too.'],
      no: ['{Who} smiles, but lets it pass.'],
      cold: ['{Who} isn\'t having it. Not from you.', '{Who} gives you a long, flat look.'],
      emote: { yes: 'heart', no: 'dots', cold: 'cross' },
    },
    joke: {
      yes: ['You tell {who} a joke. {They} laughs, properly.', 'You make {who} laugh, and {they} swats your arm.', 'Your joke lands. {Who} is still smiling a minute later.'],
      no: ['You tell a joke. {Who} smiles politely.', 'The joke falls a little flat. {Who} is kind about it.'],
      emote: { yes: 'laugh', no: 'dots' },
    },
    opinion: { // a chat that turns to someone you both know (LORE): what they think of them is the quote, when it comes
      yes: ['You and {who} talk about people you both know.', '{Who} gives you {their} honest view of someone you both know.', 'The talk turns to friends, and {who} has opinions.'],
      emote: { yes: 'smile' },
    },
    // ---- the rest of the talk menu ----
    gossip: {
      heard: ['{Who} leans in and tells you the latest about {x}.', '{Who} lowers {their} voice. There\'s news about {x}.', '{Who} checks nobody is listening, then tells you about {x}.'],
      told: ['You tell {who} what you heard about {x}. {They} can\'t believe it.', 'You pass on the latest about {x}. {Who}\'s eyes go wide.'],
      none: ['{Who} shrugs. Nothing new, for once.', '{Who} hasn\'t heard a thing, and finds that suspicious.'],
      emote: { heard: 'bang', told: 'bang', none: 'dots' },
    },
    about: { // talking about someone (Gossip… → Talk about someone…)
      yes: ['You and {who} talk about {x}, not kindly. {They} enjoys it more than {they} should.', 'You say what you really think of {x}. {Who} leans in for more.'],
      no: ['You start on {x}. {Who} stops you: {x} is a friend.', '{Who} won\'t hear a word against {x}.'],
      emote: { yes: 'bang', no: 'cross' },
    },
    drink: {
      yes: ['You buy {who} a drink. {They} raises the glass to you.', 'A drink for {who}, on you. {They}\'s delighted.', 'You order two. {Who} clinks {their} glass against yours.'],
      emote: { yes: 'smile' },
    },
    dance: { // a yes is the game's own dance line, as it happens
      yes: ['You dance with {who}, one song and then another.'],
      no: ['{Who} shakes {their} head, smiling. Not now.', '{Who} isn\'t in the mood to dance.'],
      emote: { yes: 'note', no: 'dots' },
    },
    follow: {
      yes: ['{Who} comes along with you.', '{Who} grabs {their} things and falls into step beside you.'],
      no: ['{Who} politely says no. Another time, maybe.', '{Who} would rather stay.'],
      busy: ['{Who} is working, and can\'t leave.', '{Who} has to stay: there\'s a job to do.'],
      full: ['{Who} looks at your entourage and stays put.'],
      emote: { yes: 'smile', no: 'dots', busy: 'dots', full: 'dots' },
    },
    part: { yes: ['You and {who} go your separate ways for now.', '{Who} peels off with a wave.'], emote: { yes: 'wave' } },
    gift: {
      love: ['You give {who} {what}. {They} loves it, truly.', '{Who} opens {what} and lights up.'],
      fine: ['You give {who} {what}. {They} thanks you, touched.', '{Who} takes {what} with a pleased little smile.'],
      emote: { love: 'heart', fine: 'smile' },
    },
    invite: { // making a plan
      yes: ['{Who} says yes to {what}.', '{Who} is in: {what} it is.'],
      no: ['{Who} can\'t make {what}. Another time.', '{Who} says no to {what}, nicely.'],
      busy: ['{Who} already has something then.'],
      emote: { yes: 'smile', no: 'dots', busy: 'dots' },
    },
    outing: { // after a plan you went through with
      friends: ['{What} with {who}: easy, and over too soon.', 'You and {who} had a lovely time: {what}, and a lot of laughing.'],
      date: ['{What} with {who}. Neither of you wanted it to end.', 'A good evening with {who}: {what}, and a long look at the end of it.'],
      emote: { friends: 'smile', date: 'heart' },
    },
    // ---- quarrels ----
    argue: { yes: ['You and {who} argue. Neither gives an inch.', 'Voices rise. {Who} won\'t back down.', 'You have it out with {who}. It doesn\'t go well.'], emote: { yes: 'cross' } },
    insult: { yes: ['You say something unforgivable. {Who} goes very still.', 'You insult {who}. {Their} face closes like a door.'], emote: { yes: 'tear' } },
    apologise: {
      yes: ['You apologise. {Who} softens, and lets it go.', 'You say sorry, and mean it. {Who} forgives you.'],
      no: ['You apologise. {Who} listens. It\'s a start.', 'You say sorry. {Who} isn\'t ready to forgive, not yet.'],
      emote: { yes: 'smile', no: 'dots' },
    },
    truce: {
      yes: ['You call a truce. {Who} agrees, without making a speech of it.', 'You and {who} shake on it: no more war.'],
      no: ['You offer a truce. {Who} isn\'t ready.'],
      emote: { yes: 'smile', no: 'dots' },
    },
    throw: { yes: [{ t: 'You throw your drink at {who}. The whole room turns.', at: 'in' }, { t: 'Your drink hits {who} square on. A gasp goes round the room.', at: 'in' }, { t: 'You throw your drink at {who}. Everyone nearby turns to stare.', at: 'out' }], emote: { yes: 'bang' } },
    // ---- romance (a kiss, then the fade: nothing further is ever told) ----
    walk: { // the walk is forty minutes, then back here: by the sea on the beach, a garden in a garden, else the lanes
      yes: [{ t: 'Down to the water and back with {who}, the long way. Neither of you says much. Neither of you needs to.', at: 'beach' },
        { t: 'Along the dunes with {who} as the light goes pink, your shoulders touching every few steps.', at: 'beach', h: 'evening' },
        { t: 'You walk {who} round the garden, slowly, stopping at every rose.', at: 'garden' },
        { t: 'You take the long way round the block with {who}, past the hedges and the sleeping houses.', not: ['beach', 'garden'], dark: true },
        { t: 'You walk with {who} a while, under the trees, not saying much.', not: ['beach', 'garden'] }],
      emote: { yes: 'heart' } },
    hands: { yes: ['You take {their} hand. {Who} laces {their} fingers through yours.', 'Your hand finds {theirs}. Neither of you lets go.'], emote: { yes: 'heart' } },
    love: {
      yes: ['You tell {who} you love {them}. {They} says it back.', 'You say it. {Who} says it too, and means it.'],
      no: ['You tell {who} you love {them}. {They} can\'t say it back.', 'You say it. {Who} looks away.'],
      emote: { yes: 'heart', no: 'tear' },
    },
    secret: { yes: ['You slip away with {who}, where nobody will look.'], emote: { yes: 'heart' } },
    kiss: {
      yes: ['You kiss {who}. For a while, the world goes away.', 'A kiss. Then another. {Who} is smiling when you part.'],
      no: ['You lean in. {Who} turns {their} cheek. Not here, not like this.'],
      emote: { yes: null, no: 'cross' },
    },
    date: {
      yes: ['You ask {who} to be yours. {They} says yes.'],
      no: ['You ask {who} to make it official. {They}\'d rather not, not yet.'],
      emote: { yes: 'heart', no: 'dots' },
    },
    friends: { // let's just be friends
      together: ['You end it with {who}, kindly. It hurts, and you are still friends.'],
      hurt: ['You tell {who} you\'d rather be friends. {They} takes it bravely.'],
      gracious: ['You tell {who} you\'d rather be friends. {They} takes it gracefully.'],
      relieved: ['You tell {who} you\'d rather be friends. {They} looks relieved.'],
      emote: { together: 'tear', hurt: 'tear', gracious: 'smile', relieved: 'smile' },
    },
    end: { yes: ['You end it with {who}. {They} doesn\'t make a scene. Not here.'], emote: { yes: 'tear' } },
    sloane: { // her name: a story moment, their words always (never solved)
      open: ['{Who} goes quiet at the name. Then, low:'],
      guarded: ['{Who}\'s face closes at the name.'],
      emote: { open: 'tear', guarded: 'dots' },
    },
    // ---- their questions (TALK's back-and-forth), and stories ----
    ask: { yes: ['{Who} asks you something.', '{Who} turns to you with a question.', '{Who} has a question for you.'], emote: { yes: 'dots' } },
    answer: {
      good: ['That lands. {Who} looks at you properly, pleased.', '{Who} likes that answer a lot.', 'Just the right thing. {Who} is delighted.'],
      ok: ['{Who} nods. Fair enough.', '{Who} smiles and lets it go.'],
      bad: ['Wrong answer. {Who} goes a little cool.', 'That doesn\'t land. {Who} looks away.'],
      emote: { good: null, ok: null, bad: null },
    },
    recall: { yes: ['{Who} remembers something you said, days ago.', '{Who} brings up something you told {them}.'], emote: { yes: 'note' } },
    never: { yes: ['You let the question go.', 'You change the subject.'], emote: { yes: null } },
    story: { // a chapter of their life (LORE): what happens, then their words
      yes: ['{Who} tells you a story from long ago, and you listen.', '{Who} lets you in a little: a story {they} doesn\'t often tell.', '{Who} talks for a while about the past. You mostly listen.'],
      emote: { yes: null },
    },
    mood: { // you noticed how they feel, and asked (MOODS): what they do, then their words
      sad: ['{Who} shrugs, and tries a smile.', '{Who} looks away for a moment before answering.'],
      heartbroken: ['{Who} doesn\'t quite manage an answer at first.', '{Who} takes a breath.'],
      hungover: ['{Who} winces at the light.', '{Who} lowers {their} sunglasses, slowly.'],
      angry: ['{Who} lets out a long breath.', '{Who}\'s jaw tightens.'],
      happy: ['{Who} can\'t stop smiling.', '{Who} laughs, caught out.'],
      love: ['{Who} goes a little pink.', '{Who} pretends not to know what you mean.'],
    },
    moodAnswer: { yes: ['{Who} softens. That helped.', 'That was the right thing. {Who} is grateful.'], no: ['Wrong thing to say. {Who} goes quiet.', '{Who} stiffens. That didn\'t help.'], emote: { yes: null, no: null } },
    bgLife: { yes: ['{Who} tells you a little about {their} life.', 'You ask about {them}. {Who} tells you, plainly.'], emote: { yes: 'smile' } },
    aside: { yes: ['{Who} draws you aside.', '{Who} lowers {their} voice.', '{Who} has something to ask you.'], emote: { yes: null } },
    storyReply: { yes: ['{Who} answers that.', '{Who} smiles at the question.'], emote: { yes: null } },
  },
  // your words as an action, by one rule (sim/chill.js labelFor): a short sentence of yours as reported speech ("Say {it}"),
  // a question by its word, a long line by what it does. A choice's own `act` comes first.
  choiceWords: {
    say: 'Say {it}', maxWords: 8, other: 'Answer {them}',
    ask: { why: 'Ask why', who: 'Ask who', what: 'Ask {them} what {they} means', where: 'Ask where', when: 'Ask when', how: 'Ask how', yes: 'Ask {them} about it' },
    alt: ['Ask {them} more', 'Ask something else', 'Say something else'],
    askTo: 'Ask {them} to {it}', askNot: 'Ask {them} not to {it}',
    kinds: [['^thank|\\bthank you\\b', 'Thank {them}', 1], ['\\b(sorry|apologi[sz]e)\\b', 'Apologise', 1], ['\\b(won\'t|can\'t|refuse|never)\\b', 'Say no'], ['\\blove\\b', 'Say something tender'], ['\\b(ha|joke|funny)\\b', 'Make a joke of it'], ['\\b(beautiful|lovely|wonderful|brave)\\b', 'Say something kind']],
  },
  // your answers to their questions, as things you do (TALK's tones)
  choices: { // short action labels for features' choices that were your sentences
    arcAsk: 'Ask what\'s on {their} mind',
  },
  tones: { warm: 'Answer warmly', tease: 'Tease {them}', honest: 'Be honest', cool: 'Play it cool' },
  // small talk between other people, shown as icons over their heads
  bubbles: ['dots', 'dots', 'smile', 'laugh'],
  // what you talk about: by the place, the hour and the season (tags), then by what they love (their natures)
  topics: [
    'the summer so far', 'who\'s in town this week', 'nothing at all, happily', 'the weekend ahead',
    { t: 'the water, and whether it\'s warm enough yet', at: 'beach' }, { t: 'the swell, and the boats out past the break', at: ['beach', 'water'] },
    { t: 'the menu, and what\'s good today', at: ['restaurant', 'cafe'] }, { t: 'the wine list, at length', at: ['restaurant', 'bar'], h: ['evening', 'night'] },
    { t: 'the music, and who chose it', at: ['party', 'bar'] }, { t: 'the garden, and what\'s coming into flower', at: ['garden', 'home'] },
    { t: 'the morning, and the coffee', h: 'morning' }, { t: 'the light this evening', h: 'evening', not: 'in' }, { t: 'last night', h: ['morning', 'afternoon'] },
    { t: 'the rain', wx: ['rain', 'storm'] }, { t: 'the heat', se: 'summer', not: 'in', h: ['morning', 'afternoon'] },
  ],
  likes: { // a topic from what they love, now and then
    outdoorsy: ['the swim out past the break', 'the walk along the dunes'], party_animal: ['last night', 'who\'s throwing what this weekend'],
    bookworm: ['a book {they}\'s halfway through'], artistic: ['something {they}\'s making'], musical: ['a record {they} can\'t stop playing'],
    sporty: ['tennis, and {their} serve'], ambitious: ['{their} plans for the fall'], workaholic: ['work, inevitably'], romantic: ['who looks happy this summer'],
    homebody: ['the house, and the new curtains'], snob: ['who wore what at the club'], flirt: ['who\'s looking at whom'], kind: ['how everyone is doing'],
    early_riser: ['the beach at six in the morning'], night_owl: ['the hour after midnight, which is the best one'], vain: ['a new dress, and where to wear it'],
  },
  life: ['{their} week', 'the house, and who\'s staying', 'what {they}\'s been up to', 'a small disaster, laughed off', 'plans {they}\'s not sure about yet'],
  lifeLikes: { workaholic: ['work, and a deal that might come off'], ambitious: ['what {they} wants next'], artistic: ['what {they}\'s working on'], romantic: ['someone {they} won\'t name'], homebody: ['the house'], outdoorsy: ['a morning on the water'], party_animal: ['a night that got out of hand'] },
  // how you stand changed: a quiet chip under the line
  chips: { up: 'warmer', down: 'cooler', spark: 'a spark', cold: 'a chill' },
  words: { joke: 'Tell a joke' },
};
