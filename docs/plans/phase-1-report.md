# Phase 1 report: foundation and two model topics

## Status

Phase 1 is complete on branch `phase-1-foundation`. It is not yet merged or deployed: no remote repository exists, so
there is **no live URL yet**. The owner's one-time setup steps are in `docs/deploy.md`.

## What shipped

Platform:

- **App shell**: Next.js static export with Tailwind and strict TypeScript, bottom navigation, light and dark themes.
- **Local learners**: several learner profiles on one device, each with its own progress; no accounts, no server.
- **Settings**: course switch, daily goal, reset progress, learner management.
- **Backup and restore**: versioned JSON file, validated and previewed before it replaces anything; a failed restore changes nothing.
- **Offline PWA**: installable, with a versioned service worker that caches the whole app after the first visit, an offline indicator and an update notice (Reload or Later).
- **Ladder of levels**: lesson, cards and practice levels that unlock in order, with stars.
- **Level player for seven question kinds**: multiple choice, true/false with reason, numeric, journal entry, format (ledger and table), set, and long self-marked answers; hints, explanations, "try a similar question", timer and negative marking for the objective papers, and resume of an unfinished run.
- **Lesson and flashcards with spaced repetition**: lesson blocks with checks; cards are graded and scheduled for review.
- **XP, daily goal and streak**: derived from an append-only event log, with a once-a-day goal bonus.
- **Generator framework**: seeded question templates, each with an independent `verify`, and a 300-seed harness that exercises every template.
- **Content report**: `npm run content:report` prints sample questions with every wrong answer and its reason, for examiners.
- **Content hash pin**: `npm run content:hash` pins the version of every template so a changed template cannot ship without a version bump.
- **Originality audit**: `npm run audit:originality` scans the content against a private denylist.
- **CI and deploy workflows**: `check`, `e2e` and `deploy` GitHub Actions for Cloudflare Pages, with a leak guard that keeps test-only code out of the production build.
- **Authoring guide and briefs**: `docs/authoring-questions.md` with a passing sample of every kind, and the author and examiner briefs.

Content: two complete model topics, A09 Depreciation and amortisation (Accounting) and Q05 Simple and compound interest (Quantitative Aptitude).

## Counts

| | A09 Depreciation and amortisation | Q05 Simple and compound interest |
|---|---|---|
| Templates, total | 39 | 35 |
| Numeric | 15 | 0 |
| Multiple choice | 5 | 35 |
| True/false with reason | 6 | 0 |
| Entry | 6 | 0 |
| Format | 3 | 0 |
| Set | 1 | 0 |
| Long | 3 | 0 |
| Easy | 17 | 14 |
| Medium | 14 | 15 |
| Complex | 8 | 6 |
| Concepts | 7 | 7 |
| Cards | 14 | 12 |
| Hand-written questions | 12 (3 true/false, 3 multiple choice, 3 numeric, 1 entry, 1 format, 1 long) | 10 (all multiple choice) |
| Levels | 11 | 10 |

Counted from the code (templates and topic packs).

## Examiner verdicts

Each topic was examined by an independent examiner who re-worked seeds of every template by hand from the printed
question only, wrote a probe test that recomputes every template over seeds 1000 to 1300 and forces every branch, and
corrected what was found. Both verdicts: **sound after corrections**. No wrong answers were found in either topic. The
fixes were about believability, option construction, slip labels and layout.

### A09

- Disposal proceeds could reach or exceed the cost of the asset; they are now kept below 90% of cost (and below the opening book value in the set).
- A rounded yearly figure could be printed with "="; the residual now makes the yearly charge a whole-rupee figure.
- A revised life could cut 8 remaining years to 2; it is now within three years of the original and the revised total is at most 12.
- Patent protection of up to 20 years was capped at 16 years; software and video terms at 15.
- Installation, foundation and trial-run wording was shown beside vehicles; it is now limited to plant, machinery and equipment, and vehicles take their own charge (registration or carriage). Five templates and one model answer changed.
- A stone quarry was placed in an eye clinic and an engineering works; the statement now names a stone-working firm.
- Ledger tables and provision items are now in date order; one working showed "− ₹ 0" and no longer does; one hand-written question's options are now plain amounts.
- Open points accepted: where two named slips give the same number the feedback names only the first (the values are right); 25% reducing-balance rates and 4-year lives are kept because no seed made a figure unbelievable.

### Q05

- An exact half rounded down (4,90,647.50 shown as ₹ 4,90,647); it now rounds up.
- Wrong options could sit too close to each other; every shown option now keeps the minimum gap from the others (13 templates changed).
- Six slips were labelled for something other than the figure they compute (for example "as if compounded quarterly"); they now name what the learner actually did. The "months" slip in simple interest now reads as a learner would write it (7 months as 0.7 years).
- In six templates the answer could never be the largest or smallest option; real slips on the far side were added.
- In the compare-two-offers question the answer was always the deposit compounded more often; in 40% of questions the higher quoted rate now wins. Two follow-up rounds fixed option gaps and repeated rates in that template.
- The lesson now states the doubling-time rule for half-yearly compounding; the simple-interest ratio question states only the time conventions it uses.
- Open points accepted: whole-CI and whole-SI options stay out of the two-year difference question because they would give the answer away; four templates keep the answer in the middle because no second genuine slip exists on the far side; family-deposit totals in multiples of ₹ 500 and monthly rates up to 1.5% are believable; the mix of wordings in simple interest is well spread.
- Noted, harmless: one option in the half-yearly doubling question needs a logarithm that is not printed, but it is the exact result of its slip.

## Test results

- Unit tests: **747 of 747 passed**.
- End-to-end against the dev server on phone, tablet and laptop: **102 passed, 6 skipped by design** (the offline specs).
- End-to-end against the static export: **108 of 108 passed** on a standalone run.
- In the combined `check:full` run the static suite had **4 phone-project timeouts on the first page load** (30 s) right after the dev suite; they passed on re-run. This is a known flake under load to address (warm the static server first, or raise the first-navigation timeout).
- Originality audit: **0 findings**.

## What is next

- **Phase 2, batch 1** per `docs/content-plan.md` section 7: A11, A15, A17, A18, A07, A06 (Accounting's heaviest slots), each authored, examined, then merged.
- **Platform additions for Phase 2** per the master plan: Topic practice, Marathon with subtopic selection, Mistakes screen with review queue, Case kind (chained parts), Match, Order and Fill kinds, and a Diagram-reading kind (economics curves, ogives).
- **Phase 3 backlog**: self-marked reason step for true/false in mock papers (verdict 1 mark, reason 1 mark). Phase 1 marks the verdict only, awards both marks for a correct verdict and shows the model reason in feedback, so practice scores on true/false are slightly generous until then.

## Decisions for the owner

1. **App name.** The working title is "Foundation Ladder" (also the suggested Cloudflare project name).
2. **Create the GitHub repository and the Cloudflare Pages project**, and add the three secrets and one variable, following `docs/deploy.md` (secrets `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, `ORIGINALITY_DENYLIST`; variable `CF_PAGES_PROJECT`).
3. **Confirm merging `phase-1-foundation` into `main`.** Merging starts the deploy workflow, so the site goes live at `https://<project name>.pages.dev` once the setup is done.
