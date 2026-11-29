// Minds (engine/sim/voice.js, sim/regard.js, sim/crowds.js): an inner voice that fits the moment, people who remember the
// evening and notice you walk in, and crowds that behave like people. See data/SCHEMA.md, "Minds".
//
// A line can be a plain string, or tagged: { t, h, at, not, se, wx, with, d, dark }
//   h: a part of the day ('dawn', 'morning', 'noon', 'afternoon', 'day', 'golden', 'evening', 'night', 'late') or [from, to] in hours
//   at: where it can be thought: 'in', 'out', 'home', 'own' (your own home), 'theirs' (someone else's), 'venue', 'restaurant',
//       'diner', 'bar', 'counter', 'shop', 'beach', 'water', 'street', 'garden', 'party', and the kinds below ('club'); not: never there
//   se: seasons; wx: weathers ('clear', 'heat', 'wind', 'rain', 'storm', 'fog', 'snow'); with: 'date', 'company', 'known', 'crowd',
//   'alone'; d: weekdays ('Friday'); dark: true (after dark) or false (in daylight)
// {name} you, {place} where you are, {day} today, {who} whoever it's about (or whoever is with you).
// Nothing here says anything about the thing nobody talks about.
export default {
  voice: {
    // a line that names an hour is only thought at that hour (on top of lines.nature.sense's weather and seasons)
    hours: [
      ['\\bthis morning\\b|^morning\\b|\\bmorning at\\b|\\bgood morning\\b|coffee first|nobody is up|the day hasn.t decided', 5, 12], ['\\bdawn\\b|first light', 4, 8.5],
      ['\\bbreakfast\\b', 5.5, 11.5], ['\\bafternoon\\b', 11.5, 18.5], ['\\blunch\\b', 11, 15.5], ['\\bnoon\\b', 11, 14.5],
      ['golden hour|goes pink|\\bsunset\\b|\\bdusk\\b', 16.5, 21.5], ['\\bthis evening\\b|^evening\\b|\\bevening\\.', 16.5, 24],
      ['\\btonight\\b', 12, 5], ['\\bmidnight\\b|small hours|^late\\b|\\bat this hour of the night|the night has|in the morning,? the neon|two in the morning', 22, 5],
    ],
    inside: 'across the room|\\bthe room\\b|\\bceiling\\b|\\bcurtains\\b|\\bthe windows?\\b|\\bsheets\\b|\\bpillow|\\blamplight\\b|\\bcandlelight\\b|\\bthe house\\b',
    outside: 'sun in your eyes|salt on your skin|\\bthe sea is\\b|\\bon the sand\\b|\\bthe tide\\b|\\bthe sky\\b|\\bstars\\b|\\bthe breeze\\b|the light goes',
    sun: 'sun in your eyes|sun cream|sun on your|in the sun\\b|\\bsunlit\\b|the afternoon is long and gold',
    dark: 'the dark at the windows|\\bstars\\b|lamps are on|the neon',
    light: 'in daylight|\\bbright\\b',
    // the kinds of place, for `at`, beyond what the engine knows (a venue's kind, a home, the ground under you)
    kinds: { club: { scenes: ['dune_club', 'linden_club'] }, wharf: { places: ['wharf', 'ice_cream', 'marina'] }, bookshop: { scenes: ['bookshop'] } },
    notHome: ['dune_club', 'linden_club', 'saint', 'dots_diner', 'bookshop', 'boutique', 'gallery', 'cinema', 'church', 'pharmacy', 'florist', 'hardware', 'law_office', 'village_theatre', 'barn_studio', 'atelier', 'salon'],
    every: { calm: 150, lively: 45 }, // game minutes between thoughts of one kind (half of it between any two)
    again: 2880, // a thought isn't thought twice within two days
    // taking someone over: the first thing you think (their own `voice.inner.intro`, or `wake` at home in the morning, come first)
    intro: [
      { t: 'Morning. The house is still asleep and the coffee is yours alone.', h: [6, 11], at: 'own' },
      { t: 'Somebody else\'s kitchen, somebody else\'s morning. You find the cups on the second try.', h: [6, 11], at: 'theirs' },
      { t: 'The sea is flat and silver. Nobody is up but the gulls.', h: [5, 9], at: ['beach', 'water'], wx: ['clear', 'heat', 'wind'] },
      { t: 'The tide out, the towels not down yet, the lifeguard yawning in his chair.', h: [6.5, 10], at: 'beach', se: ['summer'] },
      { t: 'The town at this hour smells of coffee and hosed-down pavement.', h: [6.5, 10.5], at: 'street' },
      { t: 'Morning at {place}. The day hasn\'t decided what it is yet.', h: [6, 11.5], not: 'home' },
      { t: 'Coffee first. Then everything else.', h: [6, 11] },
      { t: 'The middle of the afternoon, and nowhere you have to be.', h: [12.5, 17.5] },
      { t: 'An afternoon at home, the house ticking in the heat, nothing that can\'t wait.', h: [12.5, 18], at: 'home', se: ['summer'] },
      { t: 'Early evening. The light softening, the house going quiet around you.', h: [17.5, 20.5], at: 'home' },
      { t: '{day} afternoon at {place}. The whole weekend is still ahead.', h: [12, 17.5], d: ['Friday', 'Saturday'], not: ['party', 'home'] },
      { t: 'Monday at {place}, and the whole week still ahead of you.', h: [12, 18.5], d: ['Monday'], not: ['party', 'home'] },
      { t: 'The afternoon is long and gold and it smells of sun cream.', h: [12, 18], at: 'out', wx: ['clear', 'heat'], se: ['summer'] },
      { t: 'Salt on your skin, sun in your eyes, nowhere you have to be.', h: [11, 18], at: ['beach', 'water'], wx: ['clear', 'heat'] },
      { t: 'An afternoon indoors, the blinds half down, the heat waiting outside the door.', h: [12.5, 17.5], at: 'in', wx: ['heat'], se: ['summer'] },
      { t: 'Rain on the windows. An afternoon for staying exactly where you are.', h: [12, 18], at: 'in', wx: ['rain', 'storm'] },
      { t: 'The light goes pink over {place}. Somebody, somewhere, is already having a party.', h: [18, 21], at: 'out', wx: ['clear', 'heat', 'wind'] },
      { t: 'Golden hour. Everyone looks better. Everyone knows it.', h: 'golden', at: 'out', wx: ['clear', 'heat', 'wind'] },
      { t: 'The lamps are on, and {place} has its evening voice.', h: [18, 23.5], at: 'in', dark: true },
      { t: 'Candles on every table, white linen, the dark coming down outside.', h: [19, 24], at: 'restaurant' },
      { t: 'Ice in glasses, a piano somewhere, the evening getting its second wind.', h: [19, 24], at: ['bar', 'club'] },
      { t: 'Evening. Time to be somebody.', h: [17.5, 21.5], not: 'own' },
      { t: 'Your own lamp, your own chair. The evening can take as long as it likes.', h: [19, 24], at: 'own' },
      { t: 'Late. The kind of late that becomes a story.', h: 'late', not: 'own' },
      { t: 'The night has a pulse, and you can feel it.', h: 'night', at: ['party', 'bar'] },
      { t: 'Two in the morning, the neon humming, coffee that tastes of the pot.', h: [0.5, 5], at: 'diner' },
      { t: 'The house is dark but for one lamp, and the lamp is yours.', h: [23, 5], at: 'own' },
      { t: 'Somewhere a door bangs and a girl laughs.', h: 'night', at: 'out' },
    ],
    // walking in somewhere, the first time today, now and then
    places: [
      { t: 'Tissue paper, a little bell over the door, a price you pretend not to see.', at: 'shop' },
      { t: 'The smell of coffee and warm butter gets to you before the door shuts.', at: 'counter', h: [7, 12] },
      { t: 'Silver on china, low voices, a cork somewhere. Nobody here is in a hurry.', at: 'restaurant', h: [18.5, 23.5] },
      { t: 'A long white lunch going on all round you, the windows open.', at: 'restaurant', h: [12, 15.5] },
      { t: 'The jukebox picks a song nobody chose. Somebody sings along anyway.', at: 'diner', h: [21, 5] },
      { t: 'Red booths, chrome, pie under glass. The coffee is terrible and perfect.', at: 'diner', h: [6, 21] },
      { t: 'The bartender remembers your drink before you do.', at: 'bar', h: [17, 4] },
      { t: 'Tennis whites, the click of a ball somewhere, somebody\'s mother calling a name.', at: 'club', h: [9, 18] },
      { t: 'Other people\'s houses have their own smell: lilies, polish, a life you only visit.', at: 'theirs' },
      { t: 'Home. You hadn\'t noticed you were tired until the door shut behind you.', at: 'own', h: [18, 3] },
      { t: 'A child is losing a long argument with the tide.', at: 'beach', h: [10, 18], se: ['summer'], wx: ['clear', 'heat', 'wind'] },
      { t: 'Somebody\'s radio, down the beach, playing the song from last summer.', at: 'beach', h: [11, 19], se: ['summer'], wx: ['clear', 'heat'] },
      { t: 'The beach after dark: the sea breathing, the sand cold, a bonfire far along.', at: 'beach', h: [21, 3], se: ['summer', 'spring'] },
      { t: 'Shop windows going gold one by one.', at: 'street', h: [18.5, 22], dark: true },
      { t: 'A bicycle bell, gulls on the roofs, the bakery door propped open.', at: 'street', h: [7, 12] },
      { t: 'Cut grass and the tick of a sprinkler somewhere out of sight.', at: 'garden', h: [8, 19], se: ['summer'], wx: ['clear', 'heat'] },
      { t: 'The fog takes the end of the street, then the street.', at: 'out', wx: ['fog'] },
      { t: 'The rain comes in soft and sideways. Nobody hurries.', at: 'out', wx: ['rain'] },
      { t: 'Snow on the dunes. It hardly seems allowed.', at: ['beach', 'garden'], wx: ['snow'] },
    ],
    // walking into tonight's party
    party: [
      { t: 'The music is too loud and exactly right.', h: [20, 4] },
      { t: 'Someone hands you a glass before you\'ve crossed the room.', at: 'in' },
      { t: 'Every head turns, then pretends it didn\'t.' },
      { t: 'Lanterns in the hedges and a bass line coming up through the grass.', at: 'out', dark: true },
      { t: 'Half the East End is here, and the other half is on its way.', h: [21, 1] },
    ],
    // now and then, a thought that belongs to this hour and this place (very sparingly)
    thoughts: [
      { t: 'The water takes the weight off everything.', at: 'water', se: ['summer'] },
      { t: 'Stars, and the sea breathing in the dark.', at: 'beach', h: [21.5, 4], wx: ['clear'] },
      { t: 'With {who} beside you the way is shorter than it was.', at: 'out', with: 'company' },
      { t: 'The quiet is the good kind tonight.', at: 'own', h: [21, 3], with: 'alone' },
      { t: 'Somebody laughs at the next table, and the whole room is warmer for it.', at: ['restaurant', 'diner', 'bar'], with: 'crowd' },
      { t: 'A breeze off the water, just when you needed one.', at: 'out', h: [11, 18], se: ['summer'], wx: ['clear', 'heat'] },
      { t: 'Wet leaves, woodsmoke, the year turning.', at: 'out', se: ['autumn'] },
      { t: 'Cold air that tastes of the sea. Your cheeks sting with it.', at: 'out', se: ['winter'] },
      { t: 'Blossom on the wind, everything green and new.', at: 'out', se: ['spring'], h: 'day' },
    ],
    // someone of the cast here, as you see them now ({who}, {outfit}); a stance comes from what just happened between you
    notice: {
      outfit: [{ t: '{who} in {outfit}.' }, { t: '{who}, in {outfit}. Of course.' }, { t: 'There\'s {who}, in {outfit}, pretending not to know everyone is looking.', with: 'crowd' }, { t: '{who}, across the room, in {outfit}. The room has noticed.', at: 'in' }],
      fight: ['{who} is here. Of course {who} is here.', 'You find something very interesting to look at that isn\'t {who}.'],
      kiss: ['{who}. Your face goes warm before you can stop it.', 'You don\'t look at {who}. You look at {who}.'],
      date: ['{who}, here. You both pretend that\'s a coincidence.', '{who} catches your eye and doesn\'t let go of it.'],
      flat: ['{who}. A polite little wave. That\'s about where you are.'],
      friends: ['{who}! The evening just got better.'],
      stoodUp: ['{who}, laughing with someone, as if nothing happened. Maybe nothing did, for them.'],
      cool: ['{who} has seen you. {who} is choosing not to.'],
    },
    // afterwards: what comes back to you about what just happened ({who}); wait: minutes before, within: minutes it stays
    // with you, apart: only when you're not with them still
    after: {
      date: { wait: 15, within: 720, apart: true,
        good: ['{who}\'s laugh is still somewhere in your ear.', { t: 'You walk the long way home, replaying one thing {who} said.', at: 'out', dark: true }, { t: 'Your shoes in your hand, still smiling about {who}.', at: ['own', 'out'], h: 'night' }, { t: 'You wake up thinking about {who}. Then you let yourself.', h: 'morning' }],
        flat: ['It was nice. You keep telling yourself it was nice.', 'Pleasant. Polite. You wish it had been more than that, and you can\'t say why it wasn\'t.'] },
      evening: { wait: 15, within: 720, apart: true, good: ['A good evening. The kind that makes the town feel smaller, in the nice way.', '{who} was good company. You\'d forgotten how good.'] },
      kiss: { wait: 10, within: 360, apart: true, lines: ['You can still feel it. You touch your mouth without meaning to.', 'Your heart is doing something ridiculous. You let it.', 'Nobody saw. Probably. You find you don\'t much care.'] },
      fight: { wait: 8, within: 240, apart: true, lines: ['You think of three better things you could have said. Too late for all of them.', 'Your hands are still shaking a little.', 'You go over it again. You still don\'t come out of it well.'] },
      scene: { wait: 12, within: 300, lines: ['You keep seeing their faces. You weren\'t meant to be there for that.', 'Other people\'s lives, up close. It stays with you.'] },
      stoodUp: { wait: 4, within: 300, lines: ['An empty chair has a particular silence.', 'You tell yourself something must have come up. You almost believe it.', 'You stop watching the door.'] },
      treated: { wait: 25, within: 600, apart: true, lines: ['{who} signed for it before you could reach for your bag. Being looked after, once in a while, is no bad thing.'] },
      party: { wait: 20, within: 900, lines: [{ t: 'The music follows you down the road, fainter and fainter.', at: 'out', dark: true }, { t: 'Last night arrives in pieces, mostly the good ones.', h: 'morning' }, { t: 'Your feet ache in the best way.', h: [0, 5] }] },
    },
  },

  // the people around you: the evening remembered, and walking in
  regard: {
    coolDays: 1.5, // how long someone you stood up stays cool (their nature and a date add to it)
    cool: { stood_up: ['A cool little nod, and their eyes go somewhere past you.', '"Oh. It\'s you."', '"I waited, you know. {When}."'] },
    mended: { stood_up: ['"I\'ve decided to forgive you for {then}. Don\'t make me regret it."', '"We\'re all right. I was cross. I\'m not now."'] },
    sorry: ['"About {then}. I\'m so sorry. I meant to come, and then I didn\'t."', '"I owe you an evening. I know. I know."'],
    after: { date: ['"{Then} was lovely. I keep thinking about it."', '"There you are. I was hoping I\'d run into you after {then}."'], friends: ['"{Then} was fun. We should do that more."', '"I\'m still laughing about {then}."'] },
    note: { date: ['Thank you for {then}. I haven\'t stopped smiling, which is very inconvenient.', 'I\'m still at {place} in my head. Thank you for {then}.'], friends: ['Thank you for {then}. Let\'s not leave it so long next time.'], flat: ['Thank you for {then}. It was nice to see you.'] },
    saw: { together: ['You two look good together.', 'Well, well. Look at you two.'], partner: ['Enjoying yourself, {name}?', 'Don\'t mind me.', '{other}. Of course.'] },
    notice: { love: ['There you are.', 'Hello, you.'], friend: ['{name}! Over here.', 'Hey, you.'], room: ['There\'s room here, {name}. Sit.', 'Come and sit with us.'] },
  },

  // what people remember (merged into lines.memory; {place}, {when}, {When}, {then}, {Then}, {other}, {name})
  memory: {
    evening: ['{Then} was lovely. We should do it again.', 'I keep thinking about {then}, at {place}.', 'Thank you again for {then}.'],
    quarrel: ['We should talk about {then}. Or not. I\'m still deciding.', 'I\'m not angry any more. Much.'],
    insulted: ['I heard every word {when}. So did everyone else.', 'I haven\'t forgotten what you said at {place}.'],
    drink_thrown: ['I had to send that dress to the cleaners. I sent you the bill in my head.', 'People still ask me about {place}. Thank you for that.'],
    apologised: ['You said sorry. I noticed. People don\'t, much, out here.'],
    stood_you_up: ['I still feel terrible about {then}.', 'Let me make {then} up to you. Please.'],
    saw_together: ['I saw you and {other} at {place}. You looked happy. I liked that.', 'You and {other}, {when}. I approve, for what it\'s worth.'],
    saw_with: ['I saw you with {other} at {place}.', '{other} and you, {when}. I\'m not going to ask.'],
  },

  // their own words for it, in their voices (merged into world.romance voices: regard.*, memory.*)
  voices: {
    grant: {
      regard: { after: { date: ['"{Then}. I don\'t usually enjoy dinner. I did."', '"I kept the receipt from {then}. I never keep receipts."'], friends: ['"{Then} was useful. And pleasant. A rare combination."'] },
        cool: { stood_up: ['"I had my assistant cancel the rest of my evening. Then I sat there."', 'A nod, exactly as warm as the weather.'] }, sorry: ['"{Then}. Something came up. That isn\'t an excuse; it\'s an explanation."'],
        note: { date: ['{Then} was not in my calendar. It should have been. — G.H.'], friends: ['Thank you for {then}. — G.H.'] } },
      memory: { evening: ['"{Then} was a good evening. I don\'t have many."'], treated: ['"You paid, {when}. Nobody pays for me. I\'m still deciding how I feel about it."'] },
    },
    lola: {
      regard: { after: { date: ['"Honey. {Then}. I\'m still wearing it."', '"{Then} was the realest thing I\'ve done all summer. Don\'t tell anyone."'], friends: ['"{Then} was a riot, honey. Let\'s be trouble again soon."'] },
        cool: { stood_up: ['"Oh, it\'s you. I sat there in my good dress, you know. My good dress."'] }, sorry: ['"I know. {Then}. I\'m a terrible person, honey. Let me buy you a drink with somebody else\'s money."'],
        note: { date: ['I can still taste {then}. Come find me. — L.'], friends: ['You\'re a doll. {Then} saved my week. — Lola'] } },
      memory: { evening: ['"{Then}, at {place}. I\'m keeping that one, honey."'], they_paid: ['"Somebody bought me dinner {when} and didn\'t want anything. I\'m still suspicious."'] },
    },
    alix: {
      regard: { after: { date: ['"{Then}. I\'m not going to be normal about it. Just so you know."'], friends: ['"{Then}! Again. Tonight, if you can stand me."'] },
        cool: { stood_up: ['"Oh. Hi." She doesn\'t quite look at you.'] }, sorry: ['"{Then}. God, I\'m sorry. I lost track of everything. That\'s not new, I know."'],
        note: { date: ['Woke up still in {then}. Don\'t laugh. — A'] } },
    },
    celeste: {
      regard: { after: { date: ['"{Then} was very nice. I\'ve made a note."'], friends: ['"{Then} was lovely. I\'ve put the next one in the diary."'] },
        cool: { stood_up: ['"I had a table for two {when}. I don\'t usually have to explain that to the waiter."'] }, sorry: ['"I owe you an apology for {then}. I don\'t say that often. Write it down."'],
        note: { date: ['Thank you for {then}. It was, I think, a success. — C'], friends: ['Thank you for {then}. Same time next week. — C'] } },
    },
    max: {
      regard: { after: { date: ['"{Then}. I wrote half a song about it. You can hear the other half if you\'re good."'], friends: ['"{Then}, darling. Best night of the week. Low bar. You cleared it anyway."'] },
        cool: { stood_up: ['"Look who it is. I played to an empty chair {when}. Good acoustics."'] }, sorry: ['"{Then}. I was a wreck. I\'m less of a wreck today. Forgive me?"'] },
    },
    isla: {
      regard: { after: { date: ['"I drew {then}. All of it. Don\'t ask to see it."'], friends: ['"{Then} was lovely. I\'d forgotten I could laugh like that."'] },
        cool: { stood_up: ['"Oh. Hello." She looks down at her sketchbook and stays there.'] }, sorry: ['"{Then}. I\'m sorry. My ankle, and then my nerve. Mostly my nerve."'] },
    },
    harper: {
      regard: { after: { date: ['"{Then}: nine out of ten. I\'m keeping one in reserve."'], friends: ['"{Then} was good. Efficient fun. My favourite kind."'] },
        cool: { stood_up: ['"I billed you for {then}. Not in money. In my opinion of you."'] }, sorry: ['"{Then} was my fault. I\'ve put it on the list of things I\'m sorry for. It\'s short. You\'re on it."'] },
    },
    charlie: {
      regard: { after: { date: ['"{Then} was... I\'ve been trying to find the word all day. Lovely. That\'s not it. Better than lovely."'], friends: ['"Thank you for {then}. Really. I mean that."'] },
        cool: { stood_up: ['"Hello." Very correct, very polite, and nothing behind it.'] }, sorry: ['"{Then}. I\'m so sorry. There\'s no excuse. I\'ll make it up to you, properly."'] },
    },
  },

  // the crowd: how often strollers walk together, how much room people keep
  // ==== SPEECH ==== how people talk to you (engine/sim/voice.js: G.voice.speak, hello, beat, room; see SCHEMA.md "minds.js").
  // A spoken line may be tagged like a thought ({ t, h, at, not, se, wx, with, d, dark }) and also by the speaker's moment:
  //   pose: 'sit' | 'stand' | 'lie' | 'swim' | 'phone' | 'seated' (sitting or lying); act: what they're doing ('paint', 'work',
  //   'drink', 'swim', 'eat'...: their routine's act); phone: true / false; rel: who you are to them, any of 'new' (a first
  //   meeting), 'met', 'kin', 'partner', 'crush', 'rival', 'cool', 'close', 'friend', 'warm', 'years', 'neutral'; notRel;
  //   to / notTo: only to (never to) these people; since: [from, to] minutes since you last spoke; or: [tags, tags] (any of them).
  speech: {
    recent: { pair: 2880, by: 240, any: 60 }, // the same words to you within two days, by them to anyone within four hours, by anyone near within an hour: something else first
    tagged: .7,     // how often a tagged line that fits wins over a plain one
    extra: .5,      // how often a light beat (your clothes, what they want, their mood) follows a hello
    beats: ['memory', 'heard', 'thanks', 'rep', 'outfit', 'want', 'mood'], // which one, if several could follow a hello
    light: ['outfit', 'want', 'mood'],
    notFirst: ['memory', 'heard', 'thanks', 'rep'], // a first meeting knows none of these
    phoneBeats: ['memory', 'heard', 'thanks', 'mood'],
    topics: { outfit: '\\b(wear|wore|wearing|dress|outfit|shirt|hat|suit)\\b', rep: 'everyone says|they say|people say', heard: '\\bheard\\b|someone told|the word at' }, // a beat on what the hello already said
    kinTie: 'family|sister|brother|cousin|mother|father|daughter|\\bson\\b|grand',
    // words that need a moment: a line matching the pattern is only said when the speaker's moment fits the tags
    cues: [
      ['(?:^|[.!?\\u2014]\\s*)(?:come(?: and|,)? )?(?:do )?sit(?: down| here| with me| anyway| next to me|, sit)?[.,!?]|pull up a chair|take a seat|budge up|have a seat', { or: [{ pose: 'seated' }, { at: ['home', 'venue', 'party'], phone: false }] }],
      ['paint on my hands|my brushes|wet paint|I\'m painting|turpentine', { or: [{ act: ['paint', 'sketch'] }, { at: 'own' }] }],
      ['\\bcome in\\b|mind the dust sheets|make yourself (?:at home|comfortable)|welcome to my|in this house|my house is', { at: 'own', phone: false }],
      ['\\blook at (?:me|you|this|that|it|him|her)\\b|\\byou look\\b|you\'re wearing|\\bthat dress\\b|\\bthat shirt\\b|come here|over here|stand (?:there|still)|turn around|a (?:new |friendly )?face\\b|\\byour face\\b|the light\'?s better|let me look|there you are|hold still|chin down|you smell|great bones|you look expensive|across the room|\\bin here\\b|who are you wearing|is it a costume', { phone: false }],
      ['i\'d rather be at home|wish i was at home|i\'m always at home', { not: 'own' }],
      ['with the sun\\b|this (?:whole )?street\\b', { at: 'out', dark: false }],
      ['this champagne|turning a glass|my glass|this drink|the ice in|what are you drinking|one more round|another round', { or: [{ act: ['drink', 'dance'] }, { at: ['bar', 'party', 'venue', 'club'] }] }],
      ['watching the water|the water over your shoulder|look at the (?:sea|water|waves|swell)|\\bthe swell\\b', { at: ['beach', 'water', 'wharf'], phone: false }],
      ['(?:this|the) light\\b(?! (?:summer|lunch|meal|supper|dinner))', { dark: false, phone: false }],
      ['\\byour (?:mother|father|mum|mom|dad|parents|people)\\b|how\'?s your family|everything all right at home', { notRel: 'kin' }],
      ['\\bback again\\b|\\byou again\\b|\\bstill here\\b|\\bhi again\\b|\\bwhere were we\\b|\\bback so soon\\b|\\bcame back\\b|you\'re back\\b|back for more', { since: [0, 240] }],
      ['haven\'t seen you in (?:a while|ages|weeks)|long time no see|where have you been|been ages', { since: [1440, 1e9], notRel: 'new' }],
      ['new face|have we met|nice to meet|pleased to meet|you must be new|you\'re new\\b|don\'t think we\'ve (?:met|been introduced)|don\'t believe we\'ve|how do you do|whose guest are you|I\'m (?:Alix|Celeste|Charlie|Coco|Dev|Grant|Harper|Isla|Jules|Lola|Luke|Max|Remy|Saskia|Tatiana|Theo)\\b', { rel: 'new' }],
      ['your usual suite|the key to 4b|as usual', { rel: ['years', 'friend'] }],
      ['\\bmind the (?:floor|mud|hose|sandcastle)\\b|stool\'?s yours|sit anywhere|what\'ll (?:it be|you have)|coffee\\?|pie\'?s good|browse\\. break nothing|welcome to the dune club|may I take that|the kitchen\'?s hot|the tomatoes are ripe|we\'re nearly done|the booth\'?s a church|i\'ve got the good gin', { act: ['work', 'cook', 'play', 'shoot'], phone: false }],
      ['\\bon shift\\b|\\bon the clock\\b|\\bon duty\\b|i\'m working\\b|table of six|in the middle of a sauce|my shift', { or: [{ act: ['work', 'cook', 'play', 'shoot', 'lifeguard', 'train'] }, { h: [6, 18] }] }],
      ['the tide\'?s turning|paddl|past the break|dawn patrol', { at: ['beach', 'water'] }],
    ],
    // the world's own greetings by who you are to each other, when someone's own voice has none that fits
    greet: {
      first: ['Hello. I don\'t think we\'ve met.', 'Oh, hello there.', 'Hi. You\'re new to me, and nobody\'s new out here.', 'Hello. Are you staying on the East End?', 'Hi there. Lovely to meet you.'],
      neutral: ['Hello, {name}.', 'Oh, hi, {name}.', '{name}. Hello.', 'Hi, {name}. How are you keeping?'],
      warm: ['{name}! Good to see you.', 'Oh, {name}. Hello, you.', 'There you are, {name}.'],
      old: ['{name}. Same faces every summer. Yours I don\'t mind.', 'Oh, {name}. How many summers is it now?', '{name}. Of course. Who else would it be.'],
      cool: ['Oh. {name}.', 'Hello.', '{name}. Hello.'],
      kin: ['{name}. There you are.', 'Oh, it\'s you. Good.'],
      again: ['Back again?', 'You again. Good.', 'Where were we?', 'Still here? Me too.'],
      phone: ['Hello? Oh, {name}. Hello.', 'Hello? Yes. Oh, it\'s you.', 'Hello, {name}. The line\'s crackly. Go on.'],
    },
  },
  // ==== /SPEECH ====
  crowds: { together: .35, apart: 9, push: 26 },
};
