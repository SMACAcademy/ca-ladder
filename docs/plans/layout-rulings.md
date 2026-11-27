# Laptop layout and navigation: rulings

Branch `laptop-layout` (21 Oct 2026), built from the [spec](../superpowers/specs/2026-10-20-laptop-layout-navigation-design.md) and the
[plan](../superpowers/plans/2026-10-20-laptop-layout-navigation.md). These are the decisions taken during the build
without asking the owner. Each says what it costs if it is wrong.

| # | Ruling | Cost if wrong |
|---|---|---|
| R1 | Home's "Your progress" link was added in Task 3, pointing at `/progress/`, before Task 4 built the page. | None. |
| R2 | Implementers ran on Opus, reviewers on Sonnet, and the final review on Fable. | Token use. |
| R3 | The exam button's accessible name "Exam: CA Foundation" uses a zero-size colon. Practice sub-links get `aria-current` only after hydration. | Small. |
| R4 | Recent activity includes practice sets. Practice writes no `level_result`, so each set is built by grouping its answers by session (read-only, no new events). | One more grouping in `stats.ts`. |
| R5 | `examSitting` is typed `ExamSitting \| undefined` so that "Not set" clears it. Backup errors use the app's path format, `learners[0].examSitting`. | None. |
| R6 | Stats take a `learnerId` and ignore other learners. Totals are the sum of the papers. The countdown says "under way" during exam week. | Small. |
| R7 | The greeting is "Good morning/afternoon/evening" at every width. Paper tiles stay 2 columns below 1024 px. Paper mastery is the mean over started topics. Activity items show no XP. | Small. |
| R8 | The exam-sitting e2e failure was a test race (a reload before the save finished), fixed in Task 3's round. | None. |
| R9 | Continue on a paper that is not current switches once and navigates once; on fast clicks, the last one wins. The Next step and Today rows no longer stretch. | Small. |
| R10 | Weakest ideas follow the Progress page's paper picker. Unit mastery is the mean over started topics. Calendar shades step by share of the daily goal. | Small. |
| R11 | Calendar figures of 1,000 XP or more show as "1.2k". Activity shows 20 at a time with "Show more". Papers without topics say so. | Small. |
| R12 | "Back to …" links stay beside the breadcrumbs. Settings uses CSS columns. The bottom nav keeps its own Learn and Cards icons. | Small. |
| R13 | An empty "Go to…" query lists every page and practice mode. Cards and Mistakes are listed as pages. The palette is the existing sheet, centred on wide screens and a bottom sheet on phones. | Small. |
| R14 | "Go to…" ignores Enter during IME composition and key repeats. It matches the K letter on any layout. Apple devices use ⌘ K only, others Ctrl K. | Small. |
| R15 | The final review's performance finding was fixed: one shared progress derivation, and the sidebar and top bar are mounted only from 1024 px. | One more fix commit. |
| R16 | The first static paint holds both "Main" navs, with CSS showing one; the hidden one unmounts after hydration. This avoids the nav jumping on every laptop load. | Brief extra DOM before hydration. |

## Follow-ups

All five were closed in M3 (October 2026; see [m3-rulings.md](m3-rulings.md)):

- **Closed:** "Back to …" links are hidden on wide screens wherever breadcrumbs show. The player keeps one for topic
  and mistakes practice runs, which no breadcrumb leads to.
- **Closed:** the switch-paper and not-available states have breadcrumbs and the reading column.
- **Closed:** the browser bar colour (`theme-color`) follows the chosen look and theme, from the first paint.
- **Closed:** the static e2e runs on a small server of its own (`scripts/static-server.mjs`) instead of `npx serve`,
  with no EMFILE. Running one project at a time with `--workers=2` is still the habit on Windows.
- **Closed:** date, time, datetime-local, month and week inputs count as typing for shortcuts.
