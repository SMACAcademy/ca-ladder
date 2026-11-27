# Phase 2 · M3 MCQ exam rehearsal: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let learners rehearse the two objective papers (Paper 3 Quantitative Aptitude and Paper 4 Business
Economics) the way the exam runs them. The milestone adds:

- mock papers built to the blueprint: 2 hours, a clock that cannot be paused and survives closing the app, a
  question palette with "Mark for review", Skip, −¼ marking, and automatic submission at zero;
- shorter rehearsals: a half paper, an MCQ sprint, and a topic test;
- a result that ends in action: marks by part, chapter and topic, a time-per-question report, a
  negative-marking coach, the marked script, and a "Practise this" link on every weak spot;
- mock history, and an exam readiness meter for all four papers.

It also ships content batches 4 (the first six Economics topics) and 5 (seven middle-weight Accounting topics),
and clears the follow-ups left by M2, the themes, the laptop layout and Keypad Coach.

**Architecture:**
- **Layering:** the same as before: `engine ← generators/content ← learning ← play ← ui`.
- **Blueprint:** a mock is planned by a pure function, `planMock`, from a new blueprint table (`src/content/blueprint.ts`). The table maps every Paper 3 and Paper 4 topic to its exam chapter, and each chapter to a question count. Only topics that are live are drawn from, and the plan states its coverage honestly.
- **Mock state:** a mock is an event-sourced object, like everything else. There are three new event types: `mock_started` (the frozen question list, seed and deadline), `mock_answer` (the latest answer wins) and `mock_submitted`. The clock is a deadline in the started event, not a running timer, so closing the app cannot pause it. Opening the app after the deadline submits the mock at the deadline.
- **Effect on progress:** at submission, each answered question also becomes an ordinary `attempt` event, under the level namespace `mock:<mockId>`. Mastery, mistakes and stats learn from mocks with no special cases. Mock levels, like practice levels, never write a level result, unlock a level or appear in the ladder.

**Tech Stack:** unchanged (Next.js 16 static export, React 19, TS 5.9 strict, Tailwind 4 with the QuantMaster and
Lumen tokens, Dexie 4, Zod 4, Vitest, Playwright for phone, tablet and laptop).

**Spec:**
- [docs/plans/phase-2-plan.md](../../plans/phase-2-plan.md): the M3 row in §4, §2.5 "Exam rehearsal and the score picture", and §3 decisions 3 and 5.
- [docs/content-plan.md](../../content-plan.md): §1.2 exam facts, §3.3 and §3.4 blueprints, §4 house rules, §5.1 and §5.4 topic rows, §7 batches 4 and 5.
- Rulings and follow-ups: [docs/plans/m2-rulings.md](../../plans/m2-rulings.md) ("Follow-ups carried into M3") and [docs/plans/layout-rulings.md](../../plans/layout-rulings.md) ("Follow-ups"). The themes follow-ups are listed in Task 1 below.

**Reference code (the owner's own apps; reuse freely, never copy their content):**
- `scratchpad/ref/accountancy_engine`: AM's written-paper engine, its result screen and paper history.
- `scratchpad/ref/cl_quantmaster`: QM's readiness wording ("indicator, not a prediction").

If the scratchpad is gone, clone `SMACAcademy/accountancy_engine` and `SMACAcademy/cl_quantmaster` read-only.

## Global Constraints

- All earlier Global Constraints still apply:
  - events are append-only;
  - every tunable goes in `CONFIG`;
  - learner text says "paper" and never names a milestone or a source;
  - topic code loads only through `loadTopic`;
  - tokens only, in both skins, light and dark;
  - axe is clean in 4 combinations;
  - one visible "Main" nav;
  - the shell is ≤ 3,000,000 B;
  - no new runtime dependencies.
- **Exam facts** (content plan §1.2, verified 17 Oct 2026; Task 1 re-checks them):
  - Papers 3 and 4: 100 MCQs each, 2 hours, +1 for a right answer, −¼ for a wrong one, 0 for a skip.
  - Pass: at least 40 in every paper and 50% in aggregate in one sitting.
  - The exam pace is **72 seconds a question** (7,200 s / 100).
- **Mock scoring:** net = right − 0.25 × wrong. Skipped, unanswered and timed-out questions count 0. This is the same rule as `summary().netNegative`.
- **Mock questions:** MCQ only, from live topics only. Within one mock, no template is used twice while the chapter still has unused templates.
- **New events:** `mock_started`, `mock_answer`, `mock_submitted`. All three go into the backup zod schema. Every earlier backup must still restore.
- **Mock level ids:** `mock:<mockId>`. `isPracticeLevel` is not changed. Add `isMockLevel`, and make every place that excludes practice levels from ladder progress also exclude mock levels. Tests prove this.
- **Readiness copy:** always shown as a band, with the words "An indicator, not a prediction". It never shows a single exact mark.
- **Content (batches 4 and 5):**
  - The house rules (content plan §4) apply.
  - Paper 4 is MCQ-only in the exam. Every Economics topic has at least **6 `mcq` templates per difficulty**, and at least 70% of its templates are `mcq`.
  - Statutory or policy figures that change, such as rates and limits, come only from the dated facts module (Task 2), never as literals.

## Review Focus

1. **The clock across a closed app:** start a mock, close the tab for longer than the time left, then reopen.
   - The mock is submitted at its deadline, with the answers saved before closing, and the result opens. It never shows negative time.
   - Pinned by `a mock past its deadline submits at the deadline` (Task 4) and e2e `reopening after time is up shows the result` (Task 5).
2. **Two tabs or a double submit:**
   - Submitting twice, or submitting in one tab while the clock ends in another, writes one `mock_submitted` and one set of attempts.
   - Pinned by `submitting twice writes one submission` (Task 4).
3. **A paper with few live topics:**
   - Paper 4 before batch 4 lands has no live topics: the mock hub says so and offers nothing broken.
   - A partial paper offers a "Practice mock", labelled with its question count and chapter coverage, never "Full mock".
   - Pinned by `planMock reports coverage and never pads` (Task 3) and e2e `a paper with no topics offers no mock` (Task 7).
4. **Changing an answer and marking:**
   - Choose an answer, change it, clear it, and mark for review. The palette and the result reflect only the last state.
   - A cleared answer counts as a skip, not a wrong answer.
   - Pinned by `the latest mock_answer wins, and cleared means skipped` (Task 4).
5. **Old data and other features:**
   - A backup from before M3 restores.
   - Mock attempts feed mastery and mistakes, but never pass a ladder level or appear in "Recent activity" as a level.
   - Pinned by a backup round-trip and `mock attempts never touch ladder progress` (Task 4).

---

### Task 1: Follow-ups: test infrastructure, checks and polish

**Files:**
- Create: `scripts/static-server.mjs`, `tests/unit/ui/themeScript.test.ts`
- Modify:
  - `playwright.config.ts` (the static web server command);
  - `package.json` (`check` runs the originality audit);
  - `tests/e2e/helpers.ts` (`atLocalNoon`);
  - the specs that seed date-sensitive events;
  - `src/learning/config.ts` (document the streak repair window);
  - `app/layout.tsx` and `src/ui/theme/useTheme.ts` (theme-color);
  - `app/globals.css` (chosen tile ring);
  - the screens with "Back to …" links;
  - `src/ui/components/typingInto.ts`;
  - `src/ui/play/PlayScreen.tsx` and `src/ui/practice/PracticePlayScreen.tsx` (breadcrumbs on the switch-paper and not-available states);
  - `docs/content-plan.md` §1.2 (re-checked facts).
- Test: `tests/unit/scripts/staticServer.test.ts`, `tests/unit/ui/typingInto.test.ts` (extend), the affected e2e specs.

**Interfaces:**
- Produces:
  - `scripts/static-server.mjs` serves `out/` on a given port. It serves `<dir>/index.html` for `/<dir>/`, uses streaming reads with no file watching, closes every file handle, and returns 404 for missing files.
  - `atLocalNoon(daysAgo: number): number` is in `tests/e2e/helpers.ts`.

- [ ] **Step 1: Write failing tests.**
  - `staticServer.test.ts`:
    - It serves `index.html` for `/` and `/numpad/`, returns 404 for `/nope/`, and returns `content-type` `text/html` and `application/javascript` correctly.
    - 2,000 sequential requests leave no open handles. Assert `process.getActiveResourcesInfo()` shows no growth of `FSReqCallback` or `FileHandle`.
  - `themeScript.test.ts` (jsdom):
    - With `fl-skin=lumen` and `fl-theme=dark`, `data-skin` is lumen and `data-theme` is dark.
    - With empty storage and a dark media query, `data-skin` is quantmaster and `data-theme` is dark.
    - Storage that throws leaves the defaults and raises no exception.
  - `typingInto`: date, time, datetime-local, month and week inputs count as typing.
- [ ] **Step 2: Implement.**
  - **Static server:** `playwright.config.ts` uses `node scripts/static-server.mjs out ${PORT}` instead of `npx serve`. Remove the `serve` devDependency if nothing else uses it.
  - **Audit in check:** `npm run check` also runs `npm run audit:originality`, without `--require-denylist`, so CI keeps its own required run.
  - **Seeding at noon:** e2e specs that seed events "N days ago" use `atLocalNoon`, so that runs across midnight cannot shift streak or week assertions.
  - **Streak config:** the `CONFIG.streak` doc comment says a repair window opens on the first qualifying day back.
  - **theme-color:** `<meta name="theme-color">` follows the chosen skin and theme, updated by `ThemeProvider`. Use these values:

    | Skin | Light | Dark |
    |---|---|---|
    | QuantMaster | `#f6f7fb` | `#0a0e1a` |
    | Lumen | `#f4f6fb` | `#070b17` |

    The manifest keeps QuantMaster light.
  - **Chosen paper tile:** it keeps its inset ring on hover and focus, so `.fl-card-chosen` wins over `.fl-card-interactive:hover`.
  - **Back links:** the "Back to …" links are `lg:hidden` wherever breadcrumbs show. Update the laptop e2e tests that clicked them to use the breadcrumb instead.
  - **Breadcrumbs on two more states:** the switch-paper and not-available states get breadcrumbs and the reading column.
- [ ] **Step 3: Re-check the exam facts.**
  - Check the current ICAI Foundation scheme online: Papers 3 and 4 have 100 MCQs, 2 hours and −¼; the pass rule; the calculator rule.
  - Record the date and source organisation in content plan §1.2.
  - If anything differs, stop and report. Do not build the mock to stale numbers.
- [ ] **Step 4: Run** the unit tests, then `npm run check`, then the full dev e2e and the static e2e on all three projects (`--workers=2`). The static run must pass in one go, with no EMFILE. Expected: all green.
- [ ] **Step 5: Commit** `chore: robust static test server, audit in check, noon-seeded e2e, theme-color and layout follow-ups`.

### Task 2: Author platform: Economics course, dated facts, statistics engine and M2 learning follow-ups

**Files:**
- Create: `src/content/facts.ts`, `src/engine/stats/` (`frequency.ts`, `averages.ts`, `dispersion.ts`, `index.ts`), `src/content/E/.gitkeep`, `src/generators/E/.gitkeep`
- Modify:
  - `src/learning/marathon.ts` (skip semantics, as ruled below);
  - `src/ui/practice/daily/*` (edge cases);
  - `src/ui/topic/ConceptMap*` (focus swap);
  - `public/sw` or `src/sw/sw.template.js` (cache a topic page reached by client navigation);
  - `docs/authoring-questions.md`;
  - `docs/briefs/author-brief.md`;
  - `docs/briefs/examiner-brief.md`.
- Test: `tests/unit/content/facts.test.ts`, `tests/unit/engine/stats.test.ts`, `tests/unit/learning/marathon.test.ts` (extend), `tests/unit/learning/daily.test.ts` (extend), `tests/e2e/offline.spec.ts` (extend)

**Interfaces:**
- Produces:
  - `fact(id: FactId, on: string /* 'YYYY-MM-DD' */): FactValue`. It throws for an unknown id, and for a date before the first entry's `from`.
  - `FACTS: Record<FactId, { label: string; unit: string; entries: { from: string; value: number }[] }>`, seeded with:
    - `smallCompanyPaidUpMaxCrore`: 2 from 2014-04-01, 4 from 2022-09-15, 10 from 2025-12-01;
    - `smallCompanyTurnoverMaxCrore`: 20 from 2014-04-01, 40 from 2022-09-15, 100 from 2025-12-01.

    The author of the first topic that needs another fact adds it, with a test.
  - Statistics engine:
    - `frequencyTable(values: number[], classes: {lo: number; hi: number}[]): {lo, hi, f, cf}[]`
    - `meanGrouped(rows): number`
    - `medianGrouped(rows): number`
    - `modeGrouped(rows): number`
    - `geometricMean(xs): number`
    - `harmonicMean(xs): number`
    - `variance(xs, population = true): number`
    - `standardDeviation(xs, population = true): number`
    - `quartile(xs, q: 1 | 2 | 3): number`
    - `interpolate(rows, target: number): number`

    All are pure. Results are rounded only by callers.

- [ ] **Step 1: Write failing tests.**
  - `facts`:
    - `fact('smallCompanyPaidUpMaxCrore', '2026-01-10')` gives 10.
    - On `'2025-11-30'` it gives 4.
    - An unknown id throws.
    - Entries are in ascending date order.
  - `stats`: hand-worked values:
    - grouped mean, median and mode for a 5-class table;
    - GM of [2, 8] is 4;
    - HM of [2, 6] is 3;
    - population variance of [2, 4, 4, 4, 5, 5, 7, 9] is 4;
    - Q1 and Q3 of a 9-item list.
  - Marathon:
    - A skip or timeout counts as a miss for difficulty, but **not** for concept weight. Ruling for the M2 follow-up: unanswered is not evidence of weakness in an idea.
    - `nextMarathonBatch` runs dry cleanly.
    - Query parsing round-trips.
    - "New best run" is detected.
  - Daily:
    - A challenge topic with no allowed kinds falls back to the next topic.
    - A mission with fewer than two hard ideas fills from medium.
    - When the mission's card step cannot load, it names the topic.
  - Offline e2e: open a topic page only by client navigation, go offline, then do a full load of that URL, and it renders.
- [ ] **Step 2: Implement.**
  - **Concept map:** load the topic chunk without swapping the focused element.
  - **A09 marathon tests:** derive their counts from the pack instead of literals.
  - **Briefs:** add Economics rules to `docs/briefs/author-brief.md` (Global Constraints: MCQ share and minimums, and facts only from `fact()`). Add the statistics engine and the facts module to "Shared files you use but do not edit" in `docs/authoring-questions.md`.
- [ ] **Step 3: Run** the unit tests, the touched e2e on all projects, and `npm run check`.
- [ ] **Step 4: Commit** `feat(platform): dated facts, statistics engine, Economics course folders and M2 learning follow-ups`.

**Content batches 4 and 5 may start as soon as Task 2 is merged into the branch** (see the end of this plan).

### Task 3: Blueprint and the mock planner

**Files:**
- Create: `src/content/blueprint.ts`, `src/learning/mock.ts`
- Test: `tests/unit/content/blueprint.test.ts`, `tests/unit/learning/mock.test.ts`

**Interfaces:**
- Consumes: `examWeight` (`src/content/examWeight.ts`), `LoadedTopic` and the template APIs used by `src/learning/practice.ts`, `weightedIndex`, `CONFIG`.
- Produces:
  - `type MockKind = 'full' | 'half' | 'sprint' | 'topic'`
  - `interface BlueprintChapter { id: string; title: string; part?: 'A' | 'B' | 'C'; questions: number; topicIds: readonly string[] }`
  - `BLUEPRINT: Record<'Q' | 'E', readonly BlueprintChapter[]>`
  - `interface MockPlan { kind: MockKind; courseId: 'Q' | 'E'; questionIds: string[]; durationMs: number; byChapter: { chapterId: string; planned: number; drawn: number }[]; coverage: { chaptersLive: number; chaptersTotal: number }; isFull: boolean }`
  - `planMock(input: { kind: MockKind; courseId: 'Q' | 'E'; topicId?: string; liveTopics: readonly LoadedTopic[]; seed: string }): MockPlan`

The blueprint question counts are pinned:

**Paper 3** uses the May 2025 actual figures (content plan §3.3), which sum exactly to 40 + 20 + 40:

| Part | Chapter | Questions |
|---|---|---|
| A | A1 Ratio, proportion, indices, logarithms | 6 |
| A | A2 Equations | 2 |
| A | A3 Linear inequalities | 2 |
| A | A4 Mathematics of finance | 14 |
| A | A5 Permutations and combinations | 4 |
| A | A6 Sequence and series | 4 |
| A | A7 Sets, relations, functions, limits and continuity | 4 |
| A | A8 Differential and integral calculus | 4 |
| B | B1 Number series, coding-decoding, odd man out | 5 |
| B | B2 Direction tests | 4 |
| B | B3 Seating arrangements | 6 |
| B | B4 Blood relations | 5 |
| C | C1 Statistical description of data and sampling | 9 |
| C | C2 Measures of central tendency and dispersion | 10 |
| C | C3 Probability | 7 |
| C | C4 Theoretical distributions | 4 |
| C | C5 Correlation and regression | 5 |
| C | C6 Index numbers | 5 |

**Paper 4** uses the midpoints of content plan §3.4, rounded to 100 by largest remainder:

| Chapter | Questions |
|---|---|
| 1 Nature and scope; basic problems and price mechanism | 5 |
| 2 Demand and supply (incl. consumer behaviour) | 18 |
| 3 Production and cost | 9 |
| 4 Price determination in different markets | 11 |
| 5 Business cycles | 5 |
| 6 Determination of national income | 11 |
| 7 Public finance | 14 |
| 8 Money market | 11 |
| 9 International trade | 12 |
| 10 Indian economy | 4 |

The midpoints sum to 98. Largest remainder rounds to 100, and the six .5 ties are broken in chapter order: chapters
2, 5, 6, 8 and 9 round up, and chapter 10 stays at 4. The test pins the result. The
implementer maps every Q and E topic id to exactly one chapter, reading each topic's unit in content plan §5.3 and §5.4.

- [ ] **Step 1: Write failing tests.**
  - `blueprint.test.ts`:
    - Paper 3 sums to 100, with parts of 40, 20 and 40.
    - Paper 4 sums to 100, and its counts equal the table above.
    - Every Q and E topic in `SYLLABUS` appears in exactly one chapter.
    - No chapter lists a topic from the other paper.
  - `mock.test.ts`:
    - **Full mock.** `full` on a paper whose every chapter has a live topic gives 100 MCQ ids, `durationMs` of 7,200,000, `isFull` true, and `byChapter` matching the blueprint.
    - **Partial paper.** With only some chapters live:
      - the count is the sum of the live chapters' blueprint counts;
      - `isFull` is false;
      - `durationMs` is 72,000 × count;
      - `coverage` is correct;
      - missing chapters are never padded from other chapters (`planMock reports coverage and never pads`).
    - **Half paper.** `half` gives each chapter's count halved, rounded by largest remainder to a total of 50 (or half of the partial total), and 72 s a question.
    - **Sprint.** `sprint` gives 20 questions over live chapters, weighted by blueprint count, at 72 s each.
    - **Topic test.** `topic` gives 15 questions from `topicId` only, at 72 s each.
    - **No repeats.** No template is repeated while its chapter has unused templates. With the same seed, the plan is identical.
    - **Difficulty mix.** Within each chapter the mix is 30% easy, 50% medium and 20% complex, rounded by largest remainder. When a difficulty runs short, it falls back to the nearest one.
    - **Empty paper.** A paper with no live topics gives `questionIds: []` and `coverage.chaptersLive` of 0.
- [ ] **Step 2: Run** the tests and expect them to fail.
- [ ] **Step 3: Implement.** Pure functions only. Pick topics within a chapter by `examWeight`, then templates by difficulty, using the seeded RNG the practice planners use.
- [ ] **Step 4: Run** the tests and `npm run check`.
- [ ] **Step 5: Commit** `feat(mock): exam blueprint for Papers 3 and 4 and the mock planner`.

### Task 4: Mock events, the deadline clock and submission

**Files:**
- Modify:
  - `src/storage/types.ts` (event types);
  - `src/storage/backup.ts` (schema);
  - `src/learning/practiceId.ts` (`mockLevelId` and `isMockLevel`);
  - `src/learning/progress.ts` and `src/learning/stats.ts` (exclude mock levels from ladder progress; activity shows mocks as "Mock paper");
  - `src/ui/progress/activityLabel.ts`.
- Create: `src/learning/mockState.ts`, `src/ui/store/mockActions.ts`
- Test: `tests/unit/learning/mockState.test.ts`, `tests/unit/storage/backup.test.ts` (extend), `tests/unit/learning/progress.test.ts` (extend)

**Interfaces:**
- Consumes: `MockPlan` (Task 3); the existing `eventsForAttempt` and `mark` from `src/play/session.ts`.
- Produces:
  - Payloads:
    - `mock_started: { mockId: string; kind: MockKind; courseId: 'Q' | 'E'; topicId?: string; seed: string; questionIds: string[]; startedAt: number; deadline: number; isFull: boolean }`
    - `mock_answer: { mockId: string; questionId: string; option: string | null; marked: boolean; msSpent: number }`. `option: null` means cleared, and `msSpent` is cumulative for that question.
    - `mock_submitted: { mockId: string; reason: 'submit' | 'time'; at: number }`
  - `interface MockState { started: MockStartedPayload; answers: Record<string, { option: string | null; marked: boolean; msSpent: number }>; submitted: { reason: 'submit' | 'time'; at: number } | null }`
  - `mockStates(events: readonly StoredEvent[]): MockState[]`, newest first.
  - `openMock(events, courseId): MockState | null` returns the unsubmitted mock for a paper, if any. There is at most one per paper.
  - `remainingMs(state: MockState, now: number): number`, clamped at 0 or above.
  - `interface MockResult { right: number; wrong: number; skipped: number; net: number; byChapter: {...}[]; byTopic: {...}[]; perQuestion: { questionId: string; correct: boolean | null; option: string | null; msSpent: number; marked: boolean; topicId: string; chapterId: string }[] }`
  - `mockResult(state: MockState, questions: Question[]): MockResult`
  - In `mockActions.ts`:
    - `startMock(store, learner, plan): Promise<string /* mockId */>`
    - `answerMock(store, learner, mockId, change): Promise<void>`
    - `submitMock(store, learner, mockId, reason): Promise<void>` writes `mock_submitted` and then one `attempt` event per answered question, plus its xp, in one transaction. It is idempotent: it does nothing if a submission already exists in the stored log.
    - `settleExpiredMocks(store, learner, now): Promise<void>` submits with reason `'time'` at `deadline` for any open mock past its deadline. It is called on store open and on `visibilitychange`.

- [ ] **Step 1: Write failing tests.**
  - `mockState.test.ts`:
    - **`the latest mock_answer wins, and cleared means skipped`:** answer B, then C, then null, with marked true. The state is `{ option: null, marked: true }`, and in the result the question is skipped, not wrong.
    - **Scoring:** 60 right, 20 wrong and 20 skipped gives a net of 55.
    - **`a mock past its deadline submits at the deadline`:** `settleExpiredMocks` with `now` = deadline + 1 h writes one `mock_submitted` with `at` = deadline and reason `'time'`. Attempts are written only for the answered questions.
    - **`submitting twice writes one submission`:** two calls to `submitMock`, or a submit followed by `settleExpiredMocks`, give exactly one `mock_submitted` and one attempt per answered question.
    - **`remainingMs`:** never negative.
    - **`openMock`:** returns null once the mock is submitted.
  - `progress.test.ts`: **`mock attempts never touch ladder progress`.** Mock attempts move concept mastery and open mistakes for wrong answers, but no level is passed and no level appears in `levels`.
  - `backup.test.ts`:
    - A backup with all three mock events round-trips.
    - A backup from before M3 restores.
    - A `mock_answer` with an unknown `mockId` is ignored by `mockStates`, and the backup does not throw.
- [ ] **Step 2: Run** the tests and expect them to fail.
- [ ] **Step 3: Implement.**
  - A mock's attempt events use `levelId` `mock:<mockId>`, `sessionId` = `mockId`, and `ms` = `msSpent`.
  - XP for mock answers follows the normal per-answer rules. A mock earns no bonus XP.
- [ ] **Step 4: Run** the tests, then `npm run check`.
- [ ] **Step 5: Commit** `feat(mock): mock events, deadline clock and idempotent submission`.

### Task 5: Mock player

**Files:**
- Create: `app/mock/run/page.tsx`, `src/ui/mock/MockPlayer.tsx`, `src/ui/mock/QuestionPalette.tsx`, `src/ui/mock/MockClock.tsx`, `src/ui/mock/SubmitSheet.tsx`
- Modify: `src/ui/routes.ts` (`mockRun(mockId)`, `mockResult(mockId)`, `mocks`)
- Test: `tests/e2e/mock.spec.ts`

**Interfaces:**
- Consumes: Tasks 3 and 4. It also uses the existing question renderers for MCQ in `src/ui/question/`, used read-only, without immediate feedback.
- Produces:
  - Routes: `routes.mocks` is `/mock/`, `routes.mockRun(id)` is `/mock/run/?id=<id>`, and `routes.mockResult(id)` is `/mock/result/?id=<id>`.

**Behaviour:**
- **Questions:** one question at a time, with options A to D. There is **no feedback** until submission.
  - **Buttons:** Previous, Next, "Mark for review" (a toggle) and "Clear answer".
  - **Keys:**
    - A, B, C, D or 1, 2, 3, 4 choose an option;
    - M marks for review;
    - ← and → move between questions;
    - P opens the palette;
    - S opens submit.
    - Keys are ignored while typing, using `typingInto`.
- **Palette:** shows every question number with its state, in words as well as colour:
  - "Not visited";
  - "Seen";
  - "Answered";
  - "Marked";
  - "Answered and marked".

  It has filters for Marked and Unanswered, and opens as a side panel at `lg` and a sheet on phones.
- **Clock:** shows the time left, read from `deadline − now`. It is never paused: Escape and switching tabs do not stop it.
  - At 10 minutes and at 1 minute it gives a polite announcement and a visual change.
  - At 0 it submits with reason `'time'` and opens the result.
- **Saving:** every answer change writes `mock_answer`, debounced to 400 ms per question. Time on a question is added when it is left or the page is hidden.
- **Submit sheet:** shows counts of answered, marked and unanswered questions, and a warning in words when marked or unanswered questions remain. It has two choices: "Submit paper" and "Back to the paper".
- **Leaving:**
  - Leaving the page (Home, sidebar) is allowed. The mock stays open, and the hub offers "Resume: N min left".
  - A `beforeunload` prompt only while unsaved changes are pending.
- **Layout:**
  - Reading column of about 760 px for the question.
  - The palette panel sits to the right at `lg`.
  - Phone layout keeps the clock visible as a sticky bar.
- **Breadcrumb:** "Mock papers › <paper> › <kind>".
- **Accessibility:**
  - Options are radios.
  - The palette is a grid of buttons with full accessible names: "Question 12, answered, marked for review".
  - The clock is not a live region except at the announcements above.

- [ ] **Step 1: Write the failing e2e `tests/e2e/mock.spec.ts`.** Seed a learner with live Q topics, and use a short sprint plan so runs are fast. Tests:
  - **`answering, changing, clearing and marking show in the palette`:** after each step, the palette's names match.
  - **`keys drive the paper`:** A chooses, → moves, M marks, P opens the palette.
  - **`the clock does not stop when the tab is hidden`:** emulate `visibilitychange` with Playwright's clock, advance 5 min, and the time left drops by 5 min.
  - **`time running out submits`:** advance past the deadline and the result opens with reason "Time up".
  - **`reopening after time is up shows the result`:**
    1. Start.
    2. Answer 2.
    3. Close the page.
    4. Advance the clock past the deadline.
    5. Open `/`.
    6. Assert that the mock history shows it submitted at the deadline with those 2 answers.
  - **`submit asks first when questions are unanswered`:** the warning text is shown, and "Back to the paper" returns.
  - **Axe:** clean in 4 combinations at 1280 and 390, with no horizontal scroll at 320.
- [ ] **Step 2: Run** and expect failures.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `mock.spec` on phone, tablet and laptop, and the static project for the reopen test. Then `npm run check`.
- [ ] **Step 5: Commit** `feat(mock): exam-style mock player with palette, mark for review and a clock that cannot pause`.

### Task 6: Mock result, negative-marking coach and time report

**Files:**
- Create: `app/mock/result/page.tsx`, `src/ui/mock/MockResult.tsx`, `src/ui/mock/NegativeCoach.tsx`, `src/ui/mock/TimeReport.tsx`, `src/ui/mock/MarkedScript.tsx`, `src/learning/negativeCoach.ts`
- Test: `tests/unit/learning/negativeCoach.test.ts`, `tests/e2e/mock.spec.ts` (extend)

**Interfaces:**
- Consumes: `mockResult` (Task 4), `BLUEPRINT` (Task 3), `routes.practicePlay` with modes `topic` and `concept`.
- Produces:
  - `interface CoachAdvice { netGainFromMarked: number; markedAnswered: number; markedRight: number; markedAccuracy: number | null; breakEven: 0.2; advice: 'keep-guessing' | 'skip-more' | 'not-enough-data' }`
  - `coachAdvice(results: readonly MockResult[]): CoachAdvice`. It looks at the last up to 5 mock results, pooled. Answers marked for review are treated as the learner's "not sure" answers.

The break-even rule: with four options and −¼ marking, a not-sure answer gains marks on average when the chance it is
right is above 20%. Expected value is p − (1 − p)/4, which is above 0 when p > 0.2. The advice depends on how many
marked answers there are and how accurate they were:

| Marked answers | Accuracy on them | Advice |
|---|---|---|
| fewer than 10 | any | `not-enough-data` |
| 10 or more | at least 0.2 | `keep-guessing` |
| 10 or more | below 0.2 | `skip-more` |

- [ ] **Step 1: Write failing tests.**
  - `negativeCoach.test.ts`:
    - 12 marked answers with 2 right gives accuracy 0.167, advice `skip-more`, and a net gain from marked of 2 − 10 × 0.25 = −0.5.
    - 12 marked with 4 right gives `keep-guessing`.
    - 6 marked gives `not-enough-data`.
    - The arithmetic of `breakEven` is pinned.
  - e2e:
    - **Headline:** after a seeded sprint, the result shows the net score with its parts ("12 right, 4 wrong (−1), 4 skipped: 11 of 20").
    - **Paper pass line:** for a full or practice mock, the result shows the 40-mark pass line.
    - **Marks by part and chapter:** for Paper 3 the parts are A, B and C.
    - **"Practise this":** the weakest 3 chapters each have a "Practise this" link to `routes.practicePlay('topic', <weakest topic in chapter>)`.
    - **Time report:** seconds per question by chapter against 72 s, with the slowest two flagged in words.
    - **Coach:** the coach card shows the advice text.
    - **Marked script:** every question with the learner's answer, the right answer, why, and the time spent. A filter shows only wrong or only marked questions.
    - **Mistakes:** opened from the wrong mock answers and visible on `/mistakes/`.
- [ ] **Step 2: Implement.**
  - Coach copy:

    | Advice | Text |
    |---|---|
    | `keep-guessing` | "Your not-sure answers are right often enough to gain marks: keep answering them." |
    | `skip-more` | "Your not-sure answers are costing marks: skip a question unless you can rule out at least two options." |
    | `not-enough-data` | "Mark the questions you are unsure of. After a few papers this card will tell you whether to answer or skip them." |

    These rules come from the break-even maths above, not from opinion.
- [ ] **Step 3: Run** the tests on all projects, then `npm run check`.
- [ ] **Step 4: Commit** `feat(mock): result with marks by chapter, time report, negative-marking coach and marked script`.

### Task 7: Mock hub, history and navigation

**Files:**
- Create: `app/mock/page.tsx`, `src/ui/mock/MockHub.tsx`, `src/ui/mock/MockHistory.tsx`
- Modify:
  - `src/ui/shell/Sidebar.tsx`: add "Mock papers" in the Practise group, after Practice and before Smart practice;
  - `src/ui/practice/PracticeHub.tsx` (a tile);
  - `src/ui/shell/paletteItems.ts`;
  - `src/ui/progress/ProgressScreen.tsx` (a mock history section);
  - the e2e order lists in `shell.spec.ts` and `focus.spec.ts`.
- Test: `tests/e2e/mock.spec.ts` (extend), `tests/unit/ui/paletteItems.test.ts` (extend)

**Interfaces:**
- Consumes: `planMock`, `openMock`, `mockStates` and `mockResult`.

**Behaviour:**
- **Hub (`/mock/`):**
  - **Paper choice:** a choice of Paper 3 or Paper 4. Papers 1 and 2 say "Written-paper mocks come later" and offer no action.
  - **Coverage line:** "N of M chapters ready". Live is the default view.
  - **Four rehearsal cards:**
    - **Full paper**, or **Practice paper (N questions)** when the paper is partial, at 2 hours or 72 s a question;
    - **Half paper**;
    - **MCQ sprint** (20 questions, 24 minutes);
    - **Topic test** (choose a live topic; 15 questions, 18 minutes).
  - **Before starting:** each card shows its rules ("−¼ for each wrong answer; skipped questions score 0; the clock cannot be paused").
  - **Open mock:** an open mock shows "Resume: N min left" instead.
  - **No live topics:** a paper with none shows "No topics of this paper are ready yet" and nothing to start (`a paper with no topics offers no mock`).
- **History:** past mocks, newest first, with date, kind, net score, out-of, accuracy and time used. Each opens its result. A small trend chart of net percentage over the last 10 is drawn with inline SVG and follows the dataviz rules: accessible label and no colour-only meaning.
- **Navigation:**
  - **Sidebar link:** named "Mock papers".
  - **Practice hub tile:** "Mock papers", with the description "Exam-style papers for Papers 3 and 4: the real clock, −¼ marking, and a result that tells you what to practise."
  - **"Go to…" items:** "Mock papers", plus one per paper ("Paper 3 mock", "Paper 4 mock").
  - **Progress page:** gains "Mock papers" (history and trend).

- [ ] **Step 1: Write the failing e2e tests:**
  - hub cards and coverage for a seeded learner;
  - resume of an open mock;
  - the empty paper;
  - history and its trend chart's accessible name;
  - the sidebar order;
  - the hub tile;
  - the palette item;
  - axe in 4 combinations;
  - no horizontal scroll at 320.
- [ ] **Step 2: Implement.**
- [ ] **Step 3: Run** the full dev e2e on all three projects (`--workers=2`), then `npm run check`.
- [ ] **Step 4: Commit** `feat(mock): mock hub, history and links from the sidebar, Practice and Go to`.

### Task 8: Exam readiness meter

**Files:**
- Create: `src/learning/readiness.ts`, `src/ui/readiness/ReadinessMeter.tsx`
- Modify: `src/ui/home/HomeScreen.tsx` (a readiness row under "Your papers"), `src/ui/progress/ProgressScreen.tsx`
- Test: `tests/unit/learning/readiness.test.ts`, `tests/e2e/home.spec.ts` and `tests/e2e/progress.spec.ts` (extend)

**Interfaces:**
- Consumes: `topicMastery`, `examWeight`, `BLUEPRINT`, `mockStates` and `mockResult`, and `progressByCourse`.
- Produces:
  - `interface Readiness { courseId: CourseId; low: number; high: number; coverage: number /* 0–1 share of the paper's marks that is live */; lastMock: { net: number; outOf: number; at: number } | null; status: 'below' | 'borderline' | 'on-track' }`
  - `readiness(courseId, progress, liveTopicIds, events, now): Readiness`

**Rules:**
- **Projection:** for each topic, its paper weight multiplied by its mastery, where a topic that is not live counts 0. For Papers 3 and 4 the weight comes from the blueprint chapter share. For Papers 1 and 2 it comes from `examWeight`, normalised to 100.
- **Band:** `low` = max(0, projection − 8) and `high` = min(100, projection + 8).
- **Recent mock:** a full or practice mock in the last 21 days moves the centre: 60% mock percentage, 40% projection.
- **Status:**

  | Status | Rule |
  |---|---|
  | `below` | `high` < 40 |
  | `borderline` | `low` < 40 ≤ `high` |
  | `on-track` | `low` ≥ 40 |

  The 50% aggregate rule is shown as a note on Progress, and is not part of any paper's status.

- [ ] **Step 1: Write failing tests.**
  - All mastery 0 gives a band of 0–8 and `below`.
  - All live and mastery 0.6 gives 52–68 and `on-track`.
  - Coverage 0.3 shows the coverage share. Topics that are not live count 0, so they pull the band down. Assert it.
  - A recent mock blends in, and a mock older than 21 days does not.
  - The `status` boundaries are pinned at exactly 40.
  - e2e:
    - Home shows four readiness bands with status in words ("Below the pass line", "Close to the pass line", "On track") and the line "An indicator, not a prediction".
    - Progress shows the same with coverage.
    - Axe is clean in 4 combinations.
- [ ] **Step 2: Implement.** The bar shows the band as a range, not a point. Colour comes from tokens plus the status words.
- [ ] **Step 3: Run** the tests on all projects, then `npm run check`.
- [ ] **Step 4: Commit** `feat(readiness): exam readiness band for every paper on Home and Progress`.

### Task 9: Keypad Coach follow-ups

**Files:**
- Modify: `public/numpad/index.html` (split), `scripts/build-sw.mjs` (only if the split needs the files in the shell), `tests/e2e/numpad.spec.ts`
- Create: `public/numpad/app.js`, `public/numpad/app.css`

- [ ] **Step 1: Split the file.** Split Keypad Coach's inline script and style into `app.js` and `app.css`, loaded with relative URLs. Keep a 200 KB cap on each file and a 400 KB cap in total. Confirm all three files are in the service-worker shell.
- [ ] **Step 2: Calculator rule.** Re-check the calculator rule from Task 1 Step 3, and update the help text if anything changed.
- [ ] **Step 3: Practice from the mock result.** For a Paper 3 mock, add one line to the result's time report: "Slow on calculations? Practise on Calculator practice", linking to `/numpad/` with a full page load.
- [ ] **Step 4: Run** `numpad.spec` on all projects and the static offline check, then `npm run check`.
- [ ] **Step 5: Commit** `chore(numpad): split Keypad Coach into page, script and style; link from the Paper 3 time report`.

### Task 10: Docs, full check, final review, deploy

- [ ] **README:**
  - Mock papers (the kinds, the clock and the rules), the result, the coach and the time report.
  - The readiness meter.
  - Economics topics live.
- [ ] **Authoring guide:** `docs/authoring-questions.md` gains a "Mock papers draw only `mcq` templates" note and the Economics minimums.
- [ ] **Phase 2 plan:** update the status in `docs/plans/phase-2-plan.md`.
- [ ] **Rulings file:** write `docs/plans/m3-rulings.md` from the ledger.
- [ ] **Full check:** run `npm run check:full` and the static e2e on all projects, then the originality audit with `--require-denylist`.
- [ ] **Final review:** a whole-branch review on the most capable model, then one fix wave and one re-review.
- [ ] **Deploy:** with the owner's go-ahead, merge to `main` and push (this deploys).
- [ ] **Live check:** on a wide and a narrow screen, start a sprint, submit, read the result, and check the readiness meter on Home.

---

### Content batches 4 and 5 (parallel, one topic per author; each examined independently)

They start after Task 2 lands on the branch. They run alongside Tasks 3 to 9, because authors touch only their own
topic files.

**Batch 4 (Paper 4, the first Economics topics; content plan §5.4):**

| Id | Topic | Generators |
|---|---|---|
| E03 | Demand and elasticity | 35, numeric-heavy |
| E15 | Fiscal functions and market failure | 25 |
| E16 | Budget, public debt and fiscal policy | 30 |
| E13 | National income accounting | 35 |
| E14 | Keynesian determination of national income | 35 |
| E18 | Money supply and monetary policy | 30 |

- At least 6 `mcq` templates per difficulty, and at least 70% of templates `mcq`, because Paper 4 is MCQ-only in the exam.
- Numeric ideas, such as elasticity, multiplier, deficits and the money multiplier, are asked as MCQs whose wrong options are exact named slips, as on Paper 3.
- Policy rates and instruments are taught as mechanisms. Any current figure comes from `fact()` with its effective date, or is left out.
- Diagram-reading arrives in M4. Until then, curves are described in words or tables.

**Batch 5 (Paper 1, middle-weight Accounting; content plan §5.1):**

| Id | Topic |
|---|---|
| A13 | Financial statements of not-for-profit organisations |
| A14 | Accounts from incomplete records |
| A20 | Company accounts: issue, forfeiture and re-issue of shares |
| A01 | Meaning and scope; concepts, principles and conventions |
| A02 | Capital and revenue; contingents; policies; standards |
| A10 | Bills of exchange and promissory notes |
| A08 | Inventories |

They use the same kinds as batch 1. Theory topics (A01, A02) need at least 15 templates and 15 cards. Numerical
topics need at least 30 templates.

**Process, the same as batches 1 to 3:**
- **Briefs:** authors follow `docs/briefs/author-brief.md`, and examiners follow `docs/briefs/examiner-brief.md`.
- **Worktrees:** each author works in its own worktree and owns only `src/generators/<C>/<id>*.ts`, `src/content/<C>/<id>.pack.ts` and `tests/unit/content/<id>*.test.ts`.
- **Generated files:** authors commit only their content-hash pins. `src/generated/*` and `public/outline.json` are regenerated once at merge.
- **Merge:** the controller runs `npm run audit:originality -- --require-denylist` at merge.
- **Pacing:** at most 3 authors and 1 examiner at a time (master plan §6).

---

## Decisions for the owner (defaults used unless changed)

1. **Partial papers:** while a paper is not fully written, the mock is a "Practice paper": only the chapters that are ready, at the same 72 seconds a question, labelled with its coverage. "Full paper" appears only when every chapter has a live topic. The alternative, a full 100-question paper drawn from fewer chapters, would misrepresent the exam.
2. **Mock kinds:**
   - Full or practice paper (100 questions, 2 hours);
   - half paper (50, 1 hour);
   - MCQ sprint (20, 24 minutes);
   - topic test (15, 18 minutes).
3. **No feedback during a mock:** answers can be changed until submission, as in the exam. Answers are marked only on the result.
4. **"Not sure" equals "Mark for review":** the negative-marking coach learns from the questions the learner marks for review. There is no separate confidence button, which keeps the paper close to the real one.
5. **Readiness band:** ±8 marks around the projection. A full or practice mock from the last 21 days counts for 60%. Status is judged against the 40-mark pass line per paper.
6. **Marathon skip rule** (M2 follow-up): a skip or timeout counts as a miss for difficulty, but not for concept weakness.
7. **Batch 4 Economics:** at least 70% MCQ, and at least 6 MCQ templates per difficulty, because Paper 4 is MCQ-only. Current policy figures appear only through the dated facts module.
8. **Mock papers in the sidebar:** placed right after Practice in the Practise group. Home is unchanged apart from the readiness row.
