import { describe, expect, it, vi } from 'vitest';
import type { Card, TopicPack } from '@/content/types';
import type { LevelProgress, Progress } from '@/learning/progress';
import { loadReviewCards, loadTopicCardsSettled, startedTopicIds } from '@/ui/cards/startedCards';

function progressOf(levels: Record<string, LevelProgress> = {}, cards: Progress['cards'] = {}): Progress {
  return {
    xpTotal: 0,
    xpToday: 0,
    streak: 0,
    streakState: { current: 0, best: 0, freezes: 1, usedFreezeDays: [], repair: null },
    xpByDay: {},
    lastActiveDay: null,
    levels,
    openSession: null,
    conceptMastery: {},
    answeredCorrectly: {},
    cards,
    personalBests: {},
    openMistakes: [],
    mistakesCorrected: 0,
  };
}

const card = (id: string): Card => ({ id, conceptId: 'c1', front: 'f', back: 'b', example: 'e', usualMistake: 'm' });

/** A loader that records what it was asked for and returns one card per topic. */
function fakeLoader() {
  return vi.fn(async (topicId: string) => ({ pack: { cards: [card(`${topicId}.card-01`)] } as unknown as TopicPack }));
}

describe('cards from started topics', () => {
  it('an unstarted topic contributes no cards and is not loaded', async () => {
    const lessonPassed: LevelProgress = { levelId: 'A09.L01', bestScore: 1, stars: 1, passed: true, attempts: 1, lastAt: 1 };
    const progress = progressOf({ 'A09.L01': lessonPassed });

    const ids = startedTopicIds('A', progress);
    expect(ids).toEqual(['A09']);

    const load = fakeLoader();
    const { topics } = await loadTopicCardsSettled(ids, load);
    expect(load).toHaveBeenCalledTimes(1);
    expect(load).toHaveBeenCalledWith('A09');
    expect(topics).toEqual([{ topicId: 'A09', cards: [card('A09.card-01')] }]);
  });

  it('a card review starts its topic', () => {
    const progress = progressOf({}, { 'A11.card-03': { state: 'learning', due: 1, interval: 1, topicId: 'A11' } });
    expect(startedTopicIds('A', progress)).toEqual(['A11']);
    expect(startedTopicIds('Q', progress)).toEqual([]);
  });

  it('nothing started loads nothing', async () => {
    const load = fakeLoader();
    expect(startedTopicIds('A', progressOf())).toEqual([]);
    expect(await loadTopicCardsSettled([], load)).toEqual({ topics: [], failed: 0, failedTopicIds: [] });
    expect(await loadReviewCards([], load)).toEqual({ status: 'ready', topics: [] });
    expect(load).not.toHaveBeenCalled();
  });

  it('the settled load leaves out a topic that does not load and counts it', async () => {
    const load = vi.fn(async (topicId: string) => {
      if (topicId === 'A11') throw new Error('not on the device');
      return { pack: { cards: [card(`${topicId}.card-01`)] } as unknown as TopicPack };
    });
    expect(await loadTopicCardsSettled(['A09', 'A11', 'A15'], load)).toEqual({
      topics: [
        { topicId: 'A09', cards: [card('A09.card-01')] },
        { topicId: 'A15', cards: [card('A15.card-01')] },
      ],
      failed: 1,
      failedTopicIds: ['A11'],
    });
    expect(await loadTopicCardsSettled(['A11'], load)).toEqual({ topics: [], failed: 1, failedTopicIds: ['A11'] });
    expect(await loadTopicCardsSettled([], load)).toEqual({ topics: [], failed: 0, failedTopicIds: [] });
  });

  it('the cards review still reviews the other topics when one started topic fails to load', async () => {
    const load = vi.fn(async (topicId: string) => {
      if (topicId === 'A11') throw new Error('not on the device');
      return { pack: { cards: [card(`${topicId}.card-01`)] } as unknown as TopicPack };
    });
    expect(await loadReviewCards(['A09', 'A11', 'A15'], load)).toEqual({
      status: 'ready',
      topics: [
        { topicId: 'A09', cards: [card('A09.card-01')] },
        { topicId: 'A15', cards: [card('A15.card-01')] },
      ],
    });
  });

  it('the cards review fails only when no started topic loads', async () => {
    const load = vi.fn(async (): Promise<{ pack: TopicPack }> => {
      throw new Error('not on the device');
    });
    expect(await loadReviewCards(['A09', 'A11'], load)).toEqual({ status: 'error', topicNotLoaded: true, topicId: 'A09' });
  });
});
