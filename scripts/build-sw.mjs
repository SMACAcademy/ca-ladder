// Writes out/sw.js: the service worker template with the version and the precache list filled in,
// and out/offline-packs.2.json: the script chunks and the pages of each topic, which a paper download saves.
// Runs after `next build` (see the build script in package.json); also usable as
// `node scripts/build-sw.mjs [outDir]`.
import { createHash } from 'node:crypto';
import { readdir, readFile, stat, writeFile } from 'node:fs/promises';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

/** The build fails when the app shell (everything the worker saves at install) is larger than this. */
export const PRECACHE_BUDGET_BYTES = 3_200_000;
/** The build fails when the chunks and pages of any one topic are larger than this. */
export const TOPIC_BUDGET_BYTES = 1_000_000;
/** The build fails when /outline.2.json and /offline-packs.2.json together cost more than this per topic. */
export const INDEX_BYTES_PER_TOPIC = 800;
/**
 * The build fails when the shell's script chunks that no page names are larger than this. Topic code
 * must leave the shell through `classifyChunks`, so a jump here means it has stopped doing so.
 */
export const LAZY_SHELL_BUDGET_BYTES = 150_000;
/**
 * Every topic module (src/generated/topics/<id>.ts, written by scripts/catalogue.ts) exports this
 * string followed by its topic id, so the built chunk that holds the topic's code can be found.
 */
export const TOPIC_MARKER_PREFIX = '__topicModule:';
/**
 * Lists each topic's chunks and pages for the paper download; precached so the app can read it offline.
 * The number goes up when the form of the file changes: a page and a worker of different builds can
 * meet for days while an update waits, and each must get the file of its own form (OUTLINE_FILE too).
 */
export const OFFLINE_PACKS_FILE = 'offline-packs.2.json';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DEFAULT_TEMPLATE = join(ROOT, 'src', 'sw', 'sw.template.js');
const WORKER_FILE = 'sw.js';
/** Files the host reads for its own rules and never serves, so a fetch of them fails. */
const HOST_CONTROL_FILES = new Set(['_headers', '_redirects']);
/**
 * The not-found page. Cloudflare Pages may answer a direct request for it with status 404, which
 * would fail the worker's install; offline navigations fall back to /offline/index.html instead.
 */
const NOT_FOUND_PAGES = new Set(['404.html', '404/index.html']);
/**
 * The cheat sheet PDFs (public/cheat-sheets/, about 11 MB): opened from a link when online, never saved at
 * install or in a paper download, and left out of the version so a new PDF alone does not update the worker. The
 * link-preview picture (public/share/) is only for other sites, so it is left out the same way.
 */
const LINKED_ONLY = /^(cheat-sheets|share)\//;
const CHUNK_DIR = '_next/static/chunks/';
const CHUNK_URL_DIR = `/${CHUNK_DIR}`;
/** Every file under a topic's own folder (its page, the page's payload files, later its sheet) is that topic's page file. */
const TOPIC_PAGE = /^topic\/([^/]+)\//;
/**
 * The catalogue page of an Intermediate or Final paper: part of that paper's download, listed with its first
 * topic. The four Foundation papers' pages stay in the shell, where a first visit starts.
 */
const HIGHER_PAPER_PAGE = /^course\/([^ALQE])\//;
/** The pages about the whole course (/path/...): long reading, saved when opened and never at install. */
const OPENED_PAGE = /^path\//;
const TOPIC_MARKER = new RegExp(`${TOPIC_MARKER_PREFIX}([A-Z]\\d{2})`, 'g');
/** The list of chunks a lazy loader fetches together: ["static/chunks/a.js","static/chunks/b.js"]. */
const LOADER_LIST = /\[("static\/chunks\/[^"\]]+\.js"(?:,"static\/chunks\/[^"\]]+\.js")*)\]/g;
/** A route's full payload under its second name; Next writes the same bytes as `index.txt` beside it. */
const FULL_PAYLOAD = /(^|\/)__next\._full\.txt$/;

/**
 * The `__next._full.txt` files that are byte for byte the `index.txt` beside them. The client asks
 * only for `index.txt` (a soft navigation's full payload; prefetches ask for the segment files), so
 * each such twin is left out of the shell and of the paper downloads, and the worker answers a
 * request for one from its `index.txt` (see `twinOf` in the worker template).
 */
export async function payloadTwins(outDir, relPaths) {
  const present = new Set(relPaths);
  const twins = new Set();
  for (const relPath of relPaths) {
    if (!FULL_PAYLOAD.test(relPath)) continue;
    const sibling = relPath.replace(FULL_PAYLOAD, '$1index.txt');
    if (!present.has(sibling)) continue;
    const [a, b] = await Promise.all([readFile(fileOf(outDir, relPath)), readFile(fileOf(outDir, sibling))]);
    if (a.equals(b)) twins.add(relPath);
  }
  return twins;
}

/** Every file under `dir`, as POSIX paths relative to `base`. */
async function walk(dir, base) {
  const found = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) found.push(...(await walk(full, base)));
    else if (entry.isFile()) found.push(relative(base, full).split(sep).join('/'));
  }
  return found;
}

/** The URL path the browser asks for when it wants `relPath`. */
function urlPathOf(relPath) {
  if (/[?#]/.test(relPath)) throw new Error(`Cannot precache "${relPath}": the name contains ? or #.`);
  const url = new URL('http://localhost/');
  url.pathname = relPath;
  return url.pathname;
}

const fileOf = (outDir, relPath) => join(outDir, ...relPath.split('/'));

/** The name a chunk loader uses for a chunk: pages say /_next/static/chunks/<file>, loaders static/chunks/<file>. */
const loaderName = (relPath) => relPath.slice('_next/'.length);

const occurrences = (text, name) => text.split(name).length - 1;

/** The chunks named by each loader list in `texts`, with the topics whose own chunks are among them. */
function loaderLists(texts, topicOf) {
  return [...texts.values()].flatMap((text) => [...text.matchAll(LOADER_LIST)].map(([, list]) => parseLoaderList(list, topicOf)));
}

function parseLoaderList(list, topicOf) {
  const chunks = [...list.matchAll(/"static\/chunks\/([^"]+)"/g)].map((m) => `${CHUNK_DIR}${m[1]}`);
  return { chunks, ids: new Set(chunks.flatMap((c) => (topicOf.has(c) ? [topicOf.get(c)] : []))) };
}

/**
 * The chunks that only topics load: code the bundler split out because several topics share it (the
 * pack helpers, say). Such a chunk has no marker, so it is found from the loaders: every mention of it
 * anywhere is in a list of chunks that also holds a topic's own chunk, and no page names it. It belongs
 * to each of those topics. A chunk mentioned in any other way stays in the shell, so a change in the
 * bundler's output can cost bytes but never a chunk a screen needs. Returns `Map<relPath, Set<topicId>>`.
 */
function chunksOnlyTopicsLoad(texts, otherText, topicOf) {
  const owners = new Map();
  const mentions = new Map();
  for (const { chunks, ids } of loaderLists(texts, topicOf)) {
    if (ids.size !== 1) continue;
    const [id] = ids;
    for (const chunk of chunks.filter((c) => !topicOf.has(c))) {
      if (!owners.has(chunk)) owners.set(chunk, new Set());
      owners.get(chunk).add(id);
      mentions.set(chunk, (mentions.get(chunk) ?? 0) + 1);
    }
  }
  for (const chunk of owners.keys()) {
    const name = loaderName(chunk);
    const named = [...texts].reduce((sum, [relPath, text]) => sum + (relPath === chunk ? 0 : occurrences(text, name)), 0);
    if (!texts.has(chunk) || named !== mentions.get(chunk) || otherText.includes(name)) owners.delete(chunk);
  }
  return owners;
}

/**
 * Checks the split against the loaders, working from the result rather than from how it was reached.
 * Every chunk a loader list fetches for topic T must be in the shell or in T's pack, or T would fail
 * offline. And a chunk fetched by a single topic's list may stay in the shell only when something else
 * names it (a page, other code or a list that is not one topic's), or the shell is carrying topic code.
 */
export function assertLoaderChunksPlaced(texts, otherText, topicOf, topics) {
  const packed = new Set(Object.values(topics).flat());
  const inShell = (chunk) => texts.has(chunk) && !packed.has(chunk);
  const lists = loaderLists(texts, topicOf);
  for (const { chunks, ids } of lists) {
    for (const id of ids) {
      const lost = chunks.filter((c) => !inShell(c) && !topics[id]?.includes(c));
      if (lost.length > 0) {
        throw new Error(`Topic ${id} loads ${lost.join(', ')}, which is neither in the shell nor in its pack, so it would fail offline.`);
      }
    }
  }
  const outsideTopicLists = [...texts.values()]
    .map((text) => text.replace(LOADER_LIST, (whole, list) => (parseLoaderList(list, topicOf).ids.size === 1 ? '' : whole)))
    .join('\n');
  const unexplained = lists
    .filter(({ ids }) => ids.size === 1)
    .flatMap(({ chunks }) => chunks)
    .filter((c) => inShell(c) && !outsideTopicLists.includes(loaderName(c)) && !otherText.includes(loaderName(c)));
  if (unexplained.length > 0) {
    throw new Error(`${[...new Set(unexplained)].join(', ')} stay(s) in the shell though only one topic's loaders name them: they belong in its pack.`);
  }
}

/**
 * Finds the script chunks that belong to topics only, among `relPaths` (POSIX paths relative to
 * `outDir`). A chunk is a topic's when it holds that topic's marker and no other topic's, and no
 * file outside the chunk folder (a page, its payload or a build manifest) names it, so no page
 * needs it to start. A chunk only topics load belongs to each of them (see `chunksOnlyTopicsLoad`).
 * Every other file is app shell. Returns `{ topics: { [topicId]: relPath[] } }`.
 *
 * Topic code must be loaded only through the generated catalogue, whose loader names the chunks of
 * every topic. Throws when another chunk names only some of them: something else loads topic code,
 * and the split could no longer be trusted.
 */
export async function classifyChunks(outDir, relPaths) {
  const candidates = relPaths.filter((p) => p.startsWith(CHUNK_DIR) && p.endsWith('.js'));
  const others = relPaths.filter((p) => !candidates.includes(p));
  const otherText = (await Promise.all(others.map((p) => readFile(fileOf(outDir, p), 'utf8')))).join('\n');
  const texts = new Map();
  for (const relPath of candidates) texts.set(relPath, await readFile(fileOf(outDir, relPath), 'utf8'));

  const topics = {};
  const topicOf = new Map();
  for (const relPath of candidates) {
    const ids = new Set([...texts.get(relPath).matchAll(TOPIC_MARKER)].map((m) => m[1]));
    if (ids.size !== 1) continue;
    if (otherText.includes(loaderName(relPath))) continue;
    const [id] = ids;
    (topics[id] ??= []).push(relPath);
    topicOf.set(relPath, id);
  }

  for (const relPath of candidates) {
    if (topicOf.has(relPath)) continue;
    const text = texts.get(relPath);
    const named = [...topicOf.keys()].filter((p) => text.includes(loaderName(p)));
    if (named.length === 0 || named.length === topicOf.size) continue;
    const idsOf = (paths) => [...new Set(paths.map((p) => topicOf.get(p)))].sort().join(', ');
    const missing = [...topicOf.keys()].filter((p) => !named.includes(p));
    throw new Error(
      `${relPath} names the chunks of ${idsOf(named)} but not those of ${idsOf(missing)}. Topic code must be ` +
        'loaded only through src/generated/catalogue.ts, which names every topic; otherwise the build cannot ' +
        'tell which chunks a paper download needs.',
    );
  }

  for (const [chunk, ids] of chunksOnlyTopicsLoad(texts, otherText, topicOf)) {
    for (const id of ids) topics[id].push(chunk);
  }

  for (const id of Object.keys(topics)) topics[id].sort();
  assertLoaderChunksPlaced(texts, otherText, topicOf, topics);
  return {
    topics: Object.fromEntries(Object.entries(topics).sort(([a], [b]) => (a < b ? -1 : 1))),
    lazyChunks: candidates.filter((p) => !otherText.includes(loaderName(p))),
  };
}

/** The topic ids listed in the generated catalogue (`allTopicIds` in src/generated/catalogue.ts). */
export async function catalogueTopicIds(catalogueFile) {
  const source = await readFile(catalogueFile, 'utf8');
  const list = /export const allTopicIds: string\[\] = \[([^\]]*)\];/.exec(source);
  if (!list) throw new Error(`${catalogueFile} has no allTopicIds list. Run \`npm run catalogue\`.`);
  return [...list[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
}

/** The topic outline is one static file; the app loads it once instead of bundling it into pages. */
export const OUTLINE_FILE = 'outline.2.json';

/**
 * Fails when a script file embeds the outline. The outline's `generatedAt` value appears nowhere
 * else, so a script that contains it carries a copy of the outline, and the shell would then grow
 * with every topic. Client code must read the outline only through src/ui/outline.ts.
 */
async function assertOutlineNotBundled(outDir, relPaths) {
  if (!relPaths.includes(OUTLINE_FILE)) return;
  const marker = JSON.parse(await readFile(fileOf(outDir, OUTLINE_FILE), 'utf8')).generatedAt;
  if (typeof marker !== 'string' || marker === '') return;
  const embedding = [];
  for (const relPath of relPaths.filter((p) => p.endsWith('.js'))) {
    if ((await readFile(fileOf(outDir, relPath), 'utf8')).includes(marker)) embedding.push(relPath);
  }
  if (embedding.length > 0) {
    throw new Error(
      `${embedding.join(', ')} embed(s) the topic outline (${marker}). Client code must load it from /${OUTLINE_FILE} ` +
        'through src/ui/outline.ts; only build-time code may import src/generated/outline.json.',
    );
  }
}

/**
 * The offline-packs.2.json text. Files every topic has in its folder are listed once, as `pages`
 * relative to /topic/<id>/, and code by its name in `chunkDir`, because the file is precached and each
 * topic's share of it counts against the shell. The app and the worker expand it (`expandPacks` in
 * src/ui/pwa/offlinePacks.ts and in the worker template).
 */
function packsListing(version, topicUrls) {
  const ids = Object.keys(topicUrls);
  const folderOf = (id) => `/topic/${id}/`;
  const pagesOf = (id) => topicUrls[id].filter((u) => u.startsWith(folderOf(id))).map((u) => u.slice(folderOf(id).length));
  const [first, ...rest] = ids.map(pagesOf);
  const pages = (first ?? []).filter((page) => rest.every((list) => list.includes(page)));
  const shared = new Set(pages);
  const topics = Object.fromEntries(
    ids.map((id) => [
      id,
      topicUrls[id]
        .filter((u) => !(u.startsWith(folderOf(id)) && shared.has(u.slice(folderOf(id).length))))
        .map((u) => (u.startsWith(CHUNK_URL_DIR) ? u.slice(CHUNK_URL_DIR.length) : u)),
    ]),
  );
  return `${JSON.stringify({ version, pages, chunkDir: CHUNK_URL_DIR, topics })}\n`;
}

/**
 * Fails when the two precached indexes of the topics, the outline and the pack list, cost more per
 * topic than this limit, which keeps a whole syllabus within the shell's budget.
 */
function assertIndexesCompact(outlineBytes, packsBytes, topicCount, limit) {
  if (topicCount === 0 || outlineBytes === undefined) return;
  const perTopic = Math.round((outlineBytes + packsBytes) / topicCount);
  if (perTopic > limit) {
    throw new Error(
      `${OUTLINE_FILE} and ${OFFLINE_PACKS_FILE} cost ${perTopic} bytes per topic, over the limit of ${limit}. Both are ` +
        'precached on every device: move what only a topic needs to its own page or pack (see src/content/outlineWire.ts).',
    );
  }
}

export async function buildServiceWorker(outDir, opts = {}) {
  const {
    templatePath = DEFAULT_TEMPLATE,
    budgetBytes = PRECACHE_BUDGET_BYTES,
    topicBudgetBytes = TOPIC_BUDGET_BYTES,
    indexBytesPerTopic = INDEX_BYTES_PER_TOPIC,
    lazyShellBudgetBytes = LAZY_SHELL_BUDGET_BYTES,
    topicIds,
    // The sub-path the site is served under ('' or '/name'); the worker puts it in front of every path.
    basePath = '',
  } = opts;
  if (!/^(\/[a-z0-9-]+)?$/.test(basePath)) throw new Error(`basePath must be '' or '/name', not "${basePath}".`);

  const allPaths = (await walk(outDir, outDir))
    .filter(
      (p) =>
        p !== WORKER_FILE &&
        p !== OFFLINE_PACKS_FILE &&
        !HOST_CONTROL_FILES.has(p) &&
        !NOT_FOUND_PAGES.has(p) &&
        !LINKED_ONLY.test(p) &&
        !p.endsWith('.map'),
    )
    .sort();
  if (allPaths.length === 0) throw new Error(`Nothing to precache: ${outDir} has no files.`);
  const twins = await payloadTwins(outDir, allPaths);
  const relPaths = allPaths.filter((p) => !twins.has(p));

  await assertOutlineNotBundled(outDir, relPaths);
  const { topics, lazyChunks } = await classifyChunks(outDir, relPaths);
  // A topic whose marker was lost (an old-style catalogue after a merge, say) would end up in the shell.
  const unmarked = (topicIds ?? []).filter((id) => !Object.hasOwn(topics, id));
  if (unmarked.length > 0) {
    throw new Error(
      `Topic(s) ${unmarked.sort().join(', ')} have no chunk of their own in the build: their topic modules are ` +
        'missing or out of date. Run `npm run catalogue` and build again.',
    );
  }
  // A topic's pages travel with its paper, not with the shell, so the shell does not grow with the topic count.
  const packFiles = {};
  for (const [id, list] of Object.entries(topics)) packFiles[id] = [...list];
  for (const relPath of relPaths) {
    const id = TOPIC_PAGE.exec(relPath)?.[1];
    if (id !== undefined) (packFiles[id] ??= []).push(relPath);
  }
  for (const relPath of relPaths) {
    const paper = HIGHER_PAPER_PAGE.exec(relPath)?.[1];
    const first = paper === undefined ? undefined : Object.keys(topics).filter((id) => id.startsWith(paper)).sort()[0];
    if (first !== undefined) (packFiles[first] ??= []).push(relPath);
  }
  const topicFiles = new Set(Object.values(packFiles).flat());

  // The worker's own code is part of the version, so a change to it alone gets a new cache name.
  // Topic chunks count too: the worker carries downloaded ones over to the new version's cache.
  const template = await readFile(templatePath, 'utf8');
  const versionHash = createHash('sha256');
  versionHash.update(`worker\0${createHash('sha256').update(template).digest('hex')}\n`);
  versionHash.update(`base\0${basePath}\n`);
  const sizes = new Map();
  for (const relPath of relPaths) {
    const content = await readFile(fileOf(outDir, relPath));
    sizes.set(relPath, (await stat(fileOf(outDir, relPath))).size);
    versionHash.update(`${relPath}\0${createHash('sha256').update(content).digest('hex')}\n`);
  }
  const version = versionHash.digest('hex').slice(0, 12);

  for (const [id, files] of Object.entries(packFiles)) {
    const bytes = files.reduce((sum, p) => sum + sizes.get(p), 0);
    if (bytes > topicBudgetBytes) {
      throw new Error(
        `Topic ${id}'s chunks and pages are ${bytes} bytes, over the per-topic budget of ${topicBudgetBytes} bytes. ` +
          'Split the topic or raise TOPIC_BUDGET_BYTES on purpose.',
      );
    }
  }

  const topicUrls = Object.fromEntries(
    Object.entries(packFiles)
      .sort(([a], [b]) => (a < b ? -1 : 1))
      .map(([id, list]) => [id, list.map(urlPathOf)]),
  );
  const packs = packsListing(version, topicUrls);
  assertIndexesCompact(sizes.get(OUTLINE_FILE), Buffer.byteLength(packs), Object.keys(topicUrls).length, indexBytesPerTopic);
  const shell = relPaths.filter((p) => !topicFiles.has(p) && !OPENED_PAGE.test(p));
  const strays = shell.filter((p) => p.startsWith('topic/'));
  if (strays.length > 0) {
    throw new Error(
      `The app shell would precache topic page(s) ${strays.join(', ')}. Pages under /topic/ belong to a paper download, ` +
        'found by their folder topic/<id>/, and must never be precached.',
    );
  }
  const lazyInShell = lazyChunks.filter((p) => !topicFiles.has(p));
  const lazyShellBytes = lazyInShell.reduce((sum, p) => sum + sizes.get(p), 0);
  if (lazyShellBytes > lazyShellBudgetBytes) {
    throw new Error(
      `The shell holds ${lazyShellBytes} bytes of chunks that no page names (${lazyInShell.join(', ')}), over the limit of ` +
        `${lazyShellBudgetBytes}. Check that code only topics load still reaches their packs (\`chunksOnlyTopicsLoad\`).`,
    );
  }
  const totalBytes = shell.reduce((sum, p) => sum + sizes.get(p), 0) + Buffer.byteLength(packs);
  if (totalBytes > budgetBytes) {
    throw new Error(
      `The service worker precache is ${totalBytes} bytes, over the budget of ${budgetBytes} bytes. ` +
        'Leave something out of the export or raise PRECACHE_BUDGET_BYTES on purpose.',
    );
  }

  const files = [...shell, OFFLINE_PACKS_FILE].sort().map(urlPathOf);

  for (const token of ['__VERSION__', '__PRECACHE__', ...(basePath ? ['__BASE__'] : [])]) {
    if (!template.includes(token)) throw new Error(`The worker template has no ${token} placeholder.`);
  }
  const source = template
    .replaceAll('__VERSION__', () => version)
    .replaceAll('__BASE__', () => basePath)
    .replaceAll('__PRECACHE__', () => JSON.stringify(files));
  await writeFile(join(outDir, OFFLINE_PACKS_FILE), packs);
  await writeFile(join(outDir, WORKER_FILE), source);

  return { version, files, totalBytes, lazyShellBytes, topics: topicUrls, twins: [...twins].sort() };
}

const isCli = process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isCli) {
  const outDir = process.argv[2] ?? join(ROOT, 'out');
  const topicIds = await catalogueTopicIds(join(ROOT, 'src', 'generated', 'catalogue.ts'));
  const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? '';
  const { version, files, totalBytes, lazyShellBytes, topics, twins } = await buildServiceWorker(outDir, { topicIds, basePath });
  console.log(
    `Service worker ${version}${basePath ? ` under ${basePath}/` : ''}: ${files.length} files, ${totalBytes} bytes precached (budget ${PRECACHE_BUDGET_BYTES}); ` +
      `${twins.length} full-payload twin(s) of index.txt left out; ${lazyShellBytes} bytes of chunks no page names.`,
  );
  const ids = Object.keys(topics);
  console.log(`Offline packs: ${ids.length} topic(s)${ids.length > 0 ? ` (${ids.map((id) => `${id}: ${topics[id].length}`).join(', ')} files)` : ''}.`);
}
