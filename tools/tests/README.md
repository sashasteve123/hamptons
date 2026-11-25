# Play-tests (Playwright, headless)

Each script drives the real game in Chromium and prints what happened plus "no errors" or the console errors.
Serve the repo root first (`python3 -m http.server 8765` from the repo root, or `srv.sh`), build with
`node tools/build.mjs hamptons`, then run e.g. `node tools/tests/tour.mjs`.

- `regress.sh`: the main suite (tour, cook, dtest, journey, opts, pay, fps, retina).
- `nights` (`PORT=8765 OUT=dir node tools/tests/nights.mjs [polo|regatta|auction|white|fourth|friends]`): every big summer night at its hour, dressed for it, doing the things there (a hat, the divots, the hat contest; crewing and watching the regatta, the pier; a paddle, a seat, bidding on lots; the champagne tower and the photographer; a picnic spot, a blanket guest, the fireworks), and a friendship from hello to best friends (lunch, getting ready, a night in, borrowing, a dawn swim, the joke coming back, hurt and making up); screenshots `n-*`.
- `firstweek` (`PORT=8765 OUT=dir node tools/tests/firstweek.mjs`): a brand-new game (it starts on the Monday of the summer week; photographs the opening and the arrival, `fw-*`), fast-forwarded through the first week: the post as it comes, one at a time on the first afternoon (Celeste's walk on the beach, the Benefit's card and invitation, the whisper, Theo's regatta card), who's going with whom, and every set piece at its hour with you there; fails if the Benefit, regatta, polo, club dance, the Fourth, the White Party or Labor Day doesn't happen in week one or has no invitation first.
- `minds`: the inner voice (every line with its hour and place), Lola and Grant's dinner played through to the bill and goodnight, the morning after, a stood-up plan, then who notices you walking into Ondine, tonight's party, Café Lila (a queue), Dot's at 1 am, the beach and Front Street (screenshots `m-*`).
- `inv`, `dragtest`, `panels`, `stuck`, `home`, `smoke3`: the bag, drag-to-look, panels and keys, unsticking, going home, new systems.
- `lore`: their stories told day by day as closeness rises (in order, once, one a day), What do you think of…, a background life, a memory while playing someone.
- `arcs` (`[port]`): their own summers fast-forwarded and driven to different endings (helped, tempted, told on), dilemmas in the talk and staged as scenes and what comes back days later, the reputation in words and the People panel line (screenshots `arcs-*`); `arcs-props`: photographs the things their summers leave about (`props-*`).
- `ease`: the Now card, who's this (hover and a long press), money sense, notices by priority, the map's one-tap sheet and usual places, the route on the ground; desktop and phone (`node tools/tests/ease.mjs [port] [outDir]`).
- `calmscreen` (`node tools/tests/calmscreen.mjs [port] [outDir] [tag]`): the calm screen. The cards whisper while you walk, one text at the top at a time, the chip lets routine news go; a crowded night (bubbles take turns and never overlap, a strangers' scene plays in place, a scene with someone sweet on you takes the camera); tap a seat, follow someone who walks off, right-click a person or a bed; quick skips that stop early (for the plan, for a note) and run to the end (an hour, until morning); phones 390x844 and 430x932 with touch (bottom sheets, swipe to close, the thumb stick, a long press). Screenshots `<tag>-*`; an old build gets the screenshots only.
- `lives`: their own lives: fast-forwards a few days and logs what the cast did without you (plans, rows, making up, a kiss,
  feelings before and after, what the town can overhear, rumours, what they said), walks in on some of it (screenshots), the
  Now card, moods in a room (sunglasses, head down, arms folded, glances), someone avoiding someone, and the kind words
  (`node tools/tests/lives.mjs [days]`). `moodsheet`: each mood standing, in profile, seated and as a portrait; `moodfaces`: every core face (and a few more) calm and in a mood, side by side (`node tools/tests/moodfaces.mjs tag hungover core`). `seatsheet`:
  seated people in real rooms drawn as the game draws them (chairs, a sofa, Café Lila, Ondine's tables), bigger. `seatscan`: every place's sit spot and every venue seat, and what it sits on (prints any on the bare floor).
- `walk`, `figures`, `sit`, `sitzoom`, `faces`: contact sheets of people: the walk cycle, any outfit walking, standing, holding or seated, seated figures (`sitzoom`: big, standing for comparison, seated front/side/back on a chair and on the ground), portraits.
- `prof`, `levels`, `gov`, `walkfps`, `pathcmp`, `cpubench`: performance tools (profiles, quality levels, the governor, frame pacing while walking, A* check; `cpubench`: the main thread's CPU per frame at the busy spots and venues, and the longest task after arriving, robust on a shared machine).

The scripts were written in a scratch folder: their `S` constant (where screenshots go) points at
`/tmp/.../scratchpad/`. Change it to any folder you like.
