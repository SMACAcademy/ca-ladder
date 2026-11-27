import type { CourseId } from '@/content/types';
import type { Learner, Store, StoredEvent } from '@/storage';

export interface NewLearner {
  nickname: string;
  courseId: CourseId;
  dailyGoalXp: Learner['dailyGoalXp'];
  avatar?: number;
}

/** Number of avatar colours in the theme. */
export const AVATAR_COUNT = 6;

/** Creates a learner and makes it the active one on this device. */
export async function createAndActivateLearner(store: Store, input: NewLearner): Promise<Learner> {
  const avatar = input.avatar ?? (await store.listLearners()).length % AVATAR_COUNT;
  const learner = await store.createLearner({
    nickname: input.nickname,
    courseId: input.courseId,
    dailyGoalXp: input.dailyGoalXp,
    avatar,
  });
  await store.setSettings({ activeLearnerId: learner.id });
  return learner;
}

export async function activateLearner(store: Store, learnerId: string): Promise<void> {
  await store.setSettings({ activeLearnerId: learnerId });
}

/** After a restore that kept this device's settings: makes the oldest learner active when none is. */
export async function activateFirstLearnerIfNone(store: Store): Promise<void> {
  const settings = await store.getSettings();
  if (settings.activeLearnerId !== null) return;
  const [first] = await store.listLearners();
  if (first) await store.setSettings({ activeLearnerId: first.id });
}

/**
 * Changes the learner's course and records the switch in the event log. The course switched from
 * is read from storage, so a screen still showing an older copy of the learner records it rightly.
 */
export async function switchCourse(store: Store, learner: Learner, courseId: CourseId): Promise<void> {
  const from = (await store.listLearners()).find((l) => l.id === learner.id)?.courseId ?? learner.courseId;
  if (from === courseId) return;
  await store.updateLearner(learner.id, { courseId });
  const event: StoredEvent<'course_switched'> = {
    learnerId: learner.id,
    courseId,
    type: 'course_switched',
    at: Date.now(),
    payload: { from, to: courseId },
  };
  await store.appendEvents([event]);
}

/** Runs course switches one after another, so quick taps each start from the course the one before wrote. */
export function serialSwitcher(store: Store): (learner: Learner, courseId: CourseId) => Promise<void> {
  let tail: Promise<unknown> = Promise.resolve();
  return (learner, courseId) => {
    const next = tail.then(() => switchCourse(store, learner, courseId));
    tail = next.catch(() => undefined);
    return next;
  };
}

/**
 * Removes all of the learner's events except `learner_created`, in one storage transaction;
 * the learner row, other learners and the settings stay. Nothing is read and written back, so
 * a write made meanwhile (for another learner, or a setting) is never lost.
 */
export async function resetProgress(store: Store, learnerId: string): Promise<void> {
  await store.deleteEventsFor(learnerId, ['learner_created']);
}

/**
 * Deletes the learner and its events (storage clears `activeLearnerId` if it pointed there),
 * then makes the oldest remaining learner active when none is. Returns the active learner.
 */
export async function deleteLearnerAndClear(store: Store, learnerId: string): Promise<Learner | null> {
  await store.deleteLearner(learnerId);
  const [settings, learners] = await Promise.all([store.getSettings(), store.listLearners()]);
  const active = learners.find((l) => l.id === settings.activeLearnerId);
  if (active) return active;
  const next = learners[0] ?? null;
  if (next) await store.setSettings({ activeLearnerId: next.id });
  return next;
}
