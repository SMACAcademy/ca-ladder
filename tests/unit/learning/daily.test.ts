import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { TopicPack } from '@/content/types';
import { CONFIG } from '@/learning/config';
import {
  challengeOrder,
  challengeTopicIds,
  dailyBonusDue,
  dailyBonusReason,
  dailyState,
  loadChallengeTopics,
  planDailyChallenge,
  planDailyMission,
  servesChallenge,
} from '@/learning/daily';
import { loadTopic, TopicLoadError, type LoadedTopic } from '@/learning/load';
import { planSmartPractice } from '@/learning/practice';
import { dayKey, deriveProgress } from '@/learning/progress';
import type { StoredEvent } from '@/storage/types';
import { loadReviewCards } from '@/ui/cards/startedCards';
import { topicById } from '@/ui/outline';
import { notOnDeviceMessage } from '@/ui/pwa/offlinePacks';

const TZ = 'Asia/Kolkata';
const NOW = Date.UTC(2026, 9, 20, 6, 0, 0);
const DAY = dayKey(NOW);
const ALLOWED = ['mcq', 'tf', 'numeric', 'entry'];
const TOPICS = ['A06', 'A07', 'A09', 'A11', 'A15', 'A17', 'A18'];

let topics: LoadedTopic[];

beforeAll(async () => {
  topics = await Promise.all(TOPICS.map((id) => loadTopic(id)));
});

const NO_PROGRESS = deriveProgress([], NOW, { courseId: 'A', tz: TZ });

const xpEvent = (reason: StoredEvent<'xp'>['payload']['reason'], at: number, courseId: 'A' | 'Q' = 'A'): StoredEvent<'xp'> => ({
  learnerId: 'L1',
  courseId,
  type: 'xp',
  at,
  payload: { amount: 50, reason },
});

describe('challengeTopicIds', () => {
  it('is the same for the same paper and day, whatever order the topics come in', () => {
    const ids = challengeTopicIds('A', '2026-10-20', TOPICS);
    expect(challengeTopicIds('A', '2026-10-20', [...TOPICS].reverse())).toEqual(ids);
    expect(ids).toHaveLength(CONFIG.daily.challengeCount);
    expect(new Set(ids).size).toBe(CONFIG.daily.challengeCount);
    expect(ids.every((id) => TOPICS.includes(id))).toBe(true);
  });

  it('changes from day to day', () => {
    const days = ['2026-10-20', '2026-10-21', '2026-10-22', '2026-10-23'].map((d) => challengeTopicIds('A', d, TOPICS).join());
    expect(new Set(days).size).toBeGreaterThan(1);
  });

  it('repeats topics only when the paper has fewer than the challenge asks for', () => {
    const two = challengeTopicIds('Q', '2026-10-20', ['Q05', 'Q06']);
    expect(two).toHaveLength(CONFIG.daily.challengeCount);
    expect(new Set(two)).toEqual(new Set(['Q05', 'Q06']));
    expect(challengeTopicIds('Q', '2026-10-20', ['Q05'])).toEqual(Array(CONFIG.daily.challengeCount).fill('Q05'));
    expect(challengeTopicIds('Q', '2026-10-20', [])).toEqual([]);
  });
});

describe('planDailyChallenge', () => {
  it('two learners get the same challenge', () => {
    const first = planDailyChallenge('A', '2026-10-20', topics);
    const second = planDailyChallenge('A', '2026-10-20', [...topics].reverse());
    expect(first.levelId).toBe('practice:challenge:A:2026-10-20');
    expect(first.seed).toBe('challenge:2026-10-20:A');
    expect(first.questions).toHaveLength(CONFIG.daily.challengeCount);
    expect(second.questions.map((q) => q.id)).toEqual(first.questions.map((q) => q.id));
    expect(planDailyChallenge('A', '2026-10-21', topics).questions.map((q) => q.id)).not.toEqual(first.questions.map((q) => q.id));
  });

  it('challenge avoids formats and long answers', () => {
    // The fixture is only a test when the packs do have such templates.
    expect(topics.some((t) => t.templates.some((tpl) => !ALLOWED.includes(tpl.kind)))).toBe(true);
    for (const day of ['2026-10-20', '2026-10-21', '2026-10-22', '2026-10-23', '2026-10-24']) {
      const plan = planDailyChallenge('A', day, topics);
      expect(plan.questions.length).toBeGreaterThan(0);
      for (const q of plan.questions) expect(ALLOWED).toContain(q.kind);
    }
  });

  it('asks medium or complex questions, easy ones only for a topic with nothing harder', () => {
    const plan = planDailyChallenge('A', '2026-10-20', topics);
    for (const q of plan.questions) {
      const own = topics.find((t) => t.pack.topic.id === q.topicId) as LoadedTopic;
      const harder = own.templates.some((t) => ALLOWED.includes(t.kind) && t.difficulty !== 'easy');
      if (harder) expect(q.difficulty).not.toBe('easy');
    }
  });

  it('a challenge topic with no allowed kinds falls back to the next topic', () => {
    const order = challengeOrder('A', '2026-10-20', TOPICS);
    expect(order).toHaveLength(TOPICS.length);
    expect(order.slice(0, CONFIG.daily.challengeCount)).toEqual(challengeTopicIds('A', '2026-10-20', TOPICS));
    // The first topic of the day's order keeps only kinds the challenge does not ask.
    const dropped = order[0] as string;
    const altered = topics.map((t) =>
      t.pack.topic.id === dropped ? { ...t, templates: t.templates.filter((tpl) => !ALLOWED.includes(tpl.kind)) } : t,
    );
    expect(servesChallenge(altered.find((t) => t.pack.topic.id === dropped) as LoadedTopic)).toBe(false);
    const plan = planDailyChallenge('A', '2026-10-20', altered, TOPICS);
    expect(plan.questions).toHaveLength(CONFIG.daily.challengeCount);
    expect(plan.questions.map((q) => q.topicId)).toEqual(order.slice(1, 1 + CONFIG.daily.challengeCount));
  });

  it('loads the topics in the day\'s order, and loads the next one only when a drawn topic serves nothing', async () => {
    const byId = new Map(topics.map((t) => [t.pack.topic.id, t]));
    const order = challengeOrder('A', '2026-10-20', TOPICS);
    const count = CONFIG.daily.challengeCount;
    const load = vi.fn(async (id: string) => byId.get(id) as LoadedTopic);
    expect((await loadChallengeTopics('A', '2026-10-20', TOPICS, load)).map((t) => t.pack.topic.id)).toEqual(order.slice(0, count));
    expect(load).toHaveBeenCalledTimes(count);

    const dropped = order[1] as string;
    const bare = vi.fn(async (id: string) => {
      const t = byId.get(id) as LoadedTopic;
      return id === dropped ? { ...t, templates: [] } : t;
    });
    const loaded = await loadChallengeTopics('A', '2026-10-20', TOPICS, bare);
    expect(loaded.map((t) => t.pack.topic.id)).toEqual(order.slice(0, count + 1));
    expect(planDailyChallenge('A', '2026-10-20', loaded, TOPICS).questions.map((q) => q.topicId)).toEqual(order.slice(0, count + 1).filter((id) => id !== dropped));

    // A paper with fewer topics than the challenge asks loads them all once; a topic that does not load fails it.
    expect((await loadChallengeTopics('A', '2026-10-20', TOPICS.slice(0, 2), load)).length).toBe(2);
    const offline = async (id: string): Promise<LoadedTopic> => {
      throw new TopicLoadError(`Topic '${id}' could not be loaded`, { topicId: id });
    };
    await expect(loadChallengeTopics('A', '2026-10-20', TOPICS, offline)).rejects.toBeInstanceOf(TopicLoadError);
    expect(await loadChallengeTopics('A', '2026-10-20', [], load)).toEqual([]);
  });

  it('has no repeated question when a topic is asked more than once', () => {
    const plan = planDailyChallenge('A', '2026-10-20', topics.slice(0, 1));
    expect(plan.questions).toHaveLength(CONFIG.daily.challengeCount);
    expect(new Set(plan.questions.map((q) => q.id)).size).toBe(plan.questions.length);
  });
});

describe('planDailyMission', () => {
  it('mission is 8 smart and 2 hard questions', () => {
    const plan = planDailyMission(topics, NO_PROGRESS, NOW, 'L1:practice:mission:A:1');
    const { questions, hard } = CONFIG.daily.mission;
    expect(plan.levelId).toBe(`practice:mission:A:${DAY}`);
    expect(plan.questions).toHaveLength(questions + hard);
    expect(new Set(plan.questions.map((q) => q.id)).size).toBe(questions + hard);
    for (const q of plan.questions) expect(ALLOWED).toContain(q.kind);

    // The first 8 are the first 8 of smart practice over the same topics (with the same kinds).
    const allowed = topics.map((t) => ({ ...t, templates: t.templates.filter((tpl) => ALLOWED.includes(tpl.kind)) }));
    const smart = planSmartPractice(allowed, NO_PROGRESS, NOW, 'L1:practice:mission:A:1');
    expect(plan.questions.slice(0, questions).map((q) => q.id)).toEqual(smart.questions.slice(0, questions).map((q) => q.id));

    // The last 2 are the hardest the paper has.
    expect(plan.questions.slice(questions).map((q) => q.difficulty)).toEqual(['complex', 'complex']);
  });

  it('falls back to medium when no complex template is served', () => {
    const noComplex = topics.map((t) => ({ ...t, templates: t.templates.filter((tpl) => tpl.difficulty !== 'complex') }));
    const plan = planDailyMission(noComplex, NO_PROGRESS, NOW, 'L1:practice:mission:A:1');
    expect(plan.questions.slice(-2).map((q) => q.difficulty)).toEqual(['medium', 'medium']);
  });

  it('a mission with fewer than two hard ideas fills from medium', () => {
    // Keep the complex templates of one idea only.
    const complex = topics.flatMap((t) => t.templates).find((tpl) => tpl.difficulty === 'complex' && ALLOWED.includes(tpl.kind));
    expect(complex).toBeDefined();
    const only = (tpl: { topicId: string; conceptId: string }) => tpl.topicId === complex?.topicId && tpl.conceptId === complex?.conceptId;
    const oneHardIdea = topics.map((t) => ({ ...t, templates: t.templates.filter((tpl) => tpl.difficulty !== 'complex' || only(tpl)) }));
    const plan = planDailyMission(oneHardIdea, NO_PROGRESS, NOW, 'L1:practice:mission:A:1');
    const { questions, hard } = CONFIG.daily.mission;
    expect(plan.questions).toHaveLength(questions + hard);
    const last = plan.questions.slice(questions);
    expect(last.map((q) => q.difficulty)).toEqual(['complex', 'medium']);
    expect(only(last[0] as { topicId: string; conceptId: string })).toBe(true);
    // Two different ideas.
    expect(new Set(last.map((q) => `${q.topicId}:${q.conceptId}`)).size).toBe(2);
  });

  it('is empty when the topics have no template of a kind it serves', () => {
    const none = topics.map((t) => ({ ...t, templates: [] }));
    expect(planDailyMission(none, NO_PROGRESS, NOW, 's').questions).toEqual([]);
  });
});

describe('dailyBonusReason', () => {
  it('names the bonus of a mission or challenge level only', () => {
    expect(dailyBonusReason('practice:mission:A:2026-10-20')).toBe('mission_bonus');
    expect(dailyBonusReason('practice:challenge:A:2026-10-20')).toBe('challenge_bonus');
    expect(dailyBonusReason('practice:smart:A')).toBeNull();
    expect(dailyBonusReason('A09.L03')).toBeNull();
  });
});

describe('dailyBonusDue and dailyState', () => {
  const morning = Date.UTC(2026, 9, 20, 4, 0, 0);
  const nextDay = Date.UTC(2026, 9, 21, 4, 0, 0);

  it('is due until that reason has been paid for that paper that day', () => {
    expect(dailyBonusDue([], 'A', 'mission_bonus', DAY, TZ)).toBe(true);
    const paid = [xpEvent('mission_bonus', morning)];
    expect(dailyBonusDue(paid, 'A', 'mission_bonus', DAY, TZ)).toBe(false);
    expect(dailyBonusDue(paid, 'A', 'challenge_bonus', DAY, TZ)).toBe(true);
    expect(dailyBonusDue(paid, 'Q', 'mission_bonus', DAY, TZ)).toBe(true);
    expect(dailyBonusDue(paid, 'A', 'mission_bonus', dayKey(nextDay, TZ), TZ)).toBe(true);
    expect(dailyBonusDue([xpEvent('answer', morning)], 'A', 'mission_bonus', DAY, TZ)).toBe(true);
    expect(dailyBonusDue([], 'A', 'mission_bonus', '', TZ)).toBe(false);
  });

  it('tells each tile done or todo from the bonus paid that day', () => {
    expect(dailyState([], 'A', DAY, TZ)).toEqual({ mission: 'todo', challenge: 'todo' });
    const events = [xpEvent('challenge_bonus', morning), xpEvent('mission_bonus', nextDay), xpEvent('mission_bonus', morning, 'Q')];
    expect(dailyState(events, 'A', DAY, TZ)).toEqual({ mission: 'todo', challenge: 'done' });
    expect(dailyState(events, 'A', dayKey(nextDay, TZ), TZ)).toEqual({ mission: 'done', challenge: 'todo' });
  });
});

describe('mission card step', () => {
  it('names the topic when the card step cannot load', async () => {
    const load = vi.fn(async (): Promise<{ pack: TopicPack }> => {
      throw new TopicLoadError('not on the device', { topicId: 'A09' });
    });
    const result = await loadReviewCards(['A09', 'A11'], load);
    expect(result).toEqual({ status: 'error', topicNotLoaded: true, topicId: 'A09' });
    const title = topicById('A09')?.title as string;
    expect(notOnDeviceMessage(title)).toBe(`${title} isn't on this device yet. Connect once, or download this paper for offline use.`);
  });
});
