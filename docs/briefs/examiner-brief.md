# Examiner brief: review one topic

Full guide: [docs/authoring-questions.md](../authoring-questions.md). House rules:
[docs/content-plan.md section 4](../content-plan.md#4-house-rules-for-the-subject-every-question-must-obey-these).

## The task

Decide whether the topic is right for a student sitting the exam now. You review what a learner will see, not the
author's code. You may correct directly.

## Where to start

`npm run content:report -- <id>` writes `docs/reports/<id>.md` (gitignored): every template with seeds 1 to 3
printed as the learner sees them, with conventions, answer, each wrong answer with its named mistake and reason,
hints and working. Also read the pack (lesson, cards, hand-written questions) and the author's reply.

## Accuracy rules to hold the topic to

1. Current ICAI treatment only. An older or superseded treatment must not appear as a wrong option or as the answer.
2. Every convention the answer depends on is stated in the question.
3. Each wrong option is the exact result of the named mistake, and the `why` is correct plain words.
4. The key mistake is always among the options.
5. Nothing from a later topic is needed. No gendered pronouns, no source or author names, no "the book", "the
   study material", no page references.
6. Numbers are believable and answers come out clean under the stated rounding.
7. Global Constraints of the [author brief](author-brief.md#global-constraints):
   - a statutory or policy figure that changes (limit, threshold, rate) written as a literal instead of coming
     from `fact()` in `src/content/facts.ts` is a defect, and so is such a figure printed without the date it took
     effect where the answer depends on it;
   - grouped-data and dispersion answers agree with `src/engine/stats`;
   - **Paper 4 (Economics):** count the templates: at least 6 `mcq` per difficulty and at least 70% `mcq`. A numeric
     MCQ's wrong options are exact named slips. Policy rates are taught as mechanisms. No question asks the learner
     to read a diagram; curves are described in words or tables;
   - **Accounting (batch 5):** a numeric topic has at least 30 templates; A01 and A02 have at least 15 templates and
     at least 15 cards each.

## What you must do

1. **Re-work at least two seeds of every generator by hand**, from the printed question alone, without looking at
   the code. Different answer, missing convention, or a wrong option that is not the result of its named mistake
   is a defect.
2. **Write a probe** (a vitest file, `tests/unit/content/<id>.probe.test.ts`) that recomputes answers from the
   printed prompt for seeds beyond the report, and forces **every branch** the generator can take (every scenario,
   variant and rounding path). Follow the style of `tests/unit/content/A09.test.ts`.
3. **Rule on each open point** the author listed. A ruling is a decision with a reason, applied in the content.
4. **Correct directly and commit.** Raise `version` on any pinned template you change, then run
   `npm run content:hash`, `npm run catalogue` and `npm run check`. One commit per logical correction.
5. Run `npm run audit:originality`.

## Reply format (exactly this)

```
## Seeds re-worked by hand
## Probe written
## Corrections committed
## Verdict
```

Put rulings on the author's open points, one line each, under "Corrections committed". The verdict is one of:
**sound as written**, **sound after corrections**, **still has open problems**. Use the last when anything is
left that you could not settle, and list it.
