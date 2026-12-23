/*
 * CA Ladder service worker. scripts/build-sw.mjs turns this template into out/sw.js,
 * filling in the version and the list of files to save for offline use.
 *
 * - Install saves the app shell (every exported file except the topics' own code) in a cache named
 *   for this version. The worker then waits (no skipWaiting) until the page asks it to take over,
 *   so a lesson is never swapped mid-way.
 * - A topic's code and pages (/topic/<id>/...) are not part of the shell. They are saved when the
 *   topic is first opened, or ahead of time when the page asks (a paper downloaded for offline use:
 *   the CACHE_URLS message, listed in /offline-packs.2.json).
 *   The pages of the Intermediate and Final papers (/course/<id>/) travel and are saved the same way, and the
 *   pages about the whole course (/path/...) are saved when opened.
 * - A completed paper download is recorded in the cache (PAPERS_RECORD).
 * - Install also saves every file of the papers older versions recorded as downloaded (failing the
 *   install when one cannot be saved, so the old version stays), copying
 *   unchanged code files and fetching renamed ones and all pages (a saved page names the code of
 *   its own build), so an update does not undo a download.
 * - Activate copies topic code saved by older versions and the record of downloaded papers, removes
 *   the old caches and takes control of open pages. It then fetches, without holding activation up,
 *   any file of a downloaded paper still missing (best effort, a fallback for the install step).
 * - Pages are served from the saved copy, so the app opens without a connection. Page
 *   addresses map to the exported files: /topic/A09/ is /topic/A09/index.html, and a query
 *   such as /play/?level=A09.L03 is ignored.
 * - Every path above sits under BASE: '' at a domain's root, '/<repository>' on GitHub Pages.
 */

const VERSION = '__VERSION__';
/** The sub-path the site is served under (NEXT_PUBLIC_BASE_PATH at build time); '' at a domain's root. */
const BASE = '__BASE__';
const CACHE_PREFIX = 'fl-';
const CACHE_NAME = CACHE_PREFIX + VERSION;
// The build lists the exported files from the site's root; the browser asks for them under BASE.
const PRECACHE = __PRECACHE__.map((path) => BASE + path);
const OFFLINE_PAGE = BASE + '/offline/index.html';
/**
 * Each topic's chunk and page URLs, written by the build: { version, pages, chunkDir, topics }. `pages`
 * are the files of every topic's folder and `topics` holds the rest of each, code as names in `chunkDir`.
 */
const OFFLINE_PACKS = BASE + '/offline-packs.2.json';
/** The papers downloaded for offline use, as { papers: courseId[] }; kept in the cache, never served by the host. */
const PAPERS_RECORD = BASE + '/__offline/papers.json';
const CHUNK_SIZE = 20;
// Files were saved from bare URLs, so a Vary header on a later request must not stop a match.
const MATCH = { ignoreSearch: true, ignoreVary: true };

/** A path as the exported files name it: `path` with BASE taken off its front. */
function local(path) {
  return BASE && path.startsWith(BASE + '/') ? path.slice(BASE.length) : path;
}

/**
 * A response that came through a redirect cannot answer a page navigation, and hosts often
 * redirect /topic/A09/index.html to /topic/A09/. Such a response is stored as a plain copy.
 */
async function plain(response) {
  if (!response.redirected) return response;
  return new Response(await response.blob(), {
    status: response.status,
    statusText: response.statusText,
    headers: response.headers,
  });
}

async function saveChunk(cache, urls) {
  await Promise.all(
    urls.map(async (url) => {
      const response = await fetch(url, { cache: 'reload' });
      if (!response.ok) throw new Error(url + ' answered ' + response.status);
      await cache.put(url, await plain(response));
    }),
  );
}

/** Saves one chunk; a failed chunk is tried once more before the install is given up. */
async function addChunk(cache, urls) {
  try {
    await saveChunk(cache, urls);
  } catch {
    await saveChunk(cache, urls);
  }
}

async function precache() {
  const cache = await caches.open(CACHE_NAME);
  for (let i = 0; i < PRECACHE.length; i += CHUNK_SIZE) {
    await addChunk(cache, PRECACHE.slice(i, i + CHUNK_SIZE));
  }
}

/** The caches of other versions of this app. */
async function olderCacheNames() {
  return (await caches.keys()).filter((name) => name.startsWith(CACHE_PREFIX) && name !== CACHE_NAME);
}

/**
 * Saves every file of the papers that older versions recorded as downloaded: copied from an older
 * cache when this version kept the name, fetched otherwise. Runs during install, while the older
 * worker still answers the pages, so it holds nothing up. Rejects when any file cannot be saved, so
 * the install fails, the older worker keeps serving and the browser tries the update again later:
 * a downloaded paper is never left half-updated.
 */
async function saveRecordedPapers(cache) {
  const olds = await Promise.all((await olderCacheNames()).map((name) => caches.open(name)));
  let papers = [];
  for (const old of olds) papers = papers.concat(await readPapers(old));
  const urls = paperFiles(papers, await topicFiles(cache));
  for (let i = 0; i < urls.length; i += CHUNK_SIZE) {
    await Promise.all(urls.slice(i, i + CHUNK_SIZE).map((url) => copyOrFetch(cache, olds, url)));
  }
}

/**
 * Built code files carry a hash of their content in their name, so a saved copy never goes stale.
 * Pages and their payloads keep their names across builds and name the code of their own build.
 */
function isBuiltCode(url) {
  return local(url).startsWith('/_next/');
}

async function copyOrFetch(cache, olds, url) {
  try {
    if (await cache.match(url, MATCH)) return;
    for (const old of isBuiltCode(url) ? olds : []) {
      const saved = await old.match(url, MATCH);
      if (saved) {
        await cache.put(url, saved);
        return;
      }
    }
  } catch {
    // Fall through to the network.
  }
  if (!(await saveRequested(cache, url))) throw new Error(url + ' could not be saved');
}

self.addEventListener('install', (event) => {
  event.waitUntil(precache().then(() => caches.open(CACHE_NAME).then(saveRecordedPapers)));
});

/** The topic chunk and page URLs this version lists, by topic id; empty when the list cannot be read. */
async function topicFiles(cache) {
  try {
    const listing = await cache.match(OFFLINE_PACKS, MATCH);
    if (!listing) return {};
    const { pages, chunkDir, topics } = await listing.json();
    // The listing is written without BASE, as the build saw the files.
    const full = (name) => BASE + (name.startsWith('/') ? name : chunkDir + name);
    return Object.fromEntries(
      Object.entries(topics).map(([id, names]) => [id, names.map(full).concat(pages.map((page) => BASE + '/topic/' + id + '/' + page))]),
    );
  } catch {
    return {};
  }
}

/** A course id, as the page names a paper: one capital letter. */
function isPaperId(id) {
  return typeof id === 'string' && /^[A-Z]$/.test(id);
}

/** The papers recorded as downloaded in `cache`. */
async function readPapers(cache) {
  try {
    const record = await cache.match(PAPERS_RECORD);
    const papers = record ? (await record.json()).papers : [];
    return Array.isArray(papers) ? papers.filter(isPaperId) : [];
  } catch {
    return [];
  }
}

/** Record writes, one after another: two read-modify-writes at once could drop a paper. */
let recordWrites = Promise.resolve();

/** Adds `papers` to the record in `cache`. Never rejects; a failed write leaves the record as it was. */
function recordPapers(cache, papers) {
  recordWrites = recordWrites
    .then(async () => {
      const all = [...new Set((await readPapers(cache)).concat(papers))].sort();
      await cache.put(PAPERS_RECORD, new Response(JSON.stringify({ papers: all }), { headers: { 'content-type': 'application/json' } }));
    })
    .catch(() => {});
  return recordWrites;
}

/** Every chunk and page of every topic of `papers`; a topic belongs to the paper whose course id starts its id (A09 is in A). */
function paperFiles(papers, topics) {
  return Object.entries(topics)
    .filter(([id]) => papers.some((paper) => id.startsWith(paper)))
    .flatMap(([, list]) => list);
}

/**
 * Copies topic code that older versions saved (opened topics, downloaded papers) into this
 * version's cache when this version still lists it, and carries the record of downloaded papers
 * forward. Pages are not copied: an old page names the code of its old build. Returns the recorded papers. Failures are left: the topic can be downloaded again.
 */
async function keepTopicFiles(cache, oldNames, topics) {
  const urls = Object.values(topics).flat().filter(isBuiltCode);
  let papers = await readPapers(cache);
  for (const name of oldNames) {
    try {
      const old = await caches.open(name);
      papers = papers.concat(await readPapers(old));
      for (const url of urls) {
        if (await cache.match(url, MATCH)) continue;
        const saved = await old.match(url, MATCH);
        if (saved) await cache.put(url, saved);
      }
    } catch {
      // Nothing is lost that a new download cannot bring back.
    }
  }
  if (papers.length > 0) await recordPapers(cache, papers);
  return papers;
}

/**
 * Saves every file of every topic of the recorded papers that is not saved yet: the fallback for
 * whatever the install step could not save. Best effort: a file that fails waits for a new download.
 */
async function refreshPapers(cache, papers, topics) {
  const urls = paperFiles(papers, topics);
  for (let i = 0; i < urls.length; i += CHUNK_SIZE) {
    await Promise.all(urls.slice(i, i + CHUNK_SIZE).map((url) => saveRequested(cache, url)));
  }
}

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const oldNames = await olderCacheNames();
      const cache = await caches.open(CACHE_NAME);
      const topics = await topicFiles(cache);
      const papers = await keepTopicFiles(cache, oldNames, topics);
      await Promise.all(oldNames.map((name) => caches.delete(name)));
      await self.clients.claim();
      // Not awaited: fetch events wait while the worker activates, so the network must not hold
      // activation up. Outside waitUntil the browser may stop the worker before this ends, so it is
      // only a best-effort fallback; saveRecordedPapers during install is the primary path.
      refreshPapers(cache, papers, topics).catch(() => {});
    })(),
  );
});

function isSameOriginUrl(url) {
  if (typeof url !== 'string') return false;
  try {
    return new URL(url, self.location.origin).origin === self.location.origin;
  } catch {
    return false;
  }
}

/** Saves one requested file unless it is saved already; true when it is in the cache afterwards. */
async function saveRequested(cache, url) {
  try {
    if (!isSameOriginUrl(url)) return false;
    if (await cache.match(url, MATCH)) return true;
    // A page keeps its name across builds, so the HTTP cache must not hand back an older one.
    const response = await fetch(url, isBuiltCode(url) ? undefined : { cache: 'reload' });
    if (response.status !== 200) return false;
    await cache.put(url, await plain(response));
    return true;
  } catch {
    return false;
  }
}

/**
 * Saves the files a page asked for (a paper's topic code) in this version's cache, CHUNK_SIZE at a
 * time, telling the page after each file and at the end. Files that could not be saved are listed
 * in the order they were asked for. When every file of `paper` is saved, the paper is recorded
 * as downloaded before the page is told.
 */
async function saveRequestedFiles(urls, paper, reply) {
  const cache = await caches.open(CACHE_NAME);
  const failed = [];
  let done = 0;
  for (let i = 0; i < urls.length; i += CHUNK_SIZE) {
    const batch = urls.slice(i, i + CHUNK_SIZE);
    const saved = await Promise.all(
      batch.map(async (url) => {
        const ok = await saveRequested(cache, url);
        done += 1;
        reply({ type: 'CACHE_PROGRESS', done, total: urls.length });
        return ok;
      }),
    );
    batch.forEach((url, j) => {
      if (!saved[j]) failed.push(url);
    });
  }
  if (failed.length === 0 && isPaperId(paper)) {
    await recordPapers(cache, [paper]);
  }
  reply({ type: 'CACHE_DONE', failed });
}

self.addEventListener('message', (event) => {
  const data = event.data;
  if (!data) return;
  if (data.type === 'SKIP_WAITING') self.skipWaiting();
  if (data.type === 'CACHE_URLS' && Array.isArray(data.urls)) {
    // Answer on the page's MessageChannel port when it sent one, else to the page itself.
    const port = event.ports && event.ports[0];
    const reply = (message) => {
      if (port) port.postMessage(message);
      else if (event.source) event.source.postMessage(message);
    };
    // Called now, while the event is being dispatched: a later call can be refused.
    event.waitUntil(saveRequestedFiles(data.urls, data.paper, reply));
  }
});

/** The exported files a page address can be: its own folder's index.html first, then the exact path. */
function pageCandidates(pathname) {
  const folder = pathname.endsWith('/') ? pathname : pathname + '/';
  return [folder + 'index.html', pathname];
}

async function fromCache(cache, paths) {
  for (const path of paths) {
    const hit = await cache.match(path, MATCH);
    if (hit) return hit;
  }
  return undefined;
}

/** The pages left out of the shell: saved the first time they are opened online, as a topic's code is. */
const SAVED_WHEN_OPENED = /^\/(?:topic|path|course\/[^ALQE])\//;

function isSavedWhenOpened(pathname) {
  return SAVED_WHEN_OPENED.test(local(pathname));
}

/**
 * Answers a page from the saved copy, else from the network (saving a page left out of the shell), else with the
 * offline page. `saved()` settles once a copy of a network page has been stored (or given up on),
 * so the caller can hand it to waitUntil while the fetch event is still being dispatched.
 */
function handleNavigation(request) {
  let save = Promise.resolve();
  const response = (async () => {
    const cache = await caches.open(CACHE_NAME);
    const pathname = new URL(request.url).pathname;
    const candidates = pageCandidates(pathname);
    const saved = await fromCache(cache, candidates);
    if (saved) return saved;
    try {
      const network = await fetch(request);
      if (network.status === 200 && isSavedWhenOpened(pathname)) {
        const copy = network.clone();
        save = Promise.resolve()
          .then(async () => cache.put(candidates[0], await plain(copy)))
          .catch(() => {});
      }
      return network;
    } catch {
      return (await cache.match(OFFLINE_PAGE, MATCH)) || Response.error();
    }
  })();
  return { response, saved: () => response.then(() => save, () => {}) };
}

/**
 * The page that the payload file of a page left out of the shell belongs to, as its exported file (/topic/A09/index.html for
 * /topic/A09/__next._tree.txt or /topic/A09/index.txt), or null for any other file. Client-side
 * navigation fetches only the payload, so the page itself is saved alongside it: a later full
 * navigation to the page then works offline too.
 */
function topicPageOfPayload(pathname) {
  const match = /^(\/(?:topic|path|course\/[^ALQE])\/(?:.+?\/)?)(?:__next[^/]*|index\.txt)(?:\/|$)/.exec(local(pathname));
  return match ? BASE + match[1] + 'index.html' : null;
}

/**
 * The `index.txt` a route's `__next._full.txt` repeats byte for byte, or null for any other file. The
 * build saves only `index.txt` (see `payloadTwins` in scripts/build-sw.mjs), so a request for the
 * twin is answered from it.
 */
function twinOf(pathname) {
  const match = /^(.*\/)__next\._full\.txt$/.exec(pathname);
  return match ? match[1] + 'index.txt' : null;
}

/**
 * True for a prefetch: Next's link prefetch (Next-Router-Prefetch) or the browser's (Purpose or
 * Sec-Purpose: prefetch). A prefetched topic page was not opened, so it is not saved for offline use.
 */
function isPrefetch(request) {
  const headers = request.headers;
  if (!headers || typeof headers.get !== 'function') return false;
  return Boolean(headers.get('Next-Router-Prefetch')) || /prefetch/i.test(headers.get('Purpose') || '') || /prefetch/i.test(headers.get('Sec-Purpose') || '');
}

/**
 * Answers from the saved copy, else from the network. `response` is what the page gets. `saved()`
 * settles once any copy of a network response has been stored (or given up on), so the caller can
 * hand it to waitUntil while the fetch event is still being dispatched. A topic page's payload asked
 * for by a navigation (not a prefetch) also saves that page, whether the payload itself came from the
 * network or from a copy a prefetch saved (see `topicPageOfPayload`).
 */
function handleAsset(request) {
  let save = Promise.resolve();
  const response = (async () => {
    const cache = await caches.open(CACHE_NAME);
    const page = isPrefetch(request) ? null : topicPageOfPayload(new URL(request.url).pathname);
    const twin = twinOf(new URL(request.url).pathname);
    const hit = (await cache.match(request, MATCH)) || (twin ? await cache.match(twin, MATCH) : undefined);
    if (hit) {
      if (page) save = saveRequested(cache, page);
      return hit;
    }
    const network = await fetch(request);
    // Only complete (200) responses are kept; a partial 206 would break later requests for the file.
    if (network.status === 200 && (network.type === 'basic' || network.type === 'cors')) {
      // The page always gets the network response; failing to save a copy (full storage, say) is not its problem.
      const copy = network.clone();
      save = Promise.resolve()
        .then(async () => cache.put(request, await plain(copy)))
        .catch(() => {})
        .then(() => (page ? saveRequested(cache, page) : undefined));
    }
    return network;
  })();
  return { response, saved: () => response.then(() => save, () => {}) };
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  if (new URL(request.url).origin !== self.location.origin) return;
  if (request.mode === 'navigate') {
    const { response, saved } = handleNavigation(request);
    event.respondWith(response);
    event.waitUntil(saved());
    return;
  }
  // Both calls happen now, while the event is being dispatched: later calls can be refused.
  const { response, saved } = handleAsset(request);
  event.respondWith(response);
  event.waitUntil(saved());
});
