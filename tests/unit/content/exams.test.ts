import { describe, expect, it } from 'vitest';
import { CURRENT_EXAM, EXAM_SITTINGS, EXAMS, paperNumber, sittingCountdown } from '@/content/exams';

describe('exam registry', () => {
  it('lists Foundation, then Intermediate and Final', () => {
    expect(EXAMS.map((e) => e.id)).toEqual(['foundation', 'intermediate', 'final']);
  });

  it('has only Foundation live', () => {
    expect(EXAMS.filter((e) => e.status === 'live').map((e) => e.id)).toEqual(['foundation']);
    expect(EXAMS.find((e) => e.id === 'intermediate')).toMatchObject({ title: 'CA Intermediate', status: 'planned', papers: [] });
    expect(EXAMS.find((e) => e.id === 'final')).toMatchObject({ title: 'CA Final', status: 'planned', papers: [] });
  });

  it('makes Foundation, with its four papers, the current exam', () => {
    expect(CURRENT_EXAM.id).toBe('foundation');
    expect(CURRENT_EXAM.title).toBe('CA Foundation');
    expect(CURRENT_EXAM.papers).toEqual(['A', 'L', 'Q', 'E']);
  });

  it('numbers the papers in exam order', () => {
    expect(paperNumber('A')).toBe(1);
    expect(paperNumber('L')).toBe(2);
    expect(paperNumber('Q')).toBe(3);
    expect(paperNumber('E')).toBe(4);
  });
});

describe('exam sittings', () => {
  it('dates January 2027 and leaves May 2027 to be announced', () => {
    expect(EXAM_SITTINGS['jan-2027']).toEqual({ label: 'January 2027', firstPaper: '2027-01-03', lastPaper: '2027-01-09' });
    expect(EXAM_SITTINGS['may-2027']).toEqual({ label: 'May 2027', firstPaper: null, lastPaper: null });
  });

  it('counts the days to the first paper', () => {
    expect(sittingCountdown('jan-2027', '2026-10-20')).toEqual({ kind: 'days', days: 75 });
    expect(sittingCountdown('jan-2027', '2027-01-02')).toEqual({ kind: 'days', days: 1 });
  });

  it('is under way from the first paper to the last', () => {
    expect(sittingCountdown('jan-2027', '2027-01-03')).toEqual({ kind: 'now' });
    expect(sittingCountdown('jan-2027', '2027-01-08')).toEqual({ kind: 'now' });
    expect(sittingCountdown('jan-2027', '2027-01-09')).toEqual({ kind: 'now' });
  });

  it('is over after the last paper', () => {
    expect(sittingCountdown('jan-2027', '2027-01-10')).toEqual({ kind: 'over' });
  });

  it('is to be announced while the sitting has no dates', () => {
    expect(sittingCountdown('may-2027', '2026-10-20')).toEqual({ kind: 'tba' });
    expect(sittingCountdown('may-2027', '2027-06-30')).toEqual({ kind: 'tba' });
  });
});
