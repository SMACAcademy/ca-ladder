import { afterEach, describe, expect, it, vi } from 'vitest';
import { challengeTopicIds } from '@/learning/daily';
import { TopicLoadError, type LoadedTopic } from '@/learning/load';
import { deriveProgress } from '@/learning/progress';
import type { StoredEvent } from '@/storage/types';
import { topicById, topicsOf, courseById } from '@/ui/outline';
import { notOnDeviceMessage } from '@/ui/pwa/offlinePacks';
import { practiceTarget } from '@/ui/practice/practiceTarget';

// Fixtures: concept c1 of every topic has neither templates nor hand-written questions, and A17 and
// A18 are not on the device (their load fails as it does offline).
vi.mock('@/learning/load', async (importActual) => {
  const actual = await importActual<typeof import('@/learning/load')>();
  return {
    ...actual,
    loadTopic: async (topicId: string): Promise<LoadedTopic> => {
      if (topicId === 'A17' || topicId === 'A18') throw new actual.TopicLoadError(`Topic '${topicId}' could not be loaded`, { topicId });
      const { pack, templates } = await actual.loadTopic(topicId);
      return {
        pack: { ...pack, handwritten: pack.handwritten.filter((q) => q.conceptId !== 'c1') },
        templates: templates.filter((t) => t.conceptId !== 'c1'),
      };
    },
  };
});

const NOW = Date.UTC(2026, 9, 19, 6, 0, 0);

/** Progress in paper A after one answer in each of `topicIds` (the topics then count as started). */
function startedIn(topicIds: string[]) {
  const events: StoredEvent[] = topicIds.map((topicId, i) => ({
    learnerId: 'L1',
    courseId: 'A',
    type: 'attempt',
    at: NOW - 1000 + i,
    payload: {
      sessionId: 's1',
      levelId: `${topicId}.L03`,
      questionId: `hw:${topicId}:01`,
      templateId: 'hw',
      topicId,
      conceptId: 'c2',
      kind: 'mcq',
      difficulty: 'easy',
      response: { kind: 'mcq', option: 'a' },
      result: { correct: true, score: 1, maxScore: 1 },
      hintsUsed: 0,
      ms: 1000,
    },
  }));
  return deriveProgress(events, NOW, { courseId: 'A', tz: 'Asia/Kolkata' });
}

/** Progress in paper A after a wrong answer to each of `questionIds` (`<topicId>` read from the id). */
function wrongOn(questionIds: string[]) {
  const events: StoredEvent[] = questionIds.map((questionId, i) => ({
    learnerId: 'L1',
    courseId: 'A',
    type: 'attempt',
    at: NOW - 1000 + i,
    payload: {
      sessionId: 's1',
      levelId: 'A09.L03',
      questionId,
      templateId: 'hw',
      conceptId: 'c2',
      kind: 'mcq',
      difficulty: 'easy',
      response: { kind: 'mcq', option: 'a' },
      result: { correct: false, score: 0, maxScore: 1 },
      hintsUsed: 0,
      ms: 1000,
    },
  }));
  return deriveProgress(events, NOW, { courseId: 'A', tz: 'Asia/Kolkata' });
}

describe('practiceTarget', () => {
  it('names a concept set by its topic and links back to the topic', () => {
    const target = practiceTarget('concept', 'Q05:c2');
    expect(target).toMatchObject({
      levelId: 'practice:concept:Q05:c2',
      title: 'Practice: Simple and compound interest',
      back: { href: '/topic/Q05/', label: 'Back to Simple and compound interest' },
      practiceHref: '/practice/',
    });
    expect(target?.course.id).toBe('Q');
  });

  it('knows no unknown mode, topic or concept', () => {
    expect(practiceTarget('concept', 'Q05:c404')).toBeNull();
    expect(practiceTarget('concept', 'Z99:c1')).toBeNull();
    expect(practiceTarget('concept', 'Q05')).toBeNull();
    expect(practiceTarget('nonsense', 'Q05:c1')).toBeNull();
    expect(practiceTarget('concept', null)).toBeNull();
    expect(practiceTarget('topic', 'Z99')).toBeNull();
    expect(practiceTarget('topic', 'A')).toBeNull();
    expect(practiceTarget('fresh', 'Z')).toBeNull();
    expect(practiceTarget('fresh', 'Z99')).toBeNull();
  });

  it('a topic set loads only its topic and plans topic practice', async () => {
    const target = practiceTarget('topic', 'A09');
    expect(target).toMatchObject({
      levelId: 'practice:topic:A09',
      title: 'Topic practice: Depreciation and amortisation',
      back: { href: '/practice/', label: 'Back to practice' },
      practiceHref: '/practice/',
    });
    const loaded = await target?.load(startedIn([]));
    expect(loaded?.title).toBe('Topic practice: Depreciation and amortisation');
    const plan = loaded?.planner(startedIn([]), 'L1:practice:topic:A09:0');
    expect(plan?.levelId).toBe('practice:topic:A09');
    expect(plan?.questions.every((q) => q.topicId === 'A09')).toBe(true);
  });

  it('fresh questions for a paper draw on its started topics only, and are not available before one is started', async () => {
    const target = practiceTarget('fresh', 'A');
    expect(target).toMatchObject({ levelId: 'practice:fresh:A', title: 'Fresh questions', practiceHref: '/practice/' });
    expect(target?.course.id).toBe('A');
    await expect(target?.load(startedIn([]))).resolves.toBeNull();

    const progress = startedIn(['A09', 'A15']);
    const loaded = await target?.load(progress);
    expect(new Set(loaded?.templates.map((t) => t.topicId))).toEqual(new Set(['A09', 'A15']));
    const plan = loaded?.planner(progress, 'L1:practice:fresh:A:0');
    expect(plan?.levelId).toBe('practice:fresh:A');
    expect(plan?.questions.every((q) => q.topicId === 'A09' || q.topicId === 'A15')).toBe(true);
  });

  it('fresh questions leave out a started topic that is not on the device', async () => {
    const progress = startedIn(['A09', 'A17']);
    const loaded = await practiceTarget('fresh', 'A')?.load(progress);
    expect(new Set(loaded?.templates.map((t) => t.topicId))).toEqual(new Set(['A09']));
    const plan = loaded?.planner(progress, 'L1:practice:fresh:A:0');
    expect(plan?.questions.length).toBeGreaterThan(0);
    expect(plan?.questions.every((q) => q.topicId === 'A09')).toBe(true);
  });

  it('fresh questions fail as not on the device when no started topic loads', async () => {
    await expect(practiceTarget('fresh', 'A')?.load(startedIn(['A17', 'A18']))).rejects.toBeInstanceOf(TopicLoadError);
  });

  it('fresh questions focused on a topic draw on that topic alone', async () => {
    const target = practiceTarget('fresh', 'A11');
    expect(target).toMatchObject({ levelId: 'practice:fresh:A11', title: 'Fresh questions: Final accounts of non-manufacturing entities' });
    const loaded = await target?.load(startedIn([]));
    const plan = loaded?.planner(startedIn([]), 'L1:practice:fresh:A11:0');
    expect(plan?.levelId).toBe('practice:fresh:A11');
    expect(plan?.questions.length).toBeGreaterThan(0);
    expect(plan?.questions.every((q) => q.topicId === 'A11')).toBe(true);
  });

  it('a concept with nothing to practise loads as not available', async () => {
    await expect(practiceTarget('concept', 'Q05:c1')?.load(startedIn([]))).resolves.toBeNull();
    const loaded = await practiceTarget('concept', 'Q05:c2')?.load(startedIn([]));
    expect(loaded?.title).toBe('Concept practice: Finding rate, time or principal');
  });

  it('mistake review is for a paper, goes back to the mistakes and then to practice', () => {
    expect(practiceTarget('mistakes', 'A')).toMatchObject({
      levelId: 'practice:mistakes:A',
      title: 'Review mistakes',
      back: { href: '/mistakes/', label: 'Back to mistakes' },
      practiceHref: '/practice/',
      nothingToPractise: { title: 'No mistakes to review' },
    });
    expect(practiceTarget('mistakes', 'A09')).toBeNull();
  });

  it('mistake review loads only the topics of the open mistakes and serves their exact questions', async () => {
    const progress = wrongOn(['hw:A09:02', 'hw:A17:01', 'hw:A09:999', 'hw:A09:03']);
    const loaded = await practiceTarget('mistakes', 'A')?.load(progress);
    // A17 is not on the device: left out. hw:A09:999 no longer exists: skipped.
    expect(new Set(loaded?.templates.map((t) => t.topicId))).toEqual(new Set(['A09']));
    const plan = loaded?.planner(progress, 'L1:practice:mistakes:A:0');
    expect(plan?.levelId).toBe('practice:mistakes:A');
    expect(plan?.questions.map((q) => q.id)).toEqual(['hw:A09:02', 'hw:A09:03']);
  });

  it('mistake review is not available with nothing to review, and fails as not on the device when no topic loads', async () => {
    await expect(practiceTarget('mistakes', 'A')?.load(wrongOn([]))).resolves.toBeNull();
    // Only changed questions: it loads, and the plan comes out empty (the screen then says there is nothing to review).
    const changed = wrongOn(['hw:A09:999']);
    const loaded = await practiceTarget('mistakes', 'A')?.load(changed);
    expect(loaded?.planner(changed, 'L1:practice:mistakes:A:0').questions).toEqual([]);
    await expect(practiceTarget('mistakes', 'A')?.load(wrongOn(['hw:A17:01']))).rejects.toBeInstanceOf(TopicLoadError);
  });

  describe('daily sets', () => {
    afterEach(() => {
      vi.useRealTimers();
    });

    /** Opens the day of the first date from 20 October 2026 for which `wanted` says the paper's draw suits. */
    function openOn(wanted: (drawn: string[]) => boolean): string {
      const topicIds = topicsOf(courseById('A') as NonNullable<ReturnType<typeof courseById>>).filter((t) => t.counts.templates > 0).map((t) => t.id);
      for (let n = 0; n < 400; n++) {
        const at = new Date(Date.UTC(2026, 9, 20 + n, 6, 0, 0));
        const day = at.toISOString().slice(0, 10);
        if (!wanted(challengeTopicIds('A', day, topicIds))) continue;
        vi.useFakeTimers({ toFake: ['Date'], now: at });
        return day;
      }
      throw new Error('no such day');
    }

    it('the mission is for a paper and carries the day it opened', async () => {
      vi.useFakeTimers({ toFake: ['Date'], now: Date.UTC(2026, 9, 20, 6, 0, 0) });
      const target = practiceTarget('mission', 'A');
      expect(target).toMatchObject({ levelId: 'practice:mission:A:2026-10-20', title: 'Daily mission', practiceHref: '/practice/' });
      expect(practiceTarget('mission', 'A09')).toBeNull();

      const progress = startedIn(['A09', 'A15']);
      const loaded = await target?.load(progress);
      expect(new Set(loaded?.templates.map((t) => t.topicId))).toEqual(new Set(['A09', 'A15']));
      const plan = loaded?.planner(progress, 'L1:practice:mission:A:2026-10-20:1');
      expect(plan?.levelId).toBe('practice:mission:A:2026-10-20');
      expect(plan?.questions).toHaveLength(10);
      await expect(target?.load(startedIn([]))).resolves.toBeNull();
    });

    it('the challenge is the same for every learner and each run has its own session', async () => {
      const day = openOn((drawn) => !drawn.includes('A17') && !drawn.includes('A18'));
      const target = practiceTarget('challenge', 'A');
      expect(target).toMatchObject({ levelId: `practice:challenge:A:${day}`, title: 'Daily challenge' });
      expect(practiceTarget('challenge', 'A09')).toBeNull();
      // A day that needs only topics that load. Drawn from the whole paper: nothing needs to be started.
      const loaded = await target?.load(startedIn([]));
      const first = loaded?.planner(startedIn([]), 'L1:challenge:1');
      const other = loaded?.planner(startedIn(['A09']), 'L2:challenge:1');
      expect(first?.levelId).toBe(`practice:challenge:A:${day}`);
      expect(first?.questions.map((q) => q.id)).toEqual(other?.questions.map((q) => q.id));
      expect(first?.sessionId).toBe('L1:challenge:1');
      expect(first?.seed).toBe('L1:challenge:1');
      expect(other?.sessionId).toBe('L2:challenge:1');
    });

    it('challenge offline names the missing topic', async () => {
      // A17 and A18 are not on the device in this fixture; pick a day that draws on one of them.
      openOn((drawn) => drawn.includes('A17') || drawn.includes('A18'));
      const error: unknown = await practiceTarget('challenge', 'A')
        ?.load(startedIn([]))
        .catch((e: unknown) => e);
      expect(error).toBeInstanceOf(TopicLoadError);
      const missing = (error as TopicLoadError).topicId as string;
      expect(['A17', 'A18']).toContain(missing);
      const title = topicById(missing)?.title as string;
      expect(notOnDeviceMessage(title)).toBe(`${title} isn't on this device yet. Connect once, or download this paper for offline use.`);
      expect(notOnDeviceMessage()).toBe("This topic isn't on this device yet. Connect once, or download this paper for offline use.");
    });
  });
});
