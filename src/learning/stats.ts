import { COURSE_IDS, type CourseId } from '@/content/types';
import type { StoredEvent } from '@/storage/types';
import { CONFIG } from './config';
import type { MockKind } from './mock';
import { countedEvents } from './mockLog';
import { netMark } from './mockState';
import { paperTotals } from './paperMarks';
import { isMockLevel, isPracticeLevel, mockLevelId } from './practiceId';
import { dayKey } from './progress';

/** Questions answered in one paper and how many were right. */
export interface PaperStats {
  answered: number;
  correct: number;
  /** `correct / answered`, or null before anything is answered. */
  accuracy: number | null;
}

/**
 * One run: a ladder level from its `level_result`, a practice session from its attempts (stars 0), or a
 * handed-in mock paper (stars 0; `score` its right answers of `max` questions).
 */
export interface ActivityItem {
  at: number;
  courseId: CourseId;
  levelId: string;
  score: number;
  max: number;
  stars: 0 | 1 | 2 | 3;
  passed: boolean;
  /** Only on a mock paper: what it was and its net mark. */
  mock?: { kind: MockKind; topicId?: string; isFull: boolean; net: number; /** On a paper with written answers: how many are still to be marked. */ toMark?: number };
}

/** Read-only figures for the learner's progress page, derived from the event log. */
export interface LearnerStats {
  answered: number;
  correct: number;
  accuracy: number | null;
  byPaper: Record<CourseId, PaperStats>;
  /** Every ladder level result and practice session, newest first. */
  activity: ActivityItem[];
  /** XP earned on each local day ('YYYY-MM-DD'), over all time. */
  xpByDay: Record<string, number>;
}

const accuracyOf = (correct: number, answered: number): number | null => (answered === 0 ? null : correct / answered);

/** A practice set's share of right answers at which it counts as passed in recent activity. */
const PRACTICE_PASS_SHARE = 0.5;

/**
 * The learner's answers and accuracy (from `attempt` events, right when `result.correct`) per paper
 * by each event's `courseId`, with totals that are the sum of the papers; recent activity; and XP per
 * local day in `tz`. Only `learnerId`'s events count, over the papers of every exam. Recent activity is
 * each ladder level's `level_result` plus one item per practice session, built from its attempts
 * (practice sets write no level result), plus one item per handed-in mock paper, at its hand-in, from
 * its attempts. Read-only: nothing here changes scoring, XP or streaks.
 */
export function deriveStats(events: readonly StoredEvent[], learnerId: string, tz?: string): LearnerStats {
  const papers = COURSE_IDS;
  const counts = new Map(papers.map((id) => [id, { answered: 0, correct: 0 }]));
  const activity: ActivityItem[] = [];
  const practice = new Map<string, ActivityItem>();
  const resultSessions = new Set<string>();
  const mocks = new Map<string, StoredEvent<'mock_started'>>();
  const mockSubmittedAt = new Map<string, number>();
  const mockMarks = new Map<string, { right: number; wrong: number }>();
  const xpByDay: Record<string, number> = {};

  // A mock's repeated hand-in counts nothing (see countedEvents).
  for (const e of countedEvents(events)) {
    const paper = counts.get(e.courseId);
    if (e.learnerId !== learnerId || !paper) continue;
    if (e.type === 'attempt') {
      const { sessionId, levelId, result } = (e as StoredEvent<'attempt'>).payload;
      paper.answered += 1;
      if (result.correct) paper.correct += 1;
      if (isMockLevel(levelId)) {
        const marks = mockMarks.get(sessionId) ?? { right: 0, wrong: 0 };
        if (result.correct) marks.right += 1;
        else marks.wrong += 1;
        mockMarks.set(sessionId, marks);
        continue;
      }
      if (!isPracticeLevel(levelId)) continue;
      const item = practice.get(sessionId) ?? { at: e.at, courseId: e.courseId, levelId, score: 0, max: 0, stars: 0, passed: false };
      item.at = Math.max(item.at, e.at);
      item.max += 1;
      if (result.correct) item.score += 1;
      item.passed = item.score / item.max >= PRACTICE_PASS_SHARE;
      practice.set(sessionId, item);
    } else if (e.type === 'level_result') {
      const { sessionId, levelId, score, max, stars, passed } = (e as StoredEvent<'level_result'>).payload;
      resultSessions.add(sessionId);
      activity.push({ at: e.at, courseId: e.courseId, levelId, score, max, stars, passed });
    } else if (e.type === 'mock_started') {
      const started = e as StoredEvent<'mock_started'>;
      if (!mocks.has(started.payload.mockId)) mocks.set(started.payload.mockId, started);
    } else if (e.type === 'mock_submitted') {
      const { mockId, at } = (e as StoredEvent<'mock_submitted'>).payload;
      if (!mockSubmittedAt.has(mockId)) mockSubmittedAt.set(mockId, at);
    } else if (e.type === 'xp') {
      const day = dayKey(e.at, tz);
      if (day) xpByDay[day] = (xpByDay[day] ?? 0) + (e as StoredEvent<'xp'>).payload.amount;
    }
  }

  // A session with a level result is shown by that result alone.
  for (const [sessionId, item] of practice) {
    if (!resultSessions.has(sessionId)) activity.push(item);
  }
  const totals = paperTotals(events);
  for (const [mockId, started] of mocks) {
    const at = mockSubmittedAt.get(mockId);
    if (at === undefined) continue;
    const { kind, topicId, questionIds, isFull } = started.payload;
    const written = totals.get(mockId);
    if (written) {
      const { score, outOf, toMark } = written;
      activity.push({
        at,
        courseId: started.courseId,
        levelId: mockLevelId(mockId),
        score,
        max: outOf,
        stars: 0,
        passed: kind === 'full' && toMark === 0 && score >= CONFIG.mock.passShare * outOf,
        mock: { kind, ...(topicId !== undefined ? { topicId } : {}), isFull, net: score, toMark },
      });
      continue;
    }
    const { right, wrong } = mockMarks.get(mockId) ?? { right: 0, wrong: 0 };
    const net = netMark(right, wrong);
    activity.push({
      at,
      courseId: started.courseId,
      levelId: mockLevelId(mockId),
      score: right,
      max: questionIds.length,
      stars: 0,
      // Only a full or practice paper has a pass line (as on its result). Its out-of here is all its
      // questions, as for readiness: a question changed since the paper was set is not known without
      // loading topic code (see the M3 rulings' known gap).
      passed: kind === 'full' && net >= CONFIG.mock.passShare * questionIds.length,
      mock: { kind, ...(topicId !== undefined ? { topicId } : {}), isFull, net },
    });
  }
  // Newest first; the sort is stable, so items at the same moment keep a fixed order (later-added first).
  activity.reverse().sort((a, b) => b.at - a.at);

  const byPaper = Object.fromEntries(
    papers.map((id) => {
      const c = counts.get(id) ?? { answered: 0, correct: 0 };
      return [id, { ...c, accuracy: accuracyOf(c.correct, c.answered) }];
    }),
  ) as Record<CourseId, PaperStats>;
  const answered = papers.reduce((sum, id) => sum + byPaper[id].answered, 0);
  const correct = papers.reduce((sum, id) => sum + byPaper[id].correct, 0);

  return { answered, correct, accuracy: accuracyOf(correct, answered), byPaper, activity, xpByDay };
}
