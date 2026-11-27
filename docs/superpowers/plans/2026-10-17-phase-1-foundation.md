# Phase 1: Foundation and two model topics — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship an installable, offline-capable static PWA in which a learner can create a local profile, work through two complete topic ladders (A09 Depreciation and amortisation; Q05 Simple and compound interest), see progress and streaks, and export a backup; with the authoring API, generator harness, content report, content hash, catalogue and originality audit that Phase 2 authors will use.

**Architecture:** Next.js App Router static export; strict layering `engine ← generators/content ← learning ← play ← app`; Dexie append-only event log from which progress is derived; a hand-rolled versioned service worker built from the export's file list; content loaded on demand through generated outline and catalogue files.

**Tech Stack:** Node 22, Next.js 16.4, React 19.3, TypeScript 5.9 (not 7.x), Tailwind CSS 4.3 (`@tailwindcss/postcss`), Dexie 4.4 + dexie-react-hooks 4.4, Zod 4.6, Vitest 5, fake-indexeddb 6, Playwright 1.64, tsx 4, serve 14 (static test server), ESLint 10 + eslint-config-next 16.4, GitHub Actions, Cloudflare Pages.

**Spec:** [docs/superpowers/specs/2026-10-17-ca-foundation-learning-app-design.md](../specs/2026-10-17-ca-foundation-learning-app-design.md); content rules in [docs/content-plan.md](../../content-plan.md) (house rules §4, topics A09 §5.1 and Q05 §5.3, engine §6).

## Global Constraints

- `next.config.ts` has `output: 'export'`, `trailingSlash: true`, `images.unoptimized: true`; no server-only features (no route handlers with Request, no redirects/headers/rewrites, no server actions). Dynamic segments only with `generateStaticParams`.
- `tsconfig.json`: `"strict": true`, `"noUncheckedIndexedAccess": true`, `"exactOptionalPropertyTypes": true`; path alias `@/* → src/*`.
- Import direction is enforced by an ESLint `no-restricted-imports` rule set: `src/engine` imports nothing from `src/`; `src/generators` and `src/content` import only `src/engine` and each other's types; `src/learning` imports `engine|generators|content`; `src/play` imports those plus `learning`; `app/` and `src/ui` import anything; only `src/storage` imports `dexie`.
- Currency: integers in rupees; format with `formatRupees(n)` → `₹ 1,20,000` (Indian grouping, `-` prefix for negatives, no decimals unless `paise` flag).
- Text rules checked by the harness on every string the learner sees: no `{{`/`}}`, no `TODO`, no double spaces, no leading/trailing spaces, no gendered pronouns for people (`\b(he|she|him|his|hers|her|himself|herself)\b`, case-insensitive), no words from the originality denylist (Task 11).
- Question ids: generated `gen:<templateId>:<version>:<seed>`; hand-written `hw:<topicId>:<nn>`; level ids `<topicId>.L<nn>`; template ids `<topicId>.<kebab-name>`.
- Touch targets ≥ 44×44 CSS px; layouts tested at 320 px width with no horizontal scroll; every action reachable by keyboard; `prefers-reduced-motion` respected; light and dark themes.
- No book, author or publisher names anywhere in the repository (Task 11 audit is a CI gate). Nothing under `BookRef/` or `prompt/` is read by any script or test.
- Commit after every task; conventional commit prefixes `feat|fix|test|chore|docs|content`.

## Review Focus

Inputs the spec implies but no feature-level requirement states; each has a pinned test in the owning task:

1. **Leaving a level early** (back button, tab close, refresh after 3 of 8 answers): the three attempts are already persisted and the level resumes at question 4 with the same questions (Task 13 `resumes an unfinished level session`, Task 21 `persists mid-level progress across reload`).
2. **Numeric input in Indian formats** (`1,20,000`, `₹ 12,000`, ` 3 : 2 `, `12.5%`, `-4,500`, `(4,500)`): all parse; `(4,500)` means negative (Task 3 `parses indian formatted numbers`).
3. **Storage unavailable or quota exceeded** (private mode, iOS eviction): the app shows a persistent warning and runs on an in-memory store for the session instead of crashing (Task 12 `falls back to memory store when indexedDB open fails`).
4. **Backup file from a newer schema or hand-edited**: import is refused with a reason and existing data is untouched (Task 13 `rejects backup with higher schemaVersion`, `rejects backup with invalid event`).
5. **Timer while backgrounded**: a challenge question's countdown pauses on `visibilitychange` hidden and resumes on visible; a timeout records a wrong attempt with `response: { kind: 'timeout' }` and shows the right answer (Task 15 `pauses timer when hidden`, `timeout counts as wrong attempt`).

---

## File structure

```
app/
  layout.tsx, page.tsx (home), globals.css, manifest.ts? (no: static public/manifest.webmanifest)
  course/[courseId]/page.tsx          generateStaticParams from outline
  topic/[topicId]/page.tsx            ladder
  play/page.tsx                       client page; ?level=<levelId>
  cards/page.tsx                      cards review (due cards across course)
  learners/page.tsx, settings/page.tsx, offline/page.tsx
public/
  manifest.webmanifest, icons/*.png, sw.js (generated at build, gitignored)
src/
  engine/
    math/{money.ts,fraction.ts,round.ts}
    accounting/depreciation.ts
    finance/interest.ts
  content/
    types.ts                          Question kinds, Pack, LevelSpec, Concept, Card
    schema.ts                         zod schemas for packs and questions
    rich.ts                           RichText helpers (text + tables)
    A/A09.pack.ts, Q/Q05.pack.ts
  generators/
    api.ts (Template, GenContext, buildQuestion, questionId), rng.ts, errors.ts (option/error builders)
    harness.ts                        pure checks used by the vitest harness and the CLI report
    samples/<kind>.sample.ts          one passing template per kind, used by docs and tests
    A/A09.ts, Q/Q05.ts                export `templates: Template[]`
  generated/
    outline.json, catalogue.ts, content-hash.json   (committed; regenerated by scripts)
  learning/
    progress.ts (deriveProgress), ladder.ts (session building, unlocking), mastery.ts, srs.ts, xp.ts
  play/
    marking.ts (mark per kind), parse.ts (numeric/ratio parsing), session.ts (reducer), timer.ts
  storage/
    db.ts (Dexie), events.ts (append + read), learners.ts, settings.ts, backup.ts, memory.ts (fallback)
  ui/
    theme/, components/ (Button, Card, Sheet, Toast), question/<Kind>Input.tsx, lesson/, pwa/
  sw/sw.template.js
  test/ (test-only switches; tree-shaken when NEXT_PUBLIC_TEST_MODE unset)
scripts/
  catalogue.ts, content-report.ts, content-hash.ts, build-sw.mjs, audit-originality.ts
tests/
  unit/** (vitest), e2e/** (playwright), fixtures/
docs/
  authoring-questions.md, briefs/author-brief.md, briefs/examiner-brief.md, reports/ (gitignored)
.github/workflows/check.yml, e2e.yml, deploy.yml
```

---

### Task 1: Project scaffold and `check` command

**Files:**
- Create: `package.json`, `next.config.ts`, `tsconfig.json`, `postcss.config.mjs`, `eslint.config.mjs`, `vitest.config.ts`, `app/layout.tsx`, `app/page.tsx`, `app/globals.css`, `.nvmrc` (`22`), `.editorconfig`
- Test: `tests/unit/smoke.test.ts`

**Interfaces:**
- Produces: npm scripts `dev`, `build` (`next build && node scripts/build-sw.mjs` once Task 20 exists; until then `next build`), `lint`, `typecheck` (`tsc --noEmit`), `test` (`vitest run`), `check` (`npm run lint && npm run typecheck && npm run test && npm run build`), `catalogue`, `content:report`, `content:hash`, `audit:originality`, `check:full` (`check` + `test:e2e`).

- [ ] **Step 1: Write the failing smoke test** `tests/unit/smoke.test.ts`: `expect(1 + 1).toBe(2)` — exists only to prove the Vitest wiring.
- [ ] **Step 2: Create the Next.js 16 app** with `npx create-next-app@16 . --ts --app --tailwind --eslint --src-dir=false --import-alias "@/*" --use-npm` (answer no to Turbopack prompt only if it asks; Next 16 defaults to it), then pin `typescript@5.9.3` and add `vitest@5 @vitest/coverage-v8@5 fake-indexeddb@6 tsx@4 serve@14 zod@4 dexie@4 dexie-react-hooks@4 @playwright/test@1.64`.
- [ ] **Step 3: Configure** `next.config.ts` (`output: 'export'`, `trailingSlash: true`, `images: { unoptimized: true }`), `tsconfig.json` flags from Global Constraints, `vitest.config.ts` (`environment: 'node'`, `include: ['tests/unit/**/*.test.ts']`, alias `@`), ESLint layering rule (`no-restricted-imports` per Global Constraints) and the scripts list above.
- [ ] **Step 4: Run** `npm run check`. Expected: lint and typecheck clean, 1 test passes, `out/index.html` exists.
- [ ] **Step 5: Commit** `chore: scaffold next 16 static export with vitest, eslint layering and check script`.

---

### Task 2: Content types, RNG and template API

**Files:**
- Create: `src/content/types.ts`, `src/content/rich.ts`, `src/generators/rng.ts`, `src/generators/api.ts`, `src/generators/errors.ts`
- Test: `tests/unit/generators/rng.test.ts`, `tests/unit/generators/api.test.ts`

**Interfaces (produces; all later tasks depend on these names):**
```ts
// src/content/types.ts
export type CourseId = 'A' | 'L' | 'Q' | 'E';
export type Difficulty = 'easy' | 'medium' | 'complex';
export type QuestionKind = 'mcq' | 'tf' | 'numeric' | 'entry' | 'format' | 'set' | 'long';
export interface Table { caption?: string; head: string[]; rows: string[][] }
export interface RichText { text: string; tables?: Table[] }          // text uses **bold** and \n only
export interface WorkingStep { title: string; text: string }
export interface CommonError<V> { value: V; mistake: string; why: string; key?: true }
export interface QuestionBase {
  id: string; templateId: string; topicId: string; conceptId: string;
  kind: QuestionKind; difficulty: Difficulty; marks: number;
  prompt: RichText; conventions: string[]; hints: string[]; working: WorkingStep[]; explanation: string;
}
export type OptionId = 'a' | 'b' | 'c' | 'd';
export interface McqQuestion extends QuestionBase { kind: 'mcq'; options: { id: OptionId; text: string }[]; answer: OptionId; errors: CommonError<OptionId>[] }
export interface TfQuestion extends QuestionBase { kind: 'tf'; answer: boolean; reason: string; errors: CommonError<boolean>[] }
export type NumericUnit = 'rupees' | 'percent' | 'ratio' | 'count' | 'years' | 'months' | 'plain';
export interface NumericQuestion extends QuestionBase { kind: 'numeric'; unit: NumericUnit; answer: number; tolerance: number; display: string; errors: CommonError<number>[] }
export interface EntryLine { account: string; side: 'dr' | 'cr'; amount: number }
export interface EntryQuestion extends QuestionBase { kind: 'entry'; accounts: string[]; answer: EntryLine[]; narration: string; errors: CommonError<EntryLine[]>[] }
export interface FormatRow { label: string; cells: (number | null)[]; given?: boolean; subtotal?: boolean }
export interface FormatQuestion extends QuestionBase { kind: 'format'; title: string; columns: string[]; labels: string[]; answer: FormatRow[]; alternatives: Record<string, string[]>; errors: CommonError<string>[] }
export interface SetQuestion extends QuestionBase { kind: 'set'; items: Exclude<Question, SetQuestion>[] }
export interface LongQuestion extends QuestionBase { kind: 'long'; steps: { text: string; marks: number }[] }
export type Question = McqQuestion | TfQuestion | NumericQuestion | EntryQuestion | FormatQuestion | SetQuestion | LongQuestion;
```
```ts
// src/generators/rng.ts
export interface Rng { next(): number; int(min: number, max: number): number; step(min: number, max: number, step: number): number; pick<T>(xs: readonly T[]): T; shuffle<T>(xs: readonly T[]): T[]; bool(p?: number): boolean }
export function makeRng(seedString: string): Rng;           // mulberry32 over a 32-bit FNV-1a hash of seedString
// src/generators/api.ts
export interface GenContext { seed: number; attempt: number }
export interface Template<Q extends Question = Question> { id: string; topicId: string; conceptId: string; kind: Q['kind']; difficulty: Difficulty; version: number; marks: number; generate(rng: Rng, ctx: GenContext): Omit<Q, 'id' | 'templateId' | 'topicId' | 'conceptId' | 'kind' | 'difficulty' | 'marks'> | null; verify(q: Q): boolean }
export function questionId(t: Template, seed: number): string;   // gen:<id>:<version>:<seed>
export class SeedRejectedError extends Error { constructor(public templateId: string, public seed: number, public attempts: number) }
export interface BuildResult { question: Question; rejected: number }
export function buildQuestion(t: Template, seed: number, maxAttempts?: number /* default 20 */): BuildResult;
// rng for attempt n is makeRng(`${t.id}:${t.version}:${seed}:${n}`); id always uses the requested seed
// src/generators/errors.ts
export function mcqFromErrors(rng: Rng, correct: string, errors: CommonError<string>[]): { options: McqQuestion['options']; answer: OptionId; errors: CommonError<OptionId>[] };
// picks the error marked key:true first, then random others until 3 distinct wrong texts; throws if fewer than 3 distinct
export function formatRupees(n: number): string; export function formatPercent(n: number, dp?: number): string;  // re-exported from engine/math/money in Task 4; stub here is not allowed—import from engine
```

- [ ] **Step 1: Write failing tests**
  - `rng.test.ts`: `same seed gives same sequence` (two `makeRng('x')` produce identical first 10 `next()`), `int is inclusive of both ends` (10 000 draws of `int(1,3)` contain 1 and 3 and nothing else), `step respects step` (`step(100, 1000, 50) % 50 === 0`), `shuffle is a permutation`.
  - `api.test.ts`: `questionId format` (`gen:A09.slm-annual:1:42`), `buildQuestion retries rejected seeds with stable id` (template whose `generate` returns null on attempts 0–2: result id ends `:7`, `rejected === 3`), `buildQuestion throws SeedRejectedError after maxAttempts`, `mcqFromErrors always includes key mistake and 4 distinct options`.
- [ ] **Step 2: Run** `npx vitest run tests/unit/generators` — expected FAIL (modules missing).
- [ ] **Step 3: Implement** the files with the signatures above. `mcqFromErrors` shuffles option order with `rng` and maps error values to the new option ids.
- [ ] **Step 4: Run** the tests — expected PASS.
- [ ] **Step 5: Commit** `feat(generators): content types, seeded rng and template api`.

---

### Task 3: Response parsing and marking for all seven kinds

**Files:**
- Create: `src/play/parse.ts`, `src/play/marking.ts`
- Test: `tests/unit/play/parse.test.ts`, `tests/unit/play/marking.test.ts`

**Interfaces:**
```ts
// src/play/parse.ts
export function parseNumber(input: string): number | null;         // handles ₹, commas (Indian/Western), spaces, %, (4,500) → -4500, unicode minus
export function parseRatio(input: string): [number, number] | null; // "3:2", "3 : 2", "3/2"; lowest terms NOT applied here
export function ratioEquals(a: [number, number], b: [number, number]): boolean;   // cross-multiplication
// src/play/marking.ts
export type Response =
  | { kind: 'mcq'; option: OptionId } | { kind: 'tf'; value: boolean } | { kind: 'numeric'; text: string }
  | { kind: 'entry'; lines: EntryLine[] } | { kind: 'format'; rows: { label: string; cells: (number | null)[] }[] }
  | { kind: 'set'; items: Response[] } | { kind: 'long'; tickedSteps: number[] } | { kind: 'timeout' } | { kind: 'skip' };
export interface MarkResult { correct: boolean; score: number; maxScore: number; feedback?: { mistake: string; why: string }; cells?: boolean[][] }
export function mark(q: Question, r: Response): MarkResult;
```
Rules the tests pin: numeric correct when `|parsed − answer| ≤ tolerance` (ratio unit compares by cross-multiplication); feedback matched when parsed value equals an error value within tolerance; entry correct when the multiset of lines matches ignoring order and account label case; format score = matched cells / answer cells (labels matched case-insensitively against `label` or `alternatives[label]`, `given` rows are not scored), `correct` when score ≥ 0.999; set score sums item scores; long score = sum of ticked step marks; `timeout` and `skip` score 0 (`skip` is `correct: false, score: 0` with no feedback).

- [ ] **Step 1: Write failing tests**: `parses indian formatted numbers` (table: `'1,20,000'→120000`, `'₹ 12,000'→12000`, `'12.5%'→12.5`, `'(4,500)'→-4500`, `'−7'→-7`, `'abc'→null`), `parses ratios`, `ratio 6:4 equals 3:2`, `marks mcq with feedback for named mistake`, `marks numeric within tolerance`, `marks entry ignoring line order`, `marks format with part credit and alternatives`, `does not score given cells`, `set sums item scores`, `long self mark sums ticked steps`, `timeout scores zero and is not correct`.
- [ ] **Step 2: Run** — FAIL.  **Step 3: Implement.**  **Step 4: Run** — PASS.
- [ ] **Step 5: Commit** `feat(play): parsing and marking for seven question kinds`.

---

### Task 4: Engine — money, fractions, depreciation, interest

**Files:**
- Create: `src/engine/math/money.ts`, `src/engine/math/fraction.ts`, `src/engine/math/round.ts`, `src/engine/accounting/depreciation.ts`, `src/engine/finance/interest.ts`
- Test: `tests/unit/engine/money.test.ts`, `fraction.test.ts`, `depreciation.test.ts`, `interest.test.ts`

**Interfaces:**
```ts
// money.ts
export function formatRupees(n: number, opts?: { paise?: boolean; brackets?: boolean }): string;  // 120000 → '₹ 1,20,000'; -4500 brackets → '(₹ 4,500)'
export function formatPercent(n: number, dp?: number): string;         // 12.5 → '12.5%'
export function isWhole(n: number): boolean; export function roundTo(n: number, dp: number): number;
// fraction.ts
export class Fraction { constructor(n: number, d: number); add/sub/mul/div(f: Fraction): Fraction; eq(f): boolean; toNumber(): number; toString(): string /* lowest terms, '3/2' */; static from(n: number, maxDen?: number): Fraction }
// depreciation.ts
export type DepMethod = 'slm' | 'wdv';
export interface DepAsset { cost: number; residual: number; lifeYears?: number; ratePct?: number; purchasedMonth: number /* 1..12 months of first year in use, 12 = full year */ }
export interface YearLine { year: number; opening: number; addition: number; depreciation: number; closing: number }
export function slmAnnual(cost: number, residual: number, lifeYears: number): number;        // (cost − residual) / life
export function slmRateFromLife(cost: number, residual: number, lifeYears: number): number;  // % of cost
export function wdvAnnual(opening: number, ratePct: number): number;
export function schedule(asset: DepAsset, method: DepMethod, years: number, opts?: { prorata: boolean }): YearLine[];
export interface Disposal { bookValueAtSale: number; depreciationToSale: number; profitOrLoss: number }  // +profit / −loss
export function disposal(asset: DepAsset, method: DepMethod, yearsHeld: number, monthsInSaleYear: number, saleProceeds: number, prorata: boolean): Disposal;
export function changeOfMethodProspective(bookValue: number, newMethod: DepMethod, p: { ratePct?: number; remainingLife?: number; residual?: number }): number; // next year's charge
export function revisedLifeCharge(bookValue: number, residual: number, remainingLife: number): number;
export function amortisation(cost: number, lifeYears: number, residual?: number): number;
// interest.ts
export function simpleInterest(p: number, ratePct: number, years: number): number;
export type Compounding = 1 | 2 | 4 | 12;
export function compoundAmount(p: number, ratePct: number, years: number, m?: Compounding): number;
export function compoundInterest(p: number, ratePct: number, years: number, m?: Compounding): number;
export function effectiveRate(nominalPct: number, m: Compounding): number;   // percent, e.g. 6.09
export function nominalFromEffective(effectivePct: number, m: Compounding): number;
export function ciMinusSi(p: number, ratePct: number, years: 2 | 3): number;  // exact closed forms
export function yearsToReach(p: number, target: number, ratePct: number, m?: Compounding): number;   // real number, via log
export function reducingBalanceValue(cost: number, ratePct: number, years: number): number;
export function rateFromReducingBalance(cost: number, value: number, years: number): number;    // percent
```

- [ ] **Step 1: Write failing tests** with hand-verified values: `slm 10% on 1,00,000 residual 0 life 10 → 10,000`; `wdv 15% second year on 28,54,000 opening → 4,28,100`; `pro-rata 9 months`; `disposal: cost 2,16,000 WDV 15% sold after 3 months of year 2 at 82,000 → loss` (compute by hand in the test comment); `change of method prospective`; `amortisation`; `CI on 10,000 at 10% for 2 years = 2,100`; `effective rate 6% half-yearly = 6.09`; `ciMinusSi 2 years = P(r/100)^2` (10,000, 10% → 100); `compound quarterly 7,000 at 10% for 3 years ≈ 9,411.3` (tolerance 0.1); `fraction 6/4 → '3/2'`; `formatRupees(120000) → '₹ 1,20,000'`; `formatRupees(-4500,{brackets:true}) → '(₹ 4,500)'`.
- [ ] **Step 2: Run** — FAIL. **Step 3: Implement** (pure functions; no rounding inside except where a signature says percent). **Step 4: Run** — PASS.
- [ ] **Step 5: Commit** `feat(engine): money, fractions, depreciation and interest engines`.

---

### Task 5: Harness checks and one passing sample template per kind

**Files:**
- Create: `src/generators/harness.ts`, `src/generators/samples/{mcq,tf,numeric,entry,format,set,long}.sample.ts`, `src/generators/samples/index.ts`
- Test: `tests/unit/content/harness.test.ts`

**Interfaces:**
```ts
// harness.ts
export interface HarnessIssue { templateId: string; seed: number; rule: string; detail: string }
export interface HarnessOptions { seeds: number /* 300 */; maxRejectRate: number /* 0.25 */; denylist: string[] }
export function visibleStrings(q: Question): string[];                       // every learner-facing string incl. options, hints, working, explanation, table cells
export function checkQuestion(t: Template, q: Question, seed: number, opts: HarnessOptions): HarnessIssue[];
export function runHarness(templates: Template[], opts: HarnessOptions): { issues: HarnessIssue[]; rejectRate: Record<string, number>; perTemplate: Record<string, { built: number; rejected: number }> };
export const TEXT_RULES: { name: string; test: (s: string) => boolean }[];   // placeholder, todo, double-space, edge-space, pronoun, denylist
```
Rules `checkQuestion` enforces (names used in `rule`): `verify` (t.verify(q) true), `options-distinct`, `answer-present` (mcq answer id among options), `key-mistake-shown` (if any error has `key`, it is among options), `clean-numbers` (numeric answers whole for `rupees|count`, ≤ 2 dp for `percent`, ratio in lowest terms in `display`), `text:<rule>` for each TEXT_RULE, `size` (prompt text ≤ 1 200 chars; format rows ≤ 25; set items ≤ 10), `stable-id` (building the same seed twice gives deep-equal questions), `hints` (1–3 hints), `working` (≥ 1 step), `conventions-stated` (numeric/entry/format questions have ≥ 1 convention string), `marks-positive`.
Samples: one minimal template per kind (e.g. `sample.mcq` asks a simple-interest multiple choice using `simpleInterest`) that passes all rules; exported as `sampleTemplates`.

- [ ] **Step 1: Write failing tests**: `sample templates pass the harness over 300 seeds` (zero issues), `harness flags a gendered pronoun` (fixture template with "his account" → issue rule `text:pronoun`), `harness flags missing key mistake`, `harness flags unstable id`, `reject rate above limit is an issue`.
- [ ] **Step 2: Run** — FAIL. **Step 3: Implement** harness and samples. **Step 4: Run** — PASS (300 seeds × 7 samples must finish under 5 s).
- [ ] **Step 5: Commit** `feat(generators): harness rules and passing sample templates for every kind`.

---

### Task 6: Pack schema, level specs, catalogue and outline generation

**Files:**
- Create: `src/content/schema.ts`, `src/content/pack.ts` (LevelSpec helpers), `scripts/catalogue.ts`, `src/generated/.gitkeep`
- Test: `tests/unit/content/schema.test.ts`, `tests/unit/content/catalogue.test.ts`

**Interfaces:**
```ts
// src/content/types.ts (append)
export interface Concept { id: string; title: string; oneLiner: string; links: string[] }
export type LessonBlock = { type: 'text'; md: string } | { type: 'example'; title: string; md: string; table?: Table } | { type: 'steps'; title: string; steps: { title: string; md: string }[] } | { type: 'table'; table: Table } | { type: 'diagram'; svg: string; alt: string } | { type: 'check'; question: Question } | { type: 'why'; md: string };
export interface Card { id: string; conceptId: string; front: string; back: string; example: string; usualMistake: string }
export type LevelKind = 'lesson' | 'cards' | 'recognition' | 'practice' | 'guided' | 'medium' | 'complex' | 'mixed' | 'challenge' | 'lookback' | 'long';
export interface QuestionSource { templateIds?: string[]; difficulty?: Difficulty[]; kinds?: QuestionKind[]; conceptIds?: string[]; handwrittenIds?: string[]; topicIds?: string[] /* lookback */ }
export interface LevelSpec { id: string; kind: LevelKind; title: string; count: number; passMark: number; source: QuestionSource; hintsOpen?: boolean; timerSeconds?: number }
export interface TopicPack { topic: { id: string; courseId: CourseId; unitId: string; unitTitle: string; title: string; summary: string; order: number }; concepts: Concept[]; lesson: LessonBlock[]; cards: Card[]; handwritten: Question[]; ladder: LevelSpec[]; glossary: { term: string; definition: string }[] }
// src/content/schema.ts
export const questionSchema: z.ZodType<Question>; export const topicPackSchema: z.ZodType<TopicPack>;
export function validatePack(p: unknown): { ok: true; pack: TopicPack } | { ok: false; errors: string[] };
// extra rules beyond shape: 5–9 concepts; ≥12 cards (≥15 when topic.courseId is 'L' or the pack sets theory:true); lesson has 3–6 non-check blocks and ≥1 'why'; ladder starts lesson, cards; level ids `<topicId>.L<nn>` sequential; every conceptId referenced exists; passMark 0<x≤1
// src/generated/outline.json shape
export interface Outline { generatedAt: string; courses: { id: CourseId; title: string; units: { id: string; title: string; topics: { id: string; title: string; summary: string; order: number; levels: { id: string; kind: LevelKind; title: string }[]; counts: { concepts: number; cards: number; handwritten: number; templates: number } }[] }[] }[] }
// src/generated/catalogue.ts (generated)
export const catalogue: Record<string, { pack: () => Promise<{ pack: TopicPack }>; templates: () => Promise<{ templates: Template[] }> }>;
export const allTopicIds: string[];
```
`scripts/catalogue.ts` (run with `tsx`): globs `src/content/[ALQE]/*.pack.ts` and `src/generators/[ALQE]/*.ts`, imports each, validates packs, writes `outline.json` and `catalogue.ts` (deterministic ordering by course then `topic.order`). Course titles: A "Accounting", L "Business Laws", Q "Quantitative Aptitude", E "Business Economics".

- [ ] **Step 1: Write failing tests**: `validatePack rejects fewer than 5 concepts`, `validatePack rejects ladder not starting with lesson and cards`, `validatePack rejects unknown conceptId in card`, `catalogue script writes outline with topic counts` (run the script's exported `generateCatalogue(rootDir)` against `tests/fixtures/content-root/` containing one fixture pack and template file; assert outline JSON and that the generated catalogue text contains the topic id).
- [ ] **Step 2: Run** — FAIL. **Step 3: Implement**; the script exports `generateCatalogue(rootDir: string, outDir: string): Promise<Outline>` and has a CLI entry guarded by `import.meta.url` check. **Step 4: Run** — PASS; also run `npm run catalogue` (writes empty-course outline since no real packs yet).
- [ ] **Step 5: Commit** `feat(content): pack schema, level specs and catalogue generation`.

---

### Task 7: A09 Depreciation — generators part 1 (numeric, true/false, MCQ)

**Files:**
- Create: `src/generators/A/A09.ts` (exports `templates`), `src/generators/A/A09.shared.ts` (scenario names, asset types, prompt builders)
- Test: `tests/unit/content/A09.test.ts` (harness over all A09 templates + hand-checked spot values)

**Interfaces:**
- Consumes: Task 4 depreciation engine; Task 2 api; Task 5 harness.
- Produces: templates with these ids, kinds and difficulty (concept ids in brackets; concepts defined in Task 9):

| Template id | Kind | Diff | What varies |
|---|---|---|---|
| A09.slm-annual | numeric | E | cost 50k–20L step 10k, residual 0–10%, life 4–10 [c1] |
| A09.slm-rate-from-life | numeric(percent) | E | life, residual [c1] |
| A09.wdv-annual | numeric | E | opening, rate 10–25 step 5 [c2] |
| A09.wdv-second-year | numeric | M | cost, rate, 2 years [c2] |
| A09.book-value-after-n | numeric | M | method, n 2–4 [c1,c2] |
| A09.prorata-purchase | numeric | M | month of purchase, method; states "months in use" [c3] |
| A09.prorata-two-assets | numeric | C | two purchases in year, one mid-year; total charge [c3] |
| A09.residual-from-charge | numeric | M | given annual SLM charge, life, cost → residual [c1] |
| A09.disposal-slm-profit | numeric | M | sale after whole years; sign of result asked as profit/loss amount [c4] |
| A09.disposal-wdv-prorata | numeric | C | sale mid-year, WDV, pro-rata; distracting extra fact (installation cost already capitalised) [c4] |
| A09.change-method-prospective | numeric | C | WDV→SLM from book value over remaining life [c5] |
| A09.revised-life | numeric | C | life revised after k years [c5] |
| A09.amortise-intangible | numeric | E | licence/software cost, life [c6] |
| A09.total-dep-mixed-assets | numeric | C | 3 assets, mixed methods, one bought mid-year [c3] |
| A09.cost-to-capitalise | numeric | E | list of 5 outlays, 2 are revenue (repairs, insurance) [c1] |
| A09.tf-wdv-uniform-charge | tf | E | statement variants about WDV + repairs [c2] |
| A09.tf-land-not-depreciated | tf | E | [c1] |
| A09.tf-change-method-retrospective | tf | M | [c5] |
| A09.tf-depreciation-cash | tf | E | depreciation as source/outflow of cash [c1] |
| A09.tf-amortisation-vs-depreciation | tf | E | [c6] |
| A09.tf-provision-account-asset-at-cost | tf | M | [c7] |
| A09.mcq-identify-method | mcq | E | from pattern of charges [c1,c2] |
| A09.mcq-factor-not-relevant | mcq | E | factors in measurement [c1] |
| A09.mcq-effect-on-profit | mcq | M | omission/over-charge effect [c7] |
| A09.mcq-cause-of-depreciation | mcq | E | [c1] |
| A09.mcq-method-suits-asset | mcq | M | [c2] |

Every numeric template's `errors` include the key mistake (e.g. SLM: ignoring residual; WDV: charging on cost not opening; pro-rata: full year; disposal: comparing proceeds with cost). Every prompt states the convention strings required by house rules §4.2 (method, rate, pro-rata basis, year end 31 March).

- [ ] **Step 1: Write failing test** `A09.test.ts`: `all A09 templates pass the harness over 300 seeds`, `A09 has at least 26 templates after part 1`, spot checks: build `A09.slm-annual` seed 1 and recompute the answer from the prompt's numbers via the engine in the test.
- [ ] **Step 2: Run** — FAIL. **Step 3: Implement** the 26 templates using `A09.shared.ts` helpers (`assetScenario(rng)` → `{ owner, asset, cost, ... }` with ≥ 6 asset types and ≥ 8 owner names; `yearEnd()`), engine calls for every number, `verify` recomputing by an alternative route (e.g. SLM verified by summing a schedule; WDV verified by closed form `cost·(1−r)^n`; disposal verified by schedule vs formula). Reject seeds whose answers are not whole rupees.
- [ ] **Step 4: Run** — PASS. **Step 5: Commit** `content(A09): depreciation generators part 1 (numeric, tf, mcq)`.

---

### Task 8: A09 Depreciation — generators part 2 (entry, format, set, long)

**Files:**
- Modify: `src/generators/A/A09.ts` (append), `src/generators/A/A09.shared.ts`
- Test: extend `tests/unit/content/A09.test.ts`

**Produces** (ids, kind, difficulty):

| Template id | Kind | Diff | Content |
|---|---|---|---|
| A09.entry-purchase-with-installation | entry | E | Machinery a/c Dr (cost+installation) / Bank; distractor accounts: Installation Expenses, Purchases |
| A09.entry-annual-charge-direct | entry | E | Depreciation a/c Dr / Asset |
| A09.entry-annual-charge-provision | entry | M | Depreciation a/c Dr / Provision for Depreciation |
| A09.entry-transfer-to-pl | entry | E | P&L Dr / Depreciation |
| A09.entry-disposal-loss | entry | M | Bank Dr, Loss on Sale Dr / Asset (after depreciation to date) |
| A09.entry-disposal-provision-method | entry | C | Provision for Dep Dr, Bank Dr, (Loss) / Asset at cost |
| A09.format-asset-account-one-year | format | M | Asset a/c: To Bank, By Depreciation, By Balance c/d; given: opening balance |
| A09.format-asset-account-disposal | format | C | 3 years, disposal in year 3, pro-rata; rows ≤ 14; labels palette with 4 distractors (e.g. "To Profit on Sale" when it is a loss) |
| A09.format-provision-account | format | C | Provision for Depreciation a/c over 2 years with disposal transfer |
| A09.set-journalise-year | set | M | 4 items: purchase, annual charge, sale, transfer to P&L (each an entry sub-question) |
| A09.long-slm-vs-wdv | long | E | steps: meaning of each (1+1), basis (1), effect on charge over time (1), suitable assets (1) = 5 marks |
| A09.long-factors-of-depreciation | long | E | 4 steps = 4 marks |
| A09.long-objectives-of-depreciation | long | M | 4 steps = 4 marks |

Format conventions: columns `['Date', 'Particulars', '₹']` on each side are modelled as `columns: ['Dr ₹', 'Cr ₹']` with rows labelled `To …`/`By …`; `alternatives` map e.g. `'By Depreciation A/c' → ['By Depreciation', 'By Depreciation Account']`.

- [ ] **Step 1: Write failing tests**: `A09 has at least 35 templates`, `format disposal template never offers both profit and loss labels as correct` (build 50 seeds: exactly one of the two labels appears in `answer` rows), `set items are independently markable` (mark each item via Task 3 `mark`).
- [ ] **Step 2: Run** — FAIL. **Step 3: Implement.** **Step 4: Run** — PASS (harness for all 39 templates under 20 s).
- [ ] **Step 5: Commit** `content(A09): depreciation generators part 2 (entry, format, set, long)`.

---

### Task 9: A09 Depreciation — topic pack (concepts, lesson, cards, hand-written, ladder)

**Files:**
- Create: `src/content/A/A09.pack.ts`
- Test: `tests/unit/content/A09.pack.test.ts`

**Produces:** `export const pack: TopicPack` with
- `topic: { id: 'A09', courseId: 'A', unitId: 'A-U5', unitTitle: 'Depreciation and Amortisation', title: 'Depreciation and amortisation', order: 9 }`
- concepts `c1` what depreciation is and the factors (cost, residual, useful life) · `c2` straight-line vs written-down value · `c3` part-year charges · `c4` selling or scrapping an asset · `c5` changing the method or the estimated life · `c6` intangible assets and amortisation · `c7` recording: asset account vs provision for depreciation account.
- lesson: 5 blocks + 1 `why` + 2 `check` questions (hand-written literals), opening with a concrete delivery-van story before any formula.
- 14 cards (≥ 2 per concept) each with `example` and `usualMistake`.
- 12 hand-written questions `hw:A09:01..12` across kinds (3 tf, 3 mcq, 3 numeric, 1 entry, 1 format, 1 long), all original.
- ladder (ids `A09.L01..L11`): lesson · cards · recognition (10; tf+mcq easy; pass 0.8) · practice (8 numeric easy; 0.7) · guided (6 medium, hintsOpen; 0.7) · medium-methods (8: slm/wdv/prorata templates; 0.7) · medium-disposal (8; 0.7) · complex (6; 0.7) · mixed (10 all kinds/difficulties; 0.7) · challenge (10, timerSeconds by kind table in Task 15; 0.6) · long (1 format A09.format-asset-account-disposal + 1 long; 0.6).
- glossary 10 terms.

- [ ] **Step 1: Write failing test**: `A09 pack validates`, `every templateId referenced by the ladder exists in A09 templates`, `hand-written questions pass checkQuestion text and marks rules`, `lesson check questions are markable`.
- [ ] **Step 2: Run** — FAIL. **Step 3: Write the pack** (original prose; house rules §4.1–4.2). **Step 4: Run** — PASS; run `npm run catalogue` and confirm `outline.json` lists A09 with 11 levels.
- [ ] **Step 5: Commit** `content(A09): depreciation topic pack`.

---

### Task 10: Q05 Simple and compound interest — generators and pack

**Files:**
- Create: `src/generators/Q/Q05.ts`, `src/generators/Q/Q05.shared.ts`, `src/content/Q/Q05.pack.ts`
- Test: `tests/unit/content/Q05.test.ts`, `tests/unit/content/Q05.pack.test.ts`

**Produces:** 35 `mcq` templates (Paper 3 is MCQ-only; numeric answers are rendered as options with the key mistake present), concepts `c1` interest vocabulary and simple interest · `c2` finding rate, time or principal · `c3` compound interest and compounding frequency · `c4` effective vs nominal rate · `c5` difference between CI and SI · `c6` growth, doubling and depreciation by reducing balance · `c7` reading a question for its convention (days, months, "per annum", "payable half-yearly").

| Template ids (difficulty) |
|---|
| E: si-interest, si-amount, si-rate, si-time, si-principal, ci-amount-annual, ci-interest-annual-2y, effective-rate-halfyearly, effective-rate-quarterly, definition-mcq (terms), reducing-balance-value, si-vs-ci-first-year-equal, ci-amount-monthly-1y, rule-identify-formula |
| M: si-two-sums-two-rates, si-sum-from-two-periods, si-ratio-of-interests, ci-rate-from-amounts, ci-time-from-doubling-log, ci-principal-from-amount, ci-quarterly-amount, ci-halfyearly-interest, effective-compare-two-offers, nominal-from-effective, ci-minus-si-2y, ci-minus-si-3y, population-growth, depreciation-find-rate, amount-two-successive-rates |
| C: ci-split-sum-equal-amounts, ci-difference-given-find-principal, effective-rate-from-ci-minus-si, si-ci-mixed-investment, continuous-growth-approx-with-table (uses a given factor table) , loan-equal-rates-comparison |

Pack: lesson 5 blocks + why + 2 checks; 12 cards; 10 hand-written MCQs `hw:Q05:01..10`; ladder `Q05.L01..L10`: lesson · cards · recognition (10; 0.8) · practice (10 easy; 0.7) · guided (8 medium hintsOpen; 0.7) · medium-simple (10; 0.7) · medium-compound (10; 0.7) · complex (8; 0.7) · mixed (12; 0.7) · challenge (20, `timerSeconds: 45`, pass 0.6; result screen shows the negative-marking net score `correct − 0.25 × wrong`).

- [ ] **Step 1: Write failing tests**: `all Q05 templates pass the harness`, `Q05 has 35 templates`, `every Q05 option list has exactly 4 distinct options and the key mistake`, `Q05 pack validates and references existing templates`.
- [ ] **Step 2: Run** — FAIL. **Step 3: Implement** using Task 4 interest engine; each `verify` recomputes by an alternative route (e.g. CI amount verified by iterating periods; effective rate verified by compounding ₹100 for a year). Reject seeds producing amounts that are not whole rupees unless the template explicitly works in paise with `display` to 2 dp.
- [ ] **Step 4: Run** — PASS; `npm run catalogue` shows Q05. **Step 5: Commit** `content(Q05): interest generators and topic pack`.

---

### Task 11: Content report, content hash and originality audit scripts

**Files:**
- Create: `scripts/content-report.ts`, `scripts/content-hash.ts`, `scripts/audit-originality.ts`, `src/generated/content-hash.json`
- Test: `tests/unit/content/content-hash.test.ts`, `tests/unit/content/audit.test.ts`, `tests/unit/content/report.test.ts`

**Interfaces:**
```ts
// content-report.ts
export function renderTemplateReport(t: Template, seeds: number[] /* default [1,2,3] */): string;  // markdown: prompt, options with ✓, answer, working, every wrong option's `why`, hints, conventions
export function writeReports(outDir: string /* docs/reports */, topicIds?: string[]): Promise<string[]>;
// content-hash.ts
export function templateHash(t: Template): string;      // sha256 of JSON of questions for seeds 1..50 (sorted keys)
export function computeHashes(templates: Template[]): Record<string /* `${id}@${version}` */, string>;
export function diffHashes(prev: Record<string,string>, next: Record<string,string>): { changed: string[]; added: string[]; removed: string[] };
// audit-originality.ts
export const GENERIC_PATTERNS: RegExp[];   // /\bthe book\b/i, /\bthe author\b/i, /\bas given in\b/i, /\bpage\s+\d+/i, /\bISBN\b/, /\bpublisher\b/i, /study material\b/i (in src/ and app/ only), /\brefer(?:ence)? material\b/i
export function loadDenylist(): string[];   // from env ORIGINALITY_DENYLIST (newline separated) or file .audit/denylist.txt (gitignored); empty list allowed with a warning
export function auditPaths(globs: string[], denylist: string[]): { file: string; category: 'denylist' | 'generic' | 'filename' }[];   // never prints the matched text, only file and category
```
Tests pin: the hash test reads `src/generated/content-hash.json` and fails with message `content changed for <id>; bump version and run content:hash` when a released template's hash differs; a new version key is allowed only if the old key is removed in the same change.

- [ ] **Step 1: Write failing tests**: `templateHash is stable across runs`, `diffHashes reports changed ids`, `released content hash matches` (skips when file is empty), `audit flags a generic source phrase in a fixture file without printing it`, `audit flags a denylisted word from env`, `report includes every wrong option's why`.
- [ ] **Step 2: Run** — FAIL. **Step 3: Implement** scripts (CLI entries via tsx; `audit:originality` scans `src/**`, `app/**`, `public/**`, `docs/**`, `tests/**`, `scripts/**`, `.github/**`, `package.json`, `README.md`, and file names; exits 1 on any finding). Add `docs/reports/` and `.audit/` to `.gitignore`. Run `npm run content:hash` to pin A09 and Q05.
- [ ] **Step 4: Run** tests and `npm run audit:originality` — PASS, zero findings. **Step 5: Commit** `feat(scripts): content report, content hash pin and originality audit`.

---

### Task 12: Storage — Dexie schema, event log, learners, settings, memory fallback

**Files:**
- Create: `src/storage/db.ts`, `src/storage/events.ts`, `src/storage/learners.ts`, `src/storage/settings.ts`, `src/storage/memory.ts`, `src/storage/index.ts`
- Test: `tests/unit/storage/*.test.ts` (uses `fake-indexeddb/auto`)

**Interfaces:**
```ts
export interface Learner { id: string; nickname: string; courseId: CourseId; createdAt: number; dailyGoalXp: 20 | 50 | 100 | 200; avatar: number }
export type EventType = 'learner_created' | 'learner_updated' | 'learner_deleted' | 'course_switched' | 'attempt' | 'level_result' | 'card_review' | 'xp' | 'session_started' | 'session_abandoned';
export interface StoredEvent<T extends EventType = EventType> { id?: number; learnerId: string; courseId: CourseId; type: T; at: number; payload: EventPayload[T] }
export interface EventPayload {
  attempt: { sessionId: string; levelId: string; questionId: string; templateId: string; conceptId: string; kind: QuestionKind; difficulty: Difficulty; response: Response; result: MarkResult; hintsUsed: number; ms: number };
  level_result: { sessionId: string; levelId: string; score: number; max: number; passed: boolean; stars: 0|1|2|3; questionIds: string[] };
  card_review: { cardId: string; topicId: string; grade: 'again' | 'good' | 'easy'; nextDue: number; state: 'new' | 'learning' | 'known' };
  xp: { amount: number; reason: 'answer' | 'first_try' | 'level_pass' | 'challenge_pass' | 'hint' | 'daily_goal' | 'card' };
  session_started: { sessionId: string; levelId: string; seed: string; questionIds: string[] };
  session_abandoned: { sessionId: string };
  learner_created: Learner; learner_updated: Partial<Learner>; learner_deleted: {}; course_switched: { from: CourseId; to: CourseId };
}
export interface DeviceSettings { theme: 'light' | 'dark' | 'system'; reducedMotion: 'system' | 'on'; celebrations: boolean; sound: boolean; challengeTimer: boolean; unlockAll: boolean; activeLearnerId: string | null; storageWarningSeen: boolean }
export interface Store {   // the only API the rest of the app sees
  appendEvents(events: StoredEvent[]): Promise<void>;                 // one transaction
  eventsFor(learnerId: string, opts?: { courseId?: CourseId; since?: number }): Promise<StoredEvent[]>;
  listLearners(): Promise<Learner[]>; createLearner(l: Omit<Learner,'id'|'createdAt'>): Promise<Learner>; updateLearner(id: string, patch: Partial<Learner>): Promise<void>; deleteLearner(id: string): Promise<void>;  // delete removes learner + all its events in one transaction
  getSettings(): Promise<DeviceSettings>; setSettings(patch: Partial<DeviceSettings>): Promise<DeviceSettings>;
  dump(): Promise<{ learners: Learner[]; events: StoredEvent[]; settings: DeviceSettings }>; replaceAll(d: ReturnType<Store['dump']> extends Promise<infer D> ? D : never): Promise<void>;
  readonly persistent: boolean;
}
export async function openStore(): Promise<Store>;   // tries Dexie db 'foundation-ladder' v1 (tables learners 'id', events '++id, learnerId, [learnerId+courseId], at', settings 'key'); on failure returns memory store with persistent=false
export const DEFAULT_SETTINGS: DeviceSettings;
```

- [ ] **Step 1: Write failing tests**: `appendEvents writes all or nothing` (inject a failing second event via invalid learnerId FK check → zero rows), `eventsFor filters by course and since`, `deleteLearner removes its events`, `settings persist patch`, `falls back to memory store when indexedDB open fails` (stub `indexedDB.open` to throw; `persistent === false`, operations still work), `dump and replaceAll round trip`.
- [ ] **Step 2: Run** — FAIL. **Step 3: Implement.** **Step 4: Run** — PASS. **Step 5: Commit** `feat(storage): dexie event log, learners, settings and memory fallback`.

---

### Task 13: Progress derivation, backup and restore

**Files:**
- Create: `src/learning/progress.ts`, `src/storage/backup.ts`
- Test: `tests/unit/learning/progress.test.ts`, `tests/unit/storage/backup.test.ts`

**Interfaces:**
```ts
// progress.ts (pure)
export interface LevelProgress { levelId: string; bestScore: number; stars: 0|1|2|3; passed: boolean; attempts: number; lastAt: number }
export interface OpenSession { sessionId: string; levelId: string; seed: string; questionIds: string[]; answered: number; startedAt: number }
export interface Progress { xpTotal: number; xpToday: number; streak: number; lastActiveDay: string | null; levels: Record<string, LevelProgress>; openSession: OpenSession | null; conceptStats: Record<string, { attempts: number; correctWeighted: number; totalWeighted: number; lastAt: number }>; cards: Record<string, { state: 'new'|'learning'|'known'; due: number; interval: number }>; personalBests: Record<string /* levelId */, number> }
export function deriveProgress(events: StoredEvent[], now: number, tz?: string): Progress;   // day boundary in local time; streak counts consecutive days with ≥ 1 level_result or ≥ 10 xp; today's gap does not break the streak until the day ends
export function dayKey(ts: number, tz?: string): string;   // 'YYYY-MM-DD'
// backup.ts
export interface BackupFile { app: 'foundation-ladder'; schemaVersion: 1; exportedAt: string; learners: Learner[]; events: StoredEvent[]; settings: DeviceSettings }
export function exportBackup(store: Store): Promise<BackupFile>;
export type BackupValidation = { ok: true; file: BackupFile; preview: { learners: { nickname: string; courseId: CourseId; events: number; xp: number }[]; exportedAt: string } } | { ok: false; reason: string };
export function validateBackup(json: unknown): BackupValidation;   // zod; rejects schemaVersion > 1, unknown event types, missing learner refs
export function importBackup(store: Store, file: BackupFile, mode: 'replace' | 'merge'): Promise<{ learnersAdded: number; eventsAdded: number }>;  // merge dedupes events by (learnerId, type, at, sessionId/questionId) and never deletes
```

- [ ] **Step 1: Write failing tests**: `derives xp, stars and best score per level`, `streak counts consecutive local days and survives today being empty`, `streak breaks after a missed day`, `resumes an unfinished level session` (session_started + 3 attempts, no level_result → `openSession.answered === 3`), `conceptStats weight complex answers 2x`, `exportBackup round-trips through validateBackup`, `rejects backup with higher schemaVersion`, `rejects backup with invalid event`, `merge import does not duplicate events`, `replace import overwrites`.
- [ ] **Step 2: Run** — FAIL. **Step 3: Implement.** **Step 4: Run** — PASS. **Step 5: Commit** `feat(learning): progress derivation; feat(storage): versioned backup and restore`.

---

### Task 14: Learning — ladder sessions, unlocking, mastery, cards SRS, XP rules

**Files:**
- Create: `src/learning/ladder.ts`, `src/learning/mastery.ts`, `src/learning/srs.ts`, `src/learning/xp.ts`, `src/learning/load.ts`
- Test: `tests/unit/learning/{ladder,mastery,srs,xp}.test.ts`

**Interfaces:**
```ts
// load.ts
export async function loadTopic(topicId: string): Promise<{ pack: TopicPack; templates: Template[] }>;   // via generated catalogue; memoised
// ladder.ts
export interface SessionPlan { sessionId: string; levelId: string; seed: string; questions: Question[]; hintsOpen: boolean; timerSeconds?: number; passMark: number }
export function planSession(pack: TopicPack, templates: Template[], level: LevelSpec, learnerId: string, attemptNo: number): SessionPlan;
// seed = `${learnerId}:${level.id}:${attemptNo}`; picks handwritten by id, then generator questions: filter templates by source, round-robin across templates, seed per question = int from rng; no two questions from the same template unless templates < count
export function rebuildSession(pack: TopicPack, templates: Template[], level: LevelSpec, questionIds: string[]): Question[];   // exact rebuild from ids (gen:… parsed; hw:… looked up)
export function isUnlocked(ladder: LevelSpec[], levelId: string, progress: Progress, unlockAll: boolean): boolean;   // first two levels always; else previous passed
export function starsFor(score: number, max: number, passMark: number): 0|1|2|3;   // < pass 0; pass 1; ≥ 0.85 2; 1.0 3
// mastery.ts
export function conceptMastery(stats: Progress['conceptStats'][string] | undefined): number;   // 0..100 = 100·correctWeighted/totalWeighted, 0 if < 1 attempt
export function weakConcepts(progress: Progress, concepts: Concept[], minAttempts?: number /* 5 */, threshold?: number /* 60 */): string[];
// srs.ts
export function nextReview(prev: { state: 'new'|'learning'|'known'; interval: number } | undefined, grade: 'again'|'good'|'easy', now: number): { state: 'new'|'learning'|'known'; interval: number; due: number };
// new/again → learning, interval 0, due now+10min; learning+good → known? no: learning+good → learning interval 1d; learning+easy → known 3d; known+good → interval×2.5 (cap 60d); known+easy → ×4 (cap 60d); known+again → learning 0
export function dueCards(progress: Progress, cards: Card[], now: number): Card[];   // new cards first (max 10 per session), then due by due asc
// xp.ts
export const XP = { answer: 10, firstTry: 5, hint: -2, levelPass: 50, challengePass: 80, card: 2, dailyGoalBonus: 25 } as const;
export function xpForAttempt(result: MarkResult, hintsUsed: number, firstTry: boolean): number;
```

- [ ] **Step 1: Write failing tests**: `planSession is deterministic for the same learner, level and attempt`, `planSession differs across attempts`, `planSession never repeats a template when enough templates exist`, `rebuildSession reproduces identical questions`, `isUnlocked respects pass and unlockAll`, `stars thresholds`, `srs transitions table`, `dueCards caps new cards at 10`, `weakConcepts needs 5 attempts`, `xpForAttempt applies hint cost but never below 0`.
- [ ] **Step 2: Run** — FAIL. **Step 3: Implement.** **Step 4: Run** — PASS. **Step 5: Commit** `feat(learning): session planning, unlocking, mastery, srs and xp rules`.

---

### Task 15: Play — session reducer and timer

**Files:**
- Create: `src/play/session.ts`, `src/play/timer.ts`
- Test: `tests/unit/play/session.test.ts`, `tests/unit/play/timer.test.ts`

**Interfaces:**
```ts
export const TIMER_BY_KIND: Record<QuestionKind, number | null> = { mcq: 45, tf: 45, numeric: 90, entry: 150, format: 300, set: 300, long: null };
export interface SessionState { plan: SessionPlan; index: number; phase: 'answering' | 'feedback' | 'done'; attempts: { questionId: string; response: Response; result: MarkResult; hintsUsed: number; ms: number }[]; hintsOpen: number; startedAt: number; questionStartedAt: number; timer: { remainingMs: number; running: boolean } | null }
export type SessionAction = { type: 'answer'; response: Response; now: number } | { type: 'hint'; now: number } | { type: 'next'; now: number } | { type: 'timeout'; now: number } | { type: 'pause'; now: number } | { type: 'resume'; now: number } | { type: 'tick'; now: number } | { type: 'try_similar'; question: Question };
export function createSession(plan: SessionPlan, timerEnabled: boolean, now: number, resumeAttempts?: SessionState['attempts']): SessionState;
export function reduce(s: SessionState, a: SessionAction): SessionState;   // pure
export function summary(s: SessionState): { score: number; max: number; passed: boolean; stars: 0|1|2|3; netNegative?: number /* mcq-only levels: correct − 0.25·wrong */ };
export function eventsForAttempt(s: SessionState, learner: Learner, attemptIndex: number): StoredEvent[];   // attempt + xp events
export function eventsForCompletion(s: SessionState, learner: Learner): StoredEvent[];   // level_result + xp; written in ONE appendEvents call
// timer.ts: useCountdown(remainingMs, running, onTimeout) — rAF/interval hook; subscribes to document visibilitychange: hidden → dispatch pause, visible → resume
```

- [ ] **Step 1: Write failing tests**: `answer moves to feedback and records result`, `hint increments hintsUsed and xp cost applies`, `timeout counts as wrong attempt` (`result.correct false`, `response.kind 'timeout'`), `pauses timer when hidden` (reduce pause/resume: remainingMs unchanged across the gap), `summary netNegative for mcq-only plan`, `resume from attempts starts at next unanswered`, `try_similar replaces current question keeping index`.
- [ ] **Step 2: Run** — FAIL. **Step 3: Implement.** **Step 4: Run** — PASS. **Step 5: Commit** `feat(play): session reducer, timers and event mapping`.

---

### Task 16: UI foundation — theme, layout, learners, settings, home

**Files:**
- Create: `src/ui/theme/{tokens.css,ThemeProvider.tsx,useTheme.ts}`, `src/ui/components/{Button,Card,Sheet,Toast,ProgressRing,EmptyState}.tsx`, `src/ui/store/StoreProvider.tsx` (opens store, exposes `useStore()`, `useLearner()`, `useProgress()` via `useLiveQuery` on events), `app/layout.tsx` (nav: Home, Learn, Cards, Settings), `app/page.tsx`, `app/learners/page.tsx`, `app/settings/page.tsx`, `app/offline/page.tsx`
- Test: `tests/e2e/smoke.spec.ts` (Task 21 provides config; write the spec now, run it in Task 21)

**Behaviour pinned:**
- First run with no learner → `/learners` create form (nickname ≤ 20 chars, course select, daily goal 20/50/100/200). Creating sets `activeLearnerId`.
- Home: "Continue" card for `openSession` or next unlocked level of the last topic; course card; daily goal ring (`xpToday/dailyGoalXp`); streak; buttons to Learn and Cards. If `store.persistent === false` show a non-dismissable banner "Progress will not be saved on this device after you close the app. Export a backup from Settings."
- Settings: course switch (per learner), nickname, daily goal, theme, reduced motion, celebrations, sound, challenge timer, unlock all levels (device), backup export (downloads `foundation-ladder-backup-YYYY-MM-DD.json`), restore (file picker → `validateBackup` → preview sheet with learner list → choose Merge/Replace → confirm), delete learner (type nickname to confirm), reset progress (confirm).
- Theme tokens in `tokens.css` as CSS variables for light and dark; `data-theme` on `<html>`; reduced motion disables transitions via a root class.

- [ ] **Step 1: Write the e2e smoke spec** (phone viewport): `creates a learner and lands on home`, `theme toggle persists after reload`, `storage warning shows when indexedDB is blocked` (route-level test switch `?__noidb=1` handled in Task 21's test module).
- [ ] **Step 2: Implement** the screens with Tailwind and the components; keep every tappable ≥ 44 px; no hover-only affordances.
- [ ] **Step 3: Run** `npm run check` (lint/typecheck/unit/build) — PASS; manual check at 320 px in the browser pane: no horizontal scroll.
- [ ] **Step 4: Commit** `feat(ui): theme, layout, learners, settings and home screens`.

---

### Task 17: Course and topic ladder screens

**Files:**
- Create: `app/course/[courseId]/page.tsx` (+ `generateStaticParams` → the four courses), `app/topic/[topicId]/page.tsx` (+ `generateStaticParams` from `outline.json`), `src/ui/ladder/{LadderView,LevelNode}.tsx`, `src/ui/course/{UnitList,TopicRow}.tsx`

**Behaviour pinned:** course page lists units → topics with per-topic stars (sum of level stars / 3·levels) and a "Practice" affordance (disabled until Phase 2); topic page shows the ladder vertically with lock/pass/stars states from `isUnlocked`/`Progress`, a "Resume" chip when `openSession.levelId` is in this ladder, and a "Revision sheet" placeholder (Phase 5). Tapping an unlocked level navigates to `/play/?level=<id>`.

- [ ] **Step 1: Add e2e assertions** to `tests/e2e/ladder.spec.ts`: `locked levels are not navigable`, `first two levels are unlocked`.
- [ ] **Step 2: Implement.** **Step 3: `npm run check`** — PASS (build emits `out/topic/A09/index.html` and `out/topic/Q05/index.html`). **Step 4: Commit** `feat(ui): course and topic ladder screens`.

---

### Task 18: Level player with inputs for every kind

**Files:**
- Create: `app/play/page.tsx` (client; reads `level` from `useSearchParams` inside `<Suspense>`), `src/ui/play/{Player,QuestionFrame,Feedback,LevelResult,HintPanel,Countdown}.tsx`, `src/ui/question/{McqInput,TfInput,NumericInput,EntryInput,FormatInput,SetInput,LongInput}.tsx`, `src/ui/question/RichTextView.tsx`

**Behaviour pinned:**
- On mount: load topic, resume `openSession` if its `levelId` matches (via `rebuildSession` + stored attempts), else `planSession` with `attemptNo = progress.levels[levelId]?.attempts ?? 0` and write `session_started`.
- Each answer: `mark` → write attempt (+xp) events immediately; feedback shows correct answer, the named mistake if matched, working steps (collapsible), "Try a similar question" (new seed of the same template; not scored for the level), "Next".
- Hints: closed by default (open in guided levels); opening costs XP (never below 0).
- Inputs: Mcq (4 large buttons, keyboard 1–4), Tf (True/False then reveals reason), Numeric (text input with unit suffix, numeric keypad on mobile via `inputMode="decimal"`, ratio uses `inputMode="text"`), Entry (add line: account picker from `accounts`, Dr/Cr toggle, amount; lines list; totals shown), Format (table: label picker from `labels`, cells per column, `given` rows pre-filled and read-only, add/remove row), Set (stacked items with per-item check), Long (model answer steps with checkboxes and "I wrote this" self-marking; shows marks ticked / total).
- Challenge: `Countdown` per question from `TIMER_BY_KIND` unless settings disable; `visibilitychange` pause.
- Completion: `eventsForCompletion` in a single `appendEvents`; `LevelResult` shows score, stars, XP, netNegative for MCQ-only levels, "Retry", "Next level", short celebration unless disabled.
- Back navigation mid-level: no prompt; attempts are already saved; topic page shows Resume.

- [ ] **Step 1: Write e2e** `tests/e2e/level.spec.ts`: `completes the A09 recognition level on phone` (seeded learner via test switch, answers via visible correct option which the test mode exposes as `data-testid="correct"` only when `NEXT_PUBLIC_TEST_MODE=1`), `persists mid-level progress across reload`, `format input gives part credit`, `challenge timeout shows the answer`.
- [ ] **Step 2: Implement.** **Step 3: `npm run check`** — PASS. **Step 4: Commit** `feat(play): level player and inputs for all question kinds`.

---

### Task 19: Lesson, cards level and cards review screens

**Files:**
- Create: `src/ui/lesson/{LessonView,Block*.tsx}`, `src/ui/cards/{CardFlip,CardsLevel,CardsReview}.tsx`, `app/cards/page.tsx`; lesson and cards levels render inside `Player` when `level.kind` is `lesson`/`cards`.

**Behaviour pinned:** lesson blocks render text (bold + line breaks only), example, steps (accordion), table (horizontal scroll inside the table only), diagram (inline SVG with `role="img"` and alt), `why` callout, `check` (inline question using the same inputs; not scored for XP beyond `XP.answer`). Finishing the lesson writes `level_result` with full marks. Cards level: all topic cards, flip on tap/space, grade Again/Good/Easy → `card_review` events via `nextReview`; completion when every card graded once. Cards review page: `dueCards` across the active course's loaded topics (Phase 1: A09 or Q05 by course) with an empty state.

- [ ] **Step 1: e2e** `tests/e2e/lesson-cards.spec.ts`: `lesson completes and unlocks cards`, `grading cards schedules reviews` (after grading, `/cards/` shows 0 due today for `easy`).
- [ ] **Step 2: Implement.** **Step 3: `npm run check`** — PASS. **Step 4: Commit** `feat(ui): lesson renderer, cards level and cards review`.

---

### Task 20: PWA — manifest, icons, versioned service worker, update and offline UX

**Files:**
- Create: `public/manifest.webmanifest`, `public/icons/` (192, 512, maskable 512; generated from a simple SVG mark with a script `scripts/make-icons.mjs` using `sharp` as a devDependency, or hand-exported PNGs committed), `src/sw/sw.template.js`, `scripts/build-sw.mjs`, `src/ui/pwa/{register.ts,UpdateToast.tsx,OnlineBadge.tsx,InstallHint.tsx}`
- Modify: `package.json` build script → `next build && node scripts/build-sw.mjs`, `app/layout.tsx` (manifest link, theme-color, register SW)

**Interfaces / behaviour:**
- `build-sw.mjs`: walks `out/`, lists every file except `sw.js`, computes `VERSION = sha256(sorted file list + each file's sha256).slice(0,12)`, writes `out/sw.js` from the template with `__VERSION__` and `__PRECACHE__` replaced. Precache excludes nothing in Phase 1 (two topics; total must stay < 3 MB — the script fails the build if the precache total exceeds `PRECACHE_BUDGET_BYTES = 3_000_000`).
- `sw.template.js`: `install` → open cache `fl-${VERSION}` and `addAll` precache in chunks of 20 (so one failed chunk is retried, not the whole list); `activate` → delete caches not matching current version, `clients.claim()`; `fetch` → navigation requests: cache-first for precached HTML else network, fallback `/offline/`; same-origin GET: cache-first; cross-origin: network only; `message {type:'SKIP_WAITING'}` → `skipWaiting()`.
- `register.ts`: registers `/sw.js` after load; on `updatefound` + `installed` with an existing controller → `UpdateToast` ("A new version is ready — Reload"); on controllerchange → reload once. `OnlineBadge` shows "Offline" pill from `navigator.onLine` + events. `InstallHint` listens to `beforeinstallprompt` (Android/desktop) and shows an iOS "Add to Home Screen" hint when `navigator.standalone === false` on iOS Safari; both dismissible, remembered in settings.

- [ ] **Step 1: Write a node test** `tests/unit/pwa/build-sw.test.ts`: run `buildServiceWorker(outDir)` (exported from the script) on a fixture `out/` → produced `sw.js` contains the fixture file paths and a 12-char version; version changes when a file changes; exceeds-budget fixture throws.
- [ ] **Step 2: Run** — FAIL. **Step 3: Implement.** **Step 4: Run** unit test and `npm run build`; serve `out/` with `npx serve out -l 4173`; in the browser pane confirm manifest installable (Application panel) and that reload with the network set offline shows the app. **Step 5: Commit** `feat(pwa): manifest, versioned service worker, update toast and offline indicator`.

---

### Task 21: Playwright suite on phone, tablet and laptop against dev and static builds

**Files:**
- Create: `playwright.config.ts`, `tests/e2e/{fixtures.ts,smoke,ladder,level,lesson-cards,offline,backup,learners,a11y}.spec.ts`, `src/test/testMode.ts` (`isTestMode()` = `process.env.NEXT_PUBLIC_TEST_MODE === '1'`; `window.__fl = { seedLearner(progressFixture), blockIndexedDb() }` only when true), `tests/fixtures/progress/*.json`
- Modify: `package.json`: `test:e2e` (`playwright test`), `test:e2e:static` (`BASE=static playwright test`), `check:full`.

**Config pinned:** projects `phone` (devices['Pixel 7']), `tablet` (devices['iPad (gen 7)']), `laptop` (Desktop Chrome 1366×768); `webServer` is `next dev` with `NEXT_PUBLIC_TEST_MODE=1` by default, or `npx serve out -l 4173` when `BASE=static` (built with `NEXT_PUBLIC_TEST_MODE=1 npm run build` in CI's e2e job only; production deploy builds without it). Retries 1 on CI, trace on first retry.

- [ ] **Step 1: Write the remaining specs**: `offline.spec.ts` (`reload offline after first visit works`, `offline page shows for uncached route`), `backup.spec.ts` (`export then restore on fresh profile restores stars`, `restore preview shows learner and event count`, `invalid file is rejected`), `learners.spec.ts` (`switching learners switches progress`, `delete learner requires typing nickname`), `a11y.spec.ts` (`keyboard-only completes an mcq question`, `reduced motion removes transitions`, `no horizontal scroll at 320px` (set viewport 320×640, assert `document.documentElement.scrollWidth <= 320`), `dark theme contrast smoke` via `@axe-core/playwright` on home and play).
- [ ] **Step 2: Run** `npm run test:e2e` — fix until PASS on all three projects; then `npm run test:e2e:static` — PASS.
- [ ] **Step 3: Confirm** test switches are absent from a production build: `grep -r "__fl" out/` returns nothing after `npm run build` without the env.
- [ ] **Step 4: Commit** `test(e2e): phone, tablet and laptop suites on dev and static builds`.

---

### Task 22: CI, deploy, authoring guide, briefs and Phase 1 report

**Files:**
- Create: `.github/workflows/check.yml` (push/PR: `npm ci`, `npm run check`, `npm run audit:originality` with `ORIGINALITY_DENYLIST` secret, upload `out/`), `.github/workflows/e2e.yml` (after check: install Playwright chromium, `test:e2e` and `test:e2e:static`), `.github/workflows/deploy.yml` (on `main` after check: `cloudflare/wrangler-action@v3` → `pages deploy out --project-name=${{ vars.CF_PAGES_PROJECT }}` using `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` secrets), `docs/authoring-questions.md`, `docs/briefs/author-brief.md`, `docs/briefs/examiner-brief.md`, `docs/plans/phase-1-report.md`
- Modify: `README.md` (commands, how to run, how to author), `docs/content-plan.md` §8 (counts for A09 and Q05)

**Authoring guide must contain:** the Template and TopicPack interfaces (link to source, not copies), one worked template per kind pointing at `src/generators/samples/`, the harness rules list with the exact rule names, the house rules link, how to run `catalogue`, `content:report`, `content:hash`, the review report format, the reply format for authors ("files owned", "templates by kind/difficulty", "needed from the platform", "open points for the examiner") and for examiners ("seeds re-worked by hand", "probe written", "corrections committed", verdict one of: sound as written / sound after corrections / still has open problems).

- [ ] **Step 1: Write the workflows and docs.**
- [ ] **Step 2: Push a branch and confirm** `check` and `e2e` workflows pass in GitHub Actions (owner must create the GitHub repository and the Cloudflare Pages project and add the three secrets and one variable; give the owner the exact steps in the report, do not create them yourself).
- [ ] **Step 3: Commit** `docs: authoring guide, author and examiner briefs, ci and deploy workflows`.

---

### Task 23: Independent examination of A09 and Q05, corrections, Phase 1 exit

**Files:**
- Modify: `src/generators/A/A09.ts`, `src/generators/Q/Q05.ts`, packs (corrections only), `src/generated/content-hash.json` (re-pinned after any version bump), `docs/content-plan.md` §8, `docs/plans/phase-1-report.md`

- [ ] **Step 1: Dispatch an examiner** (fresh agent, examiner brief, the code only): re-work two seeds of every template by hand from `docs/reports/A09.md` and `Q05.md`, write a probe (`tests/unit/content/probe-A09.test.ts` style, seeds 1 000–1 300 and every branch), rule on open points, correct and commit, reply with the verdict.
- [ ] **Step 2: Apply corrections**, bump `version` on any changed released template, `npm run content:hash`, `npm run check:full` — PASS.
- [ ] **Step 3: Write `docs/plans/phase-1-report.md`**: what shipped (URL), counts (templates by kind and difficulty, hand-written, cards, levels per topic), examiner verdicts and corrections, test results (with any failures stated), what is next (Phase 2 batch 1), decisions for the owner (app name, Cloudflare project).
- [ ] **Step 4: Commit** `content: examiner corrections for A09 and Q05; docs: phase 1 report` and merge to `main` (deploys).

---

## Self-review notes

- Spec coverage: structure (T6, T17), ladder (T6, T14, T17), kinds (T2, T3, T18), generators/harness/report/hash (T2, T5, T7–T11), lessons/cards/SRS (T6, T19, T14), XP/goal/streak (T13, T14, T16), learners/backup (T12, T13, T16), settings (T16), PWA/offline (T20), tests on three viewports and two builds (T21), CI/deploy (T22), originality audit (T11, T22), examiner gate (T23). Marathon, Mistakes screen, mock papers, mind maps, smart practice, case kind and the remaining kinds (match, order, fill, diagram reading) are Phase 2–5 by the master plan and intentionally absent.
- Type consistency: `Response`, `MarkResult`, `StoredEvent`, `Progress`, `SessionPlan`, `LevelSpec`, `Template` names are used identically across tasks 2–19.
- Review Focus items each have a named test in Tasks 3, 12, 13, 15, 18 and 21.
