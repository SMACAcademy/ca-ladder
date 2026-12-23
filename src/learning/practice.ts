import { examWeight } from '@/content/examWeight';
import type { CourseId, Difficulty, Question, TopicPack } from '@/content/types';
import type { Template } from '@/generators/api';
import { makeRng, type Rng } from '@/generators/rng';
import { CONFIG } from './config';
import { conceptKey } from './conceptKey';
import { drawGenerated, rebuildQuestions, withSpares, type SessionPlan } from './ladder';
import type { LoadedTopic } from './load';
import { topicMastery } from './mastery';
import type { OpenMistake } from './mistakes';
import { practiceLevelId } from './practiceId';
import type { CardProgress, Progress } from './progress';

export { isPracticeLevel, practiceLevelId, type PracticeMode } from './practiceId';

/**
 * A practice set's plan. The seed doubles as the session id (as for ladder levels). There is no
 * pass mark: practice is not passed or failed.
 */
export function practicePlan(levelId: string, seed: string, questions: Question[]): SessionPlan {
  return { sessionId: seed, levelId, levelKind: 'practice', seed, questions, hintsOpen: false, passMark: 0 };
}

/** True when the concept has something to practise: a template or a hand-written question in the pack. */
export function conceptHasPractice(pack: TopicPack, templates: Template[], conceptId: string): boolean {
  const topicId = pack.topic.id;
  return (
    templates.some((t) => t.topicId === topicId && t.conceptId === conceptId) ||
    pack.handwritten.some((q) => q.conceptId === conceptId)
  );
}

/**
 * `CONFIG.practice.conceptCount` questions on one concept of the pack: first the concept's
 * hand-written questions not yet answered correctly (in pack order), then generated ones from the
 * concept's templates, going round them in a seeded order with fresh seeds. A concept with no
 * templates fills up with its other hand-written questions instead, so the set may be shorter.
 */
export function planConceptPractice(pack: TopicPack, templates: Template[], conceptId: string, progress: Progress, seed: string): SessionPlan {
  const topicId = pack.topic.id;
  const levelId = practiceLevelId('concept', conceptKey(topicId, conceptId));
  const count = CONFIG.practice.conceptCount;
  const rng = makeRng(seed);

  const own = pack.handwritten.filter((q) => q.conceptId === conceptId);
  const questions = own.filter((q) => !progress.answeredCorrectly[q.id]).slice(0, count);
  const pool = templates.filter((t) => t.topicId === topicId && t.conceptId === conceptId);
  if (pool.length > 0) {
    const used = new Set(questions.map((q) => q.id));
    questions.push(...drawGenerated(rng.shuffle(pool), count - questions.length, rng, used, `Concept practice ${conceptId}`));
  } else {
    const chosen = new Set(questions.map((q) => q.id));
    questions.push(...rng.shuffle(own.filter((q) => !chosen.has(q.id))).slice(0, count - questions.length));
  }
  return practicePlan(levelId, seed, questions);
}

const DIFFICULTIES: readonly Difficulty[] = ['easy', 'medium', 'complex'];

/**
 * An index into `weights` with a chance in proportion to its weight. Weights are zero or more and
 * at least one is above zero; an index whose weight is zero is never chosen.
 */
export function weightedIndex(weights: readonly number[], rng: Rng): number {
  const sum = weights.reduce((a, b) => a + b, 0);
  let r = rng.next() * sum;
  let last = 0;
  for (let i = 0; i < weights.length; i++) {
    const w = weights[i] as number;
    if (w <= 0) continue;
    if (r < w) return i;
    r -= w;
    last = i;
  }
  // Only reached through rounding: the last index with a weight.
  return last;
}

/** The chance of each difficulty in topic practice for a topic mastery of `mastery` (0 to 100). */
export function topicPracticeMix(mastery: number): Readonly<Record<Difficulty, number>> {
  const mix = CONFIG.practice.topicMix;
  if (mastery >= mix.complexFrom) return mix.complex;
  if (mastery >= mix.mediumFrom) return mix.medium;
  return mix.easy;
}

/**
 * `CONFIG.practice.topicCount` generated questions from every template of the topic, fresh seeds
 * each run. Each question's difficulty is drawn by the learner's mastery of the topic (see
 * `topicPracticeMix`); within a difficulty the templates are gone round in a seeded order, so none
 * repeats until each of that difficulty has been used. Empty when the topic has no templates.
 */
export function planTopicPractice(pack: TopicPack, templates: Template[], progress: Progress, seed: string): SessionPlan {
  const topicId = pack.topic.id;
  const levelId = practiceLevelId('topic', topicId);
  const count = CONFIG.practice.topicCount;
  const rng = makeRng(seed);
  const pool = templates.filter((t) => t.topicId === topicId);
  if (pool.length === 0) return practicePlan(levelId, seed, []);

  const groups = DIFFICULTIES.map((d) => rng.shuffle(pool.filter((t) => t.difficulty === d)));
  const mix = topicPracticeMix(topicMastery(topicId, pack.concepts, progress));
  const mixed = DIFFICULTIES.map((d, i) => ((groups[i] as Template[]).length > 0 ? mix[d] : 0));
  // A mix that gives no chance to any difficulty the topic has falls back to an even share of those it has.
  const weights = mixed.some((w) => w > 0) ? mixed : groups.map((g) => (g.length > 0 ? 1 : 0));
  const served = DIFFICULTIES.map(() => 0);
  const order: Template[] = [];
  for (let n = 0; n < count; n++) {
    const i = weightedIndex(weights, rng);
    const group = groups[i] as Template[];
    order.push(group[(served[i] as number) % group.length] as Template);
    served[i] = (served[i] as number) + 1;
  }
  return practicePlan(levelId, seed, drawGenerated(withSpares(order, pool, rng), count, rng, new Set(), `Topic practice ${topicId}`));
}

/**
 * `CONFIG.practice.freshCount` newly generated questions across the packs (topics of one paper),
 * leaning towards the concepts the learner knows least: each question's concept is drawn with a
 * weight of 101 − its mastery (a concept never answered weighs 101, a mastered one 1), then one of
 * that concept's templates at random. Concepts with no templates are left out. `scope` names the
 * set in its level id (`practice:fresh:<scope>`): the paper unless given.
 */
export function planFreshQuestions(
  packs: Array<{ pack: TopicPack; templates: Template[] }>,
  progress: Progress,
  seed: string,
  scope?: string,
): SessionPlan {
  const papers = new Set(packs.map((p) => p.pack.topic.courseId));
  const paper = packs[0]?.pack.topic.courseId;
  if (paper === undefined || papers.size > 1) throw new Error('Fresh questions come from the topics of one paper');
  const levelId = practiceLevelId('fresh', scope ?? paper);
  const rng = makeRng(seed);

  const sources: { templates: Template[]; weight: number }[] = [];
  for (const { pack, templates } of packs) {
    const topicId = pack.topic.id;
    for (const concept of pack.concepts) {
      const own = templates.filter((t) => t.topicId === topicId && t.conceptId === concept.id);
      if (own.length === 0) continue;
      const mastery = progress.conceptMastery[conceptKey(topicId, concept.id)]?.value ?? 0;
      sources.push({ templates: own, weight: 101 - Math.min(100, Math.max(0, mastery)) });
    }
  }
  if (sources.length === 0) return practicePlan(levelId, seed, []);

  const weights = sources.map((s) => s.weight);
  const order: Template[] = [];
  for (let n = 0; n < CONFIG.practice.freshCount; n++) {
    order.push(rng.pick((sources[weightedIndex(weights, rng)] as (typeof sources)[number]).templates));
  }
  return practicePlan(levelId, seed, drawGenerated(withSpares(order, sources.flatMap((s) => s.templates), rng), order.length, rng, new Set(), 'Fresh questions'));
}

const DIFFICULTY_RANK: Record<Difficulty, number> = { easy: 0, medium: 1, complex: 2 };

/** A concept smart practice can ask about, with the templates it may use now and how it stands. */
interface SmartSource {
  templates: Template[];
  /** `examWeight(topic) × (101 − mastery)`: what a bucket draws by. */
  weight: number;
  attempted: boolean;
  fading: boolean;
}

/**
 * Every item once, in an order drawn by weight: the next one is picked from those left with a
 * chance in proportion to its weight. Items of zero weight come last, in their own order.
 */
function weightedOrder<T>(items: readonly T[], weightOf: (item: T) => number, rng: Rng): T[] {
  const left = [...items];
  const order: T[] = [];
  while (left.length > 0 && left.some((item) => weightOf(item) > 0)) {
    const [taken] = left.splice(weightedIndex(left.map(weightOf), rng), 1);
    order.push(taken as T);
  }
  return [...order, ...left];
}

/**
 * `CONFIG.practice.smart.count` newly generated questions across the packs (topics of one paper) from
 * three buckets of concepts, in this order:
 * - weak: concepts the learner has answered and that have not faded, `smart.weak` of them;
 * - due: concepts that have faded from lack of practice, `smart.due` of them;
 * - fresh: concepts never answered, `smart.fresh` of them, asked from their easiest templates.
 * A bucket's concepts are drawn one question each, in an order drawn by `examWeight(topic) × (101 −
 * mastery)`, so the topics worth more marks and the ideas known less well come up more. A bucket
 * with too few concepts leaves a shortfall; it is made up by one more round of the answered concepts,
 * then by going round every concept (those asked least first, in the same weighted order) until the
 * set is full or nothing can be asked. The set never holds more than `smart.count` questions. The questions are shuffled at the end. Concepts with no templates are left out. `now` is
 * the time of the progress given (what has faded is already told by it). Level id: `practice:smart:<paper>`.
 */
export function planSmartPractice(packs: LoadedTopic[], progress: Progress, now: number, seed: string): SessionPlan {
  const papers = new Set(packs.map((p) => p.pack.topic.courseId));
  const paper = packs[0]?.pack.topic.courseId;
  if (paper === undefined || papers.size > 1) throw new Error('Smart practice comes from the topics of one paper');
  const levelId = practiceLevelId('smart', paper);
  const rng = makeRng(seed);
  const { weak, due, fresh, count } = CONFIG.practice.smart;

  const sources: SmartSource[] = [];
  for (const { pack, templates } of packs) {
    const topicId = pack.topic.id;
    for (const concept of pack.concepts) {
      const own = templates.filter((t) => t.topicId === topicId && t.conceptId === concept.id);
      if (own.length === 0) continue;
      const mastery = progress.conceptMastery[conceptKey(topicId, concept.id)];
      const attempted = mastery !== undefined && mastery.attempts > 0;
      const value = attempted ? Math.min(100, Math.max(0, mastery.value)) : 0;
      // Ground never covered starts on its easiest templates.
      const easiest = Math.min(...own.map((t) => DIFFICULTY_RANK[t.difficulty]));
      sources.push({
        templates: attempted ? own : own.filter((t) => DIFFICULTY_RANK[t.difficulty] === easiest),
        weight: examWeight(topicId) * (101 - value),
        attempted,
        fading: attempted && mastery.fading,
      });
    }
  }

  const order: Template[] = [];
  const served = new Map<SmartSource, number>();
  const room = () => count - order.length;
  const add = (source: SmartSource) => {
    order.push(rng.pick(source.templates));
    served.set(source, (served.get(source) ?? 0) + 1);
  };
  const byWeight = (pool: SmartSource[]) => weightedOrder(pool, (s) => s.weight, rng);
  const take = (pool: SmartSource[], most: number) => {
    for (const source of byWeight(pool).slice(0, Math.max(0, Math.min(most, room())))) add(source);
  };
  take(sources.filter((s) => s.attempted && !s.fading), weak);
  take(sources.filter((s) => s.fading), due);
  take(sources.filter((s) => !s.attempted), fresh);
  // A shortfall: one more round of the concepts answered, then round and round every concept (those
  // asked least first) until the set is full.
  take(sources.filter((s) => s.attempted), count);
  while (room() > 0 && sources.length > 0) {
    const least = Math.min(...sources.map((s) => served.get(s) ?? 0));
    take(sources.filter((s) => (served.get(s) ?? 0) === least), count);
  }
  return practicePlan(levelId, seed, rng.shuffle(drawGenerated(withSpares(order, sources.flatMap((s) => s.templates), rng), order.length, rng, new Set(), 'Smart practice')));
}

/**
 * The question of an open mistake as it is served today, or null when it can no longer be served
 * the same: its template or hand-written question is gone, or its template's version changed (the
 * same seed then makes another question). `topic` is the mistake's topic.
 */
export function mistakeQuestion(mistake: Pick<OpenMistake, 'questionId'>, topic: LoadedTopic): Question | null {
  const [question] = rebuildQuestions(topic.pack, topic.templates, [mistake.questionId]).questions;
  return question?.id === mistake.questionId ? question : null;
}

/**
 * Mistake review: up to `CONFIG.practice.mistakesMax` open mistakes, the one opened longest ago
 * first, each served again as its exact question so a right answer (in this later session) puts it
 * right. A mistake whose topic is not among `topics` or whose question can no longer be served (see
 * `mistakeQuestion`) is skipped and the next oldest takes its place.
 */
export function planMistakeReview(open: readonly OpenMistake[], topics: readonly LoadedTopic[], courseId: CourseId, seed: string): SessionPlan {
  const byTopic = new Map(topics.map((t) => [t.pack.topic.id, t]));
  const questions: Question[] = [];
  for (const mistake of open) {
    if (questions.length >= CONFIG.practice.mistakesMax) break;
    const topic = byTopic.get(mistake.topicId);
    const question = topic ? mistakeQuestion(mistake, topic) : null;
    if (question) questions.push(question);
  }
  return practicePlan(practiceLevelId('mistakes', courseId), seed, questions);
}

/** What is waiting on the Practice screen. Each count is a named field, so more can join without changing callers. */
export interface PracticeCounts {
  /** Cards to revise now: what the cards review would serve (never-seen cards up to its limit, then those due). */
  cardsDue: number;
  /** Open mistakes (every one listed on the Mistakes screen, including questions that have changed since). */
  mistakes: number;
}

/**
 * The topic a reviewed card belongs to: the one stored with its review, else the one its id starts
 * with ('A09.card-01'); undefined when the id has no topic part.
 */
function topicOfCard(cardId: string, entry: CardProgress): string | undefined {
  if (entry.topicId !== undefined) return entry.topicId;
  const dot = cardId.indexOf('.');
  return dot > 0 ? cardId.slice(0, dot) : undefined;
}

/**
 * What the cards review would serve for the given (started) topics, counted from the outline alone so
 * that no topic has to load: `CONFIG.cards.newPerSession` at most of the cards never reviewed, plus
 * every reviewed card that is due. A topic's never-reviewed cards are its card count less the cards
 * of it that have been reviewed. This agrees with `dueCards` over the same topics' cards, except that
 * a stored review of a card no longer in the pack cannot be told apart here: a topic never counts more
 * reviewed (or due) cards than it has cards, which bounds the difference.
 */
export function cardsDueFromOutline(
  progress: Progress,
  startedTopics: readonly { id: string; counts: { cards: number } }[],
  now: number,
): number {
  const total = new Map(startedTopics.map((t) => [t.id, t.counts.cards]));
  const reviewed = new Map<string, { seen: number; due: number }>();
  for (const [cardId, entry] of Object.entries(progress.cards)) {
    const topicId = topicOfCard(cardId, entry);
    if (topicId === undefined || !total.has(topicId)) continue;
    const counted = reviewed.get(topicId) ?? { seen: 0, due: 0 };
    counted.seen += 1;
    if (entry.due <= now) counted.due += 1;
    reviewed.set(topicId, counted);
  }
  let unseen = 0;
  let due = 0;
  for (const [topicId, cards] of total) {
    const counted = reviewed.get(topicId) ?? { seen: 0, due: 0 };
    unseen += Math.max(0, cards - counted.seen);
    due += Math.min(cards, counted.due);
  }
  return Math.min(CONFIG.cards.newPerSession, unseen) + due;
}

/** The counts for the Practice screen; `startedTopics` are the outline entries of the topics whose cards are reviewed (the started ones). */
export function practiceCounts(
  progress: Progress,
  now: number,
  startedTopics: readonly { id: string; counts: { cards: number } }[],
): PracticeCounts {
  return { cardsDue: cardsDueFromOutline(progress, startedTopics, now), mistakes: progress.openMistakes.length };
}
