import { useSyncExternalStore } from 'react';
import { paperNumber } from '@/content/exams';
import { unpackOutline } from '@/content/outlineWire';
import type { CourseId, Outline } from '@/content/types';
import { withBase } from '@/ui/basePath';

export type OutlineCourse = Outline['courses'][number];
export type OutlineTopic = OutlineCourse['units'][number]['topics'][number];

/**
 * Where the app serves the outline from: one static file (public/outline.2.json), saved by the service
 * worker. The number goes up when the file's form changes: while an update waits, an older worker can
 * answer this page, and it must not hand over its file of the older form.
 */
export const OUTLINE_URL = withBase('/outline.2.json');

const EMPTY: Outline = { generatedAt: '', courses: [] };

// The outline is fetched once and kept here, so no route chunk has to carry a copy of it.
let loaded: Outline | null = null;
let pending: Promise<Outline> | null = null;
const listeners = new Set<() => void>();

// Whether the last request failed: kept here so a failure that lands before any screen is mounted is still shown.
let failed = false;

function publish(next: Outline | null): void {
  loaded = next;
  for (const listener of listeners) listener();
}

function setFailed(next: boolean): void {
  if (failed === next) return;
  failed = next;
  for (const listener of listeners) listener();
}

/** Fetches the outline once; every caller shares the same request, and a failed one is tried again on the next call. */
export function loadOutline(fetcher: typeof fetch = fetch): Promise<Outline> {
  if (loaded) return Promise.resolve(loaded);
  if (!pending) setFailed(false);
  pending ??= fetcher(OUTLINE_URL)
    .then((res) => {
      if (!res.ok) throw new Error(`The topic outline could not be loaded (${res.status}).`);
      return res.json();
    })
    .then((data: unknown) => {
      const outline = unpackOutline(data);
      publish(outline);
      return outline;
    })
    .catch((error: unknown) => {
      setFailed(true);
      throw error;
    })
    .finally(() => {
      pending = null;
    });
  return pending;
}

/** Starts the load ahead of the screen that needs it (the app frame does this while the store opens). */
export function startOutlineLoad(): void {
  loadOutline().catch(() => undefined);
}

/** True once the last request failed, until the next one starts; re-renders the component when that changes. */
export function useOutlineFailed(): boolean {
  return useSyncExternalStore(subscribe, () => failed, () => failed);
}

/** Puts an outline in place without a request (unit tests). `null` forgets it. */
export function setOutline(next: Outline | null): void {
  pending = null;
  failed = false;
  publish(next);
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

/** The outline once it has loaded, `null` before; re-renders the component when it arrives. */
export function useOutline(): Outline | null {
  return useSyncExternalStore(subscribe, () => loaded, () => loaded);
}

/**
 * The loaded outline, or an empty one before it has loaded, so helpers answer "not found" rather than fail.
 * The app frame (OutlineGate) renders screens only once it has loaded.
 */
export function getOutline(): Outline {
  return loaded ?? EMPTY;
}

export function courseById(id: CourseId): OutlineCourse | undefined {
  return getOutline().courses.find((c) => c.id === id);
}

export function courseTitle(id: CourseId): string {
  return courseById(id)?.title ?? id;
}

/** "Paper 1 · Accounting": the line above the top bar's title on pages tied to a paper. */
export function paperLine(id: CourseId): string {
  return `Paper ${paperNumber(id)} · ${courseTitle(id)}`;
}

/** Every topic of the course in unit order, then topic order. */
export function topicsOf(course: OutlineCourse): OutlineTopic[] {
  return course.units.flatMap((u) => u.topics);
}

export function topicById(id: string): OutlineTopic | undefined {
  for (const course of getOutline().courses) {
    for (const unit of course.units) {
      const topic = unit.topics.find((t) => t.id === id);
      if (topic) return topic;
    }
  }
  return undefined;
}

/** The course a topic belongs to. */
export function courseOfTopic(topicId: string): OutlineCourse | undefined {
  return getOutline().courses.find((c) => c.units.some((u) => u.topics.some((t) => t.id === topicId)));
}
