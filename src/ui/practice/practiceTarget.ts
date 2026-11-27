import type { CourseId, Question } from '@/content/types';
import type { Template } from '@/generators/api';
import { conceptKey } from '@/learning/conceptKey';
import { loadChallengeTopics, planDailyChallenge, planDailyMission } from '@/learning/daily';
import type { SessionPlan } from '@/learning/ladder';
import { loadTopic, type LoadedTopic } from '@/learning/load';
import { marathonLevelId, negativeMarkingOffered, nextMarathonBatch, type MarathonAnswer, type MarathonScope } from '@/learning/marathon';
import { mistakeTopicIds } from '@/learning/mistakes';
import {
  conceptHasPractice,
  planConceptPractice,
  planFreshQuestions,
  planMistakeReview,
  planSmartPractice,
  planTopicPractice,
  practiceLevelId,
  practicePlan,
} from '@/learning/practice';
import { dayKey, type Progress } from '@/learning/progress';
import { courseById, courseOfTopic, topicById, topicsOf, type OutlineCourse } from '@/ui/outline';
import { routes } from '@/ui/routes';
import { parseDifficulty } from './marathon/marathonQuery';
import { freshTopicIds, hasTemplates } from './practiceTopics';
import type { PracticePlanner } from './startPractice';

export interface LoadedPractice {
  /** The play screen's heading. */
  title: string;
  /** Templates the questions may come from, for "Try a similar question". */
  templates: Template[];
  planner: PracticePlanner;
  /** A set with no fixed length: the next questions, given the answers so far and the run's seed. */
  endless?: { nextBatch: (answered: MarathonAnswer[], seed: string) => Question[] };
  /** Negative marking: right +1, wrong −¼, skip 0. */
  negative?: boolean;
}

/** A practice set named by a `/practice/play/?mode=&scope=` link. */
export interface PracticeTarget {
  levelId: string;
  /** Names the set before it loads, e.g. on the switch-course screen. */
  title: string;
  /** The paper the set belongs to: its answers are saved there. */
  course: OutlineCourse;
  /** The link above the questions. */
  back: { href: string; label: string };
  /** Where "Back to practice" goes after the result. */
  practiceHref: string;
  /** What to say when `load` finds nothing to practise, in place of the general "not available". */
  nothingToPractise?: { title: string; text: string };
  /**
   * Loads what the set needs (only the topics it draws on); null when the link names something
   * that no longer exists or has nothing to practise. `progress` (the learner's, in the set's
   * paper) says which topics a set over the learner's started topics draws on.
   */
  load(progress: Progress): Promise<LoadedPractice | null>;
}

const BACK_TO_PRACTICE = { href: routes.practice, label: 'Back to practice' };

function conceptTarget(scope: string): PracticeTarget | null {
  const at = scope.indexOf(':');
  if (at <= 0) return null;
  const topicId = scope.slice(0, at);
  const conceptId = scope.slice(at + 1);
  const topic = topicById(topicId);
  const course = courseOfTopic(topicId);
  if (!topic || !course || !topic.concepts.some((c) => c.id === conceptId)) return null;
  const back = { href: routes.topic(topic.id), label: `Back to ${topic.title}` };
  return {
    levelId: practiceLevelId('concept', conceptKey(topicId, conceptId)),
    title: `Practice: ${topic.title}`,
    course,
    back,
    practiceHref: routes.practice,
    async load() {
      const { pack, templates } = await loadTopic(topicId);
      const concept = pack.concepts.find((c) => c.id === conceptId);
      if (!concept || !conceptHasPractice(pack, templates, conceptId)) return null;
      return {
        title: `Concept practice: ${concept.title}`,
        templates,
        planner: (progress, seed) => planConceptPractice(pack, templates, conceptId, progress, seed),
      };
    },
  };
}

/** Topic practice on one topic (scope: the topic id). */
function topicTarget(topicId: string): PracticeTarget | null {
  const topic = topicById(topicId);
  const course = courseOfTopic(topicId);
  if (!topic || !course || !hasTemplates(topicId)) return null;
  const title = `Topic practice: ${topic.title}`;
  return {
    levelId: practiceLevelId('topic', topicId),
    title,
    course,
    back: BACK_TO_PRACTICE,
    practiceHref: routes.practice,
    async load() {
      const { pack, templates } = await loadTopic(topicId);
      if (!templates.some((t) => t.topicId === topicId)) return null;
      return { title, templates, planner: (progress, seed) => planTopicPractice(pack, templates, progress, seed) };
    },
  };
}

/**
 * Loads the given topics together. A topic that does not load (offline and not on the device) is left
 * out; the set fails only when none loads (the first failure is thrown).
 */
async function loadSettled(topicIds: readonly string[]): Promise<LoadedTopic[]> {
  const settled = await Promise.allSettled(topicIds.map((id) => loadTopic(id)));
  const loaded = settled.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
  const failed = settled.find((r) => r.status === 'rejected');
  if (loaded.length === 0 && failed) throw failed.reason;
  return loaded;
}

/**
 * A set drawn from the learner's started topics. Scope: a paper id (over the learner's started topics
 * of that paper, as they stand when the set opens) or a topic id (that topic alone, when the Practice
 * screen focuses on it). `plan` makes the plan over the loaded topics; its level id is the set's.
 */
function startedTopicsTarget(
  mode: 'fresh' | 'smart',
  scope: string,
  heading: string,
  plan: (loaded: LoadedTopic[], progress: Progress, seed: string) => SessionPlan,
): PracticeTarget | null {
  const paper = courseById(scope as CourseId);
  const topic = paper ? undefined : topicById(scope);
  const course = paper ?? (topic && hasTemplates(scope) ? courseOfTopic(scope) : undefined);
  if (!course) return null;
  const title = topic ? `${heading}: ${topic.title}` : heading;
  const levelId = practiceLevelId(mode, scope);
  return {
    levelId,
    title,
    course,
    back: BACK_TO_PRACTICE,
    practiceHref: routes.practice,
    async load(progress) {
      const topicIds = topic ? [topic.id] : freshTopicIds(course.id, progress);
      if (topicIds.length === 0) return null;
      const loaded = await loadSettled(topicIds);
      if (!loaded.some(({ pack, templates }) => templates.some((t) => t.topicId === pack.topic.id))) return null;
      return {
        title,
        templates: loaded.flatMap((l) => l.templates),
        planner: (p, seed) => ({ ...plan(loaded, p, seed), levelId }),
      };
    },
  };
}

/** Fresh questions (scope: a paper id or a topic id). */
function freshTarget(scope: string): PracticeTarget | null {
  return startedTopicsTarget('fresh', scope, 'Fresh questions', (loaded, p, seed) => planFreshQuestions(loaded, p, seed, scope));
}

/**
 * Smart practice (scope: a paper id or a topic id): the weakest ideas, the ideas due for review and
 * new ground, weighted by marks. On a focused topic it is that topic alone, in its own level id.
 */
function smartTarget(scope: string): PracticeTarget | null {
  return startedTopicsTarget('smart', scope, 'Smart practice', (loaded, p, seed) => planSmartPractice(loaded, p, Date.now(), seed));
}

/**
 * Mistake review over the paper's open mistakes (scope: the paper id): the oldest first, up to
 * `CONFIG.practice.mistakesMax`, each served again as its exact question. Only the topics of the
 * open mistakes are loaded; a topic that does not load is left out, and the set fails only when
 * none loads. A question that has changed since is skipped (the Mistakes screen says how many).
 * `load` gives null only when no mistake is open on the screen's progress.
 */
function mistakesTarget(scope: string): PracticeTarget | null {
  const course = courseById(scope as CourseId);
  if (!course) return null;
  const title = 'Review mistakes';
  return {
    levelId: practiceLevelId('mistakes', course.id),
    title,
    course,
    back: { href: routes.mistakes, label: 'Back to mistakes' },
    practiceHref: routes.practice,
    nothingToPractise: {
      title: 'No mistakes to review',
      text: 'Every mistake waiting has been put right, or its question has changed since.',
    },
    async load(progress) {
      const topicIds = mistakeTopicIds(progress.openMistakes);
      if (topicIds.length === 0) return null;
      const loaded = await loadSettled(topicIds);
      return {
        title,
        templates: loaded.flatMap((l) => l.templates),
        // The planner reads the stored log's progress (see startPractice), so the set is what is open now;
        // with nothing left to review (all put right, or changed since) the plan is empty and the screen says so.
        planner: (p, seed) => planMistakeReview(p.openMistakes, loaded, course.id, seed),
      };
    },
  };
}

/**
 * A marathon (scope: a paper id for the learner's started topics, or one topic id). The query holds the
 * rest of the choice: `concepts` (comma-separated concept ids of the topic; all when absent),
 * `difficulty` (mixed when absent) and `negative=1` (only on the papers that offer it).
 */
function marathonTarget(scope: string, params: URLSearchParams | undefined): PracticeTarget | null {
  const paper = courseById(scope as CourseId);
  const topic = paper ? undefined : topicById(scope);
  const course = paper ?? (topic && hasTemplates(scope) ? courseOfTopic(scope) : undefined);
  const difficulty = parseDifficulty(params?.get('difficulty') ?? null);
  if (!course || difficulty === null) return null;
  const negative = params?.get('negative') === '1';
  if (negative && !negativeMarkingOffered(course.id)) return null;
  let conceptKeys: string[] | null = null;
  const named = topic ? params?.get('concepts') : undefined;
  if (topic && named !== undefined && named !== null) {
    const ids = named.split(',').filter((id) => topic.concepts.some((c) => c.id === id));
    if (ids.length === 0) return null;
    conceptKeys = ids.map((id) => conceptKey(topic.id, id));
  }
  // A paper run is named by the paper even when it happens to hold one started topic.
  const levelId = marathonLevelId({ courseId: course.id, topicIds: topic ? [topic.id] : [], negative });
  const title = `Marathon: ${topic?.title ?? course.title}`;
  return {
    levelId,
    title,
    course,
    back: BACK_TO_PRACTICE,
    practiceHref: routes.practice,
    nothingToPractise: {
      title: 'Nothing to practise here',
      text: 'This choice has no questions to serve. Go back and choose something else.',
    },
    async load(progress) {
      const topicIds = topic ? [topic.id] : freshTopicIds(course.id, progress);
      if (topicIds.length === 0) return null;
      const loaded = await loadSettled(topicIds);
      const choice: MarathonScope = { courseId: course.id, topicIds: loaded.map((l) => l.pack.topic.id), conceptKeys, difficulty, negative };
      // The batches of one run are drawn from the progress its first batch was planned on.
      let runProgress = progress;
      return {
        title,
        templates: loaded.flatMap((l) => l.templates),
        negative,
        planner: (p, seed) => {
          runProgress = p;
          return practicePlan(levelId, seed, nextMarathonBatch(choice, loaded, p, [], seed));
        },
        endless: { nextBatch: (answered, seed) => nextMarathonBatch(choice, loaded, runProgress, answered, seed) },
      };
    },
  };
}

/** The paper a scope names (a paper id), or undefined. */
function paperOf(scope: string): OutlineCourse | undefined {
  return courseById(scope as CourseId);
}

/**
 * The daily mission of a paper (scope: the paper id): cards are revised on the mission screen, this is
 * its questions, over the learner's started topics as they stand when the set opens. The level id
 * carries the day it opened.
 */
function missionTarget(scope: string): PracticeTarget | null {
  const course = paperOf(scope);
  if (!course) return null;
  const levelId = practiceLevelId('mission', `${course.id}:${dayKey(Date.now())}`);
  const title = 'Daily mission';
  return {
    levelId,
    title,
    course,
    back: BACK_TO_PRACTICE,
    practiceHref: routes.practice,
    nothingToPractise: { title: 'Nothing to practise yet', text: 'Start a topic first, then come back for the questions picked for today.' },
    async load(progress) {
      const topicIds = freshTopicIds(course.id, progress);
      if (topicIds.length === 0) return null;
      const loaded = await loadSettled(topicIds);
      return {
        title,
        templates: loaded.flatMap((l) => l.templates),
        planner: (p, seed) => ({ ...planDailyMission(loaded, p, Date.now(), seed), levelId }),
      };
    },
  };
}

/**
 * The daily challenge of a paper (scope: the paper id): the same questions for every learner on a
 * day, drawn from topics of the whole paper, started or not. A drawn topic with nothing the challenge
 * asks falls back to the next topic of the day's order. Every topic it needs must load (no settled
 * fallback: a challenge with some topics left out would not be the same for everyone), so offline a
 * topic that is not on the device fails the load, naming that topic.
 */
function challengeTarget(scope: string): PracticeTarget | null {
  const course = paperOf(scope);
  if (!course) return null;
  const day = dayKey(Date.now());
  const levelId = practiceLevelId('challenge', `${course.id}:${day}`);
  const title = 'Daily challenge';
  return {
    levelId,
    title,
    course,
    back: BACK_TO_PRACTICE,
    practiceHref: routes.practice,
    nothingToPractise: { title: 'No challenge today', text: 'This paper has no challenge questions yet.' },
    async load() {
      const paperTopicIds = topicsOf(course).map((t) => t.id).filter(hasTemplates);
      const loaded = await loadChallengeTopics(course.id, day, paperTopicIds, loadTopic);
      if (loaded.length === 0) return null;
      return {
        title,
        templates: loaded.flatMap((l) => l.templates),
        // The questions come from the day alone; the run keeps its own seed and session id.
        planner: (_progress, seed) => ({ ...planDailyChallenge(course.id, day, loaded, paperTopicIds), sessionId: seed, seed, levelId }),
      };
    },
  };
}

/**
 * The practice set for a link's `mode` and `scope`, or null when the link is not one the app knows.
 * `params` is the link's whole query, for the modes that carry more than a scope.
 */
export function practiceTarget(mode: string | null, scope: string | null, params?: URLSearchParams): PracticeTarget | null {
  if (!scope) return null;
  switch (mode) {
    case 'concept':
      return conceptTarget(scope);
    case 'topic':
      return topicTarget(scope);
    case 'fresh':
      return freshTarget(scope);
    case 'mistakes':
      return mistakesTarget(scope);
    case 'smart':
      return smartTarget(scope);
    case 'marathon':
      return marathonTarget(scope, params);
    case 'mission':
      return missionTarget(scope);
    case 'challenge':
      return challengeTarget(scope);
    default:
      return null;
  }
}
