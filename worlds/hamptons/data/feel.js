// FEEL: being there. Swimming in the sea, a sailboat at the marina, a convertible on the coast road with a radio, and
// now and then a hurricane week (its weather is in data/weather.js `hurricane`). Read by engine/sim/feel.js (G.feel),
// engine/ui/feel.js and engine/render/vehicles.js. Positions are in tiles. {name} is whoever you're playing, {who} the
// other person.

// ---- every outdoor coordinate FEEL uses, in one place (tiles), so the map can be redrawn and these remapped ----
// Everything else is found from the ground itself: roads (and gravel drives) for the car, any water for the boat and for
// swimming, building doors for parking, building windows for the plywood.
//   slip:  where the sailboat lies when she's in (a water tile beside a dock at the marina place: here, off the end of the
//          long dock, facing open water); if it's no longer water by a dock, the engine finds the nearest such tile
//   race:  the regatta course: a start/finish line (two ends) and the marks to round in order
export const OUTDOOR_SPOTS = {
  slip: [60.4, 4.6], // between the marina's finger piers off the Long Wharf
  race: { start: [[67, 1.4], [67, 6.2]], marks: [[124, 6], [96, 4]] }, // out past the Long Point light and back
};

export default {
  // ---- the sea ----
  swim: {
    // the lifeguards' place (their chairs) and the swimmers' place, for hot afternoons
    guards: 'lifeguard_stand', swimPlace: 'beach_swim', beachPlaces: ['beach', 'le_bleu'],
    say: {
      wade: ['Cold at the ankles, then the knees, then the breath goes out of you.', 'The foam runs up over your feet and drags the sand out from under them.', 'Waist-deep. The next wave lifts you off your feet and sets you down again.'],
      swim: ['You duck under and come up into salt and light.', 'Out past the break the sea goes quiet and long.', 'The water holds you. Nothing else does, quite like this.'],
      night: ['Black water, warm as a bath, the lights of the houses strung along the dunes.', 'You swim out into the dark. The stars come down to meet the water.'],
      float: ['On your back, ears under, the sky enormous. You can hear your own heart.', 'You float. The swell lifts you and lets you down, lifts you and lets you down.'],
      dive: ['You go under the wave just as it breaks: a roar, then silence, then light.', 'Under. Green, then white, then the sun again.'],
      splash: ['You slap the water and the spray goes up in a fan of light.', 'A splash, a shriek, a laugh that carries all the way up the beach.'],
      splashWho: ['You send a sheet of water over {who}. {who} retaliates. It escalates.', '{who} gets the splash full in the face, comes up laughing and swearing.'],
      out: ['Salt on your lips, your hair heavy down your back. The sun starts on your shoulders at once.', 'You walk out of the sea dripping, and somebody on a towel looks up.'],
      pool: ['Chlorine and sunlight. A length, slow, then another.', 'The pool is warmer than the sea and much better behaved.'],
      bay: ['The bay is flat and warm and smells of rope and diesel and salt.'],
    },
    // the lifeguards: a whistle and a word
    guard: {
      storm: ["Out! Everybody out! Lightning!", "Out of the water, now, there's lightning!"],
      rough: ['Red flag today! Stay in the shallows!', 'Not past your waist today, the rip is bad!'],
      far: ["Come in a bit! You're past the buoys!", 'Too far out! Back in towards the flags!'],
    },
    noGuard: { storm: 'Not with lightning about. Not even you.', rough: 'The sea is pulling hard today. You stay where you can stand.' },
    // in a dress? (a gentle word, and you choose)
    clothes: { ask: "In {outfit}? It'll never be the same.", change: 'Change into your swimsuit first', asIs: 'In you go, as you are', not: 'Not now' },
    asIs: ['You walk into the sea fully dressed. Somebody on the sand starts clapping.', 'Silk, salt water. A terrible idea. The best one all summer.'],
    // winter (and the cold months): only a polar plunge
    plunge: { ask: "The water is freezing. Actually freezing. A polar plunge?", yes: 'Run in screaming', no: 'Not a chance',
      done: ['You run in screaming, go under, and come out with no feeling below the neck and the best mood of the year.', 'In, under, out. Your skin is on fire. Somebody on the sand is filming.'],
      cheer: ['Brave!', "You're insane!", 'Hero!', 'Get a towel!'] },
    cold: 'The water is cold. You swim fast and come out blue-lipped and laughing.',
    // NPCs on a hot afternoon: who goes in
    heat: { minHeat: .3, hours: [10.5, 18], every: 3, max: 4 },
  },

  // ---- the sailboat ----
  sail: {
    boat: { id: 'swallow', name: 'Swallow', what: 'a little wooden sloop', place: 'marina', slip: OUTDOOR_SPOTS.slip, hull: '#7a2a2a', deck: '#e8dcc0', sail: '#fbf5e8', trim: '#c9a05a' },
    // the wind comes mostly from the south-west on summer afternoons (the sea breeze); degrees, the way it comes FROM (0 = east, 90 = south)
    windFrom: 140, windSwing: 40,
    // the race course off the marina (OUTDOOR_SPOTS.race): a start line, the marks to round (in order), the finish = the start
    race: { name: 'The Sag Harbor regatta', course: OUTDOOR_SPOTS.race, laps: 1, rivals: 3, prize: 250,
      colours: [['#1f3a62', '#f4f0e6'], ['#2f5a3a', '#f8f2e2'], ['#c8a040', '#fbf8f0'], ['#1d1a1c', '#e9e2d4']],
      say: { start: 'Five minutes. Then the gun.', gun: 'The gun! And they’re off.', round: 'Round the mark, sheets in, go.', lead: "You're leading. Don't look back.", last: 'Dead last. The sea does not care who you are.', won: 'First across the line. The horn, the cheering from the dock, salt in your teeth.', done: 'Across the line {place}. Not bad. Not bad at all.' } },
    say: {
      cast: ['You cast off. The sail fills with a soft clap and Swallow leans and goes.', 'Off the dock, the sail up, and the harbour opens out in front of you.'],
      castWith: ['{who} casts off the bow line and jumps aboard laughing. The sail fills.', '{who} takes the jib sheet like they know what they’re doing. They almost do.'],
      irons: 'In irons: the sail is shaking. Bear away from the wind.',
      bump: ['A soft bump. Somebody on the dock pretends not to have seen.', 'Too close! You push off with a foot.'],
      anchor: ['The anchor goes down with a rattle and a splash. The boat swings round to face the wind.', 'Anchored. The water slaps the hull. Nobody needs to be anywhere.'],
      swimOff: ['You go over the side. The bay closes over you, green and cool.', 'A dive off the bow. When you come up, the boat looks very small and very beautiful.'],
      climb: 'Up the little ladder, dripping all over the teak.',
      sunset: ['The sun goes down behind the harbour. The water turns to copper, then rose, then ink.', 'Everything is gold. The sail, the water, the side of {who}’s face.'],
      sunsetAlone: ['The sun goes down behind the harbour. You let the boat drift and don’t think about anything at all.'],
      home: ['Back to the slip, the sail down, the lines made fast. Your legs remember the land slowly.'],
      dark: 'It’s getting dark. Time to bring her in.',
      storm: 'The sky’s gone dark over the bay. Time to head in.',
      night: 'Not in the dark. Not without lights. Not tonight.',
      rough: 'Not in this wind. The whole harbour is staying tied up.',
      winter: 'She’s hauled out for the winter, under a blue tarp.',
      busy: 'Swallow is already out.',
    },
  },

  // ---- the convertible ----
  drive: {
    // a colour for each person's car (by id), otherwise from the list
    colours: { alix: '#f1e6cf', celeste: '#b8282e', harper: '#7fb8b0', theo: '#1f3a62', jules: '#e8b0b8', charlie: '#2f4a3a', dev: '#1d1a1c', max: '#c8a040', grant: '#5a6a7a', noor: '#f6f2ea' },
    palette: ['#b8282e', '#f1e6cf', '#7fb8b0', '#1f3a62', '#e8b0b8', '#2f4a3a'],
    borrowed: 'a borrowed convertible',
    // the car lives in your inventory (Things): its words there, and the colour by name
    thingLabel: 'Your car', thingName: 'The convertible', goDrive: 'Go for a drive', driveSub: 'the car comes round · steer, or let it drive',
    colourWords: { '#f1e6cf': 'cream, tan leather', '#b8282e': 'cherry red', '#7fb8b0': 'sea-glass green', '#1f3a62': 'navy', '#e8b0b8': 'shell pink', '#2f4a3a': 'racing green', '#1d1a1c': 'black', '#c8a040': 'old gold', '#5a6a7a': 'gunmetal', '#f6f2ea': 'white' },
    // how fast (world units a second; the walk is ~50) on each kind of road (town: a sidewalk beside the road; gravel: drives
    // and forecourts; a bridge: slow over the boards); reverse
    speed: { road: 92, town: 60, gravel: 34, bridge: 44, reverse: 24 },
    // where to pull up for a place whose door is far from any road (tiles; otherwise the road nearest the door)
    stops: { marina: [55, 36], main_street: [42, 37] },
    // after a few drinks: the sensible ways, never a lecture (a taxi, or a sober friend at the wheel)
    drunkAt: 40,
    drunk: { title: 'The car', ask: ['You’ve had a few. The car will keep till tomorrow.', 'Not after those. The keys stay in your bag tonight.'], friend: '{who} drives', taxi: 'Take a taxi', not: 'Not tonight',
      taxiSay: ['The keys stay in your bag tonight. A taxi, and the window down.', 'Not after those. A taxi comes, and the driver knows the way.'] },
    // the roads that run off the edge of the map carry on out of sight: east to Montauk (a place of its own), west to Southampton
    edges: { east: { name: 'Montauk', far: 'montauk' }, west: { name: 'Southampton' }, north: { name: 'the North Fork ferry' }, south: { name: 'the sea' } },
    say: {
      // (DRIVE fixes: each line fits the moment it's said in. `top`: true only with the hood up, false only with the top
      // down; `dark`, `wx`, `se`: as the inner voice reads them; `at`: the kind of road (road: out in the country, town, gravel, bridge). A line with no fit is not said at all.)
      start: ['The engine catches, the radio comes on, and the road opens out ahead.',
        { t: 'Top down, sunglasses on. The air smells of cut grass and the sea.', top: false, dark: false, se: ['summer', 'spring'] },
        { t: 'The leather warm from the sun, one hand on the wheel. Off you go.', top: false, dark: false, se: ['summer', 'spring', 'autumn'] },
        { t: 'The top up, the wipers going. The rain drums on the canvas.', top: true },
        { t: 'Headlights on, the dials glowing. The road runs dark between the hedges.', dark: true, top: false, at: ['road', 'gravel'] },
        { t: 'Headlights on, the dials glowing. The shop windows slide by, lit and empty.', dark: true, top: false, at: 'town' },
        { t: 'Headlights on and the heater going. The hedges slide by in the dark.', dark: true, se: ['autumn', 'winter'], at: ['road', 'gravel'] },
        { t: 'Headlights on and the heater going. The street lamps go by one by one.', dark: true, se: ['autumn', 'winter'], at: 'town' }],
      startWith: ['{who} slides in beside you and buckles up.', { t: '{who} slides in beside you and kicks off their shoes.', top: false, se: ['summer', 'spring'] },
        { t: '{who} puts their feet up on the dash. You let it go.', top: false }, { t: '{who} shakes the rain off and climbs in beside you.', top: true }],
      park: ['You pull over and step out. The radio dies mid-song.', { t: 'Out, and the door shut behind you. The leather was hot anyway.', top: false, dark: false, se: ['summer'] },
        { t: 'Out into the rain, and the door shut behind you.', top: true }],
      rain: 'The first drops. The top comes up, and the rain drums on the canvas.',
      storm: 'Nobody is driving in this. The roads are closed.',
      offroad: 'Cars stay on the road.',
      arrive: ['You pull up outside and step out onto the pavement.', 'Here. The engine ticks as you climb out.', { t: 'Here. A dash from the car through the rain.', top: true }],
      arriveWith: ['You pull up outside. The doors clunk, and everyone’s out on the pavement.', 'Here. Everyone climbs out, stretching.', { t: 'Here. Everyone makes a dash for it through the rain.', top: true }],
      toRoad: 'Out to the road: the car is coming round',
      noCar: 'No car of your own: walk, cycle, take a taxi, or ask someone who drives.',
      noRoad: 'No road comes near here.',
      cruise: 'It drives itself. Steer, and it’s yours.',
      help: '↑ go · ↓ brake, reverse · ←→ steer · tap the road: drive there · E out · 1-4 radio',
      helpTouch: 'Thumb: point the way · tap the road: drive there · Get out on the bar',
      chauffeur: ['{who} takes the wheel and finds a station without asking.', '{who} drives with one hand and talks with the other.'], chauffeurT: '{who} at the wheel', chauffeurHelp: 'Sit back. Get out on the bar, or E.', outHere: 'Out here, thanks',
      loop: 'The long way round: out by the potato fields and back along {road}.',
    },
    // the drive to Montauk: the end of the island
    montauk: { name: 'Montauk Point', mins: 45, caption: 'The end of the island. The lighthouse, the bluffs, and nothing after it but the Atlantic.',
      acts: [
        { t: 'Walk down to the rocks', mins: 40, mood: 8, say: 'Down the path to the rocks. The surf goes up white and falls back. The lighthouse turns above you.', sayWith: 'You climb down to the rocks together. {who} takes your hand on the slippery bits and then just keeps it.' },
        { t: 'A lobster roll at the shack', mins: 35, price: 28, food: 40, mood: 5, say: 'Butter, lobster, a paper boat of fries, gulls with designs on all of it.', sayWith: 'You split a lobster roll on the hood of the car. {who} gets butter on their chin and you don’t say anything for a while.' },
        { t: 'Watch the sunset from the bluff', sunset: true, mood: 12, say: 'The sun goes down over the whole length of the island, and the lighthouse comes on.', sayWith: 'The sun goes down over the whole length of the island. {who} leans in against your shoulder and neither of you says anything.' },
      ] },
    // the radio: four stations and off
    stations: [
      { id: 'wlng', name: 'WLNG 92.1', tag: 'Soft rock & sunshine', style: 'softrock', color: '#e8a04a',
        dj: ['WLNG, Sag Harbor, ninety-two point one. It’s a beautiful day on the East End and here’s something to roll the windows down to.', 'That was for everybody stuck behind a tractor on Further Lane. Patience, friends.', 'Ninety-two point one. Coming up: more of the songs you know all the words to.'] },
      { id: 'wpkn', name: 'WPKN 89.5', tag: 'Jazz after dark', style: 'jazz', night: 'ballad', color: '#6a8ac8',
        dj: ['You’re listening to jazz on eighty-nine five. Something slow, for the drive home.', 'That was a trio out of a little club in the Village, nineteen fifty-eight. Here’s another.'] },
      { id: 'wehm', name: 'WEHM Oldies', tag: 'Girl groups & surf', style: 'girlgroup', color: '#e86a8a',
        dj: ['W-E-H-M, the oldies! Here’s one for the girls in the back seat!', 'Turn it up, Hamptons! Be my baby, be my little baby!', 'That one went to number one the summer your mother met your father.'] },
      { id: 'tide', name: 'Night Tide', tag: 'The sea, slow songs', style: 'tide', beds: { surf: .55 }, color: '#5ab0b8',
        dj: ['This is Night Tide. The sea, recorded at Ditch Plains, and a few slow songs to drive home by.', 'Night Tide. Wherever you’re going, there’s no hurry.'] },
    ],
    weather: ['The forecast: {forecast}', 'Weather on the nines: {forecast}'],
  },

  // ---- hurricane week (the weather itself is data/weather.js `hurricane`) ----
  hurricane: {
    names: ['Carol', 'Edna', 'Donna', 'Belle', 'Gloria', 'Hazel', 'Esther', 'Iris'],
    // what the days are called, and what everyone says
    phases: {
      watch: { title: 'Hurricane watch', toast: 'Hurricane {storm} is turning north. The Coast Guard has posted a watch for the East End.',
        radio: ['This is a hurricane watch for eastern Long Island. {storm} is a big one, and she’s coming our way. Stay tuned.', 'The Coast Guard station at Shinnecock advises small craft to stay in port. Hurricane {storm} is turning north.'],
        say: ['They say {storm} is turning north.', 'Have you heard about the storm?', 'My mother remembers ’38. She’s already filling the bathtub.', 'The hardware store has sold out of plywood.'] },
      warning: { title: 'Hurricane warning', toast: '{storm} will come ashore tomorrow night. Board the windows, fill the bathtub, find the candles.',
        radio: ['Hurricane warning for the Hamptons. {storm} makes landfall tomorrow evening. Board up, tie down, stay home.', 'The Sag Harbor ferry has stopped running. If you have a boat, double the lines.'],
        say: ['We’re boarding up this afternoon.', 'Do you have candles? Real ones?', 'If the power goes, come to us. We have the generator.', 'The sea’s a funny colour. Look at it.', 'They’re pulling the boats out at the marina.'] },
      landfall: { title: '{storm} comes ashore', toast: 'The shops are shut. Stay inside. The worst of it comes tonight.',
        radio: ['{storm} is coming ashore. Stay indoors. Stay away from windows. We’ll stay on the air as long as we can.'],
        say: ['Listen to that wind.', 'Is that a shutter? Somebody’s shutter is loose.', 'The lights are flickering.', 'Come away from the window.'] },
      after: { title: 'After the storm', toast: 'The morning after: branches down, sand on Dune Road, and the sea has left things on the beach.',
        radio: ['Good morning, East End. We made it. Power crews are out on the Montauk Highway. Mind the branches.'],
        say: ['Did you sleep at all?', 'The Hartleys lost their big oak.', 'Have you seen the beach? It’s like a new beach.', 'The air feels washed.'] },
    },
    // the night itself, indoors by candlelight: beats now and then, and what you can do
    shelter: {
      beats: [
        { k: 'flicker', say: ['There goes the power.', 'Oh! The lights!', 'Candles. Who has a match?'] },
        { k: 'gust', say: ['Did you hear that?', 'That was a big one.', 'The whole house moved.'] },
        { k: 'story', say: ['In ’38 the sea came right up to Main Street. My grandfather rowed down it.', 'Tell the one about the ghost at Seawatch.', 'I was born in a storm like this. My mother said it explains everything.'] },
        { k: 'toast', say: ['To the storm. May she get bored and go to Rhode Island.', 'To having a roof.', 'To candlelight. We should do this without the hurricane.'] },
        { k: 'cards', say: ['Gin rummy? Penny a point.', 'You’re cheating. Everybody knows you cheat.', 'Deal me in.'] },
      ],
      acts: [
        { t: 'Play cards by candlelight', mins: 45, mood: 8, f: 3, say: 'Gin rummy for pennies, a candle on the table, the wind trying the doors.' },
        { t: 'Tell ghost stories', mins: 40, mood: 9, f: 3, say: 'Somebody does the voices. Somebody screams at the wrong moment. Everybody laughs too loudly.' },
        { t: 'Sit by the window and listen', mins: 30, mood: 4, say: 'The rain comes sideways. The whole house hums like a ship.' },
        { t: 'Sleep through it', sleep: true, say: 'You sleep, in the end, to the sound of the wind. When you wake it is very, very quiet.' },
      ],
      enter: ['The house is full: neighbours, blankets, candles on every saucer.', 'Candlelight and the smell of matches. Everyone talks a little louder than the wind.'],
      outside: ['Get inside. Now.', 'The rain hits like gravel. Every tree is bent the same way.'],
      knock: '{who} is at your door, soaked: “Can we wait it out with you?”', knockYes: 'Of course. Come in', knockNo: 'Sorry, not tonight',
      weak: ['springs_trailer', 'motel', 'luke_room'], // homes nobody should ride out a hurricane in
    },
    // the morning after: what's down, and what the sea gave back (on the beach, for a couple of days)
    debris: { kinds: ['branch', 'branch', 'shingles', 'seaweed', 'trap', 'branch', 'bin'], n: 34 },
    treasures: [
      { id: 'float', name: 'A glass fishing float', desc: 'Green glass in a net of old rope, from a Portuguese trawler, maybe. It caught the light the whole way across the Atlantic.', kind: 'gift', romantic: true },
      { id: 'bottle', name: 'A message in a bottle', desc: 'Inside, in faded ink: “To whoever finds this: I hope your summer is kind. —M., Montauk, 1962.”', kind: 'gift', romantic: true },
      { id: 'seaglass', name: 'A handful of sea glass', desc: 'Cobalt, a little amber, one rare piece of red. Smoothed for fifty years.', kind: 'gift', romantic: true },
      { id: 'compass', name: 'An old brass compass', desc: 'Green with salt. The needle still swings round and settles, pointing home.', kind: 'gift' },
      { id: 'lantern', name: "A ship's lantern", desc: 'Copper and cracked glass, washed up whole, which seems impossible.', kind: 'gift' },
      { id: 'whelk', name: 'A perfect whelk shell', desc: 'Big as your hand, the inside the colour of the inside of a peach.', kind: 'gift', romantic: true },
      { id: 'buoy', name: 'A painted lobster buoy', desc: 'Red and white, a fisherman’s colours, carved with a name you don’t know.', kind: 'gift' },
      { id: 'driftheart', name: 'A heart of driftwood', desc: 'Silver-grey, worn into the shape of a heart. Nobody made it. The sea did.', kind: 'gift', romantic: true },
    ],
    found: ['The storm left you something.', 'Washed up, perfect, as if it was meant for you.'],
    morning: ['The morning after: so clear it hurts. Every leaf washed. The sea flat and blue as if nothing happened.', 'Branches everywhere. Sand across Dune Road. And a sky like the first morning of the world.'],
  },
};
