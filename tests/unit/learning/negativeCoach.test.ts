import { describe, expect, it } from 'vitest';
import { CONFIG } from '@/learning/config';
import type { MockQuestionResult, MockResult, MockState } from '@/learning/mockState';
import { BREAK_EVEN, coachAdvice, coachPool, guessValue } from '@/learning/negativeCoach';

/** A result whose questions are `rows`, with every figure but `perQuestion` left empty (the coach reads only that). */
function resultOf(rows: Partial<MockQuestionResult>[]): MockResult {
  const perQuestion = rows.map((r, i) => ({
    questionId: `q${i}`,
    correct: null,
    option: null,
    msSpent: 0,
    marked: false,
    topicId: 'Q05',
    chapterId: 'A4',
    ...r,
  }));
  return { right: 0, wrong: 0, skipped: 0, net: 0, byChapter: [], byTopic: [], perQuestion, unavailable: [] };
}

/** `answered` marked answers of which `right` are right. */
const marked = (answered: number, right: number): Partial<MockQuestionResult>[] =>
  Array.from({ length: answered }, (_, i) => ({ marked: true, option: 'a', correct: i < right }));

describe('the break-even rule', () => {
  it('is 20%: a not-sure answer with four options and −¼ marking gains on average only above it', () => {
    expect(BREAK_EVEN).toBe(0.2);
    expect(guessValue(0.2)).toBeCloseTo(0, 12);
    expect(guessValue(0.25)).toBeCloseTo(0.0625, 12);
    expect(guessValue(0.1)).toBeCloseTo(-0.125, 12);
    expect(guessValue(1)).toBe(1);
    expect(guessValue(0)).toBe(-0.25);
    expect(coachAdvice([]).breakEven).toBe(0.2);
  });
});

describe('coachAdvice', () => {
  it('12 marked answers with 2 right: skip more, and they cost half a mark', () => {
    const advice = coachAdvice([resultOf(marked(12, 2))]);
    expect(advice).toMatchObject({ markedAnswered: 12, markedRight: 2, advice: 'skip-more', breakEven: 0.2 });
    expect(advice.markedAccuracy).toBeCloseTo(0.167, 3);
    expect(advice.netGainFromMarked).toBe(2 - 10 * 0.25);
    expect(advice.netGainFromMarked).toBe(-0.5);
  });

  it('12 marked answers with 4 right: keep guessing', () => {
    expect(coachAdvice([resultOf(marked(12, 4))])).toMatchObject({ advice: 'keep-guessing', markedRight: 4, netGainFromMarked: 2 });
  });

  it('exactly at break-even is keep guessing (the table: at least 0.2)', () => {
    expect(coachAdvice([resultOf(marked(10, 2))])).toMatchObject({ advice: 'keep-guessing', markedAccuracy: 0.2, netGainFromMarked: 0 });
  });

  it('6 marked answers are not enough to tell', () => {
    expect(coachAdvice([resultOf(marked(6, 0))])).toMatchObject({ advice: 'not-enough-data', markedAnswered: 6 });
    expect(CONFIG.mock.coach.minMarked).toBe(10);
  });

  it('counts only marked questions that were answered; nothing marked has no accuracy', () => {
    const advice = coachAdvice([resultOf([{ marked: true }, { marked: false, option: 'b', correct: false }, { marked: true, option: 'c', correct: true }])]);
    expect(advice).toMatchObject({ markedAnswered: 1, markedRight: 1, markedAccuracy: 1, netGainFromMarked: 1, advice: 'not-enough-data' });
    expect(coachAdvice([resultOf([{ option: 'a', correct: true }])])).toMatchObject({ markedAnswered: 0, markedAccuracy: null, netGainFromMarked: 0 });
  });

  it('pools the first 5 results it is given (the newest first) and leaves out the rest', () => {
    const five = Array.from({ length: CONFIG.mock.coach.papers }, () => resultOf(marked(2, 1)));
    const pooled = coachAdvice([...five, resultOf(marked(20, 0))]);
    expect(CONFIG.mock.coach.papers).toBe(5);
    expect(pooled).toMatchObject({ markedAnswered: 10, markedRight: 5, advice: 'keep-guessing' });
  });
});

/** A mock of `courseId` started at `at`, handed in unless `open`. */
function mockOf(mockId: string, courseId: 'Q' | 'E', at: number, open = false): MockState {
  return {
    started: { mockId, kind: 'sprint', courseId, seed: mockId, questionIds: [], startedAt: at, deadline: at + 1000, isFull: false },
    answers: {},
    submitted: open ? null : { reason: 'submit', at: at + 500 },
    marks: {},
  };
}

describe('coachPool', () => {
  // Newest first, as mockStates gives them.
  const states = [
    mockOf('q-later', 'Q', 100),
    mockOf('e-now', 'E', 90),
    mockOf('q-1', 'Q', 80),
    mockOf('e-open', 'E', 75, true),
    mockOf('e-1', 'E', 70),
    mockOf('q-2', 'Q', 60),
    mockOf('e-2', 'E', 50),
    mockOf('e-3', 'E', 40),
    mockOf('e-4', 'E', 30),
    mockOf('e-5', 'E', 20),
  ];
  const ids = (ms: MockState[]) => ms.map((m) => m.started.mockId);

  it('a Paper 4 result pools only earlier handed-in Paper 4 papers, up to 4, newest first', () => {
    expect(ids(coachPool(states, states[1] as MockState))).toEqual(['e-1', 'e-2', 'e-3', 'e-4']);
  });

  it('a Paper 3 result ignores Paper 4 papers and papers started after it', () => {
    expect(ids(coachPool(states, states[2] as MockState))).toEqual(['q-2']);
    expect(ids(coachPool(states, states[0] as MockState))).toEqual(['q-1', 'q-2']);
  });

  it('pools nothing for a mock missing from the states, rather than every paper', () => {
    expect(coachPool(states, mockOf('q-elsewhere', 'Q', 110))).toEqual([]);
    expect(coachPool([], states[2] as MockState)).toEqual([]);
  });
});
