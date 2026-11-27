import { describe, expect, it } from 'vitest';
import type { Outline } from '@/content/types';
import type { LevelProgress, OpenSession, Progress } from '@/learning/progress';
import { continueTarget } from '@/ui/home/continueTarget';

type Course = Outline['courses'][number];

function topic(id: string, levels: number) {
  return {
    id,
    title: `Topic ${id}`,
    summary: 's',
    order: 1,
    levels: Array.from({ length: levels }, (_, i) => ({
      id: `${id}.L${String(i + 1).padStart(2, '0')}`,
      kind: 'practice' as const,
      title: `Level ${i + 1} of ${id}`,
    })),
    concepts: [{ id: 'c1', title: 'Concept 1' }],
    counts: { concepts: 1, cards: 1, handwritten: 1, templates: 1 },
  };
}

const course: Course = {
  id: 'A',
  title: 'Accounting',
  units: [
    { id: 'A-U1', title: 'Unit 1', topics: [topic('A01', 4)] },
    { id: 'A-U2', title: 'Unit 2', topics: [topic('A02', 4)] },
  ],
};

function passed(lastAt: number, ok = true): LevelProgress {
  return { levelId: '', bestScore: ok ? 1 : 0.2, stars: ok ? 3 : 0, passed: ok, attempts: 1, lastAt };
}

function progress(levels: Record<string, LevelProgress> = {}, openSession: OpenSession | null = null): Progress {
  return {
    xpTotal: 0,
    xpToday: 0,
    streak: 0,
    streakState: { current: 0, best: 0, freezes: 1, usedFreezeDays: [], repair: null },
    xpByDay: {},
    lastActiveDay: null,
    levels,
    openSession,
    conceptMastery: {},
    answeredCorrectly: {},
    cards: {},
    personalBests: {},
    openMistakes: [],
    mistakesCorrected: 0,
  };
}

describe('continueTarget', () => {
  it('starts the first level of the first topic when nothing has been played', () => {
    expect(continueTarget(course, progress(), false)).toEqual({
      kind: 'start',
      topicId: 'A01',
      topicTitle: 'Topic A01',
      levelId: 'A01.L01',
      levelTitle: 'Level 1 of A01',
    });
  });

  it('resumes an open session first', () => {
    const open: OpenSession = {
      sessionId: 's1',
      levelId: 'A02.L02',
      seed: 'x',
      questionIds: ['q1', 'q2', 'q3', 'q4'],
      answered: 3,
      startedAt: 5,
    };
    const target = continueTarget(course, progress({ 'A01.L01': passed(9) }, open), false);
    expect(target).toEqual({
      kind: 'resume',
      topicId: 'A02',
      topicTitle: 'Topic A02',
      levelId: 'A02.L02',
      levelTitle: 'Level 2 of A02',
      answered: 3,
      total: 4,
    });
  });

  it('ignores an open session for a level that is not in the course outline', () => {
    const open: OpenSession = { sessionId: 's1', levelId: 'Q05.L03', seed: 'x', questionIds: [], answered: 0, startedAt: 5 };
    expect(continueTarget(course, progress({}, open), false)?.kind).toBe('start');
  });

  it('goes to the first unlocked, unpassed level of the most recently played topic', () => {
    const levels = {
      'A01.L01': passed(1),
      'A02.L01': passed(5),
      'A02.L02': passed(6),
      'A02.L03': passed(7, false),
    };
    expect(continueTarget(course, progress(levels), false)).toMatchObject({ kind: 'next', levelId: 'A02.L03' });
  });

  it('moves on to another topic when the last played topic is fully passed', () => {
    const levels = {
      'A02.L01': passed(5),
      'A02.L02': passed(6),
      'A02.L03': passed(7),
      'A02.L04': passed(8),
    };
    expect(continueTarget(course, progress(levels), false)).toMatchObject({ kind: 'next', levelId: 'A01.L01' });
  });

  it('offers a review of the first level when every level is passed', () => {
    const all = Object.fromEntries(
      course.units.flatMap((u) => u.topics.flatMap((t) => t.levels.map((l, i) => [l.id, passed(i)]))),
    );
    expect(continueTarget(course, progress(all), false)).toMatchObject({ kind: 'review', levelId: 'A01.L01' });
  });

  it('returns null for a course with no topics yet', () => {
    expect(continueTarget({ id: 'L', title: 'Business Laws', units: [] }, progress(), false)).toBeNull();
  });
});
