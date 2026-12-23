import { describe, expect, it, vi } from 'vitest';
import type { CourseId } from '@/content/types';
import { dayKey, deriveProgress } from '@/learning/progress';
import type { StoredEvent } from '@/storage';
import { createProgressByCourse } from '@/ui/store/progressByCourse';

const NOW = Date.UTC(2026, 9, 19, 6, 0, 0);
const TZ = 'Asia/Kolkata';
const COURSES: CourseId[] = ['A', 'L', 'Q', 'E'];

let nextId = 0;
const event = <T extends StoredEvent['type']>(courseId: CourseId, type: T, payload: StoredEvent<T>['payload'], at = NOW - 1000): StoredEvent<T> => ({
  id: ++nextId,
  learnerId: 'u1',
  courseId,
  type,
  at,
  payload,
});

const xp = (courseId: CourseId, amount: number, at?: number) => event(courseId, 'xp', { amount, reason: 'answer' }, at);
const attempt = (courseId: CourseId, topicId: string, correct: boolean) =>
  event(courseId, 'attempt', {
    sessionId: 's1',
    levelId: `${topicId}.L03`,
    questionId: `q${nextId}`,
    templateId: `${topicId}.t`,
    topicId,
    conceptId: 'c1',
    kind: 'mcq',
    difficulty: 'easy',
    response: { kind: 'mcq', option: 'a' },
    result: { correct, score: correct ? 1 : 0, maxScore: 1 },
    hintsUsed: 0,
    ms: 1000,
  });

/** Counts the courses each derive call was made for. */
function spied() {
  const derive = vi.fn(deriveProgress);
  const calledFor = () => derive.mock.calls.map((c) => c[2]?.courseId);
  return { derive, calledFor, progressOf: createProgressByCourse(derive) };
}

describe('createProgressByCourse', () => {
  const events = [attempt('A', 'A09', true), xp('A', 10), attempt('Q', 'Q05', false), xp('Q', 5), attempt('Q', 'Q05', true)];

  it('gives each paper the progress that deriving from all the events gives', () => {
    const { progressOf } = spied();
    const got = progressOf('u1', events, NOW, TZ);
    for (const courseId of COURSES) expect(got[courseId]).toEqual(deriveProgress(events, NOW, { courseId, tz: TZ }));
    // xp and the streak belong to the learner, not to a paper.
    expect(got.L.xpTotal).toBe(15);
    expect(got.A.xpToday).toBe(15);
  });

  it('derives a paper only from its own events, and the papers without any once between them', () => {
    const { derive, progressOf } = spied();
    const got = progressOf('u1', events, NOW, TZ);
    // A and Q have events; the other sixteen papers share one derivation.
    expect(derive).toHaveBeenCalledTimes(3);
    expect(got.R).toBe(got.L);
    const byCourse = new Map(derive.mock.calls.map((c) => [c[2]?.courseId, c[0]]));
    const attemptsIn = (c: CourseId) => (byCourse.get(c) ?? []).filter((e) => e.type === 'attempt').map((e) => e.courseId);
    expect(attemptsIn('A')).toEqual(['A']);
    expect(attemptsIn('Q')).toEqual(['Q', 'Q']);
    expect(attemptsIn('L')).toEqual([]);
  });

  it('switching to another paper does not re-derive the unchanged ones', () => {
    const { derive, progressOf } = spied();
    const first = progressOf('u1', events, NOW, TZ);
    derive.mockClear();
    // A new snapshot with the same log (what a paper switch reads): a new array, a later read time.
    const second = progressOf('u1', [...events], NOW + 5000, TZ);
    expect(derive).not.toHaveBeenCalled();
    for (const courseId of COURSES) expect(second[courseId]).toBe(first[courseId]);
  });

  it('re-derives only the paper whose events changed', () => {
    const { derive, calledFor, progressOf } = spied();
    const first = progressOf('u1', events, NOW, TZ);
    derive.mockClear();
    // An answer from long ago: it cannot change a streak repair, so the other papers are not derived again.
    const more = [...events, { ...attempt('A', 'A09', true), at: NOW - 30 * 86_400_000 }];
    const next = progressOf('u1', more, NOW + 1000, TZ);
    expect(calledFor()).toEqual(['A']);
    expect(next.A).not.toBe(first.A);
    expect(next.A.conceptMastery['A09:c1']?.attempts).toBe(2);
    for (const courseId of ['L', 'Q', 'E'] as const) expect(next[courseId]).toBe(first[courseId]);
  });

  it('a paper’s first event gives it a progress of its own', () => {
    const { progressOf } = spied();
    const first = progressOf('u1', events, NOW, TZ);
    const next = progressOf('u1', [...events, attempt('R', 'R05', true)], NOW + 1000, TZ);
    expect(next.R).not.toBe(next.L);
    expect(next.R.conceptMastery['R05:c1']?.attempts).toBe(1);
    expect(first.R.conceptMastery).toEqual({});
    for (const courseId of ['L', 'R', 'I'] as const) expect(next[courseId].xpToday).toBe(15);
  });

  it('xp and results earned in another paper still reach every paper', () => {
    const { calledFor, derive, progressOf } = spied();
    progressOf('u1', events, NOW, TZ);
    derive.mockClear();
    const next = progressOf('u1', [...events, xp('Q', 20)], NOW + 1000, TZ);
    expect(calledFor().sort()).toEqual(['A', 'L', 'Q']);
    expect(next.A.xpToday).toBe(35);
  });

  it('an answer given today in one paper reaches the other papers (it counts towards a repair)', () => {
    const { calledFor, derive, progressOf } = spied();
    progressOf('u1', events, NOW, TZ);
    derive.mockClear();
    const next = progressOf('u1', [...events, attempt('A', 'A09', true)], NOW + 1000, TZ);
    expect(calledFor().sort()).toEqual(['A', 'L', 'Q']);
    expect(next.L.xpToday).toBe(15);
  });

  it('answers in another paper repair the streak in this one (real derivation)', () => {
    const DAY = 86_400_000;
    const lost = [9, 8, 7].map((n) => xp('A', 10, NOW - n * DAY));
    const base = [...lost, xp('A', 10)];
    const { progressOf } = { progressOf: createProgressByCourse() };
    const before = progressOf('u1', base, NOW, TZ);
    expect(before.A.streak).toBe(1);
    expect(before.A.streakState.repair).toMatchObject({ length: 3, answersToday: 0 });
    const answers = Array.from({ length: 15 }, () => attempt('L', 'L01', true));
    const after = progressOf('u1', [...base, ...answers], NOW + 1000, TZ);
    expect(after.A.streak).toBe(4);
    expect(after.A.streakState.repair).toBeNull();
    // The paper that answered sees the same repair, and a fresh derivation agrees.
    expect(after.L.streak).toBe(4);
    expect(after.A).toEqual(deriveProgress([...base, ...answers].filter((e) => e.courseId === 'A' || e.type === 'xp'), NOW + 1000, { courseId: 'A', tz: TZ, foreignAnswers: { [dayKey(NOW, TZ)]: 15 } }));
  });

  it('starts again for another learner, another day or another timezone', () => {
    const { derive, progressOf } = spied();
    progressOf('u1', events, NOW, TZ);
    derive.mockClear();
    progressOf('u2', events, NOW, TZ);
    expect(derive).toHaveBeenCalledTimes(3);
    derive.mockClear();
    progressOf('u2', events, NOW + 24 * 3_600_000, TZ);
    expect(derive).toHaveBeenCalledTimes(3);
    derive.mockClear();
    progressOf('u2', events, NOW + 24 * 3_600_000, 'UTC');
    expect(derive).toHaveBeenCalledTimes(3);
  });

  it('derives every time when events have no ids', () => {
    const { derive, progressOf } = spied();
    const unnumbered = events.map((e) => {
      const copy = { ...e };
      delete copy.id;
      return copy;
    });
    progressOf('u1', unnumbered, NOW, TZ);
    progressOf('u1', unnumbered, NOW, TZ);
    expect(derive).toHaveBeenCalledTimes(6);
  });
});

describe('createProgressByCourse across local midnight', () => {
  it('derives again when the learner’s day changes inside the same UTC hour', () => {
    const { derive, progressOf } = spied();
    const KOLKATA = 'Asia/Kolkata'; // UTC+5:30: local midnight is 18:30 UTC, in the middle of an hour
    const evening = Date.UTC(2026, 9, 19, 18, 10); // 23:40 on 19 October
    const justAfter = Date.UTC(2026, 9, 19, 18, 35); // 00:05 on 20 October
    const log = [xp('A', 10, evening - 60_000), attempt('A', 'A09', true)];
    const before = progressOf('u1', log, evening, KOLKATA);
    expect(before.A.xpToday).toBe(10);
    derive.mockClear();
    // Same events, same UTC hour: only the learner's day differs.
    const after = progressOf('u1', log, justAfter, KOLKATA);
    expect(derive).toHaveBeenCalledTimes(2);
    expect(after.A.xpToday).toBe(0);
    // A read a little later on the same local day uses the stored result.
    derive.mockClear();
    progressOf('u1', log, justAfter + 60_000, KOLKATA);
    expect(derive).not.toHaveBeenCalled();
  });
});
