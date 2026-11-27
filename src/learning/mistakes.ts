import type { CourseId, Response } from '@/content/types';
import type { MissTag, StoredEvent } from '@/storage/types';
import { conceptKey, topicOfAttempt } from './conceptKey';
import { countedEvents } from './mockLog';

/** A question answered wrong and not yet answered right in a later session. */
export interface OpenMistake {
  questionId: string;
  topicId: string;
  conceptKey: string;
  /** When the mistake was opened (a wrong answer while it was already open does not move it). */
  at: number;
  /** The latest wrong answer. */
  response: Response;
  /** The named mistake of the latest wrong answer, when it matched a known one. */
  feedback?: { mistake: string; why: string };
  /** Why it was missed, as the learner chose after the latest wrong answer; absent when not chosen. */
  tag?: MissTag;
}

export interface MistakeLog {
  /** The open mistakes, the one opened longest ago first. */
  open: OpenMistake[];
  /** How many times a mistake has been put right. It never goes down. */
  corrected: number;
}

interface QuestionState {
  open: OpenMistake | null;
  /** The session of the latest wrong answer: a right answer in that same session does not close the mistake. */
  sessionId: string;
}

/**
 * Walks the attempts among `events` (already in time order and limited to one course): a wrong
 * attempt opens a mistake on its question; a right attempt in a different session from the latest
 * wrong one closes it and counts as corrected; a right answer in the same session (an immediate
 * retry) leaves it open. A `mistake_tagged` event sets the tag of the question's open mistake (a new wrong
 * answer starts without one). Attempts whose topic cannot be told are left out. "Try a similar question"
 * answers are never stored, so they never open or close one.
 */
function walk(events: readonly StoredEvent[]): { byQuestion: Map<string, QuestionState>; corrected: number } {
  const byQuestion = new Map<string, QuestionState>();
  let corrected = 0;
  for (const e of events) {
    if (e.type === 'mistake_tagged') {
      // The latest tag wins; one for a question with no open mistake is ignored.
      const t = (e as StoredEvent<'mistake_tagged'>).payload;
      const state = byQuestion.get(t.questionId);
      if (state?.open) byQuestion.set(t.questionId, { ...state, open: { ...state.open, tag: t.tag } });
      continue;
    }
    if (e.type !== 'attempt') continue;
    const a = (e as StoredEvent<'attempt'>).payload;
    const topicId = topicOfAttempt(a);
    if (topicId === null) continue;
    const state = byQuestion.get(a.questionId);
    if (!a.result.correct) {
      const mistake: OpenMistake = {
        questionId: a.questionId,
        topicId,
        conceptKey: conceptKey(topicId, a.conceptId),
        at: state?.open?.at ?? e.at,
        response: a.response,
        ...(a.result.feedback ? { feedback: a.result.feedback } : {}),
      };
      byQuestion.set(a.questionId, { open: mistake, sessionId: a.sessionId });
    } else if (state?.open && a.sessionId !== state.sessionId) {
      byQuestion.set(a.questionId, { open: null, sessionId: state.sessionId });
      corrected += 1;
    }
  }
  return { byQuestion, corrected };
}

/** The open mistakes and the corrected count of `events` (in time order, one course); see `walk`. */
export function deriveMistakes(events: readonly StoredEvent[]): MistakeLog {
  const { byQuestion, corrected } = walk(events);
  const open = [...byQuestion.values()].flatMap((s) => (s.open ? [s.open] : []));
  open.sort((x, y) => x.at - y.at || (x.questionId < y.questionId ? -1 : x.questionId > y.questionId ? 1 : 0));
  return { open, corrected };
}

/**
 * The course's events in time order (Array.sort is stable, so same-time events keep log order), without
 * a mock's repeated hand-in (see countedEvents).
 */
function courseInOrder(events: readonly StoredEvent[], courseId: CourseId): StoredEvent[] {
  return countedEvents(events).filter((e) => e.courseId === courseId).sort((x, y) => x.at - y.at);
}

/** The course's open mistakes, the one opened longest ago first. */
export function openMistakes(events: StoredEvent[], courseId: CourseId): OpenMistake[] {
  return deriveMistakes(courseInOrder(events, courseId)).open;
}

/** How many times a mistake in the course has been put right (answered right in a later session). */
export function correctedCount(events: StoredEvent[], courseId: CourseId): number {
  return deriveMistakes(courseInOrder(events, courseId)).corrected;
}

/**
 * True when a right answer to `questionId` in session `sessionId`, added after `events`, would put
 * a mistake right: the question has an open mistake whose latest wrong answer was in another session.
 */
export function fixesMistake(events: StoredEvent[], courseId: CourseId, attempt: { questionId: string; sessionId: string }): boolean {
  const own = courseInOrder(events, courseId).filter(
    (e) => e.type === 'attempt' && (e as StoredEvent<'attempt'>).payload.questionId === attempt.questionId,
  );
  const state = walk(own).byQuestion.get(attempt.questionId);
  return state?.open ? state.sessionId !== attempt.sessionId : false;
}

/** The topics of `open`, each once, in the order they first appear: the topics to load to show or review them. */
export function mistakeTopicIds(open: readonly Pick<OpenMistake, 'topicId'>[]): string[] {
  return [...new Set(open.map((m) => m.topicId))];
}

/** The Mistakes screen's filters: all, did not know the idea, slips (calculation, misread, careless, rushed), wrong rule. */
export type MistakeFilter = 'all' | 'concept' | 'slips' | 'rule';

export const MISS_TAG_LABELS: Record<MissTag, string> = {
  concept: 'Did not know the idea',
  rule: 'Wrong rule or formula',
  calculation: 'Calculation slip',
  misread: 'Misread the question',
  careless: 'Careless',
  rushed: 'Rushed',
};

const SLIPS: readonly MissTag[] = ['calculation', 'misread', 'careless', 'rushed'];

/** True when a mistake with `tag` (none when not chosen) belongs under `filter`. Untagged ones are only under 'all'. */
export function matchesFilter(tag: MissTag | undefined, filter: MistakeFilter): boolean {
  if (filter === 'all') return true;
  if (tag === undefined) return false;
  return filter === 'slips' ? SLIPS.includes(tag) : tag === filter;
}
