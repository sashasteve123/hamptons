// How people feel, and how it shows (engine/sim/moods.js as G.moods). See SCHEMA.md, "moods.js".
// Moods come from what happens (a break-up, a row, a kiss, a good afternoon, last night) and from how they are (mood, drink).
// They show in the walk, the head, where people sit, their faces and in a word or two; the right words help, the wrong cost a
// little. Lines take {name} (you), {me} (them), {o} (the other person their mood is about, if there is one). Nothing about
// Sloane, nothing secret, no weddings: everyday feelings only.
export default {
  // game hours a feeling lasts after what caused it
  last: { heartbroken: 40, angry: 6, love: 30, happy: 5, sad: 10 },
  // how they walk: a lighter step, a slower one, a quick angry stride
  pace: { happy: 1.08, sad: .84, heartbroken: .76, hungover: .8, angry: 1.25, love: 1.05, avoid: 1.12 },
  // the morning after a night out: until when, and how likely by nature (_: anyone else who was out late)
  hungover: { until: 13, odds: { party_animal: .4, night_owl: .25, _: .12 } },
  // where someone sad goes to sit alone and look at the water: place -> which way they face (toward the water)
  alone: { wharf: 'up', beach: 'down', marina: 'up' },
  aloneHours: [10, 20], aloneMins: 60,
  // a soft gap (game minutes) between someone leaving a room because of someone else, and the next time
  avoidGap: 60,

  // ---- noticing how someone feels, in conversation ----
  // ask: what you say; open: what they answer (their own voices first: voices.<id>.<mood>); kind / wrong: what you say next,
  // each with their reply. The kind words lift them and bring you closer; the wrong ones cost a little.
  talk: {
    sad: {
      act: 'Ask if {they}\'s all right', ask: ['You seem far away.', 'Are you all right? You\'ve gone quiet.'],
      open: ['Do I? Sorry. Miles away.', 'I\'m fine. I\'m being stupid, that\'s all.', 'Just one of those days, {name}. You know.'],
      kind: [{ t: 'Sit with them a minute', act: 'Sit with {them} a minute', reply: ['…Thank you. I didn\'t want to be on my own, actually.', 'You don\'t have to say anything. This is nice.'] },
        { t: '"You don\'t have to be fine with me."', act: 'Tell {them} {they} needn\'t pretend', reply: ['No. I suppose I don\'t. That helps more than you\'d think.', 'Careful, {name}. I might take you up on that.'] }],
      wrong: [{ t: '"Cheer up. It might never happen."', act: 'Tell {them} to cheer up', reply: ['It already has. But thanks.', 'Right. Yes. I\'ll get right on that.'] }],
    },
    heartbroken: {
      act: 'Ask how {they}\'s holding up', ask: ['Hey. I heard. Are you all right?', 'You look like you haven\'t slept.'],
      open: ['I keep thinking about {o}. Stupid, isn\'t it?', 'I\'m fine. I\'m not fine. Ask me tomorrow.', 'Everyone keeps being kind. It makes it worse.'],
      kind: [{ t: '"It isn\'t stupid. It mattered."', act: 'Tell {them} it mattered', reply: ['It did. It really did. Thank you for saying so.', 'Thank you, {name}. Truly.'] },
        { t: 'Just hug them', act: 'Just hug {them}', reply: ['Oh. Oh, don\'t, I\'ll cry. …I\'m crying. Thank you.', 'Thank you. I needed that more than I knew.'] }],
      wrong: [{ t: '"Plenty more fish."', act: 'Make light of it', reply: ['I don\'t want fish, {name}.', 'Please don\'t.'] },
        { t: '"Honestly? I never liked {o}."', act: 'Say you never liked {o}', reply: ['Well. Now I feel worse. Thanks.', 'You could have said that a month ago.'] }],
    },
    hungover: {
      act: 'Tease {them} about last night', ask: ['Rough night?', 'Sunglasses indoors. Bold.'],
      open: ['Don\'t. Please. Not so loud.', 'I\'m told I had a wonderful time.', 'There was champagne, and then there was more champagne.'],
      kind: [{ t: 'Fetch them a coffee and some water', act: 'Fetch {them} a coffee and some water', reply: ['You\'re a saint. An actual saint.', 'You are my favourite person. Today. Possibly for ever.'] },
        { t: 'Speak very, very quietly', reply: ['Yes. Like that. Exactly like that.', 'Bless you.'] }],
      wrong: [{ t: '"You look terrible."', act: 'Say {they} looks terrible', reply: ['I feel worse, thank you.', 'And you look very loud.'] },
        { t: 'Suggest one more, to take the edge off', reply: ['Absolutely not. …Maybe later. No. No.', 'Go away, {name}.'] }],
    },
    angry: {
      act: 'Ask what\'s wrong', ask: ['Who\'s put you in this mood?', 'Whoa. What happened?'],
      open: ['Nobody. Everybody. {o}, mostly.', 'Don\'t get me started on {o}.', 'I\'m not angry. I\'m perfectly calm. Do I look calm?'],
      kind: [{ t: 'Let them say it all', act: 'Let {them} say it all', reply: ['…God, that\'s better. Sorry. You didn\'t need all that.', 'Thank you for not telling me to calm down.'] },
        { t: '"For what it\'s worth, I\'m on your side."', act: 'Take {their} side', reply: ['It\'s worth quite a lot, actually.', 'Good. Somebody should be.'] }],
      wrong: [{ t: '"Aren\'t you overreacting a bit?"', act: 'Say {they}\'s overreacting', reply: ['Oh, here we go.', 'Thank you, {name}. Very helpful.'] }],
    },
    happy: {
      act: 'Ask what\'s happened', ask: ['You look happy.', 'Look at you. What\'s happened?'],
      open: ['Do I? I suppose I am. It\'s been a lovely day.', 'Nothing. Everything. It\'s a good day, {name}.', 'Is it that obvious? Good.'],
      kind: [{ t: '"Tell me everything."', act: 'Ask for everything', reply: ['Everything? Sit down, then. It\'s a long everything.', 'Only if you buy the next round.'] },
        { t: '"It suits you."', act: 'Say happiness suits {them}', reply: ['Doesn\'t it? I\'d forgotten.', 'Stop it. …No, carry on.'] }],
      wrong: [{ t: '"What\'s got into you?"', act: 'Ask what\'s got into {them}', reply: ['Charming.', 'A good mood. You should try one.'] }],
    },
    love: {
      act: 'Ask who {they}\'s looking at', ask: ['You\'ve got that look. Who is it?', 'You keep looking over there.'],
      open: ['What look? There\'s no look. …Fine. {o}.', 'Am I that obvious? Don\'t tell {o}.', 'I don\'t know what you mean. {o} who?'],
      kind: [{ t: '"I think it\'s lovely."', act: 'Say it\'s lovely', reply: ['Do you? It is, isn\'t it. It\'s terrifying.', 'Thank you. Don\'t tell anyone.'] },
        { t: '"Your secret\'s safe with me."', act: 'Promise to keep the secret', reply: ['It had better be.', 'I know. That\'s why I said it.'] }],
      wrong: [{ t: '"Oh, not {o}."', act: 'Groan about {o}', reply: ['What\'s wrong with {o}?', 'Well, I didn\'t ask you.'] }],
    },
  },
  leaveIt: 'Leave it there',
  // their own words for the opening (better than the shared ones; a few of the cast)
  voices: {
    alix: { hungover: ['Is it morning? It feels like a rumour.', 'I lost an earring and possibly a whole evening.'], sad: ['It\'s nothing. It\'s the light. It does this to me sometimes.'], happy: ['Isn\'t it a perfect day? Come and swim.'] },
    celeste: { angry: ['I am not angry. I am organising my thoughts about {o}. Loudly.'], sad: ['I\'m fine. My lipstick is fine. Everything is fine.'], happy: ['Everything went exactly to plan. For once.'] },
    theo: { hungover: ['Shh. Shh. The sun is very loud today.'], happy: ['Wind\'s good. Life\'s good. Want to come out on the water?'] },
    luke: { sad: ['I\'m writing. Badly. It\'s fine, it\'s what I do.'], love: ['Nobody. There\'s nobody. Don\'t look at me like that.'] },
    remy: { love: ['I can\'t tell anyone. I want to tell everyone.'], sad: ['I swam it off. Mostly.'] },
    coco: { angry: ['I\'m not angry, I\'m just going to buy something expensive.'], hungover: ['These are the best sunglasses I own. I need all of them.'] },
    harper: { angry: ['I have a list. {o} is at the top of it. Underlined.'], sad: ['I\'m fine. I have three hundred pages to read by Friday.'] },
    isla: { sad: ['I\'ve drawn the same window four times. It still won\'t come out right.'], love: ['It\'s like the second act, when the music changes.'] },
    lola: { sad: ['Some days the house is very big and very quiet.'], hungover: ['Last night I was a movie star. This morning I\'m the morning after.'] },
    max: { hungover: ['Hungover? Me? This is just my face.'], angry: ['{o} can go and — no. No. I\'m being good.'] },
    jules: { angry: ['Angry? I\'m delighted. I\'m taking notes.'], love: ['Love is for poets, darling. …Don\'t repeat that I hesitated.'] },
    grant: { angry: ['I\'d rather not discuss it.'] },
    saskia: { love: ['Do you ever just feel the sea is on your side?'], happy: ['The light today. Did you see the light?'] },
    dev: { angry: ['It\'s fine. I don\'t get angry. I get even. Quietly.'] },
    charlie: { sad: ['One soldiers on. Isn\'t that what one does?'] },
    tatiana: { angry: ['Count of eight. One. Two. …I am calm.'], sad: ['My mother says sadness is bad for the line.'] },
  },
  // how they remember it (lines.memory kinds)
  memory: {
    kind_word: ['You were kind to me {when}. I haven\'t forgotten.', 'Thank you for {then}. You didn\'t have to.'],
    wrong_word: ['You weren\'t very kind {when}, you know.', '"Cheer up," you said. I remember.'],
  },
};
