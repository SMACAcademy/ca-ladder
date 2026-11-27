import { dailyBonusDue, dailyBonusReason, type DailyBonusReason } from '@/learning/daily';
import { fixesMistake } from '@/learning/mistakes';
import { dayKey } from '@/learning/progress';
import { dayReadStart } from '@/play/resume';
import { eventsForAttempt, eventsForCompletion, type SessionState } from '@/play/session';
import type { EventPayload, Learner, Store, StoredEvent } from '@/storage';
import { appendWithBonus } from './batchWriter';

/**
 * Whether the screen's progress shows an open mistake on the question. Only then is the stored log
 * read to decide the mistake-fixed xp (the stored log stays the authority), so a right answer with
 * no open mistake costs no extra read. Left out, the log is read for every right answer.
 */
export type MayFixMistake = (questionId: string) => boolean;

export interface SessionWriter {
  /**
   * Writes whatever of the session is not stored yet: each attempt in order (with its xp and, when
   * it reaches the daily goal, the bonus), then the level result once the session is done and every
   * attempt is stored. `current` is read again after each write, so attempts made meanwhile are
   * picked up. Resolves true when everything is stored, false when a write failed (nothing after it
   * is tried; call again to retry from the failed write). A call made while another runs waits for
   * it, then runs. `mayFixMistake` (see its type) saves the stored-log read for most right answers.
   */
  flush(current: () => SessionState, mayFixMistake?: MayFixMistake): Promise<boolean>;
  /** Attempts stored so far. */
  readonly saved: number;
  /** The level result is stored. */
  readonly completed: boolean;
  /** Xp written beyond the per-answer xp: daily goal bonus, pass bonus, daily mission and challenge bonus and mistakes put right. */
  readonly bonusXp: number;
}

function xpIn(events: StoredEvent[], only?: EventPayload['xp']['reason']): number {
  return events.reduce((sum, e) => {
    if (e.type !== 'xp') return sum;
    const { amount, reason } = (e as StoredEvent<'xp'>).payload;
    return only === undefined || reason === only ? sum + amount : sum;
  }, 0);
}

export function createSessionWriter({
  store,
  learner,
  alreadyPassed,
  resumed,
  tz = Intl.DateTimeFormat().resolvedOptions().timeZone,
}: {
  store: Store;
  learner: Learner;
  alreadyPassed: boolean;
  /** Attempts already stored when the session was resumed. */
  resumed: number;
  tz?: string;
}): SessionWriter {
  let saved = resumed;
  let completed = false;
  let bonusXp = 0;
  let queue: Promise<boolean> | null = null;

  /**
   * The daily bonus the session may be paid: the one its level carries, when the stored log (read now, as
   * for a mistake put right) shows none paid for the paper on the day of the session's last answer.
   * Nothing for a session with no answer. Whether the marks are enough is for `eventsForCompletion`.
   */
  async function dailyBonusToPay(s: SessionState): Promise<DailyBonusReason | undefined> {
    const reason = dailyBonusReason(s.plan.levelId);
    const last = s.attempts[s.attempts.length - 1];
    if (!reason || !last) return undefined;
    const events = await store.eventsFor(learner.id, { courseId: learner.courseId, since: dayReadStart(last.at) });
    return dailyBonusDue(events, learner.courseId, reason, dayKey(last.at, tz), tz) ? reason : undefined;
  }

  async function run(current: () => SessionState, mayFixMistake: MayFixMistake): Promise<boolean> {
    try {
      for (;;) {
        const s = current();
        const attempt = s.attempts[saved];
        if (attempt) {
          // Read just before the write that goes with it, so a mistake put right earns its xp exactly once:
          // the attempt and that xp are written together, and the next right answer finds the mistake closed.
          // Known limitation: two tabs answering the same open mistake at once, or the device clock moving
          // back between the two answers, can award this xp twice; the corrected count (derived from the
          // attempts) stays right.
          const fixes =
            attempt.result.correct &&
            mayFixMistake(attempt.questionId) &&
            fixesMistake(await store.eventsFor(learner.id, { courseId: learner.courseId }), learner.courseId, {
              questionId: attempt.questionId,
              sessionId: s.plan.sessionId,
            });
          const events = eventsForAttempt(s, learner, saved, { fixesMistake: fixes });
          const extra = await appendWithBonus(store, learner, events, attempt.at, tz);
          bonusXp += xpIn(events, 'mistake_fixed') + extra;
          saved += 1;
          continue;
        }
        if (s.phase === 'done' && !completed) {
          const events = eventsForCompletion(s, learner, alreadyPassed, { dailyBonus: await dailyBonusToPay(s) });
          const extra = events.length > 0 ? await appendWithBonus(store, learner, events, events[0]?.at ?? Date.now(), tz) : 0;
          completed = true;
          bonusXp += xpIn(events) + extra;
          continue;
        }
        return true;
      }
    } catch (error) {
      console.error('Could not save progress on this device.', error);
      return false;
    }
  }

  return {
    flush(current, mayFixMistake = () => true) {
      // Queue behind any write in progress, so writes never overlap and a late call is never lost.
      const next = (queue ?? Promise.resolve(true)).then(() => run(current, mayFixMistake));
      queue = next;
      return next;
    },
    get saved() {
      return saved;
    },
    get completed() {
      return completed;
    },
    get bonusXp() {
      return bonusXp;
    },
  };
}
