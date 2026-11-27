import type { CourseId } from './types';

export type ExamId = 'foundation' | 'intermediate' | 'final';

/** An ICAI exam the app covers now ('live') or is meant to cover later ('planned'). */
export interface Exam {
  id: ExamId;
  title: string;
  status: 'live' | 'planned';
  /** The exam's papers in exam order (paper 1 first); empty while it is planned. */
  papers: readonly CourseId[];
}

/** Every exam, in the order a learner meets them. */
export const EXAMS: readonly Exam[] = [
  { id: 'foundation', title: 'CA Foundation', status: 'live', papers: ['A', 'L', 'Q', 'E'] },
  { id: 'intermediate', title: 'CA Intermediate', status: 'planned', papers: [] },
  { id: 'final', title: 'CA Final', status: 'planned', papers: [] },
];

/** The exam the app runs on; the only live one. */
export const CURRENT_EXAM: Exam = EXAMS[0] as Exam;

/** The paper's number in its exam (A is paper 1, E paper 4). */
export function paperNumber(courseId: CourseId): number {
  return CURRENT_EXAM.papers.indexOf(courseId) + 1;
}

/** A sitting of the current exam a learner can aim for. */
export type ExamSitting = 'jan-2027' | 'may-2027';

/** Each sitting's name and the dates of its first and last papers ('YYYY-MM-DD'); null until they are announced. */
export const EXAM_SITTINGS: Record<ExamSitting, { label: string; firstPaper: string | null; lastPaper: string | null }> = {
  'jan-2027': { label: 'January 2027', firstPaper: '2027-01-03', lastPaper: '2027-01-09' },
  'may-2027': { label: 'May 2027', firstPaper: null, lastPaper: null },
};

const DAY_MS = 86_400_000;

/** Whole calendar days from `from` to `to`, both 'YYYY-MM-DD'; NaN if either is not a date. */
function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MS);
}

/**
 * How far off the sitting is on `today` ('YYYY-MM-DD', the learner's local day): days to its first
 * paper, 'now' from the first paper to the last, 'over' after the last paper, and 'tba' while its
 * dates are not announced or `today` is not a date.
 */
export function sittingCountdown(
  sitting: ExamSitting,
  today: string,
): { kind: 'days'; days: number } | { kind: 'now' } | { kind: 'tba' } | { kind: 'over' } {
  const { firstPaper, lastPaper } = EXAM_SITTINGS[sitting];
  if (firstPaper === null || lastPaper === null) return { kind: 'tba' };
  const toFirst = daysBetween(today, firstPaper);
  const toLast = daysBetween(today, lastPaper);
  if (Number.isNaN(toFirst) || Number.isNaN(toLast)) return { kind: 'tba' };
  if (toLast < 0) return { kind: 'over' };
  if (toFirst <= 0) return { kind: 'now' };
  return { kind: 'days', days: toFirst };
}
