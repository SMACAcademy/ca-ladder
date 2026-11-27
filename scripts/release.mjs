// Deploy to GitHub Pages (https://smacacademy.github.io/ca-foundation-ladder/): every test runs on this computer, then
// GitHub builds and uploads the tested commit (workflow pages.yml, a few minutes). Double-click Deploy.bat, or:
//   node scripts/release.mjs          test, then deploy
//   --dry     test only: nothing is pushed or deployed
//   --again   deploy although one went out in the last 24 hours, or the same commit is already live
//   --status  print what is waiting to go live, as JSON (for a deploy page)
// A deploy happens only when the owner asks for it, once a day at most.
import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const SITE = 'https://smacacademy.github.io/ca-foundation-ladder';
const DAY = 24 * 3600 * 1000;
const flag = (f) => process.argv.includes(f);
const dry = flag('--dry');
const say = (s) => console.log(`\n=== ${s}`);
const stop = (s) => {
  console.error(`\n✗ ${s}`);
  process.exit(1);
};
const out = (cmd, ...args) => execFileSync(cmd, args, { encoding: 'utf8', shell: process.platform === 'win32' }).trim();
const run = (cmd, args) => spawnSync(cmd, args, { stdio: 'inherit', shell: process.platform === 'win32' }).status === 0;
const wait = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);

/** The last successful deploy: its time and the commit it put live. */
function lastDeploy() {
  const runs = JSON.parse(out('gh', 'run', 'list', '--workflow', 'pages.yml', '--status', 'success', '--limit', '1', '--json', 'createdAt,headSha'));
  return runs[0] ? { at: runs[0].createdAt, sha: runs[0].headSha } : null;
}

const branch = out('git', 'branch', '--show-current');
const sha = out('git', 'rev-parse', 'HEAD');
// AGENTS.md is rewritten by `next dev`; it never goes live.
const dirty = out('git', 'status', '--porcelain').split('\n').filter((l) => l && !/\sAGENTS\.md$/.test(l));

if (flag('--status')) {
  const last = lastDeploy();
  let waiting = null;
  try {
    if (last) waiting = Number(out('git', 'rev-list', '--count', `${last.sha}..${sha}`));
  } catch {
    /* the live commit is not in this history */
  }
  console.log(JSON.stringify({ site: SITE, branch, head: sha.slice(0, 7), live: last?.sha.slice(0, 7) ?? null, lastDeploy: last?.at ?? null, commitsWaiting: waiting, unsaved: dirty.length }));
  process.exit(0);
}

// What is tested must be exactly what is deployed.
if (branch !== 'main') stop(`Deploy from the main branch (this copy is on ${branch}). Merge the work into main first.`);
if (dirty.length) stop(`These changes are not committed, so they would not go live:\n${dirty.slice(0, 10).join('\n')}`);
const last = lastDeploy();
if (!dry && !flag('--again')) {
  if (last && Date.now() - new Date(last.at).getTime() < DAY) stop(`A deploy already went out at ${last.at}. Once a day at most; for an urgent fix use --again.`);
  if (last?.sha === sha) stop(`${sha.slice(0, 7)} is already live. Nothing to deploy.`);
}
say(`Live: ${last?.sha.slice(0, 7) ?? 'unknown'} · this copy: ${sha.slice(0, 7)} · every test runs now (about 15 minutes)`);

if (!run('npm', ['run', 'release:check'])) stop('A check failed. Nothing was pushed or deployed.');
if (out('git', 'rev-parse', 'HEAD') !== sha) stop('A new commit arrived during the tests. Run the deploy again, so the tests cover it.');
if (dry) {
  console.log('\n✓ All passed (dry run: nothing was pushed or deployed).');
  process.exit(0);
}

say('Upload');
if (!run('git', ['push', 'origin', 'main'])) stop('The push failed. Nothing was deployed.');
const started = Date.now();
if (!run('gh', ['workflow', 'run', 'pages.yml', '--ref', 'main'])) stop('GitHub did not start the deploy (are Actions and Pages turned on for the repository?).');
let id = null;
for (let i = 0; i < 20 && !id; i++) {
  wait(3000);
  const r = JSON.parse(out('gh', 'run', 'list', '--workflow', 'pages.yml', '--limit', '1', '--json', 'databaseId,headSha,createdAt'))[0];
  if (r && r.headSha === sha && new Date(r.createdAt).getTime() >= started - 60_000) id = String(r.databaseId);
}
if (!id) stop('GitHub has not shown the run yet: look in Actions › pages.');
if (!run('gh', ['run', 'watch', id, '--exit-status', '--interval', '20'])) {
  run('gh', ['run', 'view', id]);
  stop('The deploy failed: the message above says why.');
}

// The live outline names the content it was built from. Pages' cache holds a file for up to 10 minutes, so the
// query string asks past it, and a few tries cover the moment the new files reach every server.
const built = JSON.parse(readFileSync('public/outline.2.json', 'utf8')).generatedAt;
let live = null;
for (let i = 0; i < 10 && live !== built; i++) {
  if (i > 0) wait(15_000);
  live = await fetch(`${SITE}/outline.2.json?v=${Date.now()}`, { cache: 'no-store' })
    .then((r) => r.json())
    .then((o) => o.generatedAt)
    .catch(() => null);
}
if (built && live !== built) stop(`The deploy finished, but the site still shows ${live ?? 'nothing'} instead of ${built}. Check it in a browser.`);
console.log(`\n✓ ${sha.slice(0, 7)} is live on ${SITE}`);
