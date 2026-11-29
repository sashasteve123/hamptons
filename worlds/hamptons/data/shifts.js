// PURPOSE (world.shifts): the work itself, a light little game when you play someone with a job. Read by engine/sim/shifts.js
// (G.shifts), played in engine/ui/play/shifts.js; see SCHEMA.md, "shifts.js".
// A job: `n` (its name on the Now card), `who` and `duties` ('<person>:<duty id>' in own.js: when and where), or `roles` and
// `places` (someone in the town at their own work), `look` (the backdrop: atelier, pool, shop, studio, office, booth, barre,
// field, dining, screens, deal), `skill`, `boss` (whose standing it moves, unless the duty names `with`), `mins` (time it takes),
// `pay` (a role's day; a duty's own pay is used otherwise), `payK` (how much of it rides on how it went), `rep` (the town's view
// when it was lovely), `phases`: each `{ type: choose | timing | spot | ticker, n (its title), help, ... }`: choose has `rounds`
// ({ who, ask, opts: [[words, how right 0..1, a colour swatch]] }) and `pick` (how many), timing has `kind` (hem, beat, count,
// swing, line), `hits`, `speed`, `zone`, `great`/`good`/`miss`; spot has `kind` (swim or a crowd), `n`, `secs`, `window`; ticker
// has `secs`. Then `end` (a line by band: lovely, good, gentle), `say` (the boss, by band), `diary` (by band).
// No Sloane, no pets, no weddings; real money.
export default {
  bands: { lovely: 'Beautifully done', good: 'A good day\'s work', gentle: 'Not your best' },
  words: { now: '{n}', nowSub: 'Until {time} · play it, or let it pass', begin: 'Begin', hint: '{n}', skip: 'Let the hours pass', done: 'Lovely',
    bonus: '{money} for the work', docked: '{money} docked', warmer: '{who} · pleased', cooler: '{who} · not pleased', little: 'a little better', levelUp: 'better ✦',
    end: { lovely: ['Everything went right. It almost never does.'], good: ['A good day\'s work.'], gentle: ['Some days the work wins.'] },
    diary: { lovely: ['Work went beautifully today.'], good: ['A good day\'s work.'], gentle: ['Work was hard today. Tomorrow.'] } },
  // a job you can take (world.venues.jobs) whose shift is one of these games (work.js still pays it by rank and by how it went)
  work: { bookshop_clerk: 'till', law_junior: 'brief' },
  game: { best: 'Perfect', fine: 'That will do', poor: 'Hmm', slow: 'Too slow', great: 'Lovely', good: 'Good', miss: 'Not quite', got: 'Got them', fine2: 'They\'re fine', late: 'Too late', buy: 'Bought' },
  jobs: {
    fitting: { n: 'Fittings at the atelier', who: ['celeste'], duties: ['celeste:atelier'], look: 'atelier', skill: 'style', boss: 'bianca', mins: 90, rep: { glam: .6 },
      phases: [
        { type: 'choose', n: 'The fabric', help: 'What each client asks for, and what she means. Choose the cloth.', pick: 3, secs: 14, rounds: [
          { who: 'Bianca Vanderhalte', ask: 'The Benefit. I want to look expensive and not try. Nothing young. Nothing that rustles.', opts: [['Duchess satin, oyster', 1, '#efe6d6'], ['Pink gingham, pressed', .1, '#f6d8dc'], ['Silk taffeta, emerald', .5, '#1f6a56'], ['Tulle, lots of it', .15, '#fbe9f0']] },
          { who: 'Tessa Vanderhalte', ask: 'Something for lunch at the club that my mother-in-law can\'t find fault with. She will try.', opts: [['Navy linen, a shirtwaist', 1, '#27344f'], ['Gold lamé', .1, '#d8b04a'], ['Ivory crêpe, very plain', .6, '#f6f0e4'], ['Leopard chiffon', .05, '#c9944a']] },
          { who: 'Poppy Sinclair', ask: 'Piper and I are going as each other to the White Party. It has to be white. It has to be funny.', opts: [['White piqué, two of them, mismatched collars', 1, '#fbf8f0'], ['Black velvet', .05, '#17151a'], ['White organza, identical', .5, '#ffffff'], ['Cream wool', .3, '#efe7da']] },
          { who: 'Cordelia Wynn', ask: 'I\'ll be thirty-nine on Saturday. Again. Make me look thirty-nine. Generously.', opts: [['Silk jersey, coral, cut on the bias', 1, '#e87a6a'], ['Stiff brocade', .3, '#8a6a3a'], ['A sailor collar', .1, '#f7f3ec'], ['Chiffon, peach, with a cape', .6, '#f6c8a8']] },
          { who: 'Lacey Dunn', ask: 'I can\'t afford you. I know. I just want to know what you\'d use, for the dress I\'m copying. Please.', opts: [['Cotton lawn, the right weight, and where to find it cheap', 1, '#f2ebe0'], ['Silk, obviously, at forty dollars a yard', .2, '#e6d6f0'], ['Polyester, nobody will know', .1, '#d8d4cc'], ['Linen, if she\'s patient with the creases', .6, '#e8dcc8']] } ] },
        { type: 'timing', n: 'Pin the hem', kind: 'hem', help: 'The needle runs along the hem. Pin it where the chalk is: tap, click or Space.', hits: 7, speed: .9, zone: .12, great: 'Invisible', good: 'Straight', miss: 'Crooked' } ],
      end: { lovely: ['Three fittings, three women who\'ll be talked about for the right reasons.'], good: ['The fittings went well. One hem will need another look.'], gentle: ['A hem that wandered, a client who noticed. Tomorrow, again.'] },
      say: { lovely: ['Celeste. This is the dress. I\'m telling everyone.'], good: ['Very nice. Yes. Very nice.'], gentle: ['Is it meant to pucker there? I\'m only asking.'] },
      diary: { lovely: ['The fittings. Every hem invisible, every client in love with herself. My name on all of it.'], good: ['Three fittings. Good ones. My fingers ache.'], gentle: ['A hem went crooked and Bianca saw it. I\'ll unpick it tonight. Twice.'] } },
    guard: { n: 'The lifeguard chair', who: ['remy'], duties: ['remy:guard'], look: 'pool', skill: 'swimming', boss: 'dianev', mins: 120, rep: { heart: .4 },
      phases: [
        { type: 'spot', n: 'Watch the water', kind: 'swim', help: 'Keep your eyes on the water. Someone in trouble puts their arms up: tap them, quickly. Don\'t blow the whistle at people who are fine.', count: 8, secs: 28, window: 2.4, great: 'Whistle!', fine: 'Just waving' },
        { type: 'timing', n: 'The rescue', kind: 'line', help: 'Swim out: a stroke as the marker crosses the gold. Space, a click or a tap.', hits: 6, speed: 1.1, zone: .16, great: 'Strong stroke', good: 'Keep going', miss: 'Swallowed water' } ],
      end: { lovely: ['Nobody so much as got water up their nose. One little boy\'s mother hugged you.'], good: ['A long shift in the chair. Everyone went home dry.'], gentle: ['You were slow on the whistle once. Nobody came to harm. You\'ll think about it tonight anyway.'] },
      say: { lovely: ['Best eyes on the club, Remy. I mean it.'], good: ['Good shift. Nobody drowned. That\'s the job.'], gentle: ['You were miles away for a minute there. Stay with the water.'] },
      diary: { lovely: ['Pulled a kid out of the deep end before he even knew he was in trouble. Diane said best eyes on the club.'], good: ['Six hours in the chair. Sunburn on one shoulder. Everybody safe.'], gentle: ['I looked away for a second. Just a second. Nothing happened. I keep seeing it anyway.'] } },
    till: { n: 'The bookshop till', who: ['luke'], duties: ['luke:shop'], roles: ['shopkeeper'], places: ['bookshop'], look: 'shop', skill: 'charm', boss: 'ambrose', mins: 90, pay: 60,
      phases: [{ type: 'choose', n: 'Recommendations', help: 'They tell you what they want. You know what they need. Choose the book.', pick: 4, secs: 15, rounds: [
        { who: 'A woman in tennis whites', ask: 'Something for the beach. Something I won\'t be embarrassed to be seen holding.', opts: [['Tender Is the Night', 1, '#2f4a6a'], ['A thousand-page history of the Hapsburgs', .2, '#5a3a2a'], ['The latest thriller, airport size', .5, '#c9a05a'], ['A poetry pamphlet, stapled', .3, '#e6d6c0']] },
        { who: 'Margaret Vanderhalte', ask: 'My grandson has stopped reading. He is twenty-six. Find me something that will shame him into it.', opts: [['The Great Gatsby, a good edition', 1, '#1f2e52'], ['A self-help book about ambition', .3, '#e0566a'], ['Moby-Dick', .5, '#3d6a8a'], ['A cookbook', .1, '#c9944a']] },
        { who: 'Dev Malhotra', ask: 'I have a long flight and no patience. Something that moves.', opts: [['The Count of Monte Cristo', 1, '#7a2f3a'], ['Ulysses', .2, '#4a3a6a'], ['A biography of a banker', .5, '#3f6a4a'], ['A book of crosswords', .3, '#f6efe0']] },
        { who: 'A girl with sand in her hair', ask: 'Something sad. But not sad sad. Sad and then the sun comes out.', opts: [['I Capture the Castle', 1, '#e8b8b8'], ['A war novel', .2, '#5a5a4a'], ['Little Women', .7, '#c46e80'], ['A thesaurus', .05, '#8a8a90']] },
        { who: 'Charlie Ashby', ask: 'A gift for my mother. She has read everything. She has opinions about all of it.', opts: [['A first edition of Edith Wharton, in tissue', 1, '#c9a05a'], ['A bestseller with a ribbon on it', .3, '#e0566a'], ['Rilke, the letters', .6, '#e6d6c0'], ['A gift card', .05, '#f6f2ea']] },
        { who: 'Max Delacroix', ask: 'Darling. I need a book to be seen reading at Le Bleu. Something that says deep, but sexy.', opts: [['Bonjour Tristesse', 1, '#f2c34a'], ['A tax guide', .05, '#d8d4cc'], ['Camus, The Stranger', .7, '#e6e2da'], ['A field guide to shorebirds', .3, '#6aa25a']] } ] }],
      end: { lovely: ['Every customer left with exactly the right book, and two came back to say so.'], good: ['A steady afternoon at the till. The shelves are lighter.'], gentle: ['You sold a thriller to someone who wanted poetry. They\'ll be back, scowling.'] },
      say: { lovely: ['You\'ve the gift, my boy. Matching people to books. Rarer than you think.'], good: ['Good day at the till. Leave the poetry section alone.'], gentle: ['We don\'t sell people what they ask for. We sell them what they need. Think about it.'] },
      diary: { lovely: ['Sold Bonjour Tristesse to Max Delacroix. Ambrose says I have the gift. I wrote it down so I\'d believe it.'], good: ['A day at the till. Sold six books. Read forty pages under the counter.'], gentle: ['Ambrose gave me the look. The one over the glasses.'] } },
    casting: { n: 'Castings at the model house', who: ['coco', 'saskia', 'alix'], duties: ['coco:casting', 'saskia:shoot', 'alix:shoot'], look: 'studio', skill: 'modelling', boss: 'anton', mins: 90, rep: { glam: .8 },
      phases: [
        { type: 'choose', n: 'The call', help: 'The photographer calls a mood. Give it to him.', pick: 3, secs: 10, rounds: [
          { who: 'Anton', ask: 'Give me the last day of summer. Not sad. Nostalgic. You\'re already missing it.', opts: [['Chin down, eyes to the window, half a smile', 1], ['A big laugh, head thrown back', .4], ['Hands on hips, glare', .15], ['Eyes shut, asleep', .3]] },
          { who: 'Anton', ask: 'You\'ve just been told a secret about someone in this room.', opts: [['A sideways look, lips pressed together', 1], ['Wide eyes, mouth open', .5], ['A yawn', .05], ['Arms folded, bored', .3]] },
          { who: 'Anton', ask: 'You own the yacht. You don\'t like the yacht.', opts: [['One shoulder down, sunglasses pushed up, unimpressed', 1], ['Waving at the camera', .1], ['Clutching the rail, seasick', .3], ['A salute', .2]] },
          { who: 'Anton', ask: 'Linen. Bare feet. You\'re walking away from someone who doesn\'t deserve you.', opts: [['Mid-stride, a glance back over the shoulder', 1], ['Standing still, facing him', .3], ['Running', .4], ['Sitting cross-legged', .15]] } ] },
        { type: 'timing', n: 'The light', kind: 'line', help: 'Hold it for the flash: tap as the marker crosses the gold.', hits: 5, speed: 1.2, zone: .12, great: 'Click. Perfect', good: 'Click', miss: 'Blinked' } ],
      end: { lovely: ['The contact sheet was all keepers. Anton circled six in red.'], good: ['A good casting. A callback, maybe.'], gentle: ['You blinked on the best frame. Anton sighed the sigh.'] },
      say: { lovely: ['That. That is why I put up with you.'], good: ['Good. Not great. Good.'], gentle: ['Again tomorrow. Bring your face this time.'] },
      diary: { lovely: ['Anton circled six frames in red. Six! The light loved me today.'], good: ['A casting. Fine. Maybe a callback.'], gentle: ['Blinked on the good frame. Anton did the sigh. I hate the sigh.'] } },
    brief: { n: 'The brief for Mr Ellery', who: ['harper'], duties: ['harper:clerk'], look: 'office', skill: 'writing', mins: 120, rep: { reliable: .4 },
      phases: [{ type: 'choose', n: 'The argument', help: 'A boundary dispute over a strip of dune. Choose the stronger line for each point.', pick: 4, secs: 16, rounds: [
        { who: 'The question', ask: 'The Ashbys say the strip of dune is theirs by a deed from 1921. The Pruitts have mown it for forty years.', opts: [['Adverse possession: forty years of open, continuous use', 1], ['Argue the deed is forged', .2], ['Concede the strip and ask for costs', .3], ['Say nobody really owns the dunes', .1]] },
        { who: 'The evidence', ask: 'What proves the mowing?', opts: [['Dated photographs and Dot Pruitt\'s receipts for a mower', 1], ['Dot\'s word for it', .4], ['A survey from last week', .5], ['The grass itself', .1]] },
        { who: 'The other side', ask: 'They\'ll say the Pruitts only had permission, so it wasn\'t adverse.', opts: [['No permission was ever written or asked for: cite the silence', 1], ['Say permission doesn\'t matter', .2], ['Ignore it', .1], ['Ask for an adjournment', .4]] },
        { who: 'The remedy', ask: 'What do you ask the court for?', opts: [['Quiet title to the strip, and a survey at their cost', 1], ['Damages for emotional distress', .2], ['An apology', .1], ['Shared use, with a fence', .6]] },
        { who: 'The close', ask: 'Your last paragraph. Mr Ellery likes them short.', opts: [['Three sentences: the use, the time, the law', 1], ['A page on the history of Long Island', .2], ['A quote from Robert Frost about fences', .5], ['An exclamation mark', .05]] } ] }],
      end: { lovely: ['Mr Ellery read it twice and changed nothing, which has never happened.'], good: ['A tidy brief. Two red marks, both fair.'], gentle: ['Mr Ellery returned it with more red ink than black.'] },
      diary: { lovely: ['Mr Ellery changed NOTHING. I\'m writing that in capitals because it deserves capitals.'], good: ['The brief. Two red marks. Fair ones. I hate that they\'re fair.'], gentle: ['Red ink everywhere. Started again at four. Will finish at midnight.'] } },
    djset: { n: 'The set at Saint', who: ['max'], duties: ['max:saint'], look: 'booth', boss: 'dex', mins: 60, rep: { wild: .5, glam: .4 },
      phases: [
        { type: 'timing', n: 'Beatmatch', kind: 'beat', help: 'Bring the next record in on the beat: tap as the marker hits the gold.', hits: 8, speed: 1.35, zone: .11, great: 'Locked in', good: 'Close', miss: 'Trainwreck' },
        { type: 'choose', n: 'Read the room', help: 'The floor tells you what it wants. Pick the next record.', pick: 2, secs: 10, rounds: [
          { who: 'The floor', ask: 'It\'s one in the morning and everyone is in love with everyone.', opts: [['Something with strings, and a slow build', 1], ['A novelty song about a lobster', .1], ['The hardest record in the crate', .4], ['Silence, for effect', .2]] },
          { who: 'The floor', ask: 'The heiresses have arrived and want to be looked at.', opts: [['Disco. Gold lamé disco.', 1], ['A sad folk song', .2], ['Something nobody knows', .5], ['A Sousa march', .05]] },
          { who: 'The floor', ask: 'Half past three. The ones left are the ones who mean it.', opts: [['The record you\'ve been saving all night', 1], ['The same song again', .3], ['The lights up', .1], ['A ballad, for the couples', .6]] } ] } ],
      end: { lovely: ['The floor didn\'t empty once. At four they were still asking for one more.'], good: ['A good set. Two great moments, one wobble.'], gentle: ['One trainwreck mix, loud enough to hear across the room. You played through it.'] },
      say: { lovely: ['Man. MAN. That third record. Where\'d you find that?'], good: ['Solid set, Max.'], gentle: ['You okay, man? That mix was rough.'] },
      diary: { lovely: ['The floor never emptied. Not once. I could feel it through the decks.'], good: ['A good set. The lobster song stayed in the crate where it belongs.'], gentle: ['Trainwrecked the third mix. Everybody heard. I smiled like I meant it.'] } },
    trade: { n: 'The markets at six', who: ['jules'], duties: ['jules:trade'], look: 'screens', skill: 'business', mins: 120,
      phases: [{ type: 'ticker', n: 'The morning\'s trades', help: 'Buy low (B, or the left half), sell high (S, or the right half). The gap is what you make.', secs: 32 }],
      end: { lovely: ['You read the morning like a letter. The account is fatter for it.'], good: ['A decent morning. Up, modestly.'], gentle: ['You sold too soon and bought too late. It happens. It happened.'] },
      diary: { lovely: ['The markets did exactly what I told them. I may frame this morning.'], good: ['Up a little. Coffee, then sleep.'], gentle: ['The market and I disagreed. The market won.'] } },
    barre: { n: 'Class at the barre', who: ['isla', 'tatiana'], duties: ['isla:barre', 'tatiana:class'], look: 'barre', skill: 'dancing', mins: 120, rep: { reliable: .3 },
      phases: [{ type: 'timing', n: 'Pliés, tendus, the count', kind: 'count', help: 'Rise on the count: tap as the marker reaches the gold.', hits: 8, speed: 1, zone: .12, great: 'And one', good: 'Good', miss: 'Late' }],
      end: { lovely: ['Every count clean. Even Madame said nothing, which is a compliment.'], good: ['A good class. Your calves will tell you about it later.'], gentle: ['Late on the count, twice. The mirror saw.'] },
      diary: { lovely: ['Every count clean. Nobody said anything, which is how you know.'], good: ['Class. Feet aching. Good aching.'], gentle: ['Late on the count. Twice. I watched myself be late in the mirror.'] } },
    polo: { n: 'Stick and ball at the field', who: ['charlie'], duties: ['charlie:polo'], look: 'field', skill: 'fitness', boss: 'nick', mins: 90, rep: { glam: .3 },
      phases: [{ type: 'timing', n: 'The near-side swing', kind: 'swing', help: 'The ball comes across. Swing as it reaches the mallet: tap, click or Space.', hits: 6, speed: 1.25, zone: .13, great: 'Clean through', good: 'A touch', miss: 'Fresh air' }],
      end: { lovely: ['Six clean hits. The pony was pleased with you, and you with the pony.'], good: ['A good practice. Two you\'d rather forget.'], gentle: ['More fresh air than ball today.'] },
      say: { lovely: ['That\'s an Ashby swing. Your grandfather\'s, exactly.'], good: ['Not bad, Charles. Keep your eye on it.'], gentle: ['The ball is the round thing, old boy.'] },
      diary: { lovely: ['Six clean hits. Uncle Nick said it was Grandfather\'s swing. I had to look away for a moment.'], good: ['Stick and ball. Decent. My shoulder will complain.'], gentle: ['Missed more than I hit. Nick was amused. I was not.'] } },
    deals: { n: 'The morning\'s calls', who: ['dev', 'grant', 'charlie'], duties: ['dev:desk', 'grant:calls', 'charlie:figures'], look: 'deal', skill: 'business', mins: 120, payRange: [-400, 1800], rep: { reliable: .3 },
      phases: [{ type: 'choose', n: 'The deal', help: 'Someone on the other end of the line wants something. Choose how to play it.', pick: 4, secs: 14, rounds: [
        { who: 'A seller in the city', ask: 'Their asking price is high and they know you want it.', opts: [['Silence. Let them fill it.', 1], ['Agree at once', .2], ['Insult the property', .3], ['Offer half and hang up', .5]] },
        { who: 'A partner, nervous', ask: 'He wants out of the deal, today, at any price.', opts: [['Buy him out, fairly, and let him keep his dignity', 1], ['Buy him out at a steal', .5], ['Talk him into staying', .4], ['Tell him he\'s a coward', .1]] },
        { who: 'The bank', ask: 'They want more security on the loan.', opts: [['Offer a guarantee you can afford to lose', 1], ['Threaten to move the account', .5], ['Offer the house', .2], ['Ignore the letter', .05]] },
        { who: 'A rival, smooth', ask: 'He\'s offering to split the opportunity, sixty-forty, his way.', opts: [['Counter at fifty-fifty with a clause he\'ll miss', 1], ['Accept, to keep the peace', .3], ['Walk away', .5], ['Tell everyone what he offered', .2]] },
        { who: 'Your own lawyer', ask: 'The contract has a clause nobody has read. Including you.', opts: [['Read it. Every word. Twice.', 1], ['Sign it, it\'s fine', .1], ['Have someone else read it', .6], ['Strike it out without reading', .3]] } ] }],
      end: { lovely: ['Four calls, four wins, and nobody felt beaten. That\'s the trick.'], good: ['A productive morning. Money moved the right way.'], gentle: ['One call got away from you. It will cost something.'] },
      diary: { lovely: ['Four calls, four wins. Nobody felt beaten. That\'s the art.'], good: ['A good morning on the telephone. The numbers agree.'], gentle: ['Lost one on the telephone. I keep replaying it.'] } },
    hosting: { n: 'Dinner with Grant', who: ['lola'], duties: ['lola:dinner'], look: 'dining', skill: 'charm', mins: 90, rep: { glam: .4 },
      phases: [
        { type: 'choose', n: 'The conversation', help: 'Grant\'s guests, one by one. Steer the talk where it will please.', pick: 3, secs: 14, rounds: [
          { who: 'A banker from the city', ask: 'He talks about rates. He has talked about rates for twenty minutes.', opts: [['Ask him what he\'d do if he didn\'t do this', 1], ['Agree about rates', .4], ['Yawn, prettily', .1], ['Change the subject to yourself', .3]] },
          { who: 'His wife, who hasn\'t spoken', ask: 'She is turning her glass and looking at the door.', opts: [['Ask about her garden, and listen', 1], ['Compliment her dress', .6], ['Ignore her, everyone else does', .05], ['Ask why she\'s quiet', .2]] },
          { who: 'Grant, watching you', ask: 'He catches your eye across the candles and lifts his glass a quarter of an inch.', opts: [['Lift yours back. Exactly a quarter of an inch.', 1], ['Wink', .4], ['Look away', .3], ['Say "What?" out loud', .1]] },
          { who: 'An old man who knew Grant\'s father', ask: 'He tells a story about Grant at twelve. Grant is not enjoying it.', opts: [['Laugh, then rescue Grant with a better story', 1], ['Ask for more details', .2], ['Laugh until he stops', .5], ['Tell him to stop', .3]] } ] },
        { type: 'timing', n: 'Pour the wine', kind: 'line', help: 'Pour to the line: tap as the marker reaches the gold.', hits: 4, speed: .9, zone: .14, great: 'Just so', good: 'Fine', miss: 'A drop on the cloth' } ],
      end: { lovely: ['Every guest went home feeling clever. Grant kissed your hand in the hall.'], good: ['A good dinner. Nobody noticed the wine on the cloth.'], gentle: ['A long dinner. A silence that went on a beat too long.'] },
      say: { lovely: ['You were wonderful tonight. I don\'t say that lightly. I don\'t say anything lightly.'], good: ['A good evening. Thank you.'], gentle: ['Long evening. Never mind.'] },
      diary: { lovely: ['Grant kissed my hand in the hall. In front of the help. Write it down, honey.'], good: ['Dinner for eight. Nobody saw me count the forks.'], gentle: ['A silence at dinner that went on and on. I filled it badly.'] } },
    florist: { n: 'The flower shop counter', roles: ['shopkeeper'], places: ['florist'], look: 'shop', skill: 'style', mins: 90, pay: 70,
      phases: [{ type: 'choose', n: 'What they need', help: 'They say what it\'s for. Choose the flowers.', pick: 4, secs: 14, rounds: [
        { who: 'A young man, nervous', ask: 'I said something stupid. I need to say sorry without saying it.', opts: [['Sweet peas, a loose bunch', 1, '#e6b8d8'], ['Red roses, two dozen', .3, '#b0242e'], ['Lilies', .2, '#f6f2ea'], ['A cactus', .05, '#6aa25a']] },
        { who: 'Margaret Vanderhalte\'s housekeeper', ask: 'For the hall table at Grand Dune. Nothing that drops.', opts: [['White hydrangeas, cut short', 1, '#f2f4f8'], ['Poppies', .1, '#e0566a'], ['Peonies, open', .3, '#f6c8d8'], ['Delphiniums, tall', .6, '#5a7ac8']] },
        { who: 'A woman in black', ask: 'For a grave. My sister\'s. She liked yellow.', opts: [['Yellow roses, simply tied', 1, '#f2d040'], ['Sunflowers, a big armful', .6, '#e8b830'], ['Carnations, dyed', .2, '#f2a0c0'], ['Nothing yellow, it\'s too cheerful', .1, '#8a6a8a']] },
        { who: 'A girl in a sundress', ask: 'For my mother, who says she doesn\'t like flowers.', opts: [['Herbs, rosemary and lavender, that she can cook with', 1, '#8a9ac8'], ['Orchids in a pot', .5, '#d8a8e8'], ['Gerberas', .3, '#f28a4a'], ['Nothing, she said so', .05, '#d8d4cc']] } ] }],
      end: { lovely: ['Every bunch went out the door as if it had been grown for whoever took it.'], good: ['A good morning at the counter.'], gentle: ['A sorry bouquet that said the wrong thing. They\'ll be back.'] },
      diary: { lovely: ['Every bunch right. The shop smelled of sweet peas all day.'], good: ['A good morning among the buckets.'], gentle: ['Sold lilies to the wrong person. You can always tell, after.'] } },
  },
};
