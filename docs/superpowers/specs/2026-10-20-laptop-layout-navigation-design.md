# Laptop layout and navigation: design

Date: 20 October 2026. Owner request: "the navigation was great in QuantMaster … left link, stats at the top,
quick actions and topics in the centre … the same will be extended for other CA exams like Intermediate and Final
… concentrate on the navigation … we are not utilising the entire space of the browser." The owner approved the
mockup (`.superpowers/brainstorm/…/layout.html`, described below) and asked for anything else that adds value.

## Intent

On a laptop or desktop browser the app is a narrow phone column with a bottom tab bar and wide empty margins.
Learners studying at a desk should get a full-width workspace like QuantMaster's: navigation always on the left,
their numbers always at the top, and a home page that shows all four papers and every way to practise at a glance,
so that no place in the app is more than one or two clicks away and it is always obvious where you are.

## Goals

1. **App shell at ≥ 1024 px** (the `lg` breakpoint):
   - A sticky **left sidebar** (about 248 px; 216 px at 1024–1279 px) containing:
     - **Brand**: the app mark and "Foundation Ladder".
     - **Exam switcher**: shows "CA Foundation". It opens a list where Intermediate and Final are shown as
       "Coming later" and cannot be chosen. See "Provision for more exams".
     - **Grouped links**:
       - **Learn**: Papers and topics (the current paper's catalogue); Revise cards (with the due count).
       - **Practise**: the Practice hub, with Smart practice, Marathon, Daily mission and Daily challenge as
         indented sub-links; Mistakes (with the open count as a badge).
       - **You**: Progress (new); Settings.
     - **Rank card** at the bottom: the rank, a bar, and "N XP to <next>".
   - A sticky **top bar** across the content area, containing:
     - the page title;
     - stat pills: XP, day streak (cold styling when nothing has been done today), and saved freezes;
     - the light/dark toggle;
     - the learner (avatar and name) opening a small menu: switch learner, settings.
   - The **content area** uses the width: a max width of about 1200 px for dashboards and lists, centred in the
     space right of the sidebar.
2. **Phones and tablets (< 1024 px) keep today's layout** (single column, bottom tab bar). At every width exactly
   one navigation landmark named "Main" is visible; the other is `display:none`.
3. **Home, laid out wide**, top to bottom:
   - Greeting ("Good morning/afternoon/evening, <name>"), a one-line status (streak and today's goal), and five
     stat tiles: XP, day streak, questions answered, accuracy, average mastery.
   - **Your papers**: the four papers side by side. Each card shows:
     - its hue stripe;
     - a mastery ring;
     - "N of M topics started";
     - what is waiting in that paper: cards due and open mistakes;
     - a **Continue** button (resume or next level in that paper; it switches the current paper) and a
       **Topics** link.

     The current paper is marked. A paper with no live topics says so.
   - **Next step** (the existing recommendation) beside **Today**: the daily mission and daily challenge with
     their bonus XP and state.
   - **Quick actions**: Smart practice, Marathon, Review mistakes, Revise cards, Fresh questions, Quick sheets. Each
     shows what is waiting.
   - **This week** (the existing week chart) beside **Recent activity**: the last 5 finished sessions or levels,
     each with what it was, the result, the XP and when.
   - **Exam countdown**: days to the learner's chosen sitting (see goal 6).
4. **Other screens use the width** at ≥ 1024 px:
   - **Catalogue**: topic cards in 2–3 columns.
   - **Practice hub**: tiles in 3 columns.
   - **Mistakes and Cards**: lists in a readable two-column arrangement where it helps.
   - **Settings**: groups in two columns.

   Reading-heavy screens (lesson, play, quick sheet) keep a comfortable reading column of about 760 px. They do
   not stretch text.
5. **Wayfinding**:
   - **Breadcrumbs** on deep screens at ≥ 1024 px: paper › topic › level or lesson; Practice › Marathon.
   - **The active sidebar item** is marked with `aria-current` in the same way as the bottom nav: "page" on its
     own page, "true" elsewhere in its section.
   - **"Go to…" (Ctrl/⌘ K)**: a command palette that searches papers, topics (by name), practice modes, cards,
     mistakes, progress, settings and learners, and goes there. It is keyboard-first, with a sidebar button to
     open it.
   - **"?" shortcut sheet**: lists the shortcuts.
6. **New Progress page** (`/progress/`):
   - Totals: XP, questions answered, accuracy, mistakes put right, cards known.
   - Per-paper cards: mastery, accuracy, topics started and passed levels.
   - Per-unit mastery bars within the chosen paper.
   - The 5 weakest concepts, each with a "Practise" link to concept practice.
   - A 12-week activity calendar (days with XP, frozen days).
   - The full recent activity list.

   The data is derived from the existing event log; nothing new is stored.
7. **Exam sitting setting**: Settings › Your exam lets the learner pick a sitting.
   - **January 2027**: the papers are on 3, 5, 7 and 9 January 2027, verified 17 Oct 2026.
   - **May 2027**: ICAI has not announced the dates, so the countdown shows "May 2027, dates to be announced".
   - **Not set**: the default. Home shows "Set your exam date" linking to Settings.

## Provision for more exams

ICAI's Intermediate and Final are future work. Now:
- Add an **exam registry**: `foundation` (live, papers A, L, Q and E), with `intermediate` and `final` planned.
  The registry gives each exam its title and papers.
- The **sidebar exam switcher, the brand line and the page titles** read the exam from that registry.
- Code that lists "the four papers" goes through the registry instead of hard-coding them, where it is cheap to do
  so: the Home papers row, the paper switcher, Progress, and the command palette.

Not now: renaming `CourseId`, namespacing stored data by exam, or any Intermediate or Final content. When a second
exam goes live, the learner's current exam becomes a setting, and course ids gain an exam prefix. Write a short note
in the design spec of the next phase about this.

## Non-goals

- No change to phone and tablet layouts, beyond the shared components restyling naturally.
- No accounts, leagues or sync. QuantMaster's sign-in and league features stay out.
- No new content, and no change to scoring, XP or the learning logic.

## Anti-goals (a failure even if it works)

- Any route or practice mode that becomes harder to reach on a phone.
- A second "Main" navigation exposed to screen readers at the same time.
- Wide, stretched paragraphs on reading screens.
- Breaking offline use or the shell budget: no new routes outside the shell rules, and no large new dependency.
  The command palette is hand-built.
- Hard-coded colours or fonts. Use the theme tokens in both skins, light and dark.

## Constraints

- **Stack:** the existing Next.js 16 static export, React 19, Tailwind 4 tokens, and the QuantMaster and Lumen
  skins.
- **Tests:** all existing e2e tests run on phone, tablet and laptop projects. The laptop project is 1280 px wide,
  so the laptop project now exercises the sidebar. Tests that click the bottom nav must use the "Main" navigation
  by role, so they pass at any width.
- **Accessibility:**
  - Axe is clean in all 4 skin × mode combinations at 1280 px and 320 px.
  - Every page is keyboard reachable in a sensible order: skip link, sidebar, top bar, then content.
  - Visible focus.
  - Reduced motion respected.
- **Service worker:** the shell budget of 3 MB still holds. The new route `/progress/` is a shell page.
- **Print:** quick sheets print without the sidebar or the top bar.
- **Content rules:** no book, author or publisher names; plain English.

## Decided by the owner

- The layout in the mockup: the left sidebar with grouped links and the exam switcher; the top bar with stats;
  home with greeting and stat tiles, all four papers with status, next step and today, quick actions, this week
  and recent activity.
- Provision for Intermediate and Final.
- "Anything you feel will add value": add it and build it.

## My calls (owner to check)

- The sidebar appears from 1024 px. Below that, nothing changes.
- The Progress page, the exam countdown setting, breadcrumbs, the Ctrl/⌘ K "Go to…" palette and the "?"
  shortcut sheet are added as the value-adds.
- Intermediate and Final are visible as "Coming later" in the switcher, so the provision is visible to learners.
- The learner switch moves to the top-bar menu on wide screens. Home on phones keeps its "Switch" link.
- Reading screens stay narrow on purpose.
- The May 2027 dates are shown as "to be announced" until ICAI publishes them.

## Answers to the builder check (my calls unless marked)

1. **The exam sitting belongs to the learner, not the device.**
   - It is an optional `examSitting?: 'jan-2027' | 'may-2027'` on `Learner`, changed through the existing
     `learner_updated` event. Siblings sharing a tablet can sit different exams.
   - Backups: the learner schema gains the optional field. Old backups restore with it absent, meaning "not set".
   - This is the only new stored field.
2. **Freezes and frozen days already exist** in `StreakState`: `freezes` and `usedFreezeDays`.
   - The streak pill is "cold" when today's XP is 0.
   - Read-only derivations for display (stats and activity) are allowed in `src/learning`. Scoring, XP, mastery and
     streak rules do not change.
3. **Stats come from the event log, scoped to the active learner.**
   - Questions answered and accuracy come from `attempt` events. Accuracy is the share with
     `result.correct`.
   - Per paper uses each event's `courseId`. Attempts that cannot be tied to a paper still count in the totals.
   - "Mistakes put right" is `Progress.mistakesCorrected` summed over papers. "Cards known" is cards in state
     `known`.
   - **Recent activity is the learner's `level_result` events, newest first.** Each one is named by its level:
     - a ladder level: "<topic title> · <level title>";
     - a practice set (`practice:<mode>:<scope>`): "<mode name> · <paper or topic title>".

     It shows the result as stars, or "N of M", plus the XP and when. Runs that end without a `level_result`
     (abandoned sessions) are not shown. If Marathon or the daily runs do not write a `level_result`, the builder
     says so in the report and shows what there is; no new events are added for this.
   - The 12-week calendar takes days with XP from `xp` events, and frozen days from `usedFreezeDays`.
4. **Per-paper counts use `progressByCourse`, which already exists.**
   - Cards due and open mistakes for every paper come from it and the outline (`cardsDueFromOutline`). No packs
     are loaded.
   - On a paper that is not current, Continue writes `course_switched` once, then opens that paper's continue
     target, which is the same as tapping the paper switcher today.
5. **The command palette lists destinations only.**
   - It covers papers, topics by title from the outline (already in memory), practice modes, and the pages: Home,
     Cards, Mistakes, Progress, Settings, Learners.
   - It does not search inside cards or mistakes.
6. **Progress is reachable on phones from a "Your progress" link on Home**, below This week, and from Settings.
   - The bottom nav keeps its five tabs.
   - "Go to…" and the "?" sheet are keyboard extras. Everything they reach stays reachable by tapping, so they
     are enhancements, not the only way in.
   - Ctrl/⌘ K works at every width. The sidebar shows a "Go to…" button.
7. **Landmarks:**
   - The sidebar is `nav` "Main".
   - The top bar is a `header`.
   - Breadcrumbs are `nav` "Breadcrumb".
   - The bottom nav is the other "Main", hidden at ≥ 1024 px.
   - One section map, shared by the bottom nav and the sidebar, decides which routes belong to which item.
     Practice sub-links are "page" only on their own route.
8. **The top bar title is the page's own title.** Pages tied to a paper show the paper's name as a small line
   above it. Progress, Settings and Learners show none.
9. **Tests:**
   - There is no visual-regression baseline.
   - The laptop project (1280 px) exercises the sidebar. Any test that reaches the bottom nav by CSS or by
     position is changed to use the "Main" navigation by role.
   - Each task runs the full e2e suite on all three projects and fixes what its change breaks.
10. **The rank card at the top rank** shows "Top rank".
    - **Home with no activity** keeps today's first-run welcome, with all four papers still shown at 0.
    - In **Recent activity**: "Nothing yet. Your finished levels and practice sets will show here."

## Left to the builder

Component structure, how the stats (questions answered, accuracy, recent activity) are derived from events,
exact spacing, the command palette's ranking, and the ordering of the work into tasks.
