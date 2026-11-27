import { BLUEPRINT, largestRemainder } from '@/content/blueprint';
import { examWeight } from '@/content/examWeight';
import type { Difficulty } from '@/content/types';
import type { Template } from '@/generators/api';
import { makeRng, type Rng } from '@/generators/rng';
import type { MockStartedPayload } from '@/storage/types';
import { CONFIG } from './config';
import { drawGenerated } from './ladder';
import type { LoadedTopic } from './load';
import { weightedIndex } from './practice';

/** What a mock paper asks: a full paper, half of one, a short sprint, or one topic. */
export type MockKind = MockStartedPayload['kind'];

/** The questions of a mock paper and how they fall across the paper's chapters. */
export interface MockPlan {
  kind: MockKind;
  courseId: 'Q' | 'E';
  /** The topic of a topic test; absent for the other kinds. */
  topicId?: string;
  /** The seed the plan was drawn from. */
  seed: string;
  /** Generated question ids (`gen:<templateId>:<version>:<seed>`), chapter after chapter in paper order. */
  questionIds: string[];
  /** The exam's pace: `CONFIG.mock.msPerQuestion` for each question. */
  durationMs: number;
  /** Every chapter of the paper in order: the questions planned for it (0 when it has no live MCQ) and those drawn. */
  byChapter: { chapterId: string; planned: number; drawn: number }[];
  /** Chapters of the paper with at least one live topic that has an MCQ template, of all its chapters. */
  coverage: { chaptersLive: number; chaptersTotal: number };
  /** A full paper with every chapter live: the 100 questions of the exam. */
  isFull: boolean;
}

export interface MockInput {
  kind: MockKind;
  courseId: 'Q' | 'E';
  /** The topic of a topic test (one of the paper's); not used by the other kinds. */
  topicId?: string;
  /** The topics written so far; those of another paper are left out. */
  liveTopics: readonly LoadedTopic[];
  seed: string;
}

const DIFFICULTIES: readonly Difficulty[] = ['easy', 'medium', 'complex'];

/** Where a chapter short of a difficulty looks next: the nearest difficulty first. */
const FALLBACK: Record<Difficulty, readonly Difficulty[]> = {
  easy: ['easy', 'medium', 'complex'],
  medium: ['medium', 'easy', 'complex'],
  complex: ['complex', 'medium', 'easy'],
};

/** A live topic of a chapter with its MCQ templates. */
interface Source {
  topicId: string;
  templates: Template[];
}

/**
 * The templates of one chapter's `count` questions. The difficulties follow `CONFIG.mock.mix`, shared
 * by largest remainder. Each question takes a topic drawn by `examWeight` from those with an unused
 * template of its difficulty, then one of those templates at random. A difficulty with none unused
 * falls back to the nearest (see `FALLBACK`); a template is used again only once every template of
 * the chapter has been, and then they are gone round afresh.
 */
function chapterTemplates(sources: readonly Source[], count: number, rng: Rng): Template[] {
  const targets = largestRemainder(DIFFICULTIES.map((d) => CONFIG.mock.mix[d]), count);
  const total = sources.reduce((n, s) => n + s.templates.length, 0);
  const used = new Set<Template>();
  const pick = (wanted: Difficulty): Template => {
    if (used.size >= total) used.clear();
    for (const difficulty of FALLBACK[wanted]) {
      const open = sources.map((s) => s.templates.filter((t) => t.difficulty === difficulty && !used.has(t)));
      if (open.every((ts) => ts.length === 0)) continue;
      const weights = open.map((ts, i) => (ts.length === 0 ? 0 : examWeight((sources[i] as Source).topicId) || 1));
      const template = rng.pick(open[weightedIndex(weights, rng)] as Template[]);
      used.add(template);
      return template;
    }
    throw new Error('A mock chapter has no MCQ template');
  };
  return DIFFICULTIES.flatMap((d, i) => Array.from({ length: targets[i] as number }, () => pick(d)));
}

/**
 * A mock paper from the live topics of `courseId`, MCQs only, by the paper's blueprint. A chapter is
 * live when one of its topics is live with an MCQ template; a chapter that is not is left out and
 * never made up from the others (`coverage` tells how much of the paper there is).
 * - `full`: each live chapter's blueprint count (100 questions when every chapter is live).
 * - `half`: half the live chapters' total, rounded half up, shared by largest remainder of their counts.
 * - `sprint`: `CONFIG.mock.sprintCount` questions, each chapter drawn by its blueprint count.
 * - `topic`: `CONFIG.mock.topicCount` questions from `topicId` alone (none when it is not live).
 * Each chapter's questions are drawn as `chapterTemplates` says, with fresh seeds and no id twice,
 * and shuffled within the chapter. The same seed and topics give the same plan.
 */
export function planMock(input: MockInput): MockPlan {
  const { kind, courseId, seed } = input;
  const chapters = BLUEPRINT[courseId];
  const rng = makeRng(seed);

  const byTopic = new Map<string, Source>();
  for (const { pack, templates } of input.liveTopics) {
    const topicId = pack.topic.id;
    if (pack.topic.courseId !== courseId || byTopic.has(topicId)) continue;
    const mcq = templates.filter((t) => t.kind === 'mcq');
    if (mcq.length > 0) byTopic.set(topicId, { topicId, templates: mcq });
  }
  const sources = chapters.map((c) => c.topicIds.flatMap((id) => byTopic.get(id) ?? []));
  const counts = chapters.map((c, i) => ((sources[i] as Source[]).length > 0 ? c.questions : 0));
  const chaptersLive = counts.filter((n) => n > 0).length;

  let planned: number[];
  if (kind === 'full') {
    planned = counts;
  } else if (kind === 'half') {
    const liveTotal = counts.reduce((a, b) => a + b, 0);
    planned = largestRemainder(counts, Math.round(liveTotal / 2));
  } else if (kind === 'sprint') {
    planned = chapters.map(() => 0);
    if (chaptersLive > 0) {
      for (let n = 0; n < CONFIG.mock.sprintCount; n++) {
        const i = weightedIndex(counts, rng);
        planned[i] = (planned[i] as number) + 1;
      }
    }
  } else {
    const topicId = input.topicId;
    const at = chapters.findIndex((c) => topicId !== undefined && c.topicIds.includes(topicId));
    if (at < 0) throw new Error(`A topic test needs a topic of Paper ${courseId}, not '${topicId ?? ''}'`);
    const own = byTopic.get(topicId as string);
    sources[at] = own ? [own] : [];
    planned = chapters.map((_, i) => (i === at && own ? CONFIG.mock.topicCount : 0));
  }

  const used = new Set<string>();
  const questionIds: string[] = [];
  const byChapter = chapters.map((chapter, i) => {
    const count = planned[i] as number;
    if (count === 0) return { chapterId: chapter.id, planned: 0, drawn: 0 };
    const order = chapterTemplates(sources[i] as Source[], count, rng);
    const questions = rng.shuffle(drawGenerated(order, order.length, rng, used, `Mock ${courseId} ${chapter.id}`));
    questionIds.push(...questions.map((q) => q.id));
    return { chapterId: chapter.id, planned: count, drawn: questions.length };
  });

  return {
    kind,
    courseId,
    ...(kind === 'topic' && input.topicId !== undefined ? { topicId: input.topicId } : {}),
    seed,
    questionIds,
    durationMs: questionIds.length * CONFIG.mock.msPerQuestion,
    byChapter,
    coverage: { chaptersLive, chaptersTotal: chapters.length },
    isFull: kind === 'full' && chaptersLive === chapters.length,
  };
}

/** What a paper's mock hub can offer before any topic is loaded: its chapters ready and the size of each kind of paper. */
export interface PaperCoverage {
  /** Chapters of the paper with at least one live topic, of all its chapters. */
  chaptersLive: number;
  chaptersTotal: number;
  /** The questions of a full paper over the live chapters (100 when every chapter is live). */
  fullCount: number;
  /** The questions of a half paper: half of `fullCount`, rounded half up. */
  halfCount: number;
}

/**
 * The coverage of `courseId` when `liveTopicIds` are the topics written, by the paper's blueprint, as
 * `planMock` counts it for topics that each have an MCQ template (every written topic of Papers 3 and
 * 4 has; a unit test holds that to the topics written today). Ids of another paper are left out.
 */
export function paperCoverage(courseId: 'Q' | 'E', liveTopicIds: readonly string[]): PaperCoverage {
  const live = new Set(liveTopicIds);
  const chapters = BLUEPRINT[courseId].filter((c) => c.topicIds.some((id) => live.has(id)));
  const fullCount = chapters.reduce((n, c) => n + c.questions, 0);
  return { chaptersLive: chapters.length, chaptersTotal: BLUEPRINT[courseId].length, fullCount, halfCount: Math.round(fullCount / 2) };
}
