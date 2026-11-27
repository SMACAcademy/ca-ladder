import { describe, expect, it } from 'vitest';
import { BLUEPRINT } from '@/content/blueprint';
import { examWeight } from '@/content/examWeight';
import { syllabusOf } from '@/content/syllabus';
import type { CourseId } from '@/content/types';
import { CONFIG } from '@/learning/config';
import { conceptKey } from '@/learning/conceptKey';
import type { ConceptMastery } from '@/learning/mastery';
import { mockLevelId } from '@/learning/practiceId';
import type { Progress } from '@/learning/progress';
import { readiness, readinessStatus, type LiveTopic } from '@/learning/readiness';
import type { MockStartedPayload, StoredEvent } from '@/storage/types';

const L = 'learner-1';
const DAY = 86_400_000;
const NOW = Date.UTC(2026, 9, 25, 6, 0, 0);

function progressOf(conceptMastery: Record<string, ConceptMastery> = {}): Progress {
  return {
    xpTotal: 0,
    xpToday: 0,
    streak: 0,
    streakState: { current: 0, best: 0, freezes: 1, usedFreezeDays: [], repair: null },
    xpByDay: {},
    lastActiveDay: null,
    levels: {},
    openSession: null,
    conceptMastery,
    answeredCorrectly: {},
    cards: {},
    personalBests: {},
    openMistakes: [],
    mistakesCorrected: 0,
  };
}

/** Every syllabus topic of the paper as a fixture live topic with two concepts (ruling R2: no literal counts). */
const topicsOf = (courseId: CourseId): LiveTopic[] =>
  syllabusOf(courseId).map((t) => ({ id: t.id, concepts: [{ id: 'c1' }, { id: 'c2' }] }));

/** Progress with every concept of `topics` at `value` (0–100). */
function masteryAt(topics: readonly LiveTopic[], value: number): Progress {
  const entries = topics.flatMap((t) =>
    t.concepts.map((c) => {
      const key = conceptKey(t.id, c.id);
      return [key, { key, value, raw: value, attempts: 5, lastAt: 0, fading: false }] as const;
    }),
  );
  return progressOf(Object.fromEntries(entries));
}

/** A handed-in mock of `courseId` with `right` right and `wrong` wrong answers out of `outOf` questions. */
function handedInMock(
  courseId: 'Q' | 'E',
  at: number,
  { right, wrong, outOf, kind = 'full', mockId = `m-${at}` }: { right: number; wrong: number; outOf: number; kind?: MockStartedPayload['kind']; mockId?: string },
): StoredEvent[] {
  const questionIds = Array.from({ length: outOf }, (_, i) => `gen:${courseId}01.t:1:${i}`);
  const startedAt = at - 3_600_000;
  const started: StoredEvent<'mock_started'> = {
    learnerId: L,
    courseId,
    type: 'mock_started',
    at: startedAt,
    payload: { mockId, kind, courseId, seed: 's', questionIds, startedAt, deadline: startedAt + outOf * 72_000, isFull: kind === 'full' && outOf === 100 },
  };
  const submitted: StoredEvent<'mock_submitted'> = { learnerId: L, courseId, type: 'mock_submitted', at, payload: { mockId, reason: 'submit', at } };
  const attempts: StoredEvent<'attempt'>[] = Array.from({ length: right + wrong }, (_, i) => ({
    learnerId: L,
    courseId,
    type: 'attempt',
    at,
    payload: {
      sessionId: mockId,
      levelId: mockLevelId(mockId),
      questionId: questionIds[i] as string,
      templateId: `${courseId}01.t`,
      conceptId: 'c1',
      kind: 'mcq',
      difficulty: 'easy',
      response: { kind: 'mcq', option: 'a' },
      result: { correct: i < right, score: i < right ? 1 : 0, maxScore: 1 },
      hintsUsed: 0,
      ms: 1000,
    },
  }));
  return [started, submitted, ...attempts];
}

describe('readiness', () => {
  it('gives a band of 0–8 and below with no mastery', () => {
    for (const courseId of ['A', 'L', 'Q', 'E'] as const) {
      const r = readiness(courseId, progressOf(), topicsOf(courseId), [], NOW);
      expect(r).toMatchObject({ courseId, low: 0, high: CONFIG.readiness.halfWidth, status: 'below', lastMock: null });
      expect(r.coverage).toBeCloseTo(1, 10);
    }
  });

  it('gives 52–68 and on track with every topic live at mastery 60 (of 100)', () => {
    for (const courseId of ['A', 'L', 'Q', 'E'] as const) {
      const topics = topicsOf(courseId);
      const r = readiness(courseId, masteryAt(topics, 60), topics, [], NOW);
      expect(r).toMatchObject({ low: 52, high: 68, status: 'on-track' });
    }
  });

  it('weights Papers 3 and 4 by the blueprint chapter share and Papers 1 and 2 by exam weight', () => {
    // Only the first chapter of Paper 3 live, at 100: its share of the 100 questions.
    const first = BLUEPRINT.Q[0]!;
    const live = first.topicIds.map((id) => ({ id, concepts: [{ id: 'c1' }] }));
    const q = readiness('Q', masteryAt(live, 100), live, [], NOW);
    expect(q.coverage).toBeCloseTo(first.questions / 100, 10);
    expect(q.low).toBe(Math.max(0, first.questions - 8));
    expect(q.high).toBe(first.questions + 8);

    // One Paper 1 topic live at 100: its exam weight over the paper's total.
    const paper = syllabusOf('A');
    const total = paper.reduce((sum, t) => sum + examWeight(t.id), 0);
    const one = [{ id: paper[0]!.id, concepts: [{ id: 'c1' }] }];
    const a = readiness('A', masteryAt(one, 100), one, [], NOW);
    expect(a.coverage).toBeCloseTo(examWeight(paper[0]!.id) / total, 10);
  });

  it('shows the coverage share, and topics not live count 0 so they pull the band down', () => {
    // Live chapters of Paper 3 adding up to 30 of its 100 questions.
    type Chapter = (typeof BLUEPRINT.Q)[number];
    const pick = (from: readonly Chapter[], left: number): Chapter[] | null => {
      if (left === 0) return [];
      const [head, ...rest] = from;
      if (!head) return null;
      const withHead = head.questions <= left ? pick(rest, left - head.questions) : null;
      return withHead ? [head, ...withHead] : pick(rest, left);
    };
    const chapters = pick(BLUEPRINT.Q, 30);
    if (!chapters) throw new Error('no chapters of Paper 3 add up to 30 questions');
    const live = chapters.flatMap((c) => c.topicIds.map((id) => ({ id, concepts: [{ id: 'c1' }] })));
    // Mastery of 100 everywhere, live or not: only the live 30% counts.
    const all = topicsOf('Q');
    const r = readiness('Q', masteryAt(all, 100), live, [], NOW);
    expect(r.coverage).toBeCloseTo(0.3, 10);
    expect(r).toMatchObject({ low: 22, high: 38, status: 'below' });
    const full = readiness('Q', masteryAt(all, 100), all, [], NOW);
    expect(full).toMatchObject({ low: 92, high: 100, status: 'on-track' });
    expect(full.coverage).toBeCloseTo(1, 10);
  });

  it('blends a full or practice mock of the last 21 days into the centre: 60% mock, 40% projection', () => {
    const topics = topicsOf('Q');
    const progress = masteryAt(topics, 50);
    // Net 80 − 0.25 × 8 = 78 of 100: centre 0.6 × 78 + 0.4 × 50 = 66.8, rounded 67.
    const recent = handedInMock('Q', NOW - 20 * DAY, { right: 80, wrong: 8, outOf: 100 });
    const r = readiness('Q', progress, topics, recent, NOW);
    expect(r.lastMock).toEqual({ net: 78, outOf: 100, at: NOW - 20 * DAY });
    expect(r).toMatchObject({ low: 59, high: 75, status: 'on-track' });

    // A practice paper (a full paper over fewer chapters) counts by its own percentage: 30 of 60 is 50%.
    const practice = handedInMock('Q', NOW - DAY, { right: 30, wrong: 0, outOf: 60 });
    expect(readiness('Q', progress, topics, practice, NOW)).toMatchObject({ low: 42, high: 58, lastMock: { net: 30, outOf: 60 } });

    // Only the newest one counts.
    expect(readiness('Q', progress, topics, [...recent, ...practice], NOW).lastMock?.at).toBe(NOW - DAY);
  });

  it('leaves out a mock older than 21 days, half papers, sprints, topic tests, open mocks and other papers', () => {
    const topics = topicsOf('Q');
    const progress = masteryAt(topics, 50);
    const plain = { low: 42, high: 58, lastMock: null };
    expect(readiness('Q', progress, topics, handedInMock('Q', NOW - 21 * DAY - 1, { right: 100, wrong: 0, outOf: 100 }), NOW)).toMatchObject(plain);
    expect(readiness('Q', progress, topics, handedInMock('Q', NOW - 21 * DAY, { right: 100, wrong: 0, outOf: 100 }), NOW).lastMock).not.toBeNull();
    for (const kind of ['half', 'sprint', 'topic'] as const) {
      expect(readiness('Q', progress, topics, handedInMock('Q', NOW - DAY, { right: 20, wrong: 0, outOf: 20, kind }), NOW)).toMatchObject(plain);
    }
    const open = handedInMock('Q', NOW - DAY, { right: 0, wrong: 0, outOf: 100 }).filter((e) => e.type === 'mock_started');
    expect(readiness('Q', progress, topics, open, NOW)).toMatchObject(plain);
    expect(readiness('Q', progress, topics, handedInMock('E', NOW - DAY, { right: 100, wrong: 0, outOf: 100 }), NOW)).toMatchObject(plain);
  });

  it('counts a practice paper only from 30 questions: a tiny sample never takes 60% of the centre', () => {
    expect(CONFIG.readiness.minMockQuestions).toBe(30);
    const topics = topicsOf('Q');
    const progress = masteryAt(topics, 50);
    // 29 of 29 right would pull the centre to 0.6 × 100 + 0.4 × 50 = 80; under the minimum it is left out.
    const tiny = handedInMock('Q', NOW - DAY, { right: 29, wrong: 0, outOf: 29 });
    expect(readiness('Q', progress, topics, tiny, NOW)).toMatchObject({ low: 42, high: 58, lastMock: null });
    const enough = handedInMock('Q', NOW - DAY, { right: 30, wrong: 0, outOf: 30 });
    expect(readiness('Q', progress, topics, enough, NOW)).toMatchObject({ low: 72, high: 88, lastMock: { net: 30, outOf: 30 } });
    // A newer tiny paper does not hide an older one that counts.
    const older = handedInMock('Q', NOW - 3 * DAY, { right: 30, wrong: 0, outOf: 30 });
    expect(readiness('Q', progress, topics, [...older, ...tiny], NOW).lastMock?.at).toBe(NOW - 3 * DAY);
  });

  it('counts a live topic listed twice once', () => {
    const first = BLUEPRINT.Q[0]!;
    const live = first.topicIds.map((id) => ({ id, concepts: [{ id: 'c1' }] }));
    const once = readiness('Q', masteryAt(live, 100), live, [], NOW);
    const twice = readiness('Q', masteryAt(live, 100), [...live, ...live], [], NOW);
    expect(twice).toEqual(once);
    expect(twice.coverage).toBeCloseTo(first.questions / 100, 10);
  });

  it('floors a negative mock percentage at 0 for the blend, keeping the net as it is', () => {
    const topics = topicsOf('E');
    // Net 10 − 0.25 × 60 = −5: centre 0.6 × 0 + 0.4 × 50 = 20.
    const r = readiness('E', masteryAt(topics, 50), topics, handedInMock('E', NOW - DAY, { right: 10, wrong: 60, outOf: 100 }), NOW);
    expect(r.lastMock?.net).toBe(-5);
    expect(r).toMatchObject({ low: 12, high: 28, status: 'below' });
  });

  it('counts a repeated hand-in once', () => {
    const topics = topicsOf('Q');
    const once = handedInMock('Q', NOW - DAY, { right: 80, wrong: 0, outOf: 100, mockId: 'm1' });
    const again = handedInMock('Q', NOW - DAY, { right: 80, wrong: 0, outOf: 100, mockId: 'm1' }).slice(1);
    expect(readiness('Q', masteryAt(topics, 50), topics, [...once, ...again], NOW).lastMock?.net).toBe(80);
  });

  it('pins the status boundaries at exactly 40', () => {
    expect(readinessStatus(39, 40 + 7)).toBe('borderline');
    expect(readinessStatus(40, 56)).toBe('on-track');
    expect(readinessStatus(23, 39)).toBe('below');
    expect(readinessStatus(24, 40)).toBe('borderline');
    // Through the projection: Paper 3 fully live at mastery 48 is 40–56, at 47 is 39–55, at 32 is 24–40, at 31 is 23–39.
    const topics = topicsOf('Q');
    expect(readiness('Q', masteryAt(topics, 48), topics, [], NOW)).toMatchObject({ low: 40, status: 'on-track' });
    expect(readiness('Q', masteryAt(topics, 47), topics, [], NOW)).toMatchObject({ low: 39, status: 'borderline' });
    expect(readiness('Q', masteryAt(topics, 32), topics, [], NOW)).toMatchObject({ high: 40, status: 'borderline' });
    expect(readiness('Q', masteryAt(topics, 31), topics, [], NOW)).toMatchObject({ high: 39, status: 'below' });
  });

  it('ignores live topics of another paper', () => {
    const a = topicsOf('A');
    expect(readiness('Q', masteryAt(a, 100), a, [], NOW)).toMatchObject({ coverage: 0, low: 0, high: 8 });
  });
});
