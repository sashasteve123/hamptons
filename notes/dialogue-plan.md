# Dialogue, shown not spoken: plan (phase 1: plan and sample)

The CEO, 2026-11-30: "i dont like the dialogue. make it more sims 4 style or just more chill. i want my imagination to carry the
dialogue. u can include some personal quotes of theirs, but i dont want to always hear what they are saying".

## The idea

A social action plays out the Sims' way, in one quiet box:

1. **One short line of what happens**, in italics, never in quotes: *You and Celeste talk about last night.* *You make Alix
   laugh, and she swats your arm.* *The joke falls a little flat. Celeste is kind about it.*
2. **An icon over their head** in the world (smile, heart, note for a laugh, dots for a miss, a wave, a frown).
3. **A quiet chip** when how you stand changed: ↑ warmer, ↓ cooler, ♥ a spark, ↓ a chill.
4. **Now and then, a few of their own words** as a quote under the line, in their voice (from their existing lines):
   *Alix smiles and makes room for you.* | “Theo! Come here, you smell like summer.”
5. The menu stays under it, so you keep going (chat, joke, compliment, flirt…), Sims-style. No "▾ more" pages.

What you say is never written out: your compliment, your joke and your answers are left to the imagination.

**How often a quote appears** (data, `world.chill.pace`): 30% of social actions, 35% of hellos (60% on a first meeting, always
when they're hurt), never twice within 40 game minutes with the same person, and only lines of 16 words or fewer. In practice
about one box in four or five carries words. Their questions (TALK's back-and-forth with tones) still happen, at a quarter of
their old rate, as the rare moments when they really say something to you.

**Story moments keep words, lighter**: an arc's dilemma, a lore chapter, a scene, a secret, a note or letter. Those are the
moments that need words; step 5 trims them to one short beat plus a quote, never several pages.

**Settings → Conversations**: "Shown: what happens, a few words now and then" (default) or "Spoken: every word" (the old way,
for anyone who wants it). Every existing line still works in Spoken.

## What happens to the existing lines

- **Kept, as the quote pool.** Nothing is deleted or rewritten. Every voice line (greet, chat, life, compliment, flirt, lore
  asides, duties, kin…) becomes a *candidate quote*: the engine passes the line the old talk would have said, and chill decides
  whether to show it (the chance, the gap, the length). Long lines are simply never quoted in Shown mode.
- **Trimmed only where they're story** (step 5): lore chapters and arc dilemmas, which today run to 3–4 pages, get a shown line
  plus their best short quote. That is a template change in the engine (pick the shortest strong line of a chapter), plus a
  `quote:` field on rare chapters where none is short enough. No per-line rewrites.
- **New words are templates only** (`worlds/hamptons/data/chill.js`): about 60 short shown lines for the acts (hello by stance,
  chat, life, compliment, joke, flirt), topics by place/hour/season and by personality. Everyone shares them, filled with their
  name, pronouns and a topic that fits where you are (the beach: the swell; a restaurant: the menu; morning: the coffee; an
  outdoorsy person: the swim out past the break).

## Architecture (engine stays world-agnostic, content is data)

- `engine/sim/chill.js` (`G.chill`): `on()`, `stance(npc)`, `beat(npc, act, o)`, `snap(npc)`, `show(npc, act, o)`, and one
  `talkMenu` hook (priority -30) that works out the chips as the box opens and quiets a hello: words a feature tacked onto it
  (duties, family, plans) become the quote if short, otherwise wait. A box whose choices are a feature's own question is left alone.
- `engine/ui/ui.js`: the box draws a beat (`p.shown`, `p.quote`, `.chg` chips); a Conversations choice in Settings.
- Call sites pass the old line as `quote` and the outcome as `ok`; if Shown is off they do exactly what they did before.
- Data: `worlds/hamptons/data/chill.js` (acts, topics, likes, life, chips, pace, words). Antibes and Odessa write their own.

## Steps

Each step: a sample from the real game first (the CEO's rule), then the rest. Screenshots at deviceScaleFactor 2, checked at full size.

1. **Shared basics: the shown beat, the box, the setting. (Sample done, this branch.)**
   Hello, Chat, Ask about their life (when no chapter is due), Compliment, Tell a joke (new), and the romance flirt moves, for
   everyone, through `G.chill`. Lore's opinions in Chat become a shown chat with their words as the quote.
   Sample: `notes/shots/dialogue/` (Theo with Alix at the beach; Alix with Celeste by Le Bleu), `before-after-sheet.png`.
   *Done when*: the CEO approves the look and the pace of quotes on the sample.

2. **The rest of the main talk menu.** Gossip (shown: *Celeste leans in and tells you something about the Arden party.* No
   rumour text unless quoted, and no gossip column, ever), Buy them a drink, Ask them to dance, Come along / Part ways, Give a
   gift, Make a plan (the result line), Quarrel… (argue, insult, apologise, truce, throw a drink: shown with a frown or a cross),
   Romance… (walk, hold hands, kiss → fade to black, as now; "are we…?", I love you, end it, just friends).
   Sample: one of each with Alix, at the beach and at a bar.
   *Done when*: every main-menu and sub-menu action shows a beat in Shown mode; `node tools/tests/talk.mjs` and
   `tools/tests/speech.mjs` pass in both modes; nothing in the box pages with "▾ more" except story.

3. **Their questions, Sims-style.** TALK's back-and-forth: their question shown as a beat (*Celeste asks what you make of her
   pearls rule.*, the question itself as the quote), your answer as a tone action (Be warm / Tease / Be honest / Play it cool),
   the answer shown, their reaction as a beat with a quote now and then. Callbacks days later: *Alix remembers what you said
   about the sea.* plus their words.
   Sample: Celeste's pearls question and one callback.
   *Done when*: no answer of yours is written out in Shown mode; the tone choices read as actions.

4. **What features add to a hello.** Duties, family, plans, moods, outfits, rumours about you, the gift they still have,
   last night: each becomes a short shown line from a template per kind (*Alix notices your dress.* *Grant mentions he's at the
   club until six.*) with the old line as the quote candidate, one beat at most per hello (SPEECH's rule, kept).
   Sample: five hellos across five kinds.
   *Done when*: a hello is one shown line, at most one quote, and nothing important is lost (a plan still tells you when).

5. **Story moments, lighter.** Lore chapters (*Alix tells you about the house when she was little, full of people.* + one
   short quote), arc dilemmas (the ask stays in their words, made shorter by choosing the shortest line; your choices become
   actions), town scenes that come to you, nights, friends' inside jokes, venue staff. Hidden truth never shown or hinted;
   Sloane never solved; secrets found, never logged.
   Sample: Alix's chapter and her Anton dilemma (both in `notes/shots/dialogue/after-alix-0-story.png` /
   `after-alix-4-life.png` as they are today: still spoken, 1–4 pages).
   *Done when*: no story box is longer than two short paragraphs; check-lines flags any story line over a length limit.

6. **People talking near you.** The bubbles between other people become emote bubbles (dots, a laugh, a heart) most of the
   time, with a short line only now and then (the same pace as quotes). Telephone calls: a shown line per call.
   Sample: a crowded Le Bleu at lunch, and a call.
   *Done when*: a minute at a party has a few words, not a stream.

7. **Checks and tests.** `check-lines.mjs`: chill templates (placeholders, pronouns, tags), a template for every act, quote
   length. A play-test `tools/tests/chill.mjs` (both modes, every action, a contact sheet). README "Chill" section, SCHEMA entry.
   *Done when*: the tests pass, the CEO passes the final sheet.

## Rules kept

No gossip column. Romance stops at a kiss, then fade to black. The Hidden truth tab is never shown or hinted, Sloane never solved.
People's quotes are their own lines from the bible and their voice data; new text is only the shown templates.

## Rough in the sample (honest)

- "Ask about their life" with a lore chapter due is still the old multi-page story (step 5); the same for Alix's arc
  dilemma on hello (shown as `after-alix-0-story.png`).
- The emote over a head sits a little high; the laugh is the music-note icon (a real laugh icon would be nicer).
- One flirt line says "put her drink down" on the beach with no drink in hand (an old romance line; to filter by `at`).
- The shown templates are a first draft in the East End's voice; the CEO's ear may want them warmer or shorter.
- The test script switched characters mid-run, so the switch's own opening thought was hidden in the shots (it isn't part of talk).
