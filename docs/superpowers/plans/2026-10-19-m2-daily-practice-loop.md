# Phase 2 · M2 Daily practice loop: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give learners a daily routine that wins marks:
- smart practice weighted by exam marks;
- an adaptive marathon with a −¼ negative-marking mode for Papers 3 and 4;
- a daily mission and a daily challenge;
- one "recommended next" step on Home;
- a forgiving streak, a weekly XP chart and ranks;
- a printable quick sheet per topic;
- a one-tap "what went wrong?" tag after a miss.

It also clears the M1 follow-ups and ships content batches 2 (QA) and 3 (Laws).

**Architecture:**
- **Layering:** the same as M1 (`engine ← generators/content ← learning ← play ← ui`).
- **New practice modes:** each plugs into the M1 practice infrastructure: a planner in `src/learning/`, a `case` in `src/ui/practice/practiceTarget.ts`, and a tile on the hub. They use the `practice:<mode>:<scope>` level namespace, so a practice set never writes a level result, never unlocks a level and is never resumable (R1/R2).
- **Marathon:** it needs an open-ended session, so the session reducer gains an `append` action. The run asks the planner for the next question as the learner reaches the end of those made.
- **New state:** streak freezes, best runs, daily bonuses and tags are all *derived from the event log*, like everything else in `deriveProgress`. Only the tag needs a new event type. The bonuses need two new xp reasons.

**Tech Stack:** unchanged (Next.js 16 static export, React 19, TS 5.9 strict, Tailwind 4, Dexie 4, Zod 4, Vitest 5, Playwright 1.64).

**Spec:** [docs/plans/phase-2-plan.md](../../plans/phase-2-plan.md) (M2 row; sections 2.2–2.4, 2.6, 2.7); content rules [docs/content-plan.md](../../content-plan.md) §3–§5, §7; M1 rulings R1–R27 and follow-ups in `.superpowers/sdd/2026-10-19-m1-foundations/progress.md` (local); Phase 1 rulings [docs/plans/phase-1-rulings.md](../../plans/phase-1-rulings.md).

**Reference code (the owner's own apps; reuse freely):** `scratchpad/ref/accountancy_engine` (AM: `src/learning/marathon.ts`, `marathonSubtopics.ts`, `practice.ts` smart/mission/challenge, `recommend.ts`, `gamification.ts`, `config.ts`) and `scratchpad/ref/cl_quantmaster` (QM: `src/app/config.js` streak rules, ranks). If the scratchpad is gone, clone `SMACAcademy/accountancy_engine` and `SMACAcademy/cl_quantmaster` read-only into a scratch folder. Port the logic, adapt it to this codebase's types and names, and never copy their content.

## Global Constraints

- All M1 Global Constraints still apply.
- Practice modes become `topic | fresh | concept | mistakes | smart | marathon | mission | challenge` (`src/learning/practiceId.ts`).
- Events stay append-only.
  - New: the event type `mistake_tagged`, and the xp reasons `mission_bonus` and `challenge_bonus`. All are added to the backup zod schema; Phase 1 and M1 backups must still restore.
- A "day" is `dayKey(ts, tz)` from `src/learning/progress.ts` (the learner's local calendar day).
- Daily bonuses are paid at most once per learner, per paper, per day. The session writer decides from the stored log just before the write, as it does for `mistake_fixed`.
- Negative marking is +1 for a right MCQ, −0.25 for a wrong one, and 0 for a skip or timeout (the same as `summary().netNegative`). It is offered only for Papers Q and E.
- Every new tunable goes in `CONFIG` (`src/learning/config.ts`).
- Learner text says "paper" (R27). It never names a milestone (R21) and never refers to any source.
- Pages that need topic code load it only through `loadTopic`, for only the topics they need. They never import topic modules eagerly (the T4 build guard checks this).

## Review Focus

1. **Bonus paid twice:** finishing the mission twice in a day, or once more after midnight, pays one bonus per day: the day of the session's last attempt.
   - Pinned by `mission bonus is paid once per paper per day` (Task 5).
2. **Long absence and the streak:** ten days away with two freezes breaks the streak. Freezes cover only as many missed days as are held, and the streak is never negative.
   - Pinned by `freezes cover only the days they can` (Task 6).
3. **Marathon with nothing to serve:** a negative-marking run on a scope with no MCQ templates, or a fixed difficulty the scope lacks.
   - The picker disables the choice with visible text, and a run that runs dry ends on its result screen.
   - Pinned by `marathon ends cleanly when nothing is left` and e2e `negative mode needs MCQs` (Tasks 3 and 4).
4. **Daily challenge identity and offline:**
   - Two learners on the same paper and day get the same questions.
   - Offline with a chosen topic not on the device, the learner sees the not-on-device message, never a hang.
   - Pinned by `two learners get the same challenge` and `challenge offline names the missing topic` (Task 5).
5. **Old data:** a backup without the new event type or xp reasons restores. A `mistake_tagged` for a question that is no longer open is ignored.
   - Pinned by `tag on a closed mistake is ignored` and a backup round-trip (Task 8).

---

### Task 1: M1 follow-ups for scale and hygiene

**Files:**
- `tests/unit/content/catalogueFresh.test.ts`.
- `src/learning/practice.ts` (`practiceCounts` from outline counts), `src/ui/practice/PracticeHub.tsx`.
- `src/ui/store/StoreProvider.tsx` (`useProgressByCourse`).
- `src/learning/mastery.ts` (partial credit).
- `scripts/catalogue.ts` and `src/content/types.ts` (outline concept titles), `src/ui/topic/ConceptMap.tsx`.
- `src/generators/A/A18.reconstitution.ts`.
- `src/generators/A/partnership.shared.ts` (shared text helpers).

**Changes:**
1. **Catalogue freshness:** `catalogue is fresh` runs `generateCatalogue` into a temp folder and deep-equals `outline.json` and the topic list with the committed ones.
2. **Cards count without topic code:**
   ```ts
   export function cardsDueFromOutline(progress: Progress, startedTopics: readonly { id: string; counts: { cards: number } }[], now: number): number;
   ```
   It returns min(`CONFIG.cards.newPerSession`, cards never reviewed in those topics) + reviewed cards due. The hub uses it, so no chunk loads just to count. Test `cards due counts without loading topics` agrees with `dueCards` on A09.
3. **`useProgressByCourse`:** derive each paper only from its own events (slice by `courseId` once per snapshot), and memoise per paper on that slice's last id. Test that switching to another paper does not re-derive the unchanged ones (spy).
4. **Partial credit counts toward mastery:**
   - Rename the parameter to `applyAttempt(m, { credit, difficulty, hintsUsed })` with `credit = score / maxScore`.
   - The gain is `gain × hintFactor × (1 − m/200) × credit`; the penalty is `wrongPenalty × (1 − credit)`.
   - Update every caller.
   - Tests: `80 % on a format gains 80 % of a full gain and loses 20 % of a full penalty`; `full and zero credit behave as before`.
5. **Concept map without the topic chunk:**
   - The outline carries `concepts: { id, title }[]` (replacing `conceptIds`, R15). Update its readers (`src/ui/catalogue/catalogueData.ts`, `src/ui/practice/practiceTarget.ts`, `src/content/types.ts` `Outline`).
   - The concept map renders the rings from the outline at once. The by-level grouping and the practice links appear when the chunk loads, or the not-on-device text shows offline.
6. **A18 shadowing and shared helpers:**
   - Rename the local `gains` tuples in A18.
   - Move the repeated generator text helpers (`near`, `rupeesIn`, `andList`, `namesIn`, `readAmount`) used by A15/A17/A18 into `partnership.shared.ts`.
   - `src/generated/content-hash.json` must stay byte-identical.

- [ ] Write the failing tests named above. Run them and confirm they FAIL. Implement. Run them and confirm they PASS. Run `npm run check`, then check that `git diff --stat src/generated` shows only `outline.json`.
- [ ] Commit `refactor: M1 follow-ups for scale (counts, per-paper derivation, partial credit, outline concepts)`.

---

### Task 2: Exam weights and smart practice

**Files:**
- Create: `src/content/examWeight.ts`.
- Modify: `src/learning/practiceId.ts` (modes), `src/learning/practice.ts`, `src/learning/config.ts`, `src/ui/practice/practiceTarget.ts`, `PracticeHub.tsx` (Smart practice tile live).
- Test: `tests/unit/content/examWeight.test.ts`, `tests/unit/learning/practice.test.ts`, e2e `tests/e2e/practice.spec.ts`.

**Interfaces (produces):**
```ts
// examWeight.ts — reads the SYLLABUS weight text
export function examWeight(topicId: string): number; // "a–b marks|questions" → (a+b)/2; "…, shared by n topics" → (a+b)/2/n; "Up to n" → n/2; unknown topic → 0
// config.ts
practice: { …, smart: { weak: 4, due: 3, fresh: 3, count: 10 } }
// practice.ts
export function planSmartPractice(packs: LoadedTopic[], progress: Progress, now: number, seed: string): SessionPlan; // level id practice:smart:<courseId>
```
**Behaviour (port AM `smartQuestions`, CA-adapted):**
- **Buckets:** questions are drawn from three buckets in order:
  - *weak:* attempted concepts, lowest decayed `value` first;
  - *due:* concepts with `fading` true, lowest `value` first;
  - *fresh:* concepts of the given packs never attempted, served from their easiest templates.
- **Exam weight:** inside each bucket a concept is drawn with probability ∝ `examWeight(topicId) × (101 − value)`. Unattempted concepts count as `value = 0`.
- **Shortfall:** go round the weak concepts again, then every concept, until `count` questions are drawn or nothing is left.
- **Order:** the final list is shuffled with the session rng.
- **Packs:** the planner is given the packs of the topics started in the active paper, loaded with `allSettled` as fresh questions are.

- [ ] Write the failing tests:
  - `examWeight parses ranges, shared ranges and up-to` (A06 → 10, L02 → 32/9, Q06 → 6);
  - `smart practice fills weak, due and fresh quotas`;
  - `smart practice prefers the heavier topic` (statistical over 200 seeds: equal mastery, weights 10 vs 3, so the heavier topic gets > 60 % of draws);
  - `unseen concepts start on their easiest templates`;
  - `smart practice with one started topic still fills 10`.
  - e2e: `smart practice runs from the hub`.
- [ ] Run them and confirm they FAIL. Implement. Run them and confirm they PASS. Then run `npm run check`.
- [ ] Commit `feat(practice): smart practice weighted by exam marks`.

---

### Task 3: Open-ended sessions and the marathon engine

**Files:**
- Create: `src/learning/marathon.ts`.
- Modify: `src/play/session.ts` (append action), `src/learning/config.ts`.
- Test: `tests/unit/learning/marathon.test.ts`, `tests/unit/play/session.test.ts`.

**Interfaces (produces):**
```ts
// config.ts
marathon: { batch: 5, handwrittenEvery: 5, stepUpAfter: 2, weight: { missBoost: 25, correctRelief: 10, floor: 5 } }
// session.ts
| { type: 'append'; questions: Question[] }   // adds to plan.questions; a 'done' state at the old end restarts at the first appended question
// marathon.ts
export type MarathonDifficulty = 'mixed' | Difficulty;
export interface MarathonScope { courseId: CourseId; topicIds: string[]; conceptKeys: string[] | null; difficulty: MarathonDifficulty; negative: boolean }
export function marathonLevelId(s: Pick<MarathonScope, 'courseId' | 'topicIds' | 'negative'>): string; // practice:marathon:<one topic id or the paper>[~neg]
export function marathonDifficulty(answers: readonly { correct: boolean }[]): Difficulty; // AM: start easy, +1 after stepUpAfter right in a row, −1 after a miss
export function conceptWeight(key: string, mastery: number, answers: readonly { conceptKey: string; correct: boolean }[]): number; // AM formula with floor
export function nextMarathonBatch(scope: MarathonScope, packs: LoadedTopic[], progress: Progress, answered: readonly { questionId: string; conceptKey: string; correct: boolean }[], seed: string): Question[]; // up to CONFIG.marathon.batch; [] when nothing can be served
```
**Behaviour:**
- **Negative mode:** serves only `mcq` templates and hand-written MCQs.
- **Hand-written questions:** one not yet asked in this run is mixed in every `handwrittenEvery` questions, while the scope has any.
- **Fixed difficulty:** a fixed difficulty serves only that difficulty. A mixed run falls back to the nearest difficulty the scope has (AM `atDifficulty`).
- **Seeds:** never repeated within a run (reuse `drawGenerated` and its used-seed set).
- **Ending:** `[]` ends the run.

- [ ] Write the failing tests:
  - `difficulty climbs after two right and drops after a miss`;
  - `a miss raises the concept's weight for the rest of the run`;
  - `negative mode serves only MCQs`;
  - `fixed difficulty serves only that difficulty`;
  - `hand-written questions are mixed in every fifth question`;
  - `marathon ends cleanly when nothing is left` (scope with 2 hand-written MCQs and no templates, negative mode: the batches total 2, then `[]`);
  - `append continues a finished session`.
- [ ] Run them and confirm they FAIL. Implement. Run them and confirm they PASS. Then run `npm run check`.
- [ ] Commit `feat(learning): marathon engine and open-ended sessions`.

---

### Task 4: Marathon screen, negative-marking mode and best runs

**Files:**
- Create: `app/practice/marathon/page.tsx`, `src/ui/practice/marathon/*` (picker, run controller, result).
- Modify: `practiceTarget.ts` (`marathon` case reads the scope from the query), `src/ui/play/Player.tsx` (practice mode options `endless`, `negative`), `src/ui/play/AnswerArea.tsx` (Skip shown when `negative`), `src/learning/marathon.ts` (best runs), `PracticeHub.tsx` (tile live).
- Test: unit `tests/unit/learning/marathon.test.ts`, e2e `tests/e2e/marathon.spec.ts`.

**Interfaces:**
```ts
export interface MarathonRun { sessionId: string; levelId: string; answered: number; correct: number; net: number; at: number }
export function marathonRuns(events: readonly StoredEvent[], levelId: string): MarathonRun[];   // grouped by sessionId from attempt events
export function bestMarathonRun(runs: readonly MarathonRun[], negative: boolean): MarathonRun | null; // most correct; negative mode: highest net, ties → fewer answered
```
**Picker (`/practice/marathon/`):**
- **Scope:** "All started topics of <paper>", or one started topic with its concepts as tick boxes (all ticked by default; at least one stays ticked).
- **Difficulty:** Mixed, Easy, Medium or Complex.
- **Negative-marking switch:** only for Papers Q and E. It is disabled, with the visible text "This choice has no multiple-choice questions", when the scope has no MCQ.
- **Best run:** the picker shows the best run for the chosen scope.
- The ticked concepts and the difficulty travel in the query, not the level id.

**Run:**
- **Header:** the player shows "Question N" (no total) and a **Stop** button.
- **Negative mode:**
  - the header also shows the running net score ("Net +3.75");
  - a **Skip** button appears ("Skip (no mark lost)");
  - feedback says "+1", "−¼" or "0".
- **Next batch:** the next batch is requested when 2 questions remain.
- **Result:**
  - the result screen shows answered, right, net (negative mode), the best run and "New best run" when beaten;
  - its buttons are "Practise again" and "Back to practice".

- [ ] Write the failing tests:
  - `best run counts right answers`;
  - `best negative run uses the net score`;
  - `runs group by session`.
  - e2e:
    - `marathon runs until stopped and shows the best run`;
    - `negative mode shows the net score and skip` (on Q05);
    - `negative mode needs MCQs` (on Accounting: the switch is absent);
    - 320 px and axe.
- [ ] Run them and confirm they FAIL. Implement. Run them and confirm they PASS. Run `npm run check`, then the e2e specs on the phone project.
- [ ] Commit `feat(practice): marathon with negative-marking mode and best runs`.

---

### Task 5: Daily mission and daily challenge

**Files:**
- Create: `src/learning/daily.ts`, `src/ui/practice/daily/*`.
- Modify: `src/storage/types.ts` and `backup.ts` (xp reasons), `src/play/session.ts` (`eventsForCompletion` pays the bonus), `src/ui/play/sessionWriter.ts`, `practiceTarget.ts` (`mission`, `challenge`), `PracticeHub.tsx` (tiles live with today's state), `config.ts`.
- Test: `tests/unit/learning/daily.test.ts`, `tests/unit/play/sessionWriter.test.ts`, e2e `tests/e2e/daily.spec.ts`.

**Interfaces:**
```ts
// config.ts
daily: { mission: { cards: 5, questions: 8, hard: 2 }, challengeCount: 5, bonus: { mission: 50, challenge: 30 }, bonusMinShare: 0.5 }
// daily.ts
export function challengeTopicIds(courseId: CourseId, day: string, topicIdsWithPacks: readonly string[]): string[]; // deterministic from `challenge:${day}:${courseId}`, up to challengeCount distinct topics (repeats only when fewer)
export function planDailyChallenge(courseId: CourseId, day: string, topics: LoadedTopic[]): SessionPlan; // practice:challenge:<courseId>:<day>; medium/complex first, else easy; kinds mcq|tf|numeric|entry only; seed `challenge:${day}:${courseId}`
export function planDailyMission(packs: LoadedTopic[], progress: Progress, now: number, seed: string): SessionPlan; // practice:mission:<courseId>:<day>; 8 smart (Task 2) + 2 hardest (complex, else medium); same kinds rule
export function dailyBonusDue(events: readonly StoredEvent[], courseId: CourseId, reason: 'mission_bonus' | 'challenge_bonus', day: string): boolean; // no xp of that reason on that day for that paper
export function dailyState(progress: Progress, events: readonly StoredEvent[], courseId: CourseId, day: string): { mission: 'todo' | 'done'; challenge: 'todo' | 'done' };
```
**Behaviour:**
- **Mission screen:** two steps.
  1. "Revise 5 cards": the cards review limited to `daily.mission.cards`, over started topics.
  2. "10 questions".
- **Mission bonus:** paid when the question step ends with at least `bonusMinShare` of its marks.
- **Challenge bonus:** paid on the same condition.
- **Who decides:** the bonus is written by the session writer with the completion, after `dailyBonusDue` is checked against the stored log. A session with no attempts never pays one.
- **Hub tiles:** they show "Done today" or "Ready".
- **Offline:** a challenge topic not on the device shows the not-on-device message naming the topic.

- [ ] Write the failing tests:
  - `two learners get the same challenge`;
  - `challenge avoids formats and long answers`;
  - `mission is 8 smart and 2 hard questions`;
  - `mission bonus is paid once per paper per day` (second completion the same day: no bonus; next day: bonus);
  - `no bonus under half marks`;
  - `bonus survives a failed write and retry once` (flaky store, as for `mistake_fixed`);
  - `challenge offline names the missing topic`.
  - e2e: `daily mission pays its bonus once`, `daily challenge shows done today`.
- [ ] Run them and confirm they FAIL. Implement. Run them and confirm they PASS. Run `npm run check` and the e2e specs.
- [ ] Commit `feat(practice): daily mission and daily challenge with once-a-day bonuses`.

---

### Task 6: Forgiving streak, weekly chart and ranks

**Files:**
- Create: `src/learning/streak.ts`, `src/learning/ranks.ts`, `src/ui/home/WeekChart.tsx`.
- Modify: `src/learning/progress.ts` (use `streak.ts`; add fields), `config.ts`, `src/ui/home/HomeScreen.tsx` (TodayCard: freezes, repair, chart, rank).
- Test: `tests/unit/learning/streak.test.ts`, `ranks.test.ts`, `progress.test.ts`, e2e `tests/e2e/home.spec.ts`.

**Interfaces:**
```ts
// config.ts (QM rules)
streak: { qualifyingXp: 10, startingFreezes: 1, maxFreezes: 2, freezeEveryDays: 7, repairMinLength: 3, repairWindowDays: 3, repairQuestions: 15 },
ranks: [ { name: 'Aspirant', xp: 0 }, { name: 'Foundation learner', xp: 500 }, { name: 'Dedicated', xp: 1500 }, { name: 'Article ready', xp: 3500 }, { name: 'Exam ready', xp: 7000 }, { name: 'Topper', xp: 12000 } ]
// streak.ts
export interface DayActivity { day: string; xp: number; finishedLevel: boolean; answers: number }
export interface StreakState { current: number; best: number; freezes: number; usedFreezeDays: string[]; repair: { until: string; answersToday: number; needed: number } | null }
export function deriveStreak(days: readonly DayActivity[], today: string): StreakState;
// ranks.ts
export function rankFor(xp: number): { name: string; xp: number; next: { name: string; xp: number } | null };
// progress.ts — Progress gains:
streakState: StreakState;   // `streak` stays (= streakState.current) for existing callers
xpByDay: Record<string, number>; // last 7 local days, zero-filled, oldest first by key order
```
**Streak rules (QM):**
- **Qualifying day:** a day counts with `qualifyingXp` xp or a finished level.
- **Freezes:**
  - the learner starts with `startingFreezes`;
  - one is earned for every `freezeEveryDays` qualifying days of the current streak, up to `maxFreezes`;
  - each missed day consumes one freeze automatically, oldest gap first.
- **Breaking:** when a gap is larger than the freezes held, the streak breaks.
- **Repair:**
  - a broken streak of at least `repairMinLength` days can be repaired;
  - repair needs `repairQuestions` answers in one day, within `repairWindowDays` of coming back;
  - a repaired streak continues as if the gap had been frozen.

**Home:**
- The streak line adds "2 freezes saved".
- A repair offer reads "Answer 15 questions today to repair your 9-day streak (6 to go)".
- A 7-bar weekly chart is drawn with CSS, with an sr-only table of day and XP.
- The rank shows with its progress to the next rank.

- [ ] Write the failing tests:
  - `a day counts with 10 xp or a finished level`;
  - `a freeze covers one missed day`;
  - `freezes cover only the days they can` (10 days away, 2 freezes, so broken);
  - `a freeze is earned every 7 days, at most 2`;
  - `a broken streak repairs with 15 answers in the window`;
  - `repair expires after 3 days`;
  - `rank thresholds and next rank`;
  - `xpByDay holds the last 7 days`.
  - e2e: `home shows freezes, the week chart and the rank`.
- [ ] Run them and confirm they FAIL. Implement. Run them and confirm they PASS. Run `npm run check` and the e2e specs.
- [ ] Commit `feat(motivation): forgiving streak with freezes and repair, weekly chart and ranks`.

---

### Task 7: Recommended next on Home

**Files:**
- Create: `src/learning/recommend.ts`.
- Modify: `src/ui/home/HomeScreen.tsx` (the Continue card becomes "Next step", keeping Resume), `config.ts`.
- Test: `tests/unit/learning/recommend.test.ts`, e2e `tests/e2e/smoke.spec.ts`, `home.spec.ts`.

**Interfaces (consumes):** `cardsDueFromOutline` (Task 1), `dailyState` (Task 5), `continueTarget` (M1).

**Interfaces:**
```ts
// config.ts
recommend: { mistakes: 3, dueCards: 5 }
// recommend.ts
export type NextStep =
  | { kind: 'resume'; levelId: string; title: string }
  | { kind: 'mistakes'; count: number }
  | { kind: 'cards'; count: number }
  | { kind: 'mission' }
  | { kind: 'level'; levelId: string; topicTitle: string; levelTitle: string }
  | { kind: 'smart' };
export function recommendNext(input: { progress: Progress; course: OutlineCourse; cardsDue: number; daily: { mission: 'todo' | 'done' }; unlockAll: boolean }): NextStep;
```
**Priority order:**
1. An open session → resume.
2. At least `recommend.mistakes` open mistakes → mistakes.
3. At least `recommend.dueCards` due cards → cards.
4. The mission is not done and the learner has started a topic → mission.
5. The next open level (`continueTarget`) → level.
6. Otherwise → smart.

The card shows one reason sentence and one button. Examples:
- "4 mistakes waiting. Put them right while they are fresh."
- "Next in Rectification of errors: Lesson: finding and fixing errors."

A new learner gets the first level, never practice.

- [ ] Write the failing tests:
  - `open session comes first`;
  - `mistakes outrank cards`;
  - `a new learner gets the first level`;
  - `mission before the next level once a topic is started`;
  - `smart practice when every level is passed`.
  - e2e: update `smoke.spec` (reads the first topic from the outline, as now); `home shows the next step for mistakes`.
- [ ] Run them and confirm they FAIL. Implement. Run them and confirm they PASS. Run `npm run check` and the e2e specs.
- [ ] Commit `feat(home): one recommended next step with its reason`.

---

### Task 8: "What went wrong?" tag

**Files:**
- Modify: `src/storage/types.ts` and `backup.ts` (event `mistake_tagged`), `src/learning/mistakes.ts` (`OpenMistake.tag?`), `src/ui/play/Feedback.tsx` (chips after a miss, in levels and practice), `src/ui/mistakes/*` (group or filter by tag).
- Test: `tests/unit/learning/mistakes.test.ts`, `tests/unit/storage/backup.test.ts`, e2e `tests/e2e/mistakes.spec.ts`.

**Interfaces:**
```ts
export type MissTag = 'concept' | 'rule' | 'calculation' | 'misread' | 'careless' | 'rushed';
mistake_tagged: { sessionId: string; questionId: string; tag: MissTag }   // payload; latest tag per question wins
// OpenMistake gains: tag?: MissTag
```
**Behaviour:**
- **Chips:** after a wrong or partly right answer, the feedback shows "What went wrong? (optional)" with six chips: "Did not know the idea", "Wrong rule or formula", "Calculation slip", "Misread the question", "Careless", "Rushed".
- **Choosing:** one tap writes the event. Tapping again changes the tag. Nothing blocks Next.
- **Mistakes screen:** filter chips All · Did not know · Slips (calculation, misread, careless, rushed) · Rule. The count is shown per filter.
- **Ignored tags:** a tag for a question with no open mistake is ignored.

- [ ] Write the failing tests:
  - `latest tag wins`;
  - `tag on a closed mistake is ignored`;
  - `backup round-trips mistake_tagged and restores a backup without it`.
  - e2e: `tag a miss and filter the mistakes screen by it`.
- [ ] Run them and confirm they FAIL. Implement. Run them and confirm they PASS. Run `npm run check` and the e2e specs.
- [ ] Commit `feat(mistakes): optional "what went wrong?" tag and filters`.

---

### Task 9: Quick sheet per topic

**Files:**
- Create: `app/topic/[topicId]/sheet/page.tsx` (static params: topics with packs), `src/ui/sheet/QuickSheet.tsx`, print styles.
- Modify: `src/ui/ladder/TopicScreen.tsx` ("Quick sheet" link).
- Test: unit `tests/unit/ui/quickSheet.test.ts`, e2e `tests/e2e/sheet.spec.ts`.

**Interfaces:**
```ts
export interface SheetSection { conceptId: string; title: string; items: { rule: string; detail: string; example: string; watchOut: string }[] }
export function quickSheet(pack: TopicPack): { title: string; sections: SheetSection[]; glossary: TopicPack['glossary'] }; // cards grouped by concept in pack order; rule=front, detail=back, watchOut=usualMistake
```
**Behaviour:**
- **Page:** `/topic/<id>/sheet/` loads the topic through `loadTopic`.
- **Layout:**
  - each concept is a section with its rules;
  - "Watch out:" lines are styled as a callout;
  - the glossary comes last.
- **Print:** a **Print** button calls `window.print()`. The print CSS hides the navigation and fits A4.
- **Offline:** offline handling is the same as any topic page. Sheet pages ride each topic's offline pack (ruling R32).
- **Service worker:** sheet routes join the shell precache (`build-sw.mjs` picks up the new HTML). Re-check the 3 MB budget.

- [ ] Write the failing tests:
  - `sheet groups cards by concept in pack order`;
  - `every card appears once`.
  - e2e: `quick sheet opens from the topic page and prints without navigation` (checks the `@media print` hidden class); 320 px; axe.
- [ ] Run them and confirm they FAIL. Implement. Run them and confirm they PASS. Run `npm run check` and the e2e specs.
- [ ] Commit `feat(revision): printable quick sheet per topic`.

---

### Task 10: Docs, e2e on all projects, deploy

- [ ] README feature list; `docs/authoring-questions.md` (new practice modes and what they draw from templates, the negative-mode MCQ requirement, quick sheet = cards); phase-2 plan status.
- [ ] Run `npm run check:full`.
- [ ] Final whole-branch review.
- [ ] With the owner's go-ahead, merge to `main` and push (this deploys).
- [ ] Live check: download a paper; on the live site, run the mission, a marathon and the challenge.
- [ ] Commit `docs: M2 features`.

---

### Content batches 2 and 3 (parallel, one topic per author; each examined independently)

Topics (content plan §5 and §7):
- **Batch 2 (Paper 3):** **Q06** Annuities, present and future value, sinking funds, perpetuity, NPV · **Q20** · **Q21** · **Q22** · **Q19** · **Q26** (QA's heaviest chapters: finance and the statistics core).
- **Batch 3 (Paper 2):** **L02** · **L04** · **L06** · **L08** · **L19** · **L12** · **L13** (the Contract Act core, Companies, Sale of Goods).

**Process:** the same as batch 1. The author brief is `docs/briefs/author-brief.md`, then the examiner brief `docs/briefs/examiner-brief.md`. Each author works in its own worktree and owns only `src/generators/<C>/<id>*.ts`, `src/content/<C>/<id>.pack.ts` and `tests/unit/content/<id>*.test.ts`. Authors commit only their content-hash pins; `src/generated/*` is regenerated once at merge, and the controller runs the originality audit at merge.

**Paper 3 topics:**
- ≥ 30 templates each.
- MCQ-heavy, with distractors that are exact named slips, because negative marking makes distractor quality matter most.
- Every topic has enough `mcq` templates at each difficulty for a negative-mode marathon: **at least 4 per difficulty**.

**Paper 2 topics:**
- Theory topics: ≥ 15 templates and ≥ 15 cards.
- Law-style answers use the existing `long` kind with provision → facts → conclusion steps.
- The `case` kind (chained parts) arrives in M4. Until then, cases are written as `set` items over one fact situation.
- No section numbers or case names beyond the current statute's own section numbering. No source references.

---

## Decisions for the owner (defaults used unless changed)

1. **Rank names** (Task 6): Aspirant → Foundation learner → Dedicated → Article ready → Exam ready → Topper, at 0 / 500 / 1,500 / 3,500 / 7,000 / 12,000 XP.
2. **Negative-marking mode** (Task 4): offered for Papers 3 and 4 (QA and Economics) only. These are the papers with −¼ marking.
3. **Daily bonuses** (Task 5): mission 50 XP and challenge 30 XP, paid once a day per paper, and only with at least half marks.
4. **Streak** (Task 6): QuantMaster's rules:
   - 1 freeze to start;
   - a freeze earned every 7 days, at most 2 held;
   - repair a broken streak of 3+ days by answering 15 questions in one day within 3 days of coming back.
5. **Laws batch 3 before the case kind:** until M4 brings chained case questions, Laws cases are written as sets of linked questions over one fact situation.
