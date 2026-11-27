# Authoring a topic

This guide takes a content author from an empty folder to a topic that the quality gate accepts and an examiner
can review. A topic is one pack of teaching content plus a set of seeded question generators ("templates").
Every question a learner sees from a generator is rebuilt from a seed, so a generator must be correct for every
seed, not just the ones you looked at.

Read first: the house rules in [docs/content-plan.md section 4](content-plan.md#4-house-rules-for-the-subject-every-question-must-obey-these)
and the coverage row for your topic in [section 5](content-plan.md). The one-page checklists are
[the author brief](briefs/author-brief.md) and [the examiner brief](briefs/examiner-brief.md).

## 1. Files you own

For a topic `A09` (course letter plus two digits):

| File | What it holds |
|---|---|
| `src/generators/A/A09.ts` | Exports `templates: Template[]`, the list of every template of the topic. The catalogue reads only this file. |
| `src/generators/A/A09.*.ts` | Helper files (numeric, theory, applied, shared constants). Optional; split by kind or concept so each file stays readable. |
| `src/content/A/A09.pack.ts` | Exports `pack` (a `TopicPack`): concepts, lesson, cards, hand-written questions, ladder, glossary. |
| `tests/unit/content/A09.test.ts` | Your template tests: the 300-seed harness run plus hand-computed checks per template. |
| `tests/unit/content/A09.pack.test.ts` | Your pack tests: the pack validates, every ladder level draws from a non-empty pool of templates, hand-written questions and lesson checks can be marked correct with their own answers, pack text passes the text rules. |

File names must start with the course letter of their folder (`A`, `L`, `Q` or `E`) and the topic id must match the
file name; the catalogue refuses anything else. Do not edit files outside this list. If you need a calculation,
format helper or engine function that does not exist, do not add it yourself: list it under "needed from the
platform" in your reply (section 9).

Never put colours, fonts or styling in pack text or generators: the app's look comes from theme tokens
(`src/ui/theme/tokens.css`), and platform components use those tokens, never colour literals.

Shared files you use but do not edit:

- **Statistics engine**, [src/engine/stats](../src/engine/stats/index.ts): `frequencyTable(values, classes)` (lower
  limit included, upper excluded; the last class also takes its upper limit), `meanGrouped`, `medianGrouped`,
  `modeGrouped` (assumes classes of equal width), `interpolate(rows, target)` (the value at a cumulative frequency, so N/4 gives the first quartile of
  grouped data), `geometricMean`, `harmonicMean`, `mean`, `variance(xs, population = true)`,
  `standardDeviation(xs, population = true)` and `quartile(xs, q)` (the (n + 1)q/4-th item, interpolated). Every
  function is pure and returns the exact value; your template rounds, and states the rounding in its conventions.
  Classes must be **exclusive and ascending**: each class starts where the one before it ends, or the function
  throws a `RangeError`. Convert inclusive classes such as 10–19, 20–29 to their boundaries (9.5–19.5, 19.5–29.5)
  with `toExclusive(classes)` first, and print the classes as the question shows them.
- **Dated facts**, [src/content/facts.ts](../src/content/facts.ts): statutory and policy figures that change over
  time, each with the dates its values took effect. `fact(id, 'YYYY-MM-DD')` gives the value in force on a date and
  `factEntry(id, on)` also gives the date it took effect (`from`). Such a figure is never written as a literal: a
  later change in the law is then one new entry, not an edit to every topic. The first topic that needs a fact not
  yet listed adds it, with a test in `tests/unit/content/facts.test.ts`, and names it under "needed from the platform".

Partnership topics (Accounting unit "Partnership and LLP Accounts") take their
arithmetic from [src/engine/accounting/partnership.ts](../src/engine/accounting/partnership.ts) (profit shares and
ratios as exact fractions, new shares on admission or retirement, sacrifices and gains, splitting an amount in a
ratio, goodwill, capitals, interest by months) and their common convention sentences, financial-year dates and
month counting from [src/generators/A/partnership.shared.ts](../src/generators/A/partnership.shared.ts). A later
partnership topic imports from these two files rather than writing its own copies; sentences that belong to one
topic stay in that topic's own `<id>.shared.ts`. Anything missing from them goes under "needed from the platform".

Shared helper modules (use them, do not copy them; add to them only through a platform request): Paper 3 and
Paper 4 topics import their option builders (`numericMcq`, `figureMcq`, `textMcq`, `withRetries`, `roundSafe`, formats
such as `RUPEES` and `PERCENT`, `err`) from [src/generators/shared/objective.ts](../src/generators/shared/objective.ts);
Accounts topics may import whole-rupee numeric, entry and format bodies (`numericBody`, `entryBody`, `formatBody`
and their checks) from [src/generators/shared/accountsBody.ts](../src/generators/shared/accountsBody.ts); Laws topics import
`err`, `sumOf` and the true/false prompt from [src/generators/L/law.shared.ts](../src/generators/L/law.shared.ts).
A topic's own `<id>.shared.ts` re-exports what its templates use and holds only what belongs to that topic.

**Laws house pattern.** A long case answer has five steps in this order: Provision, Facts applied, Conclusion,
Variation, Variation conclusion, with marks 2/2/1/1/1 of 7. The question ends "Answer under the <Act>."; a provision
is cited as "Section N(x)" in the current statute's own numbering; the second limb is introduced by "On the changed
facts:". Cases are `set` items over one fact situation until the `case` kind arrives.

Generated files (`src/generated/outline.json`, `catalogue.ts`, `content-hash.json`) are written by the scripts in
section 6 and committed with your work. Never edit them by hand.

## 2. The two interfaces

- `Template` and `buildQuestion`: [src/generators/api.ts](../src/generators/api.ts). A template has an `id`
  (`A09.slm-annual`), `topicId`, `conceptId`, `kind`, `difficulty`, `version`, `marks`, a `generate(rng, ctx)` that
  returns the question body (or `null` to reject an awkward seed) and an independent `verify(q)`.
- Random numbers: [src/generators/rng.ts](../src/generators/rng.ts). Use only the `rng` you are given; never
  `Math.random()` or the clock. The same seed must always build the same question.
- `TopicPack`, `Question` kinds, `LevelSpec`: [src/content/types.ts](../src/content/types.ts).
- Pack rules (the exact validation): [src/content/schema.ts](../src/content/schema.ts), function `validatePack`.
  Pack helpers (`definePack`, `lessonLevel`, `cardsLevel`, `questionLevel`, `levelId`):
  [src/content/pack.ts](../src/content/pack.ts). Prompt helpers `rich` and `table`:
  [src/content/rich.ts](../src/content/rich.ts).
- Multiple-choice options built from named mistakes: `mcqFromErrors` in
  [src/generators/errors.ts](../src/generators/errors.ts).
- Calculations belong in `src/engine/` (pure, tested code). Your `generate` computes the answer with the engine and
  your `verify` recomputes it by a different route, from the printed question.

### Concept keys, practice and mistakes

A concept is known everywhere (progress, mastery, the concept map, practice, mistakes) by its key
`<topicId>:<conceptId>`, for example `A09:c1`, made by `conceptKey` in
[src/learning/conceptKey.ts](../src/learning/conceptKey.ts). Concept ids need to be unique only within the pack;
`c1` in two topics is two concepts. Mastery (0 to 100 per concept key: gained by difficulty and reduced by hints,
lost on a miss, fading after a spell without practice) is in [src/learning/mastery.ts](../src/learning/mastery.ts),
and every tunable number in [src/learning/config.ts](../src/learning/config.ts). Give every template and
hand-written question the concept it really tests: that is what moves the right ring on the concept map.

The Practice tab uses your templates and hand-written questions with no extra work from you. Each set runs in the
player under the level id `practice:<mode>:<scope>` ([src/learning/practiceId.ts](../src/learning/practiceId.ts));
the plans are in [src/learning/practice.ts](../src/learning/practice.ts). Keep the `practice:` prefix out of
ladder level ids (use `levelId`).

| Mode | Scope | What it serves |
|---|---|---|
| `concept` | a concept key | The concept's hand-written questions not yet answered right, then questions from the concept's templates with fresh seeds. A concept with no template gets only its hand-written questions. |
| `topic` | a topic id | Questions from every template of the topic with fresh seeds; each question's difficulty is drawn from a mix set by the learner's mastery of the topic. A difficulty with no template drops out of the mix. |
| `fresh` | a paper (or one topic) | Questions across the paper's topics, leaning to the concepts the learner knows least. Concepts with no template are left out. |
| `mistakes` | a paper | The oldest open mistakes, each rebuilt from its exact question id. |
| `smart` | a paper | Ten questions from all templates of the paper: 4 from the weakest concepts, 3 from concepts fading from disuse, 3 from new ground, weighted by the topic's exam marks ([examWeight.ts](../src/content/examWeight.ts)). |
| `marathon` | a paper or chosen topics | Batches of 5 from the templates, difficulty stepping up after 2 right in a row and down after a miss (or fixed by the learner); concepts missed weigh more; a hand-written question every 5th. **Negative mode** (Papers 3 and 4 only: +1, −¼, Skip = 0) serves `mcq` only. |
| `mission` | a paper | 5 cards, then 8 questions chosen as in smart practice and the 2 hardest the paper has. |
| `challenge` | a paper and day | 5 questions from 5 topics, medium and complex templates (easy only if a topic has no harder one), the same for every learner on the day. |

Practice sets save attempts and XP but never a level result: no stars, no unlocks, and an unfinished set is never
offered for resuming. Mission and challenge pay a bonus once per paper per day when the questions end with at least half the marks.
So every concept needs templates, ideally at more than one difficulty; a concept with neither
templates nor hand-written questions cannot be practised from the concept map.

**Paper 3 (Quantitative Aptitude) topics need at least 4 `mcq` templates at each difficulty**, so a negative-mode
marathon always has enough to serve; write them with distractors that are named slips, because a wrong answer costs
marks there. On Papers 3 and 4 the marathon's negative-mode switch is disabled, with the visible text "This choice has
no multiple-choice questions", for a scope with no `mcq`; Papers 1 and 2 never offer it.

**Mock papers draw only `mcq` templates.** A mock of Paper 3 or Paper 4 is planned from the live topics' `mcq`
templates, chapter by chapter as the exam blueprint sets them ([blueprint.ts](../src/content/blueprint.ts)), with a mix of
30% easy, 50% medium and 20% complex in each chapter. A `tf`, `numeric` or hand-written question is never served in a
mock. A chapter whose topics have few `mcq` templates serves the same templates again or falls back
to another difficulty. Hence the minimums:

- **Paper 3 (Quantitative Aptitude):** at least 4 `mcq` templates at each difficulty.
- **Paper 4 (Business Economics):** at least 6 `mcq` templates at each difficulty, and at least 70% of the topic's
  templates `mcq`. Paper 4 is MCQ-only in the exam, so numeric ideas (elasticity, multipliers, deficits, the money
  multiplier) are MCQs whose wrong options are exact named slips.

**Quick sheet.** `/topic/<id>/sheet/` is a printable one-page revision sheet built from the topic's cards. A card is
read on the sheet away from the lesson and from the other cards, so its text must stand alone: name the term or
rule in full, never "as above" or "the previous card".

A wrong answer opens a mistake on that question id (`gen:<templateId>:<version>:<seed>` or `hw:<topicId>:NN`); a
right answer to the same question in a later session clears it. Review rebuilds the exact id, so when a template's
`version` is raised (section 6), or a template or hand-written question is removed, its old mistakes cannot be
served again: the Mistakes screen lists them as changed and leaves them out of the review. Raise a version only
for a real change to the question, and never renumber hand-written question ids.

## 3. One worked example per kind

Each file in [src/generators/samples/](../src/generators/samples/) is a small template that passes the harness;
copy its shape. The real templates show the same kinds at topic scale.

| Kind | Marks it for | Sample | Real template |
|---|---|---|---|
| `mcq` | recognition, and any question whose wrong options are named slips | [mcq.sample.ts](../src/generators/samples/mcq.sample.ts) | `mcqIdentifyMethodTemplate` in [A09.theory.ts](../src/generators/A/A09.theory.ts); all of [Q05.simple.ts](../src/generators/Q/Q05.simple.ts) (start with `siInterestTemplate`) |
| `tf` | statement plus reason (2 marks, see the note below) | [tf.sample.ts](../src/generators/samples/tf.sample.ts) | `tfWdvUniformChargeTemplate` in [A09.theory.ts](../src/generators/A/A09.theory.ts) |
| `numeric` | one typed number with a unit and a stated rounding | [numeric.sample.ts](../src/generators/samples/numeric.sample.ts) | `slmAnnualTemplate` in [A09.numeric.ts](../src/generators/A/A09.numeric.ts) |
| `entry` | journal entry lines chosen from offered accounts | [entry.sample.ts](../src/generators/samples/entry.sample.ts) | `entryAnnualDirectTemplate` in [A09.applied.ts](../src/generators/A/A09.applied.ts) |
| `format` | a ledger account or statement filled cell by cell | [format.sample.ts](../src/generators/samples/format.sample.ts) | `formatOneYearTemplate` in [A09.applied.ts](../src/generators/A/A09.applied.ts) |
| `set` | a case with several linked parts (item ids end `#1`, `#2`, ...) | [set.sample.ts](../src/generators/samples/set.sample.ts) | `setJournaliseYearTemplate` in [A09.applied.ts](../src/generators/A/A09.applied.ts) |
| `long` | exam-length answer self-marked against step marks | [long.sample.ts](../src/generators/samples/long.sample.ts) | `longSlmVsWdvTemplate` in [A09.applied.ts](../src/generators/A/A09.applied.ts) |

Prompt tables: every cell is learner-facing text, so the harness rule `text:empty` rejects an empty string. When a
cell is intentionally blank (no figure applies, for example the opening book value of an asset bought this year), write
it as an em dash `'—'`, never `''` or a space. The real example is the asset table in
[A09.numeric.ts](../src/generators/A/A09.numeric.ts) (search for `'—'`).

What every question needs, whatever its kind: a prompt (with tables where figures are listed), the conventions it
depends on, one to three hints, at least one working step, an explanation, and (for every kind except `long` and
`set`) the common errors with `mistake` and `why`. Numeric answers carry `unit`, `answer`, `tolerance` and a
`display` string. True/false marks: a true/false-with-reason question carries 2 marks to match the exam weight. In Phase 1 the app
auto-marks the verdict only (a correct verdict earns both marks) and always shows the model `reason` in the
feedback, so write the `reason` as one precise sentence a learner can compare their own thinking against. A
self-marked reason step (verdict 1 mark, reason 1 mark) is planned for the Phase 3 mock papers.

Hand-written questions in the pack use the same shapes, with ids `hw:A09:01`, `hw:A09:02`, ...

## 4. The harness

The quality gate is `runHarness` in [src/generators/harness.ts](../src/generators/harness.ts). Your test runs it
over 300 seeds per template with at most 25% rejected attempts; any issue fails the test. Each issue names a rule:

| Rule | It fails when |
|---|---|
| `verify` | your `verify(q)` returns false or throws |
| `text:empty` | any learner-facing string is blank, including a prompt-table cell (write an intentionally blank cell as `'—'`, see below) |
| `text:leak` | a string contains `undefined`, `NaN` or `[object ` |
| `text:placeholder` | a string contains `{{` or `}}` |
| `text:todo` | a string contains `TODO` |
| `text:double-space` | a string contains two spaces in a row |
| `text:edge-space` | a string starts or ends with a space |
| `text:pronoun` | a string uses a gendered pronoun (he, she, him, his, her, hers, himself, herself) |
| `text:denylist` | a string contains a term from the denylist given to the harness |
| `marks-positive` | marks (or a long-answer step's marks) is not above zero |
| `size` | prompt over 1200 characters, a format over 25 rows, or a set over 10 items |
| `hints` | fewer than 1 or more than 3 hints, or a blank hint (top-level questions) |
| `working` | no working step (top-level questions) |
| `conventions-stated` | a `numeric`, `entry` or `format` question states no convention |
| `options-distinct` | two options share text or an id |
| `answer-present` | the `mcq` answer id is not among the options |
| `key-mistake-shown` | a `key: true` mistake points at an option that is not shown |
| `clean-numbers` | rupee or count answers not whole; percent beyond 2 decimals; ratio not `a:b` in lowest terms or not equal to the answer; entry or format amounts not whole rupees |
| `format-labels` | a non-given format row label is not among the offered labels (or an alternative) |
| `format-columns` | a format row has a different number of cells than there are columns |
| `entry-accounts` | an entry line uses an account that is not offered |
| `entry-balance` | entry debits and credits differ |
| `long-marks` | step marks of a `long` question do not add to its marks |
| `set-marks` | item marks of a `set` do not add to its marks |
| `stable-id` | building the same seed twice gives a different question |
| `seed-rejected` | `generate` returned `null` on all 20 attempts for a seed |
| `build-error` | `generate` threw |
| `reject-rate` | more than 25% of attempts over the seeds were rejected |

The rules check form, not truth. Whether the question is right is your `verify`, your own hand-computed tests, and
then the examiner. The pack is checked separately by `validatePack` (concept, card, lesson, ladder and
hand-written-question rules, with the path of each failure).

## 5. Accuracy and originality

House rules: [docs/content-plan.md section 4](content-plan.md#4-house-rules-for-the-subject-every-question-must-obey-these).
In short:

1. **Current ICAI treatment.** Teach and test the treatment as it stands now. An older or superseded treatment is
   never offered as a wrong option. A wrong option is a named slip that someone really makes, nothing else.
2. **Every convention stated.** Method, rate, basis, rounding, compounding, day count, whole rupees: whatever the
   answer depends on is printed in the question's `conventions`.
3. **Wrong options are exact results.** Each is the number you get by making one named mistake, with a plain-words
   `why`. The most important mistake is marked `key: true` and always appears among the options.
4. **Nothing from a later topic** of the same course is needed to answer.
5. Indian names, rupee amounts with Indian grouping, believable sizes, no gendered pronouns for people.
6. **Changing figures come from the facts module.** A limit, threshold or policy rate is read with `fact()` and
   printed with the date it took effect where the answer depends on it (section 1).

Per-paper minimums (template share by kind, template and card counts) are in the
[author brief](briefs/author-brief.md#global-constraints). Paper 4 (Business Economics) is MCQ-only in the exam: at
least 6 `mcq` templates per difficulty and at least 70% of a topic's templates `mcq`; numeric ideas are MCQs whose
wrong options are exact named slips; there is no diagram-reading kind yet, so describe curves in words or tables.

Originality. All content is written from the learning objective, in your own words and with your own numbers.

- Do not copy, and do not closely paraphrase, any published text, worked example or exercise, including the exam
  body's own material. Do not reuse its numbers or its scenarios.
- No source names in anything a learner or reader can see: no title, author or publisher, no "the book", "the
  study material", "as given in", no page, chapter or edition references, no ISBN.
- Accounting terms such as "book value" are fine; references to a source are not.
- `npm run audit:originality` enforces this (section 6). Run it before every hand-over.

## 6. Commands

| Command | Use it to |
|---|---|
| `npm run catalogue` | Regenerate `src/generated/outline.json`, its packed copy `public/outline.2.json`, `catalogue.ts` and the per-topic modules in `src/generated/topics/` from the pack and generator files. Run after adding or renaming a topic or changing counts, and again after merging topic branches: until then a new topic is missing from the app, and a catalogue that names a topic whose module is missing or out of date fails the build ("Run `npm run catalogue` and build again"). It also reports pack errors with file and path. |
| `npm run content:report -- A09` | Write `docs/reports/A09.md` (gitignored): for every template, seeds 1 to 3 printed with the prompt, conventions, answer, every wrong answer with its mistake and why, hints and working. Give this to the examiner. Without an argument it writes every topic. |
| `npm run content:hash` | Pin the questions each template builds for seeds 1 to 50 in `src/generated/content-hash.json`. Run after adding a template or bumping a version. |
| `npm run audit:originality` | Check tracked files against the denylist and the generic source-reference patterns. Needs the denylist: put terms one per line in the gitignored `.audit/denylist.txt`, or set `ORIGINALITY_DENYLIST`. With `CI=true` or `--require-denylist` an empty denylist fails. It prints only file paths and categories, never the matched text. |
| `npx vitest run tests/unit/content/A09.test.ts` | Run one topic's tests while you work. |
| `npx vitest run --project content` | Run all content tests. They run every seed harness and probe over every released template, so the `content` project in `vitest.config.ts` has a 30 s test timeout; a slow single template test should be split, not given a longer timeout. |
| `npm run check` | Lint, types, all unit tests, the production build and the leak guard. Run once before you hand over. |

### Versions of released templates

Question ids look like `gen:A09.slm-annual:1:42` (template, version, seed), and learner history refers to them.
Once a template has been pinned with `content:hash`, its questions must not change silently:

- Change the wording, numbers, options, conventions or marks of a pinned template, and the content-hash test fails
  ("content changed for ...; bump version and run content:hash"). Raise `version` by one, then run
  `npm run content:hash` and commit the new hashes.
- Do not delete a released template. If it must go, keep it, or raise its version so the old key is superseded.
- A brand-new template needs only `npm run content:hash` after it passes.
- A version bump leaves learners' open mistakes on the old questions as "changed" (section 2), so bump for a real
  change, not for tidying.

## 7. From nothing to done

1. Read the coverage row for your topic and the house rules. Write down, in your own words, the learning objective
   of each concept (5 to 9 concepts).
2. Write the pack (`src/content/<C>/<id>.pack.ts`): concepts, a 3-to-6 block lesson with at least one `why`, at least
   12 cards (15 for law and theory topics), hand-written questions, the ladder (lesson, cards, then question levels),
   glossary. Run `npm run catalogue` to see pack errors with their paths.
3. Write templates by kind and difficulty (easy, medium, complex) so that every concept is exercised and every
   ladder level has enough questions to draw from.
4. For each template write `verify` by a different route, then a test that recomputes answers from the printed
   prompt (see `tests/unit/content/A09.test.ts` and `Q05.test.ts`).
5. Run the 300-seed harness test and fix every issue; do not widen the rejection allowance to make it pass.
6. `npm run catalogue`, `npm run content:hash`, `npm run content:report -- <id>`, `npm run audit:originality`,
   `npm run check`.
7. Commit, then reply in the format of section 9.

## 8. Reviewing a topic (examiner)

Run `npm run content:report -- <id>` and read `docs/reports/<id>.md` front to back. The checklist is in
[the examiner brief](briefs/examiner-brief.md). In short: re-work at least two seeds of every generator by hand
from the printed question alone; write a probe (a test) for seeds beyond the report and for every branch the
generator can take; rule on the author's open points; correct directly and commit; give a verdict.

## 9. Reply formats

Author, when handing over a topic:

```
## Files owned
- paths created or changed

## Templates by kind and difficulty
| kind | easy | medium | complex |
(counts, then the totals; hand-written questions and cards as well)

## Needed from the platform
- engine functions, formats or fixtures wanted but not written (or: none)

## Open points for the examiner
- each treatment, convention or wording you are not sure about, with the template id and what you chose
```

Examiner, when returning a review:

```
## Seeds re-worked by hand
- template id, seeds, result (agrees / differs and how)

## Probe written
- test file and what it covers: seeds beyond the report, every branch

## Corrections committed
- commit ids and what changed
- rulings on the author's open points, one line each

## Verdict
sound as written | sound after corrections | still has open problems
```
