import { describe, expect, it } from 'vitest';
import type { MockQuestionResult, MockResult } from '@/learning/mockState';
import { chapterTimes, markText, paperSeconds, partMarks, weakestChapters } from '@/ui/mock/resultFigures';

type Row = Pick<MockQuestionResult, 'topicId' | 'chapterId'> & { ok: boolean | null; s?: number };

/** A result built the way `mockResult` builds one, from rows in paper order. */
function resultOf(rows: Row[]): MockResult {
  const perQuestion: MockQuestionResult[] = rows.map((r, i) => ({
    questionId: `q${i}`,
    correct: r.ok,
    option: r.ok === null ? null : 'a',
    msSpent: (r.s ?? 0) * 1000,
    marked: false,
    topicId: r.topicId,
    chapterId: r.chapterId,
  }));
  const tally = (rs: MockQuestionResult[]) => {
    const right = rs.filter((r) => r.correct === true).length;
    const wrong = rs.filter((r) => r.correct === false).length;
    return { right, wrong, skipped: rs.length - right - wrong, net: right - wrong / 4 };
  };
  const keys = (k: 'chapterId' | 'topicId') => [...new Set(perQuestion.map((r) => r[k]))];
  return {
    ...tally(perQuestion),
    byChapter: keys('chapterId').map((chapterId) => ({ chapterId, ...tally(perQuestion.filter((r) => r.chapterId === chapterId)) })),
    byTopic: keys('topicId').map((topicId) => ({ topicId, ...tally(perQuestion.filter((r) => r.topicId === topicId)) })),
    perQuestion,
    unavailable: [],
  };
}

const R = (topicId: string, chapterId: string, ok: boolean | null, s?: number): Row => ({ topicId, chapterId, ok, ...(s === undefined ? {} : { s }) });

describe('result figures', () => {
  const result = resultOf([
    R('Q05', 'A4', true, 30),
    R('Q06', 'A4', false, 40),
    R('Q05', 'A4', true, 50),
    R('Q19', 'C1', false, 100),
    R('Q19', 'C1', null, 90),
    R('Q20', 'C2', true, 60),
    R('Q22', 'C3', null, 80),
  ]);

  it('groups Paper 3 by part, with a part with no questions shown empty, and Paper 4 not at all', () => {
    const parts = partMarks('Q', result);
    expect(parts?.map((p) => p.part)).toEqual(['A', 'B', 'C']);
    expect(parts?.[0]?.marks).toEqual({ right: 2, wrong: 1, skipped: 0, net: 1.75, questions: 3 });
    expect(parts?.[1]).toEqual({ part: 'B', marks: null, chapters: [] });
    expect(parts?.[2]?.chapters.map((c) => c.chapterId)).toEqual(['C1', 'C2', 'C3']);
    expect(partMarks('E', result)).toBeNull();
  });

  it('picks the weakest chapters that lost marks, each with its weakest topic', () => {
    expect(weakestChapters(result)).toEqual([
      { chapterId: 'C1', topicId: 'Q19' },
      { chapterId: 'C3', topicId: 'Q22' },
      { chapterId: 'A4', topicId: 'Q06' },
    ]);
    expect(weakestChapters(resultOf([R('Q05', 'A4', true)]))).toEqual([]);
  });

  it('averages seconds over visited questions only, and says a chapter with none was not reached', () => {
    const times = chapterTimes(resultOf([R('Q05', 'A4', true, 60), R('Q05', 'A4', null, 0), R('Q19', 'C1', null)]));
    expect(times).toEqual([
      { chapterId: 'A4', questions: 2, seconds: 60, slow: false },
      { chapterId: 'C1', questions: 1, seconds: null, slow: false },
    ]);
    expect(paperSeconds(resultOf([R('Q05', 'A4', null)]).perQuestion)).toBeNull();
    expect(paperSeconds(resultOf([R('Q05', 'A4', true, 30), R('Q19', 'C1', null), R('Q20', 'C2', true, 90)]).perQuestion)).toBe(60);
  });

  it('flags no chapter when every one is within the 72 s pace, however slow it is among them', () => {
    expect(chapterTimes(result).map((r) => r.slow)).toEqual([false, true, false, true]);
    const within = chapterTimes(resultOf([R('Q05', 'A4', true, 72), R('Q19', 'C1', true, 50), R('Q20', 'C2', true, 10)]));
    expect(within.every((r) => !r.slow)).toBe(true);
  });

  it('flags the one chapter over the pace, even in a paper of one chapter', () => {
    expect(chapterTimes(resultOf([R('Q05', 'A4', true, 90)]))[0]?.slow).toBe(true);
    expect(chapterTimes(resultOf([R('Q05', 'A4', true, 73), R('Q19', 'C1', true, 60), R('Q20', 'C2', true, 30)])).map((r) => r.slow)).toEqual([
      true,
      false,
      false,
    ]);
  });

  it('flags only the two slowest of three chapters over the pace, ties to the earlier', () => {
    const three = chapterTimes(resultOf([R('Q05', 'A4', true, 80), R('Q19', 'C1', true, 100), R('Q20', 'C2', true, 90), R('Q22', 'C3', true, 30)]));
    expect(three.map((r) => [r.chapterId, r.slow])).toEqual([
      ['A4', false],
      ['C1', true],
      ['C2', true],
      ['C3', false],
    ]);
    const tied = chapterTimes(resultOf([R('Q05', 'A4', true, 90), R('Q19', 'C1', true, 90), R('Q20', 'C2', true, 90)]));
    expect(tied.map((r) => r.slow)).toEqual([true, true, false]);
  });

  it('writes marks with a true minus sign, to two places', () => {
    expect(markText(11)).toBe('11');
    expect(markText(-1.5)).toBe('−1.5');
    expect(markText(18.4000001)).toBe('18.4');
  });
});
