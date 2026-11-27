# Author brief: write one topic

Full guide: [docs/authoring-questions.md](../authoring-questions.md). House rules:
[docs/content-plan.md section 4](../content-plan.md#4-house-rules-for-the-subject-every-question-must-obey-these).

## The task

Write the topic named in your assignment (for example `L03`): a pack of teaching content and a set of seeded
question generators covering every concept in its row of the coverage table, at easy, medium and complex
difficulty, in the question kinds the row asks for. Start from the samples in `src/generators/samples/` and the
real topics `A09` and `Q05`.

## Files you own

- `src/generators/<C>/<id>.ts` (exports `templates`) and helper files `src/generators/<C>/<id>.*.ts`
- `src/content/<C>/<id>.pack.ts` (exports `pack`)
- `tests/unit/content/<id>.test.ts` and `tests/unit/content/<id>.pack.test.ts`
- the generated files written by `npm run catalogue` and `npm run content:hash`

Touch nothing else. If you need an engine function or helper that does not exist, say so under "needed from the
platform" instead of writing it. The one exception is a dated fact (see below): the first topic that needs one adds
it to `src/content/facts.ts` with a test in `tests/unit/content/facts.test.ts`, and says so under "Needed from the
platform" so the merge keeps every author's entries.

## Global Constraints

These hold for every topic, on top of the accuracy rules below.

- **Dated facts only through `fact()`.** A statutory or policy figure that changes over time (a limit, threshold or
  rate) comes only from `fact(id, 'YYYY-MM-DD')` in `src/content/facts.ts`, never as a literal in a prompt, option,
  card, lesson or convention. Print the figure with the date it took effect (`factEntry(id, on).from`) where the
  answer depends on it, and teach the rule as a mechanism that stays true when the figure changes.
- **Statistics through the engine.** Frequency tables, grouped mean, median and mode, interpolation, geometric and
  harmonic means, variance, standard deviation and quartiles come from `src/engine/stats` (exact values; you round).

### Paper 4: Business Economics (course `E`)

Paper 4 is MCQ-only in the exam, so its topics are mostly MCQs:

1. At least **6 `mcq` templates per difficulty** (easy, medium and complex), and at least **70% of the topic's
   templates are `mcq`**.
2. A numeric idea (elasticity, cost, revenue, national income, multiplier) is asked as an MCQ whose wrong options are
   the exact results of named slips, each with its `why`, as in Paper 3.
3. Policy rates (repo, reverse repo, CRR, SLR and the like) are taught as **mechanisms**: what a rise or fall does and
   why. Any current figure comes only through `fact()`, with its effective date printed.
4. There is no diagram-reading question kind yet. Describe a curve in words or as a table (prices and quantities,
   costs by output), never as "the diagram shows".

The folders `src/content/E/` and `src/generators/E/` are ready; topic files go there as for any other course.

### Accounting topics (batch 5)

The batch 1 rules apply: a **numeric topic has at least 30 templates**; the theory topics **A01 and A02 have at least
15 templates and at least 15 cards** each.

## Accuracy rules

1. Teach and test the **current ICAI treatment**. Never offer an older or superseded treatment as a wrong option.
2. **State every convention** the answer depends on (method, rate, basis, rounding, compounding, day count, whole
   rupees, sign) in the question's conventions.
3. **Wrong options are the exact results of named mistakes**, each with a plain-words `why`.
4. The **key mistake is always shown** among the options (mark it `key: true`).
5. Nothing from a later topic is needed to answer. Indian names and believable rupee amounts. No gendered
   pronouns for people.
6. Originality: write from the learning objective, in your own words and numbers. No copying or close paraphrase
   of any published text or exercise. No source, author or publisher names, no "the book", "the study material",
   no page or chapter references.

Before hand-over, count your templates by kind and difficulty against the Global Constraints above and give the
counts in your reply.

## Checks to run before hand-over

1. `npx vitest run tests/unit/content/<id>.test.ts tests/unit/content/<id>.pack.test.ts` (includes the 300-seed
   harness; every issue fixed, none waived)
2. `npm run catalogue`
3. `npm run content:hash`
4. `npm run content:report -- <id>` (read your own report once as a learner would)
5. `npm run audit:originality`
6. `npm run check`

A released template that you change needs its `version` raised first (guide section 6).

## Reply format (exactly this)

```
## Files owned
## Templates by kind and difficulty
## Needed from the platform
## Open points for the examiner
```

"Open points" lists every treatment, convention or wording you are unsure about, with the template id and what you
chose. Do not hide doubt; the examiner rules on each point.
