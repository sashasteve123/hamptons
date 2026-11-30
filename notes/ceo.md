# CEO rules, verdicts and taste: the manager's memory

Kept by the manager (main chat). Dated, in the CEO's own words where given. Apply every standing rule everywhere, from the day it was given.

## How we work (given 2026-11-30)
- The CEO gives taste verdicts and big decisions; the manager runs all work through workers, and brings only finished pieces,
  verdicts to give, and real decisions. No status updates, half-done work, or questions the manager can answer.
- Models: Opus for art, visual design, anything judged by eye, hard design calls. Sonnet for engine, logic, wiring, data, tools,
  baking, commits, measuring. Haiku for purely mechanical chores. Set the model when starting each worker.
- At most 2–3 workers at once. Never two heavy machine jobs at once (bakes, headless browser runs, big renders): the lock file
  `notes/machine.lock` (create it with your name before a run, wait if it exists, delete it right after).
- A worker past ~400 messages, or a new phase: stops at a clean point and writes a handover note in `notes/`; a fresh worker
  starts from it.
- Plan first for any big phase (numbered steps, each with a sample and a "done when"); the CEO approves the plan.
- Sample before bulk. Templates and shared basics first; per-item work only for rare, tiny overrides. Never the super hard way.
- The worker makes a check sheet from the real game, crops and walks every frame. The manager checks it again at full size
  (things on the ground, people on seats, hands meeting what they touch, nothing cut off or hanging from nothing, labels and
  menus pointing at the right thing, an undo really showing the undone state). Only passing sheets go to the CEO.
- Nothing is committed without the CEO's pass; the worker then commits its own files and hunks only, the message quoting the
  verdict. Publish only on the CEO's yes.
- Shared files: commit one after another; stage HEAD plus only your own hunks (`git hash-object -w` + `git update-index --cacheinfo`).
  Never commit other workers' uncommitted changes, scratch shots, logs or results.
- One check sheet per verdict; one summary per finished piece. Plain words, short; say honestly what's rough.

## Standing rules (from earlier in the project)
- The cast bible (https://claude.ai/artifact/L8iqd535vuiUFjTSJx1Wqt) is the source of truth. Its Hidden truth tab is never shown,
  quoted or stated in game. Sloane is never solved. Secrets are found, never logged.
- No pets (and no animals in care). Alix is the prettiest (look.glow). Romance stops at a kiss, then fade to black. No marriages,
  weddings or proposals (authored engagements like Charlie/Bianca stay facts).
- Real money; the cheats can override it. The engine stays world-agnostic; content is data.
- "Truly prioritize making it beauty / no need to rush." Always ask: does this make sense? is this logical?
- Never edit /home/user/_src. The CEO's email is private and never goes to outside services.
- Git author `Three Cities <three-cities@users.noreply.github.com>`, messages ending with the Co-Authored-By and Claude-Session lines.

## Taste verdicts and decisions (most recent first)
- 2026-11-30: "Yes": the phone, note replies, override and cheat go into v47.
- 2026-11-30: on calling people over: "I can override tho and make them come regardless" (an Insist choice plus a cheat).
- 2026-11-30: "Approve" (dialogue, money + model house, hover highlight, crowd fixes: merged to main for v47).
- 2026-11-30: "I can't reply to notes, if I ask someone to join me somewhere it sends a note I'd rather a better way to reach them so they can come right away".
- 2026-11-30 (standing): "be smart, logical, double check stuff, make sure it makes sense". Brief every worker with it.
- 2026-11-30: "id just do it all at once. no need for samples first" (said of the dialogue and hover-highlight work: build it whole,
  show the finished result; overrides "sample before bulk" for these).
- 2026-11-30: "the white square that i hover that selects any item in the room is overwhelming and the area is too wide".
- 2026-11-30: dialogue: "i dont like the dialogue. make it more sims 4 style or just more chill. i want my imagination to carry the
  dialogue. u can include some personal quotes of theirs, but i dont want to always hear what they are saying".
- 2026-11-30: bugs: "fix alixs money sent her money in notes but her bank stayed the same"; "model house isnt showing up as a workplace".
- 2026-11-30: "u can create new work sessions for all of these" (separate cloud sessions allowed for new work, beyond the 2–3 local workers).
- 2026-11-30: v47 plan (driving + duties check sheet, then release test, then publish; crowd fixes alongside): "yes to all".
- 2026-11-29: "i want the car to be like sims 3 where its just in ur inventory".
- 2026-11-29: duties plan: "looks good" (Alix kept light, as the bible's exception; Saskia's beach-bar shifts OK).
- 2026-11-29: "alix and these people have been in the same circle for years. relationships should reflect that. they shouldnt just be aquintances."
- 2026-11-29: "let me be able to end things with people… let there be an option to just be friends without beef".
- 2026-11-29: loves outdoor life: gathering, fishing, gardens, forests, foraging; "live off the land"; arts and crafts from things found; a big cozy cabin in the woods by a pond ("very serene and when you want to get away from it all").
- 2026-11-29: days: all of outdoor activities, day trips, daytime events, pampering; and favours, playable jobs, daily goals, spontaneous moments.
- 2026-11-28: "make sure everyone has a job or something to do".
- 2026-11-28: "clean the game from things that are nonsensical and add more realistic graphics on top. take ur time".
