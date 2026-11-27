// Fails when the static export in out/ contains end-to-end test switches. Run after the production build
// (see `npm run check`): a deploy build must never carry the `window.__fl` bridge.
import { readdir, readFile } from 'node:fs/promises';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

/**
 * Names that exist only in test mode: the `window.__fl` bridge and its functions, and the URL
 * switches `?__noidb=1` (memory store) and `?__sw=1` (service worker in a test-mode build). The
 * switches are read only behind `isTestMode()` in src/test/testMode.ts, so a production build drops them.
 */
export const TEST_ONLY_NAMES = ['__fl', 'seedLearner', 'failNextWrite', '__noidb', '__sw'];

/** Files under `dir` that contain a test-only name, as `{ file, name }` with POSIX paths relative to `dir`. */
export async function findTestCode(dir) {
  const found = [];
  async function walk(current) {
    for (const entry of await readdir(current, { withFileTypes: true })) {
      const full = join(current, entry.name);
      if (entry.isDirectory()) {
        await walk(full);
      } else if (entry.isFile()) {
        const text = await readFile(full, 'utf8');
        for (const name of TEST_ONLY_NAMES) {
          if (text.includes(name)) found.push({ file: relative(dir, full).split(sep).join('/'), name });
        }
      }
    }
  }
  await walk(dir);
  return found;
}

const isCli = process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isCli) {
  const outDir = process.argv[2] ?? join(ROOT, 'out');
  const found = await findTestCode(outDir);
  if (found.length > 0) {
    for (const { file, name } of found) console.error(`Test-only code "${name}" found in ${file}`);
    console.error('The production build contains test switches. Build without NEXT_PUBLIC_TEST_MODE.');
    process.exit(1);
  }
  console.log(`No test-only code in ${outDir}.`);
}
