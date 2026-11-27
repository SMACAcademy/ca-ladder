import type { CourseId, Difficulty, Question } from '@/content/types';
import type { Template } from '@/generators/api';
import { makeRng } from '@/generators/rng';
import type { StoredEvent } from '@/storage/types';
import { conceptKey } from './conceptKey';
import { CONFIG } from './config';
import { drawGenerated, type SessionPlan } from './ladder';
import type { LoadedTopic } from './load';
import { planSmartPractice, practicePlan } from './practice';
import { practiceLevelId } from './practiceId';
import { dayKey, type Progress } from './progress';

/** The xp reasons of the two daily bonuses. */
export type DailyBonusReason = 'mission_bonus' | 'challenge_bonus';

/** The kinds the daily sets ask: ones answered by a choice, a number or a short entry (no formats, sets or long answers). */
const KINDS: readonly Question['kind'][] = ['mcq', 'tf', 'numeric', 'entry'];

const served = (templates: readonly Template[]) => templates.filter((t) => KINDS.includes(t.kind));

/** The seed that makes the challenge of a day the same for everyone. */
const challengeSeed = (courseId: CourseId, day: string) => `challenge:${day}:${courseId}`;

/**
 * Every topic of `topicIdsWithPacks` once, in the day's challenge order: drawn from the day and paper
 * alone, so the same for every learner and in any order of `topicIdsWithPacks`.
 */
export function challengeOrder(courseId: CourseId, day: string, topicIdsWithPacks: readonly string[]): string[] {
  return makeRng(challengeSeed(courseId, day)).shuffle([...new Set(topicIdsWithPacks)].sort());
}

/** `CONFIG.daily.challengeCount` topics from the front of `order`, coming round again when it is shorter. */
function firstCount(order: readonly string[]): string[] {
  if (order.length === 0) return [];
  return Array.from({ length: CONFIG.daily.challengeCount }, (_, i) => order[i % order.length] as string);
}

/**
 * The topics of a paper's challenge on a day: the first `CONFIG.daily.challengeCount` topics of
 * `challengeOrder`. Each topic appears once; only when the paper has fewer topics than that do they
 * come round again to make up the count. Empty when there is no topic.
 */
export function challengeTopicIds(courseId: CourseId, day: string, topicIdsWithPacks: readonly string[]): string[] {
  return firstCount(challengeOrder(courseId, day, topicIdsWithPacks));
}

/** What a challenge draws a topic's question from: its medium and complex templates, else its easy ones. */
function challengePool(templates: readonly Template[]): Template[] {
  const allowed = served(templates);
  const harder = allowed.filter((t) => t.difficulty !== 'easy');
  return harder.length > 0 ? harder : allowed;
}

/** True when the topic has a template of a kind the challenge asks. */
export function servesChallenge(topic: Pick<LoadedTopic, 'templates'>): boolean {
  return served(topic.templates).length > 0;
}

/**
 * Loads the topics a paper's challenge needs on a day: in `challengeOrder`, as many as it takes to
 * have `CONFIG.daily.challengeCount` topics that serve (or every topic, when the paper has fewer). A
 * topic with no kind the challenge asks is passed over for the next one in the order. Rejects as
 * `load` does, so a topic that is not on the device fails the load.
 */
export async function loadChallengeTopics(
  courseId: CourseId,
  day: string,
  topicIdsWithPacks: readonly string[],
  load: (topicId: string) => Promise<LoadedTopic>,
): Promise<LoadedTopic[]> {
  const order = challengeOrder(courseId, day, topicIdsWithPacks);
  const loaded: LoadedTopic[] = [];
  let serving = 0;
  let next = 0;
  while (serving < CONFIG.daily.challengeCount && next < order.length) {
    const ids = order.slice(next, next + CONFIG.daily.challengeCount - serving);
    next += ids.length;
    const batch = await Promise.all(ids.map((id) => load(id)));
    loaded.push(...batch);
    serving += batch.filter(servesChallenge).length;
  }
  return loaded;
}

/**
 * The daily challenge of a paper: `CONFIG.daily.challengeCount` questions, one from each of the
 * first topics in `challengeOrder` over `paperTopicIds` (the given topics' ids when omitted) that are
 * among the given topics and have something it serves: a topic with nothing it serves falls back to
 * the next one. Each question comes from a medium or complex template (an easy one only for a topic
 * with no other). It depends on the paper, the day and the topics alone, so every learner gets the
 * same questions. Level id `practice:challenge:<courseId>:<day>`; the seed is `challenge:<day>:<courseId>`.
 */
export function planDailyChallenge(courseId: CourseId, day: string, topics: readonly LoadedTopic[], paperTopicIds?: readonly string[]): SessionPlan {
  const seed = challengeSeed(courseId, day);
  const rng = makeRng(seed);
  const pools = new Map<string, Template[]>();
  for (const { pack, templates } of [...topics].sort((a, b) => a.pack.topic.id.localeCompare(b.pack.topic.id))) {
    const pool = challengePool(templates);
    if (pool.length > 0) pools.set(pack.topic.id, rng.shuffle(pool));
  }
  const times = new Map<string, number>();
  const ids = paperTopicIds ?? topics.map((t) => t.pack.topic.id);
  const order = firstCount(challengeOrder(courseId, day, ids).filter((id) => pools.has(id))).map((topicId) => {
    const pool = pools.get(topicId) as Template[];
    const n = times.get(topicId) ?? 0;
    times.set(topicId, n + 1);
    return pool[n % pool.length] as Template;
  });
  const questions = drawGenerated(order, order.length, rng, new Set(), 'Daily challenge');
  return practicePlan(practiceLevelId('challenge', `${courseId}:${day}`), seed, questions);
}

const HARDEST_FIRST: readonly Difficulty[] = ['complex', 'medium', 'easy'];

/**
 * The daily mission's questions for a paper: the first `CONFIG.daily.mission.questions` of a smart
 * practice set over the packs (see `planSmartPractice`, here limited to the kinds the daily sets
 * serve), then `mission.hard` of the hardest questions the packs can make (complex, else medium),
 * one idea each, leaning to ideas not already in the first ones. When the hardest difficulty has
 * fewer ideas than that, the next difficulty down fills the rest. Level id
 * `practice:mission:<courseId>:<day>`, the day being that of `now`. Empty when no template serves.
 */
export function planDailyMission(packs: LoadedTopic[], progress: Progress, now: number, seed: string): SessionPlan {
  const courseId = packs[0]?.pack.topic.courseId;
  if (courseId === undefined) throw new Error('The daily mission comes from the topics of one paper');
  const levelId = practiceLevelId('mission', `${courseId}:${dayKey(now)}`);
  const own = packs.map((p) => ({ ...p, templates: served(p.templates) }));
  const { questions: smartCount, hard } = CONFIG.daily.mission;

  const smart = planSmartPractice(own, progress, now, seed).questions.slice(0, smartCount);
  const rng = makeRng(`${seed}:hard`);
  const all = own.flatMap((p) => p.templates);
  const asked = new Set(smart.map((q) => conceptKey(q.topicId, q.conceptId)));
  // One template per idea, hardest difficulty first and within it those not asked above first; a
  // difficulty further down is only looked at while there are fewer ideas than `hard`.
  const ideas = new Set<string>();
  const order: Template[] = [];
  for (const difficulty of HARDEST_FIRST) {
    if (order.length >= hard) break;
    const perIdea = new Map<string, Template>();
    for (const t of rng.shuffle(all.filter((x) => x.difficulty === difficulty))) {
      const key = conceptKey(t.topicId, t.conceptId);
      if (!ideas.has(key) && !perIdea.has(key)) perIdea.set(key, t);
    }
    const entries = [...perIdea];
    for (const [key, t] of [...entries.filter(([k]) => !asked.has(k)), ...entries.filter(([k]) => asked.has(k))]) {
      ideas.add(key);
      order.push(t);
    }
  }
  const hardest = drawGenerated(order, hard, rng, new Set(smart.map((q) => q.id)), 'Daily mission');
  return practicePlan(levelId, seed, [...smart, ...hardest]);
}

/** The bonus a practice level pays when it is done well enough, or null for any other level. */
export function dailyBonusReason(levelId: string): DailyBonusReason | null {
  if (levelId.startsWith(practiceLevelId('mission', ''))) return 'mission_bonus';
  if (levelId.startsWith(practiceLevelId('challenge', ''))) return 'challenge_bonus';
  return null;
}

/** True when the paper has been paid a bonus for `reason` on the calendar day `day` (in `tz`, the device's when omitted). */
function bonusPaid(events: readonly StoredEvent[], courseId: CourseId, reason: DailyBonusReason, day: string, tz?: string): boolean {
  return events.some(
    (e) => e.type === 'xp' && e.courseId === courseId && (e as StoredEvent<'xp'>).payload.reason === reason && dayKey(e.at, tz) === day,
  );
}

/**
 * Whether the bonus is still to be paid: this learner's log holds no xp of `reason` on `day` for
 * the paper. Never due for an invalid day.
 */
export function dailyBonusDue(
  events: readonly StoredEvent[],
  courseId: CourseId,
  reason: DailyBonusReason,
  day: string,
  tz?: string,
): boolean {
  return day !== '' && !bonusPaid(events, courseId, reason, day, tz);
}

/**
 * Where the two daily sets stand for a paper on `day`: 'done' once the set's bonus was paid that day
 * (a run under the bonus mark leaves it 'todo', so it can be tried again).
 */
export function dailyState(
  events: readonly StoredEvent[],
  courseId: CourseId,
  day: string,
  tz?: string,
): { mission: 'todo' | 'done'; challenge: 'todo' | 'done' } {
  const state = (reason: DailyBonusReason) => (bonusPaid(events, courseId, reason, day, tz) ? 'done' : 'todo');
  return { mission: state('mission_bonus'), challenge: state('challenge_bonus') };
}
