# Three Cities: notes for whoever works on this next

A top-down, free-roam life sim in the browser (canvas, no framework), glossy and romantic, and (as the owner asked)
cozy: warm light, lived-in homes, a gentle pace. **The Hamptons** is the first world; **Antibes** and **Odessa** will reuse the same engine.

## Source of truth

The world bible is the **Three Cities cast bible**: https://claude.ai/artifact/L8iqd535vuiUFjTSJx1Wqt
(a Claude Docs doc with a "Cast bible" tab and a "Hidden truth (designer only)" tab).

- Content comes from the bible. If the data and the bible disagree, the bible wins.
- **The Hidden truth tab is never shown, quoted or stated in the game.** Secret objects may only
  *point* at it, and only when several are put together. The vanished girl (Sloane) is never solved.
- Secrets are found, never logged: no journal, no clue list. `state.found` is internal only.

## Rules of the world (don't break these)

- Free movement; every home is enterable, built from tiles and furniture; every home has a spare bed
  (or names its main house in `spareIn`).
- Sandbox: play as anyone (People → Play as…). Background characters can be chatted to, dated and invited.
- No pets, no gossip column. Seasons change the light and clothes; nobody ages.
- Real money; the cheats can always override it. Drinking goes up to a blackout, which the player may
  refuse ("Hold it together and keep going").
- Romance: a kiss, then fade to black.
- **Alix is the prettiest.** She has `look.glow`; keep it that way in any art pass.
- Always ask "does this make sense? is this logical?": people dress for where they're going, sit on
  chairs not in tables, lie along towels, live near their work, and don't all move as one flock.

## Layout

```
engine/            shared, world-agnostic. No Hamptons-only code here, ever.
  core/            util, clock (time.js), input, save, lz
  render/          ground, props, buildings, furniture, people (vector fallback), restyle (painted people), view (camera, light, haze), ambient (gulls, sails, traffic, fireflies), props-outdoor
  world/           scene building (outdoor + interiors), floor-plan helper, A* and scene routes
  sim/             people (routines, outfits, drawing), social (feelings, talk, plans, rumours), extras (passers-by), drama (opening, set pieces, scenes, whispers, ambitions)
  audio/           procedural sound: music by place and hour, ambience beds, UI sounds (Web Audio, no files)
  ui/              all DOM UI (HUD, dialogue, panels: People, Things, Journal, Map, Menu)
  game.js          the loop and everything that ties it together (features join in through G.on hooks, core/hooks.js)
worlds/hamptons/   the first world: content is data, not code
  world.js         the manifest
  data/            characters, background, roles, places, map, homes, lines, events, relations, shop (see data/SCHEMA.md)
  art/             palette, cast.json (which painted body each person wears), people/ (baked sprites), portraits/ (hand-made overrides), STYLE.md
tools/             build, data check, bake pipeline for people art, previews, Playwright drivers
```

## Interiors

Rooms should be **full, detailed, realistic and expensive** (the owner's bar): several pieces per wall,
rugs under seating and beds, art on every wall, lamps, plants and flowers, things on every surface, and
floors and walls that vary room to room, while keeping clear walking paths from the doors. Seats can face
`'up'`, `'left'` or `'right'` (pews toward an altar, armchairs toward a fire). Big houses have two floors: separate homes sharing a `building`, joined by `links` and a `staircase`
piece ('up' in the hall, 'down' on the landing). Anything that hangs (chandeliers, pendants, fans) is
drawn with its chain to the ceiling; art hangs only on a room's far wall, never over a window or door.
Things should be *usable*, not only looked at: give story pieces `acts` (see data/SCHEMA.md, "things you can do with
objects"), written in the room's own voice. Run `node tools/check-layout.mjs` (blocked doors, unreachable rooms/beds/seats, decor off the wall) and
`node tools/solid.mjs <homeId>` (which tiles furniture blocks). Photograph a home with
`node tools/room-shot.mjs <homeId> out.png [hour] [tag] ["x,y;x,y"]`; the furniture kit is `?home=_kit`.

## Commands

```bash
npm run build                      # dist/hamptons/index.html + art (serve dist/ over http)
npm run check                      # data sanity check: unknown places, missing beds, doors to nowhere
node tools/preview.mjs outdoor x   # dist/preview-outdoor-x.html?zoom=.55 (whole map) or &at=45,20;118,72&zoom=1.18
node tools/portrait-prompts.mjs hamptons > worlds/hamptons/art/portrait-prompts.md
python3 -m http.server 8765        # from the repo root; open /dist/hamptons/#debug for window.__game
node tools/play.mjs <url> <outPrefix> '<json steps>'   # drive the game headless, screenshot
node tools/preview.mjs restyle     # dist/preview-restyle.html?ids=alix,isla&all=1 : every outfit
```

The game must be served over http (canvas reads image pixels for the restyle).

## People art

Only **faces and hair** come from the painted Moors sprites (baked by `tools/bake-people.py` into frames
plus per-pixel label masks: skin, hair, garment, keep). **Bodies and clothes are generated**
(`engine/render/dress.js`) from each outfit's `layers`: tops and necklines, sleeves, skirts at their
hem, trousers, shorts, swimwear, coats, shoes, jewellery, for walking sprites (`drawBody`) and portraits
(`drawBust`). Walking figures are a small rig (proportions by sex in `BODY`, about 7.5 heads; legs, arms, hips and hems
move with the stride), baked into the sheet's cells: 12 walk poses per direction, seated, and holding something (see
engine/README.md, "The sheet"). `node tools/tests/walk.mjs <tag> alix,grant` makes a contact sheet of the walk.
`engine/render/restyle.js` recolours the painted head, clears everything below the neck,
draws the generated body under it, and gives portraits a gentle beauty pass (cheeks, catchlights, gloss).
If an outfit looks wrong, check its `layers` first.

**Alix** wears a baked head: Bel's face with Linnet's long hair in honey gold
(`python3 tools/bake-hair-swap.py Bel Linnet BelGold '#e8c98a'`, source `BelGold` in `art/cast.json`).
Her walking sprite adds long hair (`look.hairLength: 'long'`). Always check her portrait still reads as
the prettiest after any art change.

A hand-made portrait at `worlds/hamptons/art/portraits/<id>.png` replaces the restyled one everywhere.
