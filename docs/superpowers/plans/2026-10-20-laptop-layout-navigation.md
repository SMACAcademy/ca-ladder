# Laptop Layout and Navigation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** On screens ≥ 1024 px the app becomes a full-width workspace like QuantMaster's: a grouped left sidebar,
a top bar with stats, a wide Home dashboard over all four papers, a new Progress page, an exam countdown, breadcrumbs,
and a Ctrl/⌘ K "Go to…" palette. It also gains an exam registry ready for Intermediate and Final.

**Architecture:**
- **Shell:** `AppShell` becomes a CSS grid at `lg` (sidebar | content column). The sidebar and the bottom nav read
  one shared section map, and exactly one "Main" nav is displayed at any width.
- **Data:** new pure derivations in `src/learning/stats.ts` produce totals, per-paper stats, recent activity and
  daily XP history from the event log. The exam registry and sitting dates live in `src/content/exams.ts`. The
  only new stored field is the optional `Learner.examSitting`.
- **Screens:** they get wide variants with `lg:` utilities. Reading screens keep a reading column.

**Tech Stack:** Next.js 16 static export, React 19, TS 5.9 strict, Tailwind 4 tokens (QuantMaster and Lumen skins),
Dexie 4, Zod 4, Vitest, Playwright (phone/tablet/laptop at 1280 px).

**Spec:** `docs/superpowers/specs/2026-10-20-laptop-layout-navigation-design.md`. Read it, including "Answers to
the builder check", before any task.

## Global Constraints

- **Layout:**
  - The sidebar layout starts at 1024 px (Tailwind `lg`). Below 1024 px the layout is unchanged: single column and
    bottom nav.
  - Exactly one visible `nav` named "Main" at any width; the other is `display:none` via `hidden`/`lg:hidden`.
  - Content max width about 1200 px on dashboards and lists. Reading screens (lesson, play, practice play, quick
    sheet) are at most about 760 px wide.
- **Sidebar link names** match the bottom nav's: **Home, Learn, Cards, Practice, Settings**, plus Smart practice,
  Marathon, Daily mission, Daily challenge, Mistakes and Progress. Existing tests find links by these names in the
  "Main" nav.
- **Data:**
  - The only new stored field is `Learner.examSitting?: 'jan-2027' | 'may-2027'`, changed through
    `learner_updated`. Old backups restore without it.
  - No change to scoring, XP, mastery or streak rules. Read-only derivations only.
- **Styling:**
  - Tokens only: no colour literals in components. Both skins, light and dark.
  - Axe clean in all 4 combinations at 1280 px and 320 px.
  - Visible focus.
  - Reduced motion respected through the media query and `.reduce-motion`.
- **Offline:** the service worker shell stays ≤ 3,000,000 B. `/progress/` is a shell page. No new runtime
  dependencies; the palette is hand-built.
- **Print:** the quick sheet prints with no sidebar, top bar or breadcrumbs (`print:hidden`).
- **Copy:** plain English, no book, author or publisher names, Indian spelling as in the rest of the app
  (practise/practice).
- **Repo rules:**
  - Commit with `git commit`, and end the message with
    "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>".
  - Never run prettier or formatters.
  - Never read BookRef/, prompt/ or .audit/denylist.txt.
  - Delete nothing outside the repo and the scratchpad.
- **Verification:** every task runs `npm run check` and `npm run audit:originality -- --require-denylist`, plus
  the e2e specs it touches on phone, tablet and laptop.
  - Dev-server cold starts can time out the first navigations. Re-run before treating that as a failure.
  - Static e2e: run one project at a time (`--project=laptop` etc.), because `npx serve` hits EMFILE on long runs
    on this machine.

## Review Focus

1. **A width between 1024 and 1279 px** (small laptops): the sidebar narrows to 216 px and the 4 paper cards
   wrap to 2 × 2 without horizontal scroll. Test it at 1100 px in Task 3.
2. **A learner with events in only one paper, or none:** Home's papers row, the stats tiles and Progress show 0,
   "No answers yet" for accuracy, and never NaN. Unit-test this in Task 2 and e2e-test it in Task 3.
3. **Keyboard users at 1280 px:** the tab order is skip link → sidebar → top bar → content. Ctrl/⌘ K opens the
   palette from any page, Escape closes it, and focus returns to where it was. Covered in Task 1 (order) and
   Task 6 (palette).
4. **Resize across 1024 px**: rotating a tablet or shrinking a window keeps exactly one "Main" nav visible and
   keeps the page state. Test it in Task 1.
5. **Exam sitting in the past**: once 9 January 2027 has passed, the countdown for January 2027 says the exam is
   over and suggests choosing May 2027. It must never show a negative number of days. Unit-test this in Task 2.

---

### Task 1: Shell — sidebar, top bar, exam registry, shared section map

**Files:**
- Create: `src/content/exams.ts`, `src/ui/shell/sections.ts`, `src/ui/shell/Sidebar.tsx`, `src/ui/shell/TopBar.tsx`, `src/ui/shell/LearnerMenu.tsx`
- Modify: `src/ui/shell/AppShell.tsx`, `src/ui/shell/BottomNav.tsx` (use `sections.ts`, add `lg:hidden`), `src/ui/components/Icon.tsx` (add `home`, `chart`, `settings`, `alert`, `search`, `sun`, `moon`, `chevron`, `snowflake` if missing), `app/globals.css`
- Test: `tests/unit/content/exams.test.ts`, `tests/unit/ui/sections.test.ts`, `tests/e2e/shell.spec.ts`

**Interfaces:**
- Produces:
  - `src/content/exams.ts`:
    - `type ExamId = 'foundation' | 'intermediate' | 'final'`
    - `interface Exam { id: ExamId; title: string; status: 'live' | 'planned'; papers: readonly CourseId[] }`
    - `EXAMS: readonly Exam[]`: Foundation is live with papers `['A','L','Q','E']`; "CA Intermediate" and "CA Final"
      are planned with `[]`.
    - `CURRENT_EXAM: Exam` (foundation)
    - `paperNumber(courseId: CourseId): number` (A→1, L→2, Q→3, E→4)
  - `src/ui/shell/sections.ts`:
    - `type Section = 'home' | 'learn' | 'practice' | 'cards' | 'progress' | 'settings'`
    - `sectionOf(pathname: string): Section | null`. This is the existing mapping, plus `/progress` → 'progress'.
      `/mistakes` stays under 'practice'.
    - `ariaCurrentFor(pathname: string, href: string, section: Section): 'page' | 'true' | undefined`
  - `<TopBar title: string; eyebrow?: string />` reads the page title from a `PageTitle` context:
    `usePageTitle(title: string, eyebrow?: string)` in `src/ui/shell/TopBar.tsx`. Later tasks call it from each
    screen. The page's own `<h1>` stays in the content.

- [ ] **Step 1: Write failing unit tests.**
  - `exams.test.ts`:
    - `EXAMS.map(e => e.id)` equals `['foundation','intermediate','final']`.
    - Only foundation is `live`.
    - `CURRENT_EXAM.papers` equals `['A','L','Q','E']`.
    - `paperNumber('Q') === 3`.
  - `sections.test.ts`:
    - `sectionOf('/topic/A09/')` → 'learn'
    - `sectionOf('/practice/marathon/')` → 'practice'
    - `sectionOf('/mistakes/')` → 'practice'
    - `sectionOf('/progress/')` → 'progress'
    - `sectionOf('/learners/')` → 'settings'
    - `ariaCurrentFor('/practice/marathon/', '/practice/', 'practice')` → 'true'
    - `ariaCurrentFor('/practice/marathon/', '/practice/marathon/', 'practice')` → 'page'
- [ ] **Step 2: Write the failing e2e test `tests/e2e/shell.spec.ts`.**
  - **At 1280×800**, the sidebar:
    - The visible `navigation "Main"` contains links Home, Learn, Cards, Practice, Smart practice, Marathon, Daily
      mission, Daily challenge, Mistakes, Progress and Settings, in that order.
    - Group headings "Study", "Practise" and "You" are present.
    - An "Exam: CA Foundation" button opens a list with "CA Intermediate" and "CA Final", each marked "Coming
      later" with `aria-disabled="true"`.
    - The rank card shows the rank name.
  - **At 1280×800**, the top bar:
    - A `banner` shows the page title, an XP pill, a streak pill and a theme toggle.
    - Clicking the toggle changes `html[data-theme]`.
    - The learner menu offers "Switch learner" (to `/learners/`) and "Settings".
  - **Landmarks:** exactly one visible `navigation "Main"` at 1280 and at 390 widths. Resize from 1280 to 800 in
    the same page: one Main stays visible and the URL is unchanged.
  - **Tab order at 1280:** Tab from the page top reaches the skip link, then the first sidebar link (Home) before
    any `main` content.
  - **Active item:** on `/practice/marathon/`, Marathon has `aria-current="page"` and Practice has `"true"`.
  - **No horizontal scroll** at 1024, 1100 and 1280, and axe is clean in all 4 skin × theme combinations at 1280,
    reusing the `COMBINATIONS` helper in `tests/e2e/themes.spec.ts` (export it if needed).
- [ ] **Step 3: Implement.**
  - **AppShell:**
    - `lg:grid lg:grid-cols-[216px_minmax(0,1fr)] xl:grid-cols-[248px_minmax(0,1fr)]`.
    - The sidebar is sticky and full height (`lg:flex hidden`).
    - The content column holds `TopBar` (`hidden lg:flex`, sticky, `fl-glass`) and `main`.
    - `main` max width is `max-w-2xl` below `lg`, and `lg:max-w-[1200px] lg:px-8` at `lg`.
    - Bottom padding for the bottom nav applies only below `lg`.
  - **Sidebar:**
    - Practice sub-link hrefs:
      - Smart practice → `routes.practicePlay('smart', courseId)`
      - Marathon → `routes.marathon`
      - Daily mission → `routes.mission`
      - Daily challenge → `routes.practicePlay('challenge', courseId)`
    - Learn → `routes.course(courseId)`. Without a learner, these go to `routes.learners`, as in the bottom nav.
    - The Mistakes badge is the open mistakes count across all papers, from `useProgressByCourse`.
    - The Cards count is the cards due in the current paper (`cardsDueFromOutline`), as Home uses.
    - The rank card shows "Top rank" when `rankFor(xp).next` is null.
  - **Top bar:**
    - The XP pill shows `xpTotal`.
    - The streak pill shows `streak` and gets the class `is-cold` when `xpToday === 0`.
    - The freezes pill shows only when `streakState.freezes > 0`.
    - The theme toggle cycles light/dark through the same settings write and `writeThemeMirror` that Settings
      uses.
  - All new styles use tokens. The sidebar, top bar and breadcrumbs are `print:hidden`.
- [ ] **Step 4: Run** the unit tests, then `npx playwright test tests/e2e/shell.spec.ts` on all three projects,
  then the full dev e2e on laptop: `npx playwright test --project=laptop`. Fix any existing spec that breaks; most
  already use the "Main" nav by role. Expected: all pass.
- [ ] **Step 5: Run** `npm run check` and the audit. Expected: exit 0, and the shell stays ≤ 3,000,000 B.
- [ ] **Step 6: Commit** `feat(shell): sidebar, top bar and exam registry on wide screens`.

### Task 2: Stats, activity and the exam sitting

**Files:**
- Create: `src/learning/stats.ts`, `src/ui/progress/activityLabel.ts`, `src/ui/settings/ExamSittingChoice.tsx`
- Modify: `src/content/exams.ts` (sittings), `src/storage/types.ts` (`Learner.examSitting?`), `src/storage/backup.ts` (learner schema), `src/ui/settings/SettingsScreen.tsx` ("Your exam" group)
- Test: `tests/unit/learning/stats.test.ts`, `tests/unit/content/exams.test.ts` (extend), `tests/unit/storage/backup.test.ts` (extend), `tests/unit/ui/activityLabel.test.ts`, `tests/e2e/settings.spec.ts` or `smoke.spec.ts` (extend)

**Interfaces:**
- Consumes: `CURRENT_EXAM`, `paperNumber` (Task 1).
- Produces:
  - In `src/content/exams.ts`:
    - `type ExamSitting = 'jan-2027' | 'may-2027'`
    - `EXAM_SITTINGS: Record<ExamSitting, { label: string; firstPaper: string | null; lastPaper: string | null }>`.
      January 2027 is `{ label: 'January 2027', firstPaper: '2027-01-03', lastPaper: '2027-01-09' }`. May 2027 is
      `{ label: 'May 2027', firstPaper: null, lastPaper: null }`.
    - `sittingCountdown(sitting: ExamSitting, today: string): { kind: 'days'; days: number } | { kind: 'tba' } | { kind: 'over' }`
  - In `src/learning/stats.ts`:
    - `interface PaperStats { answered: number; correct: number; accuracy: number | null }`
    - `interface ActivityItem { at: number; courseId: CourseId; levelId: string; score: number; max: number; stars: 0 | 1 | 2 | 3; passed: boolean }`
    - `interface LearnerStats { answered: number; correct: number; accuracy: number | null; byPaper: Record<CourseId, PaperStats>; activity: ActivityItem[]; xpByDay: Record<string, number> }`
    - `deriveStats(events: readonly StoredEvent[], tz?: string): LearnerStats`. Accuracy is `correct / answered`,
      or `null` when `answered === 0`. `activity` holds every `level_result`, newest first. `xpByDay` sums `xp`
      events per local day (via `dayKey`), over all time.
  - `activityLabel(item: ActivityItem): { title: string; result: string }`, in `src/ui/progress/activityLabel.ts`.
    - Ladder levels: "<topic title> · <level title>" from the outline.
    - Practice sets, detected with `isPracticeLevel` and parsed by a new
      `parsePracticeLevelId(levelId): { mode: PracticeMode; scope: string } | null` beside `practiceLevelId` in
      `src/learning/practiceId.ts` (unit-tested): "<Mode name> · <paper or topic
      title>". Mode names: Topic practice, Fresh questions, Concept practice, Mistakes review, Smart practice,
      Marathon, Daily mission, Daily challenge.
    - `result`: "★★☆" for ladder levels, "N of M" for practice sets.
    - Unknown ids fall back to the raw level id, with no exception.
  - Activity items show no XP per item. XP events carry no session id, and attributing them is out of scope.

- [ ] **Step 1: Write failing tests.**
  - `stats.test.ts`:
    - With no events: answered 0, accuracy null, all four `byPaper` entries `{0,0,null}`, activity `[]`.
    - With 3 attempts in A (2 correct) and 1 in Q (wrong): answered 4, accuracy 0.5, A accuracy ≈ 0.667, Q 0, L
      null.
    - Activity is ordered newest first.
    - `xpByDay` sums two `xp` events on the same local day.
  - `exams.test.ts`:
    - `sittingCountdown('jan-2027','2026-10-20')` → `{kind:'days',days:75}`.
    - `('jan-2027','2027-01-03')` → days 0.
    - `('jan-2027','2027-01-10')` → `{kind:'over'}`.
    - `('may-2027', any)` → `{kind:'tba'}`.
  - `backup.test.ts`:
    - A backup whose learner has `examSitting: 'jan-2027'` round-trips.
    - An old backup without it restores.
    - `examSitting: 'nov-2030'` is rejected at `learners.0.examSitting`.
  - `activityLabel.test.ts`: one ladder level, `practice:smart:Q`, `practice:marathon:A09` and an unknown id.
- [ ] **Step 2: Run them** and expect the failures.
- [ ] **Step 3: Implement** the functions above.
  - Settings gets a "Your exam" group with choices "January 2027 (3–9 January)", "May 2027 (dates to be announced)"
    and "Not set". It writes through `store.updateLearner(learner.id, { examSitting })`. Choosing "Not set" writes
    `examSitting: undefined`; check that `updateLearner` and the backup handle `undefined`.
  - Extend an e2e test: choose January 2027 in Settings, reload, and it stays chosen.
- [ ] **Step 4: Run** the unit tests, the touched e2e test on all projects, `npm run check` and the audit. Expected:
  pass.
- [ ] **Step 5: Commit** `feat(progress): learner stats, recent activity and the exam sitting`.

### Task 3: Home as a wide dashboard

**Files:**
- Create: `src/ui/home/PapersOverview.tsx`, `src/ui/home/QuickActions.tsx`, `src/ui/home/RecentActivity.tsx`, `src/ui/home/ExamCountdown.tsx`, `src/ui/home/StatTiles.tsx`
- Modify: `src/ui/home/HomeScreen.tsx`, `src/ui/practice/PracticeHub.tsx` (extract the tile hrefs and statuses into `src/ui/practice/practiceLinks.ts` so Home and the hub share them)
- Test: `tests/e2e/home.spec.ts` (extend), `tests/unit/ui/practiceLinks.test.ts`

**Interfaces:**
- Consumes: `CURRENT_EXAM`, `paperNumber` (Task 1); `deriveStats`, `activityLabel`, `sittingCountdown`,
  `EXAM_SITTINGS` (Task 2); `usePageTitle` (Task 1).
- Produces:
  - `practiceLinks(input: { learner: Learner; progress: Progress; focusTopic: OutlineTopic | null }): Record<'topic' | 'fresh' | 'smart' | 'marathon' | 'mistakes' | 'cards' | 'mission' | 'challenge', { href?: string; status: string }>`.
    It returns exactly what the hub tiles show today.

- [ ] **Step 1: Write the failing e2e test** in `home.spec.ts` (laptop project only; `test.skip` elsewhere). Seed
  attempts in A and Q, one level_result in A and two open mistakes in L.
  - The heading "Good (morning|afternoon|evening), Asha" and five stat tiles with the names XP, Day streak,
    Questions, Accuracy and Avg mastery.
  - Accuracy shows "—" when there are no answers.
  - A region "Your papers" with 4 articles:
    - each titled "Paper N · <title>";
    - Paper 2 shows "2 mistakes";
    - the current paper is marked "Current paper".
  - Clicking Continue on Paper 3 makes Q current (as `aria-pressed` on the switcher does today) and navigates to
    Q's continue target.
  - Regions "Next step", "Today", "Quick actions" (6 links), "This week" and "Recent activity". Recent activity
    lists the A level by topic and level title.
  - With no exam sitting: a "Set your exam date" link to `/settings/`. After choosing January 2027: "N days to
    your exam".
  - At 1100×800 there is no horizontal scroll, and the paper cards sit in 2 columns.
  - Axe is clean in 4 combinations.
  - On phone (390 px), the existing home tests still pass, and a "Your progress" link to `/progress/` is visible.
- [ ] **Step 2: Unit-test `practiceLinks`** against the hub's current statuses, with no started topics and with a
  focus topic.
- [ ] **Step 3: Implement.** Use one component tree with responsive classes, not two copies.
  - Paper cards are 4 columns at `xl`, 2 at `lg`, and stacked below `lg`. The existing PaperSwitcher behaviour and
    tests stay valid on phones; replace it only if its tests still pass.
  - Mastery for each paper is the average `topicMastery` over its started topics, or 0.
  - Quick sheets links to the first started topic's sheet, otherwise to the catalogue.
- [ ] **Step 4: Run** `home`, `catalogue`, `practice` and `themes` e2e on all projects, plus `npm run check` and
  the audit.
- [ ] **Step 5: Commit** `feat(home): wide dashboard with every paper, quick actions and recent activity`.

### Task 4: The Progress page

**Files:**
- Create: `app/progress/page.tsx`, `src/ui/progress/ProgressScreen.tsx`, `src/ui/progress/ActivityCalendar.tsx`
- Modify: `src/ui/routes.ts` (`progress: '/progress/'`), `src/ui/settings/SettingsScreen.tsx` (link), `scripts/build-sw.mjs` only if the shell list needs it (check that `/progress/` lands in the shell)
- Test: `tests/e2e/progress.spec.ts`, `tests/unit/ui/activityCalendar.test.ts`

**Interfaces:**
- Consumes: `deriveStats`, `activityLabel` (Task 2); `topicMastery`, `weakConcepts` (`src/learning/mastery.ts`);
  `progressByCourse`; `usePageTitle`.
- Produces: `calendarWeeks(xpByDay: Record<string, number>, frozen: readonly string[], today: string, weeks = 12): { day: string; xp: number; frozen: boolean; future: boolean }[][]`.
  It returns weeks oldest first, Monday to Sunday.

- [ ] **Step 1: Write failing tests.**
  - `activityCalendar.test.ts`:
    - 12 weeks of 7 days.
    - The last week contains today.
    - Days after today are `future`.
    - A day listed in `frozen` is marked frozen.
  - `progress.spec.ts`, after seeding:
    - The h1 is "Your progress".
    - The totals region shows Questions, Accuracy, XP, Mistakes put right and Cards known.
    - Four paper cards.
    - A unit list for the chosen paper. A paper select switches it without changing the learner's current paper.
    - "Weakest ideas" lists up to 5 concepts, each with a "Practise" link to
      `routes.practicePlay('concept', key)`.
    - The calendar is a table with 12 rows, and each cell has an accessible label such as "Mon 19 Oct: 40 XP".
    - Activity lists items newest first.
    - With no events, the empty states say "No answers yet" and "Nothing yet. Your finished levels and practice
      sets will show here."
    - Offline: after the shell is installed (static project), `/progress/` opens offline.
    - The phone and laptop layouts have no horizontal scroll, and axe is clean in 4 combinations.
- [ ] **Step 2: Run** them and expect failures.
- [ ] **Step 3: Implement.** The calendar uses the theme's accent at three intensity steps through tokens, and is
  never colour alone: each cell has a text label and frozen days show a snowflake icon.
- [ ] **Step 4: Run** the tests on all projects, the static offline spec on phone only, `npm run check` (watch the
  shell size) and the audit.
- [ ] **Step 5: Commit** `feat(progress): a progress page with papers, units, weakest ideas and a 12-week calendar`.

### Task 5: Wide screens and breadcrumbs

**Files:**
- Create: `src/ui/shell/Breadcrumbs.tsx`
- Modify: catalogue (`src/ui/catalogue/*`), `src/ui/practice/PracticeHub.tsx`, `src/ui/mistakes/*`, `src/ui/cards/*`, `src/ui/settings/SettingsScreen.tsx`, `src/ui/topic/*`, and the play, lesson and sheet screens (reading column and `usePageTitle`)
- Test: `tests/e2e/wide.spec.ts`

**Interfaces:**
- Consumes: `usePageTitle`, `sections.ts` (Task 1), `CURRENT_EXAM`, `paperNumber`.
- Produces:
  - `<Breadcrumbs items: { label: string; href?: string }[] />`. It renders `nav "Breadcrumb"` with an `ol`, and
    the last item has `aria-current="page"`. It is `hidden lg:block` and `print:hidden`.

- [ ] **Step 1: Write a failing `wide.spec.ts`** at 1280×800.
  - **Grid columns:**
    - The catalogue's topic list has ≥ 2 columns, measured by comparing the `x` of the first two cards.
    - The Practice hub has 3 tile columns.
    - Settings has 2 group columns.
  - **Reading width:** the lesson and play content width is ≤ 800 px.
  - **Breadcrumbs:**
    - On `/topic/A09/`: "Accounting › Depreciation and amortisation".
    - On a play level: "Accounting › Depreciation and amortisation › <level title>".
    - On `/practice/marathon/`: "Practice › Marathon".
    - Each crumb except the last is a link to its page.
  - **Top bar titles:** each screen calls `usePageTitle`. The top bar title equals the page's h1, and screens tied
    to a paper show the paper as the eyebrow.
  - **Print:** emulating print on a quick sheet hides the sidebar, top bar and breadcrumbs.
  - **No horizontal scroll** at 1024 and 1280 on every screen in the existing `SCREENS` list plus these.
  - **Axe** is clean in 4 combinations.
- [ ] **Step 2: Run** it and expect failures.
- [ ] **Step 3: Implement** with `lg:`/`xl:` grid classes on the existing markup. Phone markup and behaviour stay
  unchanged.
- [ ] **Step 4: Run** the full dev e2e on all three projects, then `npm run check` and the audit.
- [ ] **Step 5: Commit** `feat(layout): wide catalogue, practice, mistakes, cards and settings, with breadcrumbs`.

### Task 6: "Go to…" palette and shortcuts

**Files:**
- Create: `src/ui/shell/CommandPalette.tsx`, `src/ui/shell/paletteItems.ts`, `src/ui/shell/ShortcutsSheet.tsx`, `src/ui/shell/useShortcuts.ts`
- Modify: `src/ui/shell/AppShell.tsx` (mount), `src/ui/shell/Sidebar.tsx` (a "Go to…" button showing "Ctrl K" or "⌘ K")
- Test: `tests/unit/ui/paletteItems.test.ts`, `tests/e2e/palette.spec.ts`

**Interfaces:**
- Consumes: the outline (`topicsOf`, `courseById`), `routes`, `CURRENT_EXAM`, `practiceLinks` (Task 3).
- Produces:
  - `interface PaletteItem { id: string; label: string; group: 'Pages' | 'Practice' | 'Papers' | 'Topics'; href: string; keywords?: string }`
  - `paletteItems(input): PaletteItem[]`
  - `searchPalette(items: PaletteItem[], query: string, limit = 8): PaletteItem[]`. Matching is case-insensitive.
    Rank prefix matches on the label above word-start matches, and those above substring matches; within a rank,
    keep the input order. An empty query returns the Pages and Practice items.

- [ ] **Step 1: Write failing unit tests:**
  - "depr" ranks "Depreciation and amortisation" first.
  - "mar" returns Marathon before topics that contain "mar".
  - An empty query returns Pages and Practice items only.
  - "zzz" returns `[]`.
- [ ] **Step 2: Write a failing `palette.spec.ts`:**
  - Ctrl+K (or Meta+K) on any page opens a `dialog "Go to"` with a combobox. Typing "depr" and pressing Enter
    navigates to `/topic/A09/`.
  - Arrow keys move the `aria-activedescendant`.
  - Escape closes the dialog and returns focus to the element that had it.
  - "?" (when no text field has focus) opens the "Keyboard shortcuts" sheet. The sheet lists Ctrl K, "/" (search
    topics in a paper) and "?".
  - The sidebar "Go to…" button opens the palette.
  - On phone the palette still opens from Ctrl+K, and nothing is reachable only through it.
  - Axe is clean with the dialog open.
  - The existing "/" shortcut in the catalogue still works.
- [ ] **Step 3: Implement** with the existing `Sheet` component or a native `<dialog>`, a focus trap, and
  reduced-motion-safe transitions. Keys are ignored while an input, textarea or contenteditable element has focus,
  except Ctrl/⌘ K.
- [ ] **Step 4: Run** the tests on all projects, then `npm run check` and the audit.
- [ ] **Step 5: Commit** `feat(nav): Go to palette (Ctrl K) and keyboard shortcuts`.

### Task 7: Docs, full check, final review

- [ ] Update the README:
  - the wide layout;
  - Progress;
  - "Your exam";
  - Ctrl K and "?";
  - a note that more CA exams are planned through `src/content/exams.ts`.
- [ ] Add a short "Adding an exam" note to `docs/plans/phase-2-plan.md`. A second exam needs:
  - a current-exam setting;
  - exam-prefixed course ids;
  - stored data namespaced by exam.
- [ ] Run `npm run check:full`. Run the static e2e one project at a time (see Global Constraints). Run the
  originality audit with `--require-denylist`.
- [ ] Final whole-branch review.
- [ ] Commit `docs: laptop layout and navigation`.
- [ ] Merge to main and deploy only with the owner's go-ahead.
