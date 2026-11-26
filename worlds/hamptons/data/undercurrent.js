// The undercurrent (engine/sim/undercurrent.js as G.under; shapes in SCHEMA.md, "undercurrent.js").
// Atmosphere and grief only. Nothing here says, suggests or adds what happened to the vanished girl: no new objects that
// mean anything, no new facts, nobody seen leaving the flowers. Every line comes close to her and stops. The "almost" lines
// extend each character's own `voice.sloane.late` (characters/*.js) in the same register: guilt, grief, a sentence that
// stops. If anything here ever reads as a clue, it is wrong: cut it.
export default {
  // Labor Day, the anniversary (the calendar's `labor_day`: summer, day 7)
  anniversary: { season: 'summer', day: 7 },

  // a small memorial on the sand below the dunes ("a place on the beach": places.js sloane_spot)
  memorial: {
    place: 'sloane_spot', dx: 1.6, dy: -.5, face: 'down', flowersAt: 4.5, flowerDays: 6, thinkEvery: 4, sitMins: 20,
    name: 'Shells and a ribbon on the sand', hint: 'Look at the shells and the ribbon',
    ribbonColour: '#f2ece0', flowerColours: ['#f4c8d4', '#e8a8c0', '#d8c8e8', '#f6f0f4'],
    look: ['A ring of shells on the sand below the dunes, a ribbon tied to a stake of driftwood, and a photograph propped against a stone, faded by five summers of sun until there is almost nothing left of it but light.',
      'Somebody keeps this. The shells are washed, the ribbon has been retied, the stone is set just so. Nobody on the East End says who, and nobody asks.'],
    fresh: ['This morning there are flowers too: beach roses and sea lavender, picked from the dunes themselves and tied with a strand of dune grass, the dew still on them.'],
    wilted: ['The flowers left on the anniversary are going brown at the edges now. Nobody has moved them.'],
    winter: ['Snow in the shells. The ribbon frozen stiff, and still tied.'],
    sit: { t: 'Sit with it a while', say: ['You sit on the sand by the shells for a while. The sea comes in and goes out. Nobody says anything, and that is easier.'] },
    shell: { t: 'Add a shell to the ring', say: ['You find a pale whelk at the waterline and set it in the ring with the others. It looks as if it has always been there.'] },
    ribbon: { t: 'Straighten the ribbon', say: ['You retie the ribbon where the wind has worked it loose, and smooth the ends flat.'] },
    leave: { t: 'Leave the flowers from your bag', say: ['You lay them beside the shells, stems toward the sea. It seems like the right way round.'] },
    near: ['Shells in a ring, a ribbon on a stake, a photograph faded past anything. People walk past it a little more slowly.'],
  },

  // the anniversary: the town quieter all day, and the inner voice noticing it (once in each part of the day, at most)
  quiet: {
    hush: .5,
    when: [
      { hours: [6, 11.5], lines: ['The East End is very quiet this morning. Even the gulls seem to be keeping it down.', 'Labor Day. Nobody says what else it is. Everybody knows.'] },
      { hours: [12, 18], outdoor: true, lines: ['On the beach people talk in lower voices than usual, and nobody says why.', 'The flags on the porches hang very still. Somebody down the road has turned their radio off.'] },
      { hours: [18, 24], people: 2, lines: ['Every so often a table goes quiet all at once, the way a room does when someone walks in. Nobody has walked in.', 'Glasses are raised a little more slowly tonight.'] },
    ],
  },

  // the moment of silence at the last night of summer: nobody announces it
  silence: { place: 'le_bleu', at: 21.05, secs: 22, face: 'down', r: 24,
    start: ['The music stops. Nobody announces it. Nobody turns it back on. For a minute everyone at Le Bleu stands quite still and looks at the sea.'],
    end: ['Then somebody laughs, too loudly, and the music comes back, and the night goes on as if it hadn\'t stopped.'] },

  // what they almost say, late at night or drunk: the first half, a beat, then they pull back (their own voice.sloane.late lines are used too)
  almost: {
    voice: 'sloane.late', // their own words for it, in characters/*.js
    gap: 2880, gapLively: 1440, annivGap: 360, chance: .35, drunk: 55, near: 9, lateFrom: .5, lateTo: 4, beat: 3600, theirOwn: .3, notice: .5,
    people: {
      alix: [['Some nights I look round a room like this and count the faces, and there\'s always one I—', 'Never mind. Somebody\'s stolen my shoe. Has anyone seen my shoe?'], ['Everybody thinks I left because—', '...Because of boarding school. Because I\'m careless. Let\'s say careless.']],
      celeste: [['I said a terrible thing, out loud, in front of everyone, and the next morning—', 'Pour me something. I\'m not doing this. Not tonight. Not in these shoes.'], ['We were twelve, and she— No. We were twelve. That\'s all. Everyone was twelve once.']],
      isla: [['I drew her so many times I could do it with my eyes closed, and lately I—', 'Lately nothing. Lately I draw boats. Boats are easier.'], ['Do you ever miss someone you weren\'t even sure you liked? Because I—', 'That\'s the wine. Ignore the wine.']],
      harper: [['I was so angry with her that night. Five years, and I still can\'t—', 'Never mind. I\'m on my second. I\'m allowed one. Don\'t count.'], ['Her door, down the hall from mine at the big house. Some nights I almost knock, as if—', 'God. I need to go to bed. I have a deposition. I don\'t have a deposition.']],
      coco: [['Every time someone calls me beautiful I want to turn round and say to her, see? See? And then I remember I—', 'Whatever. I look amazing. Somebody take a picture.'], ['She was horrible to me, and I\'d give anything for her to be horrible to me one more—', 'Okay. I\'m done. Where\'s the bathroom? I need to fix my face.']],
      remy: [['I swim past the same place every morning, and I count my strokes so I don\'t have to think about—', 'About anything. Counting\'s good. You should try it.'], ['I still have something of hers. I wear it when I— I\'m sorry. I\'m so tired. I\'m sorry.']],
      theo: [['If I\'d just turned the car round that night, if I\'d just—', '...Anyway. Anyone want to go out on the boat? It\'s a great night for the boat.'], ['Everyone says it wasn\'t anybody\'s fault, and they say it so kindly, and I want to—', 'I want another drink. That\'s what I want. Easy.']],
      jules: [['She\'s the only person who ever told me no and meant it, and some nights I think if I\'d—', 'If I\'d what. Listen to me. Somebody take this glass away from me.'], ['I collect everybody\'s secrets. Hers I never got, and now I never—', 'Well. Can\'t win them all. I usually do. Excuse me.']],
      luke: [['I keep starting a poem about that summer and it always stops in the same place, right where—', 'Where the beer runs out. Good place to stop. Anyone?'], ['She laughed at me. I hated her for a year. And then I\'d have given anything to hear her laugh at me again, which—', 'Which is very bad poetry. Don\'t print that.']],
      charlie: [['Our families had it all arranged, when we were children. I never even asked her what she—', 'Forgive me. One gets maudlin after the third glass. One ought to stop at two.'], ['I\'ve never known what one is supposed to feel. Five years, and I still don\'t know if I\'m—', 'Allowed. If I\'m allowed. Never mind. Shall we find the others?']],
      dev: [['I kept one thing. It isn\'t worth anything. Some nights I take it out and I almost—', 'I almost go to bed early. That\'s all. I almost go to bed early.'], ['Five years, and I still can\'t look at the dunes from my terrace without—', 'Without wanting a drink. Which is why I don\'t drink. Excuse me.']],
      max: [['I was on that beach, you know. I was right there, with a record going, and I—', 'And I\'m not doing this. Not tonight. Play something, somebody. Anything. Loud.'], ['Sober, it\'d all come back. That\'s the only reason I\'m not, darling. If I ever—', 'Pour. Just pour. That\'s what hands are for.']],
      lola: [['She talked to me like I was somebody, the week before, and I swore I\'d never tell what she—', 'Forget it, baby. I\'m drunk and I\'m from Greenwich. One of those is true.'], ['Some nights I think I should have said something to someone, after. But who\'d listen to a girl like—', 'Like me. Nobody, that\'s who. Dance with me.']],
      grant: [['I bought the house for the view. I didn\'t know what the view was. Some nights I stand out there and I—', 'I check the weather. That\'s all. I check the weather.'], ['I never met her. Isn\'t that strange? I never met her, and I think about her more than—', 'More than is reasonable. I\'m a reasonable man. Good night.']],
      tatiana: [['The pointe shoes. I have never worn them, and some mornings I take them out and I almost—', 'Almost nothing. They are too small. They were always too small. Excuse me.'], ['In Russia we light a candle and say the name. Here nobody says the name, so I light the candle and—', 'And I go to bed. Early. Good night.']],
      saskia: [['There is a box at the studio. I know which shelf. Some nights I want to go and look at her face again and tell her—', 'Tell her nothing. You cannot tell a photograph anything. Let us talk about something else.'], ['She looks so alive in them. That is the strange part. Every time I think she is about to—', 'About to laugh. That is all. Let us get another drink.']],
    },
  },
  // the inner voice, afterwards, noticing the quiet ({who}: the one who almost said it)
  after: ['Nobody picks it up. The table goes on talking, a beat too loudly.', '{who} looks away. Somebody fills a glass that didn\'t need filling.', 'For a moment nobody says anything. Then everybody does, all at once.'],

  // sitting at the memorial, whoever you play has their own thought (grief, never a fact)
  people: {
    alix: { memorial: ['You sit where you can see the water. You don\'t look at the photograph. You know what you\'d see, and you\'d rather keep your own.'] },
    celeste: { memorial: ['You sit very straight, the way you were taught, and your wrist is bare. You don\'t stay long. You stay longer than you meant to.'] },
    isla: { memorial: ['Your hands want a pencil. You don\'t let them. Some faces you have drawn enough.'] },
    harper: { memorial: ['You time it without meaning to. Four minutes. You stop the count, and sit, and don\'t.'] },
    coco: { memorial: ['You check your face in the photograph out of habit, and there\'s no glass on it, and you feel very young.'] },
    remy: { memorial: ['You know this stretch of sand from the water side. From the land it\'s smaller. You sit until your hair is dry.'] },
    theo: { memorial: ['You sit with your back to the road. Five summers you\'ve been sitting with your back to that road.'] },
    jules: { memorial: ['You straighten your cuffs, for something to do with your hands. Nobody here wants anything from you. That\'s the hard part.'] },
    luke: { memorial: ['A line starts in your head and you stop it. Not here. Not everything has to be a poem.'] },
    charlie: { memorial: ['You stand, then sit, then stand again. There is no etiquette for this. You looked.'] },
    dev: { memorial: ['You sit on the sand with your expensive shoes in your hand, and feel, for once, exactly as rich as everyone else here.'] },
    max: { memorial: ['No music. You sit with no music, which you never do, and it is very loud.'] },
    lola: { memorial: ['You sit with your knees drawn up and say something under your breath, the way you\'d talk to a friend. Then you stop, and light a cigarette, and don\'t smoke it.'] },
    grant: { memorial: ['You can see your own terrace from here. You\'ve never sat down here before. It\'s only sand. You sit anyway.'] },
    tatiana: { memorial: ['You sit with your feet turned out, the way they always are. Some things a body keeps. You don\'t stay to count.'] },
    saskia: { memorial: ['You lift the camera, and lower it. Some water you don\'t take a picture of.'] },
  },
};
