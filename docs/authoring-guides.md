# Writing a guide topic (CA Intermediate and CA Final)

A guide topic is one file, `src/content/<letter>/<ID>.pack.ts`, written with `defineGuide` from
`src/content/guide.ts`. It gives the learner a lesson, cards, questions with fresh figures, case scenarios and written
answers. The app builds the levels from it.

Read these first, in this order:

1. `src/content/F/F06.pack.ts` (a topic of figures) and `src/content/U/U07.pack.ts` (a topic of rules). They set the
   standard for depth, tone and length. Match them.
2. The doc comments of `src/content/guide.ts`.
3. The rulings for your paper in `docs/plans/three-levels/law-in-force.md` (section 0 applies to everyone). **They
   outrank your memory and the source chapter.**
4. The thread(s) naming your topic in `docs/plans/three-levels/study-path.json`, and its prerequisites there.

## What each topic holds

| Part | How much | What good looks like |
|---|---|---|
| `summary` | 1 sentence, under 160 characters | What the learner will be able to do |
| `concepts` | 5 to 8 | Together they cover the **whole chapter**. `oneLiner` is the rule itself, not a description of it |
| `lesson` | 3 to 6 blocks besides `why`, and at least one `why` | One picture from daily life, one worked example with figures or facts, one table that a student would copy into revision notes, the steps to solve an exam question |
| `cards` | 14 to 20 (at least 15 when `theory: true`) | One fact each. Together, the full list of rules, limits, formulas and conditions worth knowing by heart |
| `questions` | 14 to 20 | See below |
| `glossary` | 6 to 10 | Plain one-line meanings |

If the topic takes an idea further from a lower level, say so in the lesson: what the learner already knows, and the
exact point where the rule changes ("At Intermediate, AS 2 ...; here, Ind AS 2 ..."). That comparison is what students
most often get wrong.

### Questions

- At least 4 `easy`, 4 `medium` that are neither a case nor a long answer, and some `complex`.
- At least 2 `caseSet`s of 3 or 4 parts. They mirror the case-scenario MCQs that carry 30% of these papers: facts first, then
  questions that need the facts. A part that can be answered without reading the case is a bad part.
- At least 2 `long` answers, with an examiner's marking scheme in `steps` (each step one gradable point; for law and
  audit: provision, application, conclusion).
- Topics of figures: at least 5 `calc`, more is better. Topics that are mainly rules set `theory: true`; use `calc`
  there too wherever a figure can be asked (a limit, a penalty, a due date in days).
- Every concept has at least one question and one card.
- `calc`: choose `vars` so that answers come out clean, use `when` to reject silly cases, and write `check` as a truly
  different working. Each `wrong` value is the exact result of a named slip. Put rounding in `note`. A `calc` MCQ needs
  3 slips that differ from the answer and from each other; give 4 when two may coincide.
- Words options: four believable options of **similar length**; the right one must not stand out as the longest. The
  first `wrong` is the usual slip.

## Accuracy

- The source extract for each topic is the current official chapter. Use it for scope, rules, limits, section numbers and
  accepted method. Read it properly before you write: every section of it, not only the first pages.
- **Work every figure again yourself** before you hand over: in cases and long answers nothing checks your arithmetic
  except you. A quick `node -e` run is the easy way.
- State the law or standard in `under`. For tax say the tax year: `'Income-tax Act, 2025, tax year 2026-27.'` For GST:
  `'GST law as it stands for the May 2027 exam; rates are given in the question.'`
- Rates and limits that change every year: print the figure with its year or date where it is used. In questions, prefer to
  give the rate.
- If you cannot confirm a rule from the extract or the rulings, leave it out, and list it in your reply. A **CHECK** item in the rulings is left out or
  taught only as far as it is settled.

## Originality and wording

- Write from the learning objective, with your own words, names, facts and figures. Do not copy or closely paraphrase the
  extract: no sentence, example, illustration or question of it, and not its figures either. The words of a statute or standard
  may be used only where the exact term matters.
- Never mention a source, chapter, page, author or publisher, and never name the examining body. In ethics topics, "the
  Institute" is right where the law itself uses it.
- Plain English for a student whose first language may not be English: short sentences, everyday words, one idea per
  sentence. Explain each technical term when it first appears. Active voice.
- No "he", "she", "his" or "her": use the person's name, "the auditor", "they". Indian names, places and rupee amounts (`₹ 1,20,000`,
  through `inr()` in `calc`).
- `**bold**` and `\n` are the only formatting. No bullets, no headings, no LaTeX. Use − × ÷ for the signs.
- Banned by the checker anywhere in the file: "the book" (except "the book value"), "the author", "page 5", "publisher", "study material", and the words
  "undefined" and "TODO". Say "carrying amount" or "books of account".
- `calc` must teach something: a question whose answer is a constant of the law in disguise ("60 − days passed") is fine once, not five times.
- Prompts stay under 1,200 characters. Use `table` for figures.

## Check and hand over

```
npx tsx scripts/check-guide.ts R09 R10
npx tsc --noEmit
```

Both must be clean for your files. Then read your own file once as a student would. Touch only your own pack files: do not
run `npm run catalogue`, `content:hash`, tests, a formatter or any git command. Other writers are working in the same folder.
