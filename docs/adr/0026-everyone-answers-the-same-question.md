# 0026. Everyone answers the same question; the room's ages choose it

- **Status:** Proposed
- **Date:** 2026-12-19

## Context
ADR 0008 gave each age band its own question in an "everyone answers" round: the TV showed the oldest band's
question and every other phone showed its own. The owner (2026-12-19): "All players should see the same questions.
Selecting an age should just adjust all questions, not show different ones."

The owner's answers the same day:
- **Pick rule: fit the room, lean young.** Prefer questions whose age range covers every band in the room; when those
  run out, use ones that still suit the youngest player answering, so nobody gets one that's too hard.
- **Per-age adjustments:** keep the points handicap and the speed bonus for Tweens and up, and keep the longer timer
  when Kids or Tweens are playing. No fewer answer choices for the young.
- **Little turns stay** (ADR 0009): a Little player's picture turn on the TV every other round, as now.

The bank is thin for this today. Of the 103 seed questions, only 2 are graded Kids to Grown-ups. The live server also
holds AI-made questions, but nobody has counted them by range.

## Decision
This replaces ADR 0008's "Everyone answers" round. ADR 0008's bands, turn rounds, handicaps and spice cap stand.

**One question a round, for every answering player** (everyone except Little players). The TV shows it, Salty reads it,
and every phone shows the same answers. Phones show "The question is on the TV", as the oldest band's phones do today.

**Which question.** Let Y be the youngest answering band and O the oldest. Each round the rules take, in this order:
1. **Fits everyone:** a question whose range covers Y through O.
2. **Fits the youngest:** a question whose range includes Y, the one whose oldest band is closest to O.
3. Nothing suits Y: the game ends early, like running out today. The adapter refuses to start when it can't fill the
   game this way.

Within a tier: the TV's difficulty setting (Easy, Medium, Hard), then least recently asked, then random, as
`pickForGame` does today. Spice stays a room rule (ADR 0014).

**Chosen each round, not once a game.** The adapter hands the rules one pool of candidates, each carrying its age
range, with enough spares for every band. The rules pick at the start of each round from whoever is seated then. A
younger player who joins mid-game changes the next question, never the one on screen.

**Per age, unchanged from today:**
- Points multiplier by band (Little ×3, Kids ×2, Tweens ×1.5, Teens ×1.2, Grown-ups ×1).
- Speed bonus for Tweens and up only.
- Answer time from the youngest band answering (30 s with Kids, 25 s with Tweens, else 20 s).

**Stats stay honest.** A play is counted in a question's stats only when the player's band is inside the question's range.
A Grown-up getting a Kids-only question right says nothing about how hard it is for Kids. It's still per question, never per
person (ADR 0016). The band isn't stored.

**Content follows.** The generator's default age tick-boxes become "Kids to Grown-ups", and its prompt asks for one
question that works across that whole range. The admin coverage page gets a "fits mixed rooms" row (Kids to Grown-ups
and Tweens to Grown-ups counts), so the gap is visible.

## Consequences
- Easier: one question on the TV, so Salty's reading, the reveal and the fun fact are for everyone. The
  "everyone's got their own question" strip and per-phone prompts go away.
- In a room with a Kid, Grown-ups mostly get Kid-level questions until the wide-range bank is deep. The handicap no
  longer balances different questions; it now rewards the young for the same one. It may need retuning after a playtest.
- The rules need each question's age range (`TQuestion.ageMin/ageMax`), and the state holds one current question in
  place of one per band.
- Questions graded for a single band, such as Grown-ups only, get fewer plays in mixed rooms.

## Alternatives
- **Always pitch at the youngest:** simpler, but it wastes the wide-range questions' fit for older players.
- **Pitch at the middle band:** fairer to Grown-ups, but the youngest can get a question beyond them. The owner chose lean-young.
- **Fewer choices for younger players:** offered, not chosen (2026-12-19).
- **Little players answer the shared question too:** not chosen. Their picture turns stay.

## Open
- **Snake Manor missions** (`packages/games/snakes/src/mission.ts`) also give each band its own question. Same rule
  there? Recommended yes, as a follow-up, since the round table compares mission results.

## Where it lives
`packages/games/trivia/src/server.ts` and `types.ts` (the pick, the state, the views), `apps/server/src/questions.ts`
(`pickForGame`: one pool with age ranges), `apps/server/src/adapters/trivia.ts` (start check, `shown`, Salty's
reading), `apps/server/src/gameRuntime.ts` (stats only in range), `apps/web/src/games/trivia/` (drop the split strip and
per-phone prompt), the generator's defaults, `apps/web/src/admin/` coverage, and tests in `apps/server/test/trivia.test.ts`
and `socket.test.ts`.
