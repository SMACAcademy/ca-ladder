import { readFileSync } from 'node:fs';
import { expect, type Locator, type Page } from '@playwright/test';
import type { CourseId } from '../../src/content/types';

/** Ids of the topics with a pack in `courseId`, in syllabus order, from the generated outline. */
export function outlineTopicIds(courseId: string): string[] {
  const outline = JSON.parse(readFileSync('src/generated/outline.json', 'utf8')) as {
    courses: { id: string; units: { topics: { id: string }[] }[] }[];
  };
  return (outline.courses.find((c) => c.id === courseId)?.units ?? []).flatMap((u) => u.topics.map((t) => t.id));
}

/** A topic's summary, from the generated outline. The app gets it from the topic's own page, not from /outline.2.json. */
export function topicSummary(topicId: string): string {
  const outline = JSON.parse(readFileSync('src/generated/outline.json', 'utf8')) as {
    courses: { units: { topics: { id: string; summary: string }[] }[] }[];
  };
  const topic = outline.courses.flatMap((c) => c.units.flatMap((u) => u.topics)).find((t) => t.id === topicId);
  if (!topic) throw new Error(`No topic ${topicId} in the outline`);
  return topic.summary;
}

/**
 * The first topic with a pack in `courseId` and its first level, from the generated outline. A new learner's
 * "Next step" starts here, and it moves as earlier syllabus topics are written.
 */
export function firstTopicOf(courseId: string): { id: string; title: string; level: { id: string; title: string } } {
  const outline = JSON.parse(readFileSync('src/generated/outline.json', 'utf8')) as {
    courses: { id: string; units: { topics: { id: string; title: string; levels: { id: string; title: string }[] }[] }[] }[];
  };
  const topic = outline.courses.find((c) => c.id === courseId)?.units.flatMap((u) => u.topics)[0];
  const level = topic?.levels[0];
  if (!topic || !level) throw new Error(`no topic with a pack in ${courseId}`);
  return { id: topic.id, title: topic.title, level: { id: level.id, title: level.title } };
}

export const STORAGE_WARNING =
  'Progress will not be saved on this device after you close the app. Export a backup from Settings.';

/**
 * Fills the first-run form and waits for the home screen. A first visit to Home lands on the landing page first,
 * whose "Start climbing" leads to the form.
 */
export async function createLearner(page: Page, nickname = 'Asha', course = 'Accounting'): Promise<void> {
  await expect(page).toHaveURL(/\/(welcome|learners)\/$/);
  if (/\/welcome\/$/.test(page.url())) await page.getByRole('link', { name: 'Start climbing' }).first().click();
  await expect(page).toHaveURL(/\/learners\/$/);
  await page.getByLabel('Nickname').fill(nickname);
  await page.getByLabel('Paper').selectOption({ label: course });
  await page.getByRole('radio', { name: '50 XP' }).check();
  await page.getByRole('button', { name: 'Create learner' }).click();
  await expect(page).toHaveURL(/^https?:\/\/[^/]+\/$/);
  await expect(page.getByRole('heading', { level: 1, name: greeting(nickname) })).toBeVisible();
}

/** A fixture for `window.__fl.seedLearner` (test mode only); see src/test/seed.ts. */
export interface Fixture {
  nickname?: string;
  courseId?: CourseId;
  dailyGoalXp?: 20 | 50 | 100 | 200;
  events?: { type: string; payload: unknown; at?: number; courseId?: CourseId }[];
  settings?: Record<string, unknown>;
}

type Bridge = { __fl?: { seedLearner: (fixture: Fixture) => Promise<string>; failNextWrite: () => void } };

/** Opens the app, waits for the test bridge and seeds an active learner. */
export async function seedLearner(page: Page, fixture: Fixture = {}): Promise<void> {
  await page.goto('/learners/');
  await page.waitForFunction(() => Boolean((window as unknown as Bridge).__fl));
  await page.evaluate((f) => (window as unknown as Required<Bridge>).__fl.seedLearner(f), fixture);
}

/** Test mode only: the next backup restore fails while writing, as if the device refused the write. */
export async function failNextWrite(page: Page): Promise<void> {
  await page.waitForFunction(() => Boolean((window as unknown as Bridge).__fl));
  await page.evaluate(() => (window as unknown as Required<Bridge>).__fl.failNextWrite());
}

/**
 * Noon on the local day `daysAgo` days before today, as a timestamp, for events seeded "N days ago": a
 * run that crosses midnight still puts each one on the day meant. Today's noon, before it comes, is now.
 */
export function atLocalNoon(daysAgo: number): number {
  const day = new Date();
  day.setDate(day.getDate() - daysAgo);
  day.setHours(12, 0, 0, 0);
  return Math.min(day.getTime(), Date.now());
}

/** A passed level_result event, for seeding (3 stars unless given). */
export function passed(levelId: string, stars: 1 | 2 | 3 = 3) {
  return {
    type: 'level_result',
    payload: { sessionId: `seed:${levelId}`, levelId, score: 1, max: 1, passed: true, stars, questionIds: [] },
  };
}

/** An unfinished run of a level holding exactly these questions, for seeding. */
export function openSession(levelId: string, questionIds: string[]) {
  return { type: 'session_started', payload: { sessionId: `seed-run:${levelId}`, levelId, seed: 'seed', questionIds } };
}

/**
 * The way back up from a deep page: its "Back to …" link (`link`) below 1024 px, and from 1024 px, where
 * that link is hidden, the breadcrumb named `crumb`.
 */
export function wayBack(page: Page, link: string, crumb: string): Locator {
  if ((page.viewportSize()?.width ?? 0) >= 1024) {
    return page.getByRole('navigation', { name: 'Breadcrumb' }).getByRole('link', { name: crumb, exact: true });
  }
  return page.getByRole('link', { name: link, exact: true });
}

/** The page is no wider than its viewport. */
export async function expectNoHorizontalScroll(page: Page): Promise<void> {
  const { scrollWidth, clientWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
}

/** Reads every row of one object store of the app's database. */
export function readStore<T>(page: Page, store: 'learners' | 'events'): Promise<T[]> {
  return page.evaluate(
    (name) =>
      new Promise<T[]>((resolve, reject) => {
        const open = indexedDB.open('foundation-ladder');
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const all = open.result.transaction(name).objectStore(name).getAll();
          all.onerror = () => reject(all.error);
          all.onsuccess = () => resolve(all.result as T[]);
        };
      }),
    store,
  );
}

/** True when the suite runs against the static export (`BASE=static`) rather than `next dev`. */
export const isStatic = process.env.BASE === 'static';

/** The four looks: each skin in light and dark, with the page background and the heading font it shows. */
export const COMBINATIONS = [
  { skin: 'quantmaster', theme: 'light', bg: '#f6f7fb', font: /inter/i },
  { skin: 'quantmaster', theme: 'dark', bg: '#0a0e1a', font: /inter/i },
  { skin: 'lumen', theme: 'light', bg: '#f4f6fb', font: /outfit/i },
  { skin: 'lumen', theme: 'dark', bg: '#070b17', font: /outfit/i },
] as const;

/** Saves the look through the app and waits for the copy the inline script reads. */
export async function saveLook(page: Page, skin: string, theme: string, fixture: Fixture = {}): Promise<void> {
  await seedLearner(page, { ...fixture, settings: { ...fixture.settings, skin, theme } });
  await page.waitForFunction(
    ([s, t]) => localStorage.getItem('fl-skin') === s && localStorage.getItem('fl-theme') === t,
    [skin, theme] as const,
  );
}

/** Home's heading for the learner: "Good morning, Asha" (or afternoon, or evening). */
export const greeting = (nickname = 'Asha'): RegExp => new RegExp(`^Good (morning|afternoon|evening), ${nickname}$`);

/**
 * A full paper of `courseId` handed in `daysAgo` days ago with `right` of its 100 questions right and
 * the rest skipped, as the hand-in writes it (the hand-in, then an attempt per answer). The attempts
 * name a topic outside the syllabus, so they move no topic's mastery: only the mock moves readiness.
 */
export function handedInFullMock(courseId: 'Q' | 'E', right: number, daysAgo = 1): NonNullable<Fixture['events']> {
  const mockId = `seed-mock-${courseId}`;
  const startedAt = Date.now() - daysAgo * 86_400_000;
  const at = startedAt + 3_600_000;
  const questionIds = Array.from({ length: 100 }, (_, i) => `gen:Z99.seed:1:${i}`);
  return [
    {
      type: 'mock_started',
      courseId,
      at: startedAt,
      payload: { mockId, kind: 'full', courseId, seed: 'seed', questionIds, startedAt, deadline: startedAt + 7_200_000, isFull: true },
    },
    { type: 'mock_submitted', courseId, at, payload: { mockId, reason: 'submit', at } },
    ...questionIds.slice(0, right).map((questionId) => ({
      type: 'attempt',
      courseId,
      at,
      payload: {
        sessionId: mockId,
        levelId: `mock:${mockId}`,
        questionId,
        templateId: 'Z99.seed',
        topicId: 'Z99',
        conceptId: 'c1',
        kind: 'mcq',
        difficulty: 'easy',
        response: { kind: 'mcq', option: 'a' },
        result: { correct: true, score: 1, maxScore: 1 },
        hintsUsed: 0,
        ms: 30_000,
      },
    })),
  ];
}
