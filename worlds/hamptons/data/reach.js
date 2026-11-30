// REACH: the phone in your pocket, and answering the notes people leave you (engine/sim/reach.js, engine/ui/phone.js).
// See SCHEMA.md, "reach.js". The CEO, 2026-11-30: "I can't reply to notes, if I ask someone to join me somewhere it sends a
// note I'd rather a better way to reach them so they can come right away".
// Everything here is shown, not spoken (CHILL): what happens, in a line; now and then a few of their own words (`quotes`,
// `voices`). Your own words are never written out: what you do is a short action (`acts`).
// Placeholders: {who} / {Who} their short name, {they} {them} {their} (and {They}...), {place} where you are or are going,
// {until} when they're free, {mins} minutes until they arrive, {doing} what keeps them from the phone, {where} where they are,
// {when} a time, {name} you.
export default {
  // what keeps the phone out of their hands (their routine's act): it's in a bag, a locker, on a towel
  noPhone: { train: 'training', shoot: 'on a shoot', lifeguard: 'up on the lifeguard stand', swim: 'in the water', perform: 'on stage' },
  // how many calls in an hour before it's too many (they stop picking up, and mind a little)
  tooMany: 3,
  // the hours that count as the middle of the night (a call that wakes someone then costs you)
  smallHours: [0, 7],

  shown: {
    ring: ['It rings.', 'The line purrs. Once, twice.', 'You listen to it ring.'],
    // they pick up, by how they stand with you
    pickup: {
      stranger: ['{Who} picks up, polite and a little puzzled.'], known: ['{Who} picks up.', '{Who} answers after a few rings.'],
      friend: ['{Who} picks up on the second ring.', '{Who} answers, pleased it\'s you.'],
      close: ['{Who} picks up, already laughing.', '{Who} answers on the first ring: "You!"'],
      love: ['{Who} picks up on the first ring.', '{Who} answers, and you can hear the smile.'],
      rival: ['{Who} answers. A pause long enough to mean something.', '{Who} picks up, and waits for you to speak first.'],
      loud: ['{Who} picks up. Music and voices behind {them}; {they} steps somewhere quieter.'],
    },
    // nobody answers, and why (what you'd guess)
    missed: ['It rings out.', 'It rings and rings. Nothing.', 'Voicemail: {their} voice, cheerful, asking you to leave a message.'],
    locker: ['It rings out. {Who} is {doing}; the phone will be in a bag somewhere.'],
    asleep: ['It rings out. {Who} will be asleep.'],
    smallHours: ['It rings out into the small hours. {Who} will see it in the morning.'],
    rival: ['{Who} sees it\'s you, and lets it ring.', 'Declined. Not even a full ring.'],
    again: ['{Who} doesn\'t pick up. You\'ve called a lot.', 'It rings out. You have called rather a lot.'],
    // woken by you
    woke: ['A long ring. Then {who}, thick with sleep.', 'It rings five times. Then a fumble, and {who}, half awake.'],
    // picked up at work, briefly
    busy: ['{Who} picks up in a hurry, voices behind {them}. {They} is at work until {until}.', '{Who} answers between customers: working until {until}.'],
    // you ask them over (an action, not your words), and what comes of it
    asked: ['You ask {them} to come to {place}.', 'You tell {them} where you are, and ask {them} to come.'],
    askedHome: ['You ask {them} over.', 'You ask {them} to come round.'],
    askedMeet: ['You ask {them} to meet you at {place}.'],
    coming: ['{Who} is coming. About {mins} minutes.', 'Yes. {Who} is on {their} way: about {mins} minutes.'],
    comingMeet: ['Yes. {Who} will meet you there.'],
    comingLater: ['{Who} will come straight over after {until}.'],
    comingAsk: ['{Who} wants to know who else is there.'],
    // why not, in a line (the quote, when there is one, says it in their words)
    no: {
      no: ['{Who} can\'t, this time.', 'A kind no from {who}.'], busy: ['{Who} is working until {until}.'], asleep: ['{Who} was asleep, and is going back to it.'],
      late: ['It\'s much too late for {who}.'], rival: ['{Who} says no, and means it.'], avoid: ['Not with {other} there, says {who}.'],
      dislike: ['{Place} isn\'t {their} sort of place.'], plans: ['{Who} has plans already.'], closed: ['{Place} will be shut by then.'],
    },
    hangup: ['You hang up.'],
    sorry: ['You say sorry for the hour. {Who} is already half asleep again.'],
    // a reply to a note goes by text; they read it and answer, or answer in person if they're beside you
    replied: ['Sent. {Who} will see it soon.'],
    // you wouldn't take no (Tell them it can't wait): they come, and it costs something
    ringOn: { asleep: ['You ring again, and again. On the fifth try, {who} answers, barely awake.'], locker: ['You ring until somebody hands {who} the phone. {They} was {doing}.'] },
    insistEta: ['About {mins} minutes.', 'There in about {mins} minutes.'],
    insist: {
      duty: ['A pause. Then {who} says fine: {they}\'ll walk out now. Someone at work will mind.', '{Who} walks out of work early. Somebody will hear about it.'],
      rival: ['A long silence. Then: fine. {Who} will come, and won\'t enjoy it.', '{Who} gives in, the way people give in to weather.'],
      woken: ['{Who} groans, gets up, and doesn\'t bother to change.', '{Who} finds {their} shoes in the dark. That\'s all {they} will find.'],
      no: ['{Who} hears it in your voice, and gives in.', 'You don\'t let it go. {Who} sighs, and says yes.'],
    },
  },

  // what you do, as an action (the choice's label): never your words
  acts: {
    call: 'Call {who}', text: 'Text {who}', note: 'Leave a note instead', hangup: 'Hang up', keep: 'Keep talking', askHere: 'Ask {them} to come to {place}',
    askHome: 'Ask {them} over', askAnyway: 'Ask {them} anyway', askAfter: 'Ask {them} to come after {until}', letGo: 'Let {them} get back to it',
    sorry: 'Say sorry and let {them} sleep', textCome: 'Ask {them} to come to {place}', textHome: 'Ask {them} over', textHi: 'Just say hi',
    textMiss: 'Say you miss {them}', ringOn: 'Keep ringing until {they} answers', insist: 'Tell {them} it can\'t wait', textPlan: 'Ask about {their} plans for later',
  },

  // answering a note (the Journal): which replies fit, their labels, and how the other one takes it
  reply: {
    labels: {
      thanks: 'Thank {them}', warm: 'Write back warmly', come: 'Say you\'ll come by', love: 'Something tender back', light: 'Keep it light',
      sorry: 'Apologise', gracious: 'Something gracious', cold: 'Answer in kind', later: 'Another time, then',
    },
    // what each does between you: f (fondness), r (romance), and how likely it lands (the rest: politely)
    effects: { thanks: { f: 3 }, warm: { f: 2 }, come: { f: 2 }, love: { f: 1, r: 4 }, light: { f: 1, r: -1 }, sorry: { f: 5 }, gracious: { f: 3 }, cold: { f: -6 }, later: { f: 1 } },
  },

  // their words, if they have none of their own (quotes are short: a few words, now and then)
  quotes: {
    pickup: ['Hello, you.', 'Hey. What\'s happening?', 'Oh, hi. Go on.'],
    busy: ['I\'m at work. Till {until}. Can it wait?', 'Two minutes. I\'m working till {until}.'],
    woken: ['Do you know what time it is?', 'Someone had better be dying.', 'Mm. What. What time is it?'],
    rival: ['What do you want?', 'Yes?'],
    callback: ['Saw you called. Everything all right?', 'Missed your call. What\'s up?', 'Sorry, was busy. Call me?'],
    lateCall: ['Did you call me at three in the morning?', 'A missed call at four a.m. I\'m choosing not to ask.'],
    hiBack: ['Hi yourself.', 'Hello. This made my afternoon.', 'Hi! Where are you?'],
    missBack: ['Miss you too.', 'Come and find me, then.'],
    missCool: ['That\'s sweet.', 'Ha. Okay.'],
    planBack: ['Nothing yet. Make me an offer.', 'No idea. Why, what are you doing?'],
    // made to come anyway: on the line, and when they walk in
    insistDuty: ['Fine. If I lose this job, you\'re hiring me.', 'Okay. Okay. I\'m leaving now.'],
    insistRival: ['Fine. Ten minutes. Don\'t make me regret it.', 'You owe me.'],
    insistWoken: ['I\'m coming. I\'m not dressing.', 'Mm. Fine. Fine.'],
    insistNo: ['All right, all right. I\'m coming.', 'You\'re impossible. Coming.'],
    arriveDuty: ['I walked out of work for this. It had better be good.', 'Right. I\'m here. My boss is not happy.'],
    arriveRival: ['I\'m here. Don\'t expect me to smile.', 'Well. Here I am.'],
    arriveWoken: ['I am here, and I am asleep.', 'Don\'t look at me. I came as I was.'],
    arriveNo: ['I\'m here. You win.', 'Happy now?'],
    // how they take a reply to a note
    react: {
      thanks: ['You\'re welcome. Truly.', 'Don\'t mention it. Really, don\'t.', 'Anytime.'],
      warm: ['This made my day.', 'You\'re sweet. Write more often.', 'Ha. Same.'],
      come: ['Come at {when}. I\'ll be in.', 'Yes, come by. {When}?'],
      love: ['Oh. Okay. Come and say that in person.', 'I\'ve read this four times.'],
      loveCool: ['That\'s very sweet.', 'Oh. Thank you.'],
      light: ['Ha. All right.', 'Fair enough.'],
      sorry: ['All right. Come here, then.', 'Thank you. I needed that.'],
      sorryNot: ['Not yet. Give me time.', 'I\'ll think about it.'],
      gracious: ['Hm. Thank you.', 'That was big of you.'],
      graciousNot: ['Noted.', 'Is that all?'],
      cold: ['Charming.', 'Wow. Okay.', 'Right back at you.'],
      later: ['Yes. Soon.', 'Another time. Promise.'],
      accepted: ['Wonderful. See you then.', 'Oh good. It wouldn\'t be the same without you.'],
      declined: ['Next time, then.', 'Oh, shame. Another time.'],
      declinedCool: ['Of course you can\'t.', 'Fine.'],
    },
  },

  // their own words (the cast, from the bible): any they lack come from `quotes`
  voices: {
    alix: { pickup: ['Hiiii. Where are you? I\'m coming.'], busy: ['I\'m, like, technically busy. Till {until}.'], woken: ['Mmf. Are you okay? Is it a crisis?'], callback: ['Saw you called!! Sorry. Call me back, I\'m bored.'], react: { warm: ['Stop. I love you. Come over.'], accepted: ['YAY. Okay. Wear something good.'] } },
    celeste: { pickup: ['Darling. You have one minute.'], busy: ['I\'m in the middle of something. {Until}.'], woken: ['If this isn\'t an emergency, it\'s about to be.'], rival: ['Yes? I\'m busy being happy.'], callback: ['You called. I was unavailable. I usually am.'], react: { thanks: ['Of course. I know.'], cold: ['Darling. Tacky.'] } },
    charlie: { pickup: ['Hullo! Charlie here. Oh, it\'s you. Splendid.'], busy: ['Bit tied up, I\'m afraid. Until {until}.'], woken: ['Good Lord. Is everyone all right?'], callback: ['Sorry I missed you. Do ring back.'], react: { thanks: ['Not at all. Not at all.'], accepted: ['Splendid. Wear a tie. Or don\'t.'] } },
    coco: { pickup: ['Hi hi hi. Is it about me?'], busy: ['On a shoot till {until}, I look amazing, call later.'], woken: ['My face. You\'ve woken my face.'], callback: ['Missed call from you?? Is it gossip?'], react: { warm: ['You\'re the best. Don\'t tell anyone I said that.'] } },
    dev: { pickup: ['Hey. Good to hear from you.'], busy: ['Can\'t talk. Till {until}.'], woken: ['I\'m up. I\'m up. What\'s wrong?'], callback: ['You called. Everything okay?'], react: { warm: ['Thank you. I mean it.'], come: ['Come by at {when}. I\'ll make coffee.'] } },
    grant: { pickup: ['Yes?'], busy: ['I\'m in a meeting. {Until}.'], woken: ['It\'s the middle of the night.'], rival: ['Make it quick.'], callback: ['You called.'], react: { thanks: ['Think nothing of it.'], declined: ['As you like.'] } },
    harper: { pickup: ['You have my attention. Briefly.'], busy: ['Working. Actually working. Till {until}.'], woken: ['I have a seven o\'clock. Why.'], callback: ['You called? I was doing something important. What?'], react: { warm: ['Okay, fine, that was nice.'], cold: ['Bold. Noted.'] } },
    isla: { pickup: ['Oh, hello. I was just thinking about you.'], busy: ['I\'m at the barre till {until}. Later?'], woken: ['Mm? Hello? Is it morning?'], callback: ['I saw you called. I was in class. Hello.'], react: { love: ['I\'ve read it again and again.'], warm: ['You\'re lovely. Do you know that?'] } },
    jules: { pickup: ['Well. To what do I owe this.'], busy: ['Occupied. Till {until}. Try to cope.'], woken: ['This had better be scandalous.'], rival: ['Oh, it\'s you. How thrilling.'], callback: ['You rang. I was being fascinating elsewhere.'], react: { cold: ['Ooh. Claws.'], warm: ['How sincere. I\'ll allow it.'] } },
    lola: { pickup: ['Hey, gorgeous. Talk to me.'], busy: ['I\'m working, babe. Till {until}.'], woken: ['Mm. Who is this? Oh. You.'], callback: ['Missed you. Call me back?'], react: { warm: ['You\'re sweet to me. Nobody\'s sweet to me.'] } },
    luke: { pickup: ['Hello? Yes. Sorry. Hello.'], busy: ['I\'m at the paper till {until}. The column. Don\'t ask.'], woken: ['I wasn\'t asleep. I was thinking with my eyes closed.'], callback: ['Was that you? I was mid-sentence. A good one.'], react: { warm: ['I\'m going to put this in a poem. Badly.'] } },
    max: { pickup: ['Talk to me.'], busy: ['Setting up till {until}. Come later!'], woken: ['I\'m up. I was never not up. What\'s happening?'], callback: ['Missed you! Where are we going?'], react: { warm: ['Love that. Love you. Where are you?'] } },
    remy: { pickup: ['Oh! Hi. Hi. Sorry, hi.'], busy: ['I\'m in the pool till {until}! Later?'], woken: ['Is everything okay? I\'m awake. Mostly.'], callback: ['I missed your call, sorry! Is everything okay?'], react: { thanks: ['Oh, of course! Anytime!'], warm: ['This is the nicest thing.'] } },
    saskia: { pickup: ['Hello, you. I\'m by the water.'], busy: ['Working the bar till {until}. Come and see me.'], woken: ['Mm. I was dreaming. It was nice.'], callback: ['Saw you called. I was swimming. Hello.'], react: { warm: ['That\'s a nice thing to find.'] } },
    tatiana: { pickup: ['Hello. Yes. It is me.'], busy: ['I am in class until {until}.'], woken: ['I must sleep. Class is early.'], callback: ['You called. I was rehearsing. Yes?'], react: { thanks: ['Thank you. You are kind.'], warm: ['Thank you. I will keep this.'] } },
    theo: { pickup: ['Heyyy. What\'s up.'], busy: ['Kinda working? Till {until}, I think.'], woken: ['Whoa. Hey. What time is it?'], callback: ['Oh hey, you called? My phone was in the sand.'], react: { warm: ['Aw. That\'s really nice.'] } },
  },
};
