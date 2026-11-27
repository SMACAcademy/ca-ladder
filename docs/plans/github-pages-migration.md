# Migration to GitHub Pages

**Done 27 November 2026:** live at https://smacacademy.github.io/ca-foundation-ladder/ from this public repository;
the old private repository is archived with its server secrets removed. Left for the owner: step 12.

Owner's direction (27 November 2026): move CA Foundation to GitHub Pages as a public repository, with no database,
sign-in or server. Start from a fresh repository, archive the old one, and retire the old domain and server. Nothing
starts until the owner gives the word.

## Where the app stands

- Already a static export (`output: 'export'`, `trailingSlash: true`), 25 MB in 1,221 files: well inside Pages
  limits (1 GB per site). Progress lives on the device (IndexedDB); nothing needs a server.
- Pages serves a project site under a sub-path, `https://smacacademy.github.io/<repo>/`, so the build needs a base
  path. Next prefixes `next/link` and the router itself; these do not get it and must be changed:
  - `OUTLINE_URL` (`/outline.2.json`), `OFFLINE_PACKS_URL` (`/offline-packs.2.json`), `SERVICE_WORKER_URL`
    (`/sw.js`) and the worker's scope;
  - the service worker template and `scripts/build-sw.mjs`: the precache list, `/offline/index.html`,
    `/offline-packs.2.json`, the `/_next/` test, and the page lists in the offline packs;
  - `public/manifest.webmanifest` (`start_url`, `scope`, icons) and the manifest link in `app/layout.tsx`;
  - the sidebar's `<img src="/icons/icon.svg">` and the link to the static Keypad Coach page (`/numpad/`), and any
    root links inside `public/numpad/index.html`.
- Pages cannot set headers. The old deploy smoke-tested `Cache-Control: no-cache` on `sw.js`; Pages sends
  `max-age=600`. Browsers check a service worker script for updates without the HTTP cache, so updates still arrive;
  the header test goes.
- Public repositories get GitHub Actions free, so the full test suite can run in CI again.

## Decisions taken (the owner may change any of them)

1. **Repository:** `SMACAcademy/ca-foundation-ladder` (public), site `https://smacacademy.github.io/ca-foundation-ladder/`.
   The name says the exam and matches the app's name, Foundation Ladder. Not the organisation site
   (`smacacademy.github.io` at the root), so the Tamil grammar app and others can each have their own later.
2. **Fresh history:** one first commit of the cleaned tree. The old history holds the server's address and SSH set-up
   and internal planning, and none of it is needed.
3. **Deploys:** a check on every push and pull request (free now), and the deploy to Pages started by hand
   (`Deploy.bat`, or Actions › Run workflow), as today.
4. **What becomes public:** the app, tests, scripts and the authoring docs. Removed: `deploy/` (server set-up),
   `docs/deploy.md` (rewritten for Pages), server and domain details, the owner's email address in one plan file, and
   the accounts and payments plan (on hold). BookRef/, prompt/, .audit/ and .superpowers/ were never tracked and stay
   local. The originality audit (with the denylist, as a repository secret) runs before the first push and in CI.

## Steps

### A. Prepare the code (on a branch here, every test passing)
1. Base path from `NEXT_PUBLIC_BASE_PATH` ('' for local and tests, `/ca-foundation-ladder` for Pages), one helper
   `withBase(path)` used for every path listed above; the worker gets the base and its scope from the build.
2. Manifest paths made relative, so the same file works at any base.
3. `.nojekyll` in the export; check `404.html` and the offline page work under the base.
4. Tests: unit tests for the helper. The full end-to-end suite keeps running at the root. A new "pages" run builds
   with the base path, serves the export under `/ca-foundation-ladder/` and checks the first load, a level, the
   outline, the Keypad Coach link, the manifest and icons, the worker's control, an offline reload and a paper
   download.
5. CI: `check.yml` on push and pull request; `pages.yml` (manual) builds with the base path and deploys with the
   official Pages actions. Remove the server `deploy.yml`. `scripts/release.mjs` and `Deploy.bat` point at Pages.
6. Clean-up for a public repository: remove `deploy/`, rewrite `docs/deploy.md` and `README.md`, remove
   `tamilgrammar` and server references, remove the email address, mark the accounts plan as dropped.

### B. New repository
7. Create `SMACAcademy/ca-foundation-ladder` (public); push the cleaned tree as one first commit.
8. Owner turns on the settings below; then set the `ORIGINALITY_DENYLIST` secret (copied from the local file, unread).
9. Run the deploy, then check the live site: pages, a level, offline after a first visit, a paper download, the
   install prompt.

### C. Clean-up
10. Old repository `cl_ca_foundation`: delete its server secrets and variables (`DEPLOY_SSH_KEY`,
    `DEPLOY_KNOWN_HOSTS`, `DEPLOY_HOST`, `DEPLOY_USER`, `SITE_URL`), add a README line pointing to the new one, archive it.
11. This folder's `origin` points to the new repository.
12. Owner: retire the old domain record and the old server's site, files and deploy user.

## Settings for the owner (new repository)

- **Settings › Pages › Build and deployment › Source: GitHub Actions.**
- **Settings › Actions › General:** allow GitHub Actions (all actions, or GitHub's own plus the ones in the
  workflows); Workflow permissions: read repository contents.
- **Settings › Environments › github-pages:** created on the first deploy; optionally limit it to the `main` branch.
- Optional: **Settings › Branches:** protect `main` (require the check to pass).
- The `ORIGINALITY_DENYLIST` secret: set by Claude from the local file, or by the owner.
