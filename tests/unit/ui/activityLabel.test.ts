import { describe, expect, it } from 'vitest';
import type { ActivityItem } from '@/learning/stats';
import { activityLabel } from '@/ui/progress/activityLabel';

const item = (levelId: string, over: Partial<ActivityItem> = {}): ActivityItem => ({
  at: 1,
  courseId: 'A',
  levelId,
  score: 7,
  max: 10,
  stars: 2,
  passed: true,
  ...over,
});

describe('activityLabel', () => {
  it('names a ladder level by its topic and level, with its stars', () => {
    expect(activityLabel(item('A06.L04'))).toEqual({
      title: 'Rectification of errors · First rectifying entries',
      result: '★★☆',
    });
    expect(activityLabel(item('A06.L04', { stars: 0 })).result).toBe('☆☆☆');
    expect(activityLabel(item('A06.L04', { stars: 3 })).result).toBe('★★★');
  });

  it('names a practice set over a paper by its mode and paper, with its score', () => {
    expect(activityLabel(item('practice:smart:Q', { courseId: 'Q', score: 8, max: 10 }))).toEqual({
      title: 'Smart practice · Quantitative Aptitude',
      result: '8 of 10',
    });
  });

  it('names a practice set over a topic by its mode and topic', () => {
    expect(activityLabel(item('practice:marathon:A09', { score: 12, max: 15 }))).toEqual({
      title: 'Marathon · Depreciation and amortisation',
      result: '12 of 15',
    });
    expect(activityLabel(item('practice:marathon:A09~neg')).title).toBe('Marathon · Depreciation and amortisation');
    expect(activityLabel(item('practice:concept:A09:c1')).title).toBe('Concept practice · Depreciation and amortisation');
    expect(activityLabel(item('practice:mission:A:2026-10-20')).title).toBe('Daily mission · Accounting');
    expect(activityLabel(item('practice:challenge:Q:2026-10-20')).title).toBe('Daily challenge · Quantitative Aptitude');
  });

  it('names a mock paper as the hub and the result do, over its paper, with its right answers and net mark', () => {
    const mock = (kind: 'full' | 'half' | 'sprint' | 'topic', topicId?: string, isFull = true) =>
      item('mock:m1', { courseId: 'Q', score: 60, max: 100, stars: 0, mock: { kind, ...(topicId ? { topicId } : {}), isFull, net: 55 } });
    expect(activityLabel(mock('full'))).toEqual({ title: 'Full paper · Quantitative Aptitude', result: '60 of 100 (net 55)' });
    expect(activityLabel({ ...mock('full', undefined, false), max: 40 }).title).toBe('Practice paper (40 questions) · Quantitative Aptitude');
    expect(activityLabel(mock('half')).title).toBe('Half paper · Quantitative Aptitude');
    expect(activityLabel(mock('sprint')).title).toBe('MCQ sprint · Quantitative Aptitude');
    expect(activityLabel(mock('topic', 'A09')).title).toBe('Topic test · Depreciation and amortisation');
    expect(activityLabel({ ...mock('sprint'), score: 3, max: 20, mock: { kind: 'sprint', isFull: false, net: 1.25 } }).result).toBe('3 of 20 (net 1.25)');
    // A negative net takes a real minus sign, and a mark keeps two places at most.
    expect(activityLabel({ ...mock('sprint'), score: 1, max: 20, mock: { kind: 'sprint', isFull: false, net: -1.5 } }).result).toBe('1 of 20 (net −1.5)');
  });

  it('falls back to the raw level id for ids it does not know', () => {
    expect(activityLabel(item('Z99.L01'))).toEqual({ title: 'Z99.L01', result: '★★☆' });
    expect(activityLabel(item('A06.L99')).title).toBe('A06.L99');
    expect(activityLabel(item('practice:juggling:A'))).toEqual({ title: 'practice:juggling:A', result: '7 of 10' });
    expect(activityLabel(item('practice:smart:Z99')).title).toBe('practice:smart:Z99');
  });
});
