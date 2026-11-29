// The families, and the people back home (engine/sim/kin.js as G.kin; shapes in SCHEMA.md, "kin.js").
// Who they are comes from the cast bible ("The families (in the background)", "Sloane's family", "Luke's sister", the family
// houses) and the characters' own stories (lore.js). The roads are closed since the Surge: nobody new comes to the East End,
// so the families who visit are the ones already out here; everyone else is a letter or a voice on the line.
// Nothing here is about the vanished girl except one line at the Grand Dune table (a place laid that nobody sits in), which
// only repeats what Caroline already says (background.js).
export default {
  pace: { letterGap: 2, approvalHour: 9, romance: 15, cool: -20, warm: 30, coolBy: 1.5, warmBy: 1 },
  words: { family: 'Family', expected: 'Your family expects you', asked: '{who} asked you', now: '{what} · {time}' },
  // what their card says when they're with family (merged into lines.nature.mind)
  mind: { family: ['With family: {place}.', 'Family, {place}.'], committee: ['On the Benefit committee: {place}.'], business: ['A business dinner: {place}.'], lunch: ['Lunch: {place}.'], appointment: ['An appointment: {place}.'] }, // DUTIES: committee, business, lunch, appointment

  // what the families see in whoever you are (tags their taste weighs), and by role for everyone else
  standing: {
    alix: ['old'], celeste: ['old'], harper: ['old'], theo: ['old'], charlie: ['old'], jules: ['new'], dev: ['new'], max: ['new'], grant: ['new'], coco: ['new'],
    isla: ['artist'], tatiana: ['artist'], luke: ['local', 'artist'], remy: ['local'], saskia: ['model'], lola: ['nobody'],
    family_elder: ['old'], family_parent: ['old'], socialite: ['old'], heir: ['old'], older_man: ['old'], refugee: ['nobody'], worker: ['local'], farmer: ['local'],
    waitress: ['local'], staff_hotel: ['local'], shopkeeper: ['local'], local: ['local'], artist: ['artist'], photographer: ['artist'], model: ['model'], chef: ['local'], bartender: ['local'],
  },

  families: [
    { id: 'vanderhalte', name: 'the Vanderhaltes', members: ['margaret', 'caroline', 'bianca', 'peter', 'lydia', 'simon', 'tessa', 'robert', 'elise', 'hunter'], children: ['harper', 'theo'], heads: ['margaret', 'caroline'] },
    { id: 'hart', name: 'the Harts', members: ['richard', 'delphine'], children: ['alix'], heads: ['richard', 'delphine'] },
    { id: 'arden', name: 'the Ardens', members: ['diana', 'kowalski'], children: ['celeste'], heads: ['diana'] },
    { id: 'moreau', name: 'the Moreaus', members: ['henri', 'annika', 'milo'], children: ['isla'], heads: ['henri', 'annika'] },
    { id: 'lin', name: 'the Lins', members: ['dlin', 'pamela', 'madison'], children: ['coco'], heads: ['dlin', 'pamela'] },
    { id: 'calloway', name: 'the Calloways', members: ['frank', 'grace'], children: ['remy'], heads: ['frank', 'grace'] },
    { id: 'dunn', name: 'the Dunns', members: ['walt', 'ellen', 'ada', 'lacey'], children: ['luke'], heads: ['walt', 'ellen'] },
    { id: 'ashby', name: 'the Ashbys', members: ['winthrop', 'eleanor', 'nick'], children: ['charlie'], heads: ['winthrop', 'eleanor'] },
    { id: 'malhotra', name: 'the Malhotras', members: ['raj', 'sunita', 'kamala'], children: ['dev'], heads: ['raj', 'sunita', 'kamala'] },
    { id: 'belova', name: 'the Belovas', members: ['irina'], children: ['tatiana'], heads: ['irina'] },
    { id: 'delacroix', name: 'the Delacroixs', members: ['delacroix'], children: ['max'], heads: ['delacroix'] },
  ],

  // their taste in the people their children bring round (tags ×4; reputation dimensions; polish; sober = how much drink counts against you)
  // and the first thing they say on meeting you (warm, mild, cool)
  people: {
    margaret: { taste: { old: 3, new: -3, nobody: -3, local: -1, artist: 1, polish: 2, wild: -1.5, kind: .5, sober: 2 },
      first: { warm: ['You may sit near me at dinner. Not beside. Near.', 'Good shoes. One can always tell.'], mild: ['How do you do.'], cool: ['And you are? No. Don\'t tell me. It won\'t stay.', 'One of the new people. How brave of you.'] } },
    caroline: { taste: { old: 2, new: -1, polish: 2, reliable: 1.5, wild: -1, sober: 1.5 },
      first: { warm: ['How lovely. Do you sail? Never mind. Sit down.'], mild: ['Hello. You must be one of Harper\'s. Or Theo\'s. One loses track.'], cool: ['Oh. Hello. Do mind the rug.'] } },
    bianca: { taste: { old: 1, glam: 1, base: -2 }, first: { warm: ['Oh, I like you. Don\'t tell Harper. It\'ll ruin her week.'], cool: ['How nice. Harper always did collect strays.'] } },
    peter: { taste: { new: 1.5, old: 1, base: 2 }, first: { warm: ['Pleasure. If you ever want to talk property, I\'m the sane one in this family.'], cool: ['Hello. Excuse me, I have to see a man about a lawn.'] } },
    richard: { taste: { base: 10, glam: 1, kind: 1, wild: .3 }, first: { warm: ['Any friend of my girl\'s. Sit, I\'ll make you a proper drink.', 'You like Otis? Then we\'ll get on.'], cool: ['Hello there. Alix\'s friend? Alix has a lot of friends.'] } },
    delphine: { taste: { kind: 2, heart: 1, base: 6 }, first: { warm: ['You\'re kind to her. I can see it. Come in, mind the candles.'], cool: ['Bonsoir. You\'ll forgive me, I don\'t really go out.'] } },
    diana: { taste: { old: 1, new: 1, glam: 1, reliable: 1.5, polish: 1 }, first: { warm: ['You\'re the one with opinions. Good. Celeste needs a fair fight.'], mild: ['Diana Arden. I\'d shake hands, but I\'m expecting a call.'], cool: ['I\'ll remember your face. It\'s my job.'] } },
    kowalski: { taste: { base: 12, new: 2 }, first: { warm: ['Hey! Any friend of the kiddo\'s! Call me Buzz. Everybody does. Celeste doesn\'t.'], cool: ['Hey, pal! Great to meet ya. Love the, uh. All of it.'] } },
    henri: { taste: { artist: 2, base: 4, snob: -.5 }, first: { warm: ['Ah, Isla\'s friend. She has excellent taste in people, if not in fathers.'], cool: ['Enchanté. You\'ll excuse me, I have a lecture in my head.'] } },
    annika: { taste: { kind: 1.5, heart: 1, base: 6 }, first: { warm: ['Isla never brings anyone home. Sit, sit. Have you eaten? You haven\'t.'], cool: ['Hello. Isla didn\'t say. Isla never says.'] } },
    milo: { taste: { base: 9, wild: 1, glam: 1 }, first: { warm: ['You\'re friends with my sister? She has friends? This is huge.'], cool: ['Oh. Hey. Are you the one with the car?'] } },
    dlin: { taste: { reliable: 1.5, base: 2 }, first: { warm: ['Coco\'s friend. Good. She needs people who show up.'], cool: ['Hello. Coco\'s very busy, you know.'] } },
    pamela: { taste: { old: 1, glam: 1.5, polish: 1.5 }, first: { warm: ['Oh, you\'re lovely. Coco, why didn\'t you say she was lovely?'], cool: ['How do you do. We\'re a very busy household.'] } },
    madison: { taste: { reliable: 1, base: 0 }, first: { warm: ['Hi! Coco never introduces me. I\'m Madison. I row. And debate. And tennis.'], cool: ['Hi. I\'m Madison. The perfect one, apparently.'] } },
    frank: { taste: { local: 2, wild: -2.5, sober: 3, kind: 1, reliable: 1.5, glam: -.5 }, first: { warm: ['Good to know you. Remy speaks well of you. She doesn\'t speak much.'], cool: ['Evening. Remy has curfew at ten. Just so it\'s said.'] } },
    grace: { taste: { kind: 2, wild: -2, sober: 2, local: 1 }, first: { warm: ['Welcome. Mind the plastic on the good sofa, it squeaks.'], cool: ['Hello. Remy, you have choir in the morning.'] } },
    walt: { taste: { kind: 1, heart: 1.5, base: 8, snob: -1.5, artist: 2 }, first: { warm: ['A friend of the boy\'s! Have a tomato. Not like that. Like an apple.'], cool: ['Howdy. You look like you\'ve never had dirt under your nails. That\'s all right. It\'s curable.'] } },
    ellen: { taste: { reliable: 2, kind: 1, snob: -2, base: 3 }, first: { warm: ['You\'re the one who reads his column. Good. Somebody should.'], cool: ['Hello. Wipe your feet, it\'s a farm.'] } },
    ada: { taste: { snob: -3, old: -1, new: -2, local: 2, base: 2 }, first: { warm: ['You\'ll do. Sit where I can see you.'], cool: ['Another one from the big houses. I\'ve outlived four of your sort. Sit down.'] } },
    lacey: { taste: { glam: 2, base: 6 }, first: { warm: ['Oh. I know that dress. I mean, I know dresses. Hi.'], cool: ['Hi. Luke\'s friend? He has, like, two.'] } },
    winthrop: { taste: { old: 2.5, new: -1.5, reliable: 2, polish: 1.5, wild: -2, sober: 2 }, first: { warm: ['How do you do. Charles has mentioned you. Favourably, I think. It\'s hard to tell with Charles.'], cool: ['How do you do.'] } },
    eleanor: { taste: { old: 2, polish: 2, glam: 1, new: -1 }, first: { warm: ['Charming. You\'ll find the portraits are very forgiving. The family less so.'], cool: ['How nice of Charles to bring someone. He so rarely surprises us.'] } },
    raj: { taste: { reliable: 1.5, kind: 1, base: 6 }, first: { warm: ['Welcome, welcome. Take your shoes off if you like. Nobody does in this house. I do.'], cool: ['Hello. Dev is working. Dev is always working.'] } },
    sunita: { taste: { kind: 2, generous: 1, base: 6 }, first: { warm: ['You\'re too thin. Sit down. There\'s dal.'], cool: ['Hello. Are you staying to eat? Everyone should stay to eat.'] } },
    kamala: { taste: { kind: 1.5, heart: 1, base: 4, snob: -1.5 }, first: { warm: ['Good face. Come, I\'ll show you my shelf. It is not art.'], cool: ['Hm. You eat? We\'ll see.'] } },
    irina: { taste: { artist: 2, reliable: 2, polish: 1.5, wild: -2, sober: 2, base: -4 }, first: { warm: ['You stand well. Most people stand like laundry.'], mild: ['Good evening.'], cool: ['You are a friend of my daughter? She has class at seven.'] } },
    delacroix: { taste: { reliable: 2, wild: -2.5, sober: 3, base: 0 }, first: { warm: ['You\'re a friend of my son\'s who is awake before four. Remarkable.'], cool: ['Ah. One of Max\'s. Do keep him away from the bar. You won\'t, but do.'] } },
  },

  // how a son or daughter introduces you ({kin}: their family member, {name}: you)
  intro: {
    _: ['{kin}, this is {name}.', 'This is {name}. Be nice.', '{kin}. My friend {name}.'],
    alix: { delphine: ['Maman, this is {name}. Be charming. You are charming, you just forget.'], richard: ['Daddy, this is {name}. Don\'t make one of your drinks.'] },
    celeste: { diana: ['Mother, {name}. {name}, my mother. You\'ve both been warned.'], kowalski: ['{name}, this is Mr Kowalski. He\'s marrying my mother. Don\'t encourage him.'] },
    isla: { annika: ['Maman, c\'est {name}. My friend.'], henri: ['Papa. This is {name}.'], milo: ['{name}, my brother Milo. He\'s louder than he looks.'] },
    harper: { margaret: ['Grandmother, this is {name}. {Theyre} reliable. I checked.'], caroline: ['Mother, {name}. Please don\'t ask about {their} people.'], bianca: ['Bianca. {name}. Don\'t.'] },
    theo: { margaret: ['Grandmother, this is {name}. {Theyre} all right. I promise.'], caroline: ['Mom, this is {name}.'], peter: ['Uncle Peter, {name}.'] },
    coco: { dlin: ['Dad, this is {name}. {Theyre} a friend. A real one.'], pamela: ['Pamela, {name}.'], madison: ['Madison, {name}. Don\'t tell {them} about Nationals.'] },
    remy: { frank: ['Dad, this is {name}. From the club.'], grace: ['Mom, this is {name}. {Theyre} nice. I promise.'] },
    luke: { walt: ['Dad, {name}. Don\'t read {them} anything.'], ellen: ['Mom, this is {name}. {Theyre} all right. For one of them.'], ada: ['Grandma, this is {name}. Be good.'], lacey: ['Lacey, {name}. Don\'t look at their dress like that.'] },
    charlie: { winthrop: ['Father, may I introduce {name}.'], eleanor: ['Mother, this is {name}.'] },
    dev: { kamala: ['Dadi, this is {name}.'], raj: ['Papa, my friend {name}.'], sunita: ['Mum, {name}. {Theyve} eaten. Ask {them} anyway.'] },
    tatiana: { irina: ['Mama. This is {name}.'] },
    max: { delacroix: ['Papa, {name}. {Theyre} a good influence. Mostly.'] },
  },

  // your own family's hello, in place of a stranger's greeting that asks after "your mother" ({name}: you)
  home: {
    _: ['{name}. There you are.', 'There you are, {name}. Have you eaten?'],
    delphine: { alix: ['Ma chérie. Come in, mind the candles.'] }, richard: { alix: ['There\'s my girl.'] }, diana: { celeste: ['Celeste. You look tired. You look lovely. Both.'] },
    caroline: { harper: ['Harper. Be useful, darling, and sit down.'], theo: ['Theo. Sit up.'] }, margaret: { _: ['There you are. Stand up straight.'] }, bianca: { harper: ['Oh. It\'s you.'] },
    annika: { isla: ['Chérie! Sit, sit. You\'re too thin.'] }, henri: { isla: ['Isla. You came.'] }, milo: { isla: ['SWAN!'] },
    dlin: { coco: ['Coco. Good. Are you eating?'] }, pamela: { coco: ['Coco. How lovely. You\'re here.'] }, madison: { coco: ['Coco! Hi! Hi.'] },
    frank: { remy: ['Remy. Good. You\'re home.'] }, grace: { remy: ['There\'s my girl. Shoes off. Supper\'s at six.'] },
    walt: { luke: ['Son! Come and read to the tomatoes.'] }, ellen: { luke: ['There he is. Wipe your feet.'] }, ada: { luke: ['Sit where I can see you, boy.'] }, lacey: { luke: ['Hey, poet.'] },
    winthrop: { charlie: ['Charles.'] }, eleanor: { charlie: ['Charles, darling. Do sit up.'] }, nick: { charlie: ['Kid.'] },
    raj: { dev: ['Dev. Good. Come, sit.'] }, sunita: { dev: ['Dev! Have you eaten? You haven\'t.'] }, kamala: { dev: ['Beta. Eat something.'] },
    irina: { tatiana: ['You are early. Good.'] }, delacroix: { max: ['Max. You are awake. Remarkable.'] },
  },

  // the son or daughter, saying what the family thinks of you (once in a while, when it matters)
  approval: {
    cool: ['{kin} doesn\'t care for you. I said it isn\'t up to {them}. I mostly meant it.', '{kin} asked who you were again. In that voice.', 'Just so you know: {kin} has opinions about you. None of them are mine.'],
    warm: ['{kin} likes you. Don\'t let it go to your head. It\'s gone a little to mine.', '{kin} asked after you. {kin} never asks after anyone.', 'You\'ve made a conquest. {kin}. I\'m almost jealous.'],
    harper: { cool: ['Grandmother called you "that person." It\'s not a compliment. It\'s not an insult. It\'s a filing system.'], warm: ['Grandmother asked if you\'d be at dinner on Sunday. She has never asked if anyone would be anywhere.'] },
    theo: { cool: ['Mom asked me if you were "serious." I said I didn\'t know what that meant. She said that was the problem.'], warm: ['Grandmother likes you. She told me to keep you. Like a good boat.'] },
    isla: { cool: ['Papa made a little joke about you at lunch. I didn\'t laugh. Maman did. She laughs at all his jokes.'], warm: ['Maman wants you to come for lunch. She said you have a good face. She says that about very few people.'] },
    coco: { cool: ['Pamela says you\'re "a lot." Coming from Pamela, I\'m honestly flattered for you.'], warm: ['Dad asked about you. Dad never asks about anyone I know. Dad asked twice.'] },
    remy: { cool: ['Dad says I\'m spending too much time with you. He didn\'t say why. He doesn\'t have to.'], warm: ['Mom says you can come to supper any Sunday. She said it like a blessing. It kind of was.'] },
    luke: { cool: ['Grandma Ada says you\'ve got soft hands. In our house that\'s a whole sentence.'], warm: ['Dad read a poem to the tomatoes about you. It was a good one. Don\'t ask.'] },
    charlie: { cool: ['Mother said you were "very modern." I\'m afraid that wasn\'t praise.'], warm: ['Father asked after you. By name. He knows the names of perhaps eleven people.'] },
    dev: { cool: ['My father is polite about you. When my father is polite, he has decided something.'], warm: ['My grandmother saved you the last of the halwa. She doesn\'t save anything for me.'] },
    celeste: { cool: ['Mother says you\'re "a lovely girl" in the voice she uses for bad reviews.'], warm: ['Mother likes you. I\'m furious. She never likes anyone I like. Except you, apparently.'] },
    alix: { cool: ['Maman says you\'re very... energetic. She says it in French, so it\'s worse.'], warm: ['Daddy likes you. He played you Otis. He only plays Otis for people he likes.'] },
    tatiana: { cool: ['My mother says you stand like laundry. It is her worst thing to say.'], warm: ['My mother says you stand well. She has never said this about me.'] },
    max: { cool: ['My father thinks you\'re a bad influence. Darling, that\'s the nicest thing he\'s ever said about anyone I know.'], warm: ['My father asked if you\'d keep an eye on me. I said you already do. He looked almost relieved.'] },
  },

  // ---- visits: a parent or a sibling, for an afternoon or a weekend ----
  // when: [[weekday, from, to]] (hours); stay: they sleep in the spare bed; lines: [who, words] said near you ('host' = whoever they came to see)
  visits: [
    { id: 'delphine_alix', who: ['delphine'], host: 'alix', scene: 'hart_house', where: 'the Hart beach house', when: [['sat', 14, 17.5]], title: 'Maman is coming over',
      arrive: ['Delphine comes in by the garden door, as if the front of the house were somebody else\'s, and stands in the ballroom looking at the sheets over the chandeliers.', 'Alix\'s mother, in white linen, drifting from room to room with a candle she hasn\'t lit yet.'],
      lines: [['delphine', 'You still haven\'t taken the sheets off. Good. It looks like a house waiting for a party.', ['host', 'It is, Maman. It always is.']], ['delphine', 'Have you eaten? You haven\'t. Nobody in this family eats.'], ['delphine', 'Your father is well, I hear. I hear it from the postman.'], ['host', 'Maman, you can\'t light candles at four in the afternoon.', ['delphine', 'Then what is the afternoon for, chérie?']]],
      left: ['I came by. The house was very quiet without you in it. I left a candle on the hall table. Don\'t light it, keep it.', 'Came for tea. You were out. You are always out. I am glad. Your mother.'] },
    { id: 'richard_alix', who: ['richard'], host: 'alix', scene: 'hart_house', where: 'the Hart beach house', when: [['wed', 17.5, 19]], title: 'Daddy is dropping by',
      arrive: ['Richard Hart comes up the drive with a crate of records under one arm, the way he did when Alix was small, and looks at the house as if it might still have a party in it.'],
      lines: [['richard', 'Brought you some Otis. Your mother took the good ones in the divorce. Don\'t tell her I said divorce.'], ['richard', 'The roof\'s still on. That\'s more than I can say for most things.', ['host', 'Daddy.']], ['richard', 'How\'s your mother? No. Don\'t tell me. Tell me she\'s well.'], ['host', 'Stay for a drink.', ['richard', 'One. I have a bar at home that misses me.']]],
      left: ['Stopped by with records. Left them on the piano. Play the B-side first. Love, Daddy.'] },
    { id: 'diana_celeste', who: ['diana'], host: 'celeste', scene: 'hart_upstairs', where: 'the Hart beach house', when: [['mon', 19, 20.25]], title: 'Mother is coming to inspect',
      arrive: ['Diana Arden walks into the guest suite as if she\'s bought it, and runs one finger along the top of the wardrobe. Clean. She looks almost disappointed.'],
      lines: [['diana', 'A week, Celeste. You said a week. That was six weeks ago.', ['host', 'Time is relative, Mother.']], ['diana', 'Your peonies are very good. Who does them? You do them. Of course you do.'], ['diana', 'Mr Kowalski sends his love.', ['host', 'Please send it back.']], ['diana', 'I have a call at eight. I always have a call at eight.']],
      left: ['I came by to see the famous guest suite. You were at that atelier. The suite is immaculate, which tells me you\'re unhappy. Call me on the third line.'] },
    { id: 'milo_isla', who: ['milo'], host: 'isla', scene: 'ballet_cottage', where: 'the ballet cottage', when: [['sat', 11, 24], ['sun', 0, 12]], stay: true, sleep: [24, 9], title: 'Milo is staying the weekend',
      arrive: ['Milo Moreau arrives with a lacrosse stick, a duffel bag and the news that Maman has professors for the weekend, so he\'s been sent to his sister. The cottage gets louder at once.'],
      lines: [['milo', 'Is there a party? There\'s always a party. Swan, is there a party?', ['host', 'There is a barre, Milo. And a very quiet Tatiana.']], ['milo', 'Your rival is terrifying. I think I\'m in love with her.'], ['milo', 'Papa says your ankle is "coming along." He says it like a footnote.'], ['host', 'Milo. Shoes off the sofa.', ['milo', 'Shoes are off! Feet are on. Different rule.']]],
      left: ['Swan! Came for the weekend, you were out, I ate your cheese. Sleeping on the daybed. Love, the lion.'] },
    { id: 'caroline_harper', who: ['caroline'], host: 'harper', scene: 'gd_pool_house', where: 'the pool house', when: [['tue', 18, 19]], title: 'Mother is coming across the lawn',
      arrive: ['Caroline Vanderhalte crosses the lawn from the main house in a cardigan, as if it were a long journey, and stands in the pool house doorway reading the spines of Harper\'s books.'],
      lines: [['caroline', 'You\'ve made it very tidy. Too tidy. People will think you\'re unhappy.', ['host', 'People will think I\'m organised, Mother.']], ['caroline', 'Bianca says you watch her windows.', ['host', 'Bianca says a lot of things.']], ['caroline', 'Your grandmother asked if you\'re eating. I said you were being useful. She understood.'], ['caroline', 'Your father would have timed this conversation. He\'d have been disappointed in both of us.']],
      left: ['I came across. You were at the club bar with your books. Don\'t work so late, Harper. Be useful in daylight. Mother.'] },
    { id: 'peter_theo', who: ['peter'], host: 'theo', scene: 'gd_boathouse', where: 'the boathouse', when: [['thu', 13.25, 14.25]], // DUTIES: after the family office, so the papers come to the boathouse at lunch
      title: 'Uncle Peter is coming by with papers',
      arrive: ['Uncle Peter comes down to the boathouse in a golf polo, carrying a folder he holds a little too carefully, and smiles at Theo the way men smile at a waiter.'],
      lines: [['peter', 'Sport! There he is. Just a few signatures. Where the little flags are.', ['host', 'I was going to read them first.']], ['peter', 'Reading\'s overrated, sport. Your grandmother reads everything. Look where it\'s got her.'], ['peter', 'Nice boat. Is that a boat? It\'s a boat. Lovely.'], ['host', 'Uncle Peter, is everything all right? At the office?', ['peter', 'Perfectly in order. Perfectly. Sign here.']]],
      left: ['Sport, came by with the papers. Left them on the crate. Flags where you sign. No need to read, it\'s all in order. P.'] },
    { id: 'madison_coco', who: ['madison'], host: 'coco', scene: 'model_house', where: 'the model house', when: [['wed', 16, 17]], title: 'Madison is dropping off Dad\'s cheque',
      arrive: ['Madison Lin comes in with an envelope from Dad and a sports bag, and stops in front of the ring lights as if they were an exhibit she\'s been told is important.'],
      lines: [['madison', 'Dad says this is for "essentials." I said, does that include lip gloss. He said, especially lip gloss.'], ['madison', 'I saw your billboard. It\'s really big. Like, physically.', ['host', 'Thank you, Madison. That\'s what billboards are.']], ['madison', 'I\'m training for Nationals. I don\'t know if you knew.', ['host', 'I knew. The whole state knew.']], ['madison', 'Your room\'s so cool. Mine has trophies. Yours has a mirror.']],
      left: ['Coco! I dropped off Dad\'s envelope. It\'s on your bed. I didn\'t look in your closet. Okay I looked. It\'s amazing. Madison'] },
    { id: 'eleanor_charlie', who: ['eleanor'], host: 'charlie', scene: 'ashby_carriage', where: 'the carriage house', when: [['mon', 10, 11]], title: 'Mother is coming over about the seating',
      arrive: ['Eleanor Ashby comes over from the big house to the carriage house with a seating plan in one gloved hand and stops in front of the family tree, as if checking it\'s still there.'],
      lines: [['eleanor', 'Bianca\'s mother wants the Linden Hill dance seating changed. Again. I said Charles would be delighted.', ['host', 'Charles would be delighted.']], ['eleanor', 'Your father says you\'re playing very well. He said it to Nick, so I\'m telling you.'], ['eleanor', 'You haven\'t hung anything new. Good. It\'s all exactly right.'], ['host', 'Mother, did Grandfather ever build anything?', ['eleanor', 'Darling. Gentlemen buy.']]],
      left: ['Charles, I came about the seating. You were on the polo field, which your father will be pleased to hear. Mother.'] },
    { id: 'delacroix_max', who: ['delacroix'], host: 'max', scene: 'dev_cabana', where: 'the pool cabana', when: [['tue', 15, 15.75]], title: 'Papa is coming by with the list',
      arrive: ['Philippe Delacroix walks across Dev Malhotra\'s lawn in a cream suit, very slowly, like a man crossing a foreign country, and knocks on the cabana door with one knuckle.'],
      lines: [['delacroix', 'The list. Meeting times. Noon at the church hall. You know the church. You were an altar boy once.', ['host', 'I was a very good altar boy, Papa.']], ['delacroix', 'A fur coat. In July. Your mother would have laughed.'], ['delacroix', 'I pay for the meetings. I would like, once, to pay for one you went to.'], ['host', 'Stay for a drink.', ['delacroix', 'You see? That is the whole problem, in three words.']]],
      left: ['Max. The list is under your door. Noon. The church hall. I will know. Your father.'] },
    { id: 'walt_luke', who: ['walt'], host: 'luke', scene: 'bookshop', where: 'the bookshop', when: [['sat', 15, 16.5]], title: 'Dad is coming into town',
      arrive: ['Walt Dunn comes into the bookshop in his mud boots, for seed, he says, and drifts straight to the poetry shelf like a man going home.'],
      lines: [['walt', 'Ambrose! You still keeping Ginsberg on the bottom shelf? Philistine.'], ['walt', 'The tomatoes asked after you. I told them you were in the city of ideas.', ['host', 'Dad, I live above a bookshop in Sag Harbor.']], ['walt', 'Your mother says the bank wrote. Your mother says don\'t worry. So I\'m not worrying, loudly.'], ['walt', 'Read me something of yours. No? Then I\'ll read you something of mine. Fair\'s fair.']],
      left: ['Came for seed and stayed for Whitman. You were out. Lacey says hello. The ceiling says drip. Dad'] },
    { id: 'lacey_luke', who: ['lacey'], host: 'luke', scene: 'luke_room', where: 'Luke\'s room', when: [['fri', 23.5, 24], ['sat', 0, 9]], stay: true, sleep: [24.25, 8.5], title: 'Lacey is sleeping over after her late shift',
      arrive: ['Lacey comes up the stairs after her Dune Club shift with a dress half sewn over her arm, kicks off her work shoes and takes the floor by the radiator, as she always does on Fridays.'],
      lines: [['lacey', 'Don\'t look. It\'s Celeste Arden\'s navy, from memory. I need the waist.', ['host', 'Your secret\'s safe. I don\'t know what a waist is.']], ['lacey', 'Your room floods at high tide, you know that? There\'s a tide table on your desk with hearts on it. That\'s new.'], ['lacey', 'Mom says the bank wrote. Mom says don\'t tell you. So I\'m telling you.']],
      left: ['Slept on your floor after my shift. You were out writing, or out. Took your good pillow. Left you a pie from the kitchen. L.'] },
    // DUTIES: the days' obligations that are someone coming to you: Milo on a Monday afternoon, Bianca's fitting, the wedding plans
    { id: 'milo_mon', who: ['milo'], host: 'isla', scene: 'ballet_cottage', where: 'the ballet cottage', when: [['mon', 13, 16.5]], title: 'Minding Milo this afternoon',
      arrive: ['Milo arrives with a lacrosse stick and a list from Maman: lunch, his summer reading, no sugar, home by five. He has already eaten the list.'],
      lines: [['milo', 'Swan. I am bored. I have been bored since I got here. That was four minutes ago.', ['host', 'Read your book, Milo.']], ['milo', 'Can we go to the ice cream stand? Maman said no sugar. Maman isn\'t here.', ['host', 'At four. If the reading is done.']], ['host', 'Milo, feet off the barre.', ['milo', 'It\'s a very good barre for feet.']]],
      left: ['Swan, you weren\'t here, so I sat on the step and read nine pages. NINE. Maman came. Love, the lion (bored).'] },
    { id: 'bianca_fitting', who: ['bianca'], host: 'celeste', scene: 'atelier', where: 'the atelier', when: [['tue', 15, 16]], title: 'Bianca Vanderhalte\'s fitting',
      arrive: ['Bianca Vanderhalte comes into the atelier in sunglasses she does not take off, and stands on the little box as if it were a pedestal she had always owned.'],
      lines: [['bianca', 'Higher at the hem, Celeste. I have very good knees. People should know.', ['host', 'People will know, Bianca.']], ['bianca', 'The pins are cold. Are they meant to be cold?'], ['host', 'Turn. Slowly. Breathe in.', ['bianca', 'I never breathe out in a fitting. It\'s how you win.']]],
      left: ['Celeste, I came for my fitting and the door was locked. Tomorrow. Early. Don\'t make me ask twice. B.'] },
    { id: 'charlie_bianca', who: ['charlie'], host: 'bianca', scene: 'grand_dune', where: 'the great hall', when: [['thu', 17, 18.5]], title: 'Charlie is coming about the wedding plans',
      arrive: ['Charlie Ashby comes into the great hall with a folder of seating plans and the expression of a man arriving early for his own sentence.'],
      lines: [['bianca', 'Peonies or garden roses, Charles. Choose.', ['charlie', 'Whichever you think best.']], ['bianca', 'Mother says September. Grandmother says never. I say a date in the diary, in ink.', ['charlie', 'Ink. Absolutely. Soon.']], ['charlie', 'Does the Ashby side of the church have to be the left?', ['bianca', 'It has always been the left. Everything has always been something.']]],
      left: [] },
  ],

  // ---- family dinners: the family's own table, on its own days ----
  dinners: [
    // DUTIES: tables that are obligations rather than family dinners (the same machinery: who sits where, a scene if you're in the
    // room, a note if it's yours and you miss it). `act` what they're doing at it; `mind` the card's word; `expected` the Now card's;
    // `quiet`: the day's duties already say so (no diary or Now line here); `notOnNights`: not on a day the calendar has a set piece then.
    { id: 'benefit', name: 'Margaret\'s Benefit committee', short: 'the Benefit committee', where: 'the dining room at Grand Dune', scene: 'grand_dune', table: 'gd_dining', days: ['thu'], at: 16, until: 17.5,
      act: 'study', mind: 'committee', notOnNights: true, expected: 'Margaret expects you on the committee', quorum: 4,
      family: ['margaret', 'caroline', 'tessa', 'lydia', 'cordelia'], host: ['alix'], guests: ['bianca', 'blythe'], guestOdds: 6,
      sitText: 'The dining table cleared of everything but the Benefit: seating plans, a box of place cards, the auction lots in Margaret\'s hand, and tea nobody drinks.', take: 'Sit in on the committee', takeMine: 'Take your place on the committee',
      beats: [
        [['margaret', 'The lots. The Steinway lesson, the week on the Riva, the portrait sitting. Alix, you will model the necklace.'], ['host', 'Of course, Margaret.'], ['cordelia', 'I could model the necklace. I have the neck for it.'], ['margaret', 'Alix will model the necklace.']],
        [['margaret', 'The tables. The Ashbys at four, the Harts at six, and the Malhotras somewhere I can see them.'], ['tessa', 'Simon wants the gallery\'s table near the stage.'], ['margaret', 'Simon wants a great many things.'], ['inner', 'Alix doodles a seahorse in the margin of the seating plan. Margaret sees, and lets it stand.']],
        [['caroline', 'The lifeboat people would like a speech this year.'], ['margaret', 'They shall have one. It will be short. I shall give it.'], ['lydia', 'Peter thinks we should auction a weekend at Grand Dune.'], ['margaret', 'Peter would.']],
      ],
      as: { alix: { beats: [[['margaret', 'Alix. The necklace. You will wear it at the Benefit and stand still while they bid. Can you stand still?'], ['inner', 'You can stand still. You just never see the point.'], ['cordelia', 'I can stand very still.']]],
        step: { title: 'The Benefit committee', text: 'Margaret slides the seating plan across the table to you, and waits.', options: [
          { t: 'Put Maman at a good table', k: 'side', f: { margaret: -1 }, mood: 3, inner: 'You write DELPHINE HART beside table two, in pencil, small. Margaret looks at it for a long moment and does not rub it out.', diary: 'Put Maman at table two at the Benefit, in pencil. Margaret didn\'t rub it out. That\'s practically a hug.' },
          { t: 'Say it\'s perfect, and mean it', k: 'peace', f: { margaret: 3 }, inner: 'Margaret takes it back without a word, which from her is a medal.', diary: 'The committee. I said the seating was perfect. Margaret looked almost pleased.' },
          { t: 'Draw a seahorse in the margin', k: 'quiet', f: { margaret: -1, cordelia: 1 }, mood: 2, inner: 'A small seahorse, very good. Margaret sees it and lets it stand, which is the strangest thing she has done all summer.', diary: 'Drew a seahorse on Margaret\'s seating plan. She let it stand. The committee is the only place anybody lets me draw.' } ] } } },
      missed: { from: 'margaret', f: 1, text: ['The committee met at four, Alix. Your chair was empty. Cordelia offered to model the necklace. Do not make me accept. M.V.', 'Twice, Alix. The Benefit is for the lifeboat, not for you, and it will go on without you, which I should not like. M.V.'] },
      inner: 'The Benefit committee at Grand Dune: tea, seating plans, and Margaret deciding everything while everyone pretends to vote.' },
    { id: 'delphine_lunch', name: 'Lunch with Maman at Ondine', short: 'lunch with Maman', where: 'Ondine', scene: 'dune_club', table: 'ondine_window', days: ['wed'], at: 12.5, until: 14, act: 'eat', mind: 'lunch', quorum: 2,
      expected: 'Maman is waiting at the window table', family: ['delphine'], host: ['alix'],
      sitText: 'The window table at Ondine: Delphine Hart in a hat she wore in 1974, a glass of Sancerre she will not finish, and her daughter late.', take: 'Join them', takeMine: 'Sit with Maman',
      beats: [
        [['delphine', 'Ma chérie. You\'re late. You\'re always late. It suits you, it never suited me.'], ['host', 'Maman. You look lovely.'], ['delphine', 'I look like a woman who has been waiting. Sit.']],
        [['delphine', 'Your father telephoned. He was charming. I hung up.'], ['host', 'Maman.'], ['delphine', 'Charmingly. I hung up charmingly.']],
      ],
      missed: { from: 'delphine', f: 1, text: ['I waited at the window table until the Sancerre was warm, chérie. It doesn\'t matter. Next Wednesday. Maman', 'Two Wednesdays. I am not cross. I am at the window, if you want me. Maman'] },
      inner: 'Lunch with Maman at the window: she orders for you, as she always has, and is always right.' },
    { id: 'halloway', name: 'Dinner at eight at the Halloway house', short: 'dinner at eight', where: 'the Halloway house', scene: 'halloway_house', days: ['mon', 'tue', 'thu'], at: 20, until: 21.25, quiet: true, notOnNights: true, quorum: 2,
      family: ['grant'], host: ['lola'],
      sitText: 'The long glass table, set for two at one end: a candle, the good china, and a bottle Grant has opened to breathe since six.', take: 'Sit down with them', takeMine: 'Take your place beside him',
      beats: [
        [['grant', 'You look lovely.'], ['host', 'I know. I mean, thank you.'], ['grant', 'Both are true.']],
        [['grant', 'The city is still under water. My lawyers are not.'], ['host', 'Is that good?'], ['grant', 'It\'s expensive.']],
      ],
      inner: 'Dinner at eight at the Halloway house: two places at the end of a table for twelve.' },
    { id: 'grant_business', name: 'Grant\'s Wednesday dinner', short: 'the business dinner', where: 'the Halloway house', scene: 'halloway_house', days: ['wed'], at: 20, until: 22, quiet: true, notOnNights: true, quorum: 4,
      family: ['grant'], host: ['lola'], guests: ['brad', 'chip', 'tuck', 'simon', 'nick', 'winthrop', 'peter', 'raj'], guestOdds: 6,
      sitText: 'Grant\'s Wednesday table: men who own things, a decanter that goes round the right way, cigars waiting on the sideboard, and Lola at the foot of it, lit like a painting.', take: 'Take the chair Lola points to', takeMine: 'Take your place at the foot of the table',
      beats: [
        [['grant', 'Gentlemen. Lola. The city is under water and the East End is not. That is the whole of the investment thesis.'], ['host', 'Grant makes it sound so romantic.'], ['inner', 'Lola laughs at exactly the right moment, and every man at the table thinks it was for him.']],
        [['host', 'More wine? Brad, you\'re empty. That won\'t do.'], ['grant', 'Lola remembers everyone\'s glass. It\'s a gift.'], ['inner', 'She remembers everyone\'s wife\'s name too, and uses none of them.']],
        [['grant', 'Seawall money. Federal, if the vote goes our way. It will go our way.'], ['host', 'Grant, darling, no business at the table.'], ['grant', 'There is nothing but business at this table. You\'re the exception.']],
      ],
      as: { lola: { beats: [[['grant', 'Gentlemen. Lola. The city is under water and the East End is not.'], ['inner', 'Smile. Pour. Remember every glass, every name, every wife you\'re not supposed to mention. Be the best thing at the table. You are.']]] } },
      inner: 'Grant\'s Wednesday dinner: men who own things, and Lola making them feel they own the evening.' },
    { id: 'dev_linden', name: 'Lunch at Linden Hill with Nick Ashby', short: 'lunch at Linden Hill', where: 'the Linden Hill Club', scene: 'linden_club', table: 'linden_table_2', days: ['wed'], at: 13, until: 14.5, act: 'eat', mind: 'lunch', quorum: 2, notOnNights: true,
      expected: 'Nick Ashby is putting you up for lunch', family: ['nick'], host: ['dev'],
      sitText: 'A table by the window at Linden Hill: Nick Ashby, a gin at one o\'clock, and the new money, very correct, very patient, being looked at by every table in the room.', take: 'Join them', takeMine: 'Sit down with Nick',
      beats: [
        [['nick', 'Kid. Sit. Order the sole, it\'s the only thing they can\'t ruin.'], ['host', 'Thank you for this.'], ['nick', 'Don\'t thank me. Thank Winthrop\'s gout. He isn\'t here to blackball you.']],
        [['nick', 'They\'ll want to see you at the dance. In the right jacket. Not that one.'], ['host', 'What\'s wrong with this one?'], ['nick', 'Nothing. That\'s what\'s wrong with it.']],
      ],
      missed: { from: 'nick', f: 1, text: ['Kid. Lunch was at one. I ate the sole for both of us and the membership committee watched me do it. N.', 'Two Wednesdays, kid. Linden Hill has a long memory and very short patience. N.'] },
      inner: 'Lunch at Linden Hill with Nick Ashby: every table pretending not to look at the new money, and failing.' },
    { id: 'grand_dune', name: 'Sunday dinner at Grand Dune', short: 'Sunday dinner at Grand Dune', where: 'the Grand Dune dining room', scene: 'grand_dune', table: 'gd_dining', days: ['sun'], at: 19.5, until: 21.5,
      notOnAnniversary: true, // on Labor Day nobody at Grand Dune sits down to dinner; nobody says why
      family: ['margaret', 'caroline', 'bianca', 'peter', 'lydia', 'simon', 'tessa'], host: ['harper', 'theo'], guests: ['charlie', 'tatiana', 'celeste', 'alix'], guestOdds: 8,
      invite: { hour: 10, f: 40, text: 'Sunday dinner at Grand Dune, half past seven. Grandmother asked who I\'d bring. I said you.',
        by: { harper: 'Sunday dinner at Grand Dune, half past seven. Grandmother asked who I\'d bring. I said you. Don\'t be late, don\'t be early, don\'t mention the lawn.', theo: 'Grandmother\'s Sunday dinner tonight, half seven. Come? I need someone to look at across the table. It\'s a long table.' } },
      sitText: 'Grand Dune\'s long table: silver, roses, a portrait at each end, and the family taking its places in order of who owns what.', take: 'Sit down where Margaret points', stand: 'Stay by the sideboard a moment',
      sitMine: 'Your place is set where it has always been set: below the salt, across from Bianca.', takeMine: 'Take your place',
      beats: [
        [['margaret', 'Sit. All of you. The sole will not wait and neither will I.'], ['peter', 'Mother, I had a man out to look at the lawn this week. Purely an estimate.'], ['margaret', 'The lawn is mine, Peter. You may estimate it from the road.'], ['caroline', 'Harper, be useful and pass the roses down.'], ['inner', 'There is a place laid at the far end of the table that nobody sits in. Nobody mentions it. The candles are lit on both sides of it anyway.']],
        [['peter', 'Theo\'s coming along beautifully at the office. Beautifully.'], ['margaret', 'Is he.'], ['theo', 'I\'m mostly reading.'], ['bianca', 'Theo reads? Harper, did you know Theo reads?'], ['harper', 'Some of us learned young, Bianca.']],
        [['margaret', 'Tatiana, beside me. The rest of you, wherever the seating plan has put you, which is wherever I put you.'], ['bianca', 'Harper\'s looking tired. Isn\'t she looking tired, Mother?'], ['caroline', 'Harper always looks like that. It\'s how she concentrates.'], ['simon', 'Has anyone seen the new gallery hang? No? Of course not.'], ['tessa', 'Simon works so late.']],
      ],
      step: { title: 'Across the silver', text: 'The conversation has gone to the lawn, the trust and who will get what. Margaret has gone very still.', options: [
        { t: 'Admire the roses, to Margaret', k: 'peace', f: { margaret: 4, caroline: 2, peter: -1 }, rep: { snob: .5, kind: .5 }, say: ['margaret', 'They\'re older than this family\'s money. Thank you for noticing. Nobody notices.'] },
        { t: 'Catch {host}\'s eye and make {host} laugh', k: 'side', f: { host: 5, margaret: -2, bianca: -2 }, mem: { host: 'sided_with' }, inner: 'A laugh across the silver, quickly turned into a cough. Margaret looks down the table like a lighthouse.' },
        { t: 'Say nothing and eat the sole', k: 'quiet', f: {}, inner: 'You eat the sole. It\'s very good sole. Nobody at this table has tasted it in years.' } ] },
      as: {
        harper: { beats: [[['caroline', 'Harper, tell your grandmother about the law office. Be useful.'], ['bianca', 'Harper\'s clerking. Isn\'t that sweet? Like a summer job.'], ['margaret', 'Bianca. Eat.']], [['bianca', 'Charlie says the polo was wonderful. Harper, were you there? Oh, you were working.'], ['peter', 'More wine for the lawyer.'], ['caroline', 'Harper is not a lawyer yet, Peter.']]],
          step: { title: 'Sunday dinner', text: 'Bianca has just said, very sweetly, that you look tired. Grandmother is watching to see what you\'ll do with it.', options: [
            { t: 'Answer her back, sweetly', k: 'side', f: { bianca: -4, margaret: 1, caroline: -2 }, mood: 3, say: ['bianca', 'Oh, Harper. Always so quick. Like a little dog.'], diary: 'I answered Bianca back at dinner. Grandmother almost smiled. Almost is a result.' },
            { t: 'Be useful: tell Grandmother about the clerkship', k: 'peace', f: { margaret: 4, caroline: 4, bianca: -1 }, mood: -1, say: ['margaret', 'Good. Somebody in this family should understand a contract.'], diary: 'I was useful at dinner. Mother looked at me as if I had finally passed something. I\'m not sure what.' },
            { t: 'Drink your wine and say nothing', k: 'quiet', f: { caroline: -1 }, mood: -3, inner: 'You drink your wine. It\'s very good wine. You count the forks instead of answering, and there are nine.', diary: 'Said nothing at dinner. Counted the forks. Nine. Bianca won, I suppose, if anyone was keeping score. Everyone was.' } ] } },
        theo: { beats: [[['peter', 'Sport! You\'ll come by the boathouse this week? The papers.'], ['margaret', 'What papers?'], ['peter', 'Nothing, Mother. Office things.'], ['caroline', 'Theo, sit up.']], [['margaret', 'Theodore, your grandfather sailed to Block Island at your age and told everyone. You sail everywhere and tell no one.'], ['bianca', 'Theo\'s a mystery. A very sleepy mystery.']]],
          step: { title: 'Sunday dinner', text: 'Uncle Peter says, to the whole table, that you\'ll be signing some papers this week, won\'t you, sport.', options: [
            { t: 'Say you\'ll read them first', k: 'side', f: { peter: -5, margaret: 3, caroline: 1 }, flag: 'kin_theo_read_first', say: ['margaret', 'Good. Read everything, Theodore. Especially what your uncle gives you.'], diary: 'Said at dinner I\'d read the papers first. Uncle Peter laughed too loud. Grandmother didn\'t laugh at all. I think that was for me.' },
            { t: 'Smile and say sure', k: 'peace', f: { peter: 3 }, mood: -3, inner: 'Sure, you say, and smile, and everyone goes back to the sole, and you feel the papers sitting in the boathouse like weather.', diary: 'Said sure. Everybody likes it when I say sure. I said it to Uncle Peter at dinner and it sat in my stomach all night.' },
            { t: 'Change the subject to the boat', k: 'quiet', f: { margaret: 1, caroline: -1 }, inner: 'You talk about the boat for six minutes. Grandmother asks one question about the keel. It is the best question anyone has asked you all summer.', diary: 'Talked about the boat at dinner instead. Grandmother asked about the keel. She knows about keels. Nobody told me that.' } ] } },
      },
      missed: { from: 'caroline', f: 2, text: ['We set your place, {name}. Your grandmother noticed. So did I.', 'Sunday dinner was very quiet. Your grandmother asked where you were and I didn\'t know. I would like to know, next time.'] },
      inner: 'Sunday dinner at Grand Dune: nobody raises their voice, and everybody is heard.' },

    { id: 'arden', name: 'Friday dinner at the Arden house', short: 'Friday dinner at Mother\'s', where: 'the Arden dining room', scene: 'arden_house', days: ['fri'], at: 19, until: 20.25,
      family: ['diana', 'kowalski'], host: ['celeste'], guests: [],
      invite: { hour: 11, f: 45, text: 'Dinner at my mother\'s tonight at seven. Please come. I need a witness. Wear something that says "I have plans afterwards." — C.' },
      sitText: 'The Arden dining room: white and gilt, a telephone on the sideboard, and Mr Kowalski already carving something nobody asked him to carve.',
      beats: [
        [['kowalski', 'Kiddo! Sit, sit. I made the roast myself. Well, I watched.'], ['diana', 'Buzz. She has a name.'], ['kowalski', 'Celeste. Beautiful name. French, right? Like the dressing.'], ['inner', 'Celeste closes her eyes for exactly one second. You could set a watch by it.']],
        [['diana', 'The atelier. How much this month?'], ['kowalski', 'Di, it\'s dinner.'], ['diana', 'It\'s always dinner. That\'s when the bills come up.'], ['inner', 'The telephone on the sideboard rings. Diana doesn\'t answer it. That is how you know she means it.']],
      ],
      step: { title: 'The Arden table', text: 'Mr Kowalski asks, beaming, whether Celeste\'s little dress business is making any money yet.', options: [
        { t: 'Tell him the line will be in Paris by spring', k: 'side', f: { host: 5, kowalski: -1, diana: 2 }, mem: { host: 'sided_with' }, say: ['diana', 'Will it. Good. Somebody in this family should be in Paris for a good reason.'] },
        { t: 'Ask Mr Kowalski about his car lots', k: 'peace', f: { kowalski: 6, host: -2, diana: 1 }, inner: 'He tells you about the car lots for twenty-five minutes. Celeste mouths "traitor" over her wine.' },
        { t: 'Eat the roast in silence', k: 'quiet', f: {}, inner: 'The roast is very dry. The silence is very expensive.' } ] },
      as: { celeste: { beats: [[['diana', 'A week, Celeste. You said a week.'], ['kowalski', 'Your room\'s all ready for you, kiddo! I had it painted. Peach!'], ['diana', 'Buzz.']]],
        step: { title: 'Mother\'s table', text: 'Mother says, very evenly, that the atelier\'s rent is due on the first, and that a guest room at the Hart house is not a business address.', options: [
          { t: 'Say: not yet, Mother', k: 'side', f: { diana: -3 }, mood: 2, say: ['diana', 'Not yet. You sound like your father.'], diary: 'Told Mother not yet. She said I sound like Father. I went home and folded every scarf he ever sent me. Twice.' },
          { t: 'Talk business: the fittings, the clients, the spring line', k: 'peace', f: { diana: 4 }, mood: 1, say: ['diana', 'Fine. Send me the figures. On paper. In ink.'], diary: 'Talked figures with Mother at dinner, like two adults in a film. She asked for them in ink. I\'ll send them in ink.' },
          { t: 'Be charming to Mr Kowalski, for Mother\'s sake', k: 'peace', f: { kowalski: 7, diana: 3 }, mood: -4, inner: 'You laugh at his joke about the dressing. Mother looks at you as if you\'ve given her something. You have. It cost you a little.', diary: 'Laughed at Mr Kowalski\'s joke tonight for Mother\'s sake. She noticed. That was the point. I hate that it was the point.' } ] } } },
      missed: { from: 'diana', f: 2, text: ['Your place was set. Buzz carved for three. Call me. The third line, {name}.'] },
      inner: 'Dinner at the Arden house: everything white, everything gilt, everything very slightly louder than it should be.' },

    { id: 'moreau', name: 'Sunday lunch at the Moreaus\'', short: 'Sunday lunch at the Moreaus\'', where: 'the Moreau rental', scene: 'moreau_rental', days: ['sun'], at: 13, until: 14.5,
      family: ['henri', 'annika', 'milo'], host: ['isla'], guests: [],
      invite: { hour: 10, f: 45, text: 'Sunday lunch at my parents\'. One o\'clock. Maman cooks for twelve and there are four of us. Please. — I.' },
      sitText: 'A white rental in Sag Harbor: books on every chair, a piano, the door of the study shut, and lunch for twelve laid for four.',
      beats: [
        [['annika', 'My husband is a saint, I always say. Henri, tell them about the lecture.'], ['henri', 'They don\'t want to hear about the lecture, Annika.'], ['milo', 'I want to hear about lacrosse. Mine.'], ['inner', 'Isla is looking at her father. Her father is looking at the bread.']],
        [['henri', 'And the ankle, Isla? Coming along?'], ['annika', 'She\'s so thin. So talented. So far away.'], ['milo', 'She\'s right here, Maman.'], ['annika', 'That\'s what I mean.']],
      ],
      step: { title: 'Sunday lunch', text: 'Annika says, for the third time, that her husband is a saint. Isla puts her fork down very carefully.', options: [
        { t: 'Ask Isla about her painting, to change the subject', k: 'side', f: { host: 5, annika: 1 }, mem: { host: 'sided_with' }, say: ['annika', 'She paints at midnight, did you know? Like her father writes. Artists.'] },
        { t: 'Ask the professor about his lecture', k: 'peace', f: { henri: 5, host: -3 }, inner: 'He talks for twenty minutes, charmingly. Isla goes into the kitchen and doesn\'t come back for a while.' },
        { t: 'Help Annika clear the plates', k: 'quiet', f: { annika: 5 }, inner: 'In the kitchen Annika says, quietly, "She doesn\'t come home much." You say she\'s busy. You both know what you mean.' } ] },
      as: { isla: { beats: [[['annika', 'Isla, chérie, you look lit up. Doesn\'t she look lit up, Henri?'], ['henri', 'She always looked like her mother.'], ['milo', 'She looks like a swan. Swans are mean, by the way.']]],
        step: { title: 'Sunday lunch', text: 'Maman says, beaming down the table, that Papa is a saint. Papa looks at his bread.', options: [
          { t: 'Agree: he\'s a saint, Maman', k: 'keep', f: { annika: 3, henri: 1 }, mood: -4, inner: 'Small change. You pay it every Sunday.', diary: 'Agreed at lunch that Papa is a saint. Small change. It costs a little every Sunday, and every Sunday I pay.' },
          { t: 'Look at Papa until he looks away', k: 'side', f: { henri: -4 }, mood: 1, inner: 'He looks away first. He always does. Maman doesn\'t notice. She always doesn\'t.', diary: 'Looked at Papa across the table until he looked away. Nobody else saw. That\'s the whole trouble.' },
          { t: 'Talk about the ankle instead', k: 'quiet', f: { annika: 1 }, inner: 'The ankle is coming along. Everyone is relieved to have something to say that is true.', diary: 'Talked about my ankle all through lunch. It\'s the only true thing we say to each other on Sundays.' } ] } } },
      missed: { from: 'annika', f: 2, text: ['Lunch for twelve, and you didn\'t come. Milo ate yours. Papa said nothing. Come next Sunday, chérie.'] },
      inner: 'Sunday at the Moreaus\': the bread is from Paris in spirit, the silence from somewhere further.' },

    { id: 'lin', name: 'Thursday dinner at the Lins\'', short: 'Thursday dinner at Dad\'s', where: 'the Lin rental', scene: 'lin_rental', days: ['thu'], at: 19.5, until: 21,
      family: ['dlin', 'pamela', 'madison'], host: ['coco'], guests: [],
      invite: { hour: 11, f: 45, text: 'Dinner at Dad\'s tonight at half seven. Come. Please. If I have to hear about Nationals alone I will commit a crime. Another one. Kidding. — Coco' },
      sitText: 'The Lin rental: pristine and white, a trophy on every surface, and one box in the hall marked COCO.',
      beats: [
        [['pamela', 'Madison placed first at the regional. Again. Coco, isn\'t that wonderful?'], ['madison', 'It was just regionals.'], ['dlin', 'Coco\'s on a billboard. On the highway. That\'s also something.'], ['inner', 'Coco checks her reflection in a silver dish and finds it satisfactory.']],
        [['dlin', 'Is the agency paying you, Coco? Properly?'], ['pamela', 'David. Not at the table.'], ['madison', 'I think the billboard is really good. Like, technically.']],
      ],
      step: { title: 'The Lin table', text: 'Pamela asks, sweetly, whether modelling is "a real career, long term, for a girl like Coco."', options: [
        { t: 'Tell her Coco\'s the most famous face on Long Island', k: 'side', f: { host: 6, pamela: -3, dlin: 1 }, mem: { host: 'sided_with' }, say: ['dlin', 'She is, isn\'t she. Eleven times past it, the trooper said.'] },
        { t: 'Ask Madison about Nationals', k: 'peace', f: { madison: 6, pamela: 3, host: -3 }, inner: 'Madison tells you about Nationals with real joy. Coco kicks you under the table with a Louboutin.' },
        { t: 'Admire the house', k: 'quiet', f: { pamela: 2 }, inner: 'It is a beautiful house. It is the cleanest house you have ever been in. Somewhere in it is a box marked COCO.' } ] },
      as: { coco: { beats: [[['madison', 'I\'m sure your billboard\'s very nice.'], ['pamela', 'Madison has a trophy for everything.'], ['dlin', 'Pass the rice, please. Anyone.']]],
        step: { title: 'Dad\'s table', text: 'Madison says she\'s sure your billboard is very nice. Pamela smiles. Dad looks at his rice.', options: [
          { t: 'Say something mean and very funny', k: 'side', f: { madison: -5, pamela: -3, dlin: -2 }, mood: 4, inner: 'Everybody laughs except the person it was about. You feel wonderful for nine seconds and then you don\'t.', diary: 'Said something mean to Madison at dinner. It was funny. Everyone laughed. Then she went quiet and I bought two bags today. I know why.' },
          { t: 'Ask about Nationals, and actually listen', k: 'peace', f: { madison: 7, dlin: 4, pamela: 2 }, mood: -1, say: ['madison', 'Really? Okay. So the thing about the hundred-metre split is...'], diary: 'Asked Madison about Nationals and actually listened. She lit up like a billboard. Dad looked at me like I\'d grown up. Gross. Nice.' },
          { t: 'Go and check your face in the hall mirror', k: 'quiet', f: {}, mood: 1, inner: 'The hall mirror says you look incredible. The hall mirror is the only one in this house on your side.', diary: 'Spent half of Dad\'s dinner in the hall mirror. It\'s the only thing in that house that looks at me properly.' } ] } } },
      missed: { from: 'dlin', f: 2, text: ['We kept a plate. Pamela put it away at nine. Call your father, Coco.'] },
      inner: 'Thursday at the Lins\': every surface polished, every trophy faced the right way.' },

    { id: 'calloway', name: 'Sunday supper at the Calloways\'', short: 'Sunday supper at home', where: 'the Calloway cottage', scene: 'calloway_cottage', days: ['sun'], at: 18, until: 19.25,
      family: ['frank', 'grace'], host: ['remy'], guests: [],
      invite: { hour: 12, f: 50, text: 'Mom says I can bring a friend to supper. Six o\'clock. We say grace. You don\'t have to know the words. I\'ll hum loud. — Remy' },
      sitText: 'The Calloway cottage: small and spotless, a cross over the door, a piano for hymns, and plastic on the good sofa.',
      beats: [
        [['grace', 'Let us give thanks.'], ['frank', 'Amen. Pass the beans.'], ['grace', 'Your aunt wrote again, Remy.'], ['inner', 'Remy looks at her plate the way she looks at the water before a race.']],
        [['frank', 'Ten o\'clock, Remy. In this house the clock still works.'], ['grace', 'She\'s good, Frank. She\'s a good girl.'], ['frank', 'I know she is. I\'d like her to stay one.']],
      ],
      step: { title: 'Sunday supper', text: 'Frank says that some of the people at the Dune Club are no kind of company for a girl like Remy. He doesn\'t look at anyone in particular.', options: [
        { t: 'Tell him Remy pulled a boy out of the shallows last week', k: 'side', f: { host: 5, frank: 3, grace: 3 }, mem: { host: 'sided_with' }, say: ['grace', 'She did that? She didn\'t tell us. She never tells us the good things.'] },
        { t: 'Agree with him, politely', k: 'peace', f: { frank: 4, host: -4 }, inner: 'Frank nods. Remy says nothing, and passes the beans, and doesn\'t look at you again until the pie.' },
        { t: 'Ask Grace to play a hymn after supper', k: 'quiet', f: { grace: 6, frank: 1 }, inner: 'She plays. Remy sings the low line without meaning to. For a whole verse it\'s a very happy house.' } ] },
      as: { remy: { beats: [[['grace', 'Your aunt wrote again. She has a room ready, she says. With a view of the church.'], ['frank', 'We\'re not sending anybody anywhere, Grace. Not yet.']]],
        step: { title: 'Sunday supper', text: 'Mom says your aunt has a room ready, down south. Dad says nobody\'s sending anybody anywhere. Yet.', options: [
          { t: 'Promise to be home by ten every night', k: 'keep', f: { frank: 4, grace: 4 }, mood: -4, inner: 'You promise. The window in your room opens without a sound. You know that. They don\'t.', diary: 'Promised Mom and Dad I\'d be home by ten. I meant it while I said it. The window\'s still there.' },
          { t: 'Say: I\'m twenty-three', k: 'side', f: { frank: -5, grace: -2 }, mood: 3, say: ['frank', 'Twenty-three under my roof is the same as twelve.'], diary: 'Told Dad I\'m twenty-three. He said under his roof that\'s the same as twelve. I swam till my arms went.' },
          { t: 'Ask Mom to play a hymn', k: 'quiet', f: { grace: 5, frank: 1 }, mood: 1, inner: 'She plays, and you sing the low line, and for a verse nobody is going anywhere.', diary: 'Asked Mom to play after supper. Sang the alto line. For one verse nobody was sending anybody anywhere.' } ] } } },
      missed: { from: 'grace', f: 3, text: ['We waited supper. Your father said grace twice. Where were you, Remy? Come straight home.'] },
      inner: 'Sunday supper at the Calloways\': grace, beans, pie, and the clock on the wall very loud.' },

    { id: 'dunn', name: 'Wednesday lunch at the farm', short: 'lunch at the farm', where: 'the Dunn kitchen', scene: 'dunn_farm', days: ['wed'], at: 12, until: 13.25,
      family: ['walt', 'ellen', 'ada', 'lacey'], host: ['luke'], guests: [],
      invite: { hour: 9, f: 45, text: 'Lunch at the farm today, noon. Mom insists. The ceiling leaks into a saucepan we call Ginsberg. Bring nothing. Bring an appetite. — L.' },
      sitText: 'The Dunn kitchen: mud boots by the door, bills on the dresser, tomatoes on every sill, and a saucepan on the floor catching the drip.',
      beats: [
        [['walt', 'Ginsberg\'s filling up. That\'s three days of rain in a saucepan. Poetry.'], ['ellen', 'Walt. Plates.'], ['ada', 'In my day we fixed the roof before we named the pan.'], ['inner', 'Plink. The saucepan keeps time for the whole meal.']],
        [['ellen', 'The bank wrote again.'], ['walt', 'The bank always writes. The bank\'s a very lonely correspondent.'], ['lacey', 'Jules Marchetti\'s man was at the fence again.'], ['ada', 'Over my body. Over my dead, buried, tomato-fed body.']],
      ],
      step: { title: 'The Dunn table', text: 'Ada asks you, very directly, what your people think the farm\'s worth.', options: [
        { t: 'Say it isn\'t for sale', k: 'side', f: { ada: 6, walt: 3, ellen: 2, host: 3 }, mem: { host: 'sided_with' }, say: ['ada', 'Good answer. You can come again.'] },
        { t: 'Tell her honestly what land goes for out here', k: 'peace', f: { ellen: 2, ada: -3 }, inner: 'Ellen writes the number on the back of an envelope, very small, and doesn\'t show anyone.' },
        { t: 'Ask Walt to read something', k: 'quiet', f: { walt: 6, host: -1 }, inner: 'Walt reads Whitman to the tomatoes on the sill. Luke puts his face in his hands. Everybody else is very happy.' } ] },
      as: { luke: { beats: [[['ellen', 'The bank wrote. The first of the month.'], ['walt', 'Don\'t worry the boy, Ellen.'], ['lacey', 'He\'s already worried. Look at his face.']]],
        step: { title: 'Lunch at the farm', text: 'Mom says the bank wants three hundred by the first. Dad says don\'t worry the boy. Grandma Ada looks at you like a sermon.', options: [
          { t: 'Say you\'ll send something on Friday', k: 'keep', f: { ellen: 4, ada: 2 }, mood: -2, flag: 'kin_luke_send', diary: 'Told Mom I\'d send something Friday. I don\'t know what. The column pays forty. Forty is a number, at least.' },
          { t: 'Read them the poem instead', k: 'side', f: { walt: 5, ada: 1, ellen: -1 }, mood: 3, diary: 'Read them the new poem at lunch instead of talking about the bank. Dad cried. Mom wrote a number on an envelope. Both of those are reviews.' },
          { t: 'Fix the ceiling after lunch', k: 'quiet', f: { ellen: 3, ada: 4, walt: 1 }, mood: 1, inner: 'You spend the afternoon on the roof with a tin of tar. Ginsberg, the saucepan, is retired with honours.', diary: 'Got on the roof after lunch with a tin of tar. Ginsberg retired. It\'ll leak again by Sunday. It was still the best thing I did all week.' } ] } } },
      missed: { from: 'ellen', f: 2, text: ['Lunch was at noon. Your father read to your empty chair. Come Wednesday. — Mom'] },
      inner: 'Lunch at the Dunn farm: the best tomatoes on the East End and a saucepan keeping time.' },

    { id: 'ashby', name: 'Saturday dinner at the Ashby estate', short: 'dinner at the Ashby estate', where: 'the Ashby dining room', scene: 'ashby_estate', days: ['sat'], at: 19, until: 20.25,
      family: ['winthrop', 'eleanor', 'nick'], host: ['charlie'], guests: ['bianca'], guestOdds: 9,
      invite: { hour: 11, f: 45, text: 'My parents dine at seven on Saturdays. They\'ve asked whether I would bring someone. I would be very glad if it were you. Jacket, I\'m afraid. — Charlie' },
      sitText: 'The Ashby dining room: portraits up to the ceiling, polo cups on the sideboard, and a table laid as if for a treaty.',
      beats: [
        [['winthrop', 'Charles. Sit up.'], ['eleanor', 'The Vanderhaltes have changed the seating for the dance again. I said we\'d be delighted.'], ['nick', 'We\'re always delighted. It\'s the family motto. In Latin it sounds less desperate.'], ['inner', 'Every ancestor on the wall is looking at Charlie. Charlie is looking at his soup.']],
        [['nick', 'Kid, what do you actually want?'], ['winthrop', 'Nicholas.'], ['nick', 'It\'s a perfectly good question. Nobody in this house has ever answered it.'], ['eleanor', 'More wine, anyone? Nick, not you.']],
      ],
      step: { title: 'The Ashby table', text: 'Winthrop remarks that Charles played adequately on Thursday. Charles looks as if he\'s been knighted.', options: [
        { t: 'Say Charlie played beautifully', k: 'side', f: { host: 5, winthrop: -1, nick: 2 }, mem: { host: 'sided_with' }, say: ['winthrop', 'Well. Perhaps. Well played, Charles.'] },
        { t: 'Admire the portraits, to Eleanor', k: 'peace', f: { eleanor: 5, winthrop: 2 }, inner: 'Eleanor tells you about each of them, in order, up to the eighteenth century. Charlie mouths "thank you" across the table.' },
        { t: 'Laugh at Nick\'s joke', k: 'quiet', f: { nick: 4, winthrop: -2 }, inner: 'Nick winks. Winthrop clears his throat in a way that has ended marriages.' } ] },
      as: { charlie: { beats: [[['eleanor', 'Bianca\'s mother wants the seating changed. Again.'], ['winthrop', 'Charles will manage it.'], ['nick', 'Charles manages everything. Charles, do you ever not manage something?']]],
        step: { title: 'Dinner at home', text: 'Uncle Nick leans back and says it again, in front of everyone: "Kid, what do you actually want?"', options: [
          { t: 'Say: a boat I built myself', k: 'side', f: { nick: 6, winthrop: -4, eleanor: -2 }, mood: 4, say: ['nick', 'Ha! There he is. There\'s my nephew.'], diary: 'Said it at dinner. A boat I built myself. Father put his fork down. Nick laughed like a man let out of something. So did I, a bit.' },
          { t: 'Say: whatever the family needs', k: 'keep', f: { winthrop: 4, eleanor: 4, nick: -2 }, mood: -4, diary: 'Said whatever the family needs. Father said well put. I filed it away. The file is getting rather full.' },
          { t: 'Laugh it off, and ask about the mare', k: 'quiet', f: { eleanor: 1 }, inner: 'Duty is well, apparently. Fat and retired and adored. You envy a horse, briefly, and then not briefly.', diary: 'Asked about Duty at dinner rather than answer Nick. She\'s well. Fat, retired, adored. I envied a horse tonight.' } ] } } },
      missed: { from: 'eleanor', f: 2, text: ['Charles, we dined at seven. Your father noticed the chair. Do send a word next time. Mother.'] },
      inner: 'Saturday at the Ashbys\': nine portraits, four courses, and one question nobody answers.' },

    { id: 'malhotra', name: 'Sunday supper in the glass house', short: 'Sunday supper at home', where: 'the glass house', scene: 'glass_house', days: ['sun'], at: 19, until: 20.5,
      family: ['raj', 'sunita', 'kamala'], host: ['dev'], guests: ['max'], guestOdds: 7,
      invite: { hour: 11, f: 40, text: 'Sunday supper at the glass house, seven. My grandmother is cooking, which means you will be fed whether you like it or not. You will like it. — D.' },
      sitText: 'The glass house at dusk: concrete, art nobody has heard of, and on the long black table, for once, real food in real pots.',
      beats: [
        [['kamala', 'Eat. All of you. Not you, Max, you\'ve had three plates. Fine, you too.'], ['sunita', 'Dev, there\'s dal on the plinth again. Your grandmother put it there.'], ['kamala', 'It\'s a table. They said it was art. It\'s a table.'], ['inner', 'Through the glass, Grand Dune\'s windows are lit up across the hedge. Nobody at this table looks at them. Everybody knows they\'re there.']],
        [['raj', 'They turned him down twice, the club.'], ['sunita', 'Raj.'], ['raj', 'I\'m only saying. Twice. Their loss. Pass the rice.'], ['kamala', 'In Pune nobody needed a club. We had a mango tree.']],
      ],
      step: { title: 'The Malhotra table', text: 'Kamala puts a third helping on your plate without asking and watches to see what you\'ll do with it.', options: [
        { t: 'Eat every bite and ask for the recipe', k: 'side', f: { kamala: 7, sunita: 3, host: 2 }, mem: { host: 'sided_with' }, say: ['kamala', 'Good. This one can stay.'] },
        { t: 'Ask Raj about the shop in Edison', k: 'peace', f: { raj: 6, host: 2 }, inner: 'Raj tells you about the shop, the wholesaler, the cheques Dev signed at twelve. In the middle of it he stops, and you understand he\'s proud, and that he says these things in cars.' },
        { t: 'Look at Grand Dune\'s lights through the glass', k: 'quiet', f: { host: -1 }, inner: 'The hedge, the lawn, the lit windows. From in here it looks exactly like what it is: very close and very far.' } ] },
      as: { dev: { beats: [[['kamala', 'Your grandfather would have liked this table. He liked tables you could see through. He said you could watch for thieves.'], ['raj', 'He\'d have hated the house.'], ['sunita', 'He\'d have loved the boy.']]],
        step: { title: 'Sunday supper', text: 'Dadi says your grandfather would have liked this table. She doesn\'t look at you when she says it. She lights the diya under his photograph.', options: [
          { t: 'Ask her to teach you the cardamom again, after', k: 'peace', f: { kamala: 6, sunita: 2 }, mood: 2, inner: 'Round and round, slowly. She says the same thing she said when you were eight. You let her.', diary: 'Ground cardamom with Dadi after supper. Round and round. She said what she said when I was eight. I let her say it.' },
          { t: 'Talk about Linden Hill instead', k: 'side', f: { raj: -1, sunita: -1 }, mood: -2, diary: 'Talked about Linden Hill at supper. Papa went quiet. Dadi lit the diya. I don\'t know why I always choose the club over the room I\'m in.' },
          { t: 'Say nothing, and take seconds', k: 'quiet', f: { kamala: 3 }, inner: 'Seconds. She watches you eat them as if you were eight. You are, a little.', diary: 'Took seconds and said nothing. Dadi watched me eat like I was eight. I was, a little.' } ] } } },
      missed: { from: 'sunita', f: 2, text: ['Your grandmother cooked for you. She put a plate on the plinth with a cloth over it. It is still there, Dev.'] },
      inner: 'Sunday at the glass house: through every wall, the hedge, and through the hedge, the old families\' lights.' },

    { id: 'belova', name: 'Monday supper at the cottage', short: 'supper at the cottage', where: 'the ballet cottage', scene: 'ballet_cottage', days: ['mon'], at: 19, until: 20,
      family: ['irina'], host: ['tatiana'], guests: ['isla'], guestOdds: 10,
      sitText: 'The ballet cottage\'s little table: rose wallpaper, two rivals and a mother, black bread, and tea in glasses with the saucer under them.',
      beats: [
        [['irina', 'Eat. A dancer who does not eat is a dancer who falls.'], ['inner', 'Isla eats. Tatiana eats exactly the same amount, a moment after.'], ['irina', 'Isla. Your arms, today, in the adagio. Better. Not good. Better.']],
        [['irina', 'Tatiana, the third count, today. You were late.'], ['inner', 'Tatiana says nothing. Isla, unexpectedly, looks almost sorry for her.']],
      ],
      step: { title: 'At the cottage table', text: 'Irina asks you, as if it were an examination, whether you have ever seen her daughter dance.', options: [
        { t: 'Say Tatiana is the finest dancer on the East End', k: 'side', f: { host: 5, irina: 3, isla: -3 }, mem: { host: 'sided_with' }, say: ['irina', 'On the East End. Yes. Next, the world.'] },
        { t: 'Say both of them are', k: 'peace', f: { isla: 3, host: 1, irina: -1 }, inner: 'Irina looks at you as if you have made a small, forgivable mistake in a variation.' },
        { t: 'Ask Irina about the Bolshoi', k: 'quiet', f: { irina: 6 }, inner: 'She talks for a long time about a stage in Moscow, and for a moment she is somebody\'s daughter too.' } ] },
      as: { tatiana: { beats: [[['irina', 'The third count. You were late.'], ['inner', 'Across the table, Isla is very carefully not looking at you.']]],
        step: { title: 'Supper with Mama', text: 'Mama says you were late on the third count today. Isla is very carefully not looking at you.', options: [
          { t: 'Say: yes, Mama', k: 'keep', f: { irina: 3 }, mood: -3, inner: 'Yes, Mama. One, two, three. You will hear it in your sleep.', diary: 'Mama said I was late on the third count. I said yes, Mama. I will be early tomorrow. I am always early tomorrow.' },
          { t: 'Say: the house stood for me', k: 'side', f: { irina: -3 }, mood: 3, say: ['irina', 'The house stands for everyone. That is what houses do.'], diary: 'Told Mama the house stood for me. She said the house stands for everyone. I went to bed early and did not sleep and was not sorry.' },
          { t: 'Offer her the last of the honey cake', k: 'peace', f: { irina: 4, isla: 2 }, mood: 1, inner: 'She takes it. She does not count the layers. You count them for her, silently. Eleven.', diary: 'Gave Mama the last slice of medovik. She did not count the layers. I did. Eleven. She said nothing, which in our family is a speech.' } ] } } },
      inner: 'Supper at the ballet cottage: two rivals, one mother, and a count of eight under everything.' },
  ],

  // ---- letters and calls from home, to whoever you play (one every couple of days, in turn) ----
  // from: a person's id, or 'away:<key>' (someone not on the East End: a name and a signature, below); call: rings if you're home
  away: {
    // DUTIES: the bosses who aren't on the East End in person, only on a note
    ellery: { name: 'Mr Ellery, Ellery & Pratt', short: 'Mr Ellery', sign: 'J. Ellery', color: '#3a3a42', title: 'a note from the law office' },
    harper_tutor: { name: 'Professor Adler, by telephone from the city', short: 'Professor Adler', sign: 'R. Adler (Columbia, in exile)', color: '#3a5a7a', title: 'a note from your tutor' },
    star_editor: { name: 'The East End Star', short: 'The editor', sign: 'The Editor', color: '#1f3a52', title: 'a note from the Star' },
    celeste_papa: { name: 'Papa, in Paris', short: 'Papa', sign: 'Papa', color: '#6a7a9a', title: 'a letter from Paris' },
    coco_mom: { name: 'Mom, in Los Angeles', short: 'Mom', sign: 'Mom', color: '#c88aa0', title: 'a card from Los Angeles' },
    jules_father: { name: 'Marchetti & Co., New York', short: 'Father\'s office', sign: 'Dictated by Mr Marchetti and signed in his absence', color: '#3a3a42' },
    jules_capri: { name: 'A postcard from Capri', short: 'Mother', sign: 'Mother', color: '#5a9ac8' },
    lola_rosie: { name: 'Rosie, in Queens', short: 'Rosie', sign: 'Rosie', color: '#d8a050' },
    saskia_mama: { name: 'Mama, in Utrecht', short: 'Mama', sign: 'Mama', color: '#d8b040' },
    saskia_papa: { name: 'Papa, at the lock', short: 'Papa', sign: 'Papa', color: '#5a7a6a' },
    remy_aunt: { name: 'Your aunt, down south', short: 'Aunt', sign: 'Your loving aunt', color: '#8a6a5a' },
  },
  // a few lines back to a letter from away (a letter's own `replies` come first)
  reply: [
    { t: 'Write back: a long letter', mood: 3, toast: 'A long letter', say: 'Four pages, both sides. It goes in the post in the morning.', diary: 'Wrote a long letter home tonight. Four pages, both sides. It felt like being somewhere else for an hour.' },
    { t: 'Write back: three lines', mood: 1, toast: 'Three lines', say: 'Three lines and your name. It\'s something.', diary: 'Wrote three lines home. It\'s something. It\'s what I had.' },
    { t: 'Not yet', mood: -1, toast: 'Not yet', say: 'You put it back in its envelope, for another day.', diary: '' },
  ],
  letters: {
    alix: [
      { from: 'delphine', days: ['tue', 'thu', 'fri'], hour: 11, text: 'Chérie,\nI walked as far as the end of the road today and looked at your house and came home again. That is my news. Come for tea on Saturday, or I will come to you. Bring nobody, or bring the girl with the headband, she is polite.' },
      { from: 'richard', call: true, hour: 17, text: 'Sweetheart. It\'s your father. I\'m at the bar. The bar here, at home. I put on Otis and thought of you dancing on my feet. That\'s all. That\'s the call.' },
      { from: 'delphine', hour: 10, text: 'Your father is well, the postman says. Tell him nothing from me. Tell him the roses on the saltbox are out. He planted them, before.' },
    ],
    celeste: [
      { from: 'away:celeste_papa', hour: 10, text: 'My darling Celeste,\nThe scarf is the blue of the Seine at seven, which Étienne insists is a colour. I write in English because your French is better than mine and I am a coward. Are you happy? You don\'t have to say. I would like to know.',
        replies: [{ t: 'Write back, in French', mood: 2, say: 'In French, perfectly. Better than his. It will annoy him, and he\'ll keep it.', diary: 'Papa wrote. I answered in French, perfectly. He\'ll read it twice to understand it and keep it in a drawer. I know which drawer. I have one too.' },
          { t: 'Fold the scarf with the others, and don\'t answer', mood: -2, toast: 'Folded away', say: 'The scarf goes in the drawer with the others. You don\'t answer. Not yet.', diary: 'Another scarf from Papa. Into the drawer, with the others, unworn. I didn\'t answer. I never don\'t answer. Tomorrow, then.' }] },
      { from: 'diana', call: true, hour: 18, text: 'It\'s your mother. The third telephone. Yes, I know. It rang. I\'m calling to say the guest room is still a guest room and I am still your mother, and both of those can change. One of them can\'t.' },
      { from: 'away:celeste_papa', hour: 10, text: 'Celeste,\nI saw a girl on the Rue du Bac in a trench like yours, and pearls, and I followed her for a whole block before I remembered you are on Long Island and twenty-five. Forgive an old man. Write to me in your terrible French.',
        replies: [{ t: 'Write back, in French', mood: 2, say: 'Two pages, in French, about nothing in particular. Which is everything.', diary: 'Papa followed a girl in a trench coat for a block because she looked like me. I wrote back two pages in French about nothing. Which is everything.' }, { t: 'Not yet', mood: -1, say: 'Back in the envelope.' }] },
    ],
    isla: [
      { from: 'annika', hour: 10, text: 'Chérie,\nSunday lunch, one o\'clock. Papa wants to hear about the ankle. Milo wants to hear about anything. I have made too much, as always. You are too thin, as always. Maman.' },
      { from: 'milo', hour: 15, text: 'SWAN.\nMaman has professors this weekend. PROFESSORS. I am coming to the cottage. Hide the good cheese. Lion.' },
      { from: 'henri', hour: 11, text: 'Isla,\nI have a new lecture on the Impressionists and the problem of the lie. You would find it interesting, I think. Your mother would find it long. Papa.',
        replies: [{ t: 'Don\'t answer', mood: 1, toast: 'Unanswered', say: 'The problem of the lie. You put the note face down on the barre.', diary: 'Papa wrote about a lecture on the problem of the lie. I didn\'t answer. Some letters answer themselves.' }, { t: 'Write back politely', mood: -2, say: 'Two polite lines. Small change.', diary: 'Wrote Papa two polite lines. Small change. I keep paying it.' }] },
    ],
    harper: [
      { from: 'caroline', hour: 9, text: 'Harper,\nYour grandmother asks whether you\'re eating. I said you were being useful. Please be both. Mother.' },
      { from: 'bianca', hour: 12, text: 'Harper, darling,\nCharlie and I are having the Sinclairs on the lawn Thursday. You\'re welcome to watch from your window, as usual. B.' },
      { from: 'margaret', hour: 10, text: 'Harper.\nSunday. Half past seven. You will sit where I put you and you will not argue with your sister until the pudding. Your grandmother.' },
    ],
    theo: [
      { from: 'peter', hour: 10, text: 'Sport!\nCan you swing by the boathouse Thursday? Few signatures. Little yellow flags. Nothing to read. Don\'t trouble your grandmother with it, she has the roses. P.' },
      { from: 'caroline', hour: 11, text: 'Theo,\nYour grandmother asked whether you were alive. I said probably. Please confirm. Mom.' },
      { from: 'margaret', hour: 10, text: 'Theodore.\nA Mr Abernathy of Newport has written, two summers late, to say you called the wind in fog and won him a race. Nobody in this family told me. Next time, tell me. Your grandmother.' },
    ],
    coco: [
      { from: 'away:coco_mom', hour: 10, text: 'Coco baby!\nEarly, to be safe! The weather here is gorgeous, as always. I saw a girl in a magazine who looked like you, but more grown up. Stay sweet!',
        replies: [{ t: 'Write back: "Mom, that WAS me"', mood: 2, say: 'You write "Mom, that WAS me" and three exclamation marks and post it before you can tear it up.', diary: 'Mom saw me in a magazine and thought it was someone more grown up. I wrote back THAT WAS ME. Three exclamation marks. Then I went shopping.' }, { t: 'Put it with the others', mood: -2, toast: 'With the others', say: 'Into the shoebox with the other cards. All of them say Stay sweet.', diary: 'Another card from Mom. Stay sweet. Into the shoebox with the others. I am not sweet. I\'m something better.' }] },
      { from: 'dlin', hour: 11, text: 'Coco,\nDinner Thursday, half past seven. Madison has news. Pamela has made a seating plan. Please come. Dad.' },
      { from: 'madison', hour: 16, text: 'Coco! Saw the billboard again on the way to practice. I made Dad slow down. He pretended he didn\'t want to. Madison' },
    ],
    remy: [
      { from: 'away:remy_aunt', hour: 10, text: 'Dear Remy,\nYour mother tells me you\'re working hard at the club. The room here is aired and ready. It looks onto the church. There\'s a very good swim team at the college. Your loving aunt.',
        replies: [{ t: 'Write back: thank you, but I\'m staying', mood: 2, say: 'Thank you, Aunt. I\'m staying. You don\'t mention why.', diary: 'Wrote to my aunt. Thank you, but I\'m staying. I didn\'t say why. She\'ll show Mom. Mom will put it by the suitcase.' }, { t: 'Write back something kind and vague', mood: -1, say: 'Something kind and vague. It buys a week.', diary: 'Wrote my aunt something kind and vague. It buys a week. I keep buying weeks.' }] },
      { from: 'grace', hour: 15, text: 'Remy,\nChoir Sunday at nine. Supper at six. Home by ten, every night, like you promised. I left your good dress pressed. Mom.' },
      { from: 'frank', hour: 8, text: 'Remy. Shift at ten. Your mother says you were out late. I didn\'t hear you come in. I listened. Dad.' },
    ],
    jules: [
      { from: 'away:jules_father', hour: 8, text: 'Jules,\nMr Marchetti has asked me to remind you of the board meeting on the first, which you will not attend, and of the matter of the summons, which you have not opened. He sends his regards. He did not say regards. I have added them.',
        replies: [{ t: 'Open the summons', mood: -3, toast: 'Opened', say: 'You open it. It is exactly as bad as you thought and exactly as boring. You feel, absurdly, better.', diary: 'Opened the summons. Finally. It\'s as bad as I thought and twice as dull. Father\'s secretary added regards. I almost wrote back to her.' }, { t: 'Send flowers to the secretary', money: 200, mood: 2, say: 'Two hundred dollars of white lilies to a secretary in a drowned city. She\'ll know what they mean.', diary: 'Sent Father\'s secretary white lilies. She added regards he didn\'t send. Someone in that office deserves flowers.' }, { t: 'Not yet', mood: -1 }] },
      { from: 'away:jules_capri', hour: 11, text: 'The Faraglioni, the rocks in the sea, on the front. On the back, in her hand: Thinking of you, darling. Be good.',
        replies: [{ t: 'Frame it with the others', mood: -1, toast: 'Framed', say: 'Twelve now. The same rocks, the same words.', diary: 'A postcard from Capri. The same rocks, the same words. Be good. Twelve of them now, framed in a row. I\'ve never been good. She keeps asking.' }, { t: 'Write back, for once', mood: 2, say: 'Dear Mother. Then a long time looking at the page. Then, I\'m trying.', diary: 'Wrote back to Capri for the first time. Dear Mother. Then nothing for an hour. Then: I\'m trying. That was the whole letter.' }] },
    ],
    luke: [
      { from: 'ellen', hour: 10, text: 'Luke,\nThe bank wrote. Don\'t worry. I\'m only telling you so you don\'t hear it from your sister. If you have anything spare by the first, it helps. If you don\'t, it doesn\'t matter. Mom.',
        replies: [{ t: 'Send $100 home', money: 100, mood: 2, say: 'A hundred dollars, folded in a page of the column, to the farm.', diary: 'Sent a hundred home for the bank, folded in a page of the column. Mom will smooth it flat and pretend it\'s nothing. It\'s a hundred.' }, { t: 'Send $40 home', money: 40, mood: 1, say: 'Forty, and a note that says more next week.', diary: 'Sent forty home and a note that says more next week. I always say more next week.' }, { t: 'Not this week', mood: -3, say: 'Not this week. You put the letter under the typewriter.', diary: 'Couldn\'t send anything home this week. Put Mom\'s letter under the typewriter so I\'d see it every time I wrote a word.' }] },
      { from: 'walt', hour: 9, text: 'Son,\nRead Whitman to the tomatoes. They doubled. Coincidence is just the universe being shy. Come Wednesday. Your mother says bring nothing. Bring a poem. Dad.' },
      { from: 'lacey', hour: 18, text: 'L,\nCeleste Arden complimented my dress at the club. MY dress. Her dress. You know what I mean. Sleeping on your floor Friday. Hide the good pillow, I\'ll find it. Lacey' },
    ],
    charlie: [
      { from: 'eleanor', hour: 10, text: 'Charles,\nThe Vanderhaltes have changed the seating again. You will sit beside Bianca and across from your grandmother\'s portrait, which I think is fitting. Dinner Saturday, seven. Mother.' },
      { from: 'winthrop', hour: 8, text: 'Charles.\nThe quarterly figures are on your desk. Well done on Thursday. Father.' },
      { from: 'nick', hour: 16, text: 'Kid,\nThe Riva\'s gassed up. Your father thinks I\'m a bad influence. I\'m an excellent influence. I influence very well. Come out on the water and don\'t tell anyone. N.' },
    ],
    dev: [
      { from: 'kamala', hour: 11, text: 'Dev.\nLunch is on the table. Not the plinth. The TABLE. Come and eat it before your friend in the fur coat does. Dadi.' },
      { from: 'raj', call: true, hour: 18, text: 'It\'s Papa. Nothing. I\'m in the car, in the drive. I was going to say something. I\'ll say it next time we\'re in the car.' },
      { from: 'sunita', hour: 10, text: 'Dev,\nSunday supper at seven. Your grandmother is making the dal your grandfather liked. You will be there. Mum.' },
    ],
    max: [
      { from: 'delacroix', hour: 15, text: 'Max.\nThe meetings: noon, the church hall, Monday to Friday. I have told the porter to put this under your door every day until one of us dies. Your father.' },
      { from: 'delacroix', hour: 15, text: 'Max.\nThe recording studio in my garage has a new lock. I am told you have a key anyway. I am told you are good. Nobody told me before. Your father.' },
    ],
    lola: [
      { from: 'away:lola_rosie', hour: 13, text: 'Gus the postman pressed this into your hand outside the general store, with a look: he\'s seen who posts an envelope with no return address every Monday. It\'s addressed to "The Guardian Angel, c/o the Post Office, Sag Harbor, N.Y."\n\nDear Guardian Angel,\nThank you for the envelopes. I bought shoes for school that are mine. Mom doesn\'t know. The boys don\'t know. I hope you are somewhere with a beach. I think you are, because of the postmark. Love, Rosie (14)',
        replies: [{ t: 'Put an extra $20 in Monday\'s envelope', money: 20, mood: 4, say: 'Twenty more, folded small. Still no return address.', diary: 'Rosie wrote to her guardian angel. She bought shoes that are hers. I read it nine times. I put twenty more in, and I cried on the diving board where nobody could see.' }, { t: 'Keep the letter under the bed, with the sneakers', mood: 2, toast: 'Under the bed', say: 'Under the bed, in the suitcase, with the sneakers. The one place that\'s yours.', diary: 'Rosie wrote. She thinks I\'m an angel somewhere with a beach. I put her letter in the suitcase under the bed, with the sneakers. It\'s the only true thing in this house.' }] },
    ],
    grant: [],
    tatiana: [
      { from: 'irina', hour: 6, text: 'Seven. Mama.' },
      { from: 'irina', hour: 22, text: 'Today the arms were good. Do not let it go to your head. Your head is for counting. Mama.' },
    ],
    saskia: [
      { from: 'away:saskia_mama', hour: 11, text: 'Lieve Saskia,\nI painted a name on a boat today, in gold: ZEEMEEUW. The man asked me if it was too much gold. There is no such thing. Are you staying somewhere? You don\'t have to say where. Kick. Mama.',
        replies: [{ t: 'Write back: I am staying, for now', mood: 3, say: 'I am staying, for now. You underline "staying" and then, slowly, "for now".', diary: 'Mama painted ZEEMEEUW in gold on a boat. I wrote back that I\'m staying, for now. I underlined staying. Then I underlined for now. I am learning.' }, { t: 'Send her a Polaroid of the sea', mood: 2, say: 'A Polaroid of the sea at dawn, new water. She\'ll know.', diary: 'Sent Mama a Polaroid of the sea. New water. She will pin it by the stove next to the others and say nothing, which is how we talk.' }] },
      { from: 'away:saskia_papa', hour: 9, text: 'Saskia. The gates opened four hundred times this month. Never the same water. Your father.' },
    ],
  },

  // what someone remembers about you, new kinds (merged into lines.memory)
  memory: {
    sat_in: ['You came to {place}. You sat through all of it. Thank you.', 'Thank you for {place}. It\'s easier with someone across the table.', 'You survived {place}. Not everyone does.'],
  },
};
