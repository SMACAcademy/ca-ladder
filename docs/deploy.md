# Deploying

The site is a static export served by **GitHub Pages** at **https://smacacademy.github.io/ca-foundation-ladder/**.
There is no server, database or sign-in: a learner's progress stays on their device (IndexedDB), and the service
worker keeps the app and any downloaded paper working offline.

## How a release goes out

1. On `main`, run every test on this computer: `npm run release:check` (lint, types, unit tests, the originality
   audit with the denylist, the browser tests on the static export at the root and under the Pages base path, the
   Pages production build and its leak guard). Locally the root browser run covers the phone and laptop viewports on
   4 workers; the tablet viewport, which uses the phone's one-column layout, runs in CI with the rest on every push.
2. Double-click `Deploy.bat` (or `node scripts/release.mjs`). It refuses to run on another branch, with unsaved
   changes, or within 24 hours of the last deploy (`--again` overrides), runs `npm run release:check` again on the
   exact commit, pushes `main`, starts `.github/workflows/pages.yml` and waits for it, then checks that the live
   outline names the content just built. `--dry` tests without deploying; `--status` prints what is waiting, as JSON.

`pages.yml` is started by hand only. It runs the originality audit, builds with `npm run build:pages`
(`NEXT_PUBLIC_BASE_PATH=/ca-foundation-ladder`), runs the leak guard and deploys `out/` with GitHub's Pages
actions. Every push and pull request also runs `.github/workflows/ci.yml`, the same checks as step 1.

## The base path

GitHub Pages serves a project site under `/<repository>/`. `NEXT_PUBLIC_BASE_PATH` sets Next's `basePath`;
`withBase()` in `src/ui/basePath.ts` prefixes what Next does not (the outline, the offline packs, the worker and its
scope, metadata icons, the manifest link, plain links to the Keypad Coach), the worker gets the same value at build
time (`BASE` in `src/sw/sw.template.js`), and the manifest's entries are relative. Local runs and the main test
suite build without it; `npm run test:e2e:pages` builds with it and serves the export under the same sub-path.

## Settings the repository needs

- Settings › Pages › Build and deployment › Source: **GitHub Actions**.
- Settings › Actions › General: Actions allowed; workflow permissions: read repository contents.
- Secret `ORIGINALITY_DENYLIST`: the local `.audit/denylist.txt`, so CI runs the full originality audit.

## Caching

Pages sends every file with `Cache-Control: max-age=600` and allows no custom headers. Browsers check the worker
script for updates without the HTTP cache, so a release reaches devices on their next visit: the new worker installs,
waits, and the page offers to take the update.
