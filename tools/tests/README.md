# Play-tests (Playwright, headless)

Each script drives the real game in Chromium and prints what happened plus "no errors" or the console errors.
Serve the repo root first (`python3 -m http.server 8765` from the repo root, or `srv.sh`), build with
`node tools/build.mjs hamptons`, then run e.g. `node tools/tests/tour.mjs`.

- `regress.sh`: the main suite (tour, cook, dtest, journey, opts, pay, fps, retina).
- `inv`, `dragtest`, `panels`, `stuck`, `home`, `smoke3`: the bag, drag-to-look, panels and keys, unsticking, going home, new systems.
- `lore`: their stories told day by day as closeness rises (in order, once, one a day), What do you think of…, a background life, a memory while playing someone.
- `walk`, `figures`, `sit`, `faces`: contact sheets of people: the walk cycle, any outfit walking, standing, holding or seated, seated figures, portraits.
- `prof`, `levels`, `gov`, `walkfps`, `pathcmp`: performance tools (profiles, quality levels, the governor, frame pacing while walking, A* check).

The scripts were written in a scratch folder: their `S` constant (where screenshots go) points at
`/tmp/.../scratchpad/`. Change it to any folder you like.
