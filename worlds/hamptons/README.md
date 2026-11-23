# The Hamptons

An East End summer that never ends. The first of the Three Cities.

- **Bible:** the Three Cities cast bible (https://claude.ai/artifact/L8iqd535vuiUFjTSJx1Wqt). The
  Hidden truth tab is for the designer only and never appears in the game.
- **Opening:** early summer, a Friday at 3:30 in the afternoon, as Alix, on Main Beach.
- **Cast:** 16 core characters (`data/characters/`), 77 background characters (`data/background.js`)
  living in real homes, with role routines (`data/roles.js`).
- **Map:** Sag Harbor and the bay to the north; the Springs in the woods; the highway, Linden Hill, the
  Ashby estate and the Dunn farm inland; Further Lane; the great houses on the dunes (the Hart beach
  house, Grand Dune, the Dune Club, Villa Sole, Dev's glass house, Seawatch); Dune Road, the dunes,
  Main Beach and Le Bleu, the Atlantic.
- **Nights:** a party every night (`data/events.js`), Saint full every night, Dot's for the end of
  everything; Margaret's lawn party at Grand Dune on the sixth day of each season.

## Where things are

| | |
| --- | --- |
| `world.js` | manifest: title, fonts, calendar, start, money, routine variety |
| `data/SCHEMA.md` | every data shape, with examples |
| `data/characters/<id>.js` | one core character each: look, wardrobe, routine, voice |
| `data/homes-core.js` | the great estates: Hart house, Grand Dune, the Dune Club, Seawatch; secrets are furniture with a `secret` |
| `data/homes-town.js` | the other cast homes and the venues (cottages, villas, the bookshop, Dot's, Saint) |
| `data/homes-shops.js`, `homes-houses.js` | Sag Harbor's shops, and the background families' houses and the motel |
| `data/map.js`, `data/beach.js` | the outdoor East End; beach camps shared with `places.js` |
| `art/cast.json` | which painted body (Moors source) each person wears |
| `art/STYLE.md` | the look, and how to make portraits |

Run `npm run check` after editing data.
