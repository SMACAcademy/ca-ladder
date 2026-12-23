import { COURSE_IDS } from './types';
import type { CourseId, LevelKind, LevelSpec, QuestionSource, TopicPack } from './types';

/** Courses in display order: Foundation, then Intermediate, then Final. */
export const COURSES: { id: CourseId; title: string }[] = [
  { id: 'A', title: 'Accounting' },
  { id: 'L', title: 'Business Laws' },
  { id: 'Q', title: 'Quantitative Aptitude' },
  { id: 'E', title: 'Business Economics' },
  { id: 'B', title: 'Advanced Accounting' },
  { id: 'C', title: 'Corporate and Other Laws' },
  { id: 'T', title: 'Income-tax Law' },
  { id: 'G', title: 'Goods and Services Tax' },
  { id: 'K', title: 'Cost and Management Accounting' },
  { id: 'U', title: 'Auditing and Ethics' },
  { id: 'F', title: 'Financial Management' },
  { id: 'S', title: 'Strategic Management' },
  { id: 'R', title: 'Financial Reporting' },
  { id: 'M', title: 'Advanced Financial Management' },
  { id: 'V', title: 'Advanced Auditing, Assurance and Professional Ethics' },
  { id: 'D', title: 'Direct Tax Laws and International Taxation' },
  { id: 'X', title: 'Indirect Tax Laws' },
  { id: 'I', title: 'Integrated Business Solutions' },
];

export const COURSE_ORDER: readonly CourseId[] = COURSE_IDS;

/** Pack rule limits, shared by the schema and the authoring helpers. */
export const PACK_RULES = {
  minConcepts: 5,
  maxConcepts: 9,
  minCards: 12,
  minCardsTheory: 15,
  minLessonBlocks: 3,
  maxLessonBlocks: 6,
} as const;

/** Level id for the n-th level (1-based) of a topic: `A09.L03`. */
export function levelId(topicId: string, n: number): string {
  return `${topicId}.L${String(n).padStart(2, '0')}`;
}

/** Identity helper that gives pack files full type checking of the pack shape. */
export function definePack(pack: TopicPack): TopicPack {
  return pack;
}

/** First ladder level: the lesson. */
export function lessonLevel(topicId: string, n: number, title: string): LevelSpec {
  return { id: levelId(topicId, n), kind: 'lesson', title, count: 0, passMark: 1, source: {} };
}

/** Second ladder level: the card deck. */
export function cardsLevel(topicId: string, n: number, title: string): LevelSpec {
  return { id: levelId(topicId, n), kind: 'cards', title, count: 0, passMark: 1, source: {} };
}

/** A question level with its id derived from the position in the ladder. */
export function questionLevel(
  topicId: string,
  n: number,
  kind: Exclude<LevelKind, 'lesson' | 'cards'>,
  title: string,
  count: number,
  passMark: number,
  source: QuestionSource,
  extra: { hintsOpen?: boolean; timerSeconds?: number } = {},
): LevelSpec {
  return { id: levelId(topicId, n), kind, title, count, passMark, source, ...extra };
}
