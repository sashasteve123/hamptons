# The engine

World-agnostic. A world pack (`worlds/<name>/world.js`) hands `startGame(world, mount)` everything it
needs as data; nothing in here may name a Hamptons place or person.

## Units and time

- 1 tile = 16 world units (`TS`). The view is 225 units tall, wider or narrower with the screen;
  outdoors zooms 1.18x, interiors 1.45x. Rendering is 3 device pixels per unit (`R`).
- `state.time` is minutes since the start. `clock` (core/time.js) gives day, weekday, season (7 days
  each by default), sun times per season, darkness, and the colour grade for the hour.
- A day lasts 20/30/45/60 real minutes (Settings). Skips (sleep, waiting, cheats) call `settle()`, so
  everyone is already where the hours took them.

## Scenes

- The outdoor map is built from `world.map`: ground ops (`rect`, `ellipse`, `path`, `wavy`),
  buildings (styles in render/buildings.js), props (render/props.js), scatter, spots, zones, labels.
- Interiors come from `world.homes`: an ASCII layout (usually from `plan()`), a legend, furniture
  (render/furniture.js), wall decor, exits (capital letters) and `links` (stairs, lifts).
- `linkScenes` joins scenes through doors; `routeScenes` finds the doors between two scenes; `findPath`
  is A* inside one.

## People

- `buildPeople` makes core characters and background characters (role kits for wardrobe and routine;
  `world.routineVariety` spreads a role's day across alternatives so a crowd isn't a flock).
- `makeLife`: each person's goal comes from a plan (if any) or their routine; `spotFor` finds a free
  spot at the place (or free floor in the same room when the spots are full). On screen they walk; off
  screen they travel in a moment.
- `occasionFor` decides what to dress for (beach places win over the act); `outfitFor` picks from the
  wardrobe, falling back sensibly (no beach outfit: swimwear, then day clothes), and among what fits prefers what is made for
  the place, the act and the weather (see WARDROBE below).
- `makeDrawer` draws restyled sprites: stand/walk, sit, lie (face up, along the towel), sleep (head on
  the pillow), swim (head and shoulders, ripples), dance.
- **The sheet** (`restyle.js` `dressSheet`, baked once per person and outfit, cached): every cell is the painted head over
  a body drawn by `dress.js` `drawBody`. Cells: each painted frame (`stand:*`, `stand+eve:*`, `sit:back:0`; a back step and
  the painted front/side sit share another cell, `f.alias`), the walk `gait:<dir>:<k>` (12 per direction, the body rising
  and falling, the head with it), `seat:<dir>` (on a chair, legs and all, hands in the lap), `ground:<dir>` (on the ground:
  a blanket, the sand), `hold:<dir>` and `seathold:<dir>` (one hand up: a glass, a cup, a book, flowers, the phone), `fold:<dir>` (arms folded: cross; front and side). `f.hand`
  is where the drawn hand is, and `inHand` puts what they hold there. Cells are 12px taller than the painting (the foot
  stepping toward you lands lower). **Baked a cell at a time** (`bakeSteps`, a generator): first every cell but the walk,
  then the sheet can be drawn (`restyle.sheet(src, col, { pri, dir, now })` returns what is ready, or null), then the walk one
  way of facing at a time, the way they are walking first (`sheet._gait[dir]`; until then the painted steps). `pump(ms)` does
  a few ms of it each frame, nearest people first; the first frame somewhere new (or after hours go by: `G._bakeNext`, set by
  `arrived()` and `settle()`), which is behind the fade, bakes everyone in view at once (`now`), and a figure drawn outside
  the frame loop (tools, tests) is baked at once too. `walkSheet` still bakes a whole sheet at once. The cache keeps the 120
  last drawn. Each cell is drawn in a cell-sized canvas and laid into the sheet (body, painted head, hair in front).
- **Seated** (`seat:*`, `ground:*`): the cell's anchor is the floor under the hips, at .74 of the standing height in profile
  and `SEAT_FB` (.66) from the front or behind (.52 on the ground), so a seated head is lower than a standing one. In profile
  the thighs lie level along the seat to the knees and the shins drop to the floor (an L). From the front they come toward
  you as a short lap just under the hips (10u deep), the knees, the shins shorter than life straight down into the shade under
  the seat (a dark wedge between and behind them), the feet close under the knees, the hands forward on the lap: lower and
  squarer than standing, so it reads as seated at a glance. On the ground the legs go out in front, knees a little up.
  `people.js` `seatFit` puts the hips on the seat as furniture.js draws it (`SEAT_TOP`, a sofa's from its depth); on a sofa,
  an armchair or a chaise (`DEEP`) they sink in a little and, from the front, the shins are drawn at half length (`seatShin`:
  the cell cut at the knees), so the lap is on the cushions, the feet just before the base and the arms and back frame them.
  The anchor goes where the floor under the seat really is: facing you on a chair, sofa, armchair,
  bench or stool, `SEAT_FLOOR` above the piece's front edge (the spot is the tile in front of it), centred on narrow pieces
  (`SEAT_CX`: a chair or a stool is drawn from its tile's left edge); turned away on a chair that faces up, the hips on its
  seat. At a dining table the far side sits *behind* it, facing you: sorted just after the table (`fit.z`, `p._seatZ`, read
  by game.js), so its own far chairs are behind them, and cut off at the cloth (`fit.behind`), so the table hides the lap;
  the near side sits on the near chairs with their backs to you. Both line up with the chairs the table draws (12 apart).
  Outdoors a low seat (a prop's `seatH`: café chairs, stumps, logs, beach chairs) puts the hips on it, a blanket (`seatH: 0`)
  or nothing at all to sit on means the ground. The café table's spot is on its chair, facing the table (prop `chair`),
  never in the table. `venues.js` seats a dining table's diners on its own chairs (the far ones just inside its edge).
  A place's spot named for a dining table faces it (`scene.js`: an 'eat' piece's spot is in front of it, facing up); a
  booth's id is its left bench (facing right) and its first alias the right one (facing left), on the booth, not the floor;
  a spot just in front of a bar that draws its own stools, facing up, sits on the nearest stool (`seatFit`); a chair turned
  'left' or 'right' is drawn in profile (furniture.js), and armchairs by a bar are never taken for its stools.
- **Bodies** (`drawBody`): proportions by sex (`BODY` in dress.js, refined by `look.build`), a little 3D rig projected
  front, side or back: two-bone legs (heel strike, toe-off, the knee coming through), arms swinging against them with the
  elbow bending forward, hips swaying over the standing leg; limbs shaded as cylinders lit from the upper left; shoes by
  kind; skirts, coat hems and wide trousers moved by the legs; long added hair sways (restyle.js `hairSway`) A bent limb is
  shaded thigh and shin apart (`round` with `via`), or the knee off the hip-to-ankle line leaves the leg one flat shade.
- **The neck** (`restyle.js`): the chin is found where the face narrows; the neck ends at most 5u below it (the back follows
  the front), the painting gives way to the drawn neck just under the jaw, and below the jaw nothing counts as short hair or
  mouth (painted collars and cravats are often labelled as either).
- **Who's who** (`game.js` `whoNames`, setting `names`): the cast and people you've met are named across most of a room
  (fainter further off), and everyone you know in a room is named for five seconds after you walk in; someone speaking carries their name
  on their bubble instead (CALM SCREEN: names are small and soft far off). Strangers are named only right by you. Arriving indoors, the banner
  says who is here (`whoIsHere`).

## Social

`makeSocial`: feelings `rel[a][b] = { f, r, met, kissed, dating, lovers, engaged, nights, gift }`, shown as a status in
words ("friends", "a crush", "rivals", "a secret affair ♥") plus a public tie from the relations data ("best
friends since six", "the Summer Set"). Never the designer's `note`.

Talking to someone opens one box: their greeting, chosen for who you are to each other (a first-meeting hello only when you
have never met; family, together, rivals, close, known for years, friendly, neutral, cool; talk again within the half hour and
it is a short hello, `lines.greetAgain`), then at most one more beat if it flows from it (SPEECH, `sim/voice.js` `beat`: a memory,
what they've heard about you lately, the gift they still have, your reputation, your clothes, what they want, their mood that
day; never after a question, never what a first meeting can't know), then the menu. A feature that adds to a hello asks
`G.voice.room(c)` first (the `talkMenu` hook's `c.open`), so nothing is piled on and nothing is tacked onto a reply. The menu shows the three or four choices that fit this person and moment first,
then **More…** with the rest in groups (TALK below); everything here is still there:
- **Chat**: their own line, or a back-and-forth from `lines.topics`, chosen by place, hour, weather and how
  you stand.
- **Ask about their life**, **Compliment them**.
- **Gossip…**: ask for the latest, or talk about someone. That costs them a little regard for the person,
  and the person may hear who said it.
- **Give a gift**, **Buy them a drink** (at a bar), **Ask them to dance** (at the party), **Make a plan**.
- **Come along with me / Part ways**: they follow you through every door, up to three at a time.
- **Romance…**: flirt (a menu of small moves), a walk together, hold hands, kiss, ask them on a date, "are we...?",
  "I love you", a secret meeting, stay the night, end it. Nobody proposes (see ROMANCE below).
- **Quarrel…**: argue, insult, apologise, throw your drink.
- **Mention Sloane**, **Play as** (core cast), **Goodbye**.

An affair noticed by someone in the room becomes a rumour, and the partner cools. People standing together
talk to each other in back-and-forth bubbles drawn from the same topics. `social.sensible(text, who, { places: false })`
checks only the hour, weather, season and weekday (a venue's own words: no "Are you lunching?" at nine at night, no "on
Saturday" on a Saturday, `lines.nature.sense.weekdays`). A note that signs itself ("— G.H.", "Yours, Charlie") keeps its
own signature: `G.notes.deliver` drops the second one the sender's code adds.

## Needs, things, the kitchen, the map

- **Who lives where**: houses are known by who lives in them (`G.household(sceneId)`: a family sharing a surname is
  "The Harts", otherwise first names, then "& N more"), on the map pins, in the "Where to?" list (the house name
  under it) and on the pill at the door. Venues, shops, inns and hotels keep their names (`G.isHouse`).
- **Who's where** (the map's second face): the cast as portrait pins where they are now (fanned round a shared
  door), everyone else as dots, filtered to the cast, people you know or everyone; a list grouped by where they are
  with each person's usual day (`G.usualDay`: mornings, afternoons, evenings, late, from their routine); tap
  someone to see who they live with and go to them.
- **Needs** (Uptown Downtown's four): food, fresh, sleep (energy) and joy (mood), shown under your name (click to fold).
  They drain over the day, more gently across a long skip. A soft nudge comes when one runs low (`lines.needs`). Food comes
  from shops, the fridge and cooking. Fresh comes from baths, showers, the basin and the sea. Sleep comes from beds and naps.
  `cheats.needs` stops them dropping.
- **Things offer menus.** Pressing E on a bed, sofa, vanity, closet, tub, basin, bar cart, fridge, stove, record player, piano,
  bookshelf, desk, mirror, fireplace, barre or easel lists everything you could do with it (`useMenu` in game.js; the words
  are in `lines.use`), then whatever that particular piece offers (`acts`). A bed offers a nap of one or two hours, sleep till
  morning, read in bed, lie awake and think, or change into night things. Things never pop up a card on hover; click them.
- **Cooking** (`ui/cook.js`, Golden Harbour's way): a painted, animated counter. Marble, a cream range with burners and a
  brass rail, a copper pot that bubbles and steams, an iron pan that sizzles, an oven that glows, a blue-and-white bowl,
  a plate on a linen placemat, and the open cookbook showing the recipe. What you pick up follows your hand. The larder is
  on shelves (the sea, the garden, fruit, dairy, the butcher, the pantry, the bar), and gold dots mark what the chosen
  recipe needs. You can slice, dice, chop, fill a pastry, mix, whisk, knead, boil, fry and bake; the bowl makes whatever
  `made.from` says (pastry, cookie dough, batter, meringue, vinaigrette, lemonade, guacamole, a Bellini, a mojito).
  The recipe card ticks off as things exist. Serve names the dish (the recipe, or "your own"), then you eat or drink it,
  bag it (it can be a gift) or share it. Everything is `world.cooking` (shelves, ingredients, made, recipes).
- **Map** (Uptown Downtown's): category tabs from `world.where` (Beach & sea, Food & drink, Nightlife, Shopping, Work, Homes,
  Sights & clubs), pins, everyone you've met as a coloured dot, and Where to? by category. Picking a place offers walking, your
  own wheels or a taxi, with minutes and a fare.
- **Pause** (P or the ❙❙ button) stops the clock. **Full screen** is F or ⛶. **Cheats** (`) cover time, season, weather,
  money (any amount, for anyone), needs, relationships (set friendship and romance with anyone, bring them to you, everyone
  adores you), how you feel, and going anywhere.

## Plans

Uptown Downtown's way: **what, with whom, when**. The kinds are world data (`world.plans`: place, hours, minutes,
price, season, date-worthiness, and how it goes as `friends` or `date` lines). Make one in person (Make a
plan… → what → when, answered on the spot) or from the diary (what → who → when, sent as a note and
answered later). Each plan is tagged "A date", "Maybe a date" or "As friends" from how you stand. An hour
before, a reminder. At the time they go there (your place, theirs, or the venue); when you're both there the
talk menu opens with **Our …**, which passes the time, costs what it costs, and brings you closer (a date is
seen, and talked about). If you never come, they write: "I waited for you…". People invite you too, from the
same kinds; the diary shows today by the hour (with Go), the week ahead with every night's party, and any
invitations waiting.

## Notes and the telephone

`makeNotes` (sim/notes.js): the world is timeless, so nobody carries a phone. You **write a note** to anyone
you've met (it is carried for you and always arrives): hello, come and find me (they may come), an
invitation, a love note, gossip, an apology, or a cold little note. Replies come back later in the
person's own voice; sooner if they like you, in the morning if they're asleep. To **telephone**, you need
a telephone: you must be indoors. If they're home and awake they pick up (a call has its own menu: no
kissing down the line); otherwise someone else answers and says where they are, or nobody does, and
you can leave a message. People also write to **you** on their own: invitations, love notes, the note
after a kiss, a rival's warning; at home the telephone may ring instead. Everything sits in the Notes
Journal (N): Notes, Write or call, Diary, Ambition, Skills.

## Look

Ground is painted in cached 16x16-tile chunks; everything is depth-sorted by baseline. Light: colour
grade layers per hour and season, darkness, lamps/candles/fires, sunlight through the windows (see "Light in the rooms"), lit windows and neon at
night; then a bloom and haze pass, a soft-light warmth and a vignette. Drunk sway and ghosting,
hangover pallor. The look is golden and cinematic: `clock.golden()` (0..1 in the hour before sunset) drives a
warm wash and soft sun shafts from the west; nights are a deep blue (whites go slate) and only the brights
bloom, so lamps, windows and fires carry the scene; rooms at night are amber and candlelit.

## Ambient life (`render/ambient.js`, data `world.ambient`)

Outdoors, things move that aren't anyone: gulls wheeling (with shadows), gulls on the wet sand that lift off
when someone comes close, boats under sail tacking along stretches of water (with wakes) and a motor yacht,
surfers riding the break and paddling out, kites staked in the sand, cars and bicycles on the roads (they slow
and stop for anyone in the road or a car ahead, headlights at night), butterflies over gardens by day, fireflies
on summer nights, bonfires burning after dark and a lighthouse beam sweeping round. Seasons, weather and night
thin it out. Four layers: `under` (ground and water), `items` (depth-sorted with everything), `over` (the air)
and `glow` (after the light).

Passers-by (`sim/extras.js`, data `world.ambient.crowds`) fill the outdoors with a crowd that isn't the cast:
on free towels, in the shallows, along the waterline and the sidewalks, window-shopping. They borrow the
background cast's looks and wardrobes, keep a crowd's hours and seasons, and stop for anyone in the way.
The ground is lush (`ground.js`: broad patches, a warm-cool drift, blades in three greens, wildflower drifts,
grass spilling over path edges, autumn leaves, worn roads, shade at the foot of houses); roofs are cedar
shakes (`buildings.js`), big houses get a cupola; trees, grasses and flowers sway (`view.js` SWAY); cloud
shadows drift and sun dapples under the trees (`ambient.js`).

More outdoor props live in `render/props-outdoor.js` (merged into `PROPS`): beach_bar, beach_chair, cooler,
blanket, bonfire, volley_net, surf_rack, life_ring, driftwood, windbreak, gazebo, statue, urn, garden_set,
pool_float, tennis_court, lantern, lighthouse, flower_cart, ice_cream_cart, yacht, lobster_traps, bunting,
hydrant. `tools/preview/outdoor.js` takes `&grid=1` to number the tiles when placing them.

## The summer's drama (`sim/drama.js`, data `world.drama`)

What pulls you through a season: an **opening** (a short letterboxed scene for a new game and a note for tonight, which can carry a
real plan: `note.plan`; a new game starts at `world.calendar.startDay`/`startHour` and keeps it as `state.born`, and on that first
day the post waits for the opening and then comes one at a time, `drama.postWaits()`; a NIGHTS card whose day came before the game began
is sent that first day, before its night's invitation, `G.nights.cardFirst(id)`; old saves have no `born` and are untouched);
a **calendar** of set pieces (each becomes that night's party, with an invitation the morning before, a dress code,
and beats during it: a toast, a line, the fireworks; a beat over an hour and a half gone when you arrive is skipped, and
`arriveLate` with `lateAt` gives a set piece that starts in daylight its after-dark arrival lines); **vignettes**, scenes between other people that you stumble on
(the two of them are brought to the place just out of sight, face each other and talk in bubbles while the camera
leans in; afterwards the gossip spreads, feelings change, flags are set that unlock later scenes); **whispers**,
unsigned notes on their days (the Sloane thread: they point, they never solve); **dress codes** (what you're
wearing is noticed, for better or worse); and **ambitions** (each of the cast wants something, in steps; Notes →
Ambition). `G.moment(x, y, ms, zoom)` is the camera leaning in with black bars, used by scenes, toasts, kisses and the
fireworks. People in a scene are held (`p.hold`) so their routines don't walk them off mid-line.

## People who act, rooms that fill

Idle people shift their weight; people standing near each other turn to talk (a nod, a lean); what they're doing is
in their hands (a glass, a cigarette with its smoke, a book, a sketchbook, shopping bags, now and then a phone);
sunbathers wear sunglasses; dancers move on the beat; outdoors everyone casts a sun shadow, longest early and late.
Passers-by fill the venues at their hours (`kind: 'room'` around a place's own spots, `kind: 'spots'` in its seats,
`party: placeId` only on the night it's the party), and Saint puts on a show (`world.ambient.venues`: beams, chasing
colour, a pulse on the beat, the odd strobe).

## Memory, stepping in, and feeling it

`sim/memory.js`: everything you do to or for someone is remembered (`sided_with`, `sided_against`, `kept`, `told`,
`cut_in`, `kiss`, `gift`, `stood_up`, `outfit_yes`/`outfit_no`, `came`), with where and when; when you next talk, the
strongest and most recent memory comes back in their words (`world.lines.memory`), each only a couple of times,
fading after a year or so. Watch a scene up close and you're seen seeing it: **step in** (take a side, keep it to
yourself, tell someone of your choosing, or, for a flirtation, leave them to it or cut in). It changes feelings both
ways and is remembered. `G.pair(a, b, kind, ms)` acts out a moment between two people (`hug`, `kiss`, `dance`,
`toast` with glasses raised and a clink, `slap`); `G.emote(p, kind, ms)` shows a feeling over someone's head
(`heart`, `cross`, `bang`, `dots`, `tear`, `note`). Kisses, gifts, toasts, scenes, dress codes and late slow dances
use them; people walk with a light step.

<!-- ==== SKILLS ==== -->
## Skills, and parties you throw (`sim/skills.js`, `sim/host.js`, `ui/skills.js`; data `world.skills`, `world.hosting`)

**Skills, sandbox-style.** Fourteen (cooking, mixology, charm, style, dancing, tennis, swimming, sailing, painting, piano,
writing, modelling & photography, fitness, business), 0 to 10 on a gentle curve, each person their own (the cast start
where the bible puts them; background people from their role). They grow by doing: every thing's menu passes through
`G.skillMenu(o, items)`, which marks the choices that teach (the piano, the easel, the bar cart, the closet, the
vanity, the barre, a desk, any act whose words fit) and adds the nicer ones a skill brings: improvising at the piano
(people come to listen), finishing a canvas (the gallery may sell it: a note arrives with the money), a piece for the
paper, going over the figures, your signature cocktail (mixology 5+), a round for the room, a serve or a set on the
grass court, a sail on Wind Song. Nothing is ever locked: skill makes it come out better. The kitchen teaches cooking
(drinks teach mixology) and plates better with it (a sauce, herbs, flowers, gold); talking teaches charm, and charm
makes people warm to you faster (a `talkMenu` hook); swimming and dancing teach as you do them, and E on any
dance floor at night dances (dancing 5+ draws a little crowd); fitness spares your energy. `G.skills.level(p, id)`,
`.practise(id, n, p)` (a toast when a level comes), `.set(p, id, L)`. Saved as `state.skills[personId][skillId]`.
Notes → Skills shows them; the cheats set any of them.

**Hosting.** At home, from the diary or the menu: Host a party… (what, when, who, the food: cook it yourself or caterers;
the drinks, the music, string lights, flowers, candles). Cards go out; each guest answers by note from how they feel
about you, their nature, what else they have on and your name as a host. At the hour they come, dressed for it, and
`host.steer` (before anyone's own day, in `life.decide`) puts them through the evening's phases: arriving, mingling in
little groups, at the table, dancing, swimming, the cake. The rooms are dressed for it (the dust sheet comes off the
chandelier), the music is yours (`hostMusic` in the sound state), scenes happen more often, and E with nothing in
front of you opens your party's menu: a toast, the food, the cake, the music, call it a night. Afterwards the verdict
(food, drinks, music, rooms, who came, their moods, the toast, any scene) becomes gossip, `came` memories, a thank-you
note in the morning and a reputation that makes the next invitations land. Saved as `state.host` (events let go once
judged; the last eight kept as the past).
<!-- ==== /SKILLS ==== -->

<!-- ==== PEOPLE ==== -->
## Needs, natures and other people's lives (`sim/needs.js` as `G.wants`, `sim/lives.js` as `G.lives`)

Everyone you are not playing lives by **needs** (the player's own fields: `food`, `fresh`, `energy`, `mood`, plus `social` and
`comfort`), which run down through the day and fill up with what they do (eating, sleeping, swimming, a bath, company, a soft
chair). `decide()` asks `G.wants.choose(p)`: the written routine is a **habit** (a strong pull to the usual place at that hour; a job
stronger still, a workaholic's all but certain, and now and then someone calls in sick), scored against what they need and like
(Sims-style utility): eat at home or out (open, affordable, a seat free, to their taste), sleep or nap, a swim (summer, or a
heatwave) or a bath, where the people are, a friend at home, the telephone, tonight's party, a pastime by trait. Plans still beat
everything; held people (`hold`, `approach`, `follow`) are left alone. A choice is kept for a while (`p.mind`: what, why, until).
Weather counts: rain and storms empty the beach and the terraces (people walk off under umbrellas), heat sends them to the water,
nobody swims in winter or eats in a closed restaurant. Skips are lived by habit in half-hours (`catchUp`). Saved as `state.life.n`.

**Using the world**: `G.wants.useWorld(p, goal, r)` turns an hour at home (or a guest's hour somewhere) into using what's there by
nature: the piano (seated at the keys, a tune rising), a record (swaying), the stove (steam), the easel (a palette), an armchair and a
book, the fire, the desk, the barre, the telephone, the tub (head and shoulders in the foam), lengths of the pool. Diners take a table
through `G.venues.seatFor` and order when seated. The drawer shows it (`doing()` in people.js), and umbrellas in rain or snow.

**Natures** (`def.personality`) shift the scores, the chemistry between people, how fast they warm to you, and what they say
(`lines.nature.chat`). Their page in People shows their traits and what they want now (`G.mindOf(p)`); talking, they sometimes say it.

**Lives**: every twenty game minutes, people near each other drift closer or apart by how well their natures suit; some pairs have a
spark and fall for each other. A few changes a week at most: friends, a crush, dating, a falling-out, making up, breaking up, now
and then moving in. Each becomes a rumour (the player hears it through gossip) and a flag (`life_dating_a_b`, `life_fallout_a_b`,
`life_movein_a_b`). Family never, people the story has spoken for never, and authored feelings drift only a little.
`G.lives.force(kind, a, b)` and `G.wants.force(p, place, act, mins)` make something happen now (tests, cheats).

**Sense**: `social.sensible(text, speaker)` filters every line people say by hour, weather, season and place
(`lines.nature.sense`): no "have you been to the club yet?" at the club, no "good morning" at midnight, no sunburn in the rain.
<!-- ==== /PEOPLE ==== -->

<!-- ==== WILD ==== -->
## Weather that does things (`render/weather.js`, data `world.weather`)

Each day has a shape picked from the season's kinds of day (fair, showers, a hot day that breaks in a thunderstorm, a heat
wave, a windy day, fog rolling in at dusk or lying in the morning, snow), worked out from the date itself, so the Diary can
forecast today and tomorrow (`G.forecast(day)`, also the clock's tooltip) without saving it. Spells ramp in and out, so a
shower builds and passes within the hour; a spell can run past midnight. `G.weatherNow` = `{ kind, intensity, rain, storm, wind,
wet, snow, snowing, fog, front, cloud, heat, frost, washed }` (0..1); `state.weather` stays one plain word ('clear', 'rain',
'storm', 'fog', 'snow', 'heat', 'wind') for everyone else. Setting `state.weather` (the Cheats) or `G.setWeather(kind, i)`
overrides the rest of the day. `state.wx` keeps what builds up with the hours: how wet the ground is (puddles), how much snow is
lying, the washed light after a storm.

The view draws it: clouds darken and grey the light (a storm slate-dark), rain drives at the wind's angle with splashes
everywhere and ripples in the puddles, which gather on roads and paths and hold the sky; the ground darkens and shines; eaves
drip after rain; lightning lights the whole frame and the thunder (`sound.thunder`) follows a beat later, further off the
longer the wait; heat bleaches the light and shimmers over the road and the sand; wind bends the trees and grass, snaps flags,
blows sand off the beach, raises whitecaps, heels the boats; fog comes in off the sea in long drifting banks; snow settles
patchy and then white (wheel ruts on the roads) and melts away over the next days; frost on cold clear mornings.

<!-- ==== WATER / SKY ==== -->
## Water that glows, and the sky over it (`render/water.js`, `render/sky.js`; data `world.weather.sky`)

A top-down view shows almost no sky, so the sky is shown where it lands. `sky.frame(state, wx, time)` (once a frame) works out
the sky's colour in three bands (far, middle, near: a pale sheen by day; peach and lilac at dawn; gold, coral and mauve in the
golden hour; ember, magenta and violet at dusk; ink at night; greyed by cloud, slate in a storm, milk in fog, ice-pale in
winter), where the low sun lies (west in the evening, east at dawn), the moon (its phase from the day of the season:
`sky.moon.full`, `cycle`), how many stars show, and lightning far out (`WX.farFlash`).
- **Where the water is**: a mask per 256-unit chunk, marching squares over a 2-unit grid of the ground as the painter sees it
  (`_typeAt`, and the shoreline's own smooth field, `sampleDist`, exported from ground.js), traced into closed outlines,
  thinned, as a `Path2D` (pools inside their coping; in winter ponds are ice and pools covered). Built once per scene and season
  in resumable steps (~1.5 ms a frame; what is in view at once on arriving or a jump); the visible chunks' outlines are joined
  into one path, kept while the same chunks are in view. Filling or clipping by it costs what its pixels cost: no offscreen
  pictures, no full-screen passes. Objects that could ever be mirrored, and props standing in the water, are indexed once.
- **Under everything that stands** (`water.under`, before `water()` and `amb.under`): the sky's bands on the water, far side
  (away from the shore in view) to near; the warm hours deepen it (amber far off, violet close in), winter cools it to steel;
  light dancing on open water by day; **reflections**: houses, lamp posts, props, boats (ambient's `refl` list and FEEL's boats)
  and people at the water's edge, mirrored about their foot, in bands that waver and fade with depth, crossed by light ripple
  lines (people and boats are drawn small into their own little canvases first, redrawn every 2nd-3rd frame); the **swash** on
  the sand: the wave's edge runs up in a curling white line (a shadow under its lip, lace behind it), slides back, leaves the
  sand dark and wet and a line of foam at the top of its run, and the wet sand holds the sky (the shoreline as lines with
  normals from the smooth field, so it's one unbroken edge; the old wash of ellipses is gone); a lap of light along quays,
  docks, ponds and the edges of pools; caustics on pool floors (a tileable net, two layers drifting).
- **After the light** (`water.over`, so they glow and the grade doesn't muddy them): the golden hour/dawn/dusk glow on the water
  and the sun's path (its glare at the far side, soft bands toward you, glitter); stars over the sea; the moon's path and the
  moon itself in its phase, broken into slices by the ripples; lamps and lit windows laid down the water in wavering warm
  streaks; the lighthouse beam lying on the water with glitter in it; lightning (near: the whole sea; far: the sea's side);
  pools lit from below at night. The points of light leave boats and moored launches be (small holes in the clip).
- **Sky** (`render/sky.js`): the storm front's shadow is the light pass's cloud fill made a gradient (`cloudStyle`): a dark wall
  on the sea's side of the sky as a storm comes (`wx.near`, the two hours before), the front sweeping over (`wx.stormIn`), the
  back edge passing (`wx.stormOut`), the dark going away (`wx.away`); distant lightning glows in the clouds on that edge and
  the moon's light silvers the haze (`sky.haze`, inside the haze's small picture: free); fog is thicker far off and on the water
  and lit rose-gold at dawn (`sky.fog`, inside the fog's small picture); indoors, each window shows the sky of the hour
  (gold, ink with a star, milk in fog), rain beading and running down the glass, snow, the lightning (`sky.windows`).
- **Weather** (render/weather.js SKY): `WX.now` adds `near, away, far, stormIn, stormOut`; `far` spells (data) and a storm's
  approach and departure flicker on the horizon with a far, low roll of thunder (`WX.farFrame`, `sound.thunder(delay, near)`);
  spells can carry `se: [seasons]`; dawn sea fog on some fair and hot days; `G.setWeather(kind, i, inHours)` can schedule a
  storm to come; `'far'` is a weather the cheats/tests can set. The lighthouse beam (`ambient.js` WATER: `BEAM`, `beamAngle`) is
  a soft cone and a core, a shaft in fog, the lamp flaring as it turns toward you.
- **SMOOTH**: the governor trims it: level 1 no soft-light; 2 fewer, coarser reflections, no lace or wet-sand sheen, sparser
  streaks; 3 no reflections, no dancing light, no laps: the sky is a plain fill. Measured (headless, CPU per frame, the main
  thread): ~+0.5 to +1.5 ms at Auto (level 3 there), ~+3 to +5 ms at Best. `globalThis.__waterOff = { sky, clip, reflect, foam,
  over }` switches parts off to measure them. Tests and debug: `G.sky.moon()`, `G.sky.moonTo(p)`, `G.sky.farFlash(k, hold)`;
  `node tools/tests/scenic-water.mjs [port] [outDir] [tag] [names]` photographs it all (an old build gets the shots too).
<!-- ==== /WATER / SKY ==== -->

## Wild animals (`render/wildlife.js`, data `world.wildlife`)

To watch, never to keep. Each kind has its places (areas in tiles, a stretch of shore, the rocks, the trees, stations by back
doors, a fenced paddock), its hours ('dawn', 'day', 'evening', 'dusk', 'night' or [from, to]), seasons and weather. They graze,
peck, hop, rest and wander; people (and cars) coming close make them go: the cautious ones (deer, rabbits, foxes, raccoons,
geese, seals, squirrels) freeze and stare first, running at them makes everything jumpier; birds lift off, crabs go down their
holes, squirrels go up the trunk, seals slide into the water, swans swim off, and they come back later, out of sight, walking
in. Only animals near the view move or draw. A deer now and then crosses a road at night and stops dead in the headlights (the
cars brake for it). Sounds for them are ordinary ambience beds in `world.sound` (geese, fox, horses, seals, ducks) plus
`sound.animal(kind)` when a flock goes up. `G.wx.wild()` lists them (debug).
<!-- ==== /WILD ==== -->

<!-- ==== VENUES ==== -->
## Places that work, work, and a place of your own (`sim/venues.js`, `ui/venue.js`, `sim/work.js`, `sim/business.js`)

**Restaurants, cafés and bars** (`world.venues.menus`, data/menus.js): walk into Ondine or the Linden Hill Club and the
host greets you ("A table for two?"), picks a table (the window if they know who you are), and walks you there with whoever
is with you (you face out into the room, your company across from you). A real member of staff on shift (routine `work` at
the place, a waiting role) walks to the table, the menu card opens (ivory and gold at Ondine, red at Dot's, blue at Café
Lila), they go to the pass, wait for the kitchen and come back with a tray; the plates (`ui/plating.js` styles, small) and
glasses sit on the table until eaten and cleared. Eat (time passes, food and joy fill, company brings you closer and talks),
something sweet, another round, then the bill: tip or not, my treat / split it / let them get it, remembered (`G.memory`
kinds `treated`, `went_dutch`, `they_paid`, `tipped`, `stiffed`, `dined`). Walk out unpaid and it goes on your account, no
tip, and the waiter remembers. Diners and bars: sit anywhere. Counters (Café Lila, the ice cream stand, the soda fountain,
Le Bleu on the sand): order and pay, then take it to a table (it's brought over) or have it standing. Bar drinks go
through the drinking system. Closed means closed. **Everyone else eats too**: anyone who sits at a table in such a place is
seated properly (facing the table), served by the staff and gets plates; dining rooms (`seatAll`) fill with real people at
lunch and dinner, a party of one or two to an empty table, already mid-meal when you walk in; nobody stands about in a
dining room (no seat: they go and come back later); staff do rounds between the tables and the kitchen. Only the scene you
are in is acted out. API for other systems: `G.venues.seatFor(p, placeId)` (a goal to walk to, or null), `G.venues.order(p)`
(at a table: served; off stage: fed and charged), `isOpen`, `menuOf`, `eateries()`, `dining(p)`; `G.venues.drawers` (draw
table-top things), `G.venues.claimers` (claim a tap on a thing).

**Shops** (`world.venues.stores`, data/shop.js `stores`): each rail, shelf and counter is a section; tap it (or Browse in
the corner card) for a paper counter with what's on it this week (seasonal stock, a few of each, restocked weekly; sold
counts in `state.venues.sold`). Clothes show on you in the mirror and go into your closet (`state.owned[personId]`, merged
into the wardrobe at start); gifts and flowers into the bag (give them as gifts); books to read now or keep; furniture and
art are delivered to your house's store room for build mode (`state.stash`). The keeper chats if they're in.

**Jobs** (`world.venues.jobs`, data/jobs.js): ask where the work is (the host's menu or the corner card). Shifts are set
days and hours and show in the diary (with Go). On shift a short game: serve tables (take the order at the table, fetch it
from the pass when the dot shows, carry it over; tips), carry things where they go, watch the water and swim out to whoever's
in trouble, or a shoot (the photographer calls a pose, you strike it). "Work the rest of the shift" skips to the end. Pay by
rank and how it went; good shifts bring a promotion (a note from the boss); a missed shift a warning, three and you're let go.
A uniform comes with some jobs (and comes off after). Skills: `G.skills.practise` / `level` scale pay and tips.
Saved as `state.work[personId].jobs`.

**A business** (`world.venues.business`, data/business.js): Café Lila, the ice cream stand, Maison Blanche, Saint and the
General Store are for sale (the corner card). Name it, set prices and hours, choose what it sells, hire from the background
people. Each morning the day is settled (season, weekday, weather, prices, hours, staff, reputation, the hours you spent
there) and money comes in or goes out; while you're there your staff are on the floor and regulars come in. The ledger keeps
a fortnight. Saved as `state.biz[id]`.
**Staffed for every open hour, every day** (`sim/venues.js`, COVER): a venue or shop is never empty while it's open. When nobody who is
meant to be there is (a sick day, a plan or a party that took them, a day off, a long shift with one name on it), someone suitable
covers: a routine filter (`venues:cover`) puts them at the place's station, working, dressed for it, until a regular is back. The
shop's own people first, then the venue's roles, then any background adult at a loose end (never the cast, anyone on a duty, a plan,
asleep or ill, or whom a claim like a family lunch has already taken). `G.venues.cover()` says who covers what; `G.state.noCover`
switches it off (to see the roster alone). `node tools/tests/staffed.mjs [port] [season] [week] [nocover]` sweeps every venue and
shop over every open half hour of a week and fails on any gap. Staff stand at their station: give a place `work` spots
(`[x, y, 'work', face]`, behind the counter, at the pass, by the kitchen door; never a seat), and they never take a diner's chair.
A spot can name its acts, `[x, y, pose, face, ['train']]` (the barre for a class): it is for those acts first and for everyone else last.
Whoever sits to eat at a linen table (tier 2 and up) is dressed for a meal, day or evening, not for the golf course or the sail they
were headed to, and back in their own things when they leave (`dressForTable`). A place flagged `beach: true` (data) is dressed for like
the sand; `work` at the beach or pool is dressed for work. Where a place has two jobs, the chip names each ("Ask about work: Server at Ondine").
Ambient crowds take `avoid: [[x, y, w, h]]` to keep a booth or a door clear (Saint's DJ booth). A speech bubble for someone up under the
top bar goes beneath their feet, not over their face. `node tools/tests/vshot.mjs <outDir> '<json>'` photographs a place at a day and hour.
<!-- ==== /VENUES ==== -->

<!-- ==== CHEATS ==== -->
## Cheats (`ui/cheats.js`, saved in `state.cheats`)

Menu → Cheats (or the \` key) opens a tabbed paper panel; `ui.openCheats(tab)` opens it on a tab.
- **You**: money (any amount, for you or the whole cast), needs, how you feel, skills and hosting (`G.cheatsExtra`, ui/skills.js).
- **People**: anyone, searched by name with portraits. Bring them to you (they stay a while: `p.approach`), go to them, have them
  follow you, play as them (cast); send them anywhere now (`G.wants.force`), walking or there at once; dress them from their own
  closet (`dressedByPlayer` keeps it on until you let them choose); set mood and every need (`food fresh energy social comfort`)
  and drink; set how they stand with you; set how any two people stand, both ways (`G.social.rel`): friends, best friends, a
  crush, dating, engaged, rivals, a falling-out, a break-up, making up, strangers (with the `life_*` flags sim/lives.js uses);
  end any feud.
- **World**: time, season, weather, fireworks, go to any place or any room.
- **Story**: any written scene, set piece or whisper now (time moves to when it can happen); **where** the unfound secret
  objects are (a list of rooms, and a soft gold light on them in the room you're in) and never what they mean; start the
  summer's story over (`state.drama` seen/sent/beats/coded and the flags drama sets; friends, money and ambitions stay).
- **Unlocks**: every outfit into your closet (from every closet, rail and uniform; built at load, only the choice is saved:
  `cheats.outfits[personId] = 'same' | 'all'`), everything free (`cheats.money`, which shops, venues, build mode, taxis and
  parties already respect), any job at any rank, any business owned at once (`state.biz`), live in any house
  (`cheats.homes[personId] = { scene, bed }` moves `def.home`, so sleep, H, `G.atHome`, build mode and the store room follow;
  "Back to my own home" restores it).
- **Rules**: free shopping, needs never drop, `noWork` (shifts pay as worked, no warnings: wraps `G.work.tick`), `quiet` (no
  rumours about you, no memories: wraps `G.social.rumour` and `G.memory.note`, and quiets rumours raised inside social.js
  since it was switched on, on the `tick` hook), `travel` (a `beforeTravel` hook makes every trip instant; the map offers "Be there
  now" through the `trip` hook), `walls`
  (`G.noclip`, checked by the player's `blocked()` in game.js).
<!-- ==== /CHEATS ==== -->

<!-- ==== RELATIONS ==== -->
## People: everyone you know, and the web (`ui/relations.js`, `G.relations`)

K (or C) or the People button (an icon on narrow screens). Always about whoever you're playing. Three tabs: Everyone you know, The
web, and **Play as…** (the cast with their portraits and the parts they play, and everyone else: tap one to become them; it replaced
the old Cast panel, and C and your own portrait in the HUD open it).
- **Everyone you know**: a card each (portrait, where you stand in words: family, friends, close/best friends, a crush either
  way or both, sweethearts, dating, in love, engaged, ex, rivals, enemies; the public tie; bars for their friendship and
  romance toward you with a tick for yours; where they are now with a little map pin; the day's mood and what they want now).
  Closest, Romance, Rivals, The cast, By place, and a search.
- **The web**: the cast on a ring (circles kept together), you in the middle, plus anyone you add; one line per pair, coloured
  by kind (friends, lovers, crushes with a heart toward the one they're for, rivals, family, exes), thicker when stronger.
  Hover or tap someone to light their lines and list them in words; tap again for their page. Kinds toggle from the legend.
- **A person's page**: big portrait, their nature and what they want now, your history together (`G.memory.of`, in plain words
  with when), the rumours you've heard about them, who they love / are fond of / can't stand, family and circles, their week,
  their ambition (the cast) and their best skills; Go to them (walk and watch, or skip ahead), Invite (in person if they're
  here, else by note), Telephone (indoors), Send a note (`ui.openContact`).
- **Only what you could know**: friendships, families and rivalries are plain to see; a romance between two other people
  shows only when it's public (together and not an affair, or a spoken tie like "the intended"), when you've heard a rumour
  about the two of them, or when one of them confides in you (friendship 50+). Designers' `note`s are never shown.
- Saved as `state.relx`: `ex` (pair → day it ended, newest 40), `tog` (couples now, to notice a break-up), `web` (who you
  added, up to 14). A pass every 5 s keeps them; `G.lives` break-ups count too. Portraits are drawn a few per frame and kept.
<!-- ==== /RELATIONS ==== -->

<!-- ==== INVENTORY ==== -->
## What you carry (`ui/inventory.js`, `G.inventory`)

- **Hands.** `me.held = { k, name, item, until }` is the only thing the figure of the one you play holds (`k`: book,
  flowers, drink, dish, gift, sketch, bags). A routine's `goal.act` never puts anything in the player's hands (it used to
  leave a book there forever after taking someone over). `G.inventory.hold(k, name, item?, minutes?)`, `putAway()`.
  Reading sets a book in hand; a drink is in hand for 25 game minutes and then finished.
- **Things → Bag** (I, or the Things button; Pastimes is the other tab): what's in your hands (Put it away / Give / Set it down), the bag with actions per
  kind (read, hold, eat, set on the table, give to someone near, leave), plates on tables nearby, wallet, closet, and
  what's waiting in storage at home.
- **Plates on tables.** `G.inventory.setOnTable(dish)` puts the dish on the nearest table-like piece (`TOPS` lists them
  and their heights) as `state.plates[]` (scene, x, y, approach tile, maker, food, quality). Anyone may eat it: tap the
  table (a venues claimer), or a hungry NPC nearby walks over (`p.approach` holds them) and eats it, with a word and a
  warmer feeling toward whoever cooked. Off screen someone gets to it eventually; uneaten plates go after a day.
  Cooking offers "Set it on the table" when a table is near.
<!-- ==== /INVENTORY ==== -->

<!-- ==== SMOOTH ==== -->
## Smoothness (keep this when changing the look)

- **Quality governor** (`view.quality`, `view.govern`): an average of real frame intervals; above ~24 ms it steps down a
  level, and when there's room it steps back up (waiting longer each time it had to retreat). Level 0 is everything; 1
  drops the frame-over-itself overlay and heat shimmer, refreshes the bloom every 4th frame, and turns the HUD's frosted
  glass plain (`html[data-q]`: the pills are 86-93% opaque, so it hardly shows, but blurring the moving world under them
  every frame cost a software compositor more than drawing the world); 2 draws at 0.84 of the resolution; 3 at 0.7. Far
  over budget (~34 ms) it steps down after 1 s instead of 2. Settings → Screen → Graphics: Auto / Best looking / Smoothest
  (`settings.quality`). Any new full-screen pass should be folded into an existing fill, or kept off at level ≥ 2.
- **Measure CPU, not only intervals.** In headless Chromium the canvas is rasterised in software on the main thread: what
  costs is pixels touched (a full-screen blend pass is 1-5 ms, a full screen of sprites resampled at the best quality
  ~10 ms), not draw calls. The machine is often shared, so compare runs by the main thread's CPU per frame (trace `tdur`).
- **Still pictures are copied, not resampled** (`render/blit.js`): object sprites (props, buildings, furniture) are scaled
  to the screen's pixels once, at the frame's smoothing quality, in strips (~0.5 Mpx a frame, less while frames run long),
  then copied pixel for pixel (a lean in the breeze: the copy, sheared); only while the zoom holds still, least recently
  seen let go past 24 Mpx; objects wholly off screen aren't drawn at all. The **ground** is one screen-sized layer
  (`makeGroundLayer`): holding still a single copy; moving, what stays on screen slides over and only the strip that came
  into view is drawn from the chunks. Indoors the furniture's contact shadows lie in that layer too (redrawn when furniture
  moves: the key includes their positions).
- **Soft things are composed small** (`softLayer`): the bloom, the warm haze at the top of the frame and the low sun are all
  `screen`, which composes, so they are built in a sixth-size picture and laid over the frame once (was 3-6 full-screen
  passes); lamp, candle, fire and window glows (more than 3) are added up at a third of the size and laid on once
  (`lighter`); cloud shadows (3 or more) at an eighth (they come as blobs, `ambient.frame().shade`). The night mask is a
  quarter of the resolution. Heat shimmer copies only the rows that waver. Upscaling these uses `imageSmoothingQuality =
  'low'`: identical look, half the cost. The camera is snapped to whole device pixels.
- **Ground** is pre-painted in the ring just off screen (`warmChunks`, `paintChunkSteps` is the resumable painter, in small
  steps, each rasterised in its own step), ~3.5 ms a frame while the camera moves, ~1 ms while it holds still, less while
  frames run long; the chunk cache is least-recently-seen, so what's on screen is never thrown away.
- **Arriving** (a door, a journey, a skip of hours): it happens behind the fade, so the first frame there does the work at
  once: the ground in view, every sheet in view (above), and the place's sounds (`sound.prepare(300)`; idle synthesis
  keeps to the idle time there is). What is left (the walk cells, people off screen, the ring of ground) goes a few ms a
  frame after.
- **People**: at most 4 new A* searches per ~frame (the rest wait a frame); new sprite sheets as above. A* uses typed
  arrays and a per-scene map of connected areas, so an unreachable target is answered at once instead of searching
  40,000 tiles. Goals between two tiles (x.5) are walked to by the tile their centre falls in.
<!-- ==== /SMOOTH ==== -->
<!-- ==== COZY ==== -->
## Cozy: warm light, lived-in homes, slow evenings (`game.js` COZY block, data `world.cozy`)

- **Light** (`core/time.js` `grade()`, `render/view.js`): the golden hour builds slowly through the late afternoon
  (`golden()` is 2.4 h on the way in, 1.5 h out, eased) and lingers a little after sunset; dusk is rose-lilac, night indigo
  rather than slate. Rooms: a warm umber dark at night with wider lamp pools, honeyed window light late in the day, a
  warmer bloom (a touch of sepia in the same filter), a brown-plum vignette. All folded into existing fills: no new passes.
  Lights can carry `off` (skipped) and `flames` ([[x, y]]: little live candle flames drawn with the glow).
- **Lived-in homes**: `render/furniture.js` `livedIn(f, rnd, opts)` says what a home would leave on or about a piece;
  `thingsAt(f)` where each piece lays out its `things`; `CANDLE_TIPS` where the flames sit. The COZY block dresses every
  home scene at start (and again after build mode rebuilds one), swapping the piece's painting, adding candle lights
  (`L.cozy`, `L.room`, `L.of`) and naming a coffee table that now has something to do.
- **Candles** are lit from dusk to bedtime while a member of the household is in and awake; the player can light them or
  put them out per room (`state.cozy.set['scene#room'] = { on, until }`, pruned when it lapses).
- **Cozy acts** ride on `G.skillMenu` (they are added to whatever a piece already offers; the tea replaces the kitchen's
  own "Put the kettle on" and adds a cup in your hands: `held.k = 'tea'`).
- **Tidy or not** (TIDY ROOMS, below): rooms collect real things lying about from the lives lived in them (written clutter
  included), beds are unmade by whoever sleeps in them; a spotless room is a little comfort and a made bed a better night.
- **Comfort**: sitting or lying indoors near a lit lamp, fire or candles in the evening (a fire at any hour), or holding
  tea: Joy +~4/hour, a little rest; the needs card glows (`.needs.cozy`); one line per kind per evening (`state.cozy.said`).
- **Needs**: a `needNote` hook: kinder words from `world.cozy.needs`, each need at most once per `needsEvery`
  minutes (`state.cozy.nag`), Joy left alone while you're being comfortable.
- **UI** (`ui/ui.js` `CSS`): warm paper and cream, rounder corners, softer shadows and type contrast, toasts that fade out
  rather than vanish. The HUD fits every width: words above 1100px, drawn icons below, the clock on its own line below
  860px (Map, People, Things, Journal, pause, full screen, Menu fit at 390px); the inner voice becomes a subtitle
  above the hint below 1100px so it never covers the needs card or the toasts.
- **Sound**: softer, lower UI tick and quieter UI sounds; at home in the evening the music is a little quieter and warmer
  (a gentle low-pass) and the fire a little nearer.
<!-- ==== /COZY ==== -->
<!-- ==== TOWN ==== -->
## The town's own stories (`sim/town.js` as `G.town`, `sim/lives.js`, `sim/drama.js`; data `world.town`)

- **Ups and downs** (`sim/lives.js`): besides friends, crushes, dating, falling out, making up, breaking up and moving in,
  a couple has a bad evening now and then (`quarrel`: hotheads and the jealous more often, couples who don't suit more
  still), a rough patch that ends in `reconcile` or a break-up, and a feud left alone cools. Every change goes to
  `G.lives.on(fn)` listeners; `G.lives.happen(kind, a, b, place)` makes one happen on purpose (advice taken, a party
  scene), never for family or the story's own ties. Nothing is marriage-like: nobody proposes, gets engaged or marries.
  `world.town.lives` overrides the pace and adds `spokenFor` (people the story has already married or promised).
- **Scenes you come across**: each change waits (`state.town.st`, two days) for you to be somewhere it would happen, at a
  sensible hour: a row on the porch of one of their homes (outside its door) or at the bar, someone alone on the dunes,
  at the end of the wharf or at Dot's counter, a truce or a reconciliation over a drink, a first date on the wharf. At
  most three a day, an hour and a quarter apart, only with people who are awake and not at work, and only if it's still
  true (a couple who've made up don't have last week's row in front of you). `G.drama.stage(v, { at })` plays them:
  people come in from out of sight, face each other (or sit, alone, facing the water), and speak in bubbles; beats can be
  actions (`hug`, `kiss`, `slap`, `toast`, someone walking out, an emote) or a pause for you to step in (`{ choose }`).
  Step in on a row (calm them, take a side, look away), sit with someone who's crying.
- **They come to you**: at home, now and then (about every day and a half) a knock: a friend, someone with something on
  their mind, someone who's been crying. Let them in: they come to you; put the kettle on (a cup in your hands, they take a
  seat for an hour), talk, or say you're on your way out; or leave it and find a note. Indoors anywhere, the telephone
  rings (at home, or "Telephone for you" at a bar): someone with news of the week, tonight's party, or a question. People
  who like you and are caught up in something ask your advice ("Should I forgive him?"); what you say is remembered
  (`state.town.adv`), decides what happens some hours later through `lives.happen`, and the next time you talk they tell
  you how it went, grateful or not (or write, if you don't see them). `G.memory` keeps it too (`advice_good`,
  `advice_bad`, `comforted`, `calmed`, `visited`, `saved_toast`).
- **Overheard**: at the places people gather (`world.town.overheard.places`) and at parties, every 35 to 75 minutes two
  people near you talk about what's really going on: this week's changes, a rumour one of them actually knows, tonight's
  party, last night's, a set piece coming up, your own party. In bubbles, a few lines; never a list, nothing about the
  thing nobody talks about (`world.town.never`), each piece of news at most twice; you now know what you heard.
- **Scenes at a party** (tonight's party place after nine, or your own party): two a night at most, after you've been
  there a while: rivals clash and someone storms out (they go home), a confession somewhere quieter (you can nod at the
  one being asked, stay out of it, or, if it's someone you care about, cut in), a toast that goes wrong (raise your own
  glass and save it, charm helps; laugh it off; steer the speaker away). Your party's verdict hears about them.
- Pace and words are all data (`world.town`, see SCHEMA.md). Work is event-driven: one small job every 1.5 s by turn
  (stories, overheard, party, drop-bys, calls, advice), a line sequencer per frame only while someone is talking.
  `G.town.debug` (`stories(why)`, `ask(id, kind, other)`, `drop()`, `call()`, `overhear()`, `party()`, `resolve()`) for tests.
<!-- ==== /TOWN ==== -->
<!-- ==== GLAM ==== -->
## The dressing room, the vanity, the salon, dressing for the occasion (`ui/glam.js` as `G.glam`; data `world.glam`)

- **The dressing room** (`ui.closet` → `G.glam.closet`): a gilt oval mirror with your portrait, and the whole figure walking
  in place beside it (Front / Profile / Back; tap it to stand still). *My closet* (filter by Day, Evening, Black tie, Beach,
  Swim, Work, Night things; Wear this; Change something), *Make a look* (the atelier: a dress, separates or swimwear, then
  piece by piece: cut, length, neckline, sleeves, finish, top, skirt or trousers, swimwear, a coat, shoes, earrings, a
  necklace, the wrist, a bag; every piece from a curated palette in families and seven prints, live in the mirror), and
  *My looks* (wear, change, let go). A look is an ordinary outfit (`own_look_…`, `look: true`, its `for` tags read from the
  pieces and changeable) kept in `state.owned` through `G.venues.addOutfit`, so the closet, the cheats' outfit unlocks
  (they skip `own_` ids) and `outfitFor` all see it. Sixteen looks a person at most.
- **The vanity** (`ui.vanity` → `G.glam.vanity`): named make-up looks (natural day, barefaced, sun-kissed, dewy, evening,
  a red lip, smoky, sixties doll) and fine-tuning (lips in nine shades, eyes, lids, cheeks, skin). `p.makeup` gains `lid`,
  `skin` (`dewy`, `sunkissed`), `gloss` and blush strengths (`soft`, `peach`, `rosy`). `restyle.js beauty()` paints them
  subtly (Alix's blush stays a whisper; her glow untouched); a coloured lip also tints the walking sprite (`look.glam.lips`).
  Hair can be worn up here too (below).
- **Hair** (`state.glam.hair[id] = { src, length, hairDo, dyed }`, applied to `p.src` / `look.hair` / `look.glam` by
  `G.glam.apply`): a *cut* swaps to another painting of the same face that is already baked (Alix: BelGold ↔ Bel; Celeste:
  WidowDown ↔ Widow; Coco: PhoebeChestnut ↔ Phoebe; Lola: LolaLinnet ↔ Imogen; `world.glam.salon.cuts`); *worn up*
  (`hairDo`: `up` a sleek chignon, `bun` a ballerina knot, `ponytail` / `braid` over one shoulder) is done at run time
  (`restyle.js sweepUp` keeps what hugs the head, feathered; the knot, tail and plait are painted strand by strand in the
  hair's own colour; the sprite gets the same, and `neckFix` finds the neck when no long hair hides it); a *colour*
  (`dyed`) recolours the painted hair. Both need to know where the hair is: baked heads label it, and for the cast's other
  paintings `tools/bake-hair-mask.py <name> [--long]` writes `<name>-face-hairmask.png` (marked `hairMask` in
  `art/cast.json`; loaded with the painting and used only when dyed or worn up, so default portraits never change). A
  painting without one isn't offered colour (Mireille wouldn't touch it); found heads get colours near their own.
- **Mireille's** (scene `salon`, place `salon`, Main Street): tap a styling chair or a basin when she's in and it's open:
  the cut, worn, colour, a wash and blow-dry; minutes and a price (cheats make it free); she says something, you feel it
  (polish, joy, fresh), and it's remembered. Its building, place, `where` entry and Mireille herself are added from
  `data/glam.js` (the salon's building is in data/map.js with the rest).
- **Dressing for where you're going**: every trip (`G.travelTo`, `G.journeyTo`, `G.feel.drive` to a place) passes the `beforeTravel` hook, where this holds it. On the way out, `verdict(pl, mins)` checks
  where and when you'll arrive: a set piece's dress code or a scene's `drama.dress.codes`, swimwear anywhere but the
  beach, an evening gown on the sand by day, night things out of the house. If you're wrong: "Change first?" with the best
  outfit for it (`outfitFor`): slip it on (at home, or a dress over a swimsuit), open the closet (at home), stop at home on
  the way (the minutes there and back), or go as you are. Settings → Clothes → "Dress for where I'm going"
  (`settings.autoDress`) does the quick change for you with a toast.
- `dress.js` additions: necklines `halter`, `bardot`, `sweetheart`, `square` and `neck`/`sleeves` on any top or dress;
  sleeves `puff`, `elbow`; prints `stripe`, `breton`, `pinstripe`, `check` (gingham), `dots`, `floral` on tops, skirts,
  dresses, trousers, shorts and swimwear (sprite and portrait); wide-leg trousers (`bottom.type: 'wide'`); pleats; bags on
  the body (`hand` `bag`/`shoulder_bag`/`tote`/`clutch`/`basket`; a strap on the portrait); bracelets and watches; necklaces
  `locket`, `pendant`, `diamonds`, `choker`; earrings on portraits (`drawEarrings`, hidden under hair worn down).
<!-- ==== /GLAM ==== -->
<!-- ==== WARDROBE ==== -->
## Clothes: more of them, and better drawn (`render/dress.js`, `render/restyle.js`, `sim/people.js`, `ui/glam.js`)

- **The cuts** (`dress.js` `CUTS`: each cut's neckline, sleeves, fullness, length and what it does): halter, one-shoulder,
  strapless, bustier and corset (boned seams; a corset laced and pointed at the waist), a column with a slit (the leg on that
  side comes through as it steps forward), tiered maxis (gathered seams, the shade of each tier on the next), a puff-sleeve mini,
  a bias midi with a cowl, a tea dress (flutter sleeves), a smock, a mermaid, a ball gown, a nightgown, as well as the shift,
  slip, gown, sundress, shirtdress, wrap and kaftan. Details on any dress: a frill at the hem or the neckline (`frill`), a bow, a
  belt and its buckle, a sash, a wrap's tie, a chain or an obi at the waist (`waistband`), a slit, an overlay (a sheer second
  skirt), a train; textures (lace, crochet, eyelet, embroidery, cable, ribbing, boucle, linen, quilting, sheer over a lining).
- **Cloth that feels like cloth**: every skirt is shaded fold by fold (`skirt`: a light down one side, a shade down the
  other, fanning from the waist and swinging with the hem; many and fine on a gown or pleats, sharper on silk), the shade under
  the waist, the weight at the hem; silk takes a soft light and a fainter second one; a long skirt drapes over the knee coming
  through; dark cloth catches the light more gently.
- **Prints** (`PRINTS`, `TEXTURES`): stripe, breton, pinstripe, gingham, polka dot, floral, ditsy, seersucker, leopard,
  paisley, madras, tartan, palms, houndstooth, tweed, chevron, toile. Each is drawn once as a small seamless tile (its motifs
  wrapped round the edges, `tileOf`) and laid over the piece as a pattern anchored to it (`laid`), so a printed figure costs a
  fill per piece (a floral sheet bakes about six times faster than before). `paintSwatch` draws the dressing room's swatches.
- **Tailoring**: notched, peaked, shawl and satin lapels, double-breasted fronts with buttons in two columns, a buttoned
  single-breasted front, pocket flaps, a pocket square, a waistcoat (no sleeves: the shirt's show, its V and buttons and two
  points), a shirt worn open (`open`), sleeves rolled with a cuff, a shirt's cuffs, trousers cropped or turned up, pyjama piping,
  a sweater over the shoulders (`shoulders`, knotted at the chest), a trench or robe belted.
- **Swimwear**: one-pieces cut at the leg (a V toward the hip; high-cut, boy leg), plunge, halter, bandeau, square, one-shoulder,
  zip-front and belted; bikinis as triangles, a bandeau or a halter, bottoms tied at the hip; trunks long or short in any print.
- **Hats** (`drawHat`, the same shapes at any size): a wide straw sunhat (woven, a ribbon and bow, its shade on the face), a
  boater, a panama, a fedora, a bucket hat, a cap and a visor, a silk scarf knotted under the chin or at the nape, an Alice band,
  a bow, a beret, a cloche, a beanie, a turban, flowers. `restyle.js` finds the crown and the width of each painted head
  (up from the eyes while the head goes on) and draws the hat over it in every cell; in a portrait the hat sits by the eyes
  (the faces are aligned) and hair that would stand up through its crown is cleared to the backdrop first.
- **Jewellery and bags**: statement gold, chandeliers, tassels, emerald drops, clips and shells at the ears; layered gold, a
  lariat, emeralds, beads, a medallion, a cravat at the throat; stacked bangles; a minaudière, a top-handle bag, a briefcase.
- **Wardrobes** (data): each core character has sixteen to twenty-one outfits covering day, night, black tie, beach, swim,
  sleep, sport and work in summer and winter. An outfit may say where it's for (`at: [places]`, `acts`).
- **Choosing** (`outfitFor(p, occasion, season, ctx)`): the occasion and the season, then what is made for the place and the
  act, the weather (a coat in rain, wind or snow; nothing heavy in a heatwave), and the game's day to turn the choice
  (`ctx = { place, act, day, weather }`; the life loop and outings pass it). Sport re-dresses when the place changes (the
  courts, the marina). `occasionFor`: `sail` and `run` are sport.
- **The crowd** (`varyOutfit`): a kit's layers choose, per person, a colour from a palette, a print, a cut, a kind, a length,
  something at the waist, whether a hat or a cardigan is worn, a matching colour; the kits have more of everything (`roles.js`).
- **The closet** (`ui/glam.js`): Everything is grouped (Day, Evening, Black tie, Beach & swim, Sport, Work, Night things), this
  season's first, the others marked "for winter" or "for summer" and a little faded; a Sport filter. The atelier offers the new
  cuts, finishes, details, swimsuit lines, prints, hats, shoes, jewellery and bags, and keeps what it has no chips for (a frill, a
  texture, a sweater on the shoulders) when you change an outfit.
- **The test**: `tools/tests/outfits.mjs` (`PORT=8765 node tools/tests/outfits.mjs [outDir] [ids] [filter]`) checks every
  layer in the data is drawable (`dress.js` `KNOWN`), lists each character's outfits and what they're missing, draws every core
  outfit standing, walking (side and front), from behind and seated, with its portrait, six to a page, and photographs the crowd
  at a party, the beach, the club and the street in winter.
<!-- ==== /WARDROBE ==== -->
<!-- ==== ROMANCE ==== -->
## Romance with more feeling (`sim/romance.js` as `G.romance`, `ui/romance.js` as `G.romanceUI`; data `world.romance`)

It always stops at a kiss, then fades to black. Nobody proposes and nobody marries.
- **The slow arc**, per pair (`state.romance.arc['a|b'] = { d dates, g good ones, st, ask, last }`): a crush (romance 20+ either
  way), a first date (one that went well), seeing each other (two), "are we...?" said yes (`dating`), together (the kiss
  after it: `lovers`). `G.romance.stage(npc)` 0..5, `stageWord`, `standing(p)` ([label, kind] for the People panel; null
  below a first date). The talk header (`social.status`) shows it ("seeing each other ♥").
- **Dates**: a plan that comes due as a date (`G.planTag`) is staged by its kind (`world.romance.dates`): `dining` hands it
  to the venue (your date follows you in, the host seats you, the waiter, the meal, the bill with its who-pays), and the
  moments come while you wait for the food; `stage` places the two of you (a venue's seats with something on the counter,
  a place's spots drawn together, the waterline above a place's spot, a row of seats) with the camera leaning in
  (`G.moment`), an opening line and two moments, each met one of four ways (deep, funny, bold, sweet, or telling them what
  you love); `sail` / `drive` go to `G.feel.sail` / `G.feel.drive` (`onStart`, `onSunset`, `onEnd`: a moment at sea or on the
  road, one at the sunset, how it went when you're back), or become a painted postcard under the words. How each moment
  lands depends on how open they are to you (`receptive`: romance, friendship, natures, mood, drink, how you look, whether
  their heart is elsewhere or their partner is watching; someone who dislikes you never swoons) and whether the style suits
  their nature (`world.romance.styles`). Then the card: both your faces, the verdict (wonderful, sweet, pleasant, awkward),
  the line that stayed with you, the arc, and goodnight (a kiss once you're official, "are we...?" when you're seeing each
  other, a hug, another date). Feelings, a `date` memory, a rumour and jealousy follow. **Ask them on a date…** (Romance…)
  opens a card for each kind with a little painted picture, then when; by note if they aren't here.
- **Flirting**: Romance… > Flirt… offers a compliment that fits who they are, a hand brushed, a look held, a laugh, standing
  too close, with emotes and pair moves; lines in each character's own voice (`world.romance.voices`, then `natures`, then
  `generic`). In the world, people sweet on you look over, say something in passing, drift closer, brush your hand
  (rate-limited).
- **Notes and gifts**: notes under the door when you're home, flowers on your step (drawn at your door; you pick them up
  passing, with the card), and a small gift remembered from what you told them on a date (`state.romance.said`/`gave`).
  You can write too: Notes > to someone > A love letter… (four registers) and Send something with a note… (from your bag;
  flowers are left on their step); their replies come later in their voice (`state.romance.out`).
- **Jealousy**: `G.romance.seen(other, act)` (flirt, dance, walk, hands, kiss, date; social.js calls it) finds everyone
  sweet on you: there in the room, they see it (a pang, or a scene in public for the hot-headed and dramatic, then they
  leave); elsewhere, a rumour among the witnesses reaches them in time (`state.romance.pend`). A sulk (`state.romance.jeal`)
  cools their greeting and adds **Talk about {them}…**: sorry, only you, the truth, none of your business, maybe we should
  stop; it mends (a hug, `mended`) or ends (a break-up) by who they are. A one-sided crush only aches.
- Everything in `state.romance` is created lazily and pruned (arcs 120, said 60, timers, the post 20; sulks fade).
<!-- ==== /ROMANCE ==== -->
<!-- ==== FEEL ==== -->
- **Notes that ask you somewhere are real** (`loveNote`): a `notes` entry can be `{ t, plan, at, day?, ride? }` (a
  `world.plans` id, the hour, 0/1 or a weekday, their car comes). It arrives as an invitation; Accept puts it in the diary,
  the person goes there, a quarter of an hour before the car offers a ride (`social.tickPlans`, `world.lines.carCame`), and
  in the place whoever you are meeting is always named, with a heart (`whoNames`).

## Being there: the sea, a sailboat, a convertible, hurricane week (`sim/feel.js` as `G.feel`, `ui/feel.js`, `render/vehicles.js`; data `world.feel`, `world.weather.hurricane`)

Everything is read off the ground, so a redrawn map keeps working; the only outdoor coordinates are `OUTDOOR_SPOTS` in data/feel.js.
- **The sea.** `G.feel.depth(p)` / `depthAt(sc, x, y)`: tiles of water between you and a shore you could wade out from (sand,
  grass, marsh; a dock or a wharf stands in deep water), smoothed between tiles. The drawer (`feelSwim` in sim/people.js FEEL
  block) sinks a wader to the knees, the hips, the waist (the legs a pale shape under the water), then swims (head and shoulders,
  strokes, treading water). E in the water: float on your back, dive under the next wave (a crest goes over, bubbles, up in
  spray), splash (someone near gets it too). Everyone else drifts through floating, diving and splashing on their own clock;
  on hot afternoons someone on a towel gets up and goes in (`G.wants.force`, at most `swim.heat.max`). Walking in: in a storm
  (or a hurricane) a lifeguard on duty whistles you out (`sound.fx('whistle')`), otherwise you think better of it; a red-flag
  wind keeps you in the shallows; past the buoys gets a whistle; in winter only a polar plunge (run in screaming, out again,
  cheers); not in swimwear: "In that?" (change first, go in as you are, not now). Out of the water: wet hair, skin glistening
  and dripping for a while (`feelGlisten`); everyone dries (`p.wet`) in the sun, slower in cloud and at night, never in rain.
- **The sailboat** lies at `OUTDOOR_SPOTS.slip` (or the nearest water by a dock at the marina place), sail under its cover.
  E on the dock: take her out alone or with whoever is with you (`G.feel.sail({ with, sunset, onStart, onSunset, onEnd })`, from
  anywhere: you're brought to the dock). She turns toward the way you press (or a tap on the water); the wind (from
  `sail.windFrom` ± a daily swing) sets her speed by the point of sail: nothing head to wind (in irons, the sail shaking), fastest
  on a reach; she heels, the boom swings across in a gybe, the sails fill, a wake spreads behind; hulls stay on water (a soft
  bump off docks and sand). E aboard: drop/weigh anchor (she swings to face the wind), swim off the boat (and back up the
  ladder; someone fond of you jumps in too), watch the sunset (time skips to the golden hour; a moment, a lean), sail her home
  (autopilot over a water route, tacking) or skip ahead. Night, storms and winter keep her in. `G.feel.race({ rivals, n, name,
  prize, onEnd({ rank, of, results }) })`: a regatta off the marina: a start line, the gun, marks to round in order (an arrow
  points to the next), rivals that tack for themselves, the finish, the prize.
- **The car** (`sim/drive.js`, DRIVE). The rules it keeps:
  - *Who has one*: only someone who owns a car (`G.ride(p) === 'car'`, the rich). Everyone else walks, cycles, takes a taxi,
    or rides with a friend who drives (the map's sheet offers "{who} drives" when someone with a car is with you).
  - *Where it is*: in your inventory, like a car in The Sims: Things lists it ("Your car", the colour) with **Go for a drive**
    and **Drive to…**. No player car is ever parked on the map (old saves' `state.feel.cars` are dropped silently on load).
  - *Going somewhere*: choose a place (the map's sheet "Drive there", Things, the car's own Drive to…). Indoors you're walked
    out of the building's door first. The car comes round to the kerb nearest you (if the road is a short walk off you walk to
    it; further, a fade), you and whoever is with you (up to three, followers first) get in, and it drives itself along the
    roads; steer (keys, the stick, a tap) and it's yours, **Take the wheel** / **Arrive ⏩** on the bar. At the place it pulls
    up on the right-hand side of the road nearest the door (`drive.stops` names a stop where the door is far from any road:
    the marina), everyone steps out onto the pavement on the door's side (never into the road), the car pulls away and fades
    (back in Things), and you walk in. Skipping ahead by car (`travelTo` mode `car`) is the same, without the drive.
  - *Getting out anywhere*: **E** (or Get out on the bar): the car stops, everyone steps onto the nearest pavement or verge,
    and it is gone. Tapping the car (or Car… on the bar) opens its menu: out here, arrive, take the wheel, drive to, Montauk,
    the radio.
  - *After a few drinks* (`drunk > drive.drunkAt`): no lecture, just the sensible ways: a taxi (with its fare), or a sober
    friend at the wheel (your car or theirs); "By car, skip ahead" quietly becomes a taxi (`beforeTravel`).
  - *Where it goes*: roads and gravel drives only, read as a smooth mask (4-unit cells) from the map's own road and gravel
    curves and shapes (so a diagonal lane is as smooth as it's drawn), plus road and gravel tiles; a bridge only where a road
    crosses it (a footbridge stays a footbridge); never water drawn over the road (a stream), a building's walls, or anything
    standing on it (a tree, a lamp, a parked car: each prop's base). A signed distance to the edge of that mask tells the car how
    much road it has and which way the road is. Never the sea, the beach, a lawn or a doorway.
  - *Bridges* (data/map.js, the stream crossings): a road's bridge is a deck as wide as the road and its rails (`r.w + .5`),
    following the road's own curve, square at both ends (`cap: 'butt'`, world/shapes.js), long enough that the stream never
    meets the road beside it; the stream shows at its sides. A path meeting the stream within six tiles of a road bridge gets
    no footbridge of its own; stepping stones reach just across the water. Water under a deck counts as road (drive.js).
  - *Never stuck*: the move into the verge is taken away and the nose eases round along the edge (a slide, slower head-on);
    near the edge and heading out it is softly turned back and slowed; pressing on and getting nowhere for a moment, it is
    nudged toward open road; a self-driving car that stops making progress plans again, then hops on a little way along its
    route. `G.feel.car.stats()` counts nudges, re-plans, hops and snaps (tests).
  - *Controls*: keys ↑/W go, ↓/S brake then reverse, ←/→ steer, sharper slow and gentler fast (never on the spot); ↑ alone keeps
    to the right-hand lane round the bends (lane assist). The thumb stick (phones): point where to go, pull back to reverse.
    A tap or click on the road: it drives itself there. E out, 1-4 the radio. The bar (bottom middle, thumb-sized on phones):
    Arrive ⏩, Take the wheel, Get out, Car….
  - *On the road*: keeps right (the traffic too: `render/ambient.js` lanes are on the right of the way they go), brakes for
    the traffic ahead (`WX.vehicles()`), waits for passers-by and asks people in the road to step aside (they do), slows for
    bends (self-driving: by the turn ahead), on gravel, in town (a sidewalk beside the road) and over bridges
    (`drive.speed`: road 92, town 60, gravel 34, bridge 44, reverse 24 world units a second; a walk is ~50). The camera leads a
    little the way you're going. Indicators when it turns, brake lights, headlights after dark, the top up and the wipers in
    the rain, passengers' hair streaming with the top down.
  - *One size*: every car is drawn at `CAR_SCALE` (render/vehicles.js `drawCar`: yours, the traffic, the parked ones in
    props.js). People here are drawn larger than life against the roads (a 1.7 m figure stands ~38 units, a two-lane road is
    32), so a car is sized to the road (`CAR_LEN` x `CAR_WID`, ~37 x 15.4): two pass each other, one fits a drive or a bridge.
  - *Traffic* (`render/ambient.js`): each car keeps its lane (bicycles by the verge), keeps its distance from whatever is in its
    path (another car or bicycle, yours, someone in the road: `WX.onRoad`), passes a bicycle or a stopped car when the other
    side is clear for a good way, keeps over a little for an oncoming car, and one held up far too long out of sight goes on
    past. `G.feel.drive({ with, to: place | 'montauk', driver, date, onStart, onSunset, onEnd })`.
- **The radio** (only while driving): `world.feel.drive.stations`, each a music style from `audio/radio.js` (softrock,
  girlgroup, tide) or music.js (jazz; ballad at night), through a car-radio tone, with the station's own bed (the sea under
  Night Tide). 1-4 or the walnut dial (bottom right), static between stations, DJ lines, the forecast, hurricane bulletins.
- **Hurricane week** (render/weather.js FEEL block, data `weather.hurricane`): now and then, late summer, never in the first
  year, from the date itself: watch, warning, landfall, after (`G.wx.hurricane(d)`; `G.feel.hurricane(phase)` forces one for
  tests and cheats). A toast each day, people talking about it, the radio. Plywood goes up on house windows through the warning
  day and tape on shop glass; shops and restaurants shut (`G.venueHours` → closed, a card on the door); the power goes at dusk
  (lamps and street lights off, most lit windows dark, candles lit at home and on tables everywhere else); everyone goes
  indoors (a `decide` hook): at home, or, from a flimsy home (`hurricane.shelter.weak`) or sometimes a small one, with
  friends in a big house; a neighbour may knock at yours. By candlelight: beats now and then (a gust, a story, a toast, cards),
  and E: cards, ghost stories, listen at the window, sleep through it. Outside: the gale shoves you, things fly past, big surf
  on the beach, the howl (`gale` bed). After: branches and shingles about, seaweed along every tideline, and treasures on the
  ocean beach (E or tap: into the bag, giftable) for a couple of days; the washed, bright morning.
- Drawing goes into the depth-sorted list (the `draw` hook; people aboard are taken out of the scene's crowd and drawn
  with the boat or car); headlights and the masthead lamp in `view.overlay`. Particles are counted down at quality ≥ 2; no new
  full-screen passes. Sound: `sound.update` gets `state.feel` (music override, beds `road`/`hull`/`gale`); `sound.fx(name)`.
- Saved: `state.feel = { radio, hur: { d0, said, found } }` (the car is not saved anywhere: it's in your inventory); `state.wx.hur` (a forced
  hurricane, pruned). Sailing and driving are not saved: a save mid-sail loads on the dock.
<!-- ==== /FEEL ==== -->
<!-- ==== LOOPS ==== -->
## Pastimes for ever (`sim/hobbies.js` as `G.hobbies`, `ui/hobbies.js`, `render/hobbies.js`; the recipe box in `ui/cook.js`)

All optional, nothing to lose; Things → Pastimes (or O) opens a book of them.
- **The garden**: beds by each home's door (data offsets checked against the ground, moved to good ground if need be), drawn
  as cedar beds, stone troughs or half-barrels, each a prop whose sprite is repainted only when a bed's state changes. Seed
  packets in the florist's and hardware store's sections, in season. Plant, water (rain does it), and a watered day grows a
  stage; blooms and crops only in their seasons (buds just before); annuals are over when the season turns (clear the bed;
  flowers leave you a packet of saved seed), perennials rest. Cut flowers into the bag (`flowers: true`, a gift id people
  may love), then "Arrange in a vase" from the bag at a table at home (a vase drawn on the table for a few days; the room
  lifts your mood once a day); vegetables and herbs into your basket (`hob.me[id].basket`).
- **Shells and sea glass**: each day a few glints (seeded by the date) on sand within a few tiles of the ocean or the bay, more
  after a storm; E picks one up; the book keeps what you've found (never secrets). A dish of them can go on a table at home.
- **Fishing**: any dock tile at the water's edge (spread out, marked by a bait bucket). Hold and let go to cast, wait through
  nibbles, tap on the bite; catches by season and hour; keep (basket) or let go. While fishing, `ui.blocking()` is true and a
  tap layer takes the taps and keys.
- **The kitchen**: a "Your basket" shelf (what you grew and caught, counted), home-grown and caught things make a dish a
  little better and say so; the recipe box (cards for what you've cooked, and recipes people give you when you ask them in
  conversation: a `talkMenu` hook adds the choice); taught recipes join the cookbook once given.
- **The Summer Fair**: once a year on the data's day: stalls and bunting on free lawn by the place, townspeople come and go
  (a `decide` hook), a pie contest (enter a pie you baked), sandcastles on the beach (a builder: towers, a keep, walls,
  a moat, your shells as windows), a dinghy race (`G.feel.race(...)` to sail it, or watch it and cheer, with a little wager),
  prizes and rosettes, a rumour and people remembering it when you talk. A storm puts it off a day. The diary shows it.
- Saved as `state.hob` (bounded: decor by age and count, the last three fairs, the last six wins).
<!-- ==== /LOOPS ==== -->
<!-- ==== LORE ==== -->
## Their stories, as you grow closer (`sim/lore.js` as `G.lore`; data `world.lore`)

Everyone in the cast has a life before the summer, and tells it to you a chapter at a time, in their own voice.
- **Ask about their life** (the talk menu, and the telephone): when a chapter is due (you're close enough: friendship, or
  romance for the later ones; one a day; never told twice; in order) they tell it, with a lead-in, sometimes with a choice of
  reply that nudges their feelings. Some are told best somewhere (the beach at dawn, their own room late, the atelier): asked
  elsewhere they say where, once; told there, they warm to you more. Nothing due (or family, who know it all): it says what
  it always said. Background people tell a line of their own life, or their role's (the bartender's forty thousand martinis),
  each once.
- **What they think of each other**: Gossip… gains "What do you think of…", the people they have a view of; no one's regard
  is spent, and it's guarded with someone they barely know. A view said after they've fallen out (or grown close) since the
  story began says so first. Now and then a chat turns to someone across the room.
- **Being them**: while you play someone, sparingly (a gap of hours, two a day at most, through `G.calm`'s soft gate), a
  memory of their own comes back in the inner voice, only when the hour and the place fit (home, alone, a place).
- Joins through hooks only: `talkMenu` (priority 15: wraps "Ask about their life" and "Chat", adds to the gossip menu; the
  wrapped choice runs its own action first, so feelings and the charm skill work as before, and the words come from here) and
  `tick`. Saved in `state.lore` (`heard`, `day`, `asked`, `bg`, `mem`); old saves have none, so nothing's been heard.
  `G.lore.debug` (`next(id)`, `heard(id)`, `recall()`, `reset()`) for tests. The things in their homes that go with the
  stories are ordinary furniture and decor with `acts` (world data merges them into the homes).
<!-- ==== /LORE ==== -->
<!-- ==== MAP ==== -->
## The outdoor map, drawn by hand (`world/shapes.js`, `render/runs.js`, `sim/map.js`, `ui/map.js`)

- **Smooth shapes on the ground**: `curve` and `blob` ground ops are smoothed (Catmull-Rom) into polylines and laid onto
  the tile grid (A* and `solid` as ever); the hard ones are also indexed per tile, and the ground painter asks each pixel
  which shape it is in (`vecHit` in ground.js, a signed distance), so roads, lanes, trails, streams and squares have exact
  curved edges, with kerbs, gutters, a dashed centre line, brick edging, planks laid across a curving boardwalk, bridge
  rails, steps, stepping stones, stream banks and grass spilling over every edge drawn along them once per chunk
  (`vecDetails`). `sc.under` is the ground beneath them. Chunks are still painted by `paintChunkSteps`, resumably.
- **The woods**: `forest` ground (moss, litter, ferns, mushrooms, bluebells), trees' shade painted into the ground (deep
  under the canopy, dappled with sun; thin in winter), `wood_tree` props (shared sprites by kind, scale and seed).
- **Hedges and fences along curves** (`runs`): cut into short depth-sorted pieces, solid but for their gaps.
- **Alive** (`sim/map.js` as `G.mapLife`): the market's stalls come out on its day; viewpoints ease the camera out to what
  there is to see when you stand still there (or climb the lighthouse: an act `id: 'view:…'`), and back when you move. It
  rides on the build-mode camera hook. Traffic follows the roads' curves (`render/ambient.js` MAP block, cars drawn at any
  heading with FEEL's `drawConvertible`); passers-by linger, sit at the café tables, busk and shop the market.
- **The Map screen** (`ui/map.js`, when `world.map.illustrated`): a hand-drawn map painted from the scene (watercolour
  washes with smooth edges, inked coast and ripple lines, the roads from their curves, little houses with roofs, the woods
  as inked crowns, boats, the lighthouse; names in a script, along the roads in italic, and who lives where under each
  house), painted ahead in idle slices; `G.mapCanvas()` returns it, so Who's where and the People pages use it too.
- `node tools/check-outdoor.mjs [--dist]`: doors, place spots, homes with no way in, unreachable pockets, overlaps;
  walking distances. Old saves: `map.version` above `state.mapV` lets go of everyone's outdoor spot (they're placed
  afresh), and on every load nobody is left inside something solid.
<!-- ==== /MAP ==== -->
<!-- ==== TIDY ==== -->
## A calm screen, and four places (`sim/calm.js` as `G.calm`, `ui/ui.js`)

- **Notices** (`ui.toast(title, text, { now })`): one at a time, each shown briefly (longer for more words, quicker while others
  wait); at most three wait their turn, and the least important of a burst (the oldest of those) goes straight to the **chip** under the buttons ("3 new"),
  which also counts notes not yet read. The chip opens **Lately**: notes waiting to be read, then the last forty notices with
  when. `{ now: true }` replaces whatever is showing (a race countdown). Notices are kept in memory only, never saved, and
  nothing secret is ever a notice (secrets open a look, never a toast).
- **The inner voice** (`ui.inner`): queued, one line after another, and it waits (six seconds at most) while someone near you
  is talking (`G.bubbling()`); the room's small talk doesn't start while it speaks (`ui.innerBusy()`).
- **The interruption gate** (`G.calm`): anything that breaks in on you asks first. `ok(kind, holdMs)` says yes and records
  it, or no; `free(kind)` asks without recording; `did(kind)` records one that was let in another way; `why(kind)` says what is
  in the way: a dialog or panel (`ui.blocking()`), a journey, a date, a moment (letterbox), sailing or driving, another
  interruption still on screen, a scene playing (`drama.live()`), a guest, or the last one less than `gap()` game minutes ago.
  Hard kinds: the knock (town drop-bys, the hurricane neighbour), the telephone (town calls, notes that ring at home), a note
  under the door, flowers on the step (they wait there until you pass when nothing else is on), a scene starting near you
  (town stories and party scenes, written vignettes, generated scenes). Soft kinds (`overheard`, `glance`: an admirer's
  look and people who like you coming over, `needs`: the nudge in the needs card) only need the screen free and a shorter gap,
  and don't hold back the hard ones. Refused callers just try again later (they all run on timers). `reset()` lets the next one
  through (the town's debug helpers use it). Saved: `state.calm = { last, soft }`.
- **Pace** (Settings → Pace, `settings.pace`): *Calm*, the default (75 game minutes between interruptions, the town's own gaps
  ×1.7 through `G.calm.scale`, one story scene a day fewer, fewer letters and glances through `G.calm.fewer`), or *Lively* (15
  minutes, everything at the old pace).
- **Four places plus the Menu.** The HUD is Map, People, Things, Journal, then pause, full screen and Menu (icons below 1100px;
  all seven fit at 390px). **People** (`G.relations`; K or C): everyone you know, the web, Play as… (`ui.castGrid`).
  **Things** (I or O): Bag (`G.inventory.open`) and Pastimes (`G.hobbies.book`), switched by `ui.thingsStrip`. **Journal** (N):
  notes, write or call, the diary, the ambition, skills (`ui.openNotes(tab)`). **Map** (M). `ui.openPeople(tab)`,
  `ui.openThings(tab)`, `ui.openJournal(tab)`, `ui.openNotices()`; `ui.openCast()` is People → Play as….
- **The opening** holds the camera only for its first lines (2 s a line, three at most); any key or tap lets it go at once
  (`G.endMoment()`); the lines carry on as the inner voice.

## Hooks (`core/hooks.js` as `G.hooks`; `G.on`)

One feature extends another by listening on a named event, never by replacing another feature's function. `G.on(name, fn,
{ priority, name })` adds a handler (higher priority runs first; equal ones in the order they were added) and returns a
function that removes it. The owner of the event runs the handlers one of four ways: `emit` (all of them), `claim` (in order
until one returns `true`), `filter` (each may return a new value; `undefined` keeps it) or `passage` (a trip goes past each in
turn; a handler may hold it by returning `true` and call `trip.go()` later). `G.hooks.names()` lists who listens, in order.

| hook | how | run by | handlers, in order |
|---|---|---|---|
| `act` | claim | `G.act` (E), before the thing in front of you | FEEL 20 (car, boat, sea, storm), SKILLS 10 (your party's menu, a dance), TIDY 4 (Tidy the room… with nothing in front of you, in a room that could do with it) |
| `use` | claim `(o)` | `use(o)` in game.js | VENUES (tables, seats, rails, shelves) |
| `hint` | filter `(text, { key, orig })` | `ui.hint` | LOOPS 30 and VENUES 20 (a thing's own word), SKILLS 10 (Your party…, Dance), FEEL −10 (last: the car or the boat); TIDY 35 (Put it away, over a thing lying about) |
| `tick` | emit `(dt)` | the frame, after `drama.tick` (not while paused) | SKILLS, VENUES, CHEATS (quiet), INVENTORY, ROMANCE, COZY, TOWN, OUTINGS, MOODS, FEEL, LOOPS, LORE, EASE (when you last ate, your usual places), TIDY |
| `draw` | filter `(list, sc, state, time)` | `view.items` at the start of `view.draw` | FEEL 10 (boats, cars, people aboard), VENUES (plates, glasses, trays) |
| `overlay` | emit `(ctx, time, sc)` | `view.overlay` | SKILLS 10 (string lights), EASE 5 (your route, dotted), the game (names, door pills, bubbles, the marker), build mode, CHEATS (secrets' glow), FEEL, debug −10 |
| `beforeTravel` | passage `{ kind: 'travel'\|'journey'\|'drive', pl, instant, trip, mode, opts }` | `G.travelTo`, `G.journeyTo`, `G.feel.drive` | GLAM 30 (Change first? holds the trip), FEEL 20 (DRIVE: by car after a few drinks becomes a taxi), CHEATS 10 (instant travel), INVITE −5 (going somewhere other than where your guests are coming: a change of plan) |
| `trip` | claim `(pl)` | `G.cheatTrip` (the map's place card) | CHEATS 10 (Be there now), FEEL (DRIVE: Drive there, or a friend drives, or a taxi after drinks): all add their way to `ui.goSheet` |
| `routine` | filter `(habit, p)` | `G.routineNow` (and `needs.js` `choose`) | DUTIES (sim/own.js: a skipped go-see, running late) |
| `decide` / `decided` | claim / emit `(p, force)` | `life.decide` | LOOPS 30 (the fair), FEEL 20 (hurricane shelter), INVITE 18 (someone you asked: on the way, to you, a seat or the floor beside you), SKILLS 10 (your guests), OUTINGS 8 (out with someone), MOODS 7 (an hour alone by the water, drifting over to someone) / build mode's seats |
| `talk` | claim `(npc, phone)` | `G.social.talk` | TOWN (news or a question first) |
| `talkMenu` | emit `{ npc, mood, lines, choices }` | `ui.converse` | LORE 15 (their stories, opinions, a chat's aside), OUTINGS 14 (what they did, or heard), MOODS 13 (their face wears the mood; "You seem far away"), ARCS 12, NIGHTS 12, FRIENDS 11, LOOPS 10 (ask for a recipe, the fair), TALK 9 (Chat becomes a conversation now and then), SKILLS (charm); then `ui.converse` hands the whole list to `G.converse.shape` (TALK: the few first, More… for the rest). MOODS and OUTINGS add only to the main menu (`G.converse.isMain`) |
| `hush` | claim `(a, b, withPlayer)` | `G.social.exchange` | TOWN (small talk waits for a scene) |
| `menu` | filter `(items, o)` | `G.skillMenu` | COZY, TIDY −5 (a thing lying about: Put it away, Pick it up, its own acts marked `tidy` done for real; a bed: Make the bed; a bed or a closet: Tidy the room…) |
| `blocking` / `back` | claim | `ui.blocking(skip)` / `ui.back` (Esc) | cook, build mode, fishing / fishing 40, People 30, build 20, cook 10 |
| `sound` | filter `(state)` | `sound.update` | FEEL 10, SKILLS (your party's music) |
| `diary` | emit `(pane)` | the Journal's diary | SKILLS, VENUES, LOOPS, INVITE (Ask someone, beside today's Go) |
| `hud`, `close`, `rebuilt` | emit | `ui.hud`, `G.onClose`, `G.rebuildScene` | WILD (forecast) / ROMANCE / COZY, LOOPS (and TIDY: the things lying about, where the pieces now are) |
| `needNote`, `hours` | filter | `ui.needNote`, `G.venueHours` | COZY ('' = not now) / FEEL (shut for a hurricane) |
| `noteKinds`, `write` | filter / claim | `G.notes.kinds`, `G.notes.write` | ROMANCE (a love letter, something sent) |
| `danceHere`, `move` / `moved` | claim / emit | `G.danceHere`, the player's movement | SKILLS (clubs at night) / FEEL (the car or the boat moves you) |
| `inner` / `innerShow` | filter `(text, item)` | `ui.inner` when a line is queued / when its turn comes ('' = drop it) | MINDS (notes the place and hour; drops what's stale, doesn't fit or was just thought) |
| `greet` | filter `(greet, npc, { phone })` | `social.talk`, after ROMANCE's hurt hello | MINDS (still cool after being stood up, sorry, the first hello after an evening); TIDY −20 (they came home to the room you tidied) |
| `remembered` | emit `(npcId, kind, data)` | `G.memory.note` | MINDS (a date's verdict onto its evening, the inner voice's events), FRIENDS (a friend covers for you, takes your side; a close friend is hurt) |
| `now` | emit `{ add, out, me }` | the Now card's `lines()` (ui/ease.js) | OUTINGS (someone you like is out with someone: Go), CALM SCREEN (Let time pass · Wait, when you're settled) |
| `leanIn` | filter `(true, live)` | drama.js `play()`, before a generated or staged scene takes the camera | CALM SCREEN (`false`: it plays in place, `live.quiet`) |
| `journal` | filter `[tabs]` | `ui.openNotes` | OWN (their diary), DAYS (Days out) |
| `bubble` | filter `(b, list)` | game.js `addBubble` (every speech bubble, `G.say` included); `false` drops it | CALM SCREEN (queued in a full room, shortened) |

`talk` (claim) also has MINDS listening first (priority 50): it only notes when you last spoke to someone, and never claims.

Still wrapped (a function of another module replaced, on purpose): the cheats' `G.social.rumour`, `G.memory.note` and
`G.work.tick` (rules that veto inside other modules' own APIs), and `sim/map.js` riding on `G.build.camera` (it runs every
frame, paused or not, which no hook does).
<!-- ==== /TIDY ==== -->
<!-- ==== EASE ==== -->
## Getting about with ease: Now, who's this, money sense, notices, one Go (`ui/ease.js` as `G.ease`; words `world.lines.ease`)

- **Now** (the card under the needs): what's worth doing right now for whoever you play, three lines at most, most useful
  first (`G.ease.lines()` scores them): your plan happening now or within the hour and a half ("Grant is here ♥ · Talk" once
  you're both there, "You're here · Grant isn't yet"), an invitation waiting (Answer opens the note), an urgent need ("You
  haven't eaten since lunch": the nearest place open from `lines.ease.eatAt`, or "right here"; "It's late · Bed is 6 minutes
  away": Home), tonight's party from five (Go), someone you like in the room (Say hello) or where they are (Go), a plan later
  today, a milder need. One tap goes: `G.goTo` / `G.travelTo` (so GLAM's "Change first?" and the journey stay), or, for someone
  in the room, the same walk-over-and-talk a tap on them gives (`G.ease.tapOn`, through `G.input`). It is drawn only when
  something changes (each line keeps its element: no flicker; new ones fade in), rechecked every second, hidden at once
  during a conversation, a panel, a scene (`drama.live()`), a moment, build mode, driving or sailing. Folds to "Now · 3" (the
  header; `settings.nowFold`). When you last ate is noticed from food going up (`state.ease.ate`).
- **Who's this**: rest the mouse on someone (a third of a second), or hold a finger on them (half a second: CALM SCREEN shows it with the long-press list), for a small
  card over their head: their name (what they do if you haven't met), where you stand in words (`G.relations.standing`, the
  People panel's words, never numbers), a public tie, what they're doing now (`G.wants.wants`), and your plan together. Only
  what you could know: no secrets, no designer's notes. A tap still walks over and talks; the tap that ends a long press is
  let go (a `pointercancel` is sent so the input forgets it), and a long press never brings up the browser's menu.
- **Money sense**: prices on what costs money (plans, a drink for someone, the date cards, taxis, the diary's invitations).
  A plan you can't afford asks first (`G.ease.afford`: ask anyway, ask if they'd treat you, something else; the date picker
  says it inline, `shortOf`); an invitation you can't afford likewise (`G.ease.acceptInvite`: yes, their treat; yes, I'll
  manage; not this time). Whoever invites you means to pay: an accepted invitation's plan has `treat: <their id>` (and
  `payer: 'them'` if you said so), so "Our …" offers "{who} pays" first in their own words (`lines.ease.treat`), and at a
  restaurant the bill's **Who pays** starts on them with their line (`G.ease.hostOf`, `lines.ease.treatBill`), if they can
  afford it. Real money stays real; the cheats still override.
- **Notices that don't pile up** (`ui.toast(t, s, { pri, key, stale })`): `pri` 2 matters (people, plans, notes arrived),
  1 the default, 0 routine ("12 minutes by taxi", "Saved", "Note sent", "Stopped"). The queue is ordered by priority; a more
  important one cuts a routine one short; a routine one waiting behind anything goes straight to the chip, and is shown
  briefly otherwise. A `key` merges (a newer card with the same key replaces the one still waiting: one arrival card;
  "Grant is here" replaces the hour's reminder), `stale()` drops one whose moment has passed when its turn comes (a reminder
  for a plan you're already at, which is also never sent if you're there). The same notice again is counted ("×2" in
  Lately) instead of shown twice. Lately keeps all forty.
- **One Go** (`ui.goSheet(pl, extras, { title, text, only, back })`): the Map's places and pins, "Your usual places", Who's
  where and a person's page in People all open the same sheet at the foot of the panel (the map stays open, the pin lights
  up and a dotted line runs to it): one clear **Go** (the way you chose last time, unless that's a long walk; else walking
  when it's short, your own wheels, a taxi you can afford) and the other ways beside it, each one tap. FEEL's "Drive there
  yourself" and the cheats' "Be there now" join as extras. With no panel open it is the quiet box.
- **Your route on the ground**: while you walk somewhere (a tap, a journey, to your table) a soft dotted line runs along
  `me.path` to a little ring where you'll stop: drawn from the path you already have (no searching per frame), clear of
  your feet, gently moving the way you go.
- **Your usual places**: somewhere you stay a little while (twelve seconds) counts as a visit (`state.ease.usual`, keyed by a place's
  id or its door, forty kept); the four you go to most (twice or more) top the Map's list, your own house as "Home".
- Play-test: `node tools/tests/ease.mjs [port] [outDir]` (desktop 1280x800 and a phone 390x844).
<!-- ==== /EASE ==== -->
<!-- ==== CALM SCREEN ==== -->
## A calmer screen, quieter nights, doing it from where you are, quick skips, a phone in one hand (`ui/calm-screen.js` as `G.calmScreen`)

Joins through hooks (`tick`, `overlay`, `back`, `blocking`, `now`, and two new ones, `leanIn` and `bubble`) and a few marked
lines: game.js (`G.thingAt`, `G.actionsFor`, `G.goUse`, the bubbles and names), ui.js (the top text, the chip), sim/drama.js
(two lines in `play()`), core/input.js (the thumb stick, a double tap, the right button) and ui/ease.js (three lines).
- **The HUD breathes.** Walking (half a second of it), the needs card and the Now card fade to a whisper (`.ui.walking`); a Now
  card with something that matters on it (score 80+: a plan now, an invitation, a pressing need: `.now.urgent`) and a needs card
  with a nudge in it stay clearer; stopped (most of a second), they come back. Hover brings one back at once.
- **One text at the top at a time.** The place's banner now sits where the inner voice speaks (under the bar; a subtitle at the
  bottom below 1100px, like the voice) and they take turns: a banner cuts a line short (a line from before you came in), a line
  waits while the banner is up; a notice that isn't about people or plans (`pri` < 2) waits while either shows (eight seconds at
  most); people and plans wait only for the banner (`ui.topBusy()`). The middle of the screen stays clear.
- **The chip lets routine news go**: a routine notice (`pri` 0) no longer counts after 45 s, an ordinary one (`pri` 1) after four
  game hours; both stay in Lately. Opening Lately marks everything seen, as before; notes stay until read.
- **Names** (`whoNames`) are smaller (3.9 units for the cast, 3.6 for others, was 4.6) and shrink and fade with distance (to .82 of
  that and .36 alpha); whoever is meeting you stays clear. Someone speaking has no label: a known speaker's name is on their bubble.
- **Quieter crowded nights.** A generated or staged scene (`v.gen`: drama's own generated scenes, the town's, a party's, arcs'
  scenes and dilemmas) takes the camera only when one of them is close to you (`G.calmScreen.close(p)`: dating, lovers, a romance
  40+ either way, friendship 60+, a close or best friend (`G.friends.stage` ≥ 3), a date planned within twelve hours, someone whose
  summer you know (`state.arcs.a[id].told`)). Otherwise it plays in place (`live.quiet`): bubbles only, a soft pulsing "…" over
  them (at the edge of the screen, with a little arrow, when they're out of view), no step-in afterwards, and a `choose` beat only
  if you're within five tiles. The written vignettes (the summer's story) still lean in. The Now card stays for a quiet scene.
- **Bubbles never overlap** (game.js `speech`): a long line wraps wider (122 units) rather than taller; one that would sit on
  another moves beside it, then above it (never under the top bar: `G.hudTop`, measured by calm-screen; never off the edge),
  with its tail still pointing at the speaker; what matters is
  placed first (scenes, someone talking to you), small talk after. In a full room (`bubble` hook) a new line waits for one to
  finish (3 at once on a phone, 4 on a desktop; 2 and 3 with more than 8-10 people); small talk far off is let go; a scene's line
  never waits behind small talk (the small talk ends); one person says one line at a time; lines are cut at a sentence (110
  characters for small talk, 160 otherwise). Small talk makes way when the list is capped (it used to push out a scene's line).
- **From where you are** (game.js, CALM SCREEN block): a tap on a chair, sofa, armchair, bench, lounger or daybed walks you there
  and sits you (or lies you) down, no menu; a tap on a bed walks you there and offers its list (at night "Sleep till morning"
  first); a tap on someone walks you over and talks, following them if they move (re-pathed every 0.45 s, talking within 26
  units; someone out of reach but near is talked to from where you are); a finger gets 1.7x the room and the nearest person under
  it wins. **Right-click** (mouse) or **hold a finger** (half a second) on anything for a small list of what it offers
  (`G.actionsFor(o)`: the same list E gives, the acts, the `menu` hook's additions); each item walks you there first and then does it
  (`G.goUse(o, then)`). On someone: their name, where you stand and what they're doing, Talk to, their page, Write to (a finger
  also shows ease's who's-this card). On a way out of a room: where it leads. On bare ground: Walk here, Let time pass…. A
  click or tap outside closes it and does nothing else; Esc too; on a phone it is a sheet from the bottom. The mouse lights what's
  under it with a soft glow (a ring at a person's feet). A right-click never walks you (core/input.js ignores other buttons). E
  still works.
- **Quick skips** (tap the clock, T, or "Let time pass · Wait" on the Now card when you're settled): An hour; Until tonight (7:30pm,
  before a quarter to seven); Until the night's do (a `world.nights` night, a calendar special, else the weekly party at 10pm:
  stops early enough to walk there); Until a plan of yours (25 minutes plus the journey before it); Until morning at home from
  eight at night (or when tired): you walk to your bed and sleep as the bed does; out late, Home to bed. You can wait at home or
  seated; elsewhere the nearest free seat is found and you sit first (none: only Home to bed). Time runs fast under a soft veil
  (the clock, a thin line for how far, Stop), about three and a half seconds whatever the length, 18 game minutes a frame at most,
  so everything that ticks by the minute (needs, notes, plans, the town) does so as it would; seated, energy drains a little
  slower; ten extra people decide each frame. It **stops early** for a dialog (the telephone, a knock, a scene asking you), a
  moment or a scene that touches you, a note, news about people or plans (`pri` 2), someone you like (fondness 40) walking in, or
  a plan coming due (40 minutes); a word in the inner voice says who or what. At the end the town settles behind a fade.
  `G.calmScreen.options()`, `start(o)`, `stop()`, `running()` for tests.
- **A phone** (`pointer: coarse`, and 640px or less): 40-44px targets (HUD buttons 40px with a taller touch area, the talk box's
  choices, the Now card's rows, chips, rows, the hint pill); the name in the top-left pill hides below 400px so seven buttons fit;
  every panel is a **sheet from the bottom** (a grabber at the top), and so are the long-press list and Let time pass. **Swipe
  down** (from the top of its scroll) or **right** to close a panel, the talk box or a sheet; it follows the finger. A one-finger
  drag on the world shows a **thumb stick** where it began and steers you (push far to run; `input.analog`); two fingers look
  around (the old drag to look stays for a mouse). A double tap is one tap (on the world and on buttons). Safe areas are kept
  (`env(safe-area-inset-*)` on the sheets, the banner and the veil).
- Play-test: `node tools/tests/calmscreen.mjs [port] [outDir] [tag]` (desktop 1280x800, phones 390x844 and 430x932 with touch;
  a crowded night; a skip that stops early for a plan and for a note; an old build gets the screenshots only).
<!-- ==== /CALM SCREEN ==== -->
<!-- ==== MINDS ==== -->
## Minds: a voice that fits, people who remember, people who notice, crowds that behave (`sim/voice.js` as `G.voice`, `sim/regard.js` as `G.regard`, `sim/crowds.js` as `G.crowds`; data `world.minds`)

- **The inner voice fits the moment.** `G.voice.ctx()` is where you are, when and with whom: the hour and its part of the day,
  indoors or out, the kind of place (your home or someone else's, a restaurant, diner, bar, counter, shop, the beach, the water,
  the street, a garden, tonight's party, and the world's own kinds such as the club), season, weather, dark, and company (a
  date, whoever follows you, people you know near, a crowd, alone). `fits(text)` says no to a line that names the wrong hour
  ("this morning" at night, "golden hour" at noon), a room outdoors or the sea indoors, the sun in the dark or the rain, the
  wrong weekday, or (for its own thoughts) a place you aren't at. Data lines can be tagged (`{ t, h, at, not, se, wx, with,
  d, dark }`) and a tagged line that fits is preferred; `G.voice.pick(list)` is the fitting choice for anyone's lines
  (cozy, the sea, the garden), falling back to what they'd have said.
- **Every line is checked twice** (the `inner` and `innerShow` hooks in `ui.inner`): queued, it is stamped with the scene and
  the game time; when its turn comes, a line that waited while you went somewhere else, or into another hour, or no longer
  fits, is dropped; the same words aren't thought twice within a few minutes (its own thoughts: two days). Story lines (the
  opening, a scene's `inner` beats: `{ story: true }`) are told as written, unless hours and a world away.
- **Thoughts of its own** (`think`), rarely (Calm: two and a half hours of game time between thoughts of a kind, half that between
  any two; Lively under a third of that), never over a dialog, a moment, a journey, a date, a scene or people talking near you, and
  only with nothing else waiting: taking someone over (`intro`: their own words, waking only in their own home in the morning,
  then the place and the hour), walking in somewhere for the first time today (now and then: the room, the party, one of the
  cast here as you see them now, coloured by what just happened between you), and afterwards (`event(kind, { who, v })`: a
  date and how it went, an evening as friends, a kiss, a row, a scene you saw, being stood up, being treated, a party you were
  at a while), when you're somewhere it would come back to you and, for most, not still beside them. `game.js` hands the
  arrival's old noticing and party line to it when `world.minds` is there. Saved: `state.voice`.
- **The evening remembered** (`G.regard`): a plan with you that happens (`pl.happened`: `doPlan`, a date, a dinner) is kept
  as an evening (`state.regard.eve`: who, what, where, a date or not, how it went from the date's verdict, who paid). After
  it: the other one remembers it (`G.memory` `evening`; a date is `date`/`date_flat`), the first hello after is warmer, in their
  own voice ("Last night was lovely": the `greet` hook), the morning after a note if they're fond of you (more often for a
  date, a romantic, the kind; Calm thins it; not if you've talked since). People in the same room saw you together: a friend
  of you both is pleased (a heart, `saw_together`), the partner of the one you were out with minds (a frown, cooler to you and
  to them, `saw_with`, sometimes a row between them later through `G.lives.happen`), someone sweet on you is ROMANCE's
  jealousy; a partner who wasn't there may hear of it some hours later.
- **Stood up**: whoever you stood up stays cool for a day or so (longer if proud, jealous, hot-headed or it was a date,
  shorter if kind): a cool hello and a frown, then a word that lets it go and a little warmth back; a good evening or an
  apology (Quarrel… → Apologise, now remembered as `apologised`) mends it at once. Stood up yourself: they're sorry next time
  (`stood_you_up`). Rows, insults and thrown drinks are remembered too (`quarrel`, `insulted`, `drink_thrown`).
- **Memory words**: `G.memory.when(t)` is said the way people say it ("tonight", "this afternoon", "last night", "yesterday
  morning", "on Friday", "earlier this summer"), `then(t)` the same as a thing ("Thank you for Friday"); lines get {when},
  {When}, {then}, {Then}; anyone's own lines come first (`world.romance` voices `memory.<kind>`).
- **Noticing you**: walking into a room (or another room of the same building, or up to a spot outdoors), up to two people you
  know (three on Lively) react, staggered, each at most once in an hour and a half: a cool look away or a flicker of a frown
  (a rival, a sulk, someone you stood up, a partner who saw you with someone), a glance (an acquaintance), a turn and a smile,
  a small wave (a friend; from a table, "come and sit with us"), a heart (someone sweet on you, or last night's date), and
  now and then someone very fond of you and free (not working, not mid-meal, no plan of their own) gets up and comes over to
  say hello, once you're clear of the door. Standing people turn (`p.glance`, honoured by `turnToTalk`); seated people
  emote (new emote kinds `wave` and `smile`). Words rarely, one per arrival at most.
- **Crowds**: strollers (`sim/extras.js`) walk in twos and threes now and then (`together`), side by side at one pace, and
  step aside to pass each other; in a room, the crowd walks in from the door when its hour comes and out by it when it goes,
  a few at a time (one path each, at most a few a second), and is never stood on a chair, a table or a plant
  (`G.furnished(sc)`: tiles under furniture that isn't underfoot). Named people in the scene you're in keep a little room
  (`sim/crowds.js`: a bucket grid after everyone moves, a nudge across your way when walking, apart within the tile when
  standing; never the one you play, anyone held, seated or lying, never into anything solid; no path searches). Restaurants:
  guests wait a moment just inside the room's door to be seated (the host turns to them) and a party of two comes in one
  after the other; counters have a queue that steps up as the one in front is served; nobody new comes in during the last
  three-quarters of an hour, and near closing the tables finish up one at a time; a seat kept for someone on their way to it
  isn't given to anyone else.
- **Speech** (`sim/voice.js`, SPEECH; data `world.minds.speech`): what people say to you fits them as well as the moment.
  `sctx(p)` is the speaker's moment (the hour, the kind of place they're in, sitting or standing, their act, the telephone,
  alone with you or not, minutes since you last spoke, who you are to each other). `speak(p, list, vars)` picks from a pool:
  a tagged line only where it fits, a line whose words need a moment (`cues`: "Sit." standing in the street, "paint on my
  hands" when not painting, "look at you" on the telephone, "your mother" to their own child, "back again" when you haven't
  just spoken, "new face" to someone they know) only in it, never a line naming you as if you weren't there or naming
  themselves, and the freshest (not said to you in two days, by them in four hours, by anyone near in an hour), so pools rotate.
  `social.line`, `say`, converse's reactions and questions, romance's voices, lore's leads and background lives all choose
  through it. `hello(p)` and `beat(p)` make the opening (above); a rumour about you is told with "you" in it. Every line shown
  is remembered (the last `talkMenu` hook, which also adds the hello's spare beat if nothing else took its place, drops the
  same words twice in a row and lower-cases a place name dropped mid-sentence). Saved in `state.voice` (`spoke`, `by`, `any`, `met`).
  Play-test `tools/tests/speech.mjs` (several players, many moments, the whole talk menu; a transcript with its slips flagged).
<!-- ==== /MINDS ==== -->
<!-- ==== LIVES ==== -->
## Their own lives, and moods you can read (`sim/outings.js` as `G.outings`, `sim/moods.js` as `G.moods`; data `world.outings`, `world.moods`)

- **Plans with each other.** Each morning (`pace.planAt`) a few plans are made (`pace.perDay`, `pace.gap` minutes apart, one
  each a day): the world's `pairs` (who, which kinds, how often; a group goes when `need` of them are free) and anyone else
  close enough (friendship 35+ both ways, not family) with a kind that `suits` them both. A plan is a kind (`kinds`: places, the
  first open and not refused; hours; minutes; what they do; `venue`; `away`) at an hour both are free by their routine (not
  `busy`, not past a `curfew`, not on a plan with you). At the hour the `decide` claim (priority 8, below your party's guests
  and after a plan with you) sends them: one table at a restaurant (`G.venues.pickSeats` + `reserve`, then the venue seats and
  serves them), side by side at a place's spots (facing each other), out on the water for a sail (gone from the dock until
  it's over). They dress for it, and their card says so (`p.mind.why.kind = 'outing'`, `lines.nature.mind.outing`). Plans the
  player slept through happen without you. You (whoever you play) are never in one: invitations to you are the notes'.
- **How it went.** Closer both ways (the story's own ties drift at most 25 from where relations.js put them); a happy mood.
  Now and then (`rows`: odds, what it was over) it goes wrong: they fall out (`G.lives.tell('fallout' | 'quarrel')`, so the
  town stages it and people may ask your advice), keep away from each other (`state.outings.feud`) and make it up a day or
  two later over coffee or a drink (`makeup`). Rivals who meet by chance in the room you're in have a cold word and keep a
  wide berth. A romance the world allows (`hearts`) moves on, never further than `to` ('crush', 'kiss' once, 'dating'), the
  kiss only at its places and hours, seen only if you're there (`G.pair` kiss, a line in the inner voice, through `G.calm`),
  otherwise offscreen, and a secret one is never a rumour. Nobody proposes, gets engaged or marries.
- **Hearing about it.** If you're there they talk (`talk`, `talkPairs`, through `G.calm` 'chatter'); afterwards the town
  overhears it (events in `state.life.ev` with `o: 1`, which lives.js leaves out of its own weekly budget; `overheard`
  templates merged into `world.town.overheard.news`), a friend tells you in conversation (`told`, the `talkMenu` hook, each
  once), the Now card shows "Alix is at Ondine with Celeste · Go" (the `now` hook, ui/ease.js) when someone you like is out,
  dinners and nights out become rumours, and what they think of each other (lore's "What do you think of…") follows the
  feelings. `G.outings.debug` (`plan()`, `list()`, `log()`, `force(kind, who, inMins)`, `row(a, b)`) for tests.
- **Moods** (`G.moods.of(p)` = `{ k, w }`): heartbroken (a break-up), hungover (the morning after a night out: their evening's
  routine, an outing, or what they drank where you saw), angry (a row), avoid (a feud with someone in the room), love (the
  one they're seeing, or a kiss, in the room), sad (low mood), happy (a good afternoon, high mood). `feel(id, k, hours, w)`,
  `clear(id, k)`; G.lives news and outings feed it. Every 1.5 s, for the room you're in, `p._ml` (the look) and `p._pace`
  (people.js): a lighter step (happy, love), slower with the head down (sad, heartbroken: the painted head drawn lower,
  `figImg`), sunglasses indoors and a hand to the head (hungover: `shades`, the `hold` cell), a quick stride with arms folded
  (angry, avoiding: the `fold` cells), a glance away from the one they're angry with and toward the one they love (`p.glance`),
  a rare emote. What they do (the `decide` claim, priority 7): heartbroken (or sometimes sad) goes to sit alone for an hour at
  the spot of `alone` furthest from anyone, facing the water; avoiding someone leaves the room when they come in
  (`G.wants.force` home, `avoidGap`); in love drifts over to stand by them. Portraits wear it: `G.portrait(p, mood)` with
  'happy', 'sad', 'hungover' (big tortoiseshell Jackie O sunglasses over the eyes), 'angry', 'love' (restyle.js `moodFace`, from
  the eyes and mouth `beauty()` found, an eye found where no eye could be put back where the painted faces have them; Alix's glow
  kept); the talk box uses it. **Kind words**: a mood adds "You seem far away" (`talk.<mood>.ask`) to the talk menu once a day;
  their answer (their `voices` first), then two kind replies and a wrong one: the kind lift their mood, warm them to you,
  shorten a sad or angry spell and are remembered (`kind_word`); the wrong cost a little (`wrong_word`). Saved as
  `state.moods` (episodes, what was asked, pruned) and `state.outings` (plans, the log of 40, feuds, mends, hearts).
<!-- ==== /LIVES ==== -->
<!-- ==== ARCS ==== -->
## Their own summers, choices that come back, a reputation (`sim/arcs.js` as `G.arcs`, `ui/arcs.js` as `G.arcsUI`; data `world.arcs`)

- **Their own summers.** Each of the cast wants something this season (the wish in the last chapter of their story), in
  three to five stages. A stage comes when its `need` is met: points (a little most days by themselves, `pace.drift`; more
  when you help, fewer when you get in the way), days since the last stage, and any condition (a weekday and hours, a flag,
  another arc's ending, a set piece that has happened). Only one stage a day. Skipped hours are lived day by day (up to a
  week). Whoever you play has their own summer paused. You see it only in the world: the line they add when you talk
  (once a stage, again a day later), what you notice when they're near (the inner voice, soft-gated by `G.calm`), a word
  under their breath, where they go (`G.wants.force` once a day in an hour range), things that appear (`props`: drawn by
  ui/arcs.js on or by a piece of furniture, by a building's door outdoors, or on a tile; looked at with E, or from the
  menu of the piece they sit on), scenes you come upon (`G.drama.stage`, where you are, with a choice that helps or
  hinders; people walking in from elsewhere are dressed for the place), and a rumour the overheard talk can pick up.
- **Learning it** (no list, ever): once you're close (`gate`: friendship, or romance, and trust above a floor), the talk
  menu has their own question ("You've got sawdust in your hair, Theo."); they tell you, and from then on a second choice
  ("About the catboat…") offers the help or the hindrance their stage allows (time, money from your purse to theirs,
  an introduction to someone you've met, a drink, a word). It is remembered (`helped`, `tempted`, `lent`), moves
  feelings, trust and the town's view of you.
- **Endings**: the first whose `if` holds (help, hurt, flags, other endings), `early` ones as soon as they hold. An ending
  sets `arc_<id>_<ending>`, leaves its rumour, feelings (`rel`), their opinions of each other (written into
  `world.lore.people[x].opinions`, kept in `state.arcs.op`, so "What do you think of…" says it), a home moved (`home`, kept
  in `state.arcs.home`), a new habit (`goes`), a prop, a note or a gift for whoever helped, and the line they say about it
  afterwards (twice at most). An ending holds for the season; `open` ones start a new chapter when the season turns
  (`open: n` picks up at stage n: a hull still on its trestles).
- **Choices that matter** (`dilemmas`): presented in the world, when their conditions hold (an arc's stage, closeness,
  trust, the hour, what you chose before), at most two a day: `talk` (they bring it up when you next talk: a `talk` hook
  claim, before the town's news) or `scene` (you come upon it, staged near you; if you didn't watch it, it can come again,
  three times at most). Each option moves trust (`state.arcs.tr`) and feelings at once, is remembered in their words
  (`G.memory`: `secret`, `told`, `covered`, `honest`, `took_credit`, `gave_credit`, `warned`, `snooped`, `sided_with`...),
  can nudge an arc, and queues what comes back days later (`state.arcs.q`): a note, an invitation (a real plan), a line
  when you next meet (`greet` / `tell`), someone who comes to sit with you (on arrival, or comes to find you at your table),
  someone who gets up and leaves when you walk in (`avoid`; also anyone whose trust in you has fallen far), a rumour. The
  step-in choices (drama.js) and the town's memories feed the same trust and reputation through the `remembered` hook.
- **A reputation** (per person you play, per circle: `world.arcs.circles`, e.g. the old families, the locals, the Summer
  Set): `kind, wild, glam, heart, reliable, gossip, generous, snob`, moving slowly (diminishing as they grow) with what you
  do: the memory kinds (`rep.memory`), drink and blackouts, the sea at night, a rumour you start (Gossip…), a break-up,
  being at a set piece, help and hindrance, the dilemmas. Whoever saw it counts fully; every other circle hears a third.
  Shown only in words: a hello from someone who doesn't know you well (`greet` filter), invitations from people who've
  heard (`rep.invite`, every day and a half or so), a rumour when the word for you grows stronger (overheard talk picks it
  up), and at the top of People → Everyone you know ("The town thinks you're kind and a little wild", then each circle
  where it differs). Never a number.
- Hooks: `talk` (claim, priority 5: a dilemma first), `talkMenu` (12: their line, the question, "About…"), `greet` (filter,
  −5), `remembered` (emit), `tick`, `draw` (props), `act` (25) and `hint` (35) near a prop, `menu` (−5: a prop on a piece).
  Saved: `state.arcs = { a, d, tr, rep, q, g, av, sit, k, op, home }`, all created when first needed (old saves load with
  none). `G.arcs.debug` (`state`, `advance`, `help`, `finish`, `tell`, `dilemma`, `choose`, `later`, `scene`, `why`, `pass`,
  `invite`) for tests; play-test `node tools/tests/arcs.mjs [port]`.
<!-- ==== /ARCS ==== -->
<!-- ==== NIGHTS ==== -->
## Big summer nights, and best friends (`sim/nights.js` as `G.nights`, `ui/nights.js`, `render/nights.js`; `sim/friends.js` as `G.friends`, `ui/friends.js`; data `world.nights`, `world.friends`)

**The nights** stay drama.js's calendar (the invitation the morning before, the dress code, the arrival lines, the beats); each
calendar id with an entry in `world.nights` becomes an event with a build-up and its own play.
- **Build-up**: a card days ahead (`ahead`), who's going with whom seeded as gossip two days before (`buzz.pairs`, from the
  guests' companions), the cast mentioning it in conversation (`buzz.lines`, or who they're going with), "Go to … together?" in
  the talk menu (they find you there and come along, `noticed` as who you came with; never come and they write), and the
  afternoon's thought about what to wear at home (`wear`); GLAM's "Change first?" still stops you at the door.
- **Who comes**: a `decide` hook (priority 15) brings the night's `guests` at their own hours (`at`, `leave`) with their companions
  (`with`: they travel together and stand beside their lead), in a zone of their own (`zones`: tiles or a scene's spot ids, checked
  against what's solid), dressed for it (white for the White Party: the whitest outfit they own); roles: `host` (to the front row,
  to the tower when it's poured), `auctioneer` (the lectern), `photographer`, `player` (the polo: ridden as their pony during
  the chukkas), `skipper` (the regatta: aboard, off the map, during the race). A `crowd` from the town (a share of some roles,
  by a hash) fills it. `phases` move everyone (into the pews for the lots, onto the field at half-time, the dance); a `decided`
  hook puts anyone else who came (tonight's party) into the pews too, and dresses them for the code.
- **Being there**: outdoors a night is "there" only near it (`near` [x, y, r]); drama.js's arrival lines and dress code and GLAM's
  "Change first?" now ask `G.nights.near(e)` / `G.nights.dest(e, dest)` (one marked line each), so the White Party's code isn't
  applied on Main Street. A daytime set piece (`day: true`, the polo) is not tonight's party once it's over (its special entry
  hides itself after `to`).
- **Things to do** (E with nothing in front of you: the night's own menu; and the night's things can be tapped):
  the **polo** (Thursday 2:30–5:45, the Ashby field): eight ponies at the gallop after a ball (Charlie and Nick ride theirs), watch a
  chukka from the rail, champagne in the tent, a hat from the milliner's table (real money; worn outdoors, drawn on the head),
  stand with someone (noticed), tread in the divots at half-time (walk over them), the hat contest at five (judged by polish,
  style, the hat). The **regatta** (Wednesday 4 pm into the night, the marina): five boats round the course in game time,
  crewing for a skipper you know (`crew.min` friendship: `G.feel.race` with them aboard; their line by how you finished), or
  watching from the wharf and cheering a boat (the gun, the mark and the finish with the camera leaning out), the results board,
  then lanterns strung on the docks after dark, champagne in a paper cup, dancing, the end of the pier with someone. The
  **Benefit** (Tuesday 7:30–11:30, the Village Theatre, black tie): champagne in the lobby, the catalogue, a paddle, your seat
  in the pews, and each lot at its hour on the easel with the bidding card (`ui/nights.js`): raise, jump, let it go; rivals bid
  their own money up to their limit; sold, paid with real money (the cheats make it free) and delivered (art to your house's
  storage, an outfit to your closet, a thing to your bag); the donor, the outbid and the host notice; lots you're not there for
  go to the room. The **White Party**: the champagne tower (poured at 9:24, a moment), a glass from the top or the bottom,
  oysters, the photographer (alone or with someone: a photograph in your bag, and a rumour). **The Fourth**: claim a picnic spot
  from five (the best go to strangers every 25 minutes from six; the cast have their own blankets), sit on your blanket, ask
  someone to join you, a sparkler, the fireworks with someone (romantic or a friend's way, an inside joke), the sea at midnight.
- **Being noticed** (`noticed(other, 'came'|'stood')`): their warmth, a rumour, a frown from someone who can't stand them, a
  smile from a friend of you both, ROMANCE's jealousy only if it's romantic, a shared thing for FRIENDS.
- Drawn through the `draw` hook (hats, ponies, divots, boats, lanterns, the tower, the lectern and easel, paddles, blankets) and
  the `overlay` (lantern glow, the flash), only in view and only while the night is on. Saved: `state.nights = { go, sent, n:
  { key: { lots, paddle, blanket, onBlanket, stomped, contest, crewed, pick, order, ... } }, hat }`, the last eight nights.

**Friends** (`G.friends`): per pair `state.friends.arc['a|b'] = { n, k: { kind: count }, st, best, seen, hurt, jokes }`.
- **Stages**: acquaintances (met) → friends (friendship 30+, both ways averaged) → close friends (55+ and two things done
  together) → best friends (72+, four things of three kinds, said out loud: by them after a good evening, or by you from
  Friends…; two best friends at most). `G.friends.stage(npc)`, `word(npc)` (", but hurt"), `standing(p)` for People (one marked
  line in `ui/relations.js`, before the plain friendship words; and `section(p, sec)` on their page: what you've done together,
  your joke, what's borrowed), and the talk header (one marked line in `social.status`). The bible's seeds (`seed`) start as best
  friends. Family isn't friendship.
- **Things only friends do** (Friends… in the talk menu, beside Romance…): a long lunch (a venue's table, plates, two moments, you
  pay half or treat), getting ready together (your vanity: do your face, borrow something, go to tonight's night together), a
  (girls') night in (your sofa, a film, face masks), a swim at dawn, borrowing from their closet and lending from yours (worn,
  given back; lent things come back with a note). Each is staged (both placed, the camera leaning in, a painted card,
  moments met five ways: confide, laugh, gossip, comfort, dare, landing by their nature), or put in the diary when the hour is
  wrong (plan kinds `fr_lunch`, `fr_night_in`, `fr_dawn`; "Our …" stages it). Nights count too (`shared(npc, kind)`).
- **Inside jokes** are born on an evening (`jokes[].at`: the Fourth's sofa, the divots, a lunch's waiter...) and come back days
  later as their greeting (the `greet` hook), and at a night out once.
- **A friend in public** (the `remembered` hook): a close friend nearby answers someone who sneers at your outfit, rows with
  you or makes a scene; covers for you when you stood someone up. **Hurt**: forgotten for `forgetDays` (a note), sided
  against, seen with their rival, stood up: a cool hello, activities refused, until you make it up (sorry, a gift, your joke,
  lunch on you; by their nature) or it fades in six days.
- Hooks: NIGHTS `decide` 15, `decided`, `tick`, `draw` 4, `overlay` 4, `act` 12, `hint` 5 (and game.js's `hint` 25 for its things, the
  one place it needs `target`; `G.targetNow()`), `use` 5, `talkMenu` 12; FRIENDS `talkMenu` 11, `talk` 45 (never claims), `greet` 5,
  `remembered`, `tick`.
- Play-test: `nights.mjs` (scratch) goes to each night at its hour, dressed for it, does the things there, and runs a friendship
  from hello to best friends (screenshots `n-*`).
<!-- ==== /NIGHTS ==== -->
<!-- ==== GAMES ==== -->
## Things to actually play, and setting the table (`sim/games.js` as `G.games`, `ui/games.js` as `G.gamesUI`, `ui/play/*.js`; data `world.games`)

Every one is optional (the quick way is always still there: the menu's old choice, or **Skip** in the game, which does it
the quick way), short (20-60 s), forgiving (no fail state: a miss is a call that floats up and fades, and another ball
comes), and works with mouse, keyboard and touch; on a phone (portrait) each game has its own portrait stage.
- **The frame** (`ui/play/frame.js`): a paper card over the world (the cook's), a canvas stage fitted to the screen (device
  pixels up to 2.25x, only while open), a soft clock, calls in Playfair italic, Skip, and the end card: three stars, the
  verdict in a phrase, whoever was with you in their own voice with their portrait, and what it gave ("Tennis · a little
  better", "Harper · warmer toward you", tips). Keys are the game's while it's open (a capture listener; Escape skips).
  `blocking` and `back` hooks keep the world still under it. `figure()` draws the little people at play from their own
  look (skin, hair); `PAL`, `vignette`, `sunWash`, `label` keep the palette and the soft light.
- **What it gives** (`G.games.reward`): the skill (`G.skills.practise`, by how it went), the mood, the person with you
  (`G.social.bump`, closer if romantic; `G.memory` `played` when it was lovely; FRIENDS' `shared`), their line (their own
  `react.voices[id][game|any][band]`, else the town's), a word in the town when it was lovely and people saw
  (`G.arcs.repAdd(data.rep)`), game minutes (`mins`). Bands: `lovely` ≥ .72, `good` ≥ .45, `gentle`. `state.games` keeps
  how many times and the best.
- **Tennis** (a `tennis_court` prop's menu: "Rally with {who}…", or the club pro): the court from your baseline; a gold ring
  closes on the ball where you'll meet it; swing as it closes (tap, click, Space); left/right or where you tap places it.
  Your tennis widens the window; theirs makes them steadier; a shot past them is a winner. Skip plays a set the old way.
- **Croquet** (a `croquet` prop, named by `data.props`): from above; drag back from your ball to aim and set the strength
  (or arrows and hold Space), run the hoops in order, a roquet earns another stroke, they play their own ball between yours.
- **Dancing in time** (E on any dance floor just dances, no game; E again while dancing offers "Keep dancing", "Dance in time…" (the game) or "Stop dancing"; in the talk menu there "Ask them to dance" dances together (no game, no fade: you both dance where everyone can see) and "Dance in time with {who}…" (More → Together) is the game;
  your own party keeps its menu first): steps drift in from four sides and reach the ring on the beat; arrows or tapping that
  side. The beat is the music's own: `sound.pulse()` (music.js's sequencer records the bars it plans, `STYLES[s].meter`,
  `E.pulse()` the loudest style's bar now) on the page's clock, or the style's tempo (`dance.bpm`) when the sound is off.
  Saint's beams, a party's candlelight, a garden at dusk (`mood`).
- **A cocktail** (the bar cart at home: "Mix a cocktail properly…" / "Mix something for {who}…"; behind a bar on a shift whose
  job is in `data.work`: the chip's "Mix the next order…", which counts as a table served and earns tips): choose a card,
  take each bottle (the next glows), hold to pour to the gold line, shake (tap fast or wiggle) or stir (hold and circle),
  strain, top, garnish. You drink it (`G.drinkThis`), or whoever you made it for does; at your party it counts as your own
  cocktails (`host.noteDrinks`).
- **The helm** (whenever you sail: FEEL's boat, NIGHTS' regatta): a card in the corner with a compass (the wind, the no-go
  zone, your bow, the sail at its trim), telltales that stream or flutter, the sheet (Q in, Z out, the slider) and the
  crew's calls (a header, a lift, a clean tack, a tight rounding). The sail's trim scales the boat's speed (`B.trimK`, read
  in feel.js `boatUpdate`, .74 to 1.06; "Let the crew trim" is a steady .95); the wind shifts now and then (`windShift()`,
  added in feel.js `windFrom`, only while sailing). After a sail trimmed by hand (or a race) the end card, the crew's line.
- **Plating** (the cook's counter: "Plate it with care…" beside Serve; and a kitchen shift, a job with loop `plate`, which
  sim/games.js adds to `G.work.LOOPS`: "Plate the next order…"): the dish as the cook draws it on a white plate; set it, one
  sweep of sauce, a garnish (three or five), wipe the rim. The dish comes out up to .16 better (`serve(boost)` in cook.js).
- **Setting the table and the seating plan** (a seated party at home: the dining table's menu, the diary's "Set the
  table…"; `ui/play/table.js`): the cloth, the china, candles and flowers (real money; in season) and the music, on a
  painted table seen from above with its real chairs (`host.layout(ev).table`); the guests who said yes as name cards,
  dragged (or tapped) to chairs, "Seat them for me" from what you know. Between neighbours it shows only what you could
  know (`G.relations.link`). Saved on the party: `ev.table = { cloth, china, candles, flowers, seats: { chair: id }, res }`;
  flowers and candles also dress the rooms (`ev.decor`). At dinner `host.slotFor` asks `G.games.seatOf(ev, id, n)`; once
  they're seated the evening plays: the table noticed (by its feel: grand, romantic, cozy, fresh, the flowers), a word on the
  music, then each pair of neighbours by what's true (`chem`: rivals, exes, a couple, a crush, friends, warm, cool): good
  ones talk (bubbles, hearts, closer both ways), the worst bad one becomes a scene at the table (`G.drama.stage`, seated
  where they are, with the step-in after; a jealous partner too), remembered (`seated_well`, `seated_badly`). The verdict
  hears it: `host.score` adds `G.games.hostBonus(ev)` (up to +.14 for a set table in harmony and good pairings, down to −.08),
  `ui/skills.js` adds `verdictRows(ev)` (The table, The seating). Romance stays at a look across the table.
- Hooks: `menu` (the court, the hoops, the bar cart, the dining table), `act` 11 (the dance floor), `talkMenu` 2 (dance with
  them), `tick` (the helm, the table, naming props), `blocking`, `back` 12, `diary`; the venue chip (`G.venueUI.providers`).
  Marked edits: audio (`sequencer` bars, `meter`, `E.pulse`, `sound.pulse`, `sound.style`), feel.js (`trimK`, `windShift`),
  host.js (`seatOf`, `hostBonus`, `layout` returned; the near side of the table now sits on its chairs facing it, `up`, as people.js `seatFit` expects, instead of standing before them), cook.js (the plate button, `serve(boost)`), ui/skills.js (`verdictRows`).
- Play-test: `node tools/tests/games.mjs [port] [outDir]` plays each game well and badly (simulated keys, pointer drags and
  taps) and hosts a dinner with a seating plan dragged by mouse, desktop and phone (screenshots `g-*`).
<!-- ==== /GAMES ==== -->
<!-- ==== TALK ==== -->
## A shorter talk menu, and conversations with some back-and-forth (`sim/converse.js` as `G.converse`; data `world.converse`)

- **The menu** (`shape(npc, choices)`, called by `ui.converse` after the `talkMenu` hook, so every feature's choices are in it
  and a test's own hook still sees the whole list): a main talk menu (Chat and Goodbye, not the telephone's) shows at most four
  choices first, scored for this person, their mood and the moment (`score`): a plan happening now ("Our …"), the talk that
  mends a sulk, their mood ("You seem far away", MOODS), their summer's question or "About…" (ARCS, `_arc`), a drink at a bar
  in the evening, a dance, a lore chapter that is due (`G.lore.due`), a flirt when you're seeing each other (a "Flirt…" added
  here, straight to `G.romance.flirtMenu`), Friends… when they're hurt, Part ways when they follow you, Quarrel… with a rival;
  Chat is always among them. Then **More…**, which opens the rest in place, in groups (Talk, Together, Romance, Friends,
  Trouble, and Play as… on its own), in the quiet box. Which choice is which comes from `world.converse.menu.match` (patterns on
  the labels) or a choice's own `_g`/`_k`. What was first stays first while you talk (`state.converse.top`: the same person,
  the same room, within `pace.keepTop` game minutes); only something urgent (80+: a plan comes due, a mood shows) joins it,
  and a choice that changes its name (Come along / Part ways) keeps its place. Keys 1 to 9 pick the choices you can see, in
  order (`ui.js`, TALK block); arrows move between them. A choice may carry `tone` (a small chip before your words),
  `_more` (its group, under More…) or `_toggle` (the More… itself).
- **Conversations** (the `talkMenu` hook, priority 9: it wraps Chat after LORE has wrapped it): now and then (`pace.chance`, a
  gap of `pace.gap` game minutes with the same person) Chat becomes a conversation. They ask you something: their own question
  (`people.<id>.own`, once each), or a topic (`topics`: the season, your family (never kin), who you came with (named from who
  follows you, or alone; not at home), what you make of someone you both know (in the room first), what you want, the sea),
  in their words (`people.<id>.q`, or their role's, `roles`). You answer in a tone: warm, teasing, honest or cool, each your
  own words; "Never mind" leaves it. How it lands (`land`): their natures (`likes`), how you stand (`stance`: a stranger, a
  friend, close, a rival), drink and low mood, the question's own `likes`, and for "what do you make of…" what they think of
  them (their defence, their doubt, relief, then their own opinion from LORE). Good, so-so or badly: their reply in their
  voice (`people.<id>.react[tone]` = [landed, didn't]), feelings (`effects`; teasing that lands adds romance when there's
  some, honesty that lands adds ARCS trust), an emote, the charm skill. A good answer may turn (`turn`): a flirt (if you're
  close in that way and nobody else has them), a chapter of their story (`G.lore.tellNow`), their summer (`G.arcs.about`),
  your inside joke (FRIENDS), or a second question; otherwise the menu comes back under their reply. A line that names the one
  you're playing as if they weren't there ("Grant's shirts", said to Lola by Grant) is never offered.
- **Remembered**: each answer with something to say back (`g`) is kept (`state.converse.ans['npc|me'][qid] = { k, t, g, top, cb }`,
  fourteen at most a pair) and comes back after half a day, within three weeks, once (`back`, in their voice: "You said you
  were a little afraid of the sea. I thought about it on my swim."), with four short replies of your own.
- Saved: `state.converse = { ans, last, top }`, created when first needed (old saves have none). `G.converse.debug` (`ask(id,
  topic)`, `back(id)`, `land(id, tone)`, `top(id)`, `reset()`) for tests; play-test `node tools/tests/talk.mjs` (six people in
  six moments, branching talks, a callback, the keys, the telephone left alone, a phone-sized screen; shots `talk-*`).
- **Slips** (`node tools/check-lines.mjs [world] [--all]`): the same line said by different people, a venue's words for each
  hour it is open (and the engine now picks only the ones that fit the hour: `ui/venue.js` `sayAs`), a plan's lines at the
  hour it ends, pools named for a part of the day naming another, a weekday where it could be today, placeholders that look
  like typos, a hard-coded he/she beside a name placeholder, "man"/"girl"/"ladies" said to whoever you are, notes signed
  twice. Errors exit 1. Runtime guards: a dress code's remark isn't made twice in a day (`drama.js`), a joke that names you
  both ("ladies") only between two women (`friends.js` `both`).
<!-- ==== /TALK ==== -->
<!-- ==== CHILL ==== -->
## Conversations shown, not spoken (`sim/chill.js` as `G.chill`; data `world.chill`)

The CEO, 2026-11-30: "make it more sims 4 style or just more chill. i want my imagination to carry the dialogue." With
`world.chill` (and Settings → Conversations on "Shown", the default; "Spoken: every word" is the old way, untouched):
- **A social action is shown**: one short italic line of what happens (`acts.<act>.yes/no`, or a key such as `heard`, `love`,
  `date`), filled with their name and pronouns and a topic that fits the place, hour, season and their natures; an emote over
  their head (`acts.<act>.emote`); a quiet chip if how you stand changed since the last box with them (↑ warmer, ♥ a spark,
  ↓ cooler, ↓ a chill). Your own words are never written out: your compliment, your joke, your answer are left to you.
- **A quote now and then**: the line the old talk would have said, passed in as `quote`, is shown under the line in their
  voice only if it is speech (a line naming the speaker, or "She…", is narration), short (`pace.words`), not within
  `pace.gap` game minutes of the last one with them, and by chance (`pace.quote`, `pace.hello`). Every existing line is
  kept as the quote pool; nothing was rewritten.
- **Everywhere** (`social.js` `tell`: chat, life, compliment, Tell a joke (new), gossip, talking about someone, a drink, a
  dance, come along / part ways, a gift, a plan asked and an outing after, argue, insult, apologise, a truce, a thrown drink,
  a walk, holding hands, "I love you", a secret meeting, a kiss (then the fade, as ever), a date, just friends, ending it;
  `romance.js` flirts, whose own land/miss lines are the shown line): `tell(npc, act, o, mood, oldLines)` shows the beat in
  Shown mode and does exactly what it did before in Spoken.
- **Their questions** (TALK): the question is the quote (the rare moment they really say something; `pace.questions` thins how
  often a chat turns into one); your answers are tones as actions (`tones`: Answer warmly, Tease her, Be honest, Play it cool);
  how it landed is shown (`acts.answer.good/ok/bad`), with their reaction as a quote now and then; callbacks are `recall`.
- **Story moments** keep words, in one page: a lore chapter is `acts.story` plus its `quote` (or its last line when you can reply to it, else its shortest full line);
  "Mention Sloane" always quotes them (never solved). Any other feature's box (a dilemma, a scene that comes to you, a mood
  asked about) is put in shown form by the `talkMenu` hook (priority -30): narration becomes the shown line, all their words one quote
  on one page (`pace.story` can keep only the last few; 0 keeps all, so nothing a secret or a choice needs is cut), your words left
  out: one shown line (narration, or `acts.aside` for a feature's question) and one short quote (`pace.storyWords`, cut at
  sentences). **Your words are never written out**, by one rule in the talk box (`labels`): a choice's own `act` ("Cover for
  her", "Ask about the sawdust": dilemmas' options and summers' openers carry one in data), else a label made from the sentence
  (`labelFor`): a request becomes "Ask her to …", a question "Ask why" / "Ask her about it", a short line reported speech ("I'd
  have danced with you." → "Say you'd have danced with her", pronouns and the verb turned), thanks and sorry what they do, a long
  line a word for it (`choiceWords`); a menu's own actions are left as they are; two that would read the same get another word. A mood noticed and asked about (MOODS) is `acts.mood.<kind>` with
  their answer as the quote, and how your words landed is `acts.moodAnswer`; a background person's life is `acts.bgLife` + their line. On the main menu, words tacked onto a hello become the quote or wait.
- **Other people's small talk** (paired bubbles, and a lone word to nobody, `chat`): mostly icons over their heads (`bubbles`;
  a new `laugh` icon: eyes shut, mouth open), the words `pace.overheard` of the time; a name tag gives way while an icon shows.
  Icons sit just above the head (`EMOTE_Y` in sim/people.js). A feature's own word bubble (`G.say`: staff, pastimes, places) is in
  words `pace.said` of the time, else an icon; scenes, the undercurrent, families, the town's stories and summers use `G.sayKeep`
  (always words). A kiss between people already kissing never gets a line of surprise.
- **Sense**: templates take voice tags (place, hour, season, weather, company `with`), `pose` (sit, stand, lie), `s` (stance) and
  `adult`; a tagged line is used only where it fits. Flirt moves' lines about a drink or a rail need a bar or the water.
- Checks: `check-lines.mjs` section 6 (placeholders, no quotes or hard-coded he/she in a shown line, every emote key has lines,
  all tones and stances). Play-tests: `tools/tests/chill-sweep.mjs [shown|spoken] [outdir]` (every action, five pairs, slips
  flagged, a shot per box), `tools/tests/chill.mjs` (the first sample). Saved: `state.chill.q` (when they were last quoted).
<!-- ==== /CHILL ==== -->
<!-- ==== TIDY ROOMS ==== -->
## Rooms that get messy, and putting things away (`sim/tidy.js` as `G.tidy`, `render/mess.js`; data `world.tidy`)

- **A mess level per room** (0..100, `state.tidy.r['scene#room']`, created the first time a room is needed, so old saves
  start each room at a level that fits whoever lives there). Rooms of homes (a bedroom, a sitting room, a bathroom) and a
  hotel's guest rooms (`world.tidy.guests`); never a shop or a venue (`off.scenes`) or a room nobody touches (`off.rooms`).
  It grows with whoever sleeps there: `rate.min + rate.max × (1 − tidiness)^pow` a day (×`moodRate` in a low mood); a
  sitting room gets `shared` of the household's, a bathroom `bath`. **Tidiness** is `world.tidy.people[id].tidy`, or the
  role and natures (`base`, `roles`, `traits`). **Bursts** (× 1 − tidiness·0.85): getting ready to go out (an outfit for
  the night put on at home in the evening, yours too), a night's drinking (`peak` > 45, home late), a hangover, a party at
  home (six awake in a house at night), a breakup, a falling-out, a quarrel (`G.lives.on`). Each morning a neat resident
  tidies after themselves (`v × (1 − tidiness)`) and beds are made by those who make them (tidiness ≥ .55) and left
  unmade by the rest; on a housekeeper's day (`staff`) every room of the house goes back to nothing, beds made, but the
  rooms they don't go into (Lola locks hers) and one where somebody is asleep or you are standing. None of this happens in
  a house while you're in it to see things vanish (the morning waits till you leave, or two in the afternoon).
- **Shown as real things**: a room holds `cap` things at 100 (its free floor ÷ 3, 3-12), less its own written clutter
  (`clutter`, `clothes_pile`, an open `suitcase`: a heap counts 3). Each new thing is a kind its people leave about
  (`people[id].drops`, else by sex: `drops.f`/`drops.m`; a sitting room only `shared` kinds, a bathroom only `bath`), in
  their own colours (`from`: a wardrobe layer, e.g. Lola's dresses are her dresses), placed by the pieces it would be dropped
  by (`near`) on free floor (walkable, not furnished, not a doorway or exit or beside one, not a standing spot, not under the
  room's own heap while it's there), or on a surface (`surface`: glasses and an ashtray on a nightstand, side table, coffee
  table, desk; `vanity`: the hairdryer). Saved with its tile, nudge and colour, so it stays put. Each is an ordinary scene
  object (`kind: 'furniture'`, `t: 'clutter_mess'`, `flat`, `use: 'tidy'`, a 1×1 or ¾ footprint) whose sprite is painted
  once by `render/mess.js` `paintMess(kind, colour, seed)` (dress, shirt, sweater, trousers, heels, loafers, bikini, towel,
  glasses, ashtray, magazines, hairdryer, suitcase, bottle, records, papers, scarf) and copied like any furniture: **no cost
  per frame**, and nothing changes in the scene unless the level or a thing does (`sync` only on a change). The room's own
  clutter, put away, leaves `sc.objects` (kept aside) and comes back one piece at a time as the level passes 30, 44, 58…;
  a bed's sheets follow `r.bed[key]` (unmade: the `messy` drift, no tray; made: turned down, quilted).
- **Putting away** (all through hooks): a thing's menu (`menu`) offers **Put it away** (picked up, then carried where it goes:
  `goes` → `world.tidy.goes`: the closet or rail, the shoes to the closet, a towel to the bathroom, glasses to the kitchen if
  the house has one on this floor, a shelf, the vanity; a line from `lines.away`) and **Pick it up**; acts marked `tidy`
  (`render/furniture.js` ACTS for `clutter`/`clothes_pile`, a home's own like "Carry them upstairs") do it for real.
  **Tidy the room…** (on a thing, a bed, a closet; E with nothing in front of you; a long press or right-click on bare floor:
  `G.tidy.here(pt)`) and **Make the bed**. Tidying is 20-40 game minutes by how much there is (the clock catches up with
  the walking): you walk from thing to thing, each vanishing as you reach it (three or four of them; the rest behind a soft
  fade), the bed last. A key or a tap elsewhere stops it where it is.
- **Someone else's room**: if they're there and awake, "Ask them first" (yes if friendship ≥ `lets`; a friend who has let
  you twice says `again`), "Just start" (`caught`; friendship by `takes`) or leave it; a yes is a little **ritual**: they
  talk while you fold (`ritual` lines, every five seconds or so), closer by 3-5. Out (or asleep): when they next come home
  they notice (`noticed`, in a bubble if you're there), else it's their hello next time you talk (`greet` hook), else after
  a day a note (`note`), if they like you. Friendship +2 (romance +1 when it's there), remembered as `tidied`
  (`world.lines.memory.tidied`), and the town's view (`world.arcs.rep.memory.tidied`: kind, reliable; trust). One thing
  picked up isn't noticed. Every line is theirs (`people[id]`: yes, no, caught, thanks, noticed, note, ritual, again, pick),
  else `react.messy|mid|neat`.
- **It matters, gently**: settled (sitting or lying) in a spotless room, Joy warms a little (and a line, once a day); waking
  after a night in a made bed in a tidy room, Joy +5 and a line; you slept in it, so it's unmade now. The room's name card
  (the banner, walking into a room of a home) says `words` once a room a day, only when it's spotless or a mess. No meters,
  no nudges.
- Saved: `state.tidy = { r: { 'scene#room': { v, t, it: [{ id, k, x, y | on, dx, jx, jy, c, s }], away: [key], bed: { key: 0|1 }, g } },
  n: { npc: pending notice }, ev: { person: { o, r, dr, hg } }, rit, st, said, md }`. `G.tidy` (`room(sid, name)`, `set(sid,
  name, v)`, `burst(id, n, kinds)`, `tidy(sid, name)`, `items(sid)`, `tidyOf(p)`, `job()`) for tests. Play-test
  `node tools/tests/tidy.mjs [port] [outDir]` (a few days in Alix's and Lola's rooms, things picked up, the room tidied and
  the bed made, Lola coming home to it and her hello, asking her first, Celeste's slow mess, the housekeeper; a phone).
<!-- ==== /TIDY ROOMS ==== -->
<!-- ==== DEEP ==== -->
## Families, private lives, the undercurrent (`sim/kin.js` as `G.kin`, `sim/own.js` as `G.own`, `sim/undercurrent.js` as `G.under`; data `world.kin`, `world.own`, `world.undercurrent`)

**Families and the people back home** (`G.kin`). The families are world data (`families`: members, the sons and daughters
in the cast, the heads whose opinion counts). Nobody new reaches a sealed world, so the families who visit are the ones
already in it; everyone else is a letter.
- **Visits** (`visits`: who, whom, which room, `when: [[weekday, from, to]]`, `stay` for a weekend in the spare bed): a
  `decide` claim (priority 9) brings them in by the door and walks them round the house (a room, a window, a chair; a seat
  by whoever they came to see), pulls the host home if they're free, and at night puts a staying guest in the spare bed.
  If you're there: a line as they arrive (inner voice) and now and then a word between them (`lines`, soft-gated by
  `G.calm` 'overheard'). If they came to see you and you were out: a note (`left`).
- **Family dinners** (`dinners`: the scene, the table, weekdays and hours, `family`, `host` (the cast whose family it is),
  this week's `guests` by a hash, only as many as the table has chairs, one kept for you): the same `decide` claim seats
  everyone on the chairs the table really has (`seatsOf`: its far side, facing the room, then its near side, the middle of each
  side first; nobody at the ends, which have no chairs). Anyone else whose day would bring them to the table goes home instead,
  staff to the walls (`clearTable`, the `decided` hook), and stays away until dinner is over. When the scene starts everyone is
  sent to their own chair first, and the camera frames the whole table and every head (`v.frame`: narrower screens further
  out). With most of the table seated (`quorum`, or 25 minutes in) and you in the room,
  the dinner plays as a scene through `G.drama.stage` with the diners seated where they are: "Sit down with them" (or
  "Take your place", if it's your family) puts you on a free chair, then the week's `beats` (spoken only by whoever is
  there), then a moment to step in (`step`, or `as[<you>].step` when you are the son or daughter of the house): each
  option moves feelings (`f`; `host` means the child of the house), memories, the town's view (`rep`), trust and a flag,
  and adds a line or a thought. It is remembered (`sat_in`) and goes into your diary. Missing your own family's dinner is
  noticed (`missed`: a note the same night, a little coolness). A friend whose family it is may ask you to sit in, by note,
  the morning of (`invite`, once a day at most); the Diary and the Now card show the dinners you're asked to or expected
  at, and the visits coming to you (`diary` and `now` hooks). `notOnAnniversary` keeps a family from sitting down on the
  anniversary (`G.under.isAnniv()`).
- **Meeting the family**: someone you know introduces you (`intro`, in their words) when you're near a member of their
  family you haven't met; anyone who grew up with their children (a relations group that isn't kin) knows you already.
  Either way, or at your first word with them (the `talk` hook, priority 47, never claims), they form an impression:
  their `taste` (the tags `standing` gives you, the town's view of you by dimension, your polish, drink) sets their
  feeling, and they say so (`first`: warm, mild, cool). A story's existing opinion (|f| ≥ 10) is kept as it is.
- **What they think matters, a little**: each morning (`pace.approvalHour`), for anyone in the cast whose romance toward
  you is 15+, each head of their family who has met you cools it (≤ −20: −1.5 a day) or warms it (≥ 30: +1); the son or
  daughter says so the next time you talk (`approval`, theirs or the general lines, at most every few days).
- **Your own family's hello**: a stranger's greeting that asks after "your mother" is swapped for the family's own (`home`)
  when it's your own family talking (`greet` filter, −20).
- **Letters and calls** (`letters[<you>]`, one every `pace.letterGap` days, in turn, by weekday, season and hour): from a
  person, or from someone away (`from: 'away:<key>'`; `away[key]` is a name and a signature, not a person: `G.kin.sender(n)`
  gives the Journal a name to show). `call` rings if you're home (`ui.ring`, `G.calm` 'call'); otherwise it's a telephone
  message. A letter's own `replies` (or `reply` for any letter from away) are its answers in the Journal: a few lines,
  money sent home, not yet (marked edits in ui.js: `sender(n)`, `G.kin.replyButtons`).
- Saved in `state.kin = { met, ap, din, sent, post, left, miss, force, seen }` (old saves have none; keys carry their day and
  are let go after a fortnight). `G.kin.debug` (`visit(id)`, `dinner(id)`, `letter(castId)`, `approve()`, `seats(id)`,
  `diners(id)`, `play(id)`) for tests.

**A private life when you play someone** (`G.own`). Everything is keyed by whoever you play (`world.own.people[id]`, or
`roles[role]` for everyone else), and only happens while you play them.
- **Their diary** (Journal → "{name}'s diary", a tab added through the new `journal` filter hook): what happens to them is
  noted as it happens (who they talked to: the `talk` hook, priority 46, never claims; what was remembered: the
  `remembered` hook; the features' own `G.own.note(kind, data)`: a family dinner and how it went, a visit, a letter, a call,
  a duty kept or missed, money, something told or kept, the memorial, something almost said; where the day went, their
  mood, drink, a swim, the party). The page is written in their voice from that (`compose`): an opener, up to three events
  in order of weight (`order`), the person who mattered most in their own words (`about[id]`) or by how they stand (`saw`:
  love, friend, rival, family, met), and how they felt (`low`, `high`, `drunk`, `close`). Lines about people and feelings
  describe; only the events say what happened, so nothing is claimed that didn't. Today's page is written as you go; at
  midnight it is kept (fourteen pages a person). The tab also shows what's on their mind (`worry`, their debt, money
  running low), their purse, and what's expected today (their duties, the family's dinners and visits).
- **Their own secrets**, theirs to keep or tell (`secrets`): nothing is listed anywhere. With someone close (`need`
  friendship or `needR` romance, or `trust` names them; never anyone in `never`) the talk menu offers to tell them, in
  their words ("Tell Harper about Simon"; under More…, or among the first late at night alone with a close friend). Telling:
  their words (`say`), the confidant's reaction (`react[id]`, else `react.kind`/`sharp` by nature), feelings, trust
  (`G.arcs.addTrust`), a memory (`confided`), a flag `own_told_<you>_<secret>`, and, by the confidant's nature (`risk`:
  gossips more, the kind less), the secret may travel some hours later as an ordinary rumour (`rumour`). Some people ask
  outright (`asked`: `by`, the question, keep or tell, each with its own words and feelings, at most every few days): the
  question is added to their talk and the two answers come first.
- **Money**: an `allowance` (a weekday, an amount, from a person or from away, with a note; `need`: only while they're fond
  enough of you; a toast when it comes from nobody in particular), a `debt` paid down by a share of a duty's pay (`from`,
  `share`), something sent home (`send`: a choice on its day, the amounts), `rent` (paid, or owed), `low` (a worry when the
  purse runs low). The cheats' free money leaves it all alone.
- **Their day**: `duties` with weekdays, hours and a place (or 'home'): a word in the inner voice beforehand (`nudge`, once,
  soft-gated), a line on the Now card (Go; once there, Stay to the end through `G.calmScreen.start`); kept when you were
  there for half of it (`need`): paid (`pay`, or `payRange` for a day's trading), a little warmth with whoever expects you
  (`with`), the town's view of you as reliable; missed (`must`): a note from whoever noticed (`miss`, the first and second
  time in its own words), a little coolness, reliability lost. A thought in the morning of what the day holds (`ahead`, once
  a day), and what others expect of them (`expect`) on the Journal page.
- Saved in `state.own = { d, diary, told, duty, warn, debt, paid, asked, q, since, said }`, all bounded. `G.own.debug`
  (`page(id)`, `keep()`, `confide(npcId)`, `ask(npcId, secret, keep)`, `money()`, `leak()`, `duty()`, `debt()`) for tests.

**The undercurrent** (`G.under`): atmosphere and grief only; it never explains or adds a fact.
- **A memorial** (`memorial.place`): shells in a ring (one more each time someone adds one), a ribbon on a driftwood stake
  moving in the wind, a photograph faded past reading, snow in winter, drawn through the `draw` hook. E or a tap
  (`act` 27, `hint` 36) looks at it: sit with it a while (time passes; whoever you play has their own thought,
  `people[id].memorial`), add a shell, straighten the ribbon, leave flowers from your bag. Walking up to it, a thought
  (`near`, every few days at most).
- **The anniversary** (`anniversary`: a season and a day; `isAnniv()` also covers the small hours after): flowers at the
  memorial from before dawn (`flowersAt`; nobody is seen leaving them), wilting over `flowerDays`; small talk thins all day
  (the `hush` claim, never with you); the inner voice notices the quiet once in each part of the day (`quiet.when`); and at
  the evening's gathering a moment of silence nobody announces (`silence`: everyone near goes still and faces the sea, the
  music stops through the `sound` filter, bubbles wait through the `bubble` filter, a line before and after).
- **Things almost said** (`almost.people[id]`: pairs, the first half and the pull back; or their own lines at `almost.voice`, a path in their voice):
  late at night or when someone near you has drunk enough, rarely (`gap` game minutes between any two; shorter on the
  anniversary night), never during a scene, a dialog or the silence, never the same person twice running; sometimes the
  inner voice notices how the room carries on afterwards (`after`).
- Saved in `state.under = { last, lastWho, said, quiet, sil, vis, shells }`. `G.under.debug` (`almost()`, `silence()`,
  `quiet()`, `reset()`) for tests.

Hooks: `decide` KIN 9, `decided` KIN (the family's table kept clear); `talk` KIN 47 and OWN 46 (never claim); `talkMenu` KIN 7 (the approval line), OWN 6 (confide, asked);
`greet` KIN −20; `remembered` OWN; `tick` all three; `now` KIN and OWN; `diary` KIN; `journal` (new: a filter of tabs
`[{ k, t, sub, draw(pane) }]`, in `ui.openNotes`) OWN; `draw`, `act` 27, `hint` 36, `hush` 3, `bubble` 2, `sound` 2 THE
UNDERCURRENT. Marked edits: game.js (the three modules, a DEEP block), ui.js (the `journal` tabs; `sender(n)` for a letter
from away, headed "A letter"; a letter's own answers), people.js `seatFit` (a diner whose goal is `far` sits at the far edge
of a dining table from the floor behind it: a goal can't be inside the table; and its frames map is rebuilt when restyle.js
lays out the sheet's own cells, so a figure first drawn before that no longer sits as the stand-in, legs and all), drama.js
`play()` (a scene's own `frame()`: where the camera leans in and how far).
Play-test: `node tools/tests/deep.mjs [port] [outDir]` (a letter and a visit, four people a day each with their diary, the
anniversary, a family dinner; screenshots `deep-*`).
<!-- ==== /DEEP ==== -->
<!-- ==== DUTIES ==== -->
## Everyone's day: duties for the people you don't play (`sim/own.js` on everyone; data `world.own.people[id].duties`)

The duties a private life gives whoever you play (OWN, above) now shape the days of everyone else too, from the same data.
- **Where they are**: their routine (data) takes them to the duty at its hours (the routine and the duty are kept in step by
  hand; `tools/tests/duties.mjs` checks both). A duty with `must` pulls harder than a swim or a nap (`G.own.mustNow(p)`, read by
  `needs.js` `choose`: the habit scores 7 instead of 4.2; a workaholic's 9 and a sick day stand). Plans with you and the decide
  claims (the calendar's nights, a family dinner, an outing) still come first: the duty yields, and missing it is the consequence.
- **Skipping and running late** (the 'routine' filter on `G.routineNow`, so every reader of the habit agrees): `skip` is the
  chance a day (by a hash of who, which and the day, so it's the same all day) that they do `instead` (Alix on the beach, Max
  asleep); `late: { odds, mins, do }` keeps them at home dressing for the first `mins` (Theo).
- **Being seen at it**: `doing` is what Who's this, the People panel and the Now card say (`G.own.doingOf(p)`, which
  `G.wants.wants` asks first): "At the law office until 6pm"; `skipped` or `lateText` while they aren't; "On the way" while they
  travel. `look` goes on their goal (the `decided` hook) and `people.js` draws it: `decks` (headphones over the head, notes rising,
  a nod to the beat), `flash` (a camera's flash every few seconds, a new pose with it), `barre` (pliés while standing), and in the
  hand `papers`, `portfolio` (both drawn as a book), `sketch`, `glass`, `book` (`LOOK_ACT`). A desk's work is seen from behind at
  the desk (perched, like writing). A prop with `perch` (the lifeguard chair, 27) seats someone up on it, drawn in front of it.
- **Talked about**: `say.before` (within `lead` hours, default 3), `during` (at it), `after` (kept, within three hours), `skip`
  (while skipping), `missed` and `forYou` (missed, and your plan was why), at most one every `pace.dutyTalk` game minutes per
  person, added to their lines when you talk (the `talkMenu` hook, priority 5, main menu only); `arrive` is said aloud as they get
  there, when you're near and the room isn't busy (`G.calm` 'overheard').
- **What it costs**: each duty is kept (there for `need` of it, default half) or missed; a `must` duty missed is noted with why
  (`plan` with someone, a `night`, a `skip`, or `away`) and whoever is in `miss.from` cools by `npcF` (default 1). Duties that
  start before anyone was looking (a new game) are counted from then; across a skip, the hours are credited where their day
  would have had them (quarter-hour samples of the habit).
- `notOnNights` keeps a duty (and a kin table) off a day the calendar has a set piece over those hours (`G.nights.clash(a, b)`).
  `npc: false` is only for when you play them, `me: false` only theirs (a table kin.js already puts in your diary and Now card).
- For the one you play nothing changes but the words: places may be several (`places`) or tonight's party (`'party'`), and a
  boss who isn't a person here writes from away (`miss.from: 'away:<key>'`, a name and a signature in `world.kin.away`).
- Kin tables (`world.kin.dinners`) take `act` (a committee's papers instead of a meal), `mind` (the card's word), `expected` (the
  Now card's), `quiet` (no diary or Now line of their own) and `notOnNights`, and dress the diners for the table (an evening for
  dinner at eight). Venues let go of anyone held at a counter for more than 100 game minutes (a skip, an order never served).
- Saved in `state.own.npc` (`<who>:<duty>:<day>` → `{ min, from, kept, miss, plan, night, hi, told }`, a week kept).
  `G.own.debug.npc()`, `npcTick()`, `skips(who, duty, day)`, `late(who, duty, day)`; `G.own.doingOf(p)`, `activeDuty(id)`,
  `dutyLine(p, me)`, `duties(id)`.
- Play-test: `node tools/tests/duties.mjs [port] [outDir]` (screenshots `duties-*`).
<!-- ==== /DUTIES ==== -->
<!-- ==== BLOOM ==== -->
## Light in the rooms, and a summer that blooms (`render/roomlight.js`, `render/bloom.js`; data `world.bloom`)

**Light in the rooms** (`makeRoomLight`, used by `view.js` `light()`; no data):
- **The sun through the windows**: each window in a room's top wall (from the layout's `W` tiles, not from the lights list)
  lays a patch of sunlight on the floor with its four panes in it, and a faint shaft through the air with dust turning in it
  (`RL.motes`). The patch follows the sun across the day (`SUN` by season): from the east in the morning (leaning west), short
  and pale under the window at noon, long and honeyed toward the golden hour (`clock.golden()`), gone at night; cloud, fog and
  rain thin it, winter's is weaker. Clipped to the window's own room. On clear nights a faint cool trace of moonlight.
- **Lamps at dusk** (`RL.lamp(L)` 0..1): every lamp (kind `lamp`: table, floor, console, dresser, pendant, sconce; and
  chandeliers) is off by day and comes on at its own minute about sunset (spread over an hour, as people go round the house),
  a little lower after one in the morning; on a grey, wet or foggy afternoon most come on early and the room dims like an early
  dusk (`RL.dim()`, treated as that much night indoors). `RL.color(L)`: each lamp's colour warms toward amber as the evening
  deepens. Each throws a pool on the floor, its shade glows; pendants and chandeliers light the floor beneath; wall `sconce`
  decor gets a light of its own (a wash up and down the wall, and a pool in the night mask). `always` lights are untouched.
- **Flames that breathe** (`flick(t, seed, kind)`): candles and fires flicker with a few unrelated waves and the odd gutter,
  not a sine; a fire throws a pulsing wash on the floor before the hearth and up the chimney breast (live). Restaurant tables
  with `candles: true` are lit for dinner (`L.venue`); at home `livedIn` puts a silver candelabra on most dining tables
  (`furniture.js` `candelabra`, `CANDLE_TIPS.candelabra`, three live flames), lit by COZY with the other candles.
- **Sheers that stir** (`RL.items`): at a window that is open today (fair weather, spring to autumn, by day) a breath lifts
  the sheer into the room every so often and the drapes belly in with it, more when the wind is up; depth-sorted (people and
  furniture in front of it hide it).
- **Cost**: the steady light of what's in view (sun patches, shafts, lamp pools, sconce washes) is drawn into one small
  picture (1 world unit a pixel, ¾ at quality level 2+) and rebuilt only when its key changes (every 2.5 game minutes while
  the sun is up, or as a lamp switches); it is added into the glow layer (a third of the resolution, `lighter`), which indoors
  is always used. Only fires, flames, curtains and motes are drawn live. Motes and moonlight are off at level 2+.

**A summer that blooms** (`makeBloom(world)`, layered like `ambient.js`: `under`, `items`, `over`, `glow`):
- **Gardens through the week**: a cheap check twice a second; when the day (or a heat wave) changes, every `hydrangea`,
  `roses`, `flowerbed` and produce `stand` gets
  `p.grow = { k, wilt, se }` (k: 0 on the season's first day .. 1 on its last, a little different for each plant) and is
  repainted once when it changes (in spring the blossom trees too, `bloom.litter.spring` kinds: budding, in full flower
  mid-week, thinning as the petals fall; `props.js` BLOOM block: `growHydrangea`, `growRoses`, `growBed`, `growStand`): hydrangeas
  from green buds to full heads in their colour, roses climbing and opening (hips in autumn), tulips in spring, the border
  filling in summer, chrysanthemums in autumn, the farm stand filling (corn, peaches, sunflowers; pumpkins; shut in winter);
  a heat wave (`wx.heat`) wilts them. Old pictures without `grow` (previews) draw as before.
- **Lawns** (`bloom.lawns`): stripes after the mowing on their days, growing out over three; a heat wave's straw. Each lawn is
  painted once (half resolution, only its `lawn` tiles) and lies in the view's ground layer (`bloom.lawns(sc, state, wx)` gives
  the layer a `sig` for its key and a `draw` for the strips it paints): it costs nothing a frame, the layer is redrawn when a
  lawn's state steps (six steps as the stripes grow out, four as the heat comes on).
- **Under the trees**: leaves piling up through the autumn week, petals late in spring (`bloom.litter`; shared pictures, laid in
  the ground layer with the lawns).
- **In the breeze**: hammocks (`p.live`: the prop draws its posts, the cloth swings live with `wx.wind`, gently with someone in
  it); laundry lines on their days (sheets, shirts, towels, a dress) lifting and snapping as hard as the wind blows, taken in
  for rain.
- **The far sea** (`bloom.horizon`): small sails crossing far out (on water only, coloured jibs, heeled by the wind), the
  island ferry back and forth on its timetable with cars on deck and lit windows at dusk, specks of gulls.
- **The town dressed for its nights** (`bloom.dress[calendarId]`, from `world.drama.calendar`): signal flags and bunting at
  the regatta, the club's colours on the polo tent with pennants, flags and half-fans for the Fourth, white lanterns and
  hurricane lamps for the White Party, a red carpet and searchlights for the Benefit and New Year's Eve, lanterns at the club,
  jack-o'-lanterns at Halloween; up from `from` on its day until half an hour after it ends (past midnight too).
- Play-test: `scenic-bloom.mjs` (`PORT=… OUT=dir node tools/tests/scenic-bloom.mjs [names] [hero]`): rooms at four hours,
  firelight, a rainy afternoon, sheers in a breeze; gardens at the start and end of the summer week and in each season, a heat
  wave, a mown lawn, the hammock and laundry in wind and calm, the horizon and the ferry, each night's dressing; `hero` adds a
  few at deviceScaleFactor 2. Run it before and after a change into two folders.
<!-- ==== /BLOOM ==== -->
<!-- ==== INVITE ==== -->
## Asking people to join you, here or where you're going (`sim/invite.js` as `G.invite`, `ui/invite.js` as `G.inviteUI`; data `world.invite`)

Joins through hooks (`decide` 18, `tick`, `beforeTravel` −5, `now`, `diary`) and a provider on the venue chip, plus one line
each in ui/ease.js (`goSheet`'s extra way), ui/calm-screen.js (the floor's list), ui/relations.js (a person's page) and
ui/venue.js (an act marked `keep` always shows on the place card).
- **Where you are** (`G.invite.where()`): a named place where company makes sense (`world.invite.here`: the club, a restaurant,
  the beach...; a venue first, else the nearest of those places' spots), your own home, or someone else's house (only if the
  host doesn't mind: you ask them first, "Do you mind if I ask someone over?", answered by how they feel about you). Closed
  places say so. `canHere()` adds `closed`.
- **Where it's offered**: the place card (bottom left: "Invite someone here…", "Invite someone over…" at home, "Ask someone to
  the party…" with your party on; the sub says "2 on the way"), the Now card when you're somewhere social and alone or nearly so
  ("On your own here · 3 friends are free · Invite"; at home in the evening "A quiet evening in"), and while they're coming
  ("Theo and Coco are on their way · Saint · about 10 min") or you're waiting to hear; a long press on the floor; a person's
  page in People ("Ask Theo to Saint"); the travel chooser ("Ask someone to meet you there…", the map's pins and doors too);
  today's diary (Ask someone, beside Go); and on a walk somewhere, the Now card's "On your way to Le Bleu · Ask".
- **The picker** (`G.inviteUI.open(mode, dest, { pre, at, then })`): everyone you've met, best first (free, fond, a partner),
  in three groups (Free now; Busy, asleep or not keen; Asked already), each with where you stand, what they're doing ("Working
  until 6pm", "Asleep", "Out with Max", "At home") and their likely answer in words ("probably yes", "maybe", "probably not",
  "busy until 6pm", "after 6pm, maybe", "not with Celeste there", "no chance"; never numbers). Tap to choose, up to
  `world.invite.max` (4); search when the list is long. Sent by **telephone** if there's one where you are (indoors), else by
  **notes** carried by hand. At home, "Host a party…" is one tap away for something bigger (`G.hostMenuItem`, sim/host.js).
- **Who'd come** (`assess(p, dest)`): how they feel about you and any romance (a partner +.4), their mood, the hour (the small
  hours put most off; night owls and party animals less), what they're doing (work: busy until it ends, or "after six, I'll come
  straight from work" if it ends within the hour and a quarter; asleep: the answer comes in the morning, though a partner might
  wake before half past one; plans with someone else; out with someone), whether they like that kind of place (`taste` by trait
  and personality, and the places they go anyway), whether someone they're avoiding is there (a feud, an ex, fondness under −40),
  and rivals (fondness −25 or less: no, and they mean it; one in twenty comes anyway). Being drunk doesn't help.
- **Answers** (`send(ids, dest, kind, { at })`) come back after a realistic delay: a telephone call to someone at home is two to
  five minutes; a message that has to find them out, a quarter of an hour or more; a note carried across town, by the distance;
  fonder means sooner. In their own voice (`voices`, else the shared `lines`, filtered by TALK's `sensible`), kept in your notes
  (marked read: the notice already said it) and told in **one notice** for everything that came back together ("Theo is coming ·
  Celeste can't", the first answer quoted, "About 10 minutes"). A **jealous** partner (trait or personality `jealous`) with
  someone they'd mind in the room (a romance of 30 either way with you, an ex) asks "Who else is there?" first: tell the truth,
  "just a few people" (if it wasn't true, they notice when they arrive), or tell them not to come.
- **Coming**: ready after a change of clothes if the place calls for one (`occasionFor`: night at the club, the beach for the
  beach) or a few minutes if not; then their usual means (`G.ride`: a car or a bicycle; on foot if it's close), the minutes from
  the distance. Indoors they walk in at the door; outdoors from out of sight (a free tile ten to fourteen away with a path to
  you). They walk over and **join you**: they come along with you (`follow`, so a restaurant's "A table for 2" counts them and
  they go where you go), sit near you when you sit (a free seat at your venue's table, where they order their own, or a chair,
  sofa or towel near you), dance beside you when you dance (a dance counts for forty seconds after it), stand with you otherwise.
  They stay `stay` minutes (two to three and a half hours), then say goodbye and go on with their night. One notice when they
  arrive ("Theo is here", with the venue's door line, "The doorman lifts the rope for Theo: on your name", or how they came);
  several arriving together share it; their hello is a bubble.
- **Meeting you there** (`kind: 'meet'`, `at`: when you'll get there, from the way you'd likely go): they set off to arrive
  about when you do (a few minutes either side; later if they're slow to answer or always late). There first, they wait at the
  place (dancing at Saint, a drink at the bar); if you never come, after fifty minutes they leave you a note ("I came to Saint.
  You'd gone.") and mind a little.
- **A change of plan**: travel somewhere else (any trip past `beforeTravel` to another destination), or walk into another
  building, and everyone still coming or asked gets your short note ("Change of plan: I've gone on to Dot's Diner."), with one
  notice; those already on their way mind a little.
- **Your party at home**: with your party on (`G.host.live()`), a yes is added to its guests as a late arrival and sim/host.js
  takes them from there (dressed for the party, its slots, its verdict).
- **Calm**: four at a time, the same person not again for an hour and a half, one notice for the answers and one for the
  arrivals, the Now card's line only when you're alone somewhere social (and nothing else is pending), every line in words.
  Works for whoever you play: everything is `G.me()`'s, and switching to someone else lets their guests go on with their night.
- Play-test: `node tools/tests/invite.mjs [port] [outDir]`: Alix at Saint at 11pm asks two friends and a rival (the picker, the
  answers, the arrivals, dancing with her), Lola at Ondine asks Grant (a partner: first in her list, comes, a table for two),
  meet me there from the map's chooser (they arrive about when she does) and a change of plan, home (Have someone over, Host a
  party…) and Grant's house (ask the host first), and an iPhone-sized screen with touch. Screenshots `inv-*`.
<!-- ==== /INVITE ==== -->

<!-- ==== REACH ==== -->
## The phone, and answering notes (`sim/reach.js` as `G.reach`, `ui/phone.js` as `G.phoneUI`; data `world.reach`)
You carry a phone. `G.reach.call(p, o)` rings (1.5 s), then: they pick up, or don't for a reason you'd guess (`why(p)`: asleep,
`locker` (no phone to hand: `noPhone` acts), at work, rival, called too often, missed). Woken in the small hours: fondness and mood
drop. At work: they say until when and may come after (`askAfter`, `o.decide` in `invite.send`). Picked up: the telephone talk
(`social.menu` with `callItems`: "Ask them to come to …"), or with `o.dest` (the invite picker's Call) the ask at once:
`invite.send(..., { how: 'phone', live: true })` answers on the spot (no notice, no journal entry), a yes is scheduled as any
invitation (dress, set off, arrive). No answer: text, or a note (the fallback). A friend who missed it texts back when free.
Texts (`text`, `textMenu`, `textCome`): answered after `textDelay(p)` (soon if free, after work, in the morning), delivered
through the notes outbox as `kind: 'text'`. The invite picker: one person = Call (or Text instead), several = a text each.
Notes: `replies(n)` (what fits it) and `reply(n, k)` (feelings, a plan for `come`, their answer by text or in person);
`answered(note, yes)` from `notes.answer`. `notes.canCall()` is true and `notes.call` rings the phone. HUD: Phone (L).
Override (`insist(p, o, kind)`, the choice "Tell them it can't wait" when busy, woken or refused): they come now
(`invite.send` with `insist`, `wear: 'sleep'` when woken), at a cost: fondness and mood; a duty left is missed for you
(sim/own.js), a rival arrives cool, someone woken arrives groggy in night things. The cheat `state.cheats.comeAlways` ("People
always come when called"): everyone picks up and says yes, quickly, at no cost.
Saved: `state.reach = { rang, woke, back, said }`; a note answered keeps `n.replied`.
<!-- ==== /REACH ==== -->
<!-- ==== DAYS ==== -->
## Days as full as the nights (`sim/days.js` as `G.days`, `ui/days.js`, `ui/play/days.js`, `render/days.js`; data `world.days`)

Joins through hooks (`decide` 14 and 6, `tick`, `draw` 6, `act` 9, `hint` 8, `move`, `blocking`, `back` 13, `now`, `diary`, `journal`,
`talkMenu` 3) and the venue chip; one marked line each in game.js (the module), render/props.js (the new props) and world.js.
- **Things to do** (`acts`): offered by E at the thing (a surf rack, the kayak rack, the tee, the mounting block, the net, Bikes &
  Boards), on the place card, the Journal's **Days out**, the Now card (when nothing else is on) and the talk menu's **Let's do
  something…** (they answer by how they feel; yes: they come along, and it starts when you get there). `why(id)` says why not: the
  hour, the season, the weather (no surfing in a storm, no picnic in the rain, no paddleboard in a wind), daylight, energy, money,
  membership (golf and the club's tennis: members, or a member with you). Whoever follows you comes too (up to three).
  `start(id)`: everyone is dressed for it (their own clothes if they fit `wear`, else the data's kit, lent; a wetsuit in cold water;
  changed back after), put where it happens on a **rig** (`p._day`, drawn by the `draw` hook with the person's own figure: on a
  surfboard sitting out the back or standing up a wave's face with its crest and spray; on a paddleboard with its paddle; in a kayak;
  on a horse at the walk, trot or canter, their leg down its side; on a bicycle, pedals going round; on the tee with a club and the
  ball's flight; at the net with the ball in the air; on a blanket with the hamper; on the spa's loungers; at a table in the sun), the
  camera leaning in (or following a ride). A card low on the screen: the opening; **do it properly** (a little game in the GAMES frame:
  `wave`, `balance`, `swing`, `stroke`, `rally`, `post`, `yoga`) or the easy way (by your skill and a little luck, seen happening); a
  moment with whoever came (a choice by style, landing by their nature, mood and feeling for you, answered in their voice); again, or
  call it a day. The end: time passes; needs, drink, skills, money, closeness (romantic if it is), a `day` memory, FRIENDS' shared
  things, a line in the diary (OWN `played`), and a painted summary with their words. Brunch and long lunches take a real table
  (`G.venues.pickSeats`, plates, the bill); the spa is a menu of treatments; the salon is GLAM's own with a friend in the next chair;
  trying things on is the boutique's fitting room (you drawn in each, their verdict, buy it); a manicure picks a colour.
- **Everyone else**: a daily roster from each act's `npc` (by trait, role or name; `not` roles never) gives people a slot; the
  `decide` claim (6) sends them there dressed for it, and in view they go onto the same rigs (surfers wait for a wave and take it,
  golfers swing, riders go round the paddock, a game at the net).
- **Day trips** (`trips`): `planTrip(id)` asks who comes (a picker with their likely answer in words; they answer at once). Now, inside
  the hours, or tomorrow morning (the Now card: "Montauk with Celeste · Set off"). `goTrip()`: they're away with you, a big card with a
  painting per moment (the sky as it is, the place, you and them in it), choices that cost, feed, give things (bag, closet, your house's
  storage) and land with them; home in the golden hour, placed at your door (or where you set off) with them beside you.
- **By day** (`events`): every week by weekday and season; the `decide` claim (14) brings the guests and a share of the town at their
  hours to their zones, dressed for it; mats under the yoga class, riders round the jumps, castles growing on the sand; invitations by
  note; a line at its hour; arrival words. E with nothing in front of you (or the place card's "What's on…") opens what there is to do:
  buy, eat, drink, look at the work, buy a piece, pledge, the tennis draw (`G.games.play('tennis')` a round), the hack class (`post`),
  a sandcastle (LOOPS' builder, judged at its hour), **sell something of your own** (`sell`, and `G.days.sellers` for other features).
  The Journal (Days out; the diary's "By day" and its week) and the Now card list them; NIGHTS' polo is listed too (`alsoCalendar`).
- Saved: `state.days = { sent, did, nails, trip, ev, won, pend, last }` (bounded). Rigs and runs aren't saved. `G.days.debug` for
  tests; play-test `node tools/tests/days.mjs [port] [outDir]` (screenshots `d-*`, desktop and a phone).
<!-- ==== /DAYS ==== -->

<!-- ==== LOOK ==== -->
## Realism: one sun, materials, things that touch the ground (`render/shade.js`, `render/material.js`; the LOOK pass)

Everything here is baked into cached pictures (sprites, ground chunks, the ground layer), so it costs (almost) nothing a
frame; `globalThis.__lookOff = true` (or `{ shadows, materials, foliage, people, ao, air }`) turns it, or a part, off for
A/B pictures and measurements (baked parts need a fresh scene, `G.setSeason(se)`, to repaint).
- **The sun's shadows outdoors** (`shade.js`): `sunAt(hour, season, darkness, wx)` gives the direction shadows fall (the
  sun from the east in the morning: they lean left; high at noon: short, a little down and right, as the painted light has
  always come from the upper left; from the west in the evening: long to the right, longest in the golden hour), the length
  per unit of height (from the sun's elevation by season, capped at 2.7) and the strength (fading at sunrise and sunset,
  under cloud, fog and rain), in 64 steps a day. Props cast their own silhouette: the sprite made opaque and softened once
  (`silhouette`, 1 px a unit, a tree's dappled with holes of sun) and sheared along the sun, so a lamp post throws a line, an
  umbrella a disc, a tree its crown; a prop whose picture is mostly depth (a lounger, a car seen from above) is shortened
  (`CAST_K`). Buildings, hedges, fences and walls cast their footprint pushed up to their height (a prism's hull); curved
  runs (`scene.js` gives each piece its `pts`) cast quads along them, fences only their rails. The shadows are drawn per
  ground chunk into a small picture as one opaque union (no darker overlaps) and laid into the view's ground layer at the
  sun's strength (`.36`, a cool violet); the layer's key carries the step and strength, so a frame costs nothing. A new
  step's chunks are built ~1-2 ms a frame and swapped in when all in view are ready; the ring just off screen is built
  ahead (`SH.warm`). While an outdoor prop is painted, `paint.js shadow()` draws only its contact shade (`SHADOWS.cast`);
  buildings and runs drop their old fixed down-right shadows, and the ground's canopy shade (`ground.js canopyShade`) is
  the soft shade right under the crown. People's shadows (`G.sun`, game.js) follow the same sun (`peopleSun`).
- **Grounded**: people stand in a soft pool with a dark core under the feet (`footShadow`, one small picture); furniture
  gets a tight occlusion line where it meets the floor and a little at its sides (view.js `contactShadow`, in the ground layer).
- **Materials** (`material.js`): small seamless tiles at the sprites' resolution (weave, linen, wood grain, wool pile, fine
  grain) laid inside the current path (`inside(g, kind, colour, box)`, stronger on darker colours), `sheen` (varnish: a
  soft band of reflected light) and `creases` (soft folds in cloth). Hooked into furniture.js `box` (every block: grain and
  sheen), `cushion` (weave, and the cushion rounding away underneath), the dining and coffee tables, `rug` (pile, a fringe)
  and `bed` (linen, creases). Floors and outdoor grounds in `ground.js pixel` (`MATS`): knots, pores, board ends and wax on
  wood; bevelled tiles and grout; handmade terracotta; carpet pile; slab joints on the checker; aggregate and hairline cracks
  in the road; pebbles in gravel; weathered boardwalk planks; brick by brick; limestone terraces. Roofs: `buildings.js
  shakes2` (cedar shakes each their own width and tone, grain, keyways, the butt's light and shadow, silvered drifts, moss
  and lichen in clumps toward the eaves); walls weather (drifts, the damp splash line). Cars: a clear coat.
- **Foliage** (`props.js canopy`, `drawHedge`, `runs.js`): crowns as clumps of leaves, back to front, each lit on the sun's
  side and shaded where it sits on the one below, lobed outlines, dark gaps, glints; hedges with leaves, pockets and a
  rounded lit top.
- **People** (`dress.js`): a soft shade under the chin down the neck (the neck logic in restyle.js is untouched).
- **Air** (view.js `haze`, inside the existing small picture: free): aerial perspective by day (the top of the frame a breath
  cooler and paler, less in the golden hour), and warm bounce light from the windows' side in rooms.
- Pictures: `PORT=… node tools/tests/look.mjs [outDir] [tag] [names]` (rooms, the outdoors, close-ups at deviceScaleFactor 2,
  the cast walking and seated, portraits); works on an old build for the "before" set.
<!-- ==== /LOOK ==== -->

<!-- ==== NATURE ==== -->
## Living off the land, and the cabin at Cedar Pond (`sim/nature.js` as `G.nature`, `ui/nature.js`, `ui/play/nature.js`, `render/nature.js`, `render/props-nature.js`, `render/furniture-nature.js`; data `world.nature`)

All optional and gentle; nothing locked for long, skill (foraging, fishing, making) only makes things come out better.
- **Foraging**: each kind in the data is laid on the map at start from ground types (an edge, near water, east of a line),
  never on private land (lawns, terraces, within a few tiles of anyone's door but your own and the cabin's), spread out and
  seeded; a small drawn cluster (cached sprite, `hidden` while out of season, before rain or until it regrows). Tap to pick:
  into your basket (LOOPS' basket, the kitchen's "Your basket" shelf) or your satchel (materials). Mushrooms come after rain;
  look-alikes grow among them, and without the skill you're not sure and leave them be. Wildflowers and feathers are each a
  species for the field book. Boots and jeans help in the woods; heels don't. Margaret's roses are admired, not picked.
- **The water**: places found from ground (a sand spike on the ocean beach, a crab basket on a dock, a rake in its bucket on
  the bay flats, oysters near the point) and existing props (the jetty rocks, rowboats on ponds); each a little game in the
  games frame (`G.gamesUI.open`), the quick way always there (Skip). Gear from the hardware store (`gear:` items become your
  satchel), a shellfish permit from the Trustees' hut, waders in the cold months, the tide (`G.nature.water.tide()`, low and
  high, the tide table). What comes home: the catch log with personal bests, your basket, fishing practised.
- **Birds**: the habitat round you (ground → woods, shore, pond, meadow, garden) and the season and hour pick who's about;
  "Watch for birds here…" (the venue chip outdoors, the field book) opens the field glasses. Tracks in the mud after rain;
  the hollow oak has something in it once a season.
- **The land at the cabin**: fruit trees and berry bushes (props whose fruit the sim sets: `p._fruit`, repainted), hives
  (honey and beeswax), the woodpile (a game; firewood), compost (a week of double growth for a garden), the herb spiral, the
  windowsill herb pot (a placeable piece), the cold frame (a garden grows on in winter: LOOPS' `covered`).
- **Preserves** at any stove (the `menu` hook adds "Put up preserves…"): jars into the pantry (basket ingredients the kitchen
  can use), out to the bag to give. **Crafts** at the craft bench (a piece of furniture: the cabin has one, the catalogue sells
  one): known when you first hold everything one needs, or taught (the `talkMenu` hook: Isla, Walt, Grace, Lacey). A game per
  making (three steps). What you make is a bag item: "Send it home" (into the house's storage for build mode, as a real
  piece of furniture or wall decor), "Wear it" (a layer on what you have on, saved as a look: `G.glam.saveLook`), Give (people's
  `likes` match its tags: a marked line in `social.giveGift`), sell.
- **Selling**: the venue chip offers "Sell your basket…" at the farm stand and the market (a place, or any market prop out
  nearby), "Show what you've made…" at the gallery; `G.nature.sell.at(kind)` for anyone else's stall.
- **Living off the land**: `fed` (a marked emit in `G.feed`) and `cooked` (a marked emit in the cook's serve, with how much
  came from your basket) count own meals and bought food; a day with an own meal and nothing bought is a day off the land; a
  streak; the diary says so (and the tide).
- **The cabin at Cedar Pond** (map-cabin.js, homes-cabin.js): nobody's; anyone may stay. Arriving says so; sleeping there
  brings a morning line and a lift; a calm settles while you're there. The honour box (pay what's fair, a jar instead, the guest
  book), friends to stay for the night or the weekend (a `decide` hook at 19 steers them: the garden, the dock, the fire in
  the evening, a cabin bed at night), and rarely the cast on their own (Isla painting, Luke on the window seat, Remy's dawn
  swim, Alix on her dark days). Mist lies on still ponds at dawn and in fog (a `draw` hook); no music there, only the woods.
- Hooks: `tick`, `decide` 19, `talkMenu` 9, `menu`, `diary`, `draw`, `fed`, `cooked`, `hint` 31 (game.js), the venue claimers
  (unshift) and chip. Marked edits elsewhere: game.js (making it, the hint, `fed`), cook.js (`cooked`), social.js (likes by
  tag), ui.js (the Field book tab in Things), ui/hobbies.js (a link to it), sim/hobbies.js (seeds in several shops, open and
  covered gardens, compost and storms, seed saved from veg), props.js and furniture.js (the nature pieces registered).
- Saved as `state.nature` (see the header of sim/nature.js). Play-test: `node tools/tests/nature.mjs [port] [outDir]`.
<!-- ==== /NATURE ==== -->


## Ending things kindly, a truce, and time (social.js FRIENDS ONLY; ui.js SPEED; cheats)
- **Let's just be friends** (Romance…, whenever there's romance either way): both romances fall to 8 and can't grow again for
  `lines.justFriends.days` (30) days (`R.fz`, held in `bump`); the friendship stays (a small sting if they cared a lot, never
  below 15 when it was above). They answer by how much they cared: `relieved` | `gracious` | `hurt` (a character's
  `voice.justFriends` first). **End it…** when together: "Stay friends: end it kindly" (the same, with a gentle rumour) or the
  clean break (doBreak, as before).
- **Call a truce** (Quarrel…, with a rival or a falling-out): the rivalry ends without an apology (both at least 8, feud flags
  cleared); a very bitter rival (below -70) says not yet.
- **Play speed**: the ▶ button next to pause (or the Cheats' Time relativity row) runs everything 1×, 2× or 3× (`G.speed`).
  **Time relativity**: how long a day lasts (20 to 120 real minutes; Settings or Cheats → World).
- **Cheats → People → with you** now set the history the stages are read from (FRIENDS shared things and best friends; ROMANCE
  dates and the arc), so the label says what the cheat said; a friend with a crush reads "close friends · a crush".
