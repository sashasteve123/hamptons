// The town lives its own stories, and you see them (engine/sim/town.js, engine/sim/lives.js, engine/sim/drama.js).
// See SCHEMA.md, "The town's own stories". Never marriages: nobody proposes, gets engaged or marries here.
// Lines take {name} (you), and per section: {a} {b} (the two in a scene), {o} (the other person in a story someone
// tells you), {x} {y} (the two being talked about), {place}, {party}, {rumour}; pronouns as {aHe} {aHim} {aHis},
// {bHe}..., {he} {him} {his} (the other person), {xHim}... A scene beat is [who, line, emote?] with who 'a', 'b' or
// 'inner', or an action: ['do', 'hug' | 'kiss' | 'slap' | 'toast'], ['do', 'leave', 'a'] (walks off), ['do', 'emote', 'b', 'tear'].
const NEVER = 'sloane'; // nothing about her is ever overheard, rung about or asked

export default {
  // other people's lives (sim/lives.js): how much can change in a week, how often a couple has a bad evening, how long a feud takes to cool
  lives: { perWeek: 10, quarrel: .03, quarrelEvery: 3, feudCools: 4, seed: { couples: 2, feuds: 1 }, // seed: a town already in the middle of its stories
    // already married or promised in the story (their titles say so): never a new romance for them out here
    spokenFor: ['diana', 'kowalski', 'henri', 'annika', 'dlin', 'pamela', 'winthrop', 'eleanor', 'dianev', 'harold', 'peter', 'lydia', 'richard', 'delphine'] },
  // the pace of it all, in game minutes / days: a few things a day, never a flood
  pace: {
    scenesPerDay: 3, sceneGap: 75, storyDays: 2, // scenes you come across: at most 3 a day, an hour and a quarter apart; a story waits two days to be seen
    overheard: [35, 75], overheardTimes: 2, // a snippet of talk every 35-75 minutes where people gather; each piece of news overheard at most twice
    dropEvery: 1.3, callEvery: .9, askF: 12, asksPerDay: 1, askDays: 3, adviceDue: [300, 840], // drop-bys, calls (days apart); who asks you (how much they like you)
    partyScenes: 2, partyGap: 40, partyAfter: 20, // scenes at a party: two a night, forty minutes apart, not the moment you walk in
  },
  never: NEVER,

  // what goes round when these happen (the rest are in lines.nature.rumours)
  rumours: {
    quarrel: ['{a} and {b} had a row at {place}. A proper one', '{a} and {b} are having a bad week', 'Trouble between {a} and {b}. Everyone at {place} heard'],
    reconcile: ['{a} and {b} have made it up', '{a} and {b} were all over each other at {place}. All forgiven, apparently', '{a} and {b} are back on. Of course they are'],
    rejected: ['{a} told {b} how they felt. It did not go well', '{a} put a heart on the table at {place} and {b} handed it back', 'Poor {a}. {b} said no'],
  },

  // ---- the scenes you come across: other people's ups and downs, where they'd happen, at sensible hours ----
  // from: which life events make the scene; where: 'porch' (outside one of their homes) and/or named places; solo: one person alone
  stories: {
    row: { from: ['quarrel'], hours: [10, 25.5], porch: [9, 23], kind: 'row',
      places: ['dune_club_bar', 'dots_diner', 'saint', 'le_bleu', 'wharf', 'ice_cream', 'marina', 'main_street', 'linden_club', 'beach', 'cafe_lila', 'ondine'],
      beats: [
        [['a', "Don't walk away from me."], ['b', "I'm not walking away. I'm walking. There's a difference."], ['a', "Not from where I'm standing."], ['inner', "{b} stops. Doesn't turn round. That's worse."]],
        [['a', "You could have said something. Anything."], ['b', "I did say something. You didn't like it."], ['a', "Because it was the wrong thing, {b}!"], ['b', "Then tell me the right thing and I'll say that."]],
        [['a', "Where were you last night?"], ['b', "Out. I'm allowed out."], ['a', "Out until four?"], ['b', "Out until I felt like coming home. Which wasn't soon, if you want the truth."]],
        [['a', "Every time. Every single time, {b}."], ['b', "Name one time."], ['a', "Tonight. Tonight is one time."], ['inner', "Somebody nearby suddenly finds the menu fascinating."]],
        [['a', "I'm not doing this here."], ['b', "You started it here."], ['a', "I'm finishing it somewhere else, then."], ['do', 'leave', 'a'], ['inner', "{b} stays where {bHe} is, very still, as if moving would break something."]],
        [['a', "You were flirting."], ['b', "I was being polite."], ['a', "You were being polite with your whole face."], ['b', "Oh, for God's sake."]],
        [['a', "You never listen."], ['b', "I'm listening now."], ['a', "No, you're waiting for me to stop."], ['b', "...I'm listening now."], ['inner', "It's quieter, after. Not better. Quieter."]],
        { if: 'hothead', beats: [['a', "Say that again. Go on."], ['b', "I said you're impossible."], ['a', "I'm impossible? I'M impossible?", 'bang'], ['b', "And loud. Impossible and loud."], ['do', 'leave', 'b']] },
        { if: 'jealous', beats: [['a', "Who was that?"], ['b', "Who was who?"], ['a', "Don't. I saw you."], ['b', "You see a lot of things, {a}. Most of them aren't there."]] },
        { if: 'romantic', beats: [['a', "I thought this was something."], ['b', "It is something."], ['a', "Then why does it feel like nothing tonight?"], ['inner', "{b} reaches for {aHis} hand. {a} lets {bHim}, and doesn't hold back."]] },
      ],
      porchBeats: [
        [['a', "Keep your voice down, the whole street can hear."], ['b', "Let them! Let the whole street hear!"], ['a', "Get inside."], ['b', "I'll get inside when I'm ready."], ['inner', "A curtain moves across the road. The East End is listening."]],
        [['a', "I'm not coming in."], ['b', "Then stand out here all night. See if I care."], ['do', 'leave', 'b'], ['inner', "The door doesn't slam. It closes, very carefully, which is worse. {a} sits down on the step."]],
        [['a', "Give me my keys."], ['b', "They're in your hand, {a}."], ['a', "...Well, I'm keeping them."], ['inner', "Neither of them moves. The porch light hums."]],
      ],
      inner: ["Other people's quarrels always sound smaller from outside. This one doesn't.", "Every couple out here has this fight once a summer. {a} and {b} are having it now.", "You've walked into the middle of something. It's too late to walk out of it gracefully."] },

    ending: { from: ['breakup'], hours: [11, 25.5], porch: [10, 23], kind: 'ending', places: ['wharf', 'beach', 'dune_club_bar', 'dots_diner', 'le_bleu', 'marina', 'saint', 'ice_cream'],
      beats: [
        [['a', "I think we both know."], ['b', "Say it, then. I want to hear you say it."], ['a', "It's over, {b}."], ['inner', "Three words. They land like stones in still water."], ['do', 'leave', 'a']],
        [['a', "I can't do this any more."], ['b', "Can't, or won't?"], ['a', "Does it matter?"], ['b', "It matters to me."], ['do', 'leave', 'a'], ['do', 'emote', 'b', 'tear']],
        [['b', "So that's it? A whole summer, and that's it?"], ['a', "It was a lovely summer. It's just finished."], ['b', "Don't you dare make it sound pretty."], ['do', 'leave', 'a']],
        [['a', "Keep the sweater."], ['b', "I don't want the sweater."], ['a', "Keep it anyway."], ['do', 'leave', 'a'], ['inner', "{b} holds the sweater as if it might still be warm."]],
      ],
      inner: ["You've just watched something end. It looked exactly like nothing much: two people, a few words, one of them walking away.", "Somewhere, a waiter is very carefully not looking."] },

    alone: { from: ['breakup', 'rejected'], solo: true, hours: [9, 24.5], kind: 'alone', outdoorWeather: ['clear', 'heat', 'wind', 'fog'],
      spots: { dunes_hollow: 'sit', wharf: 'sit', beach: 'sit', dots_diner: 'sit', marina: 'stand', church: 'sit' },
      beats: [ // `where`: only where the words make sense
        { where: ['dunes_hollow', 'wharf', 'beach', 'marina'], beats: [['inner', "{a}, alone, knees drawn up, looking at nothing out past the water."], ['do', 'emote', 'a', 'tear'], ['a', "Stupid. So stupid."]] },
        { where: ['dunes_hollow', 'wharf', 'beach', 'marina'], beats: [['inner', "{a} is crying the way people cry in public: very quietly, chin up, as though it were the wind."], ['do', 'emote', 'a', 'tear']] },
        { where: ['dunes_hollow', 'wharf', 'beach', 'marina'], beats: [['a', "It's fine. I'm fine."], ['inner', "Nobody has asked. {a} says it anyway, to the sea."], ['do', 'emote', 'a', 'tear']] },
        { where: ['dots_diner'], beats: [['inner', "{a} turns a glass round and round on the counter and doesn't drink from it."], ['do', 'emote', 'a', 'tear'], ['a', "One more. No. No more."]] },
        { where: ['dots_diner'], beats: [['inner', "{a}, alone in a booth at Dot's, a slice of pie going cold, mascara where it shouldn't be."], ['do', 'emote', 'a', 'tear']] },
        { where: ['church'], beats: [['inner', "{a} sits in the back pew of an empty church, not praying, just sitting."], ['do', 'emote', 'a', 'tear'], ['a', "Sorry. I just needed somewhere quiet."]] },
      ] },

    clash: { from: ['fallout'], hours: [10, 26], kind: 'quarrel', places: ['dune_club_bar', 'dots_diner', 'saint', 'le_bleu', 'linden_club', 'main_street', 'beach', 'wharf', 'cafe_lila', 'marina', 'ondine'],
      beats: [
        [['a', "You've got a nerve."], ['b', "I've got several. Which one's bothering you?"], ['a', "All of them, {b}. All of them."]],
        [['a', "After what you said about me?"], ['b', "I said it to one person."], ['a', "You said it to {place}!"], ['inner', "Heads turn. Then turn back, too quickly."]],
        [['b', "Oh, look who it is."], ['a', "Don't."], ['b', "Don't what? Exist in the same room?"], ['a', "That would be a start."], ['do', 'leave', 'a']],
        [['a', "I trusted you."], ['b', "That was your mistake, not mine."], ['do', 'emote', 'a', 'bang'], ['inner', "That one is going to be repeated all over the East End by morning."]],
      ] },

    truce: { from: ['makeup'], hours: [11, 25], kind: 'makeup', places: ['dune_club_bar', 'dots_diner', 'saint', 'le_bleu', 'linden_club', 'wharf', 'cafe_lila', 'ice_cream', 'marina', 'ondine'],
      beats: [
        [['a', "Buy you a drink?"], ['b', "Is it poisoned?"], ['a', "Only a little."], ['b', "Then yes."], ['do', 'toast'], ['inner', "A truce, East End style: a drink, a joke, and never mentioning it again."]],
        [['b', "I was going to stay angry all summer."], ['a', "And?"], ['b', "It's exhausting. I missed you."], ['do', 'hug']],
        [['a', "I'm sorry. About all of it."], ['b', "Me too. Mostly about the bit at {place}."], ['a', "That bit was very bad."], ['b', "It was spectacular."], ['do', 'hug']],
      ] },

    making_up: { from: ['reconcile'], hours: [10, 25.5], porch: [10, 23], kind: 'making_up', places: ['dune_club_bar', 'le_bleu', 'wharf', 'beach', 'ice_cream', 'dots_diner', 'marina', 'saint', 'ondine'],
      beats: [
        [['a', "I hated every minute of not talking to you."], ['b', "It was two days."], ['a', "It was two very long days."], ['do', 'hug'], ['inner', "Whatever it was about, it's forgotten. Or put somewhere for later."]],
        [['b', "I was wrong."], ['a', "You were. So was I."], ['b', "Can we be wrong together, then?"], ['do', 'kiss']],
        [['a', "I bought you the flowers you like."], ['b', "These aren't the flowers I like."], ['a', "They are now."], ['inner', "{b} laughs despite {bHim}self, and that's the end of it."], ['do', 'hug']],
        [['a', "Come here."], ['do', 'hug'], ['inner', "No speeches. Just that. Sometimes it's all it takes."]],
      ] },

    first_date: { from: ['dating'], hours: [12, 24.5], kind: 'tender', places: ['ice_cream', 'wharf', 'le_bleu', 'ondine', 'dots_diner', 'cinema', 'beach', 'marina', 'linden_club', 'cafe_lila'],
      beats: [
        [['a', "I'm terrible at this."], ['b', "At what?"], ['a', "This. Whatever this is."], ['b', "You're doing fine."], ['inner', "Two people, very carefully not touching hands, until they do."]],
        [['b', "So. Is this a date?"], ['a', "Do you want it to be?"], ['b', "I asked first."], ['a', "...Yes. It's a date."], ['do', 'emote', 'b', 'heart']],
        [['a', "You've got ice cream on your nose."], ['b', "Where?"], ['a', "Let me."], ['do', 'kiss'], ['inner', "It takes a lot longer than it needs to."]],
      ] },

    glance: { from: ['crush'], hours: [10, 25], kind: 'flirt', places: ['dune_club_bar', 'le_bleu', 'beach', 'saint', 'dots_diner', 'ice_cream', 'wharf', 'cafe_lila', 'linden_club', 'main_street', 'marina'],
      beats: [
        [['a', "Hi. Hello. Hi."], ['b', "Hello?"], ['a', "Nothing. Just. Hello."], ['inner', "{a} watches {b} go with the face of somebody who's just remembered a word in a foreign language."]],
        [['a', "Is anyone sitting here?"], ['b', "You are, apparently."], ['a', "Good. Great. Yes."], ['inner', "Somebody has a crush, and is very bad at hiding it."]],
        [['a', "I like your... everything. Your shirt. Your shirt is nice."], ['b', "Thanks?"], ['do', 'emote', 'a', 'heart']],
      ] },
  },

  // stepping in on a row (beyond the drama's own step-in for feuds)
  rowStep: {
    title: '{a} and {b}', text: 'They know you saw. What do you do?',
    calm: 'Step in. Calm them both down', sideA: "Take {a}'s side", sideB: "Take {b}'s side", away: 'Look away. It isn\'t yours to fix',
    calmSay: ["Thank you. Sorry. We're not usually like this.", "You're right. We're making a scene. Sorry, {name}."],
    calmInner: ["A word, a hand on an arm, and the temperature drops a degree or two.", "They don't make up. But they stop."],
    awayInner: ["You look at the sea. The sea doesn't take sides either."],
  },
  // going to someone who's alone and upset
  comfort: {
    title: '{a}', text: '{a} is on {aHis} own, and not all right.',
    go: 'Sit with {aHim}', leave: 'Leave {aHim} be', leaveInner: ["Some things want company. Some don't. You let this one be."],
    open: ["Oh. {name}. Don't look at me, I'm a mess.", "Is it that obvious? Don't answer that.", "Sit down if you're going to stay. Just don't be nice to me, I'll start again."],
    say: ['Say nothing. Just stay', 'Tell {aHim} it gets better', 'Make {aHim} laugh'],
    after: [["You sit together until the light changes. It helps more than words would have.", "Thank you. For not saying anything. Everyone says something."],
      ["It does get better. I know. I just hate that it hasn't yet.", "You promise? Swear on something."],
      ["Stop it. Stop. I'm laughing and I'm still sad, that's not fair.", "You're terrible. Thank you."]],
  },

  // ---- advice: they ask you, they remember what you said ----
  // ask: what's happened (after their own opener); options: what you can say, what they say back, and what it leads to
  // (odds of `yes` happening, else `no`; 'love' means how {o} really feels). after[option][good|bad]: what they say later
  // (f: how much warmer or cooler that leaves them toward you). Rumour: what goes round if it changes something.
  advice: {
    forgive: { from: ['quarrel'], mood: 'sad',
      ask: ["{o} and I had a terrible row at {place}. I said things. So did {he}. Should I forgive {him}?", "It's {o}. We had a fight, a real one. I keep thinking about it. Do I forgive {him}? Tell me honestly."],
      options: [
        { id: 'yes', t: 'Forgive {him}. Everyone has a bad night.', reply: ["You're right. You're right. Everyone has a bad night. Even {o}.", "I knew you'd say that. I wanted someone to say it."], odds: .78, yes: 'reconcile', no: 'breakup' },
        { id: 'no', t: "Don't. You deserve better than a scene at {place}.", reply: ["...Maybe I do. God. Maybe I do.", "That's what I was afraid you'd say. That's what I was afraid of."], odds: .72, yes: 'breakup', no: 'reconcile' },
        { id: 'talk', t: 'Talk to {him} first. Properly, somewhere quiet.', reply: ["Somewhere quiet. Out here? Fine. I'll find somewhere.", "Talk. Like grown-ups. What a horrible idea. You're right."], odds: .62, yes: 'reconcile', no: null },
        { id: 'pass', t: "I can't tell you that. You know {him}; I don't.", reply: ["No, I know. I just wanted to say it out loud.", "Fair. Thank you for listening, anyway."], pass: true },
      ],
      after: {
        yes: { good: { f: 6, lines: ["I forgave {o}. Like you said. We're... we're good, {name}. Really good.", "You told me to forgive {o}, and I did, and it was the right thing. I owe you a drink."] },
          bad: { f: -5, lines: ["I forgave {o}, the way you said. It lasted a day. Thanks for that.", "You said forgive {him}. I did. {o} ended it anyway. Don't, I'm not blaming you. I'm a bit blaming you."] } },
        no: { good: { f: 5, lines: ["I walked away from {o}, like you said. It was awful for a day, and then the sky came back.", "You were right about {o}. I deserved better. I'm getting it, starting with tonight."] },
          bad: { f: 0, lines: ["I didn't take your advice. {o} and I made it up. Don't say anything.", "I went back to {o}. I know. I know what you said. Let me have this."] } },
        talk: { good: { f: 6, lines: ["We talked, {o} and I. Properly, the way you said. It was the best night we've had.", "Somewhere quiet, you said. The end of the wharf. We talked till the lights went off. Thank you."] },
          bad: { f: 1, lines: ["I tried to talk to {o}. {He} didn't want to. We'll see.", "We talked. It didn't fix it. It didn't make it worse. That's something, isn't it?"] } },
        pass: { good: { f: 2, lines: ["I worked it out, {o} and me. Thanks for letting me think out loud."] }, bad: { f: 1, lines: ["It's finished with {o}. I decided on my own. You were right not to say."] } },
      },
      rumour: { yes: '{n} forgave {o}, apparently on {name}\'s advice', no: '{name} told {n} to leave {o}. {n} did', talk: '{n} and {o} talked it out. {name}\'s idea, they say' } },

    confess: { from: ['crush'], mood: 'flirt',
      ask: ["Can I tell you something? It's {o}. I can't stop thinking about {him}. Should I say something?", "Promise you won't laugh. {o}. Every time {he} walks in I forget my own name. Do I tell {him}?"],
      options: [
        { id: 'yes', t: 'Tell {him}. Life is short and the summer is shorter.', reply: ["Life is short. The summer is shorter. Oh God, I'm going to do it.", "Right. Right. Before I lose my nerve. Tomorrow. Maybe tonight."], odds: 'love', yes: 'dating', no: 'rejected' },
        { id: 'wait', t: 'Wait. See if {he} notices you first.', reply: ["Wait. Yes. Be mysterious. I'm terrible at mysterious.", "All right. I'll wait. I'll wait so hard."], odds: 'love2', yes: 'dating', no: null },
        { id: 'forget', t: "Let it go. {o} isn't worth the heartache.", reply: ["...Maybe you're right. I'll try. I'm not very good at trying.", "Ouch. Fine. You're probably right."], odds: .85, yes: null, no: null, cool: true },
        { id: 'pass', t: "Only you know that.", reply: ["That's annoyingly wise.", "I hate it when people say that. You're right."], pass: true },
      ],
      after: {
        yes: { good: { f: 8, lines: ["I told {o}. Like you said. {He} said, 'What took you so long?' {name}, I could kiss you. I won't. I'll kiss {him}.", "You said tell {him}, so I told {him}. We're... it's happening. Thank you."] },
          bad: { f: -6, lines: ["I told {o}, the way you said. {He} was very kind about it. It was the worst evening of my life.", "Life is short, you said. So is my dignity, it turns out. {o} said no."] } },
        wait: { good: { f: 6, lines: ["I waited, like you said, and {o} came to ME. Can you believe it?", "You were right. I waited. {o} noticed."] }, bad: { f: 1, lines: ["Still waiting. You did say wait. I'm very good at it now."] } },
        forget: { good: { f: 4, lines: ["I let {o} go, like you said. I think I'm better for it. I think.", "You were right about {o}. I barely think about {him}. Barely."] }, bad: { f: 2, lines: ["I'm trying to let {o} go. {He} keeps walking into rooms."] } },
        pass: { good: { f: 3, lines: ["I told {o} in the end. On my own. It went well. Don't look so pleased."] }, bad: { f: 1, lines: ["I told {o} on my own in the end. It went badly. Nobody's fault but mine."] } },
      },
      rumour: { yes: '{n} told {o} how they felt. {name} put them up to it, apparently' } },

    apologise: { from: ['fallout'], mood: 'neutral',
      ask: ["{o} and I aren't speaking. You've heard, I'm sure everyone has. Should I be the one to say sorry?", "This thing with {o}. It's gone on long enough, hasn't it? Do I go first? I hate going first."],
      options: [
        { id: 'yes', t: 'Go first. Someone has to.', reply: ["Someone has to. Why is it always me. Fine.", "Ugh. You're right. I'll buy {him} a drink and choke on it."], odds: .72, yes: 'makeup', no: null, snub: true },
        { id: 'wait', t: 'No. Let {him} come to you.', reply: ["Exactly what I wanted to hear. Let {him} sweat.", "Yes. Dignity. I'll have dignity. Briefly."], odds: .35, yes: 'makeup', no: null },
        { id: 'avoid', t: 'Stay out of {his} way for a while. It will cool.', reply: ["Out of the way. The East End is very small for that, but all right.", "Cool off. I can do cool. I'm famously cool."], odds: .5, yes: null, no: null, cools: true },
        { id: 'pass', t: "That's between you and {o}.", reply: ["Of course it is. Everything is between me and someone.", "Diplomatic. Annoying, but diplomatic."], pass: true },
      ],
      after: {
        yes: { good: { f: 6, lines: ["I went first with {o}, like you said. We're fine. Better than fine, we're friends.", "You said someone has to go first. I did. {o} hugged me in front of everyone at {place}. Mortifying. Lovely."] },
          bad: { f: -4, lines: ["I said sorry to {o}, the way you told me. {He} laughed. Laughed, {name}.", "Go first, you said. I did. {o} walked straight past me."] } },
        wait: { good: { f: 5, lines: ["{o} came to me. Like you said {he} would. I was gracious. I was magnificent."] }, bad: { f: 0, lines: ["I'm still waiting for {o} to come round. You did say wait."] } },
        avoid: { good: { f: 3, lines: ["I kept out of {o}'s way, like you said. It's cooled. We nod now. Nodding is progress."] }, bad: { f: 1, lines: ["Keeping out of {o}'s way is a full-time job in a town this size."] } },
        pass: { good: { f: 2, lines: ["{o} and I sorted it out. Thanks for not taking sides."] }, bad: { f: 1, lines: ["Still not speaking to {o}. I've decided I like it."] } },
      },
      rumour: { yes: '{n} and {o} have made it up. {n} went first, on {name}\'s advice' } },

    winback: { from: ['breakup', 'rejected'], mood: 'sad',
      ask: ["It's over with {o}. You've heard. Should I try to win {him} back? Tell me the truth.", "I keep writing {o} notes and tearing them up. Do I fight for {him}? Or is that pathetic?"],
      options: [
        { id: 'try', t: 'Try. One real conversation. No notes.', reply: ["One real conversation. I can do one. Can I do one?", "No notes. Fine. I'll burn the notes."], odds: .3, yes: 'reconcile', no: 'rejected' },
        { id: 'letgo', t: "Let {him} go. You'll be glad you did.", reply: ["...I know. I know you're right. I just don't want you to be.", "Glad. I'll be glad. When, roughly?"], odds: .85, yes: null, no: null, cool: true },
        { id: 'time', t: 'Give it time. See how you feel in a week.', reply: ["A week. I can do a week. I'll do it badly.", "Time. Everyone says time. Fine."], odds: .25, yes: 'reconcile', no: null },
        { id: 'pass', t: "I can't make that choice for you.", reply: ["No. No, you can't. I wish someone would."], pass: true },
      ],
      after: {
        try: { good: { f: 8, lines: ["One real conversation, you said. It worked, {name}. {o} and I are back. Don't tell anyone yet. Tell everyone.", "I tried, like you said. {o} said {he}'d been waiting for me to. We're together again."] },
          bad: { f: -5, lines: ["I tried with {o}. One conversation. {He} was kind. It was over in five minutes. I wish you'd told me to let go.", "You said try. I tried. Now I've been dumped twice by the same person. It's a record."] } },
        letgo: { good: { f: 6, lines: ["You were right. About {o}. I let {him} go and I can breathe again.", "I let {o} go. You told me I'd be glad. I'm glad. Mostly. Thank you."] }, bad: { f: 2, lines: ["Letting go of {o} is harder than you made it sound."] } },
        time: { good: { f: 6, lines: ["I gave it time, like you said, and {o} came back. Just like that. On a Tuesday."] }, bad: { f: 2, lines: ["I've given it time. I feel better. Annoyingly, you were right about that too."] } },
        pass: { good: { f: 2, lines: ["{o} and I found our way back. Thank you for letting me talk."] }, bad: { f: 1, lines: ["It's done with {o}. I'm all right. I will be."] } },
      },
      rumour: { try: '{n} and {o} are back together, after {name} talked {n} into one last try' } },
  },

  // their own words: openers before they ask, a thank-you, a reproach, at your door, on the telephone, and alone
  // (background people speak through their natures: byTrait; then the plain lines)
  voices: {
    alix: { ask: ["Okay, I need you. I need a real opinion, not a nice one."], thanks: ["You were right. You're always annoyingly right."], blame: ["I listened to you. I never listen to anyone. Look where it got me."], drop: ["I was passing. I wasn't passing. I came to see you, obviously."], call: ["It's me. Don't hang up, I'm being serious for once."], cry: ["I don't cry. This is sea spray."] },
    celeste: { ask: ["I've made a list of pros and cons and it's no help at all. You decide."], thanks: ["I'll admit it once and never again: you were right."], blame: ["I followed your advice. I'd like that noted. In ink."], drop: ["I was in the neighbourhood. Don't make that face, I'm sometimes in the neighbourhood."], call: ["It's Celeste. Are you alone? Good. Listen."], cry: ["If you tell anyone you saw this, I'll have you killed. Nicely."] },
    charlie: { ask: ["I wonder if I might ask your advice. I'm afraid it's rather personal."], thanks: ["I took your advice. I'm grateful. Truly. That's not something I say lightly."], blame: ["I did as you suggested. It did not go as you suggested. No hard feelings. Some."], drop: ["Forgive me for dropping in unannounced. Mother would be appalled."], call: ["Hello? It's Charlie. Ashby. I hope I'm not interrupting."], cry: ["I'm quite all right. Something in my eye. Both eyes."] },
    coco: { ask: ["Babe. Emergency. Not a fashion emergency. Worse."], thanks: ["I listened to you and it WORKED. Who knew. You knew."], blame: ["I did what you said and now I want to lie face down on the beach for a week."], drop: ["Surprise! I brought nothing, I'm the gift."], call: ["Are you sitting down? Sit down."], cry: ["My mascara's waterproof. Thank God I'm not."] },
    dev: { ask: ["You're the only one out here who'll give me a straight answer. So."], thanks: ["Good call. I'm in your debt. I don't say that to many people."], blame: ["I followed your advice. It cost me. I'll remember that, and I'll remember you meant well."], drop: ["I was driving past. I stopped. I'm not sure why. Hello."], call: ["It's Dev. I won't keep you."], cry: ["Long day. That's all. Long summer."] },
    grant: { ask: ["I'll be brief. I need an outside view, and you'll do."], thanks: ["Sound advice. I don't get much of it. Thank you."], blame: ["I acted on what you said. The result was unsatisfactory."], drop: ["I happened to be passing. I don't happen to do anything, as a rule."], call: ["Grant. A moment of your time."], cry: ["I'd prefer you hadn't seen that."] },
    harper: { ask: ["I've researched this from every angle and I still don't know. What would you do?"], thanks: ["For the record: your advice, my execution. Excellent result."], blame: ["I followed your advice to the letter. I'm reviewing my sources."], drop: ["I'm between three things and I've abandoned all of them. Hi."], call: ["It's Harper. I have about four minutes and a question."], cry: ["I'm not crying. I'm reviewing my choices with my eyes."] },
    isla: { ask: ["Can I ask you something? You won't think I'm silly?"], thanks: ["You were right. I keep thinking about how right you were."], blame: ["I did what you said. I wish I hadn't. I don't blame you. I do, a little."], drop: ["I brought you a peach. I don't know why. I just thought of you."], call: ["It's Isla. Sorry. Is this a bad time? It's always a bad time."], cry: ["Don't. If you're kind to me I'll fall apart."] },
    jules: { ask: ["I find myself in the unusual position of wanting advice. Don't let it go to your head."], thanks: ["Your advice was sound. I'll be taking the credit, naturally."], blame: ["I followed your counsel. Remind me never to do that again."], drop: ["I was bored, and you're the least boring person I could walk to."], call: ["Darling. Pick up. Oh, you have."], cry: ["Allergies. To feelings."] },
    lola: { ask: ["Honey, I need someone honest, and you're the only one I can't lie to."], thanks: ["You were right, sugar. I'll never tell anyone it was your idea."], blame: ["I did it your way. Look at me. Don't look at me."], drop: ["I got bored of the big empty house. Feed me gossip."], call: ["It's Lola. Don't ask where I'm calling from."], cry: ["Mascara's ruined. Life's ruined. Same thing."] },
    luke: { ask: ["I need you to tell me what to do. I've written three versions of it and they're all wrong."], thanks: ["You were right. I'm going to have to put you in something. A poem, a column."], blame: ["I did what you said. It's going in a poem, and you won't come off well."], drop: ["I walked here. It took an hour. I needed the hour. Hi."], call: ["It's Luke. I'm at the payphone by the bait shop, I've got three minutes of coins."], cry: ["I'm fine. Poets do this. It's research."] },
    max: { ask: ["Okay, sober question, which is rare, so treasure it."], thanks: ["You legend. It worked. I'm buying. Someone's buying."], blame: ["I listened to you. First time I've listened to anyone in years. Bad timing, that."], drop: ["Don't panic, I'm not drunk. I'm mostly not drunk. Hello!"], call: ["It's Max. I'm alive. That's the headline."], cry: ["I'm fine. I'm always fine. Look, I'm fine."] },
    remy: { ask: ["Can I ask you something? You always know what to say."], thanks: ["You were right. I keep wanting to tell you how right you were."], blame: ["I did what you said. It didn't work. It's okay. It's mostly okay."], drop: ["I swam past and thought I'd come and say hi. Not literally swam. Almost."], call: ["Hi, it's Remy. Is it okay that I called?"], cry: ["Sorry. Sorry. I'm okay. I'm just sad today."] },
    saskia: { ask: ["The sea isn't answering me today. Maybe you will."], thanks: ["You were right. The wind was right. You and the wind."], blame: ["I listened to you instead of the sea. The sea would have said no."], drop: ["The door was open. Well. It wasn't. I knocked."], call: ["Saskia. I wanted to hear a voice that wasn't mine."], cry: ["It's only salt water. There's always more."] },
    tatiana: { ask: ["I would like your opinion. I don't usually ask."], thanks: ["Your advice was correct. Thank you. I've told no one."], blame: ["I followed your advice precisely. It did not work. I'm noting it."], drop: ["I had forty minutes between classes. I thought I would spend them here."], call: ["It's Tatiana. I have one question and then I must go."], cry: ["This is nothing. Pain is information. I'm only collecting it."] },
    theo: { ask: ["Can I ask you something? I'm bad at deciding things. You know that."], thanks: ["Hey, you were right. That was good. That was really good."], blame: ["I did what you said. It sort of... didn't. That's okay. It's mostly okay."], drop: ["Hey. I was on my way to the boat and I ended up here. Is that weird?"], call: ["Hey. It's Theo. I think. Yeah, it's me."], cry: ["I'm good. I'm totally good. It's the wind."] },
  },
  byTrait: {
    kind: { ask: ["Can I ask you something? You always seem to know."], drop: ["I baked too much. I always bake too much. Here."] },
    hothead: { ask: ["I'm so angry I can't think straight. Tell me what to do before I do something."], cry: ["I'm not upset. I'm furious. It looks the same."] },
    romantic: { ask: ["I need to talk to someone who believes in this sort of thing."], cry: ["I thought it was the real thing. It's always the real thing, with me."] },
    gossip: { ask: ["Promise this stays between us. I mean it, for once."] },
    loner: { ask: ["I don't usually ask. I don't usually talk. But."], drop: ["I don't do this. Visiting. I'm doing it."] },
    snob: { ask: ["I find myself in need of a sensible opinion, and you're the only sensible person I know."] },
    party_animal: { ask: ["Okay, before tonight starts, I need you."], drop: ["Pre-drinks? No? Tea, then. Fine. Tea."] },
    jealous: { ask: ["Tell me I'm not being unreasonable. Then tell me if I am."] },
  },
  plain: {
    ask: ["Can I ask your advice about something?", "Have you got a minute? I need someone to tell me what to do.", "You're good at this. People. Can I ask you something?"],
    thanks: ["I took your advice, you know.", "I have to tell you something."], blame: ["I have to tell you something. You won't like it.", "About what you said, the other day."],
    drop: ["I was passing. I thought I'd knock.", "I hope it's all right, just turning up.", "Are you busy? Say you're not busy."],
    call: ["Hello? It's me. Have you got a minute?", "Hi. I hope I'm not calling too late."],
    cry: ["I'm all right. I'm just having a moment.", "Don't mind me. It's been a day."],
    tea: ["Tea. Yes. Exactly what I needed and didn't know.", "Milk, no sugar. Don't judge me.", "This is nice. Just this. Sitting."],
    bye: ["I should go. Thank you for the tea.", "I've kept you long enough. This was lovely.", "Right. Off I go. Same time next week?"],
    noteMissed: ["I came by. You weren't in, or you were and you were busy. Either way: hello.", "Knocked, nobody came. I'll try you again."],
    phoneMissed: ["telephoned. \"Ring me back? I need to ask you something.\"", "telephoned. \"Call me when you can. It's nothing. It's something.\""],
  },
  // at your door, on the telephone
  door: { title: 'A knock at the door', text: "It's {who}.", textAsk: "It's {who}. {He} looks like {he} has something on {his} mind.", textSad: "It's {who}, and {he}'s been crying.", in: 'Let {him} in', out: 'Not now',
    tea: 'Put the kettle on', talk: 'Talk', leave: "I'm afraid I'm on my way out", leaveSay: ["Oh! Of course. Another time.", "No, go, go. I'll see you."], teaInner: ["The kettle, two cups, the good biscuits. {who} curls up and the afternoon slows down.", "Tea, the quiet clink of a spoon, and {who} talking about nothing for a while, which is everything."] },
  phone: { title: 'The telephone rings', titleOut: 'Telephone for you', textOut: "\"Telephone for you,\" someone says, holding out the receiver. It's {who}.", text: "It's {who}.", pick: 'Pick up', leave: 'Let it ring' },
  // what people ring you about: the week's news, in their words (never secrets: only what's already going round)
  callNews: {
    breakup: ["Have you heard? {x} and {y} are finished. I thought you'd want to know before you walk in on it.", "{x} and {y}. Over. I know! I was as shocked as you're pretending to be."],
    dating: ["You'll never guess. {x} and {y}. Together. Since when, I ask you.", "{x} and {y} are seeing each other. I'm the last to know. I'm never the last to know."],
    fallout: ["{x} and {y} aren't speaking. Don't seat them together, is all I'm saying.", "There's been a terrible row between {x} and {y}. I only know half of it. The good half."],
    makeup: ["{x} and {y} have made it up. Just when it was getting interesting.", "Did you hear {x} and {y} are friends again? I give it a week."],
    quarrel: ["{x} and {y} had a horrible row. I think it's just a bad week. I hope it's just a bad week.", "Trouble in paradise: {x} and {y}. Don't say I told you."],
    reconcile: ["{x} and {y} are back on. Of course they are.", "{x} and {y} made it up. I'm happy for them. I'm suspicious, but happy."],
    movein: ["{x} has moved in with {y}! Boxes and everything. Already!"],
    party: ["Are you going to {party} tonight? Say you're going. I'm not going alone.", "Tonight's {party}. Everyone's going. I'm wearing the green. Don't wear the green."],
    hello: ["Nothing. I just wanted to hear your voice. Is that strange?", "I was bored and you're my favourite person to be bored with."],
  },

  // ---- overheard: what everyone is talking about this week, as people talk near you (never a list, never secrets) ----
  overheard: {
    places: ['dune_club_bar', 'dots_diner', 'saint', 'le_bleu', 'beach', 'wharf', 'ice_cream', 'main_street', 'cafe_lila', 'linden_club', 'ondine', 'pharmacy', 'marina', 'dune_club_pool', 'dune_club_lobby', 'bookshop', 'suite_4b', 'villa_sole_party', 'grand_dune_lawn'],
    news: {
      breakup: [[['a', "Did you hear about {x} and {y}?"], ['b', "Finished. I heard at {place}."], ['a', "I give it a week before one of them's at Saint with someone new."]],
        [['a', "{x} looked terrible this morning."], ['b', "Well, {y} ended it. Or {x} did. There are two versions."], ['a', "There are always two versions."]],
        [['a', "So {x} and {y}..."], ['b', "Don't. I liked them together."], ['a', "Everyone liked them together. Except them, apparently."]]],
      dating: [[['a', "{x} and {y}. Did you know?"], ['b', "Since when?"], ['a', "Since about Tuesday, I think. Keep up."]],
        [['a', "I saw {x} and {y} at {place}."], ['b', "Together together?"], ['a', "Sharing a dessert. That's together together."]],
        [['a', "Apparently {x} is seeing {y}."], ['b', "Good for {x}. {y} has lovely manners."], ['a', "{y} has lovely everything."]]],
      quarrel: [[['a', "{x} and {y} were at it again."], ['b', "At {place}? In front of everyone?"], ['a', "In front of the waiters, which is worse."]],
        [['a', "Is everything all right with {x} and {y}?"], ['b', "Define all right."], ['a', "Not shouting at {place}."], ['b', "Then no."]]],
      reconcile: [[['a', "{x} and {y} made up, did you hear?"], ['b', "Of course they did. They always do."], ['a', "It's very romantic. It's very exhausting."]]],
      fallout: [[['a', "Don't put {x} and {y} at the same table."], ['b', "Why, what happened?"], ['a', "Something at {place}. Nobody will say what."]],
        [['a', "{x} isn't speaking to {y}."], ['b', "Since when?"], ['a', "Since {y} opened {yHis} mouth, I imagine."]]],
      makeup: [[['a', "{x} and {y} are friends again."], ['b', "I thought they'd never speak again."], ['a', "So did they. Then somebody bought a drink."]]],
      crush: [[['a', "Have you noticed how {x} looks at {y}?"], ['b', "Everyone's noticed. Except {y}."], ['a', "It's agony. Lovely agony."]]],
      movein: [[['a', "{x} moved in with {y}."], ['b', "Already? It's been five minutes."], ['a', "Out here five minutes is a long time."], ['b', "Out here five minutes is a whole season."]]],
      rejected: [[['a', "Poor {x}."], ['b', "What happened?"], ['a', "Said something to {y}. {y} said no. Very kindly, I'm told. Which is worse."]]],
    },
    rumour: [[['a', "Did you hear? {rumour}."], ['b', "No! Who told you?"], ['a', "Everybody. Nobody. You know how it is."]],
      [['a', "Apparently {rumour}."], ['b', "I don't believe it."], ['a', "Believe it. I didn't, either."]],
      [['a', "Don't repeat this, but {rumour}."], ['b', "I would never."], ['inner', "{b} is clearly already deciding who to repeat it to."]]],
    aboutYou: [[['a', "That's {name}, isn't it? I heard {rumour}."], ['b', "Shh. {name}'s right there."], ['inner', "They both find something fascinating in their glasses."]]],
    tonight: [[['a', "Are you going to {party} tonight?"], ['b', "Everyone's going. I might go late, so it looks like I don't care."], ['a', "Very wise."]],
      [['a', "What are you wearing to {party}?"], ['b', "Something I can dance in and regret."], ['a', "The usual, then."]]],
    lastNight: [[['a', "Were you at {party} last night?"], ['b', "Was I? I think so. My shoes were."], ['a', "Everyone was. I lost an earring and a friend."]],
      [['a', "Last night at {party}. Did you see?"], ['b', "I saw everything. I remember about half."]]],
    hosted: [[['a', "{host}'s party. Were you there?"], ['b', "Of course. The food!"], ['a', "Everyone's still talking about it."]],
      [['a', "Did you get invited to {host}'s?"], ['b', "I did. I went. I'm still recovering."]]],
    coming: [[['a', "Are you going to {party}?"], ['b', "Wouldn't miss it. I've had the dress since spring."], ['a', "So have I. Let's hope it's not the same dress."]]],
  },

  // ---- scenes at a party: rivals clash, someone storms out, a confession somewhere quieter, a toast that goes wrong ----
  party: {
    nooks: { saint: 'by the fire exit, under the red light', suite_4b: 'out on the balcony', villa_sole_party: 'out on the terrace', le_bleu: 'down by the water', grand_dune_lawn: 'on the terrace steps', dots_diner: 'out by the jukebox', _: 'somewhere quieter, away from the music' },
    clash: [
      [['a', "You've got some nerve, coming tonight."], ['b', "I was invited. Were you?"], ['a', "I'm always invited."], ['b', "That's not the same thing, darling."], ['do', 'leave', 'a']],
      [['a', "Is that my dress?"], ['b', "It's a dress. You don't own a colour."], ['a', "I own THAT colour."], ['inner', "The music is very loud and somehow everyone hears it."]],
      [['b', "Oh, wonderful. You."], ['a', "Me. Enjoy it."], ['b', "I'd rather drink the ice."], ['do', 'slap'], ['inner', "A gasp goes round, then a laugh, then the music turns itself up."], ['do', 'leave', 'b']],
      [['a', "Say it to my face."], ['b', "I'll say it to anybody's face. You're a fraud, {a}."], ['do', 'emote', 'a', 'bang'], ['a', "I'm leaving. This party is beneath me."], ['do', 'leave', 'a']],
      [['a', "Everyone's looking at us."], ['b', "Everyone's looking at YOU. I'm just standing here."], ['a', "That's what you always do. Just stand there, while I take the blame."], ['do', 'leave', 'a']],
    ],
    confess: {
      open: [[['a', "Can I talk to you? Not here. Out here."], ['b', "What's wrong?"], ['a', "Nothing's wrong. That's the problem."]],
        [['a', "I have to tell you something before I lose my nerve."], ['b', "You're shaking."], ['a', "I've been shaking all summer. It's you. It's been you."]],
        [['a', "I wasn't going to say anything. Not tonight. Not ever."], ['b', "But?"], ['a', "But you're wearing that, and I've had two drinks, and I'm in love with you."]]],
      step: { title: 'Away from the music', text: "{a} has just told {b}. {b} hasn't answered yet. Nobody has seen you.", nod: "Catch {b}'s eye. Nod, very slightly", stay: 'Stay out of it', cut: "Cut in. You can't let this happen" },
      yes: [[['b', "Oh, thank God. I thought it was just me."], ['do', 'kiss'], ['inner', "The music goes on without them. Neither of them notices."]],
        [['b', "Took you long enough."], ['a', "You knew?"], ['b', "Everyone knew. Come here."], ['do', 'kiss']]],
      no: [[['b', "Oh, {a}. You're lovely. You're so lovely. I just don't..."], ['a', "No. It's fine. Of course. I'm going to... I'll get a drink."], ['do', 'emote', 'a', 'tear'], ['do', 'leave', 'a']],
        [['b', "I can't. I'm sorry. I'm so sorry."], ['a', "Don't be. I'm glad I said it. I'm going to go home now."], ['do', 'leave', 'a']]],
      cut: [[['b', "Oh! {name}. Hi. We were just..."], ['a', "Nothing. We were doing nothing. Excuse me."], ['do', 'emote', 'a', 'tear'], ['do', 'leave', 'a']]],
      inner: ["Out {nook}, two people, one confession. The party goes on, not knowing.", "You weren't meant to see that. You're glad you did."],
    },
    toast: {
      raise: ["Everyone! Everyone. A toast!", "Glasses up! I want to say something!", "Shh! Shh. A toast. A short one. Ish."],
      barb: ["To {b}, who looks wonderful tonight. Who wouldn't, with someone else's taste and someone else's money?", "To {b}! The only person here who's been to every party this summer and never once been invited.", "To {b}, who taught me everything I know about lying. Cheers, darling. You were wonderful at it.", "To {b} and whoever {bHe}'s pretending to be this week!"],
      inner: ["Forty glasses stop halfway to forty mouths.", "The band stops. Somewhere, a fork hits the floor."],
      step: { title: 'The toast', text: "Everyone is looking at {b}. {b} is looking at {a}. Nobody is breathing.", save: 'Raise your own glass and save it', laugh: 'Laugh, as if it were a joke', steer: 'Take {a} by the arm and steer {aHim} away' },
      saved: ["To {b}, who is a better sport than any of us! And to the night!", "And to {b}, who'll forgive {a} by morning, because {bHe}'s far too good for this lot!"],
      savedInner: ["The room laughs, the music comes back, and somehow it's a party again. People will remember you saved it.", "A beat, a cheer, glasses clink. You've just turned a disaster into an anecdote."],
      failInner: ["Your glass goes up. Nobody else's does.", "It's a good try. It isn't enough."],
      laughInner: ["A few people laugh with you. It makes it worse, or better. Nobody can tell."],
      steerInner: ["You steer {a} toward the bar, talking about nothing. Behind you, the room breathes out."],
      react: ["How dare you.", "Enjoy your party.", "I'm leaving."],
    },
  },

  // what they remember: lines.memory kinds added here ({name}, {place}, {when}, {other})
  memory: {
    advice_good: ["You gave me good advice {when}, about {other}. I haven't forgotten.", "Still the best advice anyone's given me this {when}."],
    advice_bad: ["I'm still not sure about that advice you gave me, about {other}.", "I took your advice about {other} once. Once."],
    comforted: ["You sat with me {when}, at {place}. When I needed someone. I remember that.", "You found me {when}, when I was a mess. Thank you, still."],
    calmed: ["You stopped a very stupid fight {when}. Thank you for that.", "{when}, at {place}: you were the only grown-up there."],
    visited: ["Thank you for the tea {when}. I needed it more than I let on."],
    saved_toast: ["You saved that toast {when}. People still talk about it.", "Everyone remembers the toast. Everyone remembers you saving it."],
  },
};
