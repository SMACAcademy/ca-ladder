# Phase 2 plan: every topic, and the features that win marks

Date: 19 October 2026. Target sitting: **May 2027** (about 29 weeks away).

This plan merges the best features of two sibling apps already in use, QuantMaster (quantitative aptitude) and
Accountancy Master (Class 11 accountancy), with what CA Foundation specifically demands. Every feature is kept,
adapted or skipped for one reason: does it raise a learner's score in the real exam?

Companion documents: [master plan](master-plan.md), [content plan](../content-plan.md) (blueprint §3, house rules
§4, coverage §5, order of work §7), [Phase 1 report](phase-1-report.md).

---

## 1. How CA Foundation marks are won and lost (what drives every priority below)

- **The weakest paper decides the result.** A pass needs **40 in every paper and 200 of 400 overall, in one
  sitting**. Strength in two papers cannot rescue a weak third. So the app must cover all four papers early, and
  must show each learner which paper is putting the pass at risk.
- **Papers 3 and 4 are 100 MCQs in 2 hours with −¼ per wrong answer.** That is 72 seconds a question. Marks come
  from accuracy, speed and the discipline to skip a question you would only be guessing at. Neither sibling app
  practises negative marking; this app must.
- **Papers 1 and 2 are written: Question 1 compulsory, then any four of five.** Marks come from correct formats and
  working notes in Accounting, and from "provision → facts → conclusion" answers in Business Laws. That needs
  multi-part case questions, formats at exam size and step-marked long answers.
- **Forgetting is the silent loss.** Two years of syllabus is studied over months. Spaced review, mistake
  re-testing and interleaving earlier topics keep marks from fading.

## 2. Feature decisions

Legend: **Adopt** = take the mechanic as it is · **Adapt** = take it and change it for CA · **New** = neither
sibling has it · **Later** = useful but low score impact · **Skip** = not for this app.
"QM" = QuantMaster, "AM" = Accountancy Master. "Now" = state of this app today.

### 2.1 Choosing a paper and a topic

| Feature | QM | AM | Now | Decision | Why it matters for marks |
|---|---|---|---|---|---|
| **Paper switcher on Home**: four paper tiles, each with progress and a readiness band; one tap switches paper | – | course picker in Settings | course chosen at sign-up, switch in Settings | **Adapt** | Learners rotate papers weekly; switching must cost one tap, never a trip to Settings. |
| **Topic catalogue per paper**: units in syllabus order, search, filters (not started / in progress / weak), each card with a mastery ring and a word (Not started, Learning, Familiar, Proficient, Mastered) and exam weight | ✓ | ✓ | course page lists topics with stars | **Adapt** (adds exam weight) | Shows at a glance which high-weight topics are untouched. |
| **Concept mastery map on each topic page**: concepts grouped by level, each with a mastery ring and a "Fading" flag; tap a concept to practise only that | ✓ | ✓ | – | **Adopt** | Drills the exact idea that is costing marks. |
| Topic prerequisites | ✓ | – | ladder order only | **Later** | Course order already sequences topics. |

### 2.2 Learning inside a topic

| Feature | QM | AM | Now | Decision | Why |
|---|---|---|---|---|---|
| Ladder: lesson → cards → recognition → practice by difficulty → mixed → challenge | ✓ | ✓ | ✓ | keep | Built in Phase 1. |
| **Method recognition levels**: "which formula / which treatment / which section applies?" | ✓ | – | – | **Adapt** as MCQ templates per topic | The "which approach?" decision is where exam time goes: QA formulas, Accounting adjustments, the Law section that applies. |
| **Progressive hints** (point the way → show the method → first step), each costing XP, never blocking | ✓ | ✓ (3 levels) | 1–3 hints with XP cost | **Adopt** the three-step structure in the authoring guide | Teaches without handing over the answer. |
| **"What went wrong?" tag** after a miss (concept, formula, calculation slip, misread, careless, rushed) | ✓ | – | – | **Adopt** (optional, one tap) | Separates knowledge gaps from exam-technique slips; feeds the mistakes screen. |
| Try a similar question after a miss | ✓ | ✓ | ✓ | keep | Built in Phase 1. |
| Look-back level at the end of each topic (earlier topics, weakest first) | – | ✓ | in spec, not built | **Adopt** | Interleaving is one of the strongest retention effects. |

### 2.3 Practice modes (a single Practice hub)

| Feature | QM | AM | Now | Decision | Why |
|---|---|---|---|---|---|
| **Practice hub**: one screen of tiles, each with a live count ("4 mistakes waiting", "12 cards due"), plus a "Focus on" paper/topic chip row | ✓ | ✓ | – | **Adopt** | No empty taps; the learner sees what needs doing. |
| **Smart practice**: 10 questions mixed from weak concepts, due reviews, unseen concepts and maintenance | 40/25/20/15 | 4/3/3 | – | **Adapt**: weight each concept by its exam marks (blueprint §3) as well as weakness | Time goes where marks are lost *and* where marks are many. |
| **Topic practice** (10 fresh questions on one topic) and **Fresh questions** (endless, weak-weighted) | ✓ | ✓ | disabled "Practice" button | **Adopt** | Volume on demand. |
| **Marathon**: questions keep coming until Stop; scope = one topic with sub-topic ticks, or all played topics; mixed difficulty climbs after 2 right in a row and drops after a miss; weakness-weighted; best run kept | – | ✓ | in spec, not built | **Adopt**, plus a **negative-marking mode** for Papers 3 and 4 (running net score at +1/−¼, Skip button) | Volume at the right level; the negative mode builds skip discipline before mock papers. |
| **Daily mission** (cards + practice + 2 hard questions, bonus once a day) and **Daily challenge** (same 5–8 questions for everyone that day) | ✓ | ✓ | in spec, not built | **Adopt** | A daily routine is what keeps two years of syllabus warm. |
| **Recommended next**: one sentence with the reason and one button ("4 mistakes waiting — fix them") | ✓ | ✓ | Continue card only | **Adopt** | Removes "what should I study now?" paralysis. |
| **Time-boxed sessions**: 5, 10, 15, 25 minutes, mixing cards and questions | ✓ | – | – | **Adopt** | Fits a learner's real day (bus, lunch break). |
| **MCQ sprint**: 25 questions in 30 minutes with −¼ marking, for Papers 3 and 4 | exam simulation (15 Q, no −¼) | – | – | **New** | A short, frequent rehearsal of the paper's exact pace and penalty. |
| Learn mode (untimed, full hints) | ✓ | – | guided levels | **Skip** | Guided levels already do this. |

### 2.4 Mistakes and mastery

| Feature | QM | AM | Now | Decision | Why |
|---|---|---|---|---|---|
| **Mistakes screen**: every open mistake in plain words, grouped by topic and by "what went wrong"; review serves the same question; **a mistake clears only when answered right in a later session** | ✓ | ✓ | events stored, no screen | **Adopt** | Stops false confidence from an immediate retry. |
| **Mastery model with decay**: per concept 0–100, gain scaled by difficulty and hints, loss on a miss, slow decay after a grace period, "Fading" flag | ✓ | ✓ | weighted correctness, no decay | **Adapt** (QM's decay and labels) | Decay is what schedules re-review before the learner forgets. |
| Bonus XP for correcting an old mistake | ✓ | – | – | **Adopt** | Rewards the most valuable practice there is. |

### 2.5 Exam rehearsal and the score picture

| Feature | QM | AM | Now | Decision | Why |
|---|---|---|---|---|---|
| **Mock papers, Papers 3 and 4**: 100 MCQs to the blueprint, 2 hours, clock that cannot be paused and survives closing the app, question palette with "Mark for review", Skip, −¼ marking, auto-submit at zero | – | (CBSE written papers) | – | **New** (AM's paper engine, CA's MCQ rules) | The closest thing to exam day for half the papers. |
| **Mock papers, Papers 1 and 2**: Question 1 compulsory + choose any 4 of 5, 15-minute reading time, 3 hours, part marks row by row, working shown in the marked script; Laws answers self-marked against a provision/application/conclusion step scheme | – | ✓ (written-paper engine, part marks, script) | – | **Adapt** | The other half; trains the "which four?" choice too. |
| Half paper and topic test | – | ✓ | – | **Adopt** | Lower-stakes rehearsal earlier in the year. |
| **Mock result that ends in action**: marks by unit, topic and question type, weakest flagged, each with a "Practise this" button; full marked script; history of papers | – | ✓ | – | **Adopt** | Turns a score into a study plan. |
| **Negative-marking coach** after every MCQ mock or sprint: how many marks the guesses cost or earned, accuracy on answered questions, and a personal "attempt only if at least this sure" threshold | – | – | – | **New** | Directly converts −¼ discipline into marks. |
| **Time-per-question report**: seconds per question by topic against the 72-second budget, slowest topics flagged | – | – | time stored per attempt | **New** | Pace is a mark-loser in Papers 3 and 4. |
| **Exam readiness meter**: a projected mark band for each paper from mastery × blueprint weight, red when a paper is projected below 40, with an honest "indicator, not a prediction" note | – | – | – | **New** | Puts the pass rule (40 in every paper) in front of the learner every day. |
| Challenge-level countdown | ✓ | ✓ | ✓ | keep | Built in Phase 1. |

### 2.6 Revision tools

| Feature | QM | AM | Now | Decision | Why |
|---|---|---|---|---|---|
| **Quick sheet** per topic and per paper: every rule, formula and format with an example and a "watch out" line; printable | ✓ | ✓ | in spec | **Adopt** | The night-before page. |
| **Card review modes**: Recall, Recognise, Apply, Browse, Weak only | 5 modes | 1 mode | 1 mode | **Adopt** Recall, Weak and Browse first | Active recall of formulas, formats and sections. |
| **Case studies hub** (Accounting: one business, 4–8 linked parts, new figures each play, best score kept; Laws: one fact situation, several issues) | – | ✓ | in spec (Phase 4) | **Adopt** | The 7- and 10-mark questions where Papers 1 and 2 are won. |
| Glossary, mind maps, before-the-exam pack, printable worksheets | – | – | in spec (Phase 5) | keep | Already planned. |

### 2.7 Motivation

| Feature | QM | AM | Now | Decision | Why |
|---|---|---|---|---|---|
| XP ranks (e.g. Aspirant → Article Ready → … → Topper) | ✓ | ✓ | XP only | **Adopt** | Cheap, steady motivation. |
| **Forgiving streak**: a day counts with any small activity; one freeze earned per week (max 2); a broken streak can be repaired within 3 days | ✓ | one day forgiven | streak, no freeze | **Adopt** | Protects consistency without punishing one bad day. |
| Weekly XP chart on Home | ✓ | ✓ | – | **Adopt** | Shows effort trend. |
| Daily reminder (local notification only, skips days already practised) | ✓ | – | – | **Adopt** (no server) | Consistency. |
| Achievements (about 10, tied to useful habits: first mock, 7-day streak, 50 mistakes corrected) | 21 | – | – | **Later** | Small score effect. |
| Friend leagues, share grid, accounts and sync | ✓ | sync | – | **Skip for Phase 2** | Need accounts and a server; the first release has neither (master plan, Phase 6). Revisit on request. |

## 3. Decisions I made, and why

1. **Breadth of content stays the biggest job.** 91 of 93 topics are still to write. Features are built around the
   content batches, never instead of them: a learner cannot score on a topic the app does not teach.
2. **Practice hub, smart practice, marathon and mistakes come first,** before mock papers. They are what a learner
   uses every day from week one, and they make every new topic more useful the day it lands.
3. **MCQ papers (3 and 4) get mock papers before the written papers.** They are cheaper to build (MCQ only), half
   the 400 marks, and the place where negative marking costs most.
4. **Smart practice weights by exam marks, not only weakness.** A weak concept in a 15-mark chapter outranks a weak
   concept in a 3-mark chapter.
5. **The readiness meter is a band, not a number,** with the "indicator, not a prediction" wording QM already uses.
   A precise-looking score would mislead.
6. **No accounts, leagues or sync in Phase 2,** as the first-release scope requires. Backup and restore stay the
   way to move between devices.

## 4. Order of work

Weeks are counted from 19 October 2026. Each milestone ships and deploys on its own; content batches run in
parallel with platform work (authors only touch their topic files).

| Milestone | Weeks | Platform features | Content (content plan §7) |
|---|---|---|---|
| **M1 Foundations for scale** | 1–2 | Incremental progress snapshot; per-course offline download (precache that scales past 8 topics); helper de-duplication; mastery model with decay and labels; paper switcher on Home; topic catalogue with mastery and weight; concept mastery map; Practice hub with Topic practice and Fresh questions; Mistakes screen | Batch 1: A11 A15 A17 A18 A07 A06 |
| **M2 Daily practice loop** | 3–5 | Smart practice (blueprint-weighted); Marathon (adaptive, sub-topics, best runs, negative-marking mode); Daily mission and challenge; Recommended next; forgiving streak; weekly chart; ranks; quick sheet per topic; "what went wrong?" tag | Batches 2–3: Q06 Q20 Q21 Q22 Q19 Q26 · L02 L04 L06 L08 L19 L12 L13 |
| **M3 MCQ exam rehearsal** | 6–9 | Mock papers for Papers 3 and 4; MCQ sprint; negative-marking coach; time-per-question report; exam readiness meter; mock history | Batches 4–5: E03 E15 E16 E13 E14 E18 · A13 A14 A20 A01 A02 A10 A08 |
| **M4 Written-paper skills** | 10–13 | Question kinds: case (chained parts), match, order, fill, diagram reading; Laws step-marked long answers; mock papers for Papers 1 and 2 (Q1 + any 4 of 5, reading time, part marks); case studies hub | Batches 6–7: QA remainder · Laws remainder |
| **M5 Revision and habits** | 14–18 | Look-back levels; card review modes; glossary; before-the-exam pack; printable worksheets; mind maps; time-boxed sessions; daily reminder | Batches 8–9: Economics remainder · Accounting and QA remainder. **All 93 topics covered by week 18 (late February).** |
| **M6 Exam season** | 19–29 | Performance and accessibility audit; extra generators where variety is thin; larger mock banks; re-check ICAI facts against the May 2027 RTP; content freeze two weeks before the exam | Depth: more questions on the highest-weight topics |

**Status (20 October 2026):** M1 is merged to `main` and deployed (task plan
[2026-10-19-m1-foundations.md](../superpowers/plans/2026-10-19-m1-foundations.md)); content batch 1 (A06 A07 A11
A15 A17 A18) is live. M2 task plan: [2026-10-19-m2-daily-practice-loop.md](../superpowers/plans/2026-10-19-m2-daily-practice-loop.md)
(approved). **M2 features are done** on branch `m2-daily-practice` (content batches 2 and 3 included; L13 merging
last); deploy is pending the final review and the owner's go-ahead. M3–M6 not started.

**Status (25 October 2026):** M2, the laptop layout and Keypad Coach are merged to `main` and deployed. M3 task plan:
[2026-10-24-m3-mcq-exam-rehearsal.md](../superpowers/plans/2026-10-24-m3-mcq-exam-rehearsal.md) (approved with its
defaults). **M3 features are done** on branch `m3-mcq-rehearsal`: mock papers for Papers 3 and 4 (full or practice
paper, half paper, MCQ sprint, topic test), the result with the negative-marking coach, time report and marked
script, mock history, and the readiness meter for all four papers. Content batches 4 (E03 E13 E14 E15 E16 E18) and 5
(A01 A02 A08 A10 A13 A14 A20) are examined and merged, so 34 of 93 topics are live. The MCQ sprint is 20 questions in
24 minutes, not the 25 in 30 of §2.3. Rulings, settled defaults and open follow-ups (including two content
follow-ups, A08 and L19): [m3-rulings.md](m3-rulings.md). Deploy is pending the final review and the owner's
go-ahead. M4–M6 not started.

**Risk:** 91 topics in about 16 weeks means roughly 6 examined topics a week. Phase 1 showed one topic is two to
three days of author plus examiner work. It is achievable with three authors and one examiner working in
parallel, and theory-heavy Laws and Economics topics need fewer generators (15) than numerical ones (30). If the
pace slips, the order in content plan §7 guarantees the highest-mark topics land first, so a learner is never
missing the chapters worth the most.

## 5. Definition of done for Phase 2

- Every one of the 93 topics has a lesson, cards, hand-written questions, generators at every difficulty and a
  ladder, each examined independently.
- A learner can: switch paper in one tap; see each paper's readiness band; practise smartly, by topic, by concept
  or in a marathon; review and clear mistakes; take daily missions and challenges; sit timed mock papers for all
  four papers and get a marked script with "practise this" links; revise with quick sheets and cards.
- Papers 3 and 4 practice and mocks use −¼ marking with a skip option, and every MCQ mock ends with the
  negative-marking coach.
- All checks green on phone, tablet and laptop; deployed to the live site.

## 5a. Adding another CA exam (Intermediate, Final)

The exam registry in `src/content/exams.ts` lists CA Foundation as live, and Intermediate and Final as planned.
The sidebar's exam switcher, Home's papers row, Progress and the "Go to…" palette read their papers from it.

When a second exam goes live, it needs:
- a current-exam setting for each learner;
- exam-prefixed course ids, because `CourseId` today is Foundation's `'A' | 'L' | 'Q' | 'E'`;
- stored events and progress namespaced by exam, with a migration and backup schema change, so that the papers of
  two exams cannot collide.

## 6. Decisions for the owner

1. Approve this plan (or reorder milestones).
2. Accounts and sync: stay without (recommended for Phase 2), or bring them forward.
3. Confirm the pace assumption (three authors and one examiner running in parallel), which drives the
   week-18 coverage target.
