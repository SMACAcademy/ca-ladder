# Themes: QuantMaster and Lumen — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the plain look with two richer themes the owner already likes, each in light and dark, picked in Settings:
- **QuantMaster** (the default): indigo accent on deep navy; soft radial gradients; glow shadows; the Inter font.
- **Lumen**: neon accents on near-black; the Outfit display font.

**Architecture:**
- **The two settings.** A new device setting `skin` sits beside the existing `theme` setting (light / dark / system).
- **How a skin takes effect:**
  - an inline script and the ThemeProvider set `data-skin` on `<html>`, as they already set `data-theme`;
  - `src/ui/theme/tokens.css` defines one token set per skin × mode;
  - every component reads only those tokens.
- **What stays the same:** layout and behaviour.
- **What changes:** colour, typography, surfaces, shadows, radii and a small amount of motion.

**Tech Stack:** unchanged. The fonts are self-hosted `woff2` files under SIL OFL, loaded with `next/font/local` so the build needs no network. There are no new runtime dependencies.

**Spec:** the owner's request on 20 Oct 2026: "theme picker with a QuantMaster theme (the default) and a Lumen theme, each with light and dark, fonts and visual polish matched to those apps".

**Reference styles** (the owner's own apps; reuse freely):
- **QuantMaster:** `scratchpad/ref/cl_quantmaster/src/styles/{variables,components,global,animations}.css`.
- **Lumen:** `E:\Learn2\workspace2\ai_gitarea\cl_physics_engine\apps\web\app\globals.css` and its `layout.tsx` (Outfit).

## Global Constraints
- **Contrast:**
  - text pairs meet WCAG AA 4.5:1;
  - large or bold text and control borders meet 3:1;
  - this holds in all four combinations (QuantMaster/Lumen × light/dark);
  - the existing axe e2e checks must pass in all four.
- **Print** stays black on white, whatever the skin (quick sheet).
- **Reduced motion:** no glow animation or hover lift when reduced motion is on.
- **Layout:** 320 px with no horizontal scroll; 44 px targets; keyboard focus is always visible.
- **Offline:** fonts are part of the offline shell, so they appear in the precache list. The shell must stay under its 3 MB budget.
- **No flash of the wrong look:** the inline script applies `data-skin` before first paint, the same way it applies `data-theme`.
- **Settings data:**
  - `DeviceSettings.skin?: 'quantmaster' | 'lumen'` is optional; when absent, QuantMaster applies;
  - backups with and without it validate (zod).
- Components keep using semantic Tailwind tokens (`bg-surface`, `text-muted`, `bg-accent`, …). Skins add tokens; they never hard-code colours in components.
- **Learner text:** no gendered pronouns. Skin names shown to learners: "QuantMaster" and "Lumen".

## Review Focus
1. **First paint for each saved combination.** Each of the four saved combinations must load in its own look, with no flash of the default.
   - Pinned by e2e: `saved skin and theme apply before first paint`, which checks the `data-skin` and `data-theme` attributes from the first DOM snapshot (Task 1).
2. **Contrast in all four combinations.**
   - Pinned by unit test: `every text and control pair meets its contrast floor in every skin and mode`, which parses `tokens.css` (Task 1).
   - Also pinned by the axe e2e matrix (Task 3).
3. **An older backup or a device without the new setting.**
   - It restores and shows QuantMaster.
   - Pinned by `backup without skin restores and defaults to QuantMaster` (Task 1).
4. **Offline first visit after the update.**
   - The fonts come from the shell cache: no fallback-font layout jump, no network error.
   - Pinned by the build-sw assertion `fonts are in the shell` (Task 1) and the static offline e2e (Task 3).
5. **Print.** A quick sheet printed under either dark skin is black on white.
   - Pinned by extending `sheet.spec` to run under the Lumen dark skin (Task 3).

---

### Task 1: Skin foundation — setting, tokens, fonts, picker

**Files:**
- **Modify:**
  - `src/storage/types.ts` (`DeviceSettings.skin?`), `src/storage/backup.ts` (zod);
  - `src/ui/theme/themeScript.ts`, `ThemeProvider.tsx`, `useTheme.ts`, `tokens.css`;
  - `app/layout.tsx` (fonts, `data-skin`), `app/globals.css` (`@theme` entries for the new tokens);
  - `src/ui/settings/SettingsScreen.tsx` (the "Look" picker);
  - `scripts/build-sw.mjs` (only if fonts need explicit inclusion).
- **Create:**
  - `public/fonts/Inter-Variable.woff2` and `public/fonts/Outfit-Variable.woff2`, Latin subset only;
  - `public/fonts/OFL.txt`.
- **Test:**
  - unit: `tests/unit/ui/themeTokens.test.ts`, `tests/unit/storage/backup.test.ts`, `tests/unit/pwa/build-sw.test.ts`;
  - e2e: `tests/e2e/themes.spec.ts`.

**Interfaces (produces):**
```ts
export type Skin = 'quantmaster' | 'lumen';             // src/storage/types.ts
export const SKIN_MIRROR_KEY = 'fl-skin';                // themeScript.ts; inline script reads it, default 'quantmaster'
// <html data-skin="quantmaster|lumen" data-theme="light|dark">
```

**Token contract.** `tokens.css` defines each block for `[data-skin='quantmaster'][data-theme='light'|'dark']` and `[data-skin='lumen'][data-theme='light'|'dark']`. With no `data-skin`, the QuantMaster values apply.
- **Existing tokens:** keep every one (`--bg`, `--surface`, `--surface-2`, `--fg`, `--muted`, `--divider`, `--control-border`, `--accent`, `--accent-fg`, `--accent-soft`, `--danger*`, `--warning*`, `--focus`, `--ring-track`, `--scrim`, `--avatar-0..5`).
- **New tokens:**

  | Group | Tokens |
  |---|---|
  | Surfaces and effects | `--bg-image` (the page's radial-gradient layers, or `none`) · `--surface-grad` (card fill) · `--shadow-card` · `--shadow-glow` · `--radius-card` · `--radius-control` |
  | Semantic hues | `--learn` · `--correct` · `--review` · `--challenge` · `--wrong`, each with a `-soft` partner |
  | Paper hues | `--paper-a` · `--paper-l` · `--paper-q` · `--paper-e`, each with a `-soft` partner |
  | Type | `--font-sans` · `--font-display` |

- **Values to port:**
  - QuantMaster dark: `variables.css` dark block, with bg `#0a0e1a`, surface `#111728`/`#161e33`, fg `#eef1f8`, muted `#a6b0c8`, accent `#7c8cff`, gradients at rgba(99,102,241,0.16) / rgba(168,85,247,0.12).
  - QuantMaster light: the light block, with bg `#f6f7fb`, accent `#4f46e5`.
  - Lumen dark: `--lab-*`, with bg `#070b17`, surface `#0e1528`/`#141d35`, text `#e2e8f0`, muted `#8b98ad`, accent `#818cf8`.
  - Lumen light: bg `#f4f6fb`, text `#0f172a`, accent `#4f46e5`.
  - Lumen paper hues come from its subject and branch colours: `--paper-a` sky `#38bdf8`, `--paper-l` violet `#a78bfa`, `--paper-q` amber `#fbbf24`, `--paper-e` green `#34d399`. Light-mode partners are darkened until they meet 3:1.
  - Where a ported value fails a contrast floor, adjust it and record the change in the report.
- **Fonts:**
  - QuantMaster uses Inter for `--font-sans` and `--font-display`.
  - Lumen uses the system UI stack for `--font-sans` and Outfit for `--font-display`. Headings h1–h3 and big numbers use `font-display`.

**Picker.** In Settings > Display, a "Look" choice group titled "Look", with options "QuantMaster" and "Lumen". It comes before the existing light/dark/system choice. Each option shows a small preview swatch. Choosing one applies immediately and writes the setting plus the `fl-skin` mirror.

- [ ] Write the failing tests:
  - `every text and control pair meets its contrast floor in every skin and mode`: parse `tokens.css`, then check fg/bg, muted/bg, muted/surface, accent-fg/accent, danger-fg/danger, warning-fg/warning-bg and the hue tokens on surface (at 3:1) for all 4 blocks;
  - `backup without skin restores and defaults to QuantMaster`; `backup round-trips skin`;
  - `fonts are in the shell` (build-sw);
  - e2e:
    - `saved skin and theme apply before first paint`, for 4 combinations;
    - `choosing Lumen in Settings changes the look at once and after reload`;
    - an axe check of Home in all 4 combinations.
- [ ] Run → FAIL. Implement. Run → PASS. Run `npm run check` and report the shell size.
- [ ] Commit `feat(theme): QuantMaster and Lumen skins with a picker in Settings`.

---

### Task 2: Shared components take the skins' polish

**Files:**
- **Modify:**
  - `src/ui/components/{Card,Button,ChoiceGroup,ProgressRing,Toggle,Sheet,Toast,EmptyState}.tsx`;
  - `src/ui/shell/{AppShell,BottomNav}.tsx` (find the actual nav file);
  - `app/globals.css` (body background `var(--bg-image), var(--bg)`, and utility classes).
- **Test:** the existing component unit tests stay green; extend `tests/e2e/themes.spec.ts`.

**Behaviour** (ported from QuantMaster `components.css` `.card`, `.btn*`, `.chip`, `.stat-pill`, `.bottom-nav`, and from Lumen's surfaces):
- **Card:**
  - fill `var(--surface-grad)`, radius `--radius-card`, shadow `--shadow-card`, hairline border `--divider`;
  - interactive cards lift slightly and gain `--shadow-glow` on hover and focus-within, but not under reduced motion.
- **Button:**
  - primary is a gradient from accent to its stronger shade, with a glow on hover;
  - add soft, ghost and danger variants with the existing names;
  - radius `--radius-control`.
- **Chips and choice groups:** pill shape, using the `-soft` fills.
- **ProgressRing:** accent stroke with a soft track; keep it accessible as it is.
- **Bottom nav:** translucent surface with backdrop blur (falling back to a solid surface), and an accent pill behind the active item.
- **Page:** the body shows `--bg-image` layers fixed behind the content.
- **Headings** use `font-display`, with tighter tracking for h1.
- **Avoid:** layout shifts, changed accessible names and new focus traps.

- [ ] Add e2e `components render in each skin without horizontal scroll and pass axe` (Home, Practice, Settings) for 4 combinations. Implement. Run `npm run check`, then the e2e on phone.
- [ ] Commit `feat(theme): cards, buttons, chips, rings and navigation in the skins' style`.

---

### Task 3: Screens use the semantic and paper hues

**Files:** Home (`src/ui/home/*`: greeting hero, paper switcher, Next step, Today, week chart, rank), Practice hub tiles, the play screens (`src/ui/play/*`: question card, feedback, result celebration), catalogue cards, the topic ladder, concept map, Mistakes, the marathon and daily screens.
**Test:** `tests/e2e/themes.spec.ts`; extend `sheet.spec.ts` and `offline.spec.ts` (static).

**Behaviour:**
- **Paper hues.** Each paper uses its hue (`--paper-a|l|q|e`) for the paper-switcher tile border and accent, its catalogue header, and topic-card accents.
- **Practice tiles.** Hub tiles use the semantic hues:
  - `--learn`: topic practice, fresh questions, smart practice;
  - `--review`: Review mistakes, Revise cards;
  - `--challenge`: Marathon, Daily challenge;
  - `--correct`: Daily mission.
- **Feedback.** Answer feedback uses `--correct` and `--wrong` with their soft fills, never colour alone (the existing text and icons stay).
- **Home.**
  - A gradient greeting card.
  - The streak, XP and rank render as stat pills.
  - The week chart's bars use the accent gradient; the bar marking today glows.
- **Result screen.** The celebration uses the skin's accent and challenge hues.
- **Print.** Print CSS still forces black on white.

- [ ] Add e2e tests:
  - `quick sheet prints black on white under Lumen dark`;
  - `downloaded paper opens offline with the skin's fonts` (static; check the computed `font-family` of h1 on a topic page offline);
  - an axe pass in 4 combinations on Practice, a level question with feedback, Mistakes and the catalogue.
- [ ] Implement. Run `npm run check`; run the e2e on all three projects for themes, sheet and a11y.
- [ ] Commit `feat(theme): paper and practice hues, feedback, home and results in both skins`.

---

### Task 4: Docs, full check, deploy
- [ ] Update the README (Settings > Display > Look) and `docs/authoring-questions.md` (the token rule: components use tokens, never colour literals).
- [ ] Run `npm run check:full` and the final whole-branch review.
- [ ] With the owner's go-ahead, merge to `main` and push (this deploys). Check the live site in both skins.
- [ ] Commit `docs: themes`.
