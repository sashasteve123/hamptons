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
  },
  // what each action shows: yes (it landed), no (it didn't); an emote over their head for each
  acts: {
    hello: {
      stranger: ['{Who} looks at you with polite interest.', '{Who} gives you a small, curious smile.', { t: '{Who} glances up from {their} towel and nods hello.', at: 'beach' }],
      known: ['{Who} nods and smiles.', '{Who} lifts a hand in greeting.', { t: '{Who} looks up from the table and smiles.', at: ['restaurant', 'cafe', 'bar'] }],
      friend: ['{Who} brightens when {they} sees you.', '{Who} waves you over.', '{Who} smiles and makes room for you.'],
      close: ['{Who}\'s face lights up. A kiss on each cheek.', '{Who} hooks an arm through yours.', '{Who} pulls you into a quick hug.'],
      love: ['{Who} looks at you for a moment before saying anything.', '{Who} smiles slowly, just for you.', '{Who} reaches for your hand, then thinks better of it here.'],
      rival: ['{Who} gives you a cool little nod.', '{Who} finds something interesting over your shoulder.', '{Who} smiles. It doesn\'t reach {their} eyes.'],
      again: ['{Who} looks up again, amused.', '{Who} turns back to you.'],
      emote: { stranger: null, known: 'smile', friend: 'wave', close: 'heart', love: 'heart', rival: 'dots', again: 'smile' },
    },
    chat: {
      yes: ['You and {who} talk about {topic}.', 'You chat with {who} about {topic}. Easy and unhurried.', 'You and {who} drift from {topic} to nothing in particular.', '{Who} tells you about {topic}, and you trade stories.'],
      no: ['You try {topic} with {who}. It doesn\'t go anywhere.', '{Who} answers, but {their} mind is somewhere else.'],
      emote: { yes: 'smile', no: 'dots' },
    },
    life: {
      yes: ['{Who} tells you about {life}.', 'You ask about {their} week. {Who} tells you about {life}.', '{Who} talks about {life}, and you mostly listen.'],
      no: ['{Who} shrugs it off. "Oh, you know."', '{Who} keeps it short. Not today.'],
      emote: { yes: 'smile', no: 'dots' },
    },
    compliment: {
      yes: ['You tell {who} {they} looks wonderful. {They} smiles, pleased.', 'You compliment {their} look. {Who} glows a little.', 'You say something kind. {Who} pretends not to be pleased, and is.'],
      no: ['You pay {who} a compliment. {They} takes it politely, and moves on.', '{Who} gives you a look that says: what do you want?'],
      emote: { yes: 'heart', no: 'dots' },
    },
    flirt: { // the moves have their own lines (romance.js flirts: land / miss); these are for one without
      yes: ['{Who} holds your look, and smiles.', 'Something shifts between you. {Who} noticed it too.'],
      no: ['{Who} smiles, but lets it pass.'],
      emote: { yes: 'heart', no: 'dots' },
    },
    joke: {
      yes: ['You tell {who} a joke. {They} laughs, properly.', 'You make {who} laugh, and {they} swats your arm.', 'Your joke lands. {Who} is still smiling a minute later.'],
      no: ['You tell a joke. {Who} smiles politely.', 'The joke falls a little flat. {Who} is kind about it.'],
      emote: { yes: 'note', no: 'dots' },
    },
  },
  // what you talk about: by the place, the hour and the season (tags), then by what they love (their natures)
  topics: [
    'the summer so far', 'who\'s in town this week', 'nothing at all, happily', 'the weekend ahead',
    { t: 'the water, and whether it\'s warm enough yet', at: 'beach' }, { t: 'the swell, and the boats out past the break', at: ['beach', 'water'] },
    { t: 'the menu, and what\'s good today', at: ['restaurant', 'cafe'] }, { t: 'the wine list, at length', at: ['restaurant', 'bar'], h: ['evening', 'night'] },
    { t: 'the music, and who chose it', at: ['party', 'bar'] }, { t: 'the garden, and what\'s coming into flower', at: ['garden', 'home'] },
    { t: 'the morning, and the coffee', h: 'morning' }, { t: 'the light this evening', h: 'evening', not: 'in' }, { t: 'last night', h: ['morning', 'afternoon'] },
    { t: 'the rain', wx: ['rain', 'storm'] }, { t: 'the heat', se: 'summer', not: 'in' },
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
