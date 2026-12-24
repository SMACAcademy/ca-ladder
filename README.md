# CA Ladder: the whole CA course, one rung at a time

A free, exam-focused progressive web app for the Indian Chartered Accountancy course: every paper of CA Foundation, CA
Intermediate and CA Final, and the path between them. Lessons, flashcards, checked questions, ladders of levels, practice
modes, a mistakes review, exam-style mocks (the objective Foundation papers and every Intermediate and Final paper) and a readiness meter. Offline-first, local
learner profiles, no accounts.

| Exam | Papers | Topics |
|---|---|---|
| Foundation | Accounting, Business Laws, Quantitative Aptitude, Business Economics | 93 |
| Intermediate | Advanced Accounting, Corporate and Other Laws, Income-tax Law, Goods and Services Tax, Cost and Management Accounting, Auditing and Ethics, Financial Management, Strategic Management | 115 |
| Final | Financial Reporting, Advanced Financial Management, Advanced Auditing, Direct Tax and International Taxation, Indirect Tax, Integrated Business Solutions | 132 |

The content is written for the exams of **January and May 2027**. The law and standards it follows, and what to recheck
before a later exam: [docs/plans/three-levels/law-in-force.md](docs/plans/three-levels/law-in-force.md).

It is a static Next.js export (`output: 'export'`) with a service worker, so it runs from any static host. The app
shell works without a connection once opened; a topic is kept on the device once it has been opened, and
**Settings > Offline** downloads a whole paper (its topic pages and quick sheets too) so every topic of it works
offline. The shell precache grows by under 1 KB per topic, mostly the packed outline: it loads once from `/outline.2.json`, without
the topic summaries, which travel in each topic's own page. Code only topics load, shared or not, travels with the topics, and the
build fails if the outline and the pack list pass 800 bytes per topic together. An update that cannot save a downloaded paper's
files waits and retries.

## What a learner can use today

- **CA path** (`/path/`): the route from registration to membership with the dates to act on; a **study plan** (which paper
  first, how each is asked, a topic order for every paper, the last weeks, studying during training); **One idea, three
  levels**, cross-reference sheets that follow one idea from Foundation to Final and say what to think differently; and
  **official links**. Each topic page shows what to know first, where its idea comes back, and the official chapter.
- **Home**: one recommended next step (resume, then mistakes, then cards due, then the daily mission, then the next
  level, then smart practice), XP, daily goal, a forgiving streak (a starting freeze, one more every 7 days up to 2,
  and a broken streak is repaired by answering 15 questions within 3 days), a weekly XP chart, ranks from Aspirant
  to Topper, an exam and paper switcher, and a readiness row with each paper's band.
- **Paper catalogue** (`/course/<paper>/`): every topic of the paper in unit order,
  with search, status filters, exam weight and a mastery ring and label; topics not yet written show "Coming soon".
- **Topic page**: the ladder (lesson, cards, question levels) and a concept map with each concept's mastery and a
  "Fading" tag when it has not been practised for a while; tap a concept to practise only that.
- **Practice** (`/practice/`): topic practice (the mix of easy, medium and complex follows your mastery), fresh
  questions leaning to your weakest concepts, review mistakes, and revise cards from the topics you have started.
  **Smart practice** draws from the weakest ideas, the ideas fading and new ground, weighted by exam marks.
  **Marathon** runs until you stop: difficulty adapts batch by batch, weak concepts come up more, sub-topics can be
  ticked, difficulty can be fixed, and Papers 3 and 4 offer a negative-marking mode (MCQs only, Skip, net score)
  with best runs kept. The **daily mission** (5 cards, 8 smart questions, 2 hard ones; 50 bonus XP) and the **daily
  challenge** (the same questions for everyone on a paper and day; 30 bonus XP) each pay once per paper per day, at
  half marks or more. Practice sets earn XP but never stars or unlocks, and are not offered for resuming.
- **Mock papers** (`/mock/`): exam-style rehearsals of Paper 3 and Paper 4, built chapter by chapter to the exam
  blueprint from the topics that are live. Papers 1 and 2 say written-paper mocks come later. For Intermediate and Final:
  - **Written mocks** follow `src/content/higherBlueprint.ts`: 30% multiple choice, mostly on cases, then written
    questions with one compulsory and a choice among the rest; no mark is lost for a wrong answer; 3 hours for 100 marks.
    Final Paper 6 is five case studies of 25 marks in 4 hours, open book, any four answered. `planWrittenMock` sets the
    paper to the exact marks, near each section's weight, and leaves what earlier mocks asked for last. A 50-mark paper
    has no half paper.
  - **Marking:** long answers are written on paper and ticked as finished. After the hand-in the learner marks each
    against its steps (`mock_marked` events); the total, the 40% pass line, the marks by section and what to practise
    next follow. Only the first questions up to the number asked for count (`src/learning/paperMarks.ts`). These mocks
    do not move the readiness meter.

  The points below describe the objective mocks of Foundation.
  - **Kinds:** a **Full paper** (100 questions, 2 hours) once every chapter of the paper has a live topic, and until
    then a **Practice paper (N questions)** from the chapters that are ready, labelled with its coverage ("N of M
    chapters ready"); a **Half paper** (half the questions, half the time); an **MCQ sprint** (20 questions, 24
    minutes); and a **Topic test** (15 questions from one live topic, 18 minutes). Every kind runs at the exam's 72
    seconds a question and serves multiple-choice questions only.
  - **The clock** is a deadline, not a timer: it cannot be paused, switching tabs or closing the app does not stop it,
    and opening the app after time is up hands the paper in at the deadline. It warns at 10 minutes and at 1 minute.
  - **The rules,** as in the exam: +1 for a right answer, −¼ for a wrong one, 0 for a skip; no feedback until the
    paper is handed in; answers can be changed or cleared until then; a question palette shows each question as not
    visited, seen, answered or marked for review, with filters. Keys: A–D or 1–4 choose, M marks, ← → move, P opens
    the palette, S opens hand-in. Leaving the page keeps the paper open, and the hub offers "Resume: N min left".
  - **The result:** the net mark with its parts ("12 right, 4 wrong (−1), 4 skipped"), the 40-mark pass line for a
    full or practice paper, marks by part (A, B and C on Paper 3), chapter and topic, a "Practise this" link on the
    weakest chapters, and the marked script (every question with the answer given, the right answer, why and the
    time spent; filters for wrong or marked). Wrong answers open mistakes, and mock answers feed mastery, but never
    pass a ladder level.
  - **The negative-marking coach** reads the questions marked for review as the not-sure answers, over the last five
    mocks of the same paper. With four options and −¼, a not-sure answer gains on average when it is right more than
    20% of the time, so from 10 marked answers it says whether to keep answering them or to skip more.
  - **The time report** shows seconds a question by chapter against the 72-second pace and names the slowest
    chapters over it. On Paper 3 it links to Calculator practice.
  - **History:** past mocks, newest first (date, kind, net mark, accuracy, time used), each opening its result, with
    a trend chart of the last 10. It is on the hub and on Progress. Reach the hub from the sidebar's Practise group,
    the Practice hub's "Mock papers" tile or "Go to…".
- **Exam readiness meter** (Home and Progress): for every paper, a band of marks out of 100, never a single mark,
  with the words "An indicator, not a prediction". The band is ±8 marks around a projection from topic mastery
  weighted by the paper's exam weights, where a topic not yet written counts 0, so the band also shows how much of
  the paper is covered. A full or practice mock of at least 30 questions from the last 21 days moves the centre (60%
  mock, 40% mastery). Each paper's status is in words against its 40-mark pass line: "Below the pass line", "Close to
  the pass line" or "On track"; Progress adds the 50% aggregate rule as a note.
- **Mistakes** (`/mistakes/`): a wrong answer opens a mistake; it clears only when the same question is answered
  right in a later session (with bonus XP). Review serves the ten oldest; a question that has changed since is
  listed and left out of the review. After a miss you can tag "What went wrong?", and filter the list.
- **Quick sheet** (`/topic/<id>/sheet/`): a printable one-page summary of a topic, built from its cards.
- **Cheat sheets**: a revision cheat sheet for each paper as PDFs of A4 sheets (Accounting 8, Business Laws 12,
  Quantitative Aptitude 8, Business Economics 7). Each topic page links to the sheets that cover it, one PDF a sheet,
  and to the whole cheat sheet; they open online only. Sources and the map of sheets to topics: [docs/cheat-sheets/](docs/cheat-sheets/README.md).
- **Keypad Coach** (`/numpad/`): number pad and simple-calculator fingering practice, taught like typewriting
  (home keys, then reaches), with 15 lessons, calculator technique drills (GT, memory, %, powers, discounting), games
  and speed tests; works offline. Reach it from **Practice > Calculator practice**, the sidebar's Practise group, or
  "Go to…" (Ctrl/⌘ K, "calculator").
- **Looks** (**Settings > Display and sound > Look**): QuantMaster (the default; Inter, indigo and violet) or Lumen
  (Outfit headings), each in light and dark or following the device. Each paper has its own hue, practice tiles are
  tinted by kind (learn, review, challenge), and printing is always black on white.
- **Laptop and desktop layout** (1024 px and wider):
  - **Sidebar:** grouped links (Study, Practise, The course, You), an exam switcher (Foundation, Intermediate, Final) and the learner's rank.
  - **Top bar:** XP, the day streak, saved freezes, light/dark and the learner menu.
  - **Home:** a dashboard with every paper of the exam, the next step, today's mission and challenge, quick actions, this
    week and recent activity.
  - **Other screens:** lists and the Practice hub use the width, while reading screens keep a reading column.
    Breadcrumbs show where you are.
  - **Phones and tablets:** keep the bottom tab bar.
- **Progress** (`/progress/`): totals, each paper's readiness band, mastery and accuracy, mastery by unit, the five
  weakest ideas (each with a Practise link), mock history with its trend, a 12-week activity calendar and the full
  activity list. It is reached from the
  sidebar, Home's "Your progress" link and Settings.
- **Your exam** (**Settings > Your exam**): the sittings of your own exam, with their dates once announced. Home then
  counts the days.
- **Keyboard:** Ctrl K (⌘ K on Apple devices) opens "Go to…", which jumps to any paper, live topic, practice mode
  or page. "?" lists the shortcuts. "/" searches topics on a paper's page.
- **Two kinds of topic.** Foundation topics draw nearly every question afresh. Intermediate and Final topics are guides: a
  lesson, cards, questions with fresh figures where the topic has sums, two or more case scenarios and long written answers
  with marking steps.

Reference materials used privately during authoring live outside the repository and are never committed.

## Your progress lives only on this device

There are no accounts and no server copy. Learner profiles and progress are stored in the browser on the device in
use. Clearing site data, removing the installed app or changing device loses them. Use **Settings > Backup**:
"Export backup" saves a file you keep somewhere safe, and "Restore from backup" loads it back (on the same or
another device).

## Commands

Needs Node from [.nvmrc](.nvmrc) (22). Run `npm ci` once.

| Command | What it does |
|---|---|
| `npm run dev` | Development server on http://localhost:3000 |
| `npm run check` | Lint, typecheck, unit tests, the originality audit (the denylist is optional here; CI requires it), production build (writes `out/` and `out/sw.js`), then the guard that fails if test-only code is in `out/`. The gate for every change. |
| `npm run check:full` | `check`, then the end-to-end tests against the dev server, then a test-mode build and the end-to-end tests against the static export, then a production build and the leak guard again, so `out/` is never left in test mode. Needs Chromium (`npx playwright install chromium`). |
| `npm run test:e2e` | Playwright on phone, tablet and laptop viewports against `next dev` |
| `npm run build:test` then `npm run test:e2e:static` | The same suite against the static export in `out/`, served by `scripts/static-server.mjs` on port 4173. The test-mode build in `out/` is for testing only; never deploy it. On Windows, run one project at a time with `--workers=2`. |
| `npm test` | Unit tests only |
| `npm run catalogue` | Regenerate the topic catalogue, outline and per-topic modules from the pack and generator files. Run after adding a topic. |
| `npm run content:report -- A09` | Write the examiner report `docs/reports/A09.md` (gitignored) |
| `npm run content:hash` | Pin released question templates after a version bump or a new template |
| `npm run audit:originality` | Keep source names and source phrases out of the repository (needs a local denylist; see the authoring guide) |

## Add or review a topic

- Intermediate and Final topics: [docs/authoring-guides.md](docs/authoring-guides.md), checked with
  `npx tsx scripts/check-guide.ts <id>`. `scripts/sweep-draws.ts` lists poor wrong options over many
  draws, and `scripts/blind-test.ts` writes the questions without answers for an independent reader and compares the replies.
- Foundation author: [docs/authoring-questions.md](docs/authoring-questions.md) and the one-page
  [author brief](docs/briefs/author-brief.md).
- Examiner: [examiner brief](docs/briefs/examiner-brief.md).
- What is examined, the blueprint, house rules and coverage: [docs/content-plan.md](docs/content-plan.md).
- Phases and decisions: [docs/plans/master-plan.md](docs/plans/master-plan.md); design:
  [docs/superpowers/specs/2026-10-17-ca-foundation-learning-app-design.md](docs/superpowers/specs/2026-10-17-ca-foundation-learning-app-design.md).

## Deploy

Live at **https://smacacademy.github.io/ca-ladder/** (GitHub Pages; no server, database or sign-in).
Tests run on every push (`.github/workflows/ci.yml`) and locally (`npm run release:check`); a deploy is started by
hand with `Deploy.bat` (`.github/workflows/pages.yml`). Details: [docs/deploy.md](docs/deploy.md).

## Licence and disclaimer

Code: MIT ([LICENSE](LICENSE)). Learning content (lessons, cards, questions, explanations): CC BY-NC-SA 4.0
([LICENSE-CONTENT.md](LICENSE-CONTENT.md)). The app is a free practice aid, not official study material, provided as
is: read the [disclaimer](DISCLAIMER.md). Found a mistake? [Report it with your evidence](https://github.com/SMACAcademy/ca-ladder/issues/new?template=content-error.yml)
or send a fix: [CONTRIBUTING.md](CONTRIBUTING.md).
