import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { runInNewContext } from 'node:vm';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { OUTLINE_URL } from '@/ui/outline';
import { OFFLINE_PACKS_URL } from '@/ui/pwa/offlinePacks';
import { buildServiceWorker } from '../../../scripts/build-sw.mjs';

const ORIGIN = 'https://app.test';

type CacheKey = string | { url: string; headers?: Record<string, string> | Headers };

/**
 * Just enough of the Cache Storage API: entries are matched by path, and by query too unless
 * ignoreSearch. A stored response with a Vary header only matches a request that sends none of the
 * varied headers, unless ignoreVary (entries were saved from requests without headers).
 */
class FakeCache {
  entries = new Map<string, Response>();
  /** Makes put() throw, as it does when storage is full. */
  failPut = false;
  private keyOf(request: CacheKey, ignoreSearch: boolean): string {
    const url = new URL(typeof request === 'string' ? request : request.url, ORIGIN);
    return ignoreSearch ? url.pathname : url.pathname + url.search;
  }
  put(request: CacheKey, response: Response): Promise<void> {
    if (this.failPut) return Promise.reject(new Error('QuotaExceededError'));
    this.entries.set(this.keyOf(request, false), response);
    return Promise.resolve();
  }
  match(request: CacheKey, options?: { ignoreSearch?: boolean; ignoreVary?: boolean }): Promise<Response | undefined> {
    const ignoreSearch = options?.ignoreSearch === true;
    const wanted = this.keyOf(request, ignoreSearch);
    const headers = typeof request === 'string' ? undefined : request.headers;
    const sent: Record<string, string | undefined> =
      headers instanceof Headers ? Object.fromEntries(headers.entries()) : ((headers as Record<string, string> | undefined) ?? {});
    for (const [key, value] of this.entries) {
      if ((ignoreSearch ? new URL(key, ORIGIN).pathname : key) !== wanted) continue;
      const varied = (value.headers.get('vary') ?? '').split(',').map((h) => h.trim().toLowerCase()).filter(Boolean);
      if (options?.ignoreVary !== true && varied.some((h) => sent[h] !== undefined)) continue;
      return Promise.resolve(value.clone());
    }
    return Promise.resolve(undefined);
  }
}

class FakeCacheStorage {
  stores = new Map<string, FakeCache>();
  open(name: string): Promise<FakeCache> {
    let store = this.stores.get(name);
    if (!store) this.stores.set(name, (store = new FakeCache()));
    return Promise.resolve(store);
  }
  keys(): Promise<string[]> {
    return Promise.resolve([...this.stores.keys()]);
  }
  delete(name: string): Promise<boolean> {
    return Promise.resolve(this.stores.delete(name));
  }
}

type Handler = (event: unknown) => void;
type Port = { postMessage: (message: unknown) => void };
type FetchFn = (url: string, init?: unknown) => Promise<Response | object>;

interface Harness {
  version: string;
  caches: FakeCacheStorage;
  claim: ReturnType<typeof vi.fn>;
  skipWaiting: ReturnType<typeof vi.fn>;
  fetch: ReturnType<typeof vi.fn<FetchFn>>;
  install: () => Promise<void>;
  activate: () => Promise<void>;
  /** Dispatches a message event; resolves when the work it handed to waitUntil (if any) settles. */
  message: (data: unknown, extra?: { ports?: Port[]; source?: Port }) => Promise<unknown>;
  /** Runs a fetch event; resolves to the response, or undefined when the worker did not respond. */
  request: (url: string, init?: { method?: string; mode?: string; headers?: Record<string, string> }) => Promise<Response | undefined>;
}

let outDir: string;

async function put(relPath: string, content: string): Promise<void> {
  const full = join(outDir, relPath);
  await mkdir(dirname(full), { recursive: true });
  await writeFile(full, content);
}

async function load(): Promise<Harness> {
  const { version } = await buildServiceWorker(outDir);
  const source = await readFile(join(outDir, 'sw.js'), 'utf8');

  const handlers = new Map<string, Handler>();
  const caches = new FakeCacheStorage();
  const claim = vi.fn(() => Promise.resolve());
  const skipWaiting = vi.fn();
  const fetchMock = vi.fn<FetchFn>(() => Promise.resolve(new Response('network', { status: 200 })));
  const self = {
    addEventListener: (type: string, handler: Handler) => handlers.set(type, handler),
    location: { origin: ORIGIN },
    clients: { claim },
    skipWaiting,
  };
  runInNewContext(source, { self, caches, fetch: fetchMock, Response, URL });

  /**
   * Like a browser, refuses waitUntil and respondWith once the listener has returned
   * (InvalidStateError); the specification allows some later calls but older engines do not.
   */
  const dispatch = (type: string, event: Record<string, unknown>) => {
    let dispatching = true;
    const guarded = (name: string) => (p: Promise<unknown>) => {
      if (!dispatching) throw new DOMException(`${name} called after the event listener returned`, 'InvalidStateError');
      (event[`on${name}`] as (p: Promise<unknown>) => void)(p);
    };
    try {
      handlers.get(type)?.({ ...event, waitUntil: guarded('waitUntil'), respondWith: guarded('respondWith') });
    } finally {
      dispatching = false;
    }
  };

  const lifecycle = async (type: 'install' | 'activate') => {
    let pending: Promise<unknown> = Promise.resolve();
    dispatch(type, { onwaitUntil: (p: Promise<unknown>) => (pending = p) });
    await pending;
  };

  return {
    version,
    caches,
    claim,
    skipWaiting,
    fetch: fetchMock,
    install: () => lifecycle('install'),
    activate: () => lifecycle('activate'),
    message: (data, extra = {}) => {
      let pending: Promise<unknown> = Promise.resolve();
      dispatch('message', { data, ports: extra.ports ?? [], source: extra.source ?? null, onwaitUntil: (p: Promise<unknown>) => (pending = p) });
      return pending;
    },
    request: async (url, init = {}) => {
      let responded: Promise<Response> | undefined;
      const extended: Promise<unknown>[] = [];
      dispatch('fetch', {
        request: { method: init.method ?? 'GET', url, mode: init.mode ?? 'cors', headers: new Headers(init.headers ?? {}) },
        onrespondWith: (p: Promise<Response>) => (responded = p),
        onwaitUntil: (p: Promise<unknown>) => extended.push(p),
      });
      const response = await responded;
      // A rejected waitUntil promise would be an unhandled error in the worker, so it must settle.
      await Promise.all(extended);
      return response;
    },
  };
}

/** A same-origin response as a browser reports it (a constructed Response has type 'default'). */
function basic(body: string, init?: ResponseInit): Response {
  return Object.defineProperty(new Response(body, init), 'type', { value: 'basic' });
}

/** A same-origin 200 that came through a redirect; its clones are redirected too. */
function redirectedBasic(body: string): Response {
  const make = (): Response => {
    const response = basic(body);
    Object.defineProperty(response, 'redirected', { value: true });
    response.clone = make;
    return response;
  };
  return make();
}

async function text(response: Response | undefined): Promise<string> {
  if (!response) throw new Error('the worker did not respond');
  return response.text();
}

beforeEach(async () => {
  outDir = await mkdtemp(join(tmpdir(), 'fl-swrun-'));
  await put('index.html', 'home page');
  await put('offline/index.html', 'offline page');
  await put('topic/A09/index.html', 'topic A09 page');
  await put('play/index.html', 'play page');
  await put('_next/static/chunks/app.js', 'js');
});

afterEach(async () => {
  await rm(outDir, { recursive: true, force: true });
});

describe('service worker: install and activate', () => {
  it('saves every file in a cache named for the version, without skipping the wait', async () => {
    const sw = await load();
    sw.fetch.mockImplementation((url) => Promise.resolve(new Response(`body of ${url}`)));
    await sw.install();

    const cache = await sw.caches.open(`fl-${sw.version}`);
    expect([...cache.entries.keys()].sort()).toEqual([
      '/_next/static/chunks/app.js',
      '/index.html',
      '/offline-packs.2.json',
      '/offline/index.html',
      '/play/index.html',
    ]);
    expect(sw.skipWaiting).not.toHaveBeenCalled();
  });

  it('saves a large precache in chunks of 20', async () => {
    for (let i = 0; i < 45; i++) await put(`_next/static/chunks/c${String(i).padStart(2, '0')}.js`, `c${i}`);
    const sw = await load();
    let inFlight = 0;
    let peak = 0;
    sw.fetch.mockImplementation(async (url) => {
      inFlight++;
      peak = Math.max(peak, inFlight);
      await new Promise((resolve) => setTimeout(resolve, 1));
      inFlight--;
      return new Response(`body of ${url}`);
    });
    await sw.install();
    expect(peak).toBeLessThanOrEqual(20);
    expect((await sw.caches.open(`fl-${sw.version}`)).entries.size).toBe(50);
  });

  it('stores a redirected response as a plain copy, because a redirected one cannot answer a navigation', async () => {
    const sw = await load();
    sw.fetch.mockImplementation((url) =>
      Promise.resolve(
        url === '/play/index.html'
          ? { ok: true, status: 200, statusText: 'OK', redirected: true, headers: new Headers(), blob: () => Promise.resolve(new Blob(['moved page'])) }
          : new Response(`body of ${url}`),
      ),
    );
    await sw.install();
    const stored = (await sw.caches.open(`fl-${sw.version}`)).entries.get('/play/index.html');
    expect(stored).toBeInstanceOf(Response);
    expect(stored?.redirected).toBe(false);
    expect(await stored?.text()).toBe('moved page');
  });

  it('tries a failed chunk once more, then gives up the install', async () => {
    const sw = await load();
    let failures = 0;
    sw.fetch.mockImplementation((url) => {
      if (url === '/index.html' && failures++ === 0) return Promise.reject(new TypeError('network'));
      return Promise.resolve(new Response(`body of ${url}`));
    });
    await expect(sw.install()).resolves.toBeUndefined();

    sw.fetch.mockImplementation((url) => Promise.resolve(url === '/index.html' ? new Response('', { status: 500 }) : new Response('ok')));
    await expect(sw.install()).rejects.toThrow(/500/);
  });

  it('on activation removes other versions, keeps unrelated caches and takes control of open pages', async () => {
    const sw = await load();
    await sw.caches.open('fl-oldversion00');
    await sw.caches.open('something-else');
    await sw.caches.open(`fl-${sw.version}`);
    await sw.activate();
    expect(await sw.caches.keys()).toEqual(['something-else', `fl-${sw.version}`]);
    expect(sw.claim).toHaveBeenCalledTimes(1);
  });

  it('skips waiting only when the page asks', async () => {
    const sw = await load();
    sw.message({ type: 'SOMETHING_ELSE' });
    sw.message(undefined);
    expect(sw.skipWaiting).not.toHaveBeenCalled();
    sw.message({ type: 'SKIP_WAITING' });
    expect(sw.skipWaiting).toHaveBeenCalledTimes(1);
  });
});

describe('service worker: fetch', () => {
  async function installed(): Promise<Harness> {
    const sw = await load();
    sw.fetch.mockImplementation(async (url) => {
      const rel = url.replace(/^\//, '');
      return new Response(await readFile(join(outDir, ...rel.split('/'))));
    });
    await sw.install();
    // A topic page is not in the shell: it is here as if downloaded with its paper.
    await sw.message({ type: 'CACHE_URLS', urls: ['/topic/A09/index.html'], paper: 'A' });
    sw.fetch.mockClear();
    sw.fetch.mockImplementation(() => Promise.reject(new TypeError('offline')));
    return sw;
  }

  it('serves pages from the saved copy of their folder, ignoring any query', async () => {
    const sw = await installed();
    expect(await text(await sw.request(`${ORIGIN}/`, { mode: 'navigate' }))).toBe('home page');
    expect(await text(await sw.request(`${ORIGIN}/topic/A09/`, { mode: 'navigate' }))).toBe('topic A09 page');
    expect(await text(await sw.request(`${ORIGIN}/topic/A09`, { mode: 'navigate' }))).toBe('topic A09 page');
    expect(await text(await sw.request(`${ORIGIN}/play/?level=A09.L03`, { mode: 'navigate' }))).toBe('play page');
    expect(await text(await sw.request(`${ORIGIN}/topic/A09/index.html`, { mode: 'navigate' }))).toBe('topic A09 page');
    expect(sw.fetch).not.toHaveBeenCalled();
  });

  it('shows the offline page for an unknown address when the network is down', async () => {
    const sw = await installed();
    expect(await text(await sw.request(`${ORIGIN}/never-saved/`, { mode: 'navigate' }))).toBe('offline page');
  });

  it('asks the network for an unknown page when online, and does not save it', async () => {
    const sw = await installed();
    sw.fetch.mockImplementation(() => Promise.resolve(new Response('fresh from the network')));
    expect(await text(await sw.request(`${ORIGIN}/never-saved/`, { mode: 'navigate' }))).toBe('fresh from the network');
    const cache = await sw.caches.open(`fl-${sw.version}`);
    expect([...cache.entries.keys()]).not.toContain('/never-saved/');
  });

  it('saves a topic page opened online, so it opens offline afterwards; other pages are not saved', async () => {
    const sw = await load();
    sw.fetch.mockImplementation((url) => Promise.resolve(basic(`body of ${url}`)));
    await sw.install();
    sw.fetch.mockImplementation(() => Promise.resolve(basic('fresh topic page')));
    expect(await text(await sw.request(`${ORIGIN}/topic/A09/?x=1`, { mode: 'navigate' }))).toBe('fresh topic page');
    const cache = await sw.caches.open(`fl-${sw.version}`);
    expect([...cache.entries.keys()]).toContain('/topic/A09/index.html');
    expect([...cache.entries.keys()]).not.toContain('/topic/A09/');

    sw.fetch.mockImplementation(() => Promise.reject(new TypeError('offline')));
    expect(await text(await sw.request(`${ORIGIN}/topic/A09/`, { mode: 'navigate' }))).toBe('fresh topic page');
    // A topic page never opened and not downloaded shows the offline page.
    expect(await text(await sw.request(`${ORIGIN}/topic/Q05/`, { mode: 'navigate' }))).toBe('body of /offline/index.html');
  });

  it('saves a topic page reached by client-side navigation (only its payload is fetched), so a full load works offline', async () => {
    const sw = await load();
    sw.fetch.mockImplementation((url) => Promise.resolve(basic(`body of ${url}`)));
    await sw.install();
    const cache = await sw.caches.open(`fl-${sw.version}`);
    // A page address is fetched as a string; the payload is the request the page made.
    sw.fetch.mockImplementation((url) => Promise.resolve(basic(typeof url === 'string' ? `page ${url}` : 'payload')));
    expect(await text(await sw.request(`${ORIGIN}/topic/Q05/__next._tree.txt?_rsc=1`))).toBe('payload');
    expect(await text(await sw.request(`${ORIGIN}/topic/Q05/sheet/__next.topic/$d$topicId/sheet/__PAGE__.txt?_rsc=2`))).toBe('payload');
    expect(await text(await sw.request(`${ORIGIN}/topic/Q06/index.txt?_rsc=3`))).toBe('payload');
    const keys = [...cache.entries.keys()];
    expect(keys).toEqual(expect.arrayContaining(['/topic/Q05/index.html', '/topic/Q05/sheet/index.html', '/topic/Q06/index.html']));
    expect(await text(await cache.match('/topic/Q05/index.html'))).toBe('page /topic/Q05/index.html');

    // A page already saved is not fetched again; files that are not a topic page's payload save no page.
    sw.fetch.mockClear();
    await sw.request(`${ORIGIN}/topic/Q05/__next._full.txt?_rsc=4`);
    await sw.request(`${ORIGIN}/course/A/__next._tree.txt?_rsc=5`);
    await sw.request(`${ORIGIN}/topic/Q05/picture.png`);
    expect(sw.fetch.mock.calls.filter(([url]) => typeof url === 'string')).toEqual([]);
    expect([...cache.entries.keys()]).not.toContain('/course/A/index.html');

    sw.fetch.mockImplementation(() => Promise.reject(new TypeError('offline')));
    expect(await text(await sw.request(`${ORIGIN}/topic/Q05/`, { mode: 'navigate' }))).toBe('page /topic/Q05/index.html');
  });

  it('answers a route’s __next._full.txt from its saved index.txt, which the build saves instead', async () => {
    await put('progress/index.txt', 'progress payload');
    await put('progress/__next._full.txt', 'progress payload');
    const sw = await load();
    sw.fetch.mockImplementation((url) => Promise.resolve(basic(`body of ${url}`)));
    await sw.install();
    const cache = await sw.caches.open(`fl-${sw.version}`);
    expect([...cache.entries.keys()]).toContain('/progress/index.txt');
    expect([...cache.entries.keys()]).not.toContain('/progress/__next._full.txt');
    sw.fetch.mockImplementation(() => Promise.reject(new TypeError('offline')));
    expect(await text(await sw.request(`${ORIGIN}/progress/__next._full.txt?_rsc=1`))).toBe('body of /progress/index.txt');
  });

  it('a prefetch of a topic page payload saves the payload but not the page; a later navigation saves the page', async () => {
    const sw = await load();
    sw.fetch.mockImplementation((url) => Promise.resolve(basic(`body of ${url}`)));
    await sw.install();
    const cache = await sw.caches.open(`fl-${sw.version}`);
    sw.fetch.mockImplementation((url) => Promise.resolve(basic(typeof url === 'string' ? `page ${url}` : 'payload')));
    await sw.request(`${ORIGIN}/topic/Q05/__next._tree.txt?_rsc=1`, { headers: { 'Next-Router-Prefetch': '1', RSC: '1' } });
    await sw.request(`${ORIGIN}/topic/Q06/__next._tree.txt?_rsc=1`, { headers: { Purpose: 'prefetch' } });
    await sw.request(`${ORIGIN}/topic/Q19/__next._tree.txt?_rsc=1`, { headers: { 'Sec-Purpose': 'prefetch;prerender' } });
    const keys = [...cache.entries.keys()];
    expect(keys).toContain('/topic/Q05/__next._tree.txt?_rsc=1');
    expect(keys).not.toEqual(expect.arrayContaining(['/topic/Q05/index.html']));
    expect(keys.filter((k) => k.endsWith('index.html') && k.startsWith('/topic/'))).toEqual([]);

    // The navigation finds the prefetched payload saved, and saves the page then.
    sw.fetch.mockClear();
    expect(await text(await sw.request(`${ORIGIN}/topic/Q05/__next._tree.txt?_rsc=2`, { headers: { RSC: '1' } }))).toBe('payload');
    expect(sw.fetch.mock.calls.map(([url]) => url)).toEqual(['/topic/Q05/index.html']);
    expect([...cache.entries.keys()]).toContain('/topic/Q05/index.html');
  });

  it('a topic page that cannot be saved with its payload does not fail the payload', async () => {
    const sw = await load();
    sw.fetch.mockImplementation((url) => Promise.resolve(basic(`body of ${url}`)));
    await sw.install();
    sw.fetch.mockImplementation((url) => (typeof url === 'string' ? Promise.reject(new TypeError('offline')) : Promise.resolve(basic('payload'))));
    expect(await text(await sw.request(`${ORIGIN}/topic/Q05/__next._tree.txt`))).toBe('payload');
    const cache = await sw.caches.open(`fl-${sw.version}`);
    expect([...cache.entries.keys()]).not.toContain('/topic/Q05/index.html');
  });

  it('does not save a failed topic page, and stores a redirected one as a plain copy', async () => {
    const sw = await installed();
    const cache = await sw.caches.open(`fl-${sw.version}`);
    sw.fetch.mockImplementation(() => Promise.resolve(basic('gone', { status: 404 })));
    expect((await sw.request(`${ORIGIN}/topic/Q05/`, { mode: 'navigate' }))?.status).toBe(404);
    expect([...cache.entries.keys()]).not.toContain('/topic/Q05/index.html');

    sw.fetch.mockImplementation(() => Promise.resolve(redirectedBasic('moved topic')));
    await sw.request(`${ORIGIN}/topic/Q05`, { mode: 'navigate' });
    const stored = cache.entries.get('/topic/Q05/index.html');
    expect(stored?.redirected).toBe(false);
    expect(await stored?.text()).toBe('moved topic');
  });

  it('serves saved files first, whatever their query', async () => {
    const sw = await installed();
    expect(await text(await sw.request(`${ORIGIN}/_next/static/chunks/app.js`))).toBe('js');
    expect(await text(await sw.request(`${ORIGIN}/_next/static/chunks/app.js?_rsc=abc`))).toBe('js');
    expect(sw.fetch).not.toHaveBeenCalled();
  });

  it('saves a new same-origin file after a successful network fetch, but not a failed one', async () => {
    const sw = await installed();
    sw.fetch.mockImplementation(() => Promise.resolve(basic('late file')));
    expect(await text(await sw.request(`${ORIGIN}/late.txt`))).toBe('late file');
    sw.fetch.mockImplementation(() => Promise.resolve(basic('missing', { status: 404 })));
    expect((await sw.request(`${ORIGIN}/missing.txt`))?.status).toBe(404);

    const cache = await sw.caches.open(`fl-${sw.version}`);
    expect([...cache.entries.keys()]).toContain('/late.txt');
    expect([...cache.entries.keys()]).not.toContain('/missing.txt');
  });

  it('does not save a partial (206) response, and still returns it', async () => {
    const sw = await installed();
    sw.fetch.mockImplementation(() => Promise.resolve(basic('partial', { status: 206 })));
    const response = await sw.request(`${ORIGIN}/clip.mp4`);
    expect(response?.status).toBe(206);
    expect([...(await sw.caches.open(`fl-${sw.version}`)).entries.keys()]).not.toContain('/clip.mp4');
  });

  it('saves a cross-origin-readable (cors) 200 response', async () => {
    const sw = await installed();
    sw.fetch.mockImplementation(() => Promise.resolve(Object.defineProperty(new Response('cors body'), 'type', { value: 'cors' })));
    await sw.request(`${ORIGIN}/font.woff2`);
    expect([...(await sw.caches.open(`fl-${sw.version}`)).entries.keys()]).toContain('/font.woff2');
  });

  it('still returns the network response when saving a copy fails', async () => {
    const sw = await installed();
    (await sw.caches.open(`fl-${sw.version}`)).failPut = true;
    sw.fetch.mockImplementation(() => Promise.resolve(basic('late file')));
    expect(await text(await sw.request(`${ORIGIN}/late.txt`))).toBe('late file');
  });

  it('stores a redirected runtime response as a plain copy', async () => {
    const sw = await installed();
    sw.fetch.mockImplementation(() => Promise.resolve(redirectedBasic('moved file')));
    expect(await text(await sw.request(`${ORIGIN}/moved.txt`))).toBe('moved file');
    const stored = (await sw.caches.open(`fl-${sw.version}`)).entries.get('/moved.txt');
    expect(stored?.redirected).toBe(false);
    expect(await stored?.text()).toBe('moved file');
  });

  it('saves a slow network response without calling waitUntil or respondWith after dispatch', async () => {
    const sw = await installed();
    sw.fetch.mockImplementation(() => new Promise((resolve) => setTimeout(() => resolve(basic('slow file')), 5)));
    // The harness throws InvalidStateError for a late waitUntil or respondWith, which would reject here.
    expect(await text(await sw.request(`${ORIGIN}/slow.txt`))).toBe('slow file');
    expect([...(await sw.caches.open(`fl-${sw.version}`)).entries.keys()]).toContain('/slow.txt');
  });

  it('matches saved files even when the request or the host sends Vary-relevant headers', async () => {
    const sw = await installed();
    const cache = await sw.caches.open(`fl-${sw.version}`);
    await cache.put('/_next/static/chunks/app.js', new Response('js', { headers: { vary: 'Accept-Encoding' } }));
    await cache.put('/topic/A09/index.html', new Response('topic A09 page', { headers: { vary: 'Accept-Encoding' } }));
    const headers = { 'accept-encoding': 'gzip, br' };
    expect(await text(await sw.request(`${ORIGIN}/_next/static/chunks/app.js`, { headers }))).toBe('js');
    expect(await text(await sw.request(`${ORIGIN}/topic/A09/`, { mode: 'navigate', headers }))).toBe('topic A09 page');
    expect(sw.fetch).not.toHaveBeenCalled();
  });

  it('leaves other methods and other origins to the browser', async () => {
    const sw = await installed();
    expect(await sw.request(`${ORIGIN}/topic/A09/`, { method: 'POST' })).toBeUndefined();
    expect(await sw.request(`${ORIGIN}/topic/A09/`, { method: 'HEAD' })).toBeUndefined();
    expect(await sw.request('https://elsewhere.test/script.js')).toBeUndefined();
  });
});

describe('service worker: a page and a worker of different builds', () => {
  const OLD_OUTLINE = '/outline.json';
  const OLD_PACKS = '/offline-packs.json';

  /** A worker of an older build: its shell holds the older files and knows nothing of the newer names. */
  async function olderWorker(): Promise<Harness> {
    await put('outline.json', 'outline of the older form');
    await put('offline-packs.json', 'pack list of the older form');
    const sw = await load();
    sw.fetch.mockImplementation((url) => Promise.resolve(basic(`body of ${url}`)));
    await sw.install();
    await sw.activate();
    sw.fetch.mockClear();
    return sw;
  }

  it('a newer page never asks for the older files', () => {
    expect(OUTLINE_URL).not.toBe(OLD_OUTLINE);
    expect(OFFLINE_PACKS_URL).not.toBe(OLD_PACKS);
  });

  it('a newer page gets its outline from the network while an older worker holds the older file', async () => {
    const sw = await olderWorker();
    sw.fetch.mockImplementation(() => Promise.resolve(basic('outline of the newer form')));
    expect(await text(await sw.request(`${ORIGIN}${OUTLINE_URL}`))).toBe('outline of the newer form');
    expect(sw.fetch).toHaveBeenCalledTimes(1);
  });

  it('a page left open keeps reading the older file from its worker', async () => {
    const sw = await olderWorker();
    expect(await text(await sw.request(`${ORIGIN}${OLD_OUTLINE}`))).toBe(`body of ${OLD_OUTLINE}`);
    expect(sw.fetch).not.toHaveBeenCalled();
  });
});

describe('service worker: paper downloads', () => {
  const T1 = '/_next/static/chunks/t1.js';
  const T2 = '/_next/static/chunks/t2.js';

  async function installed(): Promise<Harness> {
    const sw = await load();
    sw.fetch.mockImplementation((url) => Promise.resolve(new Response(`body of ${url}`)));
    await sw.install();
    await sw.activate();
    sw.fetch.mockClear();
    return sw;
  }

  function port(): Port & { received: unknown[] } {
    const received: unknown[] = [];
    return { received, postMessage: (message) => received.push(message) };
  }

  it('saves the files a page asks for, reporting progress and the end to the page', async () => {
    const sw = await installed();
    sw.fetch.mockImplementation((url) => Promise.resolve(basic(`code of ${url}`)));
    const reply = port();
    await sw.message({ type: 'CACHE_URLS', urls: [T1, T2] }, { ports: [reply] });

    const cache = await sw.caches.open(`fl-${sw.version}`);
    expect(await text(await cache.match(T1))).toBe(`code of ${T1}`);
    expect(await text(await cache.match(T2))).toBe(`code of ${T2}`);
    expect(reply.received).toEqual([
      { type: 'CACHE_PROGRESS', done: 1, total: 2 },
      { type: 'CACHE_PROGRESS', done: 2, total: 2 },
      { type: 'CACHE_DONE', failed: [] },
    ]);
  });

  it('skips files already saved, still counting them', async () => {
    const sw = await installed();
    sw.fetch.mockImplementation((url) => Promise.resolve(basic(`code of ${url}`)));
    const reply = port();
    await sw.message({ type: 'CACHE_URLS', urls: ['/_next/static/chunks/app.js', T1] }, { ports: [reply] });
    expect(sw.fetch.mock.calls.map(([url]) => url)).toEqual([T1]);
    expect(reply.received.at(-1)).toEqual({ type: 'CACHE_DONE', failed: [] });
    expect(reply.received).toHaveLength(3);
  });

  it('reports files that could not be saved, without stopping at the first', async () => {
    const sw = await installed();
    sw.fetch.mockImplementation((url) =>
      url === T1 ? Promise.reject(new TypeError('offline')) : url === T2 ? Promise.resolve(basic('missing', { status: 404 })) : Promise.resolve(basic('ok')),
    );
    const reply = port();
    const later = '/_next/static/chunks/t3.js';
    await sw.message({ type: 'CACHE_URLS', urls: [T1, T2, later] }, { ports: [reply] });
    const cache = await sw.caches.open(`fl-${sw.version}`);
    expect(await cache.match(later)).toBeDefined();
    expect(await cache.match(T2)).toBeUndefined();
    expect(reply.received.at(-1)).toEqual({ type: 'CACHE_DONE', failed: [T1, T2] });
  });

  it('refuses files from another origin, and entries that are not addresses', async () => {
    const sw = await installed();
    const reply = port();
    await sw.message({ type: 'CACHE_URLS', urls: ['https://elsewhere.test/x.js', 42] }, { ports: [reply] });
    expect(sw.fetch).not.toHaveBeenCalled();
    expect(reply.received.at(-1)).toEqual({ type: 'CACHE_DONE', failed: ['https://elsewhere.test/x.js', 42] });
  });

  it('answers the sending page when no port is given', async () => {
    const sw = await installed();
    sw.fetch.mockImplementation(() => Promise.resolve(basic('ok')));
    const source = port();
    await sw.message({ type: 'CACHE_URLS', urls: [T1] }, { source });
    expect(source.received.at(-1)).toEqual({ type: 'CACHE_DONE', failed: [] });
  });

  it('ignores a request without a list of files', async () => {
    const sw = await installed();
    const reply = port();
    await sw.message({ type: 'CACHE_URLS' }, { ports: [reply] });
    expect(reply.received).toEqual([]);
    expect(sw.skipWaiting).not.toHaveBeenCalled();
  });

  it('on activation carries downloaded topic files over from an older version, and nothing else', async () => {
    await put('_next/static/chunks/a09.js', '{topicModule:"__topicModule:A09"}');
    await put('_next/static/chunks/play.js', 'load("static/chunks/a09.js")');
    const sw = await load();
    sw.fetch.mockImplementation(async (url) => new Response(await readFile(join(outDir, ...url.replace(/^\//, '').split('/')))));
    await sw.install();
    const old = await sw.caches.open('fl-oldversion00');
    await old.put('/_next/static/chunks/a09.js', new Response('saved A09 code'));
    await old.put('/_next/static/chunks/gone.js', new Response('an old file'));

    await sw.activate();
    const cache = await sw.caches.open(`fl-${sw.version}`);
    expect(await text(await cache.match('/_next/static/chunks/a09.js'))).toBe('saved A09 code');
    expect(await cache.match('/_next/static/chunks/gone.js')).toBeUndefined();
    expect(await sw.caches.keys()).toEqual([`fl-${sw.version}`]);
  });

  it('carries a chunk from an older version’s shell into the new version when two topics now list it', async () => {
    const SHARED = '/_next/static/chunks/shared.js';
    await put('_next/static/chunks/a09.js', '{topicModule:"__topicModule:A09"}');
    await put('_next/static/chunks/q05.js', '{topicModule:"__topicModule:Q05"}');
    await put('_next/static/chunks/shared.js', 'code both topics share');
    await put('_next/static/chunks/play.js', 'load(["static/chunks/a09.js","static/chunks/shared.js"]);load(["static/chunks/shared.js","static/chunks/q05.js"])');
    const sw = await load();
    sw.fetch.mockImplementation(async (url) => new Response(await readFile(join(outDir, ...url.replace(/^\//, '').split('/')))));
    await sw.install();
    const cache = await sw.caches.open(`fl-${sw.version}`);
    expect(await cache.match(SHARED)).toBeUndefined();

    const old = await sw.caches.open('fl-oldversion00');
    await old.put(SHARED, new Response('saved by the older shell'));
    await sw.activate();
    expect(await text(await cache.match(SHARED))).toBe('saved by the older shell');
  });

  it('activates even when the list of topic files cannot be read', async () => {
    const sw = await load();
    sw.fetch.mockImplementation((url) => Promise.resolve(new Response(`body of ${url}`)));
    await sw.install();
    await sw.caches.open('fl-oldversion00');
    await expect(sw.activate()).resolves.toBeUndefined();
    expect(await sw.caches.keys()).toEqual([`fl-${sw.version}`]);
    expect(sw.claim).toHaveBeenCalledTimes(1);
  });
});

describe('service worker: a downloaded paper’s topic pages', () => {
  const PAGE = '/topic/A09/index.html';
  const PAYLOAD = '/topic/A09/index.txt';
  const CHUNK = '/_next/static/chunks/a09.js';
  const fromDisk = async (url: string): Promise<Response> =>
    basic(await readFile(join(outDir, ...url.replace(/^\//, '').split('/')), 'utf8'));

  async function build(page: string): Promise<Harness> {
    await put('topic/A09/index.html', page);
    await put('topic/A09/index.txt', `payload of ${page}`);
    await put('_next/static/chunks/a09.js', '{topicModule:"__topicModule:A09"}');
    await put('_next/static/chunks/play.js', 'load("static/chunks/a09.js")');
    const sw = await load();
    sw.fetch.mockImplementation(fromDisk);
    return sw;
  }

  it('a downloaded paper’s topic page is kept across an update', async () => {
    const first = await build('page of build 1');
    await first.install();
    await first.activate();
    await first.message({ type: 'CACHE_URLS', urls: [PAGE, PAYLOAD, CHUNK], paper: 'A' }, { ports: [{ postMessage: () => {} }] });

    // The next build changes the page; the browser's cache storage still holds the old version.
    const second = await build('page of build 2');
    second.caches.stores = first.caches.stores;
    expect(second.version).not.toBe(first.version);
    await second.install();
    await second.activate();

    const cache = await second.caches.open(`fl-${second.version}`);
    expect(await text(await cache.match(PAGE))).toBe('page of build 2');
    expect(await text(await cache.match(PAYLOAD))).toBe('payload of page of build 2');
    expect(await text(await cache.match(CHUNK))).toBe('{topicModule:"__topicModule:A09"}');
    expect(await second.caches.keys()).toEqual([`fl-${second.version}`]);
    // The page is the new build's, fetched past the browser's own cache; the unchanged chunk is copied.
    expect(second.fetch.mock.calls.find(([url]) => url === PAGE)?.[1]).toEqual({ cache: 'reload' });
    expect(second.fetch.mock.calls.map(([url]) => url)).not.toContain(CHUNK);
  });

  it('does not carry a page opened once, outside a downloaded paper, into the next version', async () => {
    const first = await build('page of build 1');
    await first.install();
    await first.activate();
    first.fetch.mockImplementation(() => Promise.resolve(basic('opened once')));
    await first.request(`${ORIGIN}/topic/A09/`, { mode: 'navigate' });
    expect(await (await first.caches.open(`fl-${first.version}`)).match(PAGE)).toBeDefined();

    const second = await build('page of build 2');
    second.caches.stores = first.caches.stores;
    await second.install();
    await second.activate();
    expect(await (await second.caches.open(`fl-${second.version}`)).match(PAGE)).toBeUndefined();
  });
});

describe('service worker: downloaded papers survive renamed chunks', () => {
  const RECORD = '/__offline/papers.json';
  const A09 = '/_next/static/chunks/a09-new.js';
  const Q05 = '/_next/static/chunks/q05-new.js';

  /** Answers like the host: the exported file at the URL's path. */
  async function fromDisk(url: string): Promise<Response> {
    return basic(await readFile(join(outDir, ...url.replace(/^\//, '').split('/')), 'utf8'));
  }

  /**
   * A build whose A09 and Q05 chunks have new names; older versions saved other names.
   * `beforeInstall` prepares what an older version left behind.
   */
  async function newBuild(beforeInstall?: (sw: Harness) => Promise<void>): Promise<Harness> {
    await put('_next/static/chunks/a09-new.js', '{topicModule:"__topicModule:A09"}');
    await put('_next/static/chunks/q05-new.js', '{topicModule:"__topicModule:Q05"}');
    await put('_next/static/chunks/play.js', 'load("static/chunks/a09-new.js");load("static/chunks/q05-new.js")');
    const sw = await load();
    sw.fetch.mockImplementation(fromDisk);
    await beforeInstall?.(sw);
    await sw.install();
    return sw;
  }

  /** An older version's cache that recorded `papers` as downloaded and holds `files`. */
  async function olderVersion(sw: Harness, papers: string[], files: Record<string, string> = {}): Promise<void> {
    const old = await sw.caches.open('fl-oldversion00');
    await old.put(RECORD, new Response(JSON.stringify({ papers })));
    for (const [url, body] of Object.entries(files)) await old.put(url, new Response(body));
  }

  it('ignores the pack list of the older form in an older cache, and keeps only its own', async () => {
    const LEGACY = '/offline-packs.json';
    const sw = await newBuild(async (h) => {
      await olderVersion(h, ['A'], { [LEGACY]: JSON.stringify({ version: 'old', topics: { A09: ['/_next/static/chunks/a09-old.js'] } }) });
    });
    await sw.activate();
    const cache = await sw.caches.open(`fl-${sw.version}`);
    expect(await cache.match(A09)).toBeDefined();
    expect(await cache.match('/_next/static/chunks/a09-old.js')).toBeUndefined();
    expect(await cache.match(LEGACY)).toBeUndefined();
    expect(sw.fetch.mock.calls.map(([url]) => url)).not.toContain('/_next/static/chunks/a09-old.js');
  });

  it('on install saves the renamed files of a recorded paper into the new cache, and nothing of other papers', async () => {
    const sw = await newBuild((h) => olderVersion(h, ['A'], { '/_next/static/chunks/a09-old.js': 'old A09 code' }));
    const cache = await sw.caches.open(`fl-${sw.version}`);
    expect(await text(await cache.match(A09))).toBe('{topicModule:"__topicModule:A09"}');
    expect(await cache.match(Q05)).toBeUndefined();
    const fetched = sw.fetch.mock.calls.map(([url]) => url);
    expect(fetched).toContain(A09);
    expect(fetched).not.toContain(Q05);
  });

  it('on install copies a recorded paper’s unchanged files from the older cache instead of fetching them', async () => {
    const sw = await newBuild((h) => olderVersion(h, ['Q'], { [Q05]: 'saved Q05 code' }));
    const cache = await sw.caches.open(`fl-${sw.version}`);
    expect(await text(await cache.match(Q05))).toBe('saved Q05 code');
    expect(sw.fetch.mock.calls.map(([url]) => url)).not.toContain(Q05);
  });

  it('fails the install when a file of a recorded paper cannot be fetched, leaving the older version as it was', async () => {
    await expect(
      newBuild(async (h) => {
        await olderVersion(h, ['A'], { '/_next/static/chunks/a09-old.js': 'old A09 code' });
        h.fetch.mockImplementation((url) => (url === A09 ? Promise.reject(new TypeError('offline')) : fromDisk(url)));
      }),
    ).rejects.toThrow(/a09-new\.js could not be saved/);
  });

  it('fails the install when a recorded paper’s topic page cannot be fetched, and keeps the old cache untouched', async () => {
    await put('topic/A09/index.html', 'page of build 2');
    const sw = await newBuild();
    const old = await sw.caches.open('fl-oldversion00');
    await old.put(RECORD, new Response(JSON.stringify({ papers: ['A'] })));
    await old.put('/topic/A09/index.html', new Response('page of build 1'));
    sw.caches.stores.delete(`fl-${sw.version}`);
    sw.fetch.mockImplementation((url) => (url === '/topic/A09/index.html' ? Promise.resolve(basic('', { status: 500 })) : fromDisk(url)));
    await expect(sw.install()).rejects.toThrow(/topic\/A09\/index\.html could not be saved/);
    expect([...old.entries.keys()].sort()).toEqual([RECORD, '/topic/A09/index.html']);
    expect(await text(await old.match('/topic/A09/index.html'))).toBe('page of build 1');
    expect(await sw.caches.keys()).toContain('fl-oldversion00');
    expect(sw.skipWaiting).not.toHaveBeenCalled();

    sw.fetch.mockImplementation(fromDisk);
    await expect(sw.install()).resolves.toBeUndefined();
    expect(await text(await (await sw.caches.open(`fl-${sw.version}`)).match('/topic/A09/index.html'))).toBe('page of build 2');
  });

  it('records both papers when two downloads finish together', async () => {
    const sw = await newBuild();
    await sw.activate();
    // Both files arrive at once, so both downloads reach the record in step.
    let open: () => void = () => {};
    const gate = new Promise<void>((resolve) => (open = resolve));
    sw.fetch.mockImplementation((url) => gate.then(() => basic(`code of ${url}`)));
    const quiet = { postMessage: () => {} };
    const both = Promise.all([
      sw.message({ type: 'CACHE_URLS', urls: [A09], paper: 'A' }, { ports: [quiet] }),
      sw.message({ type: 'CACHE_URLS', urls: [Q05], paper: 'Q' }, { ports: [quiet] }),
    ]);
    open();
    await both;
    expect(await record(await sw.caches.open(`fl-${sw.version}`))).toEqual({ papers: ['A', 'Q'] });
  });

  async function record(cache: FakeCache): Promise<unknown> {
    const saved = await cache.match(RECORD);
    return saved ? ((await saved.json()) as unknown) : undefined;
  }

  it('records a paper once all of its files are saved, before saying it is done', async () => {
    const sw = await newBuild();
    await sw.activate();
    const cache = await sw.caches.open(`fl-${sw.version}`);
    const log: string[] = [];
    const put = cache.put.bind(cache);
    cache.put = (request, response) => {
      log.push(`put ${typeof request === 'string' ? request : request.url}`);
      return put(request, response);
    };
    const reply = { postMessage: (m: unknown) => log.push((m as { type: string }).type) };
    await sw.message({ type: 'CACHE_URLS', urls: [A09], paper: 'A' }, { ports: [reply] });
    expect(log).toEqual([`put ${A09}`, 'CACHE_PROGRESS', `put ${RECORD}`, 'CACHE_DONE']);
    expect(await record(cache)).toEqual({ papers: ['A'] });

    await sw.message({ type: 'CACHE_URLS', urls: [Q05], paper: 'Q' }, { ports: [reply] });
    expect(await record(cache)).toEqual({ papers: ['A', 'Q'] });
  });

  it('does not record a paper when a file could not be saved, or a paper id that is not one', async () => {
    const sw = await newBuild();
    await sw.activate();
    const cache = await sw.caches.open(`fl-${sw.version}`);
    sw.fetch.mockImplementation(() => Promise.reject(new TypeError('offline')));
    await sw.message({ type: 'CACHE_URLS', urls: ['/_next/static/chunks/missing.js'], paper: 'A' }, { ports: [{ postMessage: () => {} }] });
    sw.fetch.mockImplementation(() => Promise.resolve(basic('ok')));
    await sw.message({ type: 'CACHE_URLS', urls: [A09], paper: '../x' }, { ports: [{ postMessage: () => {} }] });
    expect(await record(cache)).toBeUndefined();
  });

  it('on activation fetches the renamed files of a recorded paper, but not of a paper never downloaded', async () => {
    const sw = await newBuild();
    const old = await sw.caches.open('fl-oldversion00');
    await old.put(RECORD, new Response(JSON.stringify({ papers: ['A'] })));
    await old.put('/_next/static/chunks/a09-old.js', new Response('old A09 code'));
    await old.put('/_next/static/chunks/q05-old.js', new Response('old Q05 code, opened once'));
    sw.fetch.mockClear();

    await sw.activate();
    const cache = await sw.caches.open(`fl-${sw.version}`);
    // The download runs after activation, so activation never waits on the network.
    await vi.waitFor(async () => expect(await text(await cache.match(A09))).toBe('{topicModule:"__topicModule:A09"}'));
    expect(await cache.match(Q05)).toBeUndefined();
    expect(sw.fetch.mock.calls.map(([url]) => url).sort()).toEqual([A09, '/topic/A09/index.html']);
    expect(await record(cache)).toEqual({ papers: ['A'] });
    expect(await sw.caches.keys()).toEqual([`fl-${sw.version}`]);
  });

  it('activates without waiting for the download, and survives a failed one', async () => {
    const sw = await newBuild();
    const old = await sw.caches.open('fl-oldversion00');
    await old.put(RECORD, new Response(JSON.stringify({ papers: ['A', 'Q'] })));
    let release: () => void = () => {};
    sw.fetch.mockImplementation(() => new Promise((_, reject) => (release = () => reject(new TypeError('offline')))));
    await expect(sw.activate()).resolves.toBeUndefined();
    expect(sw.claim).toHaveBeenCalledTimes(1);
    release();
    const cache = await sw.caches.open(`fl-${sw.version}`);
    await vi.waitFor(() => expect(sw.fetch).toHaveBeenCalled());
    expect(await record(cache)).toEqual({ papers: ['A', 'Q'] });
  });
});
