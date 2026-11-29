// PURPOSE (world.today): a gentle "Today" each morning. Read by engine/sim/today.js (G.today); see SCHEMA.md, "today.js".
// Two or three small wishes for whoever you play, from their own (people.<id>), their role's (roles.<role>), then anyone's (any).
// A wish: `id`, `kind` (what makes it come true, read from the game's own state: mend, family, friend, love, place, party, skill,
// count, day, need, mood, swim, earn, new, favour, gift, cook, talk), `t` (how it reads: {who} the person it's about, {place}),
// `when` (seasons, days, weather, notWeather, until: too late after this hour, mood/energy/food/fresh/social [lo, hi], money,
// nature/not: personality or traits, flags, party: a party tonight, idle: a skill not practised for two days), `w` weight, `cat`
// (only one of a category a day), the kind's own (`who`, `place` and `mins`, `skill` and `by`, `count` (a path into the saved
// state, {me} for you) and `by`, `act` (a DAYS activity), `need` and `at`), `done` (the pleased line, in their voice), `diary`
// (a line in their diary: {t} the wish, {who}), `reward` ({ mood, energy, skill: [id, practice] }). Nothing is lost if skipped.
// No Sloane, no pets, no weddings.
const SUMMERY = ['summer', 'spring'];

export default {
  pace: { n: 3, hour: 6 },
  // what the cast call their own parents and grandparents, when a wish is about them ("See Papa", not "See Professor Moreau")
  call: { henri: 'Papa', annika: 'Maman', delphine: 'Maman', richard: 'Dad', diana: 'Mother', dlin: 'Dad', pamela: 'Pamela', frank: 'Dad', grace: 'Mom', walt: 'Dad', ellen: 'Mom', ada: 'Gran',
    winthrop: 'Father', eleanor: 'Mother', raj: 'Papa', sunita: 'Mum', kamala: 'Nani', irina: 'Mama', delacroix: 'Father', margaret: 'Grandmother', caroline: 'Mother' },
  reward: { mood: 6 },
  words: { head: 'Today', allDone: 'All done', toast: 'Today: {t}', toastSub: 'Done. That feels good.', doneWord: 'Done', diarySub: 'Little things you\'d like to do. Nothing is lost if you don\'t.',
    morning: ['A new day. A few things I\'d like to do with it.', 'Morning. Small things, today. Nice ones.'],
    done: ['That was a good thing to do.'], diary: ['I wanted to {t}, and I did.'] },
  doneAny: {
    mend: ['There. That\'s mended. Or mending.'], family: ['It was good to hear the voice.'], friend: ['I\'d missed that.'], love: ['That was the best part of the day.'],
    place: ['Yes. That was what I wanted.'], skill: ['Better than yesterday. A little.'], swim: ['The sea. Always the sea.'], need: ['Much better.'], mood: ['Lighter. Much lighter.'],
    favour: ['A kindness, done. The day feels kinder back.'], new: ['A new face. A new name to remember.'], party: ['Out, and glad of it.'], earn: ['Money in my pocket I earned myself.'],
  },
  any: [
    { id: 'mend', kind: 'mend', t: 'Make up with {who}', cat: 'people', w: 2.4, by: 8, done: ['We\'re all right. We\'re going to be all right.'], diary: ['Made it up with {who}. Mostly.'], reward: { mood: 9, skill: ['charm', 1] } },
    { id: 'family', kind: 'family', t: 'See {who}', cat: 'family', w: 1.2, done: ['Family. Even when it\'s hard, it\'s good.'], diary: ['Saw {who}. We talked about nothing, which is the family way.'] },
    { id: 'friend', kind: 'friend', t: 'Catch up with {who}', cat: 'people', w: 1.5, done: ['I\'d missed that. I\'d missed them.'], diary: ['Caught up with {who} at last.'] },
    { id: 'love', kind: 'love', t: 'Find time for {who}', cat: 'love', w: 1.6, when: { until: 21 }, done: ['Worth every minute.'], diary: ['Found time for {who}. The best part of the day.'] },
    { id: 'beach', kind: 'place', place: 'beach', mins: 45, t: 'Get some colour on the beach', cat: 'out', w: 1.2, when: { seasons: ['summer'], weather: ['clear', 'heat'], until: 16 }, done: ['Sun on my shoulders. Sand in everything. Perfect.'], reward: { mood: 7, energy: 4 } },
    { id: 'swim', kind: 'swim', t: 'A swim in the sea', cat: 'out', w: 1, when: { seasons: ['summer'], weather: ['clear', 'heat'], until: 18 }, done: ['Cold, then not cold, then the best thing in the world.'], reward: { mood: 8, skill: ['swimming', 1] } },
    { id: 'wharf', kind: 'place', place: 'wharf', mins: 25, t: 'Watch the boats from the end of the wharf', cat: 'out', w: .7, when: { until: 20, notWeather: ['storm', 'rain'] }, done: ['Boats coming in. Nobody wanting anything from me.'] },
    { id: 'ice', kind: 'place', place: 'ice_cream', mins: 15, t: 'An ice cream on the wharf', cat: 'treat', w: .8, when: { seasons: SUMMERY, until: 21 }, done: ['Strawberry. Dripping. Exactly right.'] },
    { id: 'lila', kind: 'place', place: 'cafe_lila', mins: 20, t: 'A slow coffee at Café Lila', cat: 'treat', w: .8, when: { until: 16 }, done: ['A slow coffee. A slow morning. Lovely.'] },
    { id: 'oysters', kind: 'place', place: 'ondine', mins: 40, t: 'Try the oysters at Ondine', cat: 'treat', w: .6, when: { money: [180, 1e12], until: 22.5 }, done: ['Oysters, cold and briny. Worth every cent.'] },
    { id: 'diner', kind: 'place', place: 'dots_diner', mins: 30, t: 'Pie at Dot\'s', cat: 'treat', w: .6, when: { money: [0, 400] }, done: ['Pie and a refill. Dot called me hon.'] },
    { id: 'gallery', kind: 'place', place: 'gallery', mins: 20, t: 'Look at something beautiful at the gallery', cat: 'out', w: .6, when: { until: 18.5 }, done: ['One painting. I stood in front of it for ten minutes.'] },
    { id: 'church', kind: 'place', place: 'church', mins: 20, t: 'Sit a while in the quiet of the church', cat: 'quiet', w: .4, when: { mood: [0, 45], until: 18 }, done: ['Quiet. Cool stone. I feel steadier.'] },
    { id: 'party', kind: 'party', mins: 40, t: 'Go out tonight', cat: 'night', w: .9, when: { party: true, nature: ['party_animal', 'social_butterfly', 'flirt'] }, done: ['Out, dressed up, and glad of it.'] },
    { id: 'sleep', kind: 'need', need: 'energy', at: 92, t: 'Get a proper night\'s sleep', cat: 'body', w: .9, when: { energy: [0, 40] }, done: ['Slept like a stone. A happy stone.'], reward: { mood: 5 } },
    { id: 'bath', kind: 'need', need: 'fresh', at: 95, t: 'A long bath', cat: 'body', w: .6, when: { fresh: [0, 55] }, done: ['Bath, hot, long, with the door locked.'] },
    { id: 'eat', kind: 'need', need: 'food', at: 90, t: 'Eat something properly', cat: 'body', w: .7, when: { food: [0, 45] }, done: ['A real meal. I\'d forgotten how good that is.'] },
    { id: 'gentle', kind: 'mood', at: 72, t: 'Be kind to yourself today', cat: 'quiet', w: 1.4, when: { mood: [0, 42] }, done: ['Better. A little better. That\'s enough for today.'], reward: { mood: 4 } },
    { id: 'kindness', kind: 'favour', t: 'Do someone a kindness', cat: 'kind', w: 1, done: ['A small kindness. It came back to me straight away.'], reward: { mood: 7 } },
    { id: 'gift', kind: 'gift', t: 'Give someone a little present', cat: 'kind', w: .5, when: { money: [40, 1e12] }, done: ['Their face. That\'s why you give presents.'] },
    { id: 'cook', kind: 'cook', t: 'Cook something from scratch', cat: 'make', w: .6, when: { until: 21 }, done: ['Made it myself. It tasted like it.'], reward: { mood: 6, skill: ['cooking', 1] } },
    { id: 'newface', kind: 'new', t: 'Meet someone new', cat: 'people', w: .5, when: { nature: ['social_butterfly', 'flirt', 'party_animal'] }, done: ['A new face, a new name. The summer is bigger than I thought.'], reward: { skill: ['charm', 1] } },
    { id: 'blueberries', kind: 'count', count: 'nature.me.{me}.finds.blueberries.n', by: 1, t: 'Pick wild blueberries', cat: 'land', w: .7, when: { seasons: ['summer'], until: 18, notWeather: ['storm'] }, done: ['Purple fingers. Worth it.'], reward: { skill: ['foraging', 1] } },
    { id: 'plums', kind: 'count', count: 'nature.me.{me}.finds.beach_plum.n', by: 1, t: 'Gather beach plums in the dunes', cat: 'land', w: .5, when: { seasons: ['summer', 'autumn'], until: 18 }, done: ['A pocket full of beach plums. Jam, maybe.'] },
    { id: 'fish', kind: 'count', count: 'nature.me.{me}.catch', by: 1, t: 'Catch something', cat: 'land', w: .4, when: { nature: ['outdoorsy'], until: 19 }, done: ['A fish! Mine!'] },
    { id: 'ride', kind: 'day', act: 'ride', t: 'Go riding', cat: 'out', w: .4, when: { nature: ['outdoorsy', 'sporty'], until: 17, notWeather: ['rain', 'storm'] }, done: ['Wind in my face, a good horse under me.'], reward: { skill: ['fitness', 1] } },
    { id: 'surf', kind: 'day', act: 'surf', t: 'Catch a wave', cat: 'out', w: .4, when: { seasons: ['summer'], nature: ['outdoorsy', 'sporty'], until: 17, notWeather: ['storm'] }, done: ['One good wave. One is enough.'] },
  ],
  roles: {
    shopkeeper: [{ id: 'r_shop_earn', kind: 'earn', by: 80, t: 'A good day at the till', cat: 'work', done: ['A good day. The drawer is heavy.'] }],
    local: [{ id: 'r_local_wharf', kind: 'place', place: 'wharf', mins: 20, t: 'Watch the summer people from the wharf', cat: 'out', done: ['They come, they go. The wharf stays.'] }],
    socialite: [{ id: 'r_soc_le_bleu', kind: 'place', place: 'le_bleu', mins: 40, t: 'Be seen at Le Bleu', cat: 'out', when: { seasons: SUMMERY, until: 19 }, done: ['Seen. Thoroughly.'] }],
    surfer: [{ id: 'r_surf', kind: 'day', act: 'surf', t: 'Get in the water at dawn', cat: 'out', when: { until: 11 }, done: ['Glass. Pure glass.'] }],
    artist: [{ id: 'r_art_paint', kind: 'skill', skill: 'painting', by: 2.5, t: 'Paint something', cat: 'make', done: ['Something on the canvas that wasn\'t there this morning.'] }],
  },
  people: {
    alix: [
      { id: 'alix_mother', kind: 'family', who: 'delphine', t: 'Call your mother', cat: 'family', w: 1.6, done: ['Maman. She said my name the way she used to.'], diary: ['Called Maman. She lit a candle while we talked; I could hear it.'] },
      { id: 'alix_beach', kind: 'place', place: 'beach', mins: 45, t: 'Go golden on the beach', cat: 'out', w: 1.4, when: { seasons: ['summer'], weather: ['clear', 'heat'], until: 16 }, done: ['Golden. Utterly, stupidly golden.'] },
      { id: 'alix_dance', kind: 'party', mins: 40, t: 'Dance till they close the doors', cat: 'night', w: 1.3, when: { party: true }, done: ['They had to turn the lights on to make me go.'] } ],
    celeste: [
      { id: 'cel_sew', kind: 'skill', skill: 'style', by: 2, t: 'Finish the hem on the emerald gown', cat: 'make', w: 1.6, done: ['Finished. Every stitch invisible. As it should be.'], diary: ['Finished the emerald hem. Nobody will ever know how hard that was, which is the point.'] },
      { id: 'cel_mother', kind: 'family', who: 'diana', t: 'Have lunch with your mother', cat: 'family', w: 1, done: ['Mother. We spoke for an hour and said nothing true. Progress.'] },
      { id: 'cel_ondine', kind: 'place', place: 'ondine', mins: 40, t: 'Be seen at Ondine', cat: 'treat', w: 1, when: { until: 22.5 }, done: ['The right table. The right dress. Seen.'] } ],
    isla: [
      { id: 'isla_paint', kind: 'skill', skill: 'painting', by: 3, t: 'Finish the painting', cat: 'make', w: 1.8, done: ['It\'s finished. Or I\'ve stopped. With painting it\'s the same thing.'], diary: ['Finished the seascape. The blue is right at last.'], reward: { mood: 9 } },
      { id: 'isla_barre', kind: 'skill', skill: 'dancing', by: 2, t: 'An hour at the barre', cat: 'body', w: 1.2, done: ['Feet aching. Head clear.'] },
      { id: 'isla_books', kind: 'place', place: 'bookshop', mins: 20, t: 'Get lost in the bookshop', cat: 'quiet', w: .8, done: ['An hour gone between two shelves.'] } ],
    harper: [
      { id: 'harper_run', kind: 'skill', skill: 'fitness', by: 2, t: 'A run before anyone is awake', cat: 'body', w: 1.4, when: { until: 9 }, done: ['Five miles. Before six. Nobody saw. Everybody will feel it.'] },
      { id: 'harper_grandmother', kind: 'family', who: 'margaret', t: 'Tea with Grandmother', cat: 'family', w: 1.1, done: ['Grandmother said I looked tired. That\'s a compliment, in her language.'] },
      { id: 'harper_tennis', kind: 'skill', skill: 'tennis', by: 2, t: 'Win a set', cat: 'out', w: 1, done: ['Won. Six-four. Not that I was counting. I was counting.'] } ],
    coco: [
      { id: 'coco_beach', kind: 'place', place: 'beach', mins: 45, t: 'A glow for the camera, on the beach', cat: 'out', w: 1.5, when: { seasons: ['summer'], weather: ['clear', 'heat'], until: 16 }, done: ['Glowing. Actually glowing. Look at me.'] },
      { id: 'coco_mirror', kind: 'skill', skill: 'modelling', by: 2, t: 'Practise your angles', cat: 'make', w: 1, done: ['Found a new angle. I\'m keeping it.'] },
      { id: 'coco_dad', kind: 'family', who: 'dlin', t: 'See Dad', cat: 'family', w: .9, done: ['Dad. He asked about the castings. He listened to the answer.'] } ],
    remy: [
      { id: 'remy_swim', kind: 'swim', t: 'A long swim before work', cat: 'body', w: 1.8, when: { until: 10 }, done: ['A mile out and back. The sea and me, nobody else.'], reward: { mood: 8, skill: ['swimming', 1.5] } },
      { id: 'remy_mom', kind: 'family', who: 'grace', t: 'Help Mom at home', cat: 'family', w: 1, done: ['Mom hummed the whole time. That means it was a good day.'] },
      { id: 'remy_kind', kind: 'favour', t: 'Do someone a kindness', cat: 'kind', w: 1.3, done: ['Somebody smiled because of me. That\'s the whole thing.'] } ],
    theo: [
      { id: 'theo_sail', kind: 'place', place: 'marina', mins: 30, t: 'Get out on Wind Song', cat: 'out', w: 1.6, when: { notWeather: ['storm'], until: 18 }, done: ['Wind Song. The only place nobody needs me to decide anything.'] },
      { id: 'theo_nap', kind: 'need', need: 'energy', at: 92, t: 'A really excellent nap', cat: 'body', w: 1.1, done: ['Best nap of the summer. Possibly of my life.'] } ],
    jules: [
      { id: 'jules_collect', kind: 'gift', t: 'Find something beautiful for the collection', cat: 'make', w: 1.2, when: { money: [200, 1e12] }, done: ['A thing worth keeping. Rarer than people.'] },
      { id: 'jules_celeste', kind: 'friend', who: 'celeste', t: 'An hour with Celeste', cat: 'people', w: 1.5, done: ['Celeste. She was cruel about my tie. It was perfect.'] } ],
    luke: [
      { id: 'luke_write', kind: 'skill', skill: 'writing', by: 2.5, t: 'Write a page that isn\'t terrible', cat: 'make', w: 1.8, done: ['A page. Not terrible. I\'ll hate it tomorrow, but tonight it\'s mine.'], diary: ['Wrote a page I don\'t hate. Not yet.'] },
      { id: 'luke_farm', kind: 'family', who: 'ellen', t: 'Help Mom at the farm', cat: 'family', w: 1, done: ['Mom fed me twice. I didn\'t argue.'] },
      { id: 'luke_lila', kind: 'place', place: 'cafe_lila', mins: 30, t: 'A coffee you can afford', cat: 'treat', w: .9, done: ['Cheapest coffee in town. Best seat. Good.'] } ],
    charlie: [
      { id: 'charlie_mother', kind: 'family', who: 'eleanor', t: 'Lunch with Mother', cat: 'family', w: 1.3, done: ['Mother approved of my tie. A good day for the Ashbys.'] },
      { id: 'charlie_polo', kind: 'place', place: 'polo_field', mins: 40, t: 'Stick and ball at the field', cat: 'out', w: 1.3, when: { notWeather: ['rain', 'storm'], until: 18 }, done: ['A clean hit. Just one. Enough to keep at it.'] } ],
    dev: [
      { id: 'dev_nani', kind: 'family', who: 'kamala', t: 'Sit with Nani', cat: 'family', w: 1.6, done: ['Nani told me the same story again. I listened as if it was the first time.'] },
      { id: 'dev_swim', kind: 'place', place: 'glass_house_pool', mins: 30, t: 'Lengths in the pool', cat: 'body', w: 1, when: { until: 20 }, done: ['Forty lengths. The water doesn\'t care how much I\'m worth.'] } ],
    max: [
      { id: 'max_crate', kind: 'place', place: 'bookshop', mins: 20, t: 'Dig for a record nobody else has', cat: 'make', w: 1, done: ['Found one. Nobody has it. Nobody will.'] },
      { id: 'max_dad', kind: 'family', who: 'delacroix', t: 'Have a drink with Father', cat: 'family', w: .9, done: ['Father. One drink. Nobody shouted. A triumph.'] },
      { id: 'max_night', kind: 'party', mins: 45, t: 'Make tonight a night', cat: 'night', w: 1.3, when: { party: true }, done: ['A night. A real one. They\'ll talk about it.'] } ],
    lola: [
      { id: 'lola_grant', kind: 'love', who: 'grant', t: 'Be lovely for Grant', cat: 'love', w: 1.4, done: ['He smiled. Grant smiled. Write it down.'] },
      { id: 'lola_shop', kind: 'place', place: 'boutique', mins: 25, t: 'Try on something you can\'t afford', cat: 'treat', w: 1, when: { until: 18.5 }, done: ['I looked like a million dollars. For twenty minutes.'] } ],
    grant: [
      { id: 'grant_lola', kind: 'love', who: 'lola', t: 'A quiet dinner with Lola', cat: 'love', w: 1.3, done: ['Lola laughed at something I said. I said it again later to see if it was true.'] },
      { id: 'grant_sail', kind: 'place', place: 'marina', mins: 30, t: 'Get out on the water', cat: 'out', w: .9, when: { notWeather: ['storm'], until: 18 }, done: ['On the water there\'s nothing to buy.'] } ],
    tatiana: [
      { id: 'tat_barre', kind: 'skill', skill: 'dancing', by: 2.5, t: 'Clean the fouettés', cat: 'body', w: 1.8, done: ['Thirty-two. Clean. Mama would say thirty-one.'] },
      { id: 'tat_mama', kind: 'family', who: 'irina', t: 'Make Mama proud', cat: 'family', w: 1.1, done: ['She nodded once. Once is a lot.'] },
      { id: 'tat_pastry', kind: 'place', place: 'cafe_lila', mins: 15, t: 'One pastry. Just one.', cat: 'treat', w: .9, done: ['One pastry. Delicious. Do not tell anyone.'] } ],
    saskia: [
      { id: 'sask_dawn', kind: 'swim', t: 'Swim when the light is pink', cat: 'body', w: 1.4, when: { seasons: ['summer'], until: 9 }, done: ['Pink light, cold water, nobody. The wind was right.'] },
      { id: 'sask_dunes', kind: 'place', place: 'dunes_hollow', mins: 30, t: 'Lie in the dunes and listen', cat: 'quiet', w: 1.1, done: ['The grass talks if you lie still long enough.'] },
      { id: 'sask_photo', kind: 'skill', skill: 'modelling', by: 1.5, t: 'Take a photograph worth keeping', cat: 'make', w: .9, done: ['One frame worth keeping. Maybe two.'] } ],
  },
};
