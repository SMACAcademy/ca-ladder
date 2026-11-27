import type { CourseId } from '@/content/types';
import { CONFIG } from '@/learning/config';
import { withBase } from '@/ui/basePath';
import { courseById, topicsOf } from '@/ui/outline';

/** Written by scripts/build-sw.mjs next to the worker, and saved by it at install. Numbered as `OUTLINE_URL` is. */
export const OFFLINE_PACKS_URL = withBase('/offline-packs.2.json');

/** Where the worker records the papers downloaded for offline use (see src/sw/sw.template.js). */
export const PAPERS_RECORD_URL = withBase('/__offline/papers.json');

/** Shown when a topic cannot be opened while the device is offline. */
export const NOT_ON_DEVICE_MESSAGE = "This topic isn't on this device yet. Connect once, or download this paper for offline use.";

/** `NOT_ON_DEVICE_MESSAGE` naming the topic, when it is known. */
export function notOnDeviceMessage(topicTitle?: string): string {
  return topicTitle ? `${topicTitle} isn't on this device yet. Connect once, or download this paper for offline use.` : NOT_ON_DEVICE_MESSAGE;
}

/** The chunk and page URLs of each topic that the worker does not save at install. */
export interface OfflinePacks {
  version: string;
  topics: Record<string, string[]>;
}

export interface DownloadProgress {
  done: number;
  total: number;
}

type WorkerReply = { type: 'CACHE_PROGRESS'; done: number; total: number } | { type: 'CACHE_DONE'; failed: unknown[] };

/** The file's own form (see `packsListing` in scripts/build-sw.mjs): files common to all topics once, code by name. */
interface PacksListing extends OfflinePacks {
  pages: string[];
  chunkDir: string;
}

const isStrings = (value: unknown): value is string[] => Array.isArray(value) && value.every((v) => typeof v === 'string');

function isPacksListing(value: unknown): value is PacksListing {
  if (typeof value !== 'object' || value === null) return false;
  const { version, pages, chunkDir, topics } = value as Record<string, unknown>;
  if (typeof version !== 'string' || typeof chunkDir !== 'string' || !isStrings(pages)) return false;
  return typeof topics === 'object' && topics !== null && Object.values(topics).every(isStrings);
}

/** Every URL of each topic. The worker template has the same step, in `topicFiles`. */
function expandPacks({ version, pages, chunkDir, topics }: PacksListing): OfflinePacks {
  // The listing is written without the base path; the worker and the browser ask for files with it.
  const full = (name: string) => withBase(name.startsWith('/') ? name : `${chunkDir}${name}`);
  const expanded = Object.entries(topics).map(([id, names]) => [id, [...names.map(full), ...pages.map((page) => withBase(`/topic/${id}/${page}`))]]);
  return { version, topics: Object.fromEntries(expanded) as Record<string, string[]> };
}

/** Reads the list of topic chunks; rejects when it is missing (a development server) or malformed. */
export async function fetchOfflinePacks(fetchFn: typeof fetch = fetch): Promise<OfflinePacks> {
  const response = await fetchFn(OFFLINE_PACKS_URL);
  if (!response.ok) throw new Error(`${OFFLINE_PACKS_URL} answered ${response.status}`);
  const json: unknown = await response.json();
  if (!isPacksListing(json)) throw new Error(`${OFFLINE_PACKS_URL} is not a list of topic chunks`);
  return expandPacks(json);
}

/**
 * The list of topic chunks, when this browser can download papers: it has service workers and
 * Cache Storage, and the build wrote the list (a development server does not). Otherwise null.
 */
export async function offlinePacksHere(): Promise<OfflinePacks | null> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator) || typeof caches === 'undefined') return null;
  try {
    return await fetchOfflinePacks();
  } catch {
    return null;
  }
}

/** The ids of a course's topics, in course order. */
export function courseTopicIds(courseId: CourseId): string[] {
  const course = courseById(courseId);
  return course ? topicsOf(course).map((t) => t.id) : [];
}

/** Every chunk and page URL of the given topics, each once. A topic with no entry has all its code in the app shell. */
export function paperUrls(packs: OfflinePacks, topicIds: readonly string[]): string[] {
  return [...new Set(topicIds.flatMap((id) => (Object.hasOwn(packs.topics, id) ? (packs.topics[id] ?? []) : [])))];
}

/** True when every URL is in the device's caches (saved by a download or by opening the topic). */
export async function allSaved(urls: readonly string[], cacheStorage: Pick<CacheStorage, 'match'> = caches): Promise<boolean> {
  const hits = await Promise.all(urls.map((url) => cacheStorage.match(url, { ignoreSearch: true, ignoreVary: true })));
  return hits.every((hit) => hit !== undefined);
}

/** The course ids of the papers the worker recorded as downloaded; none when there is no record. */
export async function savedPapers(cacheStorage: Pick<CacheStorage, 'match'> = caches): Promise<string[]> {
  try {
    const record = await cacheStorage.match(PAPERS_RECORD_URL);
    const papers: unknown = record ? ((await record.json()) as { papers?: unknown }).papers : [];
    return Array.isArray(papers) ? papers.filter((p): p is string => typeof p === 'string') : [];
  } catch {
    return [];
  }
}

/**
 * Asks the service worker to save `urls`, the files of `paper` (a CACHE_URLS message answered on a
 * MessageChannel), reporting its progress. The worker records the paper once every file is saved. Resolves with the URLs it could not save; rejects when it stays silent
 * for `idleMs` (stopped by the browser, say).
 */
export function downloadFiles(
  worker: Pick<ServiceWorker, 'postMessage'>,
  paper: CourseId,
  urls: readonly string[],
  onProgress: (progress: DownloadProgress) => void,
  idleMs: number = CONFIG.downloadIdleTimeoutMs,
): Promise<string[]> {
  return new Promise((resolve, reject) => {
    const channel = new MessageChannel();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const finish = () => {
      clearTimeout(timer);
      channel.port1.close();
    };
    const waitForWorker = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        finish();
        reject(new Error('The service worker stopped answering during the download'));
      }, idleMs);
    };
    channel.port1.onmessage = (event: MessageEvent<WorkerReply | null>) => {
      const reply = event.data;
      if (reply?.type === 'CACHE_PROGRESS') {
        waitForWorker();
        onProgress({ done: reply.done, total: reply.total });
      } else if (reply?.type === 'CACHE_DONE') {
        finish();
        resolve(reply.failed.filter((u): u is string => typeof u === 'string'));
      }
    };
    waitForWorker();
    worker.postMessage({ type: 'CACHE_URLS', urls: [...urls], paper }, [channel.port2]);
  });
}
