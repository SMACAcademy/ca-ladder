import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Script } from 'node:vm';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { fetchOfflinePacks, type OfflinePacks } from '@/ui/pwa/offlinePacks';
import {
  assertLoaderChunksPlaced,
  buildServiceWorker,
  catalogueTopicIds,
  classifyChunks,
  PRECACHE_BUDGET_BYTES,
  TOPIC_BUDGET_BYTES,
  TOPIC_MARKER_PREFIX,
} from '../../../scripts/build-sw.mjs';

let outDir: string;

async function put(relPath: string, content: string | Buffer): Promise<void> {
  const full = join(outDir, relPath);
  await mkdir(dirname(full), { recursive: true });
  await writeFile(full, content);
}

async function precacheOf(): Promise<string[]> {
  const source = await readFile(join(outDir, 'sw.js'), 'utf8');
  const match = /const PRECACHE = (\[[^\]]*\])/.exec(source);
  if (!match?.[1]) throw new Error('sw.js has no precache list');
  return JSON.parse(match[1]) as string[];
}

beforeEach(async () => {
  outDir = await mkdtemp(join(tmpdir(), 'fl-sw-'));
  await put('index.html', '<html>home</html>');
  await put('offline/index.html', '<html>offline</html>');
  await put('topic/A09/index.html', '<html>topic</html>');
  await put('topic/A09/__next.topic/$d$topicId/__PAGE__.txt', 'payload');
  await put('_next/static/chunks/app.js', 'console.log(1)');
  await put('_next/static/chunks/app.js.map', '{"version":3}');
  await put('manifest.webmanifest', '{}');
});

afterEach(async () => {
  await rm(outDir, { recursive: true, force: true });
});

describe('buildServiceWorker', () => {
  it('serves under a base path: fills BASE, keeps the list as exported, and gets its own version', async () => {
    const { version: rootVersion, files: rootFiles } = await buildServiceWorker(outDir);
    const { version, files } = await buildServiceWorker(outDir, { basePath: '/ca-ladder' });
    const source = await readFile(join(outDir, 'sw.js'), 'utf8');
    expect(source).toContain("const BASE = '/ca-ladder';");
    expect(source).not.toContain('__BASE__');
    expect(files).toEqual(rootFiles);
    expect(version).not.toBe(rootVersion);
    await expect(buildServiceWorker(outDir, { basePath: 'ca-ladder' })).rejects.toThrow(/basePath/);
    await expect(buildServiceWorker(outDir, { basePath: '/a/b' })).rejects.toThrow(/basePath/);
  });

  it('writes sw.js with every fixture path and a 12-character version', async () => {
    const { version, files } = await buildServiceWorker(outDir);
    expect(version).toMatch(/^[0-9a-f]{12}$/);

    const source = await readFile(join(outDir, 'sw.js'), 'utf8');
    expect(source).toContain(`const VERSION = '${version}';`);
    expect(source).toContain("const BASE = '';");
    expect(source).not.toContain('__VERSION__');
    expect(source).not.toContain('__PRECACHE__');

    const precache = await precacheOf();
    expect(precache).toEqual(files);
    expect(precache).toEqual(
      expect.arrayContaining([
        '/index.html',
        '/offline/index.html',
        '/_next/static/chunks/app.js',
        '/manifest.webmanifest',
      ]),
    );
  });

  it('shell never includes topic pages', async () => {
    await put('topic/A09/sheet/index.html', '<html>sheet</html>');
    await put('topic/Q05/index.html', '<html>topic</html>');
    await put('topic/Q05/index.txt', 'payload');
    const { files } = await buildServiceWorker(outDir);
    expect(files.filter((f) => f.startsWith('/topic/'))).toEqual([]);
    // The sheet is in A09's offline pack, not the shell.
    expect((await offlinePacks()).topics.A09).toContain('/topic/A09/sheet/index.html');
    expect(await precacheOf()).toEqual(files);
    expect(files).toContain('/offline/index.html');
  });

  it('the build fails if a topic page is precached', async () => {
    // A file in the topic folder but not in a topic's own folder cannot be given to a paper download.
    await put('topic/index.html', '<html>topic list</html>');
    await expect(buildServiceWorker(outDir)).rejects.toThrow(/topic page.*topic\/index\.html.*never be precached/s);
    await expect(readFile(join(outDir, 'sw.js'))).rejects.toThrow();
  });

  it('keeps the shell the same size however many topics there are', async () => {
    const before = await buildServiceWorker(outDir);
    for (const id of ['A10', 'A11', 'Q06']) {
      await put(`topic/${id}/index.html`, `<html>${id}</html>`.repeat(200));
      await put(`topic/${id}/index.txt`, `payload ${id}`.repeat(200));
    }
    const after = await buildServiceWorker(outDir);
    expect(after.files).toEqual(before.files);
    expect(after.totalBytes - before.totalBytes).toBeLessThan(1000);
  });

  it('produces a worker that parses as JavaScript', async () => {
    await buildServiceWorker(outDir);
    const source = await readFile(join(outDir, 'sw.js'), 'utf8');
    expect(() => new Script(source)).not.toThrow();
  });

  it('keeps sw.js and source maps out of the precache, even when sw.js already exists', async () => {
    await buildServiceWorker(outDir);
    const second = await buildServiceWorker(outDir);
    expect(second.files).not.toContain('/sw.js');
    expect(second.files.some((f) => f.endsWith('.map'))).toBe(false);
  });

  it('keeps the cheat sheet PDFs out of the precache and the version', async () => {
    const before = await buildServiceWorker(outDir);
    await put('cheat-sheets/accounting/accounting-cheat-sheet.pdf', Buffer.alloc(4_000_000));
    await put('cheat-sheets/accounting/accounting-cheat-sheet-1-of-8.pdf', '%PDF-1.4');
    const after = await buildServiceWorker(outDir);
    expect(after.files.some((f) => f.startsWith('/cheat-sheets/'))).toBe(false);
    expect(after.totalBytes).toBe(before.totalBytes);
    expect(after.version).toBe(before.version);
  });

  it('keeps the link-preview picture out of the precache and the version', async () => {
    const before = await buildServiceWorker(outDir);
    await put('share/ca-ladder.png', Buffer.alloc(200_000));
    const after = await buildServiceWorker(outDir);
    expect(after.files.some((f) => f.startsWith('/share/'))).toBe(false);
    expect(after.totalBytes).toBe(before.totalBytes);
    expect(after.version).toBe(before.version);
  });

  it('keeps the host control files _headers and _redirects out of the precache', async () => {
    await put('_headers', '/sw.js\n  Cache-Control: no-cache\n');
    await put('_redirects', '/old /new 301\n');
    const { files } = await buildServiceWorker(outDir);
    expect(files).not.toContain('/_headers');
    expect(files).not.toContain('/_redirects');
  });

  it('keeps the not-found pages out of the precache, so a 404 answer cannot fail the install', async () => {
    await put('404.html', '<html>not found</html>');
    await put('404/index.html', '<html>not found</html>');
    const { files } = await buildServiceWorker(outDir);
    expect(files).not.toContain('/404.html');
    expect(files).not.toContain('/404/index.html');
    expect(files).toContain('/offline/index.html');
    expect(await precacheOf()).toEqual(files);
  });

  it('gives the same version for the same files, and a new one when a file changes', async () => {
    const first = await buildServiceWorker(outDir);
    const again = await buildServiceWorker(outDir);
    expect(again.version).toBe(first.version);

    await put('topic/A09/index.html', '<html>topic, edited</html>');
    const edited = await buildServiceWorker(outDir);
    expect(edited.version).not.toBe(first.version);
  });

  it('changes the version when only the worker template changes', async () => {
    const templateDir = await mkdtemp(join(tmpdir(), 'fl-swtpl-'));
    const templatePath = join(templateDir, 'sw.template.js');
    try {
      const template = await readFile(fileURLToPath(new URL('../../../src/sw/sw.template.js', import.meta.url)), 'utf8');
      await writeFile(templatePath, template);
      const before = await buildServiceWorker(outDir, { templatePath });
      await writeFile(templatePath, `${template}
// a change to the worker only
`);
      const after = await buildServiceWorker(outDir, { templatePath });
      expect(after.version).not.toBe(before.version);
      expect(after.files).toEqual(before.files);
    } finally {
      await rm(templateDir, { recursive: true, force: true });
    }
  });

  it('changes the version when a file is added', async () => {
    const before = await buildServiceWorker(outDir);
    await put('settings/index.html', '<html>settings</html>');
    const after = await buildServiceWorker(outDir);
    expect(after.version).not.toBe(before.version);
    expect(after.files).toContain('/settings/index.html');
  });

  it('throws, and writes nothing, when the precache is over the budget', async () => {
    await put('big.bin', Buffer.alloc(PRECACHE_BUDGET_BYTES + 1));
    await expect(buildServiceWorker(outDir)).rejects.toThrow(/precache/i);
    await expect(readFile(join(outDir, 'sw.js'))).rejects.toThrow();
  });

  it('accepts a precache exactly at the budget', async () => {
    await put('index.html', 'x');
    const { totalBytes } = await buildServiceWorker(outDir);
    await put('pad.bin', Buffer.alloc(PRECACHE_BUDGET_BYTES - totalBytes));
    const result = await buildServiceWorker(outDir);
    expect(result.totalBytes).toBe(PRECACHE_BUDGET_BYTES);
  });

  it('allows a smaller budget through options', async () => {
    await expect(buildServiceWorker(outDir, { budgetBytes: 10 })).rejects.toThrow(/precache/i);
  });

  it('fonts are in the shell', async () => {
    // The fonts the root layout loads with next/font/local; the build copies them to _next/static/media/.
    const layoutFile = fileURLToPath(new URL('../../../app/layout.tsx', import.meta.url));
    const layout = await readFile(layoutFile, 'utf8');
    const sources = [...layout.matchAll(/src: '([^']+\.woff2)'/g)].map((m) => m[1] ?? '');
    expect(sources.length).toBeGreaterThanOrEqual(2);
    let fontBytes = 0;
    for (const [i, source] of sources.entries()) {
      const font = await readFile(join(dirname(layoutFile), source));
      expect(font.subarray(0, 4).toString('latin1'), source).toBe('wOF2');
      fontBytes += font.length;
      await put(`_next/static/media/font${i}.woff2`, font);
    }
    // Latin subsets only, so the shell stays well inside its budget.
    expect(fontBytes).toBeLessThan(150_000);

    const { files, totalBytes } = await buildServiceWorker(outDir);
    expect(files).toEqual(expect.arrayContaining(sources.map((_, i) => `/_next/static/media/font${i}.woff2`)));
    expect(totalBytes).toBeGreaterThan(fontBytes);
  });

  it('Keypad Coach’s page, script and style are in the shell, each within 200 KB and 400 KB together', async () => {
    // public/numpad/ is copied to out/numpad/ by the build; the page loads its script and style by relative URL.
    const numpadDir = fileURLToPath(new URL('../../../public/numpad/', import.meta.url));
    const names = ['index.html', 'app.js', 'app.css'];
    let total = 0;
    for (const name of names) {
      const bytes = await readFile(join(numpadDir, name));
      expect(bytes.length, name).toBeLessThanOrEqual(200_000);
      total += bytes.length;
      await put(`numpad/${name}`, bytes);
    }
    expect(total).toBeLessThanOrEqual(400_000);
    const page = await readFile(join(numpadDir, 'index.html'), 'utf8');
    expect(page).toContain('<link rel="stylesheet" href="app.css">');
    expect(page).toContain('<script src="app.js"></script>');
    expect(page).not.toContain('<style');

    const { files } = await buildServiceWorker(outDir);
    expect(files).toEqual(expect.arrayContaining(['/numpad/index.html', '/numpad/app.js', '/numpad/app.css']));
  });
});

/** A built chunk holding the code of the given topic modules (each carries its marker string). */
function chunk(...topicIds: string[]): string {
  return `(globalThis.TURBOPACK||[]).push([${topicIds.map((id) => `{topicModule:()=>"${TOPIC_MARKER_PREFIX}${id}"}`).join(',')}]);`;
}

/** The written offline-packs.2.json as the app reads it. */
async function offlinePacks(): Promise<OfflinePacks> {
  const listing = await readFile(join(outDir, 'offline-packs.2.json'), 'utf8');
  return fetchOfflinePacks(() => Promise.resolve(new Response(listing)));
}

const PLAY_LOADER =
  'load(["static/chunks/a09.js","static/chunks/a09-more.js","static/chunks/shared.js"]);load(["static/chunks/shared.js","static/chunks/q05.js"])';

/** The page files the top-level fixture puts in topic/A09/ ('<html>topic</html>' and 'payload'). */
const PAGE_BYTES = 18 + 7;

const SHARED_CODE = 'function sharedByTopics(){}';

describe('buildServiceWorker: topic chunks', () => {
  beforeEach(async () => {
    // The play page names its own chunks; the topic chunks are only named by the catalogue's
    // loader inside them, which names every topic's chunks.
    await put('play/index.html', '<script src="/_next/static/chunks/play.js"></script>');
    await put('_next/static/chunks/play.js', PLAY_LOADER);
    await put('_next/static/chunks/a09.js', chunk('A09'));
    await put('_next/static/chunks/a09-more.js', `${chunk('A09')}/* more A09 code */`);
    await put('_next/static/chunks/q05.js', chunk('Q05'));
    await put('_next/static/chunks/shared.js', SHARED_CODE);
  });

  it('classifies a chunk holding one topic marker, named by no page, as that topic’s', async () => {
    const { topics } = await classifyChunks(outDir, ['play/index.html', '_next/static/chunks/play.js', '_next/static/chunks/a09.js', '_next/static/chunks/a09-more.js', '_next/static/chunks/q05.js', '_next/static/chunks/shared.js']);
    expect(topics).toEqual({
      A09: ['_next/static/chunks/a09-more.js', '_next/static/chunks/a09.js', '_next/static/chunks/shared.js'],
      Q05: ['_next/static/chunks/q05.js', '_next/static/chunks/shared.js'],
    });
  });

  it('gives a chunk only topics load to each of them, not to the shell', async () => {
    const { files, topics } = await buildServiceWorker(outDir);
    expect(files).not.toContain('/_next/static/chunks/shared.js');
    expect(topics.A09).toContain('/_next/static/chunks/shared.js');
    expect(topics.Q05).toContain('/_next/static/chunks/shared.js');
  });

  it.each([
    ['a page names it', 'cards/index.html', '<script src="/_next/static/chunks/shared.js"></script>'],
    ['a loader without a topic names it', '_next/static/chunks/other.js', 'load(["static/chunks/shared.js","static/chunks/other.js"])'],
    ['code names it outside a loader list', '_next/static/chunks/other.js', 'run("static/chunks/shared.js")'],
  ])('keeps such a chunk in the shell when %s', async (_why, file, text) => {
    await put(file, text);
    const { files, topics } = await buildServiceWorker(outDir);
    expect(files).toContain('/_next/static/chunks/shared.js');
    expect(topics.A09).not.toContain('/_next/static/chunks/shared.js');
    expect(topics.Q05).not.toContain('/_next/static/chunks/shared.js');
  });

  describe('checks the split against the loaders', () => {
    const CHUNKS = '_next/static/chunks/';
    const texts = (...extra: [string, string][]) =>
      new Map<string, string>([
        [`${CHUNKS}cat.js`, 'load(["static/chunks/a09.js","static/chunks/shared.js"]);load(["static/chunks/q05.js","static/chunks/shared.js"])'],
        [`${CHUNKS}a09.js`, chunk('A09')],
        [`${CHUNKS}q05.js`, chunk('Q05')],
        [`${CHUNKS}shared.js`, SHARED_CODE],
        ...extra,
      ]);
    const topicOf = new Map([
      [`${CHUNKS}a09.js`, 'A09'],
      [`${CHUNKS}q05.js`, 'Q05'],
    ]);
    const packed = (...also: string[]) => ({ A09: [`${CHUNKS}a09.js`, ...also.map((c) => `${CHUNKS}${c}`)], Q05: [`${CHUNKS}q05.js`, ...also.map((c) => `${CHUNKS}${c}`)] });

    it('accepts a chunk in the pack of each topic that loads it', () => {
      expect(() => assertLoaderChunksPlaced(texts(), '', topicOf, packed('shared.js'))).not.toThrow();
    });

    it('fails when a chunk a topic loads is in another topic’s pack only', () => {
      const topics = { A09: [`${CHUNKS}a09.js`], Q05: [`${CHUNKS}q05.js`, `${CHUNKS}shared.js`] };
      expect(() => assertLoaderChunksPlaced(texts(), '', topicOf, topics)).toThrow(/A09 loads .*shared\.js.*neither/);
    });

    it('fails when a topic loads a chunk the build does not have', () => {
      const missing = new Map(texts());
      missing.delete(`${CHUNKS}shared.js`);
      expect(() => assertLoaderChunksPlaced(missing, '', topicOf, packed())).toThrow(/shared\.js.*neither/);
    });

    it('fails when a chunk only topics’ lists name stays in the shell, unexplained', () => {
      expect(() => assertLoaderChunksPlaced(texts(), '', topicOf, packed())).toThrow(/shared\.js.*stay.*shell/);
    });

    it('lets such a chunk stay in the shell when a page or other code names it', () => {
      expect(() => assertLoaderChunksPlaced(texts(), 'src="/_next/static/chunks/shared.js"', topicOf, packed())).not.toThrow();
      const code: [string, string] = [`${CHUNKS}other.js`, 'run("static/chunks/shared.js")'];
      expect(() => assertLoaderChunksPlaced(texts(code), '', topicOf, packed())).not.toThrow();
    });
  });

  it('fails when too much code no page names stays in the shell', async () => {
    await put('_next/static/chunks/lazy.js', 'x'.repeat(5000));
    await expect(buildServiceWorker(outDir, { lazyShellBudgetBytes: 4000 })).rejects.toThrow(/no page names.*lazy\.js/s);
    await expect(readFile(join(outDir, 'sw.js'))).rejects.toThrow();
    await expect(buildServiceWorker(outDir, { lazyShellBudgetBytes: 6000 })).resolves.toBeDefined();
  });

  it('keeps chunks two topics hold, chunks without a marker and chunks a page names in the shell', async () => {
    await put('_next/static/chunks/both.js', chunk('A09', 'Q05'));
    await put('_next/static/chunks/named.js', chunk('Q05'));
    await put('cards/index.html', '<script src="/_next/static/chunks/named.js"></script>');
    await put('_next/static/chunks/a09.css', `.x{content:"${TOPIC_MARKER_PREFIX}A09"}`);
    const { files, topics } = await buildServiceWorker(outDir);
    expect(files).toEqual(
      expect.arrayContaining([
        '/_next/static/chunks/both.js',
        '/_next/static/chunks/named.js',
        '/_next/static/chunks/play.js',
        '/_next/static/chunks/a09.css',
      ]),
    );
    expect(topics).toEqual({
      A09: [
        '/_next/static/chunks/a09-more.js',
        '/_next/static/chunks/a09.js',
        '/_next/static/chunks/shared.js',
        '/topic/A09/__next.topic/$d$topicId/__PAGE__.txt',
        '/topic/A09/index.html',
      ],
      Q05: ['/_next/static/chunks/q05.js', '/_next/static/chunks/shared.js'],
    });
  });

  it('leaves topic chunks out of the precache and the budget', async () => {
    const { files, totalBytes } = await buildServiceWorker(outDir);
    expect(files).not.toContain('/_next/static/chunks/a09.js');
    expect(files).not.toContain('/_next/static/chunks/a09-more.js');
    expect(files).not.toContain('/_next/static/chunks/q05.js');
    expect(await precacheOf()).toEqual(files);

    await put('_next/static/chunks/q05.js', chunk('Q05') + ' '.repeat(PRECACHE_BUDGET_BYTES));
    const big = await buildServiceWorker(outDir, { topicBudgetBytes: PRECACHE_BUDGET_BYTES * 2 });
    expect(big.totalBytes).toBe(totalBytes);
  });

  it('writes offline-packs.2.json with the version and each topic’s chunk URLs, and precaches it', async () => {
    const { version, files, topics } = await buildServiceWorker(outDir);
    expect(await offlinePacks()).toEqual({ version, topics });
    expect(topics.A09).toEqual([
      '/_next/static/chunks/a09-more.js',
      '/_next/static/chunks/a09.js',
      '/_next/static/chunks/shared.js',
      '/topic/A09/__next.topic/$d$topicId/__PAGE__.txt',
      '/topic/A09/index.html',
    ]);
    expect(topics.Q05).toEqual(['/_next/static/chunks/q05.js', '/_next/static/chunks/shared.js']);
    expect(files).toContain('/offline-packs.2.json');
  });

  it('lists the files every topic has once, and code by name, so a topic adds few bytes to the list', async () => {
    await put('_next/static/chunks/a10.js', chunk('A10'));
    await put('_next/static/chunks/play.js', `${PLAY_LOADER};load(["static/chunks/a10.js"])`);
    await put('topic/A10/index.html', '<html></html>');
    await put('topic/A10/__next.topic/$d$topicId/__PAGE__.txt', 'payload');
    await put('topic/Q05/index.html', '<html></html>');
    await put('topic/Q05/__next.topic/$d$topicId/__PAGE__.txt', 'payload');
    await put('topic/Q05/extra.txt', 'only this topic');
    await buildServiceWorker(outDir);
    const written = JSON.parse(await readFile(join(outDir, 'offline-packs.2.json'), 'utf8')) as { pages: string[]; topics: Record<string, string[]> };
    expect(written.pages).toEqual(['__next.topic/$d$topicId/__PAGE__.txt', 'index.html']);
    expect(written.topics.A10).toEqual(['a10.js']);
    expect(written.topics.Q05).toEqual(['q05.js', 'shared.js', '/topic/Q05/extra.txt']);
    expect((await offlinePacks()).topics.Q05).toEqual([
      '/_next/static/chunks/q05.js',
      '/_next/static/chunks/shared.js',
      '/topic/Q05/extra.txt',
      '/topic/Q05/__next.topic/$d$topicId/__PAGE__.txt',
      '/topic/Q05/index.html',
    ]);
  });

  it('offline packs list each topic’s pages with its chunks', async () => {
    await put('topic/Q05/index.html', '<html>q05</html>');
    await put('topic/Q05/index.txt', 'payload');
    await put('topic/Q05/sheet/index.html', '<html>sheet</html>');
    await put('topic/Q07/index.html', '<html>no chunk of its own</html>');
    await buildServiceWorker(outDir);
    const { topics } = await offlinePacks();
    expect([...topics.Q05!].sort()).toEqual([
      '/_next/static/chunks/q05.js',
      '/_next/static/chunks/shared.js',
      '/topic/Q05/index.html',
      '/topic/Q05/index.txt',
      '/topic/Q05/sheet/index.html',
    ]);
    expect(topics.Q07).toEqual(['/topic/Q07/index.html']);
    expect(Object.keys(topics)).toEqual(['A09', 'Q05', 'Q07']);
  });

  it('leaves out each __next._full.txt that repeats its index.txt, in the shell and in the paper downloads', async () => {
    await put('progress/index.txt', 'same payload');
    await put('progress/__next._full.txt', 'same payload');
    await put('settings/index.txt', 'one payload');
    await put('settings/__next._full.txt', 'another payload');
    await put('topic/A09/index.txt', 'topic payload');
    await put('topic/A09/__next._full.txt', 'topic payload');
    const { files, twins } = await buildServiceWorker(outDir);
    expect(twins).toEqual(['progress/__next._full.txt', 'topic/A09/__next._full.txt']);
    expect(files).toContain('/progress/index.txt');
    expect(files).not.toContain('/progress/__next._full.txt');
    // Files that differ are both kept.
    expect(files).toEqual(expect.arrayContaining(['/settings/index.txt', '/settings/__next._full.txt']));
    const { topics } = await offlinePacks();
    expect(topics.A09).toContain('/topic/A09/index.txt');
    expect(topics.A09).not.toContain('/topic/A09/__next._full.txt');
  });

  it('counts a topic’s pages with its chunks against the per-topic budget', async () => {
    await put('topic/Q05/index.html', 'x'.repeat(TOPIC_BUDGET_BYTES));
    await expect(buildServiceWorker(outDir)).rejects.toThrow(/Q05.*chunks and pages.*per-topic budget/);
    await expect(readFile(join(outDir, 'offline-packs.2.json'))).rejects.toThrow();
  });

  it('counts offline-packs.2.json in the precache total, and a stale one does not change the version', async () => {
    const first = await buildServiceWorker(outDir);
    const listing = await readFile(join(outDir, 'offline-packs.2.json'));
    const again = await buildServiceWorker(outDir);
    expect(again.version).toBe(first.version);
    expect(again.files.filter((f) => f === '/offline-packs.2.json')).toHaveLength(1);
    const shellBytes = again.totalBytes - listing.length;
    expect(shellBytes).toBeGreaterThan(0);
  });

  it('gives a new version when only a topic chunk changes', async () => {
    const before = await buildServiceWorker(outDir);
    await put('_next/static/chunks/q05.js', `${chunk('Q05')}/* edited */`);
    const after = await buildServiceWorker(outDir);
    expect(after.version).not.toBe(before.version);
  });

  it('throws, and writes nothing, when one topic’s chunks are over the topic budget', async () => {
    await put('_next/static/chunks/a09-more.js', chunk('A09') + ' '.repeat(TOPIC_BUDGET_BYTES));
    await expect(buildServiceWorker(outDir)).rejects.toThrow(/A09.*over the per-topic budget/);
    await expect(readFile(join(outDir, 'sw.js'))).rejects.toThrow();
    await expect(readFile(join(outDir, 'offline-packs.2.json'))).rejects.toThrow();
  });

  it('accepts a topic exactly at the topic budget, and takes a smaller budget through options', async () => {
    const a09 = chunk('A09');
    await put('_next/static/chunks/a09-more.js', a09 + ' '.repeat(TOPIC_BUDGET_BYTES - 2 * a09.length - PAGE_BYTES - SHARED_CODE.length));
    await expect(buildServiceWorker(outDir)).resolves.toBeDefined();
    await expect(buildServiceWorker(outDir, { topicBudgetBytes: 10 })).rejects.toThrow(/per-topic budget/);
  });

  it('fails when a chunk outside the catalogue loads only some of the topics, and writes nothing', async () => {
    await put('_next/static/chunks/other.js', 'load(["static/chunks/q05.js"])');
    await expect(buildServiceWorker(outDir)).rejects.toThrow(/other\.js.*Q05.*not.*A09.*catalogue/s);
    await expect(readFile(join(outDir, 'sw.js'))).rejects.toThrow();
  });

  it('accepts several chunks that each load every topic, as one catalogue per page does', async () => {
    await put('cards/index.html', '<script src="/_next/static/chunks/cards.js"></script>');
    await put('_next/static/chunks/cards.js', PLAY_LOADER);
    await expect(buildServiceWorker(outDir)).resolves.toBeDefined();
  });

  it('fails, telling to regenerate the catalogue, when a catalogue topic has no chunk of its own', async () => {
    await expect(buildServiceWorker(outDir, { topicIds: ['A09', 'Q05'] })).resolves.toBeDefined();
    await rm(join(outDir, 'sw.js'));
    await rm(join(outDir, 'offline-packs.2.json'));
    await expect(buildServiceWorker(outDir, { topicIds: ['A09', 'A11', 'Q05', 'Q06'] })).rejects.toThrow(
      /A11, Q06.*npm run catalogue/s,
    );
    await expect(readFile(join(outDir, 'sw.js'))).rejects.toThrow();
  });
});

describe('catalogueTopicIds', () => {
  it('reads allTopicIds from the generated catalogue', async () => {
    await put('catalogue.ts', "export const catalogue = {};\n\nexport const allTopicIds: string[] = ['A09', 'Q05'];\n");
    expect(await catalogueTopicIds(join(outDir, 'catalogue.ts'))).toEqual(['A09', 'Q05']);
    await put('empty.ts', 'export const allTopicIds: string[] = [];\n');
    expect(await catalogueTopicIds(join(outDir, 'empty.ts'))).toEqual([]);
  });

  it('fails when the catalogue has no topic list', async () => {
    await put('catalogue.ts', 'export const catalogue = {};\n');
    await expect(catalogueTopicIds(join(outDir, 'catalogue.ts'))).rejects.toThrow(/allTopicIds/);
  });

  it('reads the real catalogue', async () => {
    const ids = await catalogueTopicIds(fileURLToPath(new URL('../../../src/generated/catalogue.ts', import.meta.url)));
    expect(ids).toEqual(expect.arrayContaining(['A09', 'Q05']));
  });
});

describe('outline marker', () => {
  it('precaches /outline.2.json once and builds when no script embeds the outline', async () => {
    await put('outline.2.json', JSON.stringify({ generatedAt: 'content-abc123', courses: [] }));
    const { files } = await buildServiceWorker(outDir);
    expect(files.filter((f) => f === '/outline.2.json')).toHaveLength(1);
  });

  it('fails when the outline and the pack list together cost too much per topic', async () => {
    await put('outline.2.json', JSON.stringify({ generatedAt: 'content-abc123', courses: [] }));
    await put('topic/A09/index.html', '<html></html>');
    await expect(buildServiceWorker(outDir, { indexBytesPerTopic: 20 })).rejects.toThrow(/outline\.2\.json.*bytes per topic/);
    await expect(readFile(join(outDir, 'sw.js'))).rejects.toThrow();
    await expect(buildServiceWorker(outDir)).resolves.toBeDefined();
  });

  it('fails when a shell chunk embeds the outline', async () => {
    await put('outline.2.json', JSON.stringify({ generatedAt: 'content-abc123', courses: [] }));
    await put('_next/static/chunks/page-1.js', 'const o={"generatedAt":"content-abc123"};');
    await expect(buildServiceWorker(outDir)).rejects.toThrow(/embed.*topic outline/);
  });
});
