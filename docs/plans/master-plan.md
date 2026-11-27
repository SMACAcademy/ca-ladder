# Master plan: CA Foundation learning app

Date: 17 October 2026. Owner review pending (Phase 0 exit).

Companion documents: [content plan](../content-plan.md) (scope, blueprint, house rules, coverage table, order of
work) and [design spec](../superpowers/specs/2026-10-17-ca-foundation-learning-app-design.md).

Progress is marked in the per-phase plan files under `docs/plans/`, not in chat.

---

## 1. Timeline reality

The next Foundation sitting is **3, 5, 7 and 9 January 2027** (exam forms 3–16 November 2026). That is 11 weeks
from today. The May 2027 sitting is about 30 weeks away. The plan below ships breadth in batches so that whatever
exists in December is complete for the topics it covers; section 6 asks the owner which sitting the first learners
target, because that decides how much of Phase 2 must land before December.

## 2. Phases, deliverables and exit rules

Exit rule for every phase: the full check is green, content is examined, the release is deployed, and a short
report states what shipped, the counts, and what is next.

### Phase 0: Research and plan (this phase, ~2 days)

Deliverables (done in this session unless marked):
- Online verification of syllabus, pattern, pass rules, next exam dates; differences vs attached syllabus (none).
- `docs/content-plan.md`: scope, sources with dates, blueprint, house rules, coverage table for 93 topics,
  domain-engine list, facts module, order of work.
- Design spec and this master plan.
- Repository initialised with `.gitignore` excluding `BookRef/`, `prompt/`, secrets and scratch.
- **Exit**: owner reviews and answers the decisions in section 6.

### Phase 1: Foundation and two complete model topics (~2 weeks)

Platform:
1. Next.js static-export app shell; Tailwind; strict TS; ESLint; Vitest; Playwright; GitHub Actions `check`.
2. Storage module: Dexie schema, append-only event log, derived progress, single-transaction level completion,
   learner profiles, backup/restore (versioned JSON, validation, preview, overwrite guard).
3. PWA: versioned service worker, cache invalidation, update notice, offline indicator, install hint.
4. Content model and authoring API: topic pack schema (concepts, lesson blocks, cards, hand-written questions,
   ladder), generator template API, RNG, harness (300 seeds), `content:report`, `content:hash`, `catalogue`
   (outline + catalogue generation), originality audit script.
5. Question kinds: MCQ, True/False-with-reason, Numeric (amount/percent/ratio/count/date), Entry, Format (with given
   cells), Set, Long self-marked. Hints, explanations, "try a similar question".
6. Ladder builder and level player; lesson and cards screens; spaced-repetition state for cards; XP, daily goal,
   streak; settings; home with resume.
7. Deploy pipeline to the chosen host.

Content (the models):
- **A09 Depreciation and amortisation** (Accounting): 7 concepts, lesson, 14 cards, 12 hand-written questions,
  39 generators across NUM/ENTRY/FORMAT/TF/LONG, ladder with a 10-mark format level. Examined.
- **Q05 Simple and compound interest, effective rate** (QA): 7 concepts, lesson, 12 cards, 10 hand-written MCQs,
  35 MCQ generators, timed challenge level with the negative-marking convention. Examined.
- `docs/authoring-questions.md` with a passing sample of every kind; author and examiner briefs (unshipped).

Exit: a student installs the app on a phone, completes both ladders offline, sees progress, exports a backup.

**Status: Phase 1 complete, merged to `main` on 18 October 2026 and deployed.**
Report: `docs/plans/phase-1-report.md`.

### Phase 2: Breadth across all four courses (~8–10 weeks, in 9 batches; see content plan section 7)

> **Detailed Phase 2 plan:** [phase-2-plan.md](phase-2-plan.md) merges the feature sets of the sibling apps (QuantMaster and Accountancy Master) with CA-specific exam tools and sets the milestone order (M1–M6).

**Status (20 October 2026): M2 features done** on branch `m2-daily-practice` (smart practice, marathon, daily
mission and challenge, recommended next step, forgiving streak, weekly chart, ranks, quick sheet, mistake tags,
content batches 2 and 3); deploy waits for the final review and the owner's go-ahead.

**Status (19 October 2026): M1 platform tasks done** on branch `m1-foundations`: concept keys and mastery with
decay, incremental progress snapshot, per-paper offline download, helper de-duplication, full-syllabus catalogue
and paper switcher, concept map, Practice hub (topic practice, fresh questions, concept practice) and Mistakes
screen; the three Phase 1 backlog items below are done. Content batch 1 (A06 A07 A11 A15 A17 A18) is merged and
independently examined (19 Oct 2026). Merge to `main` and deploy wait for the final whole-branch review. Task plan:
`docs/superpowers/plans/2026-10-19-m1-foundations.md`.

- Per topic: concepts, lesson, cards, hand-written questions, generators at every difficulty, ladder; examined.
- Platform additions in parallel: Topic practice, Marathon with subtopic selection, Mistakes screen with review
  queue, Case kind (chained parts), Match/Order/Fill kinds, Diagram-reading kind (Economics curves, QA ogives).
- Platform backlog from the Phase 1 final review:
  - Incremental progress snapshot: after a write, append the events just written to the snapshot instead of
    re-reading the learner's full log; re-read the full log only on learner switch, backup restore or
    `visibilitychange` (another tab may have written).
  - A precache strategy that scales past about 8 topics (the 3 MB precache budget will not hold all courses):
    precache the app shell and the learner's current course, or switch to runtime caching with a per-course
    "Download for offline" action.
  - De-duplicate helpers: one `closedSessions` shared by `progress.ts` and `resume.ts`; a `planFromStored` in
    `ladder.ts` used by `startLevel`; one `round2` and one row-label normaliser shared by marking and the UI.
- Batches 1–4 (heaviest topics of each paper) are the December minimum if learners sit in January 2027.
- Exit: every row of the coverage table has at least one level; counts in content plan section 8.

### Phase 3: Exam readiness (~2 weeks, overlaps Phase 2 batches 5+)

- Mock paper builder per course from the blueprint: Paper 1/2 structure (compulsory Q1 + choose 4 of 5, part marks,
  3 h timer, 15-min reading time simulated), Paper 3/4 (100 MCQ, 2 h, −¼ marking, skip option); score report by
  unit and kind; mistakes to review queue; half paper and topic test.
- True/false with reason in mock papers: self-marked reason step (verdict 1 mark, reason 1 mark). Phase 1 auto-marks the
  verdict only and awards both marks for a correct verdict.
- Look-back levels, daily mission and challenge, challenge countdown, smart practice, personal bests.
- Cap card-review XP per card per day, so re-grading one card over and over cannot farm XP.

### Phase 4: Depth, long questions and case studies (~3 weeks)

- Accounting formats at exam size (15-mark final accounts, 10-mark partnership, 10-mark company sets).
- Laws case questions with variation limbs and step-marked model answers.
- Case stages after the topics they draw on (content plan sections 5.1 and 5.2) for the 7-, 10- and 15-mark slots.

### Phase 5: Revision tools (~2 weeks)

Mind maps, revision sheets, glossary, printable worksheets, "before the exam" pack, cards review screen.

### Phase 6: Connected features (only if requested)

Sync, teacher view, closed-group league; separate privacy and security review first.

### Phase 7: Polish and growth (ongoing)

Performance budget, accessibility audit, more generators where variety is thin, yearly re-verification checklist
(syllabus edition, RTP amendments, facts module effective dates, blueprint drift).

## 3. Content production model

- One **foundation agent** builds the platform and announces when the authoring API is stable (end of Phase 1).
- One **author agent per topic** in its own git worktree and branch, owning only `src/generators/<course>/<topic>.ts`
  and `src/content/<course>/<topic>.pack.ts`; platform needs are listed in the reply.
- One **independent examiner per topic**: re-works two seeds of every generator by hand from the printed question,
  probes extra seeds and branches, rules on open points, corrects and commits, replies with a verdict.
- **Merge in batches**: merge examined branches, regenerate catalogue/outline once, run `check:full`, merge to
  `main` (deploys). Commit after every milestone; pace agents (a handful at a time).

## 4. Quality gates (release blockers)

Harness green (300 seeds, verify present) · examiner verdict per topic · content report read · wrong options are
named mistakes and key mistake shown · conventions stated · difficulty matches mock marks · browser tests on
phone/tablet/laptop for a level, a long question, a mock paper, Marathon, offline, settings, learner switching,
backup/restore · originality audit pass (text search + human review) · content hash pinned.

## 5. Risks and mitigations

| Risk | Mitigation |
|---|---|
| January 2027 is close; breadth may not land in time | Batches ordered by exam weight; owner decides target sitting (section 6) |
| Format questions are slow to author and verify | Engine computes full statements; FORMAT generator templates share row-builders; given cells reduce typing |
| Negative-marking behaviour not rehearsed | Mocks for Q and E model −¼ and a skip option; score report shows cost of guessing |
| Law thresholds change via RTP | Facts module with effective dates; re-verify when the January 2027 RTP publishes |
| Source leakage into content | Originality audit in CI; authors write from the learning objective; examiners check similarity |
| IndexedDB cleared by the browser | Backup/restore prominent; warning on first run; event log makes restore exact |

## 6. Owner decisions (recorded 17 October 2026)

The owner approved the plan as written on 17 October 2026. Decisions and the defaults that now apply:

1. **Target sitting for the first learners**: **May 2027**. Phase 2 breadth proceeds in the order of the content
   plan without a December cut-off.
2. **App name and branding**: working title "Foundation Ladder" until the owner names it.
3. **Hosting**: GitHub Pages, https://smacacademy.github.io/ca-foundation-ladder/ (moved there 27 November 2026 from
   a self-managed server; see docs/deploy.md). The static export stays host-neutral.
4. **Phase 1 model topics**: A09 Depreciation and amortisation; Q05 Simple and compound interest.
5. **Agent pacing**: up to 3 author agents and 1 examiner at a time.
6. **Course emphasis**: all four papers breadth-first.

## 7. Phase plan files

- `docs/plans/phase-0-research-and-plan.md` (done)
- `docs/superpowers/plans/2026-10-17-phase-1-foundation.md` (task-level plan for Phase 1; progress is ticked there)
