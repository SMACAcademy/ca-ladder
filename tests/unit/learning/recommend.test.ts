import { describe, expect, it } from 'vitest';
import type { Progress } from '@/learning/progress';
import { CONFIG } from '@/learning/config';
import { recommendNext, type LadderPlace } from '@/learning/recommend';

const mistakes = (n: number): Pick<Progress, 'openMistakes'> => ({
  openMistakes: Array.from({ length: n }, (_, i) => ({
    questionId: `q${i}`,
    topicId: 'A09',
    conceptKey: 'A09:c1',
    at: i,
    response: { kind: 'tf', value: true },
  })),
});
const level: LadderPlace = { kind: 'next', levelId: 'A09.L02', levelTitle: 'Lesson: two', topicTitle: 'Depreciation' };
const base = { progress: mistakes(0), place: level, startedTopic: true, cardsDue: 0, daily: { mission: 'done' as const } };

describe('recommendNext', () => {
  it('open session comes first', () => {
    const place: LadderPlace = { kind: 'resume', levelId: 'A09.L03', levelTitle: 'Practice', topicTitle: 'Depreciation' };
    const step = recommendNext({ ...base, place, progress: mistakes(9), cardsDue: 9, daily: { mission: 'todo' } });
    expect(step).toEqual({ kind: 'resume', levelId: 'A09.L03', title: 'Practice' });
  });

  it('mistakes outrank cards', () => {
    const n = CONFIG.recommend.mistakes;
    expect(recommendNext({ ...base, progress: mistakes(n), cardsDue: 20 })).toEqual({ kind: 'mistakes', count: n });
    expect(recommendNext({ ...base, progress: mistakes(n - 1), cardsDue: 20 })).toEqual({ kind: 'cards', count: 20 });
  });

  it('cards need the configured number due', () => {
    expect(recommendNext({ ...base, cardsDue: CONFIG.recommend.dueCards - 1 }).kind).toBe('level');
    expect(recommendNext({ ...base, cardsDue: CONFIG.recommend.dueCards }).kind).toBe('cards');
  });

  it('a new learner gets the first level', () => {
    const place: LadderPlace = { kind: 'start', levelId: 'A01.L01', levelTitle: 'Lesson: one', topicTitle: 'First' };
    expect(recommendNext({ ...base, place, startedTopic: false, daily: { mission: 'todo' } })).toEqual({
      kind: 'level',
      levelId: 'A01.L01',
      topicTitle: 'First',
      levelTitle: 'Lesson: one',
    });
  });

  it('mission before the next level once a topic is started', () => {
    expect(recommendNext({ ...base, daily: { mission: 'todo' } })).toEqual({ kind: 'mission' });
    expect(recommendNext({ ...base, daily: { mission: 'done' } }).kind).toBe('level');
  });

  it('smart practice when every level is passed', () => {
    const place: LadderPlace = { kind: 'review', levelId: 'A01.L01', levelTitle: 'Lesson: one', topicTitle: 'First' };
    expect(recommendNext({ ...base, place })).toEqual({ kind: 'smart' });
    expect(recommendNext({ ...base, place: null })).toEqual({ kind: 'smart' });
  });

  it('mistakes outrank an open mission', () => {
    const n = CONFIG.recommend.mistakes;
    expect(recommendNext({ ...base, progress: mistakes(n), daily: { mission: 'todo' } })).toEqual({ kind: 'mistakes', count: n });
  });

  it('a level, not the mission, while no topic is started', () => {
    expect(recommendNext({ ...base, startedTopic: false, daily: { mission: 'todo' } }).kind).toBe('level');
  });
});
