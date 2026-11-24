# Play-tests (Playwright, headless)

Each script drives the real game in Chromium and prints what happened plus "no errors" or the console errors.
Serve the repo root first (`python3 -m http.server 8765` from the repo root, or `srv.sh`), build with
`node tools/build.mjs hamptons`, then run e.g. `node tools/tests/tour.mjs`.

- `regress.sh`: the main suite (tour, cook, dtest, journey, opts, pay, fps, retina).
- `inv`, `dragtest`, `panels`, `stuck`, `home`, `smoke3`: the bag, drag-to-look, panels and keys, unsticking, going home, new systems.
- `walk`, `figures`, `sit`, `sitzoom`, `faces`: contact sheets of people: the walk cycle, any outfit walking, standing, holding or seated, seated figures (`sitzoom`: big, standing for comparison, seated front/side/back on a chair and on the ground), portraits.
- `prof`, `levels`, `gov`, `walkfps`, `pathcmp`, `cpubench`: performance tools (profiles, quality levels, the governor, frame pacing while walking, A* check; `cpubench`: the main thread's CPU per frame at the busy spots and venues, and the longest task after arriving, robust on a shared machine).

The scripts were written in a scratch folder: their `S` constant (where screenshots go) points at
`/tmp/.../scratchpad/`. Change it to any folder you like.
