# Handover: the main chat (manager) for The Hamptons

Written 2026-11-30 by the outgoing manager. Read this, then `notes/ceo.md` (the CEO's rules, standing rules and every taste
verdict so far: your memory), then `CLAUDE.md`, `engine/README.md` and `worlds/hamptons/data/SCHEMA.md` as needed.

## The game
"The Hamptons" (first world of "Three Cities"): a top-down, free-roam life sim in the browser (canvas 2D, no framework),
glossy, romantic and cozy; a gossip-drama cast on the East End, the summer a girl named Sloane vanished. Project:
`/home/user/three-cities`, branch `main`. The CEO plays it and gives taste verdicts.

- Published game: https://claude.ai/artifact/H7G4jQzpKD2ymxwgN4gT3U (public link). **Live: version 46.**
- Private source backup: https://claude.ai/artifact/8vbLvEBcAsPv7csjkfLtUU (version 20, matches game 45).
- Cast bible (source of truth): https://claude.ai/artifact/L8iqd535vuiUFjTSJx1Wqt, a Claude Docs doc. Read only the "Cast bible"
  tab to check facts; the "Hidden truth (designer only)" tab is never shown or hinted beyond the rules in ceo.md.

## Where things stand
- **Live (v46):** everything up to: tidy rooms, families/private lives/the undercurrent, light and blooming gardens, water and
  skies, 16–21 outfits each, invitations ("Invite someone here…", meet me there), years-together relationships, the realism
  graphics pass, natural dialogue, the nonsense clean-up, nature (foraging, fishing, woods, gardens, preserves, 26 crafts, the
  Field book) and the cabin at Cedar Pond, days out (14 activities, 4 trips, daytime calendar), "just friends" / a kind ending /
  a truce, people cheats that stick, play speed 1×/2×/3× and time relativity in Cheats.
- **On main, NOT published, merged before the CEO's new rules, needs the CEO's verdict:** (1) DRIVE: the car lives in Things
  (Sims 3 style), smooth roads, never stuck, traffic keeps right, one car scale, phone controls, the bridges redrawn (square
  decks, no oval pads, no overlapping footbridge); (2) DUTIES: every cast member's obligations (the list the CEO approved) seen in
  play, talked about, with consequences; every venue and shop staffed for its hours. Plan: a check sheet from the real game for
  these two, the CEO's verdict, then the release test, then publish as v47.
- **Two pieces of work paused by the usage limit** (the old workers and their worktrees belonged to the previous container; start
  new workers):
  - **DAYS crowd fixes** (not saved anywhere: redo from scratch). CLEAN's
    `tools/tests/sense.mjs` found nonsense from the DAYS NPC daily roster (Tuck in swimwear at the pharmacy, Silas kayaking in
    swimwear on the grass, Ruth in night things outdoors); it was checking that rosters yield to duties. Sonnet job. Done when sense.mjs is back to 0 FAIL and days.mjs passes.
  - **PURPOSE**, on the GitHub branch `wip/purpose` (not merged, never seen by the CEO): favours people ask, a Today
    list each morning, spontaneous moments, playable jobs (the work as little games, wired into DUTIES' slots). 5 commits on the
    branch (merged with main incl. DUTIES and DRIVE); it was about to run the jobs section of `tools/tests/purpose.mjs`. Needs a
    check sheet and the CEO's verdict. (Rules for it: no pets or animal care, no weddings, no Sloane favours or goals.)
- **GitHub: done 2026-11-30.** https://github.com/sashasteve123/hamptons (`main`, plus `wip/purpose`). Earlier note, for reference: No GitHub account is linked (`gh` has no valid token; list_repos says none linked). The CEO must
  connect GitHub at https://claude.ai/connect-github and create an empty repository, then give its `owner/name`; then attach it
  with the add_repo tool (access "push"), add the remote and push `main` with its history (~100 commits). Author lines per ceo.md.
- **Known rough spots (for a future look pass, Opus):** the cabin reads like a big house, not a log cabin; the rowboat is a flat
  plank from above; Ondine too pale before 10pm; small dark shrubs look like stacked coins; Reggie's painted head (Enoch) has a
  hat painted on; lit windows at 4am; heads in bed sit a little low; golden-hour sea a touch mint at Best quality; the Ocean Road /
  Main Street T-junction can hold a self-driven car a while; firstweek and calmscreen are flaky under machine load.
- **Bible discrepancies reported to the CEO, never decided** (leave as they are unless the CEO rules): Alix and Celeste "friends
  since six" vs their ages; Noor's background vs the Summer Set; Hunter's pool house; Coco/Saskia rooming; Nick in the boathouse
  loft; Diana's pool-house office; Kowalski stepfather vs fiancé; two Ruths; Harper's "1999".

## How releases are done
1. Build and test: `bash notes/release/release-test.sh /tmp/three-cities-release` (takes the machine lock; 1–2 hours). Each test
   prints a line; open the logs for anything not clean.
2. Publish (only on the CEO's yes): Artifact publish of `/home/user/three-cities/dist/_rc/artifact.html` with
   `url: https://claude.ai/artifact/H7G4jQzpKD2ymxwgN4gT3U` and a short `label` ("v47: …").
3. Source backup: `VERSION=47 OUT=/tmp/three-cities-backup node notes/release/backup-gen.mjs`; then list the backup artifact's
   files (`action: list, scope: files` on 8vbL…: a listing counts as having seen them), and publish its `index.html` with
   `url: https://claude.ai/artifact/8vbLvEBcAsPv7csjkfLtUU`, `root: /home/user/three-cities` and a `files` map of only the files
   changed since the snapshot commit printed on the backup page (`git diff --name-only <snapshot> HEAD`; `.md/.py/.sh` as
   `{from, contentType: 'text/plain'}`, `.mjs` as `text/javascript`, others as plain paths).
4. Dev server: `bash tools/tests/srv.sh` (port 8765; dies when the container restarts). Game URL `http://127.0.0.1:8765/dist/hamptons/#debug`
   (window.__game). Static checks: `npm run check`, `node tools/check-layout.mjs`, `node tools/check-outdoor.mjs`, `node tools/check-lines.mjs`.

## Lessons (save the next manager some pain)
- Workers in git worktrees (Agent tool, `isolation: worktree`); each gets its own test port (8811+ were used). Brief them to
  merge main before reporting and keep conflicts additive. Merge with `git merge --no-ff`; resolve additive conflicts by keeping
  both sides.
- The account hits its 5-hour usage limit when 6–7 workers run at once; keep to 2–3 (the CEO's rule now).
- One-line `// comment` added mid-line in minified-style code swallows the rest of the line: it broke the build three times.
  Run `node --input-type=module --check < file.js` after any scripted edit, and the build, before testing.
- Review every Sloane or undercurrent line a worker writes against the Hidden truth's handling rules (gentle, never solved, no
  method beyond what the cast knows, grief not shock); the fresh manager must read that tab itself to judge, never quote it.
- Look at screenshots at full size before merging: workers have missed a grey golden-hour sea, people standing behind dinner
  chairs, and oval bridge pads.

## Status 2026-11-30 (second manager, this container: /home/user/hamptons, symlinked as /home/user/three-cities)
Work lives on GitHub wip branches (cloud sessions, own containers; no machine lock needed there). None merged to main yet.
- wip/bugs-money-modelhouse (session ...QpgH7k3s2th1e6LCE): DONE, checked; awaiting CEO pass. Squash on merge (old PNGs in history).
- wip/hover-highlight (session ...NPNiJnxyeeK2uLAjBt): DONE (rim style B), checked; awaiting CEO pass.
- wip/crowd-fixes (local worker, pushed by manager): DONE, checked; awaiting CEO pass.
- wip/dialogue-chill (session ...NSH92AakLg34rmHHKf): DONE (Shown/Spoken), checked; awaiting CEO pass.
- wip/venue-fixes (session ...NRg49ZkWapyE4pvAdg): DONE, merged crowd-fixes in; checked; goes into the new v47 sheet.
- wip/drive-fixes (session ...NQzCmSzRrWrb8bMktU): sent back (out-of-car into the stream, drawbridge layout, angled oncoming car, fade in view).
- v47 sheet: first one FAILED (scratchpad v47-sheet). Redo from a merge of drive-fixes + venue-fixes once both pass.
- wip/purpose still waits until v47 is out.
- Later 2026-11-30: CEO approved dialogue, money/model house, hover, crowd: merged to main. rc/v47 = main + venue-fixes + drive-fixes.
  v47 sheet #2 (wip/v47-sheet, session ...NQyhFwrCBukD266YJq) FAILED my bar: Isla leaves the barre, staff off their counters, wrong-hour lines,
  towels under the net, car across a lawn, camera/letterbox on phone, cyclists/night beams. Round 2: wip/v47-people (session ...NSkfjwHFuSR8zPB3UN)
  and wip/drive-fixes2 (session ...NQzCmSzRrWrb8bMktU). Then merge both into rc/v47 and make sheet #3.
  wip/reach-people (phone, note replies, override, cheat; session ...NPpyra4NZ8qK79CL8Q): done, shown to CEO, awaiting their yes/no for v47.
