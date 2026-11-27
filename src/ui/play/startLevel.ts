import type { LevelSpec } from '@/content/types';
import { planFromStored, planSession } from '@/learning/ladder';
import { loadTopic, type LoadedTopic } from '@/learning/load';
import { deriveProgress, type Progress } from '@/learning/progress';
import { attemptsOfSession, nextAttemptNo, resumableSession } from '@/play/resume';
import { createSession, type SessionState } from '@/play/session';
import type { Learner, Store, StoredEvent } from '@/storage';

export interface StartedLevel {
  state: SessionState;
  loaded: LoadedTopic;
  level: LevelSpec;
  /** Attempts already saved when the run was resumed (0 for a new run). */
  resumed: number;
  /** The level had been passed before this run (no pass bonus this time). */
  alreadyPassed: boolean;
}

/**
 * Opens a run of a question level. An unfinished run of the level is resumed: its questions are
 * rebuilt from the stored ids and its saved attempts restored. If any question can no longer be
 * built, that run is abandoned and a new one starts. A new run is planned and its
 * `session_started` written before the first question is shown.
 */
export async function startLevel(
  store: Store,
  learner: Learner,
  topicId: string,
  levelId: string,
  timerEnabled: boolean,
): Promise<StartedLevel> {
  const loaded = await loadTopic(topicId);
  const level = loaded.pack.ladder.find((l) => l.id === levelId);
  if (!level) throw new Error(`Level ${levelId} is not in topic ${topicId}`);

  const events = await store.eventsFor(learner.id, { courseId: learner.courseId });
  const alreadyPassed = events.some(
    (e) => e.type === 'level_result' && (e as StoredEvent<'level_result'>).payload.levelId === levelId && (e as StoredEvent<'level_result'>).payload.passed,
  );
  const now = Date.now();
  const common = { learnerId: learner.id, courseId: learner.courseId, at: now };
  const before: StoredEvent[] = [];

  const open = resumableSession(events, levelId);
  if (open) {
    const { plan: stored, missing } = planFromStored(loaded.pack, loaded.templates, level, open);
    if (missing.length === 0 && stored.questions.length > 0) {
      const attempts = attemptsOfSession(events, open.sessionId);
      const state = createSession(stored, timerEnabled, now, attempts);
      return { state, loaded, level, resumed: attempts.length, alreadyPassed };
    }
    before.push({ ...common, type: 'session_abandoned', payload: { sessionId: open.sessionId } });
  }

  const plan = planSession(loaded.pack, loaded.templates, level, learner.id, nextAttemptNo(events, learner.id, levelId));
  await store.appendEvents([
    ...before,
    {
      ...common,
      type: 'session_started',
      payload: { sessionId: plan.sessionId, levelId, seed: plan.seed, questionIds: plan.questions.map((q) => q.id) },
    },
  ]);
  return { state: createSession(plan, timerEnabled, now), loaded, level, resumed: 0, alreadyPassed };
}

export interface ReadingStart {
  /** This run's id: `learnerId:levelId:n`, never one already used for the level. */
  sessionId: string;
  /** The level had been passed before this run (no pass bonus this time). */
  alreadyPassed: boolean;
  /** Each card's progress when the run opened. */
  cardsBefore: Progress['cards'];
}

/**
 * Fixes a lesson or cards run from the stored log, not the screen's snapshot: right after a run
 * finishes ("Read it again") the snapshot may not include its result yet, and a second run must
 * still get a fresh id and must not earn the pass bonus again.
 */
export async function startReadingRun(
  store: Store,
  learner: Pick<Learner, 'id' | 'courseId'>,
  levelId: string,
  now = Date.now(),
): Promise<ReadingStart> {
  const events = await store.eventsFor(learner.id, { courseId: learner.courseId });
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const progress = deriveProgress(events, now, { courseId: learner.courseId, tz });
  return {
    sessionId: `${learner.id}:${levelId}:${nextAttemptNo(events, learner.id, levelId)}`,
    alreadyPassed: progress.levels[levelId]?.passed === true,
    cardsBefore: { ...progress.cards },
  };
}
