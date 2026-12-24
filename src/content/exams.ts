import type { CourseId } from './types';

export type ExamId = 'foundation' | 'intermediate' | 'final';

/** The papers a learner can pass together. Foundation has one group; the higher levels have two. */
export interface PaperGroup {
  title: string;
  papers: readonly CourseId[];
}

/** A level of the CA course. */
export interface Exam {
  id: ExamId;
  title: string;
  groups: readonly PaperGroup[];
  /** The exam's papers in exam order. */
  papers: readonly CourseId[];
}

const exam = (id: ExamId, title: string, groups: readonly PaperGroup[]): Exam => ({ id, title, groups, papers: groups.flatMap((g) => g.papers) });

/** Every exam, in the order a learner meets them. */
export const EXAMS: readonly [Exam, Exam, Exam] = [
  exam('foundation', 'CA Foundation', [{ title: 'All papers', papers: ['A', 'L', 'Q', 'E'] }]),
  exam('intermediate', 'CA Intermediate', [
    { title: 'Group I', papers: ['B', 'C', 'T', 'G'] },
    { title: 'Group II', papers: ['K', 'U', 'F', 'S'] },
  ]),
  exam('final', 'CA Final', [
    { title: 'Group I', papers: ['R', 'M', 'V'] },
    { title: 'Group II', papers: ['D', 'X', 'I'] },
  ]),
];

/** The exam a paper belongs to. The learner's exam is always the exam of the learner's paper. */
export function examOf(courseId: CourseId): Exam {
  return EXAMS.find((e) => e.papers.includes(courseId)) ?? EXAMS[0];
}

/** Papers set as two halves of 50 marks in one sitting carry a letter: 3A and 3B. */
const SPLIT_PAPERS: Partial<Record<CourseId, string>> = { T: '3A', G: '3B', K: '4', U: '5', F: '6A', S: '6B' };

/** The paper's number in its exam, as printed on the paper: '1' for Accounting, '3A' for Income-tax. */
export function paperNumber(courseId: CourseId): string {
  return SPLIT_PAPERS[courseId] ?? String(examOf(courseId).papers.indexOf(courseId) + 1);
}

/** A paper of CA Intermediate or CA Final. */
export type HigherCourseId = Exclude<CourseId, 'A' | 'L' | 'Q' | 'E'>;

/** Kept apart from the papers' mock blueprint, so that asking this does not load it. */
export function isHigher(courseId: CourseId): courseId is HigherCourseId {
  return examOf(courseId).id !== 'foundation';
}

/** A sitting a learner can aim for. */
export const SITTING_IDS = ['jan-2027', 'may-2027', 'sep-2027', 'nov-2027'] as const;
export type ExamSitting = (typeof SITTING_IDS)[number];

/** The dates of an exam's first and last papers ('YYYY-MM-DD'). */
export interface SittingDates {
  firstPaper: string;
  lastPaper: string;
}

/**
 * Each sitting's name and its dates by exam: null until they are announced, and no entry when the exam is
 * not held then (Final is held in May and November; the other two in January, May and September).
 */
export const EXAM_SITTINGS: Record<ExamSitting, { label: string; exams: Partial<Record<ExamId, SittingDates | null>> }> = {
  'jan-2027': {
    label: 'January 2027',
    exams: {
      foundation: { firstPaper: '2027-01-03', lastPaper: '2027-01-09' },
      intermediate: { firstPaper: '2027-01-02', lastPaper: '2027-01-12' },
    },
  },
  'may-2027': {
    label: 'May 2027',
    exams: {
      foundation: { firstPaper: '2027-05-15', lastPaper: '2027-05-23' },
      intermediate: { firstPaper: '2027-05-04', lastPaper: '2027-05-14' },
      final: { firstPaper: '2027-05-03', lastPaper: '2027-05-13' },
    },
  },
  'sep-2027': { label: 'September 2027', exams: { foundation: null, intermediate: null } },
  'nov-2027': { label: 'November 2027', exams: { final: null } },
};

/** The sittings at which an exam is held, the soonest first. */
export function sittingsOf(examId: ExamId): ExamSitting[] {
  return SITTING_IDS.filter((s) => EXAM_SITTINGS[s].exams[examId] !== undefined);
}

const DAY_MS = 86_400_000;

/** Whole calendar days from `from` to `to`, both 'YYYY-MM-DD'; NaN if either is not a date. */
function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MS);
}

/**
 * How far off the exam's sitting is on `today` ('YYYY-MM-DD', the learner's local day): days to its first
 * paper, 'now' from the first paper to the last, 'over' after the last paper, 'tba' while its
 * dates are not announced or `today` is not a date, and 'not-held' when the exam has no such sitting.
 */
export function sittingCountdown(
  sitting: ExamSitting,
  examId: ExamId,
  today: string,
): { kind: 'days'; days: number } | { kind: 'now' } | { kind: 'tba' } | { kind: 'over' } | { kind: 'not-held' } {
  const dates = EXAM_SITTINGS[sitting].exams[examId];
  if (dates === undefined) return { kind: 'not-held' };
  if (dates === null) return { kind: 'tba' };
  const toFirst = daysBetween(today, dates.firstPaper);
  const toLast = daysBetween(today, dates.lastPaper);
  if (Number.isNaN(toFirst) || Number.isNaN(toLast)) return { kind: 'tba' };
  if (toLast < 0) return { kind: 'over' };
  if (toFirst <= 0) return { kind: 'now' };
  return { kind: 'days', days: toFirst };
}
