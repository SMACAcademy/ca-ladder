import type { CourseId } from '@/content/types';
import type { DeviceSettings, EventPayload, EventType, Learner, Store, StoredEvent } from '@/storage';
import { createAndActivateLearner } from '@/ui/store/actions';

/** One event to seed; learner and course are filled in, `at` defaults to now (kept in order). */
export type SeedEvent = {
  [T in EventType]: { type: T; payload: EventPayload[T]; at?: number; courseId?: CourseId };
}[EventType];

export interface SeedFixture {
  nickname?: string;
  courseId?: CourseId;
  dailyGoalXp?: Learner['dailyGoalXp'];
  events?: SeedEvent[];
  settings?: Partial<DeviceSettings>;
}

/**
 * Test mode only (end-to-end tests reach states through it): creates a learner, makes it active,
 * appends the given events and applies the settings. Returns the new learner's id.
 */
export async function seedLearner(store: Store, fixture: SeedFixture = {}): Promise<string> {
  const learner = await createAndActivateLearner(store, {
    nickname: fixture.nickname ?? 'Asha',
    courseId: fixture.courseId ?? 'A',
    dailyGoalXp: fixture.dailyGoalXp ?? 50,
  });
  const now = Date.now();
  const events: StoredEvent[] = (fixture.events ?? []).map((e, i) => ({
    learnerId: learner.id,
    courseId: e.courseId ?? learner.courseId,
    type: e.type,
    at: e.at ?? now - (fixture.events?.length ?? 0) + i,
    payload: e.payload,
  }));
  await store.appendEvents(events);
  if (fixture.settings) await store.setSettings(fixture.settings);
  return learner.id;
}
