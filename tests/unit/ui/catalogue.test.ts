import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import type { Outline } from '@/content/types';
import { conceptKey } from '@/learning/conceptKey';
import type { ConceptMastery } from '@/learning/mastery';
import type { LevelProgress, Progress } from '@/learning/progress';
import { catalogueTopics, filterTopics } from '@/ui/catalogue/catalogueData';
import { setOutline, topicById } from '@/ui/outline';

function progressOf(levels: Record<string, LevelProgress>, conceptMastery: Record<string, ConceptMastery>): Progress {
  return {
    xpTotal: 0,
    xpToday: 0,
    streak: 0,
    streakState: { current: 0, best: 0, freezes: 1, usedFreezeDays: [], repair: null },
    xpByDay: {},
    lastActiveDay: null,
    levels,
    openSession: null,
    conceptMastery,
    answeredCorrectly: {},
    cards: {},
    personalBests: {},
    openMistakes: [],
    mistakesCorrected: 0,
  };
}

function concepts(topicId: string): string[] {
  const topic = topicById(topicId);
  if (!topic) throw new Error(`${topicId} missing from the outline`);
  return topic.concepts.map((c) => c.id);
}

function mastery(topicId: string, conceptId: string, value: number, attempts: number): [string, ConceptMastery] {
  const key = conceptKey(topicId, conceptId);
  return [key, { key, value, raw: value, attempts, lastAt: 0, fading: false }];
}

const passedLevel = (levelId: string): LevelProgress => ({ levelId, bestScore: 1, stars: 3, passed: true, attempts: 1, lastAt: 1 });

/** A09 played (lesson passed, one concept a little practised); A11 with a weak concept; A17 mastered. */
const progress = progressOf(
  { 'A09.L01': passedLevel('A09.L01') },
  Object.fromEntries([
    mastery('A09', concepts('A09')[0]!, 70, 2),
    mastery('A11', concepts('A11')[0]!, 20, 4),
    ...concepts('A17').map((c) => mastery('A17', c, 95, 5)),
  ]),
);

const ids = (topics: { id: string }[]) => topics.map((t) => t.id);

describe('catalogueTopics', () => {
  it('lists the whole paper with standing', () => {
    const topics = catalogueTopics('A', progress);
    expect(topics).toHaveLength(24);
    const a09 = topics.find((t) => t.id === 'A09')!;
    expect(a09).toMatchObject({
      available: true,
      started: true,
      levelsPassed: 1,
      levelsTotal: topicById('A09')!.levels.length,
      mastery: Math.round(70 / concepts('A09').length),
      label: 'Learning',
      weak: false,
      weight: '4–10 marks',
    });
    expect(topics.find((t) => t.id === 'A17')).toMatchObject({ mastery: 95, label: 'Mastered', started: true });
  });

  it('marks a syllabus topic without a pack as not available', () => {
    const outline = JSON.parse(readFileSync(fileURLToPath(new URL('../../../src/generated/outline.json', import.meta.url)), 'utf8')) as Outline;
    const withoutA12 = outline.courses.map((c) => ({ ...c, units: c.units.map((u) => ({ ...u, topics: u.topics.filter((t) => t.id !== 'A12') })) }));
    setOutline({ ...outline, courses: withoutA12 });
    try {
      expect(catalogueTopics('A', progress).find((t) => t.id === 'A12')).toMatchObject({
        available: false,
        started: false,
        label: 'Not started',
        levelsTotal: 0,
      });
    } finally {
      setOutline(outline);
    }
  });
});

describe('filterTopics', () => {
  it('catalogue filters by search and status', () => {
    const topics = catalogueTopics('A', progress);

    expect(ids(filterTopics(topics, 'depreciation', 'all'))).toEqual(['A09']);
    // Any case, extra spaces, and words in any order.
    expect(ids(filterTopics(topics, '  PARTNER   admission ', 'all'))).toEqual(['A17']);
    expect(ids(filterTopics(topics, 'redemption', 'all'))).toEqual(['A23', 'A24']);
    expect(filterTopics(topics, '', 'all')).toHaveLength(24);
    expect(filterTopics(topics, 'no such topic', 'all')).toEqual([]);

    // A mastered topic is started but no longer in progress.
    expect(ids(filterTopics(topics, '', 'in-progress'))).toEqual(['A09', 'A11']);
    const notStarted = filterTopics(topics, '', 'not-started');
    expect(notStarted).toHaveLength(21);
    expect(ids(notStarted)).not.toContain('A09');
    expect(ids(filterTopics(topics, '', 'weak'))).toEqual(['A11']);

    // Search and status together.
    expect(ids(filterTopics(topics, 'final accounts', 'not-started'))).toEqual(['A12']);
  });
});
