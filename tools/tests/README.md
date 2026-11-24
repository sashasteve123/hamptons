# Play-tests (Playwright, headless)

Each script drives the real game in Chromium and prints what happened plus "no errors" or the console errors.
Serve the repo root first (`python3 -m http.server 8765` from the repo root, or `srv.sh`), build with
`node tools/build.mjs hamptons`, then run e.g. `node tools/tests/tour.mjs`.

- `regress.sh`: the main suite (tour, cook, dtest, journey, opts, pay, fps, retina).
- `minds`: the inner voice (every line with its hour and place), Lola and Grant's dinner played through to the bill and goodnight, the morning after, a stood-up plan, then who notices you walking into Ondine, tonight's party, Café Lila (a queue), Dot's at 1 am, the beach and Front Street (screenshots `m-*`).
- `inv`, `dragtest`, `panels`, `stuck`, `home`, `smoke3`: the bag, drag-to-look, panels and keys, unsticking, going home, new systems.
- `walk`, `figures`, `sit`, `faces`: contact sheets of people: the walk cycle, any outfit walking, standing, holding or seated, seated figures, portraits.
- `prof`, `levels`, `gov`, `walkfps`, `pathcmp`: performance tools (profiles, quality levels, the governor, frame pacing while walking, A* check).

The scripts were written in a scratch folder: their `S` constant (where screenshots go) points at
`/tmp/.../scratchpad/`. Change it to any folder you like.
