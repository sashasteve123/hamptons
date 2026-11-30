# Dialogue, shown not spoken: the record

The CEO, 2026-11-30: "i dont like the dialogue. make it more sims 4 style or just more chill. i want my imagination to carry the
dialogue. u can include some personal quotes of theirs, but i dont want to always hear what they are saying". Then: "id just do
it all at once. no need for samples first", and "be smart, logical, double check stuff, make sure it makes sense".

Done in one go, on templates and shared basics (no per-line rewrites). Engine: `engine/sim/chill.js` (`G.chill`), the talk box
in `engine/ui/ui.js`; content: `worlds/hamptons/data/chill.js`. How it works: engine/README.md, "Conversations shown, not spoken".

## What the player sees

- **Every social action is shown, not spoken**: one short italic line of what happens (*You make Alix laugh, and she swats
  your arm.* *Celeste checks nobody is listening, then tells you about Theo.*), an icon over their head, a chip if how you stand
  changed (↑ warmer, ♥ a spark, ↓ cooler). Your own words are never written out.
- **Their own words now and then**: a quote under the line, in their voice. 30% of actions and 35% of hellos, never twice
  within 40 game minutes with the same person, 16 words at most. In practice about one box in four or five has words.
- **Their questions** come less often (a quarter of the old rate). When one comes it is in their words, and you answer with a
  tone, as an action: Answer warmly / Tease her / Be honest / Play it cool. How it landed is shown.
- **Story moments keep words, in one page**: a chapter of their life is *Alix tells you a story from long ago* + its one best
  short line; Mention Sloane always quotes them (never solved); a dilemma or a scene that comes to you is one quote, two pages
  of their words at most, never "▾ more".
- **People talking near you** are mostly icons over their heads (dots, a smile, a laugh); words a quarter of the time.
- **Your words are never written out**, menus included: every choice that was your sentence is a short action. Dilemmas and
  summers' openers carry their own label in data ("Cover for her", "Refuse to lie for her", "Ask about the sawdust"); anything
  else by one rule (a request: "Ask her to drive you past it"; a question: "Ask why"; a short line as reported speech: "Say
  you'd have danced with her"). Spoken mode keeps every sentence.
- **Feature boxes** (a dilemma on hello, a scene that comes to you): one shown line and one short quote, never pages.
- **Other features' word bubbles** (staff, pastimes, places) are icons two times in three; scenes, secrets and choices keep words.
- **Settings → Conversations**: Shown (default) or Spoken: every word (exactly the old way).

## What happened to the existing lines

Kept, all of them, as the quote pool. Each call site passes the line the old talk would have said; chill shows it only if it is
speech (not narration), short and its turn. Narration lines that already described an action (the walk, the secret meeting, the
dance, the flirt moves' land/miss) are now the shown line itself. New text: 136 short shown templates and 15 topics, shared by everyone.

## Steps (all done)

1. Shared basics: the beat, the box, the chip, the setting, the quote pace.
2. The whole talk menu and its sub-menus: chat, life, compliment, Tell a joke (new), gossip, talking about someone, a drink, a
   dance, come along / part ways, a gift, plans (asked, and the outing after), quarrels (argue, insult, apologise, truce, a
   thrown drink), romance (flirts, walk, hands, I love you, a secret meeting, a kiss then the fade, a date, just friends, ending
   it), Mention Sloane.
3. Their questions (TALK): the question as the quote, tones as actions, the landing shown, callbacks shown.
4. What features add to a hello: becomes the quote if short, or waits (one beat per hello, as before).
5. Story moments: lore chapters, and every other feature's box through one generic rule (narration → the shown line, their words
   → one quote of two pages at most, your words left out).
6. Other people's small talk: icons, words now and then.
7. Checks: `check-lines.mjs` section 6; play-tests `tools/tests/chill-sweep.mjs` (every action, five pairs, both modes) and
   `tools/tests/chill.mjs`.

Rules kept: no gossip column (gossip is shown as *who it's about*, never a column or log); romance stops at a kiss, then fade to
black; the Hidden truth is never shown or hinted; Sloane never solved.
