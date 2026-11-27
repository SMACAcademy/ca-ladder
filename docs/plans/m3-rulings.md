# Phase 2 · M3 rulings

Decisions made while building milestone M3 (MCQ exam rehearsal) on branch `m3-mcq-rehearsal`, 24–25 October
2026, distilled for later authors and implementers. Each says the rule, why, and where it applies. Plan:
[2026-10-24-m3-mcq-exam-rehearsal.md](../superpowers/plans/2026-10-24-m3-mcq-exam-rehearsal.md).

## Settled defaults (the owner's decisions)

The owner approved the plan with its defaults on 24 October 2026. They stand unless the owner changes them.

1. **Partial papers.** While a paper is not fully written, its mock is a "Practice paper (N questions)": only the
   chapters that are ready, at the exam's 72 seconds a question, labelled with its coverage. "Full paper" appears
   only when every chapter has a live topic. A full 100-question paper drawn from fewer chapters would misrepresent
   the exam.
2. **Mock kinds.** Full or practice paper (100 questions, 2 hours), half paper (50, 1 hour), MCQ sprint (20, 24
   minutes) and topic test (15, 18 minutes). The sprint replaces the "25 in 30 minutes" of the phase 2 plan §2.3.
3. **No feedback during a mock.** Answers can be changed until hand-in, as in the exam, and are marked only on the
   result.
4. **"Not sure" is "Mark for review".** The negative-marking coach learns from the questions the learner marks for
   review. There is no separate confidence button, which keeps the paper close to the real one.
5. **Readiness band.** ±8 marks around the projection. A full or practice mock from the last 21 days counts for
   60%. Status is judged against the 40-mark pass line of each paper.
6. **A practice paper moves readiness only from 30 questions** (`CONFIG.readiness.minMockQuestions`, R24). A
   smaller paper is too small a sample to carry 60% of the band.
7. **The coach uses only mocks of the same paper** (R21). Guessing behaves differently on Paper 3 and Paper 4.
8. **Marathon skips** (an M2 follow-up). A skip or timeout counts as a miss for difficulty, but not for concept
   weakness: an unanswered question is not evidence of a weak idea.
9. **Economics content.** At least 70% of a topic's templates `mcq` and at least 6 `mcq` templates per difficulty,
   because Paper 4 is MCQ-only. Current policy figures appear only through the dated facts module.
10. **Navigation.** "Mock papers" sits right after Practice in the sidebar's Practise group. Home is unchanged apart
    from the readiness row.

## Mock papers

- **Planner** (R9; `src/learning/mock.ts`, `src/content/blueprint.ts`, `CONFIG.mock`).
  - Chapter ids are `A1`…`C6` on Paper 3 and `ch1`…`ch10` on Paper 4.
  - `byChapter` lists every chapter, with `planned: 0` when it has no live topic.
  - Quotas use largest remainder, pinned to the blueprint table. An odd partial total halves rounding up.
  - When a difficulty runs short, medium falls back to easy, then complex.
  - A sprint picks each question's chapter by a draw weighted by blueprint counts.
  - Why: the plan is a pure function of its inputs, so the same seed always rebuilds the same paper.
- **Events and hand-in** (R13, R14; `src/learning/mockState.ts`, `src/ui/store/mockActions.ts`).
  - The plan carries its seed and topic id, so a stored mock can be rebuilt.
  - Attempts are dated at hand-in. A late hand-in is recorded as reason `'time'` at the deadline.
  - Mock answers earn the normal per-answer XP (daily goal and mistake-fixed included) and no bonus.
  - A topic that fails to load blocks hand-in; the next call retries.
  - `startMock` returns the open mock of that paper instead of starting a second.
  - Storage owns the kind union, and marking compares options, so the layering holds.
  - The mock clock never goes back (a device clock set backwards cannot add time), and a second hand-in of the
    same mock, from another tab, is dropped when the log is read.
  - Why: one hand-in and one set of attempts per mock, however many tabs or reloads.
- **Player** (R17, R19; `src/ui/mock/`).
  - Across tabs, the later write wins for an option or a mark the learner changed. A save that carries only time
    leaves the option and the mark out, and `answerMock` keeps the stored ones (read inside the mock lock), so a
    tab that only viewed a question never clears an answer chosen in another tab (final review).
  - The store settles expired mocks on open, as the fallback when a load fails. `settleExpiredMocks` is the source
    of truth; the store's pre-check only decides whether to load the mock code.
  - The time of the last stint counts at time-up: a stint begun by the deadline and ended after it is dated at the
    deadline (`stintMadeAt`). A stint begun after the deadline is not kept.
  - The clock warning times and the save delay are `CONFIG.mock.clockWarnMs` and `saveDelayMs`.
  - A clock warning is never colour alone: the icon changes too, to a triangle at 10 minutes and an alert circle at
    1 minute. An icon, not a text label, keeps the bar within 320 px.
  - Arrow keys move focus between options and never change the answer.
  - Focus moves to the result after hand-in, and an answer saved in the last second before time-up still counts.
  - `/mock/` counts as Practice in the bottom tab bar.
  - The test-mode bridge (`__fl.startMock`, `__fl.mockAnswerKey`) stays, for fast e2e runs; it never ships.
- **Result** (R21; `src/ui/mock/MockResult.tsx`, `src/learning/negativeCoach.ts`).
  - The pass line is judged on the scored questions.
  - The time report flags only chapters slower than 72 seconds a question. When none is slower it says "All
    chapters within the 72-second pace", and when no question was opened it says so instead.
  - The marked script uses `content-visibility: auto`, because a full paper has 100 cards.
- **Hub and history** (R22; `src/ui/mock/MockHub.tsx`, `MockHistory.tsx`).
  - Coverage comes from the outline and the blueprint, so the hub loads no topic code. A unit test pins its agreement
    with `planMock`.
  - History loads topic code lazily, on `/mock/` and `/progress/` only.
  - Only "Mock papers" carries `aria-current` on `/mock/*`: one current link. "One `aria-current`" applies to
    navigation links. The breadcrumb's `aria-current="page"` and the question palette's `aria-current="step"`
    (`QuestionPalette.tsx`) are distinct uses and are allowed alongside it.

## Readiness

R23, R24; `src/learning/readiness.ts`, `src/ui/readiness/ReadinessMeter.tsx`.

- Live topics come from the outline as `{ id, concepts }`, so Home loads no topic code.
- The mock's net mark is worked out from its hand-in attempts.
- Home and Progress both show the band blended with the recent mock.
- **Known gap:** a mock's out-of is all its questions (recent activity's `passed`, set only for a full or practice
  paper, uses the same out-of). If a question's template changed between start and hand-in,
  the result leaves it out as "unavailable" while readiness counts it as a skip. This is rare and lowers the
  percentage only slightly. It is the price of not loading topic code on Home.

## Content and authoring

- **Tests read live topics from the outline** (R2, R20). Mock, readiness and catalogue tests derive topics with
  helpers such as `outlineTopicIds`, or pick the first syllabus topic absent from the catalogue, never a literal count
  or topic id. Why: content batches merge mid-milestone.
- **Merges happen between tasks** (R3). Never merge while an implementer runs e2e. At each merge the controller
  unions the content-hash pins, regenerates the catalogue and runs the originality audit with the denylist.
- **The facts module is unioned at merge** (R7, R15). Parallel authors may add entries to `src/content/facts.ts` and
  `tests/unit/content/facts.test.ts`, which are merged by hand like hash pins.
- **No literal statutory figures** (R6). A changing limit, threshold or rate comes from `fact()`, with the date it
  took effect. L19's small-company limits were moved to `fact()` under this rule.
- **Shared generator modules** (R10, R12, R16). Paper 3 and Paper 4 option builders live in
  `src/generators/shared/objective.ts`, and Accounts body helpers in `src/generators/shared/accountsBody.ts`. Import
  them; never copy them into a topic.
- **No economics engine yet** (R11). E13 and E14 keep their identity helpers topic-local. An `src/engine/economics`
  module waits until more Economics topics need it.
- **Daily** (R5). The daily challenge follows the full paper's day order, the same for everyone. When the paper has
  fewer than two hard ideas, the mission fills from medium, and from easy when medium is short too.

## Platform and tests

- **Shell budget** (R18, R25). The shell must stay at or under 3,000,000 B. It was 2,814,650 B at the end of M3 and 2,818,853 B after the final review fix wave.
  Keep route pages lean and load result and hub sections dynamically. The pre-paint `theme-color` costs about 19 KB
  and is accepted. Every review checks the budget.
- **Theme colour** (R4, R25). The layout writes the `theme-color` metas, and the inline theme script adds one for
  the first paint. All three are kept in sync with the chosen look.
- **Checks** (R4). `npm run check` runs the originality audit with `--denylist-optional`, so a machine without the
  denylist can still check. CI keeps its required run with the denylist.
- **Test tooling** (R4). The theme script is tested in `node:vm` (no jsdom dependency), and the static server's leak
  test counts file opens and closes.
- **Back links** (R4). The player keeps "Back to …" for topic and mistakes practice runs, because no breadcrumb leads
  there.
- **Keypad Coach** (R25). ESLint ignores `public/numpad/**`, a standalone page kept byte-identical. The calculator
  rule was re-checked on secondary sources; the primary was recorded on 24 October 2026.

## Open follow-ups

- **Content: A08.** Add count adjustments for goods on approval, goods in transit and consignment stock.
- **Content: L19.** The classify templates' "Other facts" column does not say "not governed by a special Act".
- Some e2e seeds given in minutes or hours ago are not anchored at noon, so a run just after midnight can still
  flake.
- The static test server has no symlink guard. It serves only Next's export in tests.
- `loadChallengeTopics` loads topics one at a time, so offline it could fail on a topic it would not use.
- The mock planner's largest remainder could in theory overshoot, which integer inputs never reach. The
  `examWeight || 1` fallback and the medium fallback have no direct test.
- The player does not bound `madeAt` by the clock at write time. This is accepted under the self-test trust model.
- **Hub starts are heavy** (M4, final review). Starting a full, half or sprint paper from the hub loads every live
  topic of the paper to plan it. That is slow on a low-end phone, and offline it needs the paper downloaded. A
  plan from the outline and blueprint, loading only the chosen topics, would lighten it.
- **The mock clock ratchets** (M6, final review). `mockClock` never goes below the latest event time in the log, so
  one event stamped far in the future (a device clock set forward, then back) moves its base for good. Papers
  started after it are timed from that base. This is accepted under the self-test trust model.
- A tab that only viewed a question still shows its own copy of the answers: a choice made in another tab shows
  there only after a reload, though it is kept and counts at hand-in.
