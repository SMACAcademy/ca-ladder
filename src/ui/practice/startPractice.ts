import type { SessionPlan } from '@/learning/ladder';
import { deriveProgress, type Progress } from '@/learning/progress';
import { nextAttemptNo } from '@/play/resume';
import { createSession, type SessionState } from '@/play/session';
import type { Learner, Store } from '@/storage';

/**
 * The plan, made from the stored log, has no questions: there is nothing to practise just now
 * (e.g. every mistake was put right after the screen's progress was read). Nothing is written.
 */
export class NothingToPractiseError extends Error {
  constructor(levelId: string) {
    super(`Practice '${levelId}' has no questions to serve`);
    this.name = 'NothingToPractiseError';
  }
}

/** Builds a practice set's plan from the learner's progress and the seed for this run. */
export type PracticePlanner = (progress: Progress, seed: string) => SessionPlan;

/**
 * Opens a new run of a practice set; practice sets are never resumed. The progress and the run
 * number are read from the stored log, not the screen's snapshot: right after a run ends
 * ("Practise again") the snapshot may not hold its answers yet, and the new run must still get a
 * fresh id and fresh seeds. The seed (and session id) is `learnerId:levelId:n`, never one already
 * used. `session_started` is written before the first question is shown. Throws
 * NothingToPractiseError (writing nothing) when the plan has no questions.
 */
export async function startPractice(
  store: Store,
  learner: Pick<Learner, 'id' | 'courseId'>,
  levelId: string,
  planner: PracticePlanner,
  now = Date.now(),
): Promise<SessionState> {
  const events = await store.eventsFor(learner.id, { courseId: learner.courseId });
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const progress = deriveProgress(events, now, { courseId: learner.courseId, tz });
  const plan = planner(progress, `${learner.id}:${levelId}:${nextAttemptNo(events, learner.id, levelId)}`);
  if (plan.levelId !== levelId) throw new Error(`Practice plan is for '${plan.levelId}', not '${levelId}'`);
  if (plan.questions.length === 0) throw new NothingToPractiseError(levelId);
  await store.appendEvents([
    {
      learnerId: learner.id,
      courseId: learner.courseId,
      type: 'session_started',
      at: now,
      payload: { sessionId: plan.sessionId, levelId, seed: plan.seed, questionIds: plan.questions.map((q) => q.id) },
    },
  ]);
  return createSession(plan, false, now);
}
