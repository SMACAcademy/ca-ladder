import type { Question } from '@/content/types';
import { conceptKey } from '@/learning/conceptKey';
import type { MarathonAnswer } from '@/learning/marathon';
import type { SessionAttempt } from './session';

/**
 * The answers of a run so far, as the marathon engine wants them, read from the recorded attempts:
 * `correct` is the recorded result (a late answer recorded as a timeout is not right), and a skip or
 * timeout is `unanswered`. Attempts on questions not in `questions` are left out.
 */
export function marathonAnswers(
  attempts: readonly Pick<SessionAttempt, 'questionId' | 'response' | 'result'>[],
  questions: readonly Question[],
): MarathonAnswer[] {
  const byId = new Map(questions.map((q) => [q.id, q]));
  return attempts.flatMap((a) => {
    const q = byId.get(a.questionId);
    if (!q) return [];
    const unanswered = a.response.kind === 'skip' || a.response.kind === 'timeout';
    return [{ questionId: q.id, conceptKey: conceptKey(q.topicId, q.conceptId), correct: a.result.correct, unanswered }];
  });
}
