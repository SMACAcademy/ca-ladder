# Phase 2 · M1 Foundations for scale — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the app ready for 90+ topics and give learners the everyday tools that win marks: per-topic concept mastery with decay, a one-tap paper switcher, a full-syllabus topic catalogue, a concept mastery map, a Practice hub (topic practice, fresh questions, concept practice) and a Mistakes screen — plus six new Accounting topics (content batch 1).

**Architecture:** Same layering as Phase 1 (`engine ← generators/content ← learning ← play ← ui`). New learning modules port proven logic from the owner's Accountancy Master app (`src/learning/mastery.ts`, `practice.ts`, `progress.ts`) into this codebase's types. Practice sessions reuse the Phase 1 player and session writer with a `practice:` level namespace (no level results, no unlocking). The service worker precaches the app shell only; topic chunks are runtime-cached, and a per-paper "Download for offline" action fills the cache.

**Tech Stack:** unchanged from Phase 1 (Next.js 16 static export, React 19, TS 5.9 strict, Tailwind 4, Dexie 4, Zod 4, Vitest 5, Playwright 1.64).

**Spec:** [docs/plans/phase-2-plan.md](../../plans/phase-2-plan.md) (M1 row, sections 2.1, 2.3, 2.4); content rules [docs/content-plan.md](../../content-plan.md) §4–§5; Phase 1 rulings [docs/plans/phase-1-rulings.md](../../plans/phase-1-rulings.md) still bind.

**Reference code (owner's own apps; reuse freely):** shallow clones at
`C:\Users\Muthu\AppData\Local\Temp\claude\E--Learn3AI-Claude-CA-Foundation\81b1528e-eb83-4378-9404-fc908e6ce303\scratchpad\ref\accountancy_engine` (Next.js/TS, same stack) and `...\ref\cl_quantmaster` (Vite/JS). Port logic and UX patterns; adapt types and names to this codebase; do not copy their content packs.

## Global Constraints

- All Phase 1 Global Constraints still apply (static export, strict TS flags, ESLint layering, `formatRupees`, text rules, id formats, 44 px targets, 320 px no horizontal scroll, keyboard reachability, reduced motion, light/dark, no book/author/publisher names, conventional commits, commit after every task).
- Events stay append-only; every new event field is optional so old backups still validate; the backup zod schema is updated for any payload change.
- Concept identity is `${topicId}:${conceptId}` everywhere progress, mastery or practice refer to a concept.
- Practice sessions use level ids `practice:<mode>:<scope>` (modes `topic`, `fresh`, `concept`, `mistakes`); they write `session_started`, `attempt` and `xp` events, never `level_result`, and never change unlocking or stars.
- Tunable numbers live in `src/learning/config.ts` (one object, `CONFIG`), never inline.
- No new runtime dependency without a ruling.

## Review Focus

1. **Old data after the concept-key change:** a learner with Phase 1 attempts (no `topicId` on the payload) must keep their mastery; topicId is recovered from `templateId` (`A09.slm-annual` → `A09`) or `questionId` (`hw:A09:03`, `gen:A09.x:1:7`) — pinned by `derives topic for legacy attempts` (Task 1).
2. **A mistake fixed by an immediate retry:** must stay open; it clears only on a correct answer in a later session — pinned by `immediate retry does not clear a mistake` (Task 8).
3. **First visit offline after M1:** the shell loads offline; a topic never opened shows "Download this paper for offline use first" instead of hanging — pinned by e2e `undownloaded topic offline shows a clear message` (Task 4).
4. **Switching paper mid-session:** an open session of the old paper stays resumable when the learner comes back — pinned by `switching paper keeps the other paper's open session` (Task 5).
5. **Practice never unlocks levels or awards stars:** pinned by `practice attempts leave ladder progress unchanged` (Task 7).

---

### Task 1: Per-topic concept keys and mastery model v2

**Files:** Create `src/learning/config.ts`, `src/learning/conceptKey.ts`; Modify `src/learning/progress.ts`, `src/learning/mastery.ts`, `src/storage/types.ts` (attempt payload gains optional `topicId`), `src/storage/backup.ts` (schema), `src/play/session.ts` (write `topicId`); Test `tests/unit/learning/mastery.test.ts`, `tests/unit/learning/progress.test.ts`.

**Interfaces (produces):**
```ts
// config.ts
export const CONFIG = {
  mastery: { gain: { easy: 8, medium: 12, complex: 16 }, wrongPenalty: 10, decayGraceDays: 14, decayPerDay: 1, decayFloorRatio: 0.6 },
  hintFactors: [1, 0.75, 0.5, 0] as const,        // by hints used; 3+ → 0
  labels: { learning: 40, familiar: 70, proficient: 90 },  // Not started / Learning <40 / Familiar <70 / Proficient <90 / Mastered
  weak: { minAttempts: 3, below: 55 },
  practice: { topicCount: 10, freshCount: 10, conceptCount: 8, mistakesMax: 10 },
  xp: { mistakeFixed: 14 },
} as const;
// conceptKey.ts
export const conceptKey = (topicId: string, conceptId: string) => `${topicId}:${conceptId}`;
export function topicOfAttempt(p: { topicId?: string; templateId?: string; questionId: string }): string | null;
// mastery.ts
export type MasteryLabel = 'Not started' | 'Learning' | 'Familiar' | 'Proficient' | 'Mastered';
export function applyAttempt(m: number, a: { correct: boolean; difficulty: Difficulty; hintsUsed: number }): number; // AM formula: gain × hintFactor × (1 − m/200); wrong −10; clamp 0..100
export function decay(m: number, daysSince: number): number;  // AM formula
export interface ConceptMastery { key: string; value: number; raw: number; attempts: number; lastAt: number; fading: boolean } // value = decayed; fading = value < raw
export function masteryLabel(value: number, attempts: number): MasteryLabel;
export function topicMastery(topicId: string, concepts: Concept[], progress: Progress): number; // mean of concept values, unattempted = 0, rounded integer
export function weakConcepts(progress: Progress, keys: string[]): string[]; // attempts ≥ CONFIG.weak.minAttempts and value < CONFIG.weak.below, ascending value then key
// progress.ts — Progress.conceptStats is replaced by:
conceptMastery: Record<string /* conceptKey */, ConceptMastery>;
```
Remove the old `conceptMastery(stats)`/`weakConcepts(progress, concepts, …)` signatures and update every caller (grep). Port from `ref/accountancy_engine/src/learning/mastery.ts` and `config.ts`.

- [ ] Write failing tests: `applyAttempt tapers gains and penalises misses`, `decay waits for the grace period and stops at the floor`, `labels by thresholds`, `concept keys are per topic` (A09 c1 and Q05 c1 attempts produce two keys), `derives topic for legacy attempts`, `topicMastery averages with unattempted as zero`, `weakConcepts needs attempts and a low value`, backup round-trip with and without `topicId`.
- [ ] Run — FAIL. Implement. Run — PASS. `npm run check`.
- [ ] Commit `feat(learning): per-topic concept keys and mastery with decay and labels`.

---

### Task 2: Incremental progress snapshot

**Files:** Modify `src/storage/notifier.ts`, `src/storage/types.ts` (`Store.subscribe` listener receives a `StoreChange`), Dexie and memory stores, `src/ui/store/StoreProvider.tsx`; Test `tests/unit/storage/store.test.ts`, `tests/unit/ui/storeSnapshot.test.ts`.

**Interfaces:**
```ts
export type StoreChange = { kind: 'appended'; events: StoredEvent[] } | { kind: 'reset' }; // reset: replaceAll, deleteEventsFor, addLearners, learner/settings changes
subscribe(listener: (change: StoreChange) => void): () => void;
// StoreProvider: on 'appended' for the active learner → append to the in-memory events and re-derive; on 'reset' → full re-read.
// Also full re-read on learner switch and on document visibilitychange → visible.
export function applyChange(events: StoredEvent[], change: StoreChange, learnerId: string): StoredEvent[] | 'reload'; // pure, unit-tested
```
Appended events carry their assigned ids (Dexie returns keys from bulkAdd with `allKeys: true`).

- [ ] Tests: `appended change carries ids in commit order`, `applyChange appends only the active learner's events`, `reset forces reload`, `snapshot after 3 answers equals a full re-read` (derived Progress deep-equal). Implement. `npm run check`. Commit `perf(store): append written events to the snapshot instead of re-reading the log`.

---

### Task 3: Helper de-duplication

**Files:** Modify `src/learning/progress.ts`, `src/play/resume.ts`, `src/learning/ladder.ts`, `src/ui/play/startLevel.ts`, `src/play/marking.ts`, `src/play/session.ts`, `src/ui/play/LevelResult.tsx`, `src/ui/question/FormatInput.tsx`, `src/play/cards.ts`, `src/learning/srs.ts`.

- One exported `closedSessions(events)` in `src/learning/progress.ts`, used by `resume.ts`.
- `planFromStored(pack, templates, level, stored: { sessionId; seed; questionIds })` in `ladder.ts`, used by `startLevel`.
- One `roundTo` (engine) used instead of local `round2` copies; one `normaliseLabel` in `src/content/labels.ts` used by marking and `FormatInput`.
- One exported `NEW_CARDS_PER_SESSION` in `srs.ts`, used by `cards.ts`; one `MAX_SEED` exported from `ladder.ts`, used by `similar.ts`.
- [ ] Pure refactor: all existing tests pass unchanged; add `planFromStored rebuilds the stored plan`. Commit `refactor: share session, rounding, label and seed helpers`.

---

### Task 4: Per-paper offline download

**Files:** Modify `scripts/build-sw.mjs`, `src/sw/sw.template.js`, tests `tests/unit/pwa/*`; Create `src/ui/pwa/offlinePacks.ts`, `src/ui/pwa/DownloadPaper.tsx`; Modify settings and the course screen to show it; e2e `tests/e2e/offline.spec.ts`.

**Behaviour:**
- Precache = the app shell: every HTML page, CSS, fonts, icons, manifest, and JS chunks **except** chunks that belong only to topic packs or generators. Determine topic-only chunks at build time (investigate the export: e.g. Next's build manifests / client reference manifests, or a build-time marker string unique to each pack/generator module such as `__topicPack:A09` embedded in its source and searched for in `out/_next/static/chunks/*.js`). Write the chosen method and its proof into the report. `PRECACHE_BUDGET_BYTES` stays 3 MB and now covers the shell only; add a second guard that fails the build if any single topic's chunks exceed 1 MB.
- `build-sw.mjs` also writes `out/offline-packs.json`: `{ version, topics: { [topicId]: string[] /* chunk URLs */ } }`.
- The SW runtime-caches same-origin `/_next/static/` GETs (existing `handleAsset`), so any opened topic works offline afterwards.
- `DownloadPaper` ("Download Accounting for offline use"): fetches every chunk URL of the course's topics into the current cache via a `message` to the SW (`{ type: 'CACHE_URLS', urls }`, SW replies with progress), shows progress and a done state, and a "Downloaded" status derived from `caches.match` checks. Offered on each course page and in Settings → Offline.
- Playing a topic whose chunks are not cached while offline shows: "This topic isn't on this device yet. Connect once, or download this paper for offline use." (no spinner hang; the loader rejects within 10 s).
- [ ] Unit tests for chunk classification and `offline-packs.json`; e2e (static): `download a paper then play its topic offline`, `undownloaded topic offline shows a clear message`, existing offline specs still pass. Commit `feat(pwa): precache the shell, download each paper for offline use`.

---

### Task 5: Syllabus catalogue, topic catalogue screen, paper switcher

**Files:** Create `src/content/syllabus.ts` (all 93 topics from content plan §5: `{ id, courseId, unitId, unitTitle, title, weight: string }` — weight text such as "15–20 marks" or "8–10 questions"), `src/ui/catalogue/*`; Modify `src/ui/course/*` (replace with the catalogue), `src/ui/home/HomeScreen.tsx`; Test unit + e2e `tests/e2e/catalogue.spec.ts`.

**Behaviour:**
- **Paper switcher** at the top of Home: four tiles (Accounting, Business Laws, Quantitative Aptitude, Business Economics), the active one marked; each shows "N of M topics started" and the paper's mean topic mastery; tapping another paper calls `switchCourse` (writes `course_switched`) and stays on Home. Switching keeps each paper's open session (progress is per course).
- **Catalogue** (`/course/<id>/`): search box (filters by title, `/` focuses it), filter chips All · Not started · In progress · Weak, units in syllabus order; each topic card shows title, exam weight, mastery ring + label (Task 1), "N of M levels passed"; topics without a pack show "Coming soon" (not a link). Keyboard and screen-reader friendly; 320 px.
- Validation test: every pack's topic id exists in `syllabus.ts` with the same course and unit.
- [ ] Tests: `syllabus lists 93 topics across four papers`, `catalogue filters by search and status`, `switching paper keeps the other paper's open session`; e2e `switch paper from home`, `catalogue search finds depreciation`, `coming-soon topics are not links`. Commit `feat(ui): full-syllabus catalogue and one-tap paper switcher`.

---

### Task 6: Concept mastery map and concept practice

**Files:** Create `src/ui/topic/ConceptMap.tsx`, `src/learning/practice.ts` (start; Task 7 extends); Modify `src/ui/ladder/TopicScreen.tsx`; Test unit + e2e.

**Behaviour:** On each topic page, a "Concepts" section groups the pack's concepts by the first level whose source uses them; each node shows title, mastery ring, label and a "Fading" tag when `fading`; tapping a node starts **concept practice**: `CONFIG.practice.conceptCount` questions on that concept (generated templates with that conceptId, round-robin, fresh seeds; hand-written questions of that concept not yet answered correctly first), level id `practice:concept:<topicId>:<conceptId>`.
```ts
export function planConceptPractice(pack: TopicPack, templates: Template[], conceptId: string, progress: Progress, seed: string): SessionPlan;
```
- [ ] Tests: `concept practice uses only that concept`, `unanswered hand-written questions come first`; e2e `tapping a concept starts practice on it`. Commit `feat(ui): concept mastery map with concept practice`.

---

### Task 7: Practice hub, topic practice, fresh questions

**Files:** Create `app/practice/page.tsx`, `src/ui/practice/*`; Modify `src/learning/practice.ts`, bottom navigation (add Practice), `src/ui/course/TopicRow` (Practice button live); Test unit + e2e `tests/e2e/practice.spec.ts`.

**Behaviour:**
- `/practice/`: tiles with live counts — Topic practice, Fresh questions, Review mistakes ("N waiting"), Revise cards ("N due"); placeholders marked "Coming in M2" for Smart practice, Marathon, Daily mission, Daily challenge (disabled, visible text). A "Focus on" chip row: the active paper or one of its started topics.
- **Topic practice:** pick a topic (playable topics of the active paper, each with mastery ring) → `CONFIG.practice.topicCount` questions across all its templates at the learner's level (difficulty mix weighted by topic mastery: < 40 → mostly easy, 40–70 → mostly medium, ≥ 70 → mostly complex), fresh seeds each play.
- **Fresh questions:** `CONFIG.practice.freshCount` questions across the active paper's played topics, concept choice weighted by `101 − mastery` (port AM's weighting).
- Practice sessions run in the existing player (result screen shows score and XP, no stars, "Practise again" and "Back to practice"); "Try a similar question" works as in levels.
```ts
export function planTopicPractice(pack: TopicPack, templates: Template[], progress: Progress, seed: string): SessionPlan;
export function planFreshQuestions(packs: Array<{ pack: TopicPack; templates: Template[] }>, progress: Progress, seed: string): SessionPlan;
export function practiceCounts(progress: Progress, now: number, cards: Card[]): { mistakes: number; cardsDue: number };
```
- [ ] Tests: `topic practice difficulty follows mastery`, `fresh questions lean to weak concepts` (statistical over 200 plans), `practice attempts leave ladder progress unchanged`; e2e `topic practice from the hub`, `fresh questions run and show a result`. Commit `feat(practice): practice hub with topic practice and fresh questions`.

---

### Task 8: Mistakes screen and mistake review

**Files:** Modify `src/learning/progress.ts` (open mistakes), Create `src/learning/mistakes.ts`, `app/mistakes/page.tsx`, `src/ui/mistakes/*`; Test unit + e2e `tests/e2e/mistakes.spec.ts`.

**Behaviour (port AM `progress.ts`/`practice.ts` mistake logic):**
- A wrong attempt opens a mistake on its `questionId` (practice, levels, reviews — not practice "similar" extras); a correct attempt **in a different session** closes it and counts as corrected (+`CONFIG.xp.mistakeFixed` XP, reason `mistake_fixed` — add the reason to the xp payload enum and the backup schema); an immediate retry in the same session does not.
- `/mistakes/`: "Corrected so far: N"; open mistakes grouped by topic (newest first), each with the question prompt (plain text summary), the learner's answer, the right answer on request ("Show answer" disclosure) and the named mistake when known; "Review mistakes" starts a session of up to `CONFIG.practice.mistakesMax`, oldest first, re-serving the exact questions (rebuild from ids; skip any that can no longer be rebuilt and say how many were skipped).
```ts
export interface OpenMistake { questionId: string; topicId: string; conceptKey: string; at: number; response: Response; feedback?: { mistake: string; why: string } }
export function openMistakes(events: StoredEvent[], courseId: CourseId): OpenMistake[];
export function correctedCount(events: StoredEvent[], courseId: CourseId): number;
```
- [ ] Tests: `wrong attempt opens a mistake`, `immediate retry does not clear a mistake`, `correct answer in a later session clears it and awards xp once`, `review serves the oldest ten`; e2e `a wrong answer appears on the mistakes screen and clears after review in a new session`. Commit `feat(mistakes): mistakes screen with review that clears only in a later session`.

---

### Task 9: Docs, e2e on all projects, deploy

- [ ] README and `docs/authoring-questions.md` (concept keys, practice namespace), master plan M1 status; run `npm run check:full`; push `main`; the deploy workflow smoke-tests the live site; re-run the deploy-day offline check against the live site (download a paper, play offline). Commit `docs: M1 features`.

---

### Content batch 1 (parallel, one topic per author; each examined independently)

Topics (content plan §5.1 and §7): **A11** Final accounts of non-manufacturing entities · **A15** Partnership basics and appropriation; LLP · **A17** Admission of a partner · **A18** Retirement and death of a partner · **A07** Bank reconciliation statement · **A06** Rectification of errors.

Each topic follows `docs/briefs/author-brief.md` then `docs/briefs/examiner-brief.md`, modelled on A09: generators (≥ 30, all kinds the topic needs — entry, format, set, numeric, tf, mcq, long), `src/content/A/<id>.pack.ts` (5–9 concepts, lesson with worked example and diagram where useful, ≥ 12 cards, hand-written questions, ladder), probe test, `npm run content:hash`, examiner verdict. Authors own only `src/generators/A/<id>*.ts`, `src/content/A/<id>.pack.ts` and `tests/unit/content/<id>*.test.ts`. Generated files (`src/generated/*`) are regenerated once at merge. Format-heavy topics (A11, A17, A18) need the Phase 1 format kind at exam size (15-mark final accounts: up to 25 rows per format; split into sets of formats where an account exceeds the harness size limit).
