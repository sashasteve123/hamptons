// Asking people to come where you are, or to meet you where you're going (engine/sim/invite.js, engine/ui/invite.js).
// See SCHEMA.md, "Asking people to join you". Every line is said by the one you asked, in their own voice where they have
// one (voices), else from the shared pools. Placeholders: {name} you, {who} them, {place} where, {other} someone they'd
// rather not see, {until} when they're free, {they} {them} {their} {They} for them.
export default {
  max: 4,           // how many you can ask at once
  again: 90,        // game minutes before you can ask the same person again
  stay: [140, 210], // how long they stay with you once they've come (game minutes, a range)
  // where it makes sense to ask people to join you (your own home always does; someone else's, if the host doesn't mind)
  here: ['beach', 'le_bleu', 'wharf', 'marina', 'dune_club_pool', 'dune_club_bar', 'ondine', 'cafe_lila', 'village_green', 'ice_cream', 'dots_diner',
    'saint', 'cinema', 'pharmacy', 'linden_club', 'grand_dune_lawn', 'villa_sole_party', 'dunes_hollow', 'springs', 'village_theatre', 'farm_stand', 'cabin', 'cabin_in'], // NATURE: the cabin
  // what a guest does there while they wait for you (or if you're nowhere near): by place, else 'sit'
  act: { saint: 'dance', villa_sole_party: 'dance', dune_club_bar: 'drink', le_bleu: 'lounge', beach: 'lounge', dune_club_pool: 'lounge', ondine: 'eat', dots_diner: 'eat', linden_club: 'eat', cafe_lila: 'eat' },
  // a venue with someone on the door: how your guest gets in (on your name), said in the arrival notice
  door: {
    saint: ['The doorman lifts the rope for {who}: on your name.', 'The bouncer checks the list, finds your name, and waves {who} through.'],
    ondine: ['The maître d\' brings {who} over in person: "Expected, of course."', 'The maître d\' has {who}\'s coat off and {them} at your side in one movement.'],
    linden_club: ['The steward signs {who} in as your guest.'],
    villa_sole_party: ['The man at the gate finds your name, and lets {who} in.'],
    dune_club_bar: ['The front desk sends {who} through to you: "Your guest."'],
  },
  // how they got there, by their usual means (the second line of the arrival notice when there is no one on the door)
  ride: {
    car: ['{who}\'s car drops {them} at the door.', 'A car door shuts outside, and there\'s {who}.'],
    bicycle: ['{who} leans a bicycle against the wall and comes in.', '{who} has come by bicycle, and looks it, in the best way.'],
    walk: ['{who} has walked over, and comes in a little out of breath.', '{who} comes in on foot, shoes in one hand.'],
  },
  // how it goes out: by text (REACH: the phone in your pocket), from somewhere with a telephone, or by a note somebody carries
  how: {
    text: ['A text to each of them.', 'Your phone, a few quick texts.'],
    call: ['You telephone round from {place}.', 'A telephone at {place}, and a few quick calls.'],
    note: ['A boy on a bicycle takes the notes, folded twice.', 'Notes go out by hand: a boy on a bicycle, a dollar each.'],
  },
  lines: {
    // the answers, if they have nothing of their own (by how they are, then anyone)
    yes: ['On my way. Save me a drink.', 'Give me twenty minutes. Don\'t let anyone take my seat.', 'Yes. Coming. Don\'t go anywhere.', 'I was hoping someone would ask. On my way.'],
    yesPartner: ['On my way to you.', 'Twenty minutes. Don\'t start without me.', 'I\'m coming. I was coming anyway, now I\'m coming faster.'],
    yesLater: ['After {until}. I\'ll come straight from work.', 'Not till {until}, then I\'m yours.'],
    no: ['Not tonight, I\'m sorry. Another time?', 'I can\'t. Have one for me.', 'I\'m staying in. Ask me again soon.'],
    busy: ['I\'m working till {until}. Another time?', 'Still at work, until {until}. Raincheck?'],
    asleep: ['I was asleep! Next time, earlier.', 'Fast asleep when your note came. Ask me again.'],
    late: ['It\'s much too late for me. Tomorrow?', 'I\'m in my nightclothes. Another night.'],
    rival: ['No.', 'Why would I come anywhere you are?', 'Is this a joke? No.'],
    avoid: ['Not if {other} is there.', 'With {other} in the room? No, thank you.'],
    dislike: ['{place}? Not really my sort of place. Another time.', 'Anywhere but {place}. Ask me somewhere else.'],
    plans: ['I\'ve already got plans. Sorry!', 'I\'m spoken for tonight. Another time.'],
    closed: ['{place} will be shut by then, won\'t it?'],
    // a jealous partner, when someone they'd mind might be there
    jealousAsk: ['Who else is there?', 'Who\'s there with you?'],
    jealousHonest: ['Then I\'m coming. Keep me close.', 'Thank you for telling me. On my way.'],
    jealousFine: ['All right. On my way.'],
    jealousCaught: ['Nobody I\'d mind. Right.', 'Just a few people, you said.'],
    // when they get there and find you
    hello: ['There you are.', 'Found you.', 'Here I am. What did I miss?', 'You look like you\'re having fun. Good.'],
    helloPartner: ['There you are.', 'Hello, you.'],
    bye: ['I\'m going to head off. This was lovely.', 'I should go. Thank you for asking me.'],
    // you went somewhere else instead: what you send them (signed by you), and what they say back if they'd set off
    changeNote: ['Change of plan: I\'ve gone on to {place}. Sorry! Another time.', 'Change of plan, I\'ve had to go on somewhere else. I\'ll make it up to you.'],
    changedOnWay: ['I was halfway there.', 'I\'d already changed.'],
    // they came and you'd gone
    goneNote: ['I came to {place}. You\'d gone.', 'Got to {place} and no sign of you.'],
    // asking the host first, in someone else's home
    hostAsk: 'Do you mind if I ask someone over?',
    hostYes: ['Of course. The more the merrier.', 'Go on. I\'ll find more glasses.', 'Please. The house likes company.'],
    hostNo: ['Not tonight, if you don\'t mind.', 'I\'d rather it was just us, tonight.'],
  },
  // their own way of saying it (the cast). yes / no / partner (said to the one they're with); the shared pools fill any gap
  voices: {
    alix: { yes: ['YES. Coming. Don\'t let anyone leave.', 'Oh, thank God, I was so bored. On my way.'], no: ['Ugh, I can\'t, I said yes to something. I think. Did I?'], partner: ['Coming, coming. Don\'t move.'] },
    celeste: { yes: ['I\'ll come. Have them find me somewhere to sit that isn\'t a disgrace.', 'Fine. Twenty minutes. I\'ll be the one worth looking at.'], no: ['Darling, no. I have standards and a face mask on.'] },
    charlie: { yes: ['Splendid. I\'ll be there directly.', 'Right-o. On my way. Shall I bring anything?'], no: ['Awfully kind, but I\'m turning in. Early start.'] },
    coco: { yes: ['Coming! Wait, what do I wear? Never mind. Coming!', 'Obviously yes. Ten minutes. Fifteen. Twenty.'], no: ['I\'ve got a face on for tomorrow, I can\'t ruin it.'] },
    dev: { yes: ['Yes. I\'ll come over.', 'I can get away. Give me half an hour.'], no: ['Not tonight. Thank you for thinking of me.'] },
    grant: { yes: ['I\'ll be there shortly.', 'Very well. I\'ll have the car brought round.'], no: ['Not tonight, I\'m afraid. Another time.', 'I can\'t get away. Another time.'], partner: ['I\'m on my way. Don\'t go anywhere.', 'Give me twenty minutes. Keep a place for me.'] },
    harper: { yes: ['Fine. But I\'m leaving at a sensible hour.', 'I\'ll come. Somebody has to keep an eye on you.'], no: ['I have work. Real work. Have fun, though.'] },
    isla: { yes: ['Oh, yes. I\'ll come. I\'ll find you.', 'Yes. I was only drawing the window. On my way.'], no: ['My ankle says no. I\'m sorry.'] },
    jules: { yes: ['I was about to be bored. On my way.', 'How could I resist? Twenty minutes.'], no: ['I\'m somewhere far more dangerous already. Another time.'] },
    lola: { yes: ['Ooh. Yes. Give me twenty minutes and a mirror.', 'On my way, and I\'m wearing the good earrings.'], no: ['I can\'t tonight. I\'m expected.'], partner: ['On my way to you.'] },
    luke: { yes: ['All right. I\'ll stop pretending to write and come.', 'Yes. Is there coffee? There\'s always coffee.'], no: ['The column. The terrible column. I can\'t.'] },
    max: { yes: ['Say less. On my way.', 'I\'m coming. Tell them to play something good.'], no: ['I\'m behind the decks tonight. Come to me instead.'] },
    remy: { yes: ['Yes! I\'ll tell Mom I\'m at the library.', 'Really? Yes. I\'ll be right there.'], no: ['I can\'t. Mom\'s waiting up.'] },
    saskia: { yes: ['Yes. I\'ll drift over.', 'I\'ll come. Leave the door open.'], no: ['I\'m at the water. The water wins tonight.'] },
    tatiana: { yes: ['I will come. For one hour.', 'Thank you. I will be there shortly.'], no: ['I must sleep. Class is early. Thank you.'] },
    theo: { yes: ['Yeah. Yeah! Coming. Which way is it again?', 'Sure. I\'m in. I\'ll find it.'], no: ['I\'m kind of horizontal right now. Next time?'] },
  },
  // by how they are: who likes what kind of place, and the hour (cats from where.js, plus 'late' after eleven)
  taste: {
    party_animal: { night: .2, late: .15 }, night_owl: { night: .1, late: .2 }, social_butterfly: { all: .12 }, flirt: { night: .08 },
    homebody: { night: -.15, late: -.15, all: -.05 }, early_riser: { late: -.3 }, loner: { all: -.1 }, workaholic: { late: -.1 },
    outdoorsy: { beach: .15 }, sporty: { beach: .08 }, foodie: { food: .15 }, bookworm: { night: -.08, food: .05 }, artistic: { sights: .08 },
    snob: { places: { dots_diner: -.2, pharmacy: -.15, ice_cream: -.1 } }, vain: { night: .05 }, lazy: { all: -.05 },
  },
};
