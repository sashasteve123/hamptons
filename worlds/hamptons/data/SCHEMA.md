# Hamptons data: the shapes

Everything about the Hamptons lives here as data. The engine reads these shapes and never
needs Hamptons-specific code. Antibes and Odessa will use the same shapes.

Source of truth for content: the Three Cities cast bible
(https://claude.ai/artifact/L8iqd535vuiUFjTSJx1Wqt). The "Hidden truth (designer only)" tab is
never shown, quoted or stated in the game. Clues may only *point* at it, and only when put together.

Units: positions are in **tiles** (1 tile = 16 world units). Hours are 0–24 (6.5 = 6:30).

## Files

| File | What it holds |
| --- | --- |
| `world.js` | The manifest: title, fonts, palette, calendar, start, and imports of everything below |
| `characters/<id>.js` | One file per **core** character (16 of them) |
| `characters/index.js` | The list of core characters |
| `background.js` | Background characters (families, older men, staff, townsfolk) using role templates |
| `roles.js` | Role templates for background characters: a routine and a few shared lines |
| `places.js` | Named places people go to, with spots (where to stand, sit, swim, dance) |
| `map.js` | The outdoor East End: ground, buildings, props |
| `drama.js` | The seasons' drama: the opening, set pieces, scenes between people, whispers, dress codes, ambitions, and templates for scenes that write themselves |
| `ambient.js` | Life outdoors that isn't anyone: gulls, sails, surfers, kites, traffic lanes, gardens with butterflies, lawns with fireflies |
| `homes.js` | Interiors: every enterable home and venue, with furniture and secret objects |
| `lines.js` | Shared lines: reactions, inner-voice templates, gossip templates |
| `events.js` | The weekly rhythm (which party is on which night) |
| `relations.js` | Starting feelings between people (history, crushes, grudges; nothing locked in) |
| `cozy.js` | Lived-in homes (what's left about on surfaces), slow evenings, cozy acts, kinder needs (COZY) |
| `lore.js` | Life stories told as you grow closer, what people think of each other, memories when you play them, background lives, and the things in their homes that go with the stories (LORE) |
| `outings.js` | The cast's own plans with each other: kinds of outing, who goes with whom, rows, romances the bible allows, what they say, what you hear (LIVES) |
| `moods.js` | How people feel and how it shows: durations, pace, the morning after, where the sad go, and the kind words (LIVES) |
| `arcs.js` | Each of the cast's own summer (a goal in stages, a few endings), dilemmas that come back days later, the town's view of you (ARCS) |
| `nights.js` | The big summer nights as events: the build-up, who comes with whom and where they stand, the night's own things to do (the polo, the regatta, the Benefit's lots, the White Party's tower and photographer, the Fourth's picnic spots) (NIGHTS) |
| `friends.js` | Friendship with depth: stages, the things only friends do, inside jokes, covering for you, hurt and making up (FRIENDS) |
| `games.js` | Things to actually play (tennis, croquet, dancing in time, a cocktail, the helm, plating), what the person with you says, and setting the table and seating your guests (GAMES) |
| `converse.js` | The talk menu's few first and More…, and conversations that branch: their questions, your tone, how it lands, what they remember (TALK) |
| `kin.js` | The families and the people back home: who belongs to whom, visits, family dinners at their own tables, letters and calls (some from away), what the families think of you (DEEP) |
| `own.js` | A private life when you play someone: their diary's voice, their own secrets to keep or tell, money and worries, their day and what's expected (DEEP) |
| `undercurrent.js` | Atmosphere and grief only: the memorial on the beach, the anniversary's quiet and its moment of silence, things almost said late at night (DEEP) |
| `days.js` | Days as full as the nights: things to do outdoors and to be pampered by (surfing, paddleboarding, riding, golf, kayaking, bike rides, volleyball, picnics, the spa, manicures, the salon, trying things on, brunch, long lunches), day trips off the map, and a daytime calendar (the market, sunrise yoga, the tennis, gallery openings, luncheons, sandcastles, a horse show) (DAYS) |

## A core character (`characters/<id>.js`)

```js
export default {
  id: 'alix',                 // lowercase, unique
  name: 'Alix Hart', short: 'Alix', age: 23,
  core: true,
  role: 'The golden girl',    // shown on the cast card
  group: 'summer_set',        // 'four_girls' | 'summer_set' | 'bachelors' | 'guest' | 'ballet' | 'models'
  color: '#d9b25a',           // name colour in dialogue
  home: { scene: 'hart_house', bed: 'alix_bed' },   // scene id from homes.js, bed = furniture id
  look: {
    sex: 'f',                 // 'f' | 'm'
    skin: '#f3d9c4', hair: '#e6c06f', hairStyle: 'long_waves', eyes: '#6a9ccf', brows: '#b8955a',
    build: 'tall',            // 'tall' | 'petite' | 'athletic' | 'lean' | 'broad' | 'slight'
    freckles: false, glow: true,   // glow: only Alix
    marks: [],                // optional: 'tattoo_forearms', 'scar_hand', 'earring_silver', 'stubble'
  },
  hairStyles: ['long_waves', 'messy_bun', 'braid', 'slicked_wet'],  // what she can do at the vanity
  makeup: { lips: 'nude', eyes: 'mascara', blush: true },          // her everyday face
  wardrobe: [ /* outfits, see below: sixteen to twenty, summer and winter, every occasion */ ],
  routine: { weekday: [[12, 'home', 'sleep'], ...], weekend: [...], fri: [...], sat: [...] },
  traits: ['careless', 'warm', 'late', 'generous'],
  likes: ['champagne', 'flowers', 'records'],        // gift ids they love (see Gifts)
  voice: { /* lines, see below */ },
}
```

### Hair styles (engine)
Female: `long_waves`, `long_straight`, `blowout`, `low_bun`, `high_bun`, `messy_bun`, `ponytail`,
`braid`, `bob`, `teased_waves` (1960s volume), `slicked_wet`, `pixie`.
Male: `short_neat`, `short_messy`, `curls`, `slick_back`, `tousled`, `sun_streaked`, `silver_temples`, `cropped`.

### Outfits

```js
{
  id: 'dior_slip',
  name: "her mother's vintage Dior slip",       // how the books would name it; read in sentences
  desc: 'Bias-cut ivory silk, a hairline repair at the strap.',   // hover / closet line
  for: ['night', 'day'],    // any of 'day' | 'night' | 'beach' | 'swim' | 'sport' | 'work' | 'sleep' | 'formal'
  season: 'summer',         // 'summer' | 'winter' | 'all'  (spring/autumn use 'all' or 'summer')
  layers: [
    { k: 'dress', cut: 'slip', len: 'midi', c: '#efe3d2', sheen: 1 },
    { k: 'shoes', type: 'sandals', c: '#b08a5e' },
    { k: 'earrings', type: 'diamond' },
  ],
}
```

A core character has sixteen to twenty outfits, so every occasion is covered in summer and in winter: `day`, `night`,
`formal` (black tie), `beach`, `swim` (summer), `sleep` (pyjamas, a slip, a robe), `sport` (tennis whites, running, sailing,
the barre) and `work` where they work. `tools/tests/outfits.mjs` lists what each one is missing.
Optional: `at: [placeIds]` (made for there: tennis whites `at: ['linden_tennis']`, the sailing kit `at: ['marina']`; worn
there first, rarely anywhere else) and `acts: [acts]` (made for doing that). Names are read in sentences ("{outfit}. Oh, I
love that."): lower case, an article, specific. Invented houses (Maison Blanche) rather than new real brands.

Layer kinds (`k`) and their options. Colours are hex. Every type, cut, print and finish below is drawn, on the walking figure
and in the portrait (`engine/render/dress.js` `KNOWN` is the list; `tools/tests/outfits.mjs` fails on anything else).

| k | type / cut | other options |
| --- | --- | --- |
| `dress` | `cut`: `slip`, `shift`, `sundress`, `gown`, `wrap`, `kaftan`, `shirtdress`, `tutu`, `halter`, `one_shoulder`, `strapless`, `bustier` (boned), `corset` (boned, laced, pointed at the waist), `column` (narrow, a slit), `tiered` (maxi in tiers), `puff` (puff-sleeve mini), `bias` (bias midi with a cowl), `ball` (ball gown), `tea` (flutter sleeves), `smock` (smocked yoke), `mermaid`, `nightgown`, `tennis`, `sweater` (knit dress), `coatdress` | `c`, `len` (`mini`/`short`/`knee`/`midi`/`tea`/`ankle`/`maxi`/`long`; each cut has its own default), `neck`, `sleeves`, `sheen`, `sequins`, `pat`, `patC`, `texture`, `texC`, `ruffle` (`1` the hem, `'neck'`, `'both'`), `waist` (`belt`, `bow`, `sash`, `tie`, `chain`, `obi`, `rope`, `none`) + `waistC`, `slit` (`'left'`/`'right'`/`false`), `tiers` (n), `overlay` (a sheer skirt over it, its colour), `train`, `flare` (how full), `bodice` (`boned`/`corset`/`smocked`), `pleats` |
| `top` | `tee`, `tank`, `shirt`, `blouse`, `sweater`, `turtleneck`, `leotard`, `bikini`, `bandeau`, `polo`, `knit_polo`, `tennis`, `rugby`, `sailor` (boatneck), `guernsey`, `henley`, `cardigan`, `sweatshirt`, `rash`, `pyjama`, `band_tee`, `camisole`, `crop`, `halter`, `bardot`, `one_shoulder`, `corset`, `bustier`, `wrap_top`, `cowl`, `bodysuit` | `c`, `neck`, `sleeves`, `pat`, `patC`, `texture`, `sheen`, `open` (collar open, two buttons undone), `oversized`, `cropped`, `ruffle`, `piping` (a pyjama's), `collarC` (a rugby's white collar), `waist`; bikini `cut`: `triangle`, `bandeau`, `halter` |
| `bottom` | `trousers`, `cigarette`, `capri`, `wide`, `palazzo`, `jeans`, `chinos`, `leggings`, `pyjama`, `shorts`, `bermuda`, `running_shorts`, `cutoffs`, `skirt`, `tennis_skirt`, `sarong` (wrapped, slit), `bikini`, `swim_shorts` | `c`, `len` (skirts as dresses; trousers `crop`; trunks `knee`), `pleats`, `pat`, `patC`, `texture`, `sheen`, `cuff` (turned up), `wide`; bikini `cut`: `high`, `tie` (ties at the hip) |
| `swimsuit` | `cut`: `maillot`, `highcut`, `plunge`, `halter`, `bandeau`, `square`, `one_shoulder`, `sport`, `zip`, `vintage` (sweetheart, boy leg), `belted` | `c`, `pat`, `patC`, `high` (cut high at the leg), `ruffle` |
| `outer` | `blazer`, `blazer_db`, `double_breasted`, `suit_jacket`, `dinner_jacket` (shawl collar), `tuxedo` (satin peaks), `waistcoat`, `cardigan`, `coat`, `overcoat`, `polo_coat`, `peacoat`, `trench` (belted), `fur`, `shearling`, `puffer`, `quilted`, `barn_jacket`, `sailing_jacket`, `leather_jacket`, `denim_jacket`, `hoodie`, `shirt_jacket`, `chef_jacket`, `robe`, `kimono`, `wrap`, `cape`, `duster` | `c`, `open` (false: buttoned), `len` (`short`/`long`), `db` (double-breasted), `lapels` (`satin`/`shawl`), `lapC`, `square` (a pocket square, its colour), `belt`, `sleeves` (`pushed`), `pat`, `patC`, `texture`, `sheen` |
| `shoulders` | `sweater`, `cardigan` (tied over the shoulders, knotted at the chest), `shawl` | `c`, `pat`, `patC` |
| `belt` | `belt`, `chain`, `sash`, `bow`, `tie`, `obi`, `rope` (over whatever is worn) | `c`, `buckle` |
| `shoes` | `flats`, `heels`, `mules`, `slingbacks`, `sandals`, `sneakers`, `loafers`, `oxfords`, `slippers`, `boots`, `riding_boots`, `wellies`, `flipflops`, `barefoot`, `espadrilles`, `boat_shoes` | `c` |
| `head` | `sunhat` (wide straw), `boater`, `panama`, `fedora`, `trilby`, `bucket`, `cap`, `visor`, `scarf` (silk, knotted under the chin), `headscarf` (knotted at the nape), `headband`, `bow`, `beret`, `cloche`, `beanie`, `turban`, `flower_crown`, `sunglasses_up` | `c`, `band` (a hat's ribbon), `pat`, `patC` (a scarf's print). Drawn over the painted head, walking and in the portrait |
| `earrings` | `diamond`, `pearl`, `hoops`, `gold`, `drops`, `statement` (sculpted gold), `chandelier`, `tassel`, `emerald`, `studs`, `shell`, `clip`, `mismatched`, `silver_stud` | `c` |
| `neck` | `pearls`, `gold_chain`, `chains`, `layered` (three gold chains), `lariat`, `cross`, `sapphire`, `medallion`, `shell`, `beads`, `emeralds`, `diamonds`, `choker`, `locket`, `pendant`, `scarf`, `cravat`, `tie`, `bow_tie` | `c` |
| `face` | `sunglasses`, `aviators`, `cat_eye`, `reading_glasses` | `c` |
| `wrist` | `watch`, `bracelet`, `bangles` (stacked), `tennis_bracelet`, `cuffs`, `beads`, `sweatband`, `recovery_chip` | `c` |
| `hand` | bags: `bag`/`shoulder_bag`, `bucket_bag`, `clutch`, `minaudiere` (jewelled), `kelly` (top handle), `tote`, `straw_tote`, `beach_bag`, `basket`, `ballet_bag`, `briefcase`; and `planner`, `notebook`, `camera`, `flask`, `cigarette_case`, `towel`, `book`, `racquet`, `phone` (not drawn on the body) | `c` |

- Necklines (`neck`): `crew`, `turtle`, `collar`, `open`, `v`, `scoop`, `cowl` (draped), `plunge`, `boat`, `square`, `sweetheart`,
  `straps`, `strapless`, `halter`, `bardot` (off the shoulder), `one`. Sleeves: `none`, `cap`, `short`, `flutter`, `puff`, `elbow`,
  `pushed`, `rolled` (shirt sleeves rolled to the elbow), `long`, `wide`, `sheer`.
- Prints (`pat`, coloured `patC`): `stripe`, `breton`, `pinstripe`, `check` (`gingham`), `dots` (`polka`), `floral` (`liberty`),
  `ditsy`, `seersucker`, `leopard`, `paisley`, `madras`, `tartan`, `palm`, `houndstooth`, `tweed`, `chevron`, `toile`, `flag`.
- Textures (`texture`, `texC` for embroidery): `lace`, `crochet`, `eyelet` (broderie anglaise), `embroidery` (little stitched
  flowers), `cable`, `ribbed`, `boucle`, `linen`, `quilted`, `sheer` (see-through over a lining). `sheen` is silk; `sequins` sparkle.

### Makeup (vanity)
`lips`: `bare`, `nude`, `pink_gloss`, `cherry`, `red`, `berry`. `eyes`: `bare`, `mascara`, `winged`,
`smoky`, `heavy_lash`. `blush`: true/false. Men: `{ lips: 'bare', eyes: 'bare', blush: false }`.

### Routines

Each entry is `[hour, place, activity]`. The character goes to `place` at `hour` and stays until
the next entry. Days fall back: a specific day (`mon`…`sun`) → `weekday`/`weekend` → `weekday`.
Give each core character a few days of their own (most have three or four), so their week has a shape: a
night in, a dinner out, church on Sunday, the theatre, the springs. Background people share their role's
routine, but each day of their week is varied by the engine: their own pick of shop or lunch spot from
`world.routineVariety` (different day to day), timings that drift, a night out instead of a night in now and then
(`world.eveningOut: [[place, activity]]`), and, for staff, a day off of their own (`world.dayOff`). The map's
Who's where reads the whole week back as "Mornings: … · Evenings: …" and the days that break the pattern.

```js
routine: {
  weekday: [[0, 'home', 'sleep'], [12, 'home', 'dress'], [13, 'beach', 'lounge'], [19, 'dune_club_bar', 'drink'], [23, 'party', 'dance']],
  weekend: [...],
  fri: [...],
}
```

Special places: `home` (their own room), `party` (tonight's party, from `events.js`), and
`spare` (any spare bed nearby). Activities: `sleep`, `dress`, `work`, `swim`, `sit`, `lounge`,
`dance`, `drink`, `eat`, `read`, `sketch`, `train`, `stroll`, `shop`, `write`, `paint`, `smoke`,
`lifeguard`, `cook`, `shoot`, `sail`, `study`, `play`.
The routine is what they do on their own. Plans and the player override it.

### Place ids (from `places.js`)

`beach`, `beach_swim`, `le_bleu`, `lifeguard_stand`, `dunes_hollow`, `sloane_spot`,
`dune_club_lobby`, `dune_club_pool`, `dune_club_bar`, `ondine`, `dune_kitchen`, `suite_4b`,
`dune_spa`, `jewellers`, `cafe_lila`, `bookshop`, `main_street`, `boutique`, `gallery`,
`ice_cream`, `wharf`, `marina`, `dots_diner`, `saint`, `saint_booth`, `church`, `cinema`,
`pharmacy`, `florist`, `law_office`, `barn_studio`, `village_theatre`, `atelier`,
`model_studio`, `linden_club`, `linden_tennis`, `linden_croquet`, `polo_field`,
`grand_dune_lawn`, `grand_dune_pool`, `grand_dune_hall`, `villa_sole_party`, `glass_house_pool`,
`dunn_farm`, `farm_stand`, `motel`, `springs`, `hardware_store`, `seawatch`.
DUTIES added the places the days' work happens in: `lifeguard_chair` (up in the chair on Main Beach), `le_bleu_bar` (behind
Le Bleu's counter), `swim_lessons` (the shallow end of the club pool), `star_office` (the columnist's desk at the Star),
`post_office` (the window at the back of the General Store), `garage_studio` (the Delacroix garage behind the Dune Club),
`atelier_fittings` (the dress forms), `family_office` (the trust's ledgers on Grand Dune's reading table), `gd_dining_room`
(the Benefit committee's table); `dune_spa` is now its own room (the gym and the treatment room, a door off the pool terrace),
and `general_store` (behind the register and by the post window).
Every venue (`menus.js`) and shop (`shop.js` `stores`) has someone at work in it for its whole opening hours: background staff
with a `routine` of their own (shifts, every day of the season), whose role is in the venue's `roles` (or whose id is in a store's
`keeper.ids`). A role's generic routine (out on Main Street) or `workAt` is not enough where the hours are long: Ondine is Teddy
at lunch, Calvin at dinner and Lacey from half five; Dot's is Dot, Lacey at lunch and Jonah through the night.

A place's spot is `[x, y, pose, face?]` (tiles) or the id of a piece of furniture (its spot is in front of it, or on it for a
seat facing 'up', 'left' or 'right'; a dining table's faces it; a booth's id is its left bench and its first `alias` the right,
on the booth). Seats only where people would sit: a spot in front of a bar that draws its stools, facing 'up', is on a stool;
never a coordinate on the floor in front of a booth or in a table (`node tools/tests/seatsheet.mjs` shows them as drawn).

### Home scene ids (from `homes.js`)

`grand_dune` (main house), `gd_pool_house` (Harper), `gd_boathouse` (Theo), `hart_house` (Alix,
Celeste), `ballet_cottage` (Isla, Tatiana), `model_house` (Coco, Saskia, Anton shoots),
`calloway_cottage` (Remy), `glass_house` (Dev), `dev_cabana` (Max), `villa_sole` (Jules),
`ashby_carriage` (Charlie), `luke_room` (Luke, above the bookshop), `halloway_house` (Grant, Lola),
`dune_penthouse` (Noor), `seawatch` (Robert, Elise, Hunter), `dunn_farm` (the Dunns),
`ashby_estate`, `arden_house`, `hart_estate` (Richard), `delphine_saltbox`, `moreau_rental`,
`lin_rental`, `montauk_house` (Julian), `gabriel_flat`, `anton_barn`, `springs_house`, `motel`.

Bed furniture ids are `<id>_bed` (for example `alix_bed`, `lola_bed`).

### Voice

Short, sharp, book-style. Lines are plain text; `{name}` is the person they're talking to (short
name), `{outfit}` is what that person is wearing (its `name`), `{place}` is where they are.

```js
voice: {
  greet: {                        // by who you are to them now (SPEECH, minds.js `speech`): their own pool for it first,
    first: [...],                 //   then the next that fits. first: only a real first meeting (never met)
    neutral: [...], warm: [...], cool: [...],   // met; warm (friendly); cool (a little sour)
    old: [...],                   // known for years (relations `acquainted` years): shared history, said now and then
    dear: [...], love: [...], crush: [...], rival: [...], kin: [...],   // close friends; together; sweet on you; rivals; family
    again: [...], phone: [...],   // a second hello within the half hour; answering the telephone
  },
  chat: [...],                    // small talk, 5–8 lines, in character, about their life here
  flirt: { yes: [...], no: [...] },
  kiss: [...],                    // what they say after a kiss
  gossip: [...],                  // how they pass on a rumour; contains {rumour}
  invite: { yes: [...], no: [...] },
  outfit: { like: [...], dislike: [...] },   // reacting to {outfit}
  gift: { love: [...], fine: [...] },
  sloane: { guarded: [...], late: [...] },   // late = drunk, tired or sad, at night: they come close, then pull back
  drunk: [...],                   // loose, funny or sad lines when drunk
  hungover: [...],
  inner: {                        // what THIS character thinks while you play them
    wake: [...], dress: [...], party: [...],
    about: { celeste: '...', theo: '...' },    // seeing someone across the room
  },
}
```

A line may be a string or tagged, `{ t, ...tags }` (see minds.js `speech` below: where, when, what they're doing, to whom):
`{ t: 'Do sit. I have a bottle open.', at: 'own' }`, `{ t: 'Do you remember us at six?', to: 'alix' }`. Lines that need a moment
("Sit.", "Come in", "paint on my hands", "look at you" on the telephone, "your mother" to their own child) are only said in it
(minds.js `speech.cues`), so keep plenty of plain lines that fit anywhere. Never name the one spoken to in the third person
("Alix and I…" isn't said to Alix): such lines are skipped for them.

Rules for lines: never state what happened to Sloane. Late lines come close and pull back.
No gossip column, no pets. Timeless: landlines, notes, Polaroids, records; no phones or screens.

### Gifts (ids)
`flowers`, `peonies`, `champagne`, `rose`, `ice_cream`, `records`, `book`, `perfume`,
`cigarettes`, `pastry`, `coffee`, `jewellery`, `sketchbook`, `polaroid`.

## A background character (`background.js`)

```js
{ id: 'bianca', name: 'Bianca Vanderhalte', short: 'Bianca', age: 27, role: 'socialite',
  title: 'the perfect older sister', home: { scene: 'grand_dune', bed: 'bianca_bed' },
  look: { sex: 'f', skin: '#f0d6c0', hair: '#c9a35e', hairStyle: 'blowout', eyes: '#5d8a6a', build: 'tall' },
  style: 'old_money',        // picks a wardrobe kit from roles.js if `wardrobe` is absent
  lines: ['Optional one or two lines of their own.'] }
```

Background characters use the shared role template for routine and chat, and can still be chatted
to, flirted with, dated and invited. A role's `lines.greet` is a list (said to anyone) or by who you are to them, like a
character's (`{ first, neutral, warm, old, cool }`); any other key (`compliment`, `life`, `outfit`, `gossip`...) is that role's
voice too. Staff speak as staff at work (tag those lines `act: 'work'`, or `'cook'`, `'play'`, `'shoot'`) and as themselves off duty.

## How outfits are drawn

Only faces and hair come from the paintings; the body and everything on it is drawn from the layers (`engine/render/dress.js`):
`drawBody` for the walking figure (every cell of the sheet: standing, the twelve steps of the walk each way, seated, holding
something), `drawBust` for the portrait, `drawHat` for anything on the head (both).

| Layers | On screen |
| --- | --- |
| `dress` | a bodice to the waist (its neckline, sleeves, boning, lacing, smocking, a cowl's drape, a frill) and a skirt from the waist to its hem: A-line, slim, full, a mermaid, a ball gown, in tiers; folds shaded as cloth (light down one side of each, shade down the other; fine and many on a gown, sharp on silk), the weight at the hem, the shade under the waist; the hem swings with the hips and is pushed by the knee coming through; a long skirt drapes over the knee; a slit opens as the leg on that side steps forward; a train trails in profile; an overlay is a sheer second skirt over it |
| `top` + `bottom: skirt` | as a dress, at the skirt's `len` (default knee) |
| `bottom: trousers/jeans/chinos/cigarette/leggings/wide/capri/pyjama` | trouser legs in the bottom's colour, a crease, cropped or turned up (`cuff`) |
| `bottom: shorts/cutoffs/bermuda/running_shorts` | shorts (frayed for cut-offs) at their length, bare legs |
| `swimsuit`, `top: bikini` + `bottom: bikini`, `bottom: swim_shorts` | a one-piece or a bikini cut at the leg (a V toward the hip, high on a high-cut, square on a boy leg); trunks with a drawstring |
| `outer` | over everything, open down the front (or buttoned: `open: false`), lapels (notched, peaked, shawl, satin), buttons (two columns when double-breasted), pocket flaps, a pocket square; a long coat swings below the waist like a skirt; a waistcoat has no sleeves; a trench or a robe is belted |
| `shoulders` | a sweater tied over the shoulders: from the front its roll on each shoulder, the sleeves round as arms crossing to a knot, the ribbed cuffs hanging; from behind its body down the back |
| `head` | over the painted head: a straw brim (woven, a ribbon, its shadow on the face), a boater, a cap and its bill, a silk scarf framing the face; in the portrait the hat sits by the eyes and any hair standing up through its crown is cleared |
| `shoes` | `barefoot` draws none; each kind its own shape, walking (heel strike, toe-off) |
| jewellery, bags | at the throat, the ears (portrait), the wrist; a clutch or a top-handle bag in the hand, a tote or a shoulder bag on its strap, a basket on the arm |

Prints and textures are drawn once as a small seamless tile and laid over the cloth, so they cost one fill per piece. The
figures are baked once per person and outfit and cached (`restyle.js`); a hat or a new print is part of that bake, not a
per-frame cost.

### Kits that vary (`roles.js` `kits` and `vary`)

A background character without a `wardrobe` dresses from their style's kit, and each of them makes it their own
(`engine/sim/people.js` `varyOutfit`, the same choices every time for the same person). Any kit layer may carry:
`vary` (a palette name from `vary.palettes`, or a list of colours), `pats` (prints to choose from, `null` for plain; their colour
from `patVary`, or `patC`), `cuts`, `types`, `lens`, `waists` (lists to choose from), `opt` (how likely the layer is worn at
all: a hat, a cardigan, a bag) and `same` (take the colour and print of the layer of that `k`: suit trousers to match the jacket,
bikini bottoms to match the top). So a party or the beach club is a crowd of different dresses, prints and hats, in season.

### Choosing what to wear (`engine/sim/people.js` `outfitFor`)

What fits the occasion (`occasionFor`: the act and the place; `sail` and `run` are sport, a beach place is the beach) and the
season, then, among those, the ones made for where they're going (`at`, `acts`), something with a coat over it in rain, wind
or snow, nothing heavy in a heatwave; then a different one most days (the game's day turns the choice, each occasion on its
own). No formal outfit for the season: the best night one. The dress codes of the big nights (`nights.js`) choose first.

## World-level options (`world.js`)

- `routineVariety: { placeId: [alternatives] }`: background characters who share a role kit swap
  that place for one of these (chosen per person), and leave a little earlier or later, so a role
  isn't a flock. Staff and `work` entries are never varied. `party` may vary too (Saint, Dot's).

## Homes: spare beds

Every home where someone lives has a spare: furniture with `spare: true` (a guest bed, a sofa that
pulls out, a camp bed). An outbuilding or a single room may instead name its main house:
`spareIn: 'grand_dune'`. Blackouts wake you in a friend's spare. `npm run check` warns when one is
missing.

## Homes: things you can do with objects

Any furniture piece (or wall decor with a `name`) can carry `acts`, the things you can do with it
besides look. Looking at it shows its `desc` and a button for each act; a piece that already has a use
(a table to eat at, a chair) offers that use first, then its acts. Pieces without `acts` fall back to
the defaults for their kind in `engine/render/furniture.js` (`ACTS`, `DECOR`).

```js
F('table', 11, 5, 1, 1, { round: true, things: ['backgammon'], name: 'A card table', desc: '...',
  acts: [{ t: 'Finish the game', with: true, time: 30, mood: 6, f: 4,
    say: ['You and {who} finish the abandoned game. {who} wins.'], alone: ['You play both sides. You lose.'] }] }),
```

An act: `t` (button), `say` (a line or several, `{name}` and `{who}` filled in), and any of `mood`,
`energy`, `polish`, `hangover` (taken off), `drink` (strength), `time` (minutes), `wet`, `money`,
`with: true` (needs someone in the room; `alone` lines otherwise; `f` is how much it brings you
closer), `day: true` (daylight only; `night` lines otherwise), `once: true` (then the `after` lines),
`fade: true` (time passes behind a fade).

## Cooking (`recipes.js`) and the map (`where.js`)

- `SHELVES`: the larder's shelves. `INGREDIENTS`: `{ n, g: shelf, s: shape, c: colour, f: inside colour, l: liquid, u: can't be cut, boiled: colour once boiled, pour: colour in a glass }`.
  `MADE` are things made along the way, with `from: { knead|whisk|mix: [ingredients] }` (the rule with the most ingredients wins). Recipes may have `cu` (group in the menu), `desc`, `drink` (strength). `RECIPES`:
  `{ id, n, food, need: [{ k, cut, cook, fill }], steps: [[text, [need indexes or { k, cut, cook, in } specs]]] }`.
- `where.js`: `cats` (the map's tabs), `outdoor` (open-air places that get a pin), `of` (place id or building name: one or more
  cats). Anything not listed is a home.
- `lines.use` holds the words for the object menus. `lines.needs` holds the nudges as `[title, what might help]`.

## Plans (`plans.js`)

```js
{ id: 'lunch', n: 'lunch at Ondine', place: 'ondine', act: 'eat', hours: [12.5, 13.5], mins: 90, price: 120, romantic: true,
  season: ['summer'], drink: 14, friends: ['… {who} …'], date: ['… {who} …'] }
```

`place` is a place id, or `'visit'` (your place), `'theirs'` (theirs), or `'party'` (that night's party). Hours under 5
mean after midnight. `lines.planTags`, `planBusy`, `planRumour`, `planAfter`, `planWaited` and `notes.inviteNote`
carry the words.

## Talking (`lines.js`, `relations.js`)

- `relations.js` groups and pairs may carry a short public `tie` ("best friends since six", "the Summer Set",
  "family"), shown beside the status when you talk. The `note` is for designers and never shown.
- A pair may also carry `with: 'dating' | 'lovers' | 'engaged'`: a couple the world starts with (both ways, kissed), so the
  People panel, talk and plans treat them as together (Grant and Lola; Charlie and Bianca). Set once per pair, old saves too.
- `acquainted: [{ id, f, members, and?, years? }]`: people who have known each other for years (the circles; the old
  families). Every pair in a list (or each member with each of `and`) has met; with `years` People says "known for years" (or
  "old friends" once they are friends), never "acquaintances"; friendship is raised to at least `f` unless the pair is written
  in `pairs` (a rivalry stays a rivalry). Applied once per `id`, old saves too.
- `lines.js`: `moods` (one per person per day: `{ line, k }`, k scales how much a chat warms them; said once a day), `greetAgain`
  (talking again within the half hour; a character's own `voice.greet.again` first), `greetLove`,
  `greetDear`, `greetCold`, `heard` (`warm`/`cool`, with `{rumour}`), `thanks` (`{gift}`), `life`,
  `compliment` (`say`/`yes`/`no`), `gossipAbout` (`say`/`reply`/`defend`/`rumour`, with `{x}`), `romance`,
  `quarrel`, `scandal`, `drinkBuy`, `drinkPrice`, `dance`, `follow`.
- `topics`: two-sided exchanges, `{ when: [tags], lines: [[[0, 'first speaker'], [1, 'reply']], ...] }`, with
  `{a}` and `{b}` for the names, and `not: [tags]` (never then). The most specific matching topic wins. The tags are: season, `morning`,
  `afternoon`, `evening`, `late`, `in`/`out`, `beach`, `home`, `bar`, `party`, `lovers`, `crush`, `rivals`,
  `close`, `friends`, `strangers`, `kin` (family), `years` (known for years), `phone` (on the telephone: no place tags), `drunk`, `hungover`, and the weather.
- SPEECH: `gossipTell` (the latest you pass on, your words, {rumour}), `gossipTold` (their answer), `gossipNone`, `flirtWait`
  ({who} {their}: waiting to see what you'll do). A hello is one line, and at most one more beat after it (minds.js `speech`).
- A character's `voice` may add `life`, `compliment.yes/no`, `love.yes/no`,
  `quarrel.argue/insult/forgive/maybe` and `drink`. Their own words always win over the shared lines.

## Ambient life (`ambient.js`)

All in tiles. `gulls: [{ area: [x, y, w, h], n }]` wheel overhead; `perched: [[x, y]]` stand on the sand and
fly off when someone walks up; `sails: [{ y, x: [x0, x1], c, hull, speed, kind? }]` go back and forth along open
water (keep them clear of docks and moorings; `kind: 'yacht'` is a motor yacht); `surf: { x: [x0, x1], n, seasons }`;
`kites: [[x, y, colour, tail]]`; `traffic: [{ y, x: [x0, x1], dir, n, speed, bikes }]`, one lane per road row,
never the row where cars are parked; `cars` (colours); `gardens` and `fireflies`: areas [x, y, w, h] (nothing
flutters over a roof). `crowds` are passers-by drawn from the background cast's looks (not characters: no
talking): `{ kind: 'towel', place }` lies on that place's free `lie` spots; `{ kind: 'swim', x: [x0, x1] }` keeps to
the shallows; `{ kind: 'stroll', path: [[x, y], ...], wide }` walks back and forth, waiting for anyone in the way;
`{ kind: 'stand', spots: [[x, y, face]] }`. Each has `n`, `dress` (an occasion), `hours` and `seasons`.

## Beach camps (`beach.js`)

The towels, umbrellas and loungers on Main Beach, as a list shared by `map.js` (to draw them) and
`places.js` (so people lie on them).

## Drama (`drama.js`)

A year is 28 days (four seasons of 7; `day` 1..7 is Monday..Sunday); everything here repeats by season, for ever.
 NIGHTS: `data/nights.js` gives a set piece its own play (see "nights.js" below); the Benefit (`auction`) and the polo (`polo`, an afternoon) are calendar entries too.
- `opening`: `{ lines, byWho: { castId: [lines] }, note: { from, invite, plan: { what, hour, day?, place?, act? }, text } }`, a new game's first scene. A new game starts at `world.calendar` (`startDay` 1 = Monday, `startHour`; `label` is how the title screen says it): the Hamptons start on the Monday of the summer week, so the first summer has every set piece. `note.plan` makes the note a real invitation (a plan kind at that hour today: say yes and it's in the diary, and they come). On a new game's first day the post (invitations, cards, whispers) waits for the opening and then comes one at a time, `postGap` (20) game minutes apart.
- `calendar`: set pieces `{ id, season, day, place, from, to, name, dress, invite: { from, hour, text }, arrive, beats: [{ at, kind: 'toast'|'line'|'fireworks', who, text, inner, rumour, ms }] }`. Each becomes that night's party; the host is brought to their own toast; a night that runs past midnight is still that night's.
- `vignettes`: scenes between other people `{ id, who: [a, b], at: placeId | scene + tile, hours, days, season, fromDay, after, unless, sets, repeat, beats: [[speaker|'inner', line]], inner, rumour, rel }`. The two walk to the spot (in through the door, or from out of sight outdoors; outdoors only within 15 tiles of you). You've seen it (`saw_<id>`) if you were within 10 tiles at any beat; within 8 the camera leans in. `repeat: days` brings a scene back.
- `whispers`: unsigned notes `{ season, day, hour, text, to, after, sets }`. They point; they never solve.
- `dress`: `{ codes: { sceneId: want | { want, hours } }, lines: { yes, no, whiteYes, whiteNo, ... } }` (`want`: outfit `for` tags or `'white'`).
- `aspirations`: `{ castId: { dream, why, done, steps: [{ text, hint, need }] } }`; needs: `flag`, `saw`, `event`, `money`, `visit` (scene id), `friend: [id, n]`, `romance: [id, n]`, `kissed`, `dating`, `act: [act, n]`.
- `generated`: templates for scenes that write themselves from the relationships as they stand (`quarrel`, `flirt`, `tender`, `gossip`, `makeup`, each a list of beats with speakers `'a'`/`'b'`/`'inner'`; `rumours` and `inner` per kind; `{a} {b} {c} {place} {name} {season}`). Lines must work for anyone.

<!-- ==== SKILLS ==== -->
## Skills (`skills.js`) and hosting (`hosting.js`)

- `skills.list`: `{ id, n, what, bands: [five words for 0-2, 3-4, 5-6, 7-8, 9-10] }`. `start: { castId: { skillId: level } }` (from the
  bible), `roles: { role: { skillId: level } }`, `base` for everyone else. `signature: { n: 'The {short}', say }`; `up: { skillId: [lines when it rises] }`.
  Ambition steps can need `skill: [id, level]` or `hosted: n` (parties given).
- `hosting.kinds`: `{ id, n, desc, hours, mins, dress, where: 'in'|'garden'|'pool', seasons, holiday: season, music, food, seated, dance,
  cake, phases: [[minutesAfterStart, 'arrive'|'mingle'|'dinner'|'lunch'|'dance'|'swim'|'cake']], guests: [min, max] }`.
  `music` ([style, name], styles from sound.js), `danceable`, `food`, `catererPerGuest`, `catererQuality`, `drinks`
  ([id, name, price, quality]), `decor` ([id, name, price]), `rsvp: { castId: { yes, no } }`, and `lines` (sent, reminder,
  arrive, food, toast, cake, leave, verdict, gossip, thanks, rep).
<!-- ==== /SKILLS ==== -->

<!-- ==== PEOPLE ==== -->
## Natures, needs and other people's lives

- Every person has `personality`: behavioural traits (core cast five, from the bible; background two or three):
  `snob, flirt, night_owl, early_riser, gossip, romantic, workaholic, homebody, party_animal, bookworm, sporty, foodie,
  loner, social_butterfly, hothead, kind, jealous, vain, ambitious, outdoorsy, artistic, lazy, musical, devout`.
  (`traits` stays the bible's own descriptive words.) They shift what people choose, who they warm to and what they say.
- `roles.needs` (sim/needs.js): `eat: { placeId: { cost, k (how filling 0..1), tags: morning|cheap|late|smart|dinner|treat|shade|cool } }`,
  `sea: [placeId]`, `pools: { placeId: [home scene ids] | 'club' }`, `social`, `shelter`, `beachy`, `cool` (place ids), `doze` (a place),
  `pastimes: { trait: [[place|'home', act, 'day'|'morning'|'evening'|'late'|'any'|'sunday']] }`.
- `relations.lives` (sim/lives.js): `noRomance` (ids), `kinTies` and `spokenTies` (pair `tie` words meaning family / a promise),
  `spark` (percent of pairs with chemistry), `perWeek` (changes a week at most), `moveInAfter` (days). Groups with `kin: true` are family.
- `lines.nature`: `names` (trait -> label), `mind` (the cast card: `food`, `food_home`, `energy_home`, `energy_nap`, `fresh`,
  `fresh_bath`, `fresh_home`, `social`, `social_visit`, `social_phone`, `comfort`, `party`, `job`, `sick`, `weather`, `heat`, `asleep`,
  `use_<act>`, `pastime`, `habit`; `{place}`, `{who}`, `{their}`), `say` (the same in their own voice), `chat` (by trait),
  `rumours` (`friends`, `crush`, `dating`, `fallout`, `makeup`, `breakup`, `movein`; `{a}`, `{b}`, `{place}`), and `sense`, the table that
  keeps lines sensible: `hours: [[regex, from, to]]`, `weather: [[regex, [weathers]]]`, `seasons: [[regex, [seasons]]]`,
  `places: [{ re, scenes, places }]` (not said there), `askedBeen` (not asked of someone who was there today), `onlyAt` (only said there).
<!-- ==== /PEOPLE ==== -->

<!-- ==== WILD ==== -->
## weather.js
`days`: per season, `[kind of day, weight]`. `shapes`: what each kind of day does, as spells `{ k: rain|storm|fog|snow|heat|wind,
from: [h0, h1], len: [hours], i: [intensity], n: [count], p: chance, at: 'dusk' }`. `words.fair`: the forecast for a fair day.
(SKY) A spell can also be `k: 'far'` (lightning far out over the sea: flashes on the horizon, thunder a long way off, no rain)
and can carry `se: [seasons]` (only in those seasons). New spells go at the END of a shape's list, so the days already in
the calendar keep their weather. `words.fogdawn` (a fog spell starting between 2 and 7 am and gone by noon: "Sea fog at
dawn…", then the fair words) and `words.far`. `sky`: `moon: { full: day of the season it is full (1-based), cycle: days
from full to full (default: the season's length) }`, `storms: { from: 'south' | 'north' | 'east' | 'west' }` (the side of the
screen the open sea lies on: storms come in from it, distant lightning flickers there), `water: { sky, reflect, glitter }`
(0..1 multipliers for the sky on the water, the reflections, the sun's glitter).

## wildlife.js
`scene`, `species: [{ kind, areas | shore | points | rocks | trees | paddock | crossing, n, herd, when, seasons, weather, ground }]`
(see the comment at the top of the file). Kinds and how they behave and look live in `engine/render/wildlife.js` (`KIND`).
<!-- ==== /WILD ==== -->

<!-- ==== VENUES ==== -->
## menus.js, shop.js `stores`, jobs.js, business.js (world.venues)
Each file's header comment documents its fields. In short: `menus[placeId] = { kind, room | near, staff, roles, pass, host,
best, seatAll, tier, menu: [{ s, drinks, items: [{ n, d, p, food, mood, plate | glass, drink }] }], words }`;
`stores[id] = { place | scene, room, near, keeper, hello, alone, sections: [{ at, name, items: [{ n, d, p, k, stock, season,
sex, icon, outfit | piece | read }] }] }`; `jobs[id] = { name, place, venue, boss | bossName, loop, days, hours, ranks, up,
tips, uniform, carry, ambition, words }`; `business = { prices, hours, words, forSale: { id: { name, venue, price, upkeep,
footfall, slots, roles, hours, seller, keep, lines: [[id, name, cost, price, appeal]] } } }`.
<!-- ==== /VENUES ==== -->
<!-- ==== COZY ==== -->
## cozy.js (world.cozy): lived-in homes, slow evenings, kinder needs
The header of `cozy.js` documents every field. In short:
- `dress`: the engine leaves a few small things about in every home (not venues): throws over sofas, chaises and armchairs,
  a book left face down, slippers by the bed, a tea tray, candles, a half-done jigsaw or an open book on the coffee table,
  a cup of tea, a mug, garden flowers or novels on side tables and nightstands. Seeded by home and piece: the same every
  time. Never undoes what a home sets by hand (a drinks `tray` on a coffee table may become something homelier). Switch it
  off for a home with `dress.off: [homeId]` or `livedIn: false` on the home, or for one piece with `livedIn: false`.
- The same small things can be placed by hand in any piece's `things`: `tea`, `teacup`, `mug`, `candles`, `books_stack`,
  `open_book`, `jigsaw`, `cut_flowers`; and `throw` now works on armchairs, `book` (a colour) on sofas and beds,
  `slippers` (a colour) on beds.
- Candles in a home (`candles`, and candlesticks on mantels, consoles, tables) are lit from dusk till bedtime while anyone
  who lives there is in and awake; "Light the candles" / "Blow out the candles" on the piece overrides that till the
  small hours (lit) or the morning (out).
- `acts`: curl up under a throw, the candles, the kettle (you keep a cup of tea in your hands a while), pour from the pot,
  the jigsaw (with someone: closer), read on where someone left off. `comfort`: the first line each evening you settle by a
  lamp, a fire, candles, or with tea; while you stay, Joy warms a little and you rest. `needs`, `needsEvery`: the kinder
  words for a need running low, at most once every `needsEvery` minutes each.
<!-- ==== /COZY ==== -->
<!-- ==== TOWN ==== -->
## town.js (world.town): the town's own stories, people who come to you, overheard talk, scenes at parties
The header of `town.js` documents the line variables. In short:
- `lives`: overrides for `relations.lives` (pace, `quarrel` chance, `quarrelEvery`, `feudCools` days) and `spokenFor`
  (already married or promised in the story: never a new romance). `pace`: scenes a day and the gap, how long a story
  waits, overheard gaps, drop-by and call spacing (days), who asks advice (`askF`), how soon advice plays out, party scenes.
- `rumours`: what goes round for the new life events (`quarrel`, `reconcile`, `rejected`).
- `stories.<id>`: `from` (life events), `hours`, beats may be `{ where: [placeIds], beats }`, `porch` (hours it may happen outside one of their homes, by its door),
  `places` (place ids where it can happen, near you) or, for `solo` scenes, `spots` (place id → pose), `outdoorWeather`,
  `beats` (templates; `{ if: trait, beats }` suits the first speaker's nature), `porchBeats`, `inner`. Outdoors, scenes are
  only ever anchored to place ids and building doors: no map coordinates live here.
- `rowStep`, `comfort`: stepping in on a row; sitting with someone alone.
- `advice.<kind>`: `from`, `ask` (what's happened), `options` (`t` you say, `reply`, `odds` of `yes` else `no` — life
  events — or `'love'`, `pass`, `cool`, `cools`, `snub`), `after[option][good|bad]` = `{ f, lines }` (what they say later
  and how it leaves them toward you), `rumour[option]`.
- `voices.<castId>`: `ask`, `thanks`, `blame`, `drop`, `call`, `cry` in each of the cast's own voice; `byTrait.<trait>`
  for everyone else's nature; `plain` (also `tea`, `bye`, `noteMissed`, `phoneMissed`).
- `door`, `phone`, `callNews.<event|party|hello>`: the knock, the telephone, what people ring about.
- `overheard`: `places`, `news.<event>`, `rumour`, `aboutYou`, `tonight`, `lastNight`, `coming`, `hosted` (exchanges).
- `party`: `nooks` (party place → where a confession happens), `clash`, `confess` (`open`, `step`, `yes`, `no`, `cut`),
  `toast` (`raise`, `barb`, `step`, `saved`, ...). `memory`: lines for the new memory kinds.
<!-- ==== /TOWN ==== -->
<!-- ==== GLAM ==== -->
## glam.js (world.glam): the dressing room, the vanity, the salon, dressing for the occasion
The header of `glam.js` documents every field. In short: `palette` ([family, [[name, hex]]]), `prints` ([id, name]),
`pieces` (per slot `[id, name, layer bits, sex?]`: dress, len, neckline, sleeves, top, bottom, swim, outer, shoes, earrings,
neck, wrist, bag), `makeup` (named looks `{ id, n, d, mk }`) and `tune` (the vanity's chips), `salon` (`place`, `stylist`,
`open`, `closed`, `prices`, `cuts: { castId: [{ id, n, src, length }] }`, `hairDos`, `colours: { f, m }`, `words`),
`occasion` (`beachPlaces`, `words`), `studio` (the dressing room's words). The salon's building ('Mireille, Coiffure',
on Front Street) is in `map.js` like every other; its interior is `homes-glam.js`.
New layer options: `top`/`dress` take `neck` (`v`, `scoop`, `square`, `sweetheart`, `halter`, `bardot`, `straps`, `strapless`,
`boat`, `crew`, `collar`, `turtle`) and `sleeves` (`none`, `puff`, `short`, `elbow`, `long`); tops `halter`, `bardot`; bottoms
`wide`, `pleats`; prints (`pat`) `pinstripe`, `check`, `dots`, `floral` everywhere; `hand` `clutch`, `shoulder_bag`, `tote`,
`basket`; `neck` `locket`, `pendant`, `diamonds`, `choker`; `earrings` `drops`. Makeup: `lips` adds `coral`, `rose`, `peach`;
`lid` (`champagne`, `rose`, `bronze`), `skin` (`dewy`, `sunkissed`), `blush` (`false`, `soft`, `peach`, `rosy`), `gloss`.
<!-- ==== /GLAM ==== -->
<!-- ==== ROMANCE ==== -->
## romance.js (world.romance): dates, flirting, notes and flowers, the slow arc, jealousy
- `stages` (6 words, 0 empty) and `stageNext` (what comes next, on the card); `areWeAsk` (your question).
- `plans`: extra plan kinds, the same shape as plans.js (added to world.plans at start).
- `dates[planKindId]`: `how` `dining` | `stage` | `sail` | `drive`; `open` (and `rain`) lines with `{who}`, `{car}`; `beats`
  (ids in `beats`); staging: `venue` (a venue id: two of its seats, `treat` a RegExp for what's put in front of you), `place`
  (a place id: its first two spots drawn together; `pose`; `blanket` uses a blanket prop near it or draws one), `shore`
  `{ place, i }` (the waterline above that place's i-th spot), `scene` + `seats: [spotId, dx]`, `spot` (a name in
  `OUTDOOR_SPOTS`, the one table for raw outdoor tiles, empty now); `fallback` (for sail/drive without G.feel: `postcard`
  'montauk' | 'sail', or any staging).
- `beats[id]`: `text` (lines, `{who}`, `{they}` `{their}` `{them}` `{theirs}` `{They}`, verbs singular) and `choices`
  `[{ t, s }]` (s: `deep` `funny` `bold` `sweet` `share`; `{love}` is what you love, from your own `likes`).
- `styles[s]`: `likes` / `dislikes` (personality tags and traits). `flirts`: `{ id, t, s, emote, pair, move, land, miss }`.
  `compliments` by tag (`any` otherwise). `verdicts` (`wonderful` `sweet` `flat` `awkward`: `t`, `lines`). `inner` lines.
- `jealousy`: `acts` (words), `weight`, `rumour`, `madeScene`, `talk` options and `you` (your words for each).
- `letters` `[{ k, t, text }]`; `remember[likeId]` `{ thing, item }`; `stepFlowers`; `memory` (merged into lines.memory:
  `date`, `date_flat`, `are_we`, `mended`, `jealous`, `letter`).
- `voices[characterId]`: `flirt.land/miss`, `date.deep/funny/bold/sweet/share/flat`, `areWe.yes/wait/no`, `goodnight`,
  `after` (after the kiss), `jealous.pang/scene/mend/end` (`{w}` the other one), `notes`, `step` (the card with flowers),
  `remember` (`{thing}`), `ambient`. Missing lines fall back to `natures[personalityTag]`, then `generic`.
<!-- ==== /ROMANCE ==== -->
<!-- ==== FEEL ==== -->
## feel.js (world.feel): the sea, the sailboat, the convertible and its radio, hurricane week

- `OUTDOOR_SPOTS` (named export): every outdoor coordinate FEEL uses, in tiles: `slip` (where the sailboat lies: a water tile
  beside a dock), `race` `{ start: [[x, y], [x, y]], marks: [[x, y]...] }`. Everything else is found from the ground.
- `swim`: `guards` (the lifeguards' place id), `swimPlace`, `beachPlaces` (who may go in on a hot day), `say` (wade, swim,
  night, float, dive, splash, splashWho, out, pool), `guard` (storm, rough, far: what a lifeguard shouts), `noGuard`, `clothes`
  (`ask` with `{outfit}`, `change`, `asIs`, `not`), `asIs`, `plunge` (`ask`, `yes`, `no`, `done`, `cheer`), `cold`,
  `heat` `{ minHeat, hours, every, max }`.
- `sail`: `boat` `{ name, what, place (the marina place id), slip, hull, deck, sail, trim }`, `windFrom` (degrees the wind
  comes from: 0 east, 90 south, 180 west, 270 north), `windSwing`, `race` `{ name, course, laps, rivals, prize, colours:
  [[hull, sail]], say }`, `say` (cast, castWith, irons, bump, anchor, swimOff, climb, sunset, sunsetAlone, home, dark, storm,
  night, rough, winter, busy). `{who}` is the other person.
- `drive` (the car lives in your inventory: engine/README.md, "The car"): `colours` (by person id), `palette`, `borrowed`,
  `thingLabel`, `thingName`, `goDrive`, `driveSub` (its words in Things and on the travel sheet), `colourWords` (colour → words),
  `speed` `{ road, town, gravel, bridge, reverse }` (world units a second), `stops` `{ placeId: [x, y] }` (where to pull up
  for a place whose door is far from any road), `drunkAt`, `drunk` `{ title, ask, friend '{who}', taxi, not, taxiSay }`,
  `edges` `{ east|west|north|south: { name, far: 'montauk' } }`, `say` (start, startWith, park, arrive, rain, storm, offroad,
  loop `{road}`, toRoad, noCar, noRoad, cruise, help, helpTouch, chauffeur / chauffeurT / chauffeurHelp `{who}`, outHere), `montauk` `{ name, mins, caption, acts: [{ t, mins, price, food, mood, sunset, say, sayWith }] }`, `stations`
  `[{ id, name, tag, style (softrock|girlgroup|tide|jazz|… any music style), night (style after dark), beds, color, dj }]`,
  `weather` (`{forecast}`).
- `hurricane`: `phases` `{ watch|warning|landfall|after: { title, toast, radio, say } }` (`{storm}` is its name), `shelter`
  `{ beats: [{ k: flicker|gust|story|toast|cards, say }], acts: [{ t, mins, mood, f, sleep, say }], enter, outside, knock,
  knockYes, knockNo, weak: [home scene ids nobody rides it out in] }`, `debris` `{ kinds, n }`, `treasures` `[{ id (float,
  bottle, seaglass, compass, lantern, whelk, buoy, driftheart: how it's drawn), name, desc, kind, romantic }]`, `found`,
  `morning`.
- In weather.js, `hurricane`: `chance` (a year), `season`, `from`/`to` (the watch's day in that season), `firstYear`,
  `phases` (spells, like `shapes`), the windows `shut`, `power` (`from: 'dusk'`), `shelter`, `boards` (`{ phase, from, until }`
  hours, `until` the morning after), `after.days`, `names`, `words` (the forecast, `{name}`).
<!-- ==== /FEEL ==== -->
<!-- ==== LOOPS ==== -->
## hobbies.js (world.hobbies): the garden, shells and sea glass, fishing, the recipe box, the Summer Fair
The header of `hobbies.js` documents every field. In short:
- `garden.seeds`: `{ id, n, word, pack, kind: flower|veg|herb, sow, grow, ripe (seasons), days (watered days to bloom or ripen),
  price, shop, perennial, again, look: { t: cottage|tall|vine|bulb|shrub|leafy|root|squash|herb|berry|spike, c, leaf, ... },
  cut: { n, d, gift, romantic } | pick: { k: ingredient, n } }`. Sold in `garden.shops` (store id → section name, added to
  shop.js's stores at start, only in the seasons you can sow them). `garden.gardens`: `{ id, name, homes, style }`;
  `garden.ground`: which ground each bed style may stand on.
- `OUTDOOR_SPOTS` (exported, also `outdoorSpots`): the only outdoor positions LOOPS uses: garden beds as `[dx, dy, w, style]`
  from the home's front door. A bed on the wrong ground (or taken) is moved to good ground by the same door; a home with
  no entry finds its own. Shells (`shells.sand`, `shells.water`), fishing (`fishing.docks`, `fishing.water`) and the fair
  (`festival.place`, `sand.place`, `race.place`: place ids) are found by ground type and place, never by position.
- `shells.finds`, `fishing.fish`: what can be found or caught, when and where, how it looks and a few lines each.
- `cooking`: `ingredients` and `recipes` merged into world.cooking (`taught: true` ones appear once given), `teach`
  (`personId: { recipes, min, ask, yes, no, already }`), `basketNames`, `lines`.
- `festival`: `season`, `day`, `from`, `to`, `place`, `stalls`, `pie`/`sand`/`race`/`prizes` (hour, judge, entrants), `ribbons`,
  `lines` (the handbill, the diary, results, being remembered for winning, `off` when a storm puts it off a day).
<!-- ==== /LOOPS ==== -->
<!-- ==== LORE ==== -->
## lore.js (world.lore): their stories, what they think of each other, their memories, everyone else's lives
Read by `engine/sim/lore.js` (`G.lore`). Everything agrees with the cast bible; nothing new about Sloane (her lines stay in each
character's `voice.sloane`), no secret told outright (secrets are found in rooms), no pets, no weddings or proposals, nobody ages
("at twelve" is the past, never a birthday to come). Each person in their own voice, as their `voice` lines are.
- `pace`: `perDay` (chapters one person tells you in a day), `there` (extra closeness when it's told where it's told best),
  `aside` / `asideGap` (a chat that turns to someone in the room, how often), `opinionF` (how warm they must be to you to
  say what they think of someone), `bg` (chance a background person tells you a line of their life), `recallGap`,
  `recallPerDay`, `recallChance` (memories while you play someone).
- `words`: the menu words (`ask` must match the talk menu's own "Ask about their life"; `gossipMarker` its "Talk about
  someone…"; `think` the new item), `whoAsk`, `askThink` ({x}), `guarded`, `soured` / `warmer` (said first when they've
  fallen out or grown close since the story began, measured against relations.js).
- `people.<id>` (every core character): `lead` (how they start a story), `knownBy` (family who've heard it all: no chapters
  for them), `chapters` (6–8, told once each, in order, one a day): `{ id, f, r, mood, lead?, lines: [...], where?, skipFor?,
  reply? }`. `f` is the friendship they need toward you (social.rel), `r` an alternative romance threshold; gates rise in
  order. `where: { places, home, hours: [from, to], there, hint }`: where it's told best; the first time you ask elsewhere
  they say `hint` (once), and the next time they tell it anyway; told there, it opens with `there` and warms them more.
  `skipFor`: listeners it's about, or who were there (they never hear it as news). `reply: [{ t, say, f, r, mood }]`: your
  answers, which nudge feelings. `opinions: { otherId: 'line' }`: what they say when asked (consistent both ways for shared
  history). `recall: [{ t, hours, home, alone, places }]`: what comes back to them, in their inner voice, while you play them.
- `bg`: `skip` (never: Sloane's family and the people whose own lines point at her), `roles: { role: [lines] }` (for
  anyone in that role, so lines must fit every holder), `people: { id: { lines, only } }` (their own, told first; `only`:
  never the role's).
- `objects: { homeId: { furniture: [F(...)], decor: [Wd(...)] } }`: the things in their homes that go with the stories,
  merged into the home in `homes.js` (so check-layout and room-shot see them). Furniture on free floor with its use spot
  reachable, decor on the far wall, never over a window or a door; each has `name`, `desc` and `acts` in the room's voice.
<!-- ==== /LORE ==== -->
<!-- ==== MAP ==== -->
## The map, drawn by hand (`map.js` + `map-decor.js`)

On top of the ground ops above (`rect`, `ellipse`, `path`, `wavy`):
- Ground ops `['curve', type, [[x, y]...], width, opts]` (a smooth lane, road, trail, stream, boardwalk; opts: `line:
  'centre'|'double'`, `kerb` (default on for roads), `edges`, `walk: n` (a brick sidewalk n tiles each side), `amp` (edge
  wobble), `rails` + `railC` (a bridge or boardwalk), `quay`, `grassEdge: false`, `vec: false`) and `['blob', type,
  [[x, y]...], opts]` (a smooth closed shape: a cove, a pond, a lawn, the square). Hard grounds (roads, paths, gravel,
  terraces, trails, cobbles, flagstones, steps, boardwalks, docks, bridges, streams, fords) keep exact curved edges; soft
  ones (water, sand, grass, lawns, the forest) blend as before. Lay the land first, the made things over it: a plain tile
  laid after a smooth shape hides it there (`late: true` puts something last, like a pool in its terrace).
- New grounds: `forest` (moss, needles, ferns, mushrooms in autumn, bluebells in spring, shade under the canopy), `trail`,
  `stream` (water you can't walk; cross it on a `bridge` or a `ford` of stepping stones), `reedbed` (water with reeds: a
  boardwalk across), `cobble`, `flag` (flagstones), `steps`, `bridge`. `canopy: true` on the map: trees shade the ground.
- `runs`: `{ kind: 'hedge'|'picket'|'stone'|'rail'|'rope', pts, gaps: [[x, y, r]], h, c, sharp, solid: false }`: a hedge or
  fence along a curve (sharp: straight sides), solid where it stands, open at its gaps (garden gates, a path through).
- Props: `wood_tree` (`kind`: beech, birch, tall_pine, old_oak, dogwood, spruce; `swing: 'seat'|'rope'`), `log`, `boulder`,
  `stump`, `kiosk` (`kind`: fish, surf, bakery; serves through a hatch, no door), `lemonade`, `market_stall` (`goods`,
  `goods2`, `label`), `crates`, `chalkboard` (`lines`), `telescope`, `barrel`, `guitar_case`, `bike_rack`, `picnic_table`,
  `garden_gate`, `arbour`, `signpost` (`arms: [[text, ±1]]`). Any prop may carry `acts` (as furniture: "things you can do
  with objects"); an act with `id: 'view:<viewpoint>'` opens that viewpoint.
- Buildings: `roofType: 'front'` (the gable end to the lane), `wing: { side, w, storeys, back }` (a lower wing, set back),
  `porch: 'stoop'`, `bays: [dx]`, `hangSign: { text, bg, c, dx }`; styles `shack`, `cape`.
- `version` (bump it when the map is redrawn: old saves let go of their outdoor spots), `spots.spawn`, `spots.blackout`,
  `spots.title` (a new game's fallback, where a blackout leaves you, the view behind the title).
- `markets: [{ id, days, hours, props }]` (stalls out on their day), `viewpoints: [{ id, at, r, look, zoom, name, say,
  golden, act, ms }]` (stand still there and the camera opens out), `mapStyle: { script, fontUrl, title, sub }` and
  `illustrated: true` (the hand-drawn Map screen).
- Crowds (`ambient.crowds`) also take `linger` (little groups chatting, `spots: [[x, y, face]]`), `sit` (café tables and
  benches, spot ids or tiles), `busk` (a busker playing, `days`), `market` (only while that market is on), and any crowd may
  have `days`. Traffic lanes may follow a road's curve: `{ path: [[x, y]...], n, bikes, speed }` (right-hand side).
<!-- ==== /MAP ==== -->

## minds.js (world.minds): an inner voice that fits the moment, the evening remembered, being noticed, crowds

- `voice` (engine/sim/voice.js): `hours` ([pattern, from, to]: a line naming that hour is only thought then; weather and
  season words use `lines.nature.sense`), `inside` / `outside` / `sun` / `dark` / `light` (patterns: a room, the sea, the
  sun, the dark, daylight), `kinds` (extra kinds of place for `at`: `{ club: { scenes, places, names } }`), `notHome`
  (scenes that are never anyone's home), `every` (`{ calm, lively }` game minutes between thoughts), `again` (minutes before
  a thought can come back), `intro` (taking someone over; their own `voice.inner.intro`, or `wake` at home in the morning,
  first), `places` (walking in somewhere, the first time today, now and then), `party` (walking into tonight's party),
  `thoughts` (rare, of the hour and place), `notice` (`outfit`, and a stance after something between you: `fight`, `kiss`,
  `date`, `flat`, `friends`, `stoodUp`, `cool`; {who} {outfit}), `after` (per event: `date`, `evening`, `kiss`, `fight`,
  `scene`, `stoodUp`, `treated`, `party`: `{ wait, within, apart, lines | good | flat }`).
  A line is a string or `{ t, h, at, not, se, wx, with, d, dark }` (see the file's header); tagged lines that fit are preferred.
- `regard` (engine/sim/regard.js): `coolDays`, `cool.stood_up`, `mended.stood_up`, `sorry`, `after.date|friends` (the first
  hello after), `note.date|friends|flat` (the morning after), `saw.together|partner` (said by someone who saw you), `notice.love|
  friend|room`. {then}/{Then} ("last night", "Friday"), {when}/{When} ("last night", "on Friday"), {place}, {what}, {other}.
- `memory`: more `lines.memory` kinds (`evening`, `quarrel`, `insulted`, `drink_thrown`, `apologised`, `stood_you_up`,
  `saw_together`, `saw_with`); every memory line may use {then} and {When} too.
- `voices`: per person, merged into `world.romance.voices` (`regard.*`, `memory.*`): their own words for all of the above.
- `speech` (engine/sim/voice.js `speak`, `hello`, `beat`, `room`): how people talk to you. `recent` (`pair`, `by`, `any`: game
  minutes before the same words come again to you, from them to anyone, from anyone near), `tagged` (how often a line written
  for the moment wins), `extra` (how often a light beat follows a hello), `beats` (which beat, if several: memory, heard, thanks,
  rep, outfit, want, mood), `light`, `notFirst` (what a first meeting can't know), `phoneBeats`, `topics` (a beat on what the hello
  already said is dropped), `kinTie`, `cues: [[pattern, tags]]` (a line whose words match is only said when the speaker's moment
  fits the tags), `greet` (the world's own hellos by who you are to each other: first, neutral, warm, old, cool, kin, again, phone).
  Tags for spoken lines (and cues): the inner voice's (`h`, `at`, `not`, `se`, `wx`, `with` ('alone', 'company', 'crowd'), `d`,
  `dark`) and the speaker's own: `pose` ('sit', 'stand', 'lie', 'swim', 'phone', 'seated'), `act` (their routine's act), `phone`
  (true/false), `rel` / `notRel` (who you are to them: new, met, kin, partner, crush, rival, cool, close, friend, warm, years,
  neutral), `to` / `notTo` (ids), `since` ([from, to] minutes since you last spoke), `or` (a list of tag sets, any of them).
- `crowds`: `together` (how often strollers walk in twos and threes), `apart` (the room people keep, in world units),
  `push` (how quickly they ease apart). A stroll crowd may set its own `together`.
<!-- ==== LIVES ==== -->
## outings.js (world.outings): the cast's own plans with each other

Read by `engine/sim/outings.js` (`G.outings`). Everything agrees with the cast bible: who goes with whom comes from it and from
relations.js; nothing about Sloane, no secrets told, no weddings, engagements or proposals; a romance never goes past a kiss.
- `pace`: `planAt` (the hour the day's plans are made), `perDay`, `gap` (game minutes between two starting), `rowGap` (days
  between two rows of a pair), `chanceGap` (days between rivals' cold words), `feudDays` (how long a falling-out keeps them apart).
- `busy` (a pattern of routine acts that keep someone from going), `curfew` ({ id: hour }), `refused` ({ placeId: [ids] }: a club
  that won't have them), `never` ({ id: [placeIds] }: somewhere they don't go).
- `kinds.<id>`: `places` (the first open and not refused), `hours` ([from, to]: the start; 24+ is after midnight), `mins`, `act`,
  `venue` (one table at a restaurant or bar of `world.venues.menus`), `away` (minutes after the start they're out on the water),
  `adult`, `seasons`, `weather` (plain words it can happen in), `what` (in words: "a sail", "drinks").
- `pairs`: `{ who: [ids], kinds, w, need }` (a group goes when `need` are free). `suits`: trait → kinds for anyone else close
  enough (friendship 35+ both ways); `_` for anyone.
- `hearts`: `{ who: [a, b], to: 'crush' | 'kiss' | 'dating', grow: [a's, b's romance per outing], cap, oneWay, kiss: { places,
  hours }, once, secret }`: only pairs nobody is spoken for, as the bible allows.
- `rows`: `{ who, odds, over: [what it was about], makeup: [days from, to] }`. `rivals`: [[a, b]] who have a cold word when they
  meet by chance.
- Words: `talk.<kind>` and `talkPairs['a|b']` (back-and-forths, a then b), `clash`, `row`, `makeup`; `told.mine | heard | row |
  rowMine | makeup` ({a} {b} {what} {What} {place} {when} {name}); `overheard.outing | row` (town overheard templates, {x} {y}
  {place}); `now` (`line`, `sub`, `go`: the Now card); `rumours.<kind> | row | kiss`; `mind` (what they're doing: {who} {place});
  `seenKiss` (the inner voice when you happen to see one).

## moods.js (world.moods): moods you can read, and kind words

Read by `engine/sim/moods.js` (`G.moods`).
- `last` (game hours a mood lasts after what caused it: heartbroken, angry, love, happy, sad), `pace` (walking speed by mood),
  `hungover` (`until` an hour, `odds` by trait for someone out late last night), `alone` (placeId → which way the water is:
  where someone heartbroken sits alone), `aloneHours`, `aloneMins`, `avoidGap` (game minutes between someone leaving a room
  because of someone and the next time).
- `talk.<sad | heartbroken | hungover | angry | happy | love>`: `ask` (what you say), `open` (their answer), `kind` and `wrong`:
  `[{ t, reply: [...] }]`. Lines take {name} (you), {me} (them), {o} (who it's about; lines with {o} are skipped without one).
  `leaveIt`. `voices.<id>.<mood>`: their own answers. `memory.kind_word | wrong_word`: how they remember it (lines.memory).
<!-- ==== /LIVES ==== -->
<!-- ==== ARCS ==== -->
## arcs.js (world.arcs): their own summers, choices that come back, the town's view of you

Read by `engine/sim/arcs.js` (`G.arcs`) and `engine/ui/arcs.js`. Each goal is the wish in that person's last lore chapter;
nothing about Sloane, no proposals or weddings, no pets, nobody ages. Lines take `{name}` (you), `{who}` `{he}` `{him}` `{his}`
(the person), `{a}` `{b}` (a dilemma's people).
- `pace`: `pass` (game minutes between passes), `drift` (chance a day of a point by themselves), `scenesPerDay`, `sceneGap`,
  `dilemmaGap`, `dilemmasPerDay`, `laterNoteGap`, `inviteEvery` (days). `words`: menu words (`chat` and `menuAfter` must match
  the talk menu's own). `lines.short` (can't afford it), `lines.leave` (getting up when you walk in).
- `people.<id>`: `gate: { f, r, trust, lore }` (close enough to be told), `ask` (your question once you are), `about` (the
  choice afterwards), `tell` (what they say), `idle`, `mood`, `again: { <ending>|_: [lines] }` (a new chapter's first
  line), `stages: [...]`, `endings: [...]`.
  - A stage: `need: { pts, days (number: days since the last stage, or weekdays), hours, flag, calendar, end, ... }`,
    `drift`, `say` / `known` (the line they add when you talk; `known` once you know), `ask` (said in the "About…" menu),
    `inner` (you, seeing them), `mutter` (a bubble), `goes: [[from, to, placeId|'home', act, mins, { days, force }]]`,
    `prop` (one or a list), `rumour`, `flag`, `note: { to: 'helper', text, f, trust }`, `scene: { at: [placeIds], hours,
    with: [ids], beats: [[who|'a'|'b'|'inner', line] | ['do', 'emote'|'leave'|pair kind, who, k]], choose: { title, text,
    options: [help-or-hinder] }, need, seen: { arcId: effect } }`, `help` / `hinder: [{ id, t, say, me, time, cost, pts |
    hurt, weight, f, r, trust, rep, mem, drunk, flag, arcs: { id: { pts, help, hurt, flag, end, advance } }, give, inner,
    mood, once, need: { money, met, friend: [id, n], skill, here, home, hours, cond } }]`. The last stage is `end: true`.
  - An ending: `{ id, if: { help, hurt, lessHurt, flag, unless, end: { arcId: [endings] }, notEnd, rel, chance }, early,
    open (true or a stage to pick up at, next season), rumour, after: [lines], inner, rel: [[a, b, f, r]], opinions: { who:
    { about: line } }, home: { scene, bed }, goes, prop, drop: [propIds], arcs, flags, note, give, rep, mem }`. The last
    ending without `early` has no `if`.
  - A prop: `{ id, scene, near: furniture id or name | door: sceneId (outdoors) | tile: [x, y] | place, dx, dy, on, lift,
    zb, kind: hull|boat|plans|tins|papers|letter|sign|canvas|paintings|cake|jar|records|chest|rail|tray|trophy|suitcase|pig|
    diary|key|vase, c, c2, cs, label, w, h, size, n, until (stage it goes at), proper, name, look }`.
- `dilemmas: [{ id, who: [a, b, c], how: 'talk'|'scene', kind, at: [placeIds], when: { arc: [id, lo, hi], known, f, r,
  trust, hours, days, season, weather, flag, unless, took, notTook, chose: [dilemmaId, optionId] }, phone, mood, open (talk),
  beats, title, text, poses (scene), options: [{ id, t, say: [line | [who, line]], who, mood, trust: { a: n }, f: { a: n },
  rel: [[x, y, f, r]] ('me' is you), rep, mem: [[who, kind]], memOther, arcs, flags, cost, rumour, emote, inner,
  later: [{ days: n | [lo, hi], kind: note|invite|greet|tell|sit|avoid|rumour, who, text, what (plan id), hour, for (days),
  cool, rel, arcs, if }] }] }]`.
- `circles.<id>`: `{ n, people, roles, words: { dim: { pos, neg } } }` (how that circle says it). `rep`: `dims: { dim: { pos,
  neg, noDegree, weight } }`, `degree`, `lines: { lead, none, circle }`, `start: { castId: { dim: v } }` (the name they
  arrive with when you play them), `memory: { memoryKind: { dim: d } }`, `drink`, `blackout`, `nightSwim`, `gossip`,
  `breakup`, `setPiece`, `greetChance`, `greetUnder`, `greet: { _|circle: { 'dim+'|'dim-': [lines] } }`, `talk: { 'dim±':
  [rumour] }`, `invite: { 'dim±': { what: [plan ids], circles, text } }`. `trust: { memoryKind: n }`. `memory: { kind: [lines] }`
  (merged into `lines.memory`; {when} {place} {other}).
<!-- ==== /ARCS ==== -->
<!-- ==== NIGHTS ==== -->
## nights.js (world.nights): the big summer nights as events

Keyed by a `drama.calendar` id (the calendar keeps its invitation, dress code, arrival lines and beats). A calendar entry is a
set piece as before; the Benefit (`auction`, Tuesday) and the polo (`polo`, Thursday afternoon) are new entries there. Per night:
- `kind` (what the engine plays: `polo`, `regatta`, `auction`, `garden` (the tower, the photographer), `picnic` (spots, blankets,
  the fireworks, the sea), `ball`; the calendar id if missing), `name` (how people say it: "the polo"), `day: true` (a daytime set piece: not the night's party once it's over), `near`
  `[x, y, r]` (tiles: outdoors, where you must be for it to be "there", for its lines and its dress code), `early` (the hour
  things start before the calendar's `from`: the picnic spots at five).
- `ahead: { days, from, text }` (a card days before; a new game that begins inside those days gets it on its first day, before the night's own invitation), `wear: { want, text }` (the afternoon's thought at home),
  `buzz: { lines, pairs }` (what people say in the days before; `pairs` gossip with `{a} {b} {night}`).
- `zones: { name: [[x, y, pose?, face?] | spotId] }`, `phases: [{ from, to, zone, act, all? }]` (an all-hands zone: `pews`,
  `field`, `stage`, `dance`, `docks`, `water`, `tent`, or `all: true`; others mean "your own zone").
- `guests: [{ id, at, leave, zone, with: [ids], role, hat: [kind, colour], seat, after }]` (a line with only `id` and `hat` gives a
  companion's hat); roles `host`, `auctioneer`, `photographer`, `player`, `skipper`. `crowd: { roles, share, zone, hat }`.
- `acts`: the night's menu words (`menu` is the hint for E there) and its lines (`watchSay`, `drinkSay`, ...).
- The polo: `chukkas: [[from, to]]` (half-time between), `teams: [{ name, c, c2, riders: [castId | null] }]`, `field: { x0, x1, y0,
  y1 }`, `hats: { shop, list: [[id, name, kind, colour, price, sex?]], bought, off }` (kinds `boater` `wide` `fascinator` `panama`
  `cloche`), `divots: { n, say, done, with }`, `contest: { at, judge, entrants: [[id, base]], say, prize, rumour, rumourOther }`.
- The regatta: `start`, `finish`, `boats: [{ who, name, hull, sail, pace, place }]` (`place`: where the story has it finish) (the course is `world.feel.sail.race.course`),
  `crew: { min, say: { ask, yes, no }, after: { 1, 2, 3, else } }`, `watch` lines, `lanterns: [[[x0, y0], [x1, y1]]]`.
- The Benefit: `auctioneer`, `lotsAt: [hours]`, `patter: { open, bid, you, once, twice, sold, noBid, jump }`, `lots: [{ id, n, short,
  donor, est: [lo, hi], start, step, d, bidders: [[id, max]], look: { k: painting|pearl|gown|bottles|book, ... }, goes: { k: 'art',
  piece } | { k: 'outfit', f, m } | { k: 'bag', item }, won, rumour }]`, `noticed`, `memory` (merged into `lines.memory`).
- The White Party: `tower: { at, pourAt, name, desc, say, acts }`, `photo: { who, say, item }`.
- The Fourth: `spots: [{ at, name, best }]` (best first), `takenFrom`, `takenEvery` (minutes), `blankets: [{ who: [ids], spot, at,
  c: [c1, c2] }]`, `sparkler`, `acts.fireworksWith: { romance, friend, alone }`.
- Top level: `noticed` (came / stood rumours, `inner`, `pleased`, `minds`), `together` (go-together words), `memWords`.

## friends.js (world.friends): friendship with depth

- `stages` (5 words, 0 empty), `hurt` (the suffix), `need: { friend, close, closeShared, best, bestShared, bestKinds, maxBest,
  forgetDays }`, `seed: [[a, b]]` (best friends from the start), `menu`, `open`.
- `acts`: words for `lunch` (`places`: venue ids, `mins`), `ready`, `nightIn` (`girls`, `girlsTitle`), `dawn` (`hours`, `place`: a swimming place id), `borrow`,
  `lend`, `giveBack`, `returned`, `keptLong`, `best`, `makeUp`; each with `t`, `title`, `open`, `after`.
- `beats: { lunch|nightIn|dawn|ready: [{ text, choices: [{ t, s }] }] }` (`s`: confide, laugh, gossip, comfort, dare), `styles[s]:
  { likes, dislikes }` (personality tags and traits), `replies: { generic: { s: lines, flat }, voices: { castId: { s: lines } } }`.
- `films`, `masks`; `jokes: [{ id, at, both?, coin, line: [lines] }]` (`at`: an activity or a night's kind, or `any`; `both: 'f'`: only
  between two women, a joke that calls you "ladies"), `jokeKnow`.
- `cover: { outfit, side, jealous, stood, inner }`, `hurtLines: { forgot, sided, rival, stood, note, refuse }`, `makeUp`,
  `bestFriend: { say, you, inner, rumour, no, full }`, `nightsSay`, `memWords`, `memory` (merged into `lines.memory`), `plans`
  (merged into `world.plans`; `friend`: which activity "Our …" stages).
<!-- ==== /NIGHTS ==== -->
<!-- ==== GAMES ==== -->
## games.js (world.games): things to actually play, and setting the table

Bands everywhere: `lovely`, `good`, `gentle` (never a fail). Top level: `bands` (end-card titles), `grew` (what grew, with
`{skill}` `{who}` `{money}`), `skip`, `again`, `done`; `work: { jobId: 'cocktail' | 'plate' }` (a shift whose work is the
game: behind Saint's bar, Ondine's kitchen; the kitchen job in jobs.js has `loop: 'plate'`, `skill: 'cooking'`);
`props: { propType: { name, desc } }` (scenery made usable: the croquet hoops); `memory` (merged into `lines.memory`:
`played`, `seated_well`, `seated_badly`).
- Per game (`tennis`, `croquet`, `dance`, `cocktail`, `helm`, `plate`): `title`, `where`, `help`, `skill` (what it teaches),
  `also: { skill: n }`, `mins` (game time it takes), `secs`, `rep` (a reputation nudge when it was lovely and seen:
  `world.arcs` dims), `menu` (the words on the thing's menu, `{who}`), `calls` (what floats up: `perfect`, `good`, `miss`,
  ...), `end: { band: line }`. `tennis.props` / `croquet.props`: the prop types that offer it; `tennis.pro` (who you hit with
  alone), `dark`. `croquet.strokes`, `hoops`. `dance.styles` (the music in words), `bpm` (by style, when the sound is off).
  `cocktail.bottles: { id: { n, c, glass, label, fruit, top } }`, `garnish: { id: words }`, `recipes: [{ id, n, parts:
  [[bottle, ml]], method: shake|stir|build, glass: coupe|martini|rocks|flute|highball, colour, garnish, strength, desc }]`,
  `tips: [lo, hi]`. `helm`: `shiftEvery: [s, s]`, `shift: [deg, deg]`, `calls` (header, lift, tack, slow, trim, luff, stall,
  mark, wide), `crew: { band: [{who} lines] }`, `auto`, `mine`. `plate`: `steps`, `garnishes: [[id, name, colour, minLevel]]`
  (`herb`, `flower`, `oil`, `gold`), `sauces` (a recipe's `plate.sauce` picks one), `work: { next, orders, done }`.
- `react`: `generic: { game: { band: [lines] } }` and `voices: { castId: { any | game: { band: [lines] } } }`: what the person
  with you says afterwards, in their own voice first (`table` is used for the table).
- `table`: `title`, `sub` (`{what}` `{when}`), `menu`, `diary`, `help`, `unknown`; `cloths`, `china` (`[id, name, colour,
  feel]`), `candles` (`[id, name, price, feel]`), `flowers` (`[id, name, price, feel, seasons, colour]`); feels are `grand`,
  `romantic`, `cozy`, `fresh`, and `suits: { partyKind: [feels] }`; `noticed: { feel | flowers | plain: [lines] }`, `music:
  { right, wrong }`; `pairs: { friends | warm | crush | love | cool: [[a|b, line]] }` (neighbours over dinner, `{a}` `{b}`);
  `scenes: { rivals | exes | jealous: [[[a|b|inner, line]]] }` (a scene at the table); `inner: { good, bad, seated }`;
  `verdict: { band | none }`; `knownWords` (optional: how the plan words what you know).
<!-- ==== /GAMES ==== -->
<!-- ==== TALK ==== -->
## converse.js (world.converse): a shorter talk menu, and conversations with some back-and-forth

Read by `engine/sim/converse.js` (`G.converse`). Everything agrees with the cast bible; nothing new about Sloane (her lines stay in
`voice.sloane`, and "Mention Sloane" stays under More…, as it was); no secrets told; no weddings, engagements or proposals; no pets.
Each person in their own voice. Placeholders: {name} you, {me} them, {season}, {x} someone else with {they} {them} {their} (from
their `look.sex`), {said} what you said before; a capital ({X}, {Said}) for the start of a sentence.
- `pace`: `top` (choices shown first), `topMin` (the least fit to be among them), `keepTop` (game minutes the first ones stay put),
  `gap` (between two conversations with one person), `chance` / `bgChance` (how often Chat becomes one), `beats`, `again` (a second
  question), `good` / `bad` (where a tone's score lands), `backAfter`, `backDays`, `backChance`, `keep` (answers that come back).
- `words` (`chat`, `goodbye`: the talk menu's own labels; `never`), `tones` (the chips' words), `menu`: `more`, `flirt`, `groups`
  (key → heading; '' for none), `match: [[pattern, group, key]]` (which choice is which, by its label; the keys the engine scores:
  chat, life, compliment, gossip, sloane, recipe, plan, plan_make, follow, drink, dance, gift, night, mend, romance, flirt, friends,
  quarrel, play). `kinTie`: a public tie that means family (no "is your family out here?").
- `likes: { trait: { tone: n } }` (by personality), `stance: { stranger | friend | close | rival | drunk | low: { tone: n } }`,
  `effects: { good | ok | bad: { f }, honestBonus, teaseR, honestTrust }`.
- `topics.<id>`: `q` (anyone's words), `a: { warm | tease | honest | cool: [{ t, g? }] }` (your answers; `g`: what you said, as
  they'll say it back, "You said {said}"), `w` (weight), `f` (friendship needed), `notKin`, `away` (not at either's home),
  `seasons`, `adult`, `likes`. `came` has `a.with` (someone follows you, or your partner is here: {x}) and `a.alone`; `think` asks about
  {x}, someone you both know (here first, else someone they have a view of in `lore.people.<id>.opinions`).
- `react: { tone: { good, bad }, ok: { tone }, never }`, `think: { defend, doubt, agree }` (your view meets theirs), `then` (a bridge
  before a second question; empty reads best), `back: { _ , topic }` (bringing it back), `backReply: { tone: [{ t }] }`, `turn`
  (`flirtR`, the odds of each turn, and its words: `flirt`, `flirtBack`, `smile`, `smiled`, `lore`, `goOn`, `another`, `later`, `arc`,
  `tellMe`, `laugh`, `laughed`).
- `people.<castId>` (all sixteen): `q: { topic: their words }` (only for topics your answers fit), `own: [{ id, q, a, likes, react: {
  tone: line }, f?, r? }]` (their own question, asked once), `react: { tone: [landed, didn't] }`, `back` (your words back), `lore` (how a
  good talk turns to their story), `flirt` / `arc` (optional; else their voice's `flirt.yes` and `turn.arc`).
- `roles.<kind>`: `{ roles: [role ids], likes, q, react, back }` for everyone else, by the work they do (staff, town, set, arts, beach);
  lines must fit everyone in those roles. Sloane's family and the people whose lines point at her (`lore.bg.skip`) never ask.
- Check the lines with `node tools/check-lines.mjs` (the same line from two people, time words that can't be true, a venue's
  words for every hour it's open, a plan's lines at the hour it ends, placeholders that look like typos, gendered words said to
  whoever you are, notes signed twice). `lines.nature.sense.weekdays`: "on Saturday" isn't said on a Saturday; `onlyAt` also
  takes "welcome back to". A venue's `words` are picked to fit the hour (give each hour it is open a greeting that fits).
<!-- ==== /TALK ==== -->
<!-- ==== TIDY ROOMS ==== -->
## tidy.js (world.tidy): rooms that get messy, and putting things away
The header of `tidy.js` documents every field (engine: `engine/sim/tidy.js`, drawn by `engine/render/mess.js`). In short:
- `people.<castId>` (all sixteen): `tidy` (0 lives in drifts, 1 hospital corners), `drops` (what they leave about: kind →
  weight), `lets` (friendship before they'd let you do their room; below zero: always), `takes` (friendship when you just
  start while they watch), and their own words: `yes`, `no` (asked first), `caught` (you just start), `thanks` (done in
  front of them), `noticed` (they come home to it; also their hello next time), `note` (written, after a day), `ritual`
  (chatter while you fold, a friend who said yes), `again` (asked, once it's a habit), `pick` (one thing picked up in front
  of them). Missing lines fall back to `react.messy | mid | neat` (by how tidy they are). `{name}` is you.
- Everyone else: `base` + `roles[role]` + `traits[nature]` (lazy, party animals and night owls messier; workaholics, snobs,
  early risers tidier). `drops.f` / `drops.m` may replace the engine's default kinds by sex.
- `rate: { min, max, pow, shared, bath, guests }` (a day's mess), `events: { ready, drunk, hangover, party, breakup, fallout,
  quarrel, moodLow, moodRate }` (bursts, scaled by 1 − tidiness).
- `kinds.<kind>` (the painters in `render/mess.js`: dress, shirt, sweater, trousers, heels, loafers, bikini, towel, glasses,
  ashtray, magazines, hairdryer, suitcase, bottle, records, papers, scarf): `name`, `desc` (its card), `goes` (closet, shoes,
  bath, kitchen, shelf, vanity: where Put it away carries it, by `goes.<where>`: the pieces it goes into), `near` (the
  pieces it is dropped by), `surface` (sometimes on a nightstand, side table, coffee table, desk), `vanity` (only on a
  vanity), `from` (`'dress'`, `'top:shirt'`, `'shoes:heels'`: the owner's own wardrobe colours), `colors` (otherwise),
  `sex`, `season`, `shared` (also in a sitting room), `bath` (also in a bathroom), `once` (one to a room), `mins`.
- `staff: [{ scenes, days: 'all' | ['mon', …], at, skip: [room names], why, by }]`: a housekeeper's days; `guests: { sceneId:
  rate }` (a hotel's rooms); `off: { scenes, rooms: ['scene#Room name'] }` (never messy, never tidied: Sloane's room).
- `words` (the room's name card: spotless, tidy, lived in, a bit of a mess, a mess, a glorious mess), `lines` (the inner
  voice: `away.<where>`, `pick`, `start`, `done`, `stopped`, `bed`, `bedDone`, `nothing`, `asleep`, `slept`, `comfort`),
  `memory.tidied` (anyone's words for it, later), `rep.tidied` / `trust.tidied` (how the town takes it).
- In a home's own data: the written clutter (`clutter`, `clothes_pile`, an open `suitcase`) is part of a room's mess: put
  away, it comes back as the mess builds. An act marked `tidy: 'away'` (or `'pick'`) puts the piece away for real (Alix's
  "Unpack it, finally", the red heels' "Carry them upstairs"). A bed's `messy` is only where it starts.
<!-- ==== /TIDY ROOMS ==== -->
<!-- ==== DEEP ==== -->
## kin.js (world.kin): the families, and the people back home

Read by engine/sim/kin.js (`G.kin`). Since the Surge nobody new reaches the East End: families who visit are already here;
anyone else is a letter (`away`).
- `pace`: `letterGap` (days between letters to whoever you play), `approvalHour`, `romance` (the least romance a family's view
  touches), `cool` / `warm` (a head's feeling for you that cools or warms it), `coolBy` / `warmBy` (a day). `words`, `mind`
  (their card while they're with family: `lines.nature.mind.family`, merged).
- `standing`: what a family sees in whoever you are, `{ castId or role: [tags] }` (old, new, local, artist, model, nobody).
- `families: [{ id, name, members, children, heads }]`: `children` are the cast whose family it is (a dinner's `host`, whose romance
  the `heads`' view touches). Sloane's family belong to the Vanderhaltes for kinship only (no visits, no dinners, no taste).
- `people.<id>`: `taste` (tags ×4, the reputation's dimensions `kind wild glam heart reliable gossip generous snob` against what the
  town says, `polish`, `sober`: how much drink counts against you, `base`) and `first: { warm, mild, cool }` (said on meeting you).
- `intro`: `_` and `<castId>.<memberId>`: how a son or daughter introduces you (`{kin}`, `{name}`). `home`: your own family's
  hello (`_`, `<memberId>._`, `<memberId>.<castId>`), used when a stranger's greeting would ask after "your mother".
- `approval`: `cool` / `warm` and `<castId>.cool|warm`: the son or daughter saying what the family thinks of you (`{kin}`, `{them}`).
- `visits: [{ id, who: [ids], host: castId, scene, where, when: [[weekday, from, to]], stay?, sleep?: [from, to], title, arrive, lines:
  [[who|'host', words, [who, reply]?]], left: [a note if you were out] }]`.
- `dinners: [{ id, name, short, where, scene, table?, days, at, until, family, host: [castIds], guests?, guestOdds? (in 10),
  notOnAnniversary?, quorum?, invite?: { hour, f, r, text, by: { castId: text } }, sitText, take, stand, sitMine, takeMine,
  act? (DUTIES: what they do at the table, default 'eat': a committee's 'study'), mind? (the card's word: `mind.<key>`), expected? (the Now
  card's line when it's yours), quiet? (no diary or Now line: own.js duties already say it), notOnNights? (not on a set piece's day),
  beats: [[[who|'host'|'inner', words], ...], ...] (one set a week, in turn), step: { title, text, options }, as: { castId: { beats,
  step } }, after?, missed?: { from, f, text: [] }, inner }]`. An option: `{ t, k: 'side'|'peace'|'quiet'|'keep'|'tell', f: { id|'host': n },
  mem: { id: kind }, rep, trust, flag, mood, say: [who, words], inner, diary }`.
- `away.<key>: { name, short, sign, color, title }`; `reply: [options]` for any letter from away. An option: `{ t, money?, mood?, f?, toast,
  say, diary }`.
- `letters.<castId>: [{ from: id | 'away:<key>', days?, season?, hour?, until?, text, call?: true | words, money?, mood?, replies? }]`.
- `memory`: new memory kinds' words (`sat_in`), merged into `lines.memory`.

## own.js (world.own): a private life when you play someone

Read by engine/sim/own.js (`G.own`). Nothing here is a clue or the designer's hidden truth; secrets are each person's own, about
themselves.
- `words` (the Journal tab and the Now card), `react: { kind, sharp }` (a confidant's words by nature), `memory.confided`.
- `diary`: the general voice: `open`, `saw: { love, friend, rival, family, met }` ({who}), `did.<kind>` (an event's words: kiss, date,
  quarrel, dinner, dinner_missed, visit, met_family, letter, call, wrote_home, sent_home, allowance, rent, duty_done ({duty}), duty_missed,
  told, kept, memorial, almost, silence, …), `place`, `home`, `party`, `swim`, `drunk`, `low`, `high`, `close`. People and feelings are
  described; only events say what happened.
- `people.<castId>` (all sixteen), `roles.<role>` for everyone else:
  - `diary`: their own `open`, `about: { id: [lines] }`, `did`, `low`, `high`, `close`, `party`, `swim`, `drunk` (any left out fall back).
  - `secrets: [{ id, tell ('Tell {who} about …'), need?, needR?, trust?: [ids], never?: [ids], say: [their words], react?: { id | kind |
    sharp }, f?, r?, risk?, rumour?, diary?: { told }, asked?: { by: [ids], q, keep, tell, keepSay, afterKeep, tellSay, react, tellF,
    keepF?, every?, hours?, diaryKeep } }]`.
  - `money: { allowance?: { amt, day|days, hour, from: id | 'away:<key>', need?, text, toast?, sub? }, debt?: { amt, to, from: dutyId,
    share, worry, clear }, send?: { day, hour, until, title, text, options: [{ t, amt, mood, say, diary }] }, rent?: { day, hour, amt, to,
    paid, sub, owed, owedSub }, low?: { below, text } }`.
  - `worry: [lines]` ({money}), `duties: [{ id, t, days, at, until, place | 'home' | 'party', places?, pay? | payRange?, must?, need?, with?,
    nudge, done, missed, miss?: { from: id | 'away:<key>', f, text: [first, again], money? } }]` (hours before midnight), `ahead: { any,
    <weekday> }` (a morning thought), `expect: [lines]`.
  - DUTIES: the same duties shape the day of everyone you don't play (their `routine` takes them there; keep the two in step). More
    fields: `places` (more rooms that count: the atelier's fitting room, Maison Blanche for fabric), `doing` (the words on Who's this,
    the People panel and the Now card, read as "{doing} until {until}"; a list, or `{ placeId: [..], _: [..] }`), `look` (how it's drawn:
    `decks` headphones and a nod to the beat, `flash` a camera's flash, `barre` pliés, `papers`/`portfolio` papers in hand, `sketch`,
    `glass`, `book`), `skip` (the chance a day they don't go) with `instead: [place, act]` and `skipped` (words), `late: { odds, mins,
    do: [place, act] }` with `lateText`, `ends` (when it really ends, past midnight: 28 is 4am; `until` stays the bookkeeping),
    `notOnNights` (not on a day the calendar's set piece takes those hours), `npc: false` (only when you play them), `me: false` (only
    theirs: a table kin.js already puts in your diary), `npcF` (how much `miss.from` cools when they miss it themselves, default 1), and
    `say: { before, during, after, skip, missed, forYou, arrive, lead }` (their words about it: in the talk box once every few hours,
    `arrive` as a bubble when they get there and you're near; `forYou` when it was your plan that kept them; {time} {until} {place}
    {name}). `pace.dutyTalk`: game minutes between two of those lines from one person.
- `more` (filled by the engine, PURPOSE): the diary kinds other features add (`favour_done`, `favour_broken`, `favour_yes`, `wish`, `moment`,
  `shift`); their events carry their own `diary` line, so they need no words here. A duty that a job in shifts.js names is played there.

## undercurrent.js (world.undercurrent): the absence, felt

Read by engine/sim/undercurrent.js (`G.under`). Atmosphere and grief only: no new clue objects, no new facts, nobody seen leaving the
flowers. Every Sloane-related line here is listed for the designer to check.
- `anniversary: { season, day }`.
- `memorial: { place, dx, dy, face, flowersAt, flowerDays, thinkEvery, sitMins, name, hint, ribbonColour, flowerColours, look, fresh,
  wilted, winter, sit: { t, say }, shell, ribbon, leave, near }`.
- `quiet: { hush (the share of small talk that waits), when: [{ hours, outdoor?, people?, lines }] }`.
- `silence: { place, at, secs, face, r, start, end }`.
- `almost: { gap, gapLively, annivGap, chance, drunk, near, lateFrom, lateTo, beat, theirOwn, notice, people: { castId: [[first, pullBack?]] } }`;
  `after` (the inner voice, afterwards; {who}); `people.<castId>.memorial` (sitting with it).
<!-- ==== /DEEP ==== -->
<!-- ==== BLOOM ==== -->
## bloom.js (world.bloom): a summer that blooms, and light in the rooms

Read by `engine/render/bloom.js` (outdoors) and nothing else; positions in tiles on the outdoor map (`scene`). Nothing here is
saved: it is all worked out from the date, the hour and the weather, so old saves load as they were.
- The gardens grow by themselves, from the props already on the map: `hydrangea` (green-white buds on the summer Monday,
  full heads in their `color` by the Sunday; little lime buds through spring), `roses` (climbers reach up their trellis
  through spring and early summer; buds, then open; hips in autumn), `flowerbed` (tulips in spring, the border filling out
  through summer, chrysanthemums in autumn), the farm `stand` with `goods: 'produce'` (filling through the week; corn and
  peaches out front, then sunflowers; pumpkins in autumn; shut in winter). A heat wave wilts them. No data needed.
- `lawns: [{ pts: [[x, y]...], days: ['mon', 'thu'], dir: 'h'|'v', band: tiles, on: ['lawn'] }]`: mown in stripes from 9:30
  on its days, growing out over three days; only the ground of type `on` (default `lawn`) inside the outline is striped. A
  heat wave browns the same lawns.
- `litter: { autumn: [tree kinds], spring: [tree kinds] }`: leaves pile up under those trees through the autumn week;
  petals lie under these in the second half of spring (and their blossom on the tree comes and goes through the spring week).
- `laundry: [{ at: [x, y], w, days, hours: [from, to], items: [[kind, colour]] }]`: a washing line (kinds `sheet`, `shirt`,
  `towel`, `dress`) out on its days by day, taken in when it rains and in winter; it lifts and snaps with the wind.
  Hammocks (the `hammock` prop) sway by themselves, harder in a blow, gently with someone in them.
- `horizon: { sails: { n, band }, out, ferry: { path: [[x, y], [x, y]], hours, every, run }, gulls: { n } }`:
  small sails crossing far out (a far layer kept to the bottom of the view where it is open sea, `out` tiles from land; `band`: where in the view, as fractions of its height), the ferry going back and forth on its timetable, specks of gulls.
- `dress: { calendarId: { from: hour, items: [...] } }`: the town dressed for a night of `world.drama.calendar` on its day,
  from `from` until half an hour after it ends. Items: `bunting` (`pts: [[x, y, height]]`, `style: 'signal'` for code flags,
  `colors`, `posts`), `lanterns` (`strings: [[[x, y], [x, y]]]`, `colors`, `n`; lit after dark), `flags` (`at: [[x, y, h]]`:
  little flags on poles; `style: 'pennant'` with two `colors` for long swallowtailed pennants on tall poles), `fans` (half-fan bunting on façades: `at: [[x, y, height, radius]]`), `tent` (a marquee prop in the
  club's colours: `at` as the tent's own x, y, `w`, `d`, `c`), `carpet` (a red carpet and rope: `at`, `w`, `d`, `searchlights`),
  `hurricanes` and `pumpkins` (`at`: lit after dark).

**Light in the rooms** (`engine/render/roomlight.js`) needs no data either: the sun comes in at each window (`W` in a
home's layout, on a wall with the room in front of it), lamps (anything whose furniture has a `light` of kind `lamp`, a
side table with `lamp`, nightstands, wall `sconce` decor) come on at dusk, `candles: true` on a restaurant's
`dining_table` is lit for dinner, and at home `livedIn` sets a candelabra on most dining tables (lit by COZY);
`candelabra: true` on a `dining_table` puts one there by hand.
<!-- ==== /BLOOM ==== -->
<!-- ==== INVITE ==== -->
## invite.js (world.invite): asking people to join you, here or where you're going
Read by `engine/sim/invite.js` (who'd come, the answers, coming and joining) and `engine/ui/invite.js` (the picker and where
it's offered). Saved: `state.invite` (who you asked, where, the answer and how far along they are).
- `max` (how many at once, 4), `again` (game minutes before you can ask the same person again), `stay: [min, max]` (how long
  they stay with you once they've come, in game minutes).
- `here: [placeId]`: the named places where it makes sense to ask people to join you (a club, a restaurant, the beach, the
  green...). Your own home always counts; someone else's house counts if the host doesn't mind (you ask them first; a club
  built like a house, with a place in `here`, is a place). Anywhere else, the place card doesn't offer it.
- `act: { placeId: act }`: what a guest does there while waiting for you (`dance`, `drink`, `lounge`, `eat`; default `sit`).
- `door: { placeId: [lines] }`: a venue with someone on the door: how your guest got in, on your name (the arrival notice's
  second line). `ride: { car|bicycle|walk: [lines] }`: how they came, by their usual means, when there's no door line.
- `how: { call|note: [lines] }`: the word when the asking goes out (`{place}`): by telephone if there's one where you are
  (indoors), else notes carried by hand.
- `lines`: the shared answers and words, for anyone without their own: `yes`, `yesPartner` (to the one they're with),
  `yesLater` (`{until}`: after work), `no`, `busy` (`{until}`), `asleep` (the answer that comes in the morning), `late` (the
  small hours), `rival` (no, and they mean it), `avoid` (`{other}`: someone they're avoiding is there), `dislike` (`{place}`:
  not their sort of place), `plans`, `closed`; a jealous partner: `jealousAsk` ("Who else is there?"), `jealousHonest`,
  `jealousFine`, `jealousCaught` (said on arrival if "just a few people" wasn't true); on arrival `hello`, `helloPartner`; leaving
  `bye`; `changeNote` (the note you send when you go somewhere else: `{place}` where you went), `goneNote` (they came and you'd
  gone); someone else's house: `hostAsk` (your question, one string), `hostYes`, `hostNo`.
- `voices: { personId: { yes, no, partner } }`: their own way of saying it (the cast); any pool they lack comes from `lines`.
- `taste: { trait: { all, late, <category>: delta, places: { placeId: delta } } }`: who likes what kind of place, by the
  traits and personality in characters/background (categories from `where.js`: `night`, `food`, `beach`, `sights`, `home`;
  `late` after eleven). Places they go anyway (in their routine) count in their favour too.
Placeholders: `{name}` (you), `{who}` (them), `{place}`, `{other}`, `{until}`, and their pronouns `{they} {them} {their} {They}`.
<!-- ==== /INVITE ==== -->

<!-- ==== DAYS ==== -->
## days.js (world.days): things to do by day, day trips, the daytime calendar

Read by `engine/sim/days.js` (`G.days`), drawn by `engine/render/days.js` (rigs and the new props) and `engine/ui/days.js`, played in
`engine/ui/play/days.js`. The header of `days.js` documents every field. No pets (the Dunns' horses are farm horses), no weddings,
romance stops at a kiss, real money. Lines take `{name}` (you), `{who}` (the one with you) and their pronouns `{they} {them} {their}
{They}`, `{horse}`, `{colour}`, `{show}`.
- `words`: everything the engine says (the Journal tab, the Now card, why not: `nope.hour|weekdays|dark|season|storm|rain|fog|snow|wind|
  money|member|closed|busy|tired`, the kit, the picker, the end card).
- `members: { ids, roles }`: who belongs to the club (golf and the club's tennis are for members and their guests; a member with you
  signs you in).
- `kits.<id>`: what's lent or hired when your own clothes won't do (`f`, `m` layers, `cold`: one more layer in spring, autumn and
  winter, `name`). Worn for the activity, then you change back into what you had on.
- `styles.<s>`: `likes` / `dislikes` (natures) for a moment's style (`laugh`, `deep`, `dare`, `sweet`, `quiet`).
- `acts.<id>`: `n`, `verb`, `where`, `place`, `rig` (how it looks: `board`, `sup`, `horse`, `kayak`, `bike`, `golf`, `volley`, `picnic`,
  `spa`, `salon`, `shop`, `table`), `paint` (the picture), `site` (`near` [x, y] tiles, `on`: a ground type or `land`, `depth`, `spread`,
  `shore`, `route` (tiles; `road: true` keeps to the right), `spots`, `blanket`, `net`, `scene`), `entry` (`props`: prop types, `places`,
  `kiosk`: a kiosk's kind, `near`: [[x, y, r]]), `hours`, `seasons`, `weekdays`, `days.closed`, `weather` (`not`: weathers, `rain: false`),
  `price` / `memberPrice` / `priceNote`, `member`, `wear` (`for` tags that will do), `wearActs`, `kit`, `coldKit` + `coldSeasons`,
  `alwaysKit`, `skill`, `also`, `needs` (energy, fresh, food, mood, polish, comfort), `drink`, `wet`, `mins`, `game` (`wave`, `balance`,
  `swing`, `stroke`, `rally`, `post`) + `gameT`, `quickT`; words: `open`, `openWith`, `steps.ride|wipe`, `stops` (a ride's stops:
  `{ near, text, food, price, mood }`), `beats` (`{ text, choices: [{ t, s }] }`), `alone`, `after`, `afterWith`, `diary`, `diaryWith`,
  `diaryM`, `memory` (what they'll call it later). The spa's `menu` (`{ id, t, price, mins, energy, comfort, polish, fresh, say }`), the
  manicure's `colours` ([name, hex]), the salon's `glam: 'salon'` (GLAM's salon, with a friend in the next chair), the fitting room's
  `store` and `react.yes|mid|no`, a table's `venues`. `horses`: `{ n, c, mane, blaze, socks }`. `npc`: who does it on their own
  (`traits`, `roles`, `ids`, `not`: roles never, `n`, `hours`, `mins`, `member`, `pair`).
- `trips.<id>`: `n`, `short`, `how`, `from` (a place id you set off from and come back to; else home), `leave` [from, to], `days`,
  `seasons`, `weather`, `price`, `mins` (each way), `blurb`, `scenes: [{ paint, text, textWith, choices: [{ t, s, price, mins, food,
  drink, mood, energy, fresh, wet, also, gives: { bag | stash | outfit: { name, desc, for, season, f, m } }, say, sayWith }] }]`, `home:
  { paint, text, textWith }` (back in the golden hour), `diary`, `diaryWith`, `memory`.
- `events: [...]`: the daytime calendar, every week: `id`, `n`, `short`, `kind` (`market`, `yoga`, `tennis`, `gallery`, `luncheon`,
  `sand`, `show`), `place`, `near` [x, y, r], `days`, `seasons`, `from`, `to`, `dress`, `weather.off`, `member`, `blurb`, `invite`
  (`{ from, hour, dayBefore, odds, text }`: a note), `host`, `guests: [{ id, at, leave, zone, role: host | player | stall | rider |
  entrant | judge }]`, `crowd: { roles, share, n, zone }`, `zones: { name: [[x, y, pose, face]] }`, `guestZone`, `seated`, `acts: [{ id,
  t, kind: buy | eat | drink | do | look | art | talk | sit | pledge | game | tennis | build | sell, price, mins, mood, energy, food,
  drink, skill: [id, n], rep, gives, game, say, sayWith, ... }]`, `beats: [{ at, who, text }]`, `arrive`, `diary`, `memory`; the
  tennis's `opponents`, `rounds`, `prize`, `winSay`, `loseSay`; the gallery's `artist`, `show.<season>`, `pieces`; the luncheon's
  `cause`, `amounts`, `big`; the sandcastles' `judge`, `judgeAt`; the horse show's `jumps`.
- **Selling at the market** (a hook for other features, e.g. what you grow, forage, catch or make): an event's `sell: [{ id, t, from:
  'basket' | 'bag', match, each }]` offers your basket or bag things matching `match` at `each` dollars apiece; any engine feature can
  add more with `G.days.sellers.push({ id, t, can(me, event), sell(me, event) })`, and they appear under the market's "Sell something
  of your own…".
- `alsoCalendar: [calendarIds]`: daytime set pieces of `drama.calendar` (the polo) listed with the rest.
- `plans`: plan kinds (merged into `world.plans`) with `days: <act id>`: "Our …" starts the thing itself.
- `generic` (`lovely`, `good`, `gentle`, `react.<style>.land|miss`), `voices.<castId>` (`any`, `<act id>`, `react.<style>`), `natures`
  (by personality): what the one with you says. `memory.day` (merged into `lines.memory`), `rep.act`.
- The places these happen are on the map (`map-decor.js`, DAYS block): the first tee and a putting green at Linden Hill, the
  mounting block in the Dunns' yard, the kayak rack by the pond, paddleboards on the bay beach (props drawn by `engine/render/days.js`).
<!-- ==== /DAYS ==== -->
<!-- ==== NATURE ==== -->
## nature.js (world.nature): living off the land, and the cabin at Cedar Pond
The header of each part of `nature.js` documents its fields. In short (engine: `sim/nature.js` as `G.nature`):
- `forage`: `{ id, n, word, on: [ground], edge: [ground] (only where it meets one of these), near: { on, r }, east (x from),
  seasons (null: all year), rain (only within this many days of rain), spots, regrow (days), give: { k: basket ingredient } |
  { mat: material } | null, n: [min, max], look: { t: shrub|low|bramble|elder|mushrooms|hen|puff|morel|herb|flowers|wood|weed|
  beans|feather|cones|bark|clay|reeds|grass|nuts|tracks, c, leaf, ... }, kinds: [[id, name, colour, seasons]] (what exactly:
  wildflowers for the press, feathers), twin, sure (foraging level to tell a look-alike), lookalike: true, lines }`. Spots are
  found from ground, never on `privateLand` (`ground` types, `door` tiles from anyone's door, except the homes in `mine`).
  `mushroomWords` (unsure, know, sure). `tracks`: `{ id, n, line, rare }` (found in the mud after rain).
- `water`: `tide` (`period` hours, `phase`, `low`, `high`), `ways`: `{ surf|crab|clam|oyster|mussel|pond: { n, game, on, water,
  apart, most, props (existing props: rocks, rowboats), boat, near ([x, y] tiles), gear, permit, tide: 'low'|'not high', cold:
  gear for the cold months, seasons, label, look, where, catch: [catch ids] } }`, `gear` (sold at the hardware store's
  Hand tools; `furniture` for a placeable piece), `permit` (the Trustees' hut prop `trustees`), `lines`. `catches`: `{ id, n,
  k (basket ingredient), release, count, seasons, when (dawn|day|dusk|night), w: [lb], rare, crab, look, lines }`.
- `birds`: `{ id, n, at: [woods|shore|pond|meadow|garden], seasons, hours, rare, look: { b, w, u, cap, crest, beak, eye, shape:
  song|jay|woodpecker|gull|tern|heron|duck|swan|owl|hawk|hummer|plover, ... }, song, lines }`; `habitats`: ground → habitat.
- `hollow`: the hollow oak (`at` tiles, `finds` by season, `give`). `land`: the orchard and berries (`fruit_tree` and
  `berry_bush` props by `kind` → `{ k, n, word }`, `regrow`), `hives`, `woodpile`, `compost`, `herbPot`, `coldFrame`, their lines.
- `preserves`: `{ id, n, jar, from: [ingredients], n2 (how many), makes (an ingredient for the pantry), jars, mins, c, value,
  teach, line }`, put up at any stove ("Put up preserves…").
- `mats`: materials `{ id: { n, c, from: shells|glass (your shell collection) } }`. `crafts`: `{ id, n, as: wall|floor|over|wear|
  gift|mat, t (wall decor or furniture kind: render/furniture-nature.js), w, kind, c, layer: { k, type } (worn), mat, n2 (a
  material it makes), need: { mat: n, k_<ingredient>: n, dye: n }, value, art, skill, teach, tags (for likes), cols, steps, line }`.
  Known when you first hold everything it needs (unless taught) or when `teach` (`personId: { crafts, preserves, min, ask, yes,
  no }`) shows you. `likes`: added to people's `likes` (an item's id, kind or any tag).
- `sell`: prices for the basket by ingredient, `places` (`farm`, `market` (the Saturday market's props count too; a daytime-events
  market can name its place id here), `gallery`), `cut` by kind, `lines`. `live`: the share of a meal that must be your own,
  and the words. `clothes`: shoes and bottoms that help or don't in the woods.
- `cabin`: `place`, `inside`, `scene`, `rate` (the honour box), `lines`, `retreats`: `{ who, act, at ([x, y, pose, face] or a
  spot id), scene, hours, chance (a day), low (only when their mood is below) }`. The cabin itself: `map-cabin.js` (the ground,
  the building, its props: `rocker`, `porch_swing`, `honour_box`, `woodpile`, `greenhouse`, `herb_spiral`, `compost`,
  `cold_frame`, `beehive`, `fruit_tree`, `berry_bush`, `swim_ladder`, `wheelbarrow`, `trustees`: render/props-nature.js) and
  `homes-cabin.js` (the interior; furniture `craft_bench`, `wood_stove`, `herb_rack`, `butter_churn`, `log_basket`,
  `window_seat`, `lantern`, `apple_crate`, `herb_pot`, a `fireplace` with `stone: true`; wall `pressed_frame`, `shell_mirror`,
  `driftwood_frame`, `wreath`, `dried_bundle`, `watercolour`, `quilt_hang`, `driftwood_shelf`). Its garden is hobbies.js's
  `cabin` (`open`: anyone may tend it; `garden.covered`: under glass, it grows on in winter).
- `book` (the field book's tabs and words), `games` (the little games' titles, help and calls), `skills` (foraging, fishing,
  crafting: data/skills.js), `cooking` (ingredients and recipes merged into world.cooking).
<!-- ==== /NATURE ==== -->

<!-- ==== PURPOSE ==== -->
## favours.js (world.favours): people ask favours
Read by `engine/sim/favours.js` (`G.favours`). Friends and family ask you small things during the day, in person (they walk over),
by note (the note has "I'll do it" / "I can't") or on the telephone (when you're somewhere that has one).
- `pace`: `perDay` (most a day, 2), `open` (most at once), `gap` (game minutes between offers, stretched by the calm pace), `settle`
  (minutes after you start playing someone before the first), `need` (friendship to ask), `every` (days before the same one again),
  `hours` (the default window), `tryK` (a chance each second when the rest allows), `offerKeep` (minutes an unanswered offer keeps).
- `words`: every line the engine says (hello, byWhen, your yes and no, theirs, hand, collect, got, left, there, found, thanks, late,
  the telephone, the note's answers, the Now card `st.<stage>` and its subs, the diary). `memory`: lines for the memory kinds
  `favour`, `favour_late`, `let_down`, `found` (merged into lines.memory). `back`: what comes back for a favour done in time
  (`p`, `after` hours, `gift`: [{ name, desc, kind, note }]).
- `list`: `{ id, from (a person id, or 'any' with optional `roles`; `anyone`: the cast may ask it too), only / not (who it's asked
  of), need, days, hours, seasons, weather, if / unless (flags), every, w (weight), how: ['person', 'note', 'phone'], kind:
  fetch | deliver | find | carry | escort | cover | tell, item: { name, desc, c }, get (a places.js id, 'them' or 'home'), to
  ('them', a person, { place }, { home: person }), at (where you go: carry, escort, cover), mins (cover), zone ([x, y, r] tiles
  outdoors: find), by (an hour) | within (hours), grace (minutes after it before it's broken), f (warmth), sting, back, and the
  words: ask, note, hello, yesMe, noMe, yes, no, got, gotInner, hand, handOver, left, there, off, ready, found, tellMe, heard,
  thanks, lateThanks, late, diary, st: { <stage>: words } }`. Stages: get → give (fetch), collect | get → give (deliver), find →
  give, meet → go (carry, escort), go → cover, tell. `{name}` you, `{who}` the asker and `{they} {them} {their} {They}`, `{to}`,
  `{item}` (lower-cased), `{Item}`, `{place}`, `{from}`, `{time}`.

## today.js (world.today): a gentle Today list each morning
Read by `engine/sim/today.js` (`G.today`), shown by `engine/ui/purpose.js` in the Now card (folds; `settings.todayFold`) and in the
diary. Two or three wishes for whoever you play, made from six in the morning (`pace.hour`, `pace.n`), from `people.<id>` first,
then `roles.<role>`, then `any`; one per `cat` a day; weighted by `w`, by being their own, and by mood (low: gentle things,
people; lonely: people; tired: not much doing).
- `call`: what the cast call their own parents (`{ henri: 'Papa' }`), used for `{who}` when the wish is about your own family.
- A wish: `{ id, kind, t, cat, w, when, done, diary, reward }` and its kind's own: `mend` (someone cool to you or hurt; `by`
  friendship regained), `family` (`who`, else a head of your family: you talk, in person or on the telephone), `friend` (`who`, else
  a friend you haven't seen for two days), `love` (`who`, else your partner or a crush), `place` (`place`, `mins` there, `r`),
  `party` (tonight's party after `from`, `mins`), `skill` (`skill`, `by` practice), `count` (`count`: a path into the saved state
  with `{me}`, `by`), `day` (`act`: a DAYS activity done), `need` (`need`, `at`), `mood` (`at`), `swim`, `earn` (`by` dollars),
  `new` (meet someone), `favour` (do one), `gift` (give one), `cook`, `talk`.
- `when`: `seasons`, `days`, `weather`, `notWeather`, `until` (not offered after this hour), `mood` / `energy` / `food` / `fresh` /
  `social` `[lo, hi]`, `money [lo, hi]`, `nature` / `not` (personality or traits), `flags`, `party`, `night`, `idle` (a skill
  untouched for two days).
- `reward`: `{ mood, energy, skill: [id, practice], glow: { rep } }` (the default is `reward`); `done` (their pleased line; else
  `doneAny[kind]`), `diary` (`{t}` the wish, `{who}`). `words`: head, allDone, toast, morning, diarySub.

## moments.js (world.moments): little surprises
Read by `engine/sim/moments.js` (`G.moments`), drawn by `engine/render/moments.js`. `pace` (`gap` game minutes, `perDay`, `check`
seconds, `chance`), `near` (tiles from a place's spots), `words`. Each moment: `{ id, kind, zones (map zone names), places, notAt,
outdoor: false (may be indoors), hours, seasons, days, weather, notWeather, every (days), chance, notice, title, text, choices }`
and the kind's own: `wave` (`need`, `call`), `shower` (`cry`, `hours2` how long, `rain`), `rainbow` (`washed`), `truck`, `lost`
(`things`: `{ id, n, owner, whose, bagName, desc, f, thanks, handed }`, `keep` ms), `sighting` (`star`, `photographer`), `kite`
(`owner`, `cry`, `wind`), `busker` (`busker`, `song`), `hat` (`owner`, `cry`), `party` (`groups`: `{ what, who, photographer,
call, grad }`). A choice: `{ t, act, if, mood, food, energy, wet, money, each, f, fEach, rep, skill, item: { id, name, desc, kind },
rumour, memory, say, sayBy, sayIn, emote, line, lineIn, diary, mins, hold }`; `climb` and `chase` take `yes` / `no` (the same
fields) for how it turns out. `{name}`, `{who}` and their pronouns, `{owner}`, `{thing}`, `{honour}`, `{what}`, `{price}`.

## shifts.js (world.shifts): the work itself
Read by `engine/sim/shifts.js` (`G.shifts`), played by `engine/ui/play/shifts.js` in the GAMES frame. `work`: a job you can take
(jobs.js id) → one of these games, played as its shift (sim/work.js still pays by rank and by how it went). `bands`, `words` (the Now
card, the end card, `end` and `diary` by band), `game` (the calls). `jobs.<id>`: `{ n, names (by place), who, duties ('<person>:<duty id>' in
own.js: its hours and its places, `places` too), staff (places: anyone from the town whose day has them at work there now; `roles`
narrows it), look (atelier | pool | shop | studio | office | booth | barre | field | dining |
screens | deal), skill, boss, mins, pay (a role's day), payRange (when the duty has no pay: what a morning can make or lose), payK, energy, lead (hours before a duty it's offered), r, rep, phases, end,
say, diary }`. Phases: `choose` (`rounds`: `{ who, ask, opts: [[words, 0..1, colour]], at (only at these places) }`, `pick`, `secs`), `timing` (`kind`: hem |
beat | count | swing | line, `hits`, `speed`, `zone`, `great`, `good`, `miss`), `spot` (`kind`: swim or a crowd, `count`, `secs`,
`window`), `ticker` (`secs`); each with `n` and `help`, and `w` (its weight in the score).
<!-- ==== /PURPOSE ==== -->
