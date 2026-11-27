import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Outline } from '@/content/types';
import {
  allSaved,
  courseTopicIds,
  downloadFiles,
  fetchOfflinePacks,
  OFFLINE_PACKS_URL,
  offlinePacksHere,
  paperUrls,
  PAPERS_RECORD_URL,
  savedPapers,
  type DownloadProgress,
  type OfflinePacks,
} from '@/ui/pwa/offlinePacks';

const PACKS: OfflinePacks = {
  version: 'abc123def456',
  topics: { A09: ['/_next/static/chunks/a.js', '/_next/static/chunks/shared-a.js'], A10: ['/_next/static/chunks/shared-a.js', '/_next/static/chunks/b.js'], Q05: ['/_next/static/chunks/q.js'] },
};

afterEach(() => {
  vi.useRealTimers();
});

describe('offline packs', () => {
  it('reads the list of topic chunks from the build', async () => {
    const listing = {
      version: PACKS.version,
      pages: ['index.html', 'sheet/index.html'],
      chunkDir: '/_next/static/chunks/',
      topics: { A09: ['a.js', 'shared-a.js'], Q05: ['q.js', '/topic/Q05/extra.txt'] },
    };
    const fetchFn = vi.fn(() => Promise.resolve(new Response(JSON.stringify(listing))));
    await expect(fetchOfflinePacks(fetchFn)).resolves.toEqual({
      version: PACKS.version,
      topics: {
        A09: ['/_next/static/chunks/a.js', '/_next/static/chunks/shared-a.js', '/topic/A09/index.html', '/topic/A09/sheet/index.html'],
        Q05: ['/_next/static/chunks/q.js', '/topic/Q05/extra.txt', '/topic/Q05/index.html', '/topic/Q05/sheet/index.html'],
      },
    });
    expect(fetchFn).toHaveBeenCalledWith(OFFLINE_PACKS_URL);
  });

  it('rejects a missing or malformed list', async () => {
    await expect(fetchOfflinePacks(() => Promise.resolve(new Response('not found', { status: 404 })))).rejects.toThrow(/404/);
    const bad = { version: 'x', pages: [], chunkDir: '/', topics: { A09: [1] } };
    await expect(fetchOfflinePacks(() => Promise.resolve(new Response(JSON.stringify(bad))))).rejects.toThrow(/not a list/);
  });

  it('offers no list where the browser has no service worker (Node here)', async () => {
    expect(await offlinePacksHere()).toBeNull();
  });

  it('lists the course’s topics from the outline', () => {
    expect(courseTopicIds('A')).toContain('A09');
    expect(courseTopicIds('A').every((id) => id.startsWith('A'))).toBe(true);
    // Every paper, Paper 4 included (empty until its first topic is written), against the generated outline.
    const outline = JSON.parse(readFileSync(fileURLToPath(new URL('../../../src/generated/outline.json', import.meta.url)), 'utf8')) as Outline;
    for (const course of outline.courses) {
      expect(courseTopicIds(course.id), course.id).toEqual(course.units.flatMap((u) => u.topics.map((t) => t.id)));
    }
    expect(outline.courses.map((c) => c.id)).toContain('E');
  });

  it('collects each chunk of the given topics once, skipping topics with no chunks', () => {
    expect(paperUrls(PACKS, ['A09', 'A10', 'A11', 'constructor'])).toEqual([
      '/_next/static/chunks/a.js',
      '/_next/static/chunks/shared-a.js',
      '/_next/static/chunks/b.js',
    ]);
    expect(paperUrls(PACKS, [])).toEqual([]);
  });

  it('says a paper is saved only when every chunk is in the caches', async () => {
    const saved = new Set(['/_next/static/chunks/a.js']);
    const cacheStorage = { match: (url: RequestInfo | URL) => Promise.resolve(saved.has(String(url)) ? new Response('') : undefined) };
    expect(await allSaved(['/_next/static/chunks/a.js'], cacheStorage)).toBe(true);
    expect(await allSaved(['/_next/static/chunks/a.js', '/_next/static/chunks/b.js'], cacheStorage)).toBe(false);
    expect(await allSaved([], cacheStorage)).toBe(true);
  });
});

describe('savedPapers', () => {
  const storage = (body: string | undefined) => ({
    match: (url: RequestInfo | URL) => Promise.resolve(String(url) === PAPERS_RECORD_URL && body !== undefined ? new Response(body) : undefined),
  });

  it('reads the papers the worker recorded as downloaded', async () => {
    expect(await savedPapers(storage(JSON.stringify({ papers: ['A', 'Q'] })))).toEqual(['A', 'Q']);
  });

  it('reads no papers when there is no record or it cannot be read', async () => {
    expect(await savedPapers(storage(undefined))).toEqual([]);
    expect(await savedPapers(storage('not json'))).toEqual([]);
    expect(await savedPapers(storage(JSON.stringify({ papers: 'A' })))).toEqual([]);
  });
});

describe('downloadFiles', () => {
  /** A worker that answers a CACHE_URLS message on the port it was given, as src/sw/sw.template.js does. */
  function worker(answer: (urls: string[], port: MessagePort) => void) {
    const sent: unknown[] = [];
    return {
      sent,
      postMessage: vi.fn((message: { type: string; urls: string[] }, transfer: Transferable[]) => {
        sent.push(message);
        answer(message.urls, transfer[0] as MessagePort);
      }),
    };
  }

  it('sends the URLs and reports progress until the worker is done', async () => {
    const w = worker((urls, port) => {
      urls.forEach((_, i) => port.postMessage({ type: 'CACHE_PROGRESS', done: i + 1, total: urls.length }));
      port.postMessage({ type: 'CACHE_DONE', failed: [urls[1]] });
    });
    const progress: DownloadProgress[] = [];
    const failed = await downloadFiles(w as unknown as ServiceWorker, 'A', ['/a.js', '/b.js'], (p) => progress.push(p));
    expect(w.sent).toEqual([{ type: 'CACHE_URLS', urls: ['/a.js', '/b.js'], paper: 'A' }]);
    expect(progress).toEqual([
      { done: 1, total: 2 },
      { done: 2, total: 2 },
    ]);
    expect(failed).toEqual(['/b.js']);
  });

  it('gives up when the worker stays silent', async () => {
    vi.useFakeTimers();
    const w = worker(() => {});
    const download = downloadFiles(w as unknown as ServiceWorker, 'A', ['/a.js'], () => {}, 1000);
    const settled = vi.fn();
    download.then(settled, settled);
    await vi.advanceTimersByTimeAsync(999);
    expect(settled).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    await expect(download).rejects.toThrow(/stopped answering/);
  });
});
