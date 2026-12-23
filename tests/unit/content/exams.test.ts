import { describe, expect, it } from 'vitest';
import { EXAM_SITTINGS, examOf, EXAMS, paperNumber, sittingCountdown, sittingsOf } from '@/content/exams';
import { COURSE_IDS } from '@/content/types';

describe('exam registry', () => {
  it('lists Foundation, then Intermediate and Final', () => {
    expect(EXAMS.map((e) => e.id)).toEqual(['foundation', 'intermediate', 'final']);
    expect(EXAMS.map((e) => e.title)).toEqual(['CA Foundation', 'CA Intermediate', 'CA Final']);
  });

  it('puts every paper in one exam, in the order of the papers', () => {
    expect(EXAMS.flatMap((e) => e.papers)).toEqual([...COURSE_IDS]);
    expect(EXAMS.map((e) => e.groups.length)).toEqual([1, 2, 2]);
  });

  it('finds the exam of a paper', () => {
    expect(examOf('Q').id).toBe('foundation');
    expect(examOf('G').id).toBe('intermediate');
    expect(examOf('I').id).toBe('final');
  });

  it('numbers the papers as they are printed', () => {
    const numbers = (i: 0 | 1 | 2) => EXAMS[i].papers.map(paperNumber);
    expect(numbers(0)).toEqual(['1', '2', '3', '4']);
    expect(numbers(1)).toEqual(['1', '2', '3A', '3B', '4', '5', '6A', '6B']);
    expect(numbers(2)).toEqual(['1', '2', '3', '4', '5', '6']);
  });
});

describe('exam sittings', () => {
  it('offers each exam only the sittings it is held at', () => {
    expect(sittingsOf('foundation')).toEqual(['jan-2027', 'may-2027', 'sep-2027']);
    expect(sittingsOf('intermediate')).toEqual(['jan-2027', 'may-2027', 'sep-2027']);
    expect(sittingsOf('final')).toEqual(['may-2027', 'nov-2027']);
  });

  it('has the first paper before the last in every dated sitting', () => {
    for (const { exams } of Object.values(EXAM_SITTINGS)) {
      for (const dates of Object.values(exams)) if (dates) expect(dates.firstPaper < dates.lastPaper).toBe(true);
    }
  });

  it('counts the days to the first paper', () => {
    expect(sittingCountdown('jan-2027', 'foundation', '2026-10-20')).toEqual({ kind: 'days', days: 75 });
    expect(sittingCountdown('jan-2027', 'intermediate', '2026-10-20')).toEqual({ kind: 'days', days: 74 });
    expect(sittingCountdown('jan-2027', 'foundation', '2027-01-02')).toEqual({ kind: 'days', days: 1 });
  });

  it('is under way from the first paper to the last', () => {
    for (const day of ['2027-01-03', '2027-01-08', '2027-01-09']) expect(sittingCountdown('jan-2027', 'foundation', day)).toEqual({ kind: 'now' });
  });

  it('is over after the last paper', () => {
    expect(sittingCountdown('jan-2027', 'foundation', '2027-01-10')).toEqual({ kind: 'over' });
  });

  it('is to be announced while the sitting has no dates, and not held when the exam has none', () => {
    expect(sittingCountdown('sep-2027', 'foundation', '2026-10-20')).toEqual({ kind: 'tba' });
    expect(sittingCountdown('jan-2027', 'final', '2026-10-20')).toEqual({ kind: 'not-held' });
  });
});
